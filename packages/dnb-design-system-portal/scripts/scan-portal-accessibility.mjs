import fs from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from '@playwright/test'
import {
  comparePortalAccessibilityReports,
  createPortalAccessibilityReport,
  findDuplicateIds,
  formatPortalAccessibilityChanges,
  dropInactiveColorContrastNodes,
  formatPortalAccessibilityReport,
  getAxeOptions,
  splitIssueBody,
} from './portal-accessibility-report.mjs'

// Only these rules depend on the color scheme
const colorRules = ['color-contrast', 'link-in-text-block']

// axe marks some results of these rules as "incomplete" (needs review), for
// example an aria-label on a role-less element that has visible text
const reviewRules = ['aria-prohibited-attr']

main()

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const sitemap = await readJson(args.sitemap)
  if (!Array.isArray(sitemap.pages)) {
    throw new Error('The sitemap does not contain a pages array')
  }
  const paths = args.limit
    ? sitemap.pages.slice(0, Number(args.limit))
    : sitemap.pages
  const colorSchemes = args.colorSchemes?.split(',') ?? ['light']
  const [firstColorScheme] = colorSchemes
  // The first brand gets all rules, the others only the color rules
  const brands = args.brands?.split(',') ?? ['ui']
  const [firstBrand] = brands
  const browser = await chromium.launch()
  const duplicateIdFindings = []
  const findings = []
  const reviewFindings = []
  const errors = []
  const failedPaths = []
  let cursor = 0

  const openPage = async () => {
    const context = await browser.newContext({
      colorScheme: firstColorScheme,
    })
    await context.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'sendBeacon')
    })
    return { context, page: await context.newPage() }
  }

  const scanPage = async (page, path) => {
    const pageDuplicateIdFindings = []
    const pageFindings = []
    const pageReviewFindings = []
    let brand = firstBrand
    let colorScheme = firstColorScheme

    try {
      for (brand of brands) {
        // The other brands only change colors, so only check the color rules
        const isFirstBrand = brand === firstBrand
        const url = new URL(path, args.baseUrl)
        if (!isFirstBrand) {
          url.searchParams.set('eufemia-theme', brand)
        }

        if (colorSchemes.length > 1 || !isFirstBrand) {
          await page.emulateMedia({ colorScheme: firstColorScheme })
        }
        await loadPage(page, url.href)
        if (!isFirstBrand) {
          await page
            .locator(`body.eufemia-theme__${brand}`)
            .waitFor({ state: 'attached', timeout: 10000 })
        }
        await finishAnimations(page)

        for (colorScheme of colorSchemes) {
          const isLight = colorScheme === 'light'
          const allRules = isLight && isFirstBrand

          if (colorScheme !== firstColorScheme) {
            await switchColorScheme(page, colorScheme)
          }
          if (allRules) {
            const ids = await page
              .locator('[id]')
              .evaluateAll((elements) => elements.map(({ id }) => id))
            pageDuplicateIdFindings.push(...findDuplicateIds(ids, path))
          }
          const axe = new AxeBuilder({ page }).options(getAxeOptions())
          const result = await (
            allRules ? axe : axe.withRules(colorRules)
          ).analyze()

          const toFinding = (check, result) => ({
            check,
            page: path,
            ...(!isFirstBrand && { brand }),
            ...(!isLight && { colorScheme }),
            id: result.id,
            impact: result.impact,
            occurrences: result.nodes.length,
            help: result.help,
            helpUrl: result.helpUrl,
            nodes: result.nodes
              .map(({ target, failureSummary }) => ({
                target: target.map(String),
                failureSummary: normalizeText(failureSummary),
              }))
              .sort((a, b) => nodeKey(a).localeCompare(nodeKey(b))),
          })

          const violations = await dropInactiveColorContrastNodes(
            page,
            result.violations
          )
          for (const violation of violations) {
            pageFindings.push(toFinding('axe', violation))
          }
          for (const incomplete of result.incomplete) {
            if (reviewRules.includes(incomplete.id)) {
              pageReviewFindings.push(toFinding('axe-review', incomplete))
            }
          }
        }
      }
    } catch (error) {
      const variant = [
        ...(brand !== firstBrand ? [brand] : []),
        ...(colorScheme !== 'light' ? [colorScheme] : []),
      ]
      error.page =
        variant.length > 0 ? `${path} (${variant.join(', ')})` : path
      throw error
    }

    duplicateIdFindings.push(...pageDuplicateIdFindings)
    findings.push(...pageFindings)
    reviewFindings.push(...pageReviewFindings)
  }

  await Promise.all(
    Array.from({ length: Math.min(6, paths.length) }, async () => {
      const { context, page } = await openPage()

      while (cursor < paths.length) {
        const path = paths[cursor++]

        try {
          await scanPage(page, path)
        } catch (error) {
          failedPaths.push(path)
          process.stdout.write(
            `Scanning ${error.page} again later: ${error.message.split('\n')[0]}\n`
          )
        }
      }

      await context.close()
    })
  )

  // A busy runner or a stalled host can fail a page, so scan it again on its own
  if (failedPaths.length > 0) {
    const { context, page } = await openPage()

    for (const path of failedPaths) {
      try {
        await scanPage(page, path)
      } catch (error) {
        errors.push({ page: error.page, message: error.message })
      }
    }

    await context.close()
  }

  await browser.close()

  const report = createPortalAccessibilityReport({
    duplicateIdFindings,
    axeFindings: findings,
    axeReviewFindings: reviewFindings,
    scannedPages: paths.length,
    colorSchemes,
    brands,
  })
  const changes = args.previous
    ? formatPortalAccessibilityChanges(
        comparePortalAccessibilityReports(
          await readJson(args.previous),
          report
        )
      )
    : ''

  await fs.writeFile(args.output, `${JSON.stringify(report, null, 2)}\n`)
  await fs.writeFile(
    args.issueOutput,
    `${JSON.stringify(
      {
        chunks: splitIssueBody(formatPortalAccessibilityReport(report)),
        changeChunks: changes ? splitIssueBody(changes) : [],
      },
      null,
      2
    )}\n`
  )

  process.stdout.write(
    `Scanned ${paths.length} pages with ${duplicateIdFindings.length} duplicate ID groups, ` +
      `${findings.length} axe findings, ${reviewFindings.length} axe findings that need review and ${errors.length} errors.\n`
  )

  if (errors.length > 0) {
    throw new AggregateError(
      errors.map(({ page, message }) => new Error(`${page}: ${message}`)),
      `Could not scan ${errors.length} pages`
    )
  }
}

