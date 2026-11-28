/* 跨病种肿瘤与重疾生活服务工作台（小生服宝 LifePal · life-service-workbench）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/家属视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 生活服务与保障导航数据层红线（0 判读列）：
 *   A. 全库不设任何主观判断类、核保承诺类或入选资格类列名；
 *   B. 门特/门慢认定、跨省异地就医备案、双通道责任医师电子处方、商保/惠民保批单与基金会规则仅原话照录，工作台绝不推算待遇资格；
 *   C. 9 大分组 24 项核心指标（含 REIMBURSEMENT_AUDIT_STAGE / PAP_CYCLE_STATUS_GRADE / FINANCIAL_TOXICITY_GRADE 离散散点）仅存客观数值与参考阈值；
 *   D. 保障与援助项目粗筛仅存核对项数（matched_count / checked_count / unknown_count），符合度 pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 办理导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 58岁男 · 徐州职工医保跨省上海 · 门特+双通道+惠民保+PAP买2赠2）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 保障建档或门特生效锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「门特认定与跨省异地备案生效」「居民医保门特与多层次救助建档」
  action_plan   TEXT,            -- 医保窗口/主诊团队办理提醒【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 9大保障随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联政策/规范条目备注，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心保障与费用监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 建档基线 / 费用爬坡 / 集中申报 / 理赔兑现 / 续批收官
  value         REAL,            -- 数值型客观记录值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 客观参考下限
  ref_high      REAL,            -- 客观参考上限
  method        TEXT,            -- 医保结算单 / 国家医保APP / 商保理赔单 / PAP领药单 / 家庭台账
  org           TEXT,            -- 经办机构或「患者/家属自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、跨病种生活服务与保障导航专属业务实体（7） ---------- */

/* 1. 参保地、门特/门慢认定、异地备案、双通道与补充商业保险客观底账原话 */
CREATE TABLE IF NOT EXISTS coverage_profile (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  recorded_date             TEXT,            -- 备案或底账核对日期
  insured_city_type_text    TEXT NOT NULL,   -- 参保统筹区与险种原话（如 江苏徐州城镇职工基本医保 / 四川成都城乡居民基本医保）
  mente_verbatim_text       TEXT NOT NULL,   -- 门特/门慢认定病种、编号与有效期原话（工作台绝不推算）
  cross_province_text       TEXT,            -- 跨省/省内异地就医备案类型、就医地与直接结算状态原话
  dual_channel_rx_text      TEXT,            -- 双通道国谈药责任医师、定点医院与定点 DTP 药店绑定原话
  commercial_huiminbao_text TEXT,            -- 城市惠民保 / 商业百万医疗险保单名称与免赔额条款原话
  pap_aid_verbatim_text     TEXT,            -- 慈善基金会 PAP 买赠规则及工会/民政/残联救助渠道原话
  primary_condition_text    TEXT,            -- 关联临床病种与当前用药周期客观说明
  agency_org                TEXT,
  filing_ref                TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER,
  created_on                TEXT
);

/* 2. 门特续批、异地备案有效期与双通道处方余药核对里程碑记录 */
CREATE TABLE IF NOT EXISTS filing_rx_milestones (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  checked_on               TEXT NOT NULL,
  timepoint_label          TEXT NOT NULL,   -- baseline / climb / apply / payout / renewal
  mente_days_left          INTEGER,         -- 门特/门慢备案剩余有效天数
  cross_province_days_left INTEGER,         -- 异地就医备案剩余有效天数
  rx_days_left             INTEGER,         -- 双通道电子处方续方倒计时（天）
  drug_stock_days          INTEGER,         -- 手头核心国谈药余药可用天数
  designated_count         INTEGER,         -- 已绑定定点医院与双通道 DTP 药店数（家）
  settlement_note          TEXT,            -- 直接结算比例与电子处方核销状态备注
  filing_note_verbatim     TEXT,            -- 国家医保服务平台/经办窗口回执原话照录
  agency_org               TEXT,
  note                     TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER,
  created_on               TEXT
);

