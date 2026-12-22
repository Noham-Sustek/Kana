import type { ReactNode } from 'react'
import { KanaGuideLines } from '@/components/KanaGuideLines'
import { STROKE_VIEWBOX } from '@/data/strokes'
import { inkWidth, toSvgPoints, type Point } from '@/features/writing/geometry'


interface WritingComparisonProps {
  /** Traits dessinés par l'utilisateur, tels quels. */
  drawn: Point[][]
  model: Point[][]
  /** Côté de la case, en unités du modèle. */
  box?: number
  /** Tracé réussi : contour vert autour de « Votre tracé ». */
  ok?: boolean
  /** Rangs des traits faux (vérification à la fin) : marqués des deux côtés. */
  faulty?: readonly number[]
}

/** Tracé de l'utilisateur et modèle côte à côte, dans le même repère. */
export function WritingComparison({ drawn, model, box = STROKE_VIEWBOX, ok = false, faulty = [] }: WritingComparisonProps) {
  const bad = (i: number) => faulty.includes(i)
  const k = box / STROKE_VIEWBOX
  return (
    <div className="grid grid-cols-2 gap-3">
      <Panel box={box} label="Votre tracé" frame={ok ? 'border-2 border-correct' : undefined}>
        {drawn.map((points, i) => (
          <polyline key={i} points={toSvgPoints(points)} className={bad(i) ? 'stroke-error' : 'stroke-ink'} />
        ))}
      </Panel>
      <Panel
        box={box}
        label="Modèle"
        overlay={model.map((points, i) => {
          const [x, y] = points[0]!
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={2.2 * k} className="fill-accent" />
              <text x={x - 4 * k} y={y - 3 * k} fontSize={7 * k} textAnchor="end" className="fill-accent font-sans font-semibold">
                {i + 1}
              </text>
            </g>
          )
        })}
      >
        {model.map((points, i) => (
          <polyline key={i} points={toSvgPoints(points)} className={bad(i) ? 'stroke-accent' : 'stroke-ink'} />
        ))}
      </Panel>
    </div>
  )
}

function Panel({
  box,
  label,
  children,
  overlay,
  frame = 'border-[1.5px] border-ink',
}: {
  box: number
  label: string
  children: ReactNode
  overlay?: ReactNode
  frame?: string
}) {
  return (
    <figure>
      <svg
        viewBox={`0 0 ${box} ${box}`}
        className={`k-pad aspect-square w-full rounded-sm bg-paper-raised ${frame}`}
        role="img"
        aria-label={label}
      >
        <KanaGuideLines box={box} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={inkWidth(box)}>
          {children}
        </g>
        {overlay}
      </svg>
      <figcaption className="mt-1 text-center text-[12.5px] leading-4 font-semibold text-ink-muted">
        {label}
      </figcaption>
    </figure>
  )
}
