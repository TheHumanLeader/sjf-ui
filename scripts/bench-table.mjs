// Run at the repo root with Playwright available locally or on NODE_PATH.
// node scripts/bench-table.mjs > table-benchmark.local
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { cpus } from 'node:os'
import { build } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')
const variants = ['native', 'directive', 'component']
// Alternate short runs to limit bias from changes in machine load.
const steps = 48
const orders = [[0,1,2], [2,1,0], [1,2,0], [0,2,1], [2,0,1], [1,0,2]]
const rounds = orders.length

// Compile three production copies in memory. Only change how the viewport is decorated.
async function bundle(mode) {
  let found = false
  const result = await build({
    configFile: 'vite.docs.config.ts', base: '/', logLevel: 'error',
    build: { write: false },
    plugins: [{
      name: 'bench-scrollbar', enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/src/components/Table/index.vue')) return
        assert.ok(code.includes('<TableScrollbar />') && code.includes('const TableScrollbar = new SJFScrollbar()'))
        found = true
        if (mode === 'component') return
        const source = code.replace('<TableScrollbar />', '')
          .replace("import { SJFScrollbar } from '../Scrollbar/factory'", mode === 'directive'
            ? "import { vSjfScrollbar } from '../../directives/scrollbar'" : '')
          .replace('const TableScrollbar = new SJFScrollbar()', '')
        return mode === 'directive' ? source.replace('ref="viewport"', 'ref="viewport" v-sjf-scrollbar') : source
      },
    }],
  })
  assert.ok(found)
  return new Map(result.output.map(item => ['/' + item.fileName, item.code ?? item.source]))
}

async function open(browser, mode, files) {
  const page = await browser.newPage({ viewport: {width: 1500, height: 940} })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const file = url.pathname === '/' ? '/index.html' : url.pathname
    const body = files.get(file)
    const contentType = {html:'text/html', js:'text/javascript', css:'text/css', woff2:'font/woff2'}[file.split('.').pop()]
    return body ? route.fulfill({body: typeof body === 'string' ? body : Buffer.from(body), contentType})
      : route.fulfill({status:404})
  })
  await page.goto('http://localhost/#/components/table')
  await page.waitForSelector('.workspace-grid .order-code')
  await page.evaluate(async () => {
    await document.fonts.ready
    document.querySelector('.workspace-grid').scrollIntoView({block: 'center'})
  })
  const session = await page.context().newCDPSession(page)
  await session.send('Performance.enable')
  async function metrics() {
    const { metrics } = await session.send('Performance.getMetrics')
    return Object.fromEntries(metrics.map(({name,value}) => [name,value]))
  }
  return {page, mode, metrics, errors}
}

// Switch back to the keyed ten-million-row table. Measure DOM + forced layout separately
// from first populated row (the fixture simulates 90ms server latency per block).
async function mount({page, mode}, count) {
  const times = await page.evaluate(async count => {
    const frame = () => new Promise(requestAnimationFrame)
    const root = document.querySelector('.workspace-grid')
    const buttons = root.querySelectorAll('.mode-switch .sjf-item')
    const viewport = () => root.querySelector('.sjf-table-viewport')
    const samples = []
    for (let i = 0; i < count; i++) {
      buttons[2].click()
      await frame()
      await frame()
      const old = viewport()
      const start = performance.now()
      buttons[0].click()
      await Promise.resolve()
      if (viewport() === old) throw Error('Table did not remount')
      const host = viewport()
      const width = host.clientWidth, height = host.clientHeight
      const layout = performance.now() - start
      while (!host.querySelector('.order-code')?.textContent.includes('SO-00000001')) {
        if (performance.now() - start > 3000) throw Error('No first row')
        await frame()
      }
      samples.push({layout, populated: performance.now() - start, width, height,
        tracks: root.querySelectorAll('.sjf-scrollbar').length})
    }
    return samples
  }, count)
  for (const t of times) assert.equal(t.tracks, mode === 'native' ? 0 : 1)
  await page.waitForTimeout(280)
  return times
}

