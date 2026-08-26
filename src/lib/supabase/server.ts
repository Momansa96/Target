import { auth } from '@clerk/nextjs/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database.types'

export type { Database }

/**
 * Client Supabase cote serveur, portant le jeton Clerk.
 *
 * Supabase valide ce jeton comme fournisseur tiers : les politiques RLS lisent
 * ensuite l'identifiant Clerk dans auth.jwt() ->> 'sub'. Sans jeton, la requete
 * arrive en role anon et ne renvoie rien — une liste vide, jamais une erreur.
 * C'est le piege de debug a connaitre : "aucune donnee" et "pas authentifie"
 * se ressemblent.
 */
export async function createClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      accessToken: async () => (await auth()).getToken(),
    },
  )
}

/**
 * Client Supabase sans identite, pour les lectures publiques.
 *
 * Le feed d'offres est lisible sans compte : y attacher le jeton Clerk forcerait
 * chaque page a lire les en-tetes de la requete, donc a etre rendue a la
 * demande, alors que la meme reponse convient a tous les visiteurs. C'est aussi
 * ce qui evite l'avertissement "Dynamic server usage" au build.
 *
 * Ne jamais l'utiliser pour lire un profil : sans jeton, les politiques RLS
 * renvoient une liste vide, ce qui ressemble a "aucune donnee" et non a "pas
 * authentifie".
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
