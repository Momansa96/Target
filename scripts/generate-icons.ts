import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

/**
 * Genere les icones de la PWA depuis la marque dessinee en CSS dans SiteHeader.
 *
 *   node scripts/generate-icons.ts
 *
 * Un script plutot qu'un fichier binaire depose a la main : les icones doivent
 * suivre la couleur d'accent, et personne ne saura reproduire dans trois mois
 * un PNG dont l'origine s'est perdue. Encodeur PNG maison plutot qu'une
 * dependance de dessin : quinze lignes de zlib contre un arbre de modules
 * natifs a recompiler a chaque montee de version de Node.
 */

// Reprises de globals.css. Le fond est le neutre chaud sombre : une icone
// s'affiche sur un fond d'ecran quelconque, un fond clair y disparaitrait.
const FOND = { r: 0x1c, g: 0x19, b: 0x17 }
const ACCENT = { r: 0xfb, g: 0x92, b: 0x3c }

/**
 * Rayons en fraction du cote. Le halo reste sous 0.30, soit un motif de 0.60
 * de large centre : c'est la zone qu'Android garantit visible quand il decoupe
 * une icone `maskable` en cercle, en goutte ou en carre arrondi.
 */
const RAYON_HALO = 0.30
const RAYON_POINT = 0.11
const OPACITE_HALO = 0.22

/** Suréchantillonnage : sans lui, le bord des cercles est en marches d'escalier. */
const SOUS_PIXELS = 4

interface Couleur {
  r: number
  g: number
  b: number
}

function melange(fond: Couleur, dessus: Couleur, alpha: number): Couleur {
  return {
    r: Math.round(fond.r + (dessus.r - fond.r) * alpha),
    g: Math.round(fond.g + (dessus.g - fond.g) * alpha),
    b: Math.round(fond.b + (dessus.b - fond.b) * alpha),
  }
}

/** Fraction du pixel couverte par le disque, estimee par sous-echantillonnage. */
function couverture(x: number, y: number, centre: number, rayon: number): number {
  let dedans = 0
  for (let sy = 0; sy < SOUS_PIXELS; sy++) {
    for (let sx = 0; sx < SOUS_PIXELS; sx++) {
      const px = x + (sx + 0.5) / SOUS_PIXELS - centre
      const py = y + (sy + 0.5) / SOUS_PIXELS - centre
      if (px * px + py * py <= rayon * rayon) dedans++
    }
  }
  return dedans / (SOUS_PIXELS * SOUS_PIXELS)
}

function dessiner(taille: number): Buffer {
  const centre = taille / 2
  const rayonHalo = taille * RAYON_HALO
  const rayonPoint = taille * RAYON_POINT

  // Une ligne = un octet de filtre (0, aucun filtre) puis trois octets par pixel.
  const brut = Buffer.alloc(taille * (1 + taille * 3))

  for (let y = 0; y < taille; y++) {
    let position = y * (1 + taille * 3) + 1
    for (let x = 0; x < taille; x++) {
      let couleur = FOND
      couleur = melange(couleur, ACCENT, couverture(x, y, centre, rayonHalo) * OPACITE_HALO)
      couleur = melange(couleur, ACCENT, couverture(x, y, centre, rayonPoint))
      brut[position++] = couleur.r
      brut[position++] = couleur.g
      brut[position++] = couleur.b
    }
  }

  return encoderPng(taille, brut)
}

const TABLE_CRC = Array.from({ length: 256 }, (_, index) => {
  let valeur = index
  for (let bit = 0; bit < 8; bit++) {
    valeur = valeur & 1 ? 0xedb88320 ^ (valeur >>> 1) : valeur >>> 1
  }
  return valeur >>> 0
})

function crc32(donnees: Buffer): number {
  let reste = 0xffffffff
  for (const octet of donnees) {
    reste = TABLE_CRC[(reste ^ octet) & 0xff] ^ (reste >>> 8)
  }
  return (reste ^ 0xffffffff) >>> 0
}

function chunk(type: string, donnees: Buffer): Buffer {
  const longueur = Buffer.alloc(4)
  longueur.writeUInt32BE(donnees.length)
  const corps = Buffer.concat([Buffer.from(type, 'ascii'), donnees])
  const controle = Buffer.alloc(4)
  controle.writeUInt32BE(crc32(corps))
  return Buffer.concat([longueur, corps, controle])
}

function encoderPng(taille: number, brut: Buffer): Buffer {
  const entete = Buffer.alloc(13)
  entete.writeUInt32BE(taille, 0)
  entete.writeUInt32BE(taille, 4)
  entete[8] = 8 // 8 bits par canal
  entete[9] = 2 // couleur vraie, sans canal alpha : l'icone est opaque
  // Compression 0, filtre 0, entrelacement 0 : les seules valeurs que la
  // specification PNG autorise.

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', entete),
    chunk('IDAT', deflateSync(brut, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// 192 et 512 : les deux tailles qu'attend un manifeste web. 180 : la taille de
// l'icone d'ecran d'accueil iOS, qui ne lit pas le manifeste et va chercher
// apple-touch-icon.
const CIBLES = [
  { fichier: 'public/icon-192.png', taille: 192 },
  { fichier: 'public/icon-512.png', taille: 512 },
  { fichier: 'public/apple-touch-icon.png', taille: 180 },
]

for (const { fichier, taille } of CIBLES) {
  writeFileSync(fichier, dessiner(taille))
  console.log(`[icones] ${fichier} (${taille}x${taille})`)
}
