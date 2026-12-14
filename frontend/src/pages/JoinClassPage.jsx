import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../features/auth'
import {
  useGetInvitationPreviewQuery,
  useJoinClassByInvitationMutation,
} from '../services/api'

export default function JoinClassPage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [joinError, setJoinError] = useState('')
  const [joinMessage, setJoinMessage] = useState('')
  const {
    data: invitation,
    isLoading,
    error,
  } = useGetInvitationPreviewQuery(token)
  const [joinClass, { isLoading: isJoining }] = useJoinClassByInvitationMutation()

  const handleJoin = async () => {
    setJoinError('')
    try {
      const result = await joinClass(token).unwrap()
      if (user?.role === 'STUDENT') {
        navigate(`/my-classes/${result.classId}`, { replace: true })
      } else {
        setJoinError('')
        setJoinMessage(`You joined ${result.className}.`)
      }
    } catch (requestError) {
      setJoinError(requestError?.message || 'Could not join this class.')
    }
  }

  const canOpenClass = user?.role === 'STUDENT' && invitation?.alreadyEnrolled

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <section className="w-full max-w-xl rounded-xl border-2 border-black bg-white p-6 sm:p-8 shadow-[6px_6px_0px_#000]">
        <p className="font-retro text-xs font-bold uppercase text-brand-blue">Catabloc classroom</p>
        <h1 className="mt-2 font-retro text-xl font-bold uppercase">Join a class</h1>

        {isLoading && (
          <p role="status" className="mt-6 text-sm text-gray-600">Checking invitation...</p>
        )}

        {error && (
          <div role="alert" className="mt-6 rounded-lg border-2 border-red-600 bg-red-50 p-4 text-sm text-red-800">
            {error.message}
          </div>
        )}

        {invitation && (
          <div className="mt-6 space-y-5">
            <div className="rounded-lg border-2 border-gray-200 p-4">
              <h2 className="font-retro text-base font-bold">{invitation.className}</h2>
              {invitation.classDescription && (
                <p className="mt-2 text-sm text-gray-700">{invitation.classDescription}</p>
              )}
              <p className="mt-3 text-sm text-gray-600">
                Teacher: {invitation.teacher?.username || 'Catabloc teacher'}
              </p>
              {invitation.expiresAt && (
                <p className="mt-1 text-xs text-gray-500">
                  Invitation expires {new Date(invitation.expiresAt).toLocaleString()}.
                </p>
              )}
            </div>

            {joinMessage && (
              <p role="status" className="rounded-lg bg-emerald-100 p-3 text-sm text-emerald-900">
                {joinMessage}
              </p>
            )}
            {joinError && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                {joinError}
              </p>
            )}

            {canOpenClass ? (
              <Link
                to={`/my-classes/${invitation.classId}`}
                className="inline-flex rounded-md border-2 border-black bg-brand-blue px-5 py-2.5 font-retro text-xs font-bold text-white shadow-[3px_3px_0px_#000]"
              >
                OPEN CLASS
              </Link>
            ) : joinMessage && user?.role === 'ADMIN' ? (
              <Link
                to="/dashboard"
                className="inline-flex rounded-md border-2 border-black bg-brand-blue px-5 py-2.5 font-retro text-xs font-bold text-white shadow-[3px_3px_0px_#000]"
              >
                BACK TO DASHBOARD
              </Link>
            ) : invitation.alreadyEnrolled ? (
              <p className="text-sm text-emerald-800">You are already enrolled in this class.</p>
            ) : (
              <button
                type="button"
                disabled={isJoining}
                onClick={handleJoin}
                className="rounded-md border-2 border-black bg-brand-blue px-5 py-2.5 font-retro text-xs font-bold text-white shadow-[3px_3px_0px_#000] disabled:opacity-50"
              >
                {isJoining ? 'JOINING...' : 'JOIN CLASS'}
              </button>
            )}
          </div>
        )}

        <div className="mt-8 border-t border-gray-200 pt-4">
          <Link to="/" className="text-sm font-medium text-brand-blue underline">
            Back to Catabloc
          </Link>
        </div>
      </section>
    </main>
  )
}
