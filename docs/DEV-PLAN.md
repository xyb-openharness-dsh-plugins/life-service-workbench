# 开发与验证计划（DEV-PLAN）— 小生服宝 LifePal（life-service-workbench）

> 所属产品线：跨病种生活服务线（肿瘤/重疾患者生活服务与保障导航）
> 工程基线：参照 `/Users/qinxiaoqiang/Downloads/vte-workbench` 生产级全栈结构重构为 `life-service` 领域（零前任病种词条残留）

## 1. 核心工程标识与硬约束

| 约束项 | 规格值 | 验证方式 |
|---|---|---|
| `API_PREFIX` | `'life-service'` | `scripts/check-route-prefix.mjs` |
| `PLUGIN_ID` | `'life-service-main'` | `dsh/index.js` & `scripts/smoke-activate.mjs` |
| `DB_FILE` | `'life_service_workbench.sqlite'` | `lib/db.mjs` & `test/*.test.mjs` |
| 全局前端对象 | `window.LIFE_SERVICE_APP` | `public/app.js` & `scripts/check-frontend-syntax.mjs` |
| 面板布局参数 | `customFrame: true`, `businessWidth: 0.65`, `AGENT_PANE: { min: 25, max: 45 }` | `lib/layout.js` & `npm run audit` |
| 数据表规模 | 25 张 SQLite 表，**0 主观判断列** | `schema/0001_initial.sql`, `scripts/check-schema-words.mjs` |
| 指标分组规模 | **9 大指标分组、24 项指标（>=22 项）**，含 3 项 `chartMode: 'dots'` (`REIMBURSEMENT_AUDIT_STAGE` / `PAP_CYCLE_STATUS_GRADE` / `FINANCIAL_TOXICITY_GRADE`) | `prototypes/v0.1/demo-data.js` & `public/app.js` |
| 双演示患者档案 | 刘志强（`profile-a`，职工医保+异地就医+惠民保+工会互助+PAP 买 2 赠 2）、何静姝（`profile-b`，居民医保+百万医疗险+PAP 买 3 赠 3+民政大病救助） | `lib/db.mjs` & `prototypes/v0.1/demo-data.js` |
| 双门禁前置 | `package.json` `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .` | `package.json` |

---

## 2. 分阶段实施路线（M0–M7）

| 阶段 | 目标与核心产物 | 负责人 | 验收标准 |
|---|---|---|---|
| **M0–M1 领域规格与文档基线** | 完成 `docs/G1-SPEC.md`、`docs/DEV-PLAN.md`、`README.md`（含合规四段 `## 疾病概要`）及 `prototypes/index.html` 入口页 | `@life-analyst` | 7 大生活服务场景、9 组 24 项指标（含 3 项 `dots`）、双 Demo 5 点数据与 25 表边界齐备 |
| **M2 交互原型基线（`prototypes/v0.1/`）** | 生成 `prototypes/v0.1/` 全套文件（`index.html`、`style.css`、`app.js`、`demo-data.js`、`primer-data.js`、`primer.js`、`primer.css`、`page-view.js`、`page-view.css`、`trial-match.js`） | `@life-builder` | 保留 `UI-COMPAT-BEGIN...END`、3D 翻转 CSS (`rotateY(0deg)` / `rotateY(180deg)` + `backface-visibility: hidden`)、一图秀 `padR >= 168` |
| **M3 SQLite 25 表与服务层** | 编写 `schema/0001_initial.sql`、`schema/schema.sql`、`schema/freeze-contract.md`、`lib/db.mjs`、`lib/identity.js`、`lib/layout.js`、`lib/version.js`、`dsh/index.js`、`src/client.js` → `lib/client.js` | `@life-builder` | 25 表通过 `check-schema-words.mjs`（0 主观列），`dsh/index.js` 注册 `/life-service` 与 `/api/life-service` |
| **M4 生产前端定点移植（`public/`）** | 运行 `npm run build` / `scripts/migrate-public.mjs` 同步 `public/` 与 `prototypes/v0.1/`，确保 `check-ui-parity.mjs` 一致 | `@life-builder` | `check-frontend-syntax.mjs`、`check-css-classes.mjs`（未定义类 `<= 2`）、`check-ui-parity.mjs` 全绿 |
| **M5 自动化测试套件（`test/*.test.mjs`）** | 迁移并适配 16 项自动化单测/集成测试（含 DB CRUD、私密三出口隔离、`TRIAL_MATCH` 硬性排除与双签名、路由前缀、患者新建等） | `@life-builder` | `npm test` **16/16 PASS**，`npm run check` **25/25 PASS** |
| **M6 实渲视觉截图与全量审计** | 运行 `npm test` + `npm run check`；适配并执行 `scripts/capture-shots.mjs`（翻转卡片点击后等待 `>= 750ms`），产出 3 张实渲截图并肉眼审阅 | `@life-auditor` | 产出 `docs/shots/01-dashboard-overview.png`、`02-metrics-cards-flip.png`、`03-timeline-chart.png` 且无布局错位/标签裁切 |
| **M7 打包与交付汇总** | 校验 `npm run pack:check` 与 `docs/RELEASE.md` 记录，向 `@coordinator` 汇报完整交付证据 | `@life-auditor` | 0 fail，截图与测试证据闭环 |

---

## 3. 风险控制与防错检查清单

1. **零前任病种残留**：全面清除 `vte` / `小栓宝` / `DVT` / `PE` / `抗凝` / `依诺肝素` / `阿哌沙班` 等词条，`scripts/check-derivative-leftovers.mjs` 必须通过。
2. **私密三出口隔离**：`private_notes` 与所有 `is_private = 1` 记录不得出现在汇总导出、一图秀快照及 AI 对话草稿上下文中。
3. **离散散点与一图秀防裁切**：`REIMBURSEMENT_AUDIT_STAGE`、`PAP_CYCLE_STATUS_GRADE`、`FINANCIAL_TOXICITY_GRADE` 均渲染为离散圆点（`chartMode: 'dots'`），一图秀 SVG 右侧留白 `padR >= 168` 且不对末端标签做过短截断。
4. **合规文案红线**：`README.md` 与 `primer-data.js` 的「发展趋势」段仅陈述已发布的政策/制度事实（如跨省直接结算扩围、双通道机制落地、城市惠民保覆盖），禁用预测/夸大/推荐类违规词。
