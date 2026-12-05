import { FilePlus2, GitBranch, HelpCircle, Menu, Moon, Search, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import CommandPalette from '../components/CommandPalette.jsx'
import GuideModal from '../components/GuideModal.jsx'
import Sidebar from '../components/Sidebar.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { getUiText } from '../data/i18n.js'

export default function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { settings, lang, setLang, toggleTheme } = useNotes()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const tTop = getUiText(lang).topbar

  // Global Staff-Engineer Shortcuts: Ctrl+K (Palette), Ctrl+N (New), Ctrl+G (Graph), Ctrl+D (Dashboard)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const key = e.key.toLowerCase()
      const tag = document.activeElement?.tagName?.toLowerCase()
      const isTyping = tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable

      if (key === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      } else if (!isTyping && key === 'g') {
        e.preventDefault()
        navigate('/graph')
      } else if (!isTyping && key === 'n') {
        e.preventDefault()
        navigate('/notes/new')
      } else if (!isTyping && key === 'd') {
        e.preventDefault()
        navigate('/dashboard')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate])

  const routeLabel = (() => {
    if (location.pathname.startsWith('/graph')) return tTop.routes.graph
    if (location.pathname.startsWith('/guide')) return tTop.routes.guide
    if (location.pathname.startsWith('/notes/new')) return tTop.routes.studio
    if (location.pathname.includes('/edit')) return tTop.routes.edit
    if (location.pathname.startsWith('/notes/')) return tTop.routes.reader
    if (location.pathname.startsWith('/notes')) return tTop.routes.notes
    if (location.pathname.startsWith('/settings')) return tTop.routes.settings
    return tTop.routes.dashboard
  })()

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenPalette={() => setPaletteOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-[30] flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#080a10]/80 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="icon-btn !h-8 !w-8 shrink-0 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={16} />
            </button>
            <div className="flex min-w-0 items-center gap-2 overflow-hidden text-xs">
              <span className="hidden shrink-0 font-mono text-slate-400 sm:inline">mydevwiki /</span>
              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                {routeLabel}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2.5 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-1.5 text-xs text-slate-500 transition hover:border-indigo-400/50 hover:text-slate-900 dark:border-white/[0.09] dark:bg-white/[0.04] dark:text-slate-400 dark:hover:text-slate-100 md:inline-flex"
            >
              <Search size={13} />
              <span>{tTop.searchPlaceholder}</span>
              <kbd className="kbd-chip">Ctrl K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="icon-btn !h-8 !w-8 md:hidden"
              aria-label="Open command palette"
            >
              <Search size={15} />
            </button>

            {/* EN / ខ្មែរ Bilingual Toggle */}
            <div
              className="inline-flex items-center rounded-xl border border-slate-200/90 bg-slate-50/90 p-0.5 text-[11px] font-bold dark:border-white/[0.09] dark:bg-white/[0.04]"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'en'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('kh')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'kh'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="btn-secondary !px-2.5 !py-1.5 text-xs"
              aria-label="Open interactive user guide"
            >
              <HelpCircle size={14} className="text-cyan-400" />
              <span className="hidden sm:inline">{tTop.guideBtn}</span>
            </button>

            <Link
              to="/graph"
              className="btn-secondary hidden !px-2.5 !py-1.5 text-xs lg:inline-flex"
            >
              <GitBranch size={13} className="text-indigo-400" />
              <span>{tTop.graphBtn}</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="icon-btn !h-8 !w-8"
              aria-label="Toggle color theme"
            >
              {settings.theme === 'light' ? (
                <Moon size={15} className="text-indigo-500" />
              ) : (
                <Sun size={15} className="text-amber-400" />
              )}
            </button>

            <Link to="/notes/new" className="btn-primary !px-3 !py-1.5 text-xs">
              <FilePlus2 size={14} />
              <span className="hidden sm:inline">{tTop.newDocBtn}</span>
            </Link>
          </div>
        </header>

        {/* Main Workspace Surface */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
