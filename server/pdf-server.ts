import { createServer } from 'node:http'
import {
  handleExportPdf,
  handlePreviewSession,
  normalizeError,
  PDF_EXPORT_ENDPOINT,
  PDF_SERVER_PORT,
  PREVIEW_SESSION_ENDPOINT,
  previewSessionManager,
  sendJson,
} from './pdfExportService'

const server = createServer(async (request, response) => {
  try {
    if (request.method === 'POST' && request.url === PREVIEW_SESSION_ENDPOINT) {
      await handlePreviewSession(request, response)
      return
    }

    if (request.method === 'POST' && request.url === PDF_EXPORT_ENDPOINT) {
      await handleExportPdf(request, response)
      return
    }

    sendJson(response, 404, { error: 'Not found' })
  } catch (error) {
    const normalized = normalizeError(error)

    if (normalized.statusCode >= 500) {
      console.error('PDF export failed', error)
    }

    sendJson(response, normalized.statusCode, normalized.payload)
  }
})

server.listen(PDF_SERVER_PORT, '127.0.0.1', () => {
  console.log(`PDF export server listening on http://127.0.0.1:${PDF_SERVER_PORT}`)
})

async function shutdown() {
  server.close()
  await previewSessionManager.shutdown()
}

process.on('SIGINT', () => {
  void shutdown().finally(() => process.exit(0))
})

process.on('SIGTERM', () => {
  void shutdown().finally(() => process.exit(0))
})
