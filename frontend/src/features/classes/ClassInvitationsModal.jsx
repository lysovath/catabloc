import { useEffect, useState } from 'react'
import {
  useCreateClassInvitationMutation,
  useGetClassInvitationsQuery,
  useRevokeClassInvitationMutation,
} from '../../services/api'

export default function ClassInvitationsModal({ classroom, onClose }) {
  const [expiresInDays, setExpiresInDays] = useState('never')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const {
    data: invitations = [],
    isLoading,
    error,
  } = useGetClassInvitationsQuery(classroom.id)
  const [createInvitation, { isLoading: isCreating }] = useCreateClassInvitationMutation()
  const [revokeInvitation, { isLoading: isRevoking }] = useRevokeClassInvitationMutation()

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

  const handleCreateInvitation = async () => {
    setActionError('')
    setNotice('')
    const expiresAt = expiresInDays === 'never'
      ? undefined
      : new Date(Date.now() + Number(expiresInDays) * 24 * 60 * 60 * 1000).toISOString()

    try {
      await createInvitation({ classId: classroom.id, expiresAt }).unwrap()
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
    const confirmed = window.confirm(
      'Revoke this invitation link? Anyone using it will no longer be able to join.',
    )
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={`invitations-modal-title-${classroom.id}`}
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
              id={`invitations-modal-title-${classroom.id}`}
              className="font-retro text-sm sm:text-base font-bold uppercase"
            >
              Invitation Links ({classroom.invitationCount})
            </h2>
            <p className="mt-1 text-xs text-white/90">{classroom.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invitation links popup"
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-black bg-white font-bold text-black hover:bg-gray-100"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-3 rounded-lg border-2 border-black bg-gray-50 p-3 sm:flex-row sm:items-end">
            <label className="text-sm font-medium">
              Link expires
              <select
                value={expiresInDays}
                onChange={(event) => setExpiresInDays(event.target.value)}
                className="mt-1 block rounded-md border-2 border-black bg-white px-3 py-2 text-sm"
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
              className="rounded-md border-2 border-black bg-brand-blue px-4 py-2 font-retro text-[10px] font-bold text-white shadow-[2px_2px_0px_#000] disabled:opacity-50"
            >
              {isCreating ? 'CREATING...' : 'CREATE INVITE LINK'}
            </button>
          </div>

          {notice && (
            <p role="status" className="rounded border border-emerald-700 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {notice}
            </p>
          )}
          {actionError && (
            <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
              {actionError}
            </p>
          )}
          {isLoading && (
            <p role="status" className="text-sm text-gray-600">Loading invitation links...</p>
          )}
          {error && (
            <p role="alert" className="rounded border border-red-600 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error.message}
            </p>
          )}

          {!isLoading && !error && invitations.length === 0 && (
            <p className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center text-sm text-gray-600">
              No invitation links have been created for this class.
            </p>
          )}

          {!isLoading && !error && invitations.length > 0 && (
            <ul className="space-y-3">
              {invitations.map((invitation) => (
                <li key={invitation.id} className="rounded-lg border-2 border-black bg-white p-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      aria-label={`Invitation link for ${classroom.name}`}
                      readOnly
                      value={invitation.inviteUrl}
                      onFocus={(event) => event.currentTarget.select()}
                      className="min-w-0 flex-1 rounded border border-gray-300 bg-gray-50 px-2 py-1.5 text-xs"
                    />
                    <div className="flex items-center gap-2">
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
