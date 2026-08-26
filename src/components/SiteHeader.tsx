import Link from 'next/link'
import { Show, SignInButton, UserButton } from '@clerk/nextjs'

/**
 * En-tete commun.
 *
 * "Pour toi" n'y figure pas encore : la page n'existe pas, et un lien mort
 * coute plus cher en confiance qu'une entree de menu manquante.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-black/10 bg-white/85 backdrop-blur dark:border-white/10 dark:bg-black/70">
      <nav className="mx-auto flex w-full max-w-4xl items-center gap-6 px-6 py-3">
        <Link href="/" className="text-sm font-semibold tracking-tight">
          Balise
        </Link>
        <Link
          href="/offres"
          className="text-sm text-black/65 hover:text-black dark:text-white/65 dark:hover:text-white"
        >
          Offres
        </Link>

        <div className="ml-auto flex items-center gap-4">
          <Show when="signed-in">
            <Link
              href="/onboarding"
              className="text-sm text-black/65 hover:text-black dark:text-white/65 dark:hover:text-white"
            >
              Mon profil
            </Link>
            <UserButton />
          </Show>
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button className="rounded-md bg-black px-3.5 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-black">
                Se connecter
              </button>
            </SignInButton>
          </Show>
        </div>
      </nav>
    </header>
  )
}
