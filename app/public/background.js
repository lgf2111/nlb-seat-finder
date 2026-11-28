// Saved profiles = each account's NLB cookies (www + signin). Switching swaps the cookie jar, so no sign-in is needed.
// Stored in chrome.storage.local as { profiles: { [name]: cookie[] } }.
const DOMAIN = 'nlb.gov.sg'

const jar = () => chrome.cookies.getAll({ domain: DOMAIN })
const urlOf = c => `https://${c.domain.replace(/^\./, '')}${c.path}`
const clear = async () => { for (const c of await jar()) await chrome.cookies.remove({ url: urlOf(c), name: c.name, storeId: c.storeId }) }
const profiles = async () => (await chrome.storage.local.get('profiles')).profiles || {}
const put = async p => chrome.storage.local.set({ profiles: p })

const actions = {
  list: async () => Object.keys(await profiles()),
  save: async ({ name }) => put({ ...await profiles(), [name]: await jar() }),
  remove: async ({ name }) => { const p = await profiles(); delete p[name]; await put(p) },
  // Log this tab out locally only (the saved session stays valid on NLB's side).
  clear,
  load: async ({ name }) => {
    const saved = (await profiles())[name]
    if (!saved) return false
    await clear()
    for (const c of saved) {
      const d = { url: urlOf(c), name: c.name, value: c.value, path: c.path, secure: c.secure, httpOnly: c.httpOnly, sameSite: c.sameSite, storeId: c.storeId }
      if (!c.hostOnly) d.domain = c.domain
      if (!c.session) d.expirationDate = c.expirationDate
      await chrome.cookies.set(d).catch(() => {}) // an expired cookie is just skipped
    }
    return true
  },
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  actions[msg.type](msg).then(reply, e => reply({ error: String(e) }))
  return true // async reply
})
