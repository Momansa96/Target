import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'

/**
 * Point d'atterrissage du lien magique.
 *
 * Supabase renvoie l'utilisateur ici avec un code a echanger contre une
 * session. L'echange doit se faire cote serveur : c'est lui qui pose les
 * cookies de session, qu'un composant client ne peut pas ecrire de facon
 * durable.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // Permet de renvoyer l'utilisateur la ou il allait avant d'etre invite a se
  // connecter, plutot que systematiquement a l'accueil.
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }

    // Motif stable et greppable : un lien expire ou deja consomme est le cas
    // d'echec le plus frequent, il doit se distinguer d'une panne Supabase.
    console.error('[auth.callback] echange du code impossible:', error.message)
  }

  return NextResponse.redirect(`${origin}/auth/erreur`)
}
