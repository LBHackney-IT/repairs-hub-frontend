import * as HttpStatus from 'http-status-codes'
import { serviceAPIRequest } from '@/utils/apiClients'
import { authenticatedApiRoute } from '@/utils/authenticatedApiRoute'
import { PropertyTenureResponse } from '@/root/src/models/propertyTenure'

export default authenticatedApiRoute(async (req, res, user) => {
  req.query = { path: ['properties', req.query.id as string] }

  const data: PropertyTenureResponse = await serviceAPIRequest(req)

  // redact contact information for contractor responses
  if (
    user.hasAgentPermissions ||
    user.hasContractManagerPermissions ||
    user.hasAuthorisationManagerPermissions
  ) {
    res.status(HttpStatus.OK).json(data)
  } else {
    res.status(HttpStatus.OK).json({ ...data, contactDetails: ['REMOVED'] })
  }
})
