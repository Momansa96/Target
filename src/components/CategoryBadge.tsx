import type { Database } from '@/types/database.types'

type Category = Database['public']['Enums']['job_category']

/**
 * Couleurs des specialites.
 *
 * Classes ecrites en entier et jamais composees a la volee : Tailwind analyse
 * le source statiquement, une classe construite par concatenation n'existerait
 * pas dans la feuille finale et le badge sortirait sans couleur.
 *
 * Chaque paire est declinee clair/sombre a la main, le meme fond ne tenant pas
 * le contraste dans les deux themes.
 */
const CATEGORY_STYLES: Record<Category, string> = {
  frontend: 'bg-sky-100 text-sky-900 dark:bg-sky-500/15 dark:text-sky-300',
  backend: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300',
  fullstack: 'bg-violet-100 text-violet-900 dark:bg-violet-500/15 dark:text-violet-300',
  mobile: 'bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300',
  wordpress: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-500/15 dark:text-cyan-300',
  devops: 'bg-rose-100 text-rose-900 dark:bg-rose-500/15 dark:text-rose-300',
}

const CATEGORY_LABELS: Record<Category, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full-stack',
  mobile: 'Mobile',
  wordpress: 'WordPress',
  devops: 'DevOps',
}

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_STYLES[category]}`}
    >
      {CATEGORY_LABELS[category]}
    </span>
  )
}
