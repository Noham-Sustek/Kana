import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Chip } from '@/components/Chip'
import { EmptyState } from '@/components/EmptyState'
import { Icon } from '@/components/Icon'
import { IconButton } from '@/components/IconButton'
import { TextField } from '@/components/TextField'
import { WordSheet } from '@/components/WordSheet'
import { WORD_THEMES, WORD_THEME_LABELS } from '@/data/wordThemes'
import type { Word } from '@/data/words'
import { ENTRIES, browseWords, entryKey, searchWords } from '@/features/dictionary/dictionary'
import { toRomaji } from '@/features/quiz/reading'

const PAGE = 60

// Lignes déjà affichées par entrée d'historique : au retour d'une fiche, la liste retrouve sa hauteur, donc sa place.
const shownByEntry = new Map<string, number>()

/** Dictionnaire : recherche en français, romaji, kana ou kanji ; sans recherche, tous les mots ou un thème.
 *  État dans l'URL (`?q=gare&theme=station`). */
export function DictionaryPage() {
  const navigate = useNavigate()
  const { key } = useLocation()
  const [params, setParams] = useSearchParams()
  // Saisie dans l'état local : le routeur applique l'URL en différé, un champ lié à elle perdrait des lettres.
  const [query, setQuery] = useState(params.get('q') ?? '')
  const theme = WORD_THEMES.find((t) => t === params.get('theme')) ?? null
  const [word, setWord] = useState<Word | null>(null)

  const deferred = useDeferredValue(query)
  const words = useMemo(
    () => (deferred.trim() ? searchWords(browseSource(theme), deferred) : browseWords(theme)),
    [deferred, theme],
  )

  const update = (next: { q?: string; theme?: string | null }) => {
    const p: Record<string, string> = {}
    const q = next.q ?? query
    const t = next.theme === undefined ? theme : next.theme
    setQuery(q)
    if (q) p.q = q
    if (t) p.theme = t
    setParams(p, { replace: true })
  }

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/kana', { replace: true })
  }

  return (
    <div className="flex flex-col">
      <header className="-ml-2 flex items-center">
        <IconButton icon="chevronLeft" label="Retour" onClick={goBack} />
        <h1 className="font-serif text-[22px] leading-tight font-medium">Dictionnaire</h1>
      </header>

      <div className="k-searchbar sticky -top-4 z-10 -mx-4 bg-paper px-4 pt-3 pb-2">
        <form
          role="search"
          className="relative"
          onSubmit={(e) => {
            e.preventDefault()
            // Referme le clavier du téléphone, qui cache les résultats.
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          }}
        >
          <TextField
            variant="ui"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Français, romaji, kana ou kanji"
            aria-label="Chercher un mot"
            enterKeyHint="search"
          />
          {query && (
            <span className="absolute inset-y-0 right-0 flex items-center">
              <IconButton icon="close" label="Effacer la recherche" onClick={() => update({ q: '' })} />
            </span>
          )}
        </form>
        <div role="group" aria-label="Thème" className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          <Chip state={theme === null ? 'on' : 'off'} className="shrink-0" onClick={() => update({ theme: null })}>
            Tous
          </Chip>
          {WORD_THEMES.map((t) => (
            <Chip key={t} state={theme === t ? 'on' : 'off'} className="shrink-0" onClick={() => update({ theme: t })}>
              {WORD_THEME_LABELS[t]}
            </Chip>
          ))}
        </div>
      </div>

      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted" aria-live="polite">
        {words.length.toLocaleString('fr-FR')} mot{words.length > 1 ? 's' : ''}
      </p>

      {words.length > 0 ? (
        <WordList key={`${deferred}|${theme}`} entry={key} words={words} onOpen={setWord} />
      ) : (
        <EmptyState glyph="？" title="Aucun mot trouvé">
          {theme ? 'Essayez dans tous les mots, ou avec une autre écriture.' : 'Essayez un autre mot, ou une autre écriture.'}
        </EmptyState>
      )}

      <WordSheet word={word} onClose={() => setWord(null)} />
    </div>
  )
}

/** Avec un thème, on cherche dans ses mots seulement. */
const browseSource = (theme: Parameters<typeof browseWords>[0]) => (theme ? browseWords(theme) : ENTRIES)

function WordList({ entry, words, onOpen }: { entry: string; words: readonly Word[]; onOpen: (word: Word) => void }) {
  const [shown, setShown] = useState(() => shownByEntry.get(entry) ?? PAGE)
  const end = useRef<HTMLDivElement>(null)
  const more = shown < words.length

  useEffect(() => {
    shownByEntry.set(entry, shown)
  }, [entry, shown])

  useEffect(() => {
    if (!more || !end.current) return
    const observer = new IntersectionObserver(([e]) => e?.isIntersecting && setShown((n) => n + PAGE), {
      rootMargin: '600px',
    })
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [more, shown])

  return (
    <>
      <ul className="mt-2 border-t border-hairline">
        {words.slice(0, shown).map((w) => (
          <li key={entryKey(w)} className="border-b border-hairline">
            <button
              type="button"
              onClick={() => onOpen(w)}
              className="flex min-h-14 w-full items-center gap-3 py-2 text-left active:brightness-90"
            >
              <span className="min-w-0 flex-1">
                <b className="block font-jp text-lg leading-snug font-normal">{w.kana}</b>
                <small className="block text-[13px] leading-[18px] text-ink-muted">
                  {toRomaji(w.kana, { macron: true })} — {w.meaning}
                </small>
              </span>
              {w.kanji && (
                <span className="font-jp text-lg text-ink-muted" lang="ja">
                  {w.kanji}
                </span>
              )}
              <Icon name="chevronRight" className="size-4 shrink-0 text-ink-muted" />
            </button>
          </li>
        ))}
      </ul>
      {more && <div ref={end} className="h-px" />}
    </>
  )
}
