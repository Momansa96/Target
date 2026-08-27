'use client'

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

import { removeSubscription, saveSubscription } from './actions'

/**
 * La cle VAPID publique voyage en base64url ; l'API Push attend des octets.
 * Conversion reprise du guide PWA de Next.
 */
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const complement = '='.repeat((4 - (base64.length % 4)) % 4)
  const normalise = (base64 + complement).replace(/-/g, '+').replace(/_/g, '/')
  const binaire = window.atob(normalise)

  // Tampon alloue explicitement : `new Uint8Array(longueur)` est type sur
  // ArrayBufferLike, qui couvre SharedArrayBuffer, et applicationServerKey
  // n'accepte qu'un vrai ArrayBuffer.
  const octets = new Uint8Array(new ArrayBuffer(binaire.length))
  for (let index = 0; index < binaire.length; index++) {
    octets[index] = binaire.charCodeAt(index)
  }
  return octets
}

/**
 * Ce que le navigateur dit de lui-meme, lu une fois pour toutes.
 *
 * Ces valeurs ne changent pas pendant la vie de la page, mais elles n'existent
 * pas au rendu serveur : les lire dans un effet obligerait a les recopier en
 * etat, donc a declencher un second rendu a chaque affichage. useSyncExternal
 * Store rend "pas encore connu" explicite, sous la forme d'un null au premier
 * rendu.
 */
interface Environnement {
  supporte: boolean
  surIos: boolean
  installe: boolean
  permission: NotificationPermission | null
}

let environnementLu: Environnement | null = null

function lireEnvironnement(): Environnement {
  // Le resultat doit garder la meme identite d'un appel a l'autre : un objet
  // neuf a chaque lecture ferait boucler useSyncExternalStore.
  environnementLu ??= {
    supporte:
      'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    surIos: /iPad|iPhone|iPod/.test(navigator.userAgent),
    installe:
      window.matchMedia('(display-mode: standalone)').matches ||
      // Propriete non standard, seule facon de detecter le mode autonome sur
      // les versions d'iOS qui ne renseignent pas display-mode.
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    permission: 'Notification' in window ? Notification.permission : null,
  }
  return environnementLu
}

/** Aucune de ces valeurs ne bouge : il n'y a rien a ecouter. */
const SANS_ABONNEMENT = () => () => {}

interface Props {
  /** Endpoints deja enregistres en base pour ce compte, tous appareils confondus. */
  endpoints: string[]
  /** null quand les cles VAPID ne sont pas configurees : on le dit plutot que d'echouer a l'usage. */
  vapidPublicKey: string | null
}

