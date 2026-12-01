// Ilhas React do site estático: o "hello" em neon na abertura e o carrossel em perspectiva
// dos projetos. Cada ilha monta em seu elemento; o restante da página continua em JS puro.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { NeonHello } from "@/components/ui/neon-hello"
import { PerspectiveCarousel, type PerspectiveCarouselItem } from "@/components/ui/perspective-carousel"
import { destaques, outros } from "../data/conteudo.js"
import { buildSlides, WORKS_EVENT } from "../works-slides.js"
import { HELLO_COLORS, HELLO_FRAME } from "./site-theme"

type Slide = { nome: string; imagem: { src: string; alt?: string } | null }

const PLACEHOLDER = "assets/projects/nucleo-hardware.svg"

function mountHello() {
  const host = document.querySelector<HTMLElement>("[data-hello]")
  if (!host) return
  createRoot(host).render(
    <NeonHello word="hello" colors={HELLO_COLORS} frame={HELLO_FRAME} label="hello, escrito em neon azul" />
  )
}

function useSlideWidth() {
  const pick = () => (window.innerWidth < 640 ? 200 : window.innerWidth < 1024 ? 250 : 300)
  const [width, setWidth] = React.useState(pick)
  React.useEffect(() => {
    const onResize = () => setWidth(pick())
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])
  return width
}

function WorksCarousel({ slides }: { slides: Slide[] }) {
  const slideWidth = useSlideWidth()
  const items: PerspectiveCarouselItem[] = slides.map((s) => ({
    src: s.imagem?.src ?? PLACEHOLDER,
    title: s.nome,
    alt: s.imagem?.alt ?? `Projeto ${s.nome}`,
  }))
  const announce = (index: number) => document.dispatchEvent(new CustomEvent(WORKS_EVENT, { detail: { index } }))
  return (
    <PerspectiveCarousel
      items={items}
      loop
      slideWidth={slideWidth}
      rotationStep={48}
      inactiveScale={0.82}
      onActiveIndexChange={announce}
      aria-label="Projetos"
      imageClassName="object-left-top rounded-xl border border-black/10 shadow-[0_30px_60px_-24px_rgba(10,20,40,0.45)]"
      labelClassName="font-medium tracking-tight text-neutral-900"
      controlsClassName="border-black/10 bg-white/80 text-neutral-900"
    />
  )
}

function mountCarousel() {
  const host = document.querySelector<HTMLElement>("[data-works-carousel]")
  if (!host) return
  createRoot(host).render(<WorksCarousel slides={buildSlides(destaques, outros)} />)
}

try {
  mountHello()
  mountCarousel()
} catch (error) {
  console.error("[portfólio] ilha React indisponível:", error)
}
