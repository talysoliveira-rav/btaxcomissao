"use client"

import { DiaTextReveal } from "@/components/jp/animation/dia-text-reveal"

export default function TextAnimated() {
  return (
    <DiaTextReveal
      className="text-[#db2777]"
      text="Mais pedidos no WhatsApp."
      colors={["#ffffff", "#f472b6", "#db2777", "#a21caf"]}
      textColor="#f472b6"
      duration={2.4}
      delay={0.35}
      startOnView
      once
    />
  )
}