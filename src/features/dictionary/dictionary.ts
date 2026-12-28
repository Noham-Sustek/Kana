import { SENTENCES, type Sentence } from '@/data/sentences'
import { WORDS, type Word } from '@/data/words'
import { WORD_THEMES, wordsOfThemes, type WordTheme } from '@/data/wordThemes'
import { toRomaji } from '@/features/quiz/reading'

// Dictionnaire : tous les mots de l'application, cherchés en français, en romaji, en kana ou en kanji.

/** Clé d'affichage : はし (pont) et はし (baguettes) sont deux entrées. */
export const entryKey = (w: Word) => `${w.kana}|${w.meaning}`

/** Sans accents ni majuscules, ponctuation remplacée par une espace. */
export function foldFrench(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Sens séparés d'un mot : « année, an » → annee, an ; « homme(s) » → homme. */
const glossesOf = (meaning: string) =>
  meaning
    .replace(/(?<=\p{L})\(\p{L}{1,3}\)/gu, '')
    .split(/[,;()]/)
    .map(foldFrench)
    .filter(Boolean)

/** Mots des quiz, puis ceux des thèmes qui n'y sont pas déjà : même kana, et même kanji ou sens déjà donné. */
export const ENTRIES: readonly Word[] = (() => {
  const entries = [...WORDS]
  const byKana = new Map(WORDS.map((w) => [w.kana, [w]]))
  for (const w of wordsOfThemes(WORD_THEMES)) {
    const same = byKana.get(w.kana) ?? []
    const known = same.some((s) => {
      const glosses = glossesOf(s.meaning)
      return (s.kanji && s.kanji === w.kanji) || glossesOf(w.meaning).some((g) => glosses.includes(g))
    })
    if (known) continue
    byKana.set(w.kana, [...same, w])
    entries.push(w)
  }
  return entries
})()

const toHiragana = (text: string) => text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

const plainRomaji = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')

/** Ramène les façons d'écrire un même mot à une seule : tōkyō, toukyou, tokyo ; shi, si ; shimbun, shinbun. */
export function foldRomaji(text: string): string {
  return plainRomaji(text)
    .replace(/cch/g, 'tch')
    .replace(/shi/g, 'si')
    .replace(/sh/g, 'sy')
    .replace(/chi/g, 'ti')
    .replace(/ch/g, 'ty')
    .replace(/tsu/g, 'tu')
    .replace(/fu/g, 'hu')
    .replace(/ji/g, 'zi')
    .replace(/jy?/g, 'zy')
    .replace(/m(?=[bp])/g, 'n')
    .replace(/ou/g, 'o')
    .replace(/([aiueo])\1+/g, '$1')
}

interface Indexed {
  word: Word
  kana: string
  romaji: string
  folded: string
  glosses: string[]
}

const indexes = new WeakMap<readonly Word[], Indexed[]>()

function indexOf(words: readonly Word[]): Indexed[] {
  let index = indexes.get(words)
  if (!index) {
    index = words.map((word) => {
      const romaji = toRomaji(word.kana)
      return {
        word,
        kana: toHiragana(word.kana),
        romaji,
        folded: foldRomaji(romaji),
        glosses: glossesOf(word.meaning),
      }
    })
    indexes.set(words, index)
  }
  return index
}

const EXACT = 0
const START = 1
const INSIDE = 2

/** Place de `query` dans `text`, `null` si absent. */
function rank(text: string, query: string): number | null {
  if (!query || !text) return null
  if (text === query) return EXACT
  if (text.startsWith(query)) return START
  return text.includes(query) ? INSIDE : null
}

/** En français, on ne cherche qu'au début des mots : « an » ne doit pas donner « blanc ». */
function rankFrench(glosses: string[], query: string): number | null {
  if (!query) return null
  if (glosses.includes(query)) return EXACT
  if (glosses.some((g) => g.startsWith(query))) return START
  return glosses.some((g) => ` ${g}`.includes(` ${query}`)) ? INSIDE : null
}

/** Trop court, un morceau de romaji se trouve partout. */
const MIN_INSIDE_ROMAJI = 3

function rankRomaji(entry: Indexed, plain: string, folded: string): number | null {
  const ranks = [rank(entry.romaji, plain), rank(entry.folded, folded)].filter((r) => r !== null)
  if (ranks.length === 0) return null
  const best = Math.min(...ranks)
  return best === INSIDE && plain.length < MIN_INSIDE_ROMAJI ? null : best
}

const best = (...ranks: (number | null)[]): number | null => {
  const found = ranks.filter((r) => r !== null)
  return found.length > 0 ? Math.min(...found) : null
}

/** Mots qui répondent à la recherche, les plus proches d'abord, puis les plus courants. */
export function searchWords(words: readonly Word[], query: string): Word[] {
  const text = query.trim()
  if (!text) return []
  const japanese = /[\u3040-\u30ff\u3400-\u9fff々]/.test(text)
  const compact = text.replace(/[\s\u3000]/g, '')
  const kana = toHiragana(compact)
  const french = foldFrench(text)
  const plain = plainRomaji(text)
  const folded = foldRomaji(text)

  return indexOf(words)
    .flatMap((entry, order) => {
      const score = japanese
        ? best(rank(entry.kana, kana), rank(entry.word.kanji ?? '', compact))
        : best(rankFrench(entry.glosses, french), rankRomaji(entry, plain, folded))
      return score === null ? [] : [{ word: entry.word, score, order }]
    })
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map(({ word }) => word)
}

const collator = new Intl.Collator('ja')
const sorted = new Map<WordTheme | 'all', Word[]>()

/** Mots à parcourir, dans l'ordre des kana : tous, ou ceux d'un thème. */
export function browseWords(theme: WordTheme | null): Word[] {
  const key = theme ?? 'all'
  let words = sorted.get(key)
  if (!words) {
    const source = theme ? wordsOfThemes([theme]) : ENTRIES
    words = [...source].sort((a, b) => collator.compare(a.kana, b.kana))
    sorted.set(key, words)
  }
  return words
}

const STOP_WORDS = new Set(['une', 'les', 'des', 'aux', 'vous', 'pour', 'dans', 'avec', 'sur'])

/** Assez court pour tolérer un pluriel ou une conjugaison. */
const STEM_LENGTH = 4

/** Phrases d'exemple. Le sens doit concorder aussi : un homonyme donnerait un exemple faux. */
export function examplesOf(word: Word, limit: number): Sentence[] {
  const stems = foldFrench(word.meaning)
    .split(' ')
    .filter((s) => s.length >= 3 && !STOP_WORDS.has(s))
    .map((s) => s.slice(0, STEM_LENGTH))
  return SENTENCES.filter(
    (s) =>
      s.text.split(' ').includes(word.kana) &&
      stems.some((stem) => ` ${foldFrench(s.meaning)}`.includes(` ${stem}`)),
  ).slice(0, limit)
}
