import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Field } from '@/components/shared/field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useSettings, useUpdateStorage } from '@/features/settings/api'
import { Section } from '@/features/settings/section'

export function StorageTab() {
  const { data: settings } = useSettings()
  return settings ? <StorageForm mediaRoot={settings.media_root} current={settings.download_dir} /> : null
}

function StorageForm({ mediaRoot, current }: { mediaRoot: string; current: string }) {
  const [dir, setDir] = useState(current)
  const update = useUpdateStorage()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate(dir.trim(), {
      onSuccess: () => toast.success('Download folder saved'),
      onError: (err) => toast.error(err.message),
    })
  }

  return (
    <Section
      title="Download location"
      description="Folder inside the media library. The same library is mounted into Jellyfin."
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field id="download-dir" label="Folder" hint={`Saved to ${mediaRoot}/${dir.trim() || '…'} (MEDIA_HOST_DIR on the server)`}>
          <Input id="download-dir" value={dir} onChange={(e) => setDir(e.target.value)} placeholder="videos" />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={!dir.trim() || update.isPending}>
          Save
        </Button>
      </form>
    </Section>
  )
}
