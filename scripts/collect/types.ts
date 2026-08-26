import type { Database } from '../../src/types/database.types.ts'

export type { Database }

export type JobCategory = Database['public']['Enums']['job_category']
export type ExperienceLevel = Database['public']['Enums']['experience_level']
export type ContractType = Database['public']['Enums']['contract_type']
export type JobInsert = Database['public']['Tables']['jobs']['Insert']
export type SourceRow = Database['public']['Tables']['sources']['Row']

/**
 * Offre telle qu'une source la restitue, une fois nettoyee mais avant
 * categorisation et calcul d'empreinte.
 *
 * Les champs facultatifs le sont vraiment : une source qui n'annonce pas de
 * niveau ou de type de contrat laisse la valeur absente plutot que de la
 * deviner. Une valeur inventee se propage ensuite dans le matching sans que
 * personne ne puisse la distinguer d'une valeur constatee.
 */
export interface RawJob {
  title: string
  company: string | null
  description: string | null
  location: string | null
  remote: boolean
  contractType: ContractType | null
  level: ExperienceLevel | null
  /** Doit pointer vers l'annonce d'origine, sans redirection intermediaire. */
  originalUrl: string
  /** Absent chez certaines sources : l'interface doit s'en passer sans trou. */
  companyLogo: string | null
  publishedAt: string | null
  /** Indices de technologies fournis par la source, avant normalisation. */
  rawTags: string[]
  /**
   * Les tags decrivent-ils reellement ce poste ?
   *
   * Mesure sur les flux reels le 25 aout 2026 : chez RemoteOK, 91 offres sur 99
   * portent le tag "dev" et 68 le tag "marketing" ; une annonce d'influenceur
   * y est taguee "golang". Ces tags ne discriminent rien. Le champ <skills> de
   * We Work Remotely, lui, decrit le poste. La categorisation ne doit lire que
   * les seconds.
   */
  tagsAreCurated: boolean
}
