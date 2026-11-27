import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const classesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getClassDetails: builder.query({
      query: (classId) => `/classes/${classId}`,
      providesTags: (result, error, classId) => [{ type: 'StudentDashboard', id: classId }],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load class', 'Could not connect to the class service'),
    }),
    getClassTasks: builder.query({
      query: ({ classId, status = 'ALL' }) =>
        `/classes/${classId}/tasks${status === 'ALL' ? '' : `?status=${status}`}`,
      providesTags: (result, error, { classId }) => [
        { type: 'StudentDashboard', id: `tasks-${classId}` },
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load assignments', 'Could not connect to the task service'),
    }),
  }),
})

export const { useGetClassDetailsQuery, useGetClassTasksQuery } = classesApi
