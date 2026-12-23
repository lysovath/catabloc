import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const classesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getClasses: builder.query({
      query: () => '/classes',
      providesTags: ['Classes'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load classes', 'Could not connect to the class service'),
    }),
    createClass: builder.mutation({
      query: (body) => ({
        url: '/classes',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Classes'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to create class', 'Could not connect to the class service'),
    }),
    getClassDetails: builder.query({
      query: (classId) => `/classes/${classId}`,
      providesTags: (result, error, classId) => [{ type: 'StudentDashboard', id: classId }],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load class', 'Could not connect to the class service'),
    }),
    getClassTasks: builder.query({
      query: ({ classId, status = 'ALL' }) =>
        `/classes/${classId}/tasks${!status || status === 'ALL' ? '' : `?status=${status}`}`,
      providesTags: (result, error, { classId }) => [
        { type: 'Tasks', id: `class-${classId}` },
        { type: 'StudentDashboard', id: `tasks-${classId}` },
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load assignments', 'Could not connect to the task service'),
    }),
    createClassTask: builder.mutation({
      query: ({ classId, ...body }) => ({
        url: `/classes/${classId}/tasks`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (result, error, { classId }) => [
        { type: 'Tasks', id: `class-${classId}` },
        { type: 'StudentDashboard', id: `tasks-${classId}` },
        'Classes',
        'StudentDashboard',
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to create task', 'Could not connect to the task service'),
    }),
    updateClassTask: builder.mutation({
      query: ({ taskId, body }) => ({
        url: `/tasks/${taskId}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { taskId, classId }) => [
        { type: 'Tasks', id: taskId },
        ...(classId != null
          ? [
              { type: 'Tasks', id: `class-${classId}` },
              { type: 'StudentDashboard', id: `tasks-${classId}` },
            ]
          : []),
        'Classes',
        'StudentDashboard',
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to update task', 'Could not connect to the task service'),
    }),
    getTaskDetails: builder.query({
      query: (taskId) => `/tasks/${taskId}`,
      providesTags: (result, error, taskId) => [{ type: 'Tasks', id: taskId }],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load task details', 'Could not connect to the task service'),
    }),
    getClassInvitations: builder.query({
      query: (classId) => `/classes/${classId}/invitations`,
      providesTags: (result, error, classId) => [
        { type: 'ClassInvitations', id: classId },
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load invitation links', 'Could not connect to the class service'),
    }),
    createClassInvitation: builder.mutation({
      query: ({ classId, expiresAt }) => ({
        url: `/classes/${classId}/invitations`,
        method: 'POST',
        body: expiresAt ? { expiresAt } : {},
      }),
      invalidatesTags: (result, error, { classId }) => [
        { type: 'ClassInvitations', id: classId },
        'Classes',
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to create invitation link'),
    }),
    revokeClassInvitation: builder.mutation({
      query: ({ classId, invitationId }) => ({
        url: `/classes/${classId}/invitations/${invitationId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, { classId }) => [
        { type: 'ClassInvitations', id: classId },
        'Classes',
      ],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to revoke invitation link'),
    }),
    getInvitationPreview: builder.query({
      query: (token) => `/classes/invitations/${token}`,
      transformErrorResponse: (res) =>
        toApiError(res, 'This invitation link is invalid or expired'),
    }),
    joinClassByInvitation: builder.mutation({
      query: (token) => ({
        url: `/classes/invitations/${token}/join`,
        method: 'POST',
      }),
      invalidatesTags: ['StudentDashboard'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to join class'),
    }),
  }),
})

export const {
  useGetClassesQuery,
  useCreateClassMutation,
  useGetClassDetailsQuery,
  useGetClassTasksQuery,
  useCreateClassTaskMutation,
  useUpdateClassTaskMutation,
  useGetTaskDetailsQuery,
  useGetClassInvitationsQuery,
  useCreateClassInvitationMutation,
  useRevokeClassInvitationMutation,
  useGetInvitationPreviewQuery,
  useJoinClassByInvitationMutation,
} = classesApi
