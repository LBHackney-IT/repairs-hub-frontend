import { frontEndApiRequest } from '../frontEndApiClient/requests'
import { FIVE_MINUTES, queryClient } from '../queryClient'

export const operativesQuery = () => ({
  queryKey: ['operatives'],
  queryFn: () =>
    frontEndApiRequest({
      method: 'get',
      path: `/api/operatives`,
    }),
  staleTime: FIVE_MINUTES,
})

export const fetchOperativesRequest = () =>
  queryClient.fetchQuery(operativesQuery())

export const fetchOperativeAppointmentsRequest = (
  operativePayrollNumber: string,
  { date, timeout }: { date?: string; timeout?: number } = {}
) =>
  frontEndApiRequest({
    method: 'get',
    path:
      date !== undefined
        ? `/api/operatives/${operativePayrollNumber}/appointments?date=${date}`
        : `/api/operatives/${operativePayrollNumber}/appointments`,
    ...(timeout !== undefined && { timeout }),
  })
