import { useNavigate } from 'react-router'
import { Button } from '@/components/Button'
import { KanaTile } from '@/components/KanaTile'
import { Sheet } from '@/components/Sheet'
import { getKana } from '@/data/kana'
import type { Word } from '@/data/words'
import { examplesOf } from '@/features/dictionary/dictionary'
import { kanaIdsOf, toRomaji } from '@/features/quiz/reading'
import { speak, useVoiceAvailable } from '@/lib/voice'

interface WordSheetProps {
  word: Word | null
  onClose: () => void
}

/** Fiche d'un mot du dictionnaire : écriture, lecture, sens, exemples, et ses kana. */
export function WordSheet({ word, onClose }: WordSheetProps) {
  const navigate = useNavigate()
  const canSpeak = useVoiceAvailable()
  const examples = word ? examplesOf(word, 2) : []

  return (
    <Sheet open={word !== null} onClose={onClose} title={word?.meaning ?? ''}>
      {word && (
        <>
          <p className="font-jp text-[38px] leading-tight break-words">{word.kana}</p>
          <p className="mt-1 text-[15px] leading-[22px] text-ink-muted">
            {toRomaji(word.kana, { macron: true })}
            {word.kanji && (
              <>
                {' · '}
                <span className="font-jp text-lg text-ink" lang="ja">
                  {word.kanji}
                </span>
              </>
            )}
          </p>
          {canSpeak && (
            <Button
              variant="line"
              size="sm"
              fullWidth={false}
              icon="speaker"
              iconPosition="start"
              className="mt-3"
              onClick={() => speak(word.kana)}
            >
              Écouter
            </Button>
          )}

          {examples.length > 0 && (
            <>
              <Overline>{examples.length > 1 ? 'Exemples' : 'Exemple'}</Overline>
              <ul className="border-t border-hairline">
                {examples.map((s) => (
                  <li key={s.id} className="border-b border-hairline py-2">
                    <span className="block font-jp text-lg leading-snug">{s.text}</span>
                    <small className="block text-[13px] leading-[18px] text-ink-muted">{s.meaning}</small>
                  </li>
                ))}
              </ul>
            </>
          )}

          <Overline>Ses kana</Overline>
          <ul className="grid grid-cols-5 gap-2">
            {kanaIdsOf(word.kana).map((id) => {
              const kana = getKana(id)!
              return (
                <li key={id}>
                  <KanaTile
                    kana={kana.char}
                    romaji={kana.romaji[0]}
                    label={`${kana.char}, ${kana.romaji[0]} : voir sa fiche`}
                    onClick={() => navigate(`/kana/${id}`)}
                    className="w-full"
                  />
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Sheet>
  )
}

function Overline({ children }: { children: string }) {
  return (
    <h3 className="mt-5 mb-2 text-[11px] leading-[14px] font-bold tracking-[0.12em] text-ink-muted uppercase">{children}</h3>
  )
}
