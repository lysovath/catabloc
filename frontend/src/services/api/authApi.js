import { baseApi } from './baseApi'
import { toApiError } from './errors'

/**
 * Auth endpoints. Storing the session (token + user) is done in features/auth/authSlice.js,
 * which listens to these endpoints' results.
 */
export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    signup: builder.mutation({
      query: ({ email, username, password, role = 'STUDENT' }) => ({
        url: role === 'TEACHER' ? '/auth/signup/teacher' : '/auth/signup/student',
        method: 'POST',
        body: { email, username, password },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Registration failed'),
    }),

    // 6-digit OTP
    verifyEmail: builder.mutation({
      query: ({ email, code }) => ({
        url: '/auth/verify-email',
        method: 'POST',
        body: { email, code: String(code).trim() },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Verification failed'),
    }),

    resendCode: builder.mutation({
      query: (email) => ({
        url: '/auth/resend-code',
        method: 'POST',
        body: { email },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Failed to resend code'),
    }),

    forgotPassword: builder.mutation({
      query: (email) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: { email },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Failed to request a password reset'),
    }),

    verifyResetCode: builder.mutation({
      query: ({ email, code }) => ({
        url: '/auth/verify-reset-code',
        method: 'POST',
        body: { email, code: String(code).trim() },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Code verification failed'),
    }),

    resetPassword: builder.mutation({
      query: ({ email, code, newPassword }) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: { email, code: String(code).trim(), newPassword },
      }),
      transformErrorResponse: (res) => toApiError(res, 'Password reset failed'),
    }),

    login: builder.mutation({
      query: ({ email, password }) => ({
        url: '/auth/signin',
        method: 'POST',
        body: { email, password },
      }),
      // 403 = account exists but the email is not verified yet
      transformErrorResponse: (res) => ({
        ...toApiError(res, 'Sign in failed'),
        isUnverified: res.status === 403,
      }),
    }),

    logout: builder.mutation({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
    }),

    // Silent session restore (called once on app start from main.jsx)
    refresh: builder.mutation({
      query: () => ({ url: '/auth/refresh', method: 'POST' }),
    }),

    getMe: builder.query({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
  }),
})

export const {
  useSignupMutation,
  useVerifyEmailMutation,
  useResendCodeMutation,
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
} = authApi
