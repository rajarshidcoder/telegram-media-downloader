import { Megaphone, User, Users, type LucideProps } from 'lucide-react'

import type { Chat } from '@/lib/types'

const ICONS = { user: User, group: Users, channel: Megaphone }

export function ChatIcon({ kind, ...props }: { kind: Chat['kind'] } & LucideProps) {
  const Icon = ICONS[kind]
  return <Icon {...props} />
}
