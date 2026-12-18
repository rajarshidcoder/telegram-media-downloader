import { useMutation, useQuery } from '@tanstack/react-query'

import { api, queryClient } from '@/lib/api'
import type { Chat } from '@/lib/types'

export function useChats() {
  return useQuery({ queryKey: ['chats'], queryFn: () => api<Chat[]>('/chats') })
}

/** All Telegram dialogs, for picking which chats go in the sidebar. */
export function useDialogs(enabled: boolean) {
  return useQuery({ queryKey: ['dialogs'], queryFn: () => api<Chat[]>('/telegram/dialogs'), enabled, staleTime: 60_000 })
}

export function useToggleChat() {
  return useMutation({
    mutationFn: ({ chat, selected }: { chat: Chat; selected: boolean }) =>
      selected ? api(`/chats/${chat.chat_id}`, { method: 'DELETE' }) : api('/chats', { method: 'POST', body: chat }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['chats'] }),
  })
}
