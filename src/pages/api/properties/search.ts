import * as HttpStatus from 'http-status-codes'
import type { NextApiRequest, NextApiResponse } from 'next'
import { serviceAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'

export default authenticatedApiRoute(
  async (req: NextApiRequest, res: NextApiResponse) => {
    const searchTextKey = 'searchText'
    const propertySearchPath = ['properties', 'search']

    req.query = {
      path: propertySearchPath,
      [searchTextKey]: req.query.searchText,
      pageSize: process.env.NEXT_PUBLIC_PROPERTIES_PAGE_SIZE,
      pageNumber: req.query.pageNumber,
    }

    const data = await serviceAPIRequest(req)

    res.status(HttpStatus.OK).json(data)
  }
)
