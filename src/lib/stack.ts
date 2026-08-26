/**
 * Vocabulaire de technologies, partage par la collecte et par le profil.
 *
 * Source unique volontaire : le matching compare `jobs.stack_tags` a
 * `developer_profiles.stack`. Si le formulaire proposait "Node" la ou la
 * collecte ecrit "node.js", l'intersection serait vide et le score resterait a
 * zero — sans erreur, sans journal, sans rien qui permette de s'en apercevoir.
 *
 * Cle = forme canonique stockee des deux cotes.
 * Valeurs = ecritures rencontrees dans les annonces, pour la detection.
 */
export const STACK_VOCABULARY: Record<string, string[]> = {
  'react': ['react', 'react.js', 'reactjs'],
  'react native': ['react native', 'react-native'],
  'vue.js': ['vue', 'vue.js', 'vuejs', 'nuxt'],
  'angular': ['angular'],
  'svelte': ['svelte', 'sveltekit'],
  'next.js': ['next.js', 'nextjs'],
  // Les abreviations de deux lettres sont ecartees : "js" matche a l'interieur
  // de "node.js" et "vue.js", "ts" a l'interieur de tout fichier .ts. Toute
  // offre Node se retrouvait taguee javascript, ce qui la faisait remonter pour
  // des profils qui n'avaient pas coche Node.
  'typescript': ['typescript'],
  'javascript': ['javascript'],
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
  // annonces de marketing. Perdre quelques offres redigees "Go" coute moins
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

/** Formes canoniques proposees dans le formulaire de profil. */
export const STACK_OPTIONS = Object.keys(STACK_VOCABULARY).sort()

/** Garde-fou serveur : une stack recue d'un formulaire n'est pas de confiance. */
export function keepKnownStack(values: string[]): string[] {
  return [...new Set(values.filter((value) => value in STACK_VOCABULARY))].sort()
}
