// Efeito líquido da abertura: simulação de fluido (stable fluids) em WebGL2.
// O ponteiro injeta tinta azul e velocidade; a tinta escoa, gira e some aos poucos.
// Pausa fora da tela e em abas ocultas; não roda com movimento reduzido ou sem WebGL2.
import { prefersReducedMotion } from './dom.js';

const SIM_RES = 128;
const DYE_RES = 512;
const PRESSURE_ITERATIONS = 12;
const IDLE_STOP_MS = 5000;
// Ajuste "clean": tinta clara, pouco redemoinho, manchas largas que se dissipam rápido.
const CURL = 5;
const DYE_FADE = 1.5;
const VELOCITY_FADE = 0.6;
const SPLAT_RADIUS = 0.0045;
const SPLAT_FORCE = 3200;
const DYE_STRENGTH = 0.13;
const COLORS = [[0.42, 0.62, 1.0], [0.58, 0.74, 1.0], [0.3, 0.52, 0.98], [0.72, 0.84, 1.0]];

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv, vL, vR, vT, vB; uniform vec2 texel;
void main(){ vUv=aPos*.5+.5; vL=vUv-vec2(texel.x,0.); vR=vUv+vec2(texel.x,0.); vT=vUv+vec2(0.,texel.y); vB=vUv-vec2(0.,texel.y); gl_Position=vec4(aPos,0.,1.); }`;
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D; in vec2 vUv, vL, vR, vT, vB; out vec4 o;\n';
const FRAG = {
  splat: `${HEAD}uniform sampler2D uTarget; uniform float aspect, radius; uniform vec3 color; uniform vec2 point;
    void main(){ vec2 p=vUv-point; p.x*=aspect; o=vec4(texture(uTarget,vUv).xyz+exp(-dot(p,p)/radius)*color,1.); }`,
  advect: `${HEAD}uniform sampler2D uVelocity, uSource; uniform vec2 texel; uniform float dt, fade;
    void main(){ vec2 c=vUv-dt*texture(uVelocity,vUv).xy*texel; o=texture(uSource,c)/(1.+fade*dt); }`,
  divergence: `${HEAD}uniform sampler2D uVelocity;
    void main(){ float L=texture(uVelocity,vL).x, R=texture(uVelocity,vR).x, T=texture(uVelocity,vT).y, B=texture(uVelocity,vB).y;
      vec2 C=texture(uVelocity,vUv).xy; if(vL.x<0.)L=-C.x; if(vR.x>1.)R=-C.x; if(vT.y>1.)T=-C.y; if(vB.y<0.)B=-C.y;
      o=vec4(.5*(R-L+T-B),0.,0.,1.); }`,
  curl: `${HEAD}uniform sampler2D uVelocity;
    void main(){ o=vec4(.5*(texture(uVelocity,vR).y-texture(uVelocity,vL).y-texture(uVelocity,vT).x+texture(uVelocity,vB).x),0.,0.,1.); }`,
  vorticity: `${HEAD}uniform sampler2D uVelocity, uCurl; uniform float curl, dt;
    void main(){ float L=texture(uCurl,vL).x, R=texture(uCurl,vR).x, T=texture(uCurl,vT).x, B=texture(uCurl,vB).x, C=texture(uCurl,vUv).x;
      vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L)); f/=length(f)+1e-4; f*=curl*C; f.y*=-1.;
      o=vec4(clamp(texture(uVelocity,vUv).xy+f*dt,-1000.,1000.),0.,1.); }`,
  pressure: `${HEAD}uniform sampler2D uPressure, uDivergence;
    void main(){ o=vec4((texture(uPressure,vL).x+texture(uPressure,vR).x+texture(uPressure,vB).x+texture(uPressure,vT).x-texture(uDivergence,vUv).x)*.25,0.,0.,1.); }`,
  gradient: `${HEAD}uniform sampler2D uPressure, uVelocity;
    void main(){ vec2 v=texture(uVelocity,vUv).xy-vec2(texture(uPressure,vR).x-texture(uPressure,vL).x,texture(uPressure,vT).x-texture(uPressure,vB).x);
      o=vec4(v,0.,1.); }`,
  scale: `${HEAD}uniform sampler2D uTexture; uniform float value; void main(){ o=value*texture(uTexture,vUv); }`,
  display: `${HEAD}uniform sampler2D uTexture;
    void main(){ vec3 c=texture(uTexture,vUv).rgb; float a=clamp(max(c.r,max(c.g,c.b))*1.1,0.,.42); o=vec4(min(c,vec3(a)),a); }`,
};

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
  return shader;
}

function program(gl, vert, fragSource) {
  const prog = gl.createProgram();
  gl.attachShader(prog, vert);
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fragSource));
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
  const uniforms = {};
  const count = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(prog, i).name;
    uniforms[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, uniforms };
}

function target(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fbo, w, h, texel: [1 / w, 1 / h] };
}

function doubleTarget(gl, w, h) {
  let read = target(gl, w, h);
  let write = target(gl, w, h);
  return {
    get read() { return read; },
    get write() { return write; },
    swap() { [read, write] = [write, read]; },
  };
}

function size(gl, res) {
  const aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
  const min = Math.round(res);
  const max = Math.round(res * Math.max(aspect, 1 / aspect));
  return aspect > 1 ? [max, min] : [min, max];
}

/**
 * @param {HTMLCanvasElement | null} canvas
 * @param {HTMLElement | null} area elemento que recebe o ponteiro
 */
export function initFluid(canvas, area) {
  if (!canvas || !area || prefersReducedMotion()) return;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) { canvas.remove(); return; }

  const resize = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  };
  resize();

  const vert = compile(gl, gl.VERTEX_SHADER, VERT);
  const P = Object.fromEntries(Object.entries(FRAG).map(([k, src]) => [k, program(gl, vert, src)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  let simW; let simH; let dyeW; let dyeH;
  let velocity; let dye; let pressure; let divergence; let curl;
  const allocate = () => {
    [simW, simH] = size(gl, SIM_RES);
    [dyeW, dyeH] = size(gl, DYE_RES);
    velocity = doubleTarget(gl, simW, simH);
    dye = doubleTarget(gl, dyeW, dyeH);
    pressure = doubleTarget(gl, simW, simH);
    divergence = target(gl, simW, simH);
    curl = target(gl, simW, simH);
  };
  allocate();

  const blit = (out) => {
    if (out) { gl.viewport(0, 0, out.w, out.h); gl.bindFramebuffer(gl.FRAMEBUFFER, out.fbo); }
    else { gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  };
  const use = (p, texel, values) => {
    gl.useProgram(p.prog);
    if (p.uniforms.texel) gl.uniform2fv(p.uniforms.texel, texel);
    let unit = 0;
    for (const [name, value] of Object.entries(values)) {
      const loc = p.uniforms[name];
      if (!loc) continue;
      if (value && value.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, value.tex); gl.uniform1i(loc, unit++); }
      else if (Array.isArray(value)) (value.length === 3 ? gl.uniform3fv : gl.uniform2fv).call(gl, loc, value);
      else gl.uniform1f(loc, value);
    }
  };

  const splat = (x, y, dx, dy, color) => {
    const aspect = canvas.width / canvas.height;
    use(P.splat, velocity.read.texel, { uTarget: velocity.read, aspect, point: [x, y], color: [dx, dy, 0], radius: SPLAT_RADIUS * 1.4 });
    blit(velocity.write); velocity.swap();
    use(P.splat, dye.read.texel, { uTarget: dye.read, aspect, point: [x, y], color, radius: SPLAT_RADIUS });
    blit(dye.write); dye.swap();
  };

  const step = (dt) => {
    gl.disable(gl.BLEND);
    const t = velocity.read.texel;
    use(P.curl, t, { uVelocity: velocity.read }); blit(curl);
    use(P.vorticity, t, { uVelocity: velocity.read, uCurl: curl, curl: CURL, dt }); blit(velocity.write); velocity.swap();
    use(P.divergence, t, { uVelocity: velocity.read }); blit(divergence);
    use(P.scale, t, { uTexture: pressure.read, value: 0.8 }); blit(pressure.write); pressure.swap();
    use(P.pressure, t, { uDivergence: divergence });
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pressure.read.tex);
      gl.uniform1i(P.pressure.uniforms.uPressure, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, divergence.tex);
      gl.uniform1i(P.pressure.uniforms.uDivergence, 1);
      blit(pressure.write); pressure.swap();
    }
    use(P.gradient, t, { uPressure: pressure.read, uVelocity: velocity.read }); blit(velocity.write); velocity.swap();
    use(P.advect, t, { uVelocity: velocity.read, uSource: velocity.read, dt, fade: VELOCITY_FADE }); blit(velocity.write); velocity.swap();
    use(P.advect, t, { uVelocity: velocity.read, uSource: dye.read, dt, fade: DYE_FADE }); blit(dye.write); dye.swap();
  };

  const render = () => {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    use(P.display, [1 / canvas.width, 1 / canvas.height], { uTexture: dye.read });
    blit(null);
  };

  const pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false, color: COLORS[0] };
  let lastInput = 0;
  let colorTimer = 0;
  area.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = 1 - (event.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    pointer.dx = (x - pointer.x) * SPLAT_FORCE;
    pointer.dy = (y - pointer.y) * SPLAT_FORCE * (rect.height / rect.width);
    pointer.x = x; pointer.y = y;
    pointer.moved = Math.abs(pointer.dx) + Math.abs(pointer.dy) > 0.5;
    lastInput = performance.now();
    start();
  }, { passive: true });

  let visible = true;
  let frame = 0;
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    if (canvas.width !== Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5))) { resize(); allocate(); }
    colorTimer += dt;
    if (colorTimer > 1.4) { colorTimer = 0; pointer.color = COLORS[Math.floor(Math.random() * COLORS.length)]; }
    if (pointer.moved) { splat(pointer.x, pointer.y, pointer.dx, pointer.dy, pointer.color.map((c) => c * DYE_STRENGTH)); pointer.moved = false; }
    step(dt);
    render();
    const idle = now - lastInput > IDLE_STOP_MS; // a tinta já se dissipou: para até o próximo movimento
    frame = visible && !document.hidden && !idle ? requestAnimationFrame(loop) : 0;
  };
  const start = () => { if (!frame && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(loop); } };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  start();
}
