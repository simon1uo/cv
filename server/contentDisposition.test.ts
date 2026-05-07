import { describe, expect, test } from 'vitest'
import { buildContentDisposition } from './contentDisposition'

describe('buildContentDisposition', () => {
  test('emits a latin-safe fallback plus utf-8 filename* for non-ascii names', () => {
    const header = buildContentDisposition('张明远-resume.pdf')

    expect(header).toContain('attachment;')
    expect(header).toContain('filename="resume.pdf"')
    expect(header).toContain("filename*=UTF-8''%E5%BC%A0%E6%98%8E%E8%BF%9C-resume.pdf")
  })

  test('sanitizes unsafe ascii characters in fallback filenames', () => {
    const header = buildContentDisposition('resume:final/"v2".pdf')

    expect(header).toContain('filename="resume-final-v2.pdf"')
  })
})
