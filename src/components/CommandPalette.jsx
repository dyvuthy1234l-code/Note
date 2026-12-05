import {
  ArrowRight,
  BookOpen,
  Clock,
  Command,
  CornerDownLeft,
  Download,
  FilePlus2,
  FileText,
  GitBranch,
  Languages,
  LayoutDashboard,
  Link2,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotes } from '../context/NotesContext.jsx'
import { extractWikilinks, searchNotesTiered } from '../utils/wikilinks.js'

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate()
  const { notes, subjects, settings, lang, toggleLang, toggleTheme } = useNotes()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIdx(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  const exportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ notes, subjects, settings, exportedAt: new Date().toISOString() }, null, 2)],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `mydevwiki-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    onClose()
  }

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    const quickActions = [
      {
        id: 'cmd-new',
        group: 'Commands',
        label: 'New Engineering Document',
        hint: 'Ctrl N',
        icon: FilePlus2,
        run: () => {
          navigate('/notes/new')
          onClose()
        },
      },
      {
        id: 'cmd-graph',
        group: 'Commands',
        label: 'Open Interactive Knowledge Graph',
        hint: 'Ctrl G',
        icon: GitBranch,
        run: () => {
          navigate('/graph')
          onClose()
        },
      },
      {
        id: 'cmd-dashboard',
        group: 'Commands',
        label: 'Go to Command Center',
        hint: 'Ctrl D',
        icon: LayoutDashboard,
        run: () => {
          navigate('/dashboard')
          onClose()
        },
      },
      {
        id: 'cmd-review',
        group: 'Commands',
        label: 'Open Spaced-Repetition Review Queue',
        hint: 'Needs Review',
        icon: Sparkles,
        run: () => {
          navigate('/notes?status=needs_review')
          onClose()
        },
      },
      {
        id: 'cmd-guide',
        group: 'Commands',
        label: 'Open Interactive User Guide (EN / ខ្មែរ)',
        hint: 'Guide',
        icon: BookOpen,
        run: () => {
          navigate('/guide')
          onClose()
        },
      },
      {
        id: 'cmd-lang',
        group: 'Commands',
        label: `Switch Language to ${lang === 'kh' ? 'English (EN)' : 'ភាសាខ្មែរ (KH)'}`,
        hint: 'EN/ខ្មែរ',
        icon: Languages,
        run: () => {
          toggleLang()
          onClose()
        },
      },
      {
        id: 'cmd-theme',
        group: 'Commands',
        label: `Switch to ${settings.theme === 'light' ? 'Obsidian Dark' : 'Clean Light'} Mode`,
        hint: 'Theme',
        icon: settings.theme === 'light' ? Moon : Sun,
        run: () => {
          toggleTheme()
          onClose()
        },
      },
      {
        id: 'cmd-export',
        group: 'Commands',
        label: 'Export Full Workspace Backup (.json)',
        hint: 'Local',
        icon: Download,
        run: exportBackup,
      },
      {
        id: 'cmd-settings',
        group: 'Commands',
        label: 'Workspace Settings & Shortcuts',
        hint: 'Prefs',
        icon: Settings,
        run: () => {
          navigate('/settings')
          onClose()
        },
      },
    ].filter((action) => !q || action.label.toLowerCase().includes(q) || action.hint.toLowerCase().includes(q))

    const noteMatches = searchNotesTiered(notes, query, subjects)
      .slice(0, q ? 8 : 5)
      .map(({ note, snippet }) => {
        const domain = subjects.find((s) => s.id === note.subjectId)
        const linksCount = extractWikilinks(note.content).length
        return {
          id: `note-${note.id}`,
          group: q ? 'Matching Documents' : 'Recent Documents',
          label: note.title,
          snippet,
          color: domain?.color || '#818cf8',
          domainName: domain?.name || 'Engineering',
          readingTime: note.readingTime,
          linksCount,
          icon: FileText,
          run: () => {
            navigate(`/notes/${note.id}`)
            onClose()
          },
        }
      })

    return q ? [...noteMatches, ...quickActions] : [...quickActions.slice(0, 5), ...noteMatches]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, notes, subjects, settings.theme, navigate, onClose, toggleTheme])

  const safeIndex = items.length === 0 ? 0 : Math.min(activeIdx, items.length - 1)

  useEffect(() => {
    if (!open) return undefined
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        items[safeIndex]?.run()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, items, safeIndex, onClose])

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-idx="${safeIndex}"]`)
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [safeIndex])

  if (!open) return null

  let lastGroup = ''

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/70 px-4 pt-[10vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.1] dark:bg-[#0d111a]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3.5 dark:border-white/[0.08]">
          <Search size={18} className="shrink-0 text-indigo-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
            placeholder="Search docs, #tags, [[wikilinks]], or run a command..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
          <kbd className="kbd-chip">ESC</kbd>
        </div>

        {/* Results List */}
        <div ref={listRef} className="max-h-[58vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No documents or commands matched &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  navigate(`/notes/new?title=${encodeURIComponent(query.trim())}`)
                  onClose()
                }}
                className="btn-primary mt-3 text-xs"
              >
                <FilePlus2 size={14} />
                <span>Create &ldquo;{query.trim()}&rdquo;</span>
              </button>
            </div>
          ) : (
            items.map((item, idx) => {
              const showGroup = item.group !== lastGroup
              lastGroup = item.group
              const Icon = item.icon
              const isSelected = idx === safeIndex

              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="px-3 pb-1 pt-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    data-idx={idx}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={item.run}
                    className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      isSelected
                        ? 'bg-indigo-600/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-white'
                        : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200/70 bg-white dark:border-white/[0.08] dark:bg-white/[0.04]"
                      style={item.color ? { color: item.color } : undefined}
                    >
                      <Icon size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold">{item.label}</span>
                        {item.hint && <kbd className="kbd-chip shrink-0">{item.hint}</kbd>}
                        {item.domainName && (
                          <div className="flex shrink-0 items-center gap-2 text-[10px] text-slate-400">
                            <span
                              className="rounded-full px-2 py-0.5 font-semibold"
                              style={{ backgroundColor: `${item.color}1a`, color: item.color }}
                            >
                              {item.domainName}
                            </span>
                            {item.linksCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Link2 size={10} />
                                {item.linksCount}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5">
                              <Clock size={10} />
                              {item.readingTime}m
                            </span>
                          </div>
                        )}
                      </div>
                      {item.snippet && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {item.snippet}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <ArrowRight size={14} className="mt-1.5 shrink-0 text-indigo-500" />
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd-chip">↑</kbd>
              <kbd className="kbd-chip">↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="kbd-chip">
                <CornerDownLeft size={10} />
              </kbd>
              Open
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px]">
            <Command size={11} /> MyDevWiki Command OS
          </span>
        </div>
      </div>
    </div>
  )
}
