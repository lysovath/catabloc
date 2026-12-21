const DIRECTION_ORDER = ['NORTH', 'EAST', 'SOUTH', 'WEST']
const DIRECTION_VECTORS = {
  NORTH: { dx: 0, dy: -1 },
  EAST: { dx: 1, dy: 0 },
  SOUTH: { dx: 0, dy: 1 },
  WEST: { dx: -1, dy: 0 },
}
const MAX_STEPS = 500

export function simulateLocally(level, instructions, blockCount) {
  const gridWidth = level.gridWidth || 5
  const gridHeight = level.gridHeight || 5
  const startConfig = level.startConfig || { x: 0, y: 0, direction: 'EAST' }
  const goalConfig = level.goalConfig || { x: gridWidth - 1, y: gridHeight - 1 }
  const obstacles = level.mapLayout?.obstacles || []
  const collectibles = level.mapLayout?.collectibles || []

  let currentX = startConfig.x
  let currentY = startConfig.y
  let currentDir = startConfig.direction
  let stepsCount = 0
  let isTerminated = false
  let failureReason
  const inventory = []
  const collectedItemIds = new Set()
  const openedDoorIds = new Set()
  const traces = [{
    step: 0,
    action: 'START',
    x: currentX,
    y: currentY,
    direction: currentDir,
    inventory: [...inventory],
    event: 'MOVED',
    message: 'Started level simulation',
  }]

  const collectTileItems = (x, y) => {
    const newlyCollected = []
    for (const item of collectibles) {
      if (item.x === x && item.y === y && !collectedItemIds.has(item.id)) {
        collectedItemIds.add(item.id)
        const itemTag = item.color ? `${item.type}_${item.color}` : item.type
        inventory.push(itemTag)
        newlyCollected.push(itemTag)
      }
    }
    return newlyCollected
  }

  const fail = (action, x, y, message, blockId = null) => {
    isTerminated = true
    failureReason = message
    traces.push({
      step: stepsCount,
      action,
      x,
      y,
      direction: currentDir,
      inventory: [...inventory],
      blockId,
      event: 'FAILED',
      message,
    })
  }

  collectTileItems(currentX, currentY)

  const evaluateCondition = (condition, negate = false) => {
    if (!condition) return false

    const vector = DIRECTION_VECTORS[currentDir]
    const aheadX = currentX + vector.dx
    const aheadY = currentY + vector.dy
    const inBounds = aheadX >= 0 && aheadX < gridWidth && aheadY >= 0 && aheadY < gridHeight
    const obstacleAhead = inBounds
      ? obstacles.find((obstacle) => obstacle.x === aheadX && obstacle.y === aheadY)
      : null
    let result = false

    switch (condition) {
      case 'PATH_AHEAD':
        result = inBounds && (
          !obstacleAhead ||
          (obstacleAhead.type === 'DOOR' && openedDoorIds.has(obstacleAhead.id)) ||
          obstacleAhead.type === 'PORTAL' ||
          obstacleAhead.type === 'ICE'
        )
        break
      case 'OBSTACLE_AHEAD':
        result = !inBounds || Boolean(
          obstacleAhead && (obstacleAhead.type !== 'DOOR' || !openedDoorIds.has(obstacleAhead.id)),
        )
        break
      case 'WATER_AHEAD':
        result = inBounds && obstacleAhead?.type === 'WATER'
        break
      case 'SPIKE_AHEAD':
        result = inBounds && obstacleAhead?.type === 'SPIKE'
        break
      case 'ITEM_PRESENT':
        result = collectibles.some(
          (item) => item.x === currentX && item.y === currentY && !collectedItemIds.has(item.id),
        )
        break
      case 'HAS_KEY':
        result = inventory.some((item) => item.startsWith('KEY'))
        break
      case 'NOT_AT_GOAL':
        result = currentX !== goalConfig.x || currentY !== goalConfig.y
        break
      case 'AT_GOAL':
        result = currentX === goalConfig.x && currentY === goalConfig.y
        break
      default:
        break
    }

    return negate ? !result : result
  }

  const exec = (instruction) => {
    if (isTerminated) return

    if (stepsCount >= MAX_STEPS) {
      fail(
        instruction.type,
        currentX,
        currentY,
        'Execution exceeded safety limit (500 steps). Check for infinite loops.',
        instruction.id,
      )
      return
    }

    switch (instruction.type) {
      case 'TURN_LEFT':
      case 'TURN_RIGHT': {
        stepsCount++
        const directionIndex = DIRECTION_ORDER.indexOf(currentDir)
        const turn = instruction.type === 'TURN_LEFT' ? 3 : 1
        currentDir = DIRECTION_ORDER[(directionIndex + turn) % DIRECTION_ORDER.length]
        traces.push({
          step: stepsCount,
          action: instruction.type,
          blockId: instruction.id,
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: 'TURNED',
          message: `Turned ${instruction.type === 'TURN_LEFT' ? 'left' : 'right'} to face ${currentDir}`,
        })
        break
      }

      case 'MOVE_FORWARD': {
        stepsCount++
        const vector = DIRECTION_VECTORS[currentDir]
        const nextX = currentX + vector.dx
        const nextY = currentY + vector.dy

        if (nextX < 0 || nextX >= gridWidth || nextY < 0 || nextY >= gridHeight) {
          fail('MOVE_FORWARD', nextX, nextY, `Fell off the grid at (${nextX}, ${nextY})!`, instruction.id)
          return
        }

        const obstacle = obstacles.find((item) => item.x === nextX && item.y === nextY)
        if (obstacle?.type === 'WALL') {
          fail('MOVE_FORWARD', nextX, nextY, `Ran into a wall at (${nextX}, ${nextY})!`, instruction.id)
          return
        }
        if (obstacle?.type === 'DOOR' && !openedDoorIds.has(obstacle.id)) {
          const requiredColor = obstacle.properties?.doorColor
          const keyIndex = inventory.findIndex((key) => (
            requiredColor ? key === `KEY_${requiredColor}` || key === 'KEY' : key.startsWith('KEY')
          ))
          if (keyIndex < 0) {
            fail('MOVE_FORWARD', nextX, nextY, `Door at (${nextX}, ${nextY}) is locked. Find a key first!`, instruction.id)
            return
          }
          inventory.splice(keyIndex, 1)
          openedDoorIds.add(obstacle.id)
        }
        if (obstacle?.type === 'WATER') {
          fail('MOVE_FORWARD', nextX, nextY, `Fell into water at (${nextX}, ${nextY})!`, instruction.id)
          return
        }
        if (obstacle?.type === 'SPIKE') {
          fail('MOVE_FORWARD', nextX, nextY, `Stepped on spikes at (${nextX}, ${nextY})!`, instruction.id)
          return
        }
        if (obstacle?.type === 'PORTAL') {
          const targetX = obstacle.properties?.portalTargetX
          const targetY = obstacle.properties?.portalTargetY
          if (
            targetX !== undefined &&
            targetY !== undefined &&
            targetX >= 0 &&
            targetX < gridWidth &&
            targetY >= 0 &&
            targetY < gridHeight
          ) {
            currentX = targetX
            currentY = targetY
            traces.push({
              step: stepsCount,
              action: 'MOVE_FORWARD',
              blockId: instruction.id,
              x: currentX,
              y: currentY,
              direction: currentDir,
              inventory: [...inventory],
              event: 'TELEPORTED',
              message: `Teleported through portal to (${currentX}, ${currentY})`,
            })
            collectTileItems(currentX, currentY)
            return
          }
        }

        currentX = nextX
        currentY = nextY
        collectTileItems(currentX, currentY)
        const atGoal = currentX === goalConfig.x && currentY === goalConfig.y
        traces.push({
          step: stepsCount,
          action: 'MOVE_FORWARD',
          blockId: instruction.id,
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: atGoal ? 'GOAL_REACHED' : 'MOVED',
          message: atGoal ? 'Reached the goal!' : `Moved forward to (${currentX}, ${currentY})`,
        })
        break
      }

      case 'JUMP': {
        stepsCount++
        const vector = DIRECTION_VECTORS[currentDir]
        const landingX = currentX + vector.dx * 2
        const landingY = currentY + vector.dy * 2
        if (
          landingX < 0 ||
          landingX >= gridWidth ||
          landingY < 0 ||
          landingY >= gridHeight
        ) {
          fail('JUMP', landingX, landingY, `Jumped off the grid at (${landingX}, ${landingY})!`, instruction.id)
          return
        }

        const obstacle = obstacles.find((item) => item.x === landingX && item.y === landingY)
        if (obstacle && ['WALL', 'WATER', 'SPIKE'].includes(obstacle.type)) {
          fail(
            'JUMP',
            landingX,
            landingY,
            `Jump landed on ${obstacle.type.toLowerCase()} at (${landingX}, ${landingY})!`,
            instruction.id,
          )
          return
        }

        currentX = landingX
        currentY = landingY
        collectTileItems(currentX, currentY)
        const atGoal = currentX === goalConfig.x && currentY === goalConfig.y
        traces.push({
          step: stepsCount,
          action: 'JUMP',
          blockId: instruction.id,
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: atGoal ? 'GOAL_REACHED' : 'JUMPED',
          message: atGoal ? 'Jumped onto the goal!' : `Jumped to (${currentX}, ${currentY})`,
        })
        break
      }

      case 'COLLECT': {
        stepsCount++
        const collected = collectTileItems(currentX, currentY)
        traces.push({
          step: stepsCount,
          action: 'COLLECT',
          blockId: instruction.id,
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: 'COLLECTED',
          message: collected.length > 0
            ? `Collected: ${collected.join(', ')}`
            : 'Nothing to collect here',
        })
        break
      }

      case 'REPEAT': {
        const count = Math.max(0, Math.min(instruction.count ?? 1, 50))
        for (let i = 0; i < count; i++) {
          for (const child of instruction.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }

      case 'WHILE': {
        let loopCount = 0
        while (evaluateCondition(instruction.condition, instruction.negateCondition)) {
          loopCount++
          if (loopCount > 200 || stepsCount >= MAX_STEPS) {
            fail(
              'WHILE',
              currentX,
              currentY,
              'Execution exceeded safety limit in WHILE loop. Check condition for infinite loop.',
              instruction.id,
            )
            return
          }
          for (const child of instruction.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }

      case 'IF': {
        if (evaluateCondition(instruction.condition, instruction.negateCondition)) {
          for (const child of instruction.thenBody || instruction.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }

      case 'IF_ELSE': {
        const branch = evaluateCondition(instruction.condition, instruction.negateCondition)
          ? instruction.thenBody || instruction.body || []
          : instruction.elseBody || []
        for (const child of branch) {
          exec(child)
          if (isTerminated) return
        }
        break
      }

      default:
        break
    }
  }

  for (const instruction of instructions) {
    exec(instruction)
    if (isTerminated) break
  }

  const reachedGoal = currentX === goalConfig.x && currentY === goalConfig.y
  const isSuccess = !isTerminated && reachedGoal
  if (!isSuccess && !failureReason) {
    failureReason = `Execution finished without reaching goal (${goalConfig.x}, ${goalConfig.y}). Stopped at (${currentX}, ${currentY}).`
  }

  return {
    isSuccess,
    stepsTaken: stepsCount,
    finalPosition: { x: currentX, y: currentY, direction: currentDir },
    errorReason: isSuccess ? undefined : failureReason,
    traces,
    collectedItems: Array.from(collectedItemIds),
    stars: calculateStars(level, blockCount, isSuccess),
    xpAwarded: isSuccess ? level.rewardXp || 100 : 0,
  }
}

export function calculateStars(level, blockCount, isSuccess) {
  if (!isSuccess) return 0
  if (level.targetBlocks && blockCount <= level.targetBlocks) return 3
  if (level.maxBlocks && blockCount <= level.maxBlocks) return 2
  if (level.targetBlocks && blockCount <= level.targetBlocks + 2) return 2
  return 1
}
