import { primaryButton, secondaryButton } from '../../features/landing/components/home/buttonStyles'

const HOURS_48 = 48 * 60 * 60 * 1000

function timeParts(date) {
  // "8:00 PM" -> time "8:00", period "PM"
  const label = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const [time, period = ''] = label.split(' ')
  return { time, period }
}

function isSameDay(a, b) {
  return a.toDateString() === b.toDateString()
}

// Left column: big time for today, weekday + time for another day.
function WhenColumn({ date, now }) {
  const { time, period } = timeParts(date)
  if (isSameDay(date, now)) {
    return (
      <>
        <span className="font-retro text-base text-black">{time}</span>
        <span className="text-[11px] text-gray-800">{period}</span>
      </>
    )
  }
  return (
    <>
      <span className="font-retro text-base text-black">
        {date.toLocaleDateString('en-US', { weekday: 'short' })}
      </span>
      <span className="text-[11px] text-gray-800">
        {time} {period}
      </span>
    </>
  )
}

const smallPrimary = primaryButton.replace('px-5 py-2.5 text-sm', 'px-3 py-2 text-xs')
const smallSecondary = secondaryButton.replace('px-5 py-2.5 text-sm', 'px-3 py-2 text-xs')

// CLASS_SESSION = grey row. TASK_DUE = peach row when due within 48h (guess).
export default function TodayItem({ item, now = new Date(), onAssignPractice, onRemind }) {
  const isSession = item.kind === 'CLASS_SESSION'
  const date = new Date(isSession ? item.startsAt : item.dueDate)
  const dueSoon = !isSession && date - now <= HOURS_48

  const title = isSession ? item.className : `${item.className} · ${item.taskTitle} is due`
  const subtitle = isSession
    ? `${item.studentCount} students · ${item.hasPracticeAssigned ? 'Practice assigned' : 'No practice assigned yet'}`
    : `${item.completedCount} of ${item.studentCount} students · ${item.notStartedCount} haven't started`

  let action = null
  if (isSession && !item.hasPracticeAssigned) {
    action = (
      <button type="button" className={smallPrimary} onClick={() => onAssignPractice(item)}>
        Assign practice
      </button>
    )
  } else if (!isSession && item.notStartedCount > 0) {
    action = (
      <button type="button" className={smallSecondary} onClick={() => onRemind(item)}>
        Remind {item.notStartedCount} {item.notStartedCount === 1 ? 'student' : 'students'}
      </button>
    )
  }

  return (
    <li
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg px-4 py-2.5 sm:flex-nowrap ${
        dueSoon ? 'bg-brand-peach' : 'bg-gray-200'
      }`}
    >
      <div className="flex w-16 shrink-0 flex-col items-center text-center sm:w-20">
        <WhenColumn date={date} now={now} />
      </div>
      <span className="h-10 w-1 shrink-0 rounded-full bg-green-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-black">{title}</p>
        <p className="mt-1 text-xs text-gray-800">{subtitle}</p>
      </div>
      {action && <div className="w-full shrink-0 pl-22 sm:ml-auto sm:w-auto sm:pl-0">{action}</div>}
    </li>
  )
}