import { ArrowRight, BookMarked, Eye, EyeOff, LogIn, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { appConfig } from '../config.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { login, enterGuestWorkspace } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setError('')
      login({ email, password })
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-10">
      <div className="surface-card grid w-full max-w-4xl overflow-hidden md:grid-cols-2">
        {/* Left Feature Showcase */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-950 via-[#10162c] to-[#090c15] p-8 text-white">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-lg">
                <BookMarked size={18} />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight">{appConfig.appName}</p>
                <p className="text-[10px] text-indigo-200/70">{appConfig.appSubtitle}</p>
              </div>
            </div>

            <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight">
              Your local-first Engineering Knowledge OS.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Write RFCs, link notes with <code>[[wikilinks]]</code>, explore your interactive
              Knowledge Graph, and jump anywhere with <code>Ctrl K</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              enterGuestWorkspace()
              navigate('/dashboard')
            }}
            className="mt-8 inline-flex items-center justify-between rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-3 text-left text-xs font-semibold text-indigo-100 transition hover:bg-indigo-500/25"
          >
            <span className="flex items-center gap-2">
              <Sparkles size={15} className="text-cyan-300" />
              <span>Enter Live Workspace Instantly (No Sign-In)</span>
            </span>
            <ArrowRight size={15} />
          </button>
        </div>

        {/* Right Optional Local Vault Switcher */}
        <div className="p-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
            <LogIn size={18} />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Switch Local Vault
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sign in to an optional private local browser profile, or jump straight back into the
            live workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-semibold text-rose-500 dark:text-rose-300">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-2.5">
              Sign In to Vault
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Need a separate local vault?{' '}
            <Link to="/register" className="font-semibold text-indigo-500 hover:text-indigo-400">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
