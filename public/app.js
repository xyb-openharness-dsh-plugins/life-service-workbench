/* 小生服宝 LifePal · 跨病种肿瘤与重疾患者生活服务与保障导航工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 ≤ 2）；
 *  2. 9 大保障指标分组（24 项）+ 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 3 项离散散点 chartMode:'dots' 不连线）；
 *  3. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite；
 *  4. 政策与援助项目粗筛走 window.TRIAL_MATCH；私密记录走三出口隔离；所有政策待遇以参保地官方批复为准。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'warm-cream', 'night-calm']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '总览与到期预警', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '到期预警与待办' }] },
    { key: 'metrics', label: '保障指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部台账明细' }] },
    { key: 'timeline', label: '一图秀', sub: '费用趋势与离散节点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散状态轨（理赔/赠药/经济毒性）' }] },
    { key: 'treatment', label: '备案与办理路径', sub: '门特/异地/双通道/理赔泳道', subs: [{ key: 'regimen_plan', label: '多层次保障办理历程' }, { key: 'coverage', label: '参保底账与双通道原话' }, { key: 'filing_milestones', label: '门特续批与余药核对里程碑' }] },
    { key: 'care', label: '理赔与救助台账', sub: '惠民保/PAP买赠/民政工会/自付', subs: [{ key: 'claim_reimb', label: '惠民保/商保理赔与6件套' }, { key: 'pap_cycle', label: '慈善基金会 PAP 买赠周期' }, { key: 'public_aid', label: '工会互助与民政/残联救助' }, { key: 'oop_logistics', label: '年度自付封顶线与跨城后勤' }] },
    { key: 'trials', label: '政策与援助粗筛', sub: '保障通道与PAP核对', subs: [{ key: 'match', label: '保障与援助项目粗筛' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '票据与定点机构', sub: '结算单/在用特药/窗口/解析', subs: [{ key: 'docs', label: '结算批复与票据原件' }, { key: 'meds', label: '双通道与援助在用药品' }, { key: 'hospitals', label: '医保窗口与定点药房' }, { key: 'import', label: '本机票据文本抽取' }] },
    { key: 'visits', label: '窗口待办与私密', sub: '经办清单与私密隔离区', subs: [{ key: 'prep', label: '窗口办理与待问清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'claim_reimb',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'interventional', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: []
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-28', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.claimReimbLogs, prof.papCycleLogs, prof.publicAidLogs, prof.oopLogisticsLogs, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-28'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      mente_cross_province_filing: '#1e5a8a',
      dual_channel_dtp_rx: '#0b7285',
      huiminbao_commercial_claim: '#2f855a',
      charity_pap_cycle: '#6b4c9a',
      public_aid_rescue: '#c05621'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      mente_cross_province_filing: '门特/门慢认定与跨省异地就医备案续批',
      dual_channel_dtp_rx: '双通道国谈药电子处方外配与 DTP 直结',
      huiminbao_commercial_claim: '惠民保 / 商业百万医疗险理赔材料与结案',
      charity_pap_cycle: '慈善基金会患者援助项目（PAP 买赠周期）',
      public_aid_rescue: '民政大病医疗救助 / 工会职工互助 / 残联补贴',
      other: '其他生活服务与保障事项'
    }
    return map[kind] || kind || '保障办理事项'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'life-service:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏保障台账草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密记录）')
  }

  function buildVisitDraft(prof) {
    var cv = prof.coverageRecord || {}
    var lines = [
      '【小生服宝 LifePal · 跨病种肿瘤/重疾保障与报销客观台账摘要（已排除全部私密记录）】',
      '患者：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '标签：' + (prof.tag || '—'),
      '参保地与险种：' + (cv.insuredCityTypeText || '未登记'),
      '门特与异地备案原话：' + (cv.menteVerbatimText || '未登记') + '；' + (cv.crossProvinceText || ''),
      '双通道与补充商业保险：' + (cv.dualChannelRxText || '未登记') + '；' + (cv.commercialHuiminbaoText || ''),
      '最新核心保障与费用指标：'
    ]
    var keys = ['MENTE_DAYS_LEFT', 'CROSS_PROVINCE_DAYS_LEFT', 'DUAL_CHANNEL_RX_DAYS_LEFT', 'DRUG_SUPPLY_DAYS_ON_HAND', 'ANNUAL_TOTAL_MED_CNY', 'ANNUAL_OOP_CNY', 'BASIC_INS_CAP_USAGE_PCT', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_FREE_DRUG_DAYS_LEFT', 'PAP_CYCLE_STATUS_GRADE', 'PUBLIC_AID_APPROVED_CNY', 'OVERALL_REIMB_RATIO_PCT', 'FINANCIAL_TOXICITY_GRADE']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待办与待问经办窗口事项：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我整理为条理清晰的医保窗口/商保理赔/基金会复核材料核对清单（不做医疗判断、不承诺核保理赔结果）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'MENTE_DAYS_LEFT') return v <= 30 ? '<span class="tag warn">≤30天 紧急续批</span>' : (v <= 60 ? '<span class="tag warn">31–60天 准备续批</span>' : '<span class="tag ok">&gt;60天 有效</span>')
    if (def.key === 'CROSS_PROVINCE_DAYS_LEFT') return v <= 30 ? '<span class="tag warn">≤30天 续办异地</span>' : '<span class="tag ok">有效备案</span>'
    if (def.key === 'DESIGNATED_HOSP_COUNT') return '<span class="tag ok">已绑 ' + fmtNum(v, 0) + ' 家</span>'
    if (def.key === 'DUAL_CHANNEL_RX_DAYS_LEFT') return v <= 7 ? '<span class="tag warn">≤7天 预约续方</span>' : '<span class="tag ok">周期充裕</span>'
    if (def.key === 'DRUG_SUPPLY_DAYS_ON_HAND') return v <= 7 ? '<span class="tag warn">≤7天 余药预警</span>' : '<span class="tag ok">≥10天 安全库存</span>'
    if (def.key === 'DUAL_CHANNEL_REIMB_PCT') return v >= 70 ? '<span class="tag ok">≥70% 统筹直结</span>' : '<span class="tag">' + fmtNum(v, 1) + '% 统筹</span>'
    if (def.key === 'ANNUAL_TOTAL_MED_CNY') return '<span class="tag">累计总账</span>'
    if (def.key === 'ANNUAL_OOP_CNY') return v > 40000 ? '<span class="tag warn">&gt;4万 重点减负</span>' : '<span class="tag ok">≤3万 可控区间</span>'
    if (def.key === 'BASIC_INS_CAP_USAGE_PCT') return v >= 80 ? '<span class="tag warn">≥80% 衔接大病险</span>' : '<span class="tag ok">&lt;70% 额度充裕</span>'
    if (def.key === 'HUIMINBAO_DEDUCTIBLE_PCT') return v >= 100 ? '<span class="tag ok">100% 跨免赔线</span>' : '<span class="tag">抵扣累计中</span>'
    if (def.key === 'CLAIM_DOC_READY_PCT') return v >= 100 ? '<span class="tag ok">6件套齐全</span>' : '<span class="tag warn">待补齐材料</span>'
    if (def.key === 'REIMBURSEMENT_AUDIT_STAGE') return v >= 3 ? '<span class="tag ok">3 级 · 已到账结案</span>' : (v === 2 ? '<span class="tag">2 级 · 待打款</span>' : '<span class="tag warn">' + v + ' 级 · 待整理/初审</span>')
    if (def.key === 'PAP_SELF_PAY_BOXES') return '<span class="tag">累计 ' + fmtNum(v, 0) + ' 盒</span>'
    if (def.key === 'PAP_FREE_DRUG_DAYS_LEFT') return v === 0 ? '<span class="tag">未入赠药期</span>' : (v <= 14 ? '<span class="tag warn">≤14天 准备复核</span>' : '<span class="tag ok">赠药充裕</span>')
    if (def.key === 'PAP_CYCLE_STATUS_GRADE') return v >= 3 ? '<span class="tag ok">3 级 · 赠药执行中</span>' : (v === 2 ? '<span class="tag">2 级 · 批复待领药</span>' : '<span class="tag">' + v + ' 级 · 累计/初审</span>')
    if (def.key === 'PUBLIC_AID_APPROVED_CNY') return v > 0 ? '<span class="tag ok">已获批到账</span>' : '<span class="tag">待申报</span>'
    if (def.key === 'AID_PENDING_DAYS') return v > 45 ? '<span class="tag warn">&gt;45天 联系窗口</span>' : (v === 0 ? '<span class="tag ok">0天 无积压</span>' : '<span class="tag">审核公示中</span>')
    if (def.key === 'OVERALL_REIMB_RATIO_PCT') return v >= 75 ? '<span class="tag ok">≥75% 高效减负</span>' : '<span class="tag">' + fmtNum(v, 1) + '% 减负中</span>'
    if (def.key === 'OUT_OF_CATALOG_RATIO_PCT') return v <= 15 ? '<span class="tag ok">≤15% 较优</span>' : (v >= 30 ? '<span class="tag warn">≥30% 自费偏高</span>' : '<span class="tag">回落中</span>')
    if (def.key === 'MONTHLY_NET_OOP_CNY') return v <= 3000 ? '<span class="tag ok">≤3千 平稳</span>' : '<span class="tag warn">&gt;5千 现金承压</span>'
    if (def.key === 'OOP_TO_INCOME_PCT') return v < 20 ? '<span class="tag ok">&lt;20% 低压</span>' : (v >= 40 ? '<span class="tag warn">≥40% 高占比</span>' : '<span class="tag">20–39% 轻压</span>')
    if (def.key === 'FINANCIAL_TOXICITY_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 支出可控</span>' : (v === 1 ? '<span class="tag ok">1 级 · 轻度承压</span>' : '<span class="tag warn">' + v + ' 级 · 承压需救助</span>')
    if (def.key === 'MONTHLY_NON_MED_COST_CNY') return v <= 1500 ? '<span class="tag ok">≤1500 平稳</span>' : '<span class="tag warn">跨城差旅偏高</span>'
    if (def.key === 'CAREGIVER_LEAVE_DAYS') return v <= 2 ? '<span class="tag ok">≤2天 可持续</span>' : '<span class="tag warn">' + v + '天 陪诊负荷</span>'
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史记录</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-28'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var cv = prof.coverageRecord || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      var mente = labsFor(prof, 'MENTE_DAYS_LEFT', 'all').pop()
      var rx = labsFor(prof, 'DUAL_CHANNEL_RX_DAYS_LEFT', 'all').pop()
      var oop = labsFor(prof, 'ANNUAL_OOP_CNY', 'all').pop()
      var pap = labsFor(prof, 'PAP_FREE_DRUG_DAYS_LEFT', 'all').pop()
      return '<section class="card">' +
        '<div class="card-head"><div><h2>多层次保障时限预警与窗口待办</h2><p>本台仅汇总非私密客观办理台账；医保报销比例、商保核赔及基金会援助批复均以官方机构为准</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>门特与双通道倒计时</span><strong>门特余 ' + (mente ? fmtNum(mente.value, 0) + ' 天' : '—') + '</strong><small>双通道续方：余 ' + (rx ? fmtNum(rx.value, 0) + ' 天' : '—') + ' · 72h 内药店核销</small></div>' +
          '<div class="stat-box"><span>年度个人净现金自付</span><strong>' + (oop ? fmtNum(oop.value, 0) + ' 元' : '—') + '</strong><small>' + esc(cv.summaryLabel || '扣除统筹/商保/救助后净额') + '</small></div>' +
          '<div class="stat-box"><span>慈善 PAP 赠药余量</span><strong>余 ' + (pap ? fmtNum(pap.value, 0) + ' 天' : '—') + '</strong><small>≤14 天预约指定医生签医学评估表</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待办与待问经办窗口清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>来源：' + esc(q.sourceRef || '家属整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待办条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">跨病种生活服务线 · 门特/异地备案 · 双通道国谈药 · 惠民保/商保理赔 · PAP 买赠与大病救助工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '建档起点') + '：' + (days != null ? '第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>经办窗口与复核提醒（凭证原话照录 · 待遇标准以官方公告为准）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心保障与费用状态卡（点击 3D 翻转看历史与阈值说明）</h2><p>共覆盖 9 大生活服务与保障指标分组；进入「保障指标」页可查看全部 24 项指标</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记台账数值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>快捷入口</h2><p>登记门特/异地/理赔/PAP办理节点、查看费用与离散状态一图秀或导出经办清单</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度费用与余药曲线 + 保障办理泳道 + 理赔/赠药/经济毒性离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录新保障办理事项</strong><span>门特续批、跨省备案、双通道药房、惠民保理赔与 PAP 买赠</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入理赔与救助台账</strong><span>理赔 6 件套核对、PAP 买赠空盒发票、工会民政救助与封顶线</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成经办窗口核对草稿</strong><span>脱敏台账一键填入 AI 面板，私密记录严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开保障台账明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可按指标核对票据来源与结算阶段</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新数值</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>阶段</th><th>来源/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无台账记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看阈值说明与近 4 次历史核计</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载保障指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.refText || d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散状态记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-28']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 352
    var padL = 46, padR = 168, padT = 86, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 13 + (idx % 4) * 16
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#cfe0ee" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#50677d" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '经办凭证/自录') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看凭证</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多层次保障与自付减负一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道保障办理路径；理赔审核阶段、慈善赠药状态与家庭经济毒性分级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示保障泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="跨病种肿瘤与重疾生活服务多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），右侧末端标签已防重叠排布（padR=168）；离散状态仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    var cv = prof.coverageRecord || {}
    if (sub === 'coverage') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>参保地、门特/异地备案、双通道与补充商业保险底账原话</h2><p>系统绝不自动推算待遇资格或赔付比例，所有记录均照录医保服务平台回执、保单与基金会批复原文</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>参保统筹区与险种</span><strong>' + esc(cv.insuredCityTypeText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>门特/门慢认定原话</span><strong>' + esc(cv.menteVerbatimText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>关联临床病种与周期</span><strong>' + esc(cv.primaryConditionText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>经办机构与备案单号</span><strong>' + esc((cv.agencyOrg || '—') + ' · ' + (cv.filingRef || '—')) + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">跨省/本地异地就医备案与直接结算状态原话</h3><p class="para">' + esc(cv.crossProvinceText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">双通道国谈药责任医师与定点 DTP 药房绑定原话</h3><p class="para">' + esc(cv.dualChannelRxText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">城市惠民保 / 商业医疗险及慈善 PAP / 公共救助底账原话</h3><p class="para">' + esc((cv.commercialHuiminbaoText || '') + (cv.papAidVerbatimText ? ' ｜ ' + cv.papAidVerbatimText : '') || '暂无记录') + '</p>' +
      '</section>'
    }

    if (sub === 'filing_milestones') {
      var list = prof.filingMilestones || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>门特续批、异地备案有效期与双通道余药核对里程碑</h2><p>纵向核对门特剩余天数、异地备案剩余天数、双通道处方倒计时（72h 核销窗）与手头余药天数</p></div></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.checkedOn) + ' · ' + esc(m.timepointLabel) + ' · 门特余 ' + fmtNum(m.menteDaysLeft, 0) + ' 天 · 异地余 ' + fmtNum(m.crossProvinceDaysLeft, 0) + ' 天 · 处方余 ' + fmtNum(m.rxDaysLeft, 0) + ' 天 · 余药 ' + fmtNum(m.drugStockDays, 0) + ' 天 · 定点 ' + fmtNum(m.designatedCount, 0) + ' 家</strong>' +
            '<p class="item-body">' + esc(m.filingNoteVerbatim || '') + '</p>' +
            '<small>结算与流转状态：' + esc(m.settlementNote || '—') + (m.agencyOrg ? ' · ' + esc(m.agencyOrg) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无备案与余药里程碑记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>多层次保障与生活服务办理历程（同步展示于一图秀泳道）</h2><p>覆盖门特续批与异地备案、双通道 DTP 处方流转、惠民保/商保理赔、慈善基金会 PAP 买赠与民政/工会大病救助</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新保障办理事项</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '办理中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.cumulativeNote ? ' · ' + esc(t.cumulativeNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无保障办理事项记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新保障办理事项</button></div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'pap_cycle') {
      var paps = filterPublicRecords(prof.papCycleLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>慈善基金会患者援助项目（PAP 买赠周期）核验日志</h2><p>自费盒数达标前 14 天预约项目指定医师签医学评估表；严格留存机打购药发票与带防伪追溯码的药品空盒</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-pap-cycle">＋ 登记 PAP 买赠节点</button></div>' +
        '<ul class="list">' + (paps.map(function (o) {
          return '<li><div><strong>' + esc(o.loggedOn) + ' · ' + esc(o.papProgramName || 'PAP 援助项目') + ' · 已购自费 ' + fmtNum(o.selfPayBoxes, 0) + ' 盒 · 赠药余 ' + fmtNum(o.freeDrugDaysLeft, 0) + ' 天 · 状态 ' + esc(o.papCycleStatusGrade != null ? o.papCycleStatusGrade + ' 级' : '—') + '</strong>' +
            '<p class="item-body">发票与防伪药盒核验：' + esc(o.invoiceBoxNote || '—') + '</p>' +
            '<small>医学评估表与领药预约：' + esc(o.evalFormNote || '—') + (o.org ? ' · ' + esc(o.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无慈善 PAP 周期记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'public_aid') {
      var aids = filterPublicRecords(prof.publicAidLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>总工会职工互助、民政因病致贫重病救助与残联/妇联补贴台账</h2><p>工会职工医疗互助通常限医保结算后 6 个月内申报；民政大病救助在基本医保与大病保险结算后申请二次托底</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-public-aid">＋ 登记公共救助申领</button></div>' +
        '<ul class="list">' + (aids.map(function (c) {
          return '<li><div><strong>' + esc(c.assessedOn) + ' · ' + esc(c.aidChannelText || '公共大病救助') + ' · 累计到账 ' + fmtNum(c.approvedCny, 0) + ' 元 · 在审等待 ' + fmtNum(c.pendingDays, 0) + ' 天</strong>' +
            '<p class="item-body">受理回执与拨付状态：' + esc(c.windowStatusNote || '—') + '</p>' +
            '<small>申领时限规定：' + esc(c.deadlineRuleNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无公共大病救助记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'oop_logistics') {
      var oops = filterPublicRecords(prof.oopLogisticsLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>年度自付费用封顶线、家庭经济毒性与跨城就医后勤台账</h2><p>统一追踪年度医疗总账、个人净现金自付、医保封顶线使用比例、经济毒性分级（0–3 级）及异地差旅/陪诊请假天数</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-oop-logistics">＋ 登记自付与后勤成本</button></div>' +
        '<ul class="list">' + (oops.map(function (n) {
          return '<li><div><strong>' + esc(n.loggedOn) + ' · 年度总费 ' + fmtNum(n.annualTotalCny, 0) + ' 元 · 净自付 ' + fmtNum(n.annualOopCny, 0) + ' 元 · 封顶线已用 ' + fmtNum(n.capUsagePct, 1) + '% · 经济毒性 ' + esc(n.financialToxicityGrade != null ? n.financialToxicityGrade + ' 级' : '—') + '</strong>' +
            '<p class="item-body">月净自付 ' + fmtNum(n.monthlyNetOopCny, 0) + ' 元（占收入 ' + fmtNum(n.oopToIncomePct, 1) + '%） · 月非医疗差旅 ' + fmtNum(n.monthlyNonMedCny, 0) + ' 元 · 家属请假 ' + fmtNum(n.caregiverLeaveDays, 0) + ' 天</p>' +
            '<small>减负与后勤衔接安排：' + esc(n.reliefPlanNote || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无年度自付与后勤记录</li>') + '</ul>' +
      '</section>'
    }

    var claims = filterPublicRecords(prof.claimReimbLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>城市惠民保 / 商业百万医疗险理赔材料 6 件套与审核进度</h2><p>每次出院或双通道结算后即刻归档电子发票、医保结算单、费用总清单、出院小结、病理/基因报告与银行卡</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-claim-reimb">＋ 登记理赔与材料进度</button></div>' +
      '<ul class="list">' + (claims.map(function (e) {
        return '<li><div><strong>' + esc(e.loggedOn) + ' · ' + esc(e.policyName || '补充医疗险') + ' · 免赔进度 ' + fmtNum(e.deductiblePct, 1) + '% · 材料齐备 ' + fmtNum(e.docReadyPct, 1) + '% · 审核 ' + esc(e.reimbursementAuditStage != null ? e.reimbursementAuditStage + ' 级' : '—') + (e.claimedCny ? ' · 获赔 ' + fmtNum(e.claimedCny, 0) + ' 元' : '') + '</strong>' +
          '<p class="item-body">6 件套核对：' + esc(e.checklistNote || '—') + '</p>' +
          '<small>审核与补件回执：' + esc(e.supplementNote || '—') + (e.org ? ' · ' + esc(e.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无理赔进度记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问保障政策与援助项目（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供前往医保窗口、承保机构或基金会合作药房核对</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '政策/项目状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏项目</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.LifeServiceMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">国内统筹区/网点</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '公共保障') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">保障/援助内容：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方参考入口 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多层次保障政策与慈善援助项目粗筛对照（建档档案字段核对 · 快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照已确认建档字段与关键词检索；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」并可收藏备查</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="项目类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类别</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>直接给付 / 药品援助 / 直结通道</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>困难认定 / 二次托底医疗救助</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全部地区</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先国内联网统筹区/定点药房</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="场景偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部生活服务与保障场景</option>' +
          '<option value="life_mente_dual_channel"' + (state.trialPrefs.subtype === 'life_mente_dual_channel' ? ' selected' : '') + '>门特/异地备案与双通道国谈药流转</option>' +
          '<option value="life_huiminbao_commercial"' + (state.trialPrefs.subtype === 'life_huiminbao_commercial' ? ' selected' : '') + '>城市惠民保与商业医疗险特药理赔</option>' +
          '<option value="life_charity_pap"' + (state.trialPrefs.subtype === 'life_charity_pap' ? ' selected' : '') + '>慈善基金会患者援助买赠周期（PAP）</option>' +
          '<option value="life_public_aid_toxicity"' + (state.trialPrefs.subtype === 'life_public_aid_toxicity' ? ' selected' : '') + '>民政大病救助 / 工会互助 / 经济毒性减负</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="输入关键词筛选 双通道 / 惠民保 / PAP / 工会 / 民政…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的保障或援助快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>当前双通道国谈药与慈善援助在用药品台账</h2><p>照录双通道电子处方流转周期与 PAP 买赠防伪留存要求，本台不做任何处方调整</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 登记在用药品周期</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>建档于 ' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无双通道与援助药品记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>医保经办窗口、定点医院与双通道 DTP 药房联络备忘</h2><p>记录参保地医保中心、驻院医保服务站、定点 DTP 药房与街道民政/工会受理窗口</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记定点机构/窗口</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无机构或窗口记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机结算单与理赔回执文本解析（候选核对入库）</h2><p>粘贴医保结算单、门特回执或惠民保/PAP进度文本，在本机抽取保障核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-28\n门特剩余: 355 天\n个人净自付: 28400 元\n理赔阶段: 3 级\n赠药状态: 3 级"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心备案批复与结算结案摘要（' + reps.length + ' 份）</h2><p>门特复审单、异地就医回执、商保理赔结案书与 PAP 受助批复关键原话摘录</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记票据凭证原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无批复与结算摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已归档电子票据与材料包清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>家庭财务与照护情绪私密区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、办理清单导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '患者/家属') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>医保窗口、商保专员与援助复核待办清单（' + prep.length + ' 条）</h2><p>梳理必带盖章材料与跨年结算衔接问题，一键生成脱敏草稿</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待办/待问</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已办结' : '待办') + '</span><small>来源：' + esc(v.sourceRef || '家属整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无窗口待办事项</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.LIFE_SERVICE_LIVE_API) {
      fetch((window.LIFE_SERVICE_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-28'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }

    if (act === 'create-subject') {
      openDialog('新建患者保障档案',
        '<label class="fld"><span>患者称呼/姓名 *</span><input name="name" required placeholder="如：张建华"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="0" max="110" placeholder="如：55"></label>' +
        '<label class="fld"><span>参保地与保障概览标签</span><input name="tag" placeholder="如：职工医保异地就医 · 门特+双通道+惠民保"></label>' +
        '<label class="fld"><span>保障建档起点日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'life-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建生活服务与保障台账档案', headline: v.name.trim() + ' 的本机生活服务与保障台账档案，可陆续登记门特续批、异地备案、双通道处方、理赔 6 件套与 PAP 周期。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE'],
            coverageRecord: {}, filingMilestones: [], treatments: [], labs: [], claimReimbLogs: [], papCycleLogs: [], publicAidLogs: [], oopLogisticsLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.LIFE_SERVICE_LIVE_API) {
            fetch((window.LIFE_SERVICE_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新患者档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患者档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记保障与费用指标数值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>核对日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>客观数值 *</span><input name="value" type="number" step="any" required placeholder="输入剩余天数、金额或 0-3 状态级"></label>' +
        '<label class="fld"><span>办理阶段</span><input name="carePhase" placeholder="如：门特续批后 / 商保结案后"></label>' +
        '<label class="fld"><span>凭证来源/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '台账核对', method: '手工登记', org: '患者/家属自录', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录新保障办理事项（同步显示于一图秀泳道）',
        '<label class="fld"><span>办理类别 *</span><select name="courseKind">' +
          '<option value="mente_cross_province_filing">门特/门慢认定与跨省异地就医备案续批</option>' +
          '<option value="dual_channel_dtp_rx">双通道国谈药电子处方外配与 DTP 药房直结</option>' +
          '<option value="huiminbao_commercial_claim">城市惠民保 / 商业百万医疗险理赔申办</option>' +
          '<option value="charity_pap_cycle">慈善基金会患者援助项目（PAP 买赠周期）</option>' +
          '<option value="public_aid_rescue">民政大病医疗救助 / 工会互助 / 残联补贴</option>' +
          '<option value="other">其他生活服务与保障事项</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：门特年度续批办结 / 惠民保首笔理赔申办"></label>' +
        '<label class="fld"><span>材料与渠道说明</span><textarea name="regimenText" rows="2" placeholder="经办窗口、线上小程序、6件套材料或买赠规则备注"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>办结日期（持续有效可留空）</span><input name="endDate" type="date"></label>' +
        '<label class="fld"><span>回执单号/到账备注</span><input name="cumulativeNote" placeholder="如：剩余有效 355 天 / 获赔 9800 元已到账"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: v.endDate || null, cumulativeNote: v.cumulativeNote || '', statusText: v.endDate ? '已办结' : '持续有效', org: '自录' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-claim-reimb') {
      openDialog('登记惠民保 / 商业医疗险理赔进度',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>保单名称 *</span><input name="policyName" required placeholder="如：2026 城市惠民保 / 百万医疗险"></label>' +
        '<label class="fld"><span>免赔额达标进度 (%)</span><input name="deductiblePct" type="number" step="0.1" value="100"></label>' +
        '<label class="fld"><span>6 件套材料齐备率 (%)</span><input name="docReadyPct" type="number" step="0.1" value="100"></label>' +
        '<label class="fld"><span>理赔审核阶段（0–3 级）</span><input name="reimbursementAuditStage" type="number" min="0" max="3" value="1"></label>' +
        '<label class="fld"><span>获赔到账金额（元）</span><input name="claimedCny" type="number" step="1"></label>' +
        '<label class="fld"><span>材料清单与补件备注</span><input name="checklistNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, policyName: v.policyName.trim(), deductiblePct: v.deductiblePct !== '' ? Number(v.deductiblePct) : null, docReadyPct: v.docReadyPct !== '' ? Number(v.docReadyPct) : null, reimbursementAuditStage: v.reimbursementAuditStage !== '' ? Number(v.reimbursementAuditStage) : 0, claimedCny: v.claimedCny !== '' ? Number(v.claimedCny) : null, checklistNote: v.checklistNote || '', org: '患者/家属自录' }
          persistRecord('claim_reimb', rec, function (p) { p.claimReimbLogs = [rec].concat(p.claimReimbLogs || []) })
        })
      return
    }

    if (act === 'add-pap-cycle') {
      openDialog('登记慈善基金会 PAP 买赠周期节点',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>基金会与项目名称 *</span><input name="papProgramName" required placeholder="如：中国癌症基金会买 2 赠 2"></label>' +
        '<label class="fld"><span>已自费购药盒数</span><input name="selfPayBoxes" type="number" step="1"></label>' +
        '<label class="fld"><span>赠药剩余可用天数</span><input name="freeDrugDaysLeft" type="number" step="1"></label>' +
        '<label class="fld"><span>周期状态（0–3 级）</span><input name="papCycleStatusGrade" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>发票/防伪空盒与评估表备注</span><input name="invoiceBoxNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, papProgramName: v.papProgramName.trim(), selfPayBoxes: v.selfPayBoxes !== '' ? Number(v.selfPayBoxes) : null, freeDrugDaysLeft: v.freeDrugDaysLeft !== '' ? Number(v.freeDrugDaysLeft) : null, papCycleStatusGrade: v.papCycleStatusGrade !== '' ? Number(v.papCycleStatusGrade) : 0, invoiceBoxNote: v.invoiceBoxNote || '', org: '患者/家属自录' }
          persistRecord('pap_cycle', rec, function (p) { p.papCycleLogs = [rec].concat(p.papCycleLogs || []) })
        })
      return
    }

    if (act === 'add-public-aid') {
      openDialog('登记工会互助 / 民政大病救助 / 残联补贴',
        '<label class="fld"><span>日期 *</span><input name="assessedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>救助渠道名称 *</span><input name="aidChannelText" required placeholder="如：市总工会职工大病互助 / 街道民政医疗救助"></label>' +
        '<label class="fld"><span>累计获批到账金额（元）</span><input name="approvedCny" type="number" step="1"></label>' +
        '<label class="fld"><span>当前在审等待天数</span><input name="pendingDays" type="number" step="1" value="0"></label>' +
        '<label class="fld"><span>受理回执与时限备注</span><input name="windowStatusNote"></label>',
        function (v) {
          var rec = { assessedOn: v.assessedOn || today, aidChannelText: v.aidChannelText.trim(), approvedCny: v.approvedCny !== '' ? Number(v.approvedCny) : null, pendingDays: v.pendingDays !== '' ? Number(v.pendingDays) : 0, windowStatusNote: v.windowStatusNote || '', org: '患者/家属自录' }
          persistRecord('public_aid', rec, function (p) { p.publicAidLogs = [rec].concat(p.publicAidLogs || []) })
        })
      return
    }

    if (act === 'add-oop-logistics') {
      openDialog('登记年度自付封顶线与跨城后勤成本',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>年度医疗总费用累计（元）</span><input name="annualTotalCny" type="number" step="1"></label>' +
        '<label class="fld"><span>年度个人净现金自付累计（元）</span><input name="annualOopCny" type="number" step="1"></label>' +
        '<label class="fld"><span>家庭经济毒性分级（0–3 级）</span><input name="financialToxicityGrade" type="number" min="0" max="3" value="1"></label>' +
        '<label class="fld"><span>月度非医疗差旅住宿费（元）</span><input name="monthlyNonMedCny" type="number" step="1"></label>' +
        '<label class="fld"><span>家属月请假陪诊天数</span><input name="caregiverLeaveDays" type="number" step="0.5"></label>' +
        '<label class="fld"><span>减负与后勤优化备注</span><input name="reliefPlanNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, annualTotalCny: v.annualTotalCny !== '' ? Number(v.annualTotalCny) : null, annualOopCny: v.annualOopCny !== '' ? Number(v.annualOopCny) : null, financialToxicityGrade: v.financialToxicityGrade !== '' ? Number(v.financialToxicityGrade) : null, monthlyNonMedCny: v.monthlyNonMedCny !== '' ? Number(v.monthlyNonMedCny) : null, caregiverLeaveDays: v.caregiverLeaveDays !== '' ? Number(v.caregiverLeaveDays) : null, reliefPlanNote: v.reliefPlanNote || '' }
          persistRecord('oop_logistics', rec, function (p) { p.oopLogisticsLogs = [rec].concat(p.oopLogisticsLogs || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增窗口待办或待问问题',
        '<label class="fld"><span>待办/待问内容 *</span><textarea name="content" rows="3" required placeholder="输入要去医保窗口、商保理赔端或指定医生门诊核对的事项"></textarea></label>' +
        '<label class="fld"><span>关联事项</span><input name="sourceRef" placeholder="如：门特续批材料 / 双通道72h核销 / PAP评估表"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '家属整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：垫资期账单压力或理赔到账后的心情"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '私密随记', body: v.body.trim(), author: '患者/家属', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('登记双通道与援助在用药品',
        '<label class="fld"><span>药品名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>处方流转与买赠周期说明</span><input name="schedule" placeholder="如：每 28 天双通道电子处方 / 买 2 赠 2 执行中"></label>' +
        '<label class="fld"><span>防伪空盒/发票留存备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记票据凭证原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-28_门特续批认定表与电子发票.pdf"></label>' +
        '<label class="fld"><span>凭证类型</span><input name="docType" value="结算/理赔凭证原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '结算/理赔凭证原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记医保窗口 / 定点医院 / 双通道药房',
        '<label class="fld"><span>机构名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>部门/专柜</span><input name="dept" placeholder="如：异地就医科 / 双通道国谈特药专柜"></label>' +
        '<label class="fld"><span>电话/线上入口备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.LIFE_SERVICE_LIVE_API) {
            fetch((window.LIFE_SERVICE_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记经办机构/定点药房')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴结算单或回执文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出保障与费用核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE']
        state.pinnedPoint = null
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.documentElement.classList.toggle('large-font', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏保障台账草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.LIFE_SERVICE_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.LIFE_SERVICE_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.LIFE_SERVICE_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.LIFE_SERVICE_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[lifepal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.LIFE_SERVICE_APP) {
      window.LIFE_SERVICE_APP.state.trialRecords = t.records
      if (t.total) window.LIFE_SERVICE_APP.state.trialSnapshotTotal = t.total
      if (window.LIFE_SERVICE_APP.state.page === 'trials') window.LIFE_SERVICE_APP.render()
    }
  }).catch(function () {})
})()
