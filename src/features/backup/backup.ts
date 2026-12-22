import type { AnswerRecord, AutoState, CustomGroup, Profile, WritingResult } from '@/db/db'
import { migrateStage } from '@/features/quiz/stages'
import type { StageId } from '@/features/quiz/types'

// Sauvegarde complète de la progression (tous profils) au format JSON.
// Toute évolution incompatible du format = BACKUP_VERSION + 1, avec conversion
// des anciennes versions dans parseBackup.

export const BACKUP_FORMAT = 'kana-backup'
export const BACKUP_VERSION = 4

/** Préférences d'interface (localStorage) incluses dans la sauvegarde. */
export const PREFERENCE_KEYS = [
  'kana-settings',
  'kana-quiz-settings',
  'kana-writing-settings',
  'kana-chrono-settings',
  'kana-profile',
] as const

export interface Backup {
  format: typeof BACKUP_FORMAT
  version: typeof BACKUP_VERSION
  exportedAt: number
  profiles: Profile[]
  answers: AnswerRecord[]
  customGroups: CustomGroup[]
  autoStates: AutoState[]
  /** Exercice d'écriture (v4 ; vide pour une sauvegarde plus ancienne). */
  writingResults: WritingResult[]
  /** Valeurs brutes du localStorage, par clé de PREFERENCE_KEYS. */
  preferences: Record<string, string>
}

export class BackupError extends Error {}

type Rec = Record<string, unknown>

const isRecord = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const isInt = (v: unknown): v is number => Number.isInteger(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const isStage = (v: unknown): v is StageId => isInt(v) && v >= 1 && v <= 9

function list<T>(data: Rec, key: string, label: string, check: (r: Rec) => boolean): T[] {
  const value = data[key]
  if (!Array.isArray(value)) throw new BackupError(`Sauvegarde incomplète : « ${label} » manquant.`)
  const index = value.findIndex((r) => !isRecord(r) || !check(r))
  if (index >= 0) throw new BackupError(`Sauvegarde corrompue : ${label}, élément ${index + 1} invalide.`)
  return value as T[]
}

const isProfile = (r: Rec) => isInt(r.id) && isStr(r.name) && isNum(r.createdAt)

const isAnswer = (r: Rec) =>
  isInt(r.id) &&
  isInt(r.profileId) &&
  isStr(r.kanaId) &&
  isStage(r.stage) &&
  isBool(r.correct) &&
  isNum(r.responseMs) &&
  isNum(r.answeredAt) &&
  isBool(r.revealed) &&
  (r.wordId === undefined || isStr(r.wordId)) &&
  (r.confusedWith === undefined || isStr(r.confusedWith))

const isCustomGroup = (r: Rec) =>
  isInt(r.id) && isInt(r.profileId) && isStr(r.name) && Array.isArray(r.kanaIds) && r.kanaIds.every(isStr) && isNum(r.createdAt)

const isAutoState = (r: Rec) =>
  isInt(r.profileId) && (r.script === 'hiragana' || r.script === 'katakana' || r.script === 'mixed') &&
  isInt(r.unlockedGroups) &&
  (r.placedGroups === undefined || isInt(r.placedGroups)) &&
  (r.placedAt === undefined || isNum(r.placedAt))

const isWritingResult = (r: Rec) =>
  isInt(r.id) &&
  isInt(r.profileId) &&
  isStr(r.kanaId) &&
  (r.level === 2 || r.level === 3) &&
  isBool(r.success) &&
  isInt(r.mistakes) &&
  isBool(r.hinted) &&
  isBool(r.revealed) &&
  isNum(r.at)

/** Vérifie et normalise une sauvegarde lue depuis un fichier. */
export function parseBackup(input: unknown): Backup {
  if (!isRecord(input) || input.format !== BACKUP_FORMAT) {
    throw new BackupError('Ce fichier n’est pas une sauvegarde Kana.')
  }
  let data: Rec = input
  if (!isInt(data.version) || data.version > BACKUP_VERSION) {
    throw new BackupError('Sauvegarde créée par une version plus récente de Kana : mettez l’application à jour.')
  }

  // v1, v2 : ancienne numérotation des stages ; les réponses du stage audio sont abandonnées.
  const version = data.version
  if (version < 3 && Array.isArray(data.answers)) {
    data = {
      ...data,
      answers: data.answers.flatMap((a: unknown) => {
        if (!isRecord(a) || !isInt(a.stage)) return [a]
        const stage = migrateStage(a.stage, version)
        return stage === null ? [] : [{ ...a, stage }]
      }),
    }
  }

  // Avant v4 : pas encore de résultats d'écriture.
  if (version < 4) data = { ...data, writingResults: [] }

  const profiles = list<Profile>(data, 'profiles', 'profils', isProfile)
  if (profiles.length === 0) throw new BackupError('Sauvegarde corrompue : aucun profil.')
  const profileIds = new Set(profiles.map((p) => p.id))
  const owned = (r: Rec) => profileIds.has(r.profileId as number)

  const preferences: Record<string, string> = {}
  if (isRecord(data.preferences)) {
    for (const key of PREFERENCE_KEYS) {
      const value = data.preferences[key]
      if (isStr(value)) preferences[key] = value
    }
  }

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: isNum(data.exportedAt) ? data.exportedAt : 0,
    profiles,
    answers: list<AnswerRecord>(data, 'answers', 'réponses', (r) => isAnswer(r) && owned(r)),
    customGroups: list<CustomGroup>(data, 'customGroups', 'listes', (r) => isCustomGroup(r) && owned(r)),
    autoStates: list<AutoState>(data, 'autoStates', 'mode auto', (r) => isAutoState(r) && owned(r)),
    writingResults: list<WritingResult>(data, 'writingResults', 'écriture', (r) => isWritingResult(r) && owned(r)),
    preferences,
  }
}

