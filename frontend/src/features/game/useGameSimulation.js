import { useState, useEffect, useRef, useCallback } from 'react'
import { serializeAst, countTotalBlocks } from './components/astUtils'
import { useSubmitLevelMutation } from '../../services/api'

/**
 * useGameSimulation Hook
 * Controls deterministic code simulation, step trace playback, mascot physics, and level completion.
 */
export function useGameSimulation({
  level,
  blocks = [],
  isAuthenticated = false,
}) {
  const [submitLevel] = useSubmitLevelMutation()
  const [simulationState, setSimulationState] = useState('IDLE') // 'IDLE' | 'RUNNING' | 'PAUSED' | 'FINISHED' | 'FAILED'
  const [traces, setTraces] = useState([])
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [speed, setSpeed] = useState(1)
  const [isExecuting, setIsExecuting] = useState(false)

  // Mascot & Board Playback States
  const [catPosition, setCatPosition] = useState({
    x: level?.startConfig?.x ?? 0,
    y: level?.startConfig?.y ?? 0,
    direction: level?.startConfig?.direction ?? 'NORTH',
  })
  const [inventory, setInventory] = useState([])
  const [openedDoors, setOpenedDoors] = useState([])
  const [collectedItemIds, setCollectedItemIds] = useState([])
  const [isJumping, setIsJumping] = useState(false)
  const [isCheering, setIsCheering] = useState(false)
  const [isDizzy, setIsDizzy] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  // Victory Result State
  const [successData, setSuccessData] = useState(null)
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false)

  // Active step instruction for block highlighting
  const [activeStepAction, setActiveStepAction] = useState(null)

  const timerRef = useRef(null)

  // Reset to initial starting coordinates whenever level changes
  const resetToStart = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setSimulationState('IDLE')
    setTraces([])
    setCurrentStepIndex(0)
    setCatPosition({
      x: level?.startConfig?.x ?? 0,
      y: level?.startConfig?.y ?? 0,
      direction: level?.startConfig?.direction ?? 'NORTH',
    })
    setInventory([])
    setOpenedDoors([])
    setCollectedItemIds([])
    setIsJumping(false)
    setIsCheering(false)
    setIsDizzy(false)
    setErrorMessage(null)
    setActiveStepAction(null)
    setIsSuccessModalOpen(false)
  }, [level])

  useEffect(() => {
    const timer = setTimeout(() => {
      resetToStart()
    }, 0)
    return () => clearTimeout(timer)
  }, [level?.id, resetToStart])

  // Apply a single trace to the visual board
  const applyTrace = useCallback((trace, previousTrace = null) => {
    if (!trace) return

    setCatPosition({
      x: trace.x,
      y: trace.y,
      direction: trace.direction,
    })

    if (trace.inventory) {
      setInventory(trace.inventory)
    }

    const previousInventoryCounts = new Map()
    for (const item of previousTrace?.inventory || []) {
      previousInventoryCounts.set(item, (previousInventoryCounts.get(item) || 0) + 1)
    }

    const newlyCollectedCounts = new Map()
    for (const item of trace.inventory || []) {
      const previousCount = previousInventoryCounts.get(item) || 0
      if (previousCount > 0) {
        previousInventoryCounts.set(item, previousCount - 1)
      } else {
        newlyCollectedCounts.set(item, (newlyCollectedCounts.get(item) || 0) + 1)
      }
    }

    if (newlyCollectedCounts.size > 0) {
      const collectibles = level?.mapLayout?.collectibles || []
      const collectedAtPosition = []
      for (const item of collectibles) {
        if (item.x !== trace.x || item.y !== trace.y) continue

        const itemTag = item.color ? `${item.type}_${item.color}` : item.type
        const remainingCount = newlyCollectedCounts.get(itemTag) || 0
        if (remainingCount > 0) {
          collectedAtPosition.push(item.id)
          newlyCollectedCounts.set(itemTag, remainingCount - 1)
        }
      }

      if (collectedAtPosition.length > 0) {
        setCollectedItemIds((previousIds) => {
          const nextIds = [...previousIds]
          for (const id of collectedAtPosition) {
            if (!nextIds.includes(id)) nextIds.push(id)
          }
          return nextIds.length === previousIds.length ? previousIds : nextIds
        })
      }
    }

    setActiveStepAction(trace.action)

    // Action-specific animations
    if (trace.action === 'JUMP') {
      setIsJumping(true)
      setTimeout(() => setIsJumping(false), 250)
    }

    if (trace.event === 'FAILED') {
      setIsDizzy(true)
      setErrorMessage(trace.message || 'Simulation failed!')
      setSimulationState('FAILED')
    }
  }, [level])

  // Step-by-step trace playback interval
  useEffect(() => {
    if (simulationState !== 'RUNNING') {
      if (timerRef.current) clearTimeout(timerRef.current)
      return
    }

    if (currentStepIndex >= traces.length) {
      const finishTimer = setTimeout(() => {
        setSimulationState('FINISHED')
      }, 0)
      return () => clearTimeout(finishTimer)
    }

    const stepDelay = Math.max(80, Math.floor(400 / speed))
    timerRef.current = setTimeout(() => {
      const nextIndex = currentStepIndex + 1
      if (nextIndex < traces.length) {
        setCurrentStepIndex(nextIndex)
        const trace = traces[nextIndex]
        applyTrace(trace, traces[currentStepIndex])

        if (trace.event === 'FAILED') {
          setSimulationState('FAILED')
        }
      } else {
        // Reached end of traces
        if (successData?.isSuccess) {
          setSimulationState('FINISHED')
          setIsCheering(true)
          setIsSuccessModalOpen(true)
        } else {
          setSimulationState('FINISHED')
        }
      }
    }, stepDelay)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [simulationState, currentStepIndex, traces, speed, applyTrace, successData])

  // Execute or submit code
  const runSimulation = useCallback(async ({ stepOnce = false } = {}) => {
    if (!level) return
    const serializedCode = serializeAst(blocks)
    const blockCount = countTotalBlocks(blocks)

    if (serializedCode.length === 0) {
      setErrorMessage('Workspace is empty! Drag blocks from the toolbox before running.')
      setSimulationState('FAILED')
      return
    }

    setErrorMessage(null)
    setIsDizzy(false)
    setIsCheering(false)
    setIsExecuting(true)
    setCollectedItemIds([])

    try {
      let simResult = null

      if (isAuthenticated) {
        // Submit to backend (token + 401 refresh handled by the RTK Query base query)
        simResult = await submitLevel({
          levelId: level.id,
          code: serializedCode,
          blockCount,
        }).unwrap()
      } else {
        // Client-side fallback preview if not authenticated
        simResult = simulateLocally(level, serializedCode, blockCount)
      }

      const simulationTraces = simResult.traces || []
      setTraces(simulationTraces)
      setCurrentStepIndex(0)
      const resultData = {
        isSuccess: simResult.isSuccess,
        stars: simResult.stars ?? calculateStars(level, blockCount, simResult.isSuccess),
        xpAwarded: simResult.xpAwarded ?? (simResult.isSuccess ? (level.rewardXp || 100) : 0),
        stepsTaken: simResult.stepsTaken ?? (simResult.traces ? simResult.traces.length - 1 : 0),
        blocksUsed: blockCount,
        targetBlocks: level.targetBlocks || 5,
        nextLevelId: simResult.nextLevelId ?? level.nextLevelId ?? null,
      }
      setSuccessData(resultData)

      // Start from trace 0
      if (simulationTraces.length > 0) {
        applyTrace(simulationTraces[0])
      }

      if (stepOnce) {
        const nextTrace = simulationTraces[1]
        if (nextTrace) {
          setCurrentStepIndex(1)
          applyTrace(nextTrace, simulationTraces[0])
        }

        if (nextTrace?.event === 'FAILED') {
          setSimulationState('FAILED')
        } else if (simulationTraces.length <= 2) {
          setSimulationState('FINISHED')
          if (resultData.isSuccess) {
            setIsCheering(true)
            setIsSuccessModalOpen(true)
          }
        } else {
          setSimulationState('PAUSED')
        }
      } else {
        setSimulationState('RUNNING')
      }
    } catch (err) {
      setErrorMessage(err.message || 'Error executing simulation')
      setSimulationState('FAILED')
    } finally {
      setIsExecuting(false)
    }
  }, [level, blocks, isAuthenticated, submitLevel, applyTrace])

  // Controls
  const pause = useCallback(() => {
    if (simulationState === 'RUNNING') {
      setSimulationState('PAUSED')
    }
  }, [simulationState])

  const resume = useCallback(() => {
    if (simulationState === 'PAUSED') {
      setSimulationState('RUNNING')
    }
  }, [simulationState])

  const stepForward = useCallback(async () => {
    if (simulationState === 'IDLE') {
      await runSimulation({ stepOnce: true })
      return
    }

    if (simulationState !== 'PAUSED' || currentStepIndex + 1 >= traces.length) return

    const nextIdx = currentStepIndex + 1
    const nextTrace = traces[nextIdx]
    setCurrentStepIndex(nextIdx)
    applyTrace(nextTrace, traces[currentStepIndex])

    if (nextTrace?.event === 'FAILED') return
    if (nextIdx === traces.length - 1) {
      setSimulationState('FINISHED')
      if (successData?.isSuccess) {
        setIsCheering(true)
        setIsSuccessModalOpen(true)
      }
    }
  }, [simulationState, currentStepIndex, traces, applyTrace, runSimulation, successData])

  return {
    simulationState,
    traces,
    currentStepIndex,
    speed,
    catPosition,
    inventory,
    openedDoors,
    collectedItemIds,
    isJumping,
    isCheering,
    isDizzy,
    errorMessage,
    successData,
    isSuccessModalOpen,
    isExecuting,
    activeStepAction,
    setIsSuccessModalOpen,
    runSimulation,
    pause,
    resume,
    stepForward,
    resetToStart,
    setSpeed,
  }
}

