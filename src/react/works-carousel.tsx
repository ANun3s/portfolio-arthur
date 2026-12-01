// Carrossel de projetos: Warp Carousel com a captura de cada site e, ao passar o mouse,
// o selo CircularText ("ver projeto") seguindo o ponteiro. Clicar no cartão da frente abre o projeto.
import * as React from "react"
import { motion, useReducedMotion, useSpring } from "motion/react"
import { WarpCarousel } from "@/components/ui/warp-carousel"
import CircularText from "@/components/ui/CircularText.jsx"
import { WORKS_EVENT } from "../works-slides.js"
import { warpCards } from "./site-theme"

type Slide = { nome: string; categoria: string; stack: string[]; site?: string; repositorio?: string; imagem?: { src: string } | null }

const FONT = '"Geist", "Helvetica Neue", Arial, sans-serif'
const BADGE = 132
const CLICK_SLOP = 6

/** Largura do cartão da frente em px, pela mesma escala do componente (palco de 720 × 440 unidades). */
function frontCardHalfWidth(rect: DOMRect) {
  return (256 * Math.min(rect.width / 720, rect.height / 440)) / 2
}

export function WorksCarousel({ slides }: { slides: Slide[] }) {
  const hostRef = React.useRef<HTMLDivElement>(null)
  const indexRef = React.useRef(0)
  const downRef = React.useRef<{ x: number; y: number } | null>(null)
  const [hover, setHover] = React.useState(false)
  const [overFront, setOverFront] = React.useState(false)
  const reduce = useReducedMotion()
  const x = useSpring(0, { stiffness: 380, damping: 32, mass: 0.6 })
  const y = useSpring(0, { stiffness: 380, damping: 32, mass: 0.6 })
  const cards = React.useMemo(() => warpCards(slides), [slides])
  const finePointer = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches

  const onIndexChange = (index: number) => {
    indexRef.current = index
    document.dispatchEvent(new CustomEvent(WORKS_EVENT, { detail: { index } }))
  }

  const place = (e: React.PointerEvent) => {
    const rect = hostRef.current?.getBoundingClientRect()
    if (!rect) return
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    if (reduce) { x.jump(px); y.jump(py) } else { x.set(px); y.set(py) }
    setOverFront(Math.abs(px - rect.width / 2) < frontCardHalfWidth(rect))
  }

  const openFront = (e: React.PointerEvent) => {
    const down = downRef.current
    downRef.current = null
    const rect = hostRef.current?.getBoundingClientRect()
    if (!down || !rect || Math.hypot(e.clientX - down.x, e.clientY - down.y) > CLICK_SLOP) return
    if (Math.abs(e.clientX - rect.left - rect.width / 2) >= frontCardHalfWidth(rect)) return
    const slide = slides[indexRef.current]
    const url = slide?.site || slide?.repositorio
    if (url) window.open(url, "_blank", "noopener")
  }

  return (
    <div
      ref={hostRef}
      className="works-warp"
      data-hover={hover && finePointer ? "" : undefined}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") { const r = hostRef.current?.getBoundingClientRect(); if (r) { x.jump(e.clientX - r.left); y.jump(e.clientY - r.top) } setHover(true) } }}
      onPointerLeave={() => setHover(false)}
      onPointerMove={place}
      onPointerDownCapture={(e) => { downRef.current = { x: e.clientX, y: e.clientY } }}
      onPointerUpCapture={openFront}
    >
      <WarpCarousel
        cards={cards}
        onIndexChange={onIndexChange}
        step={1}
        interval={4.5}
        background="#ffffff"
        font={FONT}
        ariaLabel="Projetos: arraste, clique nas laterais ou use as setas do teclado"
        style={{ width: "100%", height: "100%" }}
      />
      {finePointer ? (
        <motion.div
          className="works-warp__badge"
          aria-hidden="true"
          style={{ x, y, translateX: "-50%", translateY: "-50%" }}
          initial={false}
          animate={{ opacity: hover ? 1 : 0, scale: hover ? (overFront ? 1 : 0.82) : 0.6, filter: hover ? "blur(0px)" : "blur(6px)" }}
          transition={{ type: "spring", duration: 0.45, bounce: 0.18 }}
        >
          <CircularText
            text="VER PROJETO • ARRASTE • "
            onHover="speedUp"
            spinDuration={overFront ? 9 : 16}
            size={BADGE}
            fontSize={12}
            fontWeight={600}
            color="#ffffff"
            ring
            ringColor="rgba(255,255,255,.35)"
          >
            <span className="works-warp__arrow">{overFront ? "↗" : "↔"}</span>
          </CircularText>
        </motion.div>
      ) : null}
    </div>
  )
}
