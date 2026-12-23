import { useEffect } from 'react'
import { useGetClassDetailsQuery } from '../../services/api'

export default function ClassStudentsModal({ classroom, onClose }) {
  const {
    data: classDetails,
    isLoading,
    error,
  } = useGetClassDetailsQuery(classroom.id)
  const students = classDetails?.students ?? []

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`students-modal-title-${classroom.id}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_#000]">
        <header className="flex items-start justify-between gap-4 border-b-2 border-black bg-brand-blue px-5 py-4 text-white rounded-t-[10px]">
          <div>
            <h2
              id={`students-modal-title-${classroom.id}`}
              className="font-retro text-sm sm:text-base font-bold uppercase"
            >
              Students ({classroom.studentCount})
            </h2>
            <p className="mt-1 text-xs text-white/90">{classroom.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close students popup"
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isLoading && (
            <p role="status" className="text-sm text-gray-600">Loading students...</p>
          )}
          {error && (
            <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error.message}
            </p>
          )}
          {!isLoading && !error && students.length === 0 && (
            <p className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-600">
              No students have joined this class yet.
            </p>
          )}
          {!isLoading && !error && students.length > 0 && (
            <ul className="divide-y divide-gray-200 rounded-lg border-2 border-black bg-white">
              {students.map((student) => (
                <li
                  key={student.id}
                  className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-black">{student.username}</p>
                    <p className="text-xs text-gray-600">{student.email}</p>
                  </div>
                  <p className="text-xs text-gray-500">
                    Joined {new Date(student.enrolledAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="flex items-center justify-end border-t-2 border-gray-200 bg-gray-50 px-5 py-3 rounded-b-[10px]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border-2 border-black bg-white px-4 py-2 font-retro text-[10px] font-bold text-black hover:bg-gray-100"
          >
            CLOSE
          </button>
        </footer>
      </div>
    </div>
  )
}
