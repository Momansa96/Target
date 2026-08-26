import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { mapContractType, mapLevel } from '../contract.ts'

describe('conversion des types de contrat', () => {
  it('ramene les formes internationales aux valeurs de la base', () => {
    assert.equal(mapContractType('Full-Time'), 'cdi')
    assert.equal(mapContractType('Contract'), 'freelance')
    assert.equal(mapContractType('Internship'), 'stage')
    assert.equal(mapContractType('Part-Time'), 'cdd')
  })

  it('laisse absent ce qu elle ne reconnait pas, plutot que de ranger par defaut', () => {
    assert.equal(mapContractType('Seasonal'), null)
    assert.equal(mapContractType(null), null)
    assert.equal(mapContractType(''), null)
  })
})

describe('conversion des niveaux', () => {
  it('reconnait les libelles de Jobicy', () => {
    assert.equal(mapLevel('Senior'), 'senior')
    assert.equal(mapLevel('Midweight'), 'mid')
    assert.equal(mapLevel('Junior'), 'junior')
  })

  it('range un poste de direction en senior', () => {
    assert.equal(mapLevel('Director'), 'senior')
  })

  it('traite "Any" comme une absence de niveau', () => {
    // Une offre ouverte a tous les niveaux ne doit pas etre poussee comme si
    // elle en visait un : elle remonterait a tort dans le matching.
    assert.equal(mapLevel('Any'), null)
  })
})
