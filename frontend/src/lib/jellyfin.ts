const JELLYFIN_PORT = 8096
const IS_IP = /^(\d{1,3}\.){3}\d{1,3}$|^localhost$/

/** Opened via IP: same host on Jellyfin's port. Opened via a domain: the URL from Settings → Jellyfin. */
export function jellyfinUrl(configured: string | null | undefined): string | null {
  const { protocol, hostname } = window.location
  if (IS_IP.test(hostname)) return `${protocol}//${hostname}:${JELLYFIN_PORT}/`
  return configured || null
}
