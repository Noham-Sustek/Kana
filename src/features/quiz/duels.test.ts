import { describe, expect, it } from 'vitest'
import { getKana } from '@/data/kana'
import { confusedPairs, duelDetail, duelPlan, duelQuestions, DUEL_PAIRS } from '@/features/quiz/duels'
import { seededRng } from '@/features/quiz/random'
import type { ChoiceQuestion } from '@/features/quiz/types'

const wrong = (kanaId: string, confusedWith: string, answeredAt: number) => ({ kanaId, confusedWith, correct: false, answeredAt })
const right = (kanaId: string, answeredAt: number) => ({ kanaId, correct: true, answeredAt })

describe('duels', () => {
  it('retient les confusions, dans les deux sens, les plus fréquentes d’abord', () => {
    const pairs = confusedPairs([wrong('k-shi', 'k-tsu', 1), wrong('k-so', 'k-n', 2), wrong('k-tsu', 'k-shi', 3)])
    expect(pairs).toEqual([['k-shi', 'k-tsu'], ['k-n', 'k-so']])
  })

  it('oublie une paire à force de bonnes réponses', () => {
    const history = [wrong('k-shi', 'k-tsu', 0), ...Array.from({ length: 8 }, (_, i) => right('k-shi', i + 1))]
    expect(confusedPairs(history)).toEqual([])
  })

  it('complète avec les pièges classiques de l’écriture, sans doublon', () => {
    const plan = duelPlan([wrong('k-tsu', 'k-shi', 1)], 'katakana')
    expect(plan.own).toBe(1)
    expect(plan.pairs).toHaveLength(DUEL_PAIRS)
    expect(new Set(plan.pairs.map((p) => [...p].sort().join())).size).toBe(DUEL_PAIRS)
    expect(plan.pairs.flat().every((id) => id.startsWith('k-'))).toBe(true)
    expect(duelDetail(plan)).toBe('Vos confusions : シ / ツ, ソ / ン et 4 autres')
    expect(duelDetail(duelPlan([], 'hiragana'))).toMatch(/^Pièges classiques : ぬ \/ め/)
  })

  it('oppose toujours les deux rivaux, parmi quatre réponses', () => {
    const plan = duelPlan([], 'katakana')
    const questions = duelQuestions(plan, 60, seededRng(3)) as ChoiceQuestion[]
    expect(questions).toHaveLength(60)
    for (const q of questions) {
      const ids = q.choices.map((c) => c.id)
      expect(ids).toHaveLength(4)
      expect(plan.pairs.some(([a, b]) => ids.includes(a) && ids.includes(b) && [a, b].includes(q.answerId))).toBe(true)
      expect(ids.every((id) => getKana(id)!.script === 'katakana')).toBe(true)
    }
    expect(new Set(questions.map((q) => q.stage))).toEqual(new Set([1, 2]))
  })
})
