import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../data'
import type { GroupMember, ProductId } from '../../data/types'
import { Banner, Button, Skeleton } from '../../design/ui'
import { IconArchive, IconLink, IconPen, IconPlus, IconRetry, IconTrash } from '../../design/icons'
import { useAsync } from '../../state/useAsync'
import { useReviewRole } from '../../state/useReviewRole'
import { ErrorBanner } from '../auth/AuthFrame'
import { statusLine } from '../chat/status'
import { daysLeftLabel } from '../data/retention'
import { AddMembersSheet, ArchiveSheet, CreateGroupSheet, DeleteSheet, InviteSheet, MemberSheet, RenameGroupSheet } from '../groups/GroupSheets'
import { LEVEL_NAME, childSlots, memberLabel, pathOf } from '../groups/tree'
import { UpgradeSheet } from '../plan/UpgradeSheet'
import { PageHead } from './AdminShell'

type Dialog = 'rename' | 'add' | 'invite' | 'create' | 'archive' | 'delete' | 'upgrade' | null

/** One team in the portal: its people, sub-groups, invite link, name, archive and delete (GRP-*, ROL-*). */
export function TeamPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const role = useReviewRole()
  const list = useAsync(() => api.groups.list(), [role])
  const members = useAsync(() => api.groups.members(id), [id, role])
  const [dialog, setDialog] = useState<Dialog>(null)
  const [focus, setFocus] = useState<ProductId | undefined>()
  const [manage, setManage] = useState<GroupMember | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const close = () => setDialog(null)
  const upgrade = (p: ProductId) => { setFocus(p); setDialog('upgrade') }
  const data = list.data
  const group = data?.groups.find((g) => g.id === id)

  if (!data && list.status === 'error') return <div className="admin__page"><ErrorBanner error={list.error} onRetry={list.reload} /></div>
  if (!data) return <div className="admin__page" aria-busy="true" aria-label="Loading team"><Skeleton width="40%" height={36} /><Skeleton height={52} radius={12} /><Skeleton height={52} radius={12} /></div>
  if (!group) {
    return (
      <div className="admin__page">
        <PageHead title="Team not found" sub="It may have been deleted." />
        <div><Button block={false} variant="secondary" onClick={() => navigate('/admin/teams')}>See all teams</Button></div>
      </div>
    )
  }

  const path = pathOf(group, data.groups)
  const kids = data.groups.filter((g) => g.parentId === id).sort((a, b) => a.name.localeCompare(b.name))
  const slots = childSlots(data.groups, group, data.limits)
  const cap = data.limits.memberCap
  const left = Math.max(0, cap - group.rootMemberCount)
  const done = (text: string) => { close(); setNotice(text); void list.refresh(); void members.refresh() }

  return (
    <div className="admin__page">
      <Link className="admin__crumb" to="/admin/teams">All teams</Link>
      <PageHead title={group.name} sub={[LEVEL_NAME[group.level], ...(path.length ? [`in ${path.join(' › ')}`] : []), memberLabel(group.memberCount)].join(' · ')}
        action={!group.archived && (
          <span className="row-flex admin__buttons">
            <Button variant="secondary" block={false} onClick={() => setDialog('rename')}><IconPen size={18} /> Rename</Button>
            <Button variant="secondary" block={false} onClick={() => setDialog('invite')}><IconLink size={18} /> Invite link</Button>
            <Button block={false} disabled={left === 0} onClick={() => setDialog('add')}><IconPlus size={18} /> Add people</Button>
          </span>
        )} />
      {notice && <Banner kind="success">{notice}</Banner>}
      {group.archived && (
        <Banner kind="info" title="This team is archived" actionLabel="Bring it back" onAction={() => setDialog('archive')}>
          {group.deleteAt ? `It is deleted automatically in ${daysLeftLabel(group.deleteAt).text.replace(' left', '')}.` : 'Its chat is out of the chat list.'}
        </Banner>
      )}
      {left <= 10 && !group.archived && (
        <Banner kind="warning" title={left === 0 ? 'This team is full' : `${left} ${left === 1 ? 'spot' : 'spots'} left`} actionLabel="Get more members" onAction={() => upgrade('members_100')}>{group.rootMemberCount} of {cap} members, counted across the main group and everything in it.</Banner>
      )}

      <section className="admin__section" aria-label="People">
        <h2 className="t-title-sm">People</h2>
        {members.status === 'loading' && <div aria-busy="true" aria-label="Loading people">{[0, 1, 2].map((i) => <Skeleton key={i} height={52} radius={12} />)}</div>}
        {members.status === 'error' && <ErrorBanner error={members.error} onRetry={members.reload} />}
        {members.status === 'ready' && members.data.length === 0 && <p className="t-body-sm muted">No one is in this team yet.</p>}
        {members.status === 'ready' && members.data.length > 0 && (
          <div className="atable-wrap">
            <table className="atable">
              <caption className="sr-only">People in {group.name}</caption>
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Title</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {members.data.map((m) => (
                  <tr key={m.id}>
                    <th scope="row"><span className="atable__name">{m.name}{m.isMe && <span className="muted"> (you)</span>}{m.role === 'admin' && <span className="tag tag--admin">Admin</span>}</span>{m.jobTitle && <span className="t-caption muted">{m.jobTitle}</span>}</th>
                    <td>{m.email ?? '—'}</td>
                    <td>{m.titleTag ? <span className="tag">{m.titleTag}</span> : <span className="muted">None</span>}</td>
                    <td>{m.blocked ? <span className="tag tag--blocked">Blocked</span> : m.presence ? statusLine(m.presence, m.lastSeenAt) : <span className="muted">Hidden</span>}</td>
                    <td className="atable__actions">{!group.archived && <Button variant="tertiary" block={false} aria-label={`Manage ${m.name}`} onClick={() => setManage(m)}>Manage</Button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {members.status === 'ready' && members.data.length > 0 && members.data.length < group.memberCount && <p className="t-body-sm muted">Showing {members.data.length} of {group.memberCount} people.</p>}
      </section>

      {!slots.tooDeep && (
        <section className="admin__section" aria-label="Sub-groups">
          <div className="admin__head">
            <div><h2 className="t-title-sm">{group.level === 1 ? 'Sub-groups' : 'Sub-sub-groups'}</h2><p className="t-body-sm muted">{slots.used} of {slots.max}</p></div>
            {!group.archived && (slots.full
              ? <Button variant="secondary" block={false} onClick={() => upgrade('subgroups_5')}>Get more sub-groups</Button>
              : <Button variant="secondary" block={false} onClick={() => setDialog('create')}><IconPlus size={18} /> Add {group.level === 1 ? 'sub-group' : 'sub-sub-group'}</Button>)}
          </div>
          {kids.length === 0 && <p className="t-body-sm muted">None yet. Split this team into smaller ones.</p>}
          {kids.length > 0 && (
            <div className="atable-wrap">
              <table className="atable">
                <caption className="sr-only">Sub-groups of {group.name}</caption>
                <thead><tr><th scope="col">Name</th><th scope="col">Members</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {kids.map((k) => (
                    <tr key={k.id} className={k.archived ? 'is-archived' : ''}>
                      <th scope="row">{k.name}</th><td>{k.memberCount}</td>
                      <td><span className={`tag${k.archived ? ' tag--pending' : ''}`}>{k.archived ? 'Archived' : 'Active'}</span></td>
                      <td className="atable__actions"><Button variant="tertiary" block={false} aria-label={`Open ${k.name}`} onClick={() => { setNotice(null); navigate(`/admin/teams/${k.id}`) }}>Open</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <section className="row-flex admin__buttons" aria-label="Archive or delete">
        <Button variant="outlined" block={false} onClick={() => setDialog('archive')}>{group.archived ? <><IconRetry size={18} /> Bring back</> : <><IconArchive size={18} /> Archive team</>}</Button>
        <Button variant="destructive" block={false} onClick={() => setDialog('delete')}><IconTrash size={18} /> Delete team</Button>
      </section>

      {dialog === 'rename' && <RenameGroupSheet group={group} onClose={close} onRenamed={() => done('Name saved.')} />}
      {dialog === 'add' && <AddMembersSheet group={group} memberCap={cap} onUpgrade={() => upgrade('members_100')} onClose={close} onAdded={(n) => done(`${n} ${n === 1 ? 'person' : 'people'} added.`)} />}
      {dialog === 'invite' && <InviteSheet group={group} onClose={close} />}
      {dialog === 'create' && <CreateGroupSheet parent={group} onClose={close} onCreated={(g) => done(`${g.name} was created.`)} />}
      {dialog === 'archive' && <ArchiveSheet group={group} onClose={close} onDone={() => done(group.archived ? 'The team is back.' : 'The team was archived.')} />}
      {dialog === 'delete' && <DeleteSheet group={group} hasSubgroups={kids.length > 0} onClose={close} onDeleted={(deleted) => navigate('/admin/teams', { state: { deleted } })} />}
      {dialog === 'upgrade' && <UpgradeSheet focus={focus} onClose={close} onChanged={list.reload} />}
      {manage && <MemberSheet group={group} member={manage} onClose={() => setManage(null)} onChanged={() => { setManage(null); void members.refresh() }} />}
    </div>
  )
}
