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
    await document.fonts.ready

    const missing = requiredFonts.filter(({ family, weight, sample }) => {
      return !document.fonts.check(`${weight} 16px "${family}"`, sample)
    })

    return { missing }
  }, REQUIRED_FONTS)

  if (result.missing.length > 0) {
    const fontNames = result.missing.map(({ family, weight }) => `${family}:${weight}`).join(', ')
    throw new PreviewSessionError(412, 'fonts_not_ready', `Required preview fonts did not load: ${fontNames}.`)
  }
}

async function waitForVisualStability(page: Page) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForLoadState('networkidle')
  await waitForFonts(page)
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve())
      })
    })
  })
}

async function setExportMode(page: Page, enabled: boolean) {
  await page.evaluate(
    function ({
      isEnabled,
      exportRootSelector,
      placeholderId,
    }: {
      isEnabled: boolean
      exportRootSelector: string
      placeholderId: string
    }) {
      const root = document.documentElement
      const body = document.body
      const exportStateKey = '__cvExportState'

      if (isEnabled) {
        const exportRoot = document.querySelector<HTMLElement>(exportRootSelector)

        if (!exportRoot) {
          throw new Error('resume-page export root was not found.')
        }

        if (!(window as Window & { [key: string]: unknown })[exportStateKey]) {
          const placeholder = document.createElement('div')
          const detachedBodyChildren = document.createDocumentFragment()

          placeholder.id = placeholderId
          placeholder.hidden = true
          exportRoot.parentElement?.insertBefore(placeholder, exportRoot)
          document.body.append(exportRoot)

          for (const child of Array.from(body.childNodes)) {
            if (child !== exportRoot) {
              detachedBodyChildren.append(child)
            }
          }

          ;(window as Window & { [key: string]: unknown })[exportStateKey] = {
            detachedBodyChildren,
            placeholder,
          }
        }

        exportRoot.dataset.exportIsolated = 'true'
        root.dataset.exportMode = 'pdf'
        return
      }

      const isolatedRoot = document.querySelector<HTMLElement>(`${exportRootSelector}[data-export-isolated="true"]`)
      const exportState = (window as Window & { [key: string]: unknown })[exportStateKey] as
        | {
            detachedBodyChildren: DocumentFragment
            placeholder: HTMLDivElement
          }
        | undefined

      if (isolatedRoot && exportState) {
        body.append(exportState.detachedBodyChildren)
        exportState.placeholder.parentElement?.insertBefore(isolatedRoot, exportState.placeholder)
        exportState.placeholder.remove()
        isolatedRoot.removeAttribute('data-export-isolated')
      }

      delete (window as Window & { [key: string]: unknown })[exportStateKey]
      delete root.dataset.exportMode
    },
    {
      isEnabled: enabled,
      exportRootSelector: '[data-export-root="resume"]',
      placeholderId: 'resume-export-placeholder',
    },
  )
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

  private async getExistingPreviewPage(previewUrl: string) {
    if (!this.browserPromise) {
      throw new PreviewSessionError(503, 'browser_not_ready', 'Browser preview session has not been started.')
    }

    const context = await this.getContext()
    const page = context.pages().find((existingPage) => existingPage.url() === previewUrl)

    if (!page) {
      throw new PreviewSessionError(404, 'preview_page_not_found', 'Preview page was not found in the managed browser session.')
    }

    return page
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

  async exportPdf(previewUrl: string) {
    const page = await this.getExistingPreviewPage(previewUrl)

    await page.emulateMedia({ media: 'screen' })
    await setExportMode(page, true)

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
      await setExportMode(page, false)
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
