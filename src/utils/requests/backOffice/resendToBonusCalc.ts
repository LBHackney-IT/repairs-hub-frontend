import { frontEndApiRequest } from '../../frontEndApiClient/requests'

export const resendWorkOrderToBonusCalcRequest = (workOrderReference: string) =>
  frontEndApiRequest({
    method: 'post',
    path: `/api/workOrders/${workOrderReference}/resend`,
  })
