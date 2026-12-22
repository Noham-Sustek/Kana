import { STROKE_VIEWBOX } from '@/data/strokes'

/** Croix de repère en pointillés, à placer dans un <svg> carré de `box` unités de côté. */
export function KanaGuideLines({ box = STROKE_VIEWBOX }: { box?: number }) {
  const mid = box / 2
  const k = box / STROKE_VIEWBOX
  return (
    <g className="stroke-hairline" strokeWidth={0.6 * k} strokeDasharray={`${2 * k} ${2 * k}`}>
      <line x1={mid} y1={0} x2={mid} y2={box} />
      <line x1={0} y1={mid} x2={box} y2={mid} />
    </g>
  )
}
