import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import { Button } from '../components/ui'
import { GameGrid } from '../components/game'
import { useAuth } from '../features/auth'
import {
  useGetTeacherLevelsQuery,
  useCreateLevelMutation,
  useUpdateLevelMutation,
  useDeleteLevelMutation,
} from '../api'

const AVAILABLE_BLOCKS = [
  { id: 'MOVE_FORWARD', label: 'Move Forward', category: 'Actions', color: 'bg-brand-blue text-white' },
  { id: 'TURN_LEFT', label: 'Turn Left', category: 'Actions', color: 'bg-purple-600 text-white' },
  { id: 'TURN_RIGHT', label: 'Turn Right', category: 'Actions', color: 'bg-purple-700 text-white' },
  { id: 'JUMP', label: 'Jump (2 tiles)', category: 'Actions', color: 'bg-amber-600 text-white' },
  { id: 'COLLECT', label: 'Collect Item', category: 'Actions', color: 'bg-emerald-600 text-white' },
  { id: 'REPEAT', label: 'Repeat Loop [N]', category: 'Control', color: 'bg-yellow-400 text-black' },
  { id: 'WHILE', label: 'While Loop [Sensor]', category: 'Control', color: 'bg-teal-600 text-white' },
  { id: 'IF', label: 'If [Sensor]', category: 'Conditionals', color: 'bg-rose-600 text-white' },
  { id: 'IF_ELSE', label: 'If / Else', category: 'Conditionals', color: 'bg-rose-700 text-white' },
]

const PALETTE_TOOLS = [
  { id: 'START', label: 'Start Point', tag: 'START', description: 'Place Cat Starting Position' },
  { id: 'GOAL', label: 'Goal Flag', tag: 'GOAL', description: 'Place Target Goal' },
  { id: 'WALL', label: 'Stone Wall', tag: 'WALL', description: 'Solid Impassable Wall' },
  { id: 'WATER', label: 'Water Hazard', tag: 'WATER', description: 'Jump Over or Crash' },
  { id: 'SPIKE', label: 'Spikes', tag: 'SPIKE', description: 'Hazardous Spikes' },
  { id: 'ICE', label: 'Ice Tile', tag: 'ICE', description: 'Slippery Ice Patch' },
  { id: 'KEY', label: 'Golden Key', tag: 'KEY', description: 'Collectible Key' },
  { id: 'COIN', label: 'Coin / Gem', tag: 'COIN', description: 'Collectible Bonus Coin' },
  { id: 'ERASER', label: 'Eraser', tag: 'CLEAR', description: 'Clear Hazards / Items on Tile' },
]

const INITIAL_FORM = {
  title: '',
  description: '',
  difficulty: 'BEGINNER',
  gridWidth: 5,
  gridHeight: 5,
  rewardXp: 50,
  targetBlocks: 4,
  maxBlocks: 10,
  isPublished: true,
  allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
  startConfig: { x: 0, y: 0, direction: 'EAST' },
  goalConfig: { x: 4, y: 4 },
  obstacles: [],
  collectibles: [],
}

