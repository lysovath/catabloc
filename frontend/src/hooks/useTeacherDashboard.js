import { useGetTeacherDashboardQuery } from '../services/api'

// Keep at 30s or more: the backend rate limit is 20 requests per minute.
export const TEACHER_DASHBOARD_REFRESH_MS = 60_000

export function useTeacherDashboard() {
  const { data, isLoading, error, refetch } = useGetTeacherDashboardQuery(undefined, {
    pollingInterval: TEACHER_DASHBOARD_REFRESH_MS,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  })

  return { data, isLoading, error, refetch }
}