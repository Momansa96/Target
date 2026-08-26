/**
 * Nom de la source, deduit du domaine de l'annonce.
 *
 * Deduit plutot que lu en base : la table `sources` est fermee au public par
 * RLS, et l'ouvrir pour afficher un nom reviendrait a elargir une politique de
 * securite pour un besoin d'affichage. Le domaine de l'URL d'origine porte
 * deja l'information, et il est de toute facon visible par l'utilisateur.
 *
 * L'attribution n'est pas decorative : RemoteOK et Jobicy la posent comme
 * condition d'usage de leurs API.
 */
const LABELS: Record<string, string> = {
  'remoteok.com': 'RemoteOK',
  'weworkremotely.com': 'We Work Remotely',
  'jobicy.com': 'Jobicy',
  'jooble.org': 'Jooble',
}

export function sourceLabel(originalUrl: string): string | null {
  try {
    const host = new URL(originalUrl).host.toLowerCase().replace(/^www\./, '')
    return LABELS[host] ?? host
  } catch {
    return null
  }
}
