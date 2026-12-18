export type MediaKind = 'video' | 'photo' | 'document' | 'audio'
export type KindFilter = 'all' | MediaKind

export interface User {
  id: number
  label: string
  is_admin: boolean
}

export interface PasswordEntry extends User {
  created_at: string
}

export interface Chat {
  chat_id: number
  title: string
  kind: 'user' | 'group' | 'channel'
}

export interface MediaItem {
  chat_id: number
  message_id: number
  name: string
  size: number
  mime: string | null
  kind: MediaKind
  date: string
  caption: string
  duration: number | null
}

export interface MediaPage {
  items: MediaItem[]
  next_offset_id: number | null
}

export type DownloadStatus = 'queued' | 'downloading' | 'done' | 'failed' | 'cancelled'

export interface Download {
  id: number
  chat_id: number
  message_id: number
  chat_title: string
  file_name: string
  size: number
  kind: MediaKind
  folder: string
  status: DownloadStatus
  downloaded_bytes: number
  path: string | null
  error: string | null
  created_at: string
  finished_at: string | null
}

export interface AppSettings {
  media_root: string
  download_dir: string
  telegram_api_id: number | null
  telegram_api_hash_set: boolean
  jellyfin_public_url: string | null
}

export interface TelegramStatus {
  configured: boolean
  authorized: boolean
  me: { name: string; username: string | null; phone: string | null } | null
}
