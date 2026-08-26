import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { parseCategory } from '../ai-fallback.ts'

/**
 * Le garde-fou compte plus que l'appel : une categorie hors enum atteindrait
 * Postgres et ferait echouer l'insertion de tout le lot, pas seulement de
 * l'offre concernee.
 */
describe('decodage de la reponse du modele', () => {
  it('accepte une categorie valide', () => {
    assert.equal(parseCategory('{"category":"backend"}'), 'backend')
  })

  it('accepte un refus explicite', () => {
    assert.equal(parseCategory('{"category":null}'), null)
  })

  it('rejette une categorie inventee', () => {
    assert.equal(parseCategory('{"category":"data-engineering"}'), null)
  })

  it('rejette une reponse qui n est pas du JSON', () => {
    assert.equal(parseCategory('Je dirais backend.'), null)
  })

  it('rejette une reponse vide ou absente', () => {
    assert.equal(parseCategory(undefined), null)
    assert.equal(parseCategory(''), null)
  })

  it('rejette une categorie qui n est pas une chaine', () => {
    assert.equal(parseCategory('{"category":["backend"]}'), null)
  })
})