export default function TeacherGamesPage() {
  const { user } = useAuth()

  // RTK Query hooks
  const { data: teacherLevels = [], isLoading, error: fetchError } = useGetTeacherLevelsQuery()
  const [createLevel, { isLoading: isCreating }] = useCreateLevelMutation()
  const [updateLevel, { isLoading: isUpdating }] = useUpdateLevelMutation()
  const [deleteLevel] = useDeleteLevelMutation()

  // Page view state: 'list' or 'editor'
  const [viewMode, setViewMode] = useState('list')
  const [editingLevelId, setEditingLevelId] = useState(null)

  // Editor form state
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [activeTool, setActiveTool] = useState('WALL')
  const [formError, setFormError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')
  const [togglingId, setTogglingId] = useState(null)

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN'

  // Open editor for creating a new level
  const handleOpenCreate = () => {
    setEditingLevelId(null)
    setFormData(INITIAL_FORM)
    setActiveTool('WALL')
    setFormError('')
    setViewMode('editor')
  }

  // Open editor preloaded with existing level
  const handleOpenEdit = (lvl) => {
    setEditingLevelId(lvl.id)
    setFormData({
      title: lvl.title || '',
      description: lvl.description || '',
      difficulty: lvl.difficulty || 'BEGINNER',
      gridWidth: lvl.gridWidth || 5,
      gridHeight: lvl.gridHeight || 5,
      rewardXp: lvl.rewardXp ?? 50,
      targetBlocks: lvl.targetBlocks ?? 4,
      maxBlocks: lvl.maxBlocks ?? 10,
      isPublished: Boolean(lvl.isPublished),
      allowedBlocks: Array.isArray(lvl.allowedBlocks) && lvl.allowedBlocks.length > 0
        ? lvl.allowedBlocks
        : ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
      startConfig: lvl.startConfig || { x: 0, y: 0, direction: 'EAST' },
      goalConfig: lvl.goalConfig || { x: 4, y: 4 },
      obstacles: lvl.mapLayout?.obstacles || [],
      collectibles: lvl.mapLayout?.collectibles || [],
    })
    setActiveTool('WALL')
    setFormError('')
    setViewMode('editor')
  }

  // Quick toggle published status directly from the list card
  const handleTogglePublished = async (lvl) => {
    try {
      setTogglingId(lvl.id)
      setActionSuccess('')
      const nextStatus = !lvl.isPublished
      await updateLevel({
        id: lvl.id,
        body: { isPublished: nextStatus },
      }).unwrap()
      setActionSuccess(`Level "${lvl.title}" is now ${nextStatus ? 'PUBLISHED' : 'UNPUBLISHED (DRAFT)'}!`)
      setTimeout(() => setActionSuccess(''), 4000)
    } catch (err) {
      alert(err?.message || 'Failed to update level publish status')
    } finally {
      setTogglingId(null)
    }
  }

  // Delete a level
  const handleDeleteLevel = async (lvl) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lvl.title}"? This action cannot be undone.`
    )
    if (!confirmed) return

    try {
      await deleteLevel(lvl.id).unwrap()
      setActionSuccess(`Level "${lvl.title}" has been deleted.`)
      setTimeout(() => setActionSuccess(''), 4000)
    } catch (err) {
      alert(err?.message || 'Failed to delete level')
    }
  }

  // Cell interaction inside the visual grid designer
  const handleCellClick = ({ x, y }) => {
    setFormError('')

    // Tool: START
    if (activeTool === 'START') {
      if (x === formData.goalConfig.x && y === formData.goalConfig.y) {
        setFormError('Start point cannot be on the exact same tile as Goal flag.')
        return
      }
      setFormData((prev) => ({
        ...prev,
        startConfig: { ...prev.startConfig, x, y },
        obstacles: prev.obstacles.filter((o) => !(o.x === x && o.y === y)),
        collectibles: prev.collectibles.filter((c) => !(c.x === x && c.y === y)),
      }))
      return
    }

    // Tool: GOAL
    if (activeTool === 'GOAL') {
      if (x === formData.startConfig.x && y === formData.startConfig.y) {
        setFormError('Goal flag cannot be on the exact same tile as Start point.')
        return
      }
      setFormData((prev) => ({
        ...prev,
        goalConfig: { x, y },
        obstacles: prev.obstacles.filter((o) => !(o.x === x && o.y === y)),
        collectibles: prev.collectibles.filter((c) => !(c.x === x && c.y === y)),
      }))
      return
    }

    // Do not place hazards directly on Start or Goal
    if (
      (x === formData.startConfig.x && y === formData.startConfig.y) ||
      (x === formData.goalConfig.x && y === formData.goalConfig.y)
    ) {
      setFormError('Cannot place hazards or collectibles directly on Start or Goal tiles.')
      return
    }

    // Tool: ERASER
    if (activeTool === 'ERASER') {
      setFormData((prev) => ({
        ...prev,
        obstacles: prev.obstacles.filter((o) => !(o.x === x && o.y === y)),
        collectibles: prev.collectibles.filter((c) => !(c.x === x && c.y === y)),
      }))
      return
    }

    // Tool: COLLECTIBLES (KEY, COIN)
    if (activeTool === 'KEY' || activeTool === 'COIN') {
      setFormData((prev) => {
        const existingCollIdx = prev.collectibles.findIndex((c) => c.x === x && c.y === y)
        if (existingCollIdx >= 0) {
          return {
            ...prev,
            collectibles: prev.collectibles.filter((_, idx) => idx !== existingCollIdx),
          }
        }
        return {
          ...prev,
          obstacles: prev.obstacles.filter((o) => !(o.x === x && o.y === y)),
          collectibles: [
            ...prev.collectibles,
            { id: `${activeTool.toLowerCase()}-${Date.now().toString(36)}-${x}-${y}`, type: activeTool, x, y },
          ],
        }
      })
      return
    }

    // Tool: OBSTACLES (WALL, WATER, SPIKE, ICE)
    setFormData((prev) => {
      const existingObsIdx = prev.obstacles.findIndex((o) => o.x === x && o.y === y)
      if (existingObsIdx >= 0 && prev.obstacles[existingObsIdx].type === activeTool) {
        return {
          ...prev,
          obstacles: prev.obstacles.filter((_, idx) => idx !== existingObsIdx),
        }
      }
      const filteredObstacles = prev.obstacles.filter((o) => !(o.x === x && o.y === y))
      return {
        ...prev,
        collectibles: prev.collectibles.filter((c) => !(c.x === x && c.y === y)),
        obstacles: [
          ...filteredObstacles,
          { id: `${activeTool.toLowerCase()}-${Date.now().toString(36)}-${x}-${y}`, type: activeTool, x, y },
        ],
      }
    })
  }

  // Adjust grid dimension with clamping
  const handleDimensionChange = (dimension, value) => {
    const num = Math.min(10, Math.max(3, parseInt(value, 10) || 5))
    setFormData((prev) => {
      const newWidth = dimension === 'gridWidth' ? num : prev.gridWidth
      const newHeight = dimension === 'gridHeight' ? num : prev.gridHeight

      const newStart = {
        ...prev.startConfig,
        x: Math.min(prev.startConfig.x, newWidth - 1),
        y: Math.min(prev.startConfig.y, newHeight - 1),
      }
      let newGoal = {
        x: Math.min(prev.goalConfig.x, newWidth - 1),
        y: Math.min(prev.goalConfig.y, newHeight - 1),
      }
      if (newGoal.x === newStart.x && newGoal.y === newStart.y) {
        newGoal = { x: Math.max(0, newWidth - 1), y: Math.max(0, newHeight - 1) }
      }

      const filteredObstacles = prev.obstacles.filter((o) => o.x < newWidth && o.y < newHeight)
      const filteredCollectibles = prev.collectibles.filter((c) => c.x < newWidth && c.y < newHeight)

      return {
        ...prev,
        [dimension]: num,
        startConfig: newStart,
        goalConfig: newGoal,
        obstacles: filteredObstacles,
        collectibles: filteredCollectibles,
      }
    })
  }

  // Toggle allowed blocks
  const handleToggleBlock = (blockId) => {
    setFormData((prev) => {
      const exists = prev.allowedBlocks.includes(blockId)
      if (exists) {
        if (prev.allowedBlocks.length === 1) {
          setFormError('At least one code block must be allowed.')
          return prev
        }
        return {
          ...prev,
          allowedBlocks: prev.allowedBlocks.filter((id) => id !== blockId),
        }
      }
      return {
        ...prev,
        allowedBlocks: [...prev.allowedBlocks, blockId],
      }
    })
  }

  // Quick preset: build border walls around perimeter
  const handleBuildPerimeter = () => {
    const w = formData.gridWidth
    const h = formData.gridHeight
    const perimeterWalls = []

    for (let x = 0; x < w; x++) {
      perimeterWalls.push({ x, y: 0, type: 'WALL' })
      perimeterWalls.push({ x, y: h - 1, type: 'WALL' })
    }
    for (let y = 1; y < h - 1; y++) {
      perimeterWalls.push({ x: 0, y, type: 'WALL' })
      perimeterWalls.push({ x: w - 1, y, type: 'WALL' })
    }

    setFormData((prev) => {
      const validWalls = perimeterWalls
        .filter((pw) => !(pw.x === prev.startConfig.x && pw.y === prev.startConfig.y))
        .filter((pw) => !(pw.x === prev.goalConfig.x && pw.y === prev.goalConfig.y))
        .map((w, idx) => ({ id: `wall-border-${idx}-${w.x}-${w.y}`, type: 'WALL', x: w.x, y: w.y }))

      const mergedMap = new Map()
      prev.obstacles.forEach((o) => mergedMap.set(`${o.x},${o.y}`, o))
      validWalls.forEach((w) => mergedMap.set(`${w.x},${w.y}`, w))

      return {
        ...prev,
        obstacles: Array.from(mergedMap.values()),
      }
    })
  }

  // Quick action: Clear hazards
  const handleClearHazards = () => {
    setFormData((prev) => ({
      ...prev,
      obstacles: [],
      collectibles: [],
    }))
  }

  // Save form (Create or Update)
  const handleSaveLevel = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!formData.title.trim()) {
      setFormError('Please enter a level title.')
      return
    }

    if (!formData.allowedBlocks || formData.allowedBlocks.length === 0) {
      setFormError('Please select at least one allowed instruction block.')
      return
    }

    if (
      formData.startConfig.x === formData.goalConfig.x &&
      formData.startConfig.y === formData.goalConfig.y
    ) {
      setFormError('Start point and Goal destination cannot be on the exact same tile.')
      return
    }

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim() || undefined,
      difficulty: formData.difficulty,
      gridWidth: Number(formData.gridWidth),
      gridHeight: Number(formData.gridHeight),
      startConfig: formData.startConfig,
      goalConfig: formData.goalConfig,
      mapLayout: {
        obstacles: formData.obstacles,
        collectibles: formData.collectibles,
      },
      allowedBlocks: formData.allowedBlocks,
      rewardXp: Number(formData.rewardXp) || 50,
      targetBlocks: Number(formData.targetBlocks) || undefined,
      maxBlocks: Number(formData.maxBlocks) || undefined,
      isPublished: Boolean(formData.isPublished),
    }

    try {
      if (editingLevelId) {
        await updateLevel({ id: editingLevelId, body: payload }).unwrap()
        setActionSuccess(`Level "${payload.title}" updated successfully!`)
      } else {
        await createLevel(payload).unwrap()
        setActionSuccess(`New Level "${payload.title}" created successfully!`)
      }

      setViewMode('list')
      setTimeout(() => setActionSuccess(''), 4000)
    } catch (err) {
      setFormError(err?.message || 'Failed to save level. Please verify your inputs.')
    }
  }

  const publishedCount = teacherLevels.filter((l) => l.isPublished).length
  const draftCount = teacherLevels.filter((l) => !l.isPublished).length

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col justify-between selection:bg-brand-blue selection:text-white">
      {/* Top Navbar */}
      <Navbar
        showLinks={true}
        showSignUp={false}
        links={[
          { label: 'Studio', href: '/create-game' },
          { label: 'Levels', href: '/levels' },
          { label: 'Dashboard', href: '/dashboard' },
        ]}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Role Notice Banner if logged in as Student */}
        {!isTeacherOrAdmin && (
          <div className="bg-amber-100 border-2 border-black rounded-xl p-4 text-amber-950 font-retro text-xs shadow-[3px_3px_0px_#000] flex items-center justify-between gap-4">
            <div>
              <strong>NOTICE: STUDENT ACCOUNT DETECTED:</strong> Creating and editing games on the server requires the <strong>TEACHER</strong> role. Please log into a teacher account or update your role in the database to test changes live.
            </div>
            <Link
              to="/levels"
              className="px-3 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-black font-bold rounded-lg border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 whitespace-nowrap"
            >
              Browse Games
            </Link>
          </div>
        )}

        {/* Success Alert */}
        {actionSuccess && (
          <div className="p-4 bg-emerald-100 border-2 border-black text-emerald-900 rounded-xl font-retro text-xs shadow-[4px_4px_0px_#000] flex items-center justify-between">
            <span>SUCCESS: {actionSuccess}</span>
            <button
              type="button"
              onClick={() => setActionSuccess('')}
              className="text-black hover:text-emerald-800 font-bold ml-4 px-2 py-0.5 border border-black rounded bg-white shadow-[1px_1px_0px_#000]"
            >
              X
            </button>
          </div>
        )}

        {/* MODE A: GAMES LIST VIEW */}
        {viewMode === 'list' && (
          <div className="space-y-6">
            {/* Header with Stats & Create Button */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-brand-blue text-white border-3 border-black p-6 rounded-2xl shadow-[6px_6px_0px_#000]">
              <div>
                <h1 className="font-retro text-xl md:text-2xl font-bold tracking-wider text-white">
                  TEACHER GAME STUDIO
                </h1>
                <p className="text-xs sm:text-sm text-white/90 font-sans mt-1">
                  Design custom puzzle arenas, calibrate obstacles, and publish games for students to play.
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <Button
                  variant="neo"
                  size="md"
                  onClick={handleOpenCreate}
                  className="bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black font-retro text-xs font-bold px-5 py-2.5 shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none uppercase cursor-pointer"
                >
                  + CREATE NEW GAME
                </Button>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_#000] flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-retro text-gray-500 uppercase">Total Created</div>
                  <div className="font-retro text-2xl font-bold text-black mt-0.5">
                    {teacherLevels.length}
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_#000] flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-retro text-emerald-700 uppercase">Published</div>
                  <div className="font-retro text-2xl font-bold text-emerald-600 mt-0.5">
                    {publishedCount}
                  </div>
                </div>
              </div>

              <div className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_#000] flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-retro text-amber-700 uppercase">Drafts</div>
                  <div className="font-retro text-2xl font-bold text-amber-600 mt-0.5">
                    {draftCount}
                  </div>
                </div>
              </div>
            </div>

            {/* Loading & Error States */}
            {isLoading && (
              <div className="p-12 text-center bg-white border-2 border-dashed border-gray-400 rounded-xl shadow-[4px_4px_0px_#000]">
                <div className="w-12 h-12 border-4 border-gray-300 border-t-brand-blue rounded-full animate-spin mx-auto mb-3" />
                <p className="font-retro text-xs text-gray-600">LOADING YOUR CREATED GAMES...</p>
              </div>
            )}

            {fetchError && (
              <div className="p-6 bg-rose-100 border-2 border-black rounded-xl text-rose-900 font-mono text-xs shadow-[4px_4px_0px_#000]">
                ERROR: Failed to load teacher levels: {fetchError?.message || 'Access restricted'}
              </div>
            )}

            {/* Created Games Cards */}
            {!isLoading && !fetchError && teacherLevels.length === 0 ? (
              <div className="p-12 text-center bg-white border-2 border-dashed border-black rounded-2xl shadow-[4px_4px_0px_#000] space-y-4">
                <h3 className="font-retro text-sm sm:text-base font-bold text-black">
                  NO CUSTOM GAMES CREATED YET
                </h3>
                <p className="text-xs text-gray-600 max-w-md mx-auto font-sans">
                  You haven't built any custom level puzzles yet. Click the button below to design your first arena!
                </p>
                <Button
                  variant="neo"
                  size="md"
                  onClick={handleOpenCreate}
                  className="bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black font-retro text-xs font-bold px-6 py-2.5 shadow-[4px_4px_0px_#000] uppercase"
                >
                  CREATE YOUR FIRST GAME
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {teacherLevels.map((lvl) => {
                  const isPublished = Boolean(lvl.isPublished)
                  const isToggling = togglingId === lvl.id

                  return (
                    <div
                      key={lvl.id}
                      className="bg-white border-2 border-black rounded-xl p-5 shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-0.5 flex flex-col justify-between transition-all group"
                    >
                      <div>
                        {/* Status Chip & Difficulty */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className={`font-retro text-[10px] font-bold px-2 py-0.5 rounded border-2 border-black shadow-[1px_1px_0px_#000] ${
                              isPublished
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {isPublished ? 'PUBLISHED' : 'DRAFT'}
                          </span>

                          <span
                            className={`font-retro text-[9px] font-bold px-2 py-0.5 rounded border border-black uppercase ${
                              lvl.difficulty === 'ADVANCED'
                                ? 'bg-purple-100 text-purple-900'
                                : lvl.difficulty === 'INTERMEDIATE'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-blue-100 text-blue-900'
                            }`}
                          >
                            {lvl.difficulty}
                          </span>
                        </div>

                        {/* Title & Description */}
                        <h3 className="font-retro text-sm font-bold text-black group-hover:text-brand-blue transition-colors line-clamp-1">
                          {lvl.title}
                        </h3>
                        <p className="text-xs text-gray-600 font-sans line-clamp-2 mt-1 mb-3 min-h-[2rem]">
                          {lvl.description || 'No description provided.'}
                        </p>

                        {/* Specs Grid */}
                        <div className="grid grid-cols-2 gap-2 p-2.5 bg-gray-50 rounded-lg border border-black/20 text-[11px] font-mono text-gray-800 mb-3">
                          <div>
                            <span className="text-gray-500 block text-[9px] font-retro">GRID</span>
                            {lvl.gridWidth}x{lvl.gridHeight}
                          </div>
                          <div>
                            <span className="text-gray-500 block text-[9px] font-retro">REWARD</span>
                            <span className="text-emerald-700 font-bold">+{lvl.rewardXp} XP</span>
                          </div>
                          <div>
                            <span className="text-gray-500 block text-[9px] font-retro">STUDENT PLAYS</span>
                            <span className="text-brand-blue font-bold">{lvl._count?.submissions || 0}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 block text-[9px] font-retro">PAR BLOCKS</span>
                            {lvl.targetBlocks || 'N/A'}
                          </div>
                        </div>

                        {/* Allowed Blocks Badges */}
                        <div className="flex flex-wrap gap-1 mb-4">
                          {(lvl.allowedBlocks || []).slice(0, 3).map((b) => (
                            <span
                              key={b}
                              className="px-1.5 py-0.5 text-[8px] font-retro font-bold rounded bg-gray-100 text-gray-800 border border-black/20"
                            >
                              {b}
                            </span>
                          ))}
                          {(lvl.allowedBlocks || []).length > 3 && (
                            <span className="px-1 text-[8px] font-mono text-gray-500 self-center">
                              +{(lvl.allowedBlocks || []).length - 3} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Action Controls */}
                      <div className="pt-3 border-t border-gray-200 flex flex-col gap-2">
                        {/* Publish / Unpublish Toggle Button */}
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleTogglePublished(lvl)}
                          className={`w-full py-1.5 px-3 rounded-lg font-retro text-[10px] font-bold border-2 border-black transition-all shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer uppercase ${
                            isPublished
                              ? 'bg-amber-400 hover:bg-amber-300 text-black'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {isToggling
                            ? 'UPDATING...'
                            : isPublished
                            ? 'UNPUBLISH (DRAFT)'
                            : 'PUBLISH TO STUDENTS'}
                        </button>

                        {/* Edit, Test Play & Delete Row */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(lvl)}
                            className="flex-1 py-1.5 px-2 bg-white hover:bg-gray-100 text-black font-retro text-[10px] font-bold border-2 border-black rounded-lg shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all text-center"
                          >
                            EDIT
                          </button>

                          <Link
                            to={`/game/${lvl.id}`}
                            className="flex-1 py-1.5 px-2 bg-brand-blue hover:bg-brand-blue-hover text-white font-retro text-[10px] font-bold border-2 border-black rounded-lg shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all text-center"
                          >
                            PLAY
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDeleteLevel(lvl)}
                            className="p-1.5 bg-rose-600 hover:bg-rose-500 text-white font-retro text-[10px] font-bold border-2 border-black rounded-lg shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
                            title="Delete Level"
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* MODE B: LEVEL BUILDER & EDITOR VIEW */}
        {viewMode === 'editor' && (
          <form onSubmit={handleSaveLevel} className="space-y-6">
            {/* Editor Navigation Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-blue text-white border-3 border-black p-4 rounded-xl shadow-[5px_5px_0px_#000]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="px-3 py-1.5 bg-white hover:bg-gray-100 text-black font-retro text-xs font-bold border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]"
                >
                  BACK
                </button>
                <div>
                  <h2 className="font-retro text-base sm:text-lg font-bold text-white uppercase">
                    {editingLevelId ? `EDITING: ${formData.title || 'LEVEL'}` : 'CREATE NEW LEVEL'}
                  </h2>
                  <span className="text-[11px] font-mono text-white/80">
                    Interactive Grid Designer (3x3 to 10x10)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="px-4 py-2 bg-white hover:bg-gray-100 text-black font-retro text-xs font-bold rounded-lg border-2 border-black shadow-[2px_2px_0px_#000]"
                >
                  CANCEL
                </button>
                <Button
                  variant="neo"
                  size="md"
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black font-retro text-xs font-bold px-5 py-2 shadow-[3px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none uppercase cursor-pointer"
                >
                  {isCreating || isUpdating
                    ? 'SAVING...'
                    : editingLevelId
                    ? 'SAVE CHANGES'
                    : 'SAVE & CREATE'}
                </Button>
              </div>
            </div>

            {/* Error banner */}
            {formError && (
              <div className="p-3 bg-rose-100 border-2 border-black text-rose-900 rounded-xl font-mono text-xs shadow-[3px_3px_0px_#000]">
                ERROR: {formError}
              </div>
            )}

            {/* 2-Column Responsive Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column (5 cols): Form Properties & Allowed Blocks */}
              <div className="lg:col-span-5 space-y-6">
                {/* Panel 1: Basic Settings */}
                <div className="bg-white border-2 border-black rounded-xl p-5 shadow-[4px_4px_0px_#000] space-y-4">
                  <h3 className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider border-b-2 border-black pb-2">
                    1. GAME SPECIFICATIONS
                  </h3>

                  {/* Title */}
                  <div>
                    <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                      LEVEL TITLE *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. Whispering Pines Maze"
                      className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-sans text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                      DESCRIPTION / HINT
                    </label>
                    <textarea
                      rows={2}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Give students instructions on how to solve this puzzle..."
                      className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-sans text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                    />
                  </div>

                  {/* Difficulty & XP */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        DIFFICULTY
                      </label>
                      <select
                        value={formData.difficulty}
                        onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-retro text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      >
                        <option value="BEGINNER">BEGINNER</option>
                        <option value="INTERMEDIATE">INTERMEDIATE</option>
                        <option value="ADVANCED">ADVANCED</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        REWARD XP
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={500}
                        step={5}
                        value={formData.rewardXp}
                        onChange={(e) => setFormData({ ...formData, rewardXp: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-mono text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                    </div>
                  </div>

                  {/* Grid Dimensions */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        GRID WIDTH (3-10)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={10}
                        value={formData.gridWidth}
                        onChange={(e) => handleDimensionChange('gridWidth', e.target.value)}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-mono text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                    </div>

                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        GRID HEIGHT (3-10)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={10}
                        value={formData.gridHeight}
                        onChange={(e) => handleDimensionChange('gridHeight', e.target.value)}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-mono text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                    </div>
                  </div>

                  {/* Par target & Max blocks */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        PAR TARGET (3-STARS)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={formData.targetBlocks}
                        onChange={(e) => setFormData({ ...formData, targetBlocks: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-mono text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                    </div>

                    <div>
                      <label className="block font-retro text-[10px] text-gray-700 uppercase mb-1">
                        MAX BLOCKS LIMIT
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={formData.maxBlocks}
                        onChange={(e) => setFormData({ ...formData, maxBlocks: Number(e.target.value) })}
                        className="w-full px-3 py-2 bg-white border-2 border-black rounded-lg text-black font-mono text-xs shadow-[2px_2px_0px_#000] focus:outline-none focus:ring-2 focus:ring-brand-blue"
                      />
                    </div>
                  </div>

                  {/* Published Toggle Switch */}
                  <div className="pt-3 border-t-2 border-gray-200 flex items-center justify-between">
                    <div>
                      <span className="font-retro text-xs font-bold text-black block">
                        PUBLISHED STATUS
                      </span>
                      <span className="text-[10px] text-gray-500">
                        {formData.isPublished ? 'Visible to students in Arena' : 'Saved as private draft'}
                      </span>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isPublished}
                        onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 border border-black" />
                    </label>
                  </div>
                </div>

                {/* Panel 2: Allowed Blocks Palette */}
                <div className="bg-white border-2 border-black rounded-xl p-5 shadow-[4px_4px_0px_#000] space-y-4">
                  <div className="flex items-center justify-between border-b-2 border-black pb-2">
                    <h3 className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                      2. ALLOWED CODE BLOCKS
                    </h3>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            allowedBlocks: AVAILABLE_BLOCKS.map((b) => b.id),
                          })
                        }
                        className="text-[9px] font-retro text-brand-blue hover:underline cursor-pointer"
                      >
                        ALL
                      </button>
                      <span className="text-gray-400">|</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            allowedBlocks: ['MOVE_FORWARD', 'TURN_LEFT', 'TURN_RIGHT'],
                          })
                        }
                        className="text-[9px] font-retro text-brand-blue hover:underline cursor-pointer"
                      >
                        BASIC
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-600 font-sans">
                    Choose which programming syntax blocks students can drag into their workspace:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {AVAILABLE_BLOCKS.map((b) => {
                      const isChecked = formData.allowedBlocks.includes(b.id)

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleToggleBlock(b.id)}
                          className={`p-2 rounded-lg border-2 text-left flex items-center justify-between text-xs font-mono transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-brand-blue text-white border-black shadow-[2px_2px_0px_#000]'
                              : 'bg-white border-black/30 text-gray-700 hover:border-black'
                          }`}
                        >
                          <span className="truncate">{b.label}</span>
                          <span
                            className={`w-4 h-4 rounded-xs flex items-center justify-center text-[10px] font-bold ${
                              isChecked
                                ? 'bg-white text-brand-blue border border-black'
                                : 'border border-gray-400'
                            }`}
                          >
                            {isChecked ? 'X' : ''}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column (7 cols): Visual Board Designer */}
              <div className="lg:col-span-7 bg-white border-2 border-black rounded-xl p-5 shadow-[4px_4px_0px_#000] space-y-4">
                <div className="flex items-center justify-between border-b-2 border-black pb-2 flex-wrap gap-2">
                  <h3 className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                    3. INTERACTIVE MAP DESIGNER
                  </h3>
                  <span className="text-[11px] font-mono text-gray-500">
                    Click cells on the grid to paint or place elements
                  </span>
                </div>

                {/* Tool Palette Selector */}
                <div className="space-y-2">
                  <div className="text-[10px] font-retro text-gray-600 uppercase">
                    ACTIVE BRUSH TOOL:
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {PALETTE_TOOLS.map((tool) => {
                      const isSelected = activeTool === tool.id

                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setActiveTool(tool.id)}
                          className={`p-2 rounded-lg border-2 border-black flex flex-col items-center justify-center gap-1 transition-all text-center cursor-pointer ${
                            isSelected
                              ? 'bg-brand-blue text-white shadow-[3px_3px_0px_#000] -translate-y-0.5'
                              : 'bg-white text-black shadow-[2px_2px_0px_#000] hover:bg-gray-100'
                          }`}
                        >
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-black/10 rounded">
                            [{tool.tag}]
                          </span>
                          <span className="font-retro text-[8px] sm:text-[9px] uppercase font-bold truncate w-full">
                            {tool.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Cat Facing Direction Selector */}
                <div className="p-3 bg-gray-50 border-2 border-black rounded-lg flex items-center justify-between flex-wrap gap-2 text-xs shadow-[2px_2px_0px_#000]">
                  <span className="font-retro text-[10px] text-gray-700 uppercase font-bold">
                    Cat Facing Direction:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {['EAST', 'NORTH', 'WEST', 'SOUTH'].map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            startConfig: { ...prev.startConfig, direction: dir },
                          }))
                        }
                        className={`px-2.5 py-1 font-retro text-[9px] font-bold rounded border-2 border-black cursor-pointer transition-all ${
                          formData.startConfig.direction === dir
                            ? 'bg-brand-blue text-white shadow-[2px_2px_0px_#000]'
                            : 'bg-white text-black hover:bg-gray-100'
                        }`}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Board Helpers */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleBuildPerimeter}
                    className="px-2.5 py-1 bg-white hover:bg-gray-100 text-black font-retro text-[9px] font-bold border-2 border-black rounded shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    + Perimeter Walls
                  </button>
                  <button
                    type="button"
                    onClick={handleClearHazards}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 text-rose-700 font-retro text-[9px] font-bold border-2 border-black rounded shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    Clear All Hazards
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        startConfig: { x: 0, y: 0, direction: 'EAST' },
                        goalConfig: { x: prev.gridWidth - 1, y: prev.gridHeight - 1 },
                      }))
                    }
                    className="px-2.5 py-1 bg-white hover:bg-gray-100 text-black font-retro text-[9px] font-bold border-2 border-black rounded shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 cursor-pointer"
                  >
                    Reset Start/Goal
                  </button>
                </div>

                {/* Interactive Board Preview */}
                <div className="flex justify-center p-3 bg-gray-100 rounded-xl border-2 border-black shadow-[4px_4px_0px_#000] overflow-x-auto">
                  <GameGrid
                    gridWidth={formData.gridWidth}
                    gridHeight={formData.gridHeight}
                    startConfig={formData.startConfig}
                    goalConfig={formData.goalConfig}
                    obstacles={formData.obstacles}
                    collectibles={formData.collectibles}
                    catPosition={formData.startConfig}
                    onCellClick={handleCellClick}
                    className="max-w-[480px]"
                  />
                </div>

                <div className="text-[11px] font-mono text-gray-600 text-center">
                  Tip: Click any tile on the board above to apply the selected tool{' '}
                  <strong className="text-black font-retro">[{activeTool}]</strong>.
                </div>
              </div>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  )
}
