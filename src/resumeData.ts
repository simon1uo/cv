export type ResumeExperienceItem = {
  role: string
  company: string
  period: string
  bulletsMarkdown: string
}

export type ResumeProjectItem = {
  name: string
  role: string
  period: string
  technologies: string[]
  bulletsMarkdown: string
}

export type ResumeSectionVisibility = {
  skills: boolean
  experience: boolean
  projects: boolean
  education: boolean
}

export type ResumeData = {
  basics: {
    name: string
    role: string
    phone: string
    email: string
    github: string
    website: string
    educationStatus: string
    englishName: string
  }
  visibleSections: ResumeSectionVisibility
  technologies: string[]
  skillsMarkdown: string
  experience: ResumeExperienceItem[]
  projects: ResumeProjectItem[]
  education: {
    school: string
    degree: string
    period: string
    note: string
  }
}

export function cloneResumeData(data: ResumeData): ResumeData {
  return {
    basics: { ...data.basics },
    visibleSections: { ...data.visibleSections },
    technologies: [...data.technologies],
    skillsMarkdown: data.skillsMarkdown,
    experience: data.experience.map((item) => ({ ...item })),
    projects: data.projects.map((item) => ({
      ...item,
      technologies: [...item.technologies],
    })),
    education: { ...data.education },
  }
}

export const resumeData: ResumeData = {
  basics: {
    name: '林知远',
    role: 'AI Agent 工程师',
    phone: '13800000000',
    email: 'lin.zhiyuan@example.com',
    github: 'agent-zy',
    website: 'agent-lab.example.com',
    educationStatus: '硕士 ( 2024 届 )',
    englishName: 'Ethan Lin',
  },
  visibleSections: {
    skills: true,
    experience: true,
    projects: true,
    education: true,
  },
  technologies: ['LangGraph', 'RAG', 'Tool Calling', 'TypeScript', 'Python'],
  skillsMarkdown: `- 熟悉 **LLM Agent** 产品与工程体系，能够围绕任务规划、工具调用、记忆管理、长上下文压缩、多轮对话状态机等模块完成从原型验证到生产落地的端到端开发。
- 掌握 **RAG** 检索增强生成方案，具备文档切分、Embedding 召回、重排、引用溯源、权限过滤与评测集构建经验，能够针对企业知识库场景优化答案准确率与可解释性。
- 熟悉 **LangGraph**、**OpenAI Responses API**、函数调用与结构化输出，能够设计可观测、可回放、可降级的 Agent 工作流，并通过日志、Trace 与离线评测定位失败链路。
- 具备 **TypeScript + React** 前端工程能力，可实现对话式工作台、任务编排面板、流式输出渲染、人工接管与运行记录回放等复杂交互界面。
- 具备 **Python + FastAPI** 后端开发经验，熟悉异步任务队列、向量数据库、PostgreSQL、Redis 缓存与服务端事件流，能够支撑多模型、多租户与高并发推理调用。
- 重视工程质量与安全边界，熟悉 Prompt Injection 防护、工具权限隔离、敏感数据脱敏、模型输出校验与灰度发布流程。`,
  experience: [
    {
      role: 'AI Agent 工程师',
      company: '星河智能科技有限公司',
      period: '2024.07 - 至今',
      bulletsMarkdown: `- 负责企业级 Agent 平台核心链路建设，设计任务拆解、工具路由、执行状态持久化与人工确认机制，支撑客服、运营、研发助手等多场景复用。
- 搭建基于 **RAG + Tool Calling** 的知识问答与业务办理流程，接入工单、CRM、文档库等内部系统，使常见业务问题自动解决率提升至 68%。
- 建立 Agent 评测流水线，覆盖意图识别、工具选择、事实一致性、引用准确性与拒答策略，帮助团队在模型升级前快速发现回归问题。
- 与产品、安全和平台团队协作制定工具权限模型，引入参数白名单、操作二次确认与审计日志，降低自动化执行带来的越权风险。`,
    },
    {
      role: '全栈 AI 应用开发工程师',
      company: '云帆数据实验室',
      period: '2022.08 - 2024.06',
      bulletsMarkdown: `- 参与智能数据分析助手从 0 到 1 开发，负责对话工作台、流式结果展示、图表生成、查询计划解释与历史记录回放等前后端模块。
- 基于 **FastAPI + PostgreSQL + Redis** 实现会话服务、模型调用网关与异步任务调度，支持多模型配置、失败重试和超时降级。
- 优化长文档问答链路，通过结构化切分、混合检索和重排策略将内部测试集命中率从 71% 提升至 86%。
- 沉淀 Prompt 模板、工具协议和调试面板，提升团队排查 Agent 失败原因的效率，缩短新场景接入周期。`,
    },
  ],
  projects: [
    {
      name: '企业流程 Agent 编排平台',
      role: '核心开发者',
      period: '2024.09 - 2026.02',
      technologies: ['LangGraph', 'OpenAI API', 'FastAPI', 'PostgreSQL', 'React', 'TypeScript'],
      bulletsMarkdown: `- 设计多步骤 Agent 工作流 DSL，支持条件分支、工具调用、人工确认、失败重试与运行记录回放，帮助业务团队以配置方式搭建自动化流程。
- 实现模型调用网关，统一处理模型选择、结构化输出校验、Token 统计、成本归因和限流策略，降低多团队接入复杂度。
- 构建前端可视化调试台，支持查看每一步输入输出、工具参数、检索片段与模型响应，显著提升 Agent 调试和评审效率。
- 接入审计日志与权限策略，对高风险工具调用进行二次确认和参数约束，确保自动执行流程可追踪、可回滚。`,
    },
    {
      name: '知识库 RAG 问答助手',
      role: '全栈负责人',
      period: '2023.03 - 2024.08',
      technologies: ['RAG', 'Vector DB', 'Python', 'SSE', 'React', 'Zustand'],
      bulletsMarkdown: `- 建设文档导入、切分、Embedding、召回、重排与引用展示链路，支持产品手册、制度文档和历史工单等多类知识源。
- 设计答案引用与置信度展示组件，在对话界面中同步呈现检索片段来源，帮助用户判断回答依据并快速跳转原文。
- 基于 SSE 实现模型流式输出、检索阶段状态提示和中断控制，提升长答案生成过程的可感知性和可控性。
- 编写离线评测脚本，围绕准确率、引用覆盖率和拒答命中率生成周报，为知识库更新和 Prompt 调整提供依据。`,
    },
  ],
  education: {
    school: '南方科技大学',
    degree: '硕士 | 计算机科学与技术',
    period: '2021.09 - 2024.06',
    note: `- **研究方向**：自然语言处理、智能体系统与人机协同工作流。
- **项目实践**：参与校内科研助手原型建设，负责论文检索、摘要生成、引用整理与实验记录结构化。`,
  },
}
