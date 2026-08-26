import type { ContractType, ExperienceLevel } from './types.ts'

/**
 * Type de contrat annonce par une source internationale, ramene aux valeurs du
 * droit francais utilisees en base.
 *
 * "Full-Time" devient cdi faute de meilleure correspondance : une offre
 * distante aux Etats-Unis n'est pas un contrat a duree indeterminee au sens
 * francais. Approximation assumee, prefereee a la perte de l'information.
 * Un type inconnu reste absent plutot que d'etre range par defaut.
 */
export function mapContractType(raw: string | null | undefined): ContractType | null {
  if (!raw) return null

  const value = raw.toLowerCase()
  if (value.includes('full-time') || value.includes('full time')) return 'cdi'
  if (value.includes('contract') || value.includes('freelance')) return 'freelance'
  if (value.includes('intern')) return 'stage'
  if (value.includes('part-time') || value.includes('part time') || value.includes('temporary')) {
    return 'cdd'
  }
  return null
}

/**
 * Niveau annonce par une source, ramene aux trois valeurs de la base.
 *
 * "Any" est traite comme une absence : une offre ouverte a tous les niveaux ne
 * doit pas etre poussee comme si elle visait un niveau precis. "Director" est
 * range en senior — un poste de direction n'est certainement pas junior — mais
 * la categorisation le rejettera le plus souvent, faute de mot-cle technique
 * dans son intitule.
 */
export function mapLevel(raw: string | null | undefined): ExperienceLevel | null {
  if (!raw) return null

  const value = raw.toLowerCase()
  if (['senior', 'lead', 'principal', 'director', 'executive'].some((v) => value.includes(v))) {
    return 'senior'
  }
  if (['mid', 'midweight', 'intermediate'].some((v) => value.includes(v))) return 'mid'
  if (['junior', 'entry', 'graduate', 'intern'].some((v) => value.includes(v))) return 'junior'
  return null
}
