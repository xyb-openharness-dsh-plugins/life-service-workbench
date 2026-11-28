# 小生服宝 LifePal · 肿瘤/重疾患者生活服务与保障导航工作台规格（G1-SPEC）

> **工作台定位**：跨病种生活服务线（`life-service-workbench`，**小生服宝 LifePal**）
> **诚实声明**：**0 患者/家属访谈 · 0 医保/商保机构官方审核**。本工作台所含国家医保局门诊慢特病（门特/门慢）跨省直接结算政策框架、国家医保谈判药品「双通道」处方流转规范、城市普惠型商业补充医疗保险（惠民保）及商业百万医疗险理赔材料清单、慈善基金会患者援助项目（PAP 买赠周期）、民政/总工会/残联大病医疗救助流程及家庭医疗经济毒性（Financial Toxicity）台账示例，**仅用于患者与家属办理资料整理、关键时限提醒、报销台账归档与窗口沟通准备**。
> **合规与安全红线**：**本工作台不替代医疗诊断、不提供医保/商保核保或理赔结果承诺、不代办金融借贷或资金托管。所有医保报销比例、起付线、封顶线、双通道药品目录及慈善援助入组资格，均以参保地医疗保障局、承保保险公司及援助基金会当年度官方正式公告与批复为准。**

---

## 1. 硬性工程与命名空间契约（供 `@life-builder` 与 `@life-auditor` 对齐）

- `API_PREFIX = 'life-service'`
- `PLUGIN_ID = 'life-service-main'`
- `DB_FILE = 'life_service_workbench.sqlite'`
- 前端全局命名空间：`window.LIFE_SERVICE_APP`
- 政策/援助/保障项目粗筛全局导出：`globalThis.TRIAL_MATCH`（同时兼容 `TRIAL_MATCH.score(facts, prefs)` 与 `TRIAL_MATCH.score(TRIAL_MATCH.items(facts, prefs))`）
- 路由入口：`dsh/index.js` 注册 `'/life-service'` 与 `'/api/life-service'`，`src/client.js` 中 `UI_ENTRY = '/life-service/'`（并同步编译 `lib/client.js` 与 `lib/version.js`）
- 数据层硬约束：**25 张 SQLite 表（0 主观判断列）**，全部记录客观事实、时间节点、金额、凭证编号、状态与来源
- 门禁首两项：`package.json` 的 `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`

---

## 2. 跨病种肿瘤/重疾生活服务与保障导航七大核心业务场景

肿瘤与重大疾病患者在进入抗肿瘤治疗周期后，除临床随访外，普遍面临高频、多部门、强时效的「非临床生存保障」事务：门特/门慢备案过期导致门诊靶向药无法统筹报销、跨省异地就医未备案导致报销比例骤降 10%–20%、双通道国谈药电子处方 72 小时过期或院外药店断货、惠民保与商保理赔材料缺章退件、慈善基金会「买 N 赠 M」援助周期错过复核窗口、民政/工会/残联救助信息分散漏领，以及年度自付费用缺乏动态台账导致的「家庭经济毒性（Financial Toxicity）」。

本工作台围绕以下 **7 大核心生活服务与保障闭环** 构建统一导航台账：

