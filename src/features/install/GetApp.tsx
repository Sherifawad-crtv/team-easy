import { LEGAL, STORE_PAGES } from '../../config/legal'
import { Button, QrCode } from '../../design/ui'
import { IconDownload } from '../../design/icons'
import { track } from '../../analytics'
import { storePlatform } from '../../state/platform'
import { isInstalled } from './installed'

function openStore(store: 'ios' | 'android') {
  track('store_opened', { store })
  window.open(STORE_PAGES[store], '_blank', 'noopener')
}

/**
 * The way to the app store for someone who opened a link without the app (GRP-07).
 * A phone gets its own store. A computer gets both, and a code to scan with a phone.
 */
export function GetApp({ note }: { note?: string }) {
  const platform = storePlatform()
  if (isInstalled()) return null
  return (
    <section className="getapp card" aria-label="Get the app">
      <h2 className="t-title-sm">Get the app</h2>
      {note && <p className="t-body-sm muted">{note}</p>}
      {platform === 'other' && <div className="getapp__qr"><QrCode value={LEGAL.shareUrl} label="QR code that opens the app store on a phone" /><p className="t-caption muted">Scan with your phone's camera</p></div>}
      {platform !== 'android' && <Button variant={platform === 'ios' ? 'primary' : 'secondary'} onClick={() => openStore('ios')}><IconDownload size={18} /> Download on the App Store</Button>}
      {platform !== 'ios' && <Button variant={platform === 'android' ? 'primary' : 'secondary'} onClick={() => openStore('android')}><IconDownload size={18} /> Get it on Google Play</Button>}
    </section>
  )
}
