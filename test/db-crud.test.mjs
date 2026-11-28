import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种、建档、新增生活服务保障台账记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 9)
    assert.ok(boot.METRIC_DEFS.length >= 22)
    const dotKeys = boot.METRIC_DEFS.filter((m) => m.chartMode === 'dots').map((m) => m.key)
    assert.deepEqual(dotKeys.sort(), ['FINANCIAL_TOXICITY_GRADE', 'PAP_CYCLE_STATUS_GRADE', 'REIMBURSEMENT_AUDIT_STAGE'])
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.ok(boot.profiles[0].name.includes('刘志强'))
    assert.ok(boot.profiles[1].name.includes('何静姝'))
    assert.ok(boot.profiles[0].coverageRecord.menteVerbatimText.includes('门'))

    const created = createSubject(db, {
      name: '张建华',
      ageYears: 55,
      tag: '职工医保异地就医 · 门特+双通道',
      insuredCityTypeText: '南京市城镇职工基本医疗保险',
      menteVerbatimText: '恶性肿瘤门诊特殊疾病认定有效',
    })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'MENTE_DAYS_LEFT', value: 180, unit: '天' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'dual_channel_dtp_rx', title: '双通道DTP电子处方直结', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'claim_reimb', profileKey: created.profileKey, payload: { policyName: '城市惠民保', deductiblePct: 100, docReadyPct: 100, reimbursementAuditStage: 3, claimedCny: 8600 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '市医保中心', dept: '异地就医与门特窗口' })
    assert.equal(r4.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
