import type { RawJob } from '../types.ts'
import { mapContractType } from '../contract.ts'
import { decodeXmlEntities, stripHtml } from '../text.ts'

/**
 * We Work Remotely, flux RSS par categorie.
 *
 * Analyse par expressions rationnelles plutot qu'avec une bibliotheque XML : le
 * flux est plat, sans CDATA ni espaces de noms imbriques, et une dependance
 * ajoutee pour une seule fonction se remplace par cette fonction. Si WWR
 * introduisait du CDATA, extractTag cesserait de trouver les champs et la
 * source remonterait zero offre — visible dans le journal, pas silencieux.
 */
export async function fetchWeWorkRemotely(feedUrl: string): Promise<RawJob[]> {
  const response = await fetch(feedUrl, {
    headers: { 'User-Agent': 'Balise/1.0 (agregateur emploi tech)' },
  })

  if (!response.ok) {
    throw new Error(`We Work Remotely a repondu ${response.status} ${response.statusText}`)
  }

  const xml = await response.text()
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? []

  return items.flatMap((item) => {
    const rawTitle = extractTag(item, 'title')
    const link = extractTag(item, 'link')
    if (!rawTitle || !link) return []

    // WWR fusionne entreprise et poste dans le titre : "Acme: Senior Engineer".
    // On coupe au premier deux-points seulement — un intitule peut en contenir
    // ("Engineer: Platform"), et couper au dernier deplacerait la frontiere.
    const separator = rawTitle.indexOf(':')
    const company = separator === -1 ? null : rawTitle.slice(0, separator).trim()
    const title = separator === -1 ? rawTitle : rawTitle.slice(separator + 1).trim()

    const skills = extractTag(item, 'skills')
    const description = extractTag(item, 'description')

    return [
      {
        title,
        company,
        description: description ? stripHtml(decodeXmlEntities(description)) : null,
        location: [extractTag(item, 'region'), extractTag(item, 'country')]
          .filter(Boolean)
          .join(', ') || null,
        // Toutes les offres de WWR sont distantes par construction du site.
        remote: true,
        contractType: mapContractType(extractTag(item, 'type')),
        level: null,
        originalUrl: link,
        companyLogo: extractMediaUrl(item),
        publishedAt: parseDate(extractTag(item, 'pubDate')),
        rawTags: [
          ...(skills ? skills.split(',').map((skill) => skill.trim()) : []),
          extractTag(item, 'category') ?? '',
        ].filter(Boolean),
        tagsAreCurated: true,
      } satisfies RawJob,
    ]
  })
}

/** Le logo vit dans un attribut, pas dans le texte d'une balise. */
function extractMediaUrl(item: string): string | null {
  return item.match(/<media:content url="([^"]+)"/)?.[1] ?? null
}

function extractTag(item: string, tag: string): string | null {
  const match = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  return match ? decodeXmlEntities(match[1].trim()) || null : null
}

function parseDate(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
