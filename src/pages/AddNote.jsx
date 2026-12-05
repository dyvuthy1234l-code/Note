import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import NoteForm from '../components/NoteForm.jsx'
import { useNotes } from '../context/NotesContext.jsx'

export default function AddNote() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { notes, createNote, updateNote } = useNotes()

  const existing = id ? notes.find((n) => n.id === id) : null
  const presetTitle = searchParams.get('title') || ''
  const presetTemplate = searchParams.get('template') || ''

  const handleSave = (payload) => {
    if (existing) {
      updateNote(existing.id, payload, { recordRevision: true })
      navigate(`/notes/${existing.id}`)
    } else {
      const created = createNote(payload)
      navigate(`/notes/${created.id}`)
    }
  }

  return (
    <NoteForm
      initialNote={existing}
      presetTitle={presetTitle}
      presetTemplateId={presetTemplate}
      onSubmit={handleSave}
      onCancel={() => navigate(existing ? `/notes/${existing.id}` : '/dashboard')}
    />
  )
}