async function readJson(location) {
  return JSON.parse(await fs.readFile(location, 'utf8'))
}

// The host sometimes fails or stalls a request, so retry the page
async function loadPage(page, url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await page.goto(url, {
        waitUntil: 'load',
        timeout: 30000,
      })
      if (!response?.ok()) {
        throw new Error(
          `Page returned HTTP ${response?.status() ?? 'unknown'}`
        )
      }
      await page
        .locator('html[data-portal-ready="true"]')
        .waitFor({ state: 'attached', timeout: 10000 })
      return
    } catch (error) {
      if (attempt === 3) {
        throw error
      }
      process.stdout.write(
        `Retrying ${url}: ${error.message.split('\n')[0]}\n`
      )
      await page.waitForTimeout(attempt * 5000)
    }
  }
}

// Switch the loaded page instead of loading it again, which halves the page loads
async function switchColorScheme(page, colorScheme) {
  await page.emulateMedia({ colorScheme })
  await page
    .locator(`body.eufemia-theme__color-scheme--${colorScheme}`)
    .waitFor({ state: 'attached', timeout: 10000 })
  await finishAnimations(page)
}

// Fading tooltips and color transitions would else be measured halfway
async function finishAnimations(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        // Wait for the render, then skip the animations it started
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            for (const animation of document.getAnimations()) {
              try {
                animation.finish()
              } catch {
                // Infinite animations can't finish
              }
            }
            resolve()
          })
        )
      })
  )
}

function parseArgs(values) {
  const args = {}

  for (let index = 0; index < values.length; index += 2) {
    args[camelCase(values[index]?.replace(/^--/, ''))] = values[index + 1]
  }

  for (const name of ['baseUrl', 'sitemap', 'output', 'issueOutput']) {
    if (!args[name]) {
      const flag = name.replace(
        /[A-Z]/g,
        (value) => `-${value.toLowerCase()}`
      )
      throw new Error(`Missing --${flag}`)
    }
  }

  return args
}

function camelCase(value) {
  return value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
}

function normalizeText(value) {
  return value?.replace(/\s+/g, ' ').trim() || ''
}

function nodeKey(node) {
  return `${JSON.stringify(node.target)}\0${node.failureSummary}`
}
