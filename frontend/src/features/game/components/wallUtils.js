import wallHorizontal from '../../../assets/wall/horizontal.png'
import wallVertical from '../../../assets/wall/vertical.png'
import wallTopLeft from '../../../assets/wall/top-left-corner.png'
import wallTopRight from '../../../assets/wall/top-right-corner.png'
import wallBottomLeft from '../../../assets/wall/bottom-left-corner.png'
import wallBottomRight from '../../../assets/wall/bottom-right-corner.png'
import wallCross from '../../../assets/wall/cross.png'
import wallNES from '../../../assets/wall/NES-join.png'
import wallNEW from '../../../assets/wall/NEW-join.png'
import wallNSW from '../../../assets/wall/NSW-join.png'
import wallWES from '../../../assets/wall/WES-join.png'

export {
  wallHorizontal,
  wallVertical,
  wallTopLeft,
  wallTopRight,
  wallBottomLeft,
  wallBottomRight,
  wallCross,
  wallNES,
  wallNEW,
  wallNSW,
  wallWES,
}

/**
 * Resolves the appropriate wall sprite based on cardinal neighbor connectivity (Auto-Tiling).
 *
 * @param {number} x - Column coordinate
 * @param {number} y - Row coordinate
 * @param {Map<string, Object>} obstacleMap - Lookup map of obstacles keyed by "x,y"
 * @returns {string} Image source URL
 */
export function resolveWallSprite(x, y, obstacleMap) {
  if (!obstacleMap) return wallHorizontal

  const hasWallAt = (col, row) => obstacleMap.get(`${col},${row}`)?.type === 'WALL'

  const hasN = hasWallAt(x, y - 1)
  const hasS = hasWallAt(x, y + 1)
  const hasE = hasWallAt(x + 1, y)
  const hasW = hasWallAt(x - 1, y)

  // 1. 4-Way Cross Intersection
  if (hasN && hasS && hasE && hasW) {
    return wallCross
  }

  // 2. 3-Way T-Junctions
  // Connects North, East, South (West is open)
  if (hasN && hasE && hasS && !hasW) {
    return wallNES
  }
  // Connects North, East, West (South is open)
  if (hasN && hasE && hasW && !hasS) {
    return wallNEW
  }
  // Connects North, South, West (East is open)
  if (hasN && hasS && hasW && !hasE) {
    return wallNSW
  }
  // Connects West, East, South (North is open)
  if (hasW && hasE && hasS && !hasN) {
    return wallWES
  }

  // 3. 2-Way Corners (2 orthogonal neighbors)
  // Top-left outer corner: connects East and South
  if (hasE && hasS && !hasN && !hasW) {
    return wallTopLeft
  }
  // Top-right outer corner: connects West and South
  if (hasW && hasS && !hasN && !hasE) {
    return wallTopRight
  }
  // Bottom-left outer corner: connects East and North
  if (hasE && hasN && !hasS && !hasW) {
    return wallBottomLeft
  }
  // Bottom-right outer corner: connects West and North
  if (hasW && hasN && !hasS && !hasE) {
    return wallBottomRight
  }

  // 4. Pure Vertical connections (both North & South, or single vertical stub)
  if ((hasN || hasS) && !hasE && !hasW) {
    return wallVertical
  }

  // 5. Pure Horizontal connections (both East & West, or single horizontal stub)
  if ((hasE || hasW) && !hasN && !hasS) {
    return wallHorizontal
  }

  // 6. Default fallback (e.g. isolated wall block)
  return wallHorizontal
}
