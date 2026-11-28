"use client"

import { useEffect } from "react"
import "aos/dist/aos.css"
import "./aos-premium.css"

/** Inicializa o AOS somente no navegador, sem transformar a página em Client Component. */
export default function AosProvider() {
  useEffect(() => {
    let mounted = true

    const initializeAos = async () => {
      const { default: AOS } = await import("aos")
      if (!mounted) return

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches

      AOS.init({
        once: true,
        mirror: false,
        offset: 44,
        delay: 0,
        duration: 680,
        easing: "ease-out-cubic",
        disable: prefersReducedMotion,
      })

      AOS.refreshHard()
    }

    void initializeAos()

    return () => {
      mounted = false
    }
  }, [])

  return null
}
