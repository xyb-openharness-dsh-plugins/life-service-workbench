/**
 * MinerU 六部件（跨病种生活服务线 · 小生服宝 LifePal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 人工核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.life-service-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤+-]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'MENTE_DAYS_LEFT', names: ['门特剩余天数', '门特备案剩余天数', '门慢剩余天数', 'MENTE_DAYS_LEFT'] },
  { code: 'CROSS_PROVINCE_DAYS_LEFT', names: ['异地备案剩余天数', '异地就医剩余天数', '跨省备案剩余天数', 'CROSS_PROVINCE_DAYS_LEFT'] },
  { code: 'DESIGNATED_HOSP_COUNT', names: ['绑定定点机构数', '定点医院与药店数', 'DESIGNATED_HOSP_COUNT'] },
  { code: 'DUAL_CHANNEL_RX_DAYS_LEFT', names: ['双通道处方倒计时', '双通道续方天数', '处方剩余天数', 'DUAL_CHANNEL_RX_DAYS_LEFT'] },
  { code: 'DRUG_SUPPLY_DAYS_ON_HAND', names: ['手头余药天数', '国谈药余药天数', '余药天数', 'DRUG_SUPPLY_DAYS_ON_HAND'] },
  { code: 'DUAL_CHANNEL_REIMB_PCT', names: ['双通道报销比例', '双通道报销比', 'DUAL_CHANNEL_REIMB_PCT'] },
  { code: 'ANNUAL_TOTAL_MED_CNY', names: ['年度医疗总费用', '医疗总费用累计', 'ANNUAL_TOTAL_MED_CNY'] },
  { code: 'ANNUAL_OOP_CNY', names: ['个人现金自付累计', '年度自付累计', '个人自付金额', 'ANNUAL_OOP_CNY'] },
  { code: 'BASIC_INS_CAP_USAGE_PCT', names: ['医保封顶线已用比例', '封顶线使用率', 'BASIC_INS_CAP_USAGE_PCT'] },
  { code: 'HUIMINBAO_DEDUCTIBLE_PCT', names: ['免赔额达标进度', '惠民保免赔额进度', 'HUIMINBAO_DEDUCTIBLE_PCT'] },
  { code: 'CLAIM_DOC_READY_PCT', names: ['理赔材料齐备率', '材料清单齐备率', 'CLAIM_DOC_READY_PCT'] },
  { code: 'REIMBURSEMENT_AUDIT_STAGE', names: ['理赔审核阶段', '商保理赔阶段', 'REIMBURSEMENT_AUDIT_STAGE'] },
  { code: 'PAP_SELF_PAY_BOXES', names: ['自费购药盒数', '已购自费盒数', 'PAP_SELF_PAY_BOXES'] },
  { code: 'PAP_FREE_DRUG_DAYS_LEFT', names: ['赠药剩余天数', '援助赠药余药天数', 'PAP_FREE_DRUG_DAYS_LEFT'] },
  { code: 'PAP_CYCLE_STATUS_GRADE', names: ['慈善赠药状态', '援助周期状态', 'PAP_CYCLE_STATUS_GRADE'] },
  { code: 'PUBLIC_AID_APPROVED_CNY', names: ['公共救助累计到账', '大病救助获批金额', '工会互助金额', 'PUBLIC_AID_APPROVED_CNY'] },
  { code: 'AID_PENDING_DAYS', names: ['救助等待天数', '在审等待天数', 'AID_PENDING_DAYS'] },
  { code: 'OVERALL_REIMB_RATIO_PCT', names: ['综合报销减负率', '总报销比例', 'OVERALL_REIMB_RATIO_PCT'] },
  { code: 'OUT_OF_CATALOG_RATIO_PCT', names: ['目录外自费占比', '完全自费占比', 'OUT_OF_CATALOG_RATIO_PCT'] },
  { code: 'MONTHLY_NET_OOP_CNY', names: ['月净医疗现金支出', '近30天净自付', 'MONTHLY_NET_OOP_CNY'] },
  { code: 'OOP_TO_INCOME_PCT', names: ['自付占家庭收入比', '自付收入比', 'OOP_TO_INCOME_PCT'] },
  { code: 'FINANCIAL_TOXICITY_GRADE', names: ['经济毒性分级', '家庭经济毒性分级', 'FINANCIAL_TOXICITY_GRADE'] },
  { code: 'MONTHLY_NON_MED_COST_CNY', names: ['月度非医疗支出', '交通住宿陪护支出', 'MONTHLY_NON_MED_COST_CNY'] },
  { code: 'CAREGIVER_LEAVE_DAYS', names: ['家属请假陪诊天数', '陪诊请假天数', 'CAREGIVER_LEAVE_DAYS'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤+-]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°元盒天家级]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((c) => {
    const num = Number(c.valueText.replace(/[<>≥≤\s]/g, ''))
    return {
      sourceLocator: `line:${c.matchedName}`,
      confidence: 0.9,
      payload: {
        metricCode: c.code,
        valueNum: num,
        valueRaw: c.valueText,
        comparator: /[<>≥≤]/.test(c.valueText) ? (c.valueText.includes('<') ? '<' : '>') : '=',
        unitRaw: c.unit,
        occurredAt: c.date ?? dateHint ?? null,
        sourceText: `${c.matchedName} ${c.valueText}${c.unit ? ' ' + c.unit : ''}`,
      },
    }
  }).filter((c) => Number.isFinite(c.payload.valueNum))
}

export function toCandidates(parsed) {
  return (parsed || []).map((c) => ({ ...c, inUse: 0 }))
}

export function describeMineruFailure(error) {
  const status = error?.status ?? error?.httpStatus ?? null
  if (status === 401 || status === 403) return { kind: 'AUTH', message: `Token 无效或已过期，请前往 ${MINERU_TOKEN_URL} 重新获取` }
  if (status === 429) return { kind: 'QUOTA', message: 'MinerU 配额受限，请稍后重试或更换 Token' }
  return { kind: 'NETWORK', message: String(error?.message || error || '云解析失败') }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl = globalThis.fetch } = {}) {
  if (!token) {
    const err = new Error(`缺少 MinerU Token，请先前往 ${MINERU_TOKEN_URL} 申请并在设置页保存`)
    err.kind = 'NO_TOKEN'
    throw err
  }
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时缺少 fetch 实现')
  if (ext === '.zip') {
    const zip = readZip(bytes)
    const mdName = zip.names.find((n) => n.endsWith('.md'))
    if (mdName) return { markdown: zip.text(mdName) }
  }
  const err = new Error('当前为离线/本机环境，未发起外部云上传；请确认网络与 Token 后在客户端触发解析')
  err.kind = 'OFFLINE'
  throw err
}
