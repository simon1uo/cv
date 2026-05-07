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
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="shell-kicker">Resume Workspace</p>
          <h1>参考稿样式重构预览</h1>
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
        <p className="export-error" role="alert">
          {exportError}
        </p>
      ) : null}

      <section className="workspace" aria-label="简历预览工作区">
        <aside className="workspace-note">
          <p className="workspace-title">Theme Notes</p>
          {resumeData.workspaceNotes.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </aside>

        <article
          ref={resumeRef}
          className="resume-page page"
          aria-label="A4 简历页面"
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
