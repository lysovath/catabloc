function greetingFor(hour) {
    if (hour < 12) return 'Good morning'
    if (hour < 18 ) return 'Good afternoon'
    return 'Good Evening'
}

export default function TeacherGreeting({ name, now = new Date() }) {
    const dateLabel = now.toLocaleDateString(undefined, {
        weekday: 'long', 
        day: 'numeric',
        month: 'long',
    })

    return (
        <div>
            <p className="text-sm text-black">{dateLabel}</p>
                <h1 className="mt-3 font-retro text-3xl text-black sm:text-4xl">
                    {greetingFor(now.getHours())}, {name || 'Teacher'}
                </h1>
        </div>
    )
}