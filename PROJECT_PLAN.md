# LangLearn Pro — 项目计划书

> 生成日期: 2026-06-17  
> 基于学术研究驱动的英语学习平台，覆盖语法、词汇、阅读、口语、写作、听力六大模块

---

## 一、项目概况

| 项目 | 说明 |
|---|---|
| **名称** | LangLearn Pro |
| **技术栈** | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zustand 5 |
| **架构** | 纯前端 SPA + Next.js API Routes (LLM 代理) |
| **核心依赖** | Web Speech API (TTS/ASR) · OpenAI-compatible LLM API · Unsplash (图片) |

---

## 二、模块功能矩阵

### 2.1 语法模块 (Grammar)

| 功能 | 说明 | 学术依据 |
|---|---|---|
| 17 个语法点 (A1-C1) | Be 动词、冠词、时态、被动、情态、从句、虚拟、倒装等 | CEFR 分级 |
| 5 种视图模式 | 详情 / 语法树 / 时态线 / 对比 / 路线图 | Dual Coding 理论 |
| 2 种练习模式 | 选择题 + 改错题 | Testing Effect |
| 间隔复习计划 | 基于艾宾浩斯遗忘曲线，1/3/7/14/30 天间隔 | Kryukova et al. (2024) η²=0.63 |
| 交错混合练习 | 跨语法点随机抽题 | Schweppe et al. (2025) Discriminative Contrast |
| 发现式学习 | 6 个核心难点的归纳对比 | Inductive Learning |
| 不规则动词训练 | 70+ 动词三态练习 + 连击追踪 | Retrieval Practice |
| 语法公式速查表 | 38 条公式 (11 分类) + 造句模式 | Worked Examples 理论 |
| 5 级掌握度追踪 | 灰/红/金/绿 4 色标记 + 百分比 | Mastery Learning |
| AI 语法答疑 | 多轮对话 + 上下文记忆 | Socratic Method |

**组件文件：**
- `src/app/learn/grammar/page.tsx` — 主页面
- `src/components/GrammarTree.tsx` — 语法体系树
- `src/components/TenseTimeline.tsx` — 12 时态时间线
- `src/components/GrammarDiscovery.tsx` — 发现式学习
- `src/components/GrammarLadder.tsx` — 21 步学习路线图
- `src/components/GrammarFormulas.tsx` — 公式速查表
- `src/components/GrammarReview.tsx` — 间隔复习计划
- `src/components/InterleavedQuiz.tsx` — 交错混合练习
- `src/components/IrregularVerbTrainer.tsx` — 不规则动词训练
- `src/app/api/grammar/route.ts` — AI 语法 API

---

### 2.2 词汇模块 (Vocabulary)

| 功能 | 说明 | 学术依据 |
|---|---|---|
| 6 种学习模式 | 闪卡 / 拼写 / 配对 / 填空 / 听辨 / 强化 | Dual Coding (d=1.17), Retrieval Practice (d=0.54) |
| SM-2 间隔重复 | 易度+间隔自适应调度 | Kim & Webb (2022) g=0.74 |
| 5 种筛选器 | 全部 / 待复习 / 新词 / 薄弱 / 已掌握 | — |
| 批量导入 | 预设词库 (CET-4/IELTS/商务/旅行 64 词) + 文本/CSV/文件上传 (.txt/.docx) | — |
| 词汇关系 | 近义词/反义词/词根词缀 | Semantic Network 理论 |
| 词汇量测试 | Paul Nation VST 范式 50 题 | Nation (2012) |
| AI 词汇拓展 | LLM 生成例句/搭配/记忆技巧/词族 | Elaborative Processing |
| 4 格式导出 | CSV / Anki / JSON / Markdown | — |
| 每日目标 + 打卡 | 目标设定 (10-100) + 连续天数 | Gamification 元分析 |
| 7 日复习柱状图 | 可视化复习量 | — |

**组件文件：**
- `src/app/learn/vocabulary/page.tsx` — 主页面
- `src/components/VocabStats.tsx` — SM-2 仪表盘
- `src/components/VocabImport.tsx` — 批量导入
- `src/components/WordNetwork.tsx` — 词汇关系
- `src/components/VocabTest.tsx` — 词汇量测试
- `src/components/WordEnrich.tsx` — AI 词汇拓展
- `src/components/VocabExport.tsx` — 导出

