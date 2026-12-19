import { useState, useEffect, useCallback } from 'react'
import BlockDropZone from './BlockDropZone'
import WorkspaceBlockItem from './WorkspaceBlockItem'
import DraggableBlock from './DraggableBlock'
import RepeatBlock from './RepeatBlock'
import WhileBlock from './WhileBlock'
import IfBlock from './IfBlock'
import IfElseBlock from './IfElseBlock'

import {
  createBlockInstance,
  countTotalBlocks,
} from './astUtils'

/**
 * BlockWorkspace Component
 * Manages hierarchical block instructions, drop insertion, reordering, and AST serialization.
 */
export default function BlockWorkspace({
  blocks = [],
  onChangeBlocks,
  activeStepBlockId = null,
  executedStepBlockIds = [],
  targetBlocks = 5,
  maxBlocks = 15,
  disabled = false,
  className = '',
}) {
  const [isDragging, setIsDragging] = useState(false)
  const totalCount = countTotalBlocks(blocks)

  // Listen to global drag start/end so drop zones illuminate while any block is dragged
  useEffect(() => {
    const handleGlobalDragStart = (e) => {
      setIsDragging(true)
      try {
        const d = e.dataTransfer?.getData('catabloc/block') || e.dataTransfer?.getData('text/plain')
        if (d) {
          const parsed = JSON.parse(d)
          window.__catablocActiveDragId = parsed.id || null
        }
      } catch {
        // Ignore unparseable or external drag data
      }
    }
    const handleGlobalDragEnd = () => {
      setIsDragging(false)
      window.__catablocActiveDragId = null
    }

    window.addEventListener('dragstart', handleGlobalDragStart)
    window.addEventListener('dragend', handleGlobalDragEnd)
    window.addEventListener('drop', handleGlobalDragEnd)

    return () => {
      window.removeEventListener('dragstart', handleGlobalDragStart)
      window.removeEventListener('dragend', handleGlobalDragEnd)
      window.removeEventListener('drop', handleGlobalDragEnd)
    }
  }, [])

  // Recursive block finder/updater
  const updateTree = useCallback(
    (updater) => {
      onChangeBlocks?.(updater(blocks))
    },
    [blocks, onChangeBlocks],
  )

  // Insert block into tree
  const handleDropBlock = useCallback(
    (payload, targetIndex, parentId, branch) => {
      if (disabled) return

      let blockToInsert = null

      if (payload.source === 'toolbox') {
        blockToInsert = createBlockInstance(payload.blockType)
      }

      updateTree((currentBlocks) => {
        let tree = JSON.parse(JSON.stringify(currentBlocks))

        // If moving existing block from workspace
        if (payload.source === 'workspace') {
          // Prevent dropping container into itself or its own descendant!
          if (payload.id === parentId || isDescendantOf(tree, payload.id, parentId)) {
            return tree
          }

          // If dropping into a parent container, verify parent exists in tree
          if (parentId && !findBlockById(tree, parentId)) {
            return tree
          }

          // Extract moving block from tree safely
          const extracted = extractBlockFromTree(tree, payload.id)
          if (!extracted) return tree
          blockToInsert = extracted
        }

        if (!blockToInsert) return tree

        // Account for downward index shift when moving within the same container
        const isSameContainer =
          payload.source === 'workspace' &&
          (payload.sourceParentId || null) === (parentId || null) &&
          (payload.sourceBranch || 'body') === (branch || 'body')

        let finalTargetIndex = targetIndex
        if (
          isSameContainer &&
          typeof payload.sourceIndex === 'number' &&
          payload.sourceIndex < targetIndex
        ) {
          finalTargetIndex = targetIndex - 1
        }

        // Insert at target location
        if (!parentId) {
          const clampedIndex = Math.min(Math.max(0, finalTargetIndex), tree.length)
          tree.splice(clampedIndex, 0, blockToInsert)
        } else {
          insertIntoContainer(tree, parentId, branch || 'body', finalTargetIndex, blockToInsert)
        }

        return tree
      })
    },
    [disabled, updateTree],
  )

  // Move block up or down
  const handleMoveBlock = useCallback(
    (id, parentId, branch, offset) => {
      if (disabled) return
      updateTree((currentBlocks) => {
        const tree = JSON.parse(JSON.stringify(currentBlocks))
        const list = parentId
          ? findBranchList(tree, parentId, branch)
          : tree

        if (!list) return tree
        const idx = list.findIndex((b) => b.id === id)
        if (idx === -1) return tree

        const newIdx = idx + offset
        if (newIdx < 0 || newIdx >= list.length) return tree

        const [item] = list.splice(idx, 1)
        list.splice(newIdx, 0, item)
        return tree
      })
    },
    [disabled, updateTree],
  )

  // Remove block
  const handleRemoveBlock = useCallback(
    (id) => {
      if (disabled) return
      updateTree((currentBlocks) => {
        const tree = JSON.parse(JSON.stringify(currentBlocks))
        extractBlockFromTree(tree, id)
        return tree
      })
    },
    [disabled, updateTree],
  )

  // Update block properties (count, condition, negateCondition)
  const handleUpdateBlockProp = useCallback(
    (id, updates) => {
      if (disabled) return
      updateTree((currentBlocks) => {
        const tree = JSON.parse(JSON.stringify(currentBlocks))
        const target = findBlockById(tree, id)
        if (target) {
          Object.assign(target, updates)
        }
        return tree
      })
    },
    [disabled, updateTree],
  )

  // Render a block item recursively
  const renderBlock = (block, index, parentId = null, branch = null, siblingCount = 1) => {
    const isActive = activeStepBlockId === block.id
    const isExecuted = !isActive && executedStepBlockIds.includes(block.id)
    const canMoveUp = index > 0
    const canMoveDown = index < siblingCount - 1

    const commonProps = {
      key: block.id,
      block,
      index,
      parentId,
      branch,
      isActive,
      isExecuted,
      isDraggingActive: isDragging,
      canMoveUp,
      canMoveDown,
      disabled,
      onDragStateChange: setIsDragging,
      onMoveUp: (id, pId, b) => handleMoveBlock(id, pId, b, -1),
      onMoveDown: (id, pId, b) => handleMoveBlock(id, pId, b, 1),
      onRemove: (id) => handleRemoveBlock(id),
      onDropBlock: handleDropBlock,
      renderBlock: (child, cIdx, pId, br) => {
        const parent = findBlockById(blocks, pId)
        const count = parent?.[br]?.length || 1
        return renderBlock(child, cIdx, pId, br, count)
      },
    }

    if (block.type === 'REPEAT') {
      return (
        <RepeatBlock
          {...commonProps}
          onChangeCount={(id, count) => handleUpdateBlockProp(id, { count })}
        />
      )
    }

    if (block.type === 'WHILE') {
      return (
        <WhileBlock
          {...commonProps}
          onChangeCondition={(id, condition) => handleUpdateBlockProp(id, { condition })}
          onToggleNegate={(id, negateCondition) => handleUpdateBlockProp(id, { negateCondition })}
        />
      )
    }

    if (block.type === 'IF') {
      return (
        <IfBlock
          {...commonProps}
          onChangeCondition={(id, condition) => handleUpdateBlockProp(id, { condition })}
          onToggleNegate={(id, negateCondition) => handleUpdateBlockProp(id, { negateCondition })}
        />
      )
    }

    if (block.type === 'IF_ELSE') {
      return (
        <IfElseBlock
          {...commonProps}
          onChangeCondition={(id, condition) => handleUpdateBlockProp(id, { condition })}
          onToggleNegate={(id, negateCondition) => handleUpdateBlockProp(id, { negateCondition })}
        />
      )
    }

    return <DraggableBlock {...commonProps} />
  }

  return (
    <div
      className={`bg-white dark:bg-gray-900 border-2 border-black rounded-lg shadow-[4px_4px_0px_#000] p-3 flex flex-col gap-3 min-h-[420px] select-none ${className}`}
    >
      {/* Workspace Header with Par & Stats */}
      <div className="flex items-center justify-between border-b-2 border-black pb-2.5 flex-wrap gap-2">
        <div>
          <h3 className="font-retro text-xs font-bold tracking-wider text-black dark:text-white uppercase">
            Program Workspace
          </h3>
          <div className="text-[10px] text-gray-500 font-mono">
            Build your code sequence with drag & drop
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Par Tracker Badge */}
          <div
            className={`px-2.5 py-1 border-2 border-black rounded-md text-xs font-mono font-bold shadow-[2px_2px_0px_#000] ${
              totalCount <= targetBlocks
                ? 'bg-emerald-100 text-emerald-800'
                : totalCount <= maxBlocks
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-800 animate-pulse'
            }`}
          >
            <span>Blocks: {totalCount}</span>
            <span className="text-gray-500 font-normal"> / {targetBlocks} target</span>
            {totalCount <= targetBlocks && <span className="ml-1 text-emerald-600">★ ★ ★</span>}
          </div>

          {/* Clear Workspace button */}
          {blocks.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear all blocks from workspace?')) {
                  onChangeBlocks?.([])
                }
              }}
              className="px-2 py-1 bg-gray-100 hover:bg-rose-100 text-gray-700 hover:text-rose-700 border border-black rounded text-[11px] font-retro font-bold cursor-pointer transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Block List Canvas */}
      <div
        className="flex-1 overflow-y-auto max-h-[calc(100vh-320px)] p-1"
        onDragOver={(e) => {
          if (!disabled) {
            e.preventDefault()
          }
        }}
        onDrop={(e) => {
          if (disabled) return
          e.preventDefault()
          try {
            const dataStr = e.dataTransfer.getData('catabloc/block') || e.dataTransfer.getData('text/plain')
            if (!dataStr) return
            const payload = JSON.parse(dataStr)
            handleDropBlock(payload, blocks.length, null, null)
          } catch (err) {
            console.error('Failed to parse canvas drop payload:', err)
          }
        }}
      >
        {blocks.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-6 text-center">
            <p className="font-retro text-xs text-gray-500 mb-1">WORKSPACE IS EMPTY</p>
            <p className="text-xs text-gray-400 font-sans max-w-xs mb-4">
              Drag blocks from the toolbox on the left or single-click them to assemble your algorithm.
            </p>
            <BlockDropZone
              onDropBlock={handleDropBlock}
              targetIndex={0}
              parentId={null}
              isContainerEmpty={true}
              isDraggingActive={isDragging}
              className="max-w-xs"
            />
          </div>
        ) : (
          <div className="space-y-1">
            {blocks.map((block, idx) => (
              <WorkspaceBlockItem
                key={block.id}
                block={block}
                index={idx}
                parentId={null}
                branch={null}
                onDropBlock={handleDropBlock}
                disabled={disabled}
              >
                {renderBlock(block, idx, null, null, blocks.length)}
              </WorkspaceBlockItem>
            ))}

            {/* Prominent Append Drop Zone at bottom of workspace */}
            <div className="pt-2">
              <BlockDropZone
                onDropBlock={handleDropBlock}
                targetIndex={blocks.length}
                parentId={null}
                isDraggingActive={isDragging}
                variant="append"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ======================== TREE HELPER UTILS ========================

function findBlockById(tree, id) {
  for (const b of tree) {
    if (b.id === id) return b
    if (b.body) {
      const found = findBlockById(b.body, id)
      if (found) return found
    }
    if (b.thenBody) {
      const found = findBlockById(b.thenBody, id)
      if (found) return found
    }
    if (b.elseBody) {
      const found = findBlockById(b.elseBody, id)
      if (found) return found
    }
  }
  return null
}

function findBranchList(tree, parentId, branch) {
  const parent = findBlockById(tree, parentId)
  if (!parent) return null
  return parent[branch || 'body'] || null
}

function insertIntoContainer(tree, parentId, branch, targetIndex, block) {
  const parent = findBlockById(tree, parentId)
  if (!parent) return
  if (!parent[branch]) parent[branch] = []
  const list = parent[branch]
  const clamped = Math.min(Math.max(0, targetIndex), list.length)
  list.splice(clamped, 0, block)
}

function extractBlockFromTree(tree, id) {
  for (let i = 0; i < tree.length; i++) {
    if (tree[i].id === id) {
      return tree.splice(i, 1)[0]
    }
    if (tree[i].body) {
      const found = extractBlockFromTree(tree[i].body, id)
      if (found) return found
    }
    if (tree[i].thenBody) {
      const found = extractBlockFromTree(tree[i].thenBody, id)
      if (found) return found
    }
    if (tree[i].elseBody) {
      const found = extractBlockFromTree(tree[i].elseBody, id)
      if (found) return found
    }
  }
  return null
}

function isDescendantOf(tree, ancestorId, targetId) {
  if (!ancestorId || !targetId) return false
  const ancestor = findBlockById(tree, ancestorId)
  if (!ancestor) return false

  const checkChildren = (block) => {
    const branches = [block.body, block.thenBody, block.elseBody].filter(Boolean)
    for (const list of branches) {
      for (const child of list) {
        if (child.id === targetId) return true
        if (checkChildren(child)) return true
      }
    }
    return false
  }

  return checkChildren(ancestor)
}
