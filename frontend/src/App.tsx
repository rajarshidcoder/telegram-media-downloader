import { Loader2, MessagesSquare } from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'

import { EmptyState } from '@/components/shared/empty-state'
import { useMe } from '@/features/auth/api'
import { LoginPage } from '@/features/auth/login-page'
import { AppShell } from '@/features/layout/app-shell'
import { ChatRoute } from '@/features/media/chat-view'
import { SettingsPage } from '@/features/settings/settings-page'

export function App() {
  const { data: me, isLoading } = useMe()

  if (isLoading) {
    return (
      <div className="flex h-svh items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!me) return <LoginPage />

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<EmptyState icon={MessagesSquare} title="Pick a chat">Select a chat from the sidebar, or add one with +.</EmptyState>} />
          <Route path="chats/:chatId" element={<ChatRoute />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