| 业务模块 | 核心痛点与时效红线 | 工作台客观台账管理要素 | 关键核对节点 |
|---|---|---|---|
| **1. 门特/门慢备案到期与续批倒计时** | 恶性肿瘤门诊特殊疾病/门诊慢性病（门特/门慢）认定通常有效期 1–2 年或按自然年度复审，过期未续批将按普通门诊结算，自付骤增 | 认定病种名称、参保地与备案编号、生效日/到期日、剩余有效天数倒计时、绑定定点医疗机构与定点药店名单 | 到期前 **60 天预警**、**30 天准备病理/出院小结/主诊医师诊断证明** 复审续批 |
| **2. 异地就医备案** | 跨省转诊或异地长期居住未提前通过国家医保服务平台/参保地小程序备案，住院与门特直接结算失败或自付比例提高 | 备案类型（跨省异地长期居住 / 异地转诊 / 临时外出就医）、就医地省市、备案有效期、直接结算开通状态、手工零星报销发票留存状态 | 入院/门特结算前核验备案状态；转诊备案通常 6–12 个月到期前提前续办 |
| **3. 双通道国谈药处方流转周期** | 国家医保谈判抗肿瘤药（靶向药/免疫药/ADC）实行医院+定点 DTP 药店「双通道」管理，需责任医师开具双通道外配电子处方并在规定时限（常为 72 小时）内完成购药核销 | 药品通用名/商品名、双通道责任医师与医院、电子处方流转号、定点 DTP 药店、单次购药盒数、医保统筹报销比例、手头余药天数 | 余药 **`≤7 天`** 提前预约复诊与双通道处方外配，核对医保年度限额与药店库存 |
| **4. 惠民保/商保理赔材料清单与报销台账** | 城市惠民保（通常设 1.5–2 万元免赔额）与商业百万医疗险/重疾险理赔材料繁杂（发票原件/电子票、医保结算单、费用总清单、出院小结、病理/基因报告），缺项易退件 | 保单名称、承保公司、免赔额总额与累计已抵扣额、材料清单齐备率（%）、理赔申请日、审核阶段（`0–3 级` 离散状态）、获赔金额与到账日 | 每次住院/门特结算后即刻归档 6 件套电子凭证；免赔额达标 `≥100%` 立即发起理赔 |
| **5. 慈善基金会援助买赠周期（PAP）** | 针对未完全纳入医保或高值自费阶段的抗肿瘤药，中华慈善总会、中国癌症基金会、北京白求恩公益基金会等提供「买 N 赠 M」或「低保免费」援助，漏交发票/评估表将中断领药 | 基金会与援助项目名称、方案规则（如买 2 赠 2 / 买 3 赠 3）、当前自费购药盒数、医学评估表/购药发票/药盒留存状态、赠药状态（`0–3 级`）、赠药余药天数 | 自费购药达标前 **14 天** 预约指定项目医生填写医学评估表，严格保留机打发票与药品空盒 |
| **6. 残联/工会/民政大病救助时间线** | 民政医疗救助（低保/特困/低保边缘/因病致贫重病患者）、总工会职工大病医疗互助、残联康复与辅具补贴、妇联/红十字会专项救助分散在不同部门且有年度申领截止期 | 救助渠道分类、申请提交日期、审批等待天数、受理部门/联系人备注、获批救助金额、打款到账日期 | 医保+大病保险结算完毕后 **30–90 天内** 及时向工会（常限结算后 6 个月内）及民政窗口提交二次救助 |
| **7. 年度自付费用累计与封顶线追踪** | 家庭缺乏年度总费用、基本医保统筹、大病保险、商保/惠民保、救助及净现金自付的全景账本，难以提前规划现金流与触发救助阈值 | 医保年度总费用、个人自付+目录外自费累计、基本医保/大病保险封顶线已用比例、综合报销减负率、月度净现金支出、家庭经济毒性分级（`0–3 级`） | 年度自付超家庭可支配收入 `40%`（经济毒性 `≥2 级`）时主动触发多层次救助排查 |

---

## 3. 九大生活服务与保障指标分组架构（24 项明细指标，含 3 项离散散点）

为全面覆盖门特/异地备案倒计时、双通道处方流转与余药、年度自付费用与封顶线、惠民保/商保理赔审核状态、慈善基金会买赠周期状态、残联/工会/民政大病救助金额与审批时效、多层次报销效率、家庭经济毒性分级及跨城就医照护后勤，本架构严格定义 **9 大指标分组（共 24 项明细指标，满足 `>=22` 项要求）**。

> **工程映射说明（供 `@life-builder` 实现 `METRIC_GROUPS` 与 `METRIC_DEFS`）**：
> - Builder 必须在 `prototypes/v0.1/demo-data.js`、`public/app.js` 与 `lib/db.mjs` 中完整实现下方 **9 大分组（24 项指标）**。
> - 其中 **3 项离散状态/分级指标** 必须严格配置为 **`chartMode: 'dots'`**（只画圆点不连折线）：
>   1. **分组 4**：`REIMBURSEMENT_AUDIT_STAGE`（惠民保/商保理赔审核阶段 `0–3 级`）
>   2. **分组 5**：`PAP_CYCLE_STATUS_GRADE`（慈善基金会援助买赠周期状态 `0–3 级`）
>   3. **分组 8**：`FINANCIAL_TOXICITY_GRADE`（家庭医疗经济毒性客观分级 `0–3 级`）
> - 一图秀 SVG 必须保留 `padR >= 168` 防右侧末端标签裁切；每组指标均配有完整的 **5 点纵向趋势/离散散点示例数据**。

### 3.1 九大指标分组总览表

