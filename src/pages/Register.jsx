import { ArrowRight, BookMarked, Sparkles, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appConfig } from '../config.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Register() {
  const navigate = useNavigate()
  const { register, enterGuestWorkspace } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (password.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }
    try {
      setError('')
      register({ username, email, password })
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-10">
      <div className="surface-card w-full max-w-md p-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white">
              <BookMarked size={17} />
            </div>
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {appConfig.appName}
              </p>
              <p className="text-[10px] text-slate-400">Create Local Vault</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              enterGuestWorkspace()
              navigate('/dashboard')
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500 hover:text-indigo-400"
          >
            <Sparkles size={12} />
            <span>Live Demo</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Display Name
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. DY VUTHY"
              className="input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 4 characters"
              className="input"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-semibold text-rose-500 dark:text-rose-300">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full py-2.5">
            <UserPlus size={15} />
            <span>Create Local Vault</span>
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Already have a local vault?{' '}
          <Link to="/login" className="font-semibold text-indigo-500 hover:text-indigo-400">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
