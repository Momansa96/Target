import type { Database } from '@/types/database.types'

type Category = Database['public']['Enums']['job_category']

/**
 * Pastille de specialite.
 *
 * Une puce coloree plutot qu'un fond plein : sur une grille de trente cartes,
 * trente aplats de couleur se disputent l'attention et plus rien ne ressort.
 * La couleur sert a distinguer d'un coup d'oeil, pas a decorer.
 *
 * Classes ecrites en entier et jamais composees a la volee : Tailwind analyse
 * le source statiquement, une classe construite a l'execution n'existerait pas
 * dans la feuille finale et la puce sortirait sans couleur.
 */
const DOT: Record<Category, string> = {
  frontend: 'bg-sky-500',
  backend: 'bg-emerald-500',
  fullstack: 'bg-violet-500',
  mobile: 'bg-amber-500',
  wordpress: 'bg-cyan-500',
  devops: 'bg-rose-500',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full-stack',
  mobile: 'Mobile',
  wordpress: 'WordPress',
  devops: 'DevOps',
}

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[category]}`} />
      {CATEGORY_LABELS[category]}
    </span>
  )
}
