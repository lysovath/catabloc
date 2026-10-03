import { resolveWallSprite } from './wallUtils'

/**
 * WallTile Component
 * Automatically selects and renders the connecting 32x32 pixel art wall sprite.
 * Uses [image-rendering:pixelated] to preserve sharp retro pixel aesthetics.
 */
export default function WallTile({ x, y, obstacleMap, className = '' }) {
  const spriteSrc = resolveWallSprite(x, y, obstacleMap)

  return (
    <div className={`relative w-full h-full flex items-center justify-center select-none ${className}`}>
      <img
        src={spriteSrc}
        alt="Stone Wall"
        draggable={false}
        className="w-full h-full object-fill [image-rendering:pixelated] select-none pointer-events-none"
      />
    </div>
  )
}
