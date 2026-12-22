import { describe, expect, it } from 'vitest'
import { isDrawable } from '@/data/strokes'
import { WORD_THEMES, wordsOfThemes } from '@/data/wordThemes'
import { tokenize } from '@/features/quiz/reading'

describe('mots par thème', () => {
  it.each(WORD_THEMES)('%s : lisibles, dessinables, sans doublon', (theme) => {
    const words = wordsOfThemes([theme])
    expect(words.length).toBeGreaterThanOrEqual(25)
    expect(words.filter((w) => !tokenize(w.kana) || !isDrawable(w.kana)).map((w) => w.kana)).toEqual([])
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length)
    expect(words.every((w) => w.meaning.length > 0)).toBe(true)
  })
})
