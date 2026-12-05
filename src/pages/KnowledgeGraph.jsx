import {
  ArrowUpRight,
  Clock,
  FilePlus2,
  GitBranch,
  Hash,
  Layers,
  Link2,
  Search,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import KnowledgeGraphCanvas from '../components/KnowledgeGraphCanvas.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { computeNoteConnections } from '../utils/wikilinks.js'

export default function KnowledgeGraph() {
  const navigate = useNavigate()
  const { notes, subjects } = useNotes()
  const [includeSubjects, setIncludeSubjects] = useState(true)
  const [includeTags, setIncludeTags] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedNoteId, setSelectedNoteId] = useState(() => notes[0]?.id || null)

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return notes
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (n.tags || []).some((t) => t.toLowerCase().includes(q)),
    )
  }, [notes, searchQuery])

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || null,
    [notes, filteredNotes, selectedNoteId],
  )

  const connections = useMemo(
    () => computeNoteConnections(selectedNote, notes),
    [selectedNote, notes],
  )

  const selectedDomain = subjects.find((s) => s.id === selectedNote?.subjectId)

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            <GitBranch size={22} className="text-indigo-400" />
            <span>Interactive Knowledge Graph</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Force-directed topology of your engineering docs, domains, and bidirectional{' '}
            <code className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-xs text-indigo-500 dark:text-indigo-300">
              [[wikilinks]]
            </code>
            . Drag nodes, scroll to zoom, or click to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter nodes…"
              className="input !py-1.5 !pl-8 !w-44 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setIncludeSubjects((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              includeSubjects
                ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                : 'border-slate-200 text-slate-600 dark:border-white/[0.08] dark:text-slate-400'
            }`}
          >
            <Layers size={13} />
            <span>Domains</span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeTags((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              includeTags
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-slate-200 text-slate-600 dark:border-white/[0.08] dark:text-slate-400'
            }`}
          >
            <Hash size={13} />
            <span>Shared Tags</span>
          </button>
        </div>
      </div>

      {/* Main Split: Graph Canvas + Node Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="surface-card p-3 xl:col-span-8">
          <KnowledgeGraphCanvas
            notes={filteredNotes}
            subjects={subjects}
            includeSubjects={includeSubjects}
            includeTags={includeTags}
            highlightId={selectedNote?.id || null}
            height={560}
            onSelectNode={(node) => {
              if (node.kind === 'note' && node.note) {
                setSelectedNoteId(node.note.id)
              } else if (node.kind === 'subject' && node.subject) {
                navigate(`/notes?subject=${node.subject.id}`)
              }
            }}
          />
        </div>

        {/* Right Node Inspector */}
        <aside className="surface-card flex flex-col p-5 xl:col-span-4">
          {selectedNote ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: `${selectedDomain?.color || '#818cf8'}1a`,
                    color: selectedDomain?.color || '#818cf8',
                  }}
                >
                  {selectedDomain?.name || selectedNote.category}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                  <Clock size={12} />
                  {selectedNote.readingTime} min read
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900 dark:text-white">
                {selectedNote.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {selectedNote.excerpt}
              </p>

              {/* Tags */}
              {selectedNote.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {selectedNote.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Outgoing Wikilinks */}
              <div className="mt-5 space-y-2 border-t border-slate-200/70 pt-4 dark:border-white/[0.07]">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Link2 size={12} className="text-indigo-400" />
                  Outgoing Links ({connections.outgoing.length})
                </p>
                {connections.outgoing.length === 0 ? (
                  <p className="text-xs text-slate-500">No outgoing [[wikilinks]] yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {connections.outgoing.map(({ label, note: target }) =>
                      target ? (
                        <button
                          key={label}
                          type="button"
                          onClick={() => setSelectedNoteId(target.id)}
                          className="flex w-full items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-400/50 hover:text-indigo-600 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:text-indigo-300"
                        >
                          <span className="truncate">{target.title}</span>
                          <ArrowUpRight size={13} className="shrink-0 opacity-60" />
                        </button>
                      ) : (
                        <Link
                          key={label}
                          to={`/notes/new?title=${encodeURIComponent(label)}`}
                          className="flex items-center justify-between rounded-lg border border-dashed border-amber-400/40 px-2.5 py-1.5 text-xs text-amber-600 dark:text-amber-300"
                        >
                          <span className="truncate">Create: {label}</span>
                          <FilePlus2 size={12} />
                        </Link>
                      ),
                    )}
                  </div>
                )}
              </div>

              {/* Incoming Backlinks */}
              <div className="mt-4 flex-1 space-y-2 border-t border-slate-200/70 pt-4 dark:border-white/[0.07]">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <GitBranch size={12} className="text-cyan-400" />
                  Referenced By ({connections.backlinks.length})
                </p>
                {connections.backlinks.length === 0 ? (
                  <p className="text-xs text-slate-500">No incoming backlinks yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {connections.backlinks.map((src) => (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => setSelectedNoteId(src.id)}
                        className="flex w-full items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50/70 px-2.5 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-cyan-400/50 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-slate-200"
                      >
                        <span className="truncate">{src.title}</span>
                        <ArrowUpRight size={13} className="shrink-0 opacity-60" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex gap-2 border-t border-slate-200/70 pt-4 dark:border-white/[0.07]">
                <Link to={`/notes/${selectedNote.id}`} className="btn-primary flex-1 text-xs">
                  <span>Open Document</span>
                  <ArrowUpRight size={14} />
                </Link>
                <Link
                  to={`/notes/${selectedNote.id}/edit`}
                  className="btn-secondary text-xs"
                >
                  Edit
                </Link>
              </div>
            </>
          ) : (
            <div className="my-auto text-center text-sm text-slate-500">
              Select a node in the graph to inspect its metadata and links.
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
