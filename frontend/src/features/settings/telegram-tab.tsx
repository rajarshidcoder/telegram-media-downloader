import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'

import { ErrorAlert } from '@/components/shared/error-alert'
import { Field } from '@/components/shared/field'
import { PasswordInput } from '@/components/shared/password-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useSendCode,
  useSettings,
  useTelegramLogout,
  useTelegramStatus,
  useUpdateTelegramCreds,
  useVerify2fa,
  useVerifyCode,
} from '@/features/settings/api'
import { Section } from '@/features/settings/section'

export function TelegramTab() {
  const status = useTelegramStatus()
  const logout = useTelegramLogout()
  const s = status.data

  return (
    <div className="grid gap-4">
      <Section title="Account">
        <ErrorAlert error={status.error} />
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-1 text-sm">
            {s?.me ? (
              <>
                <span className="font-medium">{s.me.name}</span>
                <span className="text-muted-foreground">
                  {[s.me.username && `@${s.me.username}`, s.me.phone && `+${s.me.phone}`].filter(Boolean).join(' · ')}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">{s?.configured ? 'Not logged in' : 'Set API id and hash first'}</span>
            )}
          </div>
          {s?.authorized ? (
            <Button variant="destructive" onClick={() => logout.mutate()} disabled={logout.isPending}>
              Log out
            </Button>
          ) : (
            <Badge variant="outline">Disconnected</Badge>
          )}
        </div>
      </Section>
      {s?.configured && !s.authorized && <LoginFlow />}
      <CredentialsForm />
    </div>
  )
}

type Step = 'phone' | 'code' | 'password'

const STEPS: Record<Step, { label: string; hint: string; button: string }> = {
  phone: { label: 'Phone number', hint: 'International format, e.g. +919876543210', button: 'Send code' },
  code: { label: 'Login code', hint: 'Sent to your Telegram app.', button: 'Verify' },
  password: { label: 'Two-step verification password', hint: 'Your Telegram cloud password.', button: 'Log in' },
}

function LoginFlow() {
  const [step, setStep] = useState<Step>('phone')
  const [value, setValue] = useState('')
  const sendCode = useSendCode()
  const verifyCode = useVerifyCode()
  const verify2fa = useVerify2fa()
  const pending = sendCode.isPending || verifyCode.isPending || verify2fa.isPending

  const goTo = (next: Step) => {
    setStep(next)
    setValue('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const input = value.trim()
    try {
      if (step === 'phone') {
        await sendCode.mutateAsync(input)
        goTo('code')
      } else if (step === 'code') {
        const { needs_password } = await verifyCode.mutateAsync(input)
        if (needs_password) goTo('password')
        else toast.success('Telegram connected')
      } else {
        await verify2fa.mutateAsync(value)
        toast.success('Telegram connected')
      }
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const { label, hint, button } = STEPS[step]
  return (
    <Section title="Log in to Telegram" description="One-time login. The session is stored in the database.">
      <form onSubmit={submit} className="grid gap-4">
        <Field id="tg-login" label={label} hint={hint}>
          {step === 'password' ? (
            <PasswordInput id="tg-login" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          ) : (
            <Input id="tg-login" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          )}
        </Field>
        <div className="flex gap-2">
          <Button type="submit" disabled={!value.trim() || pending}>
            {button}
          </Button>
          {step !== 'phone' && (
            <Button type="button" variant="ghost" onClick={() => goTo('phone')}>
              Start over
            </Button>
          )}
        </div>
      </form>
    </Section>
  )
}

function CredentialsForm() {
  const { data: settings } = useSettings()
  const [apiId, setApiId] = useState('')
  const [apiHash, setApiHash] = useState('')
  const update = useUpdateTelegramCreds()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update.mutate(
      { api_id: Number(apiId), api_hash: apiHash.trim() },
      {
        onSuccess: () => {
          setApiHash('')
          toast.success('Telegram credentials saved')
        },
        onError: (err) => toast.error(err.message),
      },
    )
  }

  return (
    <Section
      title="API credentials"
      description={
        <>
          From{' '}
          <a href="https://my.telegram.org/apps" target="_blank" rel="noreferrer" className="underline underline-offset-4">
            my.telegram.org/apps
          </a>
          . Overrides the values in .env.
        </>
      }
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field id="api-id" label="API ID">
          <Input
            id="api-id"
            inputMode="numeric"
            value={apiId}
            onChange={(e) => setApiId(e.target.value.replace(/\D/g, ''))}
            placeholder={settings?.telegram_api_id ? String(settings.telegram_api_id) : ''}
          />
        </Field>
        <Field id="api-hash" label="API hash">
          <PasswordInput
            id="api-hash"
            value={apiHash}
            onChange={(e) => setApiHash(e.target.value)}
            placeholder={settings?.telegram_api_hash_set ? 'Saved (enter a new one to replace)' : ''}
          />
        </Field>
        <Button type="submit" className="justify-self-start" disabled={!apiId || apiHash.trim().length < 10 || update.isPending}>
          Save
        </Button>
      </form>
    </Section>
  )
}
