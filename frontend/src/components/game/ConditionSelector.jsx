import { useState, useRef, useEffect } from 'react'
import { CONDITIONS } from './astUtils'

/**
 * ConditionSelector Component
 * Tactile cartridge slot with friendly plain-language sensors and clean negation toggle.
 */
export default function ConditionSelector({
  condition = 'PATH_AHEAD',
  negateCondition = false,
  onChangeCondition,
  onToggleNegate,
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  const activeCondition = CONDITIONS.find((c) => c.id === condition) || CONDITIONS[0]

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Don't show confusing double-negative "NOT" if condition is already an explicit negative like NOT_AT_GOAL
  const showNegateButton = !activeCondition.isNegative

  return (
    <div className="relative inline-flex items-center gap-1.5 font-sans" ref={dropdownRef}>
      {/* Optional NOT toggle for positive conditions */}
      {showNegateButton && (
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation()
            onToggleNegate?.(!negateCondition)
          }}
          title={negateCondition ? 'Logic inverted (IS NOT)' : 'Click to invert condition (IS NOT)'}
          className={`px-1.5 py-0.5 text-[10px] font-retro font-bold rounded border-2 transition-all cursor-pointer select-none ${
            negateCondition
              ? 'bg-rose-500 text-white border-black shadow-[1.5px_1.5px_0px_#000] animate-pulse'
              : 'bg-black/20 text-white/90 hover:bg-black/40 border-black/30'
          }`}
        >
          {negateCondition ? 'NOT' : '+ NOT'}
        </button>
      )}

      {/* Tactile Cartridge Slot Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen((prev) => !prev)
        }}
        title="Select sensor condition"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-yellow-50 text-black text-xs font-mono font-bold rounded-md border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer transition-all"
      >
        <span className="font-retro text-[11px] tracking-wide text-gray-900 font-bold">
          {activeCondition.friendlyLabel || activeCondition.label}
        </span>
        <span className="text-gray-500 text-[10px] ml-0.5">▾</span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-72 bg-white text-black border-3 border-black rounded-lg shadow-[6px_6px_0px_#000] py-1 max-h-72 overflow-y-auto animate-fadeIn">
          <div className="px-3 py-1.5 text-[10px] font-retro font-bold text-gray-500 uppercase tracking-wider border-b-2 border-gray-200 flex items-center justify-between">
            <span>Sensor Conditions</span>
            <span className="text-[9px] text-gray-400">Click to choose</span>
          </div>

          <div className="p-1 space-y-0.5">
            {CONDITIONS.map((cond) => {
              const isSelected = cond.id === condition
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onChangeCondition?.(cond.id)
                    // If switching to an already-negative condition, reset negateCondition to false
                    if (cond.isNegative && negateCondition) {
                      onToggleNegate?.(false)
                    }
                    setIsOpen(false)
                  }}
                  className={`w-full text-left px-2.5 py-2 flex items-start gap-2.5 rounded-md hover:bg-yellow-100 transition-colors cursor-pointer text-xs ${
                    isSelected ? 'bg-amber-100/90 font-bold border-2 border-black shadow-[2px_2px_0px_#000]' : 'border border-transparent'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-retro text-xs font-bold text-gray-900 leading-tight">
                      {cond.friendlyLabel}
                    </div>
                    <div className="text-[10px] text-gray-500 font-sans mt-0.5 line-clamp-1">{cond.desc}</div>
                  </div>
                  {isSelected && <span className="text-brand-blue font-bold text-sm">✓</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
