import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'

import { api, queryClient } from '@/lib/api'
import type { Download } from '@/lib/types'

const ACTIVE = ['downloads', 'active']
const HISTORY = ['downloads', 'history']

export const isActive = (d: Download) => d.status === 'queued' || d.status === 'downloading'

/** In-progress downloads. Kept live by useDownloadEvents, so it is never polled. */
export function useActiveDownloads() {
  return useQuery({ queryKey: ACTIVE, queryFn: () => api<Download[]>('/downloads?scope=active'), staleTime: Infinity })
}

/** Finished / failed / cancelled. Fetched only when the History tab is shown. */
export function useDownloadHistory() {
  return useQuery({ queryKey: HISTORY, queryFn: () => api<Download[]>('/downloads?scope=history') })
}

/** One server-sent-events connection: the server pushes the active list only when it changes. */
export function useDownloadEvents() {
  useEffect(() => {
    const source = new EventSource('/api/downloads/events')
    source.onmessage = (e) => {
      const next: Download[] = JSON.parse(e.data)
      const prev = queryClient.getQueryData<Download[]>(ACTIVE) ?? []
      queryClient.setQueryData(ACTIVE, next)
      if (prev.some((d) => !next.some((n) => n.id === d.id))) {
        queryClient.invalidateQueries({ queryKey: HISTORY }) // something finished
      }
    }
    source.onerror = () => {
      if (source.readyState === EventSource.CLOSED) queryClient.invalidateQueries({ queryKey: ['me'] }) // e.g. logged out
    }
    return () => source.close()
  }, [])
}

const refresh = () => queryClient.invalidateQueries({ queryKey: ['downloads'] })

export function useStartDownload() {
  return useMutation({
    mutationFn: (target: { chat_id: number; message_id: number; file_name?: string }) =>
      api<Download>('/downloads', { method: 'POST', body: target }),
    onSuccess: refresh,
  })
}

export function useCancelDownload() {
  return useMutation({
    mutationFn: (id: number) => api<Download>(`/downloads/${id}/cancel`, { method: 'POST' }),
    onSuccess: refresh,
  })
}