// ======================== LOCAL SIMULATOR FALLBACK ========================
// Mirrors SimulationEngine logic for unauthenticated guest preview
function calculateStars(level, blockCount, isSuccess) {
  if (!isSuccess) return 0

  if (level.targetBlocks && blockCount <= level.targetBlocks) return 3
  if (level.maxBlocks && blockCount <= level.maxBlocks) return 2
  if (level.targetBlocks && blockCount <= level.targetBlocks + 2) return 2
  return 1
}

function simulateLocally(level, instructions, blockCount) {
  const gridWidth = level.gridWidth || 5
  const gridHeight = level.gridHeight || 5
  const startConfig = level.startConfig || { x: 0, y: 0, direction: 'EAST' }
  const goalConfig = level.goalConfig || { x: gridWidth - 1, y: gridHeight - 1 }
  const obstacles = level.mapLayout?.obstacles || []
  const collectibles = level.mapLayout?.collectibles || []

  const DIRECTION_ORDER = ['NORTH', 'EAST', 'SOUTH', 'WEST']
  const DIRECTION_VECTORS = {
    NORTH: { dx: 0, dy: -1 },
    EAST: { dx: 1, dy: 0 },
    SOUTH: { dx: 0, dy: 1 },
    WEST: { dx: -1, dy: 0 },
  }

  let currentX = startConfig.x
  let currentY = startConfig.y
  let currentDir = startConfig.direction
  let stepsCount = 0
  let isTerminated = false
  let failureReason = null
  const inventory = []
  const collectedIds = new Set()
  const openedDoorIds = new Set()
  const traces = []

  traces.push({
    step: 0,
    action: 'START',
    x: currentX,
    y: currentY,
    direction: currentDir,
    inventory: [...inventory],
    event: 'MOVED',
    message: 'Started simulation',
  })

  // Helper: evaluate condition
  const evaluateCondition = (cond, negate = false) => {
    if (!cond) return false
    const vec = DIRECTION_VECTORS[currentDir]
    const aheadX = currentX + vec.dx
    const aheadY = currentY + vec.dy
    const inBounds = aheadX >= 0 && aheadX < gridWidth && aheadY >= 0 && aheadY < gridHeight
    const obs = inBounds ? obstacles.find((o) => o.x === aheadX && o.y === aheadY) : null
    let res

    switch (cond) {
      case 'PATH_AHEAD':
        res = inBounds && (!obs || (obs.type === 'DOOR' && openedDoorIds.has(obs.id)) || obs.type === 'PORTAL' || obs.type === 'ICE')
        break
      case 'OBSTACLE_AHEAD':
        res = !inBounds || (obs && (obs.type !== 'DOOR' || !openedDoorIds.has(obs.id)))
        break
      case 'WATER_AHEAD':
        res = inBounds && obs?.type === 'WATER'
        break
      case 'SPIKE_AHEAD':
        res = inBounds && obs?.type === 'SPIKE'
        break
      case 'ITEM_PRESENT':
        res = collectibles.some((c) => c.x === currentX && c.y === currentY && !collectedIds.has(c.id))
        break
      case 'HAS_KEY':
        res = inventory.some((item) => item.startsWith('KEY'))
        break
      case 'NOT_AT_GOAL':
        res = currentX !== goalConfig.x || currentY !== goalConfig.y
        break
      case 'AT_GOAL':
        res = currentX === goalConfig.x && currentY === goalConfig.y
        break
      default:
        res = false
    }
    return negate ? !res : res
  }

  const exec = (inst) => {
    if (isTerminated || stepsCount >= 500) {
      if (stepsCount >= 500 && !isTerminated) {
        isTerminated = true
        failureReason = 'Execution exceeded 500 steps limit.'
      }
      return
    }

    switch (inst.type) {
      case 'TURN_LEFT': {
        stepsCount++
        const idx = DIRECTION_ORDER.indexOf(currentDir)
        currentDir = DIRECTION_ORDER[(idx + 3) % 4]
        traces.push({
          step: stepsCount,
          action: 'TURN_LEFT',
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: 'TURNED',
          message: `Turned left to face ${currentDir}`,
        })
        break
      }
      case 'TURN_RIGHT': {
        stepsCount++
        const idx = DIRECTION_ORDER.indexOf(currentDir)
        currentDir = DIRECTION_ORDER[(idx + 1) % 4]
        traces.push({
          step: stepsCount,
          action: 'TURN_RIGHT',
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: 'TURNED',
          message: `Turned right to face ${currentDir}`,
        })
        break
      }
      case 'MOVE_FORWARD': {
        stepsCount++
        const vec = DIRECTION_VECTORS[currentDir]
        const nx = currentX + vec.dx
        const ny = currentY + vec.dy
        if (nx < 0 || nx >= gridWidth || ny < 0 || ny >= gridHeight) {
          isTerminated = true
          failureReason = `Fell off the grid at (${nx}, ${ny})!`
          traces.push({
            step: stepsCount,
            action: 'MOVE_FORWARD',
            x: nx,
            y: ny,
            direction: currentDir,
            inventory: [...inventory],
            event: 'FAILED',
            message: failureReason,
          })
          return
        }

        const obs = obstacles.find((o) => o.x === nx && o.y === ny)
        if (obs) {
          if (obs.type === 'WALL' || obs.type === 'WATER' || obs.type === 'SPIKE') {
            isTerminated = true
            failureReason = `Ran into ${obs.type.toLowerCase()} at (${nx}, ${ny})!`
            traces.push({
              step: stepsCount,
              action: 'MOVE_FORWARD',
              x: nx,
              y: ny,
              direction: currentDir,
              inventory: [...inventory],
              event: 'FAILED',
              message: failureReason,
            })
            return
          }
          if (obs.type === 'DOOR' && !openedDoorIds.has(obs.id)) {
            const keyIdx = inventory.findIndex((k) => k.startsWith('KEY'))
            if (keyIdx !== -1) {
              inventory.splice(keyIdx, 1)
              openedDoorIds.add(obs.id)
            } else {
              isTerminated = true
              failureReason = `Door at (${nx}, ${ny}) is locked! Find a key first.`
              traces.push({
                step: stepsCount,
                action: 'MOVE_FORWARD',
                x: nx,
                y: ny,
                direction: currentDir,
                inventory: [...inventory],
                event: 'FAILED',
                message: failureReason,
              })
              return
            }
          }
        }

        currentX = nx
        currentY = ny
        // Auto pick items
        for (const col of collectibles) {
          if (col.x === currentX && col.y === currentY && !collectedIds.has(col.id)) {
            collectedIds.add(col.id)
            inventory.push(col.color ? `${col.type}_${col.color}` : col.type)
          }
        }

        const atGoal = currentX === goalConfig.x && currentY === goalConfig.y
        traces.push({
          step: stepsCount,
          action: 'MOVE_FORWARD',
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: atGoal ? 'GOAL_REACHED' : 'MOVED',
          message: atGoal ? 'Reached the goal!' : `Moved to (${currentX}, ${currentY})`,
        })
        break
      }
      case 'JUMP': {
        stepsCount++
        const vec = DIRECTION_VECTORS[currentDir]
        const lx = currentX + vec.dx * 2
        const ly = currentY + vec.dy * 2
        if (lx < 0 || lx >= gridWidth || ly < 0 || ly >= gridHeight) {
          isTerminated = true
          failureReason = `Jumped off the grid at (${lx}, ${ly})!`
          traces.push({
            step: stepsCount,
            action: 'JUMP',
            x: lx,
            y: ly,
            direction: currentDir,
            inventory: [...inventory],
            event: 'FAILED',
            message: failureReason,
          })
          return
        }
        currentX = lx
        currentY = ly
        // Auto pick items on the landing tile
        for (const col of collectibles) {
          if (col.x === currentX && col.y === currentY && !collectedIds.has(col.id)) {
            collectedIds.add(col.id)
            inventory.push(col.color ? `${col.type}_${col.color}` : col.type)
          }
        }
        const atGoal = currentX === goalConfig.x && currentY === goalConfig.y
        traces.push({
          step: stepsCount,
          action: 'JUMP',
          x: currentX,
          y: currentY,
          direction: currentDir,
          inventory: [...inventory],
          event: atGoal ? 'GOAL_REACHED' : 'JUMPED',
          message: atGoal ? 'Jumped onto goal!' : `Jumped to (${currentX}, ${currentY})`,
        })
        break
      }
      case 'REPEAT': {
        const count = Math.min(inst.count ?? 2, 50)
        for (let i = 0; i < count; i++) {
          for (const child of inst.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }
      case 'WHILE': {
        let loops = 0
        while (evaluateCondition(inst.condition, inst.negateCondition)) {
          loops++
          if (loops > 200 || stepsCount >= 500) {
            isTerminated = true
            failureReason = 'Execution exceeded safety limit in WHILE loop.'
            traces.push({
              step: stepsCount,
              action: 'WHILE',
              x: currentX,
              y: currentY,
              direction: currentDir,
              inventory: [...inventory],
              event: 'FAILED',
              message: failureReason,
            })
            return
          }
          for (const child of inst.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }
      case 'IF': {
        if (evaluateCondition(inst.condition, inst.negateCondition)) {
          for (const child of inst.thenBody || inst.body || []) {
            exec(child)
            if (isTerminated) return
          }
        }
        break
      }
      case 'IF_ELSE': {
        const cond = evaluateCondition(inst.condition, inst.negateCondition)
        const branch = cond ? inst.thenBody || [] : inst.elseBody || []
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

  for (const inst of instructions) {
    exec(inst)
    if (isTerminated) break
  }

  const reachedGoal = currentX === goalConfig.x && currentY === goalConfig.y
  const isSuccess = !isTerminated && reachedGoal

  return {
    isSuccess,
    stepsTaken: stepsCount,
    traces,
    stars: calculateStars(level, blockCount, isSuccess),
    xpAwarded: isSuccess ? level.rewardXp || 100 : 0,
  }
}
