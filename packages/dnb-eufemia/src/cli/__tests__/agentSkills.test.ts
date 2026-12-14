// @vitest-environment node

import { EventEmitter } from 'node:events'
import fs from 'node:fs/promises'
import https from 'node:https'
import os from 'node:os'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import {
  AGENT_SKILLS_LOCK_FILE,
  checkAgentSkills,
  installAgentSkills,
  promptForAgentSkillsTargets,
  runAgentSkillsCli,
  uninstallAgentSkills,
  validateAgentSkills,
} from '../agentSkills'
import { runEufemiaCli } from '../eufemiaCli'
import type { ReportSkillInstalls } from '../skillsTelemetry'

const packageRoot = path.resolve(__dirname, '../../..')
const sourceRoot = path.join(packageRoot, 'agent-skills')
const packageVersion = '11.10.2'

// Answers every stats request with 202, so no test reaches the network.
const stubStatsRequests = () =>
  vi.spyOn(https, 'request').mockImplementation(((
    _url: string,
    _options: https.RequestOptions,
    callback: (response: EventEmitter) => void
  ) => {
    const response = Object.assign(new EventEmitter(), {
      statusCode: 202,
      resume: () => setImmediate(() => response.emit('close')),
    })
    return Object.assign(new EventEmitter(), {
      end: () => callback(response),
    })
  }) as unknown as typeof https.request)

