import { IconCalendar, IconQr } from '../../design/icons'
import { SettingsGroup, SettingsRow } from '../../design/ui'
import { useAnimatedNavigate } from '../../design/nav'

/** Tools: the everyday extras that are not chats or groups. Each row opens its own page. */
export function ToolsScreen() {
  const go = useAnimatedNavigate()
  return (
    <main className="page surface fade-in">
      <header className="bar"><h1 className="bar__title">Tools</h1></header>
      <div className="page__body stack-lg">
        <SettingsGroup>
          <SettingsRow icon={<IconCalendar size={20} />} title="Calendar" subtitle="Events from your organization" onClick={() => go('/tools/calendar')} />
          <SettingsRow icon={<IconQr size={20} />} title="Invite people" subtitle="Share a QR code or a link" onClick={() => go('/tools/invite')} />
        </SettingsGroup>
      </div>
    </main>
  )
}
