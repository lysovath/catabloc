import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context'
import {
  GameHUD,
  GameGrid,
  BlockToolbox,
  BlockWorkspace,
  LevelSuccessModal,
  HintButton,
  createBlockId,
} from '../components/game'
import { useGameSimulation } from '../hooks/useGameSimulation'
import {
  getGuestProgress,
  saveGuestLevelSuccess,
  saveGuestCode,
} from '../utils/guestProgress'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

function ensureBlockIds(blocks) {
  if (!Array.isArray(blocks)) return []
  return blocks.map((b) => ({
    ...b,
    id: b.id || createBlockId(),
    body: b.body ? ensureBlockIds(b.body) : b.body,
    thenBody: b.thenBody ? ensureBlockIds(b.thenBody) : b.thenBody,
    elseBody: b.elseBody ? ensureBlockIds(b.elseBody) : b.elseBody,
  }))
}

/**
 * GamePage Component
 * Main interactive arena page for solving levels with visual block coding.
 */
export default function GamePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { fetchWithAuth, isAuthenticated } = useAuth()

  const [level, setLevel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [workspaceBlocks, setWorkspaceBlocks] = useState([])

  // Fetch Level Data on mount or when id changes
  useEffect(() => {
    let isMounted = true

    async function loadLevelData() {
      try {
        const url = `${API_BASE_URL}/levels/${id}`
        const res = isAuthenticated
          ? await fetchWithAuth(url)
          : await fetch(url)

        if (!res.ok) {
          throw new Error(`Level #${id} not found`)
        }

        const data = await res.json()
        if (isMounted) {
          setLevel(data)
          if (data.userProgress?.savedCode && Array.isArray(data.userProgress.savedCode)) {
            setWorkspaceBlocks(ensureBlockIds(data.userProgress.savedCode))
          } else if (!isAuthenticated) {
            const guestProg = getGuestProgress(id)
            if (guestProg?.savedCode && Array.isArray(guestProg.savedCode)) {
              setWorkspaceBlocks(ensureBlockIds(guestProg.savedCode))
            } else {
              setWorkspaceBlocks([])
            }
          } else {
            setWorkspaceBlocks([])
          }
          setLoading(false)
        }
      } catch (err) {
        if (isMounted) {
          setFetchError(err.message || 'Failed to load level')
          setLoading(false)
        }
      }
    }

    if (id) {
      loadLevelData()
    }

    return () => {
      isMounted = false
    }
  }, [id, isAuthenticated, fetchWithAuth])

  // Simulation Hook
  const {
    simulationState,
    speed,
    currentStepIndex,
    traces,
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
    setIsSuccessModalOpen,
    runSimulation,
    pause,
    resume,
    stepForward,
    resetToStart,
    setSpeed,
  } = useGameSimulation({
    level,
    blocks: workspaceBlocks,
    fetchWithAuth,
    isAuthenticated,
  })

  // Handle adding a block from toolbox (Click-to-add shortcut)
  const handleAddBlockFromToolbox = (blockType) => {
    const newBlock = {
      id: `blk_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      type: blockType,
    }
    if (blockType === 'REPEAT') {
      newBlock.count = 2
      newBlock.body = []
    } else if (blockType === 'WHILE') {
      newBlock.condition = 'NOT_AT_GOAL'
      newBlock.body = []
    } else if (blockType === 'IF') {
      newBlock.condition = 'PATH_AHEAD'
      newBlock.thenBody = []
    } else if (blockType === 'IF_ELSE') {
      newBlock.condition = 'PATH_AHEAD'
      newBlock.thenBody = []
      newBlock.elseBody = []
    }
    setWorkspaceBlocks((prev) => [...prev, newBlock])
  }

  // Auto-save guest code to localStorage when workspace blocks change
  useEffect(() => {
    if (!loading && !isAuthenticated && level?.id) {
      saveGuestCode(level.id, workspaceBlocks)
    }
  }, [loading, isAuthenticated, level?.id, workspaceBlocks])

  // Persist guest progress to localStorage when completing level
  useEffect(() => {
    if (isSuccessModalOpen && !isAuthenticated && level?.id) {
      saveGuestLevelSuccess(level.id, {
        stars: successData?.stars || 3,
        blockCount: successData?.blocksUsed || workspaceBlocks.length,
        savedCode: workspaceBlocks,
      })
    }
  }, [isSuccessModalOpen, isAuthenticated, level?.id, successData, workspaceBlocks])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="w-16 h-16 border-4 border-black border-t-brand-blue rounded-full animate-spin mb-4" />
        <h2 className="font-retro text-base font-bold text-black">
          LOADING LEVEL #{id}...
        </h2>
        <p className="text-xs text-gray-500 font-sans mt-1">Calibrating robot sensors</p>
      </div>
    )
  }

  if (fetchError || !level) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="p-8 bg-white border-3 border-black rounded-xl shadow-[6px_6px_0px_#000] max-w-md">
          <span className="text-4xl">⚠️</span>
          <h2 className="font-retro text-lg font-bold text-black mt-2 mb-1">
            LEVEL NOT FOUND
          </h2>
          <p className="text-xs text-gray-600 mb-6">{fetchError}</p>
          <Link
            to="/levels"
            className="inline-block py-2.5 px-6 bg-brand-blue hover:bg-brand-blue-hover text-white font-retro text-xs font-bold border-2 border-black rounded-lg shadow-[3px_3px_0px_#000]"
          >
            ← BACK TO LEVELS
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-black text-black dark:text-white p-3 md:p-6 flex flex-col gap-4">
      {/* Top Header HUD */}
      <GameHUD
        level={level}
        simulationState={simulationState}
        inventory={inventory}
        speed={speed}
        currentStep={currentStepIndex}
        totalSteps={traces.length > 0 ? traces.length - 1 : 0}
        onRun={runSimulation}
        onPause={pause}
        onResume={resume}
        onStep={stepForward}
        onReset={resetToStart}
        onChangeSpeed={setSpeed}
      />

      {/* Failure Notification Toast */}
      {errorMessage && (
        <div className="bg-rose-500 text-white border-2 border-black rounded-lg shadow-[4px_4px_0px_#000] p-3 flex items-center justify-between animate-shake">
          <div className="flex items-center gap-2">
            <span className="text-xl">💥</span>
            <div>
              <div className="font-retro text-xs font-bold">SIMULATION HALTED</div>
              <div className="text-xs font-mono">{errorMessage}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={resetToStart}
            className="px-3 py-1 bg-black text-white hover:bg-gray-800 border border-white rounded text-xs font-retro font-bold cursor-pointer"
          >
            RESET
          </button>
        </div>
      )}

      {/* Main Split-Screen Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 items-start">
        {/* Left Column: 2D Grid Board & Mission Details */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <GameGrid
            gridWidth={level.gridWidth || 5}
            gridHeight={level.gridHeight || 5}
            startConfig={level.startConfig}
            goalConfig={level.goalConfig}
            obstacles={level.mapLayout?.obstacles || []}
            collectibles={level.mapLayout?.collectibles || []}
            catPosition={catPosition}
            openedDoors={openedDoors}
            collectedItemIds={collectedItemIds}
            isJumping={isJumping}
            isCheering={isCheering}
            isDizzy={isDizzy}
          />

          {/* Level Objectives & Hints Card */}
          <div className="bg-white dark:bg-gray-900 border-2 border-black rounded-lg shadow-[4px_4px_0px_#000] p-4 select-none">
            <div className="flex items-center justify-between mb-2 border-b border-gray-200 dark:border-gray-800 pb-2">
              <span className="font-retro text-xs font-bold tracking-wider text-black dark:text-white uppercase flex items-center gap-1.5">
                <span>🎯</span> Mission Objectives
              </span>
              <span className="text-[11px] font-mono text-gray-500">
                Par: {level.targetBlocks || 5} blocks for ★★★
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-sans mb-3">
              {level.description ||
                'Program your cat robot to reach the finish flag without falling into hazards or hitting barriers.'}
            </p>

            <div className="flex items-center gap-3 text-[11px] font-mono text-gray-500 bg-gray-50 dark:bg-black/40 p-2 rounded border border-gray-200 dark:border-gray-800">
              <span>Origin: (0,0) Top-Left</span>
              <span>•</span>
              <span>Grid: {level.gridWidth}x{level.gridHeight}</span>
              <span>•</span>
              <span>Goal: ({level.goalConfig?.x}, {level.goalConfig?.y})</span>
            </div>

            {/* AI Socratic Hint Button with 10s cooldown */}
            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <HintButton
                level={level}
                workspaceBlocks={workspaceBlocks}
                lastError={errorMessage}
                simulationState={simulationState}
                disabled={simulationState === 'RUNNING'}
              />
            </div>
          </div>
        </div>

        {/* Right Column: Toolbox & Visual Block Workspace */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          {/* Block Palette (Toolbox) */}
          <div className="sm:col-span-5">
            <BlockToolbox
              allowedBlocks={level.allowedBlocks || []}
              onAddBlock={handleAddBlockFromToolbox}
              disabled={simulationState === 'RUNNING'}
            />
          </div>

          {/* Code Workspace */}
          <div className="sm:col-span-7">
            <BlockWorkspace
              blocks={workspaceBlocks}
              onChangeBlocks={setWorkspaceBlocks}
              targetBlocks={level.targetBlocks || 5}
              maxBlocks={level.maxBlocks || 15}
              disabled={simulationState === 'RUNNING'}
            />
          </div>
        </div>
      </div>

      {/* Level Success Modal */}
      <LevelSuccessModal
        isOpen={isSuccessModalOpen}
        stars={successData?.stars || 3}
        xpAwarded={successData?.xpAwarded || level.rewardXp || 100}
        stepsTaken={successData?.stepsTaken || 0}
        blocksUsed={successData?.blocksUsed || workspaceBlocks.length}
        targetBlocks={level.targetBlocks || 5}
        nextLevelId={successData?.nextLevelId}
        isGuest={!isAuthenticated}
        dashboardLabel={isAuthenticated ? 'DASHBOARD' : 'LEVEL SELECT'}
        onReplay={() => {
          setIsSuccessModalOpen(false)
          resetToStart()
        }}
        onNextLevel={(nextId) => {
          setIsSuccessModalOpen(false)
          navigate(`/game/${nextId}`)
        }}
        onDashboard={() => {
          setIsSuccessModalOpen(false)
          navigate(isAuthenticated ? '/dashboard' : '/levels')
        }}
      />
    </div>
  )
}
