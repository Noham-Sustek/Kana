import data from '@/data/strokes.json'
import type { Kana } from '@/data/kana'
import { fromFlat, type Point } from '@/features/writing/geometry'

// Généré par scripts/build-strokes.mjs à partir de KanjiVG (CC BY-SA 3.0).
// Coordonnées dans un carré de STROKE_VIEWBOX unités, traits dans l'ordre d'écriture.
export const STROKE_VIEWBOX: number = data.viewBox

const raw: Record<string, number[][] | undefined> = data.strokes
const cache = new Map<string, Point[][]>()

/** Traits d'un caractère seul, ou `undefined` s'il n'est pas dans les données. */
export function strokesOf(char: string): Point[][] | undefined {
  const cached = cache.get(char)
  if (cached) return cached
  const flat = raw[char]
  if (!flat) return undefined
  const strokes = flat.map(fromFlat)
  cache.set(char, strokes)
  return strokes
}

/** Modèle d'écriture d'un kana : ses traits, dans une case carrée de `box` unités de côté. */
export interface WritingModel {
  strokes: Point[][]
  box: number
}

// Kana de deux caractères (きゃ, ティ) dans une seule case : le premier en taille normale, le second petit,
// en bas à droite. La case est plus grande en unités, ce qui garde au premier ses tolérances de tracé.
const PAIR_BOX = 182
const PAIR_FIRST: readonly [x: number, y: number] = [0, 32]
const PAIR_SECOND: readonly [x: number, y: number] = [104, 66]
const PAIR_SMALL_SCALE = 0.68

const models = new Map<string, WritingModel | undefined>()

/** Modèle d'un kana d'un ou deux caractères, ou `undefined` s'il n'est pas dans les données. */
export function writingModel(char: string): WritingModel | undefined {
  if (!models.has(char)) models.set(char, buildModel(char))
  return models.get(char)
}

function buildModel(char: string): WritingModel | undefined {
  const [first, second, ...rest] = [...char]
  const a = first ? strokesOf(first) : undefined
  if (!a) return undefined
  if (!second) return { strokes: a, box: STROKE_VIEWBOX }
  const b = strokesOf(SMALL_TO_FULL[second] ?? '')
  if (!b || rest.length > 0) return undefined
  const place = (strokes: Point[][], [dx, dy]: readonly [number, number], k: number) =>
    strokes.map((s) => s.map(([x, y]): Point => [dx + x * k, dy + y * k]))
  return { strokes: [...place(a, PAIR_FIRST, 1), ...place(b, PAIR_SECOND, PAIR_SMALL_SCALE)], box: PAIR_BOX }
}

export function isWritable(kana: Kana): boolean {
  return writingModel(kana.char) !== undefined
}

// Dessin dans le quiz : chaque caractère a sa propre case, un petit kana s'y
// dessine donc en taille normale (ゃ → や, っ → つ).
const SMALL_TO_FULL: Record<string, string> = {
  ぁ: 'あ', ぃ: 'い', ぅ: 'う', ぇ: 'え', ぉ: 'お', っ: 'つ', ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', ゎ: 'わ',
  ァ: 'ア', ィ: 'イ', ゥ: 'ウ', ェ: 'エ', ォ: 'オ', ッ: 'ツ', ャ: 'ヤ', ュ: 'ユ', ョ: 'ヨ', ヮ: 'ワ',
}

/** ー (absent de KanjiVG) : un trait horizontal de gauche à droite, au pas de ~2 unités. */
const LONG_MARK_STROKES: Point[][] = [Array.from({ length: 39 }, (_, i): Point => [17 + i * 2, 54.5])]

export function isSmallKana(char: string): boolean {
  return char in SMALL_TO_FULL
}

/** Traits à dessiner pour un caractère dans le quiz, ou `undefined` s'il n'est pas dessinable. */
export function drawingStrokesOf(char: string): Point[][] | undefined {
  if (char === 'ー') return LONG_MARK_STROKES
  return strokesOf(SMALL_TO_FULL[char] ?? char)
}

/** Vrai si chaque caractère du texte peut être dessiné. */
export function isDrawable(text: string): boolean {
  return [...text].every((c) => drawingStrokesOf(c) !== undefined)
}