/** Profil à activer après import : celui des préférences sauvegardées s'il existe, sinon le premier. */
export function profileToActivate(backup: Backup): number {
  try {
    const raw = backup.preferences['kana-profile']
    const id: unknown = raw ? JSON.parse(raw)?.state?.profileId : undefined
    if (backup.profiles.some((p) => p.id === id)) return id as number
  } catch {
    // Préférence illisible : on se rabat sur le premier profil.
  }
  return backup.profiles[0]!.id
}

/** Nom de fichier proposé à l'export. */
export function backupFileName(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `kana-sauvegarde-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`
}

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** « 10 octobre », avec l'année si elle diffère de celle de `now`. */
export function longDate(at: number, now: number): string {
  const d = new Date(at)
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`
  return `${d.getDate() === 1 ? '1er' : d.getDate()} ${MONTHS[d.getMonth()]}${year}`
}

/** Jours calendaires (locaux) écoulés entre deux instants. */
function daysBetween(from: number, to: number): number {
  const a = new Date(from)
  const b = new Date(to)
  const start = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime()
  const end = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime()
  return Math.round((end - start) / 86_400_000)
}

/** « Dernier export : 10 octobre, il y a 34 jours. » */
export function lastExportLine(at: number | null, now: number): string {
  if (at === null) return 'Aucun export pour l’instant.'
  const days = daysBetween(at, now)
  const ago = days <= 0 ? 'aujourd’hui' : days === 1 ? 'hier' : `il y a ${days} jours`
  return days <= 1 ? `Dernier export : ${ago}.` : `Dernier export : ${longDate(at, now)}, ${ago}.`
}

/** Conséquence d'un import, pour la confirmation. */
export function importWarning(backup: Backup, now: number): string {
  const n = backup.profiles.length
  return `Le fichier du ${longDate(backup.exportedAt, now)} contient ${n} profil${n > 1 ? 's' : ''} et ${backup.answers.length} réponse${backup.answers.length > 1 ? 's' : ''}. L’import efface tout ce qui se trouve sur cet appareil.`
}
