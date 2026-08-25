import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

import { ProfileForm } from './ProfileForm'

export const metadata = { title: 'Votre profil — Balise' }

export default async function OnboardingPage() {
  const { userId } = await auth()
  if (!userId) redirect('/')

  const supabase = await createClient()
  // maybeSingle et non single : a la premiere visite le profil n'existe pas
  // encore, et single traiterait cette absence comme une erreur.
  const { data: profile, error } = await supabase
    .from('developer_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    // Une lecture vide est normale ; une erreur de lecture ne l'est pas, et
    // signale le plus souvent un jeton non accepte par Supabase.
    console.error('[profil.load] echec lecture:', error.code, error.message)
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">
        {profile ? 'Votre profil' : 'Dites-nous ce que vous cherchez'}
      </h1>
      <p className="mt-2 mb-10 text-sm text-black/60 dark:text-white/60">
        {profile
          ? 'Modifiez ces réponses quand vos envies changent : les offres suivront dès la prochaine sélection.'
          : 'Ces quatre réponses déterminent les offres qui vous seront poussées chaque matin.'}
      </p>

      <ProfileForm profile={profile ?? null} />
    </main>
  )
}
