import Link from 'next/link'

import { JobCard } from '@/components/JobCard'
import { CATEGORY_OPTIONS, parseOption } from '@/lib/profile-options'
import { createPublicClient } from '@/lib/supabase/server'

export const metadata = { title: 'Toutes les offres — Balise' }

/** Au-dela, la page devient lourde a charger sur une connexion mobile. */
const PAGE_SIZE = 30

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  // Valeur validee contre la liste des choix : un parametre d'URL se bricole,
  // et une categorie inconnue produirait une erreur Postgres plutot qu'un
  // filtre vide.
  const category = parseOption(CATEGORY_OPTIONS, asString(params.categorie))
  const remoteOnly = asString(params.distanciel) === '1'
  const page = Math.max(1, Number.parseInt(asString(params.page) ?? '1', 10) || 1)

  const supabase = createPublicClient()
  let query = supabase
    .from('jobs')
    .select('*', { count: 'exact' })
    // nullsFirst: false — une offre sans date de publication ne doit pas
    // occuper le haut du feed sous pretexte que la colonne est vide.
    .order('published_at', { ascending: false, nullsFirst: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)

  if (category) query = query.eq('category', category)
  if (remoteOnly) query = query.eq('remote', true)

  const { data: jobs, count, error } = await query

  if (error) {
    console.error('[offres.list] echec lecture:', error.code, error.message)
  }

  const total = count ?? 0
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold">Toutes les offres</h1>
        <p className="text-sm text-black/55 dark:text-white/55">
          {total} offre{total > 1 ? 's' : ''}
          {category || remoteOnly ? ' correspondant à ce filtre' : ''}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <FilterLink label="Toutes" href={buildHref({ remoteOnly })} active={!category} />
        {CATEGORY_OPTIONS.map((option) => (
          <FilterLink
            key={option.value}
            label={option.label}
            href={buildHref({ category: option.value, remoteOnly })}
            active={category === option.value}
          />
        ))}
        <FilterLink
          label="Télétravail"
          href={buildHref({ category: category ?? undefined, remoteOnly: !remoteOnly })}
          active={remoteOnly}
        />
      </div>

      {jobs && jobs.length > 0 ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <p className="mt-10 text-sm text-black/55 dark:text-white/55">
          {error
            ? 'Les offres n’ont pas pu être chargées. Réessayez dans un instant.'
            : 'Aucune offre ne correspond à ce filtre pour le moment.'}
        </p>
      )}

      {lastPage > 1 && (
        <nav className="mt-8 flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link
              href={buildHref({ category: category ?? undefined, remoteOnly, page: page - 1 })}
              className="underline underline-offset-4"
            >
              Page précédente
            </Link>
          ) : (
            <span />
          )}
          <span className="text-black/55 dark:text-white/55">
            Page {page} sur {lastPage}
          </span>
          {page < lastPage ? (
            <Link
              href={buildHref({ category: category ?? undefined, remoteOnly, page: page + 1 })}
              className="underline underline-offset-4"
            >
              Page suivante
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  )
}

function asString(value: string | string[] | undefined): string | null {
  return typeof value === 'string' ? value : null
}

/**
 * Construit l'URL d'un filtre en conservant les autres.
 *
 * Changer de categorie remet la pagination a un : rester page 4 apres un
 * changement de filtre affiche une page vide, que l'utilisateur lit comme
 * "aucune offre".
 */
function buildHref(state: { category?: string; remoteOnly?: boolean; page?: number }): string {
  const params = new URLSearchParams()
  if (state.category) params.set('categorie', state.category)
  if (state.remoteOnly) params.set('distanciel', '1')
  if (state.page && state.page > 1) params.set('page', String(state.page))

  const query = params.toString()
  return query ? `/offres?${query}` : '/offres'
}

function FilterLink({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={
        active
          ? 'rounded-full bg-black px-3 py-1 text-sm text-white dark:bg-white dark:text-black'
          : 'rounded-full border border-black/15 px-3 py-1 text-sm text-black/70 hover:border-black/40 dark:border-white/20 dark:text-white/70 dark:hover:border-white/40'
      }
    >
      {label}
    </Link>
  )
}