export function NotificationSettings({ endpoints, vapidPublicKey }: Props) {
  const environnement = useSyncExternalStore(SANS_ABONNEMENT, lireEnvironnement, () => null)

  // La permission accordee pendant la session prime sur celle lue au chargement,
  // que le cache d'environnement fige.
  const [permissionChoisie, setPermissionChoisie] = useState<NotificationPermission | null>(null)
  const [abonnement, setAbonnement] = useState<PushSubscription | null>(null)
  const [enregistre, setEnregistre] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const permission = permissionChoisie ?? environnement?.permission ?? null

  useEffect(() => {
    if (!environnement?.supporte) return

    let abandonne = false

    // Enregistrer le worker ne demande aucune permission : c'est l'appel a
    // Notification.requestPermission qui doit attendre un geste, et il vit dans
    // activer().
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => registration.pushManager.getSubscription())
      .then((existant) => {
        if (abandonne) return
        setAbonnement(existant)
        setEnregistre(existant !== null && endpoints.includes(existant.endpoint))
      })
      .catch((cause) => {
        if (abandonne) return
        console.error('[push.register] echec enregistrement du worker:', cause)
        setErreur("Le service de notification n'a pas pu démarrer sur cet appareil.")
      })

    return () => {
      abandonne = true
    }
  }, [environnement, endpoints])

  const activer = useCallback(async () => {
    if (!vapidPublicKey) return

    setEnCours(true)
    setErreur(null)

    try {
      // Demande de permission declenchee par le clic, jamais au chargement : un
      // navigateur qui voit la demande arriver sans geste la refuse d'office, et
      // ce refus est definitif jusqu'a intervention dans les reglages.
      const reponse = await Notification.requestPermission()
      setPermissionChoisie(reponse)
      if (reponse !== 'granted') return

      const registration = await navigator.serviceWorker.ready
      // Reutiliser l'abonnement existant plutot qu'en creer un second : le
      // navigateur en garde un seul par worker, et souscrire a nouveau avec une
      // autre cle serveur echouerait.
      const souscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        }))

      const { endpoint, keys } = souscription.toJSON() as {
        endpoint?: string
        keys?: { p256dh?: string; auth?: string }
      }

      if (!endpoint || !keys?.p256dh || !keys.auth) {
        setErreur("Cet appareil n'a pas fourni d'abonnement exploitable.")
        return
      }

      const resultat = await saveSubscription({
        endpoint,
        keys: { p256dh: keys.p256dh, auth: keys.auth },
      })
      if (resultat.error) {
        setErreur(resultat.error)
        return
      }

      setAbonnement(souscription)
      // L'etat actif n'est affiche qu'apres confirmation de l'ecriture par le
      // serveur : sans ligne en base, aucune notification ne partira jamais.
      setEnregistre(true)
    } catch (cause) {
      console.error('[push.activate] echec activation:', cause)
      setErreur("L'activation a échoué sur cet appareil. Réessayez dans un instant.")
    } finally {
      setEnCours(false)
    }
  }, [vapidPublicKey])

  const desactiver = useCallback(async () => {
    if (!abonnement) return

    setEnCours(true)
    setErreur(null)

    try {
      // Le serveur d'abord : c'est l'oubli de la ligne en base qui arrete les
      // envois. Se desabonner cote navigateur sans cela laisserait le cron
      // pousser dans le vide jusqu'au premier 410.
      const resultat = await removeSubscription(abonnement.endpoint)
      if (resultat.error) {
        setErreur(resultat.error)
        return
      }

      await abonnement.unsubscribe()
      setAbonnement(null)
      setEnregistre(false)
    } catch (cause) {
      console.error('[push.deactivate] echec desactivation:', cause)
      setErreur('La désactivation a échoué. Réessayez dans un instant.')
    } finally {
      setEnCours(false)
    }
  }, [abonnement])

  if (!environnement) {
    return <Cadre>Vérification de cet appareil…</Cadre>
  }

  // iOS n'expose l'API Push qu'aux applications ajoutees a l'ecran d'accueil.
  // Ce n'est pas une panne a corriger : c'est le seul chemin qu'Apple ouvre.
  if (!environnement.supporte && environnement.surIos && !environnement.installe) {
    return (
      <Cadre>
        <p className="font-medium">Une étape de plus sur iPhone et iPad</p>
        <p className="mt-2 text-sm text-muted">
          Apple ne délivre les notifications qu’aux applications installées. Touchez le bouton
          de partage de Safari, puis « Sur l’écran d’accueil », et rouvrez Balise depuis
          l’icône : cette page proposera alors de les activer.
        </p>
        <p className="mt-2 text-xs text-faint">Nécessite iOS 16.4 ou plus récent.</p>
      </Cadre>
    )
  }

  if (!environnement.supporte) {
    return (
      <Cadre>
        <p className="font-medium">Notifications indisponibles sur cet appareil</p>
        <p className="mt-2 text-sm text-muted">
          Ce navigateur ne gère pas les notifications web. Balise reste consultable, et « Pour
          toi » affiche la même sélection que celle qui aurait été envoyée.
        </p>
      </Cadre>
    )
  }

  if (!vapidPublicKey) {
    return (
      <Cadre>
        <p className="font-medium">Notifications pas encore configurées</p>
        <p className="mt-2 text-sm text-muted">
          Le serveur n’a pas de clés d’envoi. Rien ne peut être activé tant qu’elles ne sont
          pas renseignées.
        </p>
      </Cadre>
    )
  }

  if (permission === 'denied') {
    return (
      <Cadre>
        <p className="font-medium">Notifications bloquées par le navigateur</p>
        <p className="mt-2 text-sm text-muted">
          Le blocage a été enregistré pour ce site et ne peut pas être levé depuis cette page.
          Ouvrez les réglages du navigateur pour Balise, autorisez les notifications, puis
          revenez ici.
        </p>
      </Cadre>
    )
  }

  return (
    <Cadre>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-medium">
            {enregistre ? 'Alertes actives sur cet appareil' : 'Alertes inactives sur cet appareil'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {enregistre
              ? 'Chaque matin à 9 h, les offres qui dépassent votre seuil de correspondance.'
              : 'Une notification par jour, uniquement les matins où une offre vous correspond.'}
          </p>
        </div>

        {enregistre ? (
          <button
            type="button"
            onClick={desactiver}
            disabled={enCours}
            className="rounded-lg border border-line bg-surface px-4 py-2 text-sm transition-colors hover:border-line-strong disabled:opacity-50"
          >
            {enCours ? 'Désactivation…' : 'Désactiver'}
          </button>
        ) : (
          <button
            type="button"
            onClick={activer}
            disabled={enCours}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-50"
          >
            {enCours ? 'Activation…' : 'Activer les alertes'}
          </button>
        )}
      </div>

      {/* Le navigateur a garde un abonnement que la base ne connait pas : le cas
          se produit quand le navigateur renouvelle l'abonnement de lui-meme, ou
          apres un menage cote serveur. Le dire plutot que d'afficher "inactif"
          sans explication. */}
      {!enregistre && abonnement && (
        <p className="mt-4 text-sm text-muted">
          Cet appareil avait déjà été autorisé, mais il n’est plus enregistré côté serveur.
          Réactivez-le : le navigateur ne redemandera pas la permission.
        </p>
      )}

      {erreur && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {erreur}
        </p>
      )}

      {permission === 'default' && !enregistre && (
        <p className="mt-4 text-xs text-faint">
          Le navigateur demandera votre autorisation au moment du clic.
        </p>
      )}
    </Cadre>
  )
}

function Cadre({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-line bg-surface p-5">{children}</div>
}
