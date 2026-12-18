import { useMutation, useQuery } from '@tanstack/react-query'

import { api, queryClient } from '@/lib/api'
import type { AppSettings, PasswordEntry, TelegramStatus, User } from '@/lib/types'

/** Mutation that re-fetches the given queries when it succeeds. */
function useApiMutation<T, R>(fn: (input: T) => Promise<R>, invalidate: string[][]) {
  return useMutation({
    mutationFn: fn,
    onSuccess: () => Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  })
}

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => api<AppSettings>('/settings') })
export const usePasswords = () => useQuery({ queryKey: ['passwords'], queryFn: () => api<PasswordEntry[]>('/passwords') })
export const useTelegramStatus = () =>
  useQuery({ queryKey: ['telegram-status'], queryFn: () => api<TelegramStatus>('/telegram/status') })

export const useUpdateProfile = () =>
  useApiMutation((label: string) => api<User>('/auth/me', { method: 'PATCH', body: { label } }), [['me']])

export const useAddPassword = () =>
  useApiMutation((body: { label: string; password: string }) => api('/passwords', { method: 'POST', body }), [['passwords']])

export const useDeletePassword = () =>
  useApiMutation((id: number) => api(`/passwords/${id}`, { method: 'DELETE' }), [['passwords']])

export const useUpdateStorage = () =>
  useApiMutation((download_dir: string) => api('/settings/storage', { method: 'PUT', body: { download_dir } }), [['settings']])

export const useUpdateJellyfin = () =>
  useApiMutation((url: string) => api('/settings/jellyfin', { method: 'PUT', body: { url } }), [['settings']])

export const useUpdateTelegramCreds = () =>
  useApiMutation(
    (body: { api_id: number; api_hash: string }) => api('/settings/telegram', { method: 'PUT', body }),
    [['settings'], ['telegram-status']],
  )

const tgStatus = [['telegram-status'], ['dialogs']]
export const useSendCode = () => useApiMutation((phone: string) => api('/telegram/login/code', { method: 'POST', body: { phone } }), [])
export const useVerifyCode = () =>
  useApiMutation((code: string) => api<{ needs_password: boolean }>('/telegram/login/verify', { method: 'POST', body: { code } }), tgStatus)
export const useVerify2fa = () =>
  useApiMutation((password: string) => api('/telegram/login/password', { method: 'POST', body: { password } }), tgStatus)
export const useTelegramLogout = () => useApiMutation<void, void>(() => api('/telegram/logout', { method: 'POST' }), tgStatus)
