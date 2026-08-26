import { createClient } from '@supabase/supabase-js'

import type { Database, JobInsert, RawJob, SourceRow } from './types.ts'
import { createGroqCategorizer, type AiCategorizer } from './ai-fallback.ts'
import { categorize } from './categorize.ts'
import { fingerprint } from './fingerprint.ts'
import { fetchJobicy } from './sources/jobicy.ts'
import { fetchJooble } from './sources/jooble.ts'
import { fetchRemoteOk } from './sources/remoteok.ts'
import { fetchWeWorkRemotely } from './sources/we-work-remotely.ts'

/**
 * Collecte : lit les sources actives, recupere les offres, les categorise, puis
 * les insere en ignorant les doublons.
 *
 * Lance par GitHub Actions deux fois par jour. En local :
 *   node --env-file=.env.local scripts/collect/index.ts
 *
 * Tourne avec la cle service_role : il ecrit dans jobs, ou aucune politique RLS
 * n'autorise l'ecriture.
 */

const SUPABASE_URL = requireEnv('NEXT_PUBLIC_SUPABASE_URL')
const SERVICE_ROLE_KEY = requireEnv('SUPABASE_SERVICE_ROLE_KEY')

function requireEnv(name: string): string {
  const value = process.env[name]
  // Echec immediat et nomme : sans cela, le script tournerait, n'ecrirait rien,
  // et le job GitHub Actions passerait au vert sur une collecte vide.
  if (!value) throw new Error(`Variable d'environnement absente : ${name}`)
  return value
}

