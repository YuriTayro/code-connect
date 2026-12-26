import { isAxiosError } from 'axios'

const fallback = 'Não foi possível falar com o servidor. Tente novamente.'

/** Mensagem em português para o status HTTP; a API responde em inglês. */
export function errorMessage(error: unknown, byStatus: Record<number, string> = {}) {
  const status = isAxiosError(error) ? error.response?.status : undefined
  return (status && byStatus[status]) || fallback
}
