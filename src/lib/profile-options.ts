import type { Database } from '@/types/database.types'

type Enums = Database['public']['Enums']

/**
 * Libelles affiches, separes des valeurs stockees.
 *
 * Les valeurs sont en anglais sans accent parce qu'elles voyagent dans les URL
 * de filtrage et dans le JSON de l'API ; l'utilisateur, lui, lit du francais.
 * Les deux ne doivent jamais etre confondus : renommer un libelle ne doit
 * jamais toucher une valeur deja ecrite en base.
 */
export const CATEGORY_OPTIONS: Array<{ value: Enums['job_category']; label: string }> = [
  { value: 'frontend', label: 'Frontend' },
  { value: 'backend', label: 'Backend' },
  { value: 'fullstack', label: 'Full-stack' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'wordpress', label: 'WordPress' },
  { value: 'devops', label: 'DevOps' },
]

export const LEVEL_OPTIONS: Array<{ value: Enums['experience_level']; label: string }> = [
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Confirmé' },
  { value: 'senior', label: 'Senior' },
]

export const LOCATION_OPTIONS: Array<{ value: Enums['location_pref']; label: string }> = [
  { value: 'benin', label: 'Bénin' },
  { value: 'africa', label: 'Afrique de l’Ouest' },
  { value: 'remote', label: 'Télétravail' },
  { value: 'international', label: 'International' },
]

/**
 * Verifie qu'une valeur recue d'un formulaire fait partie des choix.
 *
 * Le navigateur n'est pas une source de confiance : un champ de formulaire se
 * modifie. Sans ce controle, une valeur hors enum atteindrait Postgres et
 * remonterait une erreur 22P02 illisible pour l'utilisateur.
 */
export function parseOption<T extends string>(
  options: ReadonlyArray<{ value: T }>,
  raw: FormDataEntryValue | null,
): T | null {
  const value = typeof raw === 'string' ? raw : ''
  return options.some((option) => option.value === value) ? (value as T) : null
}
