import axios from 'axios'
import type { NextApiRequest } from 'next'
import { getApiToken } from './auth/auth'
import { paramsSerializer } from './urls'
import logger from 'loglevel'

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
    // Read here rather than on import, so tests can set them per test
    'x-api-key': process.env.REPAIRS_SERVICE_API_KEY,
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

  // Errors are left to propagate as they are: authenticatedApiRoute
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
    buildUrl: (path) =>
      `${process.env.REPAIRS_SERVICE_API_URL}/${path?.join('/')}`,
  })
