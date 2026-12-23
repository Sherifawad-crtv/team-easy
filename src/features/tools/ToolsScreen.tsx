import { IconCalendar, IconGallery } from '../../design/icons'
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
          <SettingsRow icon={<IconGallery size={20} />} title="Library" subtitle="Photos and documents from your teams" onClick={() => go('/tools/library')} />
        </SettingsGroup>
      </div>
    </main>
  )
}