| 分组序号 | 分组 Key (`category`) | 分组中文名称 (`catTitle`) | 核心指标键 (`key`) | 指标中文名 (`title`) | 英文缩写 | 单位 | 参考范围 / 客观判读阈值 | 图表模式 (`chartMode`) |
|---:|---|---|---|---|---|---|---|---|
| **组 1** | `mente_filing_countdown` | 门特/门慢与异地备案倒计时 | `MENTE_DAYS_LEFT`<br>`CROSS_PROVINCE_DAYS_LEFT`<br>`DESIGNATED_HOSP_COUNT` | 门特/门慢备案剩余有效天数<br>异地就医备案剩余有效天数<br>有效绑定定点机构与药店数 | Mente Days<br>Cross-Prov<br>Designated | `天`<br>`天`<br>`家` | **门特剩余天数**：`>60 天` 正常，**`31–60 天` 启动续批准备**，**`≤30 天` 紧急续批防断保**；**异地备案剩余天数**：`>60 天` 正常，`≤30 天` 需立即在国家医保服务平台续办（本地就医者填 `365 天` 长期有效）；**定点机构数**：通常绑定 `1–3 家`（含医院与双通道药店） | `curve` |
| **组 2** | `dual_channel_rx` | 双通道国谈药处方与供药周期 | `DUAL_CHANNEL_RX_DAYS_LEFT`<br>`DRUG_SUPPLY_DAYS_ON_HAND`<br>`DUAL_CHANNEL_REIMB_PCT` | 双通道处方续方倒计时<br>核心国谈药手头余药天数<br>双通道购药医保实际报销比 | Rx Cycle<br>Drug Stock<br>DC Reimb% | `天`<br>`天`<br>`%` | **续方倒计时**：单次国谈药处方周期通常 `28–30 天`（外配电子处方开具后常限 `72 小时` 内核销），`≤7 天` 需预约责任医师续方；**手头余药**：安全库存 `≥10 天`，**`≤7 天` 断药预警**；**双通道报销比**：职工医保常见 `70%–85%`，居民医保常见 `55%–70%` | `curve` |
| **组 3** | `annual_oop_cap` | 年度自付费用与封顶线追踪 | `ANNUAL_TOTAL_MED_CNY`<br>`ANNUAL_OOP_CNY`<br>`BASIC_INS_CAP_USAGE_PCT` | 本年度医疗总费用累计<br>本年度个人现金自付累计<br>医保年度封顶线已用比例 | Total Med<br>Annual OOP<br>Cap Usage | `元`<br>`元`<br>`%` | **年度医疗总费用**：本医保自然年度内住院+门特+双通道合规及自费总账；**个人现金自付累计**：扣除基本医保、大病保险、商保/惠民保及救助后的净现金流出（`≤30,000 元` 相对可控，`>50,000 元` 需重点启动补充保障）；**封顶线已用比例**：`<70%` 正常，`≥80%` 需提前核对大病保险衔接与高额医疗补助 | `curve` |
| **组 4** | `huiminbao_commercial_claim` | 惠民保/商保理赔材料与进度 | `HUIMINBAO_DEDUCTIBLE_PCT`<br>`CLAIM_DOC_READY_PCT`<br>`REIMBURSEMENT_AUDIT_STAGE` | 惠民保/商保免赔额达标进度<br>理赔材料清单齐备率<br>理赔审核与结案阶段 | Deductible%<br>Docs Ready%<br>Claim Stage | `%`<br>`%`<br>`级` (0–3) | **免赔额达标进度**：`100%` 即跨过起付线（如惠民保 2 万元 / 百万医疗险 1 万元），可正式发起赔付；**理赔材料齐备率**：`100%` 表示发票、结算单、费用清单、出院小结、病理/检查报告、银行卡 6 件套齐全；**`REIMBURSEMENT_AUDIT_STAGE`（离散 0–3 级）**：`0 级` = 待整理材料 · `1 级` = 已提交初审/补件中 · `2 级` = 终审通过待打款 · `3 级` = 理赔款已到账结案 | `curve`（`HUIMINBAO_DEDUCTIBLE_PCT` / `CLAIM_DOC_READY_PCT`）<br>**`dots`（`REIMBURSEMENT_AUDIT_STAGE` 离散散点）** |
| **组 5** | `charity_pap_cycle` | 慈善基金会援助买赠周期 | `PAP_SELF_PAY_BOXES`<br>`PAP_FREE_DRUG_DAYS_LEFT`<br>`PAP_CYCLE_STATUS_GRADE` | 本轮援助已购自费盒数<br>本轮援助赠药剩余可用天数<br>慈善赠药周期审核状态 | Self Boxes<br>Free Days<br>PAP Stage | `盒`<br>`天`<br>`级` (0–3) | **已购自费盒数**：对照项目买赠方案（如「买 2 赠 2」「买 3 赠 3」）；**赠药余药天数**：`≤10 天` 需准备下轮复诊评估表与领药预约；**`PAP_CYCLE_STATUS_GRADE`（离散 0–3 级）**：`0 级` = 自费购药累计期 · `1 级` = 医学评估与发票初审中 · `2 级` = 援助批复通过待领药 · `3 级` = 赠药已领取执行中 | `curve`（`PAP_SELF_PAY_BOXES` / `PAP_FREE_DRUG_DAYS_LEFT`）<br>**`dots`（`PAP_CYCLE_STATUS_GRADE` 离散散点）** |
| **组 6** | `public_aid_timeline` | 残联/工会/民政大病救助 | `PUBLIC_AID_APPROVED_CNY`<br>`AID_PENDING_DAYS` | 本年度公共大病救助累计到账<br>当前救助/互助申请等待天数 | Public Aid<br>Wait Days | `元`<br>`天` | **公共救助累计到账**：涵盖民政大病医疗救助、总工会职工医疗互助、残联康复补贴、妇联/红十字会专项救助；**在审等待天数**：常规审核周期 `15–45 天`，`>45 天` 建议电话回访受理窗口核实补件需求，`0 天` 表示当前无积压在审单 | `curve` |
| **组 7** | `reimbursement_efficiency` | 多层次报销与综合减负效率 | `OVERALL_REIMB_RATIO_PCT`<br>`OUT_OF_CATALOG_RATIO_PCT` | 多层次保障综合报销减负率<br>医保目录外完全自费占比 | Reimb Ratio<br>Out-Cat% | `%`<br>`%` | **综合报销减负率**：`(总费用 - 个人净现金支出) / 总费用 × 100%`，叠加医保+惠民保/商保+救助后目标 `≥70%–85%`；**目录外自费占比**：反映外购药/特需/非医保耗材占比，`<15%` 较优，`>30%` 需优先排查双通道医保目录替代与慈善 PAP 援助 | `curve` |
| **组 8** | `financial_burden_toxicity` | 家庭经济毒性与现金流压力 | `MONTHLY_NET_OOP_CNY`<br>`OOP_TO_INCOME_PCT`<br>`FINANCIAL_TOXICITY_GRADE` | 近 30 天家庭净医疗现金支出<br>医疗自付占家庭可支配收入比<br>家庭医疗经济毒性客观分级 | Monthly OOP<br>OOP/Income<br>Fin Toxicity | `元`<br>`%`<br>`级` (0–3) | **月净医疗现金支出**：扣除当月已到账理赔与救助后的净现金压力；**自付占收入比**：`<20%` 低压，`20%–39%` 轻度承压，`40%–69%` 中度承压，`≥70%` 高危灾难性卫生支出；**`FINANCIAL_TOXICITY_GRADE`（离散 0–3 级）**：`0 级` = 支出可控（`<20%`）· `1 级` = 轻度承压（`20%–39%`）· `2 级` = 中度承压（`40%–69%`）· `3 级` = 重度经济毒性（`≥70%` 或面临借贷/减停风险，需立即对接救助） | `curve`（`MONTHLY_NET_OOP_CNY` / `OOP_TO_INCOME_PCT`）<br>**`dots`（`FINANCIAL_TOXICITY_GRADE` 离散散点）** |
| **组 9** | `care_logistics_support` | 跨城就医交通与照护后勤 | `MONTHLY_NON_MED_COST_CNY`<br>`CAREGIVER_LEAVE_DAYS` | 月度异地交通/住宿/陪护支出<br>家属月度请假陪诊天数 | Non-Med ¥<br>Leave Days | `元`<br>`天` | **月度非医疗支出**：跨城高铁/机票、医院周边短租住宿、陪护餐饮与无障碍交通费用，`<1,500 元/月` 较平稳，`>3,500 元/月` 建议优化复查合并日程与本地双通道取药；**家属请假陪诊天数**：`≤2 天/月` 较可持续，`≥5 天/月` 需关注照护者职业与喘息支持 | `curve` |

