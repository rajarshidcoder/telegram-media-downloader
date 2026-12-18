import { Check, Plus, Search } from 'lucide-react'
import { useState } from 'react'

import { ChatIcon } from '@/components/shared/chat-icon'
import { ErrorAlert } from '@/components/shared/error-alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useChats, useDialogs, useToggleChat } from '@/features/chats/api'

/** Pick which Telegram chats appear in the sidebar (click again to remove). */
export function AddChatDialog() {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const dialogs = useDialogs(open)
  const { data: chats } = useChats()
  const toggle = useToggleChat()

  const selected = new Set(chats?.map((c) => c.chat_id))
  const visible = dialogs.data?.filter((d) => d.title.toLowerCase().includes(filter.toLowerCase()))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Add chats">
          <Plus />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Select chats</DialogTitle>
          <DialogDescription>Chats you select appear in the sidebar.</DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Filter chats" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-8" />
        </div>
        <ErrorAlert error={dialogs.error} />
        <ScrollArea className="h-80">
          <div className="grid gap-1 pr-3">
            {dialogs.isLoading && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9" />)}
            {visible?.map((chat) => {
              const isSelected = selected.has(chat.chat_id)
              return (
                <button
                  key={chat.chat_id}
                  type="button"
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ chat, selected: isSelected })}
                  className="flex h-9 items-center gap-2 rounded-lg px-2 text-left text-sm hover:bg-muted"
                >
                  <ChatIcon kind={chat.kind} className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex-1 truncate">{chat.title}</span>
                  {isSelected && <Check className="size-4" />}
                </button>
              )
            })}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
