import {
  AlertOctagon,
  AlertTriangle,
  Check,
  Copy,
  Info,
  Lightbulb,
  Link2,
  Sparkles,
  Terminal,
} from 'lucide-react'
import { Children, isValidElement, useMemo, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router-dom'
import rehypeHighlight from 'rehype-highlight'
import rehypeRaw from 'rehype-raw'
import remarkGfm from 'remark-gfm'
import { resolveWikilink, slugifyHeading } from '../utils/wikilinks.js'

const CALLOUT_STYLES = {
  TIP: { className: 'callout-tip', label: 'Engineering Tip', Icon: Lightbulb },
  WARNING: { className: 'callout-warning', label: 'Warning', Icon: AlertTriangle },
  CAUTION: { className: 'callout-caution', label: 'Caution', Icon: AlertOctagon },
  NOTE: { className: 'callout-note', label: 'Architecture Note', Icon: Info },
  IMPORTANT: { className: 'callout-important', label: 'Important', Icon: Sparkles },
}

function extractPlainText(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractPlainText).join('')
  if (isValidElement(node)) return extractPlainText(node.props?.children)
  return ''
}

/**
 * Convert [[Target Note]] syntax outside fenced/inline code into wikilink:// internal links.
 * Preserves exact line numbers so AST task checkbox positions remain 1:1 with source markdown!
 */
function preprocessWikilinks(markdown = '') {
  const parts = String(markdown).split(/(```[\s\S]*?```|`[^`]+`)/g)
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part
      return part.replace(/\[\[([^[\]|#]+)(?:\|([^[\]]+))?\]\]/g, (_, target, alias) => {
        const cleanTarget = target.trim()
        const display = (alias || target).trim()
        return `[${display}](wikilink://${encodeURIComponent(cleanTarget)})`
      })
    })
    .join('')
}

function CodeBlock({ className = '', children }) {
  const [copied, setCopied] = useState(false)
  const rawCode = extractPlainText(children).replace(/\n$/, '')
  const langMatch = /language-([\w-]+)/.exec(className)
  const lang = (langMatch?.[1] || 'text').toUpperCase()
  const lines = rawCode ? rawCode.split('\n').length : 1

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="wiki-code-shell my-5 overflow-hidden rounded-xl border border-slate-800/90 bg-[#0b101b] shadow-lg">
      <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.03] px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Terminal size={13} className="text-indigo-400" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-300">
            {lang}
          </span>
          <span className="font-mono text-[10px] text-slate-500">{lines} lines</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.09] bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="!m-0 !bg-transparent !p-0">
          <code className={className}>{children}</code>
        </pre>
      </div>
    </div>
  )
}

