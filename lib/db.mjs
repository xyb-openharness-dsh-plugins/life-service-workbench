/**
 * 小生服宝 LifePal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与刘志强/何静姝演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'coverage_profile', 'filing_rx_milestones', 'treatment_courses',
  'claim_reimb_logs', 'pap_cycle_logs', 'public_aid_logs',
  'oop_logistics_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'mente_filing_countdown', title: '1. 门特/门慢与异地备案倒计时' },
  { key: 'dual_channel_rx', title: '2. 双通道国谈药处方与供药周期' },
  { key: 'annual_oop_cap', title: '3. 年度自付费用与封顶线追踪' },
  { key: 'huiminbao_commercial_claim', title: '4. 惠民保/商保理赔材料与进度' },
  { key: 'charity_pap_cycle', title: '5. 慈善基金会援助买赠周期' },
  { key: 'public_aid_timeline', title: '6. 残联/工会/民政大病救助' },
  { key: 'reimbursement_efficiency', title: '7. 多层次报销与综合减负效率' },
  { key: 'financial_burden_toxicity', title: '8. 家庭经济毒性与现金流压力' },
  { key: 'care_logistics_support', title: '9. 跨城就医交通与照护后勤' },
]

const DEFAULT_DASH_KEYS = [
  'MENTE_DAYS_LEFT',
  'ANNUAL_OOP_CNY',
  'REIMBURSEMENT_AUDIT_STAGE',
  'PAP_CYCLE_STATUS_GRADE',
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#1e5a8a', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insCov = db.prepare(`INSERT INTO coverage_profile
      (profile_key, recorded_date, insured_city_type_text, mente_verbatim_text, cross_province_text,
       dual_channel_rx_text, commercial_huiminbao_text, pap_aid_verbatim_text, primary_condition_text,
       agency_org, filing_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insMilestone = db.prepare(`INSERT INTO filing_rx_milestones
      (profile_key, checked_on, timepoint_label, mente_days_left, cross_province_days_left,
       rx_days_left, drug_stock_days, designated_count, settlement_note, filing_note_verbatim, agency_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insTreat = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt,
       cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insClaim = db.prepare(`INSERT INTO claim_reimb_logs
      (profile_key, logged_on, policy_name, deductible_pct, doc_ready_pct, reimbursement_audit_stage,
       claimed_cny, checklist_note, supplement_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insPap = db.prepare(`INSERT INTO pap_cycle_logs
      (profile_key, logged_on, pap_program_name, self_pay_boxes, free_drug_days_left, pap_cycle_status_grade,
       invoice_box_note, eval_form_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insAid = db.prepare(`INSERT INTO public_aid_logs
      (profile_key, assessed_on, aid_channel_text, approved_cny, pending_days,
       deadline_rule_note, window_status_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insOop = db.prepare(`INSERT INTO oop_logistics_logs
      (profile_key, logged_on, annual_total_cny, annual_oop_cny, cap_usage_pct,
       monthly_net_oop_cny, oop_to_income_pct, financial_toxicity_grade, monthly_non_med_cny,
       caregiver_leave_days, relief_plan_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length ? p.dashKeys : DEFAULT_DASH_KEYS
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.coverageRecord && p.coverageRecord.menteVerbatimText) {
        const cv = p.coverageRecord
        insCov.run(
          p.id, cv.recordedDate ?? null, cv.insuredCityTypeText || '', cv.menteVerbatimText,
          cv.crossProvinceText ?? null, cv.dualChannelRxText ?? null, cv.commercialHuiminbaoText ?? null,
          cv.papAidVerbatimText ?? null, cv.primaryConditionText ?? null,
          cv.agencyOrg ?? null, cv.filingRef ?? null, seed.TODAY,
        )
        if (cv.summaryLabel) insFact.run(p.id, 'coverage_summary_label', cv.summaryLabel, seed.TODAY)
      }
      for (const fm of p.filingMilestones || []) {
        insMilestone.run(
          p.id, fm.checkedOn, fm.timepointLabel || 'followup', fm.menteDaysLeft ?? null,
          fm.crossProvinceDaysLeft ?? null, fm.rxDaysLeft ?? null, fm.drugStockDays ?? null,
          fm.designatedCount ?? null, fm.settlementNote ?? null, fm.filingNoteVerbatim ?? null,
          fm.agencyOrg ?? null, fm.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insTreat.run(
          p.id, t.courseKind, t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.doseAdjustCnt ?? null, t.cycleCount ?? null, t.cumulativeNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const cl of p.claimReimbLogs || []) {
        insClaim.run(
          p.id, cl.loggedOn, cl.policyName ?? null, cl.deductiblePct ?? null, cl.docReadyPct ?? null,
          cl.reimbursementAuditStage ?? null, cl.claimedCny ?? null, cl.checklistNote ?? null,
          cl.supplementNote ?? null, cl.org ?? null, cl.note ?? null, cl.private ? 1 : 0,
        )
      }
      for (const pp of p.papCycleLogs || []) {
        insPap.run(
          p.id, pp.loggedOn, pp.papProgramName ?? null, pp.selfPayBoxes ?? null,
          pp.freeDrugDaysLeft ?? null, pp.papCycleStatusGrade ?? null,
          pp.invoiceBoxNote ?? null, pp.evalFormNote ?? null, pp.org ?? null, pp.note ?? null, pp.private ? 1 : 0,
        )
      }
      for (const pa of p.publicAidLogs || []) {
        insAid.run(
          p.id, pa.assessedOn, pa.aidChannelText ?? null, pa.approvedCny ?? null,
          pa.pendingDays ?? null, pa.deadlineRuleNote ?? null, pa.windowStatusNote ?? null,
          pa.org ?? null, pa.note ?? null, pa.private ? 1 : 0,
        )
      }
      for (const ol of p.oopLogisticsLogs || []) {
        insOop.run(
          p.id, ol.loggedOn, ol.annualTotalCny ?? null, ol.annualOopCny ?? null,
          ol.capUsagePct ?? null, ol.monthlyNetOopCny ?? null, ol.oopToIncomePct ?? null,
          ol.financialToxicityGrade ?? null, ol.monthlyNonMedCny ?? null, ol.caregiverLeaveDays ?? null,
          ol.reliefPlanNote ?? null, ol.note ?? null, ol.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '患者', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `POLICY:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '政策/项目状态，未核实', seed.TODAY,
        )
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }
  const covRow = db.prepare('SELECT * FROM coverage_profile WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const sumFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'coverage_summary_label' ORDER BY ver DESC LIMIT 1").get(profileKey)
  const coverageRecord = covRow ? {
    recordedDate: covRow.recorded_date,
    insuredCityTypeText: covRow.insured_city_type_text,
    menteVerbatimText: covRow.mente_verbatim_text,
    crossProvinceText: covRow.cross_province_text,
    dualChannelRxText: covRow.dual_channel_rx_text,
    commercialHuiminbaoText: covRow.commercial_huiminbao_text,
    papAidVerbatimText: covRow.pap_aid_verbatim_text,
    primaryConditionText: covRow.primary_condition_text,
    agencyOrg: covRow.agency_org,
    filingRef: covRow.filing_ref,
    summaryLabel: sumFact?.fact_value || covRow.insured_city_type_text || '',
  } : null

  const filingMilestones = db.prepare('SELECT * FROM filing_rx_milestones WHERE profile_key = ? ORDER BY checked_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    checkedOn: r.checked_on,
    timepointLabel: r.timepoint_label,
    menteDaysLeft: r.mente_days_left,
    crossProvinceDaysLeft: r.cross_province_days_left,
    rxDaysLeft: r.rx_days_left,
    drugStockDays: r.drug_stock_days,
    designatedCount: r.designated_count,
    settlementNote: r.settlement_note,
    filingNoteVerbatim: r.filing_note_verbatim,
    agencyOrg: r.agency_org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const treatments = db.prepare('SELECT * FROM treatment_courses WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    doseAdjustCnt: r.dose_adjust_cnt,
    cycleCount: r.cycle_count,
    cumulativeNote: r.cumulative_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const claimReimbLogs = db.prepare('SELECT * FROM claim_reimb_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    policyName: r.policy_name,
    deductiblePct: r.deductible_pct,
    docReadyPct: r.doc_ready_pct,
    reimbursementAuditStage: r.reimbursement_audit_stage,
    claimedCny: r.claimed_cny,
    checklistNote: r.checklist_note,
    supplementNote: r.supplement_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const papCycleLogs = db.prepare('SELECT * FROM pap_cycle_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    papProgramName: r.pap_program_name,
    selfPayBoxes: r.self_pay_boxes,
    freeDrugDaysLeft: r.free_drug_days_left,
    papCycleStatusGrade: r.pap_cycle_status_grade,
    invoiceBoxNote: r.invoice_box_note,
    evalFormNote: r.eval_form_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const publicAidLogs = db.prepare('SELECT * FROM public_aid_logs WHERE profile_key = ? ORDER BY assessed_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    assessedOn: r.assessed_on,
    aidChannelText: r.aid_channel_text,
    approvedCny: r.approved_cny,
    pendingDays: r.pending_days,
    deadlineRuleNote: r.deadline_rule_note,
    windowStatusNote: r.window_status_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const oopLogisticsLogs = db.prepare('SELECT * FROM oop_logistics_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    annualTotalCny: r.annual_total_cny,
    annualOopCny: r.annual_oop_cny,
    capUsagePct: r.cap_usage_pct,
    monthlyNetOopCny: r.monthly_net_oop_cny,
    oopToIncomePct: r.oop_to_income_pct,
    financialToxicityGrade: r.financial_toxicity_grade,
    monthlyNonMedCny: r.monthly_non_med_cny,
    caregiverLeaveDays: r.caregiver_leave_days,
    reliefPlanNote: r.relief_plan_note,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, DEFAULT_DASH_KEYS),
    isDemo: Boolean(s.is_demo),
    coverageRecord,
    filingMilestones,
    treatments,
    labs,
    claimReimbLogs,
    papCycleLogs,
    publicAidLogs,
    oopLogisticsLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-11-28' } } })()
  return {
    TODAY: seed.TODAY || '2026-11-28',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-11-28') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('患者姓名/称呼不能为空')
  const key = String(input.profileKey || ('life-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建生活服务与保障台账档案').trim()
  const headline = String(input.headline || `${name} 的本机生活服务与多层次保障台账，可陆续登记门特续批倒计时、异地备案、双通道处方、理赔材料与慈善赠药周期。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '首次建档保障起点').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(DEFAULT_DASH_KEYS), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.insuredCityTypeText || input.menteVerbatimText || input.crossProvinceText) {
    db.prepare(`INSERT INTO coverage_profile
      (profile_key, recorded_date, insured_city_type_text, mente_verbatim_text, cross_province_text, dual_channel_rx_text, created_on)
      VALUES (?,?,?,?,?,?,?)`)
      .run(key, anchorDate, String(input.insuredCityTypeText || '待补充参保地与险种'), String(input.menteVerbatimText || '待补充门特/门慢认定记录'), input.crossProvinceText ?? null, input.dualChannelRxText ?? null, today)
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或机构名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '台账核对',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '手工登记', p.org || '患者/家属自录', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('保障办理事项名称不能为空')
    const info = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, dose_adjust_cnt, cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'other', title, p.regimenText ?? null, p.startDate || today,
        p.endDate || null, p.doseAdjustCnt ? Number(p.doseAdjustCnt) : null, p.cycleCount ? Number(p.cycleCount) : null,
        p.cumulativeNote ?? null, p.statusText || '办理中', p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'claim_reimb') {
    const info = db.prepare(`INSERT INTO claim_reimb_logs
      (profile_key, logged_on, policy_name, deductible_pct, doc_ready_pct, reimbursement_audit_stage, claimed_cny, checklist_note, supplement_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today, p.policyName ?? null,
        p.deductiblePct != null && p.deductiblePct !== '' ? Number(p.deductiblePct) : null,
        p.docReadyPct != null && p.docReadyPct !== '' ? Number(p.docReadyPct) : null,
        p.reimbursementAuditStage != null && p.reimbursementAuditStage !== '' ? Number(p.reimbursementAuditStage) : null,
        p.claimedCny != null && p.claimedCny !== '' ? Number(p.claimedCny) : null,
        p.checklistNote ?? null, p.supplementNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'pap_cycle') {
    const info = db.prepare(`INSERT INTO pap_cycle_logs
      (profile_key, logged_on, pap_program_name, self_pay_boxes, free_drug_days_left, pap_cycle_status_grade, invoice_box_note, eval_form_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today, p.papProgramName ?? null,
        p.selfPayBoxes != null && p.selfPayBoxes !== '' ? Number(p.selfPayBoxes) : null,
        p.freeDrugDaysLeft != null && p.freeDrugDaysLeft !== '' ? Number(p.freeDrugDaysLeft) : null,
        p.papCycleStatusGrade != null && p.papCycleStatusGrade !== '' ? Number(p.papCycleStatusGrade) : null,
        p.invoiceBoxNote ?? null, p.evalFormNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'public_aid') {
    const info = db.prepare(`INSERT INTO public_aid_logs
      (profile_key, assessed_on, aid_channel_text, approved_cny, pending_days, deadline_rule_note, window_status_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.assessedOn || today, p.aidChannelText ?? null,
        p.approvedCny != null && p.approvedCny !== '' ? Number(p.approvedCny) : null,
        p.pendingDays != null && p.pendingDays !== '' ? Number(p.pendingDays) : null,
        p.deadlineRuleNote ?? null, p.windowStatusNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'oop_logistics') {
    const info = db.prepare(`INSERT INTO oop_logistics_logs
      (profile_key, logged_on, annual_total_cny, annual_oop_cny, cap_usage_pct, monthly_net_oop_cny, oop_to_income_pct, financial_toxicity_grade, monthly_non_med_cny, caregiver_leave_days, relief_plan_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today,
        p.annualTotalCny != null && p.annualTotalCny !== '' ? Number(p.annualTotalCny) : null,
        p.annualOopCny != null && p.annualOopCny !== '' ? Number(p.annualOopCny) : null,
        p.capUsagePct != null && p.capUsagePct !== '' ? Number(p.capUsagePct) : null,
        p.monthlyNetOopCny != null && p.monthlyNetOopCny !== '' ? Number(p.monthlyNetOopCny) : null,
        p.oopToIncomePct != null && p.oopToIncomePct !== '' ? Number(p.oopToIncomePct) : null,
        p.financialToxicityGrade != null && p.financialToxicityGrade !== '' ? Number(p.financialToxicityGrade) : null,
        p.monthlyNonMedCny != null && p.monthlyNonMedCny !== '' ? Number(p.monthlyNonMedCny) : null,
        p.caregiverLeaveDays != null && p.caregiverLeaveDays !== '' ? Number(p.caregiverLeaveDays) : null,
        p.reliefPlanNote ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('待办/待问内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,1,?,NULL,?,1)`)
      .run(key, p.itemKind || 'question', content, p.sourceRef ?? null, p.addedOn || today, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('私密感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '患者/家属', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('药品名称不能为空')
    const info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(key, name, p.schedule ?? null, p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('凭证名称不能为空')
    const info = db.prepare('INSERT INTO documents (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on) VALUES (?,?,?,?,?,?,?,?)')
      .run(key, name, p.docType || '结算/理赔原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  throw new Error('不支持的记录类型：' + kind)
}
