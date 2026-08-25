import type { ExperienceLevel, JobCategory } from './types.ts'
import { normalize } from './text.ts'

/**
 * Vocabulaire de technologies reconnu.
 *
 * Cle = forme canonique stockee dans jobs.stack_tags et comparee a la stack du
 * profil ; valeurs = ecritures rencontrees dans les annonces. Les deux cotes du
 * matching doivent parler le meme vocabulaire, sinon le score reste a zero sans
 * que rien ne le signale.
 */
const STACK_VOCABULARY: Record<string, string[]> = {
  'react': ['react', 'react.js', 'reactjs'],
  'react native': ['react native', 'react-native'],
  'vue.js': ['vue', 'vue.js', 'vuejs', 'nuxt'],
  'angular': ['angular'],
  'svelte': ['svelte', 'sveltekit'],
  'next.js': ['next.js', 'nextjs'],
  'typescript': ['typescript', 'ts'],
  'javascript': ['javascript', 'js'],
  'node.js': ['node', 'node.js', 'nodejs'],
  'python': ['python'],
  'django': ['django'],
  'flask': ['flask'],
  'fastapi': ['fastapi'],
  'php': ['php'],
  'laravel': ['laravel'],
  'symfony': ['symfony'],
  'wordpress': ['wordpress'],
  'ruby': ['ruby'],
  'rails': ['rails', 'ruby on rails'],
  'java': ['java'],
  'spring': ['spring', 'spring boot'],
  'kotlin': ['kotlin'],
  'swift': ['swift'],
  'flutter': ['flutter'],
  'dart': ['dart'],
  // "go" seul est ecarte : le mot anglais courant produisait un tag Go sur des
  // annonces de marketing. Perdre quelques offres Go redigees "Go" coute moins
  // cher qu'un tag faux sur tout le feed.
  'go': ['golang', 'go lang'],
  'rust': ['rust'],
  'c#': ['c#', '.net', 'dotnet', 'asp.net'],
  'elixir': ['elixir', 'phoenix'],
  'graphql': ['graphql'],
  'postgresql': ['postgresql', 'postgres'],
  'mysql': ['mysql', 'mariadb'],
  'mongodb': ['mongodb', 'mongo'],
  'redis': ['redis'],
  'docker': ['docker'],
  'kubernetes': ['kubernetes', 'k8s'],
  'terraform': ['terraform'],
  'aws': ['aws', 'amazon web services'],
  'gcp': ['gcp', 'google cloud'],
  'azure': ['azure'],
  'tailwind': ['tailwind', 'tailwindcss'],
}

/**
 * Regles de categorisation, evaluees dans l'ordre.
 *
 * L'ordre porte la logique : "wordpress" avant "backend" parce qu'une offre
 * WordPress mentionne presque toujours PHP, et "fullstack" avant "frontend" et
 * "backend" pour la meme raison. Reordonner cette liste change les resultats.
 */
const CATEGORY_RULES: Array<{ category: JobCategory; keywords: string[] }> = [
  { category: 'wordpress', keywords: ['wordpress', 'woocommerce', 'elementor', 'gutenberg'] },
  {
    category: 'devops',
    keywords: ['devops', 'sre', 'site reliability', 'kubernetes', 'k8s', 'terraform', 'ci/cd',
      'platform engineer', 'infrastructure engineer', 'cloud engineer'],
  },
  {
    category: 'mobile',
    keywords: ['mobile', 'android', 'ios ', 'swift', 'kotlin', 'react native', 'flutter'],
  },
  { category: 'fullstack', keywords: ['full stack', 'fullstack', 'full-stack'] },
  {
    category: 'frontend',
    keywords: ['frontend', 'front-end', 'front end', 'react', 'vue', 'angular', 'svelte',
      'ui engineer', 'web designer'],
  },
  {
    category: 'backend',
    keywords: ['backend', 'back-end', 'back end', 'node', 'django', 'laravel', 'symfony',
      'rails', 'spring', 'golang', 'api engineer', 'server-side', 'python', 'php', 'java'],
  },
]

