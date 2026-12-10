import { render } from '@testing-library/react'
import PrintJobTicketDetails from './PrintJobTicketDetails'
import { WorkOrder } from '../../models/workOrder'
import { WorkOrderAppointmentDetails } from '../../models/workOrderAppointmentDetails'

const tasksAndSors = [
  {
    code: 'code',
    description: 'description',
    quantity: 2,
    standardMinuteValue: 2,
  },
]

const property = {
  address: {
    addressLine: '14 Pitcairn House St Thomass Square',
    streetSuffix: 'Dwelling',
    postalCode: 'E9 6PT',
  },
  tmoName: 'tmoName',
}

const alerts = []

describe('PrintJobTicketDetails component', () => {
  it('Renders the PrintJobTicketDetails component', () => {
    const workOrderData = {
      reference: '100',
      raisedBy: 'raisedBy',
      callerName: 'callerName',
      callerNumber: 'callerNumber',
      tradeCode: 'PL',
      contractorReference: 'contractorReference',
      priority: 'priority',
      description: 'description',
    }

    const appointmentDetails = {
      appointment: {
        date: '2021-01-18T15:28:57.17811',
        description: 'Appointment Description',
        note: 'Some appointment note',
      },
      operatives: [{ name: 'operative 1' }, { name: 'operative 2' }],
      plannerComments: 'plannerComments',
    }

    const { asFragment } = render(
      <PrintJobTicketDetails
        workOrder={new WorkOrder(workOrderData)}
        appointmentDetails={new WorkOrderAppointmentDetails(appointmentDetails)}
        property={property}
        tasksAndSors={tasksAndSors}
        alerts={alerts}
        notes={[]}
      />
    )
    expect(asFragment()).toMatchSnapshot()
  })

  it('Renders the PrintJobTicketDetails component with null values', () => {
    const workOrderData = {
      reference: '100',
      raisedBy: 'raisedBy',
      callerName: 'callerName',
      callerNumber: 'callerNumber',
      tradeCode: 'PL',
      contractorReference: 'contractorReference',
      priority: 'priority',
      description: 'description',
    }

    const appointmentDetails = {
      operatives: [],
      appointment: null,
      plannerComments: 'plannerComments',
    }

    const { asFragment } = render(
      <PrintJobTicketDetails
        workOrder={new WorkOrder(workOrderData)}
        appointmentDetails={new WorkOrderAppointmentDetails(appointmentDetails)}
        property={property}
        tasksAndSors={tasksAndSors}
        alerts={alerts}
        notes={[]}
      />
    )
    expect(asFragment()).toMatchSnapshot()
  })

  it('lists each type of cautionary alert once', () => {
    const { getByText } = render(
      <PrintJobTicketDetails
        workOrder={new WorkOrder({ reference: '100' })}
        appointmentDetails={
          new WorkOrderAppointmentDetails({
            operatives: [],
            appointment: null,
          })
        }
        property={property}
        tasksAndSors={tasksAndSors}
        alerts={[{ type: 'DIS' }, { type: 'VA' }, { type: 'DIS' }]}
        notes={[]}
      />
    )

    expect(getByText('DIS, VA')).toBeInTheDocument()
  })

  describe('notes', () => {
    const renderNotes = (notes, props = {}) =>
      render(
        <PrintJobTicketDetails
          workOrder={
            new WorkOrder({
              reference: '100',
              closedDated: '2021-01-20T10:00:00',
              paymentType: 'Bonus',
            })
          }
          appointmentDetails={
            new WorkOrderAppointmentDetails({
              operatives: [{ name: 'operative 1', jobPercentage: 100 }],
              appointment: null,
            })
          }
          property={property}
          tasksAndSors={tasksAndSors}
          alerts={alerts}
          notes={notes}
          {...props}
        />
      )

    const completionNote = {
      note: 'All fixed',
      noteGeneratedOnFrontend: true,
      typeCode: '0',
      otherType: 'completed',
    }

    it('prints the full message for a completion note', () => {
      const { getByText } = renderNotes([completionNote])

      expect(
        getByText(
          /^Closed - Completed: 20 January 2021.*10:00 - All fixed - Assigned operatives operative 1: 100% - Bonus calculation$/
        )
      ).toBeInTheDocument()
    })

    it('prints a completion note as pending when the work order needs approval', () => {
      const { getByText } = renderNotes([completionNote], {
        requiresApprovalToComplete: true,
      })

      expect(
        getByText(
          /^Closed - Completion pending approval: 20 January 2021.*10:00 - All fixed - Assigned operatives operative 1: 100%$/
        )
      ).toBeInTheDocument()
    })

    it('shows the date and author of each note, when they are known', () => {
      const time = new Date('2021-02-08T15:05:00')

      const { container } = renderNotes([
        { note: 'Both', time, user: 'Random User' },
        { note: 'No author', time, user: null },
        { note: 'No date', time: null, user: 'Random User' },
      ])

      expect(
        Array.from(
          container.querySelectorAll('.note p:first-child'),
          (info) => info.textContent
        )
      ).toEqual([
        '8 Feb 2021, 15:05 by Random User',
        '8 Feb 2021, 15:05',
        '— by Random User',
      ])
    })
  })
})
