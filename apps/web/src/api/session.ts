const KEY = 'code-connect.token'

/** Com "Lembrar-me" o token sobrevive ao fechamento do navegador. */
export function saveToken(token: string, remember: boolean) {
  clearToken()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(KEY, token)
}

export function getToken() {
  return localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY)
}

export function clearToken() {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
}
