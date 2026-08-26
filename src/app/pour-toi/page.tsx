import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

import { JobCard } from '@/components/JobCard'
import { SCORE_THRESHOLD, rankJobs } from '@/lib/matching'
import { CATEGORY_OPTIONS, LEVEL_OPTIONS, LOCATION_OPTIONS } from '@/lib/profile-options'
import { createClient, createPublicClient } from '@/lib/supabase/server'

export const metadata = { title: 'Pour toi — Balise' }

/**
 * Le score se calcule en memoire sur les offres recentes.
 *
 * Une requete SQL ne peut pas exprimer le prorata de stack sans fonction
 * dediee, et 300 lignes se scorent en quelques millisecondes. Ce plafond sera a
 * revoir le jour ou le feed depassera quelques milliers d'offres : il faudra
 * alors preselectionner en base sur la categorie et le recouvrement de tags
 * avant de scorer.
 */
const SCORING_WINDOW = 300

export default async function PourToiPage() {
  const { userId } = await auth()
  if (!userId) redirect('/')

  // Client porteur du jeton Clerk : le profil est protege par RLS et revient
  // vide sans identite.
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('developer_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (!profile) redirect('/onboarding')

  // Les offres sont publiques : inutile d'y attacher le jeton.
  const { data: jobs } = await createPublicClient()
    .from('jobs')
    .select('*')
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(SCORING_WINDOW)

  const ranked = rankJobs(jobs ?? [], profile)
  const categorie = CATEGORY_OPTIONS.find((o) => o.value === profile.category)?.label
  const niveau = LEVEL_OPTIONS.find((o) => o.value === profile.level)?.label
  const lieu = LOCATION_OPTIONS.find((o) => o.value === profile.location_pref)?.label

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-20 pt-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Pour toi</h1>
          <p className="mt-1.5 text-sm text-muted">
            {categorie} · {niveau} · {lieu} · {profile.stack.length} technologie
            {profile.stack.length > 1 ? 's' : ''}
          </p>
        </div>
        <Link
          href="/onboarding"
          className="rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:border-line-strong"
        >
          Ajuster mon profil
        </Link>
      </div>

      {ranked.length > 0 ? (
        <>
          <p className="mt-6 text-sm text-muted">
            {ranked.length} offre{ranked.length > 1 ? 's' : ''} au-dessus de {SCORE_THRESHOLD}
            /100, la plus proche en premier.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.map(({ job, score, matchedStack }) => (
              <div key={job.id} className="flex flex-col gap-1.5">
                <JobCard job={job} />
                <p className="px-1 text-xs text-faint">
                  <span className="font-medium text-accent">{score}/100</span>
                  {matchedStack.length > 0 && <> · {matchedStack.join(', ')}</>}
                </p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-16 text-center">
          <p className="text-sm text-muted">
            Aucune offre n’atteint {SCORE_THRESHOLD}/100 avec ce profil pour l’instant.
          </p>
          {/* Une liste vide sans issue est un cul-de-sac : on dit quoi faire.
              Elargir la stack est le levier le plus efficace, elle pese 40 points. */}
          <p className="mx-auto mt-2 max-w-md text-sm text-faint">
            Le feed se renouvelle deux fois par jour. En attendant, ajouter des technologies
            à votre profil élargit la sélection — elles pèsent 40 points sur 100.
          </p>
          <Link
            href="/offres"
            className="mt-6 inline-block rounded-lg border border-line bg-surface px-5 py-2.5 text-sm transition-colors hover:border-line-strong"
          >
            Parcourir toutes les offres
          </Link>
        </div>
      )}
    </main>
  )
}
