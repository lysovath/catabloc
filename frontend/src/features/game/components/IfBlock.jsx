import BlockDropZone from './BlockDropZone'
import WorkspaceBlockItem from './WorkspaceBlockItem'
import ConditionSelector from './ConditionSelector'
import { setSolidDragImage } from './astUtils'

/**
 * IfBlock Component
 * Conditional branch container executing nested instructions when condition evaluates to true.
 */
export default function IfBlock({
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
  onChangeCondition,
  onToggleNegate,
  onDropBlock,
  renderBlock,
  canMoveUp = false,
  canMoveDown = false,
  disabled = false,
}) {
  const thenBody = block.thenBody || block.body || []

  const handleDragStart = (e) => {
    if (disabled) return
    window.__catablocActiveDragId = block.id
    setSolidDragImage(e, {
      label: 'IF [ SENSOR ]',
      colorClass: 'bg-rose-600 text-white',
    })

    const payload = {
      source: 'workspace',
      id: block.id,
      blockType: 'IF',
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
      className={`group border-2 border-black rounded-md shadow-[3px_3px_0px_#000] bg-rose-600 text-white select-none transition-all ${
        isActive
          ? 'block-execution-current z-10'
          : isExecuted
          ? 'block-execution-complete'
          : ''
      }`}
    >
      {/* Header bar */}
      <div className="execution-row flex items-center justify-between px-3 py-2 bg-rose-600 rounded-t-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="block-grip text-white/40 group-hover:text-white/90 font-mono text-sm leading-none cursor-grab"
            title="Drag if container"
          >
            ⠿
          </span>
          <span className="font-retro text-xs font-bold tracking-wider">IF</span>

          {/* Condition Dropdown */}
          <ConditionSelector
            condition={block.condition || 'PATH_AHEAD'}
            negateCondition={block.negateCondition || false}
            disabled={disabled}
            onChangeCondition={(newCond) => onChangeCondition?.(block.id, newCond)}
            onToggleNegate={(negate) => onToggleNegate?.(block.id, negate)}
          />

          <span className="font-retro text-xs font-bold tracking-wider">THEN</span>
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
              title="Move if block up"
              className="w-5 h-5 flex items-center justify-center bg-black/20 hover:bg-black/40 text-white rounded text-[10px] font-bold cursor-pointer"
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
              title="Move if block down"
              className="w-5 h-5 flex items-center justify-center bg-black/20 hover:bg-black/40 text-white rounded text-[10px] font-bold cursor-pointer"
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
            title="Delete if block"
            className="w-5 h-5 flex items-center justify-center bg-black/30 hover:bg-black/60 text-white rounded text-xs font-bold cursor-pointer ml-1"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Indented Sub-workspace Body */}
      <div className="bg-rose-50/70 dark:bg-black/30 text-black dark:text-white border-t-2 border-black/30 border-l-8 border-l-rose-700 p-2 min-h-[50px] rounded-b-sm">
        {thenBody.length === 0 ? (
          <BlockDropZone
            onDropBlock={onDropBlock}
            targetIndex={0}
            parentId={block.id}
            branch="thenBody"
            isContainerEmpty={true}
            isDraggingActive={isDraggingActive}
          />
        ) : (
          <div className="space-y-1">
            {thenBody.map((childBlock, childIdx) => (
              <WorkspaceBlockItem
                key={childBlock.id}
                block={childBlock}
                index={childIdx}
                parentId={block.id}
                branch="thenBody"
                onDropBlock={onDropBlock}
                disabled={disabled}
              >
                {renderBlock(childBlock, childIdx, block.id, 'thenBody')}
              </WorkspaceBlockItem>
            ))}
            {/* Dedicated append dropzone inside IF */}
            <BlockDropZone
              onDropBlock={onDropBlock}
              targetIndex={thenBody.length}
              parentId={block.id}
              branch="thenBody"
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
