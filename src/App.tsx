import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react'
import './App.css'
import { buildExportStyles } from './exportStyles'
import { exportResumePdf } from './pdfExport'
import { ResumePage } from './ResumePage'
import {
  cloneResumeData,
  resumeData,
  type ResumeData,
  type ResumeSectionVisibility,
} from './resumeData'

const RESUME_DRAFT_STORAGE_KEY = 'resume-workspace-draft'
const RESUME_JSON_EXPORT_VERSION = 1
const A4_PAGE_WIDTH_PX = (210 / 25.4) * 96
const EDITOR_LABEL_CLASS =
  'grid gap-[6px]'
const EDITOR_CAPTION_CLASS =
  'font-mono text-xs leading-[1.2] tracking-[0.08em] text-[var(--muted)] uppercase'
const EDITOR_INPUT_CLASS =
  'w-full resize-y border border-[color-mix(in_oklch,var(--border)_72%,var(--accent)_28%)] bg-[color-mix(in_oklch,white_66%,var(--surface)_34%)] px-[12px] py-[10px] font-[var(--font-body-cjk)] text-[0.9rem] leading-[1.45] text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2'
const EDITOR_CARD_CLASS =
  'grid gap-[10px] border border-[color-mix(in_oklch,var(--border)_82%,var(--accent)_18%)] bg-[color-mix(in_oklch,var(--surface)_88%,var(--bg)_12%)] p-[12px]'
const SECTION_VISIBILITY_CONTROLS: Array<{
  field: keyof ResumeSectionVisibility
  label: string
}> = [
  { field: 'skills', label: '专业技能' },
  { field: 'experience', label: '工作经历' },
  { field: 'projects', label: '项目经历' },
  { field: 'education', label: '教育经历' },
]
const RESUME_DRAFT_KEYS = [
  'basics',
  'visibleSections',
  'technologies',
  'skillsMarkdown',
  'experience',
  'projects',
  'education',
]

type ResumeJsonExport = {
  version: typeof RESUME_JSON_EXPORT_VERSION
  exportedAt: string
  data: ResumeData
}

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

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asString(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}

function asStringList(value: unknown, fallback: string[]) {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
    ? value
    : fallback
}

function asBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}

function slugifyFilenamePart(value: string, fallback: string) {
  const slug = value.trim().toLowerCase().replace(/\s+/g, '-')
  return slug || fallback
}

function hasResumeDraftShape(value: unknown) {
  const source = asObject(value)
  return RESUME_DRAFT_KEYS.some((key) => key in source)
}

function unwrapResumeJsonImport(value: unknown) {
  const source = asObject(value)

  if ('data' in source) {
    if (!hasResumeDraftShape(source.data)) {
      throw new Error('JSON 文件缺少可导入的简历 data。')
    }

    return source.data
  }

  if (!hasResumeDraftShape(value)) {
    throw new Error('JSON 文件不是可导入的简历数据。')
  }

  return value
}

function triggerJsonDownload(payload: ResumeJsonExport, filename: string) {
  const jsonBlob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], {
    type: 'application/json;charset=utf-8',
  })
  const blobUrl = URL.createObjectURL(jsonBlob)
  const link = document.createElement('a')

  link.href = blobUrl
  link.download = filename
  link.click()

  URL.revokeObjectURL(blobUrl)
}

