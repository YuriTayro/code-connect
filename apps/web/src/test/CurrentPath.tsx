import { useLocation } from 'react-router'

export function CurrentPath() {
  return <p>rota {useLocation().pathname}</p>
}
