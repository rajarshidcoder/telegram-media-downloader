import { ImageOff } from 'lucide-react'

import { EmptyState } from '@/components/shared/empty-state'
import { MediaCard } from '@/components/shared/media-card'
import { Skeleton } from '@/components/ui/skeleton'
import type { MediaItem } from '@/lib/types'

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] sm:gap-4'

export function MediaGrid({
  items,
  loading,
  skeletons,
  emptyHint,
  onSelect,
}: {
  items: MediaItem[] | undefined
  loading: boolean
  skeletons: number
  emptyHint?: string
  onSelect: (item: MediaItem) => void
}) {
  if (loading) {
    return (
      <div className={GRID}>
        {Array.from({ length: skeletons }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
        ))}
      </div>
    )
  }
  if (!items?.length) {
    return (
      <EmptyState icon={ImageOff} title="No media found">
        {emptyHint}
      </EmptyState>
    )
  }
  return (
    <div className={GRID}>
      {items.map((item) => (
        <MediaCard key={item.message_id} item={item} onSelect={onSelect} />
      ))}
    </div>
  )
}
