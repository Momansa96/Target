import Link from 'next/link'
import { Show, SignInButton, UserButton } from '@clerk/nextjs'

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16">
      <header className="mb-12 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Balise</span>
        <Show when="signed-in">
          <UserButton />
        </Show>
        <Show when="signed-out">
          {/* mode="modal" : ouvrir la connexion par-dessus la page evite de
              perdre le contexte de lecture pour un simple lien magique. */}
          <SignInButton mode="modal">
            <button className="text-sm font-medium underline underline-offset-4">
              Se connecter
            </button>
          </SignInButton>
        </Show>
      </header>

      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Les offres tech viennent à vous.
      </h1>
      <p className="mt-4 text-black/65 dark:text-white/65">
        Sur un site d’emploi classique, il faut revenir chercher. Ici, vous décrivez une fois
        ce que vous faites, et les offres qui vous correspondent arrivent chaque matin sur
        votre téléphone.
      </p>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Show when="signed-in">
          <Link
            href="/onboarding"
            className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-black"
          >
            Configurer mon profil
          </Link>
        </Show>
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button className="rounded-md bg-black px-5 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-black">
              Créer mon profil
            </button>
          </SignInButton>
        </Show>
      </div>

      <p className="mt-12 text-xs text-black/50 dark:text-white/50">
        Offres agrégées depuis We Work Remotely et RemoteOK. Postuler renvoie toujours vers
        l’annonce d’origine.
      </p>
    </main>
  )
}
