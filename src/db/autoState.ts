import { pathGroups, type PathScript, type Script } from '@/data/kana'
import { db, type AnswerRecord } from '@/db/db'
import type { KnownKana } from '@/engine/scheduler'
import { knownKana } from '@/features/quiz/placement'

const SCRIPT_PREFIX: Record<Script, string> = { hiragana: 'h-', katakana: 'k-' }

/** Historique des réponses d'un profil pour un parcours (tous modes confondus ; mixte : toutes). */
export function loadAnswersForScript(profileId: number, script: PathScript): Promise<AnswerRecord[]> {
  const prefix = script === 'mixed' ? '' : SCRIPT_PREFIX[script]
  return db.answers.where('[profileId+kanaId]').between([profileId, prefix], [profileId, prefix + '￿']).toArray()
}

export async function loadUnlockedGroups(profileId: number, script: PathScript): Promise<number> {
  return (await db.autoStates.get([profileId, script]))?.unlockedGroups ?? 1
}

export async function saveUnlockedGroups(profileId: number, script: PathScript, unlockedGroups: number): Promise<void> {
  await db.transaction('rw', db.autoStates, async () => {
    // Le résultat du test de niveau est dans la même ligne : le garder.
    const stored = await db.autoStates.get([profileId, script])
    await db.autoStates.put({ ...stored, profileId, script, unlockedGroups })
  })
}

/** Test de niveau : `placedGroups` premières lignes validées, la suivante s'ouvre. Ne retire jamais rien. */
export async function savePlacement(profileId: number, script: PathScript, placedGroups: number, placedAt: number): Promise<void> {
  await db.transaction('rw', db.autoStates, async () => {
    const stored = await db.autoStates.get([profileId, script])
    if (placedGroups <= (stored?.placedGroups ?? 0)) return
    await db.autoStates.put({
      profileId,
      script,
      unlockedGroups: Math.max(stored?.unlockedGroups ?? 1, Math.min(placedGroups + 1, pathGroups(script).length)),
      placedGroups,
      placedAt,
    })
  })
}

/** Kana validés par un test de niveau, tous parcours confondus (un kana su l'est partout). */
export async function loadKnownKana(profileId: number): Promise<KnownKana[]> {
  return knownKana(await db.autoStates.where('[profileId+script]').between([profileId, ''], [profileId, '￿']).toArray())
}
