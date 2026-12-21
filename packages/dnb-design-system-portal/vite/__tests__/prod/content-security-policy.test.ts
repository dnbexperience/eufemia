import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { injectContentSecurityPolicy } from '../../prod/content-security-policy.mts'

const sha256 = (content: string) =>
  `'sha256-${createHash('sha256').update(content).digest('base64')}'`

const getPolicy = (html: string) =>
  html.match(
    /<meta http-equiv="Content-Security-Policy" content="([^"]*)">/
  )?.[1]

const page = [
  '<!doctype html><html><head><meta charset="UTF-8" />',
  '<title>Page</title>',
  '<script>document.body.className="a"</script>',
  '<script type="module" src="/assets/entry.js"></script>',
  '<script id="toc" type="application/json">{"a":1}</script>',
  '</head><body>',
  '<script type="module">import "/assets/b.js"</script>',
  '<script>document.body.className="a"</script>',
  '</body></html>',
].join('')

describe('injectContentSecurityPolicy', () => {
  it('allows each executable inline script by its hash', () => {
    const scriptSrc = getPolicy(injectContentSecurityPolicy(page))
      .split('; ')
      .find((directive) => directive.startsWith('script-src '))

    expect(scriptSrc).toBe(
      [
        "script-src 'self' 'unsafe-eval'",
        sha256('document.body.className="a"'),
        sha256('import "/assets/b.js"'),
      ].join(' ')
    )
    expect(scriptSrc).not.toContain(sha256('{"a":1}'))
  })

  it('ends a script at an end tag with whitespace or attributes', () => {
    const scriptSrc = getPolicy(
      injectContentSecurityPolicy(
        '<html><head><script>run()</script\t\n foo></head></html>'
      )
    )
      .split('; ')
      .find((directive) => directive.startsWith('script-src '))

    expect(scriptSrc).toBe(
      ["script-src 'self' 'unsafe-eval'", sha256('run()')].join(' ')
    )
  })

  it('does not end a script at text that only starts like an end tag', () => {
    const content = 'const tag = "</script-x>" + "</script.x>"'
    const scriptSrc = getPolicy(
      injectContentSecurityPolicy(
        `<html><head><script>${content}</script></head></html>`
      )
    )
      .split('; ')
      .find((directive) => directive.startsWith('script-src '))

    expect(scriptSrc).toBe(
      ["script-src 'self' 'unsafe-eval'", sha256(content)].join(' ')
    )
  })

  it('places the policy after <meta charset> and before any script', () => {
    const html = injectContentSecurityPolicy(page)

    expect(html).toMatch(
      /^<!doctype html><html><head><meta charset="UTF-8" \/><meta http-equiv="Content-Security-Policy" content="[^"]+"><meta name="referrer" content="strict-origin-when-cross-origin"><title>/
    )
  })

  it('places the policy first in a head without <meta charset>', () => {
    const html = injectContentSecurityPolicy(
      '<html><head><script>location.replace("/a/")</script></head></html>'
    )

    expect(html).toMatch(
      /^<html><head><meta http-equiv="Content-Security-Policy" content="[^"]+"><meta name="referrer" content="strict-origin-when-cross-origin"><script>/
    )
    expect(getPolicy(html)).toContain(sha256('location.replace("/a/")'))
  })

  it('replaces existing policy and referrer elements', () => {
    const once = injectContentSecurityPolicy(page)
    const twice = injectContentSecurityPolicy(once)

    expect(twice).toBe(once)
    expect(
      injectContentSecurityPolicy(
        once.replace('document.body.className="a"', 'changed()')
      )
    ).toContain(sha256('changed()'))
  })

  it('adds the origins of absolute connect URLs', () => {
    const connectSrc = getPolicy(
      injectContentSecurityPolicy(page, [
        'https://server.eufemia.dnb.no/analytics/collect',
        'https://server.eufemia.dnb.no',
        '/collect',
        '',
        undefined,
      ])
    )
      .split('; ')
      .find((directive) => directive.startsWith('connect-src '))

    expect(connectSrc).toBe(
      "connect-src 'self' https://assets.eufemia.dnb.no https://server.eufemia.dnb.no"
    )
  })
})
