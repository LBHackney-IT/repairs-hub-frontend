import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { serviceAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'

export default authenticatedApiRoute(
  async (req: NextApiRequest, res: NextApiResponse) => {
    req.query = {
      path: ['properties', req.query.id as string, 'person-alerts'],
    }

    const data = await serviceAPIRequest(req)

    res.status(HttpStatus.StatusCodes.OK).json(data)
  }
)
