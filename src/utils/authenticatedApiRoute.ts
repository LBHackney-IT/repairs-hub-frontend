import type { NextApiRequest, NextApiResponse } from 'next'
import * as HttpStatus from 'http-status-codes'
import { getAuthenticatedUser } from './auth/auth'
import { toApiErrorMessage } from './apiRouteErrors'
import type { ApiErrorMessage } from '../types/requests/types'
import logger from 'loglevel'

// Set here as every API route imports this module
logger.setLevel(logger.levels[process.env.LOG_LEVEL || 'INFO'])

export type AuthenticatedUser = NonNullable<
  Awaited<ReturnType<typeof getAuthenticatedUser>>
>

type ApiRouteHandler = (
  req: NextApiRequest,
  res: NextApiResponse,
  user: AuthenticatedUser
) => unknown

// Wraps every API route: replies with a 401 when there's no valid session,
// and turns anything the route throws into an ApiErrorMessage response
export const authenticatedApiRoute = (callBack: ApiRouteHandler) => {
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
