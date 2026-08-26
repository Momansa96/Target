import type { RawJob } from '../types.ts'
import { stripHtml } from '../text.ts'

interface JoobleJob {
  title?: string
  location?: string
  snippet?: string
  type?: string
  link?: string
  company?: string
  updated?: string
}

/**
 * Mots-cles envoyes a Jooble.
 *
 * Jooble est un agregateur generaliste tous secteurs : sans restriction, il
 * renvoie majoritairement des offres hors tech. Le filtrage se fait donc a la
 * requete, puis une seconde fois a la categorisation, qui rejette ce qu'elle ne
 * sait pas classer.
 */
const KEYWORDS = 'developpeur OR developer OR software OR frontend OR backend OR devops'

/**
 * Jooble, API POST authentifiee par une cle dans le chemin de l'URL.
 *
 * NON TESTE : la cle API n'etait pas disponible a l'ecriture. La forme de la
 * reponse suit la documentation Jooble et n'a pas ete confrontee au service.
 * A verifier avant de considerer cette source comme active.
 */
export async function fetchJooble(apiKey: string, location: string): Promise<RawJob[]> {
  const response = await fetch(`https://jooble.org/api/${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keywords: KEYWORDS, location }),
  })

  if (!response.ok) {
    throw new Error(`Jooble a repondu ${response.status} ${response.statusText}`)
  }

  const payload = (await response.json()) as { jobs?: JoobleJob[] }
  const jobs = payload.jobs ?? []

  return jobs.flatMap((job) => {
    const title = job.title?.trim()
    const link = job.link?.trim()
    if (!title || !link) return []

    const location = job.location?.trim() || null

    return [
      {
        title,
        company: job.company?.trim() || null,
        description: job.snippet ? stripHtml(job.snippet) : null,
        location,
        // Jooble n'expose pas d'indicateur de teletravail : on ne le deduit que
        // d'une mention explicite, sans quoi une offre sur site serait poussee
        // a des profils qui ne cherchent que du distanciel.
        remote: /remote|teletravail|télétravail|a distance|à distance/i.test(
          `${title} ${location ?? ''} ${job.snippet ?? ''}`,
        ),
        contractType: null,
        level: null,
        originalUrl: link,
        companyLogo: null,
        publishedAt: job.updated ?? null,
        rawTags: [],
        // Jooble ne fournit aucun tag : le champ reste vide, la question de sa
        // fiabilite ne se pose pas.
        tagsAreCurated: false,
      } satisfies RawJob,
    ]
  })
}
