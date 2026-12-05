import { BookOpen, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function EmptyState({
  icon: Icon = BookOpen,
  title = 'No lessons found',
  description = 'Start capturing what you are learning to build your knowledge base.',
  actionText = 'Create first lesson',
  actionLink = '/notes/new',
}) {
  return (
    <div className="surface-card flex min-h-[320px] flex-col items-center justify-center p-8 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
        <Icon size={26} />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {actionLink && (
        <Link className="btn-primary mt-5 text-xs" to={actionLink}>
          <Plus size={15} />
          {actionText}
        </Link>
      )}
    </div>
  )
}
