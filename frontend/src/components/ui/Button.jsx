/**
 * Reusable Button component with 3D retro arcade, neo-brutalist, and pill variants
 *
 * @param {Object} props
 * @param {'retro-3d' | 'neo' | 'pill' | 'outline'} [props.variant='retro-3d'] - Visual variant of button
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
    'inline-flex items-center justify-center font-retro select-none transition-all cursor-pointer font-bold tracking-wider disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none'

  const sizeClasses = {
    'retro-3d': {
      sm: 'btn-retro-3d-sm text-xs px-4 py-1.5 rounded-lg text-white',
      md: 'btn-retro-3d text-sm px-7 py-2.5 rounded-xl text-white',
      lg: 'btn-retro-3d text-base md:text-xl px-10 py-3.5 rounded-2xl min-w-[200px] text-white',
    },
    neo: {
      sm: 'bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-md shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none text-xs px-4 py-2',
      md: 'bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-md shadow-[4px_4px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none text-sm px-7 py-3',
      lg: 'bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-md shadow-[5px_5px_0px_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none text-base px-10 py-3.5 min-w-[200px]',
    },
    pill: {
      sm: 'btn-pill text-xs px-4 py-1.5 rounded-full text-white',
      md: 'btn-pill text-sm px-6 py-2 rounded-full text-white',
      lg: 'btn-pill text-base px-8 py-3 rounded-full text-white',
    },
    outline: {
      sm: 'border-2 border-black bg-white text-black hover:bg-gray-100 shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none text-xs px-4 py-1.5 rounded-md',
      md: 'border-2 border-black bg-white text-black hover:bg-gray-100 shadow-[4px_4px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none text-sm px-6 py-2.5 rounded-md',
      lg: 'border-2 border-black bg-white text-black hover:bg-gray-100 shadow-[4px_4px_0px_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none text-base px-8 py-3.5 rounded-md',
    },
  }

  const selectedVariant = sizeClasses[variant] || sizeClasses.neo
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
