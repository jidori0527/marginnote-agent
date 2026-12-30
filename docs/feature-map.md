# 功能地图

## 17 个内置技能

| 分类 | 技能 |
|---|---|
| 精读与推导 | 精读当前页、对照翻译、公式推导、全页划重点、HTML 精美卡片、绘制动态图、AI 识图转写 |
| 复习与测验 | 解释 + 制卡、出选择题、错题复盘 |
| 阅卷与整理 | 整理脑图、手写 / 整卷阅卷 |
| 导出 PDF | 练习与错题二刷卷、核心要点背诵手册、词汇与术语默写本、手帐与风格 PDF 定制 |
| 自定义 | 创建 Skill |

技能定义在 `src/app.js` 50957–51190 行（`ko` 数组），每项含 `id / name / trigger / category / icon / description / prompt / preferredTools / anchorConfig`。

## 39 个 AI 工具（`src/app.js` 53799–56521 行工具注册表）

- **读**：`get_context`、`read_page`、`read_selection`、`read_handwriting`、`get_note`、`batch_get_notes`、`get_document_toc`、`search_document`、`query_notes_local`、`search_notes`、`list_notebooks`
- **写**：`get_mindmap_outline`、`get_mindmap_snapshot`、`focus_note`、`append_comment`、`create_card`、`batch_create_cards`、`batch_edit_notes`、`reorganize_mindmap`、`delete_cards`
- **复习**：`get_review_cards`、`create_review_cards`、`record_review_result`、`list_review_decks`、`present_quiz_cards`
- **阅卷**：`open_answer_sheet`、`render_note_image`、`grade_exam_pages`、`submit_practice_verdict`
- **生成**：`render_visual_diagram`（SVG + 交互滑块画布）、`export_study_pdf`、`export_notebook_template_pdf`
- **元 / 流程**：`manage_task_plan`、`ask_user_choice`、`lookup_app_guide`、`unlock_tool_group`、`save_skill`、`save_soul`、`save_memory`

## 其他系统能力

- 渐进式工具解锁（`unlock_tool_group` 按任务需要加载垂类工具组）
- plan 计划模式（propose / track）、`/clear` `/compact` `/plan` `/thinking`
- global / study_set 双层记忆；Soul 人设；自定义 Skill
- 三档页面识图（看图优先 / 总是传图 / 仅文字 + OCR）+ 独立视觉模型
- PKDrawing 笔画解析 → 框选命中文字块 → 原生作答纸 → 整卷逐页视觉阅卷
- 5 套 PDF 版型（康奈尔 / 文献卡 / 艾宾浩斯 / 周计划 / 点阵）；6 套莫兰迪配色
- 写卡统一走“审批卡”确认；批量建卡上限 50 张；`delete_cards` 高危确认 + 撤销栈

## 关键函数位置（`src/app.js` 行号）

| 行号 | 内容 |
|---|---|
| 822–9872 | `nJ()` React DOM |
| 29405 | `tO()` 通过原生桥保存激活码 |
| 52415 | `$8(t)` 激活码校验 |
| 52500 | `Rs()` 读取激活状态 |
| 52539 | `Td(t)` 激活并写回 |
| 52558 | `ss(name, lic)` 能力门控 |
| 53108–57569 | `Cr0(t)` AI 对话主循环（4,461 行） |
| 97408–104054 | `I20()` React 主 App（6,646 行） |

完整清单见 `functions.tsv`。
