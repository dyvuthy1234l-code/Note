import {
  Bold,
  CheckSquare,
  ChevronDown,
  Code2,
  Columns,
  Crown,
  Eye,
  FileCode2,
  Flame,
  Heading2,
  Italic,
  Link2,
  List,
  Maximize2,
  Minimize2,
  Quote,
  Save,
  Sparkles,
  Table2,
  Wand2,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNotes } from '../context/NotesContext.jsx'
import { NOTE_TEMPLATES } from '../data/templates.js'
import { getReadingTime } from '../utils/formatters.js'
import { clearDraft, loadDraft, saveDraft } from '../utils/storage.js'
import {
  computeAuraStatus,
  computeSmartEnter,
  inspectMarkdownStructure,
  smartFormatMarkdown,
  suggestSmartTags,
  suggestSmartWikilinks,
} from '../utils/studioAssist.js'
import MarkdownPreview from './MarkdownPreview.jsx'
import StudioAuraCanvas from './StudioAuraCanvas.jsx'

const SLASH_COMMANDS = [
  { id: 'h2', label: '/h2 — Section Heading', snippet: '## Section Title\n' },
  {
    id: 'code',
    label: '/code — Fenced Code Block',
    snippet: '```javascript\n// implementation\n```\n',
  },
  { id: 'tip', label: '/tip — Engineering Tip Callout', snippet: '> [!TIP]\n> Concise best practice.\n' },
  { id: 'warn', label: '/warn — Warning Callout', snippet: '> [!WARNING]\n> Edge case or caveat.\n' },
  {
    id: 'table',
    label: '/table — Comparison Table',
    snippet: '| Metric | Baseline | Optimized |\n| :--- | :---: | :---: |\n| Latency | 120ms | 12ms |\n',
  },
  {
    id: 'check',
    label: '/checklist — Interactive Checklist',
    snippet: '- [x] Design reviewed\n- [ ] Unit tests added\n- [ ] Shipped cleanly\n',
  },
  {
    id: 'adr',
    label: '/adr — Architecture Decision Block',
    snippet: '## Architecture Decision\n- **Context:** \n- **Decision:** \n- **Trade-offs:** \n',
  },
]

const CODE_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'jsx', label: 'React / JSX' },
  { id: 'sql', label: 'SQL / MySQL' },
  { id: 'php', label: 'PHP / Laravel' },
  { id: 'java', label: 'Java' },
  { id: 'python', label: 'Python' },
  { id: 'bash', label: 'Terminal / Bash' },
  { id: 'json', label: 'JSON' },
]

const CALLOUT_PRESETS = [
  { id: 'TIP', label: '💡 Tip', snippet: '> [!TIP]\n> Helpful engineering best practice.\n' },
  { id: 'NOTE', label: '📌 Note', snippet: '> [!NOTE]\n> Important architectural context.\n' },
  { id: 'WARNING', label: '⚠️ Warning', snippet: '> [!WARNING]\n> Watch out for this edge case.\n' },
  { id: 'IMPORTANT', label: '🔥 Important', snippet: '> [!IMPORTANT]\n> Critical invariant to preserve.\n' },
  { id: 'CAUTION', label: '🚨 Caution', snippet: '> [!CAUTION]\n> High-risk production warning.\n' },
]

