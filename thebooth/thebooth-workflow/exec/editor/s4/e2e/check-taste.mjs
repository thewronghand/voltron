// s4 실제 앱 확인 — 사용: PW_CORE=... BOOTH_HOME=<setup.mjs HOME> OUT=<결과 폴더> RENDERER_ROOT=<빌드 사본> RENDERER_PORT=<고정 포트> SONG=<곡 제목> node check-taste.mjs
// 다시 만들기 Modal → 맛보기 칸 → 분리 모델 3개 체크 → 맛보기(모델별 걸린 시간·사이드카 RSS 최고) → 재생기 전환(위치 유지·출력 RMS) → 편집기 믹서 정지 → 다시 열어 재사용
import { launch } from '../../s3b/e2e/launch.mjs'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
const OUT = process.env.OUT; mkdirSync(OUT, { recursive: true })
const SONG = process.env.SONG ?? 'test-long'
const { app, page, close } = await launch({ home: process.env.BOOTH_HOME })
page.setDefaultTimeout(60_000)
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
const results = {}
await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
await page.addInitScript(() => {
  const original = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) { (window.__taps ??= []).push(this) }
    return original.call(this, target, ...rest)
  }
})
await page.reload(); await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
async function rms(seconds) {
  return page.evaluate(async (seconds) => {
    const taps = (window.__taps ?? []).filter((n) => n.context.state !== 'closed' && !(n instanceof ScriptProcessorNode) && !n.__probe)
    const master = taps.at(-1); if (!master) return null; const ctx = master.context
    const sp = ctx.createScriptProcessor(2048, 2, 1); sp.__probe = true; let sum = 0; let n = 0
    sp.onaudioprocess = (e) => { const d = e.inputBuffer.getChannelData(0); for (const x of d) { sum += x * x; n++ } e.outputBuffer.getChannelData(0).fill(0) }
    master.connect(sp); sp.connect(ctx.destination)
    await new Promise((r) => setTimeout(r, seconds * 1000))
    master.disconnect(sp); sp.disconnect()
    return Math.round(Math.sqrt(sum / Math.max(1, n)) * 1000) / 1000
  }, seconds)
}
// 사이드카(Python) RSS — 이 실행의 HOME을 쓰는 thebooth serve 프로세스
function sidecarRss() {
  const text = execFileSync('ps', ['-axo', 'pid=,rss=,command='], { encoding: 'utf8' })
  const rows = text.split('\n').filter((l) => /thebooth serve/.test(l) && !/ps -axo/.test(l))
  return rows.map((l) => { const [pid, rss] = l.trim().split(/\s+/); return { pid: Number(pid), mb: Math.round(Number(rss) / 1024) } })
}
const position = () => page.getByLabel('맛보기 재생 위치').innerText()
const toSec = (s) => { const [m, rest] = s.split('/')[0].trim().split(':'); return Number(m) * 60 + Number(rest) }
try {
  await page.locator('tbody tr').filter({ hasText: SONG }).locator('td').nth(2).click()
  await page.getByRole('button', { name: '← 목록' }).waitFor()
  await page.getByRole('button', { name: 'MR 뮤트' }).and(page.locator(':enabled')).waitFor({ timeout: 120000 })
  // 편집기에서 1:00으로 옮긴 뒤 믹서 재생 중에 다시 만들기를 연다
  const bar = page.getByRole('slider', { name: '재생 위치' }); await bar.focus()
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight')
  await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(800)
  await page.getByRole('button', { name: '다시 만들기' }).click()
  const modal = page.getByRole('dialog').last()
  await modal.getByText('맛보기 · 구간을 분리해 들어 보기').click()
  await page.waitForTimeout(800)
  results.startDefault = await modal.getByLabel('맛보기 시작 위치').inputValue(); log('시작 위치 기본값', results.startDefault)
  if (process.env.START) { const input = modal.getByLabel('맛보기 시작 위치'); await input.fill(process.env.START); await input.press('Enter'); await page.waitForTimeout(500); results.startUsed = await input.inputValue() }
  const models = ['htdemucs', 'melband-roformer', 'melband-roformer-karaoke']
  results.defaultChecked = {}
  for (const id of models) results.defaultChecked[id] = await modal.getByLabel(`${id} 맛보기`, { exact: true }).isChecked()
  log('기본 체크', results.defaultChecked)
  for (const id of models) { const box = modal.getByLabel(`${id} 맛보기`, { exact: true }); if (!(await box.isChecked())) await box.locator('xpath=ancestor::label[1]').click() }
  await shot('t1-panel')
  const before = sidecarRss(); results.rssBefore = before
  const t0 = Date.now(); const done = {}; let peak = 0
  await modal.getByRole('button', { name: '맛보기', exact: true }).click()
  const mixerPlayingAfterTaste = await page.getByRole('button', { name: '⏸ 일시 정지' }).count(); results.mixerStoppedByTaste = mixerPlayingAfterTaste === 0
  while (Object.keys(done).length < models.length && Date.now() - t0 < 20 * 60_000) {
    for (const id of models) {
      if (done[id]) continue
      const status = await modal.getByLabel(`${id} 맛보기 상태`).innerText().catch(() => '')
      if (status === '완료' || status === '실패' || status === '취소됨') { done[id] = { status, at: Math.round((Date.now() - t0) / 100) / 10 }; log(id, status, done[id].at, '초') }
    }
    for (const p of sidecarRss()) peak = Math.max(peak, p.mb)
    await page.waitForTimeout(500)
  }
  results.done = done; results.rssPeak = peak; results.rssAfter = sidecarRss(); log('사이드카 RSS 최고', peak, 'MB, 뒤', results.rssAfter)
  await shot('t2-done')
  // 재생기: 모델·MR/보컬/원곡 전환 위치 유지
  const player = modal.getByLabel('맛보기 재생기')
  await player.getByLabel('맛보기 재생', { exact: true }).click(); await page.waitForTimeout(2500)
  const seq = []
  const sample = async (label) => { const p1 = toSec(await position()); const r = await rms(0.5); const p2 = toSec(await position()); seq.push({ label, p1, p2, rms: r }); log(label, p1, '→', p2, 'RMS', r) }
  await sample('처음 결과 MR')
  const checkedNames = () => player.getByRole('radio').evaluateAll((els) => els.filter((e) => e.checked).map((e) => e.closest('label')?.textContent?.trim()))
  const radios = player.getByRole('radio')
  const names = await radios.evaluateAll((els) => els.map((e) => e.closest('label')?.textContent?.trim() ?? e.getAttribute('value')))
  results.radios = names; log('라디오', names)
  for (const name of ['melband-roformer', 'melband-roformer-karaoke', 'htdemucs']) {
    const r = player.getByRole('radio', { name, exact: true }); if (await r.count()) { const p0 = toSec(await position()); await r.click({ force: true }); await page.waitForTimeout(700); seq.push({ switchTo: name, before: p0, checked: await checkedNames() }); await sample(`모델 ${name} MR`) }
  }
  for (const name of ['보컬', '원곡', 'MR']) { const p0 = toSec(await position()); await player.getByRole('radio', { name, exact: true }).click({ force: true }); await page.waitForTimeout(700); seq.push({ switchTo: name, before: p0, checked: await checkedNames() }); await sample(`듣기 ${name}`) }
  results.player = seq
  // 반복: 20초 끝 넘어서도 재생 중인지
  if (process.env.LOOP === '1') { await player.getByLabel('맛보기 반복').click(); await page.waitForTimeout(300); results.loopRms = await rms(0.5) }
  await page.waitForTimeout(16000); results.loopPos = await position(); results.stillPlaying = await player.getByLabel('맛보기 멈춤').count(); log('16초 뒤 위치', results.loopPos, '재생 중', results.stillPlaying)
  await player.getByLabel('맛보기 멈춤').click().catch(() => {})
  await shot('t3-player')
  // 닫고 다시 열면 재사용(작업 없이 완료)
  await modal.getByRole('button', { name: /닫기/ }).first().click(); await page.waitForTimeout(500)
  results.contextsAfterClose = await page.evaluate(() => (window.__taps ?? []).map((n) => n.context.state).filter((s) => s !== 'closed').length)
  await page.getByRole('button', { name: '다시 만들기' }).click()
  const modal2 = page.getByRole('dialog').last()
  await modal2.getByText('맛보기 · 구간을 분리해 들어 보기').click(); await page.waitForTimeout(1200)
  results.reopenStart = await modal2.getByLabel('맛보기 시작 위치').inputValue()
  results.reopenRadios = await modal2.getByLabel('맛보기 재생기').getByRole('radio').evaluateAll((els) => els.map((e) => e.closest('label')?.textContent?.trim()))
  log('다시 열기', results.reopenStart, results.reopenRadios); await shot('t4-reopen')
} finally {
  writeFileSync(`${OUT}/taste.json`, JSON.stringify(results, null, 2))
  await close()
}
