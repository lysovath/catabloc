import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import './index.css'
import App from './App.jsx'
import { store } from './store/store'
import { authApi } from './services/api'

// Silent session restore (httpOnly refresh cookie -> new in-memory access token).
// Dispatched once here, outside React, so StrictMode's double effects can't fire it twice.
store.dispatch(authApi.endpoints.refresh.initiate())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)
