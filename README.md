<div align="center">

<img src="./assets/logo.png" alt="AI Frontier Forge Logo" width="88" />

# AI Frontier Forge

**面向 AI Agent 工程落地与解决方案咨询的实战知识书房 · 151 万字符全免锁 · 38 节成长学院课 · Stanford CS329Z 全 19 讲 · 35 套 Python 实验 · 零依赖 MCP**

[![Live Site](https://img.shields.io/badge/Live_Site-在线工作台-A84424?style=for-the-badge)](https://atcxigua.github.io/ai-frontier-forge/)
[![Content](https://img.shields.io/badge/Open_Knowledge-68.9_万纯汉字_%2F_151_万字符-3B6E52?style=for-the-badge)](#知识库规模与全量公开资产盘点)
[![Academy](https://img.shields.io/badge/Agent_Academy-38_课_%2B_18_实验-3B6E52?style=for-the-badge)](#agent-成长学院6-阶段-38-课--全量免费免锁开放)
[![Open Course](https://img.shields.io/badge/Stanford_CS329Z-19_讲_%2B_11_实验-6E5E53?style=for-the-badge)](#名校公开课小课堂stanford-cs329z-全-19-讲)
[![Assets](https://img.shields.io/badge/Structured_Assets-435_条全开放-A84424?style=for-the-badge)](#知识库规模与全量公开资产盘点)
[![MCP Ready](https://img.shields.io/badge/MCP_Server-Python_标准库零依赖-241C18?style=for-the-badge)](#10-秒接入-cursor--claude-code零依赖-mcp-server)
[![Sister Project](https://img.shields.io/badge/Sister_Site-BigData_熔炉-A66A1A?style=for-the-badge)](https://github.com/atcXiGua/bigdata-frontier-forge)
[![Code License: MIT](https://img.shields.io/badge/Code-MIT-3B6E52?style=for-the-badge)](./LICENSE)
[![Data License: CC BY-NC 4.0](https://img.shields.io/badge/Data-CC_BY--NC_4.0-A66A1A?style=for-the-badge)](./LICENSE-DATA)

[在线体验工作台](https://atcxigua.github.io/ai-frontier-forge/) · [10 秒接入 IDE (MCP)](#10-秒接入-cursor--claude-code零依赖-mcp-server) · [Agent 成长学院](#agent-成长学院6-阶段-38-课--全量免费免锁开放) · [Stanford CS329Z](#名校公开课小课堂stanford-cs329z-全-19-讲) · [界面实拍预览](#界面与功能预览) · [全量资产盘点](#知识库规模与全量公开资产盘点) · [本地运行](#本地运行方式) · [内容投稿](./CONTRIBUTING.md)

</div>

<p align="center">
  <a href="https://atcxigua.github.io/ai-frontier-forge/">
    <img src="./assets/desktop-overview-latest.png" alt="AI Frontier Forge 暖纸书房桌面端工作台：人文杂志排版、四大核心栏目与六维掌控刻度" width="100%" />
  </a>
</p>

---

## 三类开发者，3 秒直达你的主路径

- **零基础 / 转行体系入门**：直接进入 **Agent 成长学院（6 阶段 38 课全量免锁直读）**，从大白话通识一路手搓 ReAct、混合 RAG、Python MCP Server 与 Golden Eval 作品集，再进 **S5 12 节旗舰图文深讲（48 张内联架构图）** 攻克一线面试深水题；也可配合 **Stanford CS329Z 全 19 讲零门槛精读与 11 套零依赖实验** 夯实底层体系。
- **在职工程师 / 查架构与避坑**：免登录检索 **435 条 L0~L3 全量公开结构化实战资产 + 4 张交互 SVG 架构图解 + 生产场景知识图谱（2 路径 6 阶 81 条实战锦囊 + 6 套单文件实验包）**，或通过内置 `mcp_server.py` 直接挂载进 Cursor / Claude Code 实时审代码查避坑。
- **求职冲刺 / 模拟面试自测**：一键抽取 **158 道 L0~L3 真实工程与咨询场景题** 进入双栏演练室，支持免 Key 对照采分点自评，或本地自备兼容 API 体验多轮高压追问，学习进度支持单文件 JSON 跨设备备份恢复。

---

## 10 秒接入 Cursor / Claude Code（零依赖 MCP Server）

仓库根目录自带纯 Python 3.10+ 标准库实现的 [`mcp_server.py`](./mcp_server.py)（**零 `pip install` 第三方依赖、零网络外发**），可将本地公开知识库直接变成 AI 编程助手的随身生产避坑与模板检索工具。

克隆仓库后，在项目的 `.cursor/mcp.json` 或 Claude Code 配置中加入（将 `<repo-dir>` 替换为你的本地克隆目录）：

```json
{
  "mcpServers": {
    "ai-frontier-forge": {
      "command": "python",
      "args": ["<repo-dir>/mcp_server.py"]
    }
  }
}
```

接入后即可在编辑器对话中直接调用 4 个原生工具：
- `forge_audit_pitfalls`：根据当前正在编写的 Agent / RAG / 工具调用代码摘要，匹配一线大厂生产故障根因、架构级解法与确定性验收指标（`verification_anchor`）；
- `forge_search`：支持 30+ 组中英双语技术同义词（如搜 `幻觉` 同步召回 `grounding / hallucination`，搜 `工具调用` 同步召回 `tool calling`）跨题库、提示词、避坑、图解与实战课检索；
- `forge_get_asset`：按 ID 拉取完整可复用提示词模板、课节可运行 Python 代码及原文出处链接；
- `forge_overview`：查看六大工程专题分布、公开资产规模与最新一期前沿精粹特刊摘要。

---

## Agent 成长学院（6 阶段 38 课 · 全量免费免锁开放）

拒绝一上来黑盒调包，采用 **「手搓原理优先 + 图文工程深讲 + AI 结对实战」**，统一 **OpenAI 兼容接口 + `.env` 国内直连低门槛配置**，前 5 阶段围绕同一个项目从 `v0.1` 连续迭代到 `v1.0` 开源作品集，Stage 5 聚焦 2026 一线高频深水面试专题：

| 阶段 | 核心主题 | 课节与开放状态 | 阶段实战里程碑 |
| :--- | :--- | :---: | :--- |
| **Stage 0** | **零基础通识启蒙**（0 代码门槛：Token / 幻觉 / Prompt / RAG / Agent / MCP 与工具权限 / Eval / 推理与多模态选型） | **8 课（全量免锁）** | 听懂 95% 行业对话 + 配套 L0 白话练习 |
| **Stage 1** | **编程前置与 API 起步**（虚拟环境 / `.env` / 核心 Python / 流式接口 / 零框架本地函数调用 / 50 行本地笔记带出处问答） | **6 课（全量免锁）** | **里程碑 v0.1**：多轮流式 CLI 助手（窗口裁剪 + Token 核算） |
| **Stage 2** | **原生单 Agent 核心工程**（Pydantic 强类型结构化输出 / Tool Calling 协议 / 60 行手搓原生 ReAct 循环） | **4 课（全量免锁）** | **里程碑 v0.2**：带路径沙箱与人工审批（HITL）的研究 Agent |
| **Stage 3** | **进阶工程支柱**（BM25+向量混合检索与 RRF 融合 / 滚动摘要双层记忆 / 标准 Python MCP Server / 多角色独立质检编排） | **4 课（全量免锁）** | **里程碑 v0.3**：Router + 混合 RAG + 独立上下文质检闭环 |
| **Stage 4** | **量化评测、生产护栏与求职冲刺**（Golden Eval 自动化基准 / 链路追踪与分级路由降本 / 开源作品集包装 / 14 天面试突击） | **4 课（全量免锁）** | **终极里程碑 v1.0**：带真实评测报表的作品集与 STAR 简历 |
| **Stage 5** | **2026 旗舰图文面试专题**（主流 Harness 解剖 / SDD 规格驱动 / 断点续跑 / Java & Go 选型 / 前缀缓存算账 / 安全沙箱 / 死循环防护等） | **12 课（全量免锁）** | **图文并茂深水通关**：15 万纯汉字叙事长文 + 48 张内联架构图/对比图 |

- **实验零门槛交付**：每节代码实验课均提供 **一键复制源码**、**单文件 `.py` 脚本下载**、**Colab 云端笔记本试跑直跳**、终端预期输出对照、微任务勾选清单与新手常见报错排查卡。
- **AI 结对导师卡**：每课配套苏格拉底式结对导师提示词，粘贴至任意大模型对话窗口即可获得一步一停的代码走读与纠错引导。

---

## 名校公开课小课堂（Stanford CS329Z 全 19 讲）

独立多课程精读馆，首发 **Stanford CS329Z《Engineering AI Agents》（Fall 2026）** 全 7 大模块 19 讲全量完结免锁开放：
- **零门槛长文精讲（16.2 万纯汉字 / 36.6 万字符）**：16 节系统主课 + 3 场工业界嘉宾课全覆盖，贴合原版课件链路，用生活化类比与工程拆解讲透记忆、工具编排、评测、沙箱与生产落地；
- **进阶折叠区 + 11 套零依赖 Mini-Lab**：50 篇原版学术论文深读与 11 套纯标准库可运行 Python 实验收纳于可选折叠区，不打断新手阅读节奏，同时满足工程师动手实跑需求。

---

## 核心工程与交互特性

- **全新「暖纸书房」双主题阅读体验**：采用人文杂志排版、大留白暖纸亮色（默认）与深夜暖书房暗色一键切换；桌面端极简顶栏 + 按需索引抽屉，手机端配备 **单手拇指区固定底部 5 格导航**、原生圆角 Bottom Sheet 筛选器与系统右滑逐层返回防误退。
- **全站统一零依赖 Markdown / 公式 / 代码高亮阅读引擎**：题库参考答案、模拟面试点评与 PDF 打印、名校公开课、成长学院深度笔记、场景图谱与 AI 助教统一接入同一套解析器，原生支持多级嵌套列表、GFM 表格对齐、论文斜体、防美元金额误伤的行内数学公式、ASCII 架构图不折行横向滚动，以及双主题多语言代码高亮与一键复制。
- **诚实溯源双门禁（HTTP 实测可达 + 无外部原文如实告知）**：所有外部提炼资产均绑定实测可达的原始链接（`source_url`）与关键原文引述（`evidence_quote`），不收录或搬运第三方全文；站内原创课程与综合整理内容通过独立协议物理隔离并显式标注告知，绝不伪造外链。
- **中英双语检索 + 跨类型关联图谱**：前端与本地 MCP 共享 30+ 组中英技术同义词扩展与标题权重排序，支持 `Ctrl+K` 全局秒跳，详情抽屉底部自动计算同源精炼与共现标签关联推荐。
- **零后端双栏模拟面试训练台**：
  - **免 Key 模式**：3 分钟倒计时、核心采分点逐项勾选计分、一键复制结构化评审提示词；
  - **可选 BYOK 直连模式**：API Key 仅保存在当前浏览器 `localStorage`，支持多轮追问、逐维打分、Markdown 报告导出与白底 PDF 打印。
- **全站本地学习状态一键备份与恢复**：支持将刷题掌握度、38 课与 19 讲打卡进度、收藏夹、个人笔记与面试归档一键导出为 `.json` 跨设备迁移（自动剥离本地 API Key 防误传泄漏）。

---

## 界面与功能预览

### 1. 「暖纸书房 × 深夜暖书房」双主题桌面工作台与 38 课成长学院
低文字密度的大留白书房首页，左侧为深夜暖书房暗色模式实拍，右侧为 6 阶段 38 课 Agent 成长学院全景路线。

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="./assets/desktop-overview-dark.png" alt="深夜暖书房暗色模式桌面首页" width="100%" />
      <br />
      <sub><b>深夜暖书房（暗色主题）</b> · 深暖炭咖护眼底色与低疲劳排版</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/agent-academy-desktop.png" alt="Agent 成长学院 6 阶段 38 课桌面端实拍" width="100%" />
      <br />
      <sub><b>Agent 成长学院（6 阶段 38 课全量免锁）</b> · 四档起点分流与作品集主线</sub>
    </td>
  </tr>
</table>

### 2. 全开放动态交互 SVG 架构图解 × 双栏模拟面试训练台
左侧为全量公开的交互式 SVG 架构图（支持自动播放 5 阶段数据流与点击任意节点查看设计红线）；右侧为默认抽取工程真题的沉浸式双栏演练室。

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="./assets/architecture-diagram.png" alt="全开放交互式动态 SVG 架构图解" width="100%" />
      <br />
      <sub><b>动态交互式 SVG 架构图解（全量公开）</b> · 自动播放阶段数据流与节点红线解析</sub>
    </td>
    <td align="center" width="50%">
      <img src="./assets/interview-studio.png" alt="沉浸式双栏 AI 模拟面试训练台" width="100%" />
      <br />
      <sub><b>沉浸式双栏模拟面试训练台</b> · 真实场景抽题 + 采分点自评 + 多轮追问</sub>
    </td>
  </tr>
</table>

### 3. 移动端单手自适应交互与一手原文溯源实拍
专为手机单手浏览打磨：极简 54px 顶栏、拇指区底部 5 格导航、38 课起点切换器，以及每条外部资产底部的原文引述与官方出处核验区。

<table align="center">
  <tr>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-overview-latest.png" alt="移动端暖纸书房首页与底部 5 格导航" width="100%" />
      <br />
      <sub><b>移动端暖纸首页</b><br />零横向溢出 · 底部 5 格单手直达</sub>
    </td>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-academy-latest.png" alt="移动端 Agent 成长学院 38 课分流" width="100%" />
      <br />
      <sub><b>Agent 成长学院（38 课）</b><br />S0 / S2 / S4 / S5 四档起点分流</sub>
    </td>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-source-quote.png" alt="移动端一手原文摘录与出处溯源" width="100%" />
      <br />
      <sub><b>一手原文溯源抽屉</b><br />原文依据引述与官方出处核验</sub>
    </td>
  </tr>
</table>

---

## 知识库规模与全量公开资产盘点

本仓库所有公开知识与工具 **100% 免登录、免密钥解锁开放**，以下每一项统计均直接对应本仓库 `data/*.json` 与静态源码实测结果：

### 全站内容体量快照

| 盘点维度 | 实测公开总量 | 核心构成 |
| :--- | :--- | :--- |
| **结构化正文体量** | **68.9 万纯汉字 / 151.6 万字符** | 另含 **10.1 万** 英文技术词与代码标识符，体量相当于 2~3 本系统工程专著 |
| **可运行代码实验** | **35 套零依赖 Python 实验** | Agent 成长学院 18 套 + Stanford CS329Z 11 套 + 生产场景知识图谱 6 套（均支持本地直跑 / Colab） |
| **矢量与交互图解** | **52 张架构与对比图** | 48 张内联矢量视觉图块（流程图/分层/柱状/正反对照）+ 4 张分步动态交互 SVG 架构图 |
| **结构化实战资产** | **435 条 L0~L3 全开放资产** | 158 道真题（L0 22 / L1 23 / L2 70 / L3 43）+ 137 套提示词 + 136 条避坑（含 100 条高危）+ 4 张图解 |
| **零构建工程交付** | **约 2.05 万行纯原生代码** | 27 个零依赖原生 JS（11,099 行）+ 3 个双主题 CSS（8,657 行）+ 444 行纯标准库本地 MCP Server |

### 分模块公开资产明细

| 资产形态 | 公开规模（100% 免锁） | 正文体量（汉字 / 字符） | 关键配套与覆盖内容 | 数据文件 |
| :--- | :---: | :---: | :--- | :--- |
| **Agent 成长学院** | **38 课（6 阶段）** | 15.0 万 / 31.3 万 | S0~S4 26 节手搓课（18 套实验）+ S5 12 节旗舰深讲（48 张内联图块） | `data/lessons.json` |
| **名校公开课小课堂** | **19 讲（7 模块）** | 16.2 万 / 36.6 万 | Stanford CS329Z 全量完结 + 11 套免 Key Mini-Lab + 50 篇官方论文原材 | `data/open_courses.json` |
| **行业场景题库** | **158 题（L0~L3）** | 16.4 万 / 33.2 万 | 工程(71) / 双修(65) / 咨询(22)，含采分点、连环追问与踩坑对照 | `data/questions.json` |
| **实战提示词库** | **137 套（L0~L2）** | 10.7 万 / 24.2 万 | 生产级可复用结构化模板、变量清单、常见反例与调优建议 | `data/prompts.json` |
| **生产避坑指南** | **136 条（100 高危）** | 6.5 万 / 14.2 万 | 线上故障现象、底层根因、踩坑反例、架构级解法与确定性验收锚点 | `data/pitfalls.json` |
| **场景知识图谱** | **2 路径 · 6 场景 · 8 节点** | 3.6 万 / 10.6 万 | 26 个主干步骤 + **81 条实战锦囊** + 6 套实验包 + 33 术语卡 / 16 权衡 / 24 失效模式 | `data/scenario_paths.json` · `data/knowledge_nodes.json` |
| **交互架构图解** | **4 张动态 SVG** | 0.6 万 / 1.5 万 | 每张含 5 节点拓扑与 5 演进阶段动效，支持节点点击逐层剖析 | `data/diagrams.json` |
| **前沿精粹特刊** | **5 期周报** | 聚合索引 | 覆盖 **62 篇** 去重一手高密度溯源原文、每周趋势洞察与必刷清单 | `data/digests.json` |

- **来源阵营分布（435 条公开资产）**：前沿研究者 & 社区（99）· OpenAI / GPT（80）· 站内通识与入门实验配套（70）· Anthropic / Claude（65）· Google / Gemini（61）· arXiv 前沿论文（60）
- **六大工程专题（435 条公开资产）**：Eval 评测与可靠性（95）· Agent 编排与工作流（91）· 选型架构与咨询 ROI（91）· RAG 与上下文工程（58）· Prompt 工程（58）· MCP 与工具集成（42）

---

## Frontier Forge 知识熔炉系列

两套站点基于同源零构建静态引擎构建，共享统一交互标准与诚实原文溯源门禁：

| 赛道站点 | 核心定位 | 代表内容与工程能力 | 公开仓库 / 在线站 |
| :--- | :--- | :--- | :--- |
| **AI Frontier Forge**（当前） | AI 应用 / Agent 工程落地 × 解决方案咨询 | 38 课成长学院 · CS329Z 19 讲 · 435 条全开放资产 · 场景图谱 · 交互架构图 · 零依赖 MCP Server · 双栏模拟面试台 | [GitHub](https://github.com/atcXiGua/ai-frontier-forge) · [在线访问](https://atcxigua.github.io/ai-frontier-forge/) |
| **BigData Frontier Forge** | 国内大厂大数据工程研发 × 湖仓与数据治理架构 | 4 大标杆落地项目库 · 工程计算器实验室 · 12 节实战学院 · 108 条结构化资产 · 6 张专题动态图解 | [GitHub](https://github.com/atcXiGua/bigdata-frontier-forge) · [在线访问](https://atcxigua.github.io/bigdata-frontier-forge/) |

---

## 本地运行方式

本仓库为纯静态站点（零构建工具、零后端服务），前端通过 `fetch('./data/*.json')` 加载数据。

> **注意**：由于浏览器安全策略限制，**请勿通过 `file://` 直接双击 `index.html` 打开**，请在克隆目录启动任意本地 HTTP 服务：

```bash
git clone https://github.com/atcXiGua/ai-frontier-forge.git
cd ai-frontier-forge
python -m http.server 8000
```

随后在浏览器打开 `http://127.0.0.1:8000/` 即可使用全部功能；如需接入 Cursor 或 Claude Code，直接指向同目录下的 `mcp_server.py` 即可。

---

## 内容来源与开源协议

- **来源与引用原则**：外部精读资产均保留原始出处链接（`source_url`）与简短原文依据引述（`evidence_quote`），**不收录或分发第三方文章全文**。深入阅读请点击条目底部链接访问原作者页面。
- **双层授权协议**：
  - **前端与本地 MCP Server 代码**：采用 [MIT License](./LICENSE) 开源。
  - **整理后的结构化知识库与课程数据（`data/*.json`）**：采用 [Creative Commons Attribution-NonCommercial 4.0 International (CC BY-NC 4.0)](./LICENSE-DATA) 授权——欢迎个人学习、技术分享与署名非商业引用，禁止未经授权的商业搬运与售卖。

---

## 参与贡献与更多文档

- **推荐一手好文或反馈纠错**：欢迎通过 [内容投稿 Issue](./.github/ISSUE_TEMPLATE/content-submission.yml) 提交官方工程博客、论文实践或生产避坑案例，详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。
- **架构设计概览**：请参阅 [ARCHITECTURE.md](./ARCHITECTURE.md)。
- 如果这个实战学院、公开课精讲、避坑库或本地 MCP 工具对你的项目开发与面试准备有帮助，欢迎点亮右上角 **Star** 支持持续迭代。
