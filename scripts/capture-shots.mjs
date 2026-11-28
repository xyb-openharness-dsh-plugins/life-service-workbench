#!/usr/bin/env node
/**
 * capture-shots.mjs — 生成小生服宝 LifePal 高清真实渲染截图墙
 * 输出目录：docs/shots/*.png（供视觉肉眼验收与审计复核）
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 0)
const OUT_DIR = join(ROOT, 'docs', 'shots')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

const server = createServer(async (req, rsp) => {
  const path = decodeURIComponent((req.url || '/').split('?')[0])
  if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
  const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
  try {
    const b = await readFile(file)
    rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(b)
  } catch { rsp.writeHead(404).end() }
})

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

let puppeteer
try {
  puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
} catch {
  puppeteer = createRequire(import.meta.url)('puppeteer-core')
}

await new Promise((r) => server.listen(PORT, '127.0.0.1', r))
const actualPort = server.address().port
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
const consoleErrors = []
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
page.on('pageerror', (err) => consoleErrors.push(String(err)))
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 })
const base = `http://127.0.0.1:${actualPort}/prototypes/v0.1/index.html`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(OUT_DIR, { recursive: true })
const shot = async (name) => {
  await page.screenshot({ path: join(OUT_DIR, name) })
  console.log('saved docs/shots/' + name)
}

try {
  await page.goto(base, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.brand-name')
  await sleep(300)

  // 01: 看板总览（刘志强 · 58 岁徐州职工医保跨省赴沪 · 门特续批+双通道+惠民保+PAP买2赠2）
  await shot('01-dashboard-overview.png')

  // 02: 9 组保障指标 3D 翻转卡（何静姝 · 46 岁成都居民医保 · 百万医疗险+PAP买3赠3+民政救助）
  await page.evaluate(() => {
    window.LIFE_SERVICE_APP.state.profileId = 'profile-b'
    window.LIFE_SERVICE_APP.state.page = 'metrics'
    window.LIFE_SERVICE_APP.state.sub.metrics = 'cards'
    window.LIFE_SERVICE_APP.render()
    document.querySelector('.flip-card')?.click()
  })
  await sleep(750)
  await shot('02-metrics-cards-flip.png')

  // 03: 多指标一图秀（5 刻度 + 3 泳道 + 离散散点 + 无重叠右侧标签 padR=168）
  await page.evaluate(() => {
    window.LIFE_SERVICE_APP.state.profileId = 'profile-a'
    window.LIFE_SERVICE_APP.state.sel = ['MENTE_DAYS_LEFT', 'ANNUAL_OOP_CNY', 'REIMBURSEMENT_AUDIT_STAGE', 'PAP_CYCLE_STATUS_GRADE']
    window.LIFE_SERVICE_APP.state.page = 'timeline'
    window.LIFE_SERVICE_APP.state.sub.timeline = 'chart'
    window.LIFE_SERVICE_APP.render()
    document.querySelector('.chart-wrap')?.scrollIntoView({ block: 'center' })
  })
  await sleep(300)
  await shot('03-timeline-chart.png')

  // 04: 保障办理历程与新增事项弹窗
  await page.evaluate(() => {
    window.LIFE_SERVICE_APP.state.page = 'treatment'
    window.LIFE_SERVICE_APP.state.sub.treatment = 'regimen_plan'
    window.LIFE_SERVICE_APP.render()
    document.querySelector('[data-action="add-treatment"]')?.click()
  })
  await sleep(250)
  await shot('04-treatment-dialog.png')
  await page.evaluate(() => document.getElementById('dialog-cancel')?.click())

  // 05: 保障政策与慈善援助项目粗筛对照
  await page.evaluate(() => {
    window.LIFE_SERVICE_APP.state.page = 'trials'
    window.LIFE_SERVICE_APP.state.sub.trials = 'match'
    window.LIFE_SERVICE_APP.render()
  })
  await sleep(250)
  await shot('05-trials-match.png')

  if (consoleErrors.length) {
    console.error('Console errors detected:', consoleErrors)
    process.exitCode = 1
  } else {
    console.log('✓ 0 console/page errors')
  }
} finally {
  await browser.close()
  server.close()
}
