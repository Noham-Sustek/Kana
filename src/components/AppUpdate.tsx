import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/Button'
import { Icon } from '@/components/Icon'
import { ProgressBar } from '@/components/ProgressBar'
import { Sheet } from '@/components/Sheet'
import { DEFAULT_BRANCH, updateStatus, versionName, type BuildInfo, type UpdateManifest } from '@/features/update/update'
import { fetchBranches, fetchUpdate, installUpdate, installedBuild } from '@/lib/appUpdater'
import { useSettingsStore } from '@/stores/settingsStore'

type State =
  | { step: 'idle' }
  | { step: 'checking' }
  | { step: 'ready'; update: UpdateManifest }
  | { step: 'downloading'; update: UpdateManifest; value: number }
  | { step: 'error'; message: string }

const CHECK_ERROR = 'Impossible de lire la dernière version. Vérifiez la connexion, puis réessayez.'
const INSTALL_ERROR = 'Le téléchargement a échoué. Vérifiez la connexion, puis réessayez.'

/** Mise à jour de l'application Android depuis les releases GitHub (jamais affiché sur le web,
 *  où le service worker s'en charge). Aucun accès au réseau sans toucher un bouton. */
export function AppUpdate() {
  const branch = useSettingsStore((s) => s.updateBranch)
  const setBranch = useSettingsStore((s) => s.setUpdateBranch)
  const [installed, setInstalled] = useState<BuildInfo | null>(null)
  const [state, setState] = useState<State>({ step: 'idle' })
  const [picking, setPicking] = useState(false)
  // Une réponse arrivée après un changement de branche ne doit pas s'afficher.
  const request = useRef(0)

  useEffect(() => {
    installedBuild().then(setInstalled, () => {})
  }, [])

  const check = async (target: string) => {
    const id = ++request.current
    setState({ step: 'checking' })
    try {
      const update = await fetchUpdate(target)
      if (id === request.current) setState({ step: 'ready', update })
    } catch {
      if (id === request.current) setState({ step: 'error', message: CHECK_ERROR })
    }
  }

  const install = async (update: UpdateManifest) => {
    setState({ step: 'downloading', update, value: 0 })
    try {
      await installUpdate(update, (value) => setState({ step: 'downloading', update, value }))
      // L'installateur d'Android a pris la main ; s'il est annulé, le bouton est de nouveau là.
      setState({ step: 'ready', update })
    } catch {
      setState({ step: 'error', message: INSTALL_ERROR })
    }
  }

  if (!installed) return null
  const status = state.step === 'ready' ? updateStatus(installed, state.update) : null

  return (
    <div className="mb-4">
      <p className="text-[14.5px] leading-5 text-ink-muted">
        Version {versionName(installed.build)} · branche {installed.branch} · {installed.commit}
      </p>

      <div className="mt-3" aria-live="polite">
        {state.step === 'downloading' ? (
          <>
            <ProgressBar value={state.value} label="Téléchargement" />
            <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
              Téléchargement de {versionName(state.update.build)} · {Math.round(state.value * 100)} % de{' '}
              {megabytes(state.update.size)}
            </p>
          </>
        ) : state.step === 'ready' && status !== 'current' ? (
          <>
            <Button variant="ink" size="sm" fullWidth icon="download" iconPosition="start" onClick={() => void install(state.update)}>
              {status === 'switch' ? `Passer à ${state.update.branch}` : 'Mettre à jour'} · {versionName(state.update.build)}
            </Button>
            <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
              {megabytes(state.update.size)}. Android demande ensuite de confirmer. Votre progression est conservée.
            </p>
          </>
        ) : (
          <>
            <Button
              variant="line"
              size="sm"
              fullWidth
              icon="replay"
              iconPosition="start"
              disabled={state.step === 'checking'}
              onClick={() => void check(branch)}
            >
              {state.step === 'checking' ? 'Recherche…' : 'Chercher une mise à jour'}
            </Button>
            {status === 'current' && (
              <p className="mt-2 text-[13px] leading-[18px] text-correct-ink">Vous avez la dernière version.</p>
            )}
            {state.step === 'error' && <p className="mt-2 text-[13px] leading-[18px] text-error-ink">{state.message}</p>}
          </>
        )}
      </div>

      <button
        type="button"
        disabled={state.step === 'downloading'}
        onClick={() => setPicking(true)}
        className="mt-2 flex min-h-14 w-full items-center gap-3 py-2 text-left active:brightness-90 disabled:opacity-40"
      >
        <span className="min-w-0 flex-1">
          <b className="block font-semibold">Branche des mises à jour</b>
          <small className="block text-[13px] leading-[18px] text-ink-muted">Développement · {branch}</small>
        </span>
        <Icon name="chevronRight" className="size-5 shrink-0 text-ink-muted" />
      </button>

      <Sheet open={picking} onClose={() => setPicking(false)} title="Branche des mises à jour">
        <BranchList
          value={branch}
          onPick={(next) => {
            setBranch(next)
            setPicking(false)
            void check(next)
          }}
        />
      </Sheet>
    </div>
  )
}

function BranchList({ value, onPick }: { value: string; onPick: (branch: string) => void }) {
  const [branches, setBranches] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetchBranches().then(
      (list) => alive && setBranches(list),
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, [])

  // Sans réseau, on peut toujours revenir à main.
  const list = [...new Set([...(branches ?? [DEFAULT_BRANCH]), value])]
  return (
    <>
      <p className="text-[14.5px] leading-5 text-ink-muted">
        {failed
          ? 'Liste des branches indisponible. Vérifiez la connexion.'
          : branches
            ? 'Pour essayer une version en cours de développement. Par défaut : main.'
            : 'Lecture des branches…'}
      </p>
      <ul className="mt-3 border-t border-hairline">
        {list.map((name) => (
          <li key={name} className="border-b border-hairline">
            <button
              type="button"
              aria-pressed={name === value}
              onClick={() => onPick(name)}
              className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left font-semibold break-all active:brightness-90"
            >
              {name}
              {name === value && <Icon name="check" className="size-5 shrink-0 text-accent" />}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

function megabytes(size: number): string {
  return `${(size / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
}
