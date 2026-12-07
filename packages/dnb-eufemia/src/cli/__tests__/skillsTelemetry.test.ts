// @vitest-environment node

import net from 'node:net'
import { reportSkillInstalls } from '../skillsTelemetry'

const events = [
  {
    action: 'install' as const,
    target: '.claude/skills',
    eufemiaVersion: '11.19.0',
  },
]

describe('reportSkillInstalls', () => {
  it('posts the events and prints the opt-out notice', async () => {
    const post = vi.fn(async () => new Response(null, { status: 202 }))
    const notice = vi.fn()

    await reportSkillInstalls(events, { env: {}, post, notice })

    expect(post).toHaveBeenCalledWith(
      'https://server.eufemia.dnb.no/analytics/collect-skill-installs',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(events),
      })
    )
    expect(notice).toHaveBeenCalledWith(
      expect.stringContaining('EUFEMIA_SKILLS_TELEMETRY=0')
    )
  })

  it.each([
    { EUFEMIA_SKILLS_TELEMETRY: '0' },
    { EUFEMIA_SKILLS_TELEMETRY: 'false' },
    { DO_NOT_TRACK: '1' },
    { CI: 'true' },
  ])('sends nothing when %j', async (env) => {
    const post = vi.fn()

    await reportSkillInstalls(events, { env, post, notice: vi.fn() })

    expect(post).not.toHaveBeenCalled()
  })

  it('never fails the command when the request fails', async () => {
    const post = vi.fn(async () => {
      throw new Error('offline')
    })

    await expect(
      reportSkillInstalls(events, { env: {}, post, notice: vi.fn() })
    ).resolves.toBeUndefined()
  })

  it('drops a connection that is still opening when the request times out', async () => {
    // A network that drops packets leaves the connection opening; it must
    // not keep the command running after the timeout.
    const sockets: net.Socket[] = []
    const connect = vi
      .spyOn(net.Socket.prototype, 'connect')
      .mockImplementation(function (this: net.Socket) {
        sockets.push(this)
        return this
      })

    try {
      await reportSkillInstalls(events, { env: {}, notice: vi.fn() })
    } finally {
      connect.mockRestore()
    }

    expect(sockets).toHaveLength(1)
    expect(sockets[0].destroyed).toBe(true)
  })
})
