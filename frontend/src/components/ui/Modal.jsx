import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Reusable retro-styled Modal dialog component
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Controls visibility
 * @param {() => void} props.onClose - Close event handler
 * @param {string} [props.title='Join CATABLOC'] - Modal header title
 * @param {React.ReactNode} [props.children] - Modal body content
 */
export default function Modal({
  isOpen,
  onClose,
  title = 'Join CATABLOC',
  children,
}) {
  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
    >
      {/* Click outside to close backdrop */}
      <div
        className="fixed inset-0 -z-10"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-100 relative text-center">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 text-gray-400 hover:text-black text-xl font-bold w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="flex flex-col items-center mb-6">
          <img
            src={catLogo}
            alt="Catabloc Cat"
            className="w-16 h-16 object-contain mb-3 [image-rendering:pixelated]"
          />
          <h2 className="text-2xl font-black font-sans uppercase tracking-tight text-black">
            {title}
          </h2>
          <p className="text-xs text-gray-500 font-sans mt-1">
            Master algorithms through gamified block puzzles
          </p>
        </div>

        {/* Modal Body / Slot */}
        <div className="text-left font-sans">
          {children}
        </div>
      </div>
    </div>
  )
}
