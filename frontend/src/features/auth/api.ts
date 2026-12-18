import { useMutation, useQuery } from '@tanstack/react-query'

import { api, ApiError, queryClient } from '@/lib/api'
import type { User } from '@/lib/types'

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () =>
      api<User>('/auth/me').catch((e) => {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }),
  })
}

export function useLogin() {
  return useMutation({
    mutationFn: (password: string) => api<User>('/auth/login', { method: 'POST', body: { password } }),
    onSuccess: (user) => queryClient.setQueryData(['me'], user),
  })
}

export function useLogout() {
  return useMutation({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      queryClient.clear()
      queryClient.setQueryData(['me'], null)
    },
  })
}
