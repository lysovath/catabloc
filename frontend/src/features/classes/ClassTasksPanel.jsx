import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useCreateClassTaskMutation,
  useGetChaptersQuery,
  useGetClassTasksQuery,
  useGetTaskDetailsQuery,
  useGetTeacherLevelsQuery,
  useUpdateClassTaskMutation,
} from '../../services/api'

function formatDateTime(value, fallback = 'Not set') {
  if (!value) return fallback
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function toDateTimeLocalValue(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function normalizeTaskLevel(level) {
  return {
    id: level.levelId ?? level.id,
    title: level.title,
    difficulty: level.difficulty,
    rewardXp: level.rewardXp,
    chapterTitle: level.chapterTitle,
    isOfficial: Boolean(level.isOfficial),
    isPublished: Boolean(level.isPublished),
  }
}

export default function ClassTasksPanel({ classroom, onClose }) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [expandedTaskId, setExpandedTaskId] = useState(null)
  const [notice, setNotice] = useState('')

  const {
    data: tasks = [],
    isLoading,
    error,
  } = useGetClassTasksQuery({ classId: classroom.id })

  const hasNestedModal = isCreateModalOpen || Boolean(editingTask)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    if (hasNestedModal) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hasNestedModal, onClose])

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`tasks-modal-title-${classroom.id}`}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      >
        <div
          className="fixed inset-0"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="relative z-10 flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_#000]">
          <header className="flex items-start justify-between gap-4 border-b-2 border-black bg-brand-blue px-5 py-4 text-white rounded-t-[10px]">
            <div>
              <h2
                id={`tasks-modal-title-${classroom.id}`}
                className="font-retro text-sm sm:text-base font-bold uppercase"
              >
                Tasks ({classroom.taskCount})
              </h2>
              <p className="mt-1 text-xs text-white/90">{classroom.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tasks popup"
              className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
            >
              ✕
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                Classroom Tasks
              </p>
              <button
                type="button"
                onClick={() => {
                  setNotice('')
                  setIsCreateModalOpen(true)
                }}
                className="rounded-md border-2 border-black bg-yellow-400 px-3 py-1.5 font-retro text-[10px] font-bold text-black shadow-[2px_2px_0px_#000] hover:bg-yellow-300"
              >
                + NEW TASK
              </button>
            </div>

            {notice && (
              <p role="status" className="rounded border border-emerald-700 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {notice}
              </p>
            )}

            {isLoading && (
              <p role="status" className="text-sm text-gray-600">Loading tasks...</p>
            )}
            {error && (
              <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error.message}
              </p>
            )}
            {!isLoading && !error && tasks.length === 0 && (
              <p className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-600">
                No tasks have been created for this class yet.
              </p>
            )}

            {!isLoading && !error && tasks.length > 0 && (
              <ul className="space-y-3">
                {tasks.map((task) => {
                  const isExpanded = expandedTaskId === task.id
                  return (
                    <li key={task.id} className="rounded-lg border-2 border-black bg-white p-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-retro text-xs font-bold">{task.title}</h4>
                            <span
                              className={`rounded border px-1.5 py-0.5 font-retro text-[9px] font-bold ${
                                task.isAssigned
                                  ? 'border-emerald-700 bg-emerald-100 text-emerald-800'
                                  : 'border-amber-700 bg-amber-100 text-amber-800'
                              }`}
                            >
                              {task.isAssigned ? 'ASSIGNED' : 'DRAFT'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-gray-600">
                            {task.weekNumber ? `Week ${task.weekNumber} · ` : ''}
                            Due: {formatDateTime(task.dueDate, 'No deadline')}
                            {' · '}
                            {task.totalLevels} {task.totalLevels === 1 ? 'level' : 'levels'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 self-start">
                          <button
                            type="button"
                            onClick={() => {
                              setNotice('')
                              setEditingTask(task)
                            }}
                            className="text-xs font-semibold text-black underline whitespace-nowrap hover:text-brand-blue"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={`task-detail-${task.id}`}
                            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                            className="text-xs font-semibold text-brand-blue underline whitespace-nowrap"
                          >
                            {isExpanded ? 'Hide details' : 'View details'}
                          </button>
                        </div>
                      </div>

                      {isExpanded && <TeacherTaskDetails taskId={task.id} />}
                    </li>
                  )
                })}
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

      {isCreateModalOpen && (
        <TaskFormModal
          classroom={classroom}
          onClose={() => setIsCreateModalOpen(false)}
          onSaved={() => {
            setIsCreateModalOpen(false)
            setNotice('Task created.')
          }}
        />
      )}

      {editingTask && (
        <TaskFormModal
          classroom={classroom}
          initialTask={editingTask}
          onClose={() => setEditingTask(null)}
          onSaved={() => {
            setEditingTask(null)
            setNotice('Task updated.')
          }}
        />
      )}
    </>
  )
}

function TaskFormModal({ classroom, initialTask = null, onClose, onSaved }) {
  const isEditing = Boolean(initialTask)
  const initialDueDateLocal = useMemo(
    () => toDateTimeLocalValue(initialTask?.dueDate),
    [initialTask?.dueDate],
  )

  const [title, setTitle] = useState(initialTask?.title ?? '')
  const [description, setDescription] = useState(initialTask?.description ?? '')
  const [weekNumber, setWeekNumber] = useState(
    initialTask?.weekNumber != null ? String(initialTask.weekNumber) : '',
  )
  const [dueDate, setDueDate] = useState(initialDueDateLocal)
  const [isAssigned, setIsAssigned] = useState(initialTask?.isAssigned ?? true)
  const [selectedLevels, setSelectedLevels] = useState(() =>
    (initialTask?.levels ?? []).map(normalizeTaskLevel),
  )
  const [isLevelPickerOpen, setIsLevelPickerOpen] = useState(false)
  const [formError, setFormError] = useState('')

  const {
    data: chapters = [],
    isLoading: isChaptersLoading,
    error: chaptersError,
  } = useGetChaptersQuery()
  const {
    data: teacherLevels = [],
    isLoading: isTeacherLevelsLoading,
    error: teacherLevelsError,
  } = useGetTeacherLevelsQuery()

  const [createClassTask, { isLoading: isCreating }] = useCreateClassTaskMutation()
  const [updateClassTask, { isLoading: isUpdating }] = useUpdateClassTaskMutation()
  const isSaving = isCreating || isUpdating

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    if (isLevelPickerOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isLevelPickerOpen, onClose])

  const { officialLevels, customLevels, levelById } = useMemo(() => {
    const seen = new Map()
    const official = []
    const custom = []

    for (const chapter of chapters) {
      for (const level of chapter.levels ?? []) {
        const entry = {
          id: level.id,
          title: level.title,
          difficulty: level.difficulty,
          rewardXp: level.rewardXp,
          chapterTitle: chapter.title,
          isOfficial: true,
          isPublished: true,
        }
        if (!seen.has(entry.id)) {
          seen.set(entry.id, entry)
          official.push(entry)
        }
      }
    }

    for (const level of teacherLevels) {
      const entry = {
        id: level.id,
        title: level.title,
        difficulty: level.difficulty,
        rewardXp: level.rewardXp,
        isOfficial: Boolean(level.isOfficial),
        isPublished: Boolean(level.isPublished),
      }
      if (!seen.has(entry.id)) {
        seen.set(entry.id, entry)
        custom.push(entry)
      }
    }

    for (const rawLevel of initialTask?.levels ?? []) {
      const entry = normalizeTaskLevel(rawLevel)
      if (!seen.has(entry.id)) {
        seen.set(entry.id, entry)
        if (entry.isOfficial) {
          official.push(entry)
        } else {
          custom.push(entry)
        }
      }
    }

    return { officialLevels: official, customLevels: custom, levelById: seen }
  }, [chapters, teacherLevels, initialTask])

  const handleApplyLevels = (orderedLevelIds) => {
    const nextLevels = orderedLevelIds
      .map((id) => levelById.get(id))
      .filter(Boolean)
    setSelectedLevels(nextLevels)
    setIsLevelPickerOpen(false)
  }

  const handleRemoveLevel = (levelId) => {
    setSelectedLevels((prev) => prev.filter((lvl) => lvl.id !== levelId))
  }

  const handleMoveLevel = (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= selectedLevels.length) return
    setSelectedLevels((prev) => {
      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setFormError('Task title is required.')
      return
    }

    const payload = {
      title: trimmedTitle,
      isAssigned,
    }

    const trimmedDescription = description.trim()
    if (trimmedDescription) {
      payload.description = trimmedDescription
    } else if (isEditing) {
      payload.description = null
    }

    if (weekNumber !== '') {
      const parsedWeek = Number.parseInt(weekNumber, 10)
      if (!Number.isInteger(parsedWeek) || parsedWeek < 1) {
        setFormError('Week number must be a whole number of at least 1.')
        return
      }
      payload.weekNumber = parsedWeek
    } else if (isEditing) {
      payload.weekNumber = null
    }

    if (dueDate !== initialDueDateLocal) {
      if (!dueDate) {
        payload.dueDate = null
      } else {
        const parsedDate = new Date(dueDate)
        if (Number.isNaN(parsedDate.getTime())) {
          setFormError('Due date is invalid.')
          return
        }
        if (parsedDate.getTime() <= Date.now()) {
          setFormError('Due date must be in the future.')
          return
        }
        payload.dueDate = parsedDate.toISOString()
      }
    }

    if (isEditing || selectedLevels.length > 0) {
      payload.levels = selectedLevels.map((lvl, index) => ({
        levelId: lvl.id,
        order: index,
      }))
    }

    try {
      if (isEditing) {
        await updateClassTask({
          taskId: initialTask.id,
          classId: classroom.id,
          body: payload,
        }).unwrap()
      } else {
        await createClassTask({
          classId: classroom.id,
          ...payload,
        }).unwrap()
      }
      onSaved()
    } catch (requestError) {
      setFormError(
        requestError?.message ||
          (isEditing ? 'Failed to update task.' : 'Failed to create task.'),
      )
    }
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`task-form-title-${classroom.id}`}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      >
        <div
          className="fixed inset-0"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_#000]">
          <header className="flex items-start justify-between gap-4 border-b-2 border-black bg-brand-blue px-5 py-4 text-white rounded-t-[10px]">
            <div>
              <h3
                id={`task-form-title-${classroom.id}`}
                className="font-retro text-sm sm:text-base font-bold uppercase"
              >
                {isEditing ? 'Edit Task' : 'Create Task'}
              </h3>
              <p className="mt-1 text-xs text-white/90">{classroom.name}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEditing ? 'Close edit task popup' : 'Close create task popup'}
              className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
            >
              ✕
            </button>
          </header>

          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <label className="block text-sm font-medium">
                Task title
                <input
                  required
                  autoFocus
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="mt-1 w-full rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
                  placeholder="e.g. Week 2: Conditionals & Loops"
                />
              </label>

              <label className="block text-sm font-medium">
                Description <span className="font-normal text-gray-500">(optional)</span>
                <textarea
                  maxLength={1000}
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className="mt-1 w-full rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
                  placeholder="Instructions for students"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Week number <span className="font-normal text-gray-500">(optional)</span>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={weekNumber}
                    onChange={(event) => setWeekNumber(event.target.value)}
                    className="mt-1 w-full rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
                    placeholder="e.g. 2"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Due date <span className="font-normal text-gray-500">(optional)</span>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    className="mt-1 w-full rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={isAssigned}
                  onChange={(event) => setIsAssigned(event.target.checked)}
                  className="h-4 w-4 rounded border-2 border-black"
                />
                Assign immediately (uncheck to save as draft)
              </label>

              <div className="space-y-3 border-t-2 border-gray-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    Levels{' '}
                    <span className="font-normal text-gray-500">
                      ({selectedLevels.length} selected)
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsLevelPickerOpen(true)}
                    className="rounded-md border-2 border-black bg-yellow-400 px-3 py-1.5 font-retro text-[10px] font-bold text-black shadow-[2px_2px_0px_#000] hover:bg-yellow-300"
                  >
                    {selectedLevels.length > 0 ? 'EDIT / ADD LEVELS' : '+ ADD LEVELS'}
                  </button>
                </div>

                {selectedLevels.length === 0 ? (
                  <p className="rounded-md border-2 border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-center text-xs text-gray-500">
                    {isEditing
                      ? 'No levels attached. Click "+ ADD LEVELS" to select levels, or save with no levels.'
                      : 'No levels selected yet. Click "+ ADD LEVELS" to pick levels with checkboxes, or create this task without levels.'}
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {selectedLevels.map((lvl, index) => (
                      <li
                        key={lvl.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border-2 border-black bg-gray-50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-gray-500">{index + 1}.</span>{' '}
                          <span className="font-semibold text-black">{lvl.title}</span>{' '}
                          <span className="text-gray-500">({lvl.difficulty})</span>
                          {!lvl.isOfficial && (
                            <span className="ml-2 rounded border border-blue-700 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                              CUSTOM
                            </span>
                          )}
                          {!lvl.isPublished && (
                            <span className="ml-1 rounded border border-amber-700 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              DRAFT
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveLevel(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move ${lvl.title} up`}
                            className="rounded border border-gray-400 bg-white px-2 py-0.5 font-semibold disabled:opacity-40"
                          >
                            Up
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveLevel(index, 1)}
                            disabled={index === selectedLevels.length - 1}
                            aria-label={`Move ${lvl.title} down`}
                            className="rounded border border-gray-400 bg-white px-2 py-0.5 font-semibold disabled:opacity-40"
                          >
                            Down
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveLevel(lvl.id)}
                            aria-label={`Remove ${lvl.title}`}
                            className="rounded border border-red-700 bg-white px-2 py-0.5 font-semibold text-red-700 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              {formError && (
                <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                  {formError}
                </p>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-2 border-t-2 border-gray-200 bg-gray-50 px-5 py-3 rounded-b-[10px]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border-2 border-black bg-white px-4 py-2 font-retro text-[10px] font-bold text-black hover:bg-gray-100"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={isSaving || !title.trim()}
                className="rounded-md border-2 border-black bg-brand-blue px-4 py-2 font-retro text-[10px] font-bold text-white shadow-[2px_2px_0px_#000] disabled:opacity-50"
              >
                {isSaving
                  ? isEditing
                    ? 'SAVING...'
                    : 'CREATING...'
                  : isEditing
                    ? 'SAVE CHANGES'
                    : 'CREATE TASK'}
              </button>
            </footer>
          </form>
        </div>
      </div>

      {isLevelPickerOpen && (
        <LevelPickerModal
          officialLevels={officialLevels}
          customLevels={customLevels}
          initialSelectedIds={selectedLevels.map((lvl) => lvl.id)}
          isLoading={isChaptersLoading || isTeacherLevelsLoading}
          error={chaptersError || teacherLevelsError}
          onApply={handleApplyLevels}
          onClose={() => setIsLevelPickerOpen(false)}
        />
      )}
    </>
  )
}

function LevelPickerModal({
  officialLevels,
  customLevels,
  initialSelectedIds,
  isLoading,
  error,
  onApply,
  onClose,
}) {
  const [checkedIds, setCheckedIds] = useState(initialSelectedIds)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds])

  const toggleLevel = (levelId) => {
    setCheckedIds((prev) =>
      prev.includes(levelId)
        ? prev.filter((id) => id !== levelId)
        : [...prev, levelId],
    )
  }

  const normalizedQuery = search.trim().toLowerCase()
  const matchesSearch = (lvl) => {
    if (!normalizedQuery) return true
    return (
      lvl.title.toLowerCase().includes(normalizedQuery) ||
      lvl.difficulty.toLowerCase().includes(normalizedQuery) ||
      (lvl.chapterTitle?.toLowerCase().includes(normalizedQuery) ?? false)
    )
  }

  const filteredOfficial = officialLevels.filter(matchesSearch)
  const filteredCustom = customLevels.filter(matchesSearch)
  const hasAnyMatches = filteredOfficial.length > 0 || filteredCustom.length > 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-picker-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_#000]">
        <header className="flex items-start justify-between gap-4 border-b-2 border-black bg-yellow-400 px-5 py-4 text-black rounded-t-[10px]">
          <div>
            <h4 id="level-picker-title" className="font-retro text-sm font-bold uppercase">
              Select Levels
            </h4>
            <p className="mt-1 text-xs text-black/80">
              Check the levels to attach to this task ({checkedIds.length} selected)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level picker popup"
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
          >
            ✕
          </button>
        </header>

        <div className="border-b border-gray-200 px-5 py-3">
          <input
            type="search"
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title, chapter, or difficulty..."
            aria-label="Search levels"
            className="w-full rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {isLoading && (
            <p role="status" className="text-sm text-gray-600">Loading available levels...</p>
          )}
          {error && (
            <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error.message || 'Failed to load levels.'}
            </p>
          )}
          {!isLoading && !error && !hasAnyMatches && (
            <p className="py-6 text-center text-sm text-gray-500">
              No levels match your search.
            </p>
          )}

          {!isLoading && filteredOfficial.length > 0 && (
            <section className="space-y-2">
              <h5 className="font-retro text-[11px] font-bold uppercase text-gray-700">
                Official Campaign Levels
              </h5>
              <ul className="space-y-2">
                {filteredOfficial.map((lvl) => (
                  <LevelCheckboxItem
                    key={lvl.id}
                    level={lvl}
                    checked={checkedSet.has(lvl.id)}
                    onToggle={() => toggleLevel(lvl.id)}
                  />
                ))}
              </ul>
            </section>
          )}

          {!isLoading && filteredCustom.length > 0 && (
            <section className="space-y-2">
              <h5 className="font-retro text-[11px] font-bold uppercase text-gray-700">
                My Custom Levels
              </h5>
              <ul className="space-y-2">
                {filteredCustom.map((lvl) => (
                  <LevelCheckboxItem
                    key={lvl.id}
                    level={lvl}
                    checked={checkedSet.has(lvl.id)}
                    onToggle={() => toggleLevel(lvl.id)}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-gray-200 bg-gray-50 px-5 py-3 rounded-b-[10px]">
          <button
            type="button"
            onClick={() => setCheckedIds([])}
            disabled={checkedIds.length === 0}
            className="text-xs font-semibold text-red-700 underline disabled:opacity-40"
          >
            Clear selection
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border-2 border-black bg-white px-4 py-2 font-retro text-[10px] font-bold text-black hover:bg-gray-100"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => onApply(checkedIds)}
              className="rounded-md border-2 border-black bg-brand-blue px-4 py-2 font-retro text-[10px] font-bold text-white shadow-[2px_2px_0px_#000]"
            >
              APPLY ({checkedIds.length})
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function LevelCheckboxItem({ level, checked, onToggle }) {
  return (
    <li>
      <label
        className={`flex cursor-pointer items-start gap-3 rounded-md border-2 px-3 py-2.5 transition-colors ${
          checked
            ? 'border-brand-blue bg-blue-50'
            : 'border-gray-300 bg-white hover:border-black'
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-2 border-black accent-brand-blue"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-black">{level.title}</span>
            {!level.isOfficial && (
              <span className="rounded border border-blue-700 bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-800">
                CUSTOM
              </span>
            )}
            {!level.isPublished && (
              <span className="rounded border border-amber-700 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                DRAFT
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-gray-600">
            {level.difficulty}
            {level.chapterTitle ? ` · ${level.chapterTitle}` : ''}
            {level.rewardXp != null ? ` · +${level.rewardXp} XP` : ''}
          </p>
        </div>
      </label>
    </li>
  )
}

function TeacherTaskDetails({ taskId }) {
  const { data: task, isLoading, error } = useGetTaskDetailsQuery(taskId)

  return (
    <div
      id={`task-detail-${taskId}`}
      className="mt-3 space-y-3 border-t border-gray-200 pt-3 text-xs"
    >
      {isLoading && <p role="status" className="text-gray-600">Loading task details...</p>}
      {error && <p role="alert" className="text-red-700">{error.message}</p>}

      {!isLoading && !error && task && (
        <>
          {task.description && (
            <p className="text-gray-700">{task.description}</p>
          )}
          <dl className="grid grid-cols-1 gap-1 text-gray-600 sm:grid-cols-3">
            <div>
              <dt className="font-semibold text-gray-800">Assigned</dt>
              <dd>{formatDateTime(task.assignedAt, 'Not assigned')}</dd>
            </div>
            <div>
              <dt className="font-semibold text-gray-800">Created</dt>
              <dd>{formatDateTime(task.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-gray-800">Updated</dt>
              <dd>{formatDateTime(task.updatedAt)}</dd>
            </div>
          </dl>

          {task.levels.length === 0 ? (
            <p className="text-gray-500">No levels attached to this task.</p>
          ) : (
            <ol className="space-y-1.5">
              {task.levels.map((level, index) => (
                <li
                  key={level.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-gray-200 bg-gray-50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-gray-500">{index + 1}.</span>{' '}
                    <span className="font-semibold text-black">{level.title}</span>
                    <span className="ml-2 text-gray-600">
                      {level.difficulty} · +{level.rewardXp} XP
                    </span>
                    <span className="ml-2 rounded border border-gray-400 bg-white px-1.5 py-0.5 text-[9px] font-bold">
                      {level.isOfficial ? 'OFFICIAL' : 'CUSTOM'}
                    </span>
                    {!level.isPublished && (
                      <span className="ml-1 rounded border border-amber-700 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/game/${level.levelId}`}
                    className="font-semibold text-brand-blue underline"
                  >
                    Preview
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </div>
  )
}
