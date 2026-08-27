'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'

import { createAdminClient } from '@/lib/supabase/admin'

/** Ce que le navigateur renvoie de PushSubscription.toJSON(). */
export interface SubscriptionInput {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export interface SubscriptionResult {
  error: string | null
}

/**
 * Longueurs de garde. Les valeurs reelles tiennent tres largement dedans
 * (endpoint FCM autour de 200 caracteres, cles de 22 et 87) : la borne n'est la
 * que pour qu'un appel forge ne remplisse pas la table.
 */
const MAX_ENDPOINT = 1024
const MAX_KEY = 256

/**
 * Enregistre l'abonnement push d'un appareil.
 *
 * Passe par le client service_role, alors que RLS autoriserait l'insertion :
 * `endpoint` est unique a l'echelle de la table, et un navigateur qui change de
 * compte Clerk renvoie le meme endpoint. La ligne doit alors changer de
 * proprietaire — ce qu'aucune politique ne peut faire, l'ancien proprietaire
 * n'etant plus la pour l'autoriser. Sans cela, l'activation echouerait
 * indefiniment sur une violation d'unicite invisible cote interface.
 *
 * L'identite vient de Clerk, jamais du client : `user_id` n'est pas un
 * parametre de cette action.
 */
export async function saveSubscription(input: SubscriptionInput): Promise<SubscriptionResult> {
  const { userId } = await auth()
  if (!userId) return { error: 'Session expirée. Reconnectez-vous.' }

  if (
    !input?.endpoint?.startsWith('https://') ||
    input.endpoint.length > MAX_ENDPOINT ||
    !input.keys?.p256dh ||
    !input.keys?.auth ||
    input.keys.p256dh.length > MAX_KEY ||
    input.keys.auth.length > MAX_KEY
  ) {
    return { error: 'Abonnement invalide. Réessayez depuis cet appareil.' }
  }

  const { error } = await createAdminClient()
    .from('push_subscriptions')
    .upsert(
      {
        user_id: userId,
        endpoint: input.endpoint,
        keys_p256dh: input.keys.p256dh,
        keys_auth: input.keys.auth,
      },
      { onConflict: 'endpoint' },
    )

  if (error) {
    // Motif greppable : un echec ici coupe silencieusement les notifications
    // d'un utilisateur qui croit les avoir activees.
    console.error('[push.save] echec enregistrement:', error.code, error.message)
    return { error: 'Activation impossible. Réessayez dans un instant.' }
  }

  revalidatePath('/alertes')
  return { error: null }
}

/**
 * Oublie l'abonnement d'un appareil.
 *
 * Filtre sur user_id en plus de l'endpoint : le client service_role ignore RLS,
 * et rien d'autre n'empecherait un endpoint devine de supprimer l'abonnement
 * d'un tiers.
 */
export async function removeSubscription(endpoint: string): Promise<SubscriptionResult> {
  const { userId } = await auth()
  if (!userId) return { error: 'Session expirée. Reconnectez-vous.' }

  const { error } = await createAdminClient()
    .from('push_subscriptions')
    .delete()
    .eq('user_id', userId)
    .eq('endpoint', endpoint)

  if (error) {
    console.error('[push.remove] echec suppression:', error.code, error.message)
    return { error: 'Désactivation impossible. Réessayez dans un instant.' }
  }

  revalidatePath('/alertes')
  return { error: null }
}
