import { StrokeOrderAnimation } from '@/components/StrokeOrderAnimation'
import type { Kana } from '@/data/kana'
import { writingModel } from '@/data/strokes'

interface KanaStrokeCaseProps {
  kana: Kana
  /** Changer la valeur rejoue l'animation. */
  replay: number
}

/** Case de la fiche : ordre des traits animé, sinon le kana seul.
 *  Chargée en différé pour garder les tracés hors du bundle principal. */
export function KanaStrokeCase({ kana, replay }: KanaStrokeCaseProps) {
  const model = writingModel(kana.char)
  if (!model) return <KanaPlainCase char={kana.char} />
  return <StrokeOrderAnimation key={replay} strokes={model.strokes} box={model.box} />
}

/** Nombre de traits d'un kana, `null` s'il n'a pas de modèle. */
export function strokeCountOf(kana: Kana): number | null {
  return writingModel(kana.char)?.strokes.length ?? null
}

export function KanaPlainCase({ char }: { char: string }) {
  return (
    <div className="grid aspect-square w-full place-items-center rounded-sm border-[1.5px] border-ink bg-paper-raised">
      <span className={`font-jp leading-none ${[...char].length > 1 ? 'text-[88px]' : 'text-[150px]'}`}>{char}</span>
    </div>
  )
}
