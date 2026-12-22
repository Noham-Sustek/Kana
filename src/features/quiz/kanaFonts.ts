/** Écriture des kana au quiz : celle du manuel, ou une police différente à chaque question. */
export type KanaFontMode = 'manual' | 'varied'

const FALLBACK = "'Hiragino Sans', 'Yu Gothic', 'Noto Sans JP', 'Meiryo', sans-serif"

/** Polices réduites aux kana (`index.css`) : ce qu'on croise sur un menu, une enseigne, un écran. */
export const KANA_FONTS: readonly { family: string; label: string }[] = [
  { family: 'Klee One Kana', label: 'Manuel' },
  { family: 'Kana Gothique', label: 'Gothique' },
  { family: 'Kana Mincho', label: 'Livre' },
  { family: 'Kana Rond', label: 'Rond' },
  { family: 'Kana Feutre', label: 'Feutre' },
  { family: 'Kana Affiche', label: 'Affiche' },
  { family: 'Kana Pixel', label: 'Pixel' },
]

// Premier avec le nombre de polices : toutes passent avant qu'une revienne.
const STEP = 3

/** Police d'une question : stable pour une même question, jamais deux fois de suite la même. */
export function kanaFontFor(seed: number, index: number): string {
  return KANA_FONTS[(Math.abs(Math.floor(seed)) + index * STEP) % KANA_FONTS.length]!.family
}

export function fontStack(family: string): string {
  return `'${family}', ${FALLBACK}`
}
