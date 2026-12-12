import catLogo from '../../../../assets/catabloc-logo.svg'

/**
 * Tiny pixel-art renderer for the mouse: each string is a row, each character a
 * palette key, "." is transparent. The cat uses the Catabloc logo asset instead.
 */
const PALETTE = {
  K: '#111111', // outline
  W: '#f4f1ea', // muzzle
  P: '#e9869f', // nose / inner ear
  M: '#a9a9b3', // mouse fur
}

const MOUSE_ROWS = [
  '..KKK..KKK..',
  '.KPPPK.KPPPK',
  '.KPPPKKKPPPK',
  '..KMMMMMMMK.',
  '.KMMMMMMMMMK',
  '.KMKMMMMKMMK',
  '.KMMMMMMMMMK',
  '.KMMWWPWWMMK',
  '..KMWWWWWMK.',
  '...KMMMMMK..',
  '....KKKKK...',
]

function PixelSprite({ rows, label, className = '' }) {
  const width = rows[0].length
  const height = rows.length

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {rows.flatMap((row, y) =>
        [...row].map((char, x) =>
          char === '.' ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PALETTE[char]} />
          ),
        ),
      )}
    </svg>
  )
}

/**
 * Tiny pixel-art renderer for the mouse: each string is a row, each character a
 * palette key, "." is transparent. The cat uses the Catabloc logo asset instead.
 */
export function PixelCat({ label, className = '' }) {
  return (
    <img
      src={catLogo}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      draggable={false}
      className={`${className} select-none object-contain [image-rendering:pixelated]`}
    />
  )
}

export function PixelMouse({ label, className = '' }) {
  return <PixelSprite rows={MOUSE_ROWS} label={label} className={className} />
}
