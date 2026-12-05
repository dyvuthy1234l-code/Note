import { extractWikilinks } from './wikilinks.js'

const TAG_SIGNALS = [
  { tag: 'React', pattern: /\b(react|usestate|useeffect|usememo|jsx|hooks?)\b/i },
  { tag: 'Vue', pattern: /\b(vue|pinia|composition api|v-model)\b/i },
  { tag: 'SQL', pattern: /\b(select\s+.+\s+from|mysql|postgres|index|join|sql|innodb)\b/i },
  { tag: 'API', pattern: /\b(rest|endpoint|fetch|axios|http|json|webhook|cors)\b/i },
  { tag: 'SystemDesign', pattern: /\b(architecture|scalable|cache|redis|queue|load balanc|microservices?)\b/i },
  { tag: 'Algorithms', pattern: /\b(big-o|o\(n|o\(1|o\(log|stack|queue|tree|graph|bfs|dfs|dijkstra)\b/i },
  { tag: 'Java', pattern: /\b(java|spring boot|jdbc|swing|maven|preparedstatement)\b/i },
  { tag: 'Performance', pattern: /\b(60fps|latency|webgl|canvas|optimiz|benchmark|fps)\b/i },
  { tag: 'Security', pattern: /\b(auth|jwt|oauth|cors|xss|csrf|sql injection|encrypt)\b/i },
  { tag: 'Git', pattern: /\b(git|commit|branch|merge|rebase|ci\/cd|deploy|vercel)\b/i },
  { tag: 'CSS', pattern: /\b(tailwind|css|flexbox|grid|animation|responsive)\b/i },
  { tag: 'Postmortem', pattern: /\b(postmortem|root cause|incident|rca|hotfix|sev-)\b/i },
]

/**
 * Compute live Aura Rank & Flow progress from writing volume, structure & links.
 */
export function computeAuraStatus({ wordCount = 0, headingCount = 0, codeBlockCount = 0, linkCount = 0, checklistCount = 0 }) {
  const score =
    wordCount * 1.2 +
    headingCount * 12 +
    codeBlockCount * 22 +
    linkCount * 18 +
    checklistCount * 6

  if (score >= 165) {
    return {
      tier: 'monarch',
      label: 'ARCHITECT AURA',
      shortLabel: 'MONARCH',
      score: Math.round(score),
      progress: 100,
      accentText: 'text-amber-300',
      badgeCls: 'border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-violet-500/20 to-cyan-500/20 text-amber-200',
      nextHint: 'Peak Staff-Engineer Aura unlocked!',
    }
  }
  if (score >= 85) {
    return {
      tier: 'overdrive',
      label: 'OVERDRIVE FLOW',
      shortLabel: 'OVERDRIVE',
      score: Math.round(score),
      progress: Math.min(99, Math.round(((score - 85) / 80) * 100)),
      accentText: 'text-fuchsia-300',
      badgeCls: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200',
      nextHint: `${Math.ceil(165 - score)} XP to Architect Aura`,
    }
  }
  if (score >= 28) {
    return {
      tier: 'flow',
      label: 'FLOW STATE',
      shortLabel: 'FLOW',
      score: Math.round(score),
      progress: Math.min(99, Math.round(((score - 28) / 57) * 100)),
      accentText: 'text-cyan-300',
      badgeCls: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
      nextHint: `${Math.ceil(85 - score)} XP to Overdrive`,
    }
  }
  return {
    tier: 'spark',
    label: 'AURA SPARK',
    shortLabel: 'SPARK',
    score: Math.round(score),
    progress: Math.min(99, Math.round((score / 28) * 100)),
    accentText: 'text-indigo-300',
    badgeCls: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
    nextHint: 'Type, add code or [[links]] to farm Aura',
  }
}

/**
 * Count structural Markdown elements cleanly for live Aura scoring.
 */
export function inspectMarkdownStructure(markdown = '') {
  const text = String(markdown)
  const headingCount = (text.match(/^#{1,3}\s+\S/gm) || []).length
  const codeBlockCount = Math.floor((text.match(/^```/gm) || []).length / 2)
  const checklistCount = (text.match(/^\s*[-*+]\s+\[[ xX]\]\s+/gm) || []).length
  const linkCount = extractWikilinks(text).length
  return { headingCount, codeBlockCount, checklistCount, linkCount }
}

/**
 * Recommend relevant #tags not yet attached to the draft.
 */
export function suggestSmartTags(title = '', content = '', existingTags = []) {
  const haystack = `${title}\n${content}`
  const owned = new Set(existingTags.map((t) => t.toLowerCase()))
  const suggested = []
  for (const rule of TAG_SIGNALS) {
    if (!owned.has(rule.tag.toLowerCase()) && rule.pattern.test(haystack)) {
      suggested.push(rule.tag)
    }
  }
  return suggested.slice(0, 4)
}

/**
 * Recommend existing notes to link with [[wikilinks]] based on keyword/tag overlap.
 */
export function suggestSmartWikilinks(title = '', content = '', allNotes = [], currentId = null) {
  const haystack = `${title} ${content}`.toLowerCase()
  if (haystack.trim().length < 8) return []
  const alreadyLinked = new Set(extractWikilinks(content).map((s) => s.toLowerCase()))

  return allNotes
    .filter((n) => n.id !== currentId && !alreadyLinked.has(n.title.toLowerCase()))
    .map((n) => {
      let score = 0
      for (const tag of n.tags || []) {
        if (tag.length >= 2 && haystack.includes(tag.toLowerCase())) score += 3
      }
      const words = n.title
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4)
      for (const w of words) {
        if (haystack.includes(w)) score += 2
      }
      return { note: n, score }
    })
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.note)
}

/**
 * Smart Markdown Formatter ("✨ Auto Polish"):
 * - Trims trailing whitespace
 * - Collapses 3+ blank lines to 2
 * - Ensures a clean spacing line before headings & fenced code blocks
 * - Normalizes heading space (`##Title` -> `## Title`) and checklist syntax (`[]` -> `- [ ] `)
 */
export function smartFormatMarkdown(raw = '', docTitle = '') {
  const lines = String(raw).replace(/\r\n/g, '\n').split('\n')
  let inCode = false
  const out = []

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i]
    if (/^\s*```/.test(line)) {
      if (!inCode && out.length > 0 && out[out.length - 1].trim() !== '') {
        out.push('')
      }
      inCode = !inCode
      out.push(line.trimEnd())
      continue
    }

    if (inCode) {
      out.push(line.replace(/\s+$/, ''))
      continue
    }

    line = line.replace(/\s+$/, '')
    // Fix missing space after hashes: ##Heading -> ## Heading
    line = line.replace(/^(#{1,4})([^\s#])/, '$1 $2')
    // Normalize shorthand checklist: [] item -> - [ ] item
    line = line.replace(/^(\s*)\[\s*\]\s+/, '$1- [ ] ')
    line = line.replace(/^(\s*)\[[xX]\]\s+/, '$1- [x] ')

    // Ensure breathing room before H1/H2/H3
    if (/^#{1,3}\s+/.test(line) && out.length > 0 && out[out.length - 1].trim() !== '') {
      out.push('')
    }

    out.push(line)
  }

  let formatted = out.join('\n').replace(/\n{3,}/g, '\n\n').trim()

  // Prepend H1 title cleanly if user wrote body text without any top H1
  if (docTitle.trim() && formatted && !/^#\s+/.test(formatted)) {
    formatted = `# ${docTitle.trim()}\n\n${formatted}`
  }

  return formatted
}

/**
 * Handle smart Enter auto-continuation for bullets (- / *), checklists (- [ ]), and numbered lists (1. ).
 * Returns `{ nextValue, nextCursor }` if handled, or `null` to let default Enter run.
 */
export function computeSmartEnter(value, cursorStart, cursorEnd) {
  if (cursorStart !== cursorEnd) return null
  const before = value.slice(0, cursorStart)
  const after = value.slice(cursorEnd)
  const lineStart = before.lastIndexOf('\n') + 1
  const currentLine = before.slice(lineStart)

  // Empty list marker -> exit list cleanly
  if (/^\s*(?:[-*+]\s+(?:\[[ xX]\]\s*)?|\d+\.\s+)$/.test(currentLine)) {
    const nextValue = `${value.slice(0, lineStart)}${after}`
    return { nextValue, nextCursor: lineStart }
  }

  // Checklist continuation
  const checkMatch = /^(\s*[-*+]\s+)\[[ xX]\]\s+(.+)$/.exec(currentLine)
  if (checkMatch) {
    const insert = `\n${checkMatch[1]}[ ] `
    return { nextValue: `${before}${insert}${after}`, nextCursor: before.length + insert.length }
  }

  // Bullet continuation
  const bulletMatch = /^(\s*[-*+]\s+)(.+)$/.exec(currentLine)
  if (bulletMatch) {
    const insert = `\n${bulletMatch[1]}`
    return { nextValue: `${before}${insert}${after}`, nextCursor: before.length + insert.length }
  }

  // Numbered list continuation
  const numMatch = /^(\s*)(\d+)(\.\s+)(.+)$/.exec(currentLine)
  if (numMatch) {
    const nextNum = Number(numMatch[2]) + 1
    const insert = `\n${numMatch[1]}${nextNum}${numMatch[3]}`
    return { nextValue: `${before}${insert}${after}`, nextCursor: before.length + insert.length }
  }

  return null
}
