import { useState } from 'react'
import { Footer, Navbar } from '../components/layout'
import ClassTasksPanel from '../features/classes/ClassTasksPanel'
import {
  useCreateClassMutation,
  useGetClassesQuery,
  useGetClassDetailsQuery,
  useGetClassInvitationsQuery,
  useCreateClassInvitationMutation,
  useRevokeClassInvitationMutation,
} from '../services/api'

export default function TeacherClassesPage() {
  const { data: classes = [], isLoading, error } = useGetClassesQuery()
  const [createClass, { isLoading: isCreating }] = useCreateClassMutation()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const handleCreateClass = async (event) => {
    event.preventDefault()
    setFormError('')
    setNotice('')

    try {
      await createClass({
        name: name.trim(),
        description: description.trim() || undefined,
      }).unwrap()
      setName('')
      setDescription('')
      setNotice('Classroom created.')
    } catch (requestError) {
      setFormError(requestError?.message || 'Failed to create classroom.')
    }
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col">
      <Navbar
        showLinks
        showSignUp={false}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        <header className="bg-brand-blue border-2 border-black rounded-xl p-6 text-white shadow-[6px_6px_0px_#000]">
          <h1 className="font-retro text-xl md:text-2xl font-bold uppercase">
            Teacher Classrooms
          </h1>
          <p className="text-sm text-white/90 mt-2">
            Create classrooms and manage invitation links for your students.
          </p>
        </header>

        {notice && (
          <p role="status" className="bg-emerald-100 border-2 border-emerald-700 rounded-lg p-3 text-emerald-900 text-sm">
            {notice}
          </p>
        )}

        <form
          onSubmit={handleCreateClass}
          className="bg-white border-2 border-black rounded-xl p-5 sm:p-6 shadow-[4px_4px_0px_#000] space-y-4"
        >
          <h2 className="font-retro text-sm font-bold uppercase">Create a classroom</h2>
          <label className="block text-sm font-medium">
            Class name
            <input
              required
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
            <p role="alert" className="text-sm text-red-700">{formError}</p>
          )}
          <button
            type="submit"
            disabled={isCreating || !name.trim()}
            className="rounded-md border-2 border-black bg-brand-blue px-5 py-2.5 font-retro text-xs font-bold text-white shadow-[3px_3px_0px_#000] disabled:opacity-50"
          >
            {isCreating ? 'CREATING...' : 'CREATE CLASS'}
          </button>
        </form>

        <section aria-labelledby="classrooms-heading" className="space-y-4">
          <h2 id="classrooms-heading" className="font-retro text-base font-bold uppercase">
            Your classrooms
          </h2>

          {isLoading && <p role="status" className="text-sm text-gray-600">Loading classrooms...</p>}
          {error && <p role="alert" className="rounded-lg border-2 border-red-600 bg-red-50 p-4 text-sm text-red-800">{error.message}</p>}

          {!isLoading && !error && classes.length === 0 && (
            <p className="rounded-xl border-2 border-dashed border-gray-400 bg-white p-8 text-center text-sm text-gray-600">
              You haven’t created any classrooms yet.
            </p>
          )}

          {classes.map((classroom) => (
            <article
              key={classroom.id}
              className="rounded-xl border-2 border-black bg-white p-5 shadow-[4px_4px_0px_#000]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-retro text-sm font-bold">{classroom.name}</h3>
                  {classroom.description && (
                    <p className="mt-1 text-sm text-gray-600">{classroom.description}</p>
                  )}
                  <p className="mt-2 text-xs text-gray-600">
                    Code: <span className="font-bold text-black">{classroom.code}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    {classroom.studentCount} students
                    <span className="mx-2" aria-hidden="true">·</span>
                    {classroom.taskCount} tasks
                  </p>
                </div>
                <span className="text-xs text-gray-600">
                  {classroom.invitationCount} invitation links
                </span>
              </div>
              <ClassTasksPanel classroom={classroom} />
              <ClassStudentsPanel classroom={classroom} />
              <ClassInvitationPanel classroom={classroom} />
            </article>
          ))}
        </section>
      </main>

      <Footer />
    </div>
  )
}

