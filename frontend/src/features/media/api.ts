import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { api } from '@/lib/api'
import type { KindFilter, MediaPage } from '@/lib/types'

export function useMedia(chatId: number, params: { q: string; kind: KindFilter; offsetId: number; limit: number }) {
  const search = new URLSearchParams({ kind: params.kind, offset_id: String(params.offsetId), limit: String(params.limit) })
  if (params.q) search.set('q', params.q)
  return useQuery({
    queryKey: ['media', chatId, params],
    queryFn: () => api<MediaPage>(`/telegram/chats/${chatId}/media?${search}`),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
