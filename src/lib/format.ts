/**
 * Date relative en francais, sans dependance.
 *
 * Intl.RelativeTimeFormat fait le rendu ; il ne reste qu'a choisir l'unite.
 * Une offre d'emploi se lit en jours : au-dela d'un mois, la date exacte
 * informe mieux qu'un "il y a 6 semaines" qu'il faut reconvertir mentalement.
 */
const RELATIVE = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' })
const ABSOLUTE = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', year: 'numeric' })

export function formatPublished(value: string | null): string | null {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  const days = Math.round((date.getTime() - Date.now()) / 86_400_000)

  if (days > 0) return ABSOLUTE.format(date)
  if (days > -31) return RELATIVE.format(days, 'day')
  return ABSOLUTE.format(date)
}
