import { describe, expect, it } from 'vitest'
import { branchesOf, parseManifest, releaseTag, updateStatus } from '@/features/update/update'

const manifest = { branch: 'main', build: 240, commit: 'abc1234', sha256: 'a'.repeat(64), size: 5_000_000 }

describe('releaseTag', () => {
  it('main garde le lien historique, les autres branches ont le leur', () => {
    expect(releaseTag('main')).toBe('android')
    expect(releaseTag('ui-reload')).toBe('android-ui-reload')
    expect(releaseTag('claude/essai n°1')).toBe('android-claude-essai-n-1')
  })
})

describe('parseManifest', () => {
  it('accepte un manifeste complet de la branche demandée', () => {
    expect(parseManifest(JSON.stringify(manifest), 'main')).toEqual(manifest)
  })
  it('refuse une autre branche, un champ manquant ou un texte illisible', () => {
    expect(parseManifest(JSON.stringify(manifest), 'ui-reload')).toBeNull()
    expect(parseManifest(JSON.stringify({ ...manifest, sha256: 'x' }), 'main')).toBeNull()
    expect(parseManifest(JSON.stringify({ ...manifest, build: '240' }), 'main')).toBeNull()
    expect(parseManifest('<html>', 'main')).toBeNull()
  })
})

describe('updateStatus', () => {
  it('compare les builds d’une même branche', () => {
    expect(updateStatus({ ...manifest, build: 230 }, manifest)).toBe('newer')
    expect(updateStatus(manifest, manifest)).toBe('current')
    expect(updateStatus({ ...manifest, build: 250 }, manifest)).toBe('current')
  })
  it('propose toujours une autre branche, même plus ancienne', () => {
    expect(updateStatus({ ...manifest, branch: 'ui-reload', build: 900 }, manifest)).toBe('switch')
  })
})

describe('branchesOf', () => {
  it('liste les branches publiées, main d’abord', () => {
    const releases = [
      { tag_name: 'android-ui-reload', name: 'Kana 1.0.250 · ui-reload' },
      { tag_name: 'android-claude-essai', name: 'Kana 1.0.260 · claude/essai' },
      { tag_name: 'android', name: 'Kana 1.0.240 · main' },
      { tag_name: 'v1', name: 'Autre chose' },
    ]
    expect(branchesOf(JSON.stringify(releases))).toEqual(['main', 'claude/essai', 'ui-reload'])
    expect(branchesOf('oups')).toEqual(['main'])
  })
})