async function run({page,metrics,errors}, axis, frames) {
  const before = await metrics()
  const result = await page.evaluate(async ({axis, frames}) => {
    const el = document.querySelector('.workspace-grid .sjf-table-viewport')
    const frame = () => new Promise(requestAnimationFrame)
    const intervals = []
    let last = await frame()
    for (let i = 0; i < frames; i++) {
      if (axis === 'y') {
        // Table maps wheel input in logical pixels to a compressed native scroll range.
        const wheel = new WheelEvent('wheel', {deltaY: 96, bubbles: true, cancelable: true})
        if (el.dispatchEvent(wheel)) throw Error('Logical wheel handler inactive')
      } else if (axis === 'x') el.scrollLeft += 64
      const now = await frame()
      intervals.push(now - last)
      last = now
    }
    return {intervals, left: el.scrollLeft, top: el.scrollTop,
      rows: el.querySelectorAll('.grid-line').length, cells: el.querySelectorAll('[data-field]').length}
  }, {axis,frames})
  const after = await metrics()
  if (axis === 'x') assert.equal(result.left, frames * 64)
  if (axis === 'y') assert.ok(result.top > 0)
  assert.deepEqual(errors, [])
  const delta = name => (after[name] - before[name]) * 1000 / frames
  return {...result, taskMs: delta('TaskDuration'), styleMs: delta('RecalcStyleDuration'), layoutMs: delta('LayoutDuration'), scriptMs: delta('ScriptDuration')}
}

const percentile = (array, p) => [...array].sort((a,b) => a-b)[Math.ceil(array.length * p) - 1]
const median = array => percentile(array, 0.5)
const fps = intervals => 1000 * intervals.length / intervals.reduce((a,b) => a+b)
function summarize(samples, mode) {
  const selected = samples.filter(s => s.mode === mode)
  const mounts = selected.flatMap(s => s.mount)
  const summary = {mode, layout:median(mounts.map(s=>s.layout)), populated:median(mounts.map(s=>s.populated))}
  for (const axis of ['y','x']) {
    const runs = selected.map(s => s[axis])
    const all = runs.flatMap(s => s.intervals)
    summary[axis] = {fps:fps(all), medianFps:median(runs.map(s=>fps(s.intervals))), p95:percentile(all,0.95),
      over25:all.filter(ms=>ms>25).length, over50:all.filter(ms=>ms>50).length,
      task:median(runs.map(s=>s.taskMs)), style:median(runs.map(s=>s.styleMs)), layout:median(runs.map(s=>s.layoutMs)), script:median(runs.map(s=>s.scriptMs))}
  }
  return summary
}

const bundles = []
for (const mode of variants) bundles.push(await bundle(mode))
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge', headless:true,
  ignoreDefaultArgs:['--hide-scrollbars']})
try {
  const pages = []
  for (const [i,name] of variants.entries()) pages.push(await open(browser,name,bundles[i]))
  const samples = []
  for (let round = -1; round < rounds; round++) {
    for (let i = 0; i < pages.length; i++) {
      const target = pages[orders[Math.max(0, round)][i]]
      await target.page.bringToFront()
      const mountTimes = await mount(target, round < 0 ? 1 : 2)
      const idle = await run(target, 'idle', 18)
      const y = await run(target, 'y', round < 0 ? 40 : steps)
      await target.page.waitForTimeout(220)
      const x = await run(target, 'x', round < 0 ? 40 : steps)
      if (round >= 0) samples.push({round,mode:target.mode,mount:mountTimes,idle,y,x})
      console.error(round, target.mode, 'idle/y/x', ...[idle,y,x].map(r=>fps(r.intervals).toFixed(1)), 'fps')
    }
  }
  const summary = variants.map(mode=>summarize(samples,mode))
  console.log(JSON.stringify({cpu:cpus()[0].model, browser:browser.version(), rounds, steps, summary, samples},null,2))
} finally {
  await browser.close()
}
