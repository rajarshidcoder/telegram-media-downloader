import { LogOut, Menu, Send, Settings } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet } from 'react-router'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { useLogout, useMe } from '@/features/auth/api'
import { ChatSidebar } from '@/features/chats/chat-sidebar'
import { DownloadsSheet } from '@/features/downloads/downloads-sheet'
import { JellyfinButton } from '@/features/layout/jellyfin-button'

export function AppShell() {
  const { data: me } = useMe()
  const logout = useLogout()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="grid h-svh grid-rows-[56px_1fr] md:grid-cols-[260px_1fr]">
      <header className="flex items-center justify-between gap-2 border-b px-3 md:col-span-2 md:px-4">
        <div className="flex min-w-0 items-center gap-1">
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open chats" onClick={() => setMenuOpen(true)}>
            <Menu />
          </Button>
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <Send className="size-5" /> TeleMedia
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-1 md:gap-2">
          <span className="mr-2 hidden max-w-40 truncate text-sm text-muted-foreground lg:inline">{me?.label}</span>
          <DownloadsSheet />
          <JellyfinButton />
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

      <ChatSidebar className="hidden border-r md:flex" />
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-0 pt-10">
          <SheetTitle className="sr-only">Chats</SheetTitle>
          <ChatSidebar className="h-full" onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="min-w-0 overflow-y-auto p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  )
}
