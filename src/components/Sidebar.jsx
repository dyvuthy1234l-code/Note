import {
  BookMarked,
  BookOpen,
  Clock,
  FilePlus2,
  FileText,
  GitBranch,
  LayoutDashboard,
  LogIn,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { appConfig } from '../config.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { getUiText } from '../data/i18n.js'
import { getSubjectIcon } from '../data/subjects.js'
import ConfirmModal from './ConfirmModal.jsx'

const DOMAIN_COLORS = [
  '#38bdf8',
  '#818cf8',
  '#10b981',
  '#14b8a6',
  '#a78bfa',
  '#f43f5e',
  '#f59e0b',
]

export default function Sidebar({ mobileOpen, onCloseMobile, onOpenPalette }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { notes, subjects, lang, totalWikilinks, createSubject, deleteSubject } = useNotes()
  const tNav = getUiText(lang).nav

  const [addingDomain, setAddingDomain] = useState(false)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(DOMAIN_COLORS[0])
  const [domainError, setDomainError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const searchParams = new URLSearchParams(location.search)
  const activeSubject = searchParams.get('subject')
  const activeStatus = searchParams.get('status')
  const isFavorites = searchParams.get('favorite') === 'true'

  const reviewCount = notes.filter((n) => n.status === 'needs_review').length
  const starredCount = notes.filter((n) => n.isFavorite ?? n.favorite).length

  const handleAddDomain = (e) => {
    e.preventDefault()
    try {
      setDomainError('')
      const created = createSubject({ name: newName, color: newColor })
      setNewName('')
      setAddingDomain(false)
      navigate(`/notes?subject=${created.id}`)
      onCloseMobile?.()
    } catch (err) {
      setDomainError(err.message)
    }
  }

  const navItemClass = (active) =>
    `group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
      active
        ? 'bg-indigo-600/12 text-indigo-700 font-semibold dark:bg-indigo-500/15 dark:text-white'
        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-100'
    }`

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200/80 bg-white/95 dark:border-white/[0.07] dark:bg-[#0b0e16]">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-3.5 dark:border-white/[0.07]">
        <Link
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25">
            <BookMarked size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                {appConfig.appName}
              </span>
              <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-600 dark:text-indigo-300">
                {appConfig.appVersion}
              </span>
            </div>
            <p className="truncate text-[10px] font-medium text-slate-500 dark:text-slate-400">
              {appConfig.appSubtitle}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={16} />
        </button>
      </div>

      {/* Quick Search & New Doc */}
      <div className="space-y-2 px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.()
            onOpenPalette?.()
          }}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-2 text-xs text-slate-500 transition hover:border-indigo-400/50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400 dark:hover:text-slate-200"
        >
          <span className="inline-flex items-center gap-2">
            <Search size={13} />
            <span>{tNav.quickSearch}</span>
          </span>
          <kbd className="kbd-chip">Ctrl K</kbd>
        </button>

        <Link
          to="/notes/new"
          onClick={onCloseMobile}
          className="btn-primary w-full py-2 text-xs"
        >
          <FilePlus2 size={14} />
          <span>{tNav.newDoc}</span>
        </Link>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Workspace Navigation">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {tNav.workspace}
          </p>

          <NavLink
            to="/dashboard"
            onClick={onCloseMobile}
            className={({ isActive }) => navItemClass(isActive)}
          >
            <span className="inline-flex items-center gap-2.5">
              <LayoutDashboard size={15} />
              <span>{tNav.dashboard}</span>
            </span>
          </NavLink>

          <Link
            to="/notes"
            onClick={onCloseMobile}
            className={navItemClass(
              location.pathname === '/notes' && !activeSubject && !activeStatus && !isFavorites,
            )}
          >
            <span className="inline-flex items-center gap-2.5">
              <FileText size={15} />
              <span>{tNav.allDocs}</span>
            </span>
            <span className="font-mono text-[10px] text-slate-400">{notes.length}</span>
          </Link>

          <NavLink
            to="/graph"
            onClick={onCloseMobile}
            className={({ isActive }) => navItemClass(isActive)}
          >
            <span className="inline-flex items-center gap-2.5">
              <GitBranch size={15} className="text-indigo-400" />
              <span>{tNav.graph}</span>
            </span>
            <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-500 dark:text-indigo-300">
              {totalWikilinks}
            </span>
          </NavLink>

          <Link
            to="/notes?favorite=true"
            onClick={onCloseMobile}
            className={navItemClass(location.pathname === '/notes' && isFavorites)}
          >
            <span className="inline-flex items-center gap-2.5">
              <Star size={15} />
              <span>{tNav.starred}</span>
            </span>
            {starredCount > 0 && (
              <span className="font-mono text-[10px] text-slate-400">{starredCount}</span>
            )}
          </Link>

          <Link
            to="/notes?status=needs_review"
            onClick={onCloseMobile}
            className={navItemClass(location.pathname === '/notes' && activeStatus === 'needs_review')}
          >
            <span className="inline-flex items-center gap-2.5">
              <Clock size={15} />
              <span>{tNav.review}</span>
            </span>
            {reviewCount > 0 && (
              <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-500 dark:text-rose-300">
                {reviewCount}
              </span>
            )}
          </Link>

          <NavLink
            to="/guide"
            onClick={onCloseMobile}
            className={({ isActive }) => navItemClass(isActive)}
          >
            <span className="inline-flex items-center gap-2.5">
              <BookOpen size={15} className="text-cyan-400" />
              <span>{tNav.guide}</span>
            </span>
            <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-cyan-600 dark:text-cyan-300">
              EN/ខ្មែរ
            </span>
          </NavLink>
        </div>

        {/* Engineering Domains */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-3 pb-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {tNav.domains}
            </p>
            <button
              type="button"
              onClick={() => {
                setAddingDomain((v) => !v)
                setDomainError('')
              }}
              className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-500 dark:hover:bg-white/[0.06]"
              aria-label="Add engineering domain"
            >
              <Plus size={13} />
            </button>
          </div>

          {addingDomain && (
            <form
              onSubmit={handleAddDomain}
              className="mb-2 rounded-xl border border-slate-200/80 bg-slate-50/90 p-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Cloud & K8s"
                className="input !py-1.5 text-xs"
                autoFocus
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {DOMAIN_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      className={`h-4 w-4 rounded-full transition ${
                        newColor === c ? 'ring-2 ring-white ring-offset-1 ring-offset-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Select color ${c}`}
                    />
                  ))}
                </div>
                <button type="submit" className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-500">
                  Add
                </button>
              </div>
              {domainError && <p className="mt-1.5 text-[11px] text-rose-400">{domainError}</p>}
            </form>
          )}

          {subjects.map((subj) => {
            const Icon = getSubjectIcon(subj.iconName)
            const count = notes.filter((n) => n.subjectId === subj.id).length
            const isSelected = location.pathname === '/notes' && activeSubject === subj.id

            return (
              <div key={subj.id} className="group relative flex items-center">
                <Link
                  to={`/notes?subject=${subj.id}`}
                  onClick={onCloseMobile}
                  className={`flex flex-1 items-center justify-between gap-2 rounded-xl py-1.5 pl-2.5 pr-3 text-[13px] transition ${
                    isSelected
                      ? 'bg-slate-100 font-semibold text-slate-900 dark:bg-white/[0.08] dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-4 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: subj.color }}
                    />
                    <Icon size={14} style={{ color: subj.color }} className="shrink-0" />
                    <span className="truncate">{subj.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{count}</span>
                </Link>

                {subjects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(subj)}
                    className="mr-1 hidden rounded-md p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 group-hover:inline-flex"
                    aria-label={`Delete ${subj.name}`}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </nav>

      {/* Bottom Workspace Profile + Settings */}
      <div className="border-t border-slate-200/70 p-3 dark:border-white/[0.07]">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 px-2.5 py-2 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 font-mono text-xs font-bold text-white">
              {(user?.username || 'DV').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {user?.username || 'DY VUTHY'}
              </p>
              <p className="flex items-center gap-1 truncate text-[10px] text-emerald-600 dark:text-emerald-400">
                <Sparkles size={10} />
                <span>{user?.isGuestWorkspace ? tNav.liveWorkspace : user?.role || 'Local Vault'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Link
              to="/settings"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              aria-label="Workspace settings"
            >
              <Settings size={14} />
            </Link>
            <Link
              to="/login"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              aria-label="Switch workspace account"
            >
              <LogIn size={14} />
            </Link>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={`Delete "${confirmDelete?.name}"?`}
        description="Documents in this domain will be safely reassigned to another domain — zero notes will be lost."
        confirmLabel="Delete Domain"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) deleteSubject(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />
    </div>
  )

  return (
    <>
      {/* Desktop Rail */}
      <aside className="fixed inset-y-0 left-0 z-[40] hidden w-64 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[50] flex bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        >
          <aside className="h-full w-72 max-w-[85vw]" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
