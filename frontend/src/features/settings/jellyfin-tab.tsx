import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Field } from '@/components/shared/field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSettings, useUpdateJellyfin } from '@/features/settings/api'
import { Section } from '@/features/settings/section'
import { jellyfinUrl } from '@/lib/jellyfin'

export function JellyfinTab() {
  const { data: settings } = useSettings()
  return settings ? <JellyfinForm current={settings.jellyfin_public_url ?? ''} /> : null
}

function JellyfinForm({ current }: { current: string }) {
  const [url, setUrl] = useState(current)
  const update = useUpdateJellyfin()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate(url.trim(), {
      onSuccess: () => toast.success('Jellyfin link saved'),
      onError: (err) => toast.error(err.message),
    })
  }

  return (
    <Section
      title="Jellyfin link"
      description="Where the Jellyfin button in the header goes. Opened via the server IP, it always uses that IP on port 8096; opened via a domain, it uses this URL."
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field
          id="jellyfin-url"
          label="Jellyfin URL"
          hint={`From this browser the button opens: ${jellyfinUrl(current) ?? 'nothing (no URL set)'}. Leave empty to use JELLYFIN_PUBLIC_URL from .env.`}
        >
          <Input
            id="jellyfin-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://jellyfin.example.com"
          />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={update.isPending}>
          Save
        </Button>
      </form>
    </Section>
  )
}