---

### 3.2 双演示患者 5 点纵向趋势与离散散点完整示例数据

以下 5 个标准台账核对时间点（`2026-06` 治疗与保障建档期 → `2026-07` 费用爬坡与免赔额冲刺期 → `2026-08` 双通道流转与理赔/援助集中申报期 → `2026-10` 商保/惠民保理赔与慈善赠药集中兑现期 → `2026-11` 门特/异地续批闭环与年度台账收官期），供 `@life-builder` 直接写入 SQLite 种子与 `prototypes/v0.1/demo-data.js`。

#### 档案 A：`profile-a` · 刘志强（58 岁男性 · 跨省异地就医 · 职工医保 + 惠民保 + 职工工会互助 + 慈善买 2 赠 2）
- **背景画像**：江苏徐州城镇职工医保参保人，因肺腺癌（EGFR 敏感突变）赴上海某三甲肿瘤专科医院就诊并接受三代靶向药联合治疗。年初已完成异地转诊备案与门特认定，面临异地备案 6 个月到期续办、双通道国谈药电子处方流转、惠民保 2 万元免赔额达标理赔、职工工会大病互助申请及慈善援助「买 2 赠 2」周期核验。
- **5 点完整指标轨迹**：

| 指标键 (`key`) | `2026-06-15` (建档基线) | `2026-07-15` (费用爬坡) | `2026-08-15` (集中申报) | `2026-10-15` (理赔兑现) | `2026-11-18` (续批收官) |
|---|---:|---:|---:|---:|---:|
| `MENTE_DAYS_LEFT` (天) | `145` | `115` | `84` | `23` *(续批预警)* | `355` *(续批完成)* |
| `CROSS_PROVINCE_DAYS_LEFT` (天) | `92` | `62` | `31` *(临期提醒)* | `175` *(已续办)* | `141` |
| `DESIGNATED_HOSP_COUNT` (家) | `2` | `2` | `3` *(增绑 DTP 药店)* | `3` | `3` |
| `DUAL_CHANNEL_RX_DAYS_LEFT` (天) | `24` | `6` *(续方提醒)* | `26` | `22` | `25` |
| `DRUG_SUPPLY_DAYS_ON_HAND` (天) | `26` | `8` *(余药预警)* | `28` | `24` | `27` |
| `DUAL_CHANNEL_REIMB_PCT` (%) | `75.0` | `75.0` | `78.0` | `80.0` | `80.0` |
| `ANNUAL_TOTAL_MED_CNY` (元) | `68400` | `96200` | `124800` | `156500` | `172000` |
| `ANNUAL_OOP_CNY` (元) | `24600` | `33400` | `41200` | `29800` *(理赔回款冲减)* | `28400` |
| `BASIC_INS_CAP_USAGE_PCT` (%) | `24.5` | `35.2` | `46.8` | `58.4` | `64.2` |
| `HUIMINBAO_DEDUCTIBLE_PCT` (%) | `72.0` | `100.0` *(跨过 2 万线)* | `100.0` | `100.0` | `100.0` |
| `CLAIM_DOC_READY_PCT` (%) | `50.0` | `83.3` | `100.0` | `100.0` | `100.0` |
| **`REIMBURSEMENT_AUDIT_STAGE`** (`dots`, 0–3) | **`0`** (待整理) | **`1`** (初审补件) | **`2`** (终审待打款) | **`3`** (已到账结案) | **`3`** (二笔结案) |
| `PAP_SELF_PAY_BOXES` (盒) | `1` | `2` *(满买 2 条件)* | `2` | `2` | `2` |
| `PAP_FREE_DRUG_DAYS_LEFT` (天) | `0` | `0` | `56` *(领赠药 2 盒)* | `28` | `14` |
| **`PAP_CYCLE_STATUS_GRADE`** (`dots`, 0–3) | **`0`** (自费累计) | **`1`** (评估初审) | **`2`** (批复待领) | **`3`** (赠药执行) | **`3`** (赠药执行) |
| `PUBLIC_AID_APPROVED_CNY` (元) | `0` | `0` | `3600` *(工会互助)* | `5600` | `5600` |
| `AID_PENDING_DAYS` (天) | `0` | `18` | `0` | `12` | `0` |
| `OVERALL_REIMB_RATIO_PCT` (%) | `64.0` | `65.3` | `67.0` | `81.0` | `83.5` |
| `OUT_OF_CATALOG_RATIO_PCT` (%) | `22.5` | `21.0` | `16.4` | `13.2` | `12.0` |
| `MONTHLY_NET_OOP_CNY` (元) | `8200` | `8800` | `7800` | `2400` | `1900` |
| `OOP_TO_INCOME_PCT` (%) | `58.6` | `62.9` | `55.7` | `17.1` | `13.6` |
| **`FINANCIAL_TOXICITY_GRADE`** (`dots`, 0–3) | **`2`** (中度承压) | **`2`** (中度承压) | **`2`** (中度承压) | **`1`** (轻度承压) | **`0`** (支出可控) |
| `MONTHLY_NON_MED_COST_CNY` (元) | `3800` | `3400` | `2200` *(改本地双通道)* | `1600` | `1400` |
| `CAREGIVER_LEAVE_DAYS` (天) | `5` | `4` | `3` | `2` | `2` |

