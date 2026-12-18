import { ArrowRight, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Field } from '@/components/shared/field'
import { PasswordInput } from '@/components/shared/password-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useLogin } from '@/features/auth/api'

export function LoginPage() {
  const [password, setPassword] = useState('')
  const login = useLogin()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (password) login.mutate(password)
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center p-4">
      <Badge variant="outline" className="absolute top-4 right-4 text-muted-foreground">
        v1.0.0
      </Badge>
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2 text-2xl font-semibold">
            <Send className="size-6" /> TeleMedia
          </CardTitle>
          <CardDescription>Enter password to access media dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4">
            <Field
              id="password"
              label="Password"
              hint={login.error ? <span className="text-destructive">{login.error.message}</span> : 'Admin / .env password protected'}
            >
              <PasswordInput
                id="password"
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!login.error}
              />
            </Field>
            <Button type="submit" size="lg" disabled={!password || login.isPending}>
              Access Dashboard <ArrowRight data-icon="inline-end" />
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center text-xs text-muted-foreground">
          Authorized access only
        </CardFooter>
      </Card>
    </main>
  )
}
