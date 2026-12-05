import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'

const AddNote = lazy(() => import('./pages/AddNote.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const KnowledgeGraph = lazy(() => import('./pages/KnowledgeGraph.jsx'))
const NoteDetail = lazy(() => import('./pages/NoteDetail.jsx'))
const Notes = lazy(() => import('./pages/Notes.jsx'))
const Settings = lazy(() => import('./pages/Settings.jsx'))
const UserGuide = lazy(() => import('./pages/UserGuide.jsx'))

function PageLoader() {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="surface-card h-44 animate-pulse" />
      ))}
    </div>
  )
}

function LegacyLessonRedirect() {
  const { id } = useParams()
  return <Navigate to={id ? `/notes/${id}` : '/notes'} replace />
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/graph" element={<KnowledgeGraph />} />
          <Route path="/guide" element={<UserGuide />} />

          {/* Documents Routes */}
          <Route path="/notes" element={<Notes />} />
          <Route path="/notes/new" element={<AddNote />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route path="/notes/:id/edit" element={<AddNote />} />

          {/* Fixed Dynamic Legacy Redirects */}
          <Route path="/lessons" element={<Navigate to="/notes" replace />} />
          <Route path="/lessons/new" element={<Navigate to="/notes/new" replace />} />
          <Route path="/lessons/:id" element={<LegacyLessonRedirect />} />

          <Route path="/favorites" element={<Navigate to="/notes?favorite=true" replace />} />
          <Route path="/internship" element={<Navigate to="/notes?subject=devops" replace />} />
          <Route path="/errors" element={<Navigate to="/notes?subject=postmortems" replace />} />

          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
