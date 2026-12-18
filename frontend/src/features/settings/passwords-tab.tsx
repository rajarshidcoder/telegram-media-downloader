import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { ErrorAlert } from '@/components/shared/error-alert'
import { Field } from '@/components/shared/field'
import { PasswordInput } from '@/components/shared/password-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAddPassword, useDeletePassword, usePasswords } from '@/features/settings/api'
import { Section } from '@/features/settings/section'
import { formatDate } from '@/lib/format'

export function PasswordsTab() {
  const passwords = usePasswords()
  const add = useAddPassword()
  const remove = useDeletePassword()
  const [label, setLabel] = useState('')
  const [password, setPassword] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    add.mutate(
      { label: label.trim(), password },
      {
        onSuccess: () => {
          setLabel('')
          setPassword('')
          toast.success('Password added')
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  return (
    <div className="grid gap-4">
      <Section title="Passwords" description="Anyone with one of these can open the dashboard. Removing one signs its users out.">
        <ErrorAlert error={passwords.error} />
        <ul className="grid gap-2">
          {passwords.data?.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.label}</p>
                <p className="text-xs text-muted-foreground">Added {formatDate(p.created_at)}</p>
              </div>
              {p.is_admin ? (
                <Badge variant="secondary">Admin · .env</Badge>
              ) : (
                <Button variant="ghost" size="icon-sm" aria-label={`Remove ${p.label}`} onClick={() => remove.mutate(p.id)}>
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Add password">
        <form onSubmit={submit} className="grid gap-4">
          <Field id="pw-label" label="Name">
            <Input id="pw-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Living room TV" />
          </Field>
          <Field id="pw-value" label="Password" hint="At least 6 characters.">
            <PasswordInput id="pw-value" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
          <Button type="submit" className="justify-self-start" disabled={!label.trim() || password.length < 6 || add.isPending}>
            Add password
          </Button>
        </form>
      </Section>
    </div>
  )
}
