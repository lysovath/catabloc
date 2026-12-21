import { useState, useEffect, useRef, useCallback } from 'react'
import { serializeAst, countTotalBlocks } from './components/astUtils'
import { calculateStars, simulateLocally } from './localSimulation'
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
  const [activeStepBlockId, setActiveStepBlockId] = useState(null)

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
    setActiveStepBlockId(null)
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
    setActiveStepBlockId(trace.blockId || null)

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
    activeStepBlockId,
    setIsSuccessModalOpen,
    runSimulation,
    pause,
    resume,
    stepForward,
    resetToStart,
    setSpeed,
  }
}
