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

    // Not kept in cache once the page is left: it carries the user's saved code,
    // which must be fresh every time the level is opened.
    getLevel: builder.query({
      query: (id) => `/levels/${id}`,
      keepUnusedDataFor: 0,
      transformErrorResponse: (res, _meta, id) => ({
        status: res.status,
        message: `Level #${id} not found`,
      }),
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

export const { useGetChaptersQuery, useGetLevelQuery, useSubmitLevelMutation } = levelsApi
