import { useEffect } from 'react'
import { PixelCat } from '../../features/landing/components/home/PixelSprite'
import { primaryButton } from '../../features/landing/components/home/buttonStyles'

export default function ComingSoonDialog({ feature, onClose }) {
    useEffect(() => {
        if (!feature) return undefined
        const onKey = (e) => e.key === 'Escape' && onClose()
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [feature, onClose])

    if (!feature) return null
    
    return (
            <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
        <div className="fixed inset-0 -z-10" onClick={onClose} aria-hidden="true" />
        <div className="w-full max-w-sm rounded-xl border-2 border-black bg-white p-6 text-center shadow-[6px_6px_0px_#000]">
            <PixelCat className="mx-auto h-14 w-14" />
            <h2 id="coming-soon-title" className="mt-3 font-retro text-lg font-bold text-black">
            Coming soon
            </h2>
            <p className="mt-2 text-sm text-gray-700">
            <span className="font-semibold">{feature}</span> isn&apos;t ready yet. We&apos;re still building it.
            </p>
            <button type="button" onClick={onClose} className={`${primaryButton} mt-5`} autoFocus>
            Got it
            </button>
        </div>
        </div>
    )
}