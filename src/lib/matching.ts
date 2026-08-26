import type { Database } from '@/types/database.types'

type Job = Database['public']['Tables']['jobs']['Row']
type Profile = Database['public']['Tables']['developer_profiles']['Row']

/**
 * Bareme, repris du cahier des charges. Somme = 100.
 *
 * Ces trois nombres decident de ce que l'utilisateur recoit chaque matin :
 * les modifier change le produit, pas seulement un tri.
 */
export const WEIGHTS = { category: 50, stack: 40, location: 10 } as const

/** En dessous, l'offre n'est ni affichee dans "Pour toi" ni notifiee. */
export const SCORE_THRESHOLD = 40

export interface ScoredJob {
  job: Job
  score: number
  matchedStack: string[]
}

/**
 * Score de correspondance entre une offre et un profil, sur 100.
 *
 * Calcule a la volee et jamais stocke : c'est une comparaison de quelques
 * chaines, et une table de scores devrait etre recalculee a chaque
 * modification de profil comme a chaque collecte.
 */
export function scoreJob(job: Job, profile: Profile): ScoredJob {
  let score = 0

  if (job.category === profile.category) {
    score += WEIGHTS.category
  }

  const matchedStack = job.stack_tags.filter((tag) => profile.stack.includes(tag))
  // Division par la stack du profil et non par celle de l'offre : c'est la
  // couverture des attentes du developpeur qui compte. Une offre qui exige
  // quinze technologies dont ses trois ne doit pas etre penalisee pour les
  // douze autres.
  if (profile.stack.length > 0) {
    score += (matchedStack.length / profile.stack.length) * WEIGHTS.stack
  }

  if (job.remote || job.location === profile.location_pref) {
    score += WEIGHTS.location
  }

  return { job, score: Math.round(score), matchedStack }
}

/**
 * Classe les offres pour un profil, du plus pertinent au moins pertinent.
 *
 * A score egal, la plus recente passe devant : deux offres aussi proches du
 * profil se departagent par leur fraicheur, une annonce ancienne ayant plus de
 * chances d'etre deja pourvue.
 */
export function rankJobs(jobs: Job[], profile: Profile, threshold = SCORE_THRESHOLD): ScoredJob[] {
  return jobs
    .map((job) => scoreJob(job, profile))
    .filter((scored) => scored.score >= threshold)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      return (b.job.published_at ?? '').localeCompare(a.job.published_at ?? '')
    })
}
