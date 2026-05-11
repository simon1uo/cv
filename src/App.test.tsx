import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'
import { resumeData } from './resumeData'

describe('App', () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL
  const originalAnchorClick = HTMLAnchorElement.prototype.click

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:mock-pdf')
    URL.revokeObjectURL = vi.fn()
    HTMLAnchorElement.prototype.click = vi.fn()
    global.fetch = vi.fn(async () => {
      const pdfBlob = new Blob(['fake pdf'], { type: 'application/pdf' })
      return new Response(pdfBlob, { status: 200, headers: { 'Content-Type': 'application/pdf' } })
    }) as typeof fetch
    window.localStorage.clear()
  })

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
    HTMLAnchorElement.prototype.click = originalAnchorClick
    vi.restoreAllMocks()
  })

  test('exports the current preview snapshot through the local PDF API', async () => {
    render(<App />)
    const resumePage = screen.getByLabelText('A4 简历页面')

    expect(within(resumePage).getByRole('heading', { name: '工作经历' })).toBeInTheDocument()
    expect(within(resumePage).getByRole('heading', { name: '代表项目' })).toBeInTheDocument()
    expect(within(resumePage).getByRole('heading', { name: '核心能力' })).toBeInTheDocument()
    expect(within(resumePage).getByRole('heading', { name: '教育背景' })).toBeInTheDocument()
    expect(within(resumePage).getAllByRole('list').length).toBeGreaterThan(0)
    expect(resumePage).toHaveAttribute('data-export-root', 'resume')

    const downloadButton = screen.getByRole('button', { name: /导出 pdf/i })
    fireEvent.click(downloadButton)

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1))

    const exportCall = vi
      .mocked(global.fetch)
      .mock.calls.find(([url]) => String(url) === '/api/export-pdf')

    expect(exportCall).toBeDefined()

    const [url, options] = exportCall!
    const payload = JSON.parse(String(options?.body))

    expect(url).toBe('/api/export-pdf')
    expect(options?.method).toBe('POST')
    expect(options?.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Preview-Origin': window.location.origin,
    })
    expect(payload.baseHref).toBe(window.location.href)
    expect(payload.title).toBe('张明远-resume')
    expect(payload.html).toContain('data-export-root="resume"')
    expect(payload.html).toContain(resumeData.basics.name)
    expect(typeof payload.styles).toBe('string')
    expect(URL.createObjectURL).toHaveBeenCalled()
  })

  test('updates the preview and local draft when editing fields', async () => {
    render(<App />)
    const resumePage = screen.getByLabelText('A4 简历页面')

    const nameInput = screen.getByLabelText('姓名')
    fireEvent.change(nameInput, { target: { value: '李清河' } })

    expect(within(resumePage).getByRole('heading', { name: '李清河' })).toBeInTheDocument()

    await waitFor(() => {
      const savedDraft = JSON.parse(String(window.localStorage.getItem('resume-workspace-draft')))
      expect(savedDraft.basics.name).toBe('李清河')
    })
  })

  test('exports edited real-time content instead of the initial draft', async () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText('姓名'), { target: { value: '李清河' } })
    fireEvent.click(screen.getByRole('button', { name: /导出 pdf/i }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1))

    const exportCall = vi
      .mocked(global.fetch)
      .mock.calls.find(([url]) => String(url) === '/api/export-pdf')
    const payload = JSON.parse(String(exportCall?.[1]?.body))

    expect(payload.html).toContain('李清河')
    expect(payload.html).not.toContain('张明远')
  })

  test('loads the existing local draft and can reset to defaults', async () => {
    const savedDraft = {
      ...resumeData,
      basics: { ...resumeData.basics, name: '缓存名称' },
    }
    window.localStorage.setItem('resume-workspace-draft', JSON.stringify(savedDraft))

    render(<App />)
    const resumePage = screen.getByLabelText('A4 简历页面')

    expect(screen.getByDisplayValue('缓存名称')).toBeInTheDocument()
    expect(within(resumePage).getByRole('heading', { name: '缓存名称' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '重置草稿' }))

    await waitFor(() => {
      expect(screen.getByDisplayValue(resumeData.basics.name)).toBeInTheDocument()
      expect(within(resumePage).getByRole('heading', { name: resumeData.basics.name })).toBeInTheDocument()
      expect(window.localStorage.getItem('resume-workspace-draft')).not.toContain('缓存名称')
    })
  })
})
