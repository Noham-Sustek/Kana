import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PathScript, Script } from '@/data/kana'
import type { WordTheme } from '@/data/wordThemes'
import { DEFAULT_SENTENCE_SOURCES, type SentenceFilter, type SentenceSource } from '@/features/quiz/questions'
import { migrateStage } from '@/features/quiz/stages'
import type { DrawingCheck, StageId } from '@/features/quiz/types'

export const QUESTION_COUNTS = [10, 20, 50] as const
export const TIMER_OPTIONS = [0, 5, 10, 20] as const

/** Sélecteur de kana de la session libre : une écriture, ou les listes personnelles. */
export type PickerTab = Script | 'lists'

interface QuizSettingsState {
  /** Écriture du parcours (Session du jour : chaque écriture a sa propre progression). */
  autoScript: PathScript
  /** Session libre : exercice choisi. */
  stage: StageId
  /** Écriture des phrases des stages 8 et 9 (session libre). */
  sentenceFilter: SentenceFilter
  /** Sources des phrases des stages 8 et 9 (session libre) ; au moins une. */
  sentenceSources: SentenceSource[]
  /** Thèmes de mots des stages 6 et 7 (session libre) ; vide = tous les mots qui s'écrivent avec les kana cochés. */
  wordThemes: WordTheme[]
  /** Groupes prédéfinis cochés (ids de KANA_GROUPS). */
  groupIds: string[]
  /** Listes personnalisées cochées (ids Dexie). */
  customGroupIds: number[]
  questionCount: number
  retry: boolean
  timerSeconds: number
  /** Validation des dessins (stages 5 et 7) : automatique ou par l'utilisateur. */
  drawingCheck: DrawingCheck
  /** Onglet du sélecteur de kana de la session libre. */
  pickerScript: PickerTab

  setAutoScript: (script: PathScript) => void
  setStage: (stage: StageId) => void
  setSentenceFilter: (filter: SentenceFilter) => void
  setSentenceSources: (sources: SentenceSource[]) => void
  setWordThemes: (themes: WordTheme[]) => void
  setGroupsSelected: (ids: string[], selected: boolean) => void
  toggleCustomGroup: (id: number) => void
  setQuestionCount: (n: number) => void
  setRetry: (retry: boolean) => void
  setTimerSeconds: (s: number) => void
  setDrawingCheck: (check: DrawingCheck) => void
  setPickerScript: (tab: PickerTab) => void
}

export const useQuizSettingsStore = create<QuizSettingsState>()(
  persist(
    (set) => ({
      autoScript: 'hiragana',
      stage: 1,
      sentenceFilter: 'all',
      sentenceSources: [...DEFAULT_SENTENCE_SOURCES],
      wordThemes: [],
      groupIds: ['hiragana-a'],
      customGroupIds: [],
      questionCount: 20,
      retry: true,
      timerSeconds: 0,
      drawingCheck: 'auto',
      pickerScript: 'hiragana',

      setAutoScript: (autoScript) => set({ autoScript }),
      setStage: (stage) => set({ stage }),
      setSentenceFilter: (sentenceFilter) => set({ sentenceFilter }),
      setSentenceSources: (sentenceSources) => set({ sentenceSources }),
      setWordThemes: (wordThemes) => set({ wordThemes }),
      setGroupsSelected: (ids, selected) =>
        set((s) => ({
          groupIds: selected ? [...new Set([...s.groupIds, ...ids])] : s.groupIds.filter((id) => !ids.includes(id)),
        })),
      toggleCustomGroup: (id) =>
        set((s) => ({
          customGroupIds: s.customGroupIds.includes(id)
            ? s.customGroupIds.filter((c) => c !== id)
            : [...s.customGroupIds, id],
        })),
      setQuestionCount: (questionCount) => set({ questionCount }),
      setRetry: (retry) => set({ retry }),
      setTimerSeconds: (timerSeconds) => set({ timerSeconds }),
      setDrawingCheck: (drawingCheck) => set({ drawingCheck }),
      setPickerScript: (pickerScript) => set({ pickerScript }),
    }),
    {
      name: 'kana-quiz-settings',
      version: 5,
      migrate: (persisted, version) => {
        const state = persisted as {
          stage?: number
          sentenceFilter?: string
          sentenceSources?: SentenceSource[]
          animeSentences?: boolean
          mode?: unknown
          autoSource?: unknown
        }
        if (state.stage && version < 3) state.stage = migrateStage(state.stage, version) ?? 1
        // v4 : Dragon Ball n'est plus un filtre exclusif mais un ajout (`animeSentences`) ; plus de mode auto / manuel.
        if (state.sentenceFilter === 'dragonball') state.sentenceFilter = 'all'
        // v5 : chaque source se choisit, Dragon Ball peut donc être seul.
        if (version < 5) state.sentenceSources = [...DEFAULT_SENTENCE_SOURCES, ...(state.animeSentences ? (['anime'] as const) : [])]
        delete state.animeSentences
        delete state.mode
        delete state.autoSource
        return state as QuizSettingsState
      },
    },
  ),
)
