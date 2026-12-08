import axios, { AxiosResponse } from 'axios'
import type { ApiErrorMessage } from '../../types/requests/types'

// Thrown by `frontEndApiRequest` when a request fails. Its message is already
// formatted, the original error is kept as `cause`, and the response is kept
// so callers can still check `error.response.status`.
export class ApiRequestError extends Error {
  response?: AxiosResponse<ApiErrorMessage>

  constructor(error: unknown) {
    super(formatRequestErrorMessage(error))
    this.name = 'ApiRequestError'
    this.cause = error
    this.response = axios.isAxiosError(error) ? error.response : undefined

    Object.setPrototypeOf(this, ApiRequestError.prototype)
  }
}

// The status, if there was a response, and the message: from the
// ApiErrorMessage our API routes send back or, when there was no response
// (network error, timeout), from the error itself
const getRequestErrorDetails = (
  error: unknown
): { status?: number; message: string | null } => {
  const cause = error instanceof ApiRequestError ? error.cause : error

  if (axios.isAxiosError<Partial<ApiErrorMessage>>(cause) && cause.response) {
    const { status, data } = cause.response

    // Checked as responses that don't come from our API routes (e.g. S3 or
    // a gateway error page) won't be an ApiErrorMessage
    return {
      status,
      message: typeof data?.message === 'string' ? data.message : null,
    }
  }

  return { message: cause instanceof Error ? cause.message : null }
}

// The single format for request error messages shown to users, e.g.
// "Oops an error occurred getting SOR codes with error status: 500 with
// message: ...". `context` optionally describes what was being done.
export const formatRequestErrorMessage = (
  error: unknown,
  context?: string
): string => {
  const { status, message } = getRequestErrorDetails(error)

  return [
    'Oops an error occurred',
    context,
    status && `with error status: ${status}`,
    message && `with message: ${message}`,
  ]
    .filter(Boolean)
    .join(' ')
}
