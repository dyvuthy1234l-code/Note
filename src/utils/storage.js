import { INITIAL_SUBJECTS } from '../data/subjects.js'
import { sampleNotes } from '../data/sampleNotes.js'
import { getReadingTime } from './formatters.js'

// ── Storage Keys (MyDevWiki v3 — Staff Knowledge OS) ─────────────────────────
const SETTINGS_KEY = 'mydevwiki.v3.settings'
const NOTES_KEY = 'mydevwiki.v3.notes'
const SUBJECTS_KEY = 'mydevwiki.v3.subjects'
const USERS_KEY = 'mydevwiki.v3.users'
const SESSION_KEY = 'mydevwiki.v3.session'
const DRAFT_KEY = 'mydevwiki.v3.draft'
const HISTORY_PREFIX = 'mydevwiki.v3.history.'
const STREAK_KEY = 'mydevwiki.v3.streak'
const LAST_WRITE_KEY = 'mydevwiki.v3.lastWriteDate'
const ACTIVITY_KEY = 'mydevwiki.v3.activity'

// Legacy keys for seamless user-data preservation
const LEGACY_KEYS = {
  notes: ['studynotes.notes.v2', 'mydevwiki.notes.v2'],
  settings: ['studynotes.settings.v2', 'mydevwiki.settings.v1'],
  users: ['studynotes.users.v1', 'mydevwiki.users.v1'],
  session: ['studynotes.session.v1', 'mydevwiki.session.v1'],
}

export const DEFAULT_WORKSPACE_USER = {
  id: 'workspace-dy-vuthy',
  username: 'DY VUTHY',
  email: 'dyvuthy1234l@gmail.com',
  role: 'Staff Dev Workspace',
  isGuestWorkspace: true,
}

export const defaultSettings = {
  theme: 'dark',
  lang: 'en',
  defaultSubject: 'system-design',
  defaultStatus: 'in_progress',
  fontSize: 'normal',
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const userKey = (key, uid) => `${key}.${uid}`

const read = (key, fallback = null) => {
  try {
    const val = localStorage.getItem(key)
    return val ? JSON.parse(val) : fallback
  } catch {
    return fallback
  }
}

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.error('Storage write error:', err)
  }
}

const LEGACY_SUBJECT_MAP = {
  'web-development': 'frontend',
  programming: 'backend-api',
  'data-structure': 'algorithms',
  'system-analysis': 'system-design',
  mathematics: 'algorithms',
  languages: 'frontend',
  general: 'devops',
}

// ── Settings ─────────────────────────────────────────────────────────────────
export function loadSettings(uid) {
  if (!uid) return defaultSettings
  const current = read(userKey(SETTINGS_KEY, uid))
  if (current) return { ...defaultSettings, ...current }
  for (const legacyKey of LEGACY_KEYS.settings) {
    const legacy = read(userKey(legacyKey, uid))
    if (legacy) {
      const migrated = { ...defaultSettings, ...legacy }
      saveSettings(uid, migrated)
      return migrated
    }
  }
  return defaultSettings
}

export function saveSettings(uid, settings) {
  if (!uid) return
  write(userKey(SETTINGS_KEY, uid), settings)
}

// ── Subjects / Domains ───────────────────────────────────────────────────────
export function loadSubjects(uid) {
  if (!uid) return INITIAL_SUBJECTS
  const stored = read(userKey(SUBJECTS_KEY, uid))
  if (stored && Array.isArray(stored) && stored.length > 0) {
    return stored
  }
  write(userKey(SUBJECTS_KEY, uid), INITIAL_SUBJECTS)
  return INITIAL_SUBJECTS
}

export function saveSubjects(uid, subjects) {
  if (!uid) return
  write(userKey(SUBJECTS_KEY, uid), subjects)
}

// ── Users (Optional Local Account Switcher) ──────────────────────────────────
export function getUsers() {
  const current = read(USERS_KEY)
  if (current) return current
  for (const legacyKey of LEGACY_KEYS.users) {
    const legacy = read(legacyKey)
    if (legacy && Object.keys(legacy).length > 0) {
      write(USERS_KEY, legacy)
      return legacy
    }
  }
  return {}
}

function hashPassword(pw) {
  let h = 5381
  for (let i = 0; i < pw.length; i += 1) h = (h * 33) ^ pw.charCodeAt(i)
  return (h >>> 0).toString(36)
}

export function localRegister({ username, email, password }) {
  const users = getUsers()
  const lowerEmail = email.toLowerCase().trim()
  if (users[lowerEmail]) throw new Error('An account with this email already exists.')
  const user = {
    id: crypto.randomUUID(),
    username: username.trim(),
    email: lowerEmail,
    role: 'Personal Workspace',
    isGuestWorkspace: false,
    passwordHash: hashPassword(password),
  }
  users[lowerEmail] = user
  write(USERS_KEY, users)
  const { passwordHash: _, ...safe } = user
  return safe
}

export function localLogin({ email, password }) {
  const users = getUsers()
  const lowerEmail = email.toLowerCase().trim()
  const user = users[lowerEmail]
  if (!user || user.passwordHash !== hashPassword(password)) {
    throw new Error('Invalid email or password.')
  }
  const { passwordHash: _, ...safe } = user
  return safe
}

// ── Session ──────────────────────────────────────────────────────────────────
export function saveSession(user) {
  write(SESSION_KEY, user)
}

