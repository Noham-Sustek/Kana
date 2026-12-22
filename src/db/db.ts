import { Dexie, type EntityTable, type Table } from 'dexie'
import type { PathScript, Script } from '@/data/kana'
import type { StageId } from '@/features/quiz/types'
import { renumberStageV1, renumberStageV2 } from '@/features/quiz/stages'

/** Une réponse à une question de quiz (premier essai uniquement). */
export interface AnswerRecord {
  id: number
  profileId: number
  kanaId: string
  stage: StageId
  correct: boolean
  /** Temps entre l'affichage de la question et la réponse, en ms. */
  responseMs: number
  /** Horodatage (ms epoch). */
  answeredAt: number
  /** Réponse affichée via « Afficher la réponse » ou chrono écoulé. */
  revealed: boolean
  /** Stage 6 : mot dont ce kana faisait partie (une ligne par kana distinct du mot). */
  wordId?: string
  /** Réponse fausse : kana donné à la place (duels de faux jumeaux). Champ non indexé, sans nouvelle version. */
  confusedWith?: string
}

/** Liste de kana composée par l'utilisateur. */
export interface CustomGroup {
  id: number
  profileId: number
  name: string
  kanaIds: string[]
  createdAt: number
}

/** Mode auto : nombre de groupes débloqués par profil et par parcours (ne décroît jamais). */
export interface AutoState {
  profileId: number
  script: PathScript
  unlockedGroups: number
  /** Test de niveau : premières lignes du parcours validées, et quand. */
  placedGroups?: number
  placedAt?: number
}

/** Un tracé terminé dans l'exercice d'écriture (niveaux 2 · calque et 3 · de mémoire). */
export interface WritingResult {
  id: number
  profileId: number
  kanaId: string
  level: 2 | 3
  /** Terminé sans afficher le modèle ni (de mémoire) d'indice. */
  success: boolean
  /** Traits refusés avant d'être justes. */
  mistakes: number
  hinted: boolean
  revealed: boolean
  /** Horodatage (ms epoch). */
  at: number
}

/** Profil local : chaque profil a sa propre progression. */
export interface Profile {
  id: number
  name: string
  createdAt: number
}

/** Profil créé à l'installation, et auquel les données d'avant les profils sont rattachées. */
export const DEFAULT_PROFILE_ID = 1
export const DEFAULT_PROFILE_NAME = 'Moi'

// Toute évolution de schéma passe par un nouveau db.version(n) ; ne jamais
// modifier une version existante.
export const db = new Dexie('kana') as Dexie & {
  answers: EntityTable<AnswerRecord, 'id'>
  customGroups: EntityTable<CustomGroup, 'id'>
  autoStates: Table<AutoState, [number, PathScript]>
  profiles: EntityTable<Profile, 'id'>
  writingResults: EntityTable<WritingResult, 'id'>
}

db.version(1).stores({})
db.version(2).stores({
  answers: '++id, kanaId, stage, answeredAt, [kanaId+stage]',
  customGroups: '++id, name',
})
db.version(3).stores({
  autoState: 'script',
})
// v4 : profils. Tout l'existant est rattaché au profil par défaut ; autoState
// change de clé primaire, d'où une nouvelle table (l'ancienne est supprimée en v5).
db.version(4)
  .stores({
    profiles: '++id',
    answers: '++id, kanaId, stage, answeredAt, [kanaId+stage], [profileId+kanaId], [profileId+answeredAt]',
    customGroups: '++id, name, profileId',
    autoStates: '[profileId+script]',
  })
  .upgrade(async (tx) => {
    await tx.table('profiles').add({ id: DEFAULT_PROFILE_ID, name: DEFAULT_PROFILE_NAME, createdAt: Date.now() })
    await tx.table('answers').toCollection().modify({ profileId: DEFAULT_PROFILE_ID })
    await tx.table('customGroups').toCollection().modify({ profileId: DEFAULT_PROFILE_ID })
    const old = await tx.table<{ script: Script; unlockedGroups: number }>('autoState').toArray()
    await tx.table('autoStates').bulkAdd(old.map((s) => ({ ...s, profileId: DEFAULT_PROFILE_ID })))
  })
db.version(5).stores({
  autoState: null,
})
// v6 : stage 5 « Dessiner » inséré et stage 8 « Écrire » ajouté : l'ancien 5
// (Écouter) devient 6, l'ancien 6 (Lire) devient 7.
db.version(6)
  .stores({})
  .upgrade((tx) =>
    tx
      .table('answers')
      .toCollection()
      .modify((a: { stage: number }) => {
        a.stage = renumberStageV1(a.stage)
      }),
  )
// v7 : stage audio (Écouter, 6) supprimé avec ses réponses ; 7, 8, 9 → 6, 7, 8.
db.version(7)
  .stores({})
  .upgrade(async (tx) => {
    const answers = tx.table('answers')
    await answers.where('stage').equals(6).delete()
    await answers.toCollection().modify((a: { stage: number }) => {
      a.stage = renumberStageV2(a.stage) ?? a.stage
    })
  })
// v8 : résultats de l'exercice d'écriture (lentille Écriture de la grille).
db.version(8).stores({
  writingResults: '++id, [profileId+kanaId], [profileId+at]',
})

db.on('populate', (tx) => {
  tx.table('profiles').add({ id: DEFAULT_PROFILE_ID, name: DEFAULT_PROFILE_NAME, createdAt: Date.now() })
})
