import { storePlatform } from '../../state/platform'

/** Where a person turns a permission on or off, for the phone they hold. */
export function whereToChange(title: string): string {
  const p = storePlatform()
  if (p === 'ios') return `Open Settings on your iPhone, find this app, then turn ${title} on or off.`
  if (p === 'android') return `Open Settings, then Apps, this app and Permissions, then choose ${title}.`
  return `Change it in your browser's site settings for this page.`
}
