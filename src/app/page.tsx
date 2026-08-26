import Link from 'next/link'
import { Show, SignInButton } from '@clerk/nextjs'

import { JobCard } from '@/components/JobCard'
import { createPublicClient } from '@/lib/supabase/server'

/** Assez pour montrer que le feed vit, pas assez pour concurrencer /offres. */
const PREVIEW_SIZE = 4

export default async function HomePage() {
  const supabase = createPublicClient()
  const [{ data: latest }, { count }] = await Promise.all([
    supabase
      .from('jobs')
      .select('*')
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(PREVIEW_SIZE),
    supabase.from('jobs').select('id', { count: 'exact', head: true }),
  ])

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16">
      <section className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Les offres tech viennent à vous.
        </h1>
        <p className="mt-4 text-black/65 dark:text-white/65">
          Sur un site d’emploi classique, il faut revenir chercher. Ici, vous décrivez une
          fois ce que vous faites, et les offres qui vous correspondent arrivent chaque matin
          sur votre téléphone.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Show when="signed-in">
            <Link
              href="/onboarding"
              className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-black"
            >
              Configurer mon profil
            </Link>
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-black">
                Créer mon profil
              </button>
            </SignInButton>
          </Show>
          <Link
            href="/offres"
            className="rounded-md border border-black/15 px-5 py-2.5 text-sm font-medium hover:border-black/40 dark:border-white/20 dark:hover:border-white/40"
          >
            Parcourir sans compte
          </Link>
        </div>
      </section>

      {latest && latest.length > 0 && (
        <section className="mt-16">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-medium">Dernières offres</h2>
            <p className="text-sm text-black/50 dark:text-white/50">
              {count ?? 0} au total
            </p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {latest.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
          <Link
            href="/offres"
            className="mt-5 inline-block text-sm underline underline-offset-4"
          >
            Voir toutes les offres
          </Link>
        </section>
      )}

      <p className="mt-16 text-xs text-black/50 dark:text-white/50">
        Offres agrégées depuis We Work Remotely et RemoteOK. Postuler renvoie toujours vers
        l’annonce d’origine.
      </p>
    </main>
  )
}
