import Link from 'next/link'
import { notFound } from 'next/navigation'

import { CategoryBadge } from '@/components/CategoryBadge'
import { CompanyAvatar } from '@/components/CompanyAvatar'
import { formatPublished } from '@/lib/format'
import { LEVEL_OPTIONS } from '@/lib/profile-options'
import { sourceLabel } from '@/lib/source-label'
import { createPublicClient } from '@/lib/supabase/server'

const CONTRACT_LABELS: Record<string, string> = {
  cdi: 'CDI', cdd: 'CDD', freelance: 'Freelance', stage: 'Stage',
}

async function loadJob(id: string) {
  const supabase = createPublicClient()
  const { data } = await supabase.from('jobs').select('*').eq('id', id).maybeSingle()
  return data
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const job = await loadJob((await params).id)
  if (!job) return { title: 'Offre introuvable — Balise' }
  return {
    title: `${job.title}${job.company ? ` — ${job.company}` : ''} | Balise`,
    description: job.description?.slice(0, 160) ?? undefined,
  }
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const job = await loadJob((await params).id)
  // L'identifiant vient de l'URL : une offre supprimee entre-temps, ou un
  // identifiant invente, doit donner un 404 et non une page a moitie vide.
  if (!job) notFound()

  const source = sourceLabel(job.original_url)
  const published = formatPublished(job.published_at)
  const level = LEVEL_OPTIONS.find((option) => option.value === job.level)

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-20 pt-8">
      <Link href="/offres" className="text-sm text-muted hover:text-text">
        &larr; Toutes les offres
      </Link>

      <header className="mt-6 flex items-start gap-4">
        <CompanyAvatar company={job.company} logo={job.company_logo} size={56} />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-tight tracking-tight">{job.title}</h1>
          <p className="mt-1 text-muted">{job.company ?? 'Entreprise non précisée'}</p>
        </div>
      </header>

      <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-y border-line py-4 text-sm">
        <Fact label="Spécialité"><CategoryBadge category={job.category} /></Fact>
        <Fact label="Lieu">{job.remote ? 'Télétravail' : (job.location ?? 'Non précisé')}</Fact>
        {level && <Fact label="Niveau">{level.label}</Fact>}
        {job.contract_type && (
          <Fact label="Contrat">{CONTRACT_LABELS[job.contract_type] ?? job.contract_type}</Fact>
        )}
        {published && <Fact label="Publiée">{published}</Fact>}
      </dl>

      {job.stack_tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {job.stack_tags.map((tag) => (
            <li
              key={tag}
              className="rounded-md bg-surface px-2.5 py-1 text-sm text-muted ring-1 ring-line ring-inset"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        {/* Lien direct vers l'annonce d'origine, sans redirection intermediaire,
            et mention de la source : RemoteOK et Jobicy en font une condition
            d'usage de leurs API. */}
        <a
          href={job.original_url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
        >
          Postuler sur {source ?? 'le site d’origine'}
        </a>
        {source && <span className="text-sm text-faint">Offre publiée via {source}</span>}
      </div>

      {job.description && (
        <section className="mt-10">
          <h2 className="text-sm font-medium text-muted">Description</h2>
          {/* whitespace-pre-line : la description est du texte brut extrait du
              HTML de la source, ses sauts de ligne portent la structure. */}
          <div className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">
            {job.description}
          </div>
        </section>
      )}

      <p className="mt-12 border-t border-line pt-6 text-xs text-faint">
        Balise n’héberge pas cette offre et ne traite pas les candidatures. Le bouton
        ci-dessus renvoie vers {source ?? 'la source'}, seul responsable de son contenu.
      </p>
    </main>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}
