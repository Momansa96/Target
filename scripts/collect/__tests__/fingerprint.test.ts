import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { canonicalUrl, fingerprint } from '../fingerprint.ts'

describe('empreinte de deduplication', () => {
  it('ignore casse, accents et espaces multiples', () => {
    assert.equal(
      fingerprint('Développeur   Backend', 'ACME', 'https://x.io/a'),
      fingerprint('developpeur backend', 'acme', 'https://x.io/a'),
    )
  })

  it('ignore le www, la barre finale, le fragment et les parametres de tracage', () => {
    assert.equal(
      canonicalUrl('https://www.remoteok.com/remote-jobs/abc-123/'),
      canonicalUrl('https://remoteok.com/remote-jobs/abc-123?utm_source=rss#top'),
    )
  })

  it('conserve les parametres qui identifient l offre', () => {
    // Chez les agregateurs, l'identifiant vit parfois dans la chaine de
    // requete : la supprimer ferait fusionner toutes les offres du domaine.
    assert.notEqual(
      canonicalUrl('https://jooble.org/jdp?id=42'),
      canonicalUrl('https://jooble.org/jdp?id=43'),
    )
  })

  it('distingue deux postes de meme intitule dans la meme entreprise', () => {
    // C'est la raison d'etre de l'URL dans l'empreinte : sans elle, le second
    // poste disparaitrait sans laisser de trace.
    assert.notEqual(
      fingerprint('Backend Engineer', 'BigCorp', 'https://x.io/offres/1'),
      fingerprint('Backend Engineer', 'BigCorp', 'https://x.io/offres/2'),
    )
  })

  it('ne rejette pas une URL non analysable', () => {
    assert.equal(typeof fingerprint('Titre', null, 'pas une url'), 'string')
  })
})
