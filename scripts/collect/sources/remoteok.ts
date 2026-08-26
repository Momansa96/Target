import type { RawJob } from '../types.ts'
import { stripHtml } from '../text.ts'

interface RemoteOkEntry {
  id?: string | number
  position?: string
  company?: string
  location?: string
  tags?: string[]
  date?: string
  url?: string
  apply_url?: string
  company_logo?: string
  logo?: string
  description?: string
  legal?: string
}

/**
 * RemoteOK, API JSON publique et sans authentification.
 *
 * Condition d'usage imposee par leur documentation : citer RemoteOK comme
 * source et lier directement l'annonce, sans redirection intermediaire. C'est
 * pourquoi originalUrl reprend leur champ `url` tel quel.
 */
export async function fetchRemoteOk(endpoint: string): Promise<RawJob[]> {
  const response = await fetch(endpoint, {
    headers: { 'User-Agent': 'Balise/1.0 (agregateur emploi tech)' },
  })

  if (!response.ok) {
    throw new Error(`RemoteOK a repondu ${response.status} ${response.statusText}`)
  }

  const payload: unknown = await response.json()
  if (!Array.isArray(payload)) {
    throw new Error('RemoteOK: reponse inattendue, tableau attendu')
  }

  return (payload as RemoteOkEntry[])
    // La premiere entree du tableau n'est pas une offre mais la notice legale
    // d'attribution. La filtrer sur la presence de `legal` plutot que sur son
    // rang : un jour ou elle changerait de place, un filtre par index
    // insererait une fausse offre sans que rien ne le signale.
    .filter((entry) => !entry.legal)
    .flatMap((entry) => {
      const title = entry.position?.trim()
      const url = entry.url?.trim()
      if (!title || !url) return []

      return [
        {
          title,
          company: entry.company?.trim() || null,
          description: entry.description ? stripHtml(entry.description) : null,
          location: entry.location?.trim() || null,
          remote: true,
          contractType: null,
          level: null,
          originalUrl: url,
          companyLogo: entry.company_logo?.trim() || entry.logo?.trim() || null,
          publishedAt: entry.date ?? null,
          rawTags: entry.tags ?? [],
          tagsAreCurated: false,
        } satisfies RawJob,
      ]
    })
}
