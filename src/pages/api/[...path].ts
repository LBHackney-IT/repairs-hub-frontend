import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'

import { serviceAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'

// Catch-all endpoint. Assumes incoming requests have paths and params
// matching those on the service API endpoint so it can forward them
// without any additional knowledge.
export default authenticatedApiRoute(
  async (req: NextApiRequest, res: NextApiResponse) => {
    const data = await serviceAPIRequest(req)

    res.status(HttpStatus.OK).json(data)
  }
)
