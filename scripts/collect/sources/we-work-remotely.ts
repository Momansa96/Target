import type { ContractType, RawJob } from '../types.ts'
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

function extractTag(item: string, tag: string): string | null {
  const match = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  return match ? decodeXmlEntities(match[1].trim()) || null : null
}

/**
 * Le type WWR est international ; les valeurs de la base sont celles du droit
 * francais. "Full-Time" devient cdi faute de meilleure correspondance, ce qui
 * reste une approximation assumee : une offre distante aux Etats-Unis n'est pas
 * un contrat a duree indeterminee au sens francais. Un type inconnu reste
 * absent plutot que d'etre range par defaut.
 */
function mapContractType(type: string | null): ContractType | null {
  if (!type) return null
  const value = type.toLowerCase()
  if (value.includes('full-time') || value.includes('full time')) return 'cdi'
  if (value.includes('contract') || value.includes('freelance')) return 'freelance'
  if (value.includes('intern')) return 'stage'
  if (value.includes('part-time') || value.includes('temporary')) return 'cdd'
  return null
}

function parseDate(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
