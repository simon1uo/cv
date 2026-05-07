import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'

describe('App', () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL
  const originalAnchorClick = HTMLAnchorElement.prototype.click

  beforeEach(() => {
    document.head.innerHTML = '<style>.resume-page{color:#123456;}</style>'
    URL.createObjectURL = vi.fn(() => 'blob:mock-pdf')
    URL.revokeObjectURL = vi.fn()
    HTMLAnchorElement.prototype.click = vi.fn()
    global.fetch = vi.fn(async () => {
      const pdfBlob = new Blob(['fake pdf'], { type: 'application/pdf' })

      return new Response(pdfBlob, {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      })
    }) as typeof fetch
  })

  afterEach(() => {
    document.head.innerHTML = ''
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
    HTMLAnchorElement.prototype.click = originalAnchorClick
    vi.restoreAllMocks()
  })

  test('exports the current resume HTML container through the local PDF API', async () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: '工作经历' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '代表项目' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '核心能力' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '教育背景' })).toBeInTheDocument()
    expect(screen.getByLabelText('A4 简历页面')).toHaveAttribute('data-export-root', 'resume')

    const downloadButton = screen.getByRole('button', { name: /导出 pdf/i })
    fireEvent.click(downloadButton)

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1))

    const [url, options] = vi.mocked(global.fetch).mock.calls[0]
    const payload = JSON.parse(String(options?.body))

    expect(url).toBe('/api/export-pdf')
    expect(options?.method).toBe('POST')
    expect(payload.html).toContain('class="resume-page page"')
    expect(payload.html).toContain('工作经历')
    expect(payload.styles).toContain('.resume-page')
    expect(payload.styles).toContain('rgb(18, 52, 86)')
    expect(URL.createObjectURL).toHaveBeenCalled()
  })
})
