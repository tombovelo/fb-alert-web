import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query'
import { API_BASE_URL } from './config'

type ApiState = {
  auth: { apiKey: string | null }
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}

export const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api) => {
  const fetchArgs: FetchArgs = typeof args === 'string' ? { url: args } : args
  const { apiKey } = (api.getState() as ApiState).auth
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (fetchArgs.headers) {
    Object.assign(headers, fetchArgs.headers as Record<string, string>)
  }
  if (apiKey) {
    headers['X-API-KEY'] = apiKey
  }

  const rawBody = fetchArgs.body
  const body =
    rawBody !== null &&
    typeof rawBody === 'object' &&
    !(rawBody instanceof FormData) &&
    !(rawBody instanceof URLSearchParams) &&
    !(rawBody instanceof Blob) &&
    !(rawBody instanceof ArrayBuffer)
      ? JSON.stringify(rawBody)
      : rawBody

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${fetchArgs.url}`, {
      ...fetchArgs,
      body,
      headers,
    })
  } catch {
    return {
      error: {
        status: 'FETCH_ERROR',
        error: 'Impossible de contacter le serveur.',
      },
    }
  }

  let data: unknown = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    return {
      error: {
        status: res.status,
        data: data ?? `Erreur ${res.status}.`,
      },
    }
  }

  return { data: data ?? undefined }
}

function extractMessage(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || trimmed.startsWith('<')) return null
    return trimmed.length > 400 ? trimmed.slice(0, 400) : trimmed
  }
  if (Array.isArray(value)) {
    const joined = value
      .map((item) => (typeof item === 'string' ? item : ''))
      .filter(Boolean)
      .join('\n')
    return joined || null
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    if (typeof record.message !== 'undefined') {
      return extractMessage(record.message)
    }
    if (typeof record.error !== 'undefined') {
      return extractMessage(record.error)
    }
  }
  return null
}

export function getErrorMessage(
  error: unknown,
  fallback = 'Une erreur est survenue.',
): string {
  if (!error) return fallback
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string') return extractMessage(error) ?? fallback
  if (typeof error === 'object') {
    const record = error as Record<string, unknown>
    if ('data' in record) {
      const dataMessage = extractMessage(record.data)
      if (dataMessage) return dataMessage
    }
    if ('message' in record) {
      const message = extractMessage(record.message)
      if (message) return message
    }
    if ('error' in record) {
      const message = extractMessage(record.error)
      if (message) return message
    }
    if (record.status === 'FETCH_ERROR') {
      return 'Impossible de contacter le serveur.'
    }
    if (typeof record.status === 'number') {
      return `Erreur ${record.status}.`
    }
  }
  return fallback
}

export function isUnauthorizedError(error: unknown): boolean {
  return (
    Boolean(error) &&
    typeof error === 'object' &&
    (error as FetchBaseQueryError).status === 401
  )
}
