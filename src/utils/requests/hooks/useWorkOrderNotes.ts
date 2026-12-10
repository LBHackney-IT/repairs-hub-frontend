import { useEffect, useState } from 'react'
import { getWorkOrderNotesRequest } from '@/requests/workOrders'
import { Note } from '@/components/WorkOrder/Notes/types'
import { sortObjectsByDateKey } from '@/utils/date'

export const useWorkOrderNotes = (workOrderReference: string) => {
  const [notes, setNotes] = useState<Note[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const fetchNotes = async () => {
    setError(null)
    setIsLoading(true)

    const response = await getWorkOrderNotesRequest(workOrderReference)

    if (response.success) {
      setNotes(
        sortObjectsByDateKey(response.response, ['time'], 'time') as Note[]
      )
    } else {
      setError(response.error.message)
    }

    setIsLoading(false)
  }

  useEffect(() => {
    fetchNotes()
  }, [])

  return { notes, error, isLoading, refetch: fetchNotes }
}
