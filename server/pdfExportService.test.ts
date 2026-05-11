import { describe, expect, test } from 'vitest'
import {
  buildPreviewUrl,
  normalizeError,
  parseExportPayload,
  parsePreviewSessionPayload,
  resolvePreviewOrigin,
} from './pdfExportService'
import { PreviewSessionError } from './previewSession'

describe('pdf export service', () => {
  test('accepts export payload with current html snapshot', () => {
    const payload = parseExportPayload(
      JSON.stringify({
        title: 'resume',
        html: '<article data-export-root="resume">latest</article>',
        styles: '.page { width: 210mm; }',
        baseHref: 'http://127.0.0.1:4173/',
      }),
    )

    expect(payload).toEqual({
      title: 'resume',
      html: '<article data-export-root="resume">latest</article>',
      styles: '.page { width: 210mm; }',
      baseHref: 'http://127.0.0.1:4173/',
    })
  })

  test('rejects export payloads without html', () => {
    expect(() =>
      parseExportPayload(JSON.stringify({ title: 'resume', baseHref: 'http://127.0.0.1:4173/' })),
    ).toThrowError('html is required.')
  })

  test('uses explicit preview origin header before referer', () => {
    const previewUrl = buildPreviewUrl(
      {
        'x-preview-origin': 'http://127.0.0.1:4173',
        referer: 'http://ignored.example.com/workspace',
      },
      '/resume#final',
    )

    expect(previewUrl).toBe('http://127.0.0.1:4173/resume#final')
  })

  test('reads preview session payload from minimal body', () => {
    expect(parsePreviewSessionPayload(JSON.stringify({ previewPath: '/' }))).toBe('/')
  })

  test('maps preview session errors to stable HTTP responses', () => {
    expect(normalizeError(new PreviewSessionError(404, 'preview_page_not_found', 'Preview page was not found.'))).toEqual({
      statusCode: 404,
      payload: {
        code: 'preview_page_not_found',
        error: 'Preview page was not found.',
      },
    })

    expect(normalizeError(new PreviewSessionError(412, 'fonts_not_ready', 'Required preview fonts did not load.'))).toEqual({
      statusCode: 412,
      payload: {
        code: 'fonts_not_ready',
        error: 'Required preview fonts did not load.',
      },
    })

    expect(normalizeError(new PreviewSessionError(503, 'browser_not_ready', 'Browser preview session did not become ready in time.'))).toEqual({
      statusCode: 503,
      payload: {
        code: 'browser_not_ready',
        error: 'Browser preview session did not become ready in time.',
      },
    })
  })

  test('rejects requests that have no usable preview origin', () => {
    expect(() => resolvePreviewOrigin({})).toThrowError('Preview origin is unavailable. Open the app through the project preview URL and retry.')
  })
})
