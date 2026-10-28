import { useCallback, useEffect, useState } from 'react'

/**
 * Drives the homepage preview: walks a step index along a route, one cell at a time.
 *
 * Exactly one timer chain is ever alive. Every run is owned by an effect whose
 * cleanup cancels it, so rapid Replay clicks, StrictMode double-mounting and
 * unmounting can never leave two sequences running or a timer firing late.
 *
 * @param {Object} options
 * @param {number} options.stepCount - number of cells on the route (start included)
 * @param {boolean} [options.autoplay=true] - start walking on mount
 * @param {boolean} [options.loop=true] - restart after the success pause
 * @returns {{ stepIndex: number, status: 'idle'|'running'|'success', replay: () => void }}
 */
export function useCatRoute({
  stepCount,
  autoplay = true,
  loop = true,
  startDelayMs = 900,
  stepMs = 650,
  successHoldMs = 2600,
}) {
  const [stepIndex, setStepIndex] = useState(0)
  const [status, setStatus] = useState(autoplay ? 'running' : 'idle')
  // 0 = nothing scheduled; bumping the token starts a fresh run
  const [runToken, setRunToken] = useState(autoplay ? 1 : 0)

  useEffect(() => {
    if (runToken === 0) return undefined

    let cancelled = false
    let timer = null
    const wait = (ms) =>
      new Promise((resolve) => {
        timer = setTimeout(resolve, ms)
      })

    const play = async () => {
      await wait(startDelayMs) // sit on the start cell first
      for (let i = 1; i < stepCount; i += 1) {
        if (cancelled) return
        setStepIndex(i)
        await wait(stepMs)
      }
      if (cancelled) return
      setStatus('success')
      await wait(successHoldMs)
      if (cancelled) return
      if (loop) {
        setStepIndex(0)
        setStatus('running')
        setRunToken((token) => token + 1)
      }
    }

    play()

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [runToken, stepCount, loop, startDelayMs, stepMs, successHoldMs])

  const replay = useCallback(() => {
    setStepIndex(0)
    setStatus('running')
    setRunToken((token) => token + 1)
  }, [])

  return { stepIndex, status, replay }
}