export default function NoteForm({
  initialNote = null,
  presetTitle = '',
  presetTemplateId = '',
  onSubmit,
  onCancel,
}) {
  const { notes, subjects, settings } = useNotes()
  const isEditing = Boolean(initialNote)

  const initialTemplate = useMemo(
    () => NOTE_TEMPLATES.find((t) => t.id === presetTemplateId) || null,
    [presetTemplateId],
  )

  const [title, setTitle] = useState(
    () => initialNote?.title || presetTitle || initialTemplate?.title || '',
  )
  const [subjectId, setSubjectId] = useState(
    () =>
      initialNote?.subjectId ||
      initialTemplate?.subjectId ||
      settings.defaultSubject ||
      subjects[0]?.id ||
      'system-design',
  )
  const [status, setStatus] = useState(
    () => initialNote?.status || initialTemplate?.status || settings.defaultStatus || 'in_progress',
  )
  const [tags, setTags] = useState(() => initialNote?.tags || initialTemplate?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [content, setContent] = useState(
    () => initialNote?.content || initialTemplate?.content || '',
  )
  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem('mydevwiki.editorView') || 'split',
  )
  const [auraEnabled, setAuraEnabled] = useState(
    () => localStorage.getItem('mydevwiki.studioAura') !== 'off',
  )
  const [zenMode, setZenMode] = useState(false)
  const [error, setError] = useState('')
  const [toastMsg, setToastMsg] = useState('')
  const [draftRestored, setDraftRestored] = useState(false)
  const [pulseSignal, setPulseSignal] = useState(0)
  const [comboCount, setComboCount] = useState(0)
  const [hasSelection, setHasSelection] = useState(false)
  const [openDropdown, setOpenDropdown] = useState('') // 'code' | 'callout' | ''
  const [slashMenu, setSlashMenu] = useState({ open: false, filter: '' })
  const [wikiMenu, setWikiMenu] = useState({ open: false, filter: '' })

  const textareaRef = useRef(null)
  const previewScrollRef = useRef(null)
  const comboTimerRef = useRef(null)
  const toastTimerRef = useRef(null)

  const showToast = (msg) => {
    setToastMsg(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2200)
  }

  const triggerAuraPulse = (boost = 1) => {
    if (auraEnabled) {
      setPulseSignal((s) => s + 1)
    }
    setComboCount((c) => c + boost)
    if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current)
    comboTimerRef.current = window.setTimeout(() => setComboCount(0), 3200)
  }

  useEffect(
    () => () => {
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  // Auto-restore draft for fresh blank notes
  useEffect(() => {
    if (isEditing || presetTitle || presetTemplateId) return
    const draft = loadDraft()
    if (draft && (draft.title || draft.content)) {
      setTitle(draft.title || '')
      setContent(draft.content || '')
      if (draft.subjectId) setSubjectId(draft.subjectId)
      if (Array.isArray(draft.tags)) setTags(draft.tags)
      setDraftRestored(true)
    }
  }, [isEditing, presetTitle, presetTemplateId])

  // Auto-save draft while writing new doc
  useEffect(() => {
    if (isEditing) return undefined
    const timer = window.setTimeout(() => {
      if (title.trim() || content.trim()) {
        saveDraft({ title, subjectId, status, tags, content })
      }
    }, 600)
    return () => window.clearTimeout(timer)
  }, [isEditing, title, subjectId, status, tags, content])

  const changeViewMode = (next) => {
    setViewMode(next)
    localStorage.setItem('mydevwiki.editorView', next)
  }

  const toggleAura = () => {
    setAuraEnabled((prev) => {
      const next = !prev
      localStorage.setItem('mydevwiki.studioAura', next ? 'on' : 'off')
      return next
    })
  }

  // Ctrl+S quick save + Escape popups
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSubmit()
      }
      if (e.key === 'Escape') {
        setSlashMenu({ open: false, filter: '' })
        setWikiMenu({ open: false, filter: '' })
        setOpenDropdown('')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, subjectId, status, tags, content])

  const wordCount = useMemo(
    () => content.trim().split(/\s+/).filter(Boolean).length,
    [content],
  )
  const readingTime = useMemo(() => getReadingTime(content), [content])
  const structure = useMemo(() => inspectMarkdownStructure(content), [content])
  const aura = useMemo(
    () => computeAuraStatus({ wordCount, ...structure }),
    [wordCount, structure],
  )

  const smartTags = useMemo(
    () => suggestSmartTags(title, content, tags),
    [title, content, tags],
  )
  const smartLinks = useMemo(
    () => suggestSmartWikilinks(title, content, notes, initialNote?.id),
    [title, content, notes, initialNote?.id],
  )

  const filteredSlash = useMemo(() => {
    const q = slashMenu.filter.toLowerCase()
    return SLASH_COMMANDS.filter(
      (cmd) => cmd.id.includes(q) || cmd.label.toLowerCase().includes(q),
    )
  }, [slashMenu.filter])

  const filteredWikiNotes = useMemo(() => {
    const q = wikiMenu.filter.toLowerCase()
    return notes
      .filter((n) => n.id !== initialNote?.id && n.title.toLowerCase().includes(q))
      .slice(0, 6)
  }, [notes, initialNote?.id, wikiMenu.filter])

  const applyTemplate = (tpl) => {
    setTitle(tpl.title)
    setSubjectId(tpl.subjectId)
    setStatus(tpl.status)
    setTags(tpl.tags)
    setContent(tpl.content)
    triggerAuraPulse(5)
    showToast(`⚡ Loaded ${tpl.name} starter!`)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const commitTag = (raw) => {
    const parts = raw
      .split(/[,\s]+/)
      .map((s) => s.replace(/^#/, '').trim())
      .filter(Boolean)
    if (parts.length === 0) return
    setTags((prev) => {
      const existing = new Set(prev.map((t) => t.toLowerCase()))
      const added = parts.filter((p) => !existing.has(p.toLowerCase()))
      return [...prev, ...added].slice(0, 10)
    })
    setTagInput('')
    triggerAuraPulse(2)
  }

  const insertAtCursor = (before, after = '', replaceTokenRegex = null) => {
    const ta = textareaRef.current
    if (!ta) {
      setContent((prev) => `${prev}${prev ? '\n' : ''}${before}${after}`)
      triggerAuraPulse(2)
      return
    }
    const start = ta.selectionStart
    const end = ta.selectionEnd
    let left = content.slice(0, start)
    const selected = content.slice(start, end)
    const right = content.slice(end)

    if (replaceTokenRegex) {
      left = left.replace(replaceTokenRegex, '')
    }

    const next = `${left}${before}${selected}${after}${right}`
    setContent(next)
    setSlashMenu({ open: false, filter: '' })
    setWikiMenu({ open: false, filter: '' })
    setOpenDropdown('')
    setHasSelection(false)
    triggerAuraPulse(2)

    requestAnimationFrame(() => {
      ta.focus()
      const pos = left.length + before.length + selected.length
      ta.setSelectionRange(pos, pos)
    })
  }

  const handleSmartFormat = () => {
    if (!content.trim()) {
      showToast('Write some notes first, then hit Auto Polish!')
      return
    }
    const polished = smartFormatMarkdown(content, title)
    setContent(polished)
    triggerAuraPulse(6)
    showToast('✨ Auto-Polished headings, spacing & checklists!')
  }

  const handleContentChange = (e) => {
    const val = e.target.value
    const cursor = e.target.selectionStart
    setContent(val)
    triggerAuraPulse(1)

    const beforeCursor = val.slice(0, cursor)
    const wikiMatch = /\[\[([^[\]\n]{0,40})$/.exec(beforeCursor)
    if (wikiMatch) {
      setWikiMenu({ open: true, filter: wikiMatch[1] })
      setSlashMenu({ open: false, filter: '' })
      return
    }

    const slashMatch = /(?:^|\n)\/([a-z0-9-]{0,16})$/i.exec(beforeCursor)
    if (slashMatch) {
      setSlashMenu({ open: true, filter: slashMatch[1] })
      setWikiMenu({ open: false, filter: '' })
      return
    }

    if (slashMenu.open) setSlashMenu({ open: false, filter: '' })
    if (wikiMenu.open) setWikiMenu({ open: false, filter: '' })
  }

  const handleEditorKeyDown = (e) => {
    const ta = textareaRef.current
    if (!ta) return

    // Tab cleanly indents 2 spaces instead of jumping focus away
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const next = `${content.slice(0, start)}  ${content.slice(end)}`
      setContent(next)
      requestAnimationFrame(() => ta.setSelectionRange(start + 2, start + 2))
      return
    }

    // Smart Enter auto-continues bullets, numbered lists & checklists!
    if (e.key === 'Enter' && !slashMenu.open && !wikiMenu.open) {
      const smart = computeSmartEnter(content, ta.selectionStart, ta.selectionEnd)
      if (smart) {
        e.preventDefault()
        setContent(smart.nextValue)
        triggerAuraPulse(1)
        requestAnimationFrame(() => ta.setSelectionRange(smart.nextCursor, smart.nextCursor))
      }
    }
  }

  const updateSelectionState = () => {
    const ta = textareaRef.current
    if (!ta) return
    setHasSelection(ta.selectionEnd > ta.selectionStart)
  }

  // Synchronized Split-View Scroll
  const handleEditorScroll = () => {
    if (viewMode !== 'split') return
    const ta = textareaRef.current
    const prev = previewScrollRef.current
    if (!ta || !prev) return
    const maxEditorScroll = ta.scrollHeight - ta.clientHeight
    if (maxEditorScroll <= 0) return
    const ratio = ta.scrollTop / maxEditorScroll
    prev.scrollTop = ratio * (prev.scrollHeight - prev.clientHeight)
  }

  const handleSubmit = (e) => {
    e?.preventDefault()
    if (!title.trim()) {
      setError('Please give your document a clear title before publishing.')
      return
    }
    if (!content.trim()) {
      setError('Add some notes or click a Quick Starter template before publishing.')
      return
    }
    setError('')
    if (!isEditing) clearDraft()
    onSubmit({
      title: title.trim(),
      subjectId,
      status,
      tags,
      content,
    })
  }

  const AuraIcon = aura.tier === 'monarch' ? Crown : aura.tier === 'overdrive' ? Flame : Zap

  return (
    <form
      onSubmit={handleSubmit}
      className={
        zenMode
          ? 'fixed inset-0 z-[55] flex flex-col bg-[var(--bg-page)] p-4 sm:p-6'
          : 'space-y-4'
      }
    >
      {/* Top Studio Header + Live Aura Farming HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              <span>{isEditing ? 'Edit Engineering Doc' : 'Aura Markdown Studio'}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Easy 1-click blocks, <kbd className="kbd-chip">/</kbd> slash menu,{' '}
              <kbd className="kbd-chip">[[</kbd> auto-links & live Aura flow
            </p>
          </div>

          {/* Live Aura Rank HUD Capsule */}
          <div
            className={`hidden items-center gap-2.5 rounded-xl border px-3 py-1.5 sm:inline-flex ${aura.badgeCls}`}
            title={aura.nextHint}
          >
            <AuraIcon size={14} className="shrink-0" />
            <div className="min-w-[115px]">
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold tracking-wider">
                <span>{aura.label}</span>
                <span>{aura.score} XP</span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-cyan-400 to-amber-300 transition-all duration-300"
                  style={{ width: `${Math.max(8, aura.progress)}%` }}
                />
              </div>
            </div>
            {comboCount >= 3 && (
              <span className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                {comboCount}x
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Aura FX Toggle */}
          <button
            type="button"
            onClick={toggleAura}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              auraEnabled
                ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-600 dark:text-indigo-200'
                : 'border-slate-200 text-slate-500 dark:border-white/[0.08] dark:text-slate-400'
            }`}
          >
            <Sparkles size={13} className={auraEnabled ? 'text-cyan-400' : ''} />
            <span className="hidden sm:inline">Aura {auraEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl border border-slate-200/80 bg-white/80 p-0.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
            {[
              { id: 'editor', icon: FileCode2, label: 'Write' },
              { id: 'split', icon: Columns, label: 'Split' },
              { id: 'preview', icon: Eye, label: 'Preview' },
            ].map((m) => {
              const Icon = m.icon
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => changeViewMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    viewMode === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className="icon-btn !h-8 !w-8"
            aria-label="Toggle Zen Focus Mode"
          >
            {zenMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>

          {onCancel && (
            <button type="button" onClick={onCancel} className="btn-secondary !py-1.5 text-xs">
              Cancel
            </button>
          )}

          <button type="submit" className="btn-primary !py-1.5 text-xs">
            <Save size={14} />
            <span>{isEditing ? 'Save Revision' : 'Publish Doc'}</span>
          </button>
        </div>
      </div>

      {/* Quick Starter Templates Bar */}
      {!isEditing && !zenMode && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <Sparkles size={12} className="text-indigo-400" />
            1-Click Starters:
          </span>
          {NOTE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-400/60 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:text-indigo-300"
            >
              <span className="mr-1.5 font-mono text-[10px] font-bold text-indigo-400">
                {tpl.badge}
              </span>
              {tpl.name}
            </button>
          ))}
          {draftRestored && (
            <button
              type="button"
              onClick={() => {
                clearDraft()
                setTitle('')
                setContent('')
                setTags([])
                setDraftRestored(false)
              }}
              className="ml-auto text-[11px] font-semibold text-amber-500 hover:underline"
            >
              Draft restored · Clear
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-500 dark:text-rose-300">
          {error}
        </div>
      )}

      {toastMsg && (
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-200">
          {toastMsg}
        </div>
      )}

      {/* Clean Document Metadata Bar */}
      <div className="surface-card grid grid-cols-1 gap-3 p-4 md:grid-cols-12">
        <div className="md:col-span-6">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document Title — e.g. System Design: Realtime Notifications"
            className="input font-semibold"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="input text-xs"
            aria-label="Engineering domain"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input text-xs"
            aria-label="Mastery status"
          >
            <option value="in_progress">In Progress</option>
            <option value="needs_review">Needs Review</option>
            <option value="mastered">Mastered</option>
          </select>
        </div>

        {/* Tags + Smart Auto-Suggested Tag Chips */}
        <div className="flex flex-wrap items-center gap-1.5 md:col-span-12">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-300"
            >
              #{tag}
              <button
                type="button"
                onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                className="opacity-70 hover:opacity-100"
                aria-label={`Remove tag ${tag}`}
              >
                <X size={11} />
              </button>
            </span>
          ))}
          <input
            type="text"
            value={tagInput}
            onChange={(e) => {
              const v = e.target.value
              if (v.endsWith(',')) commitTag(v)
              else setTagInput(v)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                commitTag(tagInput)
              }
            }}
            placeholder="Add #tags (Enter or comma)…"
            className="min-w-[160px] flex-1 bg-transparent px-2 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none dark:text-slate-200"
          />

          {smartTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-mono text-[10px] text-cyan-500">Suggested:</span>
              {smartTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => commitTag(t)}
                  className="rounded-md border border-dashed border-cyan-400/45 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
                >
                  + #{t}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* LUMINOUS AURA STUDIO SHELL (Conic Glow Border + 60fps Rising Sparks) */}
      <div
        className={`aura-studio-shell ${
          auraEnabled ? `aura-tier-${aura.tier}` : 'aura-off'
        } ${zenMode ? 'flex min-h-0 flex-1 flex-col' : ''}`}
      >
        <div className={`aura-studio-inner flex flex-col ${zenMode ? 'min-h-0 flex-1' : ''}`}>
          <StudioAuraCanvas enabled={auraEnabled} tier={aura.tier} pulseSignal={pulseSignal} />

          {/* Effortless Visual Block Toolbar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/85 px-3 py-2 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0d1220]/90">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => insertAtCursor('## ', '')}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <Heading2 size={14} className="text-indigo-400" />
                <span className="hidden xl:inline">Heading</span>
              </button>

              <button
                type="button"
                onClick={() => insertAtCursor('**', '**')}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                aria-label="Bold"
              >
                <Bold size={14} />
              </button>

              <button
                type="button"
                onClick={() => insertAtCursor('*', '*')}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                aria-label="Italic"
              >
                <Italic size={14} />
              </button>

              {/* Code Language Picker Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((d) => (d === 'code' ? '' : 'code'))}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  <Code2 size={14} className="text-cyan-400" />
                  <span>Code</span>
                  <ChevronDown size={11} className="opacity-60" />
                </button>
                {openDropdown === 'code' && (
                  <div className="absolute left-0 top-full z-30 mt-1.5 grid w-52 grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.1] dark:bg-[#111726]">
                    {CODE_LANGUAGES.map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() =>
                          insertAtCursor(`\`\`\`${lang.id}\n`, '\n```\n')
                        }
                        className="rounded-lg px-2 py-1.5 text-left font-mono text-[11px] font-medium text-slate-700 hover:bg-indigo-500/15 hover:text-indigo-500 dark:text-slate-200 dark:hover:text-cyan-300"
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Callout Picker Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenDropdown((d) => (d === 'callout' ? '' : 'callout'))}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                >
                  <Quote size={14} className="text-emerald-400" />
                  <span>Callout</span>
                  <ChevronDown size={11} className="opacity-60" />
                </button>
                {openDropdown === 'callout' && (
                  <div className="absolute left-0 top-full z-30 mt-1.5 w-44 space-y-0.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-white/[0.1] dark:bg-[#111726]">
                    {CALLOUT_PRESETS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => insertAtCursor(c.snippet, '')}
                        className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-indigo-500/15 dark:text-slate-200"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => insertAtCursor('- [ ] ', '\n')}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <CheckSquare size={14} className="text-violet-400" />
                <span className="hidden lg:inline">Checklist</span>
              </button>

              <button
                type="button"
                onClick={() => insertAtCursor('- ', '\n')}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
                aria-label="Bullet list"
              >
                <List size={14} />
              </button>

              <button
                type="button"
                onClick={() =>
                  insertAtCursor(
                    '| Column A | Column B |\n| :--- | :--- |\n| Value 1 | Value 2 |\n',
                    '',
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <Table2 size={14} />
                <span className="hidden xl:inline">Table</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  insertAtCursor('[[', '')
                  setWikiMenu({ open: true, filter: '' })
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-500/15 dark:text-indigo-300"
              >
                <Link2 size={14} />
                <span className="hidden lg:inline">Link Doc</span>
              </button>

              <button
                type="button"
                onClick={handleSmartFormat}
                className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
              >
                <Wand2 size={13} />
                <span>Auto Polish</span>
              </button>
            </div>

            <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
              <span>{wordCount} words</span>
              <span>{readingTime}m</span>
              <span className="text-indigo-400">{structure.linkCount} links</span>
            </div>
          </div>

          {/* Live Smart Wikilink Suggestions Strip */}
          {smartLinks.length > 0 && (
            <div className="relative z-10 flex flex-wrap items-center gap-1.5 border-b border-slate-200/70 bg-indigo-500/[0.04] px-3.5 py-1.5 text-[11px] dark:border-white/[0.06]">
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-indigo-500 dark:text-indigo-300">
                <Link2 size={11} /> Connect to Graph:
              </span>
              {smartLinks.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => insertAtCursor(`[[${target.title}]] `, '')}
                  className="rounded-md border border-indigo-400/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-200"
                >
                  + [[{target.title.length > 30 ? `${target.title.slice(0, 28)}…` : target.title}]]
                </button>
              ))}
            </div>
          )}

          {/* Split Panes */}
          <div
            className={`relative z-10 grid flex-1 ${
              viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
            style={{ minHeight: zenMode ? '0' : '500px' }}
          >
            {/* Markdown Source Editor */}
            {viewMode !== 'preview' && (
              <div className="relative flex flex-col border-b border-slate-200/80 dark:border-white/[0.07] lg:border-b-0 lg:border-r">
                {/* Floating Selection Quick-Format Bar */}
                {hasSelection && (
                  <div className="absolute right-3 top-2.5 z-20 flex items-center gap-1 rounded-xl border border-indigo-400/40 bg-white/95 px-2 py-1 shadow-xl backdrop-blur-md dark:bg-[#121828]/95">
                    <span className="px-1 font-mono text-[9px] font-bold uppercase text-indigo-400">
                      Format
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        insertAtCursor('**', '**')
                      }}
                      className="rounded-md p-1 text-slate-700 hover:bg-indigo-500/15 dark:text-slate-200"
                      title="Bold"
                    >
                      <Bold size={13} />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        insertAtCursor('*', '*')
                      }}
                      className="rounded-md p-1 text-slate-700 hover:bg-indigo-500/15 dark:text-slate-200"
                      title="Italic"
                    >
                      <Italic size={13} />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        insertAtCursor('`', '`')
                      }}
                      className="rounded-md p-1 text-slate-700 hover:bg-indigo-500/15 dark:text-slate-200"
                      title="Inline Code"
                    >
                      <Code2 size={13} />
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        insertAtCursor('[[', ']]')
                      }}
                      className="rounded-md p-1 text-cyan-500 hover:bg-cyan-500/15"
                      title="Wrap as [[Wikilink]]"
                    >
                      <Link2 size={13} />
                    </button>
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={handleContentChange}
                  onKeyDown={handleEditorKeyDown}
                  onSelect={updateSelectionState}
                  onMouseUp={updateSelectionState}
                  onScroll={handleEditorScroll}
                  placeholder="Start writing freely… Enter auto-continues lists & checklists, / opens blocks, [[ links docs."
                  className="h-full min-h-[460px] w-full flex-1 resize-none bg-transparent p-5 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                />

                {/* Slash Command Popup */}
                {slashMenu.open && filteredSlash.length > 0 && (
                  <div className="absolute bottom-4 left-4 z-30 w-72 overflow-hidden rounded-xl border border-indigo-500/45 bg-white shadow-2xl dark:bg-[#111624]">
                    <div className="border-b border-slate-200/70 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-indigo-500 dark:border-white/[0.08]">
                      Slash Commands
                    </div>
                    <div className="max-h-52 overflow-y-auto p-1">
                      {filteredSlash.map((cmd) => (
                        <button
                          key={cmd.id}
                          type="button"
                          onClick={() =>
                            insertAtCursor(cmd.snippet, '', /(?:^|\n)\/[a-z0-9-]*$/i)
                          }
                          className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-indigo-500/15 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-300"
                        >
                          {cmd.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Live [[Wikilink]] Autocomplete Popup */}
                {wikiMenu.open && filteredWikiNotes.length > 0 && (
                  <div className="absolute bottom-4 left-4 z-30 w-80 overflow-hidden rounded-xl border border-cyan-500/45 bg-white shadow-2xl dark:bg-[#111624]">
                    <div className="border-b border-slate-200/70 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-cyan-500 dark:border-white/[0.08]">
                      Insert [[Wikilink]]
                    </div>
                    <div className="max-h-52 overflow-y-auto p-1">
                      {filteredWikiNotes.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() =>
                            insertAtCursor(`[[${n.title}]]`, '', /\[\[[^[\]\n]*$/)
                          }
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-cyan-500/15 hover:text-cyan-600 dark:text-slate-200 dark:hover:text-cyan-300"
                        >
                          <Link2 size={12} className="shrink-0 text-cyan-400" />
                          <span className="truncate">{n.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Live Synced Markdown Preview OR Interactive Quick-Start Guide when empty */}
            {viewMode !== 'editor' && (
              <div
                ref={previewScrollRef}
                className="max-h-[600px] overflow-y-auto bg-slate-50/40 p-5 dark:bg-[#090c15]/65 sm:p-6"
              >
                {content.trim() ? (
                  <MarkdownPreview content={content} allNotes={notes} />
                ) : (
                  <div className="flex h-full min-h-[420px] flex-col justify-center space-y-5 px-2">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-500 dark:text-indigo-300">
                        <Zap size={11} /> LIVE AURA STUDIO READY
                      </span>
                      <h2 className="mt-2.5 text-lg font-extrabold text-slate-900 dark:text-white">
                        Write faster — zero Markdown memorizing needed.
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        Pick a 1-click starter below or just start typing on the left. Your live
                        Aura Rank escalates from <strong className="text-indigo-400">SPARK</strong>{' '}
                        → <strong className="text-cyan-400">FLOW</strong> →{' '}
                        <strong className="text-fuchsia-400">OVERDRIVE</strong> →{' '}
                        <strong className="text-amber-300">ARCHITECT AURA</strong> as you build!
                      </p>
                    </div>

                    <div className="grid gap-2.5">
                      {NOTE_TEMPLATES.slice(0, 3).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplate(tpl)}
                          className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/80 p-3 text-left transition hover:border-indigo-400/60 hover:bg-indigo-500/[0.06] dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-indigo-400/45"
                        >
                          <span className="mt-0.5 rounded-lg bg-indigo-500/15 px-2 py-1 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                            {tpl.badge}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-500 dark:text-white dark:group-hover:text-indigo-300">
                              {tpl.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {tpl.description}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      <div className="rounded-lg border border-slate-200/70 bg-white/60 p-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
                        <span className="block font-bold text-indigo-400">/ Slash</span>
                        Quick Blocks
                      </div>
                      <div className="rounded-lg border border-slate-200/70 bg-white/60 p-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
                        <span className="block font-bold text-cyan-400">[[ Link</span>
                        Graph Docs
                      </div>
                      <div className="rounded-lg border border-slate-200/70 bg-white/60 p-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
                        <span className="block font-bold text-amber-400">Auto Polish</span>
                        1-Click Format
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  )
}
