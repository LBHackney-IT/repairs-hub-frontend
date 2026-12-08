import { useEffect, useState } from 'react'
import { fetchBoilerHouseRequest } from '@/requests/property'
import { formatRequestErrorMessage } from '@/utils/errorHandling/formatErrorMessage'

type BoilerHouse = {
  propertyReference: string
  addressLine1: string
}

export const usePropertyBoilerHouse = (boilerHouseId: string) => {
  const [loading, setLoading] = useState(true)
  const [boilerHouse, setBoilerHouse] = useState<BoilerHouse | null>(null)
  const [boilerHouseError, setBoilerHouseError] = useState<string>()

  useEffect(() => {
    fetchBoilerHouseRequest(boilerHouseId)
      .then((res) => {
        setBoilerHouse({
          propertyReference: res.propertyReference,
          addressLine1: res.address.addressLine,
        })
      })
      .catch((error) => {
        console.error(error)

        setBoilerHouseError(
          formatRequestErrorMessage(error, 'loading boiler house details')
        )
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  return { loading, boilerHouse, boilerHouseError }
}
