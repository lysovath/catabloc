import QuickActionCard from "./QuickActionCard"
import { MessageIcon, PlusIcon, SearchIcon, UsersIcon } from './icons'

export default function QuickActions({ onComingSoon }) {
    const actions = [
        {
            title: 'Create assignment',
            description: 'Pick levels and a due date',
            icon: <PlusIcon />, 
            iconBg: 'bg-brand-blue', 
            onClick: () => onComingSoon('Create assignment'),
        },
        {
            title: 'Browse games',
            description: 'See what you can assign',
            icon: <SearchIcon />,
            iconBg: 'bg-[#ff6b35]',
            to: '/levels',
            },
            {
            title: 'New class',
            description: 'Get a join code to share',
            icon: <UsersIcon />,
            iconBg: 'bg-green-700',
            onClick: () => onComingSoon('New class'),
            },
            {
            title: 'Post an announcement',
            description: 'Talk to your classes',
            icon: <MessageIcon />,
            iconBg: 'bg-black',
            onClick: () => onComingSoon('Announcements'),
            },
        ]

        return (
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {actions.map(({ title, ...action }) => (
                <li key={title}>
                <QuickActionCard title={title} {...action} />
                </li>
            ))}
            </ul>
        )
}