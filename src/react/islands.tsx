// Ilhas React do site estático: o "hello" em neon na abertura e o carrossel de projetos (Warp Carousel).
// Cada ilha monta em seu elemento; o restante da página continua em JS puro.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { NeonHello } from "@/components/ui/neon-hello"
import { WarpCarousel } from "@/components/ui/warp-carousel"
import { destaques, outros } from "../data/conteudo.js"
import { buildSlides, WORKS_EVENT } from "../works-slides.js"
import { HELLO_COLORS, warpCards } from "./site-theme"

const FONT = '"Geist", "Helvetica Neue", Arial, sans-serif'

function mountHello() {
  const host = document.querySelector<HTMLElement>("[data-hello]")
  if (!host) return
  createRoot(host).render(
    <NeonHello word="hello" colors={HELLO_COLORS} frame={false} transparent label="hello, escrito em neon azul" />
  )
}

function mountCarousel() {
  const host = document.querySelector<HTMLElement>("[data-works-carousel]")
  if (!host) return
  const slides = buildSlides(destaques, outros)
  const announce = (index: number) => document.dispatchEvent(new CustomEvent(WORKS_EVENT, { detail: { index } }))
  createRoot(host).render(
    <WarpCarousel
      cards={warpCards(slides)}
      onIndexChange={announce}
      step={1}
      interval={4.5}
      background="#ffffff"
      font={FONT}
      ariaLabel="Projetos: arraste, clique nas laterais ou use as setas do teclado"
      style={{ width: "100%", height: "100%" }}
    />
  )
}

try {
  mountHello()
  mountCarousel()
} catch (error) {
  console.error("[portfólio] ilha React indisponível:", error)
}
