import {
  FilePlus2,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import NoteCard from '../components/NoteCard.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { extractWikilinks } from '../utils/wikilinks.js'

const STATUS_OPTIONS = [
  { id: 'all', label: 'All Statuses' },
  { id: 'mastered', label: 'Mastered' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'needs_review', label: 'Needs Review' },
]

export default function Notes() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { notes, subjects, togglePinned, toggleFavorite } = useNotes()

  const activeSubject = searchParams.get('subject') || 'all'
  const activeStatus = searchParams.get('status') || 'all'
  const onlyFavorites = searchParams.get('favorite') === 'true'
  const activeTag = searchParams.get('tag') || ''

  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('updated')
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('mydevwiki.listView') || 'grid')

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const allTags = useMemo(() => {
    const counts = new Map()
    for (const n of notes) {
      for (const t of n.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [notes])

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setQuery('')
    setSearchParams({}, { replace: true })
  }

  const toggleView = (mode) => {
    setViewMode(mode)
    localStorage.setItem('mydevwiki.listView', mode)
  }

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = notes.filter((n) => {
      if (activeSubject !== 'all' && n.subjectId !== activeSubject) return false
      if (activeStatus !== 'all' && n.status !== activeStatus) return false
      if (onlyFavorites && !(n.isFavorite ?? n.favorite)) return false
      if (activeTag && !(n.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase())) {
        return false
      }
      if (!q) return true
      return (
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        (n.tags || []).some((t) => t.toLowerCase().includes(q))
      )
    })

    return list.sort((a, b) => {
      const aPin = (a.isPinned ?? a.pinned) ? 1 : 0
      const bPin = (b.isPinned ?? b.pinned) ? 1 : 0
      if (aPin !== bPin) return bPin - aPin

      if (sortBy === 'links') {
        return extractWikilinks(b.content).length - extractWikilinks(a.content).length
      }
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'reading') return (b.readingTime || 1) - (a.readingTime || 1)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  }, [notes, activeSubject, activeStatus, onlyFavorites, activeTag, query, sortBy])

  const hasFilters =
    activeSubject !== 'all' || activeStatus !== 'all' || onlyFavorites || Boolean(activeTag) || Boolean(query)

  const headerTitle = onlyFavorites
    ? 'Starred Engineering Docs'
    : activeStatus === 'needs_review'
      ? 'Spaced-Repetition Review Queue'
      : activeSubject !== 'all'
        ? subjectMap.get(activeSubject)?.name || 'Domain Library'
        : 'All Engineering Documents'

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {headerTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showing <strong className="text-slate-800 dark:text-slate-200">{filteredNotes.length}</strong> of{' '}
            {notes.length} local-first engineering docs.
          </p>
        </div>

        <Link to="/notes/new" className="btn-primary text-xs">
          <FilePlus2 size={14} />
          <span>New Document</span>
        </Link>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="surface-card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, excerpt, or #tag…"
              className="input !py-2 !pl-9 text-xs"
            />
          </div>

          <select
            value={activeSubject}
            onChange={(e) => updateParam('subject', e.target.value)}
            className="input !w-auto !py-2 text-xs"
            aria-label="Filter by domain"
          >
            <option value="all">All Domains</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={activeStatus}
            onChange={(e) => updateParam('status', e.target.value)}
            className="input !w-auto !py-2 text-xs"
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <SlidersHorizontal size={13} className="text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input !w-auto !py-2 text-xs"
              aria-label="Sort documents"
            >
              <option value="updated">Recently Updated</option>
              <option value="links">Most Connected</option>
              <option value="title">Title (A–Z)</option>
              <option value="reading">Reading Time</option>
            </select>
          </div>

          <div className="flex items-center rounded-xl border border-slate-200/80 p-0.5 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => toggleView('grid')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => toggleView('list')}
              className={`rounded-lg p-1.5 transition ${
                viewMode === 'list'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
              aria-label="List view"
            >
              <List size={14} />
            </button>
          </div>
        </div>

        {/* Tag Pills + Clear */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {allTags.map(([tag, count]) => {
              const selected = activeTag.toLowerCase() === tag.toLowerCase()
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => updateParam('tag', selected ? '' : tag)}
                  className={`rounded-lg border px-2 py-0.5 font-mono text-[11px] transition ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/20 font-semibold text-indigo-600 dark:text-indigo-200'
                      : 'border-slate-200/80 bg-slate-50 text-slate-600 hover:border-indigo-400/50 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-slate-400'
                  }`}
                >
                  #{tag} <span className="opacity-55">{count}</span>
                </button>
              )
            })}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <X size={12} />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      {filteredNotes.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center px-6 py-16 text-center">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            No matching engineering documents
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Adjust your filters or spin up a fresh spec right now.
          </p>
          <div className="mt-4 flex gap-2">
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary text-xs">
                Reset Filters
              </button>
            )}
            <Link to="/notes/new" className="btn-primary text-xs">
              <FilePlus2 size={14} />
              <span>Create Document</span>
            </Link>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="space-y-2.5">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              subject={subjectMap.get(note.subjectId)}
              onTogglePin={togglePinned}
              onToggleFavorite={toggleFavorite}
              compact
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              subject={subjectMap.get(note.subjectId)}
              onTogglePin={togglePinned}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  )
}
