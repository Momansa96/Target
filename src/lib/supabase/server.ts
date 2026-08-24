import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

import type { Database } from '@/types/database.types'

/**
 * Client Supabase pour les composants et routes serveur.
 *
 * La session vit dans les cookies : sans le relais setAll ci-dessous, le jeton
 * rafraichi cote serveur ne redescendrait pas au navigateur et l'utilisateur
 * serait deconnecte a l'expiration, sans message.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            )
          } catch {
            // Appele depuis un Server Component, ou l'ecriture de cookie est
            // interdite. Sans consequence : le middleware rafraichit deja la
            // session a chaque requete.
          }
        },
      },
    },
  )
}
