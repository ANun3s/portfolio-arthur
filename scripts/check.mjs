// Validação do site estático (não há etapa de empacotamento):
// 1. sintaxe de todos os módulos em src/;
// 2. todo CSS/JS/imagem referenciado no index.html existe;
// 3. o conteúdo em src/data/conteudo.js tem os campos obrigatórios e as imagens existem;
// 4. projetos com código privado não expõem link de repositório.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const fail = (msg) => errors.push(msg);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

for (const file of walk(join(root, 'src')).filter((f) => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' }); }
  catch (e) { fail(`Sintaxe inválida em ${relative(root, file)}: ${e.stderr}`); }
}

const html = readFileSync(join(root, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:href|src)="([^"#:]+?)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('mailto'));
const srcsets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(' ')[0]));
for (const ref of [...refs, ...srcsets]) if (!existsSync(join(root, ref))) fail(`index.html referencia um arquivo inexistente: ${ref}`);
if (!/<title>[^<]*Arthur Nunes Freitas/.test(html)) fail('O título da página deve conter "Arthur Nunes Freitas".');

const { perfil, destaques, outros, futuros } = await import(pathToFileURL(join(root, 'src/data/conteudo.js')).href);
if (!perfil?.github?.startsWith('https://github.com/')) fail('perfil.github precisa ser um endereço https://github.com/...');
const isUrl = (u) => !u || /^https:\/\//.test(u);
destaques.forEach((p, i) => {
  for (const key of ['id', 'nome', 'categoria', 'resumo']) if (!p[key]) fail(`destaques[${i}] sem "${key}"`);
  if (!Array.isArray(p.stack) || !Array.isArray(p.detalhes)) fail(`destaques[${i}] precisa de "stack" e "detalhes" como listas`);
  if (p.codigoPrivado && p.repositorio) fail(`${p.nome}: código privado não deve ter link de repositório`);
  if (!isUrl(p.repositorio) || !isUrl(p.site)) fail(`${p.nome}: links devem usar https://`);
  for (const img of Object.values(p.imagens ?? {})) {
    if (!existsSync(join(root, img.src))) fail(`${p.nome}: imagem inexistente ${img.src}`);
    if (!img.alt) fail(`${p.nome}: imagem ${img.src} sem texto alternativo`);
  }
});
if (destaques[0]?.id !== 'clinicos') fail('O ClinicOS deve ser o primeiro projeto em destaque.');
outros.forEach((p) => {
  if (!p.site && !p.repositorio) fail(`${p.nome}: precisa de site ou repositório`);
  if (p.imagem && !existsSync(join(root, p.imagem))) fail(`${p.nome}: imagem inexistente ${p.imagem}`);
});
futuros.forEach((p) => { if (!p.nome || !p.texto) fail(`Projeto futuro incompleto: ${p.nome ?? '(sem nome)'}`); });

if (errors.length) {
  console.error(`✗ ${errors.length} problema(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`✓ Site válido: ${destaques.length} destaques, ${outros.length} outros, ${futuros.length} futuros; ${refs.length + srcsets.length} referências conferidas.`);
