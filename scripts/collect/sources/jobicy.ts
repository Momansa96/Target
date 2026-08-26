import type { RawJob } from '../types.ts'
import { mapContractType, mapLevel } from '../contract.ts'
import { stripHtml } from '../text.ts'

interface JobicyJob {
  id?: number | string
  companyLogo?: string
  jobTitle?: string
  companyName?: string
  jobExcerpt?: string
  jobDescription?: string
  jobIndustry?: string[]
  jobType?: string[]
  jobLevel?: string
  jobGeo?: string
  pubDate?: string
  url?: string
}

/**
 * Jobicy, API JSON publique et sans authentification.
 *
 * Conditions d'usage, reprises de leur reponse : "Please ensure Jobicy is
 * clearly credited with a direct link to the source, and all application
 * buttons redirect to the original job URL provided in this feed." D'ou
 * originalUrl repris tel quel, sans redirection intermediaire — meme regle que
 * RemoteOK.
 *
 * Leur documentation demande de ne pas interroger plus d'une fois par heure ;
 * le cron tourne deux fois par jour, on est loin du compte.
 *
 * Seule source a fournir un niveau d'experience declare : ailleurs il est
 * devine du titre et reste absent la plupart du temps.
 */
export async function fetchJobicy(endpoint: string): Promise<RawJob[]> {
  const response = await fetch(endpoint, {
    headers: { 'User-Agent': 'Balise/1.0 (agregateur emploi tech)' },
  })

  if (!response.ok) {
    throw new Error(`Jobicy a repondu ${response.status} ${response.statusText}`)
  }

  const payload = (await response.json()) as { jobs?: JobicyJob[] }
  const jobs = payload.jobs ?? []

  return jobs.flatMap((job) => {
    const title = job.jobTitle?.trim()
    const url = job.url?.trim()
    if (!title || !url) return []

    // jobDescription est du HTML complet, jobExcerpt un resume deja en texte.
    // Le premier sert a la detection de stack, le second suffit a l'affichage.
    const description = job.jobDescription
      ? stripHtml(job.jobDescription)
      : (job.jobExcerpt?.trim() ?? null)

    return [
      {
        title,
        company: job.companyName?.trim() || null,
        description,
        location: job.jobGeo?.trim() || null,
        // Jobicy ne publie que des offres a distance.
        remote: true,
        contractType: mapContractType(job.jobType?.[0]),
        level: mapLevel(job.jobLevel),
        originalUrl: url,
        companyLogo: job.companyLogo?.trim() || null,
        publishedAt: job.pubDate ?? null,
        rawTags: job.jobIndustry ?? [],
        // jobIndustry decrit le domaine du poste ("Software Engineering"), pas
        // un nuage de tags publicitaire : il peut servir a categoriser.
        tagsAreCurated: true,
      } satisfies RawJob,
    ]
  })
}
