import { Clock, Link2, Pin, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getSubjectIcon } from '../data/subjects.js'
import { relativeTime } from '../utils/formatters.js'
import { extractWikilinks } from '../utils/wikilinks.js'

const STATUS_META = {
  mastered: { label: 'Mastered', cls: 'badge-status-mastered', dot: 'bg-emerald-400' },
  needs_review: { label: 'Needs Review', cls: 'badge-status-needs_review', dot: 'bg-rose-400' },
  in_progress: { label: 'In Progress', cls: 'badge-status-in_progress', dot: 'bg-amber-400' },
}

export default function NoteCard({
  note,
  subject,
  onTogglePin,
  onToggleFavorite,
  compact = false,
}) {
  const Icon = getSubjectIcon(subject?.iconName)
  const color = subject?.color || '#818cf8'
  const statusInfo = STATUS_META[note.status] || STATUS_META.in_progress
  const linksCount = extractWikilinks(note.content).length
  const isPinned = Boolean(note.isPinned ?? note.pinned)
  const isFavorite = Boolean(note.isFavorite ?? note.favorite)

  if (compact) {
    return (
      <div className="surface-card-hover group flex items-center justify-between gap-4 px-4 py-3">
        <Link to={`/notes/${note.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color}1c`, color }}
          >
            <Icon size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
              {note.title}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span style={{ color }}>{subject?.name || note.category}</span>
              <span>·</span>
              <span>{relativeTime(note.updatedAt)}</span>
              <span>·</span>
              <span>{note.readingTime} min</span>
              {linksCount > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-indigo-500 dark:text-indigo-400">
                    <Link2 size={10} /> {linksCount} links
                  </span>
                </>
              )}
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <span className={`hidden sm:inline-flex ${statusInfo.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
            {statusInfo.label}
          </span>
          {onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(note.id)}
              className={`rounded-lg p-1.5 transition ${
                isPinned
                  ? 'bg-indigo-500/15 text-indigo-500'
                  : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
              aria-label="Toggle pin"
            >
              <Pin size={13} />
            </button>
          )}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(note.id)}
              className={`rounded-lg p-1.5 transition ${
                isFavorite
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
              aria-label="Toggle star"
            >
              <Star size={13} className={isFavorite ? 'fill-current' : ''} />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <article className="surface-card-hover group relative flex h-full flex-col overflow-hidden">
      {/* Domain color hairline */}
      <div
        className="h-[2px] w-full opacity-80"
        style={{ background: `linear-gradient(90deg, ${color}, transparent)` }}
      />

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Top Row: Domain + Pin/Star */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold"
            style={{ backgroundColor: `${color}18`, color }}
          >
            <Icon size={12} />
            <span className="truncate max-w-[140px]">{subject?.name || note.category}</span>
          </span>

          <div className="flex items-center gap-1">
            {onTogglePin && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  onTogglePin(note.id)
                }}
                className={`rounded-lg p-1.5 transition ${
                  isPinned
                    ? 'bg-indigo-500/15 text-indigo-500 dark:text-indigo-400'
                    : 'text-slate-400 opacity-60 hover:bg-slate-100 hover:opacity-100 dark:hover:bg-white/[0.06]'
                }`}
                aria-label="Toggle pin"
              >
                <Pin size={13} />
              </button>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  onToggleFavorite(note.id)
                }}
                className={`rounded-lg p-1.5 transition ${
                  isFavorite
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'text-slate-400 opacity-60 hover:bg-slate-100 hover:opacity-100 dark:hover:bg-white/[0.06]'
                }`}
                aria-label="Toggle star"
              >
                <Star size={13} className={isFavorite ? 'fill-current' : ''} />
              </button>
            )}
          </div>
        </div>

        {/* Title & Excerpt */}
        <Link to={`/notes/${note.id}`} className="mt-3 block flex-1">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
            {note.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {note.excerpt}
          </p>
        </Link>

        {/* Tags */}
        {note.tags?.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {note.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-white/[0.07] dark:bg-white/[0.04] dark:text-slate-400"
              >
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="font-mono text-[10px] text-slate-400">
                +{note.tags.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Footer Telemetry */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
          <span className={statusInfo.cls}>
            <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
            {statusInfo.label}
          </span>

          <div className="flex items-center gap-2.5 font-mono text-[10px]">
            {linksCount > 0 && (
              <span className="inline-flex items-center gap-1 text-indigo-500 dark:text-indigo-400">
                <Link2 size={11} />
                {linksCount}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock size={11} />
              {note.readingTime}m
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
