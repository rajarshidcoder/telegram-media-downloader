import { useState } from 'react'
import { cn } from 'cn'

import { KindIcon } from '@/components/shared/kind-icon'
import { thumbUrl } from '@/lib/api'
import type { MediaItem } from '@/lib/types'

/** Telegram preview image, or the media-type icon when there is none. */
export function MediaThumb({ item, className }: { item: MediaItem; className?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={cn('flex items-center justify-center overflow-hidden bg-muted', className)}>
      {failed ? (
        <KindIcon kind={item.kind} className="size-8 text-muted-foreground" />
      ) : (
        <img
          src={thumbUrl(item.chat_id, item.message_id)}
          alt={item.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      )}
    </div>
  )
}
