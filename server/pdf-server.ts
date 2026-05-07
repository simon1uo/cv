import { createServer } from 'node:http'
import { chromium, type Browser } from 'playwright'
import { buildPdfHtml } from './buildPdfHtml'
import { buildContentDisposition } from './contentDisposition'

const PDF_SERVER_PORT = 4174

type ExportPdfPayload = {
  html?: string
  styles?: string
  title?: string
}

let browserPromise: Promise<Browser> | undefined

function getBrowser() {
  browserPromise ??= chromium.launch({
    headless: true,
  })

  return browserPromise
}

async function readRequestBody(request: Parameters<typeof createServer>[0]) {
  const chunks: Buffer[] = []

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(
  response: Parameters<Parameters<typeof createServer>[1]>[1],
  statusCode: number,
  payload: Record<string, string>,
) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(payload))
}

const server = createServer(async (request, response) => {
  if (request.method !== 'POST' || request.url !== '/api/export-pdf') {
    sendJson(response, 404, { error: 'Not found' })
    return
  }

  try {
    const rawBody = await readRequestBody(request)
    const payload = JSON.parse(rawBody) as ExportPdfPayload

    if (!payload.html || !payload.styles) {
      sendJson(response, 400, { error: 'html and styles are required' })
      return
    }

    const browser = await getBrowser()
    const page = await browser.newPage()

    try {
      await page.setContent(
        buildPdfHtml({
          html: payload.html,
          styles: payload.styles,
          title: payload.title ?? 'Resume',
        }),
        { waitUntil: 'load' },
      )

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        scale: 1,
      })

      response.writeHead(200, {
        'Content-Type': 'application/pdf',
        'Content-Length': pdfBuffer.length,
        'Content-Disposition': buildContentDisposition(`${payload.title ?? 'resume'}.pdf`),
      })
      response.end(pdfBuffer)
    } finally {
      await page.close()
    }
  } catch (error) {
    console.error('PDF export failed', error)
    sendJson(response, 500, { error: 'Failed to export PDF' })
  }
})

server.listen(PDF_SERVER_PORT, '127.0.0.1', () => {
  console.log(`PDF export server listening on http://127.0.0.1:${PDF_SERVER_PORT}`)
})

async function shutdown() {
  server.close()

  if (browserPromise) {
    const browser = await browserPromise
    await browser.close()
  }
}

process.on('SIGINT', () => {
  void shutdown().finally(() => process.exit(0))
})

process.on('SIGTERM', () => {
  void shutdown().finally(() => process.exit(0))
})
