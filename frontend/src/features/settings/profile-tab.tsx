import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { Field } from '@/components/shared/field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useMe } from '@/features/auth/api'
import { useUpdateProfile } from '@/features/settings/api'
import { Section } from '@/features/settings/section'

export function ProfileTab() {
  const { data: me } = useMe()
  const [label, setLabel] = useState(me?.label ?? '')
  const update = useUpdateProfile()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate(label.trim(), {
      onSuccess: () => toast.success('Profile saved'),
      onError: (err) => toast.error(err.message),
    })
  }

  return (
    <Section title="Profile" description="The name shown for the password you signed in with.">
      <form onSubmit={submit} className="grid gap-4">
        <Field id="profile-name" label="Profile name">
          <Input id="profile-name" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={!label.trim() || update.isPending}>
          Save
        </Button>
      </form>
    </Section>
  )
}
