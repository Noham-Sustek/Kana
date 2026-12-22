import { KANA, getKana, type Kana, type Script } from '@/data/kana'
import type { AnswerRecord } from '@/db/db'
import { looksAlike, pickChoices } from '@/features/quiz/questions'
import { drawCycling, shuffle, type Rng } from '@/features/quiz/random'
import type { Question } from '@/features/quiz/types'

// Duels de faux jumeaux : les kana que l'utilisateur confond vraiment (réponses fausses où un autre
// kana a été donné, `AnswerRecord.confusedWith`), complétés par les pièges classiques. Pur.

export type KanaPair = readonly [a: string, b: string]

/** Une confusion s'efface peu à peu : chaque bonne lecture de l'un des deux kana réduit son poids. */
const FORGIVENESS = 0.85
/** Poids en dessous duquel la paire est considérée comme réglée. */
const MIN_WEIGHT = 0.3
/** Paires travaillées dans une session. */
export const DUEL_PAIRS = 6

const CLASSIC_PAIRS: Record<Script, readonly string[]> = {
  katakana: ['シツ', 'ソン', 'クケ', 'ヌス', 'アマ', 'ウワ', 'コユ', 'チテ', 'ルレ', 'シン', 'ソノ', 'ラフ', 'タク', 'ナメ', 'ムマ', 'ヲヨ'],
  hiragana: ['ぬめ', 'ねれ', 'れわ', 'るろ', 'はほ', 'さき', 'ちさ', 'いり', 'あお', 'まも', 'けは', 'たに', 'こに', 'くへ', 'つう', 'らち'],
}

const idByChar = new Map(KANA.map((k) => [k.char, k.id]))

const keyOf = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

type Answer = Pick<AnswerRecord, 'kanaId' | 'correct' | 'answeredAt' | 'confusedWith'>

/** Paires confondues, de la plus tenace à la moins tenace. */
export function confusedPairs(answers: readonly Answer[]): KanaPair[] {
  const weights = new Map<string, number>()
  for (const a of [...answers].sort((x, y) => x.answeredAt - y.answeredAt)) {
    if (a.correct) {
      for (const [key, w] of weights) if (key.split('|').includes(a.kanaId)) weights.set(key, w * FORGIVENESS)
    } else if (a.confusedWith && a.confusedWith !== a.kanaId && getKana(a.confusedWith)) {
      const key = keyOf(a.kanaId, a.confusedWith)
      weights.set(key, (weights.get(key) ?? 0) + 1)
    }
  }
  return [...weights]
    .filter(([, w]) => w >= MIN_WEIGHT)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key.split('|') as [string, string])
}

export interface DuelPlan {
  pairs: KanaPair[]
  /** Nombre de paires issues des erreurs de l'utilisateur (en tête). */
  own: number
}

/**
 * Paires d'une session : ses propres confusions d'abord, puis les classiques. Les classiques portent sur
 * des kana déjà rencontrés s'il y en a, sinon sur l'écriture du parcours.
 */
export function duelPlan(answers: readonly Answer[], script: Script): DuelPlan {
  const own = confusedPairs(answers).slice(0, DUEL_PAIRS)
  const known = new Set(answers.map((a) => a.kanaId))
  const order: Script[] = script === 'katakana' ? ['katakana', 'hiragana'] : ['hiragana', 'katakana']
  const classics = order.flatMap((s) => CLASSIC_PAIRS[s].map((p): KanaPair => [idByChar.get(p[0]!)!, idByChar.get(p[1]!)!]))
  const met = classics.filter(([a, b]) => known.has(a) && known.has(b))
  const seen = new Set(own.map(([a, b]) => keyOf(a, b)))
  const extra = [...met, ...classics.slice(0, CLASSIC_PAIRS[order[0]!].length)].filter(([a, b]) => {
    const key = keyOf(a, b)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return { pairs: [...own, ...extra].slice(0, DUEL_PAIRS), own: own.length }
}

/** Carte de S'entraîner : « シ / ツ, ソ / ン et 4 autres paires ». */
export function duelDetail({ pairs, own }: DuelPlan): string {
  const shown = pairs.slice(0, 2).map((p) => p.map((id) => getKana(id)!.char).join(' / '))
  const rest = pairs.length - shown.length
  return `${own > 0 ? 'Vos confusions' : 'Pièges classiques'} : ${shown.join(', ')}${rest > 0 ? ` et ${rest} autre${rest > 1 ? 's' : ''}` : ''}`
}

/**
 * Question d'un duel : lire le kana (stage 1) ou le retrouver (stage 2), son rival toujours parmi les
 * quatre réponses avec d'autres kana ressemblants. Mêmes stages que d'habitude : la maîtrise en profite.
 */
export function duelQuestion([a, b]: KanaPair, rng: Rng): Question {
  const [target, rival] = (rng() < 0.5 ? [a, b] : [b, a]).map((id) => getKana(id)!) as [Kana, Kana]
  const similar = shuffle(KANA.filter((k) => looksAlike(k, target) || looksAlike(k, rival)), rng)
  const others = shuffle(KANA.filter((k) => k.script === target.script && k.char.length === target.char.length), rng)
  return pickChoices(rng() < 0.5 ? 1 : 2, target, [[rival], similar, others], 3, rng)
}

export function duelQuestions(plan: DuelPlan, count: number, rng: Rng = Math.random): Question[] {
  return drawCycling(plan.pairs, count, rng).map((pair) => duelQuestion(pair, rng))
}
