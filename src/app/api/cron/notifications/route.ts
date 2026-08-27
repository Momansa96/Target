import { timingSafeEqual } from 'node:crypto'

import { NextResponse } from 'next/server'
import webpush from 'web-push'

import { DIGEST_WINDOW_HOURS, buildDigest } from '@/lib/notifications'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Envoi quotidien des notifications, declenche par Vercel Cron (voir
 * vercel.json).
 *
 * Tourne avec la cle service_role : il lit tous les profils et tous les
 * abonnements, ce qu'aucune politique RLS n'autorise, par construction.
 */

// Le plafond du plan gratuit. La boucle envoie en parallele par profil ; au-dela
// de quelques centaines d'abonnes il faudra decouper en lots successifs plutot
// que d'esperer que tout tienne dans une seule invocation.
export const maxDuration = 60

/**
 * Fenetre de lecture des offres. 500 suffit tres largement a un jour de
 * collecte (environ 150 offres retenues sur quatre sources) ; la borne evite de
 * charger toute la table le jour ou une source deverse son historique.
 */
const MAX_OFFRES = 500

/**
 * Duree de vie du message chez le service de push, en secondes.
 *
 * Douze heures : un telephone eteint toute la journee ne doit pas recevoir la
 * selection de la veille en meme temps que celle du matin. Passe ce delai, le
 * message est abandonne — c'est le comportement voulu, "Pour toi" reste la.
 */
const TTL = 12 * 3600

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    // Echec bruyant : sans secret, la route serait ouverte a tous et n'importe
    // qui pourrait declencher l'envoi quotidien autant de fois qu'il veut.
    console.error('[notifications] CRON_SECRET absente : envoi refuse')
    return NextResponse.json({ error: 'Cron non configure' }, { status: 500 })
  }

  if (!estAutorise(request.headers.get('authorization'), secret)) {
    return NextResponse.json({ error: 'Non autorise' }, { status: 401 })
  }

  const publique = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privee = process.env.VAPID_PRIVATE_KEY
  const sujet = process.env.VAPID_SUBJECT
  if (!publique || !privee || !sujet) {
    console.error('[notifications] cles VAPID incompletes : envoi refuse')
    return NextResponse.json({ error: 'Cles VAPID absentes' }, { status: 500 })
  }
  webpush.setVapidDetails(sujet, publique, privee)

  const supabase = createAdminClient()
  const depuis = new Date(Date.now() - DIGEST_WINDOW_HOURS * 3600 * 1000).toISOString()

  const { data: jobs, error: erreurOffres } = await supabase
    .from('jobs')
    .select('*')
    .gte('fetched_at', depuis)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(MAX_OFFRES)

  if (erreurOffres) {
    console.error('[notifications] lecture des offres impossible:', erreurOffres.message)
    return NextResponse.json({ error: 'Lecture des offres impossible' }, { status: 500 })
  }

  // Aucune offre collectee depuis hier : inutile de parcourir les profils, et
  // surtout aucune notification a envoyer. Un envoi "0 offre" apprend a
  // ignorer les suivants.
  if (!jobs || jobs.length === 0) {
    console.log('[notifications] aucune offre dans la fenetre, aucun envoi')
    return NextResponse.json({ offres: 0, notifies: 0, envois: 0, expires: 0 })
  }

  const [{ data: profiles, error: erreurProfils }, { data: subscriptions, error: erreurAbos }] =
    await Promise.all([
      supabase.from('developer_profiles').select('*'),
      supabase.from('push_subscriptions').select('*'),
    ])

  if (erreurProfils || erreurAbos) {
    console.error(
      '[notifications] lecture des profils ou abonnements impossible:',
      erreurProfils?.message ?? erreurAbos?.message,
    )
    return NextResponse.json({ error: 'Lecture des destinataires impossible' }, { status: 500 })
  }

  const parUtilisateur = new Map<string, typeof subscriptions>()
  for (const abonnement of subscriptions ?? []) {
    const liste = parUtilisateur.get(abonnement.user_id) ?? []
    liste.push(abonnement)
    parUtilisateur.set(abonnement.user_id, liste)
  }

  const expires: string[] = []
  let notifies = 0
  let envois = 0

  for (const profile of profiles ?? []) {
    const abonnements = parUtilisateur.get(profile.id)
    if (!abonnements || abonnements.length === 0) continue

    const digest = buildDigest(profile, jobs)
    if (!digest) continue

    const charge = JSON.stringify({
      title: digest.title,
      body: digest.body,
      url: digest.url,
    })

    // allSettled et non all : l'echec d'un appareil ne doit pas priver les
    // autres appareils du meme utilisateur, ni les utilisateurs suivants.
    const resultats = await Promise.allSettled(
      abonnements.map((abonnement) =>
        webpush.sendNotification(
          {
            endpoint: abonnement.endpoint,
            keys: { p256dh: abonnement.keys_p256dh, auth: abonnement.keys_auth },
          },
          charge,
          { TTL },
        ),
      ),
    )

    let recu = false
    resultats.forEach((resultat, index) => {
      if (resultat.status === 'fulfilled') {
        envois++
        recu = true
        return
      }

      const code = (resultat.reason as { statusCode?: number })?.statusCode
      // 404 et 410 : le service de push declare l'abonnement mort. C'est la
      // seule facon de nettoyer la table — un navigateur desinstalle ne
      // previent personne.
      if (code === 404 || code === 410) {
        expires.push(abonnements[index].endpoint)
        return
      }

      console.error(
        '[notifications] echec envoi:',
        code ?? 'sans code',
        (resultat.reason as Error)?.message,
      )
    })

    if (recu) notifies++
  }

  if (expires.length > 0) {
    const { error } = await supabase.from('push_subscriptions').delete().in('endpoint', expires)
    if (error) {
      // Non bloquant : les endpoints morts seront represents demain et
      // retomberont sur le meme nettoyage.
      console.error('[notifications] purge des abonnements expires impossible:', error.message)
    }
  }

  console.log(
    `[notifications] ${jobs.length} offres, ${notifies} utilisateurs notifies, ${envois} envois, ${expires.length} abonnements expires`,
  )

  return NextResponse.json({
    offres: jobs.length,
    notifies,
    envois,
    expires: expires.length,
  })
}

/**
 * Compare l'en-tete Authorization au secret, en temps constant.
 *
 * Vercel Cron envoie "Bearer <CRON_SECRET>". Une comparaison par === divulgue
 * la longueur du prefixe commun a qui mesure le temps de reponse ; le secret
 * etant devinable octet par octet, autant s'en tenir a timingSafeEqual.
 */
function estAutorise(entete: string | null, secret: string): boolean {
  if (!entete?.startsWith('Bearer ')) return false

  const fourni = Buffer.from(entete.slice('Bearer '.length))
  const attendu = Buffer.from(secret)

  // timingSafeEqual jette si les longueurs different : la verifier d'abord ne
  // divulgue que la longueur du secret, deja deductible autrement.
  return fourni.length === attendu.length && timingSafeEqual(fourni, attendu)
}
