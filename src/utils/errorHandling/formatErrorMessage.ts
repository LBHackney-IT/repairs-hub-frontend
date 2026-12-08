import type { AxiosResponse } from 'axios'

type ErrorResponse = Pick<AxiosResponse, 'status' | 'data'>

// Thrown by `frontEndApiRequest` when a request fails. Its message is already
// formatted, and the axios response is kept so callers can still check
// `error.response.status`.
export class ApiRequestError extends Error {
  response?: ErrorResponse
  // The underlying error's message (e.g. "Network Error"), used when there
  // was no response
  originalMessage?: string

  constructor(error: unknown) {
    super(formatRequestErrorMessage(error))
    this.name = 'ApiRequestError'

    const { response, message } = (error ?? {}) as {
      response?: ErrorResponse
      message?: string
    }
    this.response = response
    this.originalMessage = message

    Object.setPrototypeOf(this, ApiRequestError.prototype)
  }
}

const nonEmptyString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null

// Pulls a readable message out of an error response body, whatever shape it
// arrives in: a plain string, `{ message }`, or ASP.NET ProblemDetails
// (`{ title, detail, errors: { field: [messages] } }`). HTML pages (e.g. from
// a gateway timeout) are ignored rather than shown to the user.
export const getErrorMessageFromResponseData = (
  data: unknown
): string | null => {
  if (data == null) return null

  if (typeof data === 'string') {
    const message = nonEmptyString(data)
    return message?.startsWith('<') ? null : message
  }

  if (typeof data !== 'object') return String(data)

  const body = data as Record<string, unknown>

  const message = getErrorMessageFromResponseData(body.message)
  if (message) return message

  if (body.errors && typeof body.errors === 'object') {
    const validationMessages = Object.values(body.errors)
      .flat()
      .map(nonEmptyString)
      .filter(Boolean)

    if (validationMessages.length > 0) return validationMessages.join(' ')
  }

  return (
    nonEmptyString(body.detail) ??
    nonEmptyString(body.title) ??
    nonEmptyString(body.error)
  )
}

// The single format for request error messages shown to users, e.g.
// "Oops an error occurred getting SOR codes with error status: 500 with
// message: ...". `context` optionally describes what was being done.
export const formatRequestErrorMessage = (
  error: unknown,
  context?: string
): string => {
  const { response, message } = (error ?? {}) as {
    response?: ErrorResponse
    message?: string
  }

  const status = response?.status

  // With no response (network error, timeout) the error's own message is the
  // only explanation available
  const detail = response
    ? getErrorMessageFromResponseData(response.data)
    : nonEmptyString(
        error instanceof ApiRequestError ? error.originalMessage : message
      )

  return [
    'Oops an error occurred',
    context,
    status && `with error status: ${status}`,
    detail && `with message: ${detail}`,
  ]
    .filter(Boolean)
    .join(' ')
}
