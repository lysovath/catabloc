import { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const MAX_HINTS_PER_LEVEL = 3

/**
 * HintButton Component
 * Features:
 * - One-click Socratic hint request
 * - Max 3 hints per attempt (Scaffolded Tier 1 -> 2 -> 3)
 * - Hints reset on replay/reset (simulationState returns to IDLE)
 * - 10-second anti-spam cooldown timer
 * - Friendly retro cat tutor dialogue bubble
 */
export default function HintButton({
  level,
  workspaceBlocks = [],
  lastError = null,
  simulationState = 'IDLE',
  disabled = false,
  className = '',
}) {
  const [loading, setLoading] = useState(false)
  const [hint, setHint] = useState(null)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [hintTierReceived, setHintTierReceived] = useState(1)
  const [cooldown, setCooldown] = useState(0)
  const [errorMsg, setErrorMsg] = useState(null)
  const prevSimState = useRef(simulationState)

  const isExhausted = hintsUsed >= MAX_HINTS_PER_LEVEL

  // Reset hint usage when switching to a different level
  useEffect(() => {
    setHintsUsed(0)
    setHint(null)
    setErrorMsg(null)
  }, [level?.id])

  // Reset hints when simulation resets (replay / reset button)
  // Triggers when state transitions FROM a non-IDLE state BACK to IDLE
  useEffect(() => {
    if (simulationState === 'IDLE' && prevSimState.current !== 'IDLE') {
      setHintsUsed(0)
      setHint(null)
      setErrorMsg(null)
      setCooldown(0)
    }
    prevSimState.current = simulationState
  }, [simulationState])

  // Cooldown countdown effect
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const handleRequestHint = async () => {
    if (loading || cooldown > 0 || disabled || isExhausted) return

    setLoading(true)
    setErrorMsg(null)

    const requestTier = Math.min(hintsUsed + 1, MAX_HINTS_PER_LEVEL)

    try {
      const payload = {
        levelTitle: level?.title || 'Game Level',
        goalDescription: level?.description || '',
        theoryText: level?.theoryText || level?.chapter?.description || '',
        startConfig: level?.startConfig || null,
        goalConfig: level?.goalConfig || null,
        currentBlocks: workspaceBlocks.map((b) => b.type || b),
        lastError: lastError || undefined,
        obstacles: level?.mapLayout?.obstacles || undefined,
        hintTier: requestTier,
      }

      const res = await fetch(`${API_BASE_URL}/ai/hint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        throw new Error(`Hint request failed (${res.status})`)
      }

      const data = await res.json()
      setHint(data.hint)
      setHintTierReceived(data.tier || requestTier)
      setHintsUsed((prev) => prev + 1)
      setCooldown(10) // 10-second cooldown rule
    } catch (err) {
      console.error('Hint error:', err)
      setErrorMsg('The cat tutor is taking a quick nap! Try again in a moment.')
      setCooldown(5)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {/* The Hint Action Button */}
      <button
        type="button"
        disabled={loading || cooldown > 0 || disabled || isExhausted}
        onClick={handleRequestHint}
        className={`px-3 py-1.5 border-2 border-black rounded-md font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
          isExhausted
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed border-gray-400 shadow-none'
            : cooldown > 0 || disabled
            ? 'bg-gray-100 text-gray-500 cursor-not-allowed border-gray-400 shadow-none'
            : 'bg-amber-300 hover:bg-amber-400 text-black active:bg-amber-500'
        }`}
        title={
          isExhausted
            ? 'You have used all 3 hints for this attempt! Reset to get new hints.'
            : cooldown > 0
            ? `Wait ${cooldown}s before asking again`
            : `Ask Cat Tutor for a hint (${MAX_HINTS_PER_LEVEL - hintsUsed} left)`
        }
      >
        <span>💡</span>
        <span>
          {loading
            ? 'PAW-SING...'
            : isExhausted
            ? 'NO HINTS LEFT (3/3)'
            : cooldown > 0
            ? `WAIT (${cooldown}s)`
            : `HINT (${MAX_HINTS_PER_LEVEL - hintsUsed}/${MAX_HINTS_PER_LEVEL})`}
        </span>
      </button>

      {/* Active Hint Cat Dialogue Bubble */}
      {hint && (
        <div className="relative bg-amber-50 border-2 border-black rounded-lg p-3 shadow-[3px_3px_0px_#000] text-xs font-sans text-gray-800 animate-fadeIn">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="font-retro text-[10px] font-bold text-amber-900 uppercase flex items-center gap-1">
              <span>🐱</span> Cat Tutor Clue
              <span className="ml-1 px-1.5 py-0.2 bg-amber-200 border border-amber-400 rounded text-[9px] text-amber-900 font-mono">
                Tier {hintTierReceived}/3: {hintTierReceived === 1 ? 'Nudge' : hintTierReceived === 2 ? 'Concept' : 'Logic Audit'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setHint(null)}
              className="text-gray-400 hover:text-black font-bold text-xs leading-none"
              title="Dismiss hint"
            >
              ✕
            </button>
          </div>
          <p className="leading-relaxed">{hint}</p>
        </div>
      )}

      {/* Fallback Error Message */}
      {errorMsg && (
        <div className="text-[11px] font-sans text-rose-600 bg-rose-50 border border-rose-300 p-2 rounded">
          {errorMsg}
        </div>
      )}
    </div>
  )
}

HintButton.propTypes = {
  level: PropTypes.object,
  workspaceBlocks: PropTypes.array,
  lastError: PropTypes.string,
  simulationState: PropTypes.string,
  disabled: PropTypes.bool,
  className: PropTypes.string,
}
