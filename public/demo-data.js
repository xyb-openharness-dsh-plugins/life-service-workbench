/* 小生服宝 LifePal · 跨病种肿瘤与重疾患者生活服务与保障导航演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 机构官方审核；以下双档案（刘志强、何静姝）均为贴合国家医保双通道/跨省门特/惠民保/慈善PAP/大病救助规则的虚构合成台账示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-28'

  var METRIC_GROUPS = [
    { key: 'mente_filing_countdown', title: '1. 门特/门慢与异地备案倒计时' },
    { key: 'dual_channel_rx', title: '2. 双通道国谈药处方与供药周期' },
    { key: 'annual_oop_cap', title: '3. 年度自付费用与封顶线追踪' },
    { key: 'huiminbao_commercial_claim', title: '4. 惠民保/商保理赔材料与进度' },
    { key: 'charity_pap_cycle', title: '5. 慈善基金会援助买赠周期' },
    { key: 'public_aid_timeline', title: '6. 残联/工会/民政大病救助' },
    { key: 'reimbursement_efficiency', title: '7. 多层次报销与综合减负效率' },
    { key: 'financial_burden_toxicity', title: '8. 家庭经济毒性与现金流压力' },
    { key: 'care_logistics_support', title: '9. 跨城就医交通与照护后勤' }
  ]

  var METRIC_DEFS = [
    /* 组 1：门特/门慢与异地备案倒计时 */
    {
      key: 'MENTE_DAYS_LEFT',
      title: '门特/门慢备案剩余有效天数',
      shortTitle: '门特剩余',
      category: 'mente_filing_countdown',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: null,
      note: '>60天有效；31–60天备病理与诊断证明；≤30天紧急续批防断保。'
    },
    {
      key: 'CROSS_PROVINCE_DAYS_LEFT',
      title: '异地就医备案剩余有效天数',
      shortTitle: '异地剩余',
      category: 'mente_filing_countdown',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '>60 天正常；≤30 天须在国家医保服务平台 APP 或参保地小程序续办（本地参保就医记 365 天常年有效）。'
    },
    {
      key: 'DESIGNATED_HOSP_COUNT',
      title: '有效绑定定点医院与双通道药店数',
      shortTitle: '定点机构',
      category: 'mente_filing_countdown',
      unit: '家',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: null,
      note: '恶性肿瘤门特与双通道管理通常绑定 1–3 家定点医疗机构及定点零售 DTP 药店。'
    },

    /* 组 2：双通道国谈药处方与供药周期 */
    {
      key: 'DUAL_CHANNEL_RX_DAYS_LEFT',
      title: '双通道国谈药电子处方续方倒计时',
      shortTitle: '处方倒计时',
      category: 'dual_channel_rx',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0b7285',
      ctcaeTerm: null,
      note: '单次国谈药处方周期常为 28–30 天（外配电子处方开具后常限 72 小时内核销）；≤7 天需提前预约责任医师续方。'
    },
    {
      key: 'DRUG_SUPPLY_DAYS_ON_HAND',
      title: '核心国谈药手头余药可用天数',
      shortTitle: '余药天数',
      category: 'dual_channel_rx',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '安全余药库存 ≥10 天；≤7 天触发断药预警，需同步电话确认定点 DTP 药房冷链/现货库存。'
    },
    {
      key: 'DUAL_CHANNEL_REIMB_PCT',
      title: '双通道购药医保实际统筹报销比例',
      shortTitle: '双通道报销',
      category: 'dual_channel_rx',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#38a169',
      ctcaeTerm: null,
      note: '职工医保门特双通道常见 70%–85%，居民医保常见 55%–70%，跨越起付线或叠加二次报销后可进一步提高。'
    },

    /* 组 3：年度自付费用与封顶线追踪 */
    {
      key: 'ANNUAL_TOTAL_MED_CNY',
      title: '本医保年度医疗总费用累计',
      shortTitle: '年度总费',
      category: 'annual_oop_cap',
      unit: '元',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#4c51bf',
      ctcaeTerm: null,
      note: '本自然年度内住院、门特及双通道定点药房合规与自费账单总额累计。'
    },
    {
      key: 'ANNUAL_OOP_CNY',
      title: '本年度个人净现金自付累计',
      shortTitle: '个人净自付',
      category: 'annual_oop_cap',
      unit: '元',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#b7791f',
      ctcaeTerm: null,
      note: '扣除基本医保统筹、大病保险、已到账惠民保/商保理赔及公共救助后的家庭净现金医疗支出（≤30000 元相对平稳）。'
    },
    {
      key: 'BASIC_INS_CAP_USAGE_PCT',
      title: '基本医保年度封顶线已用比例',
      shortTitle: '封顶线占用',
      category: 'annual_oop_cap',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#6b4c9a',
      ctcaeTerm: null,
      note: '<70% 正常；≥80% 需提前核对参保地大病保险分段封顶线及高额医疗费用补充衔接。'
    },

    /* 组 4：惠民保/商保理赔材料与进度 */
    {
      key: 'HUIMINBAO_DEDUCTIBLE_PCT',
      title: '惠民保/商保年度免赔额达标进度',
      shortTitle: '免赔额进度',
      category: 'huiminbao_commercial_claim',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: null,
      note: '达 100% 即跨过年度免赔额起付线（惠民保常见 1.5–2 万元，百万医疗险常见 1 万元），可正式提交理赔。'
    },
    {
      key: 'CLAIM_DOC_READY_PCT',
      title: '理赔 6 件套材料清单齐备率',
      shortTitle: '材料齐备率',
      category: 'huiminbao_commercial_claim',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#319795',
      ctcaeTerm: null,
      note: '100% 表示电子发票、医保结算单、费用总清单、出院小结/门特病历、病理/基因报告与收款银行卡 6 项齐备。'
    },
    {
      key: 'REIMBURSEMENT_AUDIT_STAGE',
      title: '惠民保/商保理赔审核阶段（0–3 级）',
      shortTitle: '理赔阶段',
      category: 'huiminbao_commercial_claim',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: null,
      note: '离散散点（0–3 级）：0=待整理材料 · 1=已提交初审/补件中 · 2=终审通过待打款 · 3=理赔款已到账结案。'
    },

    /* 组 5：慈善基金会援助买赠周期 */
    {
      key: 'PAP_SELF_PAY_BOXES',
      title: '本轮慈善援助已自费购药盒数',
      shortTitle: '自费盒数',
      category: 'charity_pap_cycle',
      unit: '盒',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#805ad5',
      ctcaeTerm: null,
      note: '对照项目方案（如买 2 赠 2、买 3 赠 3）核计正规机打自费发票盒数与药品防伪空盒。'
    },
    {
      key: 'PAP_FREE_DRUG_DAYS_LEFT',
      title: '本轮援助赠药剩余可用天数',
      shortTitle: '赠药余天',
      category: 'charity_pap_cycle',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '赠药执行期 ≤14 天需预约指定医院项目医师签署下周期医学评估表，防止领药断档。'
    },
    {
      key: 'PAP_CYCLE_STATUS_GRADE',
      title: '慈善赠药买赠周期状态（0–3 级）',
      shortTitle: '赠药状态',
      category: 'charity_pap_cycle',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#6b4c9a',
      ctcaeTerm: null,
      note: '离散散点（0–3 级）：0=自费购药累计期 · 1=医学评估与发票初审中 · 2=援助批复通过待领药 · 3=赠药已领取执行中。'
    },

    /* 组 6：残联/工会/民政大病救助 */
    {
      key: 'PUBLIC_AID_APPROVED_CNY',
      title: '本年度公共大病救助与互助累计到账',
      shortTitle: '救助到账',
      category: 'public_aid_timeline',
      unit: '元',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '含总工会职工大病医疗互助、民政因病致贫重病医疗救助、残联康复补贴与妇联/红十字会专项补助累计到账额。'
    },
    {
      key: 'AID_PENDING_DAYS',
      title: '当前公共救助/互助在审等待天数',
      shortTitle: '救助等待',
      category: 'public_aid_timeline',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: null,
      note: '常规审批公示周期 15–45 天；>45 天可联系街道/工会受理窗口核对是否缺材料；0 天表示当前无积压在审单。'
    },

    /* 组 7：多层次报销与综合减负效率 */
    {
      key: 'OVERALL_REIMB_RATIO_PCT',
      title: '多层次保障综合报销减负率',
      shortTitle: '综合减负率',
      category: 'reimbursement_efficiency',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: null,
      note: '(医疗总费用 - 个人净现金自付) ÷ 医疗总费用 × 100%；基本医保叠加商保/惠民保与 PAP/救助后常可达 ≥75%–85%。'
    },
    {
      key: 'OUT_OF_CATALOG_RATIO_PCT',
      title: '医保目录外完全自费项目占比',
      shortTitle: '目录外占比',
      category: 'reimbursement_efficiency',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#9c4221',
      ctcaeTerm: null,
      note: '<15% 较优；>30% 反映院外自费药或非医保耗材比重偏高，可重点核查惠民保特药目录与慈善援助通道。'
    },

    /* 组 8：家庭经济毒性与现金流压力 */
    {
      key: 'MONTHLY_NET_OOP_CNY',
      title: '近 30 天家庭净医疗现金支出',
      shortTitle: '月净自付',
      category: 'financial_burden_toxicity',
      unit: '元',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#c05621',
      ctcaeTerm: null,
      note: '当月医疗自付扣除当月已到账理赔与救助款后的净现金流压力。'
    },
    {
      key: 'OOP_TO_INCOME_PCT',
      title: '医疗自付占家庭可支配收入比例',
      shortTitle: '自付占收入',
      category: 'financial_burden_toxicity',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c53030',
      ctcaeTerm: null,
      note: '<20% 低压可控 · 20%–39% 轻度承压 · 40%–69% 中度承压 · ≥70% 重度灾难性医疗支出预警。'
    },
    {
      key: 'FINANCIAL_TOXICITY_GRADE',
      title: '家庭医疗经济毒性客观分级（0–3 级）',
      shortTitle: '经济毒性',
      category: 'financial_burden_toxicity',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#e53e3e',
      ctcaeTerm: null,
      note: '离散散点（0–3 级）：0=支出可控(<20%) · 1=轻度承压(20%–39%) · 2=中度承压(40%–69%) · 3=重度经济毒性(≥70%，优先对接多层次救助)。'
    },

    /* 组 9：跨城就医交通与照护后勤 */
    {
      key: 'MONTHLY_NON_MED_COST_CNY',
      title: '月度异地交通/住宿/陪护非医疗支出',
      shortTitle: '非医疗支出',
      category: 'care_logistics_support',
      unit: '元',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#975a16',
      ctcaeTerm: null,
      note: '跨城高铁、医院周边短租住宿与餐饮交通成本；<1500 元/月较平稳，转回参保地双通道取药可显著降低奔波支出。'
    },
    {
      key: 'CAREGIVER_LEAVE_DAYS',
      title: '家属经办人月度请假陪诊天数',
      shortTitle: '陪诊请假',
      category: 'care_logistics_support',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#4a5568',
      ctcaeTerm: null,
      note: '≤2 天/月较可持续；≥5 天/月提示跨城排队与报销跑腿负担重，可合并复查日程并启用线上备案/快赔。'
    }
  ]

  function buildSeries(dates, phases, org, map) {
    var out = []
    var defMap = {}
    for (var i = 0; i < METRIC_DEFS.length; i++) defMap[METRIC_DEFS[i].key] = METRIC_DEFS[i]
    Object.keys(map).forEach(function (k) {
      var spec = map[k]
      var def = defMap[k] || {}
      for (var j = 0; j < dates.length; j++) {
        out.push({
          metricKey: k,
          date: dates[j],
          carePhase: phases[j],
          value: spec.vals[j],
          unit: def.unit || '',
          refLow: spec.refLow != null ? spec.refLow : null,
          refHigh: spec.refHigh != null ? spec.refHigh : null,
          method: spec.method || '结算单/经办凭证',
          org: org,
          note: (spec.notes && spec.notes[j]) || ''
        })
      }
    })
    return out
  }

  var DATES_A = ['2026-06-15', '2026-07-15', '2026-08-15', '2026-10-15', '2026-11-18']
  var PHASES_A = ['建档基线（跨省赴沪）', '费用爬坡（跨惠民保2万线）', '集中申报（双通道+买2赠2）', '理赔兑现（惠民保+赠药到账）', '续批收官（门特续批355天）']

  var DATES_B = ['2026-06-18', '2026-07-18', '2026-08-18', '2026-10-18', '2026-11-20']
  var PHASES_B = ['初治高压（经济毒性3级）', '材料归档（6件套齐备）', '多线获批（百万医疗赔付）', '赠药+救助（买3赠3+民政8500）', '平稳维持（减负率84.6%）']

  var TRIAL_SAMPLES = [
    {
      nctId: 'PAP-CCF-2026-01',
      recordId: 'PAP:PAP-CCF-2026-01',
      title: '中国癌症基金会（CCF）肿瘤靶向药物患者援助项目（买 2 赠 2 / 后续周期续领核验）',
      fullTitle: 'China Cancer Foundation Targeted Oncology Patient Assistance Program (PAP Buy-2-Get-2 Cycle & Medical Evaluation Renewal)',
      conditions: ['Oncology Patient Assistance (PAP)', 'Dual-Channel Targeted Therapy', 'Out-of-Pocket Financial Relief'],
      interventions: ['PAP Buy-2-Get-2 Free Drug Cycle', 'Periodic Medical Evaluation & Invoice Verification'],
      studyType: 'INTERVENTIONAL',
      phase: 'PAP-ASSISTANCE',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.cfchina.org.cn/list.php?catid=15',
      summary: '面向病理明确且经项目指定医生评估符合适应症的恶性肿瘤患者，按周期核验正规机打自费发票与药品空盒，完成「买 2 赠 2」免费赠药申领。'
    },
    {
      nctId: 'INS-HMB-2026-02',
      recordId: 'POLICY:INS-HMB-2026-02',
      title: '城市普惠型商业补充医疗保险（惠民保）医保目录内外住院与特定高额抗肿瘤药品理赔通道',
      fullTitle: 'City Inclusive Commercial Supplementary Medical Insurance (Huiminbao) Inpatient & High-Cost Oncology Specialty Drug Reimbursement',
      conditions: ['Huiminbao Supplementary Insurance', 'High-Cost Oncology Specialty Drugs', 'Annual Deductible Tracking'],
      interventions: ['Post-Deductible 70%-80% Reimbursement for Inpatient & Specialty Drugs', '6-Item Claim Document Checklist'],
      studyType: 'INTERVENTIONAL',
      phase: 'SUPPLEMENTARY-INS',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.nhsa.gov.cn/art/2021/11/19/art_104_7366.html',
      summary: '有效基本医保参保人且在保期内，年度累计个人负担跨越免赔额（常见 1.5–2 万元）后，凭电子发票、医保结算单、费用总清单、出院小结及病理报告申领补充赔付。'
    },
    {
      nctId: 'MED-DC-2026-03',
      recordId: 'POLICY:MED-DC-2026-03',
      title: '国家医保谈判抗肿瘤药品「双通道」电子处方流转与跨省异地就医门特直接结算服务',
      fullTitle: 'National Negotiated Oncology Drugs (NRDL) Dual-Channel E-Prescription Transfer & Cross-Province Outpatient Special Disease Direct Settlement',
      conditions: ['National Negotiated Drugs (NRDL)', 'Dual-Channel DTP Pharmacy', 'Cross-Province Medical Filing'],
      interventions: ['E-Prescription Transfer (72h Window)', 'Direct Insurance Settlement at Designated DTP Pharmacy'],
      studyType: 'INTERVENTIONAL',
      phase: 'NATIONAL-POLICY',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.nhsa.gov.cn/art/2021/5/10/art_37_5023.html',
      summary: '已办理恶性肿瘤门特/门慢认定及异地就医备案的参保患者，由双通道责任医师开具流转电子处方，在规定时限（常为 72 小时）内赴定点 DTP 药店直接享受统筹报销。'
    },
    {
      nctId: 'AID-MCA-2026-04',
      recordId: 'AID:AID-MCA-2026-04',
      title: '民政部门因病致贫重病患者医疗救助与低保边缘家庭大病二次托底补助通道',
      fullTitle: 'Civil Affairs Catastrophic Illness Medical Assistance & Financial Toxicity Secondary Safety-Net Relief Program',
      conditions: ['Catastrophic Medical Assistance', 'Financial Toxicity Grade 2-3', 'Rural and Urban Resident Insurance'],
      interventions: ['Secondary Out-of-Pocket Assistance After Basic & Critical Illness Insurance'],
      studyType: 'OBSERVATIONAL',
      phase: 'PUBLIC-AID',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.gov.cn/zhengce/content/2021-11/19/content_5651935.htm',
      summary: '针对经基本医保、大病保险报销后年度个人合规自付费用仍超过当地因病致贫重病认定标准、经济毒性承压的重疾家庭，向户籍地或常住地街道/民政窗口申请二次医疗救助。'
    },
    {
      nctId: 'AID-ACFTU-2026-05',
      recordId: 'AID:AID-ACFTU-2026-05',
      title: '总工会在职职工大病医疗互助保障与困难职工家庭生活帮扶申领计划',
      fullTitle: 'Trade Union Employee Critical Illness Medical Mutual Aid & Hardship Subsidy Application Program',
      conditions: ['Employee Medical Mutual Aid', 'Urban Employee Basic Insurance', 'Workplace Caregiver Support'],
      interventions: ['Lump-Sum / Proportional Mutual Aid Payout Within 6 Months of Insurance Settlement'],
      studyType: 'INTERVENTIONAL',
      phase: 'MUTUAL-AID',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.acftu.org/ghyw/zgfw/',
      summary: '面向已参加当期在职职工医疗互助计划的工会会员，须在医保住院或门特结算后规定时限（常为 6 个月内）通过单位工会或线上平台提交医保结算单申领互助金。'
    },
    {
      nctId: 'PAP-BCF-2026-06',
      recordId: 'PAP:PAP-BCF-2026-06',
      title: '北京白求恩公益基金会肿瘤创新药物（ADC / 免疫治疗）患者援助项目（买 3 赠 3 周期）',
      fullTitle: 'Bethune Charitable Foundation Oncology Innovation (ADC and Immunotherapy) Patient Assistance Program (Buy-3-Get-3 Cycle)',
      conditions: ['ADC and Immunotherapy PAP', 'Buy-3-Get-3 Cycle', 'Financial Toxicity Mitigation'],
      interventions: ['PAP Buy-3-Get-3 Drug Donation', 'Periodic Medical Assessment & Cold-Chain Pharmacy Pickup'],
      studyType: 'INTERVENTIONAL',
      phase: 'PAP-ASSISTANCE',
      overallStatus: 'ACTIVE（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isLifeServiceSpecific: true,
      url: 'https://www.bjbqe.org/project/',
      summary: '针对使用高值 ADC 或免疫创新药物的肿瘤患者，完成首轮 3 盒自费购药发票核验与指定医院项目医师评估后，预约合作药房领取 3 盒免费援助赠药。'
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '刘志强（模拟档案 A）',
      ageYears: 58,
      tag: '58岁男 · 徐州职工医保跨省赴沪 · 门特续批+双通道DTP+惠民保理赔+工会互助+PAP买2赠2',
      headline: '江苏徐州城镇职工医保参保人（肺腺癌 EGFR 靶向联合治疗），赴上海三甲医院跨省就医。经异地转诊续办、增绑徐州本地双通道 DTP 药房（80% 报销）、兑现惠民保 2 万免赔额后理赔与总工会互助 5600 元，并进入基金会买 2 赠 2 执行期，综合报销减负率升至 83.5%，家庭经济毒性由 2 级降至 0 级可控。',
      anchorDate: '2026-06-15',
      anchorLabel: '门特认定与跨省异地备案建档起点',
      actionPlan: '【经办窗口与门诊办理备忘原话】1）门特年度续批已于 2026-11-12 办结（剩余有效 355 天），异地转诊上海备案有效期剩余 141 天；2）双通道电子处方开具后须在 72 小时内赴徐州定点 DTP 药店扫码核销，手头余药 ≤7 天提前预约责任医师续方；3）当前慈善赠药余药 14 天，已预约 12 月初项目指定医师签署下一轮医学评估表，请务必完整保留药品防伪空盒。',
      dashKeys: ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE'],
      isDemo: true,
      coverageRecord: {
        recordedDate: '2026-06-15',
        insuredCityTypeText: '江苏省徐州市城镇职工基本医疗保险（在职职工 · 含大额医疗费用补助与在职职工医疗互助）',
        menteVerbatimText: '门诊特殊疾病认定病种：恶性肿瘤门诊放化疗与靶向治疗（备案号 XZ-MT-202511-0842），2026-11 复审续批通过后有效期延长 1 年（剩余 355 天）',
        summaryLabel: '徐州职工医保跨省赴沪 + 双通道 DTP 80% 直结 + 惠民保已结案 + PAP 买 2 赠 2',
        crossProvinceText: '国家医保服务平台「跨省异地转诊人员」线上备案（参保地：江苏徐州 → 就医地：上海市），开通住院及恶性肿瘤门诊慢特病跨省直接结算；2026-09 完成第 2 期续办（剩余 141 天）',
        dualChannelRxText: '绑定 3 家定点机构：上海主诊三甲肿瘤医院 + 徐州本地三甲肿瘤科 + 徐州国药控股双通道定点 DTP 药房（国谈三代靶向药电子流转处方 72 小时内核销，职工门特统筹报销 80.0%）',
        commercialHuiminbaoText: '2026 年度徐州城市普惠型补充医疗保险（惠民保）：年度免赔额 20,000 元，2026-07 累计合规自付跨过免赔线，两笔特药与住院理赔均已 3 级结案到账（共赔付 13,600 元）',
        papAidVerbatimText: '中国癌症基金会联合靶向药患者援助项目（买 2 赠 2 周期，当前 3 级赠药执行中，余药 14 天）；徐州市总工会在职职工大病互助 + 单位困难帮扶累计到账 5,600 元',
        primaryConditionText: '右肺腺癌 IV 期（EGFR 19del 阳性），一线三代 EGFR-TKI 联合抗血管靶向维持阶段',
        agencyOrg: '徐州市医保中心异地科 / 上海联网结算窗口',
        filingRef: 'NHSA-3203-2026-061588'
      },
      filingMilestones: [
        { checkedOn: '2026-06-15', timepointLabel: '建档基线', menteDaysLeft: 145, crossProvinceDaysLeft: 92, rxDaysLeft: 24, drugStockDays: 26, designatedCount: 2, settlementNote: '上海跨省住院直接结算开通，外购药暂回徐州手工报销', filingNoteVerbatim: '国家医保服务平台跨省异地转诊备案审核通过（有效期 6 个月），门特剩余 145 天', agencyOrg: '国家医保服务平台 APP' },
        { checkedOn: '2026-07-15', timepointLabel: '费用爬坡与续方预警', menteDaysLeft: 115, crossProvinceDaysLeft: 62, rxDaysLeft: 6, drugStockDays: 8, designatedCount: 2, settlementNote: '手头余药仅剩 8 天触发预警，惠民保 2 万免赔额 100% 达标', filingNoteVerbatim: '预约双通道责任医师续开电子流转处方，同步上传惠民保首笔理赔材料（缺费用总清单盖章件，1 级补件中）', agencyOrg: '主诊医院医保办' },
        { checkedOn: '2026-08-15', timepointLabel: '增绑本地 DTP 与集中申报', menteDaysLeft: 84, crossProvinceDaysLeft: 31, rxDaysLeft: 26, drugStockDays: 28, designatedCount: 3, settlementNote: '增绑徐州本地双通道 DTP 药房直结（报销升至 78%），免除每月赴沪取药奔波', filingNoteVerbatim: '异地备案剩 31 天触发临期提醒；惠民保补件通过进入 2 级待打款；基金会买 2 赠 2 批复待领药；工会互助到账 3600 元', agencyOrg: '徐州市医保经办窗口' },
        { checkedOn: '2026-10-15', timepointLabel: '异地续办与理赔赠药兑现', menteDaysLeft: 23, crossProvinceDaysLeft: 175, rxDaysLeft: 22, drugStockDays: 24, designatedCount: 3, settlementNote: '异地备案完成续期（175 天），门特剩 23 天进入 30 天紧急续批窗口', filingNoteVerbatim: '惠民保首笔 9800 元理赔款 3 级到账结案；基金会免费赠药 2 盒已领取执行中；准备门特年度复审病理与诊断证明', agencyOrg: '徐州惠民保理赔中心 / CCF 药房' },
        { checkedOn: '2026-11-18', timepointLabel: '门特续批闭环与年度收官', menteDaysLeft: 355, crossProvinceDaysLeft: 141, rxDaysLeft: 25, drugStockDays: 27, designatedCount: 3, settlementNote: '门特续批顺利延长 1 年（355 天），双通道报销达 80.0%，综合减负率 83.5%', filingNoteVerbatim: '门特复审通过即时生效；惠民保二笔续赔 3800 元结案；家庭月净自付降至 1900 元（经济毒性 0 级）', agencyOrg: '徐州市医保中心' }
      ],
      treatments: [
        {
          courseKind: 'mente_cross_province_filing',
          title: '门特年度续批 + 跨省赴沪转诊备案衔接',
          regimenText: '徐州职工医保恶性肿瘤门特认定 + 国家医保服务平台跨省异地转诊上海备案；9 月完成异地备案续期，11 月凭出院小结与诊断证明完成门特续批（余 355 天）',
          startDate: '2026-06-15',
          endDate: null,
          doseAdjustCnt: 2,
          cycleCount: 2,
          cumulativeNote: '全程零断保，跨省住院与本地门诊靶向无缝衔接直接结算',
          statusText: '持续有效',
          org: '徐州市医保中心 / 国家医保APP'
        },
        {
          courseKind: 'dual_channel_dtp_rx',
          title: '增绑徐州双通道 DTP 药房电子处方直结',
          regimenText: '由责任医师每 28 天开具双通道国谈靶向药电子流转处方（72h 有效），在徐州定点 DTP 药房直接按职工门特 80% 统筹结算',
          startDate: '2026-08-05',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 4,
          cumulativeNote: '月度异地非医疗差旅费由 3800 元降至 1400 元，余药库存稳定在 ≥24 天',
          statusText: '持续有效',
          org: '国药控股徐州双通道 DTP 药房'
        },
        {
          courseKind: 'huiminbao_commercial_claim',
          title: '徐州惠民保跨 2 万免赔额两笔理赔结案',
          regimenText: '归档住院与特药电子票据、医保结算单、费用总清单、出院小结及 EGFR 基因报告 6 件套，完成首笔与续赔线上快赔',
          startDate: '2026-07-12',
          endDate: '2026-11-10',
          doseAdjustCnt: 1,
          cycleCount: 2,
          cumulativeNote: '两笔合计获赔 13,600 元已到账（3 级结案），直接冲减年度个人净现金自付',
          statusText: '已办结',
          org: '徐州惠民保共保体理赔平台'
        },
        {
          courseKind: 'charity_pap_cycle',
          title: '中国癌症基金会 PAP「买 2 赠 2」领药执行',
          regimenText: '完成前 2 盒自费联合靶向药机打发票、防伪药盒与指定医院医师医学评估表初审，获批领取 2 盒免费援助药；同步获批总工会大病互助 5,600 元',
          startDate: '2026-07-20',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 1,
          cumulativeNote: '当前 3 级赠药执行中（余 14 天），已排期下轮复核评估',
          statusText: '执行中',
          org: '中国癌症基金会合作领药点 / 市总工会'
        }
      ],
      labs: buildSeries(DATES_A, PHASES_A, '医保结算单与家庭保障台账', {
        MENTE_DAYS_LEFT: { vals: [145, 115, 84, 23, 355], refLow: 60, refHigh: 365, method: '门特备案有效期核计', notes: ['正常有效', '平稳', '平稳', '≤30天触发续批预警', '续批办结延长1年'] },
        CROSS_PROVINCE_DAYS_LEFT: { vals: [92, 62, 31, 175, 141], refLow: 60, refHigh: 365, method: '国家医保服务平台', notes: ['跨省转诊有效', '接近60天窗口', '31天临期提醒', '线上续办6个月成功', '正常有效'] },
        DESIGNATED_HOSP_COUNT: { vals: [2, 2, 3, 3, 3], refLow: 1, refHigh: 3, method: '定点机构绑定清单', notes: ['上海+徐州2家医院', '2家医院', '增绑本地DTP药房共3家', '3家稳定', '3家稳定'] },
        DUAL_CHANNEL_RX_DAYS_LEFT: { vals: [24, 6, 26, 22, 25], refLow: 8, refHigh: 30, method: '双通道电子处方平台', notes: ['首轮流转充裕', '≤7天触发续方提醒', '本地双通道续方完成', '周期平稳', '周期平稳'] },
        DRUG_SUPPLY_DAYS_ON_HAND: { vals: [26, 8, 28, 24, 27], refLow: 10, refHigh: 30, method: '药盒余量盘点', notes: ['库存充足', '余药8天预约取药', '新领1周期足量', '足量', '足量'] },
        DUAL_CHANNEL_REIMB_PCT: { vals: [75.0, 75.0, 78.0, 80.0, 80.0], refLow: 70, refHigh: 85, method: '门特双通道结算单', notes: ['跨省初期比例', '75%', '本地DTP直结升至78%', '跨段后达80%', '稳定80%'] },
        ANNUAL_TOTAL_MED_CNY: { vals: [68400, 96200, 124800, 156500, 172000], refLow: 0, refHigh: 300000, method: '年度医疗票据汇总' },
        ANNUAL_OOP_CNY: { vals: [24600, 33400, 41200, 29800, 28400], refLow: 0, refHigh: 30000, method: '净现金自付台账', notes: ['建档期累计', '自费爬坡期', '待理赔回款峰值', '惠民保+互助回款冲减', '净自付回落可控'] },
        BASIC_INS_CAP_USAGE_PCT: { vals: [24.5, 35.2, 46.8, 58.4, 64.2], refLow: 0, refHigh: 80, method: '职工医保统筹封顶线核计' },
        HUIMINBAO_DEDUCTIBLE_PCT: { vals: [72.0, 100.0, 100.0, 100.0, 100.0], refLow: 100, refHigh: 100, method: '2万元免赔额进度', notes: ['已抵扣1.44万', '100%跨过2万免赔线', '已达标', '已达标', '已达标'] },
        CLAIM_DOC_READY_PCT: { vals: [50.0, 83.3, 100.0, 100.0, 100.0], refLow: 100, refHigh: 100, method: '理赔6件套核对单', notes: ['3/6项', '5/6项（待补总清单章）', '6/6项齐全', '6/6项齐全', '续赔电子件齐全'] },
        REIMBURSEMENT_AUDIT_STAGE: { vals: [0, 1, 2, 3, 3], refLow: 3, refHigh: 3, method: '理赔审核离散状态', notes: ['0级 待整理材料', '1级 已交初审补件中', '2级 终审通过待打款', '3级 首笔9800元到账', '3级 续赔3800元结案'] },
        PAP_SELF_PAY_BOXES: { vals: [1, 2, 2, 2, 2], refLow: 2, refHigh: 2, method: '机打自费发票核计', notes: ['已购第1盒', '满2盒达买2赠2门槛', '核验通过', '本轮已满', '本轮已满'] },
        PAP_FREE_DRUG_DAYS_LEFT: { vals: [0, 0, 56, 28, 14], refLow: 15, refHigh: 60, method: '援助赠药余量台账', notes: ['未入赠药期', '审核中', '领赠药2盒可用56天', '余28天', '余14天准备下轮复核'] },
        PAP_CYCLE_STATUS_GRADE: { vals: [0, 1, 2, 3, 3], refLow: 3, refHigh: 3, method: 'PAP买赠离散状态', notes: ['0级 自费累计期', '1级 医学评估初审', '2级 批复通过待领药', '3级 赠药领取执行中', '3级 赠药执行中'] },
        PUBLIC_AID_APPROVED_CNY: { vals: [0, 0, 3600, 5600, 5600], refLow: 0, refHigh: 20000, method: '工会互助与帮扶到账单', notes: ['未申报', '工会审核中', '职工大病互助到账3600元', '叠加困难职工帮扶共5600元', '累计5600元'] },
        AID_PENDING_DAYS: { vals: [0, 18, 0, 12, 0], refLow: 0, refHigh: 45, method: '受理回执等待天数', notes: ['无在审单', '工会互助在审18天', '已办结清零', '帮扶补贴在审12天', '全部办结清零'] },
        OVERALL_REIMB_RATIO_PCT: { vals: [64.0, 65.3, 67.0, 81.0, 83.5], refLow: 70, refHigh: 90, method: '多层次综合减负率公式', notes: ['仅基本医保期', '65.3%', '双通道提效', '惠民保+PAP兑现跃升至81%', '达83.5%高效减负'] },
        OUT_OF_CATALOG_RATIO_PCT: { vals: [22.5, 21.0, 16.4, 13.2, 12.0], refLow: 0, refHigh: 15, method: '目录外自费占比核算' },
        MONTHLY_NET_OOP_CNY: { vals: [8200, 8800, 7800, 2400, 1900], refLow: 0, refHigh: 3500, method: '月度净现金流台账' },
        OOP_TO_INCOME_PCT: { vals: [58.6, 62.9, 55.7, 17.1, 13.6], refLow: 0, refHigh: 20, method: '家庭月可支配收入1.4万核计' },
        FINANCIAL_TOXICITY_GRADE: { vals: [2, 2, 2, 1, 0], refLow: 0, refHigh: 0, method: '家庭经济毒性离散分级', notes: ['2级 中度承压(58.6%)', '2级 中度承压(62.9%)', '2级 申报转换期', '1级 轻度承压', '0级 支出可控(13.6%)'] },
        MONTHLY_NON_MED_COST_CNY: { vals: [3800, 3400, 2200, 1600, 1400], refLow: 0, refHigh: 1500, method: '高铁住宿餐饮票据', notes: ['频繁赴沪高铁住宿高', '3400元', '改徐州本地DTP取药大幅下降', '季度复查平稳', '1400元平稳'] },
        CAREGIVER_LEAVE_DAYS: { vals: [5, 4, 3, 2, 2], refLow: 0, refHigh: 2, method: '家属考勤请假记录', notes: ['跨省陪诊月请假5天', '4天', '本地取药降至3天', '2天可持续', '2天可持续'] }
      }),
      claimReimbLogs: [
        { loggedOn: '2026-07-15', policyName: '徐州惠民保（2026版 · 免赔额2万元）', deductiblePct: 100.0, docReadyPct: 83.3, reimbursementAuditStage: 1, claimedCny: 0, checklistNote: '电子发票、医保结算单、出院小结、基因报告、银行卡 5 项已传，缺住院费用总清单医院医保章扫描件', supplementNote: '共保体平台退回补件提醒：请在 10 个工作日内补传费用总清单', org: '徐州惠民保理赔端' },
        { loggedOn: '2026-10-15', policyName: '徐州惠民保（首笔特药+住院赔付）', deductiblePct: 100.0, docReadyPct: 100.0, reimbursementAuditStage: 3, claimedCny: 9800, checklistNote: '6 件套齐全核验通过，无既往症扣减', supplementNote: '首笔理赔款 9,800.00 元已打入参保人建设银行账户（3 级结案）', org: '徐州惠民保理赔端' },
        { loggedOn: '2026-11-18', policyName: '徐州惠民保（二笔双通道与复查续赔）', deductiblePct: 100.0, docReadyPct: 100.0, reimbursementAuditStage: 3, claimedCny: 3800, checklistNote: '免赔额年内已满，凭双通道电子结算单直接线上快赔', supplementNote: '续赔款 3,800.00 元 3 个工作日到账结案', org: '徐州惠民保理赔端' }
      ],
      papCycleLogs: [
        { loggedOn: '2026-07-15', papProgramName: '中国癌症基金会靶向药援助项目（买 2 赠 2）', selfPayBoxes: 2, freeDrugDaysLeft: 0, papCycleStatusGrade: 1, invoiceBoxNote: '已集齐前 2 盒正规增值税机打发票（抬头患者本人）与 2 个带追溯码空药盒', evalFormNote: '上海项目指定主任医师已签署《医学随访评估表》并上传基金会公众号初审', org: '中国癌症基金会项目办' },
        { loggedOn: '2026-11-18', papProgramName: '中国癌症基金会靶向药援助项目（买 2 赠 2）', selfPayBoxes: 2, freeDrugDaysLeft: 14, papCycleStatusGrade: 3, invoiceBoxNote: '徐州合作药房已核销领取第 2 盒赠药，防伪空盒按规留存待交回', evalFormNote: '赠药余量 14 天，已预约 12 月 2 日门诊开具下一轮胸部 CT 与医学评估表', org: '徐州指定援助领药药房' }
      ],
      publicAidLogs: [
        { assessedOn: '2026-08-15', aidChannelText: '徐州市总工会在职职工大病医疗互助保障', approvedCny: 3600, pendingDays: 0, deadlineRuleNote: '医保结算后 180 天内通过单位工会线上申报，无需纸质跑腿', windowStatusNote: '审核公示通过，互助金 3,600 元打入工会卡', org: '徐州市总工会职工服务中心' },
        { assessedOn: '2026-10-15', aidChannelText: '所属企业工会金秋困难职工医疗专项帮扶', approvedCny: 5600, pendingDays: 0, deadlineRuleNote: '年度集中申报窗口（9–10月）', windowStatusNote: '追加发放困难帮扶补贴 2,000 元（年度公共互助累计 5,600 元）', org: '单位工会保障部' }
      ],
      oopLogisticsLogs: [
        { loggedOn: '2026-06-15', annualTotalCny: 68400, annualOopCny: 24600, capUsagePct: 24.5, monthlyNetOopCny: 8200, oopToIncomePct: 58.6, financialToxicityGrade: 2, monthlyNonMedCny: 3800, caregiverLeaveDays: 5, reliefPlanNote: '跨省初期每月往返徐州—上海高铁与住宿 3800 元、儿子请假 5 天；计划申请本地双通道药房分流日常购药' },
        { loggedOn: '2026-11-18', annualTotalCny: 172000, annualOopCny: 28400, capUsagePct: 64.2, monthlyNetOopCny: 1900, oopToIncomePct: 13.6, financialToxicityGrade: 0, monthlyNonMedCny: 1400, caregiverLeaveDays: 2, reliefPlanNote: '日常靶向药全部在徐州 DTP 药房直结+领赠药，每季度仅赴沪复查 1 次，家庭现金流完全恢复平稳（0 级可控）' }
      ],
      meds: [
        { name: '国谈三代 EGFR 靶向药（双通道流转目录）', schedule: '每日 1 次口服 · 每 28 天双通道电子处方续方（职工门特报销 80%）', since: '2026-06-15', note: '外配电子处方开出后须 72 小时内在徐州国控 DTP 药房核销' },
        { name: '联合抗血管靶向胶囊（PAP 买 2 赠 2 目录）', schedule: '按周期口服 · 中国癌症基金会买 2 赠 2 执行中', since: '2026-06-20', note: '严格保留每盒防伪追溯码空盒与购药机打发票备查' }
      ],
      visitPrep: [
        { kind: 'checklist', content: '慈善赠药余药剩 14 天：12 月 2 日门诊请项目指定医生签《PAP 周期医学评估表》并盖科室章，带齐本轮 2 个空药盒与身份证原件', sourceRef: 'PAP 买2赠2防断档', selectedForExport: true, addedOn: '2026-11-20' },
        { kind: 'question', content: '跨年（2027 年 1 月 1 日）后职工医保门特起付线与惠民保 2 万元免赔额将重新起算，12 月底双通道续方与年终票据结算时间如何衔接最合规？', sourceRef: '跨自然年度医保与惠民保衔接', selectedForExport: true, addedOn: '2026-11-22' }
      ],
      feelings: [
        { kind: 'financial_stress', notedOn: '2026-07-16', topic: '七月连交两笔自费药又赶上上海住宿费，晚上对着账本失眠', body: '刚去上海那两个月，药费加高铁住宿一个月花掉一万二，儿子还要扣全勤奖陪我跑手续，心里特别愧疚。后来把发票、门特单子一件件理顺，办下本地双通道和惠民保，心里那块石头才落地。', author: '患者', private: true },
        { kind: 'family', notedOn: '2026-11-19', topic: '门特续批通过、理赔款到账后全家轻松多了', body: '以前最怕漏了哪个截止日白跑一趟上海或断了报销，现在提前 30 天看一眼倒计时就能从容备齐材料。', author: '家属经办人', private: true }
      ],
      reports: [
        { reportKey: 'DOC-A-01', title: '国家医保服务平台跨省异地转诊备案回执（徐州→上海）', kind: '异地就医备案单', reportedOn: '2026-09-25', sourceState: '原件已登记', keyFinding: '跨省异地转诊直接结算备案续期通过，住院与恶性肿瘤门诊慢特病联网直结有效（剩余 141 天）' },
        { reportKey: 'DOC-A-02', title: '徐州惠民保 2026 年度特药与住院理赔结案通知书（共 2 笔）', kind: '商保/惠民保理赔单', reportedOn: '2026-11-10', sourceState: '原件已登记', keyFinding: '扣除年度 20,000 元免赔额后，两笔累计核定赔付 13,600.00 元已到账（3 级结案）' },
        { reportKey: 'DOC-A-03', title: '徐州市恶性肿瘤门诊特殊疾病（门特）年度复审续批单', kind: '门特认定批复单', reportedOn: '2026-11-12', sourceState: '原件已登记', keyFinding: '复审通过，恶性肿瘤靶向与放化疗门特待遇顺延 1 年（剩余有效 355 天）' }
      ],
      docs: [
        { name: '2026-09-25_跨省异地就医转诊备案电子回执.pdf', docType: '医保备案凭证', docDate: '2026-09-25', state: '已核对' },
        { name: '2026-10-15_惠民保理赔6件套电子票据与总清单归档包.pdf', docType: '理赔材料包', docDate: '2026-10-15', state: '已核对' },
        { name: '2026-11-12_徐州职工医保门特续批认定表.pdf', docType: '门特批复原件', docDate: '2026-11-12', state: '已核对' }
      ],
      hospitals: [
        { name: '徐州市医疗保险基金管理中心', dept: '异地就医与门特经办窗口', contact: '国家医保服务平台 APP / 0516-12393 医保热线' },
        { name: '国药控股徐州双通道定点 DTP 药房', dept: '国家谈判肿瘤特药直结专柜', contact: '电子处方 72 小时流转核销与冷链预约' }
      ],
      savedTrials: [
        { nctId: 'MED-DC-2026-03', recordId: 'POLICY:MED-DC-2026-03', tierLabel: '字段都对得上', matchedCount: 4, checkedCount: 4, unknownCount: 1, statusNote: '政策/项目状态，未核实' },
        { nctId: 'PAP-CCF-2026-01', recordId: 'PAP:PAP-CCF-2026-01', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '政策/项目状态，未核实' }
      ]
    },
    {
      id: 'profile-b',
      name: '何静姝（模拟档案 B）',
      ageYears: 46,
      tag: '46岁女 · 成都城乡居民医保本地就医 · 门特+百万医疗险理赔+PAP买3赠3+民政大病救助',
      headline: '四川成都城乡居民医保参保人（HER2 阳性乳腺癌术后靶向联合 ADC 治疗）。初治期因目录外高值药导致月自付占收入 78.5%（经济毒性 3 级）；经集齐 6 件套兑现商业百万医疗险理赔、获批白求恩公益基金会「买 3 赠 3」免费赠药并申领民政因病致贫重病救助与妇联/残联补贴 10,500 元，综合减负率由 48.2% 跃升至 84.6%，经济毒性降至 1 级。',
      anchorDate: '2026-06-18',
      anchorLabel: '居民医保门特与多层次保障建档起点',
      actionPlan: '【经办窗口与援助周期备忘原话】1）成都城乡居民门特认定有效期还剩 35 天（已进入 ≤60 天续批准备窗口），请于 12 月 10 日前携带近半年病理与主诊医师治疗方案证明赴医院医保办办理年度顺延；2）白求恩基金会买 3 赠 3 当前第 1 轮赠药还剩 52 天充足，按期留存冷链领药签收单；3）商业百万医疗险续保窗口临近，注意核对住院及外购特药直付授权。',
      dashKeys: ['ANNUAL_OOP_CNY', 'OVERALL_REIMB_RATIO_PCT', 'PAP_CYCLE_STATUS_GRADE', 'FINANCIAL_TOXICITY_GRADE'],
      isDemo: true,
      coverageRecord: {
        recordedDate: '2026-06-18',
        insuredCityTypeText: '四川省成都市城乡居民基本医疗保险（含城乡居民大病医疗互助补充保险）',
        menteVerbatimText: '成都市门诊特殊疾病（门特）一类恶性肿瘤认定有效（编号 CD-MT-202601-3319），当前剩余有效 35 天（已启动年度续批材料准备）',
        summaryLabel: '成都居民医保本地门特 + 百万医疗险 1 万免赔结案 + PAP 买 3 赠 3 + 民政/残联救助 10500 元',
        crossProvinceText: '成都市内三甲肿瘤中心本地定点就医（无需跨省异地备案，系统记 365 天本地常年联网直结）',
        dualChannelRxText: '绑定成都主诊肿瘤医院 + 成都高新双通道定点 DTP 药房（居民医保双通道统筹报销 65.0%，电子处方流转顺畅）',
        commercialHuiminbaoText: '个人商业百万医疗险（含院外恶性肿瘤特定药品责任 · 年度免赔额 10,000 元）：6 月达标免赔线，8 月与 10 月两笔特药及住院理赔全部 3 级到账结案',
        papAidVerbatimText: '北京白求恩公益基金会肿瘤创新药物（ADC）患者援助项目「买 3 赠 3」（已完成 3 盒自费核验，当前 3 级赠药执行中，余药 52 天）；街道民政因病致贫重病医疗救助 8,500 元 + 妇联/残联术后康复补贴 2,000 元（合计到账 10,500 元）',
        primaryConditionText: '左乳浸润性导管癌术后（HER2 3+ 阳性），抗 HER2 靶向联合新型 ADC 药物强化巩固周期',
        agencyOrg: '成都市医保局驻院服务站 / 街道便民服务民政窗口',
        filingRef: 'CD-RES-2026-061802'
      },
      filingMilestones: [
        { checkedOn: '2026-06-18', timepointLabel: '初治高压基线', menteDaysLeft: 190, crossProvinceDaysLeft: 365, rxDaysLeft: 18, drugStockDays: 19, designatedCount: 1, settlementNote: '居民医保基础报销比例偏低，首支高值 ADC 自费垫资压力大（经济毒性 3 级）', filingNoteVerbatim: '门特一类恶性肿瘤在册（余 190 天），商业百万医疗险 1 万免赔额首月即 100% 达标，启动 6 件套收集', agencyOrg: '成都市肿瘤医院医保站' },
        { checkedOn: '2026-07-18', timepointLabel: '增绑双通道与材料齐备', menteDaysLeft: 160, crossProvinceDaysLeft: 365, rxDaysLeft: 25, drugStockDays: 26, designatedCount: 2, settlementNote: '增绑成都高新双通道药房，理赔 6 件套 100% 齐备提交商保初审，同步向街道提交因病致贫救助申请', filingNoteVerbatim: '商保进入 1 级初审；PAP 自费累计第 2 盒；街道民政受理困难家庭医疗救助调查（在审 15 天）', agencyOrg: '商保理赔中心 / 街道民政办' },
        { checkedOn: '2026-08-18', timepointLabel: '商保到账与买3达标', menteDaysLeft: 129, crossProvinceDaysLeft: 365, rxDaysLeft: 21, drugStockDays: 22, designatedCount: 2, settlementNote: '商业百万医疗险首笔大额赔付 3 级结案到账，个人净自付由 4.26 万冲减回落至 3.12 万', filingNoteVerbatim: '商保特药与住院赔款到账结案（综合减负率跃升至 75.2%）；完成第 3 盒自费购药提交基金会 1 级医学评估初审', agencyOrg: '商业保险公司 / 白求恩基金会' },
        { checkedOn: '2026-10-18', timepointLabel: 'PAP批复领药与民政救助到账', menteDaysLeft: 68, crossProvinceDaysLeft: 365, rxDaysLeft: 24, drugStockDays: 25, designatedCount: 2, settlementNote: '民政因病致贫重病救助 8,500 元公示通过到账；基金会买 3 赠 3 获批领取 3 盒赠药（可用 84 天）', filingNoteVerbatim: '民政大病二次托底救助金 8,500 元到账；PAP 赠药 3 盒核发完毕', agencyOrg: '区民政局社会救助科 / 合作药房' },
        { checkedOn: '2026-11-20', timepointLabel: '平稳维持与门特续批准备', menteDaysLeft: 35, crossProvinceDaysLeft: 365, rxDaysLeft: 20, drugStockDays: 21, designatedCount: 2, settlementNote: '叠加妇联/残联术后康复辅具补贴 2,000 元，综合减负率达 84.6%，门特剩 35 天启动续批', filingNoteVerbatim: '门特剩余 35 天进入续批准备窗口；赠药余量 52 天充裕；家庭月净自付稳定在 2,200 元（1 级轻度可控）', agencyOrg: '街道残联窗口 / 医院医保办' }
      ],
      treatments: [
        {
          courseKind: 'mente_cross_province_filing',
          title: '成都城乡居民门特一类管理与年底续批准备',
          regimenText: '成都市城乡居民基本医保恶性肿瘤一类门特认定（本地三甲定点直结），当前距到期剩 35 天，已备齐病理与主诊方案单准备续批',
          startDate: '2026-06-18',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 1,
          cumulativeNote: '联合双通道药房实现国谈靶向药 65.0% 门诊统筹直结',
          statusText: '待续批（余35天）',
          org: '成都市医保局驻院站'
        },
        {
          courseKind: 'huiminbao_commercial_claim',
          title: '商业百万医疗险（含院外特药）免赔达标与续赔闭环',
          regimenText: '跨过 1 万元年度免赔额后，凭院外 DTP 特药处方、电子发票、医保结算单与 HER2 病理报告完成首赔及后续直付续赔',
          startDate: '2026-06-25',
          endDate: null,
          doseAdjustCnt: 1,
          cycleCount: 3,
          cumulativeNote: '3 级结案顺畅回款，彻底扭转初治期高额垫资困境',
          statusText: '持续有效',
          org: '商业健康险特药理赔部'
        },
        {
          courseKind: 'charity_pap_cycle',
          title: '白求恩公益基金会 ADC 创新药「买 3 赠 3」援助周期',
          regimenText: '集齐前 3 周期自费购药机打发票、冷链签收单与指定医师评估表，10 月获批免费领取 3 周期援助赠药（共 84 天用量）',
          startDate: '2026-06-20',
          endDate: null,
          doseAdjustCnt: 0,
          cycleCount: 1,
          cumulativeNote: '当前 3 级赠药执行中，手头赠药余量 52 天',
          statusText: '执行中',
          org: '北京白求恩公益基金会成都领药点'
        },
        {
          courseKind: 'public_aid_rescue',
          title: '民政因病致贫重病医疗救助 + 妇联/残联康复补贴',
          regimenText: '经基本医保与大病互助结算后，凭家庭收入核对授权书与合规自付结算单向街道申领二次大病医疗救助及术后上肢康复补贴',
          startDate: '2026-07-15',
          endDate: '2026-11-15',
          doseAdjustCnt: 0,
          cycleCount: 2,
          cumulativeNote: '民政救助 8,500 元 + 妇联/残联补贴 2,000 元，累计 10,500 元全部打款到账',
          statusText: '已办结',
          org: '区民政局 / 街道残联与妇联窗口'
        }
      ],
      labs: buildSeries(DATES_B, PHASES_B, '医保/商保结算单与救助回执', {
        MENTE_DAYS_LEFT: { vals: [190, 160, 129, 68, 35], refLow: 60, refHigh: 365, method: '门特有效期倒计时', notes: ['有效', '有效', '有效', '有效', '剩35天启动续批材料准备'] },
        CROSS_PROVINCE_DAYS_LEFT: { vals: [365, 365, 365, 365, 365], refLow: 60, refHigh: 365, method: '本地参保常年有效', notes: ['成都本地就医免异地备案', '本地常年有效', '本地常年有效', '本地常年有效', '本地常年有效'] },
        DESIGNATED_HOSP_COUNT: { vals: [1, 2, 2, 2, 2], refLow: 1, refHigh: 3, method: '定点绑定记录', notes: ['主诊肿瘤医院1家', '增绑高新双通道药房共2家', '2家', '2家', '2家'] },
        DUAL_CHANNEL_RX_DAYS_LEFT: { vals: [18, 25, 21, 24, 20], refLow: 8, refHigh: 30, method: '双通道处方平台' },
        DRUG_SUPPLY_DAYS_ON_HAND: { vals: [19, 26, 22, 25, 21], refLow: 10, refHigh: 30, method: '家庭药品盘点' },
        DUAL_CHANNEL_REIMB_PCT: { vals: [60.0, 62.0, 65.0, 65.0, 65.0], refLow: 55, refHigh: 75, method: '居民门特双通道结算单' },
        ANNUAL_TOTAL_MED_CNY: { vals: [54000, 89500, 126000, 162000, 184500], refLow: 0, refHigh: 300000, method: '年度医疗总账单' },
        ANNUAL_OOP_CNY: { vals: [28000, 42600, 31200, 29400, 28400], refLow: 0, refHigh: 30000, method: '个人净现金自付累计', notes: ['初治垫资高', '理赔前峰值4.26万', '百万医疗险赔付冲减', '民政救助8500元到账冲减', '稳定在2.84万'] },
        BASIC_INS_CAP_USAGE_PCT: { vals: [21.0, 34.8, 48.5, 61.2, 69.4], refLow: 0, refHigh: 80, method: '居民医保封顶线进度' },
        HUIMINBAO_DEDUCTIBLE_PCT: { vals: [100.0, 100.0, 100.0, 100.0, 100.0], refLow: 100, refHigh: 100, method: '商保1万元免赔额进度', notes: ['首月即跨过1万免赔线', '100%', '100%', '100%', '100%'] },
        CLAIM_DOC_READY_PCT: { vals: [66.7, 100.0, 100.0, 100.0, 100.0], refLow: 100, refHigh: 100, method: '理赔6件套清单', notes: ['4/6项（待病理与外购处方章）', '6/6项齐全提交', '100%', '100%', '100%'] },
        REIMBURSEMENT_AUDIT_STAGE: { vals: [0, 1, 3, 3, 3], refLow: 3, refHigh: 3, method: '理赔审核离散阶段', notes: ['0级 待整理材料', '1级 商保初审中', '3级 首笔大额理赔到账', '3级 二次续赔结案', '3级 持续直付结案'] },
        PAP_SELF_PAY_BOXES: { vals: [1, 2, 3, 3, 3], refLow: 3, refHigh: 3, method: '自费ADC发票核计', notes: ['第1盒自费', '第2盒自费', '满3盒达买3赠3条件', '核验办结', '核验办结'] },
        PAP_FREE_DRUG_DAYS_LEFT: { vals: [0, 0, 0, 84, 52], refLow: 15, refHigh: 90, method: '赠药可用天数', notes: ['自费期', '自费期', '初审中', '领3盒赠药可用84天', '余52天充裕'] },
        PAP_CYCLE_STATUS_GRADE: { vals: [0, 0, 1, 2, 3], refLow: 3, refHigh: 3, method: 'PAP买赠离散状态', notes: ['0级 自费累计1/3', '0级 自费累计2/3', '1级 满3盒交医学评估初审', '2级 援助批复通过领药', '3级 赠药平稳执行中'] },
        PUBLIC_AID_APPROVED_CNY: { vals: [0, 0, 0, 8500, 10500], refLow: 0, refHigh: 20000, method: '民政与妇联/残联到账单', notes: ['未申报', '街道受理调查中', '区级公示中', '民政大病救助到账8500元', '叠加妇联/残联补贴共10500元'] },
        AID_PENDING_DAYS: { vals: [0, 15, 38, 0, 0], refLow: 0, refHigh: 45, method: '救助在审等待天数', notes: ['0天', '民政初审15天', '入户核对与公示第38天', '到账清零', '补贴办结清零'] },
        OVERALL_REIMB_RATIO_PCT: { vals: [48.2, 52.4, 75.2, 81.9, 84.6], refLow: 70, refHigh: 90, method: '综合减负率核算', notes: ['初期仅居民医保48.2%', '52.4%', '商保赔付后跃升至75.2%', '赠药+民政救助达81.9%', '达84.6%'] },
        OUT_OF_CATALOG_RATIO_PCT: { vals: [34.0, 29.5, 19.2, 14.5, 12.8], refLow: 0, refHigh: 15, method: '目录外自费占比' },
        MONTHLY_NET_OOP_CNY: { vals: [9600, 8400, 3200, 2600, 2200], refLow: 0, refHigh: 3000, method: '月净医疗现金支出' },
        OOP_TO_INCOME_PCT: { vals: [78.5, 68.8, 26.2, 21.3, 18.0], refLow: 0, refHigh: 20, method: '家庭月收入1.22万核计' },
        FINANCIAL_TOXICITY_GRADE: { vals: [3, 2, 1, 1, 1], refLow: 0, refHigh: 1, method: '家庭经济毒性离散分级', notes: ['3级 重度经济毒性(78.5%)', '2级 中度承压(68.8%)', '1级 商保回款降至轻度', '1级 轻度承压', '1级 稳定可控(18.0%)'] },
        MONTHLY_NON_MED_COST_CNY: { vals: [1200, 1100, 950, 900, 850], refLow: 0, refHigh: 1500, method: '市内地铁打车与营养餐费' },
        CAREGIVER_LEAVE_DAYS: { vals: [4, 3, 2, 2, 1], refLow: 0, refHigh: 2, method: '家属陪诊请假天数' }
      }),
      claimReimbLogs: [
        { loggedOn: '2026-08-18', policyName: '个人商业百万医疗险（含院外肿瘤特药责任）', deductiblePct: 100.0, docReadyPct: 100.0, reimbursementAuditStage: 3, claimedCny: 24500, checklistNote: '院外 DTP 外配处方、药房机打发票、HER2 3+ 免疫组化报告与医保结算单 6 件套齐全', supplementNote: '首笔住院+院外特药理赔 24,500 元结案到账，后续周期开通特药药房直付授权', org: '商业健康险理赔部' }
      ],
      papCycleLogs: [
        { loggedOn: '2026-10-18', papProgramName: '北京白求恩公益基金会 ADC 创新药援助（买 3 赠 3）', selfPayBoxes: 3, freeDrugDaysLeft: 84, papCycleStatusGrade: 2, invoiceBoxNote: '前 3 盒自费发票与冷链温度记录单核验无误', evalFormNote: '援助批复通知单已下发，预约成都高新合作药房冷链领药', org: '北京白求恩公益基金会' },
        { loggedOn: '2026-11-20', papProgramName: '北京白求恩公益基金会 ADC 创新药援助（买 3 赠 3）', selfPayBoxes: 3, freeDrugDaysLeft: 52, papCycleStatusGrade: 3, invoiceBoxNote: '已顺利领取第 2 支免费赠药，余药可用 52 天', evalFormNote: '明年 1 月中旬前复查乳腺超声与心超用于下一轮评估', org: '成都指定冷链领药房' }
      ],
      publicAidLogs: [
        { assessedOn: '2026-10-18', aidChannelText: '民政部门因病致贫重病患者医疗救助（二次托底）', approvedCny: 8500, pendingDays: 0, deadlineRuleNote: '基本医保+城乡居民大病保险结算后，凭家庭经济状况核对表向街道申报', windowStatusNote: '历经 38 天入户核查与社区公示通过，医疗救助金 8,500 元发放到账', org: '成都市区民政局 / 街道便民中心' },
        { assessedOn: '2026-11-20', aidChannelText: '妇联低收入妇女两癌关爱 + 残联术后肢体康复辅具补贴', approvedCny: 10500, pendingDays: 0, deadlineRuleNote: '年度专项关爱申报窗口', windowStatusNote: '补充获批关爱与康复辅具补贴 2,000 元（年度公共救助累计到账 10,500 元）', org: '街道妇联与残联专干窗口' }
      ],
      oopLogisticsLogs: [
        { loggedOn: '2026-06-18', annualTotalCny: 54000, annualOopCny: 28000, capUsagePct: 21.0, monthlyNetOopCny: 9600, oopToIncomePct: 78.5, financialToxicityGrade: 3, monthlyNonMedCny: 1200, caregiverLeaveDays: 4, reliefPlanNote: '初治期高值药垫资占家庭月收入 78.5%（3 级重度经济毒性），立即同步启动商业特药理赔、白求恩买3赠3建档与街道民政大病救助排查' },
        { loggedOn: '2026-11-20', annualTotalCny: 184500, annualOopCny: 28400, capUsagePct: 69.4, monthlyNetOopCny: 2200, oopToIncomePct: 18.0, financialToxicityGrade: 1, monthlyNonMedCny: 850, caregiverLeaveDays: 1, reliefPlanNote: '商保直付+PAP免费赠药期+民政救助三线到位，近三月个人净现金自付几乎零新增，经济毒性稳定在 1 级' }
      ],
      meds: [
        { name: '抗 HER2 新型 ADC 注射用冻干粉针（PAP 买 3 赠 3 + 商保特药）', schedule: '每 21 天 1 次静脉滴注 · 当前处于买 3 赠 3 免费赠药期（余 52 天）', since: '2026-06-20', note: '冷链取药须携带保温箱与冰排签收单' },
        { name: '曲妥珠单抗皮下/静脉制剂（国家医保双通道目录）', schedule: '每 21 天 1 次 · 成都居民门特双通道统筹报销 65%', since: '2026-06-18', note: '门特有效期剩 35 天，12 月上旬完成门特续批避免影响下周期结算' }
      ],
      visitPrep: [
        { kind: 'checklist', content: '门特剩余 35 天续批清单：携带身份证、社保卡、术后病理免疫组化复印件、近 3 个月门诊病历与主诊医师签字《成都市门特续批申请表》交医院医保站', sourceRef: '门特到期前35天续批', selectedForExport: true, addedOn: '2026-11-21' },
        { kind: 'question', content: '明年商业百万医疗险续保时，当前正在使用的院外特药直付授权是否需要重新提交年度治疗方案审核？', sourceRef: '商保续保特药直付衔接', selectedForExport: true, addedOn: '2026-11-23' }
      ],
      feelings: [
        { kind: 'claim_anxiety', notedOn: '2026-06-22', topic: '第一次拿到一万多元单支自费药账单时差点想放弃强化方案', body: '刚出院看到自费药价格时眼泪止不住，怕拖垮家里孩子上学。幸好医务社工和家属一起把百万医疗险特药条款、白求恩买三赠三和街道民政救助一条条跑通了，撑过了最难的前两个月。', author: '患者', private: true }
      ],
      reports: [
        { reportKey: 'DOC-B-01', title: '商业百万医疗险住院及院外恶性肿瘤特药理赔结案单', kind: '商保理赔结案书', reportedOn: '2026-08-18', sourceState: '原件已登记', keyFinding: '跨过 10,000 元免赔额后足额赔付合规院外特药与住院自付费用，并开通后续周期药房直付' },
        { reportKey: 'DOC-B-02', title: '北京白求恩公益基金会患者援助项目（买 3 赠 3）受助批复通知', kind: '慈善赠药批复单', reportedOn: '2026-10-18', sourceState: '原件已登记', keyFinding: '3 盒自费发票与医学评估核验通过，核准发放 3 周期免费援助药品（可用 84 天）' },
        { reportKey: 'DOC-B-03', title: '区民政局因病致贫重病患者医疗救助审批拨付回执', kind: '民政大病救助单', reportedOn: '2026-10-18', sourceState: '原件已登记', keyFinding: '核定发放年度二次大病医疗救助金 8,500.00 元已入账' }
      ],
      docs: [
        { name: '2026-08-18_百万医疗险院外特药理赔结案通知单.pdf', docType: '理赔结案凭证', docDate: '2026-08-18', state: '已核对' },
        { name: '2026-10-18_白求恩基金会买3赠3受助批复单与冷链领药卡.pdf', docType: 'PAP援助凭证', docDate: '2026-10-18', state: '已核对' },
        { name: '2026-10-18_街道民政因病致贫重病医疗救助拨款回执.pdf', docType: '公共救助凭证', docDate: '2026-10-18', state: '已核对' }
      ],
      hospitals: [
        { name: '成都市三甲肿瘤专科医院', dept: '乳腺内科 / 驻院医保服务站', contact: '门特一类续批与双通道责任医师门诊' },
        { name: '所在街道便民服务中心', dept: '民政社会救助窗口 / 残联与妇联专干', contact: '因病致贫重病救助与年度两癌关爱申报' }
      ],
      savedTrials: [
        { nctId: 'PAP-BCF-2026-06', recordId: 'PAP:PAP-BCF-2026-06', tierLabel: '字段都对得上', matchedCount: 4, checkedCount: 4, unknownCount: 1, statusNote: '政策/项目状态，未核实' },
        { nctId: 'AID-MCA-2026-04', recordId: 'AID:AID-MCA-2026-04', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '政策/项目状态，未核实' }
      ]
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
