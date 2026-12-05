import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { INITIAL_SUBJECTS } from '../data/subjects.js'
import {
  defaultSettings,
  getSeededNotes,
  loadActivityLog,
  loadNotes,
  loadSettings,
  loadSubjects,
  normalizeNote,
  recordActivityDay,
  saveNotes,
  saveSettings,
  saveSnapshot,
  saveSubjects,
  updateStreak,
} from '../utils/storage.js'
import {
  extractWikilinks,
  toggleChecklistAtLine,
  toggleChecklistByText,
  toggleChecklistItem,
} from '../utils/wikilinks.js'

const NotesContext = createContext(null)

export function NotesProvider({ children }) {
  const { user } = useAuth()
  const uid = user?.id

  const [notes, setNotes] = useState(() => (uid ? loadNotes(uid) : []))
  const [subjects, setSubjects] = useState(() => (uid ? loadSubjects(uid) : INITIAL_SUBJECTS))
  const [settings, setSettings] = useState(() => (uid ? loadSettings(uid) : defaultSettings))
  const [activityLog, setActivityLog] = useState(() => (uid ? loadActivityLog(uid) : {}))

  useEffect(() => {
    if (!uid) {
      setNotes([])
      setSubjects(INITIAL_SUBJECTS)
      setActivityLog({})
      return
    }
    setNotes(loadNotes(uid))
    setSubjects(loadSubjects(uid))
    setSettings(loadSettings(uid))
    setActivityLog(loadActivityLog(uid))
  }, [uid])

  useEffect(() => {
    const isDark = settings.theme !== 'light'
    document.documentElement.classList.toggle('dark', isDark)
    localStorage.setItem('mydevwiki.global.theme', isDark ? 'dark' : 'light')
  }, [settings.theme])

  const persistNotes = useCallback(
    (next) => {
      setNotes(next)
      if (uid) saveNotes(uid, next)
    },
    [uid],
  )

  const persistSubjects = useCallback(
    (next) => {
      setSubjects(next)
      if (uid) saveSubjects(uid, next)
    },
    [uid],
  )

  const bumpActivity = useCallback(() => {
    if (!uid) return
    updateStreak()
    setActivityLog(recordActivityDay(uid, 1))
  }, [uid])

  const totalWikilinks = useMemo(
    () => notes.reduce((acc, n) => acc + extractWikilinks(n.content).length, 0),
    [notes],
  )

  const value = useMemo(() => {
    const toggleTheme = () => {
      setSettings((prev) => {
        const nextTheme = prev.theme === 'light' ? 'dark' : 'light'
        const updated = { ...prev, theme: nextTheme }
        if (uid) saveSettings(uid, updated)
        return updated
      })
    }

    const setLang = (nextLang) => {
      const safe = nextLang === 'kh' ? 'kh' : 'en'
      setSettings((prev) => {
        const updated = { ...prev, lang: safe }
        if (uid) saveSettings(uid, updated)
        return updated
      })
    }

    const toggleLang = () => {
      setSettings((prev) => {
        const nextLang = prev.lang === 'kh' ? 'en' : 'kh'
        const updated = { ...prev, lang: nextLang }
        if (uid) saveSettings(uid, updated)
        return updated
      })
    }

    const updateSettings = (newSettings) => {
      setSettings((prev) => {
        const updated = { ...prev, ...newSettings }
        if (uid) saveSettings(uid, updated)
        return updated
      })
    }

    const createNote = (noteData) => {
      const domain = subjects.find((s) => s.id === noteData.subjectId)
      const normalized = normalizeNote({
        ...noteData,
        category: domain?.name || noteData.category || 'Engineering',
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      const next = [normalized, ...notes]
      persistNotes(next)
      bumpActivity()
      return normalized
    }

    const updateNote = (id, noteData, { recordRevision = false } = {}) => {
      const existing = notes.find((n) => n.id === id)
      if (recordRevision && existing) {
        saveSnapshot(id, existing)
      }
      const domain = subjects.find((s) => s.id === (noteData.subjectId || existing?.subjectId))
      const normalized = normalizeNote({
        ...existing,
        ...noteData,
        category: domain?.name || noteData.category || existing?.category || 'Engineering',
        id,
        updatedAt: new Date().toISOString(),
      })
      const next = notes.map((n) => (n.id === id ? normalized : n))
      persistNotes(next)
      if (recordRevision) bumpActivity()
      return normalized
    }

    const deleteNote = (id) => {
      persistNotes(notes.filter((n) => n.id !== id))
    }

    const toggleFavorite = (id) => {
      const note = notes.find((n) => n.id === id)
      if (!note) return
      const isFav = !(note.isFavorite ?? note.favorite)
      updateNote(id, { ...note, isFavorite: isFav, favorite: isFav })
    }

    const togglePinned = (id) => {
      const note = notes.find((n) => n.id === id)
      if (!note) return
      const isPin = !(note.isPinned ?? note.pinned)
      updateNote(id, { ...note, isPinned: isPin, pinned: isPin })
    }

    const updateNoteStatus = (id, status) => {
      const note = notes.find((n) => n.id === id)
      if (!note) return
      updateNote(id, { ...note, status })
    }

    const toggleChecklistInNote = (id, target) => {
      const note = notes.find((n) => n.id === id)
      if (!note) return
      let nextContent = note.content
      if (typeof target === 'object' && target?.text) {
        nextContent = toggleChecklistByText(note.content, target.text)
      } else if (typeof target === 'object' && target?.line) {
        nextContent = toggleChecklistAtLine(note.content, target.line)
      } else {
        nextContent = toggleChecklistItem(note.content, target)
      }
      if (nextContent !== note.content) {
        updateNote(id, { ...note, content: nextContent })
      }
    }

    const createSubject = ({ name, color, iconName = 'Code2' }) => {
      const trimmed = name.trim()
      if (!trimmed) throw new Error('Domain name cannot be empty.')
      const exists = subjects.find((s) => s.name.toLowerCase() === trimmed.toLowerCase())
      if (exists) throw new Error('A domain with this name already exists.')
      const id =
        trimmed
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9-]/g, '') || `domain-${Date.now()}`
      const created = {
        id,
        name: trimmed,
        color: color || '#818cf8',
        iconName,
        createdAt: new Date().toISOString(),
      }
      persistSubjects([...subjects, created])
      return created
    }

    const renameSubject = (id, newName) => {
      const trimmed = newName.trim()
      if (!trimmed) return
      persistSubjects(subjects.map((s) => (s.id === id ? { ...s, name: trimmed } : s)))
    }

    const deleteSubject = (id) => {
      const fallback = subjects.find((s) => s.id !== id) || INITIAL_SUBJECTS[0]
      const reassigned = notes.map((n) =>
        n.subjectId === id ? { ...n, subjectId: fallback.id, category: fallback.name } : n,
      )
      persistNotes(reassigned)
      persistSubjects(subjects.filter((s) => s.id !== id))
    }

    const restoreDemoNotes = () => {
      const seeded = getSeededNotes()
      persistSubjects(INITIAL_SUBJECTS)
      persistNotes(seeded)
      bumpActivity()
      return seeded.length
    }

    const resetWorkspace = () => {
      persistNotes([])
      setSettings(defaultSettings)
    }

    const importNotes = (importedNotes) => {
      const normalized = importedNotes.map(normalizeNote)
      const merged = [...normalized, ...notes]
      const seen = new Set()
      const deduped = merged.filter((n) => {
        if (seen.has(n.id)) return false
        seen.add(n.id)
        return true
      })
      persistNotes(deduped)
      bumpActivity()
      return deduped.length - notes.length
    }

    return {
      notes,
      subjects,
      settings,
      activityLog,
      totalWikilinks,
      loadingNotes: false,
      lang: settings.lang || 'en',
      setLang,
      toggleLang,
      toggleTheme,
      updateSettings,
      setSettings,
      createNote,
      updateNote,
      deleteNote,
      toggleFavorite,
      togglePinned,
      updateNoteStatus,
      toggleChecklistInNote,
      createSubject,
      renameSubject,
      deleteSubject,
      restoreDemoNotes,
      resetWorkspace,
      importNotes,
    }
  }, [notes, subjects, settings, activityLog, totalWikilinks, persistNotes, persistSubjects, bumpActivity, uid])

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotes() {
  const ctx = useContext(NotesContext)
  if (!ctx) throw new Error('useNotes must be used inside NotesProvider')
  return ctx
}
