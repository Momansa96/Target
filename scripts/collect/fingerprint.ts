import { createHash } from 'node:crypto'

import { normalize } from './text.ts'

/**
 * Empreinte de deduplication.
 *
 * Le cahier des charges se contredit : la section modele de donnees annonce
 * "titre+entreprise+url normalises", la table des risques "titre+entreprise
 * normalises". On retient l'URL.
 *
 * Sans elle, deux postes distincts portant le meme intitule dans la meme
 * entreprise — cas courant chez les grands employeurs et les agences —
 * fusionneraient, et le second disparaitrait sans laisser de trace. Avec elle,
 * une meme offre relayee par deux sources apparait deux fois : un defaut
 * visible, que l'utilisateur signale, plutot qu'une perte muette. La table des
 * risques accepte deja explicitement ce doublon comme "affinable en V2".
 */
export function fingerprint(title: string, company: string | null, originalUrl: string): string {
  const parts = [normalize(title), normalize(company ?? ''), canonicalUrl(originalUrl)]

  return createHash('sha256').update(parts.join('|')).digest('hex')
}

/**
 * Reduit une URL a ce qui identifie l'annonce.
 *
 * On retire le fragment et les parametres de tracage, jamais les autres : chez
 * certains agregateurs l'identifiant de l'offre vit dans la chaine de requete,
 * et la supprimer ferait fusionner toutes les offres du meme domaine.
 */
export function canonicalUrl(rawUrl: string): string {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    // URL non analysable : on retombe sur la chaine normalisee plutot que
    // d'echouer. Une empreinte moins fine vaut mieux qu'une offre perdue.
    return normalize(rawUrl)
  }

  url.hash = ''
  for (const key of [...url.searchParams.keys()]) {
    if (key.toLowerCase().startsWith('utm_') || key.toLowerCase() === 'ref') {
      url.searchParams.delete(key)
    }
  }
  url.searchParams.sort()

  const host = url.host.toLowerCase().replace(/^www\./, '')
  const path = url.pathname.replace(/\/+$/, '')

  return `${host}${path}${url.search}`
}
