import { useRef, useEffect } from 'react'

/**
 * Retro Neo-Brutalist Individual Digit OTP / Verification Code Input
 *
 * @param {Object} props
 * @param {number} [props.length=6] - Number of digit fields
 * @param {string} props.value - Controlled code string
 * @param {(code: string) => void} props.onChange - Value change handler
 * @param {string} [props.label='6-DIGIT VERIFICATION CODE'] - Field label
 * @param {string} [props.error] - Validation error message
 * @param {boolean} [props.disabled=false] - Disable inputs
 * @param {boolean} [props.autoFocus=true] - Auto focus first input on mount
 * @param {string} [props.className=''] - Container class overrides
 */
export default function OtpInput({
  length = 6,
  value = '',
  onChange,
  label = '6-DIGIT VERIFICATION CODE',
  error,
  disabled = false,
  autoFocus = true,
  className = '',
}) {
  const inputRefs = useRef([])
  const digits = Array.from({ length }, (_, i) => value[i] || '')

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus()
    }
  }, [autoFocus])

  const handleInputChange = (index, e) => {
    const rawVal = e.target.value
    const cleaned = rawVal.replace(/\D/g, '')

    if (!cleaned) {
      // Character was deleted or invalid non-digit
      const newDigits = [...digits]
      newDigits[index] = ''
      onChange(newDigits.join(''))
      return
    }

    if (cleaned.length > 1) {
      // User pasted or typed multiple digits directly in one input
      const newDigits = [...digits]
      for (let i = 0; i < cleaned.length && index + i < length; i++) {
        newDigits[index + i] = cleaned[i]
      }
      const updatedCode = newDigits.join('')
      onChange(updatedCode)

      const nextFocus = Math.min(index + cleaned.length, length - 1)
      inputRefs.current[nextFocus]?.focus()
      return
    }

    // Single digit input
    const newDigits = [...digits]
    // If the box already had a digit, take the newly typed character (last char)
    newDigits[index] = cleaned.slice(-1)
    const updatedCode = newDigits.join('')
    onChange(updatedCode)

    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        // Clear current cell
        const newDigits = [...digits]
        newDigits[index] = ''
        onChange(newDigits.join(''))
      } else if (index > 0) {
        // Move to previous cell and clear it
        const newDigits = [...digits]
        newDigits[index - 1] = ''
        onChange(newDigits.join(''))
        inputRefs.current[index - 1]?.focus()
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return

    onChange(pasted)
    const nextIndex = Math.min(pasted.length, length - 1)
    inputRefs.current[nextIndex]?.focus()
  }

  const handleFocus = (e) => {
    e.target.select()
  }

  return (
    <div className={`w-full text-left ${className}`}>
      {label && (
        <label className="block font-retro font-bold text-xs sm:text-sm text-black mb-2.5 tracking-wide text-center uppercase">
          {label}
        </label>
      )}

      {/* Row of individual digit inputs */}
      <div className="flex items-center justify-center gap-2 sm:gap-3 py-1">
        {Array.from({ length }).map((_, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            autoComplete="one-time-code"
            disabled={disabled}
            value={digits[index]}
            onChange={(e) => handleInputChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={handleFocus}
            aria-label={`Digit ${index + 1} of ${length}`}
            className={`w-10 h-12 sm:w-12 sm:h-14 text-center font-retro text-lg sm:text-2xl font-bold rounded-md border-2 border-black bg-white text-black shadow-[3px_3px_0px_#000] focus:outline-none focus:border-black focus:shadow-[2px_2px_0px_#000] focus:translate-x-[1px] focus:translate-y-[1px] transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed selection:bg-brand-blue selection:text-white ${
              error ? 'border-red-600 shadow-[3px_3px_0px_#dc2626]' : ''
            }`}
          />
        ))}
      </div>

      {error && (
        <p className="mt-2 text-xs text-red-600 font-retro font-bold text-center">
          {error}
        </p>
      )}
    </div>
  )
}
