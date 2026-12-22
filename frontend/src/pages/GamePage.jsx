import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch, useStore } from 'react-redux'
import { useAuth } from '../features/auth'
import { guestCodeSaved, guestLevelCompleted, selectGuestProgress } from '../features/guest'
import { useGetLevelQuery } from '../services/api'
import {
  GameHUD,
  GameGrid,
  BlockToolbox,
  BlockWorkspace,
  LevelSuccessModal,
  HintButton,
  CatTutorButton,
  GameWalkthrough,
  createBlockId,
} from '../features/game/components'
import { useGameSimulation } from '../features/game/useGameSimulation'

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

function LoadingScreen({ id }) {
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

function LevelNotFound({ message }) {
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="p-8 bg-white border-3 border-black rounded-xl shadow-[6px_6px_0px_#000] max-w-md">
        <span className="text-4xl">⚠️</span>
        <h2 className="font-retro text-lg font-bold text-black mt-2 mb-1">
          LEVEL NOT FOUND
        </h2>
        <p className="text-xs text-gray-600 mb-6">{message}</p>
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

/**
 * GamePage
 * Loads the level (RTK Query) and shows loading / not-found states.
 * The interactive arena only mounts once the level exists and is re-created per level (key),
 * so the workspace never needs "reset when the level changes" effects.
 */
export default function GamePage() {
  const { id } = useParams()
  const { isAuthenticated, initialized } = useAuth()

  // Wait for the silent session restore so a signed-in user gets their saved code
  const { currentData: level, isError, error } = useGetLevelQuery(id, { skip: !initialized })

  if (isError) return <LevelNotFound message={error?.message} />
  if (!level) return <LoadingScreen id={id} />

  return <GameArena key={level.id} level={level} isAuthenticated={isAuthenticated} />
}

/**
 * GameArena
 * Main interactive arena for solving a level with visual block coding.
 */
function GameArena({ level, isAuthenticated }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const store = useStore()

  // Initial workspace: server-saved code, else (guests) code saved during this session, else empty
  const [workspaceBlocks, setWorkspaceBlocks] = useState(() => {
    const serverSavedCode = level.progress?.savedCode || level.userProgress?.savedCode
    if (Array.isArray(serverSavedCode)) {
      return ensureBlockIds(serverSavedCode)
    }
    if (!isAuthenticated) {
      const guestProg = selectGuestProgress(store.getState(), level.id)
      if (Array.isArray(guestProg?.savedCode)) return ensureBlockIds(guestProg.savedCode)
    }
    return []
  })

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
    isExecuting,
    activeStepBlockId,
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
    isAuthenticated,
  })
  const steppedTiles = traces
    .slice(1, currentStepIndex + 1)
    .filter((trace) => ['MOVE_FORWARD', 'JUMP'].includes(trace.action) && trace.event !== 'FAILED')
    .map((trace) => `${trace.x},${trace.y}`)
  const executedStepBlockIds = traces
    .slice(1, currentStepIndex + 1)
    .map((trace) => trace.blockId)
    .filter(Boolean)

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

  // Guests: keep code in the in-memory guest progress slice for this session
  useEffect(() => {
    if (!isAuthenticated) {
      dispatch(guestCodeSaved({ levelId: level.id, savedCode: workspaceBlocks }))
    }
  }, [dispatch, isAuthenticated, level.id, workspaceBlocks])

  // Guests: record completion when the success modal opens
  useEffect(() => {
    if (isSuccessModalOpen && !isAuthenticated) {
      dispatch(
        guestLevelCompleted({
          levelId: level.id,
          stars: successData?.stars || 3,
          blockCount: successData?.blocksUsed || workspaceBlocks.length,
          savedCode: workspaceBlocks,
        }),
      )
    }
  }, [dispatch, isSuccessModalOpen, isAuthenticated, level.id, successData, workspaceBlocks])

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
        onBack={() => navigate('/levels')}
        onRun={runSimulation}
        onPause={pause}
        onResume={resume}
        onStep={stepForward}
        onReset={resetToStart}
        onChangeSpeed={setSpeed}
        disabled={isExecuting}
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
            steppedTiles={steppedTiles}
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
                'Program your cat robot to catch the mouse without falling into hazards or hitting barriers.'}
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
                key={level.id}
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
              activeStepBlockId={simulationState === 'FINISHED' ? null : activeStepBlockId}
              executedStepBlockIds={executedStepBlockIds}
              targetBlocks={level.targetBlocks || 5}
              maxBlocks={level.maxBlocks || 15}
              disabled={simulationState === 'RUNNING'}
            />
          </div>
        </div>
      </div>

      {/* Level Success Modal */}
      <CatTutorButton
        level={level}
        workspaceBlocks={workspaceBlocks}
        lastError={errorMessage}
      />

      <GameWalkthrough />

      <LevelSuccessModal
        isOpen={isSuccessModalOpen}
        stars={successData?.stars || 3}
        xpAwarded={successData?.xpAwarded || level.rewardXp || 100}
        stepsTaken={successData?.stepsTaken || 0}
        blocksUsed={successData?.blocksUsed || workspaceBlocks.length}
        targetBlocks={level.targetBlocks || 5}
        nextLevelId={successData?.nextLevelId}
        isGuest={!isAuthenticated}
        dashboardLabel={'LEVEL SELECT'}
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
          navigate('/levels')
        }}
      />
    </div>
  )
}