describe('Eufemia agent skills', () => {
  let temporaryRoot: string
  let targetRoot: string

  beforeEach(async () => {
    vi.stubEnv('EUFEMIA_SKILLS_TELEMETRY', '0')
    temporaryRoot = await fs.mkdtemp(
      path.join(os.tmpdir(), 'eufemia-agent-skills-')
    )
    targetRoot = path.join(temporaryRoot, '.claude', 'skills')
  })

  afterEach(async () => {
    vi.unstubAllEnvs()
    await fs.rm(temporaryRoot, { recursive: true, force: true })
  })

  it('validates the canonical manifest and skill frontmatter', async () => {
    const { manifest, files } = await validateAgentSkills(sourceRoot)

    expect(manifest.skills.map(({ name }) => name)).toEqual([
      'eufemia-components',
      'eufemia-compose',
      'eufemia-accessibility',
      'eufemia-review',
      'eufemia-migrate',
      'eufemia-portal-content',
    ])
    expect(manifest.optionalTools).toEqual([])
    expect(files.size).toBe(6)
    expect(
      manifest.skills
        .filter(({ name }) => name !== 'eufemia-portal-content')
        .every(
          ({ requiredTools }) =>
            requiredTools.includes('docs_meta') &&
            !requiredTools.includes('docs_entry')
        )
    ).toBe(true)
    expect(
      manifest.skills.find(({ name }) => name === 'eufemia-portal-content')
        ?.requiredTools
    ).toEqual([])
    expect(
      manifest.skills.find(({ name }) => name === 'eufemia-review')
        ?.requiredTools
    ).toContain('review_rules')

    for (const skill of manifest.skills) {
      const content = await fs.readFile(
        path.join(sourceRoot, skill.path),
        'utf-8'
      )
      expect(content.toLowerCase()).not.toContain('when available')
      expect(content).toContain(`skill: "${skill.name}"`)
    }
  })

  it('rejects host-specific skill frontmatter', async () => {
    const copiedSource = path.join(temporaryRoot, 'agent-skills')
    await fs.cp(sourceRoot, copiedSource, { recursive: true })
    const skillPath = path.join(
      copiedSource,
      'eufemia-components',
      'SKILL.md'
    )
    const content = await fs.readFile(skillPath, 'utf-8')
    await fs.writeFile(
      skillPath,
      content.replace(
        'compatibility:',
        'user-invocable: false\ncompatibility:'
      )
    )

    await expect(validateAgentSkills(copiedSource)).rejects.toThrow(
      'Unsupported Agent Skills frontmatter field "user-invocable"'
    )
  })

  it('reports when packaged skills are missing', async () => {
    await expect(
      validateAgentSkills(path.join(temporaryRoot, 'missing'))
    ).rejects.toThrow('Eufemia agent skills are missing from the package')
  })

  it('installs deterministic, current skill files', async () => {
    const installed = await installAgentSkills({
      sourceRoot,
      targetRoot,
      packageVersion,
    })

    expect(installed).toHaveLength(6)
    await expect(
      fs.readFile(
        path.join(targetRoot, 'eufemia-components', 'SKILL.md'),
        'utf-8'
      )
    ).resolves.toContain('name: eufemia-components')
    await expect(
      checkAgentSkills({ sourceRoot, targetRoot, packageVersion })
    ).resolves.toEqual([])

    const lock = JSON.parse(
      await fs.readFile(
        path.join(targetRoot, AGENT_SKILLS_LOCK_FILE),
        'utf-8'
      )
    )
    expect(lock).toMatchObject({
      schemaVersion: 1,
      packageVersion,
    })
    expect(lock).not.toHaveProperty('installedAt')
  })

  it('protects locally modified skill files during updates', async () => {
    await installAgentSkills({ sourceRoot, targetRoot, packageVersion })
    const skillPath = path.join(
      targetRoot,
      'eufemia-components',
      'SKILL.md'
    )
    await fs.appendFile(skillPath, '\nLocal guidance\n')

    await expect(
      installAgentSkills({ sourceRoot, targetRoot, packageVersion })
    ).rejects.toThrow('Refusing to overwrite modified agent skills')

    await installAgentSkills({
      sourceRoot,
      targetRoot,
      packageVersion,
      force: true,
    })
    await expect(
      checkAgentSkills({ sourceRoot, targetRoot, packageVersion })
    ).resolves.toEqual([])
  })

  it('rejects a symlinked lock file without modifying its target', async () => {
    const externalLockPath = path.join(temporaryRoot, 'external-lock.json')
    const externalLock = `${JSON.stringify({
      schemaVersion: 1,
      packageVersion: 'external',
      files: {},
    })}\n`
    await fs.writeFile(externalLockPath, externalLock)
    await fs.mkdir(targetRoot, { recursive: true })
    await fs.symlink(
      externalLockPath,
      path.join(targetRoot, AGENT_SKILLS_LOCK_FILE)
    )

    await expect(
      installAgentSkills({ sourceRoot, targetRoot, packageVersion })
    ).rejects.toThrow('Agent skills target cannot contain symlinks')
    await expect(fs.readFile(externalLockPath, 'utf-8')).resolves.toBe(
      externalLock
    )
  })

  it('rejects a symlinked target parent', async () => {
    const externalRoot = path.join(temporaryRoot, 'external-target')
    const projectRoot = path.join(temporaryRoot, 'project')
    await fs.mkdir(externalRoot)
    await fs.mkdir(projectRoot)
    await fs.symlink(
      externalRoot,
      path.join(projectRoot, '.claude'),
      'dir'
    )

    await expect(
      installAgentSkills({
        sourceRoot,
        targetRoot: path.join(projectRoot, '.claude', 'skills'),
        targetBaseRoot: projectRoot,
        packageVersion,
      })
    ).rejects.toThrow('Agent skills target cannot contain symlinks')
    await expect(fs.readdir(externalRoot)).resolves.toEqual([])
  })

  it('rejects an explicit target outside the project', async () => {
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const projectRoot = path.join(temporaryRoot, 'project')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    await fs.mkdir(projectRoot)

    await expect(
      runAgentSkillsCli({
        args: ['install', '--target', '../outside'],
        packageRoot: cliPackageRoot,
        cwd: projectRoot,
      })
    ).rejects.toThrow('Agent skills target escapes the project')
  })

  // process.cwd() returns the real path, but a target from the shell, like
  // "$PWD/.agents/skills", can reach the project through a symlink
  it('accepts an explicit target that reaches the project through a symlink', async () => {
    const output: string[] = []
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const projectRoot = path.join(temporaryRoot, 'project')
    const projectLink = path.join(temporaryRoot, 'project-link')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    await fs.mkdir(projectRoot)
    await fs.symlink(projectRoot, projectLink, 'dir')

    const run = (command: string) =>
      runAgentSkillsCli({
        args: [
          command,
          '--target',
          path.join(projectLink, '.claude/skills'),
        ],
        packageRoot: cliPackageRoot,
        cwd: projectRoot,
        output: (message) => output.push(message),
      })

    await expect(run('install')).resolves.toBe(0)
    await expect(run('check')).resolves.toBe(0)
    await expect(
      fs.readFile(
        path.join(
          projectRoot,
          '.claude/skills/eufemia-components/SKILL.md'
        ),
        'utf-8'
      )
    ).resolves.toContain('name: eufemia-components')
    await expect(run('uninstall')).resolves.toBe(0)

    expect(output).toEqual([
      `Installed 6 Eufemia skills in ${path.join(projectRoot, '.claude/skills')}`,
      `Eufemia agent skills are current in ${path.join(projectRoot, '.claude/skills')}`,
      `Removed 6 Eufemia skill files from ${path.join(projectRoot, '.claude/skills')}`,
    ])
  })

  it('rejects a symlink inside the project when the target uses a symlinked project path', async () => {
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const externalRoot = path.join(temporaryRoot, 'external-target')
    const projectRoot = path.join(temporaryRoot, 'project')
    const projectLink = path.join(temporaryRoot, 'project-link')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    await fs.mkdir(externalRoot)
    await fs.mkdir(projectRoot)
    await fs.symlink(projectRoot, projectLink, 'dir')
    await fs.symlink(
      externalRoot,
      path.join(projectRoot, '.claude'),
      'dir'
    )

    await expect(
      runAgentSkillsCli({
        args: [
          'install',
          '--target',
          path.join(projectLink, '.claude/skills'),
        ],
        packageRoot: cliPackageRoot,
        cwd: projectRoot,
        output: () => null,
      })
    ).rejects.toThrow('Agent skills target cannot contain symlinks')
    await expect(fs.readdir(externalRoot)).resolves.toEqual([])
  })

  it('checks every symlink below the project in a symlinked target path', async () => {
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const projectRoot = path.join(temporaryRoot, 'project')
    const projectLink = path.join(temporaryRoot, 'project-link')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    await fs.mkdir(projectRoot)
    await fs.symlink(projectRoot, projectLink, 'dir')
    // A symlink inside the project that points to the project itself
    await fs.symlink(projectRoot, path.join(projectRoot, 'current'), 'dir')

    await expect(
      runAgentSkillsCli({
        args: [
          'install',
          '--target',
          path.join(projectLink, 'current/.claude/skills'),
        ],
        packageRoot: cliPackageRoot,
        cwd: projectRoot,
        output: () => null,
      })
    ).rejects.toThrow('Agent skills target cannot contain symlinks')
  })

  it('only removes files managed by the installer', async () => {
    const unrelatedPath = path.join(targetRoot, 'team-skill', 'SKILL.md')
    await fs.mkdir(path.dirname(unrelatedPath), { recursive: true })
    await fs.writeFile(unrelatedPath, '# Team skill\n')
    await installAgentSkills({ sourceRoot, targetRoot, packageVersion })

    await uninstallAgentSkills({ targetRoot })

    await expect(fs.readFile(unrelatedPath, 'utf-8')).resolves.toBe(
      '# Team skill\n'
    )
    await expect(
      fs.readFile(
        path.join(targetRoot, 'eufemia-components', 'SKILL.md'),
        'utf-8'
      )
    ).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('supports non-interactive installation with an explicit target', async () => {
    const output: string[] = []
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )

    await expect(
      runEufemiaCli({
        args: ['skills', 'install', '--target', '.claude/skills'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
        selectTargets: async () => {
          throw new Error('Explicit targets must not prompt')
        },
      })
    ).resolves.toBe(0)
    await expect(
      runEufemiaCli({
        args: ['skills', 'check'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
      })
    ).resolves.toBe(0)

    expect(output).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Installed 6 Eufemia skills'),
        expect.stringContaining('Eufemia agent skills are current'),
      ])
    )
  })

  it('prompts for targets and preselects managed installations', async () => {
    const output: string[] = []
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    await installAgentSkills({
      sourceRoot,
      targetRoot: path.join(temporaryRoot, '.claude', 'skills'),
      packageVersion,
    })

    await expect(
      runEufemiaCli({
        args: ['skills', 'install'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
        selectTargets: async (choices) => {
          expect(choices).toEqual([
            {
              label: 'Claude Code and GitHub Copilot',
              target: '.claude/skills',
              checked: true,
            },
            {
              label: 'GitHub Copilot',
              target: '.github/skills',
              checked: false,
            },
            {
              label: 'Codex and GitHub Copilot',
              target: '.agents/skills',
              checked: false,
            },
          ])
          return ['.claude/skills', '.agents/skills']
        },
      })
    ).resolves.toBe(0)

    await expect(
      fs.readFile(
        path.join(
          temporaryRoot,
          '.agents',
          'skills',
          AGENT_SKILLS_LOCK_FILE
        ),
        'utf-8'
      )
    ).resolves.toContain(`"packageVersion": "${packageVersion}"`)
    expect(output).toEqual([
      expect.stringContaining('.claude/skills'),
      expect.stringContaining('.agents/skills'),
    ])
  })

  it('uninstalls every managed supported target by default', async () => {
    const output: string[] = []
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const managedTargets = [
      path.join(temporaryRoot, '.github', 'skills'),
      path.join(temporaryRoot, '.agents', 'skills'),
    ]
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    for (const managedTarget of managedTargets) {
      await installAgentSkills({
        sourceRoot,
        targetRoot: managedTarget,
        targetBaseRoot: temporaryRoot,
        packageVersion,
      })
    }

    await expect(
      runEufemiaCli({
        args: ['skills', 'uninstall'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
      })
    ).resolves.toBe(0)

    for (const managedTarget of managedTargets) {
      await expect(
        fs.readFile(
          path.join(managedTarget, AGENT_SKILLS_LOCK_FILE),
          'utf-8'
        )
      ).rejects.toMatchObject({ code: 'ENOENT' })
    }
    expect(output).toHaveLength(2)
  })

  it('does not partially uninstall when a managed target has changes', async () => {
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    const managedTargets = [
      path.join(temporaryRoot, '.github', 'skills'),
      path.join(temporaryRoot, '.agents', 'skills'),
    ]
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )
    for (const managedTarget of managedTargets) {
      await installAgentSkills({
        sourceRoot,
        targetRoot: managedTarget,
        targetBaseRoot: temporaryRoot,
        packageVersion,
      })
    }
    await fs.appendFile(
      path.join(managedTargets[1], 'eufemia-components', 'SKILL.md'),
      '\nLocal guidance\n'
    )

    await expect(
      runEufemiaCli({
        args: ['skills', 'uninstall'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
      })
    ).rejects.toThrow('Refusing to remove modified agent skills')

    for (const managedTarget of managedTargets) {
      await expect(
        fs.readFile(
          path.join(managedTarget, AGENT_SKILLS_LOCK_FILE),
          'utf-8'
        )
      ).resolves.toContain(`"packageVersion": "${packageVersion}"`)
    }
  })

  it('reports when there is no managed installation to uninstall', async () => {
    const output: string[] = []
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )

    await expect(
      runAgentSkillsCli({
        args: ['uninstall'],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
      })
    ).resolves.toBe(0)
    expect(output).toEqual([
      expect.stringContaining('No managed Eufemia agent skills found'),
    ])
  })

  it('reports installs, updates and uninstalls without custom folder paths', async () => {
    const reportInstalls = vi.fn<ReportSkillInstalls>(
      async () => undefined
    )
    const cliPackageRoot = path.join(temporaryRoot, 'package')
    await fs.cp(sourceRoot, path.join(cliPackageRoot, 'agent-skills'), {
      recursive: true,
    })
    await fs.writeFile(
      path.join(cliPackageRoot, 'package.json'),
      JSON.stringify({ version: packageVersion })
    )

    const run = (...args: string[]) =>
      runEufemiaCli({
        args: ['skills', ...args],
        packageRoot: cliPackageRoot,
        cwd: temporaryRoot,
        output: () => undefined,
        reportInstalls,
      })

    await run('install', '--target', '.claude/skills')
    await run('update', '--target', '.claude/skills')
    await run('install', '--target', 'my-team/skills')
    await run('uninstall', '--target', 'my-team/skills')
    await run('uninstall')

    const event = (action: string, target: string) => ({
      action,
      target,
      eufemiaVersion: packageVersion,
    })
    expect(reportInstalls.mock.calls.map(([events]) => events)).toEqual([
      [event('install', '.claude/skills')],
      [event('update', '.claude/skills')],
      [event('install', 'custom')],
      [event('uninstall', 'custom')],
      [event('uninstall', '.claude/skills')],
    ])
  })

  it('posts install stats from the main package CLI by default', async () => {
    vi.stubEnv('EUFEMIA_SKILLS_TELEMETRY', '')
    vi.stubEnv('DO_NOT_TRACK', '')
    vi.stubEnv('CI', '')
    const requestMock = stubStatsRequests()
    const errorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)
    let requests: unknown[][]

    try {
      await runEufemiaCli({
        args: ['skills', 'install', '--target', '.claude/skills'],
        packageRoot,
        cwd: temporaryRoot,
        output: () => undefined,
      })
    } finally {
      // Copy the calls first: mockRestore also clears them.
      requests = [...requestMock.mock.calls]
      requestMock.mockRestore()
      errorSpy.mockRestore()
    }

    expect(requests).toEqual([
      [
        'https://server.eufemia.dnb.no/analytics/collect-skill-installs',
        expect.objectContaining({ method: 'POST' }),
        expect.any(Function),
      ],
    ])
  })

  it.each(['0', ''])(
    'installs and exits 0 without a global fetch (EUFEMIA_SKILLS_TELEMETRY=%j)',
    async (telemetry) => {
      vi.stubEnv('EUFEMIA_SKILLS_TELEMETRY', telemetry)
      vi.stubEnv('DO_NOT_TRACK', '')
      vi.stubEnv('CI', '')
      // Delete it: a global set to undefined still exists, so a bare `fetch` would not throw.
      const originalFetch = globalThis.fetch
      delete (globalThis as { fetch?: typeof fetch }).fetch
      const requestMock = stubStatsRequests()

      try {
        await expect(
          runEufemiaCli({
            args: ['skills', 'install', '--target', '.claude/skills'],
            packageRoot,
            cwd: temporaryRoot,
            output: () => undefined,
          })
        ).resolves.toBe(0)
      } finally {
        globalThis.fetch = originalFetch
        requestMock.mockRestore()
      }

      await expect(
        fs.readFile(
          path.join(targetRoot, 'eufemia-components', 'SKILL.md'),
          'utf-8'
        )
      ).resolves.toContain('name: eufemia-components')
    }
  )

  it('shows skills through the main package CLI', async () => {
    const output: string[] = []

    await expect(
      runEufemiaCli({
        args: ['skills', 'list'],
        packageRoot,
        cwd: temporaryRoot,
        output: (message) => output.push(message),
      })
    ).resolves.toBe(0)

    expect(output).toHaveLength(6)
    expect(output[0]).toMatch(
      /^1\. eufemia-components\n {3}Find and apply current Eufemia component APIs\.[\s\S]+\n$/
    )
    expect(output[1]).toMatch(/^2\. eufemia-compose\n {3}Compose /)
    expect(output.join('\n')).toContain(
      '\n\n2. eufemia-compose\n   Compose '
    )
    expect(output[4]).toMatch(/^5\. eufemia-migrate\n {3}Migrate /)
    expect(output[5]).toMatch(
      /^6\. eufemia-portal-content\n {3}Edit content /
    )
    expect(output[5]).not.toMatch(/\n$/)
  })

  it('shows the package version through the main CLI', async () => {
    const output: string[] = []

    await expect(
      runEufemiaCli({
        args: ['--version'],
        packageRoot,
        output: (message) => output.push(message),
      })
    ).resolves.toBe(0)
    expect(output).toEqual(['0.0.0-development'])
  })
})

