import Link from 'next/link'

import type { Database } from '@/types/database.types'
import { formatPublished } from '@/lib/format'

import { CategoryBadge } from './CategoryBadge'
import { CompanyAvatar } from './CompanyAvatar'

type Job = Database['public']['Tables']['jobs']['Row']

/** Au-dela, les etiquettes passent a la ligne et la carte perd sa densite. */
const MAX_TAGS = 4

export function JobCard({ job }: { job: Job }) {
  const published = formatPublished(job.published_at)
  const extra = job.stack_tags.length - MAX_TAGS

  return (
    <article className="group relative flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 transition-all hover:border-line-strong hover:bg-surface-hover hover:shadow-[0_1px_12px_rgba(0,0,0,0.06)]">
      <div className="flex items-start gap-3">
        <CompanyAvatar company={job.company} logo={job.company_logo} />

        <div className="min-w-0 flex-1">
          <h3 className="clamp-2 font-medium leading-snug tracking-tight">
            {/* Le lien couvre la carte entiere via after:inset-0, ce qui suppose
                l'ancrage `relative` pose plus haut. */}
            <Link href={`/offres/${job.id}`} className="after:absolute after:inset-0">
              {job.title}
            </Link>
          </h3>
          <p className="mt-1 truncate text-sm text-muted">
            {job.company ?? 'Entreprise non precisee'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
        <CategoryBadge category={job.category} />
        <span>{job.remote ? 'Télétravail' : (job.location ?? 'Lieu non précisé')}</span>
        {published && <span className="ml-auto shrink-0">{published}</span>}
      </div>

      {job.stack_tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {job.stack_tags.slice(0, MAX_TAGS).map((tag) => (
            <li
              key={tag}
              className="rounded-md bg-page px-2 py-0.5 text-xs text-muted ring-1 ring-line ring-inset"
            >
              {tag}
            </li>
          ))}
          {extra > 0 && <li className="px-1 py-0.5 text-xs text-faint">+{extra}</li>}
        </ul>
      )}
    </article>
  )
}
