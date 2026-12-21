/** Branche suivie par défaut pour les mises à jour de l'application Android. */
export const DEFAULT_BRANCH = 'main'

/** Build installé (BuildConfig de l'APK) ; `build` vaut 0 pour un APK construit en local. */
export interface BuildInfo {
  branch: string
  build: number
  commit: string
}

/** `version.json` publié à côté de l'APK (workflow android.yml). */
export interface UpdateManifest extends BuildInfo {
  sha256: string
  size: number
}

export type UpdateStatus =
  /** Même branche, rien de plus récent. */
  | 'current'
  /** Même branche, build plus récent. */
  | 'newer'
  /** Autre branche que celle installée : toujours proposée, même si elle est plus ancienne. */
  | 'switch'

/** Release d'une branche : `android` pour main, `android-<branche>` sinon. Même règle que dans android.yml. */
export function releaseTag(branch: string): string {
  return branch === DEFAULT_BRANCH ? 'android' : `android-${branch.replace(/[^A-Za-z0-9._-]/g, '-')}`
}

export function versionName(build: number): string {
  return `1.0.${build}`
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Lit `version.json` ; `null` s'il est illisible ou décrit une autre branche. */
export function parseManifest(text: string, branch: string): UpdateManifest | null {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(data) || data.branch !== branch) return null
  const { build, commit, sha256, size } = data
  if (typeof build !== 'number' || !Number.isInteger(build) || typeof commit !== 'string') return null
  if (typeof sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sha256)) return null
  if (typeof size !== 'number' || size <= 0) return null
  return { branch, build, commit, sha256, size }
}

export function updateStatus(installed: BuildInfo, remote: BuildInfo): UpdateStatus {
  if (installed.branch !== remote.branch) return 'switch'
  return remote.build > installed.build ? 'newer' : 'current'
}

/** Branches qui ont un APK, d'après la liste des releases de l'API GitHub (la branche est le nom
 *  de la release après « · ») ; main d'abord. */
export function branchesOf(text: string): string[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return [DEFAULT_BRANCH]
  }
  const names = (Array.isArray(data) ? data : []).flatMap((release: unknown) => {
    if (!isRecord(release) || typeof release.tag_name !== 'string' || typeof release.name !== 'string') return []
    const branch = release.name.split(' · ')[1]
    return branch && branch !== DEFAULT_BRANCH && releaseTag(branch) === release.tag_name ? [branch] : []
  })
  return [DEFAULT_BRANCH, ...names.sort()]
}
