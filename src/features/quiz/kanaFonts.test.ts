import { describe, expect, it } from 'vitest'
import { KANA_FONTS, kanaFontFor } from '@/features/quiz/kanaFonts'

describe('kanaFontFor', () => {
  it('fait passer toutes les polices avant d’en répéter une', () => {
    for (const seed of [0, 5, 1_766_000_000_123]) {
      const round = KANA_FONTS.map((_, i) => kanaFontFor(seed, i))
      expect(new Set(round).size).toBe(KANA_FONTS.length)
      expect(kanaFontFor(seed, KANA_FONTS.length)).toBe(round[0])
    }
  })
})
