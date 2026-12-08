import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { serviceAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'
import type { buildUser } from '@/utils/user'

export default authenticatedApiRoute(
  async (
    req: NextApiRequest,
    res: NextApiResponse,
    user: ReturnType<typeof buildUser>
  ) => {
    req.query = { path: ['contact-details', req.query.id as string] }

    if (
      !user.hasAgentPermissions &&
      !user.hasContractManagerPermissions &&
      !user.hasAuthorisationManagerPermissions
    ) {
      // redact contact information for contractor responses
      res.status(HttpStatus.OK).json(['REMOVED'])
      return
    }

    const data = await serviceAPIRequest(req)
    res.status(HttpStatus.OK).json(data)
  }
)
