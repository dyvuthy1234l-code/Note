import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Keyboard,
  Link2,
  Sparkles,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotes } from '../context/NotesContext.jsx'
import { getUiText } from '../data/i18n.js'

const STEP_ICONS = [Sparkles, Link2, GitBranch, Keyboard]

export default function GuideModal({ open, onClose }) {
  const navigate = useNavigate()
  const { lang, setLang } = useNotes()
  const [stepIdx, setStepIdx] = useState(0)

  const g = getUiText(lang).guide
  const steps = g.steps
  const current = steps[stepIdx] || steps[0]
  const StepIcon = STEP_ICONS[stepIdx] || Sparkles

  useEffect(() => {
    if (open) setStepIdx(0)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      else if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(steps.length - 1, i + 1))
      else if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, steps.length])

  if (!open) return null

  const go = (to) => {
    onClose?.()
    navigate(to)
  }

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-400/30 bg-white shadow-2xl dark:bg-[#0d111b]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar with Bilingual EN / ខ្មែរ Switcher */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-500 dark:text-indigo-300">
              <BookOpen size={15} />
            </span>
            <div>
              <h2
                id="guide-modal-title"
                className="text-sm font-bold text-slate-900 dark:text-white"
              >
                {g.modalTitle}
              </h2>
              <p className="font-mono text-[10px] text-slate-400">
                {g.modalStep} {stepIdx + 1} {g.modalOf} {steps.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-white p-0.5 text-[11px] font-bold dark:border-white/[0.1] dark:bg-white/[0.04]">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-md px-2 py-0.5 transition ${
                  lang === 'en'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('kh')}
                className={`rounded-md px-2 py-0.5 transition ${
                  lang === 'kh'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                ខ្មែរ
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 dark:hover:bg-white/[0.08] dark:hover:text-white"
              aria-label="Close guide"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Step Progress Indicator */}
        <div className="grid grid-cols-4 gap-1 px-5 pt-4">
          {steps.map((st, idx) => (
            <button
              key={st.tag}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx <= stepIdx
                  ? 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                  : 'bg-slate-200 dark:bg-white/[0.08]'
              }`}
              aria-label={`Go to step ${idx + 1}`}
            />
          ))}
        </div>

        {/* Step Content */}
        <div className="p-5 sm:p-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
            <StepIcon size={12} />
            <span>{current.tag}</span>
          </div>

          <h3 className="mt-3 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
            {current.title}
          </h3>

          <p className="mt-2 text-sm leading-[1.85] text-slate-600 dark:text-slate-300">
            {current.desc}
          </p>

          <ul className="mt-4 space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
            {current.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
              >
                <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => go(current.to)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-300"
            >
              <span>{current.cta}</span>
              <ArrowRight size={13} />
            </button>

            <button
              type="button"
              onClick={() => go('/guide')}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              {g.fullGuideLink} →
            </button>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between border-t border-slate-200/80 bg-slate-50/60 px-5 py-3 dark:border-white/[0.07] dark:bg-white/[0.02]">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="btn-secondary !py-1.5 text-xs disabled:opacity-40"
          >
            <ArrowLeft size={13} />
            <span>{g.prev}</span>
          </button>

          {stepIdx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              className="btn-primary !py-1.5 text-xs"
            >
              <span>{g.next}</span>
              <ArrowRight size={13} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => go('/notes/new')}
              className="btn-primary !py-1.5 text-xs"
            >
              <Sparkles size={13} />
              <span>{g.finish}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
