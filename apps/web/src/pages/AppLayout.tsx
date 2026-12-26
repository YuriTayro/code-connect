import { Outlet } from 'react-router'
import { clearToken } from '../api/session'
import { useIsLoggedIn } from '../api/useIsLoggedIn'
import { AppTemplate } from '../components/templates/AppTemplate'

/** Layout das telas de posts: feed, detalhes e publicação. */
export function AppLayout() {
  const isLoggedIn = useIsLoggedIn()

  return (
    <AppTemplate isLoggedIn={isLoggedIn} onLogout={clearToken}>
      <Outlet />
    </AppTemplate>
  )
}
