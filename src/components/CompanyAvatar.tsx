import Image from 'next/image'

/**
 * Logo de l'entreprise, ou son initiale.
 *
 * Seule une offre sur cinq porte un logo — We Work Remotely ne le fournit que
 * pour ses annonces payantes. L'initiale n'est donc pas un cas degrade mais le
 * cas courant : elle doit tenir la meme place et le meme poids visuel, sinon la
 * grille se trouerait.
 */
export function CompanyAvatar({
  company,
  logo,
  size = 40,
}: {
  company: string | null
  logo: string | null
  size?: number
}) {
  const initial = company?.trim().charAt(0).toUpperCase() || '?'

  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-accent-soft text-sm font-semibold text-accent"
      style={{ width: size, height: size }}
      aria-hidden
    >
      {logo ? (
        <Image
          src={logo}
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-contain"
          // Les logos viennent de serveurs tiers : un lien casse ne doit pas
          // afficher l'icone d'image brisee du navigateur au milieu du feed.
          unoptimized={false}
        />
      ) : (
        initial
      )}
    </span>
  )
}
