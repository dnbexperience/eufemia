import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync, writeFileSync } from 'node:fs'
const urls = readFileSync(process.argv[2], 'utf8').trim().split('\n')
const browser = await chromium.launch(); const ctx = await browser.newContext()
const out = []
async function visit(url) {
  const page = await ctx.newPage()
  try {
    await page.goto('http://localhost:8013' + url, { waitUntil: 'networkidle', timeout: 180000 })
    await page.waitForTimeout(800)
    if (!(await page.$('.dnb-live-preview'))) { await page.close(); return }
    const r = await new AxeBuilder({ page }).include('.dnb-live-preview').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']).analyze()
    for (const v of r.violations) for (const n of v.nodes) out.push({ url, rule: v.id, impact: v.impact, help: v.help, target: n.target.join(' '), html: n.html.slice(0, 200), summary: (n.failureSummary||'').slice(0, 300) })
  } catch (e) { out.push({ url, rule: 'ERROR', help: e.message.slice(0, 200) }) }
  await page.close(); process.stdout.write('.')
}
const q = [...urls]
await Promise.all(Array.from({ length: 3 }, async () => { while (q.length) await visit(q.shift()) }))
await browser.close()
writeFileSync(process.argv[3], JSON.stringify(out, null, 1))
console.log('\nviolation nodes:', out.length)
