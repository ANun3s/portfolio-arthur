// Ilhas React do site estático: o "hello" em neon na abertura e o carrossel de projetos
// (Warp Carousel com capturas e o selo CircularText ao passar o mouse).
// Cada ilha monta em seu elemento; o restante da página continua em JS puro.
import * as React from "react"
import { createRoot } from "react-dom/client"
import { NeonHello } from "@/components/ui/neon-hello"
import { destaques, outros } from "../data/conteudo.js"
import { buildSlides } from "../works-slides.js"
import { HELLO_COLORS } from "./site-theme"
import { WorksCarousel } from "./works-carousel"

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
  createRoot(host).render(<WorksCarousel slides={buildSlides(destaques, outros)} />)
}

try {
  mountHello()
  mountCarousel()
} catch (error) {
  console.error("[portfólio] ilha React indisponível:", error)
}