**数据：** `src/lib/store.ts` — Zustand store (VocabWord, addWords, SM-2 算法)

---

### 2.3 阅读模块 (Reading)

| 功能 | 说明 | 学术依据 |
|---|---|---|
| AI 生成文章 | 自定义主题/难度/字数 | LLM 内容生成 |
| 智能词汇标注 | 绿/橙/红 3 色标记已知词 | Yang (2024) d=0.73, L1 gloss |
| CEFR 分级 | 文章难度标签 + 等级条 | Zhang & Lu (2024) ML 82.6% |
| 个性化难度推荐 | 基于词汇量推荐适合级别 | Lee et al. (2024) 77.6% |
| AI 摘要对比 | 写摘要 → AI 摘要 → 对比 | Elaborative Processing |
| 多级别同主题 | AI 生成 A2/B1/C1 三版本 | Text Simplification |
| 引导式精读 | 逐段展示 + 必须翻页 | Metacognitive Monitoring |
| 5 维朗读评分 | 音素/完整/流利/韵律/清晰度 | Chau & Huensch (2025), GOPT, IELTS |
| 3 种测验模式 | 选择/判断/填空 | Testing Effect |
| 双语对照 | AI 翻译 + 左右对照 | Contrastive Analysis |
| 句子专注模式 | 一次一句全屏暗色 | Attention Focus |
| 全文 TTS 听读 | Web Speech API 全文播放 | Dual Channel |
| 计时阅读 | 秒表 + WPM 计算 | Fluency Training |
| 连续打卡 | 每日阅读 streak | Gamification |
| 阅读统计面板 | CEFR/推荐/WPM/7日图 | — |

**组件文件：**
- `src/app/learn/reading/page.tsx` — 主页面
- `src/components/SmartPopup.tsx` — 智能词汇弹窗 (配图+发音+状态)
- `src/components/ReadingStats.tsx` — CEFR + 推荐 + 进度
- `src/components/ReadingAloud.tsx` — 5 维朗读评分
- `src/app/api/reading/route.ts` — AI 文章生成 API

---

### 2.4 口语模块 (Speaking)

| 功能 | 说明 |
|---|---|
| 跟读模式 | Web Speech 识别 → 序列对齐 → 5 维评分 |
| 自由模式 | 自由表达 → 词汇丰富度 + 流利度评分 |
| 5 维评分模型 | 音素准确度 35% + 完整度 20% + 流利度 20% + 韵律 15% + 清晰度 10% |
| 词级对齐可视化 | 正确/近似/错误/遗漏 4 色标记 |
| 音素词典 | 80+ 词音素词典 + 规则音素猜测器 |
| CEFR 分级 | A1-C1+ 等级徽章 |
| 浏览器 TTS 示范 | 点击听标准发音 |
| 实时音量波形 | AudioContext 可视化 |

**组件文件：**
- `src/app/learn/speaking/page.tsx` — 主页面

---

### 2.5 写作模块 (Writing)

| 功能 | 说明 |
|---|---|
| AI 批改 | 5 维评分 (语法/词汇/连贯/任务/地道性) |
| 3 种写作题型 | 议论文/商务邮件/学术摘要 |
| 具体修改建议 | 原文 → 修正 + 解释 |
| 范文对比 | 原文 vs AI 参考范文 |
| 文本选择查词 | SmartPopup 集成 |

**组件文件：**
- `src/app/learn/writing/page.tsx` — 主页面
- `src/app/api/writing/route.ts` — AI 批改 API

---

### 2.6 听力模块 (Listening)

| 功能 | 说明 |
|---|---|
| 分级听力材料 | 3 个预设片段 (A2/B1/B2) |
| TTS 播放 + 变速 | 0.5x-1.25x 速度控制 |
| 逐词高亮 | 同步发音位置高亮当前词 |
| 听写模式 | 逐句听写 + 差异对比 |
| TED 演讲导入 | URL 抓取 TED 演讲文本 |
| 随机出题 | 基于演讲内容自动生成选择题 |

