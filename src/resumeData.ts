export type ResumeExperienceItem = {
  role: string
  company: string
  period: string
  bulletsMarkdown: string
}

export type ResumeProjectItem = {
  name: string
  kind: string
  summaryMarkdown: string
  bulletsMarkdown: string
}

export type ResumeSkillBlock = {
  title: string
  items: string[]
}

export type ResumeData = {
  basics: {
    name: string
    eyebrow: string
    role: string
    location: string
    phone: string
    email: string
    links: string
    status: string
  }
  highlights: string[]
  summary: string
  experience: ResumeExperienceItem[]
  projects: ResumeProjectItem[]
  skills: ResumeSkillBlock[]
  education: {
    school: string
    degree: string
    period: string
    note: string
  }
  workspaceNotes: string[]
}

export function cloneResumeData(data: ResumeData): ResumeData {
  return {
    basics: { ...data.basics },
    highlights: [...data.highlights],
    summary: data.summary,
    experience: data.experience.map((item) => ({ ...item })),
    projects: data.projects.map((item) => ({ ...item })),
    skills: data.skills.map((item) => ({ ...item, items: [...item.items] })),
    education: { ...data.education },
    workspaceNotes: [...data.workspaceNotes],
  }
}

export const resumeData: ResumeData = {
  basics: {
    name: '张明远',
    eyebrow: 'Engineer Resume / V2',
    role: '资深前端工程师 / 设计工程化',
    location: '上海',
    phone: '+86 138 0000 0000',
    email: 'mingyuan.zhang@example.com',
    links: 'GitHub / 个人站 / LinkedIn / 掘金',
    status: '在职 · 两周内可到岗',
  },
  highlights: ['前端架构', '设计系统', 'AI 工作流'],
  summary:
    '关注产品体验、复杂界面工程化与文档级排版质量，擅长在设计语言、组件体系与交付效率之间建立稳定的技术桥梁。',
  experience: [
    {
      role: '资深产品工程师',
      company: '北岸数字工作室',
      period: '2024.03 - 至今',
      bulletsMarkdown: `- 负责内部平台与设计系统的统一架构，推动多业务前端界面从分散实现迁移到共享组件能力。
- 主导高密度内容编辑界面与导出链路，完成从浏览器预览到 PDF 交付的一致性方案。
- 与设计、产品和平台团队协作，将界面规范沉淀为可复用主题、布局约束和研发流程。`,
    },
    {
      role: '前端工程师',
      company: 'North Avenue Labs',
      period: '2021.06 - 2024.02',
      bulletsMarkdown: `- 负责 React 复杂业务面的模块化改造，降低页面耦合并提升交付速度。
- 建设组件规范与可访问性基线，使多个产品线在视觉和交互层保持稳定一致。`,
    },
  ],
  projects: [
    {
      name: '简历工作台',
      kind: '编辑体验 / 导出链路',
      summaryMarkdown:
        '围绕 A4 单页文档构建所见即所得的预览与导出体验，强调浏览器页面与最终 PDF 之间的**视觉一致性**。',
      bulletsMarkdown: `- 建立固定纸张尺寸、单页高度约束与内容密度策略。
- 将导出切换为 HTML 容器直出 PDF，减少多模板带来的样式漂移。`,
    },
    {
      name: '设计令牌系统',
      kind: '主题 / 视觉规范',
      summaryMarkdown:
        '将排版、边框、强调色和信息层级沉淀为主题变量，支撑后续页面风格切换与导出复用。',
      bulletsMarkdown: `- 统一页面壳、纸张本体与导出态的色彩语义。
- 为高密度技术型简历建立可控的单页布局语言。`,
    },
  ],
  skills: [
    {
      title: '前端工程',
      items: ['React', 'TypeScript', 'Vite', '组件架构'],
    },
    {
      title: '设计系统',
      items: ['Design Tokens', '信息层级', '文档排版', '可访问性'],
    },
    {
      title: '协作方式',
      items: ['产品思维', '跨职能推进', '规范沉淀', '交付质量'],
    },
  ],
  education: {
    school: '同济大学',
    degree: '软件工程 · 学士',
    period: '2017 - 2021',
    note: '主修软件工程、交互设计基础与可视化信息表达。',
  },
  workspaceNotes: [
    '当前样式与布局语言完全来自 refs/resume.html 的重组迁移。',
    '纸张方向保持竖向 A4，导出仍以当前 HTML 容器为唯一来源。',
    '页面壳与简历本体已统一到同一套冷调技术简历主题系统。',
  ],
}
