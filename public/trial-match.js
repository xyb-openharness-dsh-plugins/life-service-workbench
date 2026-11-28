/* 35 号 · 跨病种保障政策与慈善援助项目粗筛纯函数（小生服宝 LifePal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试/适用人群红线：健康志愿者试验、预防性疫苗试验或无关病种商业活动一律判「硬性条件不满足」（pct: 0）；
 *   5. 符合度 pct 只在展示层计算，不写判读列、不称"入选资格"或"理赔承诺"；
 *   6. 登记状态一律标注「未核实，以官方登记页与经办机构为准 · 快照 2026-11-28」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /patient\s+assistance|\bpap\b|huiminbao|dual[-\s]?channel|cross[-\s]?province|medical\s+assistance|mutual\s+aid|reimbursement|deductible|financial\s+toxicity|\bnrdl\b|supplementary\s+insurance|catastrophic\s+illness|out[-\s]?of[-\s]?pocket|门特|门慢|异地就医|双通道|国谈药|惠民保|商保|百万医疗|理赔|慈善|赠药|患者援助|大病救助|医疗救助|工会互助|工会|残联|自付|封顶线/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefSubtype = prefs && prefs.subtype ? String(prefs.subtype) : 'all'

    /* ① 领域相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isLifeServiceSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台领域相关（门特/异地备案、双通道国谈药、惠民保/商保理赔、慈善 PAP 买赠或大病医疗救助）',
      hard: true,
      got: '项目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '项目名称或适用范围字段包含双通道 / 门特 / 惠民保 / PAP Patient Assistance / Reimbursement / Medical Assistance 相关词条'
    })

    /* ①b 适用人群红线：健康志愿者 / 预防性疫苗试验不适用肿瘤与重疾患者保障申领 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/patient\s+assistance|reimbursement|慈善|理赔|救助/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '适用对象为肿瘤与重大疾病参保患者或困难家庭（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '字段提示：面向健康志愿者或属于预防性疫苗试验',
        req: '本台仅对照肿瘤与重大疾病患者医疗保障、慈善援助与大病救助项目；健康人群或预防性疫苗研究不适用'
      })
    }

    /* ② 项目类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|ASSISTANCE|INSURANCE|POLICY|干预|援助|给付/i.test(rawType)
      var isObs = /OBSERVATIONAL|PUBLIC_AID|观察|评估/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '项目类别与筛选偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填类别字段（待核官方指南）',
        req: '建档偏好：' + (wantInterv ? '直接给付/药品援助/结算通道（INTERVENTIONAL）' : '困难认定/观察核定类救助（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|ASSISTANCE|INSURANCE|POLICY|PUBLIC_AID/i.test(rawType) ? '✓' : '?',
        label: '已登记明确项目类别',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '快照具备明确政策/援助/保险分类字段'
      })
    }

    /* ③ 国内落地/统筹区覆盖偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国大陆统筹区或合作领药网点',
        hard: false,
        got: hasChina ? '快照字段含国内统筹区/定点药房网点（待核参保地细则）' : '快照字段未见国内网点',
        req: '建档偏好：优先查看含国内统筹区或定点领药点的项目'
      })
    }

    /* ④ 生活服务与多层次保障细分场景偏好 */
    if (prefSubtype === 'life_mente_dual_channel') {
      var mDc = /dual[-\s]?channel|cross[-\s]?province|\bnrdl\b|e[-\s]?prescription|dtp|门特|门慢|异地就医|双通道|国谈药|处方流转/i.test(haystack)
      out.push({
        state: mDc ? '✓' : '?',
        label: '词条涉及门特/门慢认定、跨省异地就医备案或双通道国谈药电子处方流转',
        hard: false,
        got: mDc ? '标题/范围含双通道国谈药、DTP 药房或异地门特直接结算词条' : '快照摘要未结构化标注双通道/门特要求，标为待确认',
        req: '档案关注门特续批、跨省备案与双通道处方外配规则，需核方案原文'
      })
    } else if (prefSubtype === 'life_huiminbao_commercial') {
      var mIns = /huiminbao|supplementary\s+insurance|deductible|specialty\s+drug|reimbursement|惠民保|补充医疗保险|商业医疗|百万医疗|免赔额|理赔/i.test(haystack)
      out.push({
        state: mIns ? '✓' : '?',
        label: '词条涉及城市惠民保或商业医疗险免赔额核计与特定高额药品理赔',
        hard: false,
        got: mIns ? '标题/范围含惠民保、补充医疗保险、免赔额或特药理赔词条' : '快照摘要未结构化标注商保/惠民保理赔要求，标为待确认',
        req: '档案关注惠民保/百万医疗险免赔额抵扣与 6 件套理赔规则，需核方案原文'
      })
    } else if (prefSubtype === 'life_charity_pap') {
      var mPap = /patient\s+assistance|\bpap\b|buy[-\s]?\d+[-\s]?get[-\s]?\d+|cancer\s+foundation|bethune|慈善|患者援助|赠药|买\s*\d+\s*赠\s*\d+/i.test(haystack)
      out.push({
        state: mPap ? '✓' : '?',
        label: '词条涉及慈善基金会患者援助项目（PAP 买 N 赠 M 免费赠药周期）',
        hard: false,
        got: mPap ? '标题/范围含基金会患者援助 PAP 或买赠周期词条' : '快照摘要未结构化标注慈善买赠要求，标为待确认',
        req: '档案关注基金会买赠周期、自费发票与医学评估表核验，需核方案原文'
      })
    } else if (prefSubtype === 'life_public_aid_toxicity') {
      var mAid = /catastrophic|civil\s+affairs|trade\s+union|mutual\s+aid|financial\s+toxicity|民政|大病救助|医疗救助|工会|互助|残联|因病致贫|经济毒性/i.test(haystack)
      out.push({
        state: mAid ? '✓' : '?',
        label: '词条涉及民政因病致贫大病医疗救助、总工会职工互助或经济毒性减负补贴',
        hard: false,
        got: mAid ? '标题/范围含民政医疗救助、工会职工互助或经济毒性减负词条' : '快照摘要未结构化标注公共救助要求，标为待确认',
        req: '档案关注医保结算后工会互助与民政大病二次托底救助，需核方案原文'
      })
    }

    /* ⑤ 当年度窗口开放与具体资格（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当年度申报窗口与参保地细则资格（待核官方公告）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态一律未核实，条目无法结构化替代经办审核，标为待确认，需核方案原文 · 快照 2026-11-28）',
      req: '参保状态有效且符合当年度免赔额、药品目录、发票时限与家庭认定标准——以官方登记页与经办机构核实为准'
    })

    return out
  }

  function score(itemListOrFacts, prefs) {
    var list = Array.isArray(itemListOrFacts) ? itemListOrFacts : items(itemListOrFacts || {}, prefs || {})
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      var failReason = '未满足硬性条件（领域相关性或适用对象为肿瘤/重疾参保患者）；仅作粗筛参考，登记状态未核实 · 快照 2026-11-28'
      return {
        items: list,
        pct: 0,
        ok: 0,
        matched: 0,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: failReason,
        note: failReason
      }
    }
    if (comparable.length < 2) {
      var okLow = comparable.filter(function (i) { return i.state === '✓' }).length
      var lowReason = '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，需核方案原文 · 快照 2026-11-28'
      return {
        items: list,
        pct: null,
        ok: okLow,
        matched: okLow,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: lowReason,
        note: lowReason
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    var okReason = '粗筛符合度仅反映已对照字段命中比例，不是入组资格，也不代表效果或理赔承诺；登记状态未核实 · 快照 2026-11-28'
    return {
      items: list,
      pct: pct,
      ok: ok,
      matched: ok,
      m: comparable.length,
      checked: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: okReason,
      note: okReason
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  var api = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }

  global.TRIAL_MATCH = api
  global.LifeServiceMatch = api
})(typeof window !== 'undefined' ? window : globalThis)