function ClassStudentsPanel({ classroom }) {
  const [isOpen, setIsOpen] = useState(false)
  const {
    data: classDetails,
    isLoading,
    error,
  } = useGetClassDetailsQuery(classroom.id, { skip: !isOpen })
  const students = classDetails?.students ?? []

  return (
    <div className="mt-4 border-t border-gray-200 pt-4">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={`students-${classroom.id}`}
        onClick={() => setIsOpen((open) => !open)}
        className="text-sm font-semibold text-brand-blue underline"
      >
        {isOpen ? 'Hide students' : `View students (${classroom.studentCount})`}
      </button>

      {isOpen && (
        <section id={`students-${classroom.id}`} className="mt-4">
          {isLoading && (
            <p role="status" className="text-sm text-gray-600">Loading students...</p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-700">{error.message}</p>
          )}
          {!isLoading && !error && students.length === 0 && (
            <p className="text-sm text-gray-600">No students have joined this class yet.</p>
          )}
          {students.length > 0 && (
            <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200">
              {students.map((student) => (
                <li
                  key={student.id}
                  className="flex flex-col gap-1 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold">{student.username}</p>
                    <p className="text-xs text-gray-600">{student.email}</p>
                  </div>
                  <p className="text-xs text-gray-500">
                    Joined {new Date(student.enrolledAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

function ClassInvitationPanel({ classroom }) {
  const [isOpen, setIsOpen] = useState(false)
  const [expiresInDays, setExpiresInDays] = useState('never')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const {
    data: invitations = [],
    isLoading,
    error,
  } = useGetClassInvitationsQuery(classroom.id, { skip: !isOpen })
  const [createInvitation, { isLoading: isCreating }] = useCreateClassInvitationMutation()
  const [revokeInvitation, { isLoading: isRevoking }] = useRevokeClassInvitationMutation()

  const handleCreateInvitation = async () => {
    setActionError('')
    setNotice('')
    const expiresAt = expiresInDays === 'never'
      ? undefined
      : new Date(Date.now() + Number(expiresInDays) * 24 * 60 * 60 * 1000).toISOString()

    try {
      await createInvitation({ classId: classroom.id, expiresAt }).unwrap()
      setIsOpen(true)
      setNotice('Invitation link created.')
    } catch (requestError) {
      setActionError(requestError?.message || 'Failed to create invitation link.')
    }
  }

  const handleCopy = async (inviteUrl) => {
    setActionError('')
    setNotice('')
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setNotice('Invitation link copied.')
    } catch {
      setActionError('Could not copy the link. Select and copy it from the field below.')
    }
  }

  const handleRevoke = async (invitation) => {
    const confirmed = window.confirm('Revoke this invitation link? Anyone using it will no longer be able to join.')
    if (!confirmed) return

    setActionError('')
    setNotice('')
    try {
      await revokeInvitation({
        classId: classroom.id,
        invitationId: invitation.id,
      }).unwrap()
      setNotice('Invitation link revoked.')
    } catch (requestError) {
      setActionError(requestError?.message || 'Failed to revoke invitation link.')
    }
  }

  return (
    <div className="mt-4 border-t border-gray-200 pt-4">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={`invitations-${classroom.id}`}
        onClick={() => setIsOpen((open) => !open)}
        className="text-sm font-semibold text-brand-blue underline"
      >
        {isOpen ? 'Hide invitation links' : 'Show invitation links'}
      </button>

      {isOpen && (
        <div id={`invitations-${classroom.id}`} className="mt-4 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="text-sm font-medium">
              Link expires
              <select
                value={expiresInDays}
                onChange={(event) => setExpiresInDays(event.target.value)}
                className="mt-1 block rounded-md border-2 border-black bg-white px-3 py-2"
              >
                <option value="never">Never</option>
                <option value="7">In 7 days</option>
                <option value="30">In 30 days</option>
              </select>
            </label>
            <button
              type="button"
              disabled={isCreating}
              onClick={handleCreateInvitation}
              className="rounded-md border-2 border-black bg-brand-blue px-4 py-2 font-retro text-[10px] font-bold text-white disabled:opacity-50"
            >
              {isCreating ? 'CREATING...' : 'CREATE INVITE LINK'}
            </button>
          </div>

          {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
          {actionError && <p role="alert" className="text-sm text-red-700">{actionError}</p>}
          {isLoading && <p role="status" className="text-sm text-gray-600">Loading invitation links...</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error.message}</p>}

          {!isLoading && !error && invitations.length === 0 && (
            <p className="text-sm text-gray-600">No invitation links have been created for this class.</p>
          )}

          <ul className="space-y-3">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="rounded-lg border border-gray-300 p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    aria-label={`Invitation link for ${classroom.name}`}
                    readOnly
                    value={invitation.inviteUrl}
                    onFocus={(event) => event.currentTarget.select()}
                    className="min-w-0 flex-1 rounded border border-gray-300 bg-gray-50 px-2 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(invitation.inviteUrl)}
                    className="rounded border border-black bg-white px-3 py-1.5 text-xs font-semibold hover:bg-gray-100"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    disabled={isRevoking}
                    onClick={() => handleRevoke(invitation)}
                    className="rounded border border-red-700 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Revoke
                  </button>
                </div>
                <p className={`mt-2 text-xs ${invitation.isExpired ? 'text-red-700' : 'text-gray-600'}`}>
                  {invitation.isExpired
                    ? 'Expired'
                    : invitation.expiresAt
                      ? `Expires ${new Date(invitation.expiresAt).toLocaleString()}`
                      : 'Never expires'}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
