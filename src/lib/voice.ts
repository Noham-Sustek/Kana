import { useEffect, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

/** Plugin natif (KanaVoicePlugin.java) : la WebView d'Android n'a pas `speechSynthesis`. */
const KanaVoice = registerPlugin<{
  status(): Promise<{ available: boolean }>
  speak(options: { text: string }): Promise<void>
  stop(): Promise<void>
  openSettings(): Promise<void>
}>('KanaVoice')

const RATE = 0.9
const VOICES_TIMEOUT_MS = 1500

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null)

/** Voix japonaise installée sur l'appareil. Les voix en ligne du navigateur sont écartées : rien ne va sur le réseau. */
function webVoice(): SpeechSynthesisVoice | undefined {
  return synth()
    ?.getVoices()
    .find((v) => v.localService && v.lang.toLowerCase().startsWith('ja'))
}

/** La liste des voix du navigateur arrive après coup : on l'attend un instant. */
function webVoiceReady(): Promise<boolean> {
  const s = synth()
  if (!s) return Promise.resolve(false)
  if (s.getVoices().length > 0) return Promise.resolve(webVoice() !== undefined)
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer)
      s.removeEventListener('voiceschanged', done)
      resolve(webVoice() !== undefined)
    }
    const timer = setTimeout(done, VOICES_TIMEOUT_MS)
    s.addEventListener('voiceschanged', done)
  })
}

export async function voiceAvailable(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return webVoiceReady()
  try {
    return (await KanaVoice.status()).available
  } catch {
    return false
  }
}

/** Dit un texte en kana ; coupe ce qui était en cours. Sans voix : ne fait rien. */
export function speak(text: string) {
  if (Capacitor.isNativePlatform()) {
    KanaVoice.speak({ text }).catch(() => {})
    return
  }
  const voice = webVoice()
  if (!voice) return
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.voice = voice
  utterance.lang = voice.lang
  utterance.rate = RATE
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (Capacitor.isNativePlatform()) KanaVoice.stop().catch(() => {})
  else synth()?.cancel()
}

/** Ouvre les réglages de synthèse vocale (Android seulement). */
export const openVoiceSettings = Capacitor.isNativePlatform() ? () => void KanaVoice.openSettings().catch(() => {}) : null

/** Une voix japonaise est-elle installée ? `undefined` pendant la recherche ; revérifié au retour dans l'application. */
export function useVoiceAvailable(): boolean | undefined {
  const [available, setAvailable] = useState<boolean>()
  useEffect(() => {
    let alive = true
    const check = () => {
      if (document.visibilityState === 'visible') void voiceAvailable().then((ok) => alive && setAvailable(ok))
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return available
}