function normalizeResumeDraft(value: unknown): ResumeData {
  const source = asObject(value)
  const basics = asObject(source.basics)
  const visibleSections = asObject(source.visibleSections)
  const fallback = resumeData

  return cloneResumeData({
    basics: {
      name: asString(basics.name, fallback.basics.name),
      role: asString(basics.role, fallback.basics.role),
      phone: asString(basics.phone, fallback.basics.phone),
      email: asString(basics.email, fallback.basics.email),
      github: asString(basics.github ?? basics.links, fallback.basics.github),
      website: asString(
        basics.website ?? basics.homepage ?? basics.personalWebsite,
        fallback.basics.website,
      ),
      educationStatus: asString(
        basics.educationStatus ?? basics.status,
        fallback.basics.educationStatus,
      ),
      englishName: asString(
        basics.englishName ?? basics.experienceLabel ?? basics.eyebrow,
        fallback.basics.englishName,
      ),
    },
    visibleSections: {
      skills: asBoolean(visibleSections.skills, fallback.visibleSections.skills),
      experience: asBoolean(visibleSections.experience, fallback.visibleSections.experience),
      projects: asBoolean(visibleSections.projects, fallback.visibleSections.projects),
      education: asBoolean(visibleSections.education, fallback.visibleSections.education),
    },
    technologies: asStringList(source.technologies ?? source.highlights, fallback.technologies),
    skillsMarkdown: asString(
      source.skillsMarkdown,
      fallback.skillsMarkdown,
    ),
    experience: Array.isArray(source.experience)
      ? source.experience.map((item, index) => {
          const experience = asObject(item)
          const defaultItem = fallback.experience[index] ?? fallback.experience[0]

          return {
            role: asString(experience.role, defaultItem.role),
            company: asString(experience.company, defaultItem.company),
            period: asString(experience.period, defaultItem.period),
            bulletsMarkdown: asString(experience.bulletsMarkdown, defaultItem.bulletsMarkdown),
          }
        })
      : fallback.experience,
    projects: Array.isArray(source.projects)
      ? source.projects.map((item, index) => {
          const project = asObject(item)
          const defaultItem = fallback.projects[index] ?? fallback.projects[0]

          return {
            name: asString(project.name, defaultItem.name),
            role: asString(project.role ?? project.kind, defaultItem.role),
            period: asString(project.period, defaultItem.period),
            technologies: asStringList(project.technologies, defaultItem.technologies),
            bulletsMarkdown: asString(project.bulletsMarkdown, defaultItem.bulletsMarkdown),
          }
        })
      : fallback.projects,
    education: {
      school: asString(asObject(source.education).school, fallback.education.school),
      degree: asString(asObject(source.education).degree, fallback.education.degree),
      period: asString(asObject(source.education).period, fallback.education.period),
      note: asString(asObject(source.education).note, fallback.education.note),
    },
  })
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
    const parsedDraft = JSON.parse(savedDraft) as unknown
    return normalizeResumeDraft(parsedDraft)
  } catch {
    return createDefaultDraft()
  }
}

