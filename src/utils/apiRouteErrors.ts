import type { AxiosError } from 'axios'
import * as HttpStatus from 'http-status-codes'
import logger from 'loglevel'
import { captureException } from '@sentry/nextjs'
import type { ApiErrorMessage } from '../types/requests/types'

// How our API routes turn anything thrown while handling a request into the
// ApiErrorMessage sent to the client

// Thrown by an API route to send a specific error to the client, e.g. when
// a non-HTTP service (such as DRS) fails. Pass the original error as `cause`
// to have it logged and reported to Sentry.
export class ApiRouteError extends Error {
  status: number

  constructor(status: number, message: string, options?: { cause?: unknown }) {
    super(message)
    this.name = 'ApiRouteError'
    this.status = status
    this.cause = options?.cause
  }
}

// What `axios.isAxiosError` checks, without needing axios at runtime: tests
// that mock axios would otherwise mock this too
const isAxiosError = (error: unknown): error is AxiosError =>
  (error as AxiosError)?.isAxiosError === true

const nonEmptyString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null

// Pulls a readable message out of an upstream API's error body, whatever
// shape it arrives in: a plain string, `{ message }`, or ASP.NET
// ProblemDetails (`{ title, detail, errors: { field: [messages] } }`). HTML
// and XML pages (e.g. from a gateway timeout) are ignored rather than shown
// to the user.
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

// Method and URL only, as for successful requests: no params or headers
const describeRequest = (error: AxiosError) =>
  `${error.config?.method?.toUpperCase()} ${error.config?.url}`

// An axios error carries its request config: the headers (API key, user
// token) and body (e.g. DRS credentials). Only this summary of one is ever
// logged or sent to Sentry.
const toLoggableError = (error: unknown): unknown => {
  if (!isAxiosError(error)) return error

  const outcome = error.response
    ? `failed: ${JSON.stringify({
        status: error.response.status,
        data: error.response.data,
      })}`
    : `got no response (${error.code})`

  return new Error(`API request ${describeRequest(error)} ${outcome}`)
}

// Logs the error, reports it to Sentry when it's a fault on our side rather
// than an upstream API's response, and returns the ApiErrorMessage to send
// to the client
export const toApiErrorMessage = (error: unknown): ApiErrorMessage => {
  if (error instanceof ApiRouteError) {
    const cause = toLoggableError(error.cause)

    logger.error(`API route error: ${error.status}`, error.message, cause)

    if (cause) captureException(cause)

    return { status: error.status, message: error.message }
  }

  if (!isAxiosError(error)) {
    logger.error('Unexpected error handling API request', error)
    captureException(error)

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Unexpected error handling the request',
    }
  }

  const loggableError = toLoggableError(error)

  logger.error(loggableError)

  if (!error.response) {
    // e.g. a timeout or the connection being refused
    captureException(loggableError)

    return {
      status: HttpStatus.BAD_GATEWAY,
      message: 'No response received from the API',
    }
  }

  return {
    status: error.response.status,
    // A readable string, whatever shape the API sent, or null when it sent
    // none: the client works out what to show from the status
    message: getErrorMessageFromResponseData(error.response.data),
  }
}
