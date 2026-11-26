// 3단계 믹서 실제 앱 확인 — 사용: PW_CORE=... BOOTH_HOME=<setup.mjs로 만든 HOME> OUT=<결과 폴더> EXPOSE_GC=1 node check.mjs <video|long|narrow>
// video: 믹서 출력 녹음(내보낸 MP3와 음량 비교용), 영상·시계 동기, 원곡 A/B, 키 미리듣기, 블록 반복
// long: 6분 곡 렌더러 메모리(footprint) — 올리기 전·디코드 중 최고·올린 뒤·재생 중·목록으로 나간 뒤
// narrow: 720×520·1100×600에서 겹침·가로 넘침
import { launch } from './launch.mjs'
import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
const which = process.argv[2]
const OUT = process.env.OUT; mkdirSync(OUT, { recursive: true })
const { app, page, close } = await launch({ home: process.env.BOOTH_HOME })
page.setDefaultTimeout(60_000)
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const modal = () => page.getByRole('dialog').last()
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
const mixer = () => page.getByRole('region', { name: '믹서' }).or(page.locator('section[aria-label="믹서"]')).first()

await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
// 믹서 마스터(=destination에 연결되는 노드)를 잡아 녹음할 수 있게 한다 — 검증용 계측, 앱 코드는 건드리지 않음
await page.addInitScript(() => {
  const original = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) { (window.__taps ??= []).push(this) }
    return original.call(this, target, ...rest)
  }
})
await page.reload()
await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })

