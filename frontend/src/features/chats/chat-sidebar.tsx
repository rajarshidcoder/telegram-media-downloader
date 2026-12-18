import { X } from 'lucide-react'
import { NavLink } from 'react-router'
import { cn } from 'cn'

import { ChatIcon } from '@/components/shared/chat-icon'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useChats, useToggleChat } from '@/features/chats/api'
import { AddChatDialog } from '@/features/chats/add-chat-dialog'
import type { Chat } from '@/lib/types'

/** Chat list. onNavigate lets the mobile drawer close after a chat is picked. */
export function ChatSidebar({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const { data: chats, isLoading } = useChats()
  const toggle = useToggleChat()

  return (
    <aside className={cn('flex min-h-0 flex-col', className)}>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Chats</span>
        <AddChatDialog />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <nav className="grid gap-1 px-2 pb-4">
          {isLoading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-9" />)}
          {chats?.length === 0 && <p className="px-2 text-sm text-muted-foreground">Use + to add Telegram chats.</p>}
          {chats?.map((chat) => (
            <ChatLink
              key={chat.chat_id}
              chat={chat}
              onNavigate={onNavigate}
              onRemove={() => toggle.mutate({ chat, selected: true })}
            />
          ))}
        </nav>
      </ScrollArea>
    </aside>
  )
}

function ChatLink({ chat, onNavigate, onRemove }: { chat: Chat; onNavigate?: () => void; onRemove: () => void }) {
  return (
    <NavLink
      to={`/chats/${chat.chat_id}`}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group flex h-9 items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted',
          isActive && 'bg-muted font-medium',
        )
      }
    >
      <ChatIcon kind={chat.kind} className="size-4 shrink-0 text-muted-foreground" />
      <span className="flex-1 truncate">{chat.title}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        className="md:opacity-0 md:group-hover:opacity-100"
        aria-label={`Remove ${chat.title}`}
        onClick={(e) => {
          e.preventDefault()
          onRemove()
        }}
      >
        <X />
      </Button>
    </NavLink>
  )
}
