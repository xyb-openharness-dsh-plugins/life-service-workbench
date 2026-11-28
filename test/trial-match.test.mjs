import test from 'node:test'
import assert from 'node:assert/strict'
import '../public/trial-match.js'

const TM = globalThis.TRIAL_MATCH

test('保障与援助粗筛纯函数（globalThis.TRIAL_MATCH）：正常匹配 + 双签名兼容 + 健康人群硬性排除（pct: 0）', () => {
  assert.ok(TM && typeof TM.score === 'function' && typeof TM.items === 'function')

  const papProject = {
    title: 'China Cancer Foundation Targeted Oncology Patient Assistance Program (PAP Buy-2-Get-2 Cycle)',
    conditions: ['Oncology Patient Assistance (PAP)', 'Dual-Channel Targeted Therapy'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'ACTIVE',
    hasChinaSite: true,
    healthyVolunteers: false,
    isLifeServiceSpecific: true,
  }
  const sc1 = TM.score(papProject, { type: 'interventional', region: 'china', subtype: 'life_charity_pap' })
  assert.ok(sc1.pct >= 75)
  assert.equal(sc1.tier, '字段都对得上')

  /* 兼容 score(items(facts, prefs)) 调用方式 */
  const sc1b = TM.score(TM.items(papProject, { type: 'interventional', region: 'china', subtype: 'life_charity_pap' }))
  assert.equal(sc1b.pct, sc1.pct)
  assert.equal(sc1b.tier, '字段都对得上')

  const healthyTrial = {
    title: 'Phase 1 Safety and Immunogenicity Study of Preventive Vaccine in Healthy Volunteers',
    conditions: ['Healthy Volunteers', 'Reimbursement'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: true,
  }
  const sc2 = TM.score(healthyTrial, { type: 'interventional', region: 'china', subtype: 'all' })
  assert.equal(sc2.pct, 0)
  assert.equal(sc2.tier, '硬性条件不满足')

  const unrelated = {
    title: 'Study of Cosmetic Cream in Unrelated Mild Skin Dryness Subjects',
    conditions: ['Dry Skin'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
  }
  const sc3 = TM.score(unrelated, { type: 'all', region: 'all', subtype: 'all' })
  assert.equal(sc3.pct, 0)
  assert.equal(sc3.tier, '硬性条件不满足')
})
