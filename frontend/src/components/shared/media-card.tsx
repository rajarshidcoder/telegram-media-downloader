import { MediaThumb } from '@/components/shared/media-thumb'
import { Badge } from '@/components/ui/badge'
import { formatBytes, formatDuration } from '@/lib/format'
import type { MediaItem } from '@/lib/types'

export function MediaCard({ item, onSelect }: { item: MediaItem; onSelect: (item: MediaItem) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group overflow-hidden rounded-xl bg-card text-left ring-1 ring-foreground/10 transition hover:ring-foreground/30"
    >
      <div className="relative">
        <MediaThumb item={item} className="aspect-video" />
        {item.duration ? (
          <Badge variant="secondary" className="absolute right-2 bottom-2">
            {formatDuration(item.duration)}
          </Badge>
        ) : null}
      </div>
      <div className="grid gap-1 p-3">
        <p className="truncate text-sm font-medium" title={item.name}>
          {item.name}
        </p>
        <p className="text-xs text-muted-foreground capitalize">
          {item.kind} · {formatBytes(item.size)}
        </p>
      </div>
    </button>
  )
}
