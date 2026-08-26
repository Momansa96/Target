import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { SCORE_THRESHOLD, rankJobs, scoreJob } from '../matching.ts'

const profil = {
  id: 'user_1',
  category: 'backend' as const,
  level: 'mid' as const,
  stack: ['node.js', 'postgresql', 'docker'],
  location_pref: 'remote' as const,
  created_at: '2026-08-01T00:00:00Z',
}

function offre(surcharge: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'job_1',
    source_id: 'src_1',
    title: 'Backend Engineer',
    company: 'ACME',
    company_logo: null,
    description: null,
    category: 'backend' as const,
    stack_tags: ['node.js', 'postgresql', 'docker'],
    location: null,
    remote: true,
    contract_type: null,
    level: null,
    original_url: 'https://x.io/1',
    fingerprint: 'f1',
    published_at: '2026-08-20T00:00:00Z',
    fetched_at: '2026-08-20T00:00:00Z',
    ...surcharge,
  } as never
}

describe('score de correspondance', () => {
  it('donne 100 a une offre qui coche tout', () => {
    assert.equal(scoreJob(offre(), profil).score, 100)
  })

  it('retire les 50 points de categorie quand la specialite differe', () => {
    assert.equal(scoreJob(offre({ category: 'frontend' }), profil).score, 50)
  })

  it('compte la stack au prorata des attentes du developpeur', () => {
    // Une technologie sur les trois du profil : 40 / 3 arrondi a 13.
    const { score, matchedStack } = scoreJob(offre({ stack_tags: ['node.js'] }), profil)
    assert.deepEqual(matchedStack, ['node.js'])
    assert.equal(score, 50 + 13 + 10)
  })

  it('ne penalise pas une offre qui exige plus que la stack du profil', () => {
    const large = offre({ stack_tags: ['node.js', 'postgresql', 'docker', 'go', 'rust', 'aws'] })
    assert.equal(scoreJob(large, profil).score, 100)
  })

  it('accorde les points de lieu au distanciel comme a la correspondance exacte', () => {
    const surPlace = offre({ remote: false, location: 'remote' })
    const ailleurs = offre({ remote: false, location: 'benin' })
    assert.equal(scoreJob(surPlace, profil).score, 100)
    assert.equal(scoreJob(ailleurs, profil).score, 90)
  })

  it('ne divise pas par zero si la stack du profil est vide', () => {
    const sansStack = { ...profil, stack: [] }
    const { score } = scoreJob(offre(), sansStack)
    assert.ok(Number.isFinite(score))
    assert.equal(score, 60)
  })
})

describe('classement', () => {
  it('ecarte ce qui passe sous le seuil', () => {
    // Categorie differente et aucune technologie commune : 10 points de lieu.
    const horsSujet = offre({ id: 'job_2', category: 'wordpress', stack_tags: ['php'] })
    const retenues = rankJobs([offre(), horsSujet], profil)

    assert.equal(retenues.length, 1)
    assert.equal(retenues[0].job.id, 'job_1')
    assert.ok(scoreJob(horsSujet, profil).score < SCORE_THRESHOLD)
  })

  it('departage deux scores egaux par la fraicheur', () => {
    const ancienne = offre({ id: 'vieille', published_at: '2026-01-01T00:00:00Z' })
    const recente = offre({ id: 'recente', published_at: '2026-08-25T00:00:00Z' })
    const classees = rankJobs([ancienne, recente], profil)

    assert.deepEqual(classees.map((s) => s.job.id), ['recente', 'vieille'])
  })
})
