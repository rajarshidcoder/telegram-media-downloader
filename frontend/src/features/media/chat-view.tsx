import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'

import { ErrorAlert } from '@/components/shared/error-alert'
import { MediaGrid } from '@/components/shared/media-grid'
import { PageHeader } from '@/components/shared/page-header'
import { Pager } from '@/components/shared/pager'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useChats } from '@/features/chats/api'
import { useMedia } from '@/features/media/api'
import { MediaDialog } from '@/features/media/media-dialog'
import type { KindFilter, MediaItem } from '@/lib/types'

const RECENT = 5
const PAGE_SIZE = 20
const KINDS: KindFilter[] = ['all', 'video', 'photo', 'document', 'audio']

/** Route wrapper: remounting per chat resets search and paging state. */
export function ChatRoute() {
  const { chatId } = useParams()
  return <ChatView key={chatId} chatId={Number(chatId)} />
}

function ChatView({ chatId }: { chatId: number }) {
  const chat = useChats().data?.find((c) => c.chat_id === chatId)
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<KindFilter>('all')
  const [cursors, setCursors] = useState([0]) // offset_id of each visited page
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<MediaItem | null>(null)

  const searching = query !== ''
  const media = useMedia(chatId, {
    q: query,
    kind,
    offsetId: searching ? cursors[page] : 0,
    limit: searching ? PAGE_SIZE : RECENT,
  })

  const hasNext = searching && media.data?.next_offset_id != null

  const resetPaging = () => {
    setCursors([0])
    setPage(0)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setQuery(input.trim())
    resetPaging()
  }
  const next = () => {
    const offset = media.data?.next_offset_id
    if (offset == null) return
    setCursors((c) => [...c.slice(0, page + 1), offset])
    setPage((p) => p + 1)
  }

  return (
    <div className="grid gap-6">
      <PageHeader title={chat?.title ?? 'Chat'} description={searching ? `Results for “${query}”` : 'Recent media'} />

      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <div className="relative w-full sm:w-auto sm:min-w-60 sm:flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search file names and captions, e.g. doom"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select
          value={kind}
          onValueChange={(v) => {
            setKind(v as KindFilter)
            resetPaging()
          }}
        >
          <SelectTrigger className="flex-1 capitalize sm:w-36 sm:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KINDS.map((k) => (
              <SelectItem key={k} value={k} className="capitalize">
                {k}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit">Search</Button>
        {searching && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setInput('')
              setQuery('')
              resetPaging()
            }}
          >
            Clear
          </Button>
        )}
      </form>

      <ErrorAlert error={media.error} />
      <MediaGrid
        items={media.data?.items}
        loading={media.isLoading || (media.isPlaceholderData && media.isFetching)}
        skeletons={searching ? 8 : RECENT}
        emptyHint={hasNext ? 'Nothing in this batch of messages. Use Next to search older ones.' : undefined}
        onSelect={setSelected}
      />
      {searching && (hasNext || page > 0) && (
        <Pager page={page} hasNext={hasNext} onPrev={() => setPage((p) => p - 1)} onNext={next} />
      )}

      <MediaDialog item={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
