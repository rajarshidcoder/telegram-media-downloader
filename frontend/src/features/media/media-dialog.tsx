import { Download } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Field } from '@/components/shared/field'
import { MediaThumb } from '@/components/shared/media-thumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useStartDownload } from '@/features/downloads/api'
import { formatBytes, formatDate, formatDuration } from '@/lib/format'
import type { MediaItem } from '@/lib/types'

export function MediaDialog({ item, onClose }: { item: MediaItem | null; onClose: () => void }) {
  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
      {item && <MediaDialogContent key={`${item.chat_id}:${item.message_id}`} item={item} onClose={onClose} />}
    </Dialog>
  )
}

function MediaDialogContent({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  const [name, setName] = useState(item.name)
  const start = useStartDownload()
  const captionLine = item.caption.trim().split('\n')[0]?.trim() ?? ''

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const renamed = name.trim() && name.trim() !== item.name ? name.trim() : undefined
    start.mutate(
      { chat_id: item.chat_id, message_id: item.message_id, file_name: renamed },
      {
        onSuccess: (d) => {
          toast.success(d.status === 'done' ? 'Already downloaded' : 'Added to downloads', { description: d.file_name })
          onClose()
        },
        onError: (err) => toast.error('Download failed to start', { description: err.message }),
      },
    )
  }

  return (
    <DialogContent className="gap-5 sm:max-w-lg">
      <MediaThumb item={item} className="-mx-4 -mt-4 aspect-video rounded-t-xl" />

      <DialogHeader className="gap-3 pr-6">
        <DialogTitle className="text-base leading-snug break-words">{item.name}</DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="capitalize">{item.kind}</Badge>
            <Badge variant="outline">{formatBytes(item.size)}</Badge>
            {item.duration ? <Badge variant="outline">{formatDuration(item.duration)}</Badge> : null}
            <Badge variant="outline">{formatDate(item.date)}</Badge>
          </div>
        </DialogDescription>
      </DialogHeader>

      {item.caption && (
        <p className="max-h-24 overflow-y-auto rounded-lg bg-muted/50 p-3 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
          {item.caption}
        </p>
      )}

      <form id="download-form" onSubmit={submit}>
        <Field
          id="save-as"
          label="Save as"
          hint={
            captionLine && captionLine !== name ? (
              <button type="button" className="underline underline-offset-4 hover:text-foreground" onClick={() => setName(captionLine)}>
                Use caption as name
              </button>
            ) : (
              'The original extension is kept.'
            )
          }
        >
          <Input id="save-as" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} />
        </Field>
      </form>

      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button type="submit" form="download-form" disabled={!name.trim() || start.isPending}>
          <Download data-icon="inline-start" /> Download
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