/* 3. 生活服务与多层次保障办理路径历程（用于一图秀顶部 3 泳道） */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- mente_cross_province_filing / dual_channel_dtp_rx / huiminbao_commercial_claim / charity_pap_cycle / public_aid_rescue / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text     TEXT,              -- 完整办理事项、渠道与所需材料说明
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示持续有效或办理中
  dose_adjust_cnt  INTEGER,           -- 续批/补件/变更次数
  cycle_count      INTEGER,           -- 办理轮次或周期数
  cumulative_note  TEXT,              -- 关键回执号、到账金额或时限提醒备注
  status_text      TEXT,              -- 已办结 / 持续有效 / 审核中 / 待续批
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 惠民保 / 商业医疗险理赔材料清单、免赔额与审核到账日志 */
CREATE TABLE IF NOT EXISTS claim_reimb_logs (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on                 TEXT NOT NULL,
  policy_name               TEXT,            -- 保单名称（如 徐州惠民保 / 百万医疗险）
  deductible_pct            REAL,            -- 免赔额达标进度（%）
  doc_ready_pct             REAL,            -- 理赔 6 件套材料齐备率（%）
  reimbursement_audit_stage INTEGER,         -- 理赔审核阶段（0–3 离散节点：0待整理/1初审补件/2终审待打款/3已到账结案）
  claimed_cny               REAL,            -- 本次获赔/核定报销金额（元）
  checklist_note            TEXT,            -- 发票/医保结算单/费用总清单/出院小结核对记录
  supplement_note           TEXT,            -- 保险公司补件要求或结案通知原话
  org                       TEXT,
  note                      TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER
);

/* 5. 慈善基金会患者援助项目（PAP 买赠周期）核验与领药日志 */
CREATE TABLE IF NOT EXISTS pap_cycle_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  pap_program_name       TEXT,            -- 基金会与项目名称（如 中国癌症基金会买2赠2 / 白求恩公益基金会买3赠3）
  self_pay_boxes         INTEGER,         -- 本轮已自费购药盒数
  free_drug_days_left    INTEGER,         -- 本轮赠药剩余可用天数
  pap_cycle_status_grade INTEGER,         -- 慈善赠药周期状态（0–3 离散节点：0自费累计/1评估初审/2批复待领/3赠药执行）
  invoice_box_note       TEXT,            -- 机打购药发票、防伪药盒与指定药房领药核验记录
  eval_form_note         TEXT,            -- 项目指定医生医学评估表签字与复核窗口说明
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* 6. 民政大病救助、总工会职工医疗互助与残联/妇联专项补贴申领日志 */
CREATE TABLE IF NOT EXISTS public_aid_logs (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on         TEXT NOT NULL,
  aid_channel_text    TEXT,            -- 救助渠道（总工会职工大病互助 / 民政因病致贫重病救助 / 残联康复补贴 / 妇联专项）
  approved_cny        REAL,            -- 累计获批到账救助金额（元）
  pending_days        INTEGER,         -- 当前申请在审等待天数
  deadline_rule_note  TEXT,            -- 申领时限规定（如 医保结算后6个月内申报工会互助）
  window_status_note  TEXT,            -- 街道/民政/工会受理回执与补件进度原话
  org                 TEXT,
  note                TEXT,
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 7. 年度自付封顶线、家庭经济毒性分级与跨城就医后勤成本日志 */
CREATE TABLE IF NOT EXISTS oop_logistics_logs (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on                TEXT NOT NULL,
  annual_total_cny         REAL,            -- 本年度医疗总费用累计（元）
  annual_oop_cny           REAL,            -- 本年度个人净现金自付累计（元）
  cap_usage_pct            REAL,            -- 基本医保年度封顶线已用比例（%）
  monthly_net_oop_cny      REAL,            -- 近30天家庭净医疗现金支出（元）
  oop_to_income_pct        REAL,            -- 医疗自付占家庭可支配收入比（%）
  financial_toxicity_grade INTEGER,         -- 家庭医疗经济毒性客观分级（0–3 离散节点）
  monthly_non_med_cny      REAL,            -- 月度异地交通/住宿/陪护非医疗支出（元）
  caregiver_leave_days     REAL,            -- 家属月度请假陪诊天数
  relief_plan_note         TEXT,            -- 跨城复查合并、转本地双通道药店或救助衔接备注
  note                     TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER
);

/* ---------- 四、私密感受、窗口办理清单与保障项目粗筛（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / financial_stress / claim_anxiety / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 自费账单压力 / 异地报销奔波疲惫 / 理赔到账后的安心感
  body          TEXT NOT NULL,
  author        TEXT,            -- 患者 / 家属经办人
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 门特续批材料 / 双通道72h处方 / 惠民保补件 / PAP评估表）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待办/待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '政策/项目状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、票据凭证档案、在用药品、经办机构与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 门特认定与异地备案单 / 医保结算单 / 商保理赔结案书 / 慈善赠药批复单
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 凭证核心数据与批复原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 双通道处方周期与慈善买赠规则原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_coverage_profile ON coverage_profile(profile_key, recorded_date);
CREATE INDEX IF NOT EXISTS idx_filing_milestones_profile ON filing_rx_milestones(profile_key, checked_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_claim_reimb_profile ON claim_reimb_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_pap_cycle_profile ON pap_cycle_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_public_aid_profile ON public_aid_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_oop_logistics_profile ON oop_logistics_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
