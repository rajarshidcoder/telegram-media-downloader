import { Download } from 'lucide-react'
import { toast } from 'sonner'

import { MediaThumb } from '@/components/shared/media-thumb'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useStartDownload } from '@/features/downloads/api'
import { formatBytes, formatDate, formatDuration } from '@/lib/format'
import type { MediaItem } from '@/lib/types'

export function MediaDialog({ item, onClose }: { item: MediaItem | null; onClose: () => void }) {
  const start = useStartDownload()

  const download = (media: MediaItem) =>
    start.mutate(media, {
      onSuccess: (d) => {
        toast.success(d.status === 'done' ? 'Already downloaded' : 'Added to downloads', { description: d.file_name })
        onClose()
      },
      onError: (e) => toast.error('Download failed to start', { description: e.message }),
    })

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      {item && (
        <DialogContent className="sm:max-w-lg">
          <MediaThumb key={item.message_id} item={item} className="aspect-video rounded-lg" />
          <DialogHeader>
            <DialogTitle className="break-all">{item.name}</DialogTitle>
            <DialogDescription className="capitalize">
              {[item.kind, formatBytes(item.size), item.duration ? formatDuration(item.duration) : null, formatDate(item.date)]
                .filter(Boolean)
                .join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {item.caption && <p className="max-h-32 overflow-y-auto text-sm whitespace-pre-line text-muted-foreground">{item.caption}</p>}
          <DialogFooter>
            <Button onClick={() => download(item)} disabled={start.isPending}>
              <Download data-icon="inline-start" /> Download
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
