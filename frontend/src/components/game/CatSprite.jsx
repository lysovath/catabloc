import { useRef } from 'react'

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
        {/* Pixel Cat Robot SVG */}
        <svg
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full filter drop-shadow-[2px_2px_0px_#000]"
        >
          {/* Cat Ears */}
          <polygon points="6,4 12,12 6,12" fill="#0C02DD" stroke="#000" strokeWidth="1.5" />
          <polygon points="26,4 20,12 26,12" fill="#0C02DD" stroke="#000" strokeWidth="1.5" />
          <polygon points="8,7 11,11 8,11" fill="#FAEC25" />
          <polygon points="24,7 21,11 24,11" fill="#FAEC25" />

          {/* Cat Head / Body Box (Neo-brutalist) */}
          <rect
            x="5"
            y="9"
            width="22"
            height="18"
            rx="3"
            fill="#0C02DD"
            stroke="#000"
            strokeWidth="1.5"
          />

          {/* Face Plate */}
          <rect
            x="8"
            y="12"
            width="16"
            height="12"
            rx="2"
            fill="#111827"
            stroke="#000"
            strokeWidth="1"
          />

          {/* Visor / Eyes */}
          {isDizzy ? (
            // Dizzy X eyes
            <>
              <text x="9" y="20" fill="#EF4444" fontSize="8" fontWeight="bold">✕</text>
              <text x="17" y="20" fill="#EF4444" fontSize="8" fontWeight="bold">✕</text>
            </>
          ) : isCheering ? (
            // Cheerful happy eyes (^_^)
            <>
              <path d="M10 18 Q12 15 14 18" stroke="#10B981" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M18 18 Q20 15 22 18" stroke="#10B981" strokeWidth="2" strokeLinecap="round" fill="none" />
            </>
          ) : (
            // Default glowing cyan eyes
            <>
              <rect x="10" y="15" width="4" height="4" rx="1" fill="#38BDF8" className="animate-pulse" />
              <rect x="18" y="15" width="4" height="4" rx="1" fill="#38BDF8" className="animate-pulse" />
            </>
          )}

          {/* Cute Nose */}
          <polygon points="15,20 17,20 16,21" fill="#F43F5E" />

          {/* Whiskers */}
          <line x1="2" y1="16" x2="6" y2="17" stroke="#000" strokeWidth="1.5" />
          <line x1="2" y1="20" x2="6" y2="19" stroke="#000" strokeWidth="1.5" />
          <line x1="26" y1="17" x2="30" y2="16" stroke="#000" strokeWidth="1.5" />
          <line x1="26" y1="19" x2="30" y2="20" stroke="#000" strokeWidth="1.5" />

          {/* Direction indicator arrow at tip */}
          <polygon points="16,1 19,5 13,5" fill="#FAEC25" stroke="#000" strokeWidth="0.8" />
        </svg>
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