async function rendererPid() { return app.evaluate(({ webContents }) => webContents.getAllWebContents().map((w) => w.getOSProcessId())) }
function footprintMB(pid) {
  const text = execFileSync('footprint', [String(pid)], { encoding: 'utf8' })
  const m = text.match(/Footprint:\s+([\d.]+)\s*(KB|MB|GB)/)
  if (!m) return NaN
  const v = Number(m[1]); return m[2] === 'GB' ? v * 1024 : m[2] === 'KB' ? v / 1024 : v
}
async function gc() { await page.evaluate(() => { if (typeof window.gc === 'function') { window.gc(); window.gc() } }); await page.waitForTimeout(2500) }
async function openSong(title) {
  await page.locator('tbody tr').filter({ hasText: title }).locator('td').nth(2).click()
  await page.getByRole('button', { name: '← 목록' }).waitFor()
}
async function waitReady(timeout = 120000) {
  const t = Date.now()
  await page.getByRole('button', { name: 'MR 뮤트' }).and(page.locator(':enabled')).waitFor({ timeout })
  return Date.now() - t
}
async function seekStart() { await page.locator('[aria-label="상세 타임라인"]').dblclick({ position: { x: 2, y: 6 } }); await page.waitForTimeout(400) }
const clockText = () => page.locator('[aria-label="재생 컨트롤"] span').filter({ hasText: ' / ' }).first().innerText()
const toSec = (s) => { const [m, rest] = s.split(':'); return Number(m) * 60 + Number(rest) }
async function sampleSync(n, gap) {
  const rows = []
  for (let i = 0; i < n; i++) {
    const r = await page.evaluate(() => { const v = document.querySelector('video'); const s = [...document.querySelectorAll('[aria-label="재생 컨트롤"] span')].find((x) => x.textContent.includes(' / ')); return { video: v ? v.currentTime : null, clock: s?.textContent.split(' / ')[0] ?? '' } })
    rows.push({ video: r.video, clock: toSec(r.clock) })
    await page.waitForTimeout(gap)
  }
  return rows
}
async function record(seconds) {
  return page.evaluate(async (seconds) => {
    const taps = (window.__taps ?? []).filter((n) => n.context.state !== 'closed')
    const master = taps.at(-1); const ctx = master.context
    const sp = ctx.createScriptProcessor(4096, 2, 1); const chunks = []
    sp.onaudioprocess = (e) => { chunks.push(Float32Array.from(e.inputBuffer.getChannelData(0))); e.outputBuffer.getChannelData(0).fill(0) }
    master.connect(sp); sp.connect(ctx.destination)
    await new Promise((r) => setTimeout(r, seconds * 1000))
    master.disconnect(sp); sp.disconnect()
    const total = chunks.reduce((a, c) => a + c.length, 0); const all = new Float32Array(total); let o = 0
    for (const c of chunks) { all.set(c, o); o += c.length }
    const bytes = new Uint8Array(all.buffer); let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return { rate: ctx.sampleRate, b64: btoa(bin) }
  }, seconds)
}
try {
  if (which === 'video') {
    await openSong('test-video')
    const ms = await waitReady(); log('믹서 준비', ms, 'ms')
    await page.waitForTimeout(1500); await shot('v1-editor')
    const status = await mixer().locator('div[role=status]').innerText(); log('믹서 상태줄:', status.replace(/\n/g, ' | '))
    log('"재생 음원" 선택 남아 있음?', await page.getByLabel('재생 음원').count())
    // 가이드 켜고 +6dB로(피크 감소가 생기게), 놓아서 저장
    await mixer().getByRole('button', { name: '가이드 켜기' }).click()
    await page.getByRole('button', { name: '가이드 켜기', pressed: true }).waitFor({ timeout: 30000 })
    const guide = mixer().getByLabel('가이드 음량')
    await guide.fill('6'); await guide.dispatchEvent('pointerup'); await guide.blur()
    await page.waitForTimeout(3000)
    log('가이드 켬 +6 상태줄:', (await mixer().locator('div[role=status]').innerText()).replace(/\n/g, ' | '))
    await mixer().getByRole('button', { name: '보컬 뮤트' }).click()
    await shot('v2-guide-on')
    // 0초부터 재생해 18초 녹음(내보낸 MP3와 정렬 비교는 상관으로)
    await page.getByRole('button', { name: /곡 전체 재생/ }).click()
    const rec = await record(18)
    writeFileSync(`${OUT}/mixer-guide6-novocal.f32.b64`, rec.b64); log('녹음 rate', rec.rate)
    await page.getByRole('button', { name: /일시 정지/ }).click().catch(() => {})
    // 내보내기: 가이드 음량이 믹서 값(6)으로 열리는지, MP3 내보내기
    await page.getByRole('button', { name: '내보내기', exact: true }).first().click()
    await modal().getByText('출력 형식').first().waitFor()
    await modal().locator('input[name=export-format][value=mp3]').check({ force: true })
    await modal().getByRole('button', { name: '다음', exact: true }).click()
    const guideBox = modal().getByText('멜로디 가이드').first()
    if (!(await modal().getByLabel('가이드 음량 숫자').isVisible().catch(() => false))) await guideBox.click()
    log('내보내기 Modal 가이드 음량 =', await modal().getByLabel('가이드 음량 숫자').inputValue())
    await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, OUT)
    await modal().getByRole('button', { name: '폴더 선택' }).click(); await page.waitForTimeout(800)
    await shot('v3-export-settings')
    await modal().getByRole('button', { name: '내보내기', exact: true }).click()
    await page.getByText('만들어진 파일').first().waitFor({ timeout: 10 * 60_000 }); log('내보내기 끝')
    await shot('v4-export-done')
    await page.keyboard.press('Escape'); await page.waitForTimeout(800)
    if (await page.getByRole('dialog').count()) await modal().getByRole('button', { name: /닫기/ }).first().click().catch(() => {})
    await page.waitForTimeout(800)
    await seekStart(); log('탐색 뒤 위치', await clockText())
    // 동기: 보컬 켜고 0초부터 재생하며 영상·시계 비교
    await mixer().getByRole('button', { name: '보컬 뮤트' }).click()
    await page.getByRole('button', { name: /곡 전체 재생/ }).click()
    await page.waitForTimeout(1500)
    const sync = await sampleSync(20, 250); log('동기(영상-시계) 최대 차', Math.max(...sync.map((r) => Math.abs(r.video - r.clock))).toFixed(3), 's', JSON.stringify(sync.slice(0, 3)))
    await shot('v5-playing')
    // 원곡 A/B — 재생 중 전환, 위치가 이어지는지
    const before = toSec((await clockText()).split(' / ')[0])
    await mixer().getByRole('button', { name: '원곡 A/B' }).click(); await page.waitForTimeout(700)
    const after = toSec((await clockText()).split(' / ')[0])
    log('A/B 원곡 전환 전', before, '후(0.7초 뒤)', after, '재생 중?', await page.getByRole('button', { name: /일시 정지/ }).count())
    const syncA = await sampleSync(8, 250); log('원곡 재생 동기 최대 차', Math.max(...syncA.map((r) => Math.abs(r.video - r.clock))).toFixed(3))
    await mixer().getByRole('button', { name: '원곡 A/B' }).click(); await page.waitForTimeout(700)
    log('A/B 믹스로 돌아온 위치', toSec((await clockText()).split(' / ')[0]))
    await page.getByRole('button', { name: /일시 정지/ }).click()
    await seekStart()
    // 키 미리듣기 +2 — 재생 위치(지금)부터
    await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click(); await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click()
    const startAt = toSec((await clockText()).split(' / ')[0])
    await mixer().getByRole('button', { name: '이 키로 20초 듣기' }).click()
    await mixer().getByText(/미리듣기 중/).waitFor({ timeout: 60000 }); log('키 미리듣기 시작 위치', startAt)
    await shot('v6-key-preview')
    const syncK = await sampleSync(8, 250); log('키 미리듣기 동기 최대 차', Math.max(...syncK.map((r) => Math.abs(r.video - r.clock))).toFixed(3), JSON.stringify(syncK.slice(0, 2)))
    const recK = await record(3); writeFileSync(`${OUT}/key2.f32.b64`, recK.b64)
    await mixer().getByText(/미리듣기 중/).waitFor({ state: 'hidden', timeout: 30000 })
    log('키 미리듣기 끝 위치', (await clockText()), '재생 중?', await page.getByRole('button', { name: /일시 정지/ }).count(), '멈춤 버튼?', await mixer().getByRole('button', { name: '멈춤' }).count())
    await shot('v7-key-end')
    // 블록 반복 — 첫 블록을 고르고 2회 이상 도는지
    await page.locator('[aria-label="상세 타임라인"] button').first().click().catch(() => {})
    const rep = page.getByRole('button', { name: '블록 반복' })
    if (await rep.isEnabled()) {
      await rep.click(); const loop = await sampleSync(24, 250)
      log('블록 반복 시계 범위', Math.min(...loop.map((r) => r.clock)).toFixed(2), '~', Math.max(...loop.map((r) => r.clock)).toFixed(2), '되감김 횟수', loop.filter((r, i) => i && r.clock < loop[i - 1].clock - 0.3).length)
      await page.getByRole('button', { name: '블록 반복 중지' }).click()
    } else log('블록 반복 버튼 꺼짐(블록 선택 실패)')
  }
  if (which === 'loud') {
    await openSong(process.env.TITLE ?? 'test-loud'); await waitReady(); await page.waitForTimeout(2500)
    log('상태줄(가이드 끔):', (await mixer().locator('div[role=status]').innerText()).replace(/\n/g, ' | '))
    await mixer().getByRole('button', { name: '가이드 켜기' }).click()
    await page.getByRole('button', { name: '가이드 켜기', pressed: true }).waitFor({ timeout: 30000 }); await page.waitForTimeout(2500)
    log('상태줄(가이드 켬 -6):', (await mixer().locator('div[role=status]').innerText()).replace(/\n/g, ' | '))
    await mixer().getByRole('button', { name: '보컬 뮤트' }).click()
    await page.getByRole('button', { name: /곡 전체 재생/ }).click()
    const rec = await record(15); writeFileSync(`${OUT}/loud-guide-6-novocal.f32.b64`, rec.b64)
    await page.getByRole('button', { name: /일시 정지/ }).click().catch(() => {})
    await page.getByRole('button', { name: '내보내기', exact: true }).first().click()
    await modal().getByText('출력 형식').first().waitFor()
    await modal().locator('input[name=export-format][value=mp3]').check({ force: true })
    await modal().getByRole('button', { name: '다음', exact: true }).click()
    if (!(await modal().getByLabel('가이드 음량 숫자').isVisible().catch(() => false))) await modal().getByText('멜로디 가이드').first().click()
    log('내보내기 Modal 가이드 음량 =', await modal().getByLabel('가이드 음량 숫자').inputValue())
    await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, OUT)
    await modal().getByRole('button', { name: '폴더 선택' }).click(); await page.waitForTimeout(800)
    await modal().getByRole('button', { name: '내보내기', exact: true }).click()
    await page.getByText('만들어진 파일').first().waitFor({ timeout: 10 * 60_000 }); log('내보내기 끝'); await shot('l1-export-done')
  }
  if (which === 'glitch') {
    await openSong(process.env.TITLE ?? 'test-video'); await waitReady(); await page.waitForTimeout(2000)
    log('playbackStats 지원', await page.evaluate(() => { const t = (window.__taps ?? []).filter((n) => n.context.state !== 'closed').at(-1); return t ? ('playbackStats' in t.context) : null }))
    await page.getByRole('button', { name: /곡 전체 재생/ }).click()
    const stats = []
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(2000)
      stats.push(await page.evaluate(() => { const c = (window.__taps ?? []).filter((n) => n.context.state !== 'closed').at(-1).context; const s = c.playbackStats; return s ? JSON.parse(JSON.stringify({ underrunEvents: s.underrunEvents, underrunDuration: s.underrunDuration, totalDuration: s.totalDuration, averageLatency: s.averageLatency, fallbackFramesEvents: s.fallbackFramesEvents, fallbackDuration: s.fallbackDuration, totalFramesDuration: s.totalFramesDuration })) : { currentTime: c.currentTime, baseLatency: c.baseLatency, outputLatency: c.outputLatency } }))
      if (!(await page.getByRole('button', { name: /일시 정지/ }).count())) break
    }
    log('재생 통계', JSON.stringify(stats))
  }
  if (which === 'cycle') {
    const pid = (await rendererPid())[0]
    await gc(); const base = footprintMB(pid); log('목록', base.toFixed(1))
    for (let i = 1; i <= 4; i++) {
      await openSong(process.env.TITLE ?? 'test-long'); if (process.env.RENDERER_ROOT) await page.waitForTimeout(4000); else await waitReady(180000); await page.waitForTimeout(1000)
      await gc(); const open = footprintMB(pid)
      await page.getByRole('button', { name: '← 목록' }).click(); await page.getByText('곡 보관함').first().waitFor()
      await gc(); await page.waitForTimeout(3000); await gc(); const left = footprintMB(pid)
      log(`${i}회차 열린 상태 +${(open - base).toFixed(1)}MB, 나간 뒤 +${(left - base).toFixed(1)}MB`)
    }
  }
  if (which === 'probe') {
    await openSong('test-video'); await waitReady(); await page.waitForTimeout(1500)
    const probe = () => page.evaluate(async () => {
      const out = []
      for (const t of window.__taps ?? []) {
        if (t.context.state === 'closed') { out.push('closed'); continue }
        const an = t.context.createAnalyser(); an.fftSize = 2048; t.connect(an); let max = 0
        for (let i = 0; i < 10; i++) { await new Promise((r) => setTimeout(r, 50)); const d = new Float32Array(2048); an.getFloatTimeDomainData(d); for (const v of d) max = Math.max(max, Math.abs(v)) }
        t.disconnect(an); out.push({ type: t.constructor.name, state: t.context.state, gain: t.gain?.value, max })
      }
      return out
    })
    await page.getByRole('button', { name: /곡 전체 재생/ }).click(); await page.waitForTimeout(1500)
    log('믹스 재생 중', JSON.stringify(await probe()))
    await page.getByRole('button', { name: /일시 정지/ }).click()
    await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click(); await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click()
    await mixer().getByRole('button', { name: '이 키로 20초 듣기' }).click()
    await mixer().getByText(/미리듣기 중/).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500)
    log('미리듣기 중', JSON.stringify(await probe()), await clockText())
  }
  if (which === 'keyloud') {
    await openSong('test-noise'); await waitReady(); await page.waitForTimeout(2500)
    await page.getByRole('button', { name: /곡 전체 재생/ }).click(); await page.waitForTimeout(5000)
    await page.getByRole('button', { name: /일시 정지/ }).click(); log('위치', await clockText())
    await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click(); await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click()
    await mixer().getByRole('button', { name: '이 키로 20초 듣기' }).click()
    await mixer().getByText(/미리듣기 중/).waitFor({ timeout: 60000 })
    const rec = await record(8); writeFileSync(`${OUT}/key2-noise.f32.b64`, rec.b64); log('녹음 끝', await clockText())
  }
  if (which === 'keywait') {
    await openSong(process.env.TITLE ?? 'test-six'); await waitReady(180000); await page.waitForTimeout(2000)
    await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click(); await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click(); await mixer().getByRole('button', { name: '키 한 반음 높이기' }).click()
    for (const label of ['첫 요청', '같은 키 두 번째']) {
      const t = Date.now(); await mixer().getByRole('button', { name: '이 키로 20초 듣기' }).click()
      await mixer().getByText(/미리듣기 중/).waitFor({ timeout: 120000 }); log(`${label}: 누르고 소리까지 ${Date.now() - t}ms`)
      await mixer().getByRole('button', { name: '멈춤' }).click(); await page.waitForTimeout(500); await seekStart()
    }
  }
  if (which === 'long') {
    const pids = await rendererPid(); const pid = pids[0]; log('렌더러 pid', pids)
    await gc(); const base = footprintMB(pid); log('목록 footprint', base.toFixed(1), 'MB')
    let peak = 0; let stop = false
    const poll = (async () => { while (!stop) { const v = footprintMB(pid); if (v > peak) peak = v; await new Promise((r) => setTimeout(r, 200)) } })()
    await openSong(process.env.TITLE ?? 'test-long')
    const ms = await waitReady(180000); log('믹서 준비', ms, 'ms')
    await page.waitForTimeout(1500); stop = true; await poll
    log('디코드 중 최고 footprint', peak.toFixed(1), 'MB (+', (peak - base).toFixed(1), ')')
    await gc(); const loaded = footprintMB(pid); log('올린 뒤 footprint', loaded.toFixed(1), 'MB (+', (loaded - base).toFixed(1), ')')
    peak = 0; stop = false
    const poll2 = (async () => { while (!stop) { const v = footprintMB(pid); if (v > peak) peak = v; await new Promise((r) => setTimeout(r, 200)) } })()
    await mixer().getByRole('button', { name: '가이드 켜기' }).click(); await page.getByRole('button', { name: '가이드 켜기', pressed: true }).waitFor({ timeout: 60000 }); await page.waitForTimeout(1500)
    stop = true; await poll2; log('가이드 디코드 중 최고', peak.toFixed(1), 'MB (+', (peak - base).toFixed(1), ')')
    await gc(); const withGuide = footprintMB(pid); log('가이드까지 올린 뒤', withGuide.toFixed(1), 'MB (+', (withGuide - base).toFixed(1), ')')
    await page.getByRole('button', { name: /곡 전체 재생/ }).click(); await page.waitForTimeout(5000)
    const play = footprintMB(pid); log('재생 중 footprint', play.toFixed(1), 'MB (+', (play - base).toFixed(1), ')')
    await page.getByRole('button', { name: /일시 정지/ }).click()
    await page.getByRole('button', { name: '← 목록' }).click(); await page.getByText('곡 보관함').first().waitFor()
    await gc(); const left = footprintMB(pid); log('목록으로 나간 뒤 footprint', left.toFixed(1), 'MB (+', (left - base).toFixed(1), ')')
    log('오디오 관련 프로세스', JSON.stringify(await app.evaluate(({ app }) => app.getAppMetrics().map((m) => ({ type: m.type, name: m.name, serviceName: m.serviceName, kb: m.memory.workingSetSize })))))
  }
  if (which === 'narrow') {
    const size = (w, h) => app.evaluate(({ BrowserWindow }, [w, h]) => { BrowserWindow.getAllWindows()[0]?.setContentSize(w, h) }, [w, h])
    await openSong('test-video'); await waitReady()
    for (const [w, h] of [[720, 520], [1100, 600], [1100, 760], [900, 700]]) {
      await size(w, h); await page.waitForTimeout(1200)
      const r = await page.evaluate(() => {
        const bad = []; const m = document.querySelector('section[aria-label="믹서"]')?.getBoundingClientRect()
        for (const el of document.querySelectorAll('section[aria-label="믹서"] button, section[aria-label="믹서"] input, section[aria-label="믹서"] select')) { const b = el.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > innerWidth + 1)) bad.push((el.getAttribute('aria-label') || el.textContent).slice(0, 20)) }
        return { w: innerWidth, h: innerHeight, scrollW: document.documentElement.scrollWidth, mixer: m && { top: Math.round(m.top), h: Math.round(m.height), w: Math.round(m.width) }, bad }
      })
      log(`${w}x${h}`, JSON.stringify(r)); await shot(`n-${w}x${h}`)
    }
    await size(1100, 900)
  }
} finally { await close() }
