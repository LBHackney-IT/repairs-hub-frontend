// Used by our API routes to turn an upstream API's error body into the
// `message` of the ApiErrorMessage sent to the client

const nonEmptyString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null

// Pulls a readable message out of an error response body, whatever shape it
// arrives in: a plain string, `{ message }`, or ASP.NET ProblemDetails
// (`{ title, detail, errors: { field: [messages] } }`). HTML pages (e.g. from
// a gateway timeout) are ignored rather than shown to the user.
export const getErrorMessageFromResponseData = (
  data: unknown
): string | null => {
  if (data == null) return null

  if (typeof data === 'string') {
    const message = nonEmptyString(data)
    return message?.startsWith('<') ? null : message
  }

  if (typeof data !== 'object') return String(data)

  const body = data as Record<string, unknown>

  const message = getErrorMessageFromResponseData(body.message)
  if (message) return message

  if (body.errors && typeof body.errors === 'object') {
    const validationMessages = Object.values(body.errors)
      .flat()
      .map(nonEmptyString)
      .filter(Boolean)

    if (validationMessages.length > 0) return validationMessages.join(' ')
  }

  return (
    nonEmptyString(body.detail) ??
    nonEmptyString(body.title) ??
    nonEmptyString(body.error)
  )
}
