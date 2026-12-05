import { INITIAL_SUBJECTS } from './subjects.js'

export const categories = INITIAL_SUBJECTS.map((s) => ({
  id: s.id,
  label: s.name,
  color: s.color,
  glow: `${s.color}26`,
}))

export function getCategoryById(id, allSubjects = INITIAL_SUBJECTS) {
  const match = allSubjects.find((s) => s.id === id) || INITIAL_SUBJECTS[0]
  return {
    id: match.id,
    label: match.name,
    color: match.color,
    glow: `${match.color}26`,
    iconName: match.iconName,
  }
}