const supabase = createClient<Database>(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

/**
 * Repli IA, actif seulement si une cle est fournie.
 *
 * Son absence n'interrompt pas la collecte : sans lui, les offres que les
 * regles ne tranchent pas sont rejetees, exactement comme avant son
 * introduction. Le journal le dit explicitement pour qu'une configuration
 * oubliee ne passe pas pour un choix.
 */
function buildAiCategorizer(): AiCategorizer | null {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    console.warn('[collecte] GROQ_API_KEY absente : repli IA desactive, regles seules')
    return null
  }
  return createGroqCategorizer(apiKey, process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile')
}

/**
 * Aiguillage source -> adaptateur, par domaine de l'URL enregistree.
 *
 * Le nom de la source ne sert pas de cle : il est affiche a l'utilisateur et
 * peut etre reformule, alors que l'URL definit techniquement la source.
 */
async function fetchSource(source: SourceRow): Promise<RawJob[]> {
  const host = new URL(source.url).host.replace(/^www\./, '')

  switch (host) {
    case 'remoteok.com':
      return fetchRemoteOk(source.url)
    case 'weworkremotely.com':
      return fetchWeWorkRemotely(source.url)
    case 'jobicy.com':
      return fetchJobicy(source.url)
    case 'jooble.org': {
      const apiKey = process.env.JOOBLE_API_KEY
      if (!apiKey) {
        throw new Error('JOOBLE_API_KEY absente : source Jooble ignorable, pas silencieuse')
      }
      return fetchJooble(apiKey, 'Benin')
    }
    default:
      throw new Error(`Aucun adaptateur pour le domaine ${host}`)
  }
}

async function main(): Promise<void> {
  const { data: sources, error } = await supabase
    .from('sources')
    .select('*')
    .eq('active', true)

  if (error) throw new Error(`Lecture des sources impossible : ${error.message}`)
  if (!sources?.length) throw new Error('Aucune source active : rien a collecter')

  const ia = buildAiCategorizer()
  let echecs = 0
  let ecritesTotal = 0

  for (const source of sources) {
    try {
      const brutes = await fetchSource(source)
      const { rows, rejetees, rattrapees } = await prepare(brutes, source.id, ia)

      // onConflict sur fingerprint : la deduplication est portee par la
      // contrainte d'unicite de la base et non par une lecture prealable. Deux
      // executions concurrentes du cron liraient toutes deux avant que l'autre
      // n'ecrive, et insereraient le meme doublon.
      //
      // Les lignes existantes sont mises a jour, pas ignorees. Sans cela, toute
      // amelioration de la categorisation ou tout champ ajoute — le logo, par
      // exemple — ne s'appliquerait qu'aux offres futures, et le feed melerait
      // durablement deux qualites de donnees sans qu'on puisse les distinguer.
      const { data, error: insertError } = await supabase
        .from('jobs')
        .upsert(rows, { onConflict: 'fingerprint' })
        .select('id')

      if (insertError) throw new Error(insertError.message)

      const ecrites = data?.length ?? 0
      ecritesTotal += ecrites
      console.log(
        `[collecte] source="${source.name}" recuperees=${brutes.length} ` +
          `retenues=${rows.length} rejetees=${rejetees} rattrapees_ia=${rattrapees} ` +
          `ecrites=${ecrites}`,
      )

      await supabase
        .from('sources')
        .update({ last_fetched_at: new Date().toISOString() })
        .eq('id', source.id)
    } catch (cause) {
      echecs++
      // Motif stable et greppable : une source qui change de format doit se
      // voir dans le journal du job, pas se deviner a la baisse du volume.
      console.error(
        `[collecte] ECHEC source="${source.name}" url="${source.url}" — ` +
          `${cause instanceof Error ? cause.message : String(cause)}`,
      )
    }
  }

  // ecrites compte les insertions et les mises a jour ensemble : c'est le total
  // en base qui dit si le feed grossit, pas le nombre d'ecritures.
  const { count: total } = await supabase.from('jobs').select('id', { count: 'exact', head: true })

  console.log(
    `[collecte] terminee ecrites=${ecritesTotal} total_en_base=${total ?? '?'} ` +
      `sources_en_echec=${echecs} appels_ia=${ia?.callsMade() ?? 0}`,
  )

  // Sortie non nulle des qu'une source echoue : un pipeline vert sur une
  // collecte partielle laisserait le feed vieillir sans que personne ne le voie.
  if (echecs > 0) process.exitCode = 1
}

async function prepare(
  brutes: RawJob[],
  sourceId: string,
  ia: AiCategorizer | null,
): Promise<{ rows: JobInsert[]; rejetees: number; rattrapees: number }> {
  const rows: JobInsert[] = []
  const vues = new Set<string>()
  let rejetees = 0
  let rattrapees = 0

  for (const brute of brutes) {
    const { category: parRegles, stackTags, level } = categorize(brute)

    // Regles d'abord, IA seulement sur ce qu'elles ne tranchent pas : c'est
    // l'ordre qui garde le cout a zero. L'inverser ferait appeler le modele sur
    // chaque offre, dont les neuf dixiemes se resolvent gratuitement.
    let category = parRegles
    if (!category && ia) {
      category = await ia.categorize(brute)
      if (category) rattrapees++
    }

    // Une offre non categorisable avec confiance est rejetee, jamais rangee
    // dans une categorie par defaut qui polluerait le feed de tous les profils.
    if (!category) {
      rejetees++
      continue
    }

    const empreinte = fingerprint(brute.title, brute.company, brute.originalUrl)
    // Dedoublonnage a l'interieur d'un meme lot : upsert refuse un tableau
    // contenant deux fois la meme cle de conflit.
    if (vues.has(empreinte)) continue
    vues.add(empreinte)

    rows.push({
      source_id: sourceId,
      title: brute.title,
      company: brute.company,
      description: brute.description,
      category,
      stack_tags: stackTags,
      location: brute.location,
      remote: brute.remote,
      contract_type: brute.contractType,
      level: brute.level ?? level,
      original_url: brute.originalUrl,
      company_logo: brute.companyLogo,
      fingerprint: empreinte,
      published_at: brute.publishedAt,
    })
  }

  return { rows, rejetees, rattrapees }
}

await main()
