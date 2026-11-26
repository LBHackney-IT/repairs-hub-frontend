import { frontEndApiRequest } from '../../frontEndApiClient/requests'
import type { ContractorOption } from '../../../models/contractorOption'
import Contractor from '../../../models/contractor'
import { FIVE_MINUTES, queryClient } from '../../queryClient'

export const allContractorsQuery = () => ({
  queryKey: ['allContractors'],
  queryFn: () =>
    frontEndApiRequest<ContractorOption[]>({
      method: 'get',
      path: '/api/contractors?getAllContractors=true',
    }),
  staleTime: FIVE_MINUTES,
})

export const fetchContractorsRequest = (): Promise<ContractorOption[]> =>
  queryClient.fetchQuery(allContractorsQuery())

interface FetchContractorsWithContractsArguments {
  contractsExpiryFilterDate: Date
}

export const fetchContractorsWithContractsRequest = async ({
  contractsExpiryFilterDate,
}: FetchContractorsWithContractsArguments): Promise<Contractor[] | null> => {
  const params = {}
  if (contractsExpiryFilterDate !== null)
    params['contractsExpiryFilterDate'] = contractsExpiryFilterDate

  const contractors = await frontEndApiRequest({
    method: 'get',
    path: '/api/backoffice/contractors',
    params: params,
  })

  return contractors
}
