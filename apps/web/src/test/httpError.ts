import { AxiosError, type AxiosResponse } from 'axios'

export function httpError(status: number) {
  return new AxiosError('request failed', undefined, undefined, undefined, {
    status,
  } as AxiosResponse)
}
