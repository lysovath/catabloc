import { configureStore } from '@reduxjs/toolkit'
import { baseApi } from '../services/api/baseApi'
import '../services/api/authApi' // registers the injected endpoints
import '../services/api/levelsApi'
import '../services/api/dashboardApi'
import '../services/api/classesApi'
import '../services/api/aiApi'
import { authReducer } from '../features/auth'
import { guestProgressReducer } from '../features/guest'
import { listenerMiddleware } from './listeners'

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: authReducer,
    guestProgress: guestProgressReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(listenerMiddleware.middleware)
      .concat(baseApi.middleware),
})
