import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { createDRSSession } from '@/utils/scheduling/drs/webServices/sessions'
import {
  ApiRouteError,
  authoriseServiceAPIRequest,
} from '@/utils/serviceApiClient'
import { captureException } from '@sentry/nextjs'

export default authoriseServiceAPIRequest(
  async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const data = {
        schedulerSessionId: await createDRSSession(),
      }

      res.status(HttpStatus.OK).json(data)
    } catch (e) {
      captureException(e)

      console.error(`Cannot create DRS Web Services session with error: ${e}`)

      throw new ApiRouteError(
        e?.status ?? HttpStatus.INTERNAL_SERVER_ERROR,
        `Unable to connect to DRS Web Services to allow scheduling of this order (${e})`
      )
    }
  }
)
