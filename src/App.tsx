import { useEffect, useRef, useState } from 'react'
import './App.css'
import { exportResumePdf } from './pdfExport'
import { MarkdownContent } from './MarkdownContent'
import { cloneResumeData, resumeData, type ResumeData } from './resumeData'

const RESUME_DRAFT_STORAGE_KEY = 'resume-workspace-draft'
const A4_PAGE_WIDTH_PX = (210 / 25.4) * 96
const EDITOR_LABEL_CLASS =
  'grid gap-[6px]'
const EDITOR_CAPTION_CLASS =
  'font-mono text-xs leading-[1.2] tracking-[0.08em] text-[var(--muted)] uppercase'
const EDITOR_INPUT_CLASS =
  'w-full resize-y border border-[color-mix(in_oklch,var(--border)_72%,var(--accent)_28%)] bg-[color-mix(in_oklch,white_66%,var(--surface)_34%)] px-[12px] py-[10px] font-[var(--font-body-cjk)] text-[0.9rem] leading-[1.45] text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2'
const EDITOR_CARD_CLASS =
  'grid gap-[10px] border border-[color-mix(in_oklch,var(--border)_82%,var(--accent)_18%)] bg-[color-mix(in_oklch,var(--surface)_88%,var(--bg)_12%)] p-[12px]'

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
          <p className="shell-kicker">A Resume Workspace</p>
          <h1 className="m-0 text-[clamp(1.7rem,2.1vw,2.4rem)] leading-none tracking-[-0.03em]">
            My CV
          </h1>
        </div>
        <button
          type="button"
          className="print-button fixed right-[24px] top-[24px] z-20 max-[900px]:right-[12px] max-[900px]:top-[12px] print:hidden"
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
        <aside
          className="sticky top-[24px] max-h-[calc(100vh-48px)] overflow-auto border border-[color-mix(in_oklch,var(--border)_72%,var(--accent)_28%)] bg-[linear-gradient(180deg,color-mix(in_oklch,var(--surface)_90%,var(--bg)_10%)_0%,color-mix(in_oklch,var(--surface)_84%,var(--accent-soft)_16%)_100%)] p-[18px_18px_20px] shadow-[0_20px_48px_color-mix(in_oklch,var(--fg)_9%,transparent)] print:hidden max-[1180px]:static max-[1180px]:max-h-none"
          aria-label="简历编辑面板"
        >
          <div className="mb-[18px] grid gap-[12px]">
            <div>
              <p className="m-[0_0_10px] font-mono text-[0.78rem] leading-none tracking-[0.18em] text-[var(--accent)] uppercase">
                Editor
              </p>   
              <button
                type="button"
                className="min-h-[38px] justify-self-start border border-[color-mix(in_oklch,var(--accent)_34%,var(--border)_66%)] bg-transparent px-[14px] font-semibold text-[0.84rem] leading-none text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                onClick={handleResetDraft}
              >
                重置草稿
              </button>
            </div>
          </div>

          <div className="grid gap-[18px]">
            <section className="grid gap-[12px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                基础信息
              </h2>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>Eyebrow</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.eyebrow}
                  onChange={(event) => updateBasicsField('eyebrow', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>姓名</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.name}
                  onChange={(event) => updateBasicsField('name', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>角色</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.role}
                  onChange={(event) => updateBasicsField('role', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>所在地</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.location}
                  onChange={(event) => updateBasicsField('location', event.target.value)}
                />
              </label>
              <div className="grid grid-cols-2 gap-[10px] max-[900px]:grid-cols-1">
                <label className={EDITOR_LABEL_CLASS}>
                  <span className={EDITOR_CAPTION_CLASS}>电话</span>
                  <input
                    className={EDITOR_INPUT_CLASS}
                    value={draft.basics.phone}
                    onChange={(event) => updateBasicsField('phone', event.target.value)}
                  />
                </label>
                <label className={EDITOR_LABEL_CLASS}>
                  <span className={EDITOR_CAPTION_CLASS}>Email</span>
                  <input
                    className={EDITOR_INPUT_CLASS}
                    value={draft.basics.email}
                    onChange={(event) => updateBasicsField('email', event.target.value)}
                  />
                </label>
              </div>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>链接</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.links}
                  onChange={(event) => updateBasicsField('links', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>状态</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.status}
                  onChange={(event) => updateBasicsField('status', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>亮点标签（每行一项）</span>
                <textarea
                  className={EDITOR_INPUT_CLASS}
                  rows={4}
                  value={formatLineList(draft.highlights)}
                  onChange={(event) => updateHighlights(event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>摘要</span>
                <textarea
                  className={EDITOR_INPUT_CLASS}
                  rows={4}
                  value={draft.summary}
                  onChange={(event) => updateSummary(event.target.value)}
                />
              </label>
            </section>
            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                工作经历
              </h2>
              {draft.experience.map((item, index) => (
                <div className={EDITOR_CARD_CLASS} key={`experience-${index}`}>
                  <div className="m-0 font-[var(--font-display-cjk)] text-[0.92rem] tracking-[-0.02em]">
                    经历 {index + 1}
                  </div>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>职位</span>
                    <input
                      className={EDITOR_INPUT_CLASS}
                      value={item.role}
                      onChange={(event) => updateExperienceField(index, 'role', event.target.value)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-[10px] max-[900px]:grid-cols-1">
                    <label className={EDITOR_LABEL_CLASS}>
                      <span className={EDITOR_CAPTION_CLASS}>公司</span>
                      <input
                        className={EDITOR_INPUT_CLASS}
                        value={item.company}
                        onChange={(event) => updateExperienceField(index, 'company', event.target.value)}
                      />
                    </label>
                    <label className={EDITOR_LABEL_CLASS}>
                      <span className={EDITOR_CAPTION_CLASS}>时间</span>
                      <input
                        className={EDITOR_INPUT_CLASS}
                        value={item.period}
                        onChange={(event) => updateExperienceField(index, 'period', event.target.value)}
                      />
                    </label>
                  </div>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>职责 Markdown</span>
                    <textarea
                      className={EDITOR_INPUT_CLASS}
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

            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                代表项目
              </h2>
              {draft.projects.map((item, index) => (
                <div className={EDITOR_CARD_CLASS} key={`project-${index}`}>
                  <div className="m-0 font-[var(--font-display-cjk)] text-[0.92rem] tracking-[-0.02em]">
                    项目 {index + 1}
                  </div>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>项目名称</span>
                    <input
                      className={EDITOR_INPUT_CLASS}
                      value={item.name}
                      onChange={(event) => updateProjectField(index, 'name', event.target.value)}
                    />
                  </label>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>项目类型</span>
                    <input
                      className={EDITOR_INPUT_CLASS}
                      value={item.kind}
                      onChange={(event) => updateProjectField(index, 'kind', event.target.value)}
                    />
                  </label>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>摘要 Markdown</span>
                    <textarea
                      className={EDITOR_INPUT_CLASS}
                      rows={5}
                      value={item.summaryMarkdown}
                      onChange={(event) =>
                        updateProjectField(index, 'summaryMarkdown', event.target.value)
                      }
                    />
                  </label>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>要点 Markdown</span>
                    <textarea
                      className={EDITOR_INPUT_CLASS}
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

            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                核心能力
              </h2>
              {draft.skills.map((item, index) => (
                <div className={EDITOR_CARD_CLASS} key={`skill-${index}`}>
                  <div className="m-0 font-[var(--font-display-cjk)] text-[0.92rem] tracking-[-0.02em]">
                    能力组 {index + 1}
                  </div>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>标题</span>
                    <input
                      className={EDITOR_INPUT_CLASS}
                      value={item.title}
                      onChange={(event) => updateSkillField(index, 'title', event.target.value)}
                    />
                  </label>
                  <label className={EDITOR_LABEL_CLASS}>
                    <span className={EDITOR_CAPTION_CLASS}>标签（每行一项）</span>
                    <textarea
                      className={EDITOR_INPUT_CLASS}
                      rows={4}
                      value={formatLineList(item.items)}
                      onChange={(event) => updateSkillItems(index, event.target.value)}
                    />
                  </label>
                </div>
              ))}
            </section>

            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                教育背景
              </h2>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>学校</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.education.school}
                  onChange={(event) => updateEducationField('school', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>学位</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.education.degree}
                  onChange={(event) => updateEducationField('degree', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>时间</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.education.period}
                  onChange={(event) => updateEducationField('period', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>说明 Markdown</span>
                <textarea
                  className={EDITOR_INPUT_CLASS}
                  rows={5}
                  value={draft.education.note}
                  onChange={(event) => updateEducationField('note', event.target.value)}
                />
              </label>
            </section>

            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                说明
              </h2>
              {draft.workspaceNotes.map((item) => (
                <p key={item} className="m-0 text-[0.88rem] leading-[1.45] text-[var(--muted)] [&+p]:mt-[8px]">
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
