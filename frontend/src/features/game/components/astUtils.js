export const CONDITIONS = [
  {
    id: 'PATH_AHEAD',
    label: 'Path Ahead (Clear)',
    friendlyLabel: 'Path is clear',
    desc: 'Tile ahead is free of walls and hazards',
    isNegative: false,
  },
  {
    id: 'OBSTACLE_AHEAD',
    label: 'Obstacle Ahead',
    friendlyLabel: 'Obstacle ahead',
    desc: 'Tile ahead is a wall, closed door, or hazard',
    isNegative: false,
  },
  {
    id: 'WATER_AHEAD',
    label: 'Water Ahead',
    friendlyLabel: 'Water ahead',
    desc: 'Tile directly ahead is a water stream',
    isNegative: false,
  },
  {
    id: 'SPIKE_AHEAD',
    label: 'Spikes Ahead',
    friendlyLabel: 'Spikes ahead',
    desc: 'Tile ahead contains active floor spikes',
    isNegative: false,
  },
  {
    id: 'ITEM_PRESENT',
    label: 'Item Present',
    friendlyLabel: 'Item on tile',
    desc: 'Current tile has a collectible item',
    isNegative: false,
  },
  {
    id: 'HAS_KEY',
    label: 'Has Key',
    friendlyLabel: 'Holding key',
    desc: 'Inventory holds at least one key',
    isNegative: false,
  },
  {
    id: 'NOT_AT_GOAL',
    label: 'Not At Goal',
    friendlyLabel: 'Goal not reached',
    desc: 'Cat has not reached the mouse yet',
    isNegative: true,
  },
  {
    id: 'AT_GOAL',
    label: 'At Goal',
    friendlyLabel: 'At the mouse',
    desc: 'Cat is currently on the finish goal tile',
    isNegative: false,
  },
]

/**
 * Sets a custom, 100% opaque, high-contrast drag image
 * avoiding the browser's default semi-transparent "ghost" effect.
 */
export function setSolidDragImage(e, { label, colorClass = 'bg-brand-blue text-white' }) {
  if (!e.dataTransfer || !e.dataTransfer.setDragImage) return

  let previewEl = document.getElementById('catabloc-drag-ghost')
  if (!previewEl) {
    previewEl = document.createElement('div')
    previewEl.id = 'catabloc-drag-ghost'
    document.body.appendChild(previewEl)
  }

  previewEl.style.position = 'fixed'
  previewEl.style.top = '-1000px'
  previewEl.style.left = '-1000px'
  previewEl.style.zIndex = '99999'
  previewEl.style.pointerEvents = 'none'
  previewEl.className = `px-3.5 py-2 border-3 border-black rounded-md shadow-[5px_5px_0px_#000] font-retro text-xs font-bold flex items-center justify-center select-none ${colorClass}`
  previewEl.innerHTML = `<span class="tracking-wider uppercase">${label}</span>`

  e.dataTransfer.setDragImage(previewEl, 30, 20)
}

/**
 * Generate a unique frontend ID for a block
 */
export function createBlockId() {
  return `blk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
}

/**
 * Instantiate a new block item based on type
 */
export function createBlockInstance(type) {
  const base = {
    id: createBlockId(),
    type,
  }

  if (type === 'REPEAT') {
    return { ...base, count: 2, body: [] }
  }

  if (type === 'WHILE') {
    return { ...base, condition: 'NOT_AT_GOAL', negateCondition: false, body: [] }
  }

  if (type === 'IF') {
    return { ...base, condition: 'PATH_AHEAD', negateCondition: false, thenBody: [] }
  }

  if (type === 'IF_ELSE') {
    return { ...base, condition: 'PATH_AHEAD', negateCondition: false, thenBody: [], elseBody: [] }
  }

  return base
}

/**
 * Recursively count all blocks in tree
 */
export function countTotalBlocks(blocks = []) {
  let count = 0
  for (const b of blocks) {
    count++
    if (b.body) count += countTotalBlocks(b.body)
    if (b.thenBody) count += countTotalBlocks(b.thenBody)
    if (b.elseBody) count += countTotalBlocks(b.elseBody)
  }
  return count
}

/**
 * Recursively clean frontend AST into pure BlockInstruction[] for backend simulation
 */
export function serializeAst(blocks = []) {
  return blocks.map((b) => {
    const inst = { type: b.type, id: b.id }
    if (b.type === 'REPEAT') {
      inst.count = b.count ?? 2
      inst.body = serializeAst(b.body || [])
    } else if (b.type === 'WHILE') {
      inst.condition = b.condition || 'NOT_AT_GOAL'
      if (b.negateCondition) inst.negateCondition = true
      inst.body = serializeAst(b.body || [])
    } else if (b.type === 'IF') {
      inst.condition = b.condition || 'PATH_AHEAD'
      if (b.negateCondition) inst.negateCondition = true
      inst.thenBody = serializeAst(b.thenBody || b.body || [])
    } else if (b.type === 'IF_ELSE') {
      inst.condition = b.condition || 'PATH_AHEAD'
      if (b.negateCondition) inst.negateCondition = true
      inst.thenBody = serializeAst(b.thenBody || [])
      inst.elseBody = serializeAst(b.elseBody || [])
    }
    return inst
  })
}