#### 档案 B：`profile-b` · 何静姝（46 岁女性 · 本地居民医保 · 百万医疗险 + 慈善买 3 赠 3 + 民政大病救助）
- **背景画像**：四川成都城乡居民医保参保人，因 HER2 阳性乳腺癌术后接受靶向联合 ADC 药物治疗。基线居民医保报销比例较低且存在高值目录外自费药，初期月自付超家庭收入 `75%`（经济毒性 `3 级`）。通过工作台统筹办理门特认定、双通道院外取药、百万医疗险 1 万元免赔额理赔、慈善基金会「买 3 赠 3」援助项目及民政因病致贫重病医疗救助，5 个月内综合报销减负率由 `48.2%` 提升至 `84.6%`，经济毒性降至 `1 级`。
- **5 点完整指标轨迹**：

| 指标键 (`key`) | `2026-06-18` (初治高压) | `2026-07-18` (材料归档) | `2026-08-18` (多线获批) | `2026-10-18` (赠药+救助) | `2026-11-20` (平稳维持) |
|---|---:|---:|---:|---:|---:|
| `MENTE_DAYS_LEFT` (天) | `190` | `160` | `129` | `68` | `35` *(续批准备)* |
| `CROSS_PROVINCE_DAYS_LEFT` (天) | `365` *(本地就医)* | `365` | `365` | `365` | `365` |
| `DESIGNATED_HOSP_COUNT` (家) | `1` | `2` *(增绑双通道药店)* | `2` | `2` | `2` |
| `DUAL_CHANNEL_RX_DAYS_LEFT` (天) | `18` | `25` | `21` | `24` | `20` |
| `DRUG_SUPPLY_DAYS_ON_HAND` (天) | `19` | `26` | `22` | `25` | `21` |
| `DUAL_CHANNEL_REIMB_PCT` (%) | `60.0` | `62.0` | `65.0` | `65.0` | `65.0` |
| `ANNUAL_TOTAL_MED_CNY` (元) | `54000` | `89500` | `126000` | `162000` | `184500` |
| `ANNUAL_OOP_CNY` (元) | `28000` | `42600` | `31200` *(百万医疗险赔付)* | `29400` *(民政救助到账)* | `28400` |
| `BASIC_INS_CAP_USAGE_PCT` (%) | `21.0` | `34.8` | `48.5` | `61.2` | `69.4` |
| `HUIMINBAO_DEDUCTIBLE_PCT` (%) | `100.0` *(超 1 万线)* | `100.0` | `100.0` | `100.0` | `100.0` |
| `CLAIM_DOC_READY_PCT` (%) | `66.7` | `100.0` | `100.0` | `100.0` | `100.0` |
| **`REIMBURSEMENT_AUDIT_STAGE`** (`dots`, 0–3) | **`0`** (待整理) | **`1`** (初审中) | **`3`** (已到账结案) | **`3`** (续赔结案) | **`3`** (续赔结案) |
| `PAP_SELF_PAY_BOXES` (盒) | `1` | `2` | `3` *(满买 3 条件)* | `3` | `3` |
| `PAP_FREE_DRUG_DAYS_LEFT` (天) | `0` | `0` | `0` | `84` *(领赠药 3 盒)* | `52` |
| **`PAP_CYCLE_STATUS_GRADE`** (`dots`, 0–3) | **`0`** (自费累计) | **`0`** (自费累计) | **`1`** (评估初审) | **`2`** (批复待领) | **`3`** (赠药执行) |
| `PUBLIC_AID_APPROVED_CNY` (元) | `0` | `0` | `0` | `8500` *(民政大病救助)* | `10500` *(叠加妇联/残联补贴)* |
| `AID_PENDING_DAYS` (天) | `0` | `15` | `38` | `0` | `0` |
| `OVERALL_REIMB_RATIO_PCT` (%) | `48.2` | `52.4` | `75.2` | `81.9` | `84.6` |
| `OUT_OF_CATALOG_RATIO_PCT` (%) | `34.0` | `29.5` | `19.2` | `14.5` | `12.8` |
| `MONTHLY_NET_OOP_CNY` (元) | `9600` | `8400` | `3200` | `2600` | `2200` |
| `OOP_TO_INCOME_PCT` (%) | `78.5` | `68.8` | `26.2` | `21.3` | `18.0` |
| **`FINANCIAL_TOXICITY_GRADE`** (`dots`, 0–3) | **`3`** (重度毒性) | **`2`** (中度承压) | **`1`** (轻度承压) | **`1`** (轻度承压) | **`1`** (轻度承压) |
| `MONTHLY_NON_MED_COST_CNY` (元) | `1200` | `1100` | `950` | `900` | `850` |
| `CAREGIVER_LEAVE_DAYS` (天) | `4` | `3` | `2` | `2` | `1` |

