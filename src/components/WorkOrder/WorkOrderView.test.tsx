import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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

const findJobTicket = async () => {
  await screen.findByRole('heading', { name: 'Job Ticket' })

  return within(document.querySelector<HTMLElement>('.print-work-order'))
}

// The tab shows the same text as the job ticket, so look inside the tab
const findInTab = (tabId: string, text: string) =>
  waitFor(() => within(document.getElementById(tabId)).getByText(text))

const NOTES_PATH = '/api/workOrders/10000012/notes'

const apiRequest = frontEndApiRequest as jest.Mock

// Routes the mocked API by path, with the option to control the notes requests
const mockApi = ({
  getNotes = () => notes,
}: { getNotes?: () => unknown } = {}) => {
  apiRequest.mockImplementation(async ({ path }) =>
    // The page sorts the notes in place, so each request gets its own copy
    path === NOTES_PATH ? copyOf(await getNotes()) : responses[path]
  )
}

const copyOf = (value: unknown) => JSON.parse(JSON.stringify(value))

// Print is not the menu's default action, so it has to be picked first
const clickPrint = async () => {
  fireEvent.click(
    await screen.findByRole('radio', { name: 'Print', hidden: true })
  )
  fireEvent.click(screen.getByRole('link', { name: 'Print' }))
}

// Lets the mocked requests that are able to resolve do so
const settleRequests = () =>
  act(
    () => new Promise<void>((resolve) => setTimeout(resolve, 0))
  )

describe('Printing a work order', () => {
  let print: jest.SpyInstance

  beforeEach(() => {
    localStorage.clear()
    apiRequest.mockReset()
    mockApi()
    print = jest.spyOn(window, 'print').mockImplementation(() => {})
  })

  afterEach(() => print.mockRestore())

  it('prints the job ticket with the work order notes', async () => {
    renderView()

    const jobTicket = await findJobTicket()

    expect(isPrinted(jobTicket.getByText('A note about the repair'))).toBe(true)
    expect(
      isPrinted(jobTicket.getByText('A more recent note about this repair'))
    ).toBe(true)
  })

  it('lists the notes on the job ticket newest first', async () => {
    renderView()
    await findJobTicket()

    const printedNotes = Array.from(
      document.querySelectorAll('.print-work-order .note'),
      (note) => note.textContent
    )

    expect(printedNotes).toEqual([
      expect.stringContaining('A more recent note about this repair'),
      expect.stringContaining('A note about the repair'),
    ])
  })

  it('adds a note published on the Notes tab to the job ticket', async () => {
    let currentNotes: unknown[] = notes
    mockApi({ getNotes: () => currentNotes })

    renderView({ currentTab: 'notes-tab' })

    fireEvent.click(await screen.findByRole('link', { name: 'Add a new note' }))
    fireEvent.input(screen.getByRole('textbox'), {
      target: { value: 'The part has arrived' },
    })

    currentNotes = [
      ...notes,
      {
        note: 'The part has arrived',
        time: '2021-02-09T09:00:00',
        user: 'An Agent',
        userEmail: 'an.agent@hackney.gov.uk',
      },
    ]
    fireEvent.click(screen.getByRole('button', { name: 'Publish note' }))

    await waitFor(() =>
      expect(document.querySelector('.print-work-order').textContent).toContain(
        'The part has arrived'
      )
    )
  })

  it('prints when Print is clicked once everything has loaded', async () => {
    renderView()
    await findJobTicket()

    await clickPrint()

    expect(print).toHaveBeenCalledTimes(1)
  })

  it('does not print until the notes have loaded', async () => {
    let finishLoadingNotes: () => void
    const pendingNotes = new Promise((resolve) => {
      finishLoadingNotes = () => resolve(notes)
    })
    mockApi({ getNotes: () => pendingNotes })

    renderView()
    await settleRequests()
    await clickPrint()

    expect(print).not.toHaveBeenCalled()

    await act(async () => finishLoadingNotes())
    await findJobTicket()
    await clickPrint()

    expect(print).toHaveBeenCalledTimes(1)
  })

  it('does not print if the notes fail to load', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    mockApi({
      getNotes: () => {
        throw { response: { status: 500 } }
      },
    })

    renderView()
    await settleRequests()
    await clickPrint()

    expect(print).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('heading', { name: 'Job Ticket' })
    ).not.toBeInTheDocument()
  })

  it('does not print the default tab', async () => {
    renderView()

    const task = await findInTab('tasks-and-sors-tab', 'DES5R005')

    expect(isPrinted(task)).toBe(false)
  })

  it('does not print the tab the user has switched to', async () => {
    renderView()
    await findInTab('tasks-and-sors-tab', 'DES5R005')

    fireEvent.click(await screen.findByRole('button', { name: 'Notes' }))
    const note = await findInTab('notes-tab', 'A note about the repair')

    expect(isPrinted(note)).toBe(false)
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