export function loadSession() {
  const current = read(SESSION_KEY)
  if (current) return current
  for (const legacyKey of LEGACY_KEYS.session) {
    const legacy = read(legacyKey)
    if (legacy) {
      saveSession(legacy)
      return legacy
    }
  }
  return null
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
  for (const legacyKey of LEGACY_KEYS.session) {
    localStorage.removeItem(legacyKey)
  }
}

// ── Note Normalizer ──────────────────────────────────────────────────────────
export function normalizeNote(note) {
  const content = note.content || ''
  const excerpt =
    note.excerpt ||
    content
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\[![A-Z]+\]/g, '')
      .replace(/\[\[([^[\]]+)\]\]/g, '$1')
      .replace(/[#*`>_[\]()]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 165)

  let status = note.status
  if (!['in_progress', 'needs_review', 'mastered'].includes(status)) {
    status = 'in_progress'
  }

  let subjectId = note.subjectId
  if (subjectId && LEGACY_SUBJECT_MAP[subjectId]) {
    subjectId = LEGACY_SUBJECT_MAP[subjectId]
  }
  if (!subjectId) {
    const cat = String(note.category || '').toLowerCase()
    if (cat.includes('system') || cat.includes('arch')) subjectId = 'system-design'
    else if (cat.includes('react') || cat.includes('front') || cat.includes('web')) subjectId = 'frontend'
    else if (cat.includes('sql') || cat.includes('data')) subjectId = 'database'
    else if (cat.includes('algo') || cat.includes('struct')) subjectId = 'algorithms'
    else if (cat.includes('post') || cat.includes('bug') || cat.includes('err')) subjectId = 'postmortems'
    else if (cat.includes('git') || cat.includes('devops')) subjectId = 'devops'
    else subjectId = 'backend-api'
  }

  const isFavorite = Boolean(note.isFavorite ?? note.favorite)
  const isPinned = Boolean(note.isPinned ?? note.pinned)

  return {
    ...note,
    id: note.id || crypto.randomUUID(),
    title: note.title || 'Untitled Engineering Doc',
    subjectId,
    category: note.category || subjectId,
    content,
    excerpt,
    status,
    tags: Array.isArray(note.tags)
      ? note.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(note.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    isFavorite,
    isPinned,
    favorite: isFavorite,
    pinned: isPinned,
    readingTime: getReadingTime(content),
    createdAt: note.createdAt || new Date().toISOString(),
    updatedAt: note.updatedAt || new Date().toISOString(),
  }
}

// ── Notes ────────────────────────────────────────────────────────────────────
export function loadNotes(uid) {
  if (!uid) return []
  const stored = read(userKey(NOTES_KEY, uid))
  if (stored && Array.isArray(stored) && stored.length > 0) {
    return stored.map(normalizeNote)
  }

  // Migrate custom notes from older versions while keeping Staff demo docs available
  for (const legacyKey of LEGACY_KEYS.notes) {
    const legacy = read(userKey(legacyKey, uid))
    if (legacy && Array.isArray(legacy) && legacy.length > 0) {
      const migrated = legacy.map(normalizeNote)
      saveNotes(uid, migrated)
      return migrated
    }
  }

  const seeded = sampleNotes.map(normalizeNote)
  saveNotes(uid, seeded)
  return seeded
}

export function saveNotes(uid, notes) {
  if (!uid) return
  write(userKey(NOTES_KEY, uid), notes)
}

export function getSeededNotes() {
  return sampleNotes.map(normalizeNote)
}

// ── Draft (Auto-save) ────────────────────────────────────────────────────────
export function saveDraft(values) {
  write(DRAFT_KEY, { ...values, _savedAt: Date.now() })
}
export function loadDraft() {
  return read(DRAFT_KEY, null)
}
export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY)
}

// ── Version History ──────────────────────────────────────────────────────────
const MAX_SNAPSHOTS = 12

export function saveSnapshot(noteId, values) {
  if (!noteId) return
  const key = HISTORY_PREFIX + noteId
  const existing = read(key, [])
  const snapshot = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    title: values.title,
    content: values.content,
    tags: values.tags,
    status: values.status,
    subjectId: values.subjectId,
  }
  write(key, [snapshot, ...existing].slice(0, MAX_SNAPSHOTS))
}

export function loadSnapshots(noteId) {
  if (!noteId) return []
  return read(HISTORY_PREFIX + noteId, [])
}

// ── Activity Heatmap & Writing Streak ────────────────────────────────────────
export function loadActivityLog(uid) {
  if (!uid) return {}
  return read(userKey(ACTIVITY_KEY, uid), {})
}

export function recordActivityDay(uid, delta = 1) {
  if (!uid) return {}
  const today = new Date().toISOString().slice(0, 10)
  const log = loadActivityLog(uid)
  const next = { ...log, [today]: (log[today] || 0) + delta }
  write(userKey(ACTIVITY_KEY, uid), next)
  return next
}

export function updateStreak() {
  const today = new Date().toISOString().slice(0, 10)
  const lastDate = localStorage.getItem(LAST_WRITE_KEY)
  let streak = read(STREAK_KEY, 0)

  if (!lastDate) {
    streak = 5
  } else if (lastDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
    streak = lastDate === yesterday ? streak + 1 : 1
  }

  localStorage.setItem(LAST_WRITE_KEY, today)
  write(STREAK_KEY, streak)
  return streak
}

export function loadStreak() {
  const stored = read(STREAK_KEY, null)
  return {
    streak: stored === null ? 5 : stored,
    lastDate: localStorage.getItem(LAST_WRITE_KEY),
  }
}
