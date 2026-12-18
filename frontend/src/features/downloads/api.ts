import { useMutation, useQuery } from '@tanstack/react-query'

import { api, queryClient } from '@/lib/api'
import type { Download } from '@/lib/types'

export const isActive = (d: Download) => d.status === 'queued' || d.status === 'downloading'

export function useDownloads() {
  return useQuery({
    queryKey: ['downloads'],
    queryFn: () => api<Download[]>('/downloads'),
    refetchInterval: (query) => (query.state.data?.some(isActive) ? 2000 : false), // poll only while something runs
  })
}

const refresh = () => queryClient.invalidateQueries({ queryKey: ['downloads'] })

export function useStartDownload() {
  return useMutation({
    mutationFn: (target: { chat_id: number; message_id: number }) =>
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
