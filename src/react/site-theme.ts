// Cores do site aplicadas aos componentes React (tons do azul de destaque #1f5fd6).
import type { WarpCard, WarpCardDetail } from "@/components/ui/warp-carousel"

// "hello" sem fundo: azuis saturados (os muito claros sumiriam no branco).
export const HELLO_COLORS = [
  "#1f5fd6", "#3d7dff", "#2a6cf0", "#5b9bff", "#143f91", "#2f6fd6", "#4c8dff", "#1f5fd6",
  "#6aa9ff", "#1a4fbf", "#3d7dff", "#2a6cf0",
]

// Paletas das malhas dos cartões do carrossel (sem violeta, só azuis e ciano).
const PALETTES = [
  ["#03102a", "#0b2a6b", "#1f5fd6", "#4f93ff", "#a9d1ff"],
  ["#020814", "#0a1d45", "#143f91", "#2f7bff", "#8cc4ff"],
  ["#03141f", "#06324d", "#0a6a9a", "#29a5e0", "#bfe9ff"],
  ["#050b1e", "#102a5e", "#2456c8", "#5b9bff", "#d6e7ff"],
]
const DETAILS: WarpCardDetail[] = ["slider", "ring", "wave", "cross"]

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")

/** Malha 6×7 (42 cores) em diagonal, com variação suave, a partir de uma paleta. */
function mesh(stops: string[], seed: number): string[] {
  const cols = stops.map(hex)
  const out: string[] = []
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) {
    const wave = Math.sin(i * 1.3 + seed) * Math.cos(j * 0.9 + seed * 0.7) * 0.18
    const t = Math.max(0, Math.min(0.999, (i / 5) * 0.45 + (j / 6) * 0.55 + wave))
    const f = t * (cols.length - 1)
    const k = Math.floor(f)
    const u = f - k
    out.push(toHex(cols[k].map((v, n) => v + (cols[k + 1][n] - v) * u)))
  }
  return out
}

type Slide = { nome: string; categoria: string; stack: string[]; imagem?: { src: string } | null }

/** Cartões do carrossel a partir dos projetos: nome e categoria, numeração e stack. */
export function warpCards(slides: Slide[]): WarpCard[] {
  return slides.map((s, i) => {
    const detail = DETAILS[i % DETAILS.length]
    const footer = s.stack.slice(0, 3).join(" · ")
    return {
      title: `${s.nome}\n${s.categoria}`,
      value: String(i + 1).padStart(2, "0"),
      footer,
      detail,
      labels: detail === "slider" ? ["Ideia", "No ar"] : detail === "cross" ? ["Projeto", "web", "dev"] : undefined,
      numeral: ["#ffffff", "#a9d1ff"],
      accent: "#8cc4ff",
      glow: "#3d7dff",
      mesh: mesh(PALETTES[i % PALETTES.length], i * 1.7 + 0.4),
      image: s.imagem?.src,
    }
  })
}
