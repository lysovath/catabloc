import { useState, useEffect } from 'react'
import { setSolidDragImage } from './astUtils'

const BLOCK_META = {
  MOVE_FORWARD: {
    label: 'MOVE FORWARD',
    colorClass: 'bg-brand-blue text-white',
    desc: 'Move 1 tile ahead',
  },
  TURN_LEFT: {
    label: 'TURN LEFT',
    colorClass: 'bg-purple-600 text-white',
    desc: 'Rotate 90° counter-clockwise',
  },
  TURN_RIGHT: {
    label: 'TURN RIGHT',
    colorClass: 'bg-purple-700 text-white',
    desc: 'Rotate 90° clockwise',
  },
  JUMP: {
    label: 'JUMP',
    colorClass: 'bg-amber-600 text-white',
    desc: 'Leap 2 tiles ahead over hazards',
  },
  COLLECT: {
    label: 'COLLECT',
    colorClass: 'bg-emerald-600 text-white',
    desc: 'Pick up item on current tile',
  },
}

/**
 * DraggableBlock Component
 * Tactile neo-brutalist action block chip with custom solid drag image,
 * reorder arrows, and active simulation ring.
 */
export default function DraggableBlock({
  block,
  index,
  parentId = null,
  branch = null,
  isActive = false,
  isExecuted = false,
  onMoveUp,
  onMoveDown,
  onRemove,
  onDragStateChange,
  canMoveUp = false,
  canMoveDown = false,
  disabled = false,
}) {
  const [isSelfDragging, setIsSelfDragging] = useState(false)

  // Listen to global dragend/drop to guarantee drag state cleans up reliably
  useEffect(() => {
    const resetDrag = () => {
      setIsSelfDragging(false)
      if (window.__catablocActiveDragId === block?.id) {
        window.__catablocActiveDragId = null
      }
      onDragStateChange?.(false)
    }
    window.addEventListener('dragend', resetDrag)
    window.addEventListener('drop', resetDrag)
    return () => {
      window.removeEventListener('dragend', resetDrag)
      window.removeEventListener('drop', resetDrag)
    }
  }, [block?.id, onDragStateChange])

  const meta = BLOCK_META[block.type] || {
    label: block.type,
    colorClass: 'bg-gray-700 text-white',
  }

  const handleDragStart = (e) => {
    if (disabled) return
    window.__catablocActiveDragId = block.id
    setIsSelfDragging(true)
    onDragStateChange?.(true)

    // Set custom 100% opaque drag image
    setSolidDragImage(e, {
      label: meta.label,
      colorClass: meta.colorClass,
    })

    const payload = {
      source: 'workspace',
      id: block.id,
      blockType: block.type,
      sourceIndex: index,
      sourceParentId: parentId,
      sourceBranch: branch,
    }
    const payloadStr = JSON.stringify(payload)
    e.dataTransfer.setData('catabloc/block', payloadStr)
    e.dataTransfer.setData('text/plain', payloadStr)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    window.__catablocActiveDragId = null
    setIsSelfDragging(false)
    onDragStateChange?.(false)
  }

  return (
    <div
      draggable={!disabled}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`execution-row group relative flex items-center justify-between px-3 py-2 border-2 border-black rounded-md shadow-[3px_3px_0px_#000] select-none transition-all cursor-grab active:cursor-grabbing ${
        meta.colorClass
      } ${
        isSelfDragging
          ? 'opacity-40 border-dashed scale-[0.98]'
          : isActive
            ? 'block-execution-current z-10'
            : isExecuted
            ? 'block-execution-complete'
          : 'hover:translate-x-0.5'
      }`}
    >
      {/* Left: Grip handle + Command Label */}
      <div className="flex items-center gap-2">
        <span
          className="block-grip text-black/40 group-hover:text-black/70 dark:text-white/40 dark:group-hover:text-white/80 font-mono text-sm leading-none cursor-grab"
          title="Drag to reorder"
        >
          ⠿
        </span>
        <span className="font-retro text-xs tracking-wider uppercase font-bold">
          {meta.label}
        </span>
      </div>

      {/* Right: Micro Controls (Reorder & Delete) */}
      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
        {canMoveUp && (
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onMoveUp?.(block.id, parentId, branch)
            }}
            title="Move block up"
            className="w-5 h-5 flex items-center justify-center bg-black/20 hover:bg-black/40 active:bg-black/60 text-white rounded text-[10px] font-bold cursor-pointer"
          >
            ▲
          </button>
        )}
        {canMoveDown && (
          <button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onMoveDown?.(block.id, parentId, branch)
            }}
            title="Move block down"
            className="w-5 h-5 flex items-center justify-center bg-black/20 hover:bg-black/40 active:bg-black/60 text-white rounded text-[10px] font-bold cursor-pointer"
          >
            ▼
          </button>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation()
            onRemove?.(block.id, parentId, branch)
          }}
          title="Delete block"
          className="w-5 h-5 flex items-center justify-center bg-black/30 hover:bg-rose-600 active:bg-rose-700 text-white rounded text-xs font-bold cursor-pointer ml-1"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
