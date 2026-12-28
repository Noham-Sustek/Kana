import { describe, expect, it } from 'vitest'
import { WORD_THEMES } from '@/data/wordThemes'
import type { Word } from '@/data/words'
import { ENTRIES, browseWords, entryKey, examplesOf, foldRomaji, searchWords } from './dictionary'

const w = (kana: string, meaning: string, kanji?: string): Word => ({ id: kana, kana, meaning, kanji })
const kana = (words: Word[]) => words.map((x) => x.kana)

const WORDS = [
  w('しろい', 'blanc', '白い'),
  w('とし', 'année, an', '年'),
  w('とうきょう', 'Tokyo', '東京'),
  w('がっこう', 'école', '学校'),
  w('しょうがっこう', 'école primaire', '小学校'),
  w('コーヒー', 'café'),
  w('しんぶん', 'journal', '新聞'),
  w('マッチ', 'allumette'),
  w('いもうと', 'petite sœur', '妹'),
]

describe('foldRomaji', () => {
  it('ramène les variantes à une même forme', () => {
    for (const forms of [
      ['tōkyō', 'toukyou', 'tokyo', 'Tookyoo'],
      ['shinbun', 'shimbun', 'sinbun'],
      ['macchi', 'matchi', 'matti'],
      ['jūsu', 'juusu', 'zyusu', 'jyusu'],
      ['kōhī', 'koohii', 'kohi'],
    ])
      expect(new Set(forms.map(foldRomaji)).size, forms.join()).toBe(1)
  })
})

describe('searchWords', () => {
  it('cherche en français, sans accents, au début des mots', () => {
    expect(kana(searchWords(WORDS, 'ecole'))).toEqual(['がっこう', 'しょうがっこう'])
    expect(kana(searchWords(WORDS, 'an'))).toEqual(['とし'])
    expect(searchWords([w('おと', 'son(s), bruit')], 's')).toHaveLength(1)
    expect(searchWords([w('かぎり', 'limite(s)')], 's')).toEqual([])
    expect(kana(searchWords(WORDS, 'soeur'))).toEqual(['いもうと'])
    expect(kana(searchWords(WORDS, 'Sœur'))).toEqual(['いもうと'])
  })
  it('cherche en romaji, quelle que soit la façon de l’écrire', () => {
    for (const q of ['tokyo', 'tōkyō', 'toukyou', 'tok']) expect(kana(searchWords(WORDS, q))[0], q).toBe('とうきょう')
    for (const q of ['shimbun', 'shi', 'sh', 'sinbun']) expect(kana(searchWords(WORDS, q)), q).toContain('しんぶん')
    expect(kana(searchWords(WORDS, 'gakkou'))).toEqual(['がっこう', 'しょうがっこう'])
  })
  it('cherche en kana (hiragana ou katakana) et en kanji', () => {
    expect(kana(searchWords(WORDS, 'こーひー'))).toEqual(['コーヒー'])
    expect(kana(searchWords(WORDS, '学校'))).toEqual(['がっこう', 'しょうがっこう'])
    expect(kana(searchWords(WORDS, 'シロ'))).toEqual(['しろい'])
  })
  it('ne renvoie rien sans recherche ou sans correspondance', () => {
    for (const q of ['', '  ', '?!', '-', 'xyzxyz']) expect(searchWords(WORDS, q), q).toEqual([])
  })
})

describe('entrées', () => {
  it('sont uniques et ont toutes une lecture', () => {
    expect(new Set(ENTRIES.map(entryKey)).size).toBe(ENTRIES.length)
    for (const e of ENTRIES) expect(kana(searchWords([e], e.kana))).toEqual([e.kana])
  })
  it('ne répètent pas un mot de thème déjà connu', () => {
    expect(ENTRIES.filter((e) => e.kana === 'はし')).toHaveLength(1)
  })
  it('se parcourent dans l’ordre des kana, par thème aussi', () => {
    expect(browseWords(null)).toHaveLength(ENTRIES.length)
    expect(browseWords(null)[0]!.kana).toMatch(/^[あア]/)
    for (const t of WORD_THEMES) {
      const keys = browseWords(t).map(entryKey)
      expect(new Set(keys).size, t).toBe(keys.length)
    }
  })
})

describe('examplesOf', () => {
  it('donne des phrases où le mot a ce sens', () => {
    const neko = ENTRIES.find((e) => e.kana === 'ねこ')!
    const found = examplesOf(neko, 2)
    expect(found.length).toBeGreaterThan(0)
    expect(examplesOf({ ...neko, meaning: 'locomotive' }, 2)).toEqual([])
  })
})