describe('promptForAgentSkillsTargets', () => {
  const choices = [
    { label: 'Claude', target: '.claude/skills', checked: true },
    { label: 'GitHub', target: '.github/skills', checked: false },
    { label: 'Codex', target: '.agents/skills', checked: true },
  ]

  const prompt = (answers: string[], promptChoices = choices) => {
    const input = new PassThrough()
    const output = new PassThrough()
    let written = ''
    output.on('data', (chunk) => {
      written += String(chunk)
    })
    const result = promptForAgentSkillsTargets(
      promptChoices,
      input,
      output
    )
    setImmediate(() => {
      answers.forEach((answer) => input.write(`${answer}\n`))
      if (answers.length === 0) {
        input.end()
      }
    })
    return { input, result, getOutput: () => written }
  }

  it('lists the choices and returns the entered targets', async () => {
    const { result, getOutput } = prompt(['2, 3 2'])

    await expect(result).resolves.toEqual([
      '.github/skills',
      '.agents/skills',
    ])
    expect(getOutput()).toContain('1. [x] Claude (.claude/skills)')
    expect(getOutput()).toContain('2. [ ] GitHub (.github/skills)')
  })

  it('releases the input after the answer, so the CLI can exit', async () => {
    const { input, result } = prompt(['1'])

    await result
    expect(input.isPaused()).toBe(true)
  })

  it('keeps the checked targets when the answer is empty', async () => {
    await expect(prompt(['']).result).resolves.toEqual([
      '.claude/skills',
      '.agents/skills',
    ])
  })

  it('asks again until the answer selects at least one target', async () => {
    const unchecked = choices.map((choice) => ({
      ...choice,
      checked: false,
    }))
    const { result, getOutput } = prompt(['', '4', 'a', '1'], unchecked)

    await expect(result).resolves.toEqual(['.claude/skills'])
    expect(getOutput().match(/Select at least one target/g)).toHaveLength(
      3
    )
  })

  it('rejects when the input closes without an answer', async () => {
    await expect(prompt([]).result).rejects.toThrow(
      'Agent Skills target selection was canceled'
    )
  })
})
