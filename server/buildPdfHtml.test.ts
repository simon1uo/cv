import { describe, expect, test } from 'vitest'
import { buildPdfHtml } from './buildPdfHtml'

describe('buildPdfHtml', () => {
  test('wraps exported resume html and css in an A4-compatible document shell', () => {
    const html = '<article class="resume-page">Resume</article>'
    const styles = '.resume-page{width:210mm;}'
    const documentHtml = buildPdfHtml({ html, styles, title: 'Resume' })

    expect(documentHtml).toContain('<title>Resume</title>')
    expect(documentHtml).toContain(html)
    expect(documentHtml).toContain(styles)
    expect(documentHtml).toContain('@page { size: A4; margin: 0; }')
  })
})
