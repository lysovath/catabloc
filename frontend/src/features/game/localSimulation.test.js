import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { simulateLocally } from './localSimulation.js'

const makeLevel = (mapLayout = {}, overrides = {}) => ({
  gridWidth: 5,
  gridHeight: 5,
  startConfig: { x: 0, y: 0, direction: 'EAST' },
  goalConfig: { x: 4, y: 0 },
  mapLayout: { obstacles: [], collectibles: [], ...mapLayout },
  targetBlocks: 5,
  rewardXp: 100,
  ...overrides,
})

describe('guest local simulation', () => {
  it('fails and stops when a jump lands on a fatal obstacle', () => {
    const level = makeLevel({
      obstacles: [{ id: 'wall', type: 'WALL', x: 2, y: 0 }],
    })

    const result = simulateLocally(level, [
      { type: 'JUMP' },
      { type: 'MOVE_FORWARD' },
    ], 2)

    assert.equal(result.isSuccess, false)
    assert.equal(result.traces.at(-1).event, 'FAILED')
    assert.match(result.traces.at(-1).message, /Jump landed on wall/)
    assert.equal(result.traces.length, 2)
  })

  it('fails when a jump lands on water or spikes', () => {
    for (const type of ['WATER', 'SPIKE']) {
      const level = makeLevel({
        obstacles: [{ id: type, type, x: 2, y: 0 }],
      })

      const result = simulateLocally(level, [{ type: 'JUMP' }], 1)

      assert.equal(result.isSuccess, false)
      assert.equal(result.traces.at(-1).event, 'FAILED')
      assert.match(result.traces.at(-1).message, new RegExp(`landed on ${type.toLowerCase()}`))
    }
  })

  it('collects an item on the jump landing tile', () => {
    const level = makeLevel({
      collectibles: [{ id: 'key', type: 'KEY', color: 'GOLD', x: 2, y: 0 }],
    }, {
      goalConfig: { x: 2, y: 0 },
    })

    const result = simulateLocally(level, [{ type: 'JUMP' }], 1)

    assert.equal(result.isSuccess, true)
    assert.deepEqual(result.traces[1].inventory, ['KEY_GOLD'])
    assert.deepEqual(result.collectedItems, ['key'])
  })

  it('requires a color-compatible key to pass a colored door', () => {
    const level = makeLevel({
      obstacles: [{
        id: 'red-door',
        type: 'DOOR',
        x: 1,
        y: 0,
        properties: { doorColor: 'RED' },
      }],
      collectibles: [{ id: 'blue-key', type: 'KEY', color: 'BLUE', x: 0, y: 0 }],
    }, {
      goalConfig: { x: 1, y: 0 },
    })

    const result = simulateLocally(level, [{ type: 'MOVE_FORWARD' }], 1)

    assert.equal(result.isSuccess, false)
    assert.match(result.traces.at(-1).message, /locked/)
    assert.deepEqual(result.traces.at(-1).inventory, ['KEY_BLUE'])
  })

  it('opens a colored door with a matching key', () => {
    const level = makeLevel({
      obstacles: [{
        id: 'red-door',
        type: 'DOOR',
        x: 1,
        y: 0,
        properties: { doorColor: 'RED' },
      }],
      collectibles: [{ id: 'red-key', type: 'KEY', color: 'RED', x: 0, y: 0 }],
    }, {
      goalConfig: { x: 1, y: 0 },
    })

    const result = simulateLocally(level, [{ type: 'MOVE_FORWARD' }], 1)

    assert.equal(result.isSuccess, true)
    assert.deepEqual(result.traces.at(-1).inventory, [])
  })

  it('collects an item on the start tile before executing blocks', () => {
    const level = makeLevel({
      collectibles: [{ id: 'start-coin', type: 'COIN', x: 0, y: 0 }],
    })

    const result = simulateLocally(level, [{ type: 'COLLECT' }], 1)

    assert.deepEqual(result.traces[1].inventory, ['COIN'])
    assert.deepEqual(result.collectedItems, ['start-coin'])
  })

  it('teleports through portals and collects on the destination tile', () => {
    const level = makeLevel({
      obstacles: [{
        id: 'portal',
        type: 'PORTAL',
        x: 1,
        y: 0,
        properties: { portalTargetX: 3, portalTargetY: 3 },
      }],
      collectibles: [{ id: 'coin', type: 'COIN', x: 3, y: 3 }],
    }, {
      goalConfig: { x: 4, y: 3 },
    })

    const result = simulateLocally(level, [
      { type: 'MOVE_FORWARD' },
      { type: 'MOVE_FORWARD' },
    ], 2)

    assert.equal(result.isSuccess, true)
    assert.equal(result.traces[1].event, 'TELEPORTED')
    assert.deepEqual(result.traces[2].inventory, ['COIN'])
    assert.deepEqual(result.collectedItems, ['coin'])
  })

  it('uses the server default of one iteration for REPEAT', () => {
    const level = makeLevel({}, { goalConfig: { x: 1, y: 0 } })

    const result = simulateLocally(level, [{
      type: 'REPEAT',
      body: [{ type: 'MOVE_FORWARD' }],
    }], 2)

    assert.equal(result.isSuccess, true)
    assert.equal(result.stepsTaken, 1)
  })
})
