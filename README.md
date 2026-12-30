# MarginNote AI Agent

MarginNote 5 的原生 AI 学习搭档 —— 精读建卡、手写阅卷、理科动态画图、跨书关联与 A4 错题二刷卷，配合悬浮球与小窗贴边交互。

## 功能

- **17 个内置技能**：精读当前页、对照翻译、公式推导、全页划重点、HTML 精美卡片、绘制动态图、AI 识图转写、解释 + 制卡、出选择题、错题复盘、整理脑图、手写 / 整卷阅卷、练习与错题二刷卷、核心要点背诵手册、词汇与术语默写本、手帐与风格 PDF 定制、创建 Skill
- **39 个 AI 工具**：读页 / 读选区 / 读手写 / 脑图快照 / 卡片读写 / 批量建卡改卡 / 脑图重组 / 复习卡组 / 互动选择题 / 原生作答纸 / 整卷阅卷 / 动态图 / A4 PDF 导出 / 记忆与 Skill 保存等
- **Agent 流程**：渐进式工具解锁、plan 计划模式、思考档位、`/clear` `/compact` `/plan` `/thinking`
- **记忆**：global 与 study_set 双层隔离档案；Soul 人设；自定义 Skill（JSON 导入导出）
- **识图**：三档页面识图（看图优先 / 总是传图 / 仅文字 + OCR）+ 独立视觉模型
- **手写链路**：PKDrawing 笔画解析 → 框选命中文字块 → 原生作答纸 → 整卷逐页视觉阅卷
- **PDF 引擎**：5 套版型（康奈尔 / 文献卡 / 艾宾浩斯 / 周计划 / 点阵）+ 6 套莫兰迪配色，支持看图复刻风格
- **模型**：OpenAI 兼容接口直连（DeepSeek / 硅基流动 / 阿里云百炼等，自带 API Key）

## 仓库结构

| 文件 | 说明 |
|---|---|
| `src/app.js` | 面板 UI 与 AI 运行时（React 单文件 bundle，约 104,200 行） |
| `src/native-bridge.js` | MarginNote 原生桥，265 个 `ag*` 函数（12,575 行） |
| `docs/feature-map.md` | 技能 / 工具 / 关键函数位置索引 |
| `docs/related-projects.md` | 相关开源项目与可借鉴点 |

## 技术栈

- iPadOS MarginNote 5 插件（`.mnaddon`）
- React + 单文件 bundle
- MarginNote AddonWebPanel（`mn.api` / `mn.on` / `mn.call`）与 UIWebView 双模桥
- 离线授权：Ed25519 签名激活码 `MNAG1-...`

## 源码导览

- `$8()` — 激活码校验（`src/app.js` 52415 行）
- `Rs()` — 读激活状态（52500 行）
- `Td()` — 激活并写回（52539 行）
- `ss()` — 能力门控（52558 行）
- `Cr0()` — AI 对话主循环（53108 行）
- `I20()` — React 主 App（97408 行）
- `nJ()` — React DOM（822 行）
- `agLoadPanelHtml` / `agSaveHotBundle` — 面板加载与 hot bundle（`src/native-bridge.js` 905 / 942 行）
- `agReadNativeLicenseKey` / `agSaveNativeLicenseKey` — 本机授权读写（674 / 735 行）

完整函数清单见 `docs/functions.tsv`。
