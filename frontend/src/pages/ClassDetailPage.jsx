import { Link, useParams } from 'react-router-dom'
import { Navbar, Footer, STUDENT_NAV_LINKS } from '../components/layout'
import { useAuth } from '../features/auth'
import {
  useGetClassDetailsQuery,
  useGetClassTasksQuery,
  useGetTaskDetailsQuery,
} from '../services/api'
import { useState } from 'react'

function formatDueDate(value) {
  if (!value) return 'No deadline'
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function statusStyle(status) {
  if (status === 'COMPLETED') return 'bg-emerald-100 text-emerald-800 border-emerald-700'
  if (status === 'OVERDUE') return 'bg-red-100 text-red-800 border-red-700'
  if (status === 'IN_PROGRESS') return 'bg-yellow-100 text-yellow-900 border-yellow-700'
  return 'bg-gray-100 text-gray-700 border-gray-500'
}

export default function ClassDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const classId = Number(id)
  const [status, setStatus] = useState('ALL')
  const [expandedTaskId, setExpandedTaskId] = useState(null)
  const studentNavLinks = user?.role === 'STUDENT' ? STUDENT_NAV_LINKS : undefined

  const {
    data: classDetails,
    isLoading: isClassLoading,
    error: classError,
  } = useGetClassDetailsQuery(classId)
  const {
    data: tasks = [],
    isLoading: isTasksLoading,
    error: tasksError,
  } = useGetClassTasksQuery({ classId, status })

  const isLoading = isClassLoading || isTasksLoading
  const error = classError || tasksError

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col justify-between">
      <Navbar
        showLinks
        showSignUp={false}
        links={studentNavLinks}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        <div className="bg-brand-blue border-2 border-black rounded-xl p-6 text-white shadow-[6px_6px_0px_#000]">
          <Link
            to="/my-classes"
            className="font-retro text-[10px] font-bold text-black bg-yellow-400 border-2 border-black px-3 py-1.5 rounded shadow-[2px_2px_0px_#000]"
          >
            ← MY CLASSES
          </Link>
          <h1 className="font-retro text-xl md:text-2xl font-bold uppercase mt-5">
            {classDetails?.name || 'Class Assignments'}
          </h1>
          {classDetails?.description && (
            <p className="text-xs sm:text-sm text-white/90 mt-2">{classDetails.description}</p>
          )}
        </div>

        {isLoading && (
          <div className="bg-white border-2 border-black rounded-xl p-10 shadow-[6px_6px_0px_#000] text-center">
            <div className="w-10 h-10 mx-auto border-4 border-black border-t-brand-blue rounded-full animate-spin mb-3" />
            <p className="font-retro text-xs font-bold uppercase">Loading assignments...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-2 border-red-600 rounded-xl p-4 text-red-800 text-xs font-bold">
            {error.message}
          </div>
        )}

        {!isLoading && !error && classDetails && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border-2 border-black rounded-xl p-4 shadow-[3px_3px_0px_#000]">
                <p className="text-[10px] font-retro font-bold text-gray-600">ASSIGNED TASKS</p>
                <p className="font-retro text-2xl font-bold mt-1">{classDetails.totalTasksAssigned}</p>
              </div>
              <div className="bg-white border-2 border-black rounded-xl p-4 shadow-[3px_3px_0px_#000]">
                <p className="text-[10px] font-retro font-bold text-gray-600">COMPLETED</p>
                <p className="font-retro text-2xl font-bold mt-1 text-emerald-700">{classDetails.totalTasksCompleted}</p>
              </div>
              <div className="bg-white border-2 border-black rounded-xl p-4 shadow-[3px_3px_0px_#000]">
                <p className="text-[10px] font-retro font-bold text-gray-600">PROGRESS</p>
                <p className="font-retro text-2xl font-bold mt-1 text-brand-blue">{classDetails.completionPercentage}%</p>
              </div>
            </div>

            <section className="bg-white border-2 border-black rounded-xl p-5 sm:p-6 shadow-[6px_6px_0px_#000]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-gray-100 pb-4 mb-5">
                <div>
                  <h2 className="font-retro text-base font-bold uppercase">Assignments</h2>
                  <p className="text-xs text-gray-600 mt-1">
                    Teacher: {classDetails.teacher?.username || 'Unknown'}
                  </p>
                </div>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="font-retro text-[10px] font-bold border-2 border-black rounded px-3 py-2 bg-white"
                  aria-label="Filter assignments"
                >
                  <option value="ALL">ALL</option>
                  <option value="NOT_STARTED">NOT STARTED</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="OVERDUE">OVERDUE</option>
                </select>
              </div>

              {tasks.length ? (
                <div className="space-y-3">
                  {tasks.map((task) => {
                    const isExpanded = expandedTaskId === task.id
                    return (
                      <article
                        key={task.id}
                        className="border-2 border-black rounded-lg p-4 shadow-[3px_3px_0px_#000]"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-retro text-xs sm:text-sm font-bold">{task.title}</h3>
                              <span className={`text-[9px] font-retro font-bold border px-2 py-0.5 rounded ${statusStyle(task.status)}`}>
                                {task.status.replace('_', ' ')}
                              </span>
                            </div>
                            {task.description && (
                              <p className="text-xs text-gray-600 mt-2">{task.description}</p>
                            )}
                            <p className="text-[10px] text-gray-600 mt-2 font-retro font-bold">
                              DUE: {formatDueDate(task.dueDate)}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`student-task-levels-${task.id}`}
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="font-retro text-[10px] font-bold text-white bg-brand-blue border-2 border-black px-4 py-2 rounded shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none whitespace-nowrap"
                          >
                            {isExpanded ? 'HIDE LEVELS' : 'VIEW LEVELS'}
                          </button>
                        </div>

                        <div className="mt-4">
                          <div className="flex justify-between text-[9px] font-retro font-bold mb-1">
                            <span>{task.completedLevels}/{task.totalLevels} LEVELS</span>
                            <span>{task.completionPercentage}%</span>
                          </div>
                          <div className="w-full h-2.5 bg-gray-200 border-2 border-black rounded overflow-hidden">
                            <div
                              className="h-full bg-yellow-400 transition-all"
                              style={{ width: `${task.completionPercentage}%` }}
                            />
                          </div>
                        </div>

                        {isExpanded && <StudentTaskLevels taskId={task.id} />}
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-10 border-2 border-dashed border-gray-300 rounded-lg">
                  <p className="font-retro text-sm font-bold">NO ASSIGNMENTS FOUND</p>
                  <p className="text-xs text-gray-600 mt-2">Try a different status filter.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

function StudentTaskLevels({ taskId }) {
  const { data: task, isLoading, error } = useGetTaskDetailsQuery(taskId)

  return (
    <div
      id={`student-task-levels-${taskId}`}
      className="mt-4 border-t-2 border-gray-100 pt-4 space-y-2"
    >
      {isLoading && (
        <p role="status" className="text-xs font-retro font-bold text-gray-600">
          Loading levels...
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs font-bold text-red-700">
          {error.message}
        </p>
      )}
      {!isLoading && !error && task?.levels?.length === 0 && (
        <p className="text-xs text-gray-600">No levels attached to this task yet.</p>
      )}
      {!isLoading && !error && task?.levels?.length > 0 && (
        <ol className="space-y-2">
          {task.levels.map((level, index) => {
            const progress = level.studentProgress
            const progressStatus = progress?.status || 'NOT_STARTED'
            const stars = progress?.stars ?? 0

            return (
              <li
                key={level.id}
                className="flex flex-col gap-2 rounded-md border-2 border-black bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-retro text-[10px] font-bold text-gray-500">
                      #{index + 1}
                    </span>
                    <span className="font-retro text-xs font-bold text-black">
                      {level.title}
                    </span>
                    <span
                      className={`text-[9px] font-retro font-bold border px-1.5 py-0.5 rounded ${statusStyle(progressStatus)}`}
                    >
                      {progressStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-600">
                    {level.difficulty} · +{level.rewardXp} XP
                    {' · '}
                    <span aria-label={`${stars} out of 3 stars`}>
                      {'★'.repeat(stars)}{'☆'.repeat(Math.max(0, 3 - stars))}
                    </span>
                    {progress?.bestBlockCount != null
                      ? ` · Best: ${progress.bestBlockCount} blocks`
                      : ''}
                  </p>
                </div>
                <Link
                  to={`/game/${level.levelId}`}
                  className="font-retro text-[10px] font-bold text-black bg-yellow-400 border-2 border-black px-3 py-1.5 rounded shadow-[2px_2px_0px_#000] whitespace-nowrap self-start sm:self-center"
                >
                  PLAY
                </Link>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
