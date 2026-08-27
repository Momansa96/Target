import type { Database } from '@/types/database.types'

import { rankJobs } from './matching.ts'

type Job = Database['public']['Tables']['jobs']['Row']
type Profile = Database['public']['Tables']['developer_profiles']['Row']

/**
 * Fenetre de fraicheur des offres notifiees, en heures.
 *
 * Calee sur la periode entre deux envois : le cron tourne une fois par jour, et
 * une fenetre plus large renotifierait chaque matin les memes offres. Elle se
 * mesure sur `fetched_at` et non sur `published_at`, que certaines sources
 * laissent vide ou renseignent a la date de mise en avant de l'annonce.
 */
export const DIGEST_WINDOW_HOURS = 24

/** Contenu d'une notification quotidienne, pret a serialiser vers le worker. */
export interface Digest {
  title: string
  body: string
  url: string
  /** Uniquement pour le journal : de quoi rejouer une selection contestee. */
  jobIds: string[]
}

/**
 * Construit la notification du jour pour un profil, ou null s'il n'y a rien a
 * dire.
 *
 * Renvoyer null plutot qu'un message vide est le coeur de la fonction : une
 * notification quotidienne qui annonce zero offre apprend a l'utilisateur a
 * ignorer les suivantes, et c'est la desinstallation qui suit.
 */
export function buildDigest(profile: Profile, jobs: Job[]): Digest | null {
  const classees = rankJobs(jobs, profile)
  if (classees.length === 0) return null

  const [meilleure, ...reste] = classees
  const entreprise = meilleure.job.company

  if (reste.length === 0) {
    return {
      title: 'Une offre pour vous ce matin',
      body: entreprise ? `${meilleure.job.title} · ${entreprise}` : meilleure.job.title,
      // Une seule offre : ouvrir directement sa fiche epargne un ecran
      // intermediaire ou elle serait de toute facon seule.
      url: `/offres/${meilleure.job.id}`,
      jobIds: [meilleure.job.id],
    }
  }

  return {
    title: `${classees.length} offres pour vous ce matin`,
    body: `${meilleure.job.title}${entreprise ? ` · ${entreprise}` : ''}, et ${reste.length} autre${
      reste.length > 1 ? 's' : ''
    }`,
    url: '/pour-toi',
    jobIds: classees.map((classee) => classee.job.id),
  }
}
