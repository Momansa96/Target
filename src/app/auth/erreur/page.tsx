import Link from 'next/link'

/**
 * Atterrissage d'un lien magique invalide. Volontairement minimal : la mise en
 * forme viendra avec le reste de l'interface. Ce qui compte ici est qu'un lien
 * expire mene a une explication et a une action, jamais a un 404.
 */
export default function AuthErreurPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Ce lien de connexion n&apos;est plus valide</h1>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Un lien magique expire au bout d&apos;une heure et ne peut servir qu&apos;une seule fois.
        Demandez-en un nouveau pour vous connecter.
      </p>
      <Link href="/" className="text-sm font-medium underline underline-offset-4">
        Retour a l&apos;accueil
      </Link>
    </main>
  )
}
