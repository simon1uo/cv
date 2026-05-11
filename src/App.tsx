import { useEffect, useRef, useState } from 'react'
import './App.css'
import { exportResumePdf } from './pdfExport'
import { MarkdownContent } from './MarkdownContent'
import { cloneResumeData, resumeData, type ResumeData } from './resumeData'

const RESUME_DRAFT_STORAGE_KEY = 'resume-workspace-draft'
const A4_PAGE_WIDTH_PX = (210 / 25.4) * 96

function createDefaultDraft() {
  return cloneResumeData(resumeData)
}

function parseLineList(value: string) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean)
}

function formatLineList(items: string[]) {
  return items.join('\n')
}

function loadResumeDraft() {
  if (typeof window === 'undefined') {
    return createDefaultDraft()
  }

  const savedDraft = window.localStorage.getItem(RESUME_DRAFT_STORAGE_KEY)

  if (!savedDraft) {
    return createDefaultDraft()
  }

  try {
    const parsedDraft = JSON.parse(savedDraft) as ResumeData
    return cloneResumeData(parsedDraft)
  } catch {
    return createDefaultDraft()
  }
}

function App() {
  const [draft, setDraft] = useState<ResumeData>(loadResumeDraft)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [pageScale, setPageScale] = useState(1)
  const exportRootRef = useRef<HTMLElement | null>(null)
  const pageViewportRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    window.localStorage.setItem(RESUME_DRAFT_STORAGE_KEY, JSON.stringify(draft))
  }, [draft])

  useEffect(() => {
    const viewport = pageViewportRef.current

    if (!viewport) {
      return
    }

    const updatePageScale = () => {
      setPageScale(Math.min(1, viewport.clientWidth / A4_PAGE_WIDTH_PX))
    }

    updatePageScale()

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updatePageScale)
      return () => window.removeEventListener('resize', updatePageScale)
    }

    const resizeObserver = new ResizeObserver(() => {
      updatePageScale()
    })

    resizeObserver.observe(viewport)
    window.addEventListener('resize', updatePageScale)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updatePageScale)
    }
  }, [])

  function buildExportStyles() {
    return Array.from(document.styleSheets)
      .map((sheet) => {
        try {
          return Array.from(sheet.cssRules)
            .map((rule) => rule.cssText)
            .join('\n')
        } catch {
          return ''
        }
      })
      .filter(Boolean)
      .join('\n')
  }

  function updateBasicsField(field: keyof ResumeData['basics'], value: string) {
    setDraft((current) => ({
      ...current,
      basics: {
        ...current.basics,
        [field]: value,
      },
    }))
  }

  function updateHighlights(value: string) {
    setDraft((current) => ({
      ...current,
      highlights: parseLineList(value),
    }))
  }

  function updateSummary(value: string) {
    setDraft((current) => ({
      ...current,
      summary: value,
    }))
  }

  function updateExperienceField(
    index: number,
    field: keyof ResumeData['experience'][number],
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      experience: current.experience.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }))
  }

  function updateProjectField(
    index: number,
    field: keyof ResumeData['projects'][number],
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }))
  }

  function updateSkillField(index: number, field: 'title', value: string) {
    setDraft((current) => ({
      ...current,
      skills: current.skills.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }))
  }

  function updateSkillItems(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      skills: current.skills.map((item, itemIndex) =>
        itemIndex === index ? { ...item, items: parseLineList(value) } : item,
      ),
    }))
  }

  function updateEducationField(field: keyof ResumeData['education'], value: string) {
    setDraft((current) => ({
      ...current,
      education: {
        ...current.education,
        [field]: value,
      },
    }))
  }

  function handleResetDraft() {
    const nextDraft = createDefaultDraft()
    window.localStorage.removeItem(RESUME_DRAFT_STORAGE_KEY)
    setDraft(nextDraft)
  }

  async function handlePdfExport() {
    if (isExporting) {
      return
    }

    setIsExporting(true)
    setExportError('')

    try {
      const exportRoot = exportRootRef.current

      if (!exportRoot) {
        throw new Error('Resume export root was not found.')
      }

      await exportResumePdf({
        title: `${draft.basics.name.toLowerCase().replace(/\s+/g, '-')}-resume`,
        html: exportRoot.outerHTML,
        styles: buildExportStyles(),
        baseHref: window.location.href,
      })
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'PDF export failed.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <main className="min-h-screen box-border p-[28px_24px_48px] print:p-0">
      <header className="mx-auto mb-[20px] flex w-full max-w-[1280px] items-end justify-between gap-[24px] print:hidden">
        <div>
          <p className="shell-kicker">Resume Workspace</p>
          <h1 className="m-0 text-[clamp(1.7rem,2.1vw,2.4rem)] leading-none tracking-[-0.03em]">
            参考稿样式重构预览
          </h1>
        </div>
        <button
          type="button"
          className="print-button"
          onClick={handlePdfExport}
          disabled={isExporting}
        >
          {isExporting ? '正在生成 PDF...' : '导出 PDF'}
        </button>
      </header>

      {exportError ? (
        <p className="export-error print:hidden" role="alert">
          {exportError}
        </p>
      ) : null}

      <section
        className="mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(280px,360px)_minmax(0,1fr)] items-start gap-[24px] max-[1180px]:grid-cols-1 print:block"
        aria-label="简历预览工作区"
      >
        <aside className="workspace-note workspace-editor print:hidden" aria-label="简历编辑面板">
          <div className="editor-header">
            <div>
              <p className="workspace-title">Resume Editor</p>
              <p className="editor-help">左侧修改字段，右侧 `resume-page` 实时预览并参与 PDF 导出。</p>
            </div>
            <button type="button" className="secondary-button" onClick={handleResetDraft}>
              重置草稿
            </button>
          </div>

          <div className="editor-sections">
            <section className="editor-section">
              <h2 className="editor-section-title">基础信息</h2>
              <label className="editor-field">
                <span>Eyebrow</span>
                <input
                  value={draft.basics.eyebrow}
                  onChange={(event) => updateBasicsField('eyebrow', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>姓名</span>
                <input
                  value={draft.basics.name}
                  onChange={(event) => updateBasicsField('name', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>角色</span>
                <input
                  value={draft.basics.role}
                  onChange={(event) => updateBasicsField('role', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>所在地</span>
                <input
                  value={draft.basics.location}
                  onChange={(event) => updateBasicsField('location', event.target.value)}
                />
              </label>
              <div className="editor-grid">
                <label className="editor-field">
                  <span>电话</span>
                  <input
                    value={draft.basics.phone}
                    onChange={(event) => updateBasicsField('phone', event.target.value)}
                  />
                </label>
                <label className="editor-field">
                  <span>Email</span>
                  <input
                    value={draft.basics.email}
                    onChange={(event) => updateBasicsField('email', event.target.value)}
                  />
                </label>
              </div>
              <label className="editor-field">
                <span>链接</span>
                <input
                  value={draft.basics.links}
                  onChange={(event) => updateBasicsField('links', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>状态</span>
                <input
                  value={draft.basics.status}
                  onChange={(event) => updateBasicsField('status', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>亮点标签（每行一项）</span>
                <textarea
                  rows={4}
                  value={formatLineList(draft.highlights)}
                  onChange={(event) => updateHighlights(event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>摘要</span>
                <textarea
                  rows={4}
                  value={draft.summary}
                  onChange={(event) => updateSummary(event.target.value)}
                />
              </label>
            </section>
            <section className="editor-section">
              <h2 className="editor-section-title">工作经历</h2>
              {draft.experience.map((item, index) => (
                <div className="editor-card" key={`experience-${index}`}>
                  <div className="editor-card-title">经历 {index + 1}</div>
                  <label className="editor-field">
                    <span>职位</span>
                    <input
                      value={item.role}
                      onChange={(event) => updateExperienceField(index, 'role', event.target.value)}
                    />
                  </label>
                  <div className="editor-grid">
                    <label className="editor-field">
                      <span>公司</span>
                      <input
                        value={item.company}
                        onChange={(event) => updateExperienceField(index, 'company', event.target.value)}
                      />
                    </label>
                    <label className="editor-field">
                      <span>时间</span>
                      <input
                        value={item.period}
                        onChange={(event) => updateExperienceField(index, 'period', event.target.value)}
                      />
                    </label>
                  </div>
                  <label className="editor-field">
                    <span>职责 Markdown</span>
                    <textarea
                      rows={6}
                      value={item.bulletsMarkdown}
                      onChange={(event) =>
                        updateExperienceField(index, 'bulletsMarkdown', event.target.value)
                      }
                    />
                  </label>
                </div>
              ))}
            </section>

            <section className="editor-section">
              <h2 className="editor-section-title">代表项目</h2>
              {draft.projects.map((item, index) => (
                <div className="editor-card" key={`project-${index}`}>
                  <div className="editor-card-title">项目 {index + 1}</div>
                  <label className="editor-field">
                    <span>项目名称</span>
                    <input
                      value={item.name}
                      onChange={(event) => updateProjectField(index, 'name', event.target.value)}
                    />
                  </label>
                  <label className="editor-field">
                    <span>项目类型</span>
                    <input
                      value={item.kind}
                      onChange={(event) => updateProjectField(index, 'kind', event.target.value)}
                    />
                  </label>
                  <label className="editor-field">
                    <span>摘要 Markdown</span>
                    <textarea
                      rows={5}
                      value={item.summaryMarkdown}
                      onChange={(event) =>
                        updateProjectField(index, 'summaryMarkdown', event.target.value)
                      }
                    />
                  </label>
                  <label className="editor-field">
                    <span>要点 Markdown</span>
                    <textarea
                      rows={5}
                      value={item.bulletsMarkdown}
                      onChange={(event) =>
                        updateProjectField(index, 'bulletsMarkdown', event.target.value)
                      }
                    />
                  </label>
                </div>
              ))}
            </section>

            <section className="editor-section">
              <h2 className="editor-section-title">核心能力</h2>
              {draft.skills.map((item, index) => (
                <div className="editor-card" key={`skill-${index}`}>
                  <div className="editor-card-title">能力组 {index + 1}</div>
                  <label className="editor-field">
                    <span>标题</span>
                    <input
                      value={item.title}
                      onChange={(event) => updateSkillField(index, 'title', event.target.value)}
                    />
                  </label>
                  <label className="editor-field">
                    <span>标签（每行一项）</span>
                    <textarea
                      rows={4}
                      value={formatLineList(item.items)}
                      onChange={(event) => updateSkillItems(index, event.target.value)}
                    />
                  </label>
                </div>
              ))}
            </section>

            <section className="editor-section">
              <h2 className="editor-section-title">教育背景</h2>
              <label className="editor-field">
                <span>学校</span>
                <input
                  value={draft.education.school}
                  onChange={(event) => updateEducationField('school', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>学位</span>
                <input
                  value={draft.education.degree}
                  onChange={(event) => updateEducationField('degree', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>时间</span>
                <input
                  value={draft.education.period}
                  onChange={(event) => updateEducationField('period', event.target.value)}
                />
              </label>
              <label className="editor-field">
                <span>说明 Markdown</span>
                <textarea
                  rows={5}
                  value={draft.education.note}
                  onChange={(event) => updateEducationField('note', event.target.value)}
                />
              </label>
            </section>

            <section className="editor-section">
              <h2 className="editor-section-title">说明</h2>
              {draft.workspaceNotes.map((item) => (
                <p key={item} className="editor-help editor-note-line">
                  {item}
                </p>
              ))}
            </section>
          </div>
        </aside>

        <div
          ref={pageViewportRef}
          className="page-preview"
          style={{ '--page-scale': String(pageScale) } as React.CSSProperties}
        >
          <article
            ref={exportRootRef}
            className="resume-page page"
            aria-label="A4 简历页面"
            data-export-root="resume"
          >
            <main className="resume">
              <header className="topband">
                <section>
                  <div className="eyebrow">{draft.basics.eyebrow}</div>
                  <h2 className="name">{draft.basics.name}</h2>
                  <p className="role-summary">{draft.basics.role}</p>
                </section>

                <section className="topmeta">
                  <div className="topmeta-grid">
                    <div className="item">
                      <div className="label">Phone</div>
                      <div className="value">{draft.basics.phone}</div>
                    </div>
                    <div className="item">
                      <div className="label">Email</div>
                      <div className="value">{draft.basics.email}</div>
                    </div>
                    <div className="item">
                      <div className="label">Links</div>
                      <div className="value">{draft.basics.links}</div>
                    </div>
                    <div className="item">
                      <div className="label">Status</div>
                      <div className="value">{draft.basics.status}</div>
                    </div>
                  </div>

                  <p className="summary">{draft.summary}</p>

                  <div className="top-tags" aria-label="能力标签">
                    <span className="tag">{draft.basics.location}</span>
                    {draft.highlights.map((item) => (
                      <span className="tag" key={item}>
                        {item}
                      </span>
                    ))}
                  </div>
                </section>

                <aside className="avatar" aria-label="头像占位">
                  <div className="avatar-figure" aria-hidden="true"></div>
                  <div className="avatar-mark">Photo</div>
                </aside>
              </header>

              <section className="bottom">
                <section className="section">
                  <div className="section-title">
                    <span className="section-index">01</span>
                    <h2>工作经历</h2>
                  </div>

                  <div className="entry-list">
                    {draft.experience.map((item) => (
                      <article className="entry" key={`${item.company}-${item.period}`}>
                        <div className="entry-head">
                          <div className="role-line">
                            <div className="role">{item.role}</div>
                            <div className="company">@ {item.company}</div>
                          </div>
                          <div className="period">{item.period}</div>
                        </div>

                        <MarkdownContent
                          className="markdown-content markdown-bullets"
                          content={item.bulletsMarkdown}
                        />
                      </article>
                    ))}
                  </div>
                </section>

                <section className="section">
                  <div className="section-title">
                    <span className="section-index">02</span>
                    <h2>代表项目</h2>
                  </div>

                  <div className="project-list">
                    {draft.projects.map((project) => (
                      <article className="project" key={project.name}>
                        <div className="project-head">
                          <div className="project-name">{project.name}</div>
                          <div className="project-kind">{project.kind}</div>
                        </div>
                        <MarkdownContent
                          className="entry-copy markdown-content markdown-copy"
                          content={project.summaryMarkdown}
                        />
                        <MarkdownContent
                          className="markdown-content markdown-bullets"
                          content={project.bulletsMarkdown}
                        />
                      </article>
                    ))}
                  </div>
                </section>

                <section className="section">
                  <div className="section-title">
                    <span className="section-index">03</span>
                    <h2>核心能力</h2>
                  </div>

                  <div className="stack-list">
                    {draft.skills.map((skill) => (
                      <article className="skill-block" key={skill.title}>
                        <h3 className="skill-title">{skill.title}</h3>
                        <div className="top-tags">
                          {skill.items.map((item) => (
                            <span className="tag" key={item}>
                              {item}
                            </span>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="section">
                  <div className="section-title">
                    <span className="section-index">04</span>
                    <h2>教育背景</h2>
                  </div>

                  <div className="callout">
                    <div className="stack">
                      <strong>{draft.education.school}</strong>
                    </div>
                    <div className="stack">{draft.education.degree}</div>
                    <div className="note">{draft.education.period}</div>
                    <MarkdownContent
                      className="markdown-content markdown-copy"
                      content={draft.education.note}
                    />
                  </div>
                </section>
              </section>
            </main>
          </article>
        </div>
      </section>
    </main>
  )
}

export default App
