import Link from 'next/link'
import { Show, SignInButton } from '@clerk/nextjs'

import { JobCard } from '@/components/JobCard'
import { CATEGORY_LABELS } from '@/components/CategoryBadge'
import { createPublicClient } from '@/lib/supabase/server'
import { CATEGORY_OPTIONS } from '@/lib/profile-options'

/** Assez pour montrer que le feed vit, pas assez pour concurrencer /offres. */
const PREVIEW_SIZE = 6

export default async function HomePage() {
  const supabase = createPublicClient()
  const [{ data: latest }, { count }, { data: all }] = await Promise.all([
    supabase
      .from('jobs')
      .select('*')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(PREVIEW_SIZE),
    supabase.from('jobs').select('id', { count: 'exact', head: true }),
    supabase.from('jobs').select('category'),
  ])

  const parCategorie = new Map<string, number>()
  for (const row of all ?? []) {
    parCategorie.set(row.category, (parCategorie.get(row.category) ?? 0) + 1)
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-20 pt-14">
      <section className="max-w-2xl">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          {count ?? 0} offres suivies en ce moment
        </p>

        <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          Les offres tech
          <br />
          <span className="text-accent">viennent à vous.</span>
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-muted">
          Sur un site d’emploi classique, il faut revenir chercher. Ici, vous décrivez une
          fois ce que vous faites — et chaque matin, les offres qui vous correspondent
          arrivent sur votre téléphone.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Show when="signed-in">
            <Link
              href="/onboarding"
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
            >
              Configurer mon profil
            </Link>
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-hover">
                Créer mon profil
              </button>
            </SignInButton>
          </Show>
          <Link
            href="/offres"
            className="rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-medium transition-colors hover:border-line-strong"
          >
            Parcourir sans compte
          </Link>
        </div>
      </section>

      {parCategorie.size > 0 && (
        <section className="mt-14">
          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.filter((option) => parCategorie.has(option.value)).map((option) => (
              <Link
                key={option.value}
                href={`/offres?categorie=${option.value}`}
                className="group flex items-baseline gap-2 rounded-lg border border-line bg-surface px-4 py-2.5 transition-colors hover:border-line-strong"
              >
                <span className="text-sm font-medium">{CATEGORY_LABELS[option.value]}</span>
                <span className="text-sm text-faint">{parCategorie.get(option.value)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {latest && latest.length > 0 && (
        <section className="mt-12">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-medium text-muted">Dernières offres</h2>
            <Link href="/offres" className="text-sm text-accent hover:underline underline-offset-4">
              Tout voir
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-16 border-t border-line pt-6 text-xs leading-relaxed text-faint">
        Offres agrégées depuis We Work Remotely, RemoteOK et Jobicy. Chaque annonce renvoie
        directement vers sa source d’origine.
      </p>
    </main>
  )
}
