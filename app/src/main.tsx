import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Our CSS is injected by the manifest or the userscript (neither is in document.styleSheets). Switch off NLB's own sheets,
// now and as its app adds more, so they cannot restyle ours. The hidden NLB app keeps running for login.
const off = () => { for (const s of document.styleSheets) s.disabled = true }
off()
new MutationObserver(off).observe(document.head, { childList: true })

// Phones: NLB's page may lack a viewport tag, which would render us at desktop width.
if (!document.querySelector('meta[name=viewport]'))
  document.head.append(Object.assign(document.createElement('meta'), { name: 'viewport', content: 'width=device-width, initial-scale=1' }))

const host = document.createElement('div')
host.id = 'sbp-root'
document.body.append(host)
createRoot(host).render(<App />)
