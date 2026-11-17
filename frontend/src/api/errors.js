/**
 * Normalises any RTK Query error into `{ status, message }` so UI code can just read
 * `err.message` (same contract the old fetch helpers had).
 * Nest returns `message` as a string or an array of validation messages.
 */
export function toApiError(response, fallback, networkFallback = 'Cannot reach the server. Please try again.') {
  if (response?.status === 'FETCH_ERROR') {
    return { status: response.status, message: networkFallback }
  }

  const raw = response?.data?.message
  const message = Array.isArray(raw) ? raw.join(', ') : raw || fallback
  return { status: response?.status, message }
}
