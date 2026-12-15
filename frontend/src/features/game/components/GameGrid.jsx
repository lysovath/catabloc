import CatSprite from './CatSprite'
import WallTile from './WallTile'
import waterSprite from '../../../assets/game/water.svg'
import spikeSprite from '../../../assets/game/spike.svg'
import iceSprite from '../../../assets/game/ice.svg'
import keySprite from '../../../assets/game/key.svg'
import coinSprite from '../../../assets/game/coin.svg'
import floorSprite from '../../../assets/game/floor.svg'
import pathSprite from '../../../assets/game/path.svg'
import { PixelMouse } from '../../landing/components/home/PixelSprite'

/**
 * GameGrid Component
 * 2D retro neo-brutalist checkered board rendering obstacles, collectibles, goal, and cat mascot.
 */
export default function GameGrid({
  gridWidth = 5,
  gridHeight = 5,
  startConfig = { x: 0, y: 0, direction: 'EAST' },
  goalConfig = { x: 4, y: 4 },
  obstacles = [],
  collectibles = [],
  steppedTiles = [],
  catPosition = { x: 0, y: 0, direction: 'EAST' },
  openedDoors = [],
  collectedItemIds = [],
  isJumping = false,
  isCheering = false,
  isDizzy = false,
  onCellClick = null,
  className = '',
}) {
  const openedDoorSet = new Set(openedDoors)
  const collectedSet = new Set(collectedItemIds)
  const steppedTileSet = new Set(steppedTiles)

  // Generate grid matrix
  const rows = []
  for (let y = 0; y < gridHeight; y++) {
    const row = []
    for (let x = 0; x < gridWidth; x++) {
      row.push({ x, y })
    }
    rows.push(row)
  }

  // Obstacle lookup map
  const obstacleMap = new Map()
  obstacles.forEach((obs) => {
    obstacleMap.set(`${obs.x},${obs.y}`, obs)
  })

  // Collectible lookup map
  const collectibleMap = new Map()
  collectibles.forEach((item) => {
    if (!collectedSet.has(item.id)) {
      collectibleMap.set(`${item.x},${item.y}`, item)
    }
  })

  return (
    <div
      className={`relative bg-[#0D0D0D] border-3 border-black rounded-lg shadow-[6px_6px_0px_#000] p-2 sm:p-4 flex flex-col items-center justify-center select-none w-full max-w-[560px] ${className}`}
    >
      <div className="w-full flex flex-col items-center">
        {/* Top Coordinate Header (Columns) */}
        <div className="w-full flex items-center mb-1 sm:mb-1.5">
          <div className="w-5 sm:w-6 mr-1 sm:mr-1.5 flex-shrink-0" />
          <div
            className="grid flex-1"
            style={{
              gridTemplateColumns: `repeat(${gridWidth}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: gridWidth }).map((_, colIdx) => (
              <div
                key={colIdx}
                className="flex items-center justify-center font-mono text-[8px] sm:text-[10px] text-gray-400 font-bold"
              >
                x={colIdx}
              </div>
            ))}
          </div>
        </div>

        {/* Board & Left Coordinates Row */}
        <div className="w-full flex items-center">
          {/* Left Coordinate Column (Rows) */}
          <div
            className="grid self-stretch mr-1 sm:mr-1.5 w-5 sm:w-6 flex-shrink-0"
            style={{
              gridTemplateRows: `repeat(${gridHeight}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: gridHeight }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="flex items-center justify-end pr-0.5 sm:pr-1 font-mono text-[8px] sm:text-[10px] text-gray-400 font-bold"
              >
                y={rowIdx}
              </div>
            ))}
          </div>

          {/* Board Tiles Container */}
          <div
            className="grid flex-1 border-2 border-black rounded-md overflow-hidden bg-gray-200 shadow-inner"
            style={{
              gridTemplateColumns: `repeat(${gridWidth}, minmax(0, 1fr))`,
            }}
          >
          {rows.map((row) =>
            row.map(({ x, y }) => {
              const isEven = (x + y) % 2 === 0
              const isGoal = x === goalConfig.x && y === goalConfig.y
              const isStart = x === startConfig.x && y === startConfig.y
              const isCatHere = x === catPosition.x && y === catPosition.y
              const isStepped =
                (x === startConfig.x && y === startConfig.y) || steppedTileSet.has(`${x},${y}`)
              const obstacle = obstacleMap.get(`${x},${y}`)
              const collectible = collectibleMap.get(`${x},${y}`)
              const isDoorOpen = obstacle?.type === 'DOOR' && openedDoorSet.has(obstacle.id)

              return (
                <div
                  key={`${x},${y}`}
                  onClick={() => onCellClick?.({ x, y })}
                  className={`relative aspect-square w-full flex items-center justify-center border border-black/15 transition-colors ${
                    isStepped && !isGoal
                      ? 'bg-brand-pink'
                      : isEven
                      ? 'bg-[#E5E7EB]'
                      : 'bg-[#D1D5DB]'
                  } ${onCellClick ? 'cursor-pointer hover:ring-2 hover:ring-brand-blue/60 hover:z-20' : ''}`}
                  style={{
                    backgroundImage:
                      isStepped && !isGoal
                        ? 'none'
                        : `url(${isGoal ? pathSprite : floorSprite})`,
                    backgroundSize: 'cover',
                    imageRendering: 'pixelated',
                  }}
                >
                  {/* Start Point Marker */}
                  {isStart && !isCatHere && (
                    <div className="absolute inset-1 border-2 border-dashed border-brand-blue/50 rounded flex items-center justify-center pointer-events-none">
                      <span className="font-retro text-[6px] sm:text-[8px] text-brand-blue font-bold opacity-60">
                        START
                      </span>
                    </div>
                  )}

                  {/* Goal Mouse Marker */}
                  {isGoal && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
                      <div className="absolute inset-1 rounded-sm bg-yellow-400/20 border-2 border-yellow-400 animate-pulse" />
                      <PixelMouse
                        label="Mouse goal"
                        className="w-[48%] h-[48%] object-contain filter drop-shadow-[1px_1px_0px_#000]"
                      />
                      <span className="font-retro text-[6px] sm:text-[7px] text-black bg-yellow-300 px-1 py-0.2 rounded font-bold border border-black leading-none">
                        GOAL
                      </span>
                    </div>
                  )}

                  {/* Obstacles Rendering */}
                  {obstacle && !isDoorOpen && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                      {obstacle.type === 'WALL' && (
                        <WallTile x={x} y={y} obstacleMap={obstacleMap} />
                      )}

                      {obstacle.type === 'WATER' && (
                        <img
                          src={waterSprite}
                          alt="Water"
                          draggable={false}
                          className="w-full h-full object-fill [image-rendering:pixelated]"
                        />
                      )}

                      {obstacle.type === 'SPIKE' && (
                        <img
                          src={spikeSprite}
                          alt="Spike trap"
                          draggable={false}
                          className="w-full h-full object-fill [image-rendering:pixelated]"
                        />
                      )}

                      {obstacle.type === 'DOOR' && (
                        <div
                          className={`w-full h-full border-2 border-black flex flex-col items-center justify-center ${
                            obstacle.properties?.doorColor === 'GOLD'
                              ? 'bg-amber-600 text-amber-100'
                              : obstacle.properties?.doorColor === 'SILVER'
                              ? 'bg-slate-500 text-slate-100'
                              : obstacle.properties?.doorColor === 'RED'
                              ? 'bg-rose-700 text-rose-100'
                              : 'bg-indigo-700 text-indigo-100'
                          }`}
                        >
                          <span className="text-xs sm:text-base select-none">🚪</span>
                          <span className="font-retro text-[5px] sm:text-[7px] font-bold uppercase">
                            {obstacle.properties?.doorColor || 'DOOR'}
                          </span>
                        </div>
                      )}

                      {obstacle.type === 'PORTAL' && (
                        <div className="w-full h-full bg-purple-900 border-2 border-black flex flex-col items-center justify-center text-purple-200">
                          <span className="text-xs sm:text-base select-none animate-spin">🌀</span>
                          <span className="font-mono text-[5px] sm:text-[7px] font-bold">
                            {obstacle.properties?.portalTargetX},{obstacle.properties?.portalTargetY}
                          </span>
                        </div>
                      )}

                      {obstacle.type === 'ICE' && (
                        <img
                          src={iceSprite}
                          alt="Ice"
                          draggable={false}
                          className="w-full h-full object-fill [image-rendering:pixelated]"
                        />
                      )}
                    </div>
                  )}

                  {/* Open Door State */}
                  {isDoorOpen && (
                    <div className="absolute inset-1 border-2 border-dashed border-emerald-500 rounded bg-emerald-50/50 flex flex-col items-center justify-center z-10">
                      <span className="text-[10px] sm:text-xs">🔓</span>
                      <span className="font-retro text-[5px] sm:text-[6px] text-emerald-700 font-bold">OPEN</span>
                    </div>
                  )}

                  {/* Collectibles Rendering */}
                  {collectible && !isCatHere && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-15">
                      {collectible.type === 'KEY' ? (
                        <div className="flex flex-col items-center animate-bounce">
                          <img
                            src={keySprite}
                            alt="Key"
                            draggable={false}
                            className="w-[72%] h-[72%] object-contain [image-rendering:pixelated]"
                          />
                          {collectible.color && (
                            <span className="font-retro text-[5px] sm:text-[6px] bg-yellow-400 text-black px-1 rounded border border-black font-bold">
                              {collectible.color}
                            </span>
                          )}
                        </div>
                      ) : (
                        <img
                          src={coinSprite}
                          alt="Coin"
                          draggable={false}
                          className="w-[72%] h-[72%] object-contain [image-rendering:pixelated]"
                        />
                      )}
                    </div>
                  )}

                  {/* Cat Mascot on current tile */}
                  {isCatHere && (
                    <CatSprite
                      direction={catPosition.direction}
                      isJumping={isJumping}
                      isCheering={isCheering}
                      isDizzy={isDizzy}
                    />
                  )}
                </div>
              )
            }),
          )}
        </div>
      </div>
    </div>
  </div>
)
}
