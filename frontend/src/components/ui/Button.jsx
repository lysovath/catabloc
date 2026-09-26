/**
 * Reusable Button component with 3D retro arcade and pill variants
 *
 * @param {Object} props
 * @param {'retro-3d' | 'pill' | 'outline'} [props.variant='retro-3d'] - Visual variant of button
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] - Button size
 * @param {string} [props.className=''] - Additional Tailwind class overrides
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {React.ReactNode} props.children - Content inside button
 */
export default function Button({
  children,
  variant = 'retro-3d',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-retro text-white select-none transition-all cursor-pointer font-bold tracking-wider disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none'

  const sizeClasses = {
    'retro-3d': {
      sm: 'btn-retro-3d-sm text-xs px-4 py-1.5 rounded-lg',
      md: 'btn-retro-3d text-sm px-7 py-2.5 rounded-xl',
      lg: 'btn-retro-3d text-base md:text-xl px-10 py-3.5 rounded-2xl min-w-[200px]',
    },
    pill: {
      sm: 'btn-pill text-xs px-4 py-1.5 rounded-full',
      md: 'btn-pill text-sm px-6 py-2 rounded-full',
      lg: 'btn-pill text-base px-8 py-3 rounded-full',
    },
    outline: {
      sm: 'border border-gray-300 text-gray-800 hover:bg-gray-100 text-xs px-4 py-1.5 rounded-lg active:translate-y-0.5',
      md: 'border border-gray-300 text-gray-800 hover:bg-gray-100 text-sm px-6 py-2.5 rounded-xl active:translate-y-0.5',
      lg: 'border border-gray-300 text-gray-800 hover:bg-gray-100 text-base px-8 py-3.5 rounded-2xl active:translate-y-0.5',
    },
  }

  const selectedVariant = sizeClasses[variant] || sizeClasses['retro-3d']
  const selectedSize = selectedVariant[size] || selectedVariant.md

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${baseClasses} ${selectedSize} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
