import { Link } from 'react-router-dom'
import { keyboardFocus } from '../home/buttonStyles'

const POINTS = [
  'Pick a game and the exact levels to assign.',
  'Set due dates and review what students did well.',
  'See who finished, who’s stuck, and on which level.',
]

// Representative sample data: the dashboard below is a preview, not a live feature.
const SAMPLE_CLASS = {
  name: 'Class 01',
  week: 'Week 2',
  finished: 18,
  total: 24,
  students: [
    { name: 'Maya', status: 'Finished', tone: 'done' },
    { name: 'Leo', status: 'Finished', tone: 'done' },
    { name: 'Aiden', status: 'Level 6 · in progress', tone: 'progress' },
    { name: 'Sofia', status: 'Stuck on Level 4 · 6 tries', tone: 'stuck' },
    { name: 'Noah', status: 'Not started', tone: 'idle' },
  ],
}

const TONES = {
  done: 'bg-green-50 text-green-800',
  progress: 'bg-gray-100 text-gray-700',
  stuck: 'bg-brand-peach text-[#8a3a07]',
  idle: 'bg-brand-peach text-[#8a3a07]',
}

function Check({ className = '' }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className={className}>
      <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function DashboardPreview() {
  const { name, week, finished, total, students } = SAMPLE_CLASS
  const percent = Math.round((finished / total) * 100)

  return (
    <div
      id="teacher-dashboard-preview"
      className="scroll-mt-24 rounded-2xl bg-white p-5 text-black shadow-[8px_8px_0_var(--color-brand-orange)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-bold">
          {name} · {week}
        </h3>
        <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-gray-600 uppercase">
          Sample data
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-gray-700">
        <span>Finished</span>
        <span>
          {finished} of {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Students who finished this week’s assignment"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={finished}
        className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-gray-200"
      >
        <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
      </div>

      <h4 className="mt-5 text-[11px] font-bold tracking-wider text-gray-600 uppercase">Students</h4>
      <ul className="mt-2 space-y-2">
        {students.map((student) => (
          <li
            key={student.name}
            className={`flex items-center justify-between gap-3 rounded-md px-3 py-2 text-xs ${TONES[student.tone]}`}
          >
            <span className="font-semibold">{student.name}</span>
            <span className="flex items-center gap-1 font-semibold">
              {student.tone === 'done' && <Check className="h-3.5 w-3.5" />}
              {student.status}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function TeachersSection() {
  return (
    <section id="teachers" aria-labelledby="teachers-title" className="scroll-mt-16 bg-brand-navy text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-20">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-wider text-brand-orange uppercase">For teachers</p>
          <h2 id="teachers-title" className="mt-3 font-retro text-2xl leading-tight font-bold break-words sm:text-3xl lg:text-4xl">
            Turn levels into weekly practice for your class.
          </h2>

          <ul className="mt-6 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-white/90">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-400" />
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              to="/signup"
              className={`inline-flex items-center justify-center rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-black shadow-[0_3px_0_var(--color-brand-orange)] transition motion-safe:hover:-translate-y-0.5 ${keyboardFocus} focus-visible:outline-white`}
            >
              Create a teacher account
            </Link>
            <a
              href="#teacher-dashboard-preview"
              className={`text-sm font-bold underline underline-offset-4 hover:text-brand-orange ${keyboardFocus} focus-visible:outline-white`}
            >
              See the assignment builder
            </a>
          </div>
        </div>

        <div className="lg:justify-self-end lg:w-full lg:max-w-md">
          <DashboardPreview />
        </div>
      </div>
    </section>
  )
}
