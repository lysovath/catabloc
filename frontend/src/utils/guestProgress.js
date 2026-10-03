const GUEST_PROGRESS_KEY = 'catabloc_guest_progress'

/**
 * Get all guest progress from localStorage
 * Returns: { [levelId: number]: { status: string, stars: number, bestBlockCount: number, savedCode: any[], updatedAt: string } }
 */
export function getAllGuestProgress() {
  try {
    const raw = localStorage.getItem(GUEST_PROGRESS_KEY)
    if (!raw) return {}
    return JSON.parse(raw) || {}
  } catch (err) {
    console.error('Failed to read guest progress from localStorage:', err)
    return {}
  }
}

/**
 * Get progress for a specific level from localStorage
 */
export function getGuestProgress(levelId) {
  if (!levelId) return null
  const all = getAllGuestProgress()
  return all[String(levelId)] || all[Number(levelId)] || all[levelId] || null
}

/**
 * Save level completion for a guest
 */
export function saveGuestLevelSuccess(levelId, { stars = 3, blockCount = 0, savedCode = [] } = {}) {
  if (!levelId) return
  try {
    const all = getAllGuestProgress()
    const key = String(levelId)
    const existing = all[key] || all[Number(levelId)] || {}

    // Only update stars if new stars are higher or not set
    const bestStars = Math.max(stars, existing.stars || 0)
    const bestBlocks = existing.bestBlockCount
      ? Math.min(blockCount, existing.bestBlockCount)
      : blockCount

    all[key] = {
      status: 'COMPLETED',
      stars: bestStars,
      bestBlockCount: bestBlocks,
      savedCode: savedCode && savedCode.length > 0 ? savedCode : existing.savedCode || [],
      updatedAt: new Date().toISOString(),
    }

    localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(all))
  } catch (err) {
    console.error('Failed to save guest progress to localStorage:', err)
  }
}

/**
 * Save in-progress block code for a guest
 */
export function saveGuestCode(levelId, savedCode) {
  if (!levelId) return
  try {
    const all = getAllGuestProgress()
    const key = String(levelId)
    const existing = all[key] || all[Number(levelId)] || {
      status: 'UNLOCKED',
      stars: 0,
      bestBlockCount: null,
    }

    all[key] = {
      ...existing,
      savedCode,
      updatedAt: new Date().toISOString(),
    }

    localStorage.setItem(GUEST_PROGRESS_KEY, JSON.stringify(all))
  } catch (err) {
    console.error('Failed to save guest code to localStorage:', err)
  }
}

/**
 * Clear guest progress
 */
export function clearGuestProgress() {
  try {
    localStorage.removeItem(GUEST_PROGRESS_KEY)
  } catch (err) {
    console.error('Failed to clear guest progress:', err)
  }
}