function App() {
  const [draft, setDraft] = useState<ResumeData>(loadResumeDraft)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [pageScale, setPageScale] = useState(1)
  const jsonFileInputRef = useRef<HTMLInputElement | null>(null)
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

  function updateBasicsField(field: keyof ResumeData['basics'], value: string) {
    setDraft((current) => ({
      ...current,
      basics: {
        ...current.basics,
        [field]: value,
      },
    }))
  }

  function updateSectionVisibility(field: keyof ResumeSectionVisibility, value: boolean) {
    setDraft((current) => ({
      ...current,
      visibleSections: {
        ...current.visibleSections,
        [field]: value,
      },
    }))
  }

  function updateTechnologies(value: string) {
    setDraft((current) => ({
      ...current,
      technologies: parseLineList(value),
    }))
  }

  function updateSkillsMarkdown(value: string) {
    setDraft((current) => ({
      ...current,
      skillsMarkdown: value,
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
    field: Exclude<keyof ResumeData['projects'][number], 'technologies'>,
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }))
  }

  function updateProjectTechnologies(index: number, value: string) {
    setDraft((current) => ({
      ...current,
      projects: current.projects.map((item, itemIndex) =>
        itemIndex === index ? { ...item, technologies: parseLineList(value) } : item,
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
    setExportError('')
    setDraft(nextDraft)
  }

  function handleJsonExport() {
    setExportError('')
    triggerJsonDownload(
      {
        version: RESUME_JSON_EXPORT_VERSION,
        exportedAt: new Date().toISOString(),
        data: cloneResumeData(draft),
      },
      `${slugifyFilenamePart(draft.basics.name, 'resume')}-resume-data.json`,
    )
  }

  function handleJsonImportClick() {
    setExportError('')
    jsonFileInputRef.current?.click()
  }

  async function handleJsonImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    try {
      const fileContents = await file.text()
      const parsedJson = JSON.parse(fileContents) as unknown
      const importedDraft = normalizeResumeDraft(unwrapResumeJsonImport(parsedJson))

      setDraft(importedDraft)
      setExportError('')
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'JSON 导入失败。')
    }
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
        styles: buildExportStyles(exportRoot),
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
              <div className="flex flex-wrap gap-[8px]">
                <button
                  type="button"
                  className="min-h-[38px] justify-self-start border border-[color-mix(in_oklch,var(--accent)_34%,var(--border)_66%)] bg-transparent px-[14px] font-semibold text-[0.84rem] leading-none text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                  onClick={handleResetDraft}
                >
                  重置草稿
                </button>
                <button
                  type="button"
                  className="min-h-[38px] justify-self-start border border-[color-mix(in_oklch,var(--accent)_34%,var(--border)_66%)] bg-transparent px-[14px] font-semibold text-[0.84rem] leading-none text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                  onClick={handleJsonExport}
                >
                  导出 JSON
                </button>
                <button
                  type="button"
                  className="min-h-[38px] justify-self-start border border-[color-mix(in_oklch,var(--accent)_34%,var(--border)_66%)] bg-transparent px-[14px] font-semibold text-[0.84rem] leading-none text-[var(--fg)] outline-none focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
                  onClick={handleJsonImportClick}
                >
                  导入 JSON
                </button>
                <input
                  ref={jsonFileInputRef}
                  className="hidden"
                  type="file"
                  accept="application/json,.json"
                  onChange={handleJsonImport}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-[18px]">
            <section className="grid gap-[12px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                区块显示
              </h2>
              <div className="editor-switch-grid">
                {SECTION_VISIBILITY_CONTROLS.map((item) => (
                  <label className="editor-switch" key={item.field}>
                    <input
                      type="checkbox"
                      checked={draft.visibleSections[item.field]}
                      onChange={(event) =>
                        updateSectionVisibility(item.field, event.target.checked)
                      }
                    />
                    <span className="editor-switch-track" aria-hidden="true">
                      <span className="editor-switch-thumb"></span>
                    </span>
                    <span className="editor-switch-text">{item.label}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="grid gap-[12px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                基础信息
              </h2>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>姓名</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.name}
                  onChange={(event) => updateBasicsField('name', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>目标岗位</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.role}
                  onChange={(event) => updateBasicsField('role', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>英文名</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.englishName}
                  onChange={(event) => updateBasicsField('englishName', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>学历届别</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.educationStatus}
                  onChange={(event) => updateBasicsField('educationStatus', event.target.value)}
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
                <span className={EDITOR_CAPTION_CLASS}>GitHub</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.github}
                  onChange={(event) => updateBasicsField('github', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>个人主页</span>
                <input
                  className={EDITOR_INPUT_CLASS}
                  value={draft.basics.website}
                  onChange={(event) => updateBasicsField('website', event.target.value)}
                />
              </label>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>技术关键词（每行一项）</span>
                <textarea
                  className={EDITOR_INPUT_CLASS}
                  rows={4}
                  value={formatLineList(draft.technologies)}
                  onChange={(event) => updateTechnologies(event.target.value)}
                />
              </label>
            </section>

            <section className="grid gap-[12px] border-t border-[color-mix(in_oklch,var(--border)_78%,var(--accent)_22%)] pt-[14px]">
              <h2 className="m-0 font-[var(--font-display-cjk)] text-[1.02rem] tracking-[-0.02em]">
                专业技能
              </h2>
              <label className={EDITOR_LABEL_CLASS}>
                <span className={EDITOR_CAPTION_CLASS}>技能 Markdown</span>
                <textarea
                  className={EDITOR_INPUT_CLASS}
                  rows={12}
                  value={draft.skillsMarkdown}
                  onChange={(event) => updateSkillsMarkdown(event.target.value)}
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
                项目经历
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
                    <span className={EDITOR_CAPTION_CLASS}>角色</span>
                    <input
                      className={EDITOR_INPUT_CLASS}
                      value={item.role}
                      onChange={(event) => updateProjectField(index, 'role', event.target.value)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-[10px] max-[900px]:grid-cols-1">
                    <label className={EDITOR_LABEL_CLASS}>
                      <span className={EDITOR_CAPTION_CLASS}>时间</span>
                      <input
                        className={EDITOR_INPUT_CLASS}
                        value={item.period}
                        onChange={(event) => updateProjectField(index, 'period', event.target.value)}
                      />
                    </label>
                    <label className={EDITOR_LABEL_CLASS}>
                      <span className={EDITOR_CAPTION_CLASS}>技术栈（每行一项）</span>
                      <textarea
                        className={EDITOR_INPUT_CLASS}
                        rows={4}
                        value={formatLineList(item.technologies)}
                        onChange={(event) => updateProjectTechnologies(index, event.target.value)}
                      />
                    </label>
                  </div>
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

          </div>
        </aside>

        <div
          ref={pageViewportRef}
          className="page-preview"
          style={{ '--page-scale': String(pageScale) } as CSSProperties}
        >
          <ResumePage ref={exportRootRef} data={draft} />
        </div>
      </section>
    </main>
  )
}

export default App
