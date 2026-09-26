import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Reusable CatDialogue component pairing the pixel cat mascot
 * with a neo-brutalist speech bubble and left-pointing tail.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.message - Text or elements inside speech bubble
 * @param {string} [props.catSrc] - Cat mascot image source override
 * @param {string} [props.className=''] - Container class overrides
 * @param {string} [props.bubbleClassName=''] - Bubble class overrides
 */
export default function CatDialogue({
  message,
  catSrc = catLogo,
  className = '',
  bubbleClassName = '',
}) {
  return (
    <div className={`flex items-start gap-3.5 sm:gap-4.5 w-full ${className}`}>
      {/* Cat Mascot (no bounding box) */}
      <img
        src={catSrc}
        alt="Cat Mascot"
        className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 object-contain [image-rendering:pixelated] select-none"
      />

      {/* Speech Bubble Box with vertical text centering */}
      <div
        className={`relative flex-1 min-h-[3.75rem] sm:min-h-[4.25rem] bg-gray-100 border-2 border-black rounded-xl px-4 sm:px-5 py-2.5 shadow-[4px_4px_0px_#000] flex items-center ${bubbleClassName}`}
      >
        {/* Left-pointing arrow tail connecting seamlessly to the bubble border */}
        <svg
          className="absolute top-1/2 -left-[10px] -translate-y-1/2 w-[11px] h-[18px] overflow-visible pointer-events-none"
          viewBox="0 0 10 16"
          aria-hidden="true"
        >
          <path
            d="M 10 0 L 0 8 L 10 16"
            fill="#f3f4f6"
            stroke="#000000"
            strokeWidth="2"
            strokeLinejoin="miter"
          />
          {/* Mask seam to connect to the inner gray background */}
          <line
            x1="10"
            y1="1.5"
            x2="10"
            y2="14.5"
            stroke="#f3f4f6"
            strokeWidth="3"
          />
        </svg>

        {/* Message Content */}
        <p className="font-retro text-[11px] sm:text-xs text-black leading-relaxed font-medium">
          {message}
        </p>
      </div>
    </div>
  )
}
