import {
  Binary,
  BookA,
  BookOpen,
  Bug,
  Calculator,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Server,
  Shield,
  Sparkles,
  Terminal,
  Workflow,
} from 'lucide-react'

export const INITIAL_SUBJECTS = [
  {
    id: 'system-design',
    name: 'System Design',
    iconName: 'Workflow',
    color: '#38bdf8',
    createdAt: '2025-09-01T00:00:00.000Z',
  },
  {
    id: 'frontend',
    name: 'Frontend & UI',
    iconName: 'Globe',
    color: '#818cf8',
    createdAt: '2025-09-02T00:00:00.000Z',
  },
  {
    id: 'backend-api',
    name: 'Backend & APIs',
    iconName: 'Server',
    color: '#10b981',
    createdAt: '2025-09-03T00:00:00.000Z',
  },
  {
    id: 'database',
    name: 'Databases',
    iconName: 'Database',
    color: '#14b8a6',
    createdAt: '2025-09-04T00:00:00.000Z',
  },
  {
    id: 'algorithms',
    name: 'Algorithms & CS',
    iconName: 'Binary',
    color: '#a78bfa',
    createdAt: '2025-09-05T00:00:00.000Z',
  },
  {
    id: 'postmortems',
    name: 'Postmortems & RCA',
    iconName: 'Bug',
    color: '#f43f5e',
    createdAt: '2025-09-06T00:00:00.000Z',
  },
  {
    id: 'devops',
    name: 'DevOps & Git',
    iconName: 'Terminal',
    color: '#f59e0b',
    createdAt: '2025-09-07T00:00:00.000Z',
  },
]

export const ICON_MAP = {
  Workflow,
  Globe,
  Server,
  Database,
  Binary,
  Bug,
  Terminal,
  Code2,
  Cpu,
  Shield,
  Layers,
  Calculator,
  BookA,
  BookOpen,
  Sparkles,
}

export function getSubjectIcon(iconName) {
  return ICON_MAP[iconName] || BookOpen
}
