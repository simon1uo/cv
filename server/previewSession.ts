import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { spawn, type ChildProcess } from 'node:child_process'
import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from 'playwright'

const DEVTOOLS_HOST = '127.0.0.1'
const DEVTOOLS_ACTIVE_PORT_FILE = 'DevToolsActivePort'
const DEVTOOLS_TIMEOUT_MS = 15_000

export const REQUIRED_FONTS = [
  { family: 'Resume Sans CJK', weight: '400', sample: '简历工作台A4' },
  { family: 'Resume Sans CJK', weight: '700', sample: '张明远工作经历' },
  { family: 'Resume Mono', weight: '400', sample: 'Resume Workspace 2026' },
] as const

export class PreviewSessionError extends Error {
  statusCode: number
  code: string

  constructor(statusCode: number, code: string, message: string) {
    super(message)
    this.name = 'PreviewSessionError'
    this.statusCode = statusCode
    this.code = code
  }
}

async function waitForDevToolsPort(userDataDir: string) {
  const activePortPath = join(userDataDir, DEVTOOLS_ACTIVE_PORT_FILE)
  const startedAt = Date.now()

  while (Date.now() - startedAt < DEVTOOLS_TIMEOUT_MS) {
    try {
      const fileContents = await readFile(activePortPath, 'utf8')
      const [port] = fileContents.trim().split('\n')

      if (port) {
        return Number.parseInt(port, 10)
      }
    } catch {
      // Chromium has not written the port file yet.
    }

    await delay(100)
  }

  throw new PreviewSessionError(503, 'browser_not_ready', 'Browser preview session did not become ready in time.')
}

async function waitForFonts(page: Page) {
  const result = await page.evaluate(async (requiredFonts) => {
    await Promise.all(
      requiredFonts.map(async ({ family, weight, sample }) => {
        try {
          await document.fonts.load(`${weight} 16px "${family}"`, sample)
        } catch {
          // Ignore individual font load failures and let the final check decide.
        }
      }),
    )

    await document.fonts.ready

    const missing = requiredFonts.filter(({ family, weight, sample }) => {
      return !document.fonts.check(`${weight} 16px "${family}"`, sample)
    })

    return { missing }
  }, REQUIRED_FONTS)

  return result.missing
}

async function waitForVisualStability(page: Page) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForLoadState('networkidle')
  const missingFonts = await waitForFonts(page)

  if (missingFonts.length > 0) {
    const fontNames = missingFonts.map(({ family, weight }) => `${family}:${weight}`).join(', ')
    console.warn(`[pdf] Continuing export with fallback fonts because custom fonts did not load: ${fontNames}`)
  }

  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve())
      })
    })
  })
}

function escapeHtmlAttribute(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function buildExportFontFaceCss(baseHref: string) {
  const origin = new URL(baseHref).origin
  const sans400Url = new URL('/fonts/resume-sans-cjk-400.ttf', origin).toString()
  const sans700Url = new URL('/fonts/resume-sans-cjk-700.ttf', origin).toString()
  const mono400Url = new URL('/fonts/resume-mono-400.ttf', origin).toString()

  return `
@font-face {
  font-family: 'Resume Sans CJK';
  src: url('${sans400Url}') format('truetype');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}

@font-face {
  font-family: 'Resume Sans CJK';
  src: url('${sans700Url}') format('truetype');
  font-style: normal;
  font-weight: 700;
  font-display: swap;
}

@font-face {
  font-family: 'Resume Mono';
  src: url('${mono400Url}') format('truetype');
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
`
}

export class PreviewSessionManager {
  private browserProcess?: ChildProcess
  private browserPromise?: Promise<Browser>
  private contextPromise?: Promise<BrowserContext>
  private userDataDir?: string

  private resetState() {
    this.browserProcess = undefined
    this.browserPromise = undefined
    this.contextPromise = undefined
    this.userDataDir = undefined
  }

  private async launchBrowserProcess() {
    if (this.browserProcess && this.userDataDir) {
      return {
        browserProcess: this.browserProcess,
        userDataDir: this.userDataDir,
      }
    }

    const userDataDir = await mkdtemp(join(tmpdir(), 'cv-preview-session-'))
    const browserProcess = spawn(
      chromium.executablePath(),
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--hide-scrollbars',
        '--remote-debugging-address=127.0.0.1',
        '--remote-debugging-port=0',
        `--user-data-dir=${userDataDir}`,
        'about:blank',
      ],
      {
        stdio: 'ignore',
      },
    )

    browserProcess.once('exit', () => {
      this.resetState()
    })

    this.browserProcess = browserProcess
    this.userDataDir = userDataDir

    return { browserProcess, userDataDir }
  }

  private async getBrowser() {
    if (!this.browserPromise) {
      this.browserPromise = (async () => {
        const { browserProcess, userDataDir } = await this.launchBrowserProcess()
        const port = await waitForDevToolsPort(userDataDir)
        const browser = await chromium.connectOverCDP(`http://${DEVTOOLS_HOST}:${port}`)

        browser.on('disconnected', () => {
          this.resetState()
        })

        if (browserProcess.exitCode !== null) {
          throw new PreviewSessionError(503, 'browser_not_ready', 'Browser preview session exited before attach succeeded.')
        }

        return browser
      })()
    }

    return this.browserPromise
  }

  private async getContext() {
    if (!this.contextPromise) {
      this.contextPromise = (async () => {
        const browser = await this.getBrowser()
        const existingContext = browser.contexts()[0]
        return existingContext ?? browser.newContext()
      })()
    }

    return this.contextPromise
  }

  async ensurePreviewPage(previewUrl: string) {
    const context = await this.getContext()
    const existingPage =
      context.pages().find((page) => page.url() === previewUrl) ??
      context.pages()[0] ??
      (await context.newPage())

    if (existingPage.url() !== previewUrl) {
      await existingPage.goto(previewUrl, { waitUntil: 'networkidle' })
    }

    return existingPage
  }

  async exportHtmlPdf({
    html,
    styles,
    baseHref,
  }: {
    html: string
    styles: string
    baseHref: string
  }) {
    const context = await this.getContext()
    const page = await context.newPage()
    const safeBaseHref = escapeHtmlAttribute(baseHref)
    const exportFontFaceCss = buildExportFontFaceCss(baseHref)

    await page.goto(baseHref, { waitUntil: 'domcontentloaded' })

    await page.setContent(
      `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <base href="${safeBaseHref}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>${exportFontFaceCss}</style>
    <style>${styles}</style>
  </head>
  <body>${html}</body>
</html>`,
      { waitUntil: 'networkidle' },
    )
    await page.emulateMedia({ media: 'screen' })

    try {
      await waitForVisualStability(page)
      return await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        scale: 1,
      })
    } catch (error) {
      throw new PreviewSessionError(500, 'pdf_generation_failed', `Failed to generate PDF: ${String(error)}`)
    } finally {
      await page.close().catch(() => undefined)
    }
  }

  async shutdown() {
    const browserPromise = this.browserPromise
    const browserProcess = this.browserProcess
    const userDataDir = this.userDataDir

    this.resetState()

    if (browserPromise) {
      const browser = await browserPromise.catch(() => undefined)
      await browser?.close().catch(() => undefined)
    }

    if (browserProcess && browserProcess.exitCode === null) {
      browserProcess.kill('SIGTERM')
    }

    if (userDataDir) {
      await rm(userDataDir, { recursive: true, force: true }).catch(() => undefined)
    }
  }
}
