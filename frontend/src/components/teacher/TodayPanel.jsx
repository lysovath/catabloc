import TodayItem from './TodayItem'

export default function TodayPanel({ items = [], isLoading, onAssignPractice, onRemind }) {
  const now = new Date()

  return (
    <section
      aria-labelledby="today-heading"
      className="rounded-xl border border-black bg-white px-4 pt-8 pb-6 sm:px-5"
    >
      <h2 id="today-heading" className="text-lg font-bold text-black">
        Today
      </h2>

      {isLoading ? (
        <ul className="mt-4 space-y-3" aria-hidden="true">
          {[0, 1].map((i) => (
            <li key={i} className="h-15 animate-pulse rounded-lg bg-gray-200" />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-lg bg-gray-100 px-4 py-6 text-center text-sm text-gray-700">
          Nothing scheduled today.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <TodayItem
              key={item.kind === 'CLASS_SESSION' ? `class-${item.classId}` : `task-${item.taskId}`}
              item={item}
              now={now}
              onAssignPractice={onAssignPractice}
              onRemind={onRemind}
            />
          ))}
        </ul>
      )}
    </section>
  )
}