import type { JobCategory } from './types.ts'

const CATEGORIES: JobCategory[] = [
  'frontend', 'backend', 'fullstack', 'mobile', 'wordpress', 'devops',
]

/**
 * Plafond d'appels par execution.
 *
 * Mesure du 26 aout, sources actives reelles : environ 6 offres non tranchees
 * chez RemoteOK et 37 chez Jobicy, dont une bonne moitie sont des postes de
 * management que les regles rejettent a juste titre. Le besoin reel tourne
 * autour de 45 appels ; le plafond est pose au double pour absorber une hausse
 * de volume sans tronquer silencieusement.
 *
 * Il protege du jour ou une source change de format et rend tout non
 * categorisable d'un coup : sans lui, une execution viderait le quota gratuit
 * et le cron suivant echouerait. Une troncature reste visible dans le journal
 * via appels_ia, a comparer au nombre de rejets.
 */
const MAX_CALLS = 100

/** Une offre qui ne repond pas en 15 s ne vaut pas de retarder la collecte. */
const TIMEOUT_MS = 15_000

export interface AiCategorizer {
  categorize(input: { title: string; company: string | null; description: string | null }):
    Promise<JobCategory | null>
  /** Nombre d'appels reellement emis, pour le journal de fin d'execution. */
  callsMade(): number
}

const SYSTEM_PROMPT = [
  'Tu classes des offres d\'emploi tech dans une seule categorie.',
  `Categories autorisees : ${CATEGORIES.join(', ')}.`,
  'Reponds uniquement en JSON : {"category":"<categorie>"} ou {"category":null}.',
  'Reponds null si l\'offre ne concerne pas le developpement logiciel,',
  'ou si elle pourrait appartenir a plusieurs categories sans que l\'une domine.',
].join('\n')

/**
 * Repli de categorisation par modele de langage, via Groq.
 *
 * N'est sollicite que lorsque les regles mots-cles ne tranchent pas : c'est ce
 * qui garde le cout a zero, la grande majorite des offres se resolvant sans
 * appel. Ne jamais inverser cet ordre.
 *
 * NON VERIFIE CONTRE LE SERVICE : aucune cle Groq n'etait disponible a
 * l'ecriture. La forme de la requete suit l'API compatible OpenAI de Groq ; le
 * decodage de la reponse et les garde-fous, eux, sont couverts par
 * scripts/collect/__tests__/ai-fallback.test.ts.
 */
export function createGroqCategorizer(apiKey: string, model: string): AiCategorizer {
  let calls = 0

  return {
    callsMade: () => calls,

    async categorize(input) {
      if (calls >= MAX_CALLS) return null
      calls++

      // La description est tronquee : au-dela, on paie des jetons pour du texte
      // sur la culture d'entreprise, qui n'aide pas a classer le poste.
      const description = input.description?.slice(0, 1200) ?? ''
      const user = [
        `Titre : ${input.title}`,
        input.company ? `Entreprise : ${input.company}` : '',
        description ? `Description : ${description}` : '',
      ].filter(Boolean).join('\n')

      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            // temperature 0 : la meme offre doit recevoir la meme categorie d'une
            // execution a l'autre, sans quoi le feed se reorganise sans raison.
            temperature: 0,
            max_tokens: 40,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: user },
            ],
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })

        if (!response.ok) {
          console.error(`[collecte.ia] ECHEC http=${response.status} titre="${input.title}"`)
          return null
        }

        const payload = await response.json()
        return parseCategory(payload?.choices?.[0]?.message?.content)
      } catch (cause) {
        console.error(
          `[collecte.ia] ECHEC titre="${input.title}" — ` +
            `${cause instanceof Error ? cause.message : String(cause)}`,
        )
        return null
      }
    },
  }
}

/**
 * Decode la reponse du modele.
 *
 * Exporte pour etre testable sans reseau, et volontairement severe : une valeur
 * hors enum atteindrait Postgres et ferait echouer l'insertion de tout le lot,
 * pas seulement de l'offre concernee.
 */
export function parseCategory(content: unknown): JobCategory | null {
  if (typeof content !== 'string') return null

  try {
    const parsed = JSON.parse(content) as { category?: unknown }
    const category = parsed.category
    return CATEGORIES.includes(category as JobCategory) ? (category as JobCategory) : null
  } catch {
    return null
  }
}
