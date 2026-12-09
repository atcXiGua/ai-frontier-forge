<div align="center">

<img src="./assets/logo.png" alt="AI Frontier Forge Logo" width="88" />

# AI Frontier Forge

**面向 AI Agent 工程落地与解决方案咨询的实战知识工作台 · 26 节常青系统课 · 零依赖本地 MCP Server**

[![Live Site](https://img.shields.io/badge/Live_Site-在线工作台-4f46e5?style=for-the-badge)](https://atcxigua.github.io/ai-frontier-forge/)
[![Academy](https://img.shields.io/badge/Agent_Academy-22%2F26_课公开免锁-10b981?style=for-the-badge)](#agent-成长学院5-阶段-26-节常青课)
[![Assets](https://img.shields.io/badge/Structured_Assets-369_条精粹-0ea5e9?style=for-the-badge)](#知识库规模与开放边界)
[![MCP Ready](https://img.shields.io/badge/MCP_Server-Python_标准库零依赖-6366f1?style=for-the-badge)](#10-秒接入-cursor--claude-code零依赖-mcp-server)
[![Sister Project](https://img.shields.io/badge/Sister_Site-BigData_熔炉-f59e0b?style=for-the-badge)](https://github.com/atcXiGua/bigdata-frontier-forge)
[![Code License: MIT](https://img.shields.io/badge/Code-MIT-10b981?style=for-the-badge)](./LICENSE)
[![Data License: CC BY-NC 4.0](https://img.shields.io/badge/Data-CC_BY--NC_4.0-f59e0b?style=for-the-badge)](./LICENSE-DATA)

[在线体验工作台](https://atcxigua.github.io/ai-frontier-forge/) · [10 秒接入 IDE (MCP)](#10-秒接入-cursor--claude-code零依赖-mcp-server) · [Agent 成长学院](#agent-成长学院5-阶段-26-节常青课) · [界面实拍预览](#界面与功能预览) · [规模与开放边界](#知识库规模与开放边界) · [本地运行](#本地运行方式) · [内容投稿](./CONTRIBUTING.md)

</div>

<p align="center">
  <a href="https://atcxigua.github.io/ai-frontier-forge/">
    <img src="./assets/desktop-overview-latest.png" alt="AI Frontier Forge 桌面端工作台：三路身份分流、六维掌握度雷达与 26 课成长学院" width="100%" />
  </a>
</p>

---

## 三类开发者，3 秒直达你的主路径

- **零基础 / 转行体系入门**：直接进入 **Agent 成长学院（S0 → S3 共 22 节公开实战课免密钥直读）**，从大白话通识一路手搓 ReAct、混合 RAG 与 Python MCP Server，每课支持一键下载 `.py` 源码或跳转 Colab 云端免配置试跑。
- **在职工程师 / 查架构与避坑**：免登录检索 **211 条公开 L0~L2 结构化实战资产 + 全部 3 张动态交互 SVG 架构图解**（提炼自 Anthropic、OpenAI、Google、Hugging Face 等 53 篇一手工程文章与真实生产复盘），或通过内置 `mcp_server.py` 直接挂载进 Cursor / Claude Code 审代码。
- **求职冲刺 / 模拟面试自测**：一键抽取 **L1/L2 真实工程与咨询场景题** 进入双栏演练室，支持免 Key 对照采分点自评，或本地自备兼容 API 体验多轮高压追问，学习进度支持单文件 JSON 跨设备备份恢复。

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

## Agent 成长学院（5 阶段 26 节常青课）

拒绝一上来黑盒调包，采用 **「手搓原理优先 + AI 结对实战」**，统一 **OpenAI 兼容接口 + `.env` 国内直连低门槛配置**，围绕同一个项目从 `v0.1` 连续迭代到 `v1.0` 开源作品集：

| 阶段 | 核心主题 | 课节与开放状态 | 阶段实战里程碑 |
| :--- | :--- | :---: | :--- |
| **Stage 0** | **零基础通识启蒙**（0 代码门槛：Token / 幻觉 / Prompt / RAG / Agent / MCP 与工具权限 / Eval / 推理与多模态选型） | **8 课（公开免锁）** | 听懂 95% 行业对话 + 配套 50 条 L0 白话练习 |
| **Stage 1** | **编程前置与 API 起步**（虚拟环境 / `.env` / 核心 Python / 流式接口 / 零框架本地函数调用 / 50 行本地笔记带出处问答） | **6 课（公开免锁）** | **里程碑 v0.1**：多轮流式 CLI 助手（窗口裁剪 + Token 核算） |
| **Stage 2** | **原生单 Agent 核心工程**（Pydantic 强类型结构化输出 / Tool Calling 协议 / 60 行手搓原生 ReAct 循环） | **4 课（公开免锁）** | **里程碑 v0.2**：带路径沙箱与人工审批（HITL）的研究 Agent |
| **Stage 3** | **进阶工程支柱**（BM25+向量混合检索与 RRF 融合 / 滚动摘要双层记忆 / 标准 Python MCP Server / 多角色独立质检编排） | **4 课（公开免锁）** | **里程碑 v0.3**：Router + 混合 RAG + 独立上下文质检闭环 |
| **Stage 4** | **量化评测、生产护栏与求职冲刺**（Golden Eval 自动化基准 / 链路追踪与分级路由降本 / 开源作品集包装 / 14 天面试突击） | **4 课（高阶密钥解锁）** | **终极里程碑 v1.0**：带真实评测报表的作品集与 STAR 简历 |

- **实验零门槛交付**：每节代码实验课均提供 **一键复制源码**、**单文件 `.py` 脚本下载**、**Colab 云端笔记本试跑直跳**、终端预期输出对照、微任务勾选清单与新手常见报错排查卡。
- **AI 结对导师卡**：每课配套苏格拉底式结对导师提示词，粘贴至任意大模型对话窗口即可获得一步一停的代码走读与纠错引导。

---

## 核心工程特性

- **诚实溯源双门禁（HTTP 实测可达 + 无外部原文如实告知）**：所有外部提炼资产均绑定实测可达的原始链接（`source_url`）与关键原文引述（`evidence_quote`），不收录或搬运第三方全文；站内原创课程与综合整理内容通过独立协议物理隔离并显式标注告知，绝不伪造外链。
- **中英双语检索 + 跨类型关联图谱**：前端与本地 MCP 共享 30+ 组中英技术同义词扩展与标题权重排序，详情抽屉底部自动计算同源精炼与共现标签关联推荐。
- **零后端双栏模拟面试训练台**：
  - **免 Key 模式**：3 分钟倒计时、核心采分点逐项勾选计分、一键复制结构化评审提示词；
  - **可选 BYOK 直连模式**：API Key 仅保存在当前浏览器 `localStorage`，支持多轮追问、逐维打分、Markdown 报告导出与白底 PDF 打印。
- **全站本地学习状态一键备份与恢复**：支持将刷题掌握度、26 课打卡进度、收藏夹、个人笔记与面试归档一键导出为 `.json` 跨设备迁移（自动剥离本地 API Key 与解锁口令防误传泄漏）。
- **轻量快速加载与双端自适应**：采用 `meta.json` 构建指纹缓存校验 + `lessons.json` 首屏后非阻塞异步加载；桌面端支持 `Ctrl+K` 全局命令面板，手机端支持原生 Bottom Sheet 筛选、明暗双主题与系统右滑逐层返回防误退。

---

## 界面与功能预览

### 1. Agent 成长学院（5 阶段 26 课 · 起点分流 + 作品集主线）
支持按学习起点一键切换推荐主修阶段，直观追踪 `v0.1 → v1.0` 作品集演进，S0~S3 共 22 节系统课开箱即读。

![Agent 成长学院桌面端全景路线](./assets/agent-academy-desktop.png)

### 2. 全开放动态交互 SVG 架构图解 × 双栏模拟面试训练台
左侧为全量公开的交互式 SVG 架构图（支持自动播放 5 阶段数据流与点击任意节点查看设计红线）；右侧为默认抽取 L1/L2 工程真题的沉浸式双栏演练室。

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
      <sub><b>沉浸式双栏模拟面试训练台</b> · L1/L2 工程场景抽题 + 采分点自评 + 多轮追问</sub>
    </td>
  </tr>
</table>

### 3. 移动端亮色自适应阅读与一手原文溯源实拍
专为手机单手浏览打磨：零横向溢出紧凑顶栏、三路身份分流卡片、26 课起点切换器，以及每条外部资产底部的原文引述与官方出处核验区。

<table align="center">
  <tr>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-overview-latest.png" alt="移动端首页三路分流与资产概览" width="100%" />
      <br />
      <sub><b>移动端首页三路分流</b><br />零横向溢出 · 3 秒直达主路径</sub>
    </td>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-academy-26.png" alt="移动端 Agent 成长学院 26 课分流" width="100%" />
      <br />
      <sub><b>Agent 成长学院（26 课）</b><br />S0 / S2 / S4 三档起点分流</sub>
    </td>
    <td align="center" width="33.3%">
      <img src="./assets/mobile-source-quote.png" alt="移动端一手原文摘录与出处溯源" width="100%" />
      <br />
      <sub><b>一手原文溯源卡片</b><br />原文依据引述与官方出处核验</sub>
    </td>
  </tr>
</table>

---

## 知识库规模与开放边界

当前收录 **5 阶段 26 节常青系统课** 与 **53 篇一手外部工程文章/论文**，合计 **369 条结构化资产**。为兼顾开源社区开箱即用体验与高阶深度内容维护，采用清晰透明的分级边界：

| 资产形态 | 总规模 | 公开免密钥直读（开箱即用） | 高阶本地加密（L3 深水 / S4 冲刺） | 数据文件 |
| :--- | :---: | :---: | :---: | :--- |
| **Agent 成长学院** | **26 课** | **22 课（84.6%，完整打通 S0→S3）** | 4 课（Stage 4 量化评测与求职冲刺） | `data/lessons.json` |
| **行业场景题库** | **138 题** | **109 题（L0~L2 全量 + 特刊精选）** | 29 题（L3 复杂系统架构深水题） | `data/questions.json` |
| **实战提示词库** | **114 套** | **61 套（L0~L2 全量 + 特刊精选）** | 53 套（L3 生产级复合编排模板） | `data/prompts.json` |
| **生产避坑指南** | **114 条** | **38 条（L0~L2 全量 + 特刊精选）** | 76 条（L3 高危生产故障与压测红线） | `data/pitfalls.json` |
| **交互架构图解** | **3 张** | **3 张（100% 全量开放交互）** | 0 张 | `data/diagrams.json` |
| **前沿精粹特刊** | **2 期特刊** | **全部特刊趋势、必刷 3 题与精选词/坑全开放** | — | `data/digests.json` |

- **来源阵营分布**：OpenAI / GPT（74）· 站内通识与入门实验配套（70）· 前沿研究者 & 社区（67）· Anthropic / Claude（65）· Google / Gemini（61）· arXiv 前沿论文（32）
- **六大工程专题**：选型架构与咨询 ROI（80）· Eval 评测与可靠性（78）· Agent 编排与工作流（67）· Prompt 工程（56）· RAG 与上下文工程（51）· MCP 与工具集成（37）

---

## Frontier Forge 知识熔炉系列

两套站点基于同源零构建静态引擎构建，共享统一交互标准与诚实原文溯源门禁：

| 赛道站点 | 核心定位 | 代表内容与工程能力 | 公开仓库 / 在线站 |
| :--- | :--- | :--- | :--- |
| **AI Frontier Forge**（当前） | AI 应用 / Agent 工程落地 × 解决方案咨询 | 26 课成长学院（22 课公开）· 369 条资产 · 全开放交互架构图 · 零依赖 MCP Server · 双栏模拟面试台 | [GitHub](https://github.com/atcXiGua/ai-frontier-forge) · [在线访问](https://atcxigua.github.io/ai-frontier-forge/) |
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
- 如果这个实战学院、避坑库或本地 MCP 工具对你的项目开发与面试准备有帮助，欢迎点亮右上角 **Star** 支持持续迭代。
