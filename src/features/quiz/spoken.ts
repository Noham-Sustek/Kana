import type { Question } from '@/features/quiz/types'
import { getKana } from '@/data/kana'

// Une particule isolée se prononce wa / e, ce que la synthèse vocale ne devine pas sur du texte en kana.
const PARTICLE_SOUNDS: Record<string, string> = { は: 'わ', ハ: 'ワ', へ: 'え', ヘ: 'エ' }

/** Texte à prononcer : une phrase garde ses espaces, qui aident la voix à découper les mots. */
export function spokenText(kana: string): string {
  if (!kana.includes(' ')) return kana
  return kana
    .split(' ')
    .map((word) => PARTICLE_SOUNDS[word] ?? word)
    .join(' ')
}

/** Ce qu'on lit à voix haute une fois la réponse fixée. */
export function spokenAnswer(question: Question): string {
  switch (question.kind) {
    case 'choice':
      return getKana(question.answerId)!.char
    case 'draw':
      return question.target
    case 'input':
    case 'compose':
      return spokenText(question.reading)
  }
}
