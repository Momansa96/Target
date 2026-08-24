'use client'

import { useMemo } from 'react'
import { useSession } from '@clerk/nextjs'
import { createClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database.types'

/**
 * Client Supabase pour le navigateur, portant le jeton Clerk.
 *
 * Expose sous forme de hook et non de fonction libre : le jeton depend de la
 * session courante, qu'un client construit une fois pour toutes au chargement
 * du module ne verrait jamais changer. Le useMemo evite d'en recreer un a
 * chaque rendu, ce qui reouvrirait les canaux temps reel a chaque frappe.
 */
export function useSupabase() {
  const { session } = useSession()

  return useMemo(
    () =>
      createClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          accessToken: async () => (await session?.getToken()) ?? null,
        },
      ),
    [session],
  )
}
