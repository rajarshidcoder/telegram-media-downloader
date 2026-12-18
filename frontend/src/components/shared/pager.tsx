import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'

export function Pager({ page, hasNext, onPrev, onNext }: { page: number; hasNext: boolean; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" onClick={onPrev} disabled={page === 0}>
        <ChevronLeft data-icon="inline-start" /> Previous
      </Button>
      <span className="px-2 text-sm text-muted-foreground">Page {page + 1}</span>
      <Button variant="outline" size="sm" onClick={onNext} disabled={!hasNext}>
        Next <ChevronRight data-icon="inline-end" />
      </Button>
    </div>
  )
}
