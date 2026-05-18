import { forwardRef, type ReactNode } from 'react'
import { MarkdownContent } from './MarkdownContent'
import type { ResumeData } from './resumeData'

type ResumePageProps = {
  data: ResumeData
}

function withProtocol(value: string) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`
}

function githubHref(value: string) {
  if (/^https?:\/\//i.test(value)) {
    return value
  }

  return `https://github.com/${value.replace(/^@/, '')}`
}

export const ResumePage = forwardRef<HTMLElement, ResumePageProps>(function ResumePage(
  { data },
  ref,
) {
  const sections: Array<{ content: ReactNode; title: string; visible: boolean }> = [
    {
      title: '专业技能',
      visible: data.visibleSections.skills,
      content: (
        <MarkdownContent
          className="skills-copy markdown-content markdown-bullets"
          content={data.skillsMarkdown}
        />
      ),
    },
    {
      title: '工作经历',
      visible: data.visibleSections.experience,
      content: (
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
      ),
    },
    {
      title: '项目经历',
      visible: data.visibleSections.projects,
      content: (
        <div className="project-list">
          {data.projects.map((project) => (
            <article className="project" key={project.name}>
              <div className="entry-head">
                <div className="project-title">
                  <div className="project-head">
                    <div className="project-name">{project.name}</div>
                    <div className="project-kind">| {project.role}</div>
                  </div>
                  <div className="project-techs">
                    {project.technologies.map((technology) => (
                      <code key={technology}>{technology}</code>
                    ))}
                  </div>
                </div>
                <div className="period">{project.period}</div>
              </div>
              <MarkdownContent
                className="markdown-content markdown-bullets"
                content={project.bulletsMarkdown}
              />
            </article>
          ))}
        </div>
      ),
    },
    {
      title: '教育经历',
      visible: data.visibleSections.education,
      content: (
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
      ),
    },
  ]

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
            <div className="eyebrow">{data.basics.englishName}</div>
            <h2 className="name">{data.basics.name}</h2>
            <p className="role-summary">{data.basics.role}</p>
            
          </section>

          <section className="topmeta">
            <div className="topmeta-grid">
              <div className="item">
                <div className="label">电话</div>
                <div className="value">{data.basics.phone}</div>
              </div>
              <div className="item">
                <div className="label">Email</div>
                <a className="value link-value" href={`mailto:${data.basics.email}`}>
                  {data.basics.email}
                </a>
              </div>
              <div className="item">
                <div className="label">GitHub</div>
                <a className="value link-value" href={githubHref(data.basics.github)}>
                  {data.basics.github}
                </a>
              </div>
              <div className="item">
                <div className="label">个人主页</div>
                <a className="value link-value" href={withProtocol(data.basics.website)}>
                  {data.basics.website}
                </a>
              </div>
              <div className="item">
                <div className="label">教育经历</div>
                <div className="value">{data.basics.educationStatus}</div>
              </div>
            </div>
          </section>
          <aside className="avatar" aria-label="头像占位">
            <div className="avatar-figure" aria-hidden="true"></div>
            <div className="avatar-mark">Photo</div>
          </aside> 
        </header>

        <section className="bottom">
          {sections
            .filter((section) => section.visible)
            .map((section, index) => (
              <section className="section" key={section.title}>
                <div className="section-title">
                  <span className="section-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2>{section.title}</h2>
                </div>

                {section.content}
              </section>
            ))}
        </section>
      </main>
    </article>
  )
})
