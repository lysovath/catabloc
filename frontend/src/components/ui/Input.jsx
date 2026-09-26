/**
 * Reusable retro-styled Input primitive matching the Catabloc auth design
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
          className="block font-retro font-bold text-lg md:text-xl text-black mb-2 tracking-wide"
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
          className={`w-full rounded-full border-2 border-[#12007a] bg-white px-6 py-3 text-sm md:text-base font-sans text-gray-900 placeholder:font-retro placeholder:text-gray-400 placeholder:text-xs placeholder:uppercase focus:outline-none focus:ring-2 focus:ring-brand-blue/40 focus:border-brand-blue transition-all duration-150 ${
            error ? 'border-red-500 focus:ring-red-200' : ''
          } ${inputClassName}`}
          {...props}
        />
      </div>

      {error && (
        <p className="mt-1.5 text-xs text-red-600 font-retro pl-4">
          {error}
        </p>
      )}
    </div>
  )
}
