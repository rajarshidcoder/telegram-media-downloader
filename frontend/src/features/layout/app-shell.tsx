import { LogOut, Send, Settings } from 'lucide-react'
import { Link, Outlet } from 'react-router'

import { Button } from '@/components/ui/button'
import { useLogout, useMe } from '@/features/auth/api'
import { ChatSidebar } from '@/features/chats/chat-sidebar'
import { DownloadsSheet } from '@/features/downloads/downloads-sheet'

export function AppShell() {
  const { data: me } = useMe()
  const logout = useLogout()

  return (
    <div className="grid h-svh grid-cols-[260px_1fr] grid-rows-[56px_1fr]">
      <header className="col-span-2 flex items-center justify-between border-b px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Send className="size-5" /> TeleMedia
        </Link>
        <div className="flex items-center gap-2">
          <span className="mr-2 text-sm text-muted-foreground">{me?.label}</span>
          <DownloadsSheet />
          <Button variant="ghost" size="icon" asChild aria-label="Settings">
            <Link to="/settings">
              <Settings />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => logout.mutate()} aria-label="Log out">
            <LogOut />
          </Button>
        </div>
      </header>
      <ChatSidebar />
      <main className="overflow-y-auto p-6">
        <Outlet />
      </main>
    </div>
  )
}
