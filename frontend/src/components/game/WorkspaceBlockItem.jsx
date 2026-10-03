import { useState, useRef, useEffect } from 'react'

/**
 * WorkspaceBlockItem Component
 * Wraps individual blocks in the workspace to provide dynamic
 * top-half / bottom-half dropzone detection and insertion affordances.
 */
export default function WorkspaceBlockItem({
  children,
  block,
  index,
  parentId = null,
  branch = null,
  onDropBlock,
  disabled = false,
  className = '',
}) {
  const containerRef = useRef(null)
  const [dropPosition, setDropPosition] = useState(null) // 'top' | 'bottom' | null

  // Clear drop indicator on global drag termination
  useEffect(() => {
    const handleGlobalDragEnd = () => {
      setDropPosition(null)
    }
    window.addEventListener('dragend', handleGlobalDragEnd)
    window.addEventListener('drop', handleGlobalDragEnd)
    return () => {
      window.removeEventListener('dragend', handleGlobalDragEnd)
      window.removeEventListener('drop', handleGlobalDragEnd)
    }
  }, [])

  const handleDragOver = (e) => {
    if (disabled) return
    e.preventDefault()
    e.stopPropagation()

    // Avoid self-drop hover affordance
    if (window.__catablocActiveDragId && window.__catablocActiveDragId === block?.id) {
      if (dropPosition) setDropPosition(null)
      return
    }

    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    if (rect.height === 0) return

    const offsetY = e.clientY - rect.top
    const isTopHalf = offsetY < rect.height / 2
    const nextPos = isTopHalf ? 'top' : 'bottom'

    if (dropPosition !== nextPos) {
      setDropPosition(nextPos)
    }
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    // Only reset if cursor truly exits the container boundary
    if (containerRef.current && !containerRef.current.contains(e.relatedTarget)) {
      setDropPosition(null)
    }
  }

  const handleDrop = (e) => {
    if (disabled) return
    e.preventDefault()
    e.stopPropagation()

    let pos = dropPosition
    if (!pos && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      pos = e.clientY - rect.top < rect.height / 2 ? 'top' : 'bottom'
    }
    setDropPosition(null)

    try {
      const dataStr = e.dataTransfer.getData('catabloc/block') || e.dataTransfer.getData('text/plain')
      if (!dataStr) return
      const payload = JSON.parse(dataStr)

      // Prevent dropping on self
      if (payload.id === block?.id) return

      const targetIndex = pos === 'top' ? index : index + 1
      onDropBlock?.(payload, targetIndex, parentId, branch)
    } catch (err) {
      console.error('Failed to parse dropped block payload in WorkspaceBlockItem:', err)
    }
  }

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative transition-all duration-150 ${className}`}
    >
      {/* Dynamic Drop Slot: INSERT ABOVE */}
      {dropPosition === 'top' && (
        <div className="w-full py-2 my-1 border-2 border-dashed border-amber-500 bg-amber-100 dark:bg-amber-950/80 text-amber-950 dark:text-amber-200 rounded-md shadow-[0_0_15px_rgba(245,158,11,0.6)] flex items-center justify-center animate-pulse select-none z-20">
          <span className="font-retro text-[10px] font-bold tracking-wider flex items-center gap-1.5">
            <span>⬇</span>
            <span>INSERT ABOVE</span>
            <span>⬇</span>
          </span>
        </div>
      )}

      {/* Block Content with tactile displacement affordance */}
      <div
        className={`transition-transform duration-100 ${
          dropPosition === 'top'
            ? 'translate-y-0.5'
            : dropPosition === 'bottom'
            ? '-translate-y-0.5'
            : ''
        }`}
      >
        {children}
      </div>

      {/* Dynamic Drop Slot: INSERT BELOW */}
      {dropPosition === 'bottom' && (
        <div className="w-full py-2 my-1 border-2 border-dashed border-amber-500 bg-amber-100 dark:bg-amber-950/80 text-amber-950 dark:text-amber-200 rounded-md shadow-[0_0_15px_rgba(245,158,11,0.6)] flex items-center justify-center animate-pulse select-none z-20">
          <span className="font-retro text-[10px] font-bold tracking-wider flex items-center gap-1.5">
            <span>⬇</span>
            <span>INSERT BELOW</span>
            <span>⬇</span>
          </span>
        </div>
      )}
    </div>
  )
}
