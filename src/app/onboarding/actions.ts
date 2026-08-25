'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

import {
  CATEGORY_OPTIONS,
  LEVEL_OPTIONS,
  LOCATION_OPTIONS,
  parseOption,
} from '@/lib/profile-options'
import { keepKnownStack } from '@/lib/stack'
import { createClient } from '@/lib/supabase/server'

export interface ProfileFormState {
  error: string | null
  saved: boolean
}

export async function saveProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { userId } = await auth()
  if (!userId) return { error: 'Session expirée. Reconnectez-vous.', saved: false }

  const category = parseOption(CATEGORY_OPTIONS, formData.get('category'))
  const level = parseOption(LEVEL_OPTIONS, formData.get('level'))
  const locationPref = parseOption(LOCATION_OPTIONS, formData.get('location_pref'))
  const stack = keepKnownStack(formData.getAll('stack').map(String))

  if (!category || !level || !locationPref) {
    return { error: 'Choisissez une catégorie, un niveau et une préférence de lieu.', saved: false }
  }
  if (stack.length === 0) {
    // Sans stack, le score de matching perd 40 points sur 100 et le profil ne
    // recoit plus que des offres de sa categorie, toutes technologies
    // confondues. Autant le refuser que livrer des notifications sans valeur.
    return { error: 'Sélectionnez au moins une technologie.', saved: false }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('developer_profiles')
    // upsert et non insert : l'ecran sert aussi a modifier un profil existant,
    // et l'id est celui du compte Clerk, donc deja connu.
    .upsert(
      { id: userId, category, level, stack, location_pref: locationPref },
      { onConflict: 'id' },
    )

  if (error) {
    // Motif greppable : distingue un refus RLS d'une panne reseau.
    console.error('[profil.save] echec ecriture:', error.code, error.message)
    return { error: 'Enregistrement impossible. Réessayez dans un instant.', saved: false }
  }

  revalidatePath('/onboarding')
  // Le succes n'est annonce qu'apres confirmation de l'ecriture par le serveur.
  return { error: null, saved: true }
}
