import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './pages/AppLayout'
import { FeedPage } from './pages/FeedPage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'

export const router = createBrowserRouter([
  { element: <AppLayout />, children: [{ path: '/', element: <FeedPage /> }] },
  { path: '/login', element: <LoginPage /> },
  { path: '/cadastro', element: <SignupPage /> },
  { path: '*', element: <Navigate to="/" replace /> },
])