/**
 * Indices qu'une annonce ne concerne pas le developpement.
 *
 * Necessaire parce que les sources generalistes taguent large : RemoteOK
 * renvoie sous le tag "dev" des offres portant aussi "non tech". Sans ce
 * filtre, une offre de vente mentionnant "notre API" serait classee backend.
 */
const NON_TECH_MARKERS = [
  'non tech', 'sales', 'account executive', 'recruiter', 'customer support',
  'marketing manager', 'copywriter', 'social media', 'accountant', 'teacher',
]

export interface Categorization {
  category: JobCategory | null
  stackTags: string[]
  level: ExperienceLevel | null
}

/**
 * Categorise par regles seules. Le repli IA prevu au cahier des charges viendra
 * s'inserer la ou cette fonction rend `category: null`.
 */
export function categorize(input: {
  title: string
  description: string | null
  rawTags: string[]
  tagsAreCurated: boolean
}): Categorization {
  const title = normalize(input.title)
  // Titre et tags seulement. La description est ecartee de la categorisation :
  // testee sur les flux reels, elle classait "Influencer Marketing Lead" en
  // backend et "Governance Risk and Compliance Analyst" en frontend, parce
  // qu'une annonce non technique cite volontiers les technologies de
  // l'entreprise. Les tags ne sont lus que si la source les redige pour decrire
  // le poste (voir RawJob.tagsAreCurated) : ceux de RemoteOK sont du bruit.
  const curated = normalize(
    [input.title, input.tagsAreCurated ? input.rawTags.join(' ') : ''].join(' \n '),
  )

  if (NON_TECH_MARKERS.some((marker) => curated.includes(marker))) {
    return { category: null, stackTags: [], level: null }
  }

  // Le titre d'abord, les tags en second : un titre explicite doit primer sur
  // un tag generique comme "dev".
  const category = matchCategory(title) ?? matchCategory(curated)

  // La description ne sert qu'a completer la stack d'une offre dont la source
  // n'a fourni aucun tag, et jamais a decider de la categorie.
  const stackTags = extractStack(curated)
  const fallbackStack =
    stackTags.length === 0 && input.description
      ? extractStack(normalize(input.description))
      : []

  return {
    category,
    stackTags: stackTags.length > 0 ? stackTags : fallbackStack,
    level: detectLevel(title),
  }
}

function matchCategory(haystack: string): JobCategory | null {
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => haystack.includes(keyword))) {
      return rule.category
    }
  }
  return null
}

export function extractStack(haystack: string): string[] {
  const found = new Set<string>()

  for (const [canonical, variants] of Object.entries(STACK_VOCABULARY)) {
    if (variants.some((variant) => containsToken(haystack, variant))) {
      found.add(canonical)
    }
  }

  return [...found].sort()
}

/**
 * Recherche un terme entoure de non-alphanumeriques.
 *
 * Un simple includes() classerait "javascript" comme "java", et "gopher" comme
 * "go". Les bornes sont ecrites a la main plutot qu'avec \b : celui-ci coupe
 * sur "." et "#", ce qui casserait "node.js" et "c#".
 */
function containsToken(haystack: string, needle: string): boolean {
  let from = 0
  for (;;) {
    const index = haystack.indexOf(needle, from)
    if (index === -1) return false

    const before = index === 0 ? ' ' : haystack[index - 1]
    const after = haystack[index + needle.length] ?? ' '
    const isBoundary = (char: string) => !/[a-z0-9]/.test(char)

    if (isBoundary(before) && isBoundary(after)) return true
    from = index + 1
  }
}

/**
 * Niveau deduit du seul titre, et laisse absent en cas de doute.
 *
 * Une offre sans mention de seniorite n'est pas une offre "confirme" : lui
 * attribuer un niveau par defaut la ferait remonter dans le matching de
 * profils auxquels elle ne correspond pas.
 */
function detectLevel(title: string): ExperienceLevel | null {
  if (/\b(senior|lead|principal|staff|architect)\b/.test(title)) return 'senior'
  if (/\b(junior|graduate|entry.level|intern|stagiaire|debutant)\b/.test(title)) return 'junior'
  if (/\b(mid.level|intermediate|confirme)\b/.test(title)) return 'mid'
  return null
}
