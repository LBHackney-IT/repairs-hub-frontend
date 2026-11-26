import { frontEndApiRequest } from '../../frontEndApiClient/requests'
import type { Trade } from '../../../models/trade'
import { FOUR_HOURS, queryClient } from '../../queryClient'

// Trades rarely change, so keep them for the whole session. cacheTime has to
// match staleTime, as entries nothing is subscribed to are dropped after it
export const allTradesQuery = () => ({
  queryKey: ['allTrades'],
  queryFn: () =>
    frontEndApiRequest<Trade[]>({
      method: 'get',
      path: '/api/schedule-of-rates/trades?getAllTrades=true',
    }),
  staleTime: FOUR_HOURS,
  cacheTime: FOUR_HOURS,
})

export const fetchTradesRequest = (): Promise<Trade[]> =>
  queryClient.fetchQuery(allTradesQuery())
