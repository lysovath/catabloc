import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const levelsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Public for guests; includes per-level `userProgress` when signed in
    getChapters: builder.query({
      query: () => '/levels/chapters',
      providesTags: ['Chapters'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load campaign chapters', 'Could not connect to campaign service'),
    }),

    // Browse community & published teacher levels
    getCommunityLevels: builder.query({
      query: ({ page = 1, limit = 50 } = {}) => `/levels/community?page=${page}&limit=${limit}`,
      providesTags: ['CommunityLevels'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load community levels', 'Could not connect to level service'),
    }),

    // Get all levels created by current logged-in teacher
    getTeacherLevels: builder.query({
      query: () => '/levels/me',
      providesTags: ['TeacherLevels'],
      transformErrorResponse: (res) =>
        toApiError(res, 'Failed to load teacher levels', 'Could not load your created levels'),
    }),

    // Not kept in cache once the page is left: it carries the user's saved code,
    // which must be fresh every time the level is opened.
    getLevel: builder.query({
      query: (id) => `/levels/${id}`,
      keepUnusedDataFor: 0,
      providesTags: (result, error, id) => [{ type: 'Level', id }],
      transformErrorResponse: (res, _meta, id) => ({
        status: res.status,
        message: `Level #${id} not found`,
      }),
    }),

    // Teacher creates a new custom level
    createLevel: builder.mutation({
      query: (body) => ({
        url: '/levels',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TeacherLevels', 'CommunityLevels'],
      transformErrorResponse: (res) => toApiError(res, 'Failed to create level'),
    }),

    // Teacher updates an existing custom level (or toggles isPublished)
    updateLevel: builder.mutation({
      query: ({ id, body }) => ({
        url: `/levels/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        'TeacherLevels',
        'CommunityLevels',
        'Chapters',
        { type: 'Level', id },
      ],
      transformErrorResponse: (res) => toApiError(res, 'Failed to update level'),
    }),

    // Teacher deletes their custom level
    deleteLevel: builder.mutation({
      query: (id) => ({
        url: `/levels/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['TeacherLevels', 'CommunityLevels'],
      transformErrorResponse: (res) => toApiError(res, 'Failed to delete level'),
    }),

    submitLevel: builder.mutation({
      query: ({ levelId, code, blockCount }) => ({
        url: `/levels/${levelId}/submit`,
        method: 'POST',
        body: { code, blockCount },
      }),
      // New stars/XP -> the campaign map must refetch
      invalidatesTags: ['Chapters'],
      transformErrorResponse: (res) => toApiError(res, 'Failed to submit simulation'),
    }),
  }),
})

export const {
  useGetChaptersQuery,
  useGetCommunityLevelsQuery,
  useGetTeacherLevelsQuery,
  useGetLevelQuery,
  useCreateLevelMutation,
  useUpdateLevelMutation,
  useDeleteLevelMutation,
  useSubmitLevelMutation,
} = levelsApi
