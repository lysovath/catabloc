import { Link as RouterLink } from 'react-router-dom'
import { keyboardFocus } from '../../features/landing/components/home/buttonStyles'

const cardClass = `group flex h-full w-full flex-col items-start rounded-xl border-[1.5px] border-black bg-white p-4 text-left shadow-[5px_5px_0px_#000] transition-transform motion-safe:hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[3px_3px_0px_#000] cursor-pointer ${keyboardFocus}`


export default function QuickActionCard({ title, description, icon, iconBg, to, onClick }) {
    const content = (
        <>
        <span className={`flex h-11 w-11 items-center justify-center rounded-lg text-white ${iconBg}`}>
            {icon}
        </span>
        <span className="mt-3 text-[15px] font-bold text-black">{title}</span>
        <span className="mt-2 text-xs text-gray-800">{description}</span>
        </>
    )
    
    if (to) {
        return (
            <RouterLink to={to} className={cardClass}>
                {content}
            </RouterLink>
        )
    }
    return (
        <button type="button" onClick={onClick} className={cardClass}>
            {content}
        </button>
    )
}