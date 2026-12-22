export function resizeLevelGrid(level, gridWidth, gridHeight) {
  const startConfig = {
    ...level.startConfig,
    x: Math.min(level.startConfig.x, gridWidth - 1),
    y: Math.min(level.startConfig.y, gridHeight - 1),
  }
  let goalConfig = {
    x: Math.min(level.goalConfig.x, gridWidth - 1),
    y: Math.min(level.goalConfig.y, gridHeight - 1),
  }

  if (goalConfig.x === startConfig.x && goalConfig.y === startConfig.y) {
    goalConfig = { x: gridWidth - 1, y: gridHeight - 1 }
    if (goalConfig.x === startConfig.x && goalConfig.y === startConfig.y) {
      goalConfig = { x: 0, y: 0 }
    }
  }

  const occupied = new Set([
    `${startConfig.x},${startConfig.y}`,
    `${goalConfig.x},${goalConfig.y}`,
  ])
  const inBounds = ({ x, y }) => x >= 0 && x < gridWidth && y >= 0 && y < gridHeight
  const obstacles = level.obstacles.filter((obstacle) => {
    const key = `${obstacle.x},${obstacle.y}`
    if (!inBounds(obstacle) || occupied.has(key)) return false
    occupied.add(key)
    return true
  })
  const collectibles = level.collectibles.filter((collectible) => {
    const key = `${collectible.x},${collectible.y}`
    if (!inBounds(collectible) || occupied.has(key)) return false
    occupied.add(key)
    return true
  })

  return {
    ...level,
    gridWidth,
    gridHeight,
    startConfig,
    goalConfig,
    obstacles,
    collectibles,
  }
}
