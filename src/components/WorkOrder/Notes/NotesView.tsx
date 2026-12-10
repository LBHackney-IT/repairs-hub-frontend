import { useState, useEffect } from 'react'
import SpinnerWithLabel from '../../SpinnerWithLabel'
import ErrorMessage from '../../Errors/ErrorMessage'
import NotesForm from './NotesForm'
import NotesTimeline from './NotesTimeline'
import { sortObjectsByDateKey } from '@/utils/date'
import { TabName } from '../../Tabs/tabNames'
import { WorkOrder } from '@/root/src/models/workOrder'
import { formatRequestErrorMessage } from '@/root/src/utils/errorHandling/formatErrorMessage'
import { WorkOrderAppointmentDetails } from '@/root/src/models/workOrderAppointmentDetails'
import { postJobStatusUpdateRequest } from '@/requests/jobStatusUpdate'
import { fetchWorkOrderNotesRequest } from '@/requests/workOrders'
import { useSimpleFeatureToggles } from '@/root/src/hooks/useSimpleFeatureToggle'

interface Props {
  workOrderReference: string
  tabName: string
  workOrder: WorkOrder
  appointmentDetails: WorkOrderAppointmentDetails
  appointmentDetailsError: string | null
  loadingAppointmentDetails: boolean

  setActiveTab: (tabName: TabName) => void
  onNoteAdded?: () => void
}

const NotesView = (props: Props) => {
  const {
    workOrderReference,
    tabName,
    workOrder,
    setActiveTab,
    appointmentDetails,
    appointmentDetailsError,
    loadingAppointmentDetails,
    onNoteAdded,
  } = props

  const [featureToggles, loadingFeatureToggles] = useSimpleFeatureToggles()

  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [displayForm, setDisplayForm] = useState(false)

  const onFormSubmit = async (formData) => {
    setLoading(true)
    try {
      await postJobStatusUpdateRequest(formData)
      setDisplayForm(false)
      getNotesView(workOrderReference)
      // The print ticket holds its own copy of the notes
      onNoteAdded?.()
    } catch (e) {
      console.error(e)
      setError(formatRequestErrorMessage(e))
    }

    setLoading(false)
  }

  const showForm = (e) => {
    e.preventDefault()

    setDisplayForm(true)
  }

  const getNotesView = async (workOrderReference) => {
    setError(null)

    try {
      const notes = await fetchWorkOrderNotesRequest(workOrderReference)

      setNotes(sortObjectsByDateKey(notes, ['time'], 'time'))
    } catch (e) {
      setNotes(null)
      console.error('An error has occured:', e.response)
      setError(formatRequestErrorMessage(e))
    }

    setLoading(false)
  }

  useEffect(() => {
    setLoading(true)

    getNotesView(workOrderReference)
  }, [])

  // The tab can be mounted before the work order and appointment details
  // have loaded, and the timeline needs both
  if (
    loading ||
    loadingAppointmentDetails ||
    loadingFeatureToggles ||
    !workOrder
  )
    return (
      <>
        <h2 className="lbh-heading-h2">{tabName}</h2>
        <div className="govuk-!-margin-top-6">
          <SpinnerWithLabel label="Fetching notes…" />
        </div>
      </>
    )

  const requiresApprovalToComplete =
    !!featureToggles?.enableCompletionApprovalStep &&
    !!workOrder.requiresApprovalToComplete()

  return (
    <>
      <NotesForm
        onFormSubmit={onFormSubmit}
        tabName={tabName}
        workOrderReference={workOrderReference}
        displayForm={displayForm}
        showForm={showForm}
      />
      {notes && (
        <NotesTimeline
          notes={notes}
          workOrder={workOrder}
          requiresApprovalToComplete={requiresApprovalToComplete}
          appointmentDetails={appointmentDetails}
          appointmentDetailsError={appointmentDetailsError}
          setActiveTab={setActiveTab}
        />
      )}
      {error && <ErrorMessage label={error} />}
    </>
  )
}

export default NotesView