---

## 4. 代表性生活服务与保障办理路径库（`treatment_courses` 映射）

供工作台「保障办理历程 / 泳道」与新增办理事项 `<dialog>` 弹窗预设下拉使用：

| 办理类别 (`courseKind`) | 代表性办理路径名称 | 适用人群与核心场景 | 标准材料与时效节点 | 核对与防断档要点 |
|---|---|---|---|---|
| `mente_cross_province_filing` | **门特/门慢待遇认定 + 跨省异地就医备案续批路径** | 恶性肿瘤需长期门诊靶向/化疗/内分泌治疗，或跨省赴上级医院诊疗的患者 | 病理报告、出院小结、二级以上医院诊断证明、医保电子凭证；国家医保服务平台 APP 在线备案 | 门特到期前 **60 天预警、30 天复审**；跨省转诊备案前核实就医地是否支持门特跨省直接结算 |
| `dual_channel_dtp_rx` | **双通道国谈药电子处方外配与定点 DTP 药店直结路径** | 医院药房暂缺货或需在院外定点双通道药店直接医保结算国谈抗肿瘤药的患者 | 双通道责任医师开具的电子流转处方、身份证/医保码、既往用药记录 | 外配处方常限 **72 小时内有效**；手头余药 `≤7 天` 提前预约复诊并电话确认 DTP 药店库存 |
| `huiminbao_commercial_claim` | **城市惠民保 / 商业百万医疗险理赔材料归档与申赔路径** | 参保地方惠民保或商业医疗险，且本年度自付已接近/跨过免赔额（1–2 万元）的患者 | 收费票据（电子发票）、医保结算单、费用总清单、出院小结/门特病历、病理/基因报告、银行卡 | 核对特药目录外保障条款与既往症约定；补件提醒需在 **10 个工作日内** 上传完毕防撤案 |
| `charity_pap_cycle` | **慈善基金会患者援助项目（PAP 买赠）周期核验路径** | 使用高值创新靶向/免疫/ADC 药、符合基金会「买 N 赠 M」或低保免费援助条件的患者 | 正规机打购药发票、药品空盒/防伪码、项目指定医生签字的医学评估表、低保/收入证明 | 严格按周期保留原始发票与药盒；自费盒数达标前 **14 天** 发起医学评估初审防领药断档 |
| `public_aid_rescue` | **民政大病医疗救助 / 总工会职工互助 / 残联补贴申领路径** | 家庭经济毒性 `≥2 级`、参保工会职工医疗互助或符合民政/残联救助条件的重疾家庭 | 医保+大病保险结算单、家庭收入/困难认定表、工会会员证明/残疾人证、银行账户 | 工会互助通常限定 **结算后 6 个月内** 申请；民政救助在基本医保与大病保险结算后申请二次托底 |

