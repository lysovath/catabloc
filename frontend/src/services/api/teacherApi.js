import { baseApi } from './baseApi'
import { toApiError } from './errors'

export const teacherApi = baseApi.injectEndpoints ({
    endpoints: (builder) => ({
        getTeacherDashboard: builder.query({
            query: () => '/teacher-dashboard',
            providesTags: ['TeacherDashboard'],
            transformErrorResponse: (res) => 
                toApiError(res, 'Failed to load teacher dashboard', 'Could not connect to the dasboard service'),
        }),
    }),
})

export const { useGetTeacherDashboardQuery } = teacherApi