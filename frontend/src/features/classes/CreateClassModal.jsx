import { useEffect, useState } from 'react'
import { useCreateClassMutation } from '../../services/api'

export default function CreateClassModal({ onClose, onCreated }) {
  const [createClass, { isLoading: isCreating }] = useCreateClassMutation()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState('')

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

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setFormError('Class name is required.')
      return
    }

    try {
      await createClass({
        name: trimmedName,
        description: description.trim() || undefined,
      }).unwrap()
      onCreated()
    } catch (requestError) {
      setFormError(requestError?.message || 'Failed to create classroom.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-class-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl border-2 border-black bg-white shadow-[8px_8px_0px_#000]">
        <header className="flex items-start justify-between gap-4 border-b-2 border-black bg-brand-blue px-5 py-4 text-white rounded-t-[10px]">
          <div>
            <h2
              id="create-class-title"
              className="font-retro text-sm sm:text-base font-bold uppercase"
            >
              Create a Classroom
            </h2>
            <p className="mt-1 text-xs text-white/90">
              Set up a new class for your students and tasks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create classroom popup"
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
          >
            ✕
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            <label className="block text-sm font-medium">
              Class name
              <input
                required
                autoFocus
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1 w-full rounded-md border-2 border-black px-3 py-2 text-sm"
                placeholder="e.g. Intro to Algorithms"
              />
            </label>

            <label className="block text-sm font-medium">
              Description <span className="font-normal text-gray-500">(optional)</span>
              <textarea
                maxLength={500}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mt-1 w-full rounded-md border-2 border-black px-3 py-2 text-sm"
                rows={3}
                placeholder="A short description for your students"
              />
            </label>

            {formError && (
              <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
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
              disabled={isCreating || !name.trim()}
              className="rounded-md border-2 border-black bg-brand-blue px-4 py-2 font-retro text-[10px] font-bold text-white shadow-[2px_2px_0px_#000] disabled:opacity-50"
            >
              {isCreating ? 'CREATING...' : 'CREATE CLASS'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}
