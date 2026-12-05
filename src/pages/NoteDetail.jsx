import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  GitBranch,
  History,
  Link2,
  ListTree,
  Pin,
  Printer,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ConfirmModal from '../components/ConfirmModal.jsx'
import MarkdownPreview from '../components/MarkdownPreview.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { getSubjectIcon } from '../data/subjects.js'
import { formatDate, relativeTime } from '../utils/formatters.js'
import { loadSnapshots } from '../utils/storage.js'
import { computeNoteConnections, extractHeadings } from '../utils/wikilinks.js'

export default function NoteDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const {
    notes,
    subjects,
    deleteNote,
    togglePinned,
    toggleFavorite,
    updateNoteStatus,
    toggleChecklistInNote,
    updateNote,
  } = useNotes()

  const [copiedMd, setCopiedMd] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [readProgress, setReadProgress] = useState(0)
  const [activeHeading, setActiveHeading] = useState('')

  const note = useMemo(() => notes.find((n) => n.id === id), [notes, id])
  const subject = useMemo(
    () => subjects.find((s) => s.id === note?.subjectId),
    [subjects, note],
  )
  const headings = useMemo(() => extractHeadings(note?.content || ''), [note?.content])
  const connections = useMemo(() => computeNoteConnections(note, notes), [note, notes])
  const snapshots = useMemo(
    () => (historyOpen && note ? loadSnapshots(note.id) : []),
    [historyOpen, note],
  )

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  // Reading progress bar + active TOC heading tracking
  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      setReadProgress(docHeight > 0 ? Math.min(100, Math.round((window.scrollY / docHeight) * 100)) : 0)

      if (headings.length === 0) return
      let current = headings[0].id
      for (const h of headings) {
        const el = document.getElementById(h.id)
        if (el && el.getBoundingClientRect().top <= 130) {
          current = h.id
        }
      }
      setActiveHeading(current)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [headings])

  if (!note) {
    return (
      <div className="surface-card mx-auto max-w-lg p-10 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Document not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This note may have been deleted or moved.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link to="/notes" className="btn-secondary text-xs">
            Browse All Docs
          </Link>
          <Link to="/notes/new" className="btn-primary text-xs">
            Create New Doc
          </Link>
        </div>
      </div>
    )
  }

  const DomainIcon = getSubjectIcon(subject?.iconName)
  const domainColor = subject?.color || '#818cf8'
  const isPinned = Boolean(note.isPinned ?? note.pinned)
  const isFavorite = Boolean(note.isFavorite ?? note.favorite)

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(note.content)
      setCopiedMd(true)
      window.setTimeout(() => setCopiedMd(false), 1800)
    } catch {
      // Clipboard blocked
    }
  }

  const handleExportMd = () => {
    const safeName = note.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'document'
    const blob = new Blob([note.content], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeName}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleRestoreSnapshot = (snap) => {
    updateNote(
      note.id,
      {
        title: snap.title,
        content: snap.content,
        tags: snap.tags,
        status: snap.status,
        subjectId: snap.subjectId,
      },
      { recordRevision: true },
    )
    setHistoryOpen(false)
  }

  return (
    <div className="relative space-y-5">
      {/* Live Reading Progress Hairline */}
      <div className="no-print fixed left-0 right-0 top-14 z-[35] h-[2px] bg-transparent lg:left-64">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Link to="/notes" className="btn-ghost !px-2.5 !py-1.5 text-xs">
            <ArrowLeft size={14} />
            <span>Documents</span>
          </Link>
          <span className="text-slate-400">/</span>
          <Link
            to={`/notes?subject=${note.subjectId}`}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-semibold transition hover:opacity-80"
            style={{ backgroundColor: `${domainColor}1a`, color: domainColor }}
          >
            <DomainIcon size={12} />
            <span>{subject?.name || note.category}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={note.status}
            onChange={(e) => updateNoteStatus(note.id, e.target.value)}
            className="input !w-auto !py-1.5 text-xs font-semibold"
            aria-label="Document mastery status"
          >
            <option value="in_progress">In Progress</option>
            <option value="needs_review">Needs Review</option>
            <option value="mastered">Mastered</option>
          </select>

          <button
            type="button"
            onClick={() => togglePinned(note.id)}
            className={`icon-btn !h-8 !w-8 ${isPinned ? '!border-indigo-500/50 !text-indigo-400' : ''}`}
            aria-label="Pin document"
          >
            <Pin size={14} />
          </button>

          <button
            type="button"
            onClick={() => toggleFavorite(note.id)}
            className={`icon-btn !h-8 !w-8 ${isFavorite ? '!border-amber-500/50 !text-amber-400' : ''}`}
            aria-label="Star document"
          >
            <Star size={14} className={isFavorite ? 'fill-current' : ''} />
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="icon-btn !h-8 !w-8"
            aria-label="Copy raw Markdown"
          >
            {copiedMd ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>

          <button
            type="button"
            onClick={handleExportMd}
            className="icon-btn !h-8 !w-8"
            aria-label="Download Markdown file"
          >
            <Download size={14} />
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="icon-btn !h-8 !w-8"
            aria-label="Revision history"
          >
            <History size={14} />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="icon-btn hidden !h-8 !w-8 sm:inline-flex"
            aria-label="Print document"
          >
            <Printer size={14} />
          </button>

          <Link to={`/notes/${note.id}/edit`} className="btn-primary !px-3 !py-1.5 text-xs">
            <Edit3 size={13} />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="icon-btn !h-8 !w-8 hover:!border-rose-500/40 hover:!text-rose-400"
            aria-label="Delete document"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* 2-Column Studio Reader + Sticky TOC & Graph Rail */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <article className="surface-card overflow-hidden xl:col-span-9">
          {/* Document Header */}
          <div className="border-b border-slate-200/80 bg-slate-50/60 px-6 py-6 dark:border-white/[0.07] dark:bg-white/[0.02] sm:px-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {note.title}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={13} />
                Updated {relativeTime(note.updatedAt)} ({formatDate(note.updatedAt)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} />
                {note.readingTime} min read
              </span>
              <span className="inline-flex items-center gap-1.5 text-indigo-500 dark:text-indigo-400">
                <Link2 size={13} />
                {connections.outgoing.length} outgoing · {connections.backlinks.length} backlinks
              </span>
            </div>

            {note.tags?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {note.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/notes?tag=${encodeURIComponent(tag)}`}
                    className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 transition hover:border-indigo-400/50 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-indigo-300"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Markdown Body */}
          <div className="px-6 py-7 sm:px-8">
            <MarkdownPreview
              content={note.content}
              allNotes={notes}
              stripTitle={note.title}
              onToggleTask={(target) => toggleChecklistInNote(note.id, target)}
            />
          </div>
        </article>

        {/* Sticky Right Rail: TOC + Backlinks + Related */}
        <aside className="no-print space-y-4 xl:col-span-3">
          <div className="space-y-4 xl:sticky xl:top-20">
            {/* Table of Contents */}
            {headings.length > 0 && (
              <div className="surface-card p-4">
                <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <ListTree size={13} className="text-indigo-400" />
                  <span>On This Page</span>
                </p>
                <nav className="space-y-1">
                  {headings.map((h) => {
                    const isActive = activeHeading === h.id
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          document
                            .getElementById(h.id)
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }}
                        className={`block w-full truncate rounded-lg py-1 text-left text-xs transition ${
                          h.level === 3 ? 'pl-5 pr-2' : h.level === 2 ? 'pl-2.5 pr-2' : 'px-2 font-semibold'
                        } ${
                          isActive
                            ? 'bg-indigo-500/15 font-semibold text-indigo-600 dark:text-indigo-300'
                            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        {h.text}
                      </button>
                    )
                  })}
                </nav>
              </div>
            )}

            {/* Backlinks & Outgoing Connections */}
            <div className="surface-card space-y-4 p-4">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <GitBranch size={13} className="text-cyan-400" />
                  <span>Backlinks ({connections.backlinks.length})</span>
                </p>
                {connections.backlinks.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Link to this doc from other notes using{' '}
                    <code className="text-[11px]">[[{note.title}]]</code>.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {connections.backlinks.map((b) => (
                      <Link
                        key={b.id}
                        to={`/notes/${b.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-cyan-400/50 hover:text-cyan-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:text-cyan-300"
                      >
                        <span className="truncate">{b.title}</span>
                        <ArrowUpRight size={12} className="shrink-0 opacity-60" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {connections.outgoing.length > 0 && (
                <div className="border-t border-slate-200/70 pt-3 dark:border-white/[0.07]">
                  <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Link2 size={13} className="text-indigo-400" />
                    <span>Outgoing ({connections.outgoing.length})</span>
                  </p>
                  <div className="space-y-1.5">
                    {connections.outgoing.map(({ label, note: target }) =>
                      target ? (
                        <Link
                          key={label}
                          to={`/notes/${target.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-400/50 hover:text-indigo-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:text-indigo-300"
                        >
                          <span className="truncate">{target.title}</span>
                          <ArrowUpRight size={12} className="shrink-0 opacity-60" />
                        </Link>
                      ) : (
                        <Link
                          key={label}
                          to={`/notes/new?title=${encodeURIComponent(label)}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-amber-400/40 px-2.5 py-1.5 text-xs text-amber-600 dark:text-amber-300"
                        >
                          <span className="truncate">Create: {label}</span>
                          <FilePlus2 size={12} className="shrink-0" />
                        </Link>
                      ),
                    )}
                  </div>
                </div>
              )}

              {connections.related.length > 0 && (
                <div className="border-t border-slate-200/70 pt-3 dark:border-white/[0.07]">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Related Docs
                  </p>
                  <div className="space-y-1.5">
                    {connections.related.map((rel) => (
                      <Link
                        key={rel.id}
                        to={`/notes/${rel.id}`}
                        className="block truncate rounded-lg px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-indigo-300"
                      >
                        {rel.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Revision History Slide-Over */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-950/65 backdrop-blur-sm"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-slate-200/80 bg-white p-5 shadow-2xl dark:border-white/[0.08] dark:bg-[#0d111a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 dark:border-white/[0.08]">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <History size={16} className="text-indigo-400" />
                <span>Revision Snapshots</span>
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
              {snapshots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300/70 p-6 text-center text-xs text-slate-500 dark:border-white/[0.1] dark:text-slate-400">
                  No previous revisions yet. Every time you edit and save this document, an automatic revision snapshot is stored here.
                </p>
              ) : (
                snapshots.map((snap) => (
                  <div key={snap.id} className="surface-card space-y-2 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {snap.title}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {relativeTime(snap.timestamp)}
                      </span>
                    </div>
                    <p className="line-clamp-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {snap.content.slice(0, 140)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRestoreSnapshot(snap)}
                      className="btn-secondary !px-2.5 !py-1 text-[11px]"
                    >
                      <RotateCcw size={12} />
                      <span>Restore This Revision</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDelete}
        title={`Delete "${note.title}"?`}
        description="This permanently removes the document from your local workspace. Export a Markdown backup first if needed."
        confirmLabel="Delete Document"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteNote(note.id)
          setConfirmDelete(false)
          navigate('/notes')
        }}
      />
    </div>
  )
}
