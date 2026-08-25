/**
 * Normalisation partagee par l'empreinte et la categorisation.
 *
 * Les deux doivent voir le meme texte : si la categorisation lit "Node.js" et
 * l'empreinte "nodejs", un ajustement de l'une decale silencieusement l'autre.
 */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    // Retire les diacritiques : "Développeur" et "Developpeur" designent la
    // meme offre et ne doivent pas produire deux empreintes.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Retire le balisage HTML des descriptions.
 *
 * Les sources renvoient du HTML complet, parfois avec des entites doublement
 * echappees. On ne cherche pas a le rendre : le texte ne sert qu'a la
 * categorisation et a l'affichage d'un extrait.
 */
export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Decode les entites XML d'un flux RSS, ou tout est echappe une fois. */
export function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    // En dernier : decoder &amp; avant les autres recreerait des entites
    // ("&amp;lt;" deviendrait "<" au lieu de "&lt;").
    .replace(/&amp;/g, '&')
}
