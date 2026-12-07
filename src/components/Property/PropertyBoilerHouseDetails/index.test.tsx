import axios from 'axios'

import PropertyBoilerHouseDetails from '.'
import { render, screen, waitFor } from '@testing-library/react'
import { queryClient } from '@/utils/queryClient'

jest.mock('axios', () => jest.fn())

const mockAxios = (axios as unknown) as jest.Mock

describe('PropertyBoilerHouseDetails', () => {
  beforeEach(() => queryClient.clear())

  it('renders nothing while loading', () => {
    mockAxios.mockReturnValueOnce(new Promise(() => {}))

    const { container } = render(
      <PropertyBoilerHouseDetails boilerHouseId="1234" />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('shows an error message when request fails', async () => {
    mockAxios.mockImplementationOnce(() =>
      Promise.reject({
        response: {
          status: 404,
          data: {
            message: 'error message',
          },
        },
      })
    )

    const boilerHouseId = '1234'

    render(<PropertyBoilerHouseDetails boilerHouseId={boilerHouseId} />)

    await waitFor(async () => {
      expect(screen.getByTestId(/error-message/i)).toHaveTextContent(
        'Error loading boiler house details status 404 with message: error message'
      )
    })
  })

  it('shows boiler house details', async () => {
    const mockResponse = {
      propertyReference: '00023404',
      address: {
        shortAddress: '16 Pitcairn House St Thomass Square',
        postalCode: 'E9 6PT',
        addressLine: '16 Pitcairn House St Thomass Square',
        streetSuffix: null,
      },
      hierarchyType: {
        levelCode: null,
        subTypeCode: null,
        subTypeDescription: 'Dwelling',
      },
      tmoName: 'London Borough of Hackney',
      canRaiseRepair: false,
    }

    mockAxios.mockResolvedValue({
      data: mockResponse,
    })

    const boilerHouseId = '1234'

    render(<PropertyBoilerHouseDetails boilerHouseId={boilerHouseId} />)

    await waitFor(async () => {
      expect(screen.getByTestId('boiler-house-details-link')).toHaveTextContent(
        mockResponse.address.addressLine
      )
      expect(screen.getByTestId('boiler-house-details-link')).toHaveAttribute(
        'href',
        `/properties/${mockResponse.propertyReference}`
      )
    })
  })
})
