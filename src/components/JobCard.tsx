import type { Database } from '@/types/database.types'
import { formatPublished } from '@/lib/format'

import { CategoryBadge } from './CategoryBadge'

type Job = Database['public']['Tables']['jobs']['Row']

/** Au-dela, les etiquettes passent a la ligne et la carte perd sa densite. */
const MAX_TAGS = 5

export function JobCard({ job }: { job: Job }) {
  const published = formatPublished(job.published_at)
  const extra = job.stack_tags.length - MAX_TAGS

  return (
    <article className="relative rounded-lg border border-black/10 bg-white p-4 transition-colors hover:border-black/25 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/25">
      <div className="flex items-center justify-between gap-3">
        <CategoryBadge category={job.category} />
        {published && (
          <span className="shrink-0 text-xs text-black/45 dark:text-white/45">{published}</span>
        )}
      </div>

      <h2 className="mt-2.5 font-medium leading-snug">
        {/* Lien direct vers l'annonce d'origine, sans redirection intermediaire :
            c'est une condition d'usage de l'API RemoteOK, pas un detail. */}
        <a
          href={job.original_url}
          target="_blank"
          rel="noopener noreferrer"
          className="after:absolute after:inset-0 hover:underline underline-offset-4"
        >
          {job.title}
        </a>
      </h2>

      <p className="mt-1 text-sm text-black/60 dark:text-white/60">
        {[job.company, job.remote ? 'Télétravail' : job.location].filter(Boolean).join(' · ')}
      </p>

      {job.stack_tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {job.stack_tags.slice(0, MAX_TAGS).map((tag) => (
            <li
              key={tag}
              className="rounded border border-black/10 px-1.5 py-0.5 text-xs text-black/70 dark:border-white/15 dark:text-white/70"
            >
              {tag}
            </li>
          ))}
          {extra > 0 && (
            <li className="px-1.5 py-0.5 text-xs text-black/45 dark:text-white/45">
              +{extra}
            </li>
          )}
        </ul>
      )}
    </article>
  )
}
