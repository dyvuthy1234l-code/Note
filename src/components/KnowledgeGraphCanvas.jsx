import { Maximize2, RefreshCw, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildKnowledgeGraphData } from '../utils/wikilinks.js'

/**
 * Interactive 60fps Obsidian-style 2D Force-Directed Knowledge Graph rendered on HTML5 Canvas.
 * Supports node dragging, hover 1-hop neighborhood spotlight, zoom/pan, and click inspection.
 */
export default function KnowledgeGraphCanvas({
  notes = [],
  subjects = [],
  includeSubjects = true,
  includeTags = false,
  highlightId = null,
  compact = false,
  height = 460,
  onSelectNode,
}) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [hoveredLabel, setHoveredLabel] = useState('')
  const [simSeed, setSimSeed] = useState(0)

  const graphData = useMemo(
    () => buildKnowledgeGraphData(notes, subjects, { includeSubjects, includeTags }),
    [notes, subjects, includeSubjects, includeTags],
  )

  const simRef = useRef({
    nodes: [],
    edges: [],
    zoom: 1,
    panX: 0,
    panY: 0,
    hoveredId: null,
    dragNode: null,
    isPanning: false,
    lastPointerX: 0,
    lastPointerY: 0,
    pointerMoved: false,
    energy: 1,
  })

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return undefined

    const ctx = canvas.getContext('2d')
    let width = Math.max(wrap.clientWidth || 640, 240)
    let h = Math.max(wrap.clientHeight || height, 200)
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = Math.max(wrap.clientWidth || 640, 240)
      h = Math.max(wrap.clientHeight || height, 200)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${h}px`
      simRef.current.energy = Math.max(simRef.current.energy, 0.25)
    }
    resize()

    // Initialize wide elliptical spread so labels breathe cleanly without center pile-up
    const count = graphData.nodes.length || 1
    const spreadX = width * (compact ? 0.34 : 0.34)
    const spreadY = h * (compact ? 0.31 : 0.34)
    const simNodes = graphData.nodes.map((node, idx) => {
      const angle = (idx / count) * Math.PI * 2 + simSeed * 0.7 - Math.PI / 6
      const ring = node.kind === 'subject' ? 1.08 : node.kind === 'tag' ? 1.18 : 0.78
      const compactLabel =
        node.label.length > 20 ? `${node.label.slice(0, 18).trim()}…` : node.label
      return {
        ...node,
        displayLabel: compact ? compactLabel : node.shortLabel,
        x: Math.cos(angle) * spreadX * ring,
        y: Math.sin(angle) * spreadY * ring,
        vx: 0,
        vy: 0,
      }
    })

    const nodeById = new Map(simNodes.map((n) => [n.id, n]))
    const simEdges = graphData.edges
      .map((e) => ({
        ...e,
        a: nodeById.get(e.source),
        b: nodeById.get(e.target),
      }))
      .filter((e) => e.a && e.b)

    const neighbors = new Map()
    for (const n of simNodes) neighbors.set(n.id, new Set([n.id]))
    for (const e of simEdges) {
      neighbors.get(e.a.id)?.add(e.b.id)
      neighbors.get(e.b.id)?.add(e.a.id)
    }

    const sim = simRef.current
    sim.nodes = simNodes
    sim.edges = simEdges
    sim.zoom = compact ? 0.94 : 1
    sim.panX = 0
    sim.panY = 0
    sim.energy = 1

    const toWorld = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect()
      const sx = clientX - rect.left
      const sy = clientY - rect.top
      return {
        x: (sx - width / 2 - sim.panX) / sim.zoom,
        y: (sy - h / 2 - sim.panY) / sim.zoom,
      }
    }

    const hitTest = (wx, wy) => {
      for (let i = sim.nodes.length - 1; i >= 0; i -= 1) {
        const n = sim.nodes[i]
        const dx = wx - n.x
        const dy = wy - n.y
        const hitR = n.radius + 7
        if (dx * dx + dy * dy <= hitR * hitR) return n
      }
      return null
    }

    const stepPhysics = () => {
      const nodes = sim.nodes
      const edges = sim.edges
      if (sim.energy < 0.008 && !sim.dragNode) return

      const repulsion = compact ? 6400 : 8400
      const springLen = compact ? 105 : 132
      const springK = 0.02
      const gravityX = compact ? 0.01 : 0.011
      const gravityY = compact ? 0.024 : 0.012
      const damping = 0.82
      const minSep = compact ? 74 : 70

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const distSq = dx * dx + dy * dy + 36
          const dist = Math.sqrt(distSq)
          let force = repulsion / distSq
          if (dist < minSep) {
            force += (minSep - dist) * 0.14
          }
          const fx = (dx / dist) * force
          const fy = (dy / dist) * force
          a.vx -= fx
          a.vy -= fy
          b.vx += fx
          b.vy += fy
        }
      }

      for (let i = 0; i < edges.length; i += 1) {
        const { a, b, kind } = edges[i]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const targetLen = kind === 'wikilink' ? springLen : springLen * 1.18
        const f = (dist - targetLen) * springK
        const fx = (dx / dist) * f
        const fy = (dy / dist) * f
        a.vx += fx
        a.vy += fy
        b.vx -= fx
        b.vy -= fy
      }

      const maxHalfX = width * 0.42
      const maxHalfY = h * 0.37
      let totalSpeed = 0
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i]
        if (sim.dragNode === n) {
          n.vx = 0
          n.vy = 0
          continue
        }
        n.vx = (n.vx - n.x * gravityX) * damping
        n.vy = (n.vy - n.y * gravityY) * damping
        n.x = Math.max(-maxHalfX, Math.min(maxHalfX, n.x + Math.max(-12, Math.min(12, n.vx))))
        n.y = Math.max(-maxHalfY, Math.min(maxHalfY, n.y + Math.max(-12, Math.min(12, n.vy))))
        totalSpeed += Math.abs(n.vx) + Math.abs(n.vy)
      }

      sim.energy = sim.dragNode ? 0.5 : Math.min(1, totalSpeed / (nodes.length * 1.8 + 1))
    }

    const draw = () => {
      const isDark = document.documentElement.classList.contains('dark')
      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, width, h)

      // Subtle architectural dot grid
      ctx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.07)'
      const gridStep = 28
      for (let gx = (width / 2 + sim.panX) % gridStep; gx < width; gx += gridStep) {
        for (let gy = (h / 2 + sim.panY) % gridStep; gy < h; gy += gridStep) {
          ctx.fillRect(gx, gy, 1.2, 1.2)
        }
      }

      ctx.translate(width / 2 + sim.panX, h / 2 + sim.panY)
      ctx.scale(sim.zoom, sim.zoom)

      const focusId = sim.hoveredId || highlightId
      const focusNeighbors = focusId ? neighbors.get(focusId) : null

      // Draw edges
      for (let i = 0; i < sim.edges.length; i += 1) {
        const { a, b, kind } = sim.edges[i]
        const connectedToFocus = !focusNeighbors || (focusNeighbors.has(a.id) && focusNeighbors.has(b.id))
        const alpha = connectedToFocus ? (kind === 'wikilink' ? 0.72 : 0.28) : 0.06

        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        if (kind === 'wikilink') {
          ctx.setLineDash([])
          ctx.lineWidth = connectedToFocus ? 1.8 : 1
          ctx.strokeStyle = isDark
            ? `rgba(129, 140, 248, ${alpha})`
            : `rgba(79, 70, 229, ${alpha})`
        } else {
          ctx.setLineDash([4, 4])
          ctx.lineWidth = 1.1
          ctx.strokeStyle = isDark
            ? `rgba(148, 163, 184, ${alpha})`
            : `rgba(100, 116, 139, ${alpha})`
        }
        ctx.stroke()

        // Directional arrowhead for [[wikilinks]]
        if (kind === 'wikilink' && connectedToFocus) {
          const angle = Math.atan2(b.y - a.y, b.x - a.x)
          const tipX = b.x - Math.cos(angle) * (b.radius + 4)
          const tipY = b.y - Math.sin(angle) * (b.radius + 4)
          ctx.beginPath()
          ctx.setLineDash([])
          ctx.moveTo(tipX, tipY)
          ctx.lineTo(tipX - 6 * Math.cos(angle - 0.45), tipY - 6 * Math.sin(angle - 0.45))
          ctx.lineTo(tipX - 6 * Math.cos(angle + 0.45), tipY - 6 * Math.sin(angle + 0.45))
          ctx.closePath()
          ctx.fillStyle = isDark ? 'rgba(165, 180, 252, 0.85)' : 'rgba(79, 70, 229, 0.85)'
          ctx.fill()
        }
      }
      ctx.setLineDash([])

      // Draw nodes
      for (let i = 0; i < sim.nodes.length; i += 1) {
        const n = sim.nodes[i]
        const isActive = n.id === focusId
        const isNeighbor = !focusNeighbors || focusNeighbors.has(n.id)
        const opacity = isNeighbor ? 1 : 0.16

        ctx.globalAlpha = opacity

        // Soft outer ring halo on active or note nodes
        if (isActive || n.kind === 'note') {
          ctx.beginPath()
          ctx.arc(n.x, n.y, n.radius + (isActive ? 7 : 3.5), 0, Math.PI * 2)
          ctx.fillStyle = `${n.color}${isActive ? '38' : '1d'}`
          ctx.fill()
        }

        // Core node circle / diamond
        ctx.beginPath()
        if (n.kind === 'subject') {
          ctx.moveTo(n.x, n.y - n.radius)
          ctx.lineTo(n.x + n.radius, n.y)
          ctx.lineTo(n.x, n.y + n.radius)
          ctx.lineTo(n.x - n.radius, n.y)
          ctx.closePath()
        } else {
          ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2)
        }
        ctx.fillStyle = n.kind === 'subject' ? (isDark ? '#141c2f' : '#ffffff') : n.color
        ctx.fill()
        ctx.lineWidth = isActive ? 2.4 : n.kind === 'subject' ? 2 : 1.3
        ctx.strokeStyle =
          n.kind === 'subject'
            ? n.color
            : isActive
              ? '#ffffff'
              : isDark
                ? 'rgba(255,255,255,0.45)'
                : 'rgba(15,23,42,0.25)'
        ctx.stroke()

        // Crisp pill-backed label so text never blurs into edges
        if (!compact || isActive || n.kind === 'note' || isNeighbor) {
          const text = n.displayLabel || n.shortLabel
          ctx.font = `${isActive ? '600' : '500'} ${n.kind === 'subject' ? 10 : 10.5}px Inter, Kantumruy Pro, sans-serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'top'
          const tw = ctx.measureText(text).width
          const ly = n.y + n.radius + 5
          ctx.fillStyle = isDark ? 'rgba(7, 9, 15, 0.78)' : 'rgba(248, 250, 252, 0.85)'
          ctx.beginPath()
          ctx.roundRect(n.x - tw / 2 - 4, ly - 1, tw + 8, 15, 4)
          ctx.fill()
          ctx.fillStyle = isDark
            ? isActive
              ? '#ffffff'
              : 'rgba(226, 232, 240, 0.92)'
            : isActive
              ? '#0f172a'
              : 'rgba(30, 41, 59, 0.9)'
          ctx.fillText(text, n.x, ly + 1)
        }
      }

      ctx.globalAlpha = 1
      ctx.restore()
    }

    let rafId = 0
    let isVisible = true
    const renderLoop = () => {
      if (!isVisible) {
        rafId = 0
        return
      }
      stepPhysics()
      draw()
      rafId = requestAnimationFrame(renderLoop)
    }

    const onPointerDown = (e) => {
      const world = toWorld(e.clientX, e.clientY)
      const hit = hitTest(world.x, world.y)
      sim.pointerMoved = false
      sim.lastPointerX = e.clientX
      sim.lastPointerY = e.clientY
      if (hit) {
        sim.dragNode = hit
        sim.energy = 0.6
      } else {
        sim.isPanning = true
      }
      canvas.setPointerCapture?.(e.pointerId)
    }

    const onPointerMove = (e) => {
      const dx = e.clientX - sim.lastPointerX
      const dy = e.clientY - sim.lastPointerY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) sim.pointerMoved = true

      if (sim.dragNode) {
        const world = toWorld(e.clientX, e.clientY)
        sim.dragNode.x = world.x
        sim.dragNode.y = world.y
        sim.energy = 0.6
      } else if (sim.isPanning) {
        sim.panX += dx
        sim.panY += dy
      } else {
        const world = toWorld(e.clientX, e.clientY)
        const hit = hitTest(world.x, world.y)
        const nextHover = hit?.id || null
        if (nextHover !== sim.hoveredId) {
          sim.hoveredId = nextHover
          setHoveredLabel(hit ? hit.label : '')
          canvas.style.cursor = hit ? 'pointer' : 'grab'
        }
      }
      sim.lastPointerX = e.clientX
      sim.lastPointerY = e.clientY
    }

    const onPointerUp = (e) => {
      if (sim.dragNode && !sim.pointerMoved) {
        onSelectNode?.(sim.dragNode)
      }
      sim.dragNode = null
      sim.isPanning = false
      canvas.releasePointerCapture?.(e.pointerId)
    }

    const onWheel = (e) => {
      if (compact) return
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.1 : 0.91
      sim.zoom = Math.max(0.45, Math.min(2.2, sim.zoom * factor))
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    const resizeObs = new ResizeObserver(resize)
    resizeObs.observe(wrap)

    const intersectObs = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting)
        if (isVisible && !rafId) rafId = requestAnimationFrame(renderLoop)
      },
      { threshold: 0.05 },
    )
    intersectObs.observe(wrap)

    rafId = requestAnimationFrame(renderLoop)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      resizeObs.disconnect()
      intersectObs.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [graphData, compact, height, highlightId, onSelectNode, simSeed])

  const adjustZoom = (delta) => {
    simRef.current.zoom = Math.max(0.45, Math.min(2.2, simRef.current.zoom + delta))
  }

  const resetView = () => {
    simRef.current.zoom = compact ? 0.94 : 1
    simRef.current.panX = 0
    simRef.current.panY = 0
  }

  return (
    <div
      ref={wrapRef}
      className="relative w-full overflow-hidden rounded-xl bg-slate-50/70 dark:bg-[#07090f]"
      style={{ height: `${height}px` }}
    >
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {/* Live node telemetry badge */}
      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-700 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0e121b]/85 dark:text-slate-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          {graphData.nodes.filter((n) => n.kind === 'note').length} Docs ·{' '}
          {graphData.edges.filter((e) => e.kind === 'wikilink').length} Wikilinks
        </span>
        {hoveredLabel && (
          <span className="hidden max-w-[220px] truncate rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 backdrop-blur-md dark:text-indigo-200 sm:inline-block">
            {hoveredLabel}
          </span>
        )}
      </div>

      {/* Controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
        {!compact && (
          <>
            <button
              type="button"
              onClick={() => adjustZoom(0.18)}
              className="icon-btn !h-8 !w-8 !rounded-lg"
              aria-label="Zoom in"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(-0.18)}
              className="icon-btn !h-8 !w-8 !rounded-lg"
              aria-label="Zoom out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="icon-btn !h-8 !w-8 !rounded-lg"
              aria-label="Reset pan and zoom"
            >
              <Maximize2 size={13} />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setSimSeed((s) => s + 1)}
          className="icon-btn !h-8 !w-8 !rounded-lg"
          aria-label="Re-layout physics"
        >
          <RefreshCw size={13} />
        </button>
      </div>
    </div>
  )
}
