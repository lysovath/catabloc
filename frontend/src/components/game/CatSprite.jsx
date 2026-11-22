import { useRef } from 'react'
import catablocLogo from '../../assets/catabloc-logo.svg'

/**
 * Direction rotation mapping in degrees (assuming default sprite faces NORTH)
 */
const DIRECTION_DEGREES = {
  NORTH: 0,
  EAST: 90,
  SOUTH: 180,
  WEST: 270,
}

/**
 * CatSprite Component
 * Pixel art mascot with continuous directional rotation, leap arc physics, and status expressions.
 */
export default function CatSprite({
  direction = 'NORTH',
  isJumping = false,
  isCheering = false,
  isDizzy = false,
  className = '',
}) {
  const currentAngleRef = useRef(DIRECTION_DEGREES[direction] ?? 0)

  const targetBase = DIRECTION_DEGREES[direction] ?? 0
  const currentAngle = currentAngleRef.current

  // Compute the shortest modular angular difference in (-180, 180]
  // This guarantees a 90-degree turn always smoothly rotates by 90 degrees (or -90 degrees)
  // rather than wrapping all the way around by 270 degrees.
  const diff = ((targetBase - (currentAngle % 360) + 540) % 360) - 180
  const continuousAngle = currentAngle + diff
  currentAngleRef.current = continuousAngle

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center transition-all duration-300 ease-out select-none ${
        isJumping ? 'scale-125 -translate-y-3 z-30 drop-shadow-[0_10px_8px_rgba(0,0,0,0.5)]' : 'z-20'
      } ${isCheering ? 'animate-bounce' : ''} ${className}`}
    >
      {/* Directional Rotating Body with continuous transform */}
      <div
        style={{ transform: `rotate(${continuousAngle}deg)` }}
        className={`w-4/5 h-4/5 max-w-[48px] max-h-[48px] flex items-center justify-center transition-transform duration-300 ease-out ${
          isDizzy ? 'animate-spin' : ''
        }`}
      >
        <img
          src={catablocLogo}
          alt=""
          draggable={false}
          className="w-full h-full object-contain filter drop-shadow-[2px_2px_0px_#000]"
        />
      </div>

      {/* Floating status speech / emotion bubble */}
      {isCheering && (
        <span className="absolute -top-3 -right-2 text-sm select-none animate-bounce">
          🎉
        </span>
      )}
      {isDizzy && (
        <span className="absolute -top-3 -right-2 text-sm select-none animate-pulse">
          💫
        </span>
      )}
    </div>
  )
}
