import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { categorize } from '../categorize.ts'

/**
 * Ces cas viennent des flux reels du 25 aout 2026, pas d'une imagination.
 * Chacun a ete observe en echec avant d'etre corrige : ils tomberaient tous si
 * l'on relachait les regles.
 */
describe('categorisation par regles', () => {
  it('rejette une offre non technique dont les tags sont du bruit', () => {
    // Offre reelle de RemoteOK : tags "golang", "dev", "game dev" sur une
    // annonce de marketing d'influence. Sans tagsAreCurated, elle sortait
    // classee backend.
    const resultat = categorize({
      title: 'Influencer Marketing Lead',
      description: 'We build our platform with Go and React.',
      rawTags: ['design', 'saas', 'game dev', 'dev', 'marketing', 'golang'],
      tagsAreCurated: false,
    })

    assert.equal(resultat.category, null)
  })

  it('rejette une offre non technique meme si sa description cite des technologies', () => {
    const resultat = categorize({
      title: 'Senior Governance Risk and Compliance Analyst',
      description: 'Our product is built on React, Node.js and PostgreSQL.',
      rawTags: [],
      tagsAreCurated: false,
    })

    assert.equal(resultat.category, null)
  })

  it('lit les tags quand la source les redige pour decrire le poste', () => {
    const resultat = categorize({
      title: 'Software Engineer',
      description: null,
      rawTags: ['Node.js', 'PostgreSQL', 'Back-End Programming'],
      tagsAreCurated: true,
    })

    assert.equal(resultat.category, 'backend')
    assert.deepEqual(resultat.stackTags, ['node.js', 'postgresql'])
  })

  it('fait primer le titre sur les tags', () => {
    const resultat = categorize({
      title: 'Senior Kubernetes Platform Engineer',
      description: null,
      rawTags: ['Full-Stack Programming'],
      tagsAreCurated: true,
    })

    assert.equal(resultat.category, 'devops')
  })

  it('classe wordpress avant backend, une offre WordPress citant toujours PHP', () => {
    const resultat = categorize({
      title: 'WordPress Developer',
      description: null,
      rawTags: ['PHP', 'WooCommerce'],
      tagsAreCurated: true,
    })

    assert.equal(resultat.category, 'wordpress')
  })

  it('ne confond pas javascript avec java', () => {
    const resultat = categorize({
      title: 'JavaScript Developer',
      description: null,
      rawTags: ['JavaScript'],
      tagsAreCurated: true,
    })

    assert.ok(resultat.stackTags.includes('javascript'))
    assert.ok(!resultat.stackTags.includes('java'))
  })

  it('ne prend pas le mot anglais "go" pour le langage', () => {
    const resultat = categorize({
      title: 'Frontend Developer',
      description: 'You will go the extra mile for our users.',
      rawTags: [],
      tagsAreCurated: false,
    })

    assert.ok(!resultat.stackTags.includes('go'))
  })

  it('laisse le niveau absent plutot que de le deviner', () => {
    const sansMention = categorize({
      title: 'Backend Developer',
      description: null,
      rawTags: [],
      tagsAreCurated: false,
    })
    const avecMention = categorize({
      title: 'Senior Backend Developer',
      description: null,
      rawTags: [],
      tagsAreCurated: false,
    })

    assert.equal(sansMention.level, null)
    assert.equal(avecMention.level, 'senior')
  })
})
