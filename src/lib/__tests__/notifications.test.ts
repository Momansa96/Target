import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { buildDigest } from '../notifications.ts'

const profil = {
  id: 'user_1',
  category: 'backend' as const,
  level: 'mid' as const,
  stack: ['node.js', 'postgresql'],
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
    stack_tags: ['node.js', 'postgresql'],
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

describe('notification du jour', () => {
  it('ne dit rien quand aucune offre n atteint le seuil', () => {
    // Autre categorie, aucune technologie commune, ni distanciel ni lieu voulu :
    // 0 sur 100.
    const horsSujet = offre({
      category: 'wordpress',
      stack_tags: ['php'],
      remote: false,
      location: 'benin',
    })

    assert.equal(buildDigest(profil, [horsSujet]), null)
  })

  it('ne notifie pas un profil dont la liste d offres est vide', () => {
    assert.equal(buildDigest(profil, []), null)
  })

  it('ouvre la fiche quand une seule offre correspond', () => {
    const digest = buildDigest(profil, [offre({ id: 'job_seule' })])

    assert.equal(digest?.title, 'Une offre pour vous ce matin')
    assert.equal(digest?.body, 'Backend Engineer · ACME')
    assert.equal(digest?.url, '/offres/job_seule')
    assert.deepEqual(digest?.jobIds, ['job_seule'])
  })

  it('renvoie vers "Pour toi" et compte le reste au-dela d une offre', () => {
    const digest = buildDigest(profil, [
      offre({ id: 'a', published_at: '2026-08-22T00:00:00Z' }),
      offre({ id: 'b' }),
      offre({ id: 'c' }),
    ])

    assert.equal(digest?.title, '3 offres pour vous ce matin')
    // La plus recente mene le message : a score egal, rankJobs departage par
    // date, et c'est cette offre-la que la notification doit annoncer.
    assert.equal(digest?.body, 'Backend Engineer · ACME, et 2 autres')
    assert.equal(digest?.url, '/pour-toi')
    assert.equal(digest?.jobIds[0], 'a')
  })

  it('accorde le singulier quand il ne reste qu une autre offre', () => {
    const digest = buildDigest(profil, [offre({ id: 'a' }), offre({ id: 'b' })])

    assert.equal(digest?.body, 'Backend Engineer · ACME, et 1 autre')
  })

  it('omet le separateur quand l entreprise est inconnue', () => {
    const digest = buildDigest(profil, [offre({ company: null })])

    assert.equal(digest?.body, 'Backend Engineer')
  })
})
