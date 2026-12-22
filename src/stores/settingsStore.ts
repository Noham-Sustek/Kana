import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { KanaFontMode } from '@/features/quiz/kanaFonts'
import { DEFAULT_BRANCH } from '@/features/update/update'

export type Theme = 'light' | 'dark' | 'system'
/** Habillage de l'interface : « Papier et encre » (par défaut) ou « Wii » (rond, brillant, flottant). */
export type UiStyle = 'papier' | 'wii'
/** Saisie du romaji : clavier intégré à l'application (écrans tactiles) ou clavier du système. */
export type KeyboardMode = 'app' | 'system'
/** Disposition du clavier intégré ; `auto` = d'après la langue du système. */
export type KeyboardLayoutSetting = 'auto' | 'azerty' | 'qwerty' | 'qwertz'
/** Tracé de mémoire et dessin du quiz : vérifié à chaque trait, ou une fois tous les traits posés. */
export type StrokeCheck = 'stroke' | 'char'

interface SettingsState {
  theme: Theme
  ui: UiStyle
  /** Retour haptique (Android ; sans effet sur iPhone). */
  vibrations: boolean
  /** Sons de l'interface et des réponses (style Wii seulement). */
  sounds: boolean
  keyboard: KeyboardMode
  keyboardLayout: KeyboardLayoutSetting
  strokeCheck: StrokeCheck
  /** Police des kana dans les exercices. */
  kanaFont: KanaFontMode
  /** Lire la réponse à voix haute, si une voix japonaise est installée. */
  voice: boolean
  /** Application Android : branche dont on installe les mises à jour (développement). */
  updateBranch: string
  /** Dernier export de la sauvegarde (rappel sur l'Accueil). */
  lastBackupAt: number | null
  /** Rappel de sauvegarde masqué à cette date. */
  backupReminderDismissedAt: number | null
  /** Accueil du premier lancement vu (ou passé). */
  onboarded: boolean
  setTheme: (theme: Theme) => void
  setUi: (ui: UiStyle) => void
  setVibrations: (vibrations: boolean) => void
  setSounds: (sounds: boolean) => void
  setKeyboard: (keyboard: KeyboardMode) => void
  setKeyboardLayout: (keyboardLayout: KeyboardLayoutSetting) => void
  setStrokeCheck: (strokeCheck: StrokeCheck) => void
  setKanaFont: (kanaFont: KanaFontMode) => void
  setVoice: (voice: boolean) => void
  setUpdateBranch: (updateBranch: string) => void
  markBackedUp: (at: number) => void
  dismissBackupReminder: (at: number) => void
  setOnboarded: () => void
}

// Préférences d'interface : persistées en localStorage (lecture synchrone, utilisée
// par le script inline d'index.html pour éviter le flash de thème). La clé
// 'kana-settings' doit rester synchronisée avec ce script.
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      ui: 'papier',
      vibrations: true,
      sounds: true,
      keyboard: 'app',
      keyboardLayout: 'auto',
      strokeCheck: 'char',
      kanaFont: 'manual',
      voice: true,
      updateBranch: DEFAULT_BRANCH,
      lastBackupAt: null,
      backupReminderDismissedAt: null,
      onboarded: false,
      setTheme: (theme) => set({ theme }),
      setUi: (ui) => set({ ui }),
      setVibrations: (vibrations) => set({ vibrations }),
      setSounds: (sounds) => set({ sounds }),
      setKeyboard: (keyboard) => set({ keyboard }),
      setKeyboardLayout: (keyboardLayout) => set({ keyboardLayout }),
      setStrokeCheck: (strokeCheck) => set({ strokeCheck }),
      setKanaFont: (kanaFont) => set({ kanaFont }),
      setVoice: (voice) => set({ voice }),
      setUpdateBranch: (updateBranch) => set({ updateBranch }),
      markBackedUp: (at) => set({ lastBackupAt: at }),
      dismissBackupReminder: (at) => set({ backupReminderDismissedAt: at }),
      setOnboarded: () => set({ onboarded: true }),
    }),
    {
      name: 'kana-settings',
      version: 2,
      // Réglages déjà enregistrés = application déjà utilisée : pas d'accueil du premier lancement.
      migrate: (state, version) => (version < 2 ? { ...(state as object), onboarded: true } : state) as SettingsState,
      // Style inconnu (réglage ou sauvegarde venus de la branche ui-reload) : retour au style par défaut.
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<SettingsState> | undefined) }
        return merged.ui === 'papier' || merged.ui === 'wii' ? merged : { ...merged, ui: current.ui }
      },
    },
  ),
)
