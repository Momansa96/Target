import type { MetadataRoute } from 'next'

/**
 * Manifeste de la PWA, servi par Next a /manifest.webmanifest.
 *
 * Il ne sert pas a "faire application" : c'est lui qui rend l'installation sur
 * l'ecran d'accueil possible, et sur iOS cette installation est la condition
 * pour recevoir la moindre notification (iOS 16.4+).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Balise — les offres tech qui vous correspondent',
    short_name: 'Balise',
    description:
      "Chaque matin, les offres d'emploi tech qui correspondent a votre profil, poussees directement sur votre telephone.",
    lang: 'fr',
    start_url: '/',
    // Le feed reste consultable sans compte : ouvrir sur l'accueil et non sur
    // "Pour toi" evite une redirection vers la connexion au premier lancement.
    display: 'standalone',
    // Reprises de globals.css. background_color est la couleur de l'ecran de
    // demarrage : un blanc par defaut ferait un flash sur un theme sombre.
    background_color: '#0c0a09',
    theme_color: '#c2410c',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      // Le motif tient dans les 60 % centraux, la zone qu'Android garantit
      // visible quand il redecoupe l'icone selon la forme du lanceur.
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