export default function MarkdownPreview({
  content = '',
  allNotes = [],
  stripTitle = '',
  onToggleTask,
  className = '',
}) {
  const processed = useMemo(() => preprocessWikilinks(content), [content])
  const normalizedStripTitle = stripTitle.trim().toLowerCase()

  const slugCounts = new Map()
  const makeHeadingId = (children) => {
    const base = slugifyHeading(extractPlainText(children))
    const count = slugCounts.get(base) || 0
    slugCounts.set(base, count + 1)
    return count === 0 ? base : `${base}-${count}`
  }

  return (
    <div className={`wiki-prose ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeHighlight]}
        urlTransform={(url) => (url.startsWith('wikilink://') ? url : url)}
        components={{
          h1: ({ node: _node, children }) => {
            const plain = extractPlainText(children).trim().toLowerCase()
            const id = makeHeadingId(children)
            // Hide duplicate leading H1 when already rendered in the document header card
            if (normalizedStripTitle && plain === normalizedStripTitle) {
              return <span id={id} className="sr-only">{children}</span>
            }
            return <h1 id={id}>{children}</h1>
          },
          h2: ({ node: _node, children }) => <h2 id={makeHeadingId(children)}>{children}</h2>,
          h3: ({ node: _node, children }) => <h3 id={makeHeadingId(children)}>{children}</h3>,

          a: ({ node: _node, href = '', children, ...rest }) => {
            if (href.startsWith('wikilink://')) {
              const target = decodeURIComponent(href.slice('wikilink://'.length))
              const resolved = resolveWikilink(target, allNotes)
              if (resolved) {
                return (
                  <Link to={`/notes/${resolved.id}`} className="wikilink-chip">
                    <Link2 size={12} className="shrink-0" />
                    <span>{children}</span>
                  </Link>
                )
              }
              return (
                <Link
                  to={`/notes/new?title=${encodeURIComponent(target)}`}
                  className="wikilink-chip-missing"
                  title={`Create missing doc: ${target}`}
                >
                  <Link2 size={12} className="shrink-0" />
                  <span>{children}</span>
                </Link>
              )
            }
            const isExternal = /^https?:\/\//i.test(href)
            return (
              <a
                href={href}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                {...rest}
              >
                {children}
              </a>
            )
          },

          pre: ({ node: _node, children }) => {
            const child = Children.toArray(children)[0]
            if (isValidElement(child)) {
              return (
                <CodeBlock className={child.props?.className}>
                  {child.props?.children}
                </CodeBlock>
              )
            }
            return <pre>{children}</pre>
          },

          code: ({ node: _node, className: codeClass, children }) => {
            if (codeClass && codeClass.includes('language-')) {
              return <code className={codeClass}>{children}</code>
            }
            return (
              <code className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.83em] font-medium text-indigo-700 before:content-none after:content-none dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-indigo-300">
                {children}
              </code>
            )
          },

          blockquote: ({ node: _node, children }) => {
            const plain = extractPlainText(children).trim()
            const githubMatch = /^\[!(TIP|WARNING|CAUTION|NOTE|IMPORTANT)\]\s*/i.exec(plain)

            let calloutKey = githubMatch ? githubMatch[1].toUpperCase() : null
            if (!calloutKey) {
              if (plain.startsWith('💡') || /^Tip:/i.test(plain)) calloutKey = 'TIP'
              else if (plain.startsWith('⚠️') || /^Warning:/i.test(plain)) calloutKey = 'WARNING'
              else if (plain.startsWith('📌') || /^Note:/i.test(plain)) calloutKey = 'NOTE'
            }

            if (calloutKey && CALLOUT_STYLES[calloutKey]) {
              const { className: boxCls, label, Icon } = CALLOUT_STYLES[calloutKey]
              const cleanedChildren = githubMatch
                ? Children.map(children, (child) => {
                    if (!isValidElement(child)) return child
                    const inner = Children.map(child.props.children, (grand, idx) =>
                      idx === 0 && typeof grand === 'string'
                        ? grand.replace(/^\[!(TIP|WARNING|CAUTION|NOTE|IMPORTANT)\]\s*/i, '')
                        : grand,
                    )
                    return { ...child, props: { ...child.props, children: inner } }
                  })
                : children

              return (
                <div className={boxCls}>
                  <div className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-90">
                    <Icon size={14} />
                    <span>{label}</span>
                  </div>
                  <div className="[&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{cleanedChildren}</div>
                </div>
              )
            }

            return (
              <blockquote className="my-4 border-l-4 border-indigo-500/60 bg-slate-50/70 py-2 pl-4 pr-3 dark:bg-white/[0.03]">
                {children}
              </blockquote>
            )
          },

          li: ({ node: _node, className: liClass = '', children }) => {
            if (liClass.includes('task-list-item')) {
              const items = Children.toArray(children)
              const checkboxEl = items.find(
                (ch) => isValidElement(ch) && ch.props?.type === 'checkbox',
              )
              const restChildren = items.filter((ch) => ch !== checkboxEl)
              const labelText = extractPlainText(restChildren).trim()
              const isChecked = Boolean(checkboxEl?.props?.checked)

              return (
                <li className={`${liClass} flex items-start gap-2.5 my-1.5`}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    readOnly={!onToggleTask}
                    disabled={!onToggleTask}
                    onChange={() => onToggleTask?.({ text: labelText })}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-400 accent-indigo-500 disabled:cursor-default"
                  />
                  <span
                    className={
                      isChecked
                        ? 'text-slate-500 line-through decoration-slate-500/60 dark:text-slate-400'
                        : ''
                    }
                  >
                    {restChildren}
                  </span>
                </li>
              )
            }
            return <li className={liClass}>{children}</li>
          },

          input: ({ node: _node, type, checked }) => {
            if (type !== 'checkbox') return <input type={type} />
            return (
              <input
                type="checkbox"
                checked={Boolean(checked)}
                readOnly
                className="mr-2.5 h-4 w-4 rounded border-slate-400 accent-indigo-500 align-middle"
              />
            )
          },

          table: ({ node: _node, children }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
              <table className="m-0 w-full text-sm">{children}</table>
            </div>
          ),
        }}
      >
        {processed || '_Start typing Markdown, `/` slash commands, or `[[wikilinks]]`..._'}
      </ReactMarkdown>
    </div>
  )
}
