import { createSlice } from '@reduxjs/toolkit'

try {
  localStorage.removeItem('catabloc_guest_progress')
} catch (err) {
  console.error('Failed to remove legacy guest progress from localStorage:', err)
}

const initialState = {
  byLevel: {},
}

// Clone the code so Immer never freezes the live workspace array held in React state
const cloneCode = (code) => JSON.parse(JSON.stringify(code ?? []))

const guestProgressSlice = createSlice({
  name: 'guestProgress',
  initialState,
  reducers: {
    // In-progress code autosave
    guestCodeSaved: {
      reducer(state, action) {
        const { levelId, savedCode } = action.payload
        if (!levelId) return
        const key = String(levelId)
        const existing = state.byLevel[key] || {
          status: 'UNLOCKED',
          stars: 0,
          bestBlockCount: null,
        }
        state.byLevel[key] = {
          ...existing,
          savedCode,
          updatedAt: new Date().toISOString(),
        }
      },
      prepare: ({ levelId, savedCode }) => ({
        payload: { levelId, savedCode: cloneCode(savedCode) },
      }),
    },

    // Level completed
    guestLevelCompleted: {
      reducer(state, action) {
        const { levelId, stars = 3, blockCount = 0, savedCode = [] } = action.payload
        if (!levelId) return
        const key = String(levelId)
        const existing = state.byLevel[key] || {}

        // Keep the best stars and the lowest block count
        const bestStars = Math.max(stars, existing.stars || 0)
        const bestBlocks = existing.bestBlockCount
          ? Math.min(blockCount, existing.bestBlockCount)
          : blockCount

        state.byLevel[key] = {
          status: 'COMPLETED',
          stars: bestStars,
          bestBlockCount: bestBlocks,
          savedCode: savedCode.length > 0 ? savedCode : existing.savedCode || [],
          updatedAt: new Date().toISOString(),
        }
      },
      prepare: ({ levelId, stars, blockCount, savedCode }) => ({
        payload: { levelId, stars, blockCount, savedCode: cloneCode(savedCode) },
      }),
    },

    guestProgressCleared(state) {
      state.byLevel = {}
    },
  },
})

export const { guestCodeSaved, guestLevelCompleted, guestProgressCleared } =
  guestProgressSlice.actions
export default guestProgressSlice.reducer

export const selectAllGuestProgress = (state) => state.guestProgress.byLevel
export const selectGuestProgress = (state, levelId) =>
  levelId ? state.guestProgress.byLevel[String(levelId)] || null : null
