import { getKana, groupGlyph, pathGroups, type KanaGroup, type PathScript } from '@/data/kana'
import type { AutoState } from '@/db/db'
import type { KnownKana, Progress } from '@/engine/scheduler'
import { isAcquired } from '@/engine/scheduler'
import { kanaQuestion } from '@/features/quiz/questions'
import { shuffle, type Rng } from '@/features/quiz/random'
import type { Question, StageId } from '@/features/quiz/types'
import { jp, t, type Line } from '@/lib/segments'

// Test de niveau : les lignes du parcours, dans l'ordre, jusqu'à la première qui résiste. Deux kana par
// ligne à taper sans aide ; une erreur donne droit à un troisième. Pur : la session vit dans le store.

const PER_LINE = 2
const MAX_WRONG = 1

export interface PlacementState {
  script: PathScript
  path: KanaGroup[]
  /** Ligne testée ; toutes celles d'avant sont validées. */
  line: number
  /** Kana de la ligne pas encore demandés, mélangés. */
  queue: string[]
  /** Bonnes réponses qu'il reste à donner sur cette ligne. */
  needed: number
  wrong: number
  /** Le test s'est arrêté : ligne ratée, ou parcours entier validé. */
  over: boolean
}

function openLine(state: PlacementState, line: number, rng: Rng): PlacementState {
  const group = state.path[line]
  if (!group) return { ...state, line, over: true }
  return { ...state, line, queue: shuffle(group.kanaIds, rng), needed: Math.min(PER_LINE, group.kanaIds.length), wrong: 0 }
}

/** Commence à la première ligne qui n'est pas déjà entièrement acquise. */
export function startPlacement(script: PathScript, progress: Progress, stages: readonly StageId[], rng: Rng): PlacementState {
  const path = pathGroups(script)
  const first = path.findIndex((g) => !g.kanaIds.every((id) => isAcquired(progress, id, stages)))
  return openLine({ script, path, line: 0, queue: [], needed: 0, wrong: 0, over: false }, first === -1 ? path.length : first, rng)
}

export function placementQuestion(state: PlacementState, rng: Rng): Question | null {
  const id = state.over ? undefined : state.queue[0]
  return id ? kanaQuestion(4, getKana(id)!, [], rng) : null
}

export function answerPlacement(state: PlacementState, correct: boolean, rng: Rng): PlacementState {
  if (state.over) return state
  const next = {
    ...state,
    queue: state.queue.slice(1),
    needed: state.needed - (correct ? 1 : 0),
    wrong: state.wrong + (correct ? 0 : 1),
  }
  if (next.needed === 0) return openLine(next, state.line + 1, rng)
  return next.wrong > MAX_WRONG || next.queue.length === 0 ? { ...next, over: true } : next
}

/** Questions encore à prévoir si tout est juste (segments de progression). */
export function remainingQuestions(state: PlacementState): number {
  if (state.over) return 0
  return state.needed + state.path.slice(state.line + 1).reduce((n, g) => n + Math.min(PER_LINE, g.kanaIds.length), 0)
}

/** Kana validés par les tests de niveau d'un profil, avec leur date : le planificateur les tient pour acquis. */
export function knownKana(states: readonly AutoState[]): KnownKana[] {
  return states.flatMap(({ script, placedGroups, placedAt }) =>
    placedGroups && placedAt
      ? pathGroups(script)
          .slice(0, placedGroups)
          .flatMap((g) => g.kanaIds.map((kanaId) => ({ kanaId, at: placedAt })))
      : [],
  )
}

/** Résultat du test, pour le récapitulatif. */
export function placementResult(state: PlacementState): { headline: Line; detail: Line } {
  const stop = state.path[state.line]
  const n = state.line
  const headline = n === 0 ? [t('Pas encore de ligne validée.')] : [t(`${n} ligne${n > 1 ? 's' : ''} validée${n > 1 ? 's' : ''}.`)]
  const detail = stop
    ? [t('La session du jour '), t(n === 0 ? 'commence à la ligne ' : 'reprend à la ligne '), jp(groupGlyph(stop)), t('.')]
    : [t('Tout le parcours est ouvert : la session du jour entretient vos kana.')]
  return { headline, detail }
}
