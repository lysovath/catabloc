import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const aiApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    sendAiChatMessage: builder.mutation({
      query: (body) => ({
        url: '/ai/chat',
        method: 'POST',
        body,
      }),
      transformErrorResponse: (res) => toApiError(res, 'Cat tutor chat failed'),
    }),

    getAiChatHistory: builder.query({
      query: (levelId) => `/ai/chat/history/${levelId}`,
      providesTags: (_result, _error, levelId) => [{ type: 'AiChatHistory', id: levelId }],
      transformErrorResponse: (res) => toApiError(res, 'Failed to load chat history'),
    }),

    getAiChatSuggestions: builder.query({
      query: () => '/ai/chat/suggestions',
      transformErrorResponse: (res) => toApiError(res, 'Failed to load chat suggestions'),
    }),

  }),
})

export const {
  useSendAiChatMessageMutation,
  useGetAiChatHistoryQuery,
  useGetAiChatSuggestionsQuery,
} = aiApi
