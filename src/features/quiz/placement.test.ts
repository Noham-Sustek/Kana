import { describe, expect, it } from 'vitest'
import { pathGroups } from '@/data/kana'
import { buildProgress, cardKey, isAcquired, unlockedGroupCount } from '@/engine/scheduler'
import {
  answerPlacement,
  knownKana,
  placementQuestion,
  placementResult,
  remainingQuestions,
  startPlacement,
  type PlacementState,
} from '@/features/quiz/placement'
import { seededRng } from '@/features/quiz/random'

const rng = seededRng(1)
const start = () => startPlacement('hiragana', new Map(), [1], rng)
const answer = (s: PlacementState, ...results: boolean[]) => results.reduce((acc, ok) => answerPlacement(acc, ok, rng), s)

describe('test de niveau', () => {
  it('valide une ligne en deux bonnes réponses, avec une erreur permise', () => {
    expect(answer(start(), true, true)).toMatchObject({ line: 1, over: false })
    expect(answer(start(), true, false, true)).toMatchObject({ line: 1, over: false })
    expect(answer(start(), false, false)).toMatchObject({ line: 0, over: true })
  })

  it('demande une saisie, jamais deux fois le même kana d’une ligne', () => {
    let s = start()
    const first = placementQuestion(s, rng)!
    expect(first).toMatchObject({ kind: 'input', stage: 4 })
    s = answer(s, false)
    expect(placementQuestion(s, rng)!.kanaIds).not.toEqual(first.kanaIds)
    expect(placementQuestion(answer(s, false), rng)).toBeNull()
  })

  it('va au bout du parcours si tout est juste, avec le nombre de questions annoncé', () => {
    let s = start()
    const planned = remainingQuestions(s)
    let asked = 0
    while (!s.over) {
      s = answer(s, true)
      asked++
    }
    expect(asked).toBe(planned)
    expect(s.line).toBe(pathGroups('hiragana').length)
  })

  it('ouvre les lignes validées et la suivante, et les tient pour acquises', () => {
    const path = pathGroups('hiragana')
    const known = knownKana([{ profileId: 1, script: 'hiragana', unlockedGroups: 4, placedGroups: 3, placedAt: 1000 }])
    const progress = buildProgress([], known)
    expect(path.slice(0, 3).every((g) => g.kanaIds.every((id) => isAcquired(progress, id, [1])))).toBe(true)
    expect(unlockedGroupCount(path, progress, [1], 1)).toBe(4)
    // Un second test reprend après les lignes validées.
    expect(startPlacement('hiragana', progress, [1], rng).line).toBe(3)
  })

  it('une erreur après le test remet le kana en jeu, une ancienne erreur ne compte plus', () => {
    const known = [{ kanaId: 'h-a', at: 1000 }]
    const miss = (answeredAt: number) => ({ kanaId: 'h-a', stage: 1 as const, correct: false, responseMs: 1000, answeredAt, revealed: false })
    expect(isAcquired(buildProgress([miss(500)], known), 'h-a', [1])).toBe(true)
    expect(isAcquired(buildProgress([miss(1500)], known), 'h-a', [1])).toBe(false)
    expect(buildProgress([miss(500), miss(1500)], known).get(cardKey('h-a', 1))!.answers).toBe(2)
  })

  it('résume le résultat', () => {
    const text = (s: PlacementState) => {
      const { headline, detail } = placementResult(s)
      return [...headline, ...detail].map((x) => (typeof x === 'string' ? x : x.text)).join('')
    }
    expect(text(answer(start(), true, true, false, false))).toContain('1 ligne validée.')
    expect(text(answer(start(), false, false))).toContain('commence à la ligne あ')
  })
})
