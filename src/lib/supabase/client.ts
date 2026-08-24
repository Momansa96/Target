import { createBrowserClient } from '@supabase/ssr'

import type { Database } from '@/types/database.types'

/**
 * Client Supabase pour les composants navigateur.
 *
 * Utilise la cle anon, exposee publiquement : sa portee est entierement definie
 * par les politiques RLS (voir supabase/migrations/*_rls_policies.sql). Toute
 * lecture non couverte par une politique renvoie une liste vide, jamais une
 * erreur — ne pas confondre "aucun droit" et "aucune donnee" en debug.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
