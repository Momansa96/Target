import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

import { SCORE_THRESHOLD } from '@/lib/matching'
import { createClient } from '@/lib/supabase/server'

import { NotificationSettings } from './NotificationSettings'

export const metadata = { title: 'Alertes — Balise' }

export default async function AlertesPage() {
  const { userId } = await auth()
  if (!userId) redirect('/')

  const supabase = await createClient()
  const [{ data: profile }, { data: subscriptions }] = await Promise.all([
    supabase.from('developer_profiles').select('id').eq('id', userId).maybeSingle(),
    supabase.from('push_subscriptions').select('endpoint').eq('user_id', userId),
  ])

  // Sans profil, aucune selection ne peut etre calculee : activer les alertes
  // n'enverrait jamais rien. On renvoie la ou la valeur se cree.
  if (!profile) redirect('/onboarding')

  const endpoints = (subscriptions ?? []).map((subscription) => subscription.endpoint)

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-20 pt-12">
      <h1 className="text-2xl font-semibold tracking-tight">Alertes</h1>
      <p className="mt-2 mb-8 text-sm text-muted">
        Une notification par matin, sur les appareils que vous autorisez, quand des offres
        dépassent {SCORE_THRESHOLD}/100 de correspondance avec votre profil.
      </p>

      <NotificationSettings
        endpoints={endpoints}
        vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
      />

      {/* Un abonnement vaut pour un navigateur, pas pour un compte : le dire
          evite de croire que desactiver ici coupe le telephone reste allume. */}
      {endpoints.length > 1 && (
        <p className="mt-4 text-sm text-muted">
          {endpoints.length} appareils reçoivent actuellement vos alertes. Chacun s’active et se
          désactive depuis lui-même.
        </p>
      )}

      <section className="mt-10 border-t border-line pt-8">
        <h2 className="text-sm font-medium">Ce qui décide du contenu</h2>
        <p className="mt-2 text-sm text-muted">
          Votre spécialité, vos technologies et votre préférence de lieu forment le score de
          correspondance. Modifier le profil change la sélection dès le lendemain matin.
        </p>
        <Link
          href="/onboarding"
          className="mt-4 inline-block rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:border-line-strong"
        >
          Modifier mon profil
        </Link>
      </section>
    </main>
  )
}
