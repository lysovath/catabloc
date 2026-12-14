const TOOLBOX_META = {
  // Actions
  MOVE_FORWARD: {
    label: 'MOVE FORWARD',
    category: 'ACTIONS',
    colorClass: 'bg-brand-blue text-white hover:bg-brand-blue-hover',
    desc: 'Move 1 step ahead in facing direction',
  },
  TURN_LEFT: {
    label: 'TURN LEFT',
    category: 'ACTIONS',
    colorClass: 'bg-purple-600 text-white hover:bg-purple-700',
    desc: 'Rotate 90° counter-clockwise',
  },
  TURN_RIGHT: {
    label: 'TURN RIGHT',
    category: 'ACTIONS',
    colorClass: 'bg-purple-700 text-white hover:bg-purple-800',
    desc: 'Rotate 90° clockwise',
  },
  JUMP: {
    label: 'JUMP',
    category: 'ACTIONS',
    colorClass: 'bg-amber-600 text-white hover:bg-amber-700',
    desc: 'Leap 2 tiles forward over hazards',
  },
  COLLECT: {
    label: 'COLLECT',
    category: 'ACTIONS',
    colorClass: 'bg-emerald-600 text-white hover:bg-emerald-700',
    desc: 'Pick up key or coin on tile',
  },

  // Loops
  REPEAT: {
    label: 'REPEAT [ N ]',
    category: 'LOOPS',
    colorClass: 'bg-yellow-400 text-black hover:bg-yellow-300',
    desc: 'Loop nested code N times',
  },
  WHILE: {
    label: 'WHILE [ SENSOR ]',
    category: 'LOOPS',
    colorClass: 'bg-teal-600 text-white hover:bg-teal-700',
    desc: 'Loop while sensor condition is true',
  },

  // Conditionals
  IF: {
    label: 'IF [ SENSOR ]',
    category: 'CONDITIONALS',
    colorClass: 'bg-rose-600 text-white hover:bg-rose-700',
    desc: 'Execute if sensor condition is true',
  },
  IF_ELSE: {
    label: 'IF / ELSE',
    category: 'CONDITIONALS',
    colorClass: 'bg-rose-700 text-white hover:bg-rose-800',
    desc: 'Branch execution based on sensor',
  },
}

const CATEGORY_ORDER = ['ACTIONS', 'LOOPS', 'CONDITIONALS']

/**
 * BlockToolbox Component
 * Palette of available blocks configured by level rules.
 * Supports both drag-and-drop and click-to-add.
 */
import { setSolidDragImage } from './astUtils'

export default function BlockToolbox({
  allowedBlocks = [],
  onAddBlock,
  onDragStateChange,
  disabled = false,
  className = '',
}) {
  const effectiveBlocks =
    allowedBlocks && allowedBlocks.length > 0
      ? allowedBlocks
      : Object.keys(TOOLBOX_META)

  // Group by category
  const grouped = effectiveBlocks.reduce((acc, type) => {
    const meta = TOOLBOX_META[type] || {
      label: type,
      category: 'ACTIONS',
      colorClass: 'bg-gray-700 text-white',
    }
    const cat = meta.category || 'ACTIONS'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push({ type, ...meta })
    return acc
  }, {})

  const handleDragStart = (e, item) => {
    if (disabled) return
    onDragStateChange?.(true)

    // Set custom 100% opaque drag image
    setSolidDragImage(e, {
      label: item.label,
      colorClass: item.colorClass,
    })

    const payload = {
      source: 'toolbox',
      blockType: item.type,
    }
    const payloadStr = JSON.stringify(payload)
    e.dataTransfer.setData('catabloc/block', payloadStr)
    e.dataTransfer.setData('text/plain', payloadStr)
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDragEnd = () => {
    onDragStateChange?.(false)
  }

  return (
    <div
      className={`bg-white dark:bg-gray-900 border-2 border-black rounded-lg shadow-[4px_4px_0px_#000] p-3 flex flex-col gap-3 select-none ${className}`}
    >
      <div className="flex items-center justify-between border-b-2 border-black pb-2">
        <div className="flex items-center gap-1.5">
          <h3 className="font-retro text-xs font-bold tracking-wider text-black dark:text-white uppercase">
            Block Toolbox
          </h3>
        </div>
        <span className="text-[10px] font-mono text-gray-500">Drag or click to add</span>
      </div>

      <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
        {CATEGORY_ORDER.map((category) => {
          const items = grouped[category]
          if (!items || items.length === 0) return null

          return (
            <div key={category} className="space-y-1.5">
              <div className="text-[10px] font-retro font-bold text-gray-500 uppercase tracking-wider px-1">
                {category}
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {items.map((item) => (
                  <div
                    key={item.type}
                    draggable={!disabled}
                    onDragStart={(e) => handleDragStart(e, item)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      if (!disabled) onAddBlock?.(item.type)
                    }}
                    title={`${item.desc} (Click to add or drag to slot)`}
                    className={`group relative flex items-center justify-between px-2.5 py-2 border-2 border-black rounded-md shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-grab active:cursor-grabbing transition-all ${
                      item.colorClass
                    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center">
                      <span className="font-retro text-[11px] font-bold tracking-wider">
                        {item.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      className="text-xs font-bold opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-transform bg-black/20 rounded px-1.5 py-0.5 leading-none cursor-pointer"
                      title="Click to append block"
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
