import type { ReactNode } from 'react'
import { Button } from '@/components/Button'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Switch } from '@/components/Switch'
import { KANA_FONTS, fontStack, type KanaFontMode } from '@/features/quiz/kanaFonts'
import type { DrawingCheck } from '@/features/quiz/types'
import { openVoiceSettings, speak, useVoiceAvailable } from '@/lib/voice'
import { useQuizSettingsStore } from '@/stores/quizSettingsStore'
import { useSettingsStore } from '@/stores/settingsStore'

const FONT_OPTIONS: { value: KanaFontMode; label: string }[] = [
  { value: 'manual', label: 'Manuel' },
  { value: 'varied', label: 'Police variée' },
]

const DRAWING_CHECK_OPTIONS: { value: DrawingCheck; label: string }[] = [
  { value: 'auto', label: 'Automatique' },
  { value: 'self', label: 'Par moi-même' },
]

/** Police des kana, validation du dessin, voix : au premier lancement et dans Réglages. */
export function ExerciseSettings() {
  const kanaFont = useSettingsStore((s) => s.kanaFont)
  const setKanaFont = useSettingsStore((s) => s.setKanaFont)
  const voice = useSettingsStore((s) => s.voice)
  const setVoice = useSettingsStore((s) => s.setVoice)
  const drawingCheck = useQuizSettingsStore((s) => s.drawingCheck)
  const setDrawingCheck = useQuizSettingsStore((s) => s.setDrawingCheck)
  const canSpeak = useVoiceAvailable()

  return (
    <div className="flex flex-col gap-5">
      <Setting
        label="Écriture des kana"
        hint={
          kanaFont === 'varied'
            ? 'Une police différente à chaque question, comme sur les menus et les enseignes. La correction garde celle du manuel.'
            : 'Toujours l’écriture du manuel scolaire.'
        }
      >
        <SegmentedControl label="Écriture des kana" options={FONT_OPTIONS} value={kanaFont} onChange={setKanaFont} />
        {kanaFont === 'varied' && (
          <ul className="mt-3 grid grid-cols-4 gap-x-2 gap-y-3" aria-label="Polices utilisées">
            {KANA_FONTS.map((f) => (
              <li key={f.family} className="text-center">
                <span className="block text-[26px] leading-tight" style={{ fontFamily: fontStack(f.family) }}>
                  さり
                </span>
                <small className="text-[12px] leading-4 text-ink-muted">{f.label}</small>
              </li>
            ))}
          </ul>
        )}
      </Setting>

      <Setting
        label="Validation du dessin"
        hint={
          drawingCheck === 'auto'
            ? 'Quand vous dessinez un kana, l’application vérifie vos traits.'
            : 'Vous comparez votre dessin au modèle et décidez s’il est juste.'
        }
      >
        <SegmentedControl
          label="Validation du dessin"
          options={DRAWING_CHECK_OPTIONS}
          value={drawingCheck}
          onChange={setDrawingCheck}
        />
      </Setting>

      <div>
        <Switch
          label="Voix japonaise"
          description={
            canSpeak === false
              ? 'Aucune voix japonaise installée sur cet appareil.'
              : 'La réponse est lue à voix haute une fois donnée, sans connexion.'
          }
          checked={voice && canSpeak !== false}
          disabled={canSpeak === false}
          onChange={(on) => {
            setVoice(on)
            if (on) speak('かな')
          }}
        />
        {canSpeak === false && openVoiceSettings && (
          <Button variant="line" size="sm" onClick={openVoiceSettings}>
            Installer une voix
          </Button>
        )}
      </div>
    </div>
  )
}

function Setting({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 font-semibold" aria-hidden="true">
        {label}
      </p>
      {children}
      <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">{hint}</p>
    </div>
  )
}
