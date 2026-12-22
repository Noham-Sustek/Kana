import { describe, expect, it } from 'vitest'
import { spokenText } from '@/features/quiz/spoken'

describe('spokenText', () => {
  it('prononce les particules isolées, pas les kana d’un mot', () => {
    expect(spokenText('わたし は がっこう へ いく')).toBe('わたし わ がっこう え いく')
    expect(spokenText('ワタシ ハ ハナ ヲ ミル')).toBe('ワタシ ワ ハナ ヲ ミル')
    expect(spokenText('は')).toBe('は')
    expect(spokenText('はな')).toBe('はな')
  })
})
