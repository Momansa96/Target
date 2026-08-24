import { auth } from '@clerk/nextjs/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database.types'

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
