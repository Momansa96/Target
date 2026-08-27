import Link from 'next/link'
import { Show, SignInButton, UserButton } from '@clerk/nextjs'

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-page/80 backdrop-blur-md">
      <nav className="mx-auto flex w-full max-w-5xl items-center gap-1 px-5 py-3">
        <Link href="/" className="mr-4 flex items-center gap-2">
          {/* Marque dessinee en CSS plutot qu'en image : un point lumineux
              cerne d'un halo, la balise du nom. Pas de fichier a charger, et
              elle suit la couleur d'accent dans les deux themes. */}
          <span className="relative flex h-4 w-4 items-center justify-center">
            <span className="absolute h-4 w-4 rounded-full bg-accent opacity-20" />
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          </span>
          <span className="font-semibold tracking-tight">Balise</span>
        </Link>

        {/* Masques sous 640 px : mesure faite sur la production, l'en-tete
            connecte demandait 449 px pour un ecran de 390. Ils reapparaissent
            dans MobileNav, en bas d'ecran. */}
        <span className="hidden sm:contents">
          <NavLink href="/offres">Offres</NavLink>
          <Show when="signed-in">
            <NavLink href="/pour-toi">Pour toi</NavLink>
          </Show>
        </span>

        <div className="ml-auto flex items-center gap-3">
          <Show when="signed-in">
            <span className="hidden sm:contents">
              <NavLink href="/alertes">Alertes</NavLink>
              <NavLink href="/onboarding">Mon profil</NavLink>
            </span>
            <UserButton />
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-contrast transition-colors hover:bg-accent-hover">
                Se connecter
              </button>
            </SignInButton>
          </Show>
        </div>
      </nav>
    </header>
  )
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-text"
    >
      {children}
    </Link>
  )
}
