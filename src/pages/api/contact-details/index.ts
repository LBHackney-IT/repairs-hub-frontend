import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { externalAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'

export default authenticatedApiRoute(
  async (req: NextApiRequest, res: NextApiResponse) => {
    if (req.method !== 'DELETE' && req.method !== 'PATCH') return

    if (req.method === 'DELETE') {
      req.query = {
        path: [
          process.env.CONTACT_DETAILS_API_URL,
          'api',
          'v1',
          'contactDetails',
        ],
        id: req.query.contactId,
        targetId: req.query.personId,
      }
    }

    if (req.method === 'PATCH') {
      req.query = {
        path: [
          process.env.CONTACT_DETAILS_API_URL,
          'api',
          'v2',
          'contactDetails',
          req.query.contactId,
          'person',
          req.query.personId,
        ] as string[],
      }
    }

    const data = await externalAPIRequest(req)
    res.status(HttpStatus.OK).json(data)
  }
)