---

## 5. 保障政策与患者援助项目粗筛匹配规则（6 项代表性项目 + 硬性排除规则）

为复用工作台精准粗筛引擎（`public/trial-match.js` & `prototypes/v0.1/trial-match.js`，挂载 `globalThis.TRIAL_MATCH` 并兼容 `globalThis.LifeServiceMatch`），本工作台将「临床试验粗筛」模块升级为 **「保障政策与慈善援助项目粗筛」**，覆盖 6 项代表性跨病种肿瘤/重疾保障与援助项目：

| 序号 | 项目编号 (`nctId`) | 项目中文名称与英文标识 | 适用范围 (`conditions`) | 核心保障/援助内容 (`interventions`) | 类别与属性 | 覆盖地区 | 核心资格关注点 |
|---:|---|---|---|---|---|---|---|
| **1** | `PAP-CCF-2026-01` | **中国癌症基金会（CCF）肿瘤靶向药物患者援助项目（买 2 赠 2 / 后续续领）**<br>*China Cancer Foundation Targeted Oncology Patient Assistance Program (PAP Buy-2-Get-2)* | `Oncology Patient Assistance (PAP)`、`Dual-Channel Targeted Therapy`、`Out-of-Pocket Financial Relief` | `PAP Buy-2-Get-2 Free Drug Cycle + Medical Evaluation Renewal` | `ASSISTANCE` · `INTERVENTIONAL` | 全国定点领药点 (`hasChinaSite: true`) | 确诊恶性肿瘤且经项目医师评估符合适应症、自费购买规定盒数并保留机打发票与空盒；**非健康人群/非商业推广活动** |
| **2** | `INS-HMB-2026-02` | **城市普惠型商业补充医疗保险（惠民保）医保目录内外住院与特定高额药品理赔通道**<br>*City Inclusive Commercial Supplementary Medical Insurance (Huiminbao) Claim & Specialty Drug Reimbursement* | `Huiminbao Supplementary Insurance`、`High-Cost Oncology Specialty Drugs`、`Annual Deductible Tracking` | `Post-Deductible 70%-80% Reimbursement for Inpatient & Specialty Drugs` | `INSURANCE` · `INTERVENTIONAL` | 参保地城市 (`hasChinaSite: true`) | 有效基本医保参保人且在保期内，年度合规自付跨越免赔额（常为 1.5–2 万元），需齐备 6 件套结算凭证 |
| **3** | `MED-DC-2026-03` | **国家医保谈判抗肿瘤药品「双通道」电子处方流转与跨省异地直接结算服务**<br>*National Negotiated Oncology Drugs Dual-Channel E-Prescription & Cross-Province Direct Settlement* | `National Negotiated Drugs (NRDL)`、`Dual-Channel DTP Pharmacy`、`Cross-Province Medical Filing` | `E-Prescription Transfer (72h Window) + Direct Insurance Settlement at DTP Pharmacy` | `POLICY` · `INTERVENTIONAL` | 全国联网统筹区 (`hasChinaSite: true`) | 已办理恶性肿瘤门特/门慢认定及（如需）异地就医备案，由定点医院双通道责任医师开具流转处方 |
| **4** | `AID-MCA-2026-04` | **民政部门因病致贫重病患者医疗救助与低保边缘家庭二次托底补助**<br>*Civil Affairs Catastrophic Illness Medical Assistance & Financial Toxicity Relief Program* | `Catastrophic Medical Assistance`、`Financial Toxicity Grade 2-3`、`Rural/Urban Resident Insurance` | `Secondary Out-of-Pocket Assistance After Basic & Critical Illness Insurance` | `PUBLIC_AID` · `OBSERVATIONAL` | 户籍地/常住地民政部门 (`hasChinaSite: true`) | 经基本医保与大病保险报销后，年度个人负担合规费用仍超过当地因病致贫重病认定标准 |
| **5** | `AID-ACFTU-2026-05` | **总工会在职职工大病医疗互助保障与困难职工生活帮扶计划**<br>*Trade Union Employee Critical Illness Mutual Aid & Hardship Subsidy Program* | `Employee Medical Mutual Aid`、`Urban Employee Basic Insurance`、`Workplace Caregiver Support` | `Lump-Sum / Proportional Mutual Aid Payout Within 6 Months of Settlement` | `PUBLIC_AID` · `INTERVENTIONAL` | 参保单位所属工会 (`hasChinaSite: true`) | 工会会员且已参保当期职工大病医疗互助计划，需在医保结算后 6 个月内提交住院/门特结算单 |
| **6** | `PAP-BCF-2026-06` | **北京白求恩公益基金会肿瘤创新药物（ADC / 免疫治疗）患者援助与科普随访项目**<br>*Bethune Charitable Foundation Oncology Innovation (ADC/IO) Patient Assistance Program* | `ADC / Immunotherapy PAP`、`Buy-3-Get-3 Cycle`、`Financial Toxicity Mitigation` | `PAP Buy-3-Get-3 Drug Donation + Periodic Medical Assessment` | `ASSISTANCE` · `INTERVENTIONAL` | 全国合作领药药房 (`hasChinaSite: true`) | 经病理确诊且符合赠药适应症的肿瘤患者，按周期完成自费购药核验与指定医生评估 |

