import { resendWorkOrderToBonusCalcRequest } from '@/requests/backOffice/resendToBonusCalc'
import { formatRequestErrorMessage } from '@/utils/errorHandling/formatErrorMessage'
import { FormEvent, useState } from 'react'
import { Button, TextInput } from '../../Form'
import SpinnerWithLabel from '../../SpinnerWithLabel'
import Layout from '../Layout'

const ResendToBonusCalc = () => {
  const [workOrderReference, setWorkOrderReference] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [successReference, setSuccessReference] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()

    if (loading) return

    const reference = workOrderReference.trim()
    setRequestError(null)
    setSuccessReference(null)

    if (!/^\d+$/.test(reference)) {
      setValidationError('Please enter a valid work order reference')
      return
    }

    setValidationError(null)
    setLoading(true)

    resendWorkOrderToBonusCalcRequest(reference)
      .then(() => {
        setSuccessReference(reference)
        setWorkOrderReference('')
      })
      .catch((err) => {
        console.error(err)
        setRequestError(
          err.response?.status === 404
            ? `Work order ${reference} not found`
            : formatRequestErrorMessage(err)
        )
      })
      .finally(() => {
        setLoading(false)
      })
  }

  return (
    <Layout title="Resend work order to Bonus Calc">
      <p className="lbh-body">
        Republishes the completion event for a work order so Bonus Calc picks it
        up again.
      </p>

      <form onSubmit={handleSubmit}>
        {/* @ts-expect-error Props validation */}
        <TextInput
          label="Work order reference"
          placeholder="eg. 10008088"
          value={workOrderReference}
          data-test="workOrderReference"
          onChange={(event) => setWorkOrderReference(event.target.value)}
          error={validationError && { message: validationError }}
          disabled={loading}
        />

        <Button
          data-test="submit-button"
          label="Resend to Bonus Calc"
          type="submit"
          disabled={loading}
        />
      </form>

      {loading && <SpinnerWithLabel label="Resending work order" />}

      {successReference && (
        <section
          className="lbh-page-announcement govuk-!-margin-top-3"
          data-test="success-message"
        >
          <h3 className="lbh-page-announcement__title">Resent to Bonus Calc</h3>
          <div className="lbh-page-announcement__content">
            Work order {successReference} has been resent.
          </div>
        </section>
      )}

      {requestError && (
        <section
          className="lbh-page-announcement lbh-page-announcement--warning govuk-!-margin-top-3"
          data-test="error-message"
        >
          <h3 className="lbh-page-announcement__title">
            Failed to resend work order
          </h3>
          <div className="lbh-page-announcement__content">{requestError}</div>
        </section>
      )}
    </Layout>
  )
}

export default ResendToBonusCalc
