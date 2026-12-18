import { Clapperboard } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useSettings } from '@/features/settings/api'
import { jellyfinUrl } from '@/lib/jellyfin'

export function JellyfinButton() {
  const { data: settings } = useSettings()
  const href = jellyfinUrl(settings?.jellyfin_public_url)
  if (!href) return null
  return (
    <Button variant="ghost" size="icon" asChild aria-label="Open Jellyfin" title="Open Jellyfin">
      <a href={href} target="_blank" rel="noreferrer">
        <Clapperboard />
      </a>
    </Button>
  )
}