**组件文件：**
- `src/app/learn/listening/page.tsx` — 主页面
- `src/lib/ted-data.ts` — TED 数据 + 题目生成
- `src/app/api/ted/route.ts` — TED 抓取 API

---

### 2.7 翻译模块 (Translation)

| 功能 | 说明 |
|---|---|
| 12 种语言互译 | 中/英/日/法/德/西/韩/俄/葡/阿/意/泰 |
| 多引擎对比 | 同时调用 API 对比结果 |
| 术语库 | 自定义术语优先翻译 |
| 翻译记忆 | 历史译文复用 |
| 文本选择查词 | SmartPopup 集成 |

**组件文件：**
- `src/app/learn/translation/page.tsx` — 主页面
- `src/app/api/translate/route.ts` — 翻译 API

---

### 2.8 对话模块 (Conversation)

| 功能 | 说明 |
|---|---|
| 4 种场景 | 咖啡店/面试/酒店/医生 |
| AI 角色扮演 | LLM 驱动多轮对话 |
| 文本选择查词 | SmartPopup 集成 |

**组件文件：**
- `src/app/learn/conversation/page.tsx` — 主页面
- `src/app/api/conversation/route.ts` — 对话 API

---

### 2.9 其他模块

| 模块 | 文件 | 说明 |
|---|---|---|
| 发音训练 | `src/app/learn/pronunciation/page.tsx` | 最小对立对 + 发音识别 |
| 模拟考试 | `src/app/learn/exam/page.tsx` | 3 段计时考试 |
| 学习游戏 | `src/app/games/page.tsx` | 6 款游戏 (Wordle/打字/搜索/记忆/猜词/问答) |
| 每日挑战 | `src/app/daily-challenge/page.tsx` | 每日 5 题 |
| 教师看板 | `src/app/teacher/page.tsx` | 学生数据概览 |
| API Hub | `src/app/api-hub/page.tsx` | API 管理 |
| 仪表盘 | `src/app/dashboard/page.tsx` | 学习统计总览 |
| 错题本 | `src/app/learn/mistakes/page.tsx` | 跨模块错题汇总 |
| 设置 | `src/app/settings/page.tsx` | LLM 配置/个人资料 |
| 全局搜索 | `src/components/GlobalSearch.tsx` | Ctrl+K 搜索 |

---

## 三、核心共享组件

| 组件 | 路径 | 功能 |
|---|---|---|
| SmartPopup | `src/components/SmartPopup.tsx` | 智能词汇弹窗 (释义+配图+发音+状态) |
| SimulationBadge | `src/components/SimulationBadge.tsx` | API 连接状态指示器 |
| Navbar | `src/components/Navbar.tsx` | 顶部导航 |
| Sidebar | `src/components/Sidebar.tsx` | 侧边栏 |
| Toast | `src/components/Toast.tsx` | 通知提示 |
| ErrorBoundary | `src/components/ErrorBoundary.tsx` | 错误边界 |

---

## 四、Zustand Store 数据结构

```typescript
// src/lib/store.ts
interface AppState {
  user: User | null;
  isLoggedIn: boolean;
  vocabWords: VocabWord[];          // 词汇库
  todayReviewed: number;           // 今日复习数
  vocabDailyGoal: number;          // 每日目标
  vocabStreakData: {date,count}[]; // 打卡数据
  learningStats: {...};            // 学习统计
  customLLM: CustomLLMConfig;      // LLM 配置
  mistakes: Mistake[];             // 错题本
  achievements: Achievement[];     // 成就
  learningPath: LearningPath[];    // 学习路径
  apiConfigs: ApiConfig[];         // API 管理
  plugins: Plugin[];               // 插件
}
```

---

## 五、API 路由

| 路由 | 功能 | 需要配置 |
|---|---|---|
| `/api/grammar` | 语法答疑 (上下文记忆) | LLM API |
| `/api/reading` | AI 生成文章 | LLM API |
| `/api/writing` | AI 批改 (结构化 JSON) | LLM API |
| `/api/translate` | 多语言翻译 | LLM API |
| `/api/conversation` | 场景对话 | LLM API |
| `/api/weekly-report` | 周报生成 | LLM API |
| `/api/youtube` | YouTube 视频信息 | 无需 |
| `/api/ted` | TED 演讲抓取 | 无需 |
| `/api/export` | 数据导出 | 无需 |

