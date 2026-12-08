import axios from 'axios'
import type { NextApiRequest, NextApiResponse } from 'next'
import * as HttpStatus from 'http-status-codes'
import { getApiToken, getAuthenticatedUser } from './auth/auth'
import { paramsSerializer } from './urls'
import logger from 'loglevel'
import { getErrorMessageFromResponseData } from './errorHandling/formatErrorMessage'
import type { ApiErrorMessage } from '../types/requests/types'

const {
  REPAIRS_SERVICE_API_URL,
  REPAIRS_SERVICE_API_KEY,
  LOG_LEVEL,
} = process.env

logger.setLevel(logger.levels[LOG_LEVEL || 'INFO'])

export type AuthenticatedUser = NonNullable<
  Awaited<ReturnType<typeof getAuthenticatedUser>>
>

type ApiRouteHandler = (
  req: NextApiRequest,
  res: NextApiResponse,
  user: AuthenticatedUser
) => unknown

const apiRequest = async (
  request: NextApiRequest,
  {
    label,
    buildUrl,
  }: {
    label: string
    buildUrl: (path: string[]) => string
  }
) => {
  const token = await getApiToken(request)

  const headers = {
    'x-api-key': REPAIRS_SERVICE_API_KEY,
    'x-hackney-user': token,
    Authorization: token,
    'Content-Type': 'application/json',
  }

  // Catch-all routes (and the routes that set `path` themselves) give string[]
  const { path, ...queryParams } = request.query as {
    path?: string[]
    [key: string]: string | string[]
  }

  const url = buildUrl(path)

  // Errors are left to propagate as they are: authoriseServiceAPIRequest
  // logs them and turns them into the response sent to the client
  const { data, status } = await axios({
    method: request.method,
    headers,
    url,
    params: queryParams,
    paramsSerializer,
    ...(request.body && { data: request.body }),
  })

  // Method, URL and status only: no headers, params, or bodies
  logger.info(`${label} ${request.method} ${url}: ${status}`)

  return data
}

export const externalAPIRequest = (request: NextApiRequest) =>
  apiRequest(request, {
    label: 'External API',
    buildUrl: (path) => path?.join('/'),
  })

export const serviceAPIRequest = (request: NextApiRequest) =>
  apiRequest(request, {
    label: 'Service API',
    buildUrl: (path) => `${REPAIRS_SERVICE_API_URL}/${path?.join('/')}`,
  })

// Thrown by an API route to send a specific error to the client, e.g. when
// a non-HTTP service (such as DRS) fails
export class ApiRouteError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiRouteError'
    this.status = status
  }
}

// Logs anything thrown while handling an API route and turns it into the
// ApiErrorMessage sent to the client
const toApiErrorMessage = (error: unknown): ApiErrorMessage => {
  if (error instanceof ApiRouteError) {
    logger.error(`API route error: ${error.status}`, error.message)

    return { status: error.status, message: error.message }
  }

  if (!axios.isAxiosError(error)) {
    logger.error('Unexpected error handling API request', error)

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Unexpected error handling the request',
    }
  }

  // Method and URL only, as for successful requests: no params or headers
  const target = `${error.config?.method?.toUpperCase()} ${error.config?.url}`

  if (!error.response) {
    // e.g. a timeout or the connection being refused
    logger.error(`API request ${target} got no response`, error.code)

    return {
      status: HttpStatus.BAD_GATEWAY,
      message: 'No response received from the API',
    }
  }

  const { status, data } = error.response

  logger.error(`API request ${target} failed`, JSON.stringify({ status, data }))

  return {
    status,
    // A readable string, whatever shape the API sent
    message: getErrorMessageFromResponseData(data) ?? 'API error',
  }
}

export const authoriseServiceAPIRequest = (callBack: ApiRouteHandler) => {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const user = await getAuthenticatedUser(req)

      if (!user) {
        const errorMessage: ApiErrorMessage = {
          status: HttpStatus.UNAUTHORIZED,
          message: 'Auth cookie missing.',
        }

        return res.status(errorMessage.status).json(errorMessage)
      }

      // Call the function defined in the API route
      return await callBack(req, res, user)
    } catch (error) {
      const errorMessage = toApiErrorMessage(error)

      return res.status(errorMessage.status).json(errorMessage)
    }
  }
}
