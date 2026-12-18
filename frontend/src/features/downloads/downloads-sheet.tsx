import { Download as DownloadIcon, Inbox, RotateCw, X } from 'lucide-react'

import { EmptyState } from '@/components/shared/empty-state'
import { KindIcon } from '@/components/shared/kind-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  isActive,
  useActiveDownloads,
  useCancelDownload,
  useDownloadEvents,
  useDownloadHistory,
  useStartDownload,
} from '@/features/downloads/api'
import { formatBytes, formatDate } from '@/lib/format'
import type { Download } from '@/lib/types'

const STATUS_VARIANT = {
  queued: 'outline',
  downloading: 'secondary',
  done: 'default',
  failed: 'destructive',
  cancelled: 'outline',
} as const

export function DownloadsSheet() {
  useDownloadEvents()
  const { data: active = [] } = useActiveDownloads()

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative" aria-label="Downloads">
          <DownloadIcon data-icon="inline-start" /> <span className="hidden sm:inline">Downloads</span>
          {active.length > 0 && <Badge className="h-5 min-w-5 px-1 sm:ml-1">{active.length}</Badge>}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Downloads</SheetTitle>
          <SheetDescription>Files are saved on the server and appear in Jellyfin.</SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="active" className="min-h-0 flex-1 px-4 pb-4">
          <TabsList className="w-full">
            <TabsTrigger value="active">In progress ({active.length})</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="min-h-0 flex-1">
            <DownloadList items={active} empty="Nothing downloading" />
          </TabsContent>
          <TabsContent value="history" className="min-h-0 flex-1">
            <HistoryList />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}

/** Mounted only while its tab is open, so history is fetched on demand. */
function HistoryList() {
  const { data = [] } = useDownloadHistory()
  return <DownloadList items={data} empty="No past downloads" />
}

function DownloadList({ items, empty }: { items: Download[]; empty: string }) {
  if (!items.length) return <EmptyState icon={Inbox} title={empty} />
  return (
    <ScrollArea className="h-full">
      <ul className="grid gap-2">
        {items.map((d) => (
          <DownloadRow key={d.id} download={d} />
        ))}
      </ul>
    </ScrollArea>
  )
}

function DownloadRow({ download: d }: { download: Download }) {
  const cancel = useCancelDownload()
  const retry = useStartDownload()
  const percent = d.size ? Math.min(100, Math.round((d.downloaded_bytes / d.size) * 100)) : 0

  return (
    <li className="grid gap-3 rounded-lg border p-3">
      <div className="flex min-w-0 items-start gap-3">
        <KindIcon kind={d.kind} className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="truncate text-sm font-medium" title={d.file_name}>
            {d.file_name}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {d.chat_title} · {formatBytes(d.size)} · {formatDate(d.finished_at ?? d.created_at)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Badge variant={STATUS_VARIANT[d.status]} className="capitalize">
            {d.status}
          </Badge>
          {isActive(d) ? (
            <Button variant="ghost" size="icon-xs" aria-label="Cancel" onClick={() => cancel.mutate(d.id)}>
              <X />
            </Button>
          ) : d.status !== 'done' ? (
            <Button variant="ghost" size="icon-xs" aria-label="Retry" onClick={() => retry.mutate(d)}>
              <RotateCw />
            </Button>
          ) : null}
        </div>
      </div>
      {d.status === 'downloading' && (
        <div className="grid gap-1.5">
          <Progress value={percent} className="h-1.5" />
          <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
            <span>
              {formatBytes(d.downloaded_bytes)} of {formatBytes(d.size)}
            </span>
            <span>{percent}%</span>
          </div>
        </div>
      )}
      {d.status === 'done' && d.path && (
        <p className="truncate text-xs text-muted-foreground" title={d.path}>
          {d.path}
        </p>
      )}
      {d.error && (
        <p className={isActive(d) ? 'text-xs text-amber-400' : 'text-xs text-destructive'}>{d.error}</p>
      )}
    </li>
  )
}
