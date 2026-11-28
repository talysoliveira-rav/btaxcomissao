"use client"

import { useRef, type ReactNode } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

type MotionRevealProps = {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}

/** Motion fica reservado aos elementos de maior destaque, como o hero. */
export function MotionReveal({
  children,
  className,
  delay = 0,
  distance = 16,
}: MotionRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.12 })
  const prefersReducedMotion = useReducedMotion()

  const shouldShow = Boolean(prefersReducedMotion) || isInView

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={prefersReducedMotion ? false : { opacity: 0, y: distance }}
      animate={
        shouldShow
          ? { opacity: 1, y: 0 }
          : { opacity: 0, y: distance }
      }
      transition={{
        duration: 0.72,
        delay: prefersReducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  )
}
