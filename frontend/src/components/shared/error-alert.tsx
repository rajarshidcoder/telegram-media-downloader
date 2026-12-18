import { CircleAlert } from 'lucide-react'
import { Link } from 'react-router'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { ApiError } from '@/lib/api'

/** Shows an API error; a 409 means Telegram isn't connected yet, so it links to Settings. */
export function ErrorAlert({ error }: { error: unknown }) {
  if (!error) return null
  const message = error instanceof Error ? error.message : 'Something went wrong'
  const needsSetup = error instanceof ApiError && error.status === 409
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{needsSetup ? 'Telegram is not connected' : 'Error'}</AlertTitle>
      <AlertDescription>
        {message}
        {needsSetup && (
          <Link to="/settings" className="underline underline-offset-4">
            Open settings
          </Link>
        )}
      </AlertDescription>
    </Alert>
  )
}
