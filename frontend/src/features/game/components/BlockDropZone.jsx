import { useState } from 'react'

/**
 * BlockDropZone Component
 * High-visibility insertion drop target with generous hitboxes,
 * active drag guidance, and append variant.
 */
export default function BlockDropZone({
  onDropBlock,
  targetIndex = 0,
  parentId = null,
  branch = null,
  isContainerEmpty = false,
  isDraggingActive = false,
  variant = 'slot', // 'slot' | 'append'
  hideIdleLabel = false,
  className = '',
}) {
  const [isOver, setIsOver] = useState(false)

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isOver) {
      setIsOver(true)
    }
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsOver(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsOver(false)

    try {
      const dataStr = e.dataTransfer.getData('catabloc/block') || e.dataTransfer.getData('text/plain')
      if (!dataStr) return
      const payload = JSON.parse(dataStr)
      onDropBlock?.(payload, targetIndex, parentId, branch)
    } catch (err) {
      console.error('Failed to parse dropped block payload:', err)
    }
  }

  // 1. Empty container variant (when a loop/if has 0 blocks inside)
  if (isContainerEmpty) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full py-5 px-3 border-2 border-dashed rounded-md flex items-center justify-center text-xs font-mono transition-all ${
          isOver
            ? 'border-amber-500 bg-amber-100 text-amber-950 scale-[1.01] shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-pulse'
            : isDraggingActive
            ? 'border-brand-blue bg-blue-50/70 text-brand-blue animate-pulse'
            : 'border-black/30 bg-black/5 text-gray-500 hover:border-black/50'
        } ${className}`}
      >
        <span className="font-retro text-[11px] font-bold tracking-wide select-none flex items-center gap-1.5">
          <span>{isOver ? '⬇' : '+'}</span>
          <span>{isOver ? 'DROP BLOCK HERE' : 'DROP BLOCKS INSIDE'}</span>
        </span>
      </div>
    )
  }

  // 2. Append variant (prominent drop target at the end of workspace/container)
  if (variant === 'append') {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`w-full border-2 border-dashed rounded-md flex items-center justify-center transition-all cursor-pointer select-none ${
          hideIdleLabel && !isOver && !isDraggingActive ? 'h-2.5 my-0.5 p-0' : 'py-3 px-4'
        } ${
          isOver
            ? 'border-amber-500 bg-amber-100 text-amber-950 scale-[1.01] shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-pulse'
            : isDraggingActive
            ? 'border-brand-blue bg-blue-50/80 text-brand-blue border-solid shadow-[0_0_8px_rgba(12,2,221,0.3)] animate-pulse'
            : hideIdleLabel
            ? 'border-transparent bg-transparent hover:border-black/25 hover:bg-black/5'
            : 'border-black/25 bg-black/5 text-gray-400 hover:border-black/40 hover:bg-black/10 hover:text-gray-600'
        } ${className}`}
      >
        {(isOver || isDraggingActive || !hideIdleLabel) && (
          <span className="font-retro text-[11px] font-bold tracking-wider flex items-center gap-1.5">
            <span>{isOver ? '⬇' : '+'}</span>
            <span>{isOver ? 'RELEASE TO INSERT AT END' : 'DROP HERE TO ADD BELOW'}</span>
          </span>
        )}
      </div>
    )
  }

  // 3. Normal inter-block slot variant
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full transition-all duration-150 relative ${
        isOver
          ? 'py-3 my-1 border-2 border-dashed border-amber-500 bg-amber-100 dark:bg-amber-950/80 text-amber-950 dark:text-amber-200 rounded-md shadow-[0_0_15px_rgba(245,158,11,0.6)] flex items-center justify-center animate-pulse z-20'
          : isDraggingActive
          ? 'h-5 my-0.5 border border-dashed border-brand-blue/60 bg-blue-50/60 rounded flex items-center justify-center text-[9px] font-mono text-brand-blue font-bold opacity-80 hover:opacity-100'
          : 'h-2.5 hover:h-4 my-0.5'
      } ${className}`}
    >
      {isOver ? (
        <span className="font-retro text-[10px] font-bold tracking-wider select-none text-amber-950 dark:text-amber-200">
          ⬇ INSERT HERE ⬇
        </span>
      ) : isDraggingActive ? (
        <span className="font-mono text-[9px] text-brand-blue font-bold select-none opacity-60">
          -- + --
        </span>
      ) : null}
    </div>
  )
}
