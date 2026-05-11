import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http'
import { buildContentDisposition } from './contentDisposition'
import { PreviewSessionError, PreviewSessionManager } from './previewSession'

export const PDF_SERVER_PORT = 4174
export const PDF_EXPORT_ENDPOINT = '/api/export-pdf'
export const PREVIEW_SESSION_ENDPOINT = '/api/preview-session'

export type ExportPdfPayload = {
  title?: string
  html?: string
  styles?: string
  baseHref?: string
}

type ReadyPreviewPayload = {
  previewPath?: string
}

type ErrorPayload = {
  code: string
  error: string
}

export const previewSessionManager = new PreviewSessionManager()

export async function readRequestBody(request: IncomingMessage) {
  const chunks: Buffer[] = []

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  return Buffer.concat(chunks).toString('utf8')
}

export function sendJson(response: ServerResponse, statusCode: number, payload: Record<string, string>) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(payload))
}

function parseJsonPayload<T>(rawBody: string) {
  if (!rawBody.trim()) {
    return {} as T
  }

  try {
    return JSON.parse(rawBody) as T
  } catch {
    throw new PreviewSessionError(400, 'invalid_json', 'Request body must be valid JSON.')
  }
}

export function parseExportPayload(rawBody: string) {
  const payload = parseJsonPayload<ExportPdfPayload>(rawBody)

  if (!payload.html || typeof payload.html !== 'string') {
    throw new PreviewSessionError(400, 'html_required', 'html is required.')
  }

  if (!payload.baseHref || typeof payload.baseHref !== 'string') {
    throw new PreviewSessionError(400, 'base_href_required', 'baseHref is required.')
  }

  return {
    title: payload.title?.trim() || 'resume',
    html: payload.html,
    styles: typeof payload.styles === 'string' ? payload.styles : '',
    baseHref: payload.baseHref,
  }
}

export function parsePreviewSessionPayload(rawBody: string) {
  const payload = parseJsonPayload<ReadyPreviewPayload>(rawBody)

  if (!payload.previewPath || typeof payload.previewPath !== 'string') {
    throw new PreviewSessionError(400, 'preview_path_required', 'previewPath is required.')
  }

  if (!payload.previewPath.startsWith('/')) {
    throw new PreviewSessionError(400, 'preview_path_invalid', 'previewPath must start with "/".')
  }

  return payload.previewPath
}

export function resolvePreviewOrigin(headers: IncomingHttpHeaders) {
  const explicitOrigin = headers['x-preview-origin']

  if (typeof explicitOrigin === 'string' && explicitOrigin.length > 0) {
    return explicitOrigin
  }

  const origin = headers.origin

  if (typeof origin === 'string' && origin.length > 0) {
    return origin
  }

  const referer = headers.referer

  if (typeof referer === 'string' && referer.length > 0) {
    const url = new URL(referer)
    return url.origin
  }

  throw new PreviewSessionError(503, 'preview_origin_missing', 'Preview origin is unavailable. Open the app through the project preview URL and retry.')
}

export function buildPreviewUrl(headers: IncomingHttpHeaders, previewPath: string) {
  return new URL(previewPath, resolvePreviewOrigin(headers)).toString()
}

export function normalizeError(error: unknown): { statusCode: number; payload: ErrorPayload } {
  if (error instanceof PreviewSessionError) {
    return {
      statusCode: error.statusCode,
      payload: { code: error.code, error: error.message },
    }
  }

  return {
    statusCode: 500,
    payload: {
      code: 'pdf_export_failed',
      error: 'Failed to export PDF.',
    },
  }
}

export async function handleExportPdf(request: IncomingMessage, response: ServerResponse) {
  const rawBody = await readRequestBody(request)
  const payload = parseExportPayload(rawBody)
  const pdfBuffer = await previewSessionManager.exportHtmlPdf(payload)

  response.writeHead(200, {
    'Content-Type': 'application/pdf',
    'Content-Length': pdfBuffer.length,
    'Content-Disposition': buildContentDisposition(`${payload.title}.pdf`),
  })
  response.end(pdfBuffer)
}

export async function handlePreviewSession(request: IncomingMessage, response: ServerResponse) {
  const rawBody = await readRequestBody(request)
  const previewPath = parsePreviewSessionPayload(rawBody)
  const previewUrl = buildPreviewUrl(request.headers, previewPath)

  await previewSessionManager.ensurePreviewPage(previewUrl)
  sendJson(response, 200, { status: 'ready', previewUrl })
}
