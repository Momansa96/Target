import Link from 'next/link'

export function FilterLink({
  label,
  href,
  active,
}: {
  label: string
  href: string
  active: boolean
}) {
  return (
    <Link
      href={href}
      className={
        active
          ? 'rounded-full bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-contrast'
          : 'rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-muted transition-colors hover:border-line-strong hover:text-text'
      }
    >
      {label}
    </Link>
  )
}
