import { useState } from 'react'

/**
 * Reusable retro neo-brutalist Input primitive matching Catabloc theme
 *
 * @param {Object} props
 * @param {string} props.label - Field label in retro font
 * @param {string} [props.id] - Element ID
 * @param {string} [props.type='text'] - Input type (text, email, password, etc.)
 * @param {string} [props.placeholder=''] - Retro uppercase placeholder
 * @param {string} [props.value] - Controlled value
 * @param {(e: React.ChangeEvent<HTMLInputElement>) => void} [props.onChange] - Change handler
 * @param {string} [props.error] - Optional validation error message
 * @param {string} [props.className=''] - Additional container classes
 * @param {string} [props.inputClassName=''] - Additional input element classes
 */
export default function Input({
  label,
  id,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  error,
  className = '',
  inputClassName = '',
  required = false,
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const isPasswordInput = type === 'password'
  const inputType = isPasswordInput && isPasswordVisible ? 'text' : type

  return (
    <div className={`w-full text-left ${className}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-retro font-bold text-sm sm:text-base text-black mb-1.5 tracking-wide"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          type={inputType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`w-full rounded-md border-2 border-black bg-white px-4 py-2.5 sm:px-5 sm:py-3 text-sm sm:text-base font-sans font-medium text-black placeholder:font-retro placeholder:text-gray-600 placeholder:text-xs placeholder:uppercase shadow-[4px_4px_0px_#000] focus:outline-none focus:border-black focus:shadow-[2px_2px_0px_#000] focus:translate-x-[2px] focus:translate-y-[2px] transition-all duration-100 ${
            error ? 'border-red-600' : ''
          } ${isPasswordInput ? 'pr-14 sm:pr-16' : ''} ${inputClassName}`}
          {...props}
        />
        {isPasswordInput && (
          <button
            type="button"
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            aria-label={isPasswordVisible ? `Hide ${label || 'password'}` : `Show ${label || 'password'}`}
            aria-pressed={isPasswordVisible}
            className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 rounded-sm"
          >
            {isPasswordVisible ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                <path d="M9.9 4.2A10.4 10.4 0 0112 4c5.5 0 9.5 7 9.5 7a15.6 15.6 0 01-3.1 3.8" />
                <path d="M6.2 6.2C3.8 8.1 2.5 11 2.5 11S6.5 18 12 18a9.7 9.7 0 003.1-.5" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M2.5 12S6.5 5 12 5s9.5 7 9.5 7-4 7-9.5 7-9.5-7-9.5-7z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        )}
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-red-600 font-retro font-bold">
          {error}
        </p>
      )}
    </div>
  )
}
