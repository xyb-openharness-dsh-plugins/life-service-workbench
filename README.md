# 肿瘤患者生活服务工作台（小生服宝 LifePal）

跨病种生活服务线工作台：聚焦肿瘤与重疾患者及家属的医保与生活保障全周期导航——涵盖**门特/门慢备案到期与续批倒计时、跨省异地就医备案、双通道国谈药电子处方流转周期、惠民保/商保理赔材料清单与报销台账、慈善基金会援助买赠（PAP）周期、残联/工会/民政大病救助时间线、年度自付费用累计与封顶线追踪**。

> **合规边界声明**：本工作台为本地个人台账与资料整理工具，不提供医疗诊断或处方建议，不提供保险核保/理赔结果承诺或金融服务；所有医保待遇、双通道药品目录及慈善/救助资格均以参保地医保局、承保机构及基金会官方正式文件为准。

## 疾病概要

### 定义

本工作台面向跨病种恶性肿瘤及重大疾病患者与家庭照护者，聚焦临床诊疗之外的「医疗保障与生活服务导航」全周期管理。围绕门诊慢特病（门特/门慢）待遇认定与续批、跨省异地就医直接结算备案、国家医保谈判药品「双通道」院外处方流转、城市惠民保与商业医疗险理赔材料归档、慈善基金会患者援助项目（PAP 买赠周期）、民政/总工会/残联大病医疗救助申领，以及年度自付费用与家庭医疗经济毒性（Financial Toxicity）客观台账，帮助患者与家属以结构化方式掌握关键时限与报销进度。

### 医学资料规范和指南情况

工作台台账字段与时限核对框架参照国家医疗保障局《关于推进基本医疗保险门诊慢特病相关治疗费用跨省直接结算工作的通知》、国家医保局与国家卫健委联合印发的《关于建立完善国家医保谈判药品「双通道」管理机制的指导意见》（医保发〔2021〕28 号）、《国务院办公厅关于健全重特大疾病医疗保险和救助制度的意见》（国办发〔2021〕42 号）以及各省市普惠型商业补充医疗保险（惠民保）理赔材料通用规范与慈善基金会患者援助项目（PAP）公开申请流程整理，仅作患者端客观事实与材料核对参考。

### 目前治疗全景概要

在现行多层次医疗保障体系下，肿瘤与重疾患者的费用减负通常由四重防线协同构成：
1. **基本医疗保险与门特/门慢统筹**：通过门诊特殊疾病认定将门诊靶向、化疗、放疗及双通道国谈药纳入较高比例统筹报销，并配合跨省异地就医备案实现住院及部分门特直接结算；
2. **城乡居民/职工大病保险**：在基本医保报销后，对年度累计个人合规自付超过起付线的部分实行分段二次报销；
3. **补充商业医疗保险与城市惠民保**：对跨越免赔额（常见 1–2 万元）后的医保目录内自付及特定高额目录外肿瘤特药费用进行补充赔付；
4. **慈善赠药（PAP）与公共大病救助**：由中华慈善总会、中国癌症基金会等机构提供「买 N 赠 M」药品援助，并由民政医疗救助、总工会职工大病医疗互助及残联/妇联专项补贴提供托底支持。

### 发展趋势

近年来国家与地方已陆续落地多项制度性更新：2021 年起国家医保谈判药品「双通道」管理机制在全国各省市推开，定点零售药店与定点医疗机构同步纳入门诊统筹与电子处方流转；2022 年以来恶性肿瘤门诊放化疗等门诊慢特病跨省直接结算覆盖统筹地区持续扩大；2021–2025 年间全国多地推出与基本医保衔接的城市普惠型商业补充医疗保险（惠民保），并逐步上线医保结算数据直连「一站式」理赔与电子票据核验。

## 开发顺序

先共创规格文档（[docs/G1-SPEC.md](docs/G1-SPEC.md)、[docs/DEV-PLAN.md](docs/DEV-PLAN.md)）和 25 张 SQLite 数据表关系，再交付 HTML 交互工作台原型（[prototypes/index.html](prototypes/index.html) / `prototypes/v0.1/`）；由用户确认对应版本/模块后，复核 SCHEMA/API 并通过定点移植生成生产前端 `public/`。确认记录见 `docs/PROTOTYPE-REVIEW.md`。

## 当前能力与核心规格

- **核心工程标识**：`API_PREFIX = 'life-service'`、`PLUGIN_ID = 'life-service-main'`、`DB_FILE = 'life_service_workbench.sqlite'`、`window.LIFE_SERVICE_APP`。
- **布局模式**：`business-first`（`customFrame: true`，`businessWidth: 0.65`，右侧原生 DSH AI 面板可调宽 `25%–45%`），严格遵循 `is_private = 1` 私密三出口隔离。
- **9 大生活服务与保障指标分组（24 项指标）**：
  1. 门特/门慢与异地备案倒计时（`MENTE_DAYS_LEFT`、`CROSS_PROVINCE_DAYS_LEFT`、`DESIGNATED_HOSP_COUNT`）
  2. 双通道国谈药处方与供药周期（`DUAL_CHANNEL_RX_DAYS_LEFT`、`DRUG_SUPPLY_DAYS_ON_HAND`、`DUAL_CHANNEL_REIMB_PCT`）
  3. 年度自付费用与封顶线追踪（`ANNUAL_TOTAL_MED_CNY`、`ANNUAL_OOP_CNY`、`BASIC_INS_CAP_USAGE_PCT`）
  4. 惠民保/商保理赔材料与进度（`HUIMINBAO_DEDUCTIBLE_PCT`、`CLAIM_DOC_READY_PCT`、离散散点 `REIMBURSEMENT_AUDIT_STAGE`）
  5. 慈善基金会援助买赠周期（`PAP_SELF_PAY_BOXES`、`PAP_FREE_DRUG_DAYS_LEFT`、离散散点 `PAP_CYCLE_STATUS_GRADE`）
  6. 残联/工会/民政大病救助（`PUBLIC_AID_APPROVED_CNY`、`AID_PENDING_DAYS`）
  7. 多层次报销与综合减负效率（`OVERALL_REIMB_RATIO_PCT`、`OUT_OF_CATALOG_RATIO_PCT`）
  8. 家庭经济毒性与现金流压力（`MONTHLY_NET_OOP_CNY`、`OOP_TO_INCOME_PCT`、离散散点 `FINANCIAL_TOXICITY_GRADE`）
  9. 跨城就医交通与照护后勤（`MONTHLY_NON_MED_COST_CNY`、`CAREGIVER_LEAVE_DAYS`）
- **双演示模拟档案**：
  - **刘志强**（58 岁男性 · 城镇职工医保 · 跨省异地就医 · 门特续批 + 双通道 DTP + 惠民保理赔 + 工会大病互助 + PAP 买 2 赠 2）
  - **何静姝**（46 岁女性 · 城乡居民医保 · 本地就医 · 门特管理 + 百万医疗险理赔 + PAP 买 3 赠 3 + 民政大病救助与残联/妇联补贴）

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时核验 `node:sqlite` 版本条件。

```bash
npm install
npm run check
npm test
npm run audit
npm run pack:check
```

`npm run check` 首两项为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`，并覆盖 25 项静态与契约门禁；`npm test` 覆盖 16 项全栈自动化测试；`npm run release:check` 一次跑完 `check` + `test` + `audit`。

本地安装与官方验收请按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 执行，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。
