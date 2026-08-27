import { clerkMiddleware } from '@clerk/nextjs/server'

/**
 * Clerk lit la session a chaque requete et l'expose a auth() cote serveur.
 *
 * Aucune route n'est protegee ici : le feed d'offres doit rester accessible
 * sans compte, c'est le canal de decouverte et de referencement du produit.
 * Les pages reservees verifient la session individuellement.
 */
export default clerkMiddleware()

export const config = {
  matcher: [
    // Tout sauf les fichiers statiques : inutile de resoudre une session pour
    // servir une icone.
    //
    // api/cron en est exclu aussi : ces routes s'authentifient par CRON_SECRET
    // et n'ont pas de session. Les faire passer par Clerk ferait dependre
    // l'envoi quotidien de la disponibilite d'un service qu'il n'utilise pas.
    '/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
