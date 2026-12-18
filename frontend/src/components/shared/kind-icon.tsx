import { FileText, Film, Image, Music, type LucideProps } from 'lucide-react'

import type { MediaKind } from '@/lib/types'

const ICONS = { video: Film, photo: Image, document: FileText, audio: Music }

export function KindIcon({ kind, ...props }: { kind: MediaKind } & LucideProps) {
  const Icon = ICONS[kind]
  return <Icon {...props} />
}
