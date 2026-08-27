import Link from 'next/link'
import { Show } from '@clerk/nextjs'

/**
 * Navigation basse, affichee sous 640 px uniquement.
 *
 * Mesure faite sur la production : en-tete connecte = 449 px de contenu pour un
 * ecran de 390. "Balise, Offres, Pour toi, Mon profil, avatar" ne tenait pas,
 * et rien ne le faisait passer a la ligne. Les liens quittent donc l'en-tete
 * sur mobile pour venir ici.
 *
 * Le choix d'une barre basse plutot que d'un menu deroulant n'est pas
 * esthetique : Balise s'installe sur l'ecran d'accueil pour recevoir des
 * notifications, et une cible en bas d'ecran est atteignable au pouce.
 */
export function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-page/95 backdrop-blur-md sm:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        <Item href="/offres" label="Offres">
          <path d="M4 6h16M4 12h16M4 18h10" />
        </Item>
        <Show when="signed-in">
          <Item href="/pour-toi" label="Pour toi">
            <path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z" />
          </Item>
          <Item href="/alertes" label="Alertes">
            <path d="M6 9a6 6 0 0112 0c0 4 1.2 5.4 1.8 6H4.2C4.8 14.4 6 13 6 9z" />
            <path d="M10 19a2 2 0 004 0" />
          </Item>
          <Item href="/onboarding" label="Profil">
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5.5 19a6.5 6.5 0 0113 0" />
          </Item>
        </Show>
      </div>
    </nav>
  )
}

function Item({
  href,
  label,
  children,
}: {
  href: string
  label: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="flex flex-1 flex-col items-center gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2.5 text-xs text-muted transition-colors active:text-accent"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden
      >
        {children}
      </svg>
      {label}
    </Link>
  )
}
