import { useRef, useState } from 'react'
import './App.css'
import { exportResumePdf } from './pdfExport'
import { resumeData } from './resumeData'

function App() {
  const resumeRef = useRef<HTMLElement | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function handlePdfExport() {
    if (!resumeRef.current || isExporting) {
      return
    }

    setIsExporting(true)
    setExportError('')

    try {
      await exportResumePdf(
        resumeRef.current,
        `${resumeData.basics.name.toLowerCase().replace(/\s+/g, '-')}-resume`,
      )
    } catch {
      setExportError('PDF export failed. Check that the local export API is running.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <main className="min-h-screen p-[28px_24px_48px] box-border print:p-0">
      <header className="max-w-[1280px] w-full mx-auto flex justify-between items-end gap-[24px] mb-[20px] print:hidden">
        <div>
          <p className="m-[0_0_6px] font-semibold text-[0.76rem] leading-none font-mono tracking-[0.18em] uppercase text-[var(--accent)]">Resume Workspace</p>
          <h1 className="m-0 text-[clamp(1.7rem,2.1vw,2.4rem)] leading-none tracking-[-0.03em]">参考稿样式重构预览</h1>
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center min-h-[42px] px-[18px] border border-[color-mix(in_oklch,var(--accent)_42%,var(--border)_58%)] bg-[linear-gradient(180deg,color-mix(in_oklch,var(--surface)_76%,var(--accent-soft)_24%)_0%,color-mix(in_oklch,var(--surface)_88%,var(--bg)_12%)_100%)] text-[var(--fg)] font-semibold text-[0.9rem] leading-none cursor-pointer shadow-[0_10px_30px_color-mix(in_oklch,var(--accent)_12%,transparent)] transition-all duration-160 ease-in-out hover:-translate-y-[1px] hover:shadow-[0_16px_36px_color-mix(in_oklch,var(--accent)_18%,transparent)] hover:border-[color-mix(in_oklch,var(--accent)_58%,var(--border)_42%)] disabled:cursor-progress disabled:opacity-[0.78] disabled:transform-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-[3px]"
          onClick={handlePdfExport}
          disabled={isExporting}
        >
          {isExporting ? '正在生成 PDF...' : '导出 PDF'}
        </button>
      </header>

      {exportError ? (
        <p className="max-w-[1280px] w-full mx-auto mb-[18px] p-[12px_14px] border border-[color-mix(in_oklch,oklch(54%_0.18_20)_42%,var(--border)_58%)] bg-[color-mix(in_oklch,oklch(96%_0.02_20)_84%,white_16%)] text-[oklch(38%_0.12_20)] print:hidden" role="alert">
          {exportError}
        </p>
      ) : null}

      <section className="max-w-[1280px] w-full mx-auto grid grid-cols-[240px_minmax(0,1fr)] max-[1180px]:grid-cols-1 gap-[24px] items-start print:block" aria-label="简历预览工作区">
        <aside className="sticky top-[24px] max-[1180px]:static p-[18px_18px_20px] border border-[color-mix(in_oklch,var(--border)_72%,var(--accent)_28%)] bg-[linear-gradient(180deg,color-mix(in_oklch,var(--surface)_90%,var(--bg)_10%)_0%,color-mix(in_oklch,var(--surface)_84%,var(--accent-soft)_16%)_100%)] shadow-[0_20px_48px_color-mix(in_oklch,var(--fg)_9%,transparent)] print:hidden">
          <p className="m-[0_0_10px] font-semibold text-[0.78rem] leading-none font-mono tracking-[0.18em] uppercase text-[var(--accent)]">Theme Notes</p>
          {resumeData.workspaceNotes.map((item) => (
            <p key={item} className="m-0 [&+p]:mt-[10px]">{item}</p>
          ))}
        </aside>

        <article
          ref={resumeRef}
          className="resume-page page"
          data-export-root="resume"
        >
          <main className="resume">
            <header className="topband">
              <section>
                <div className="eyebrow">{resumeData.basics.eyebrow}</div>
                <h2 className="name">{resumeData.basics.name}</h2>
                <p className="role-summary">{resumeData.basics.role}</p>
              </section>

              <section className="topmeta">
                <div className="topmeta-grid">
                  <div className="item">
                    <div className="label">Phone</div>
                    <div className="value">{resumeData.basics.phone}</div>
                  </div>
                  <div className="item">
                    <div className="label">Email</div>
                    <div className="value">{resumeData.basics.email}</div>
                  </div>
                  <div className="item">
                    <div className="label">Links</div>
                    <div className="value">{resumeData.basics.links}</div>
                  </div>
                  <div className="item">
                    <div className="label">Status</div>
                    <div className="value">{resumeData.basics.status}</div>
                  </div>
                </div>

                <p className="summary">{resumeData.summary}</p>

                <div className="top-tags" aria-label="能力标签">
                  <span className="tag">{resumeData.basics.location}</span>
                  {resumeData.highlights.map((item) => (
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
              <div className="column">
                <section className="section">
                  <div className="section-title">
                    <span className="section-index">01</span>
                    <h2>工作经历</h2>
                  </div>

                  <div className="entry-list">
                    {resumeData.experience.map((item) => (
                      <article className="entry" key={`${item.company}-${item.period}`}>
                        <div className="entry-head">
                          <div className="role-line">
                            <div className="role">{item.role}</div>
                            <div className="company">@ {item.company}</div>
                          </div>
                          <div className="period">{item.period}</div>
                        </div>

                        <ul className="bullet-list">
                          {item.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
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
                    {resumeData.projects.map((project) => (
                      <article className="project" key={project.name}>
                        <div className="project-head">
                          <div className="project-name">{project.name}</div>
                          <div className="project-kind">{project.kind}</div>
                        </div>
                        <p className="entry-copy">{project.summary}</p>
                        <ul className="bullet-list">
                          {project.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </section>
              </div>

              <div className="column">
                <section className="section">
                  <div className="section-title">
                    <span className="section-index">03</span>
                    <h2>核心能力</h2>
                  </div>

                  <div className="stack-list">
                    {resumeData.skills.map((skill) => (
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
                      <strong>{resumeData.education.school}</strong>
                    </div>
                    <div className="stack">{resumeData.education.degree}</div>
                    <div className="note">{resumeData.education.period}</div>
                    <p>{resumeData.education.note}</p>
                  </div>
                </section>
              </div>
            </section>
          </main>
        </article>
      </section>
    </main>
  )
}

export default App
