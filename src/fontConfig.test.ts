import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

describe('font config', () => {
  test('declares controlled font-face rules and font variables in index.css', () => {
    const css = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')

    expect(css).toContain("font-family: 'Resume Sans CJK'")
    expect(css).toContain("font-family: 'Resume Mono'")
    expect(css).toContain("url('/fonts/resume-sans-cjk-400.ttf')")
    expect(css).toContain("url('/fonts/resume-sans-cjk-700.ttf')")
    expect(css).toContain("url('/fonts/resume-mono-400.ttf')")
    expect(css).toContain("--font-display-cjk: 'Resume Sans CJK'")
    expect(css).toContain("--font-body-cjk: 'Resume Sans CJK'")
    expect(css).toContain("--font-mono: 'Resume Mono'")
  })
})
