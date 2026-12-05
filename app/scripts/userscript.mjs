// Wraps the built content.js + content.css into ../dist/nlb-seatbookingplus.user.js for iPhone (Userscripts app).
// VERSION comes from CI (one bump per push), so userscript managers see each push as an update.
import { readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../../dist/', import.meta.url)
const url = 'https://raw.githubusercontent.com/lgf2111/nlb-seatbookingplus/userscript/nlb-seatbookingplus.user.js'
const css = readFileSync(new URL('content.css', dist), 'utf8')
const js = readFileSync(new URL('content.js', dist), 'utf8')

writeFileSync(new URL('nlb-seatbookingplus.user.js', dist), `// ==UserScript==
// @name         NLB Seat Booking Plus
// @namespace    https://github.com/lgf2111/nlb-seatbookingplus
// @icon         https://raw.githubusercontent.com/lgf2111/nlb-seatbookingplus/main/app/public/icon128.png
// @version      ${process.env.VERSION || '0.0.0'}
// @description  Floor-plan seat booking for every NLB library on the NLB seat booking page.
// @match        https://www.nlb.gov.sg/seatbooking/*
// @run-at       document-idle
// @inject-into  content
// @grant        GM.xmlHttpRequest
// @connect      nlb.leeguanfeng.com
// @updateURL    ${url}
// @downloadURL  ${url}
// ==/UserScript==
// Adopted sheet, like the extension's manifest CSS: not in document.styleSheets, so main.tsx leaves it on.
{ const s = new CSSStyleSheet(); s.replaceSync(${JSON.stringify(css)}); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s] }
// NLB's CSP blocks page-injected scripts, so we run in Safari's content world; hide its chrome object so nlb.ts doesn't take this for the extension.
{ const chrome = undefined;
${js}
}`)
