import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Flame,
  GitBranch,
  Link2,
  Pin,
  Sparkles,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import KnowledgeGraphCanvas from '../components/KnowledgeGraphCanvas.jsx'
import NoteCard from '../components/NoteCard.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { NOTE_TEMPLATES } from '../data/templates.js'
import { loadStreak } from '../utils/storage.js'
import { computeActivityHeatmap } from '../utils/wikilinks.js'

const HEATMAP_COLORS = [
  'bg-slate-200/70 dark:bg-white/[0.05]',
  'bg-indigo-300/80 dark:bg-indigo-900/80',
  'bg-indigo-400 dark:bg-indigo-700',
  'bg-indigo-500 dark:bg-indigo-500',
  'bg-cyan-400 dark:bg-cyan-400',
]

export default function Dashboard() {
  const navigate = useNavigate()
  const {
    notes,
    subjects,
    lang,
    activityLog,
    totalWikilinks,
    togglePinned,
    toggleFavorite,
  } = useNotes()

  const { streak } = loadStreak()
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const stats = useMemo(() => {
    const mastered = notes.filter((n) => n.status === 'mastered').length
    const masteryPct = notes.length ? Math.round((mastered / notes.length) * 100) : 0
    return { total: notes.length, mastered, masteryPct }
  }, [notes])

  const pinnedNotes = useMemo(
    () => notes.filter((n) => n.isPinned ?? n.pinned).slice(0, 4),
    [notes],
  )

  const reviewQueue = useMemo(
    () => notes.filter((n) => n.status === 'needs_review').slice(0, 4),
    [notes],
  )

  const recentNotes = useMemo(
    () =>
      [...notes]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 4),
    [notes],
  )

  const heatmap = useMemo(
    () => computeActivityHeatmap(notes, activityLog),
    [notes, activityLog],
  )

  const domainBreakdown = useMemo(
    () =>
      subjects
        .map((s) => ({
          ...s,
          count: notes.filter((n) => n.subjectId === s.id).length,
        }))
        .filter((s) => s.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    [notes, subjects],
  )

  return (
    <div className="space-y-6">
      {/* Staff Command Header */}
      <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span>LIVE LOCAL-FIRST WORKSPACE · NO LOGIN REQUIRED</span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Engineering Command Center
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Architecture RFCs, SQL playbooks, incident postmortems, and bidirectional{' '}
            <code className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-xs text-indigo-500 dark:text-indigo-300">
              [[wikilinks]]
            </code>{' '}
            — all persisted offline.
          </p>
        </div>

        {/* 1-Click Engineering Templates + Bilingual User Guide Shortcut */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/guide"
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-500/20 dark:text-cyan-300"
          >
            <BookOpen size={13} />
            <span>{lang === 'kh' ? 'ការណែនាំប្រើប្រាស់' : 'User Guide (EN/ខ្មែរ)'}</span>
          </Link>
          {NOTE_TEMPLATES.slice(0, 3).map((tpl) => (
            <Link
              key={tpl.id}
              to={`/notes/new?template=${tpl.id}`}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-500 dark:text-indigo-300">
                {tpl.badge}
              </span>
              <span>{tpl.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 4 Telemetry KPI Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Engineering Docs</span>
            <FileText size={15} className="text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {stats.total}
            </span>
            <span className="text-xs text-slate-500">across {domainBreakdown.length} domains</span>
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Knowledge Graph Links</span>
            <Link2 size={15} className="text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {totalWikilinks}
            </span>
            <span className="text-xs text-cyan-600 dark:text-cyan-400">bidirectional links</span>
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Mastery Rate</span>
            <CheckCircle2 size={15} className="text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {stats.masteryPct}%
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400">
              {stats.mastered} mastered
            </span>
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Engineering Streak</span>
            <Flame size={15} className="text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {streak}d
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400">continuous logs</span>
          </div>
        </div>
      </section>

      {/* Hero Split: Live Knowledge Graph + Activity Heatmap & Domain Mastery */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive Mini Knowledge Graph */}
        <div className="surface-card flex flex-col p-4 sm:p-5 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <GitBranch size={15} className="text-indigo-400" />
                <span>Live Knowledge Graph</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Drag nodes, hover to spotlight connections, or click any doc to open.
              </p>
            </div>
            <Link to="/graph" className="btn-secondary !px-3 !py-1.5 text-xs">
              <span>Full Graph</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <KnowledgeGraphCanvas
            notes={notes}
            subjects={subjects}
            includeSubjects={false}
            compact
            height={285}
            onSelectNode={(node) => {
              if (node.kind === 'note' && node.note) navigate(`/notes/${node.note.id}`)
              else if (node.kind === 'subject' && node.subject) {
                navigate(`/notes?subject=${node.subject.id}`)
              }
            }}
          />
        </div>

        {/* Right Telemetry Column: Heatmap + Domain Bars */}
        <div className="flex flex-col gap-5 xl:col-span-5">
          {/* 12-Week Activity Heatmap */}
          <div className="surface-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                12-Week Knowledge Activity
              </h2>
              <span className="font-mono text-[10px] text-slate-400">84 DAYS</span>
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              {heatmap.map((cell) => (
                <div
                  key={cell.date}
                  title={`${cell.date}: ${cell.count} updates`}
                  className={`aspect-square rounded-[4px] transition ${HEATMAP_COLORS[cell.level]}`}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-400">
              <span>Less</span>
              {HEATMAP_COLORS.map((cls, i) => (
                <span key={i} className={`h-2.5 w-2.5 rounded-[3px] ${cls}`} />
              ))}
              <span>More</span>
            </div>
          </div>

          {/* Domain Coverage Bars */}
          <div className="surface-card flex-1 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Domain Coverage
              </h2>
              <Link
                to="/notes"
                className="text-xs font-medium text-indigo-500 hover:text-indigo-400"
              >
                View all
              </Link>
            </div>
            <div className="space-y-2.5">
              {domainBreakdown.map((domain) => {
                const pct = notes.length ? Math.round((domain.count / notes.length) * 100) : 0
                return (
                  <Link
                    key={domain.id}
                    to={`/notes?subject=${domain.id}`}
                    className="group block"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 group-hover:text-indigo-500 dark:text-slate-300 dark:group-hover:text-white">
                        {domain.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {domain.count} {domain.count === 1 ? 'doc' : 'docs'} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.max(8, pct)}%`, backgroundColor: domain.color }}
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Architecture Docs */}
      {pinnedNotes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Pin size={15} className="text-indigo-400" />
              <span>Pinned Architecture Docs</span>
            </h2>
            <Link
              to="/notes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:text-indigo-400"
            >
              <span>Browse library</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {pinnedNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                subject={subjectMap.get(note.subjectId)}
                onTogglePin={togglePinned}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Bottom Split: Spaced-Repetition Review Queue + Recently Updated */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles size={15} className="text-rose-400" />
              <span>Needs Review Queue</span>
            </h2>
            <Link
              to="/notes?status=needs_review"
              className="text-xs font-semibold text-rose-500 hover:text-rose-400"
            >
              Open queue →
            </Link>
          </div>
          {reviewQueue.length === 0 ? (
            <div className="surface-card p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              All documents are up to date — zero pending review items!
            </div>
          ) : (
            <div className="space-y-2.5">
              {reviewQueue.map((note) => (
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
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Clock size={15} className="text-cyan-400" />
              <span>Recently Updated</span>
            </h2>
            <Link
              to="/notes/new"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:text-indigo-400"
            >
              <FilePlus2 size={13} />
              <span>Write doc</span>
            </Link>
          </div>
          <div className="space-y-2.5">
            {recentNotes.map((note) => (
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
        </div>
      </section>
    </div>
  )
}
