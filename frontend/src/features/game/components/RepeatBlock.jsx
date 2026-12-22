import BlockDropZone from './BlockDropZone'
import WorkspaceBlockItem from './WorkspaceBlockItem'
import { setSolidDragImage } from './astUtils'

/**
 * RepeatBlock Component
 * Counted loop container block with count selector and indented dropzone for its body.
 */
export default function RepeatBlock({
  block,
  index,
  parentId = null,
  branch = null,
  isActive = false,
  isExecuted = false,
  isDraggingActive = false,
  onMoveUp,
  onMoveDown,
  onRemove,
  onChangeCount,
  onDropBlock,
  renderBlock,
  canMoveUp = false,
  canMoveDown = false,
  disabled = false,
}) {
  const count = block.count ?? 2
  const body = block.body || []

  const handleDragStart = (e) => {
    if (disabled) return
    window.__catablocActiveDragId = block.id
    setSolidDragImage(e, {
      label: `REPEAT [ ${count} ]`,
      colorClass: 'bg-amber-400 text-black',
    })

    const payload = {
      source: 'workspace',
      id: block.id,
      blockType: 'REPEAT',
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
  }

  return (
    <div
      draggable={!disabled}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`group border-2 border-black rounded-md shadow-[3px_3px_0px_#000] bg-amber-400 text-black select-none transition-all ${
        isActive
          ? 'block-execution-current z-10'
          : isExecuted
          ? 'block-execution-complete'
          : ''
      }`}
    >
      {/* Header bar */}
      <div className="execution-row flex items-center justify-between px-3 py-2 bg-amber-400 rounded-t-sm">
        <div className="flex items-center gap-2">
          <span
            className="block-grip text-black/40 group-hover:text-black/80 font-mono text-sm leading-none cursor-grab"
            title="Drag loop container"
          >
            ⠿
          </span>
          <span className="font-retro text-xs font-bold tracking-wider">REPEAT</span>

          {/* Iteration Count Dropdown */}
          <select
            value={count}
            disabled={disabled}
            onChange={(e) => {
              e.stopPropagation()
              onChangeCount?.(block.id, parseInt(e.target.value, 10))
            }}
            onClick={(e) => e.stopPropagation()}
            className="px-2 py-0.5 bg-white border border-black rounded font-mono font-bold text-xs cursor-pointer focus:outline-none shadow-inner"
          >
            {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <span className="font-retro text-xs font-bold tracking-wider">TIMES DO</span>
        </div>

        {/* Micro Controls */}
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          {canMoveUp && (
            <button
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation()
                onMoveUp?.(block.id, parentId, branch)
              }}
              title="Move loop up"
              className="w-5 h-5 flex items-center justify-center bg-black/15 hover:bg-black/30 text-black rounded text-[10px] font-bold cursor-pointer"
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
              title="Move loop down"
              className="w-5 h-5 flex items-center justify-center bg-black/15 hover:bg-black/30 text-black rounded text-[10px] font-bold cursor-pointer"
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
            title="Delete loop"
            className="w-5 h-5 flex items-center justify-center bg-black/20 hover:bg-rose-600 hover:text-white text-black rounded text-xs font-bold cursor-pointer ml-1"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Indented Sub-workspace Body */}
      <div className="bg-amber-50/70 dark:bg-black/30 border-t-2 border-black/30 border-l-8 border-l-amber-500 p-2 min-h-[50px] rounded-b-sm">
        {body.length === 0 ? (
          <BlockDropZone
            onDropBlock={onDropBlock}
            targetIndex={0}
            parentId={block.id}
            branch="body"
            isContainerEmpty={true}
            isDraggingActive={isDraggingActive}
          />
        ) : (
          <div className="space-y-1">
            {body.map((childBlock, childIdx) => (
              <WorkspaceBlockItem
                key={childBlock.id}
                block={childBlock}
                index={childIdx}
                parentId={block.id}
                branch="body"
                onDropBlock={onDropBlock}
                disabled={disabled}
              >
                {renderBlock(childBlock, childIdx, block.id, 'body')}
              </WorkspaceBlockItem>
            ))}
            {/* Dedicated append dropzone inside loop */}
            <BlockDropZone
              onDropBlock={onDropBlock}
              targetIndex={body.length}
              parentId={block.id}
              branch="body"
              isDraggingActive={isDraggingActive}
              variant="append"
              hideIdleLabel
            />
          </div>
        )}
      </div>
    </div>
  )
}