---

## 六、学术研究依据汇总

| 理论/研究 | 应用模块 |
|---|---|
| Dual Coding Theory (Paivio) | 闪卡配图、TTS+文字 |
| Spaced Repetition (Ebbinghaus; Kim & Webb 2022 g=0.74) | 词汇 SM-2、语法间隔复习 |
| Retrieval Practice (Wang & Wu 2024 d=0.54) | 拼写、填空、改错 |
| Multimodal Glossing (Yang 2024 d=0.73; Mahdi 2024 g=0.63) | 阅读智能标注 |
| Discriminative Contrast (Schweppe et al. 2025) | 语法交错练习 |
| FICA Model (Chau & Huensch 2025) | 朗读/口语 5 维评分 |
| GOPT (Gong et al. 2022) | 多维度发音评估 |
| IELTS Band Descriptors | 发音评分标准 |
| CEFR Text Classification (Zhang & Lu 2024 82.6%) | 阅读分级 |
| Inductive Learning | 语法发现式学习 |
| Metacognitive Strategies (Mohammadi et al. 2023) | 读后反思、精读模式 |
| Gamification (Pradheepa et al. 2025) | 打卡、streak、成就 |
| Testing Effect | 多题型测验 |

---

## 七、待实施项

### 高优先级
- [ ] 写作模块增强 (写作模板库、词汇丰富度分析、写作历史追踪)
- [ ] 听力模块增强 (YouTube 字幕集成、听力进度统计)
- [ ] 对话模块增强 (语音对话、对话评分反馈)
- [ ] 后端服务对接 (用户认证、数据同步、云端存储)
- [ ] 移动端适配优化

### 中优先级
- [ ] 写作词汇分析 (已学词汇使用率、词汇多样性指数)
- [ ] 多人竞赛 (词汇 PK、语法竞速)
- [ ] 发音训练增强 (音素级反馈、口型示范)
- [ ] 内容推荐引擎 (基于弱点的个性化推荐)
- [ ] 数据导出/导入 (跨设备同步)

### 低优先级
- [ ] 社交功能 (学习小组、讨论区)
- [ ] 离线模式 (PWA)
- [ ] 多语言 UI (中/英/日)
- [ ] 无障碍优化 (屏幕阅读器)
- [ ] 性能优化 (代码分割、懒加载)

---

## 八、文件树

```
langlearn-pro/
├── PROJECT_PLAN.md          ← 本文件
├── AGENTS.md
├── CLAUDE.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── src/
│   ├── app/
│   │   ├── api/              (9 个 API 路由)
│   │   ├── learn/            (12 个学习模块)
│   │   ├── games/            (游戏中心)
│   │   ├── daily-challenge/  (每日挑战)
│   │   ├── dashboard/        (仪表盘)
│   │   ├── settings/         (设置)
│   │   ├── teacher/          (教师看板)
│   │   ├── api-hub/          (API 管理)
│   │   ├── extensions/       (插件市场)
│   │   └── login/            (登录)
│   ├── components/           (17 个共享组件)
│   ├── lib/
│   │   ├── store.ts          (Zustand store)
│   │   ├── llm-client.ts     (LLM 客户端)
│   │   └── ted-data.ts       (TED 数据)
│   └── styles/
└── public/
```

---

## 九、术语对照

| 中文 | 英文/缩写 |
|---|---|
| 间隔重复 | Spaced Repetition (SRS) |
| 检索练习 | Retrieval Practice |
| 交错练习 | Interleaved Practice |
| 双编码理论 | Dual Coding Theory |
| 多模态注释 | Multimodal Glossing |
| 可理解度/可理解性/口音强度/流利度 | FICA (Fluency, Intelligibility, Comprehensibility, Accentedness) |
| 发音正确率 | Goodness of Pronunciation (GOP) |
| 音素准确度/完整度/流利度/韵律/清晰度 | 5-Dimension Scoring |
| 欧洲语言共同参考框架 | CEFR (A1-C2) |
| 间隔重复算法 | SM-2 (SuperMemo 2) |
| 国际英语语言测试系统 | IELTS |
| 言语合成/识别 | TTS (Text-to-Speech) / ASR (Automatic Speech Recognition) |
