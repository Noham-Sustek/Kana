import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { branchesOf, parseManifest, releaseTag, type BuildInfo, type UpdateManifest } from '@/features/update/update'

interface KanaUpdaterPlugin {
  info(): Promise<BuildInfo>
  /** `version.json` de la release `tag`. */
  manifest(options: { tag: string }): Promise<{ text: string }>
  /** Liste des releases du dépôt (API GitHub). */
  releases(): Promise<{ text: string }>
  /** Télécharge l'APK de la release, vérifie son empreinte, puis ouvre l'installateur d'Android. */
  install(options: { tag: string; sha256: string; size: number }): Promise<void>
  addListener(event: 'progress', listener: (e: { value: number }) => void): Promise<PluginListenerHandle>
}

/** Plugin natif (KanaUpdaterPlugin.java) : seul endroit de l'application qui va sur le réseau,
 *  et seulement au toucher d'un bouton. */
const KanaUpdater = registerPlugin<KanaUpdaterPlugin>('KanaUpdater')

export const installedBuild = (): Promise<BuildInfo> => KanaUpdater.info()

export async function fetchUpdate(branch: string): Promise<UpdateManifest> {
  const { text } = await KanaUpdater.manifest({ tag: releaseTag(branch) })
  const manifest = parseManifest(text, branch)
  if (!manifest) throw new Error('version.json illisible')
  return manifest
}

export async function fetchBranches(): Promise<string[]> {
  return branchesOf((await KanaUpdater.releases()).text)
}

export async function installUpdate(update: UpdateManifest, onProgress: (value: number) => void): Promise<void> {
  const listener = await KanaUpdater.addListener('progress', (e) => onProgress(e.value))
  try {
    await KanaUpdater.install({ tag: releaseTag(update.branch), sha256: update.sha256, size: update.size })
  } finally {
    void listener.remove()
  }
}
