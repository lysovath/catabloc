import NeedsHelpItem from './NeedsHelpItem'
import { keyboardFocus } from '../../features/landing/components/home/buttonStyles'

const MAX_ROWS = 5

export default function NeedsHelpPanel({ students = [], isLoading, onSeeAll }) {
  return (
    <section
      aria-labelledby="needs-help-heading"
      className="rounded-2xl border border-black bg-white px-4 pt-5 pb-4"
    >
      <h2 id="needs-help-heading" className="text-lg text-black">
        Needs your help
      </h2>

      {isLoading ? (
        <ul className="mt-4 space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-13 animate-pulse rounded-lg bg-brand-peach/60" />
          ))}
        </ul>
      ) : students.length === 0 ? (
        <p className="mt-4 rounded-lg bg-gray-100 px-3 py-5 text-center text-sm text-gray-700">
          Everyone&apos;s on track.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {students.slice(0, MAX_ROWS).map((student) => (
            <NeedsHelpItem key={`${student.studentId}-${student.levelId}`} student={student} />
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={onSeeAll}
        className={`mt-4 text-sm font-bold text-brand-blue underline underline-offset-2 hover:text-brand-blue-hover cursor-pointer ${keyboardFocus}`}
      >
        See all student progress
      </button>
    </section>
  )
}