import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import type { KanaGroup, PathScript } from '@/data/kana'
import { loadProfileAnswers } from '@/db/answers'
import { buildProgress } from '@/engine/scheduler'
import { useHome } from '@/features/home/useHome'
import { reviewSelection, type ReviewSelection } from '@/features/learn/learn'
import { loadKnownKana } from '@/db/autoState'
import { duelPlan, type DuelPlan } from '@/features/quiz/duels'
import { AUTO_STAGES } from '@/features/quiz/auto'
import { useProfileStore } from '@/stores/profileStore'

export interface LearnHub {
  review: ReviewSelection
  /** Paires de faux jumeaux de la prochaine session de duels. */
  duels: DuelPlan
  /** Ligne en cours du parcours (écriture enchaînée), s'il en reste une. */
  focus: KanaGroup | undefined
}

/** Données des cartes de S'entraîner pour le profil actif ; `undefined` pendant le chargement. */
export function useLearnHub(script: PathScript): LearnHub | undefined {
  const profileId = useProfileStore((s) => s.profileId)
  const home = useHome(script, AUTO_STAGES)
  const data = useLiveQuery(
    async () => ({ answers: await loadProfileAnswers(profileId), known: await loadKnownKana(profileId) }),
    [profileId],
  )
  const review = useMemo(
    () => (data ? reviewSelection(buildProgress(data.answers, data.known), AUTO_STAGES, Date.now()) : undefined),
    [data],
  )
  const duels = useMemo(() => (data ? duelPlan(data.answers, script === 'katakana' ? 'katakana' : 'hiragana') : undefined), [data, script])
  if (!home || !review || !duels) return undefined
  return { review, duels, focus: home.path.focus }
}
