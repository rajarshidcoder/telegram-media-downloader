import { PageHeader } from '@/components/shared/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useMe } from '@/features/auth/api'
import { JellyfinTab } from '@/features/settings/jellyfin-tab'
import { PasswordsTab } from '@/features/settings/passwords-tab'
import { ProfileTab } from '@/features/settings/profile-tab'
import { StorageTab } from '@/features/settings/storage-tab'
import { TelegramTab } from '@/features/settings/telegram-tab'

const ADMIN_TABS = [
  { value: 'telegram', label: 'Telegram', Content: TelegramTab },
  { value: 'storage', label: 'Storage', Content: StorageTab },
  { value: 'jellyfin', label: 'Jellyfin', Content: JellyfinTab },
  { value: 'passwords', label: 'Passwords', Content: PasswordsTab },
]

export function SettingsPage() {
  const { data: me } = useMe()
  const tabs = [{ value: 'profile', label: 'Profile', Content: ProfileTab }, ...(me?.is_admin ? ADMIN_TABS : [])]

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <PageHeader title="Settings" description={me?.is_admin ? 'Signed in as admin' : undefined} />
      <Tabs defaultValue="profile">
        <TabsList className="max-w-full overflow-x-auto">
          {tabs.map((t) => (
            <TabsTrigger key={t.value} value={t.value}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ value, Content }) => (
          <TabsContent key={value} value={value} className="pt-2">
            <Content />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
