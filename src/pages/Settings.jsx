import { Download, Moon, Sparkles, Sun, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import ConfirmModal from '../components/ConfirmModal.jsx'
import { useNotes } from '../context/NotesContext.jsx'

export default function Settings() {
  const {
    notes,
    subjects,
    settings,
    totalWikilinks,
    updateSettings,
    restoreDemoNotes,
    resetWorkspace,
    importNotes,
  } = useNotes()

  const fileRef = useRef(null)
  const [feedback, setFeedback] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)

  const exportNotes = () => {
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
    setFeedback('✓ Workspace JSON backup downloaded.')
  }

  const handleImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result)
        const imported = parsed.notes ?? (Array.isArray(parsed) ? parsed : [])
        if (!imported.length) {
          setFeedback('✗ No documents found in this JSON file.')
          return
        }
        const added = importNotes(imported)
        setFeedback(`✓ Successfully imported ${added} new documents!`)
      } catch {
        setFeedback('✗ Invalid JSON format. Please use a MyDevWiki backup file.')
      }
    }
    reader.readAsText(file)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Configure MyDevWiki appearance, document defaults, backups, and keyboard shortcuts.
        </p>
      </div>

      {/* Appearance */}
      <section className="surface-card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Switch between Obsidian Dark and Clean Light studio surfaces.
          </p>
        </div>

        <div className="grid max-w-md grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-xs font-bold transition ${
              settings.theme === 'light'
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]'
            }`}
          >
            <Sun size={16} className="text-amber-500" />
            <span>Clean Light</span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`flex items-center justify-center gap-2 rounded-xl border p-3.5 text-xs font-bold transition ${
              settings.theme !== 'light'
                ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]'
            }`}
          >
            <Moon size={16} className="text-indigo-400" />
            <span>Obsidian Dark</span>
          </button>
        </div>
      </section>

      {/* Defaults */}
      <section className="surface-card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Document Defaults</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Default engineering domain and review status for newly created documents.
          </p>
        </div>

        <div className="grid max-w-lg gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Default Domain
            </label>
            <select
              value={settings.defaultSubject || 'system-design'}
              onChange={(e) => updateSettings({ defaultSubject: e.target.value })}
              className="input text-xs"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Default Status
            </label>
            <select
              value={settings.defaultStatus || 'in_progress'}
              onChange={(e) => updateSettings({ defaultStatus: e.target.value })}
              className="input text-xs"
            >
              <option value="in_progress">In Progress</option>
              <option value="needs_review">Needs Review</option>
              <option value="mastered">Mastered</option>
            </select>
          </div>
        </div>
      </section>

      {/* Data & Backup */}
      <section className="surface-card space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Local-First Data & Backups
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            All documents, domains, and revision snapshots are persisted locally offline.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" className="btn-primary text-xs" onClick={exportNotes}>
            <Download size={14} />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={14} />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImport}
          />

          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => {
              const count = restoreDemoNotes()
              setFeedback(`✓ Restored ${count} interconnected Staff-Engineer demo documents.`)
            }}
          >
            <Sparkles size={14} className="text-indigo-400" />
            <span>Restore Staff Demo Docs</span>
          </button>

          <button
            type="button"
            className="btn-ghost ml-auto text-xs text-rose-500 hover:bg-rose-500/10"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={14} />
            <span>Clear All Docs</span>
          </button>
        </div>

        {feedback && (
          <p
            className={`rounded-xl border p-3 text-xs font-semibold ${
              feedback.startsWith('✓')
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
            }`}
          >
            {feedback}
          </p>
        )}
      </section>

      {/* Keyboard Shortcuts */}
      <section className="surface-card space-y-3 p-5 sm:p-6">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Global Keyboard Shortcuts
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['Ctrl + K', 'Command Palette'],
            ['Ctrl + G', 'Knowledge Graph'],
            ['Ctrl + N', 'New Document'],
            ['Ctrl + D', 'Command Center'],
            ['Ctrl + S', 'Save Document'],
            ['/  or  [[', 'Slash Menu / Wikilinks'],
          ].map(([shortcut, label]) => (
            <div
              key={shortcut}
              className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.02]"
            >
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {label}
              </span>
              <kbd className="kbd-chip">{shortcut}</kbd>
            </div>
          ))}
        </div>
      </section>

      {/* Storage Telemetry */}
      <section className="surface-card p-5 sm:p-6">
        <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Workspace Telemetry
        </h2>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-slate-200/70 p-3 dark:border-white/[0.07]">
            <p className="font-mono text-lg font-bold text-indigo-500 dark:text-indigo-400">
              {notes.length}
            </p>
            <p className="text-xs text-slate-400">Total Docs</p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3 dark:border-white/[0.07]">
            <p className="font-mono text-lg font-bold text-cyan-500 dark:text-cyan-400">
              {totalWikilinks}
            </p>
            <p className="text-xs text-slate-400">Wikilinks</p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3 dark:border-white/[0.07]">
            <p className="font-mono text-lg font-bold text-emerald-500 dark:text-emerald-400">
              {(new Blob([JSON.stringify(notes)]).size / 1024).toFixed(1)} KB
            </p>
            <p className="text-xs text-slate-400">Local Vault</p>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={confirmClear}
        title="Clear all workspace documents?"
        description="This removes every document in your current browser vault. You can restore the Staff Demo Docs anytime from Settings."
        confirmLabel="Clear Workspace"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          resetWorkspace()
          setConfirmClear(false)
          setFeedback('✓ Workspace cleared. Click "Restore Staff Demo Docs" anytime to reload samples.')
        }}
      />
    </div>
  )
}
