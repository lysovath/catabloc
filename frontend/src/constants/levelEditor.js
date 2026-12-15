export const AVAILABLE_BLOCKS = [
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

export const PALETTE_TOOLS = [
  { id: 'START', label: 'Start Point', tag: 'START', description: 'Place Cat Starting Position' },
  { id: 'GOAL', label: 'Mouse Goal', tag: 'GOAL', description: 'Place the Mouse Goal' },
  { id: 'WALL', label: 'Stone Wall', tag: 'WALL', description: 'Solid Impassable Wall' },
  { id: 'WATER', label: 'Water Hazard', tag: 'WATER', description: 'Jump Over or Crash' },
  { id: 'SPIKE', label: 'Spikes', tag: 'SPIKE', description: 'Hazardous Spikes' },
  { id: 'ICE', label: 'Ice Tile', tag: 'ICE', description: 'Slippery Ice Patch' },
  { id: 'KEY', label: 'Golden Key', tag: 'KEY', description: 'Collectible Key' },
  { id: 'COIN', label: 'Coin / Gem', tag: 'COIN', description: 'Collectible Bonus Coin' },
  { id: 'ERASER', label: 'Eraser', tag: 'CLEAR', description: 'Clear Hazards / Items on Tile' },
]

export const INITIAL_LEVEL_FORM = {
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
