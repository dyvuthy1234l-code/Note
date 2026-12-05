import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Flame,
  GitBranch,
  Keyboard,
  Link2,
  Play,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import GuideModal from '../components/GuideModal.jsx'
import MarkdownPreview from '../components/MarkdownPreview.jsx'
import { useNotes } from '../context/NotesContext.jsx'
import { getUiText } from '../data/i18n.js'

const STEP_ICONS = [Sparkles, Link2, GitBranch, Keyboard]
const AURA_ICONS = {
  spark: Zap,
  flow: Zap,
  overdrive: Flame,
  monarch: Crown,
}

export default function UserGuide() {
  const { lang, setLang, notes } = useNotes()
  const [copiedId, setCopiedId] = useState('')
  const [tourOpen, setTourOpen] = useState(false)

  const g = getUiText(lang).guide

  const copySnippet = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(key)
      window.setTimeout(() => setCopiedId(''), 1800)
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="space-y-8 pb-6">
      {/* Hero Banner with Bilingual Toggle */}
      <section className="surface-card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
              <BookOpen size={12} />
              <span>{g.badge}</span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {g.title}
            </h1>
            <p className="mt-2 text-sm leading-[1.85] text-slate-600 dark:text-slate-300">
              {g.subtitle}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="btn-primary text-xs"
              >
                <Play size={13} />
                <span>{g.openWalkthrough}</span>
              </button>

              <Link to="/notes/new" className="btn-secondary text-xs">
                <Sparkles size={13} className="text-cyan-400" />
                <span>{g.tryStudio}</span>
              </Link>

              <Link to="/graph" className="btn-secondary text-xs">
                <GitBranch size={13} className="text-indigo-400" />
                <span>{g.tryGraph}</span>
              </Link>
            </div>
          </div>

          {/* Dedicated Bilingual Pill Switcher */}
          <div className="inline-flex shrink-0 items-center self-start rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 shadow-sm dark:border-white/[0.1] dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                lang === 'en'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              English (EN)
            </button>
            <button
              type="button"
              onClick={() => setLang('kh')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                lang === 'kh'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              ភាសាខ្មែរ (KH)
            </button>
          </div>
        </div>
      </section>

      {/* Section 1: 4-Step Interactive Workflow Cards */}
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          {g.quickStartTitle}
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {g.steps.map((step, idx) => {
            const Icon = STEP_ICONS[idx] || Sparkles
            return (
              <div
                key={step.tag}
                className="surface-card-hover flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                      <Icon size={12} />
                      <span>{step.tag}</span>
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-[1.85] text-slate-600 dark:text-slate-400">
                    {step.desc}
                  </p>

                  <ul className="mt-3.5 space-y-1.5">
                    {step.highlights.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-400" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
                  <Link
                    to={step.to}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-300"
                  >
                    <span>{step.cta}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Section 2: Zero-Effort Markdown Cheat Sheet with Live Rendered Preview */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {g.cheatSheetTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {g.cheatSheetSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {g.cheatItems.map((item) => (
            <div key={item.name} className="surface-card flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {item.name}
                </span>
                <button
                  type="button"
                  onClick={() => copySnippet(item.syntax, item.name)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 transition hover:border-indigo-400/60 hover:text-indigo-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300"
                >
                  {copiedId === item.name ? (
                    <Check size={11} className="text-emerald-400" />
                  ) : (
                    <Copy size={11} />
                  )}
                  <span>{copiedId === item.name ? g.copied : g.copy}</span>
                </button>
              </div>

              <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200/70 dark:divide-white/[0.06] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <pre className="m-0 overflow-x-auto bg-slate-950/[0.03] p-3.5 font-mono text-[11px] leading-relaxed text-indigo-700 dark:bg-[#070a12] dark:text-cyan-300">
                  {item.syntax}
                </pre>
                <div className="p-3.5 text-xs">
                  <MarkdownPreview
                    content={item.syntax}
                    allNotes={notes}
                    className="!text-xs [&_.callout-box]:!my-0 [&_.callout-box]:!p-2.5 [&_.wiki-code-shell]:!my-0 [&_h2]:!my-0 [&_h2]:!text-sm [&_table]:!text-[11px]"
                  />
                </div>
              </div>

              <p className="border-t border-slate-100 px-4 py-2 text-[11px] leading-relaxed text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Aura Farming Rank Tiers */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {g.auraTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {g.auraSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {g.auraTiers.map((tier) => {
            const Icon = AURA_ICONS[tier.id] || Zap
            return (
              <div key={tier.id} className="surface-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold ${tier.cls}`}
                  >
                    <Icon size={12} />
                    <span>{tier.name}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{tier.xp}</span>
                </div>
                <p className="mt-2.5 text-xs leading-[1.8] text-slate-600 dark:text-slate-300">
                  {tier.desc}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Section 4: Keyboard Shortcuts + Local-First Privacy */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="surface-card p-5 lg:col-span-8">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Keyboard size={16} className="text-indigo-400" />
            <span>{g.shortcutsTitle}</span>
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {g.shortcuts.map(([shortcut, label]) => (
              <div
                key={shortcut}
                className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
              >
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {label}
                </span>
                <kbd className="kbd-chip">{shortcut}</kbd>
              </div>
            ))}
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <ShieldCheck size={20} />
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              {g.faqTitle}
            </h2>
            <p className="mt-2 text-xs leading-[1.85] text-slate-600 dark:text-slate-300">
              {g.faqBody}
            </p>
          </div>

          <Link to="/settings" className="btn-secondary mt-5 w-full text-xs">
            <span>Settings & JSON Backup</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </section>

      <GuideModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  )
}
