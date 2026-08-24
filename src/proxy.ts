import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/**
 * Rafraichit la session Supabase a chaque requete.
 *
 * Les Server Components ne peuvent pas ecrire de cookie : sans ce proxy,
 * un jeton expire ne serait jamais renouvele et l'utilisateur se retrouverait
 * deconnecte au bout d'une heure, sans action de sa part.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // getUser() et non getSession() : seul getUser() revalide le jeton aupres du
  // serveur Supabase. getSession() se contente de lire le cookie, qu'un client
  // peut forger.
  await supabase.auth.getUser()

  return response
}

export const config = {
  matcher: [
    // Tout sauf les fichiers statiques et les images : inutile de rafraichir
    // une session pour servir une icone.
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
