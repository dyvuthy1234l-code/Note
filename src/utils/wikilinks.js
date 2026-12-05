/**
 * Pure Knowledge Graph, Bidirectional [[Wikilink]], TOC, Checklist, Heatmap & Tiered Search Engine
 */

function stripFencedCode(markdown = '') {
  return String(markdown).replace(/```[\s\S]*?```/g, (block) =>
    block.replace(/[^\n]/g, ' '),
  )
}

export function slugifyHeading(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'section'
}

/**
 * Extract all unique [[Wikilink]] targets from Markdown (ignoring fenced code blocks).
 */
export function extractWikilinks(markdown = '') {
  const cleaned = stripFencedCode(markdown)
  const matches = []
  const seen = new Set()
  const regex = /\[\[([^[\]|#]+)(?:[|#][^[\]]*)?\]\]/g
  let m
  while ((m = regex.exec(cleaned)) !== null) {
    const target = m[1].trim()
    const key = target.toLowerCase()
    if (target && !seen.has(key)) {
      seen.add(key)
      matches.push(target)
    }
  }
  return matches
}

/**
 * Resolve a wikilink string to a note object by exact title, id, or close prefix match.
 */
export function resolveWikilink(target, notes = []) {
  const q = String(target || '').trim().toLowerCase()
  if (!q) return null
  return (
    notes.find((n) => n.title.trim().toLowerCase() === q) ||
    notes.find((n) => n.id.toLowerCase() === q) ||
    notes.find((n) => n.title.trim().toLowerCase().includes(q)) ||
    null
  )
}

/**
 * Extract Table of Contents headings (H1-H3) outside code fences with unique anchor IDs.
 */
export function extractHeadings(markdown = '') {
  const lines = String(markdown).split(/\r?\n/)
  const headings = []
  const slugCounts = new Map()
  let inCode = false

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const match = /^(#{1,3})\s+(.+?)\s*#*$/.exec(line)
    if (!match) continue
    const level = match[1].length
    const text = match[2].replace(/[*_`~]/g, '').replace(/\[\[([^[\]]+)\]\]/g, '$1').trim()
    if (!text) continue
    const base = slugifyHeading(text)
    const count = slugCounts.get(base) || 0
    slugCounts.set(base, count + 1)
    const id = count === 0 ? base : `${base}-${count}`
    headings.push({ id, level, text })
  }
  return headings
}

/**
 * Compute outgoing wikilinks, incoming backlinks, and tag-related notes for a given note.
 */
export function computeNoteConnections(note, allNotes = []) {
  if (!note) return { outgoing: [], backlinks: [], related: [] }

  const rawTargets = extractWikilinks(note.content)
  const outgoing = rawTargets.map((label) => ({
    label,
    note: resolveWikilink(label, allNotes),
  }))

  const selfTitle = note.title.trim().toLowerCase()
  const backlinks = allNotes.filter((other) => {
    if (other.id === note.id) return false
    const links = extractWikilinks(other.content)
    return links.some((target) => {
      const resolved = resolveWikilink(target, allNotes)
      return resolved?.id === note.id || target.toLowerCase() === selfTitle
    })
  })

  const linkedIds = new Set([
    note.id,
    ...outgoing.map((o) => o.note?.id).filter(Boolean),
    ...backlinks.map((b) => b.id),
  ])

  const myTags = new Set((note.tags || []).map((t) => t.toLowerCase()))
  const related = allNotes
    .filter((other) => !linkedIds.has(other.id))
    .map((other) => {
      let score = other.subjectId === note.subjectId ? 2 : 0
      for (const tag of other.tags || []) {
        if (myTags.has(tag.toLowerCase())) score += 3
      }
      return { note: other, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.note)

  return { outgoing, backlinks, related }
}

function normalizeTaskText(raw = '') {
  return String(raw)
    .replace(/\[\[([^[\]|#]+)(?:\|([^[\]]+))?\]\]/g, (_, t, alias) => (alias || t).trim())
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/**
 * Toggle the exact checklist line whose normalized label matches `taskText`.
 * 100% immune to rehypeRaw position stripping and React StrictMode double-renders.
 */
export function toggleChecklistByText(markdown = '', taskText = '') {
  const target = normalizeTaskText(taskText)
  if (!target) return markdown
  const lines = String(markdown).split(/\r?\n/)
  let inCode = false
  let toggled = false

  const nextLines = lines.map((line) => {
    if (/^\s*```/.test(line)) {
      inCode = !inCode
      return line
    }
    if (inCode || toggled) return line
    const match = /^(\s*[-*+]\s+\[)([ xX])(\]\s+)(.*)$/.exec(line)
    if (!match) return line
    if (normalizeTaskText(match[4]) === target) {
      toggled = true
      const flipped = match[2].toLowerCase() === 'x' ? ' ' : 'x'
      return `${match[1]}${flipped}${match[3]}${match[4]}`
    }
    return line
  })

  return nextLines.join('\n')
}

/**
 * Toggle the exact 1-based Markdown checklist line (- [ ] / - [x]) safely.
 * Immune to React StrictMode double-renders because it addresses the exact AST line number.
 */
export function toggleChecklistAtLine(markdown = '', lineNumber = 0) {
  const lines = String(markdown).split(/\r?\n/)
  const idx = Number(lineNumber) - 1
  if (idx < 0 || idx >= lines.length) return markdown
  const match = /^(\s*[-*+]\s+\[)([ xX])(\]\s+.*)$/.exec(lines[idx])
  if (!match) return markdown
  const flipped = match[2].toLowerCase() === 'x' ? ' ' : 'x'
  lines[idx] = `${match[1]}${flipped}${match[3]}`
  return lines.join('\n')
}

/**
 * Toggle the Nth GFM checklist item (- [ ] / - [x]) outside fenced code blocks.
 */
export function toggleChecklistItem(markdown = '', targetIndex = 0) {
  const lines = String(markdown).split(/\r?\n/)
  let inCode = false
  let count = 0

  const nextLines = lines.map((line) => {
    if (/^\s*```/.test(line)) {
      inCode = !inCode
      return line
    }
    if (inCode) return line
    const match = /^(\s*[-*+]\s+\[)([ xX])(\]\s+.*)$/.exec(line)
    if (!match) return line
    if (count === targetIndex) {
      count += 1
      const flipped = match[2].toLowerCase() === 'x' ? ' ' : 'x'
      return `${match[1]}${flipped}${match[3]}`
    }
    count += 1
    return line
  })

  return nextLines.join('\n')
}

/**
 * Build interactive graph nodes and edges across Notes, [[Wikilinks]], Domains, and optional Tags.
 */
export function buildKnowledgeGraphData(notes = [], subjects = [], { includeSubjects = true, includeTags = false } = {}) {
  const nodes = []
  const edges = []
  const edgeKeys = new Set()
  const subjectMap = new Map(subjects.map((s) => [s.id, s]))

  const addEdge = (source, target, kind) => {
    if (!source || !target || source === target) return
    const key = kind === 'wikilink' ? `w:${source}->${target}` : `${kind}:${[source, target].sort().join('--')}`
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    edges.push({ source, target, kind })
  }

  // Note nodes
  const incomingCounts = new Map()
  for (const n of notes) {
    const links = extractWikilinks(n.content)
    for (const target of links) {
      const resolved = resolveWikilink(target, notes)
      if (resolved && resolved.id !== n.id) {
        incomingCounts.set(resolved.id, (incomingCounts.get(resolved.id) || 0) + 1)
        addEdge(n.id, resolved.id, 'wikilink')
      }
    }
  }

  for (const n of notes) {
    const subj = subjectMap.get(n.subjectId)
    const linkDegree = extractWikilinks(n.content).length + (incomingCounts.get(n.id) || 0)
    nodes.push({
      id: n.id,
      kind: 'note',
      label: n.title,
      shortLabel: n.title.length > 28 ? `${n.title.slice(0, 26)}…` : n.title,
      color: subj?.color || '#818cf8',
      radius: Math.min(18, 9 + linkDegree * 1.4),
      status: n.status,
      note: n,
      degree: linkDegree,
    })
  }

  if (includeSubjects) {
    const activeSubjects = new Set(notes.map((n) => n.subjectId))
    for (const s of subjects) {
      if (!activeSubjects.has(s.id)) continue
      const sid = `subject:${s.id}`
      nodes.push({
        id: sid,
        kind: 'subject',
        label: s.name,
        shortLabel: s.name,
        color: s.color || '#64748b',
        radius: 13,
        subject: s,
        degree: notes.filter((n) => n.subjectId === s.id).length,
      })
      for (const n of notes) {
        if (n.subjectId === s.id) {
          addEdge(n.id, sid, 'subject')
        }
      }
    }
  }

  if (includeTags) {
    const tagUsage = new Map()
    for (const n of notes) {
      for (const tag of n.tags || []) {
        const key = tag.toLowerCase()
        if (!tagUsage.has(key)) tagUsage.set(key, { label: `#${tag}`, noteIds: [] })
        tagUsage.get(key).noteIds.push(n.id)
      }
    }
    for (const [key, info] of tagUsage.entries()) {
      if (info.noteIds.length < 2) continue
      const tid = `tag:${key}`
      nodes.push({
        id: tid,
        kind: 'tag',
        label: info.label,
        shortLabel: info.label,
        color: '#22d3ee',
        radius: 7,
        degree: info.noteIds.length,
      })
      for (const nid of info.noteIds) {
        addEdge(nid, tid, 'tag')
      }
    }
  }

  return { nodes, edges }
}

/**
 * Tiered weighted fuzzy search across Title, Tags, Domain, Wikilinks, and Body snippet.
 */
export function searchNotesTiered(notes = [], query = '', subjects = []) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return notes.slice(0, 8).map((note) => ({ note, score: 1, snippet: note.excerpt }))

  const tokens = q.split(/\s+/).filter(Boolean)
  const subjectMap = new Map(subjects.map((s) => [s.id, s.name.toLowerCase()]))

  return notes
    .map((note) => {
      const titleLower = note.title.toLowerCase()
      const tagsLower = (note.tags || []).map((t) => t.toLowerCase())
      const domainLower = subjectMap.get(note.subjectId) || ''
      const contentLower = (note.content || '').toLowerCase()

      let score = 0
      if (titleLower === q) score += 120
      else if (titleLower.startsWith(q)) score += 85
      else if (titleLower.includes(q)) score += 60

      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 28
        if (tagsLower.some((t) => t === tok)) score += 40
        else if (tagsLower.some((t) => t.includes(tok))) score += 22
        if (domainLower.includes(tok)) score += 20
        if (contentLower.includes(tok)) score += 10
      }

      if (score === 0) return null

      let snippet = note.excerpt
      const idx = contentLower.indexOf(tokens[0])
      if (idx !== -1) {
        const start = Math.max(0, idx - 36)
        const end = Math.min(note.content.length, idx + 110)
        snippet = `${start > 0 ? '…' : ''}${note.content.slice(start, end).replace(/[#*`>\n]+/g, ' ').trim()}${end < note.content.length ? '…' : ''}`
      }

      return { note, score, snippet }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
}

/**
 * Build a 12-week (84-day) GitHub-style knowledge activity heatmap grid.
 */
export function computeActivityHeatmap(notes = [], activityLog = {}) {
  const countsByDay = new Map()

  for (const [day, count] of Object.entries(activityLog || {})) {
    countsByDay.set(day, (countsByDay.get(day) || 0) + Number(count || 0))
  }

  for (const note of notes) {
    const createdDay = String(note.createdAt || '').slice(0, 10)
    const updatedDay = String(note.updatedAt || '').slice(0, 10)
    if (createdDay) countsByDay.set(createdDay, (countsByDay.get(createdDay) || 0) + 1)
    if (updatedDay && updatedDay !== createdDay) {
      countsByDay.set(updatedDay, (countsByDay.get(updatedDay) || 0) + 1)
    }
  }

  const totalDays = 84
  const cells = []
  const now = new Date()
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86400000)
    const iso = d.toISOString().slice(0, 10)
    const count = countsByDay.get(iso) || 0
    const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4
    cells.push({ date: iso, count, level })
  }
  return cells
}
