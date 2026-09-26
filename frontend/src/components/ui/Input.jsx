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
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`w-full rounded-md border-2 border-black bg-white px-4 py-2.5 sm:px-5 sm:py-3 text-sm sm:text-base font-sans font-medium text-black placeholder:font-retro placeholder:text-gray-600 placeholder:text-xs placeholder:uppercase shadow-[4px_4px_0px_#000] focus:outline-none focus:border-black focus:shadow-[2px_2px_0px_#000] focus:translate-x-[2px] focus:translate-y-[2px] transition-all duration-100 ${
            error ? 'border-red-600' : ''
          } ${inputClassName}`}
          {...props}
        />
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-red-600 font-retro font-bold">
          {error}
        </p>
      )}
    </div>
  )
}
