import { describe, expect, test } from 'vitest'
import { resumeData } from './resumeData'

describe('resumeData', () => {
  test('exposes localized resume metadata for the ref-based layout', () => {
    expect(resumeData.basics.name).toBe('张明远')
    expect(resumeData.basics.location).toBe('上海')
    expect(resumeData.basics.status).toContain('可到岗')
    expect(resumeData.basics.links).toContain('GitHub')
    expect(resumeData.highlights).toHaveLength(3)
    expect(resumeData.experience).toHaveLength(2)
    expect(resumeData.projects[0].name).toContain('简历工作台')
    expect(resumeData.experience[0].bulletsMarkdown).toContain('- 负责内部平台')
    expect(resumeData.projects[0].summaryMarkdown).toContain('**视觉一致性**')
    expect(resumeData.skills[0].title).toBe('前端工程')
  })
})
