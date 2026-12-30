# 相关项目（学习参考）

| 项目 | ★ | 语言 | 最近更新 | 可借鉴的点 |
|---|---:|---|---|---|
| [ourongxing/ohmymn](https://github.com/ourongxing/ohmymn) | 230 | TypeScript | 2025-09 | MarginNote 插件开发框架；`marginnote` npm API 类型、构建流水线、插件生命周期 |
| [Awaker-OTE/readingspace-mn](https://github.com/Awaker-OTE/readingspace-mn) | 144 | JavaScript | 2026-08 | MN4 阅读工作流：选区解释/问答/朗读/资料检索贴近阅读现场；多语言 README |
| [themiskang/margin-study](https://github.com/themiskang/margin-study) | 49 | JavaScript | 2026-12 | MN5 风格 Obsidian 插件：阅读→摘录→卡片→脑图→复习；手写分层/跨页、local-first 数据 |
| [LiuWhale/marginnote-assistant](https://github.com/LiuWhale/marginnote-assistant) | 9 | Python | 2026-08 | Codex Companion：local-first AI chat、document context、卡片、脑图 diff、preview/rollback |
| [shentry/marginnote-agent](https://github.com/shentry/marginnote-agent) | 3 | JavaScript | 2026-07 | MN4 macOS 插件 + 本地 Agent Host；多 stdio MCP Server；native tool 命名与参数（get_context/read_pdf/search_notes/get_note/append_comment/focus_note…） |
| [Lazyeeeeeeee/lazylearn-marginnote-plugin](https://github.com/Lazyeeeeeeee/lazylearn-marginnote-plugin) | 0 | JavaScript | 2026-11 | 摘录制卡、AI 助教 SSE、考点找题、笔记同步——第三方服务的 plug-in 侧对接写法 |
| [marginnoteapp/Addon](https://github.com/marginnoteapp/Addon) | 29 | — | — | 官方 Addon API 定义 |
| [aidenlx/obsidian-bridge](https://github.com/aidenlx/obsidian-bridge) | 83 | TypeScript | — | MN3 ←→ Obsidian 双向桥；早期 TS mnaddon 写法 |

## 结论

- 同类生态以 MN3/MN4 插件为主，MN5 + AI 全链路（17 技能 / 39 工具 / PDF 引擎 / 手写阅卷）没有直接对等的开源项目。
- 学习优先级：`marginnoteapp/Addon` 官方 API → `ohmymn` 工程结构 → `readingspace-mn` 的阅读现场 AI 交互 → `shentry/marginnote-agent` 的 native tool/MCP 设计 → `marginnote-assistant` 的 preview-apply-rollback 与本地优先数据流。
