import { fireEvent, render, screen, within } from '@testing-library/react'
import { useRouter } from 'next/router'
import UserContext from '../UserContext'
import WorkOrderView from './WorkOrderView'
import { agent } from 'factories/agent'
import { frontEndApiRequest } from '@/utils/frontEndApiClient/requests'
import workOrder from '../../../cypress/fixtures/workOrders/workOrder.json'
import notes from '../../../cypress/fixtures/workOrders/notes.json'
import tasks from '../../../cypress/fixtures/workOrders/task.json'
import property from '../../../cypress/fixtures/properties/property.json'
import appointment from '../../../cypress/fixtures/workOrderAppointments/noAppointment.json'

jest.mock('@/utils/frontEndApiClient/requests')

const responses: Record<string, unknown> = {
  '/api/workOrders/10000012': workOrder,
  '/api/workOrders/10000012/notes': notes,
  '/api/workOrders/10000012/tasks': tasks,
  '/api/workOrders/appointments/10000012': appointment,
  '/api/properties/00012345': property,
  '/api/properties/00012345/alerts': { alerts: [] },
  '/api/simple-feature-toggle': {},
}

const renderView = (query: Record<string, string> = {}) => {
  ;(useRouter as jest.Mock).mockReturnValue({
    pathname: '/work-orders/[id]',
    query,
    replace: jest.fn(),
  })

  return render(
    <UserContext.Provider value={{ user: agent }}>
      <WorkOrderView workOrderReference="10000012" />
    </UserContext.Provider>
  )
}

// jsdom doesn't apply print styles, so "printed" means that nothing around the
// element hides it from print
const isPrinted = (element: Element) =>
  !element.closest('[class~="govuk-!-display-none-print"]')

const findNote = () => screen.findByText('A note about the repair')

// The job ticket lists the SOR codes too, so look for them inside the tab
const findTaskInTab = async () => {
  // The ticket and the tab both have the code once everything has loaded
  await screen.findAllByText('DES5R005')

  return within(document.getElementById('tasks-and-sors-tab')).findByText(
    'DES5R005'
  )
}

const jobTicket = () =>
  screen.findByRole('heading', { name: 'Job Ticket' }, { timeout: 3000 })

describe('Printing a work order', () => {
  beforeEach(() => {
    ;(frontEndApiRequest as jest.Mock).mockImplementation(
      async ({ path }) => responses[path]
    )
  })

  it('prints the default tab when the URL does not name one', async () => {
    renderView()

    expect(isPrinted(await findTaskInTab())).toBe(true)
  })

  it('prints the tab named in the URL', async () => {
    renderView({ currentTab: 'notes-tab' })

    expect(isPrinted(await findNote())).toBe(true)
  })

  it('prints the tab the user has switched to, and not the previous one', async () => {
    renderView()
    await findTaskInTab()

    fireEvent.click(screen.getByRole('button', { name: 'Notes' }))

    expect(isPrinted(await findNote())).toBe(true)
    expect(
      document.getElementById('tasks-and-sors-tab')
    ).not.toBeInTheDocument()
  })

  it('prints the job ticket along with the open tab', async () => {
    renderView({ currentTab: 'notes-tab' })

    expect(isPrinted(await jobTicket())).toBe(true)
    expect(isPrinted(await findNote())).toBe(true)
  })

  it('does not print the page heading or the work order details', async () => {
    renderView()

    const heading = await screen.findByRole('heading', {
      name: 'Work order: 10000012',
    })
    // The description is on the job ticket as well as in the details
    const [details] = await screen.findAllByText(
      'This is an urgent repair description',
      {
        selector: 'p.lbh-body-m',
      }
    )

    expect(isPrinted(heading)).toBe(false)
    expect(isPrinted(details)).toBe(false)
  })
})
