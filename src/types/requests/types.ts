export class APIResponseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'APIResponseError'

    Object.setPrototypeOf(this, APIResponseError.prototype)
  }
}

// The body our API routes always send back when a request fails. `message`
// is null when there is nothing more to say than the status
export type ApiErrorMessage = {
  status: number
  message: string | null
}

export type ApiResponseType<T> = {
  success: boolean
  response: T | null
  error: APIResponseError | null
}

export type NoteDataType = {
  relatedWorkOrderReference: {
    id: string
  }
  comments: string
  typeCode: string
  otherType: string
}
