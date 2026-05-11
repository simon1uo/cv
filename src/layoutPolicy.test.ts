import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

describe('layout policy', () => {
  test('keeps the resume page fixed to A4 and removes responsive page reflow rules', () => {
    const css = readFileSync(join(process.cwd(), 'src/App.css'), 'utf8')

    expect(css).toContain('.page-preview')
    expect(css).toContain('width: 210mm;')
    expect(css).toContain('height: 297mm;')
    expect(css).toContain('transform: scale(var(--page-scale, 1));')
    expect(css).not.toContain('.page {\n    width: 100%;')
    expect(css).not.toContain('height: auto;')
    expect(css).not.toContain('min-height: auto;')
    expect(css).not.toContain('.topband,\n  .bottom,\n  .entry-head,\n  .topmeta-grid,')
  })
})
