import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStudentDashboard: builder.query({
      query: () => '/student-dashboard',
      providesTags: ['StudentDashboard'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load student dashboard', 'Could not connect to the dashboard service'),
    }),
  }),
})

export const { useGetStudentDashboardQuery } = dashboardApi
