import { useLocation } from 'react-router'

export function CurrentPath() {
  const { pathname, state } = useLocation()

  return (
    <>
      <p>rota {pathname}</p>
      {state?.from && <p>volta para {state.from}</p>}
    </>
  )
}
