import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { createDRSSession } from '@/utils/scheduling/drs/webServices/sessions'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'
import { ApiRouteError } from '@/utils/apiRouteErrors'

export default authenticatedApiRoute(
  async (req: NextApiRequest, res: NextApiResponse) => {
    try {
      const data = {
        schedulerSessionId: await createDRSSession(),
      }

      res.status(HttpStatus.OK).json(data)
    } catch (e) {
      // A failure of DRS rather than of this request, so 502 whatever DRS
      // returned (a 401 from DRS isn't the user's session expiring). The
      // details are logged and reported to Sentry from `cause`.
      throw new ApiRouteError(
        HttpStatus.BAD_GATEWAY,
        'Unable to connect to DRS Web Services to allow scheduling of this order',
        { cause: e }
      )
    }
  }
)
