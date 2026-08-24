import { createClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database.types'

/**
 * Client a privileges service_role : contourne RLS.
 *
 * Reserve au script de collecte et au cron de notification, qui doivent ecrire
 * dans jobs et lire tous les profils. Ne jamais l'importer depuis un composant
 * client : la cle partirait dans le bundle navigateur et donnerait a n'importe
 * quel visiteur un acces total en ecriture a la base.
 */
export function createAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  // Echec bruyant plutot que client silencieusement limite aux droits anon :
  // sans cle, les insertions echoueraient une a une avec un 401 obscur.
  if (!serviceRoleKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY absente : le client admin ne peut pas etre construit.',
    )
  }

  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
