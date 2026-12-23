import { useNavigate } from 'react-router-dom'
import { Segmented } from '../../design/ui'

/** Switches the Groups tab between the lasting groups and the short-lived flights (GRP-03). */
export function GroupsTabs({ value }: { value: 'groups' | 'flights' }) {
  const navigate = useNavigate()
  return (
    <div className="gtabs">
      <Segmented label="Kind of group" value={value} options={[{ id: 'groups', label: 'Groups' }, { id: 'flights', label: 'Flights' }]}
        onChange={(v) => { if (v !== value) navigate(v === 'groups' ? '/groups' : '/groups/flights', { replace: true }) }} />
    </div>
  )
}