### 5.1 粗筛纯函数契约（`public/trial-match.js` & `prototypes/v0.1/trial-match.js`）
- **相关性正则（`hard: true`）**：匹配 `patient\s+assistance|pap\b|huiminbao|dual[-\s]?channel|cross[-\s]?province|medical\s+assistance|mutual\s+aid|reimbursement|deductible|financial\s+toxicity|nrdl|门特|门慢|异地就医|双通道|国谈药|惠民保|商保|理赔|慈善|赠药|援助|大病救助|医疗救助|工会|残联|自付|封顶线`。
- **硬性排除红线（`hard: true`）**：当 `facts.healthyVolunteers === true`、或命中健康人群体检/商业理财/非重疾预防性疫苗试验时，强制返回 `{ pct: 0, tier: '硬性条件不满足', ... }`。
- **双调用签名兼容**：同时支持 `TRIAL_MATCH.score(facts, prefs)` 与 `TRIAL_MATCH.score(TRIAL_MATCH.items(facts, prefs))`。
- **细分场景偏好（`prefs.subtype`）**：
  - `'life_mente_dual_channel'`：门特/门慢、异地就医备案与双通道国谈药流转
  - `'life_huiminbao_commercial'`：惠民保与商业医疗险理赔材料与免赔额
  - `'life_charity_pap'`：慈善基金会患者援助买赠周期（PAP）
  - `'life_public_aid_toxicity'`：民政大病救助、工会互助、残联补贴与经济毒性减负

---

## 6. 25 张 SQLite 数据表架构边界（0 主观判断列）

数据库文件 `life_service_workbench.sqlite` 严格遵循「25 张表、0 主观判断列、只记客观事实与凭证」原则（由 `@life-builder` 在 `schema/0001_initial.sql` 与 `schema/schema.sql` 中落地并冻结哈希）：

1. **主体与档案域（4 表）**：`subjects`（患者/家庭保障主体）、`subject_profiles`（参保地/医保类型/就诊医院/主病种客观档案）、`caregiver_contacts`（家属经办人/紧急联系人）、`designated_facilities`（绑定定点医院与双通道 DTP 药店清单）。
2. **备案与流转域（4 表）**：`mente_filings`（门特/门慢备案认定与到期续批记录）、`cross_province_filings`（异地就医备案记录与有效期）、`dual_channel_prescriptions`（双通道国谈药电子处方流转与核销记录）、`drug_supply_logs`（核心药品库存与取药日期台账）。
3. **费用与理赔域（5 表）**：`medical_bills`（住院/门特/外购药发票与医保结算单客观账单）、`annual_oop_ledgers`（年度医疗总费用/统筹/大病/自付汇总流水）、`insurance_policies`（惠民保/百万医疗险/重疾险保单客观条款与免赔额）、`insurance_claims`（理赔申请单、审核阶段与到账金额）、`claim_document_items`（理赔材料清单勾选与凭证路径）。
4. **慈善与公共救助域（4 表）**：`pap_enrollments`（慈善基金会 PAP 援助入组与买赠规则）、`pap_cycle_events`（自费购药盒数、医学评估与赠药领取节点）、`public_aid_applications`（民政/总工会/残联/红十字会大病救助申请与审批记录）、`non_medical_expenses`（跨城交通、住宿、陪护与请假天数客观台账）。
5. **指标、文档与工作台运行域（8 表）**：`metric_observations`（9 组 24 项客观指标时间序列与离散状态）、`treatment_courses`（保障办理路径与周期泳道）、`clinical_events`（关键报销/续批/领药里程碑事件）、`action_reminders`（到期倒计时与待办核对清单）、`imported_documents`（发票/结算单/备案表 PDF 与图片导入归档）、`trial_snapshots`（保障政策与慈善援助项目快照）、`private_notes`（私密备忘，`is_private=1` 三出口严格隔离不进 AI 上下文）、`workbench_settings`（工作台本地偏好与数据目录配置）。

> 所有表严禁出现「是否划算」「推荐购买」「建议停药」「风险高/低结论」等主观判断列；仅存储客观数值、日期、枚举状态码、票据号与官方文档来源。
