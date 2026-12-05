import { useEffect, useRef } from 'react'

const TIER_PALETTES = {
  spark: ['rgba(129, 140, 248, 0.72)', 'rgba(99, 102, 241, 0.55)', 'rgba(56, 189, 248, 0.45)'],
  flow: ['rgba(56, 189, 248, 0.82)', 'rgba(129, 140, 248, 0.72)', 'rgba(34, 211, 238, 0.65)'],
  overdrive: ['rgba(192, 132, 252, 0.88)', 'rgba(56, 189, 248, 0.82)', 'rgba(244, 63, 94, 0.72)'],
  monarch: ['rgba(251, 191, 36, 0.9)', 'rgba(56, 189, 248, 0.85)', 'rgba(192, 132, 252, 0.88)'],
}

/**
 * Ultra-lightweight 60fps Studio Aura Canvas (zero shadowBlur, cached radial glow sprites).
 * Emits rising energy embers & keystroke sparks that scale with live Aura Rank.
 */
export default function StudioAuraCanvas({ enabled = true, tier = 'spark', pulseSignal = 0 }) {
  const canvasRef = useRef(null)
  const tierRef = useRef(tier)
  const sparksRef = useRef([])
  const burstRef = useRef(0)

  useEffect(() => {
    tierRef.current = tier
  }, [tier])

  // Spawn crisp micro-sparks on every keystroke/action pulse
  useEffect(() => {
    if (!enabled || pulseSignal === 0) return
    const canvas = canvasRef.current
    if (!canvas) return
    const w = canvas.clientWidth || 800
    const h = canvas.clientHeight || 520
    const palette = TIER_PALETTES[tierRef.current] || TIER_PALETTES.spark
    const count = tierRef.current === 'monarch' ? 5 : tierRef.current === 'overdrive' ? 4 : 2

    for (let i = 0; i < count; i += 1) {
      if (sparksRef.current.length > 68) sparksRef.current.shift()
      sparksRef.current.push({
        x: w * (0.06 + Math.random() * 0.88),
        y: h * (0.72 + Math.random() * 0.26),
        vx: (Math.random() - 0.5) * 32,
        vy: -(48 + Math.random() * 75),
        size: 3 + Math.random() * 6,
        alpha: 0.9,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.9,
        color: palette[Math.floor(Math.random() * palette.length)],
      })
    }
    burstRef.current = Math.min(1, burstRef.current + 0.35)
  }, [enabled, pulseSignal])

  useEffect(() => {
    if (!enabled) return undefined
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return undefined

    let width = canvas.clientWidth || 800
    let height = canvas.clientHeight || 520

    const resize = () => {
      width = Math.max(canvas.clientWidth || 800, 200)
      height = Math.max(canvas.clientHeight || 520, 200)
      canvas.width = width
      canvas.height = height
    }
    resize()

    // Ambient slow rising wisps along the studio perimeter
    const embers = Array.from({ length: 18 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vy: 14 + Math.random() * 22,
      drift: (Math.random() - 0.5) * 14,
      r: 1.5 + Math.random() * 2.4,
      phase: Math.random() * Math.PI * 2,
    }))

    let rafId = 0
    let lastTime = performance.now()
    let visible = true

    const draw = (now) => {
      if (!visible) {
        rafId = 0
        return
      }
      rafId = requestAnimationFrame(draw)

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const palette = TIER_PALETTES[tierRef.current] || TIER_PALETTES.spark
      burstRef.current = Math.max(0, burstRef.current - dt * 1.4)

      ctx.clearRect(0, 0, width, height)

      // Subtle bottom aura plasma glow band scaled by live typing energy
      const intensity =
        tierRef.current === 'monarch'
          ? 0.22
          : tierRef.current === 'overdrive'
            ? 0.16
            : tierRef.current === 'flow'
              ? 0.11
              : 0.06
      const glowH = Math.min(130, height * 0.24)
      const grad = ctx.createLinearGradient(0, height, 0, height - glowH)
      grad.addColorStop(0, palette[0].replace(/[\d.]+\)$/, `${(intensity + burstRef.current * 0.12).toFixed(3)})`))
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, height - glowH, width, glowH)

      // Ambient rising aura particles
      const speedMult =
        tierRef.current === 'monarch' ? 1.8 : tierRef.current === 'overdrive' ? 1.45 : 1.0
      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i]
        e.phase += dt * 1.8
        e.y -= e.vy * speedMult * dt
        e.x += (e.drift + Math.sin(e.phase) * 10) * dt
        if (e.y < -12) {
          e.y = height + 8
          e.x = Math.random() * width
        }
        if (e.x < -10) e.x = width + 8
        if (e.x > width + 10) e.x = -8

        const fade = Math.max(0, Math.min(1, (e.y / height) * 1.25))
        ctx.globalAlpha = fade * (0.28 + intensity)
        ctx.fillStyle = palette[i % palette.length]
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Keystroke burst sparks
      const sparks = sparksRef.current
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i]
        s.life += dt
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1)
          continue
        }
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy *= 0.97
        const progress = s.life / s.maxLife
        ctx.globalAlpha = (1 - progress) * s.alpha
        ctx.fillStyle = s.color
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size * (1 - progress * 0.55), 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalAlpha = 1
    }

    const resizeObs = new ResizeObserver(resize)
    resizeObs.observe(canvas)

    const intersectObs = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting)
        if (visible && !rafId) {
          lastTime = performance.now()
          rafId = requestAnimationFrame(draw)
        }
      },
      { threshold: 0.05 },
    )
    intersectObs.observe(canvas)

    rafId = requestAnimationFrame(draw)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      resizeObs.disconnect()
      intersectObs.disconnect()
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-90"
    />
  )
}
