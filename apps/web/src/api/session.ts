const KEY = 'code-connect.token'

const listeners = new Set<() => void>()

/** Avisa quando o token é salvo ou apagado; devolve a função que cancela. */
export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const notify = () => listeners.forEach((listener) => listener())

/** Com "Lembrar-me" o token sobrevive ao fechamento do navegador. */
export function saveToken(token: string, remember: boolean) {
  clearToken()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(KEY, token)
  notify()
}

export function getToken() {
  return localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY)
}

export function clearToken() {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
  notify()
}
