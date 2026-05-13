import { forwardRef } from 'react'
import { MarkdownContent } from './MarkdownContent'
import type { ResumeData } from './resumeData'

type ResumePageProps = {
  data: ResumeData
}

export const ResumePage = forwardRef<HTMLElement, ResumePageProps>(function ResumePage(
  { data },
  ref,
) {
  return (
    <article
      ref={ref}
      className="resume-page page"
      aria-label="A4 简历页面"
      data-export-root="resume"
    >
      <main className="resume">
        <header className="topband">
          <section>
            <div className="eyebrow">{data.basics.eyebrow}</div>
            <h2 className="name">{data.basics.name}</h2>
            <p className="role-summary">{data.basics.role}</p>
          </section>

          <section className="topmeta">
            <div className="topmeta-grid">
              <div className="item">
                <div className="label">Phone</div>
                <div className="value">{data.basics.phone}</div>
              </div>
              <div className="item">
                <div className="label">Email</div>
                <div className="value">{data.basics.email}</div>
              </div>
              <div className="item">
                <div className="label">Links</div>
                <div className="value">{data.basics.links}</div>
              </div>
              <div className="item">
                <div className="label">Status</div>
                <div className="value">{data.basics.status}</div>
              </div>
            </div>

            <p className="summary">{data.summary}</p>

            <div className="top-tags" aria-label="能力标签">
              <span className="tag">{data.basics.location}</span>
              {data.highlights.map((item) => (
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
              {data.experience.map((item) => (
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
              {data.projects.map((project) => (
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
              {data.skills.map((skill) => (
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
                <strong>{data.education.school}</strong>
              </div>
              <div className="stack">{data.education.degree}</div>
              <div className="note">{data.education.period}</div>
              <MarkdownContent
                className="markdown-content markdown-copy"
                content={data.education.note}
              />
            </div>
          </section>
        </section>
      </main>
    </article>
  )
})
