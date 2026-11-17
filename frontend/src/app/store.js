import { configureStore } from '@reduxjs/toolkit'
import { baseApi } from '../api/baseApi'
import '../api/authApi' // registers the injected endpoints
import '../api/levelsApi'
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
