import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resizeLevelGrid } from './levelEditorUtils.js'

describe('level editor grid resizing', () => {
  it('removes obstacles and collectibles that overlap the clamped goal', () => {
    const level = {
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 0, y: 0, direction: 'EAST' },
      goalConfig: { x: 4, y: 4 },
      obstacles: [{ id: 'wall', type: 'WALL', x: 2, y: 2 }],
      collectibles: [{ id: 'coin', type: 'COIN', x: 1, y: 1 }],
    }

    const resized = resizeLevelGrid(level, 3, 3)

    assert.deepEqual(resized.goalConfig, { x: 2, y: 2 })
    assert.deepEqual(resized.obstacles, [])
    assert.deepEqual(resized.collectibles, [{ id: 'coin', type: 'COIN', x: 1, y: 1 }])
  })

  it('keeps start and goal distinct and removes overlapping map objects', () => {
    const level = {
      gridWidth: 5,
      gridHeight: 5,
      startConfig: { x: 4, y: 4, direction: 'NORTH' },
      goalConfig: { x: 3, y: 3 },
      obstacles: [
        { id: 'start-wall', type: 'WALL', x: 2, y: 2 },
        { id: 'goal-wall', type: 'WALL', x: 2, y: 1 },
      ],
      collectibles: [
        { id: 'overlap-coin', type: 'COIN', x: 2, y: 1 },
        { id: 'coin', type: 'COIN', x: 1, y: 1 },
      ],
    }

    const resized = resizeLevelGrid(level, 3, 3)
    const startKey = `${resized.startConfig.x},${resized.startConfig.y}`
    const goalKey = `${resized.goalConfig.x},${resized.goalConfig.y}`
    const objectKeys = [...resized.obstacles, ...resized.collectibles]
      .map(({ x, y }) => `${x},${y}`)

    assert.notEqual(startKey, goalKey)
    assert.equal(objectKeys.includes(startKey), false)
    assert.equal(objectKeys.includes(goalKey), false)
    assert.equal(new Set(objectKeys).size, objectKeys.length)
    assert.deepEqual(resized.startConfig, { x: 2, y: 2, direction: 'NORTH' })
  })
})
