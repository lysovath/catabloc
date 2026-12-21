export default function NeedsHelpItem({ student }) {
  const initial = student.username?.charAt(0).toUpperCase() || '?'

  return (
    <li className="flex items-center gap-3 rounded-lg bg-brand-peach px-2 py-2">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f6b77f] text-sm font-semibold text-black"
        aria-hidden="true"
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-black">{student.username}</p>
        <p className="truncate text-[10px] font-semibold text-red-700">Stuck on {student.levelTitle}</p>
      </div>
      <span className="max-w-22 shrink-0 truncate pr-1 text-right text-[11px] text-black">{student.className}</span>
    </li>
  )
}