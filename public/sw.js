/**
 * Service worker de Balise : reception des notifications, et rien d'autre.
 *
 * Pas de gestionnaire `fetch`, donc pas de cache hors ligne. Un cache d'app
 * shell mal invalide sert pendant des jours une version morte de l'interface,
 * pour un benefice nul ici : un agregateur d'offres consulte hors ligne
 * n'affiche que des offres perimees. L'installation sur l'ecran d'accueil et
 * l'abonnement push ne demandent ni l'un ni l'autre un gestionnaire `fetch`.
 *
 * Servi depuis /public, donc a la racine du site : c'est ce qui lui donne la
 * portee '/' sans en-tete Service-Worker-Allowed. src/proxy.ts l'exclut de son
 * matcher, sinon Clerk resoudrait une session pour le telecharger.
 */

self.addEventListener('push', (event) => {
  // Sans donnees, on n'invente pas de contenu : une notification vide est pire
  // que pas de notification. userVisibleOnly impose d'en afficher une, on dit
  // donc la seule chose qui reste vraie.
  const charge = event.data ? event.data.json() : {}

  event.waitUntil(
    self.registration.showNotification(charge.title ?? 'Balise', {
      body: charge.body ?? 'De nouvelles offres vous attendent.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      // Une seule notification a l'ecran a la fois : sans tag, deux envois
      // successifs empilent deux lignes qui disent la meme chose.
      tag: 'balise-selection-du-jour',
      renotify: true,
      data: { url: charge.url ?? '/pour-toi' },
    }),
  )
})

self.addEventListener('install', () => {
  // Sans skipWaiting, une version corrigee du worker attend la fermeture de
  // tous les onglets pour prendre la main : sur une application installee, cela
  // peut durer des semaines.
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  // Prendre le controle des pages deja ouvertes, faute de quoi WindowClient
  // .navigate refuse d'agir sur elles au premier clic sur une notification.
  event.waitUntil(self.clients.claim())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const cible = event.notification.data?.url ?? '/pour-toi'

  event.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })

      // Reutiliser l'onglet deja ouvert plutot qu'en empiler un a chaque
      // notification : sur telephone, l'application installee est une fenetre
      // unique, et en ouvrir une seconde perd l'etat de la premiere.
      for (const fenetre of fenetres) {
        if (new URL(fenetre.url).origin !== self.location.origin) continue

        await fenetre.focus()
        try {
          // navigate echoue sur une fenetre que ce worker ne controle pas
          // encore ; on ouvre alors un onglet plutot que de laisser
          // l'utilisateur sur la page ou il etait, sans rapport avec la
          // notification qu'il vient de toucher.
          return await fenetre.navigate(cible)
        } catch {
          return self.clients.openWindow(cible)
        }
      }

      return self.clients.openWindow(cible)
    })(),
  )
})
