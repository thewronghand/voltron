// s3b 실제 앱 확인 — 사용: PW_CORE=... BOOTH_HOME=<setup.mjs HOME> OUT=<결과 폴더> RENDERER_ROOT=<빌드 사본> node check.mjs <seek|panels|persist|sizes>
// seek: 탐색 바 끌기(소리 멈춤·영상/자막 따라옴·놓으면 이어 재생), 키보드, 블록 반복·원곡 A/B
// panels: 경계 끌기(폭·높이·최소·최대), 끄는 동안 프레임 간격, JASSUB·파형 캔버스 크기 추종, 더블클릭 초기화
// persist: 앱을 다시 켜도 크기 유지(panels 뒤 실행)
// sizes: 720×520·900×700·1100×600·1100×760·1440×900 가로 넘침·경계 표시
import { launch } from './launch.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
const which = process.argv[2]
const OUT = process.env.OUT; mkdirSync(OUT, { recursive: true })
const { app, page, close } = await launch({ home: process.env.BOOTH_HOME })
page.setDefaultTimeout(60_000)
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
const results = {}
async function size(w, h) { await app.evaluate(({ BrowserWindow }, [w, h]) => { BrowserWindow.getAllWindows()[0]?.setContentSize(w, h) }, [w, h]); await page.waitForTimeout(700) }

await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
await page.addInitScript(() => {
  const original = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target instanceof AudioDestinationNode) { (window.__taps ??= []).push(this) }
    return original.call(this, target, ...rest)
  }
})
await page.reload()
await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })

async function openSong(title) {
  await page.locator('tbody tr').filter({ hasText: title }).locator('td').nth(2).click()
  await page.getByRole('button', { name: '← 목록' }).waitFor()
}
async function waitReady() { await page.getByRole('button', { name: 'MR 뮤트' }).and(page.locator(':enabled')).waitFor({ timeout: 120000 }) }
const seekBar = () => page.getByRole('slider', { name: '재생 위치' })
const state = () => page.evaluate(() => {
  const v = document.querySelector('video'); const s = [...document.querySelectorAll('[aria-label="재생 컨트롤"] span')].find((x) => x.textContent.includes(' / '))
  const slider = document.querySelector('input[aria-label="재생 위치"]')
  const play = [...document.querySelectorAll('[aria-label="재생 컨트롤"] button')].find((b) => /곡 전체 재생|일시 정지/.test(b.textContent))
  const [m, rest] = (s?.textContent.split(' / ')[0] ?? '0:0').split(':')
  return { video: v ? v.currentTime : null, clock: Number(m) * 60 + Number(rest), slider: slider ? Number(slider.value) : null, playing: play?.textContent.includes('일시 정지') ?? null, valuetext: slider?.getAttribute('aria-valuetext') }
})
// 마스터 출력 RMS(구간) — 끄는 동안 무음인지 보기 위한 계측
async function rms(seconds) {
  return page.evaluate(async (seconds) => {
    const taps = (window.__taps ?? []).filter((n) => n.context.state !== 'closed' && !(n instanceof ScriptProcessorNode) && !n.__probe)
    const master = taps.at(-1); const ctx = master.context
    const sp = ctx.createScriptProcessor(2048, 2, 1); sp.__probe = true; let sum = 0; let n = 0; let peak = 0
    sp.onaudioprocess = (e) => { const d = e.inputBuffer.getChannelData(0); for (const x of d) { sum += x * x; n++; peak = Math.max(peak, Math.abs(x)) } e.outputBuffer.getChannelData(0).fill(0) }
    master.connect(sp); sp.connect(ctx.destination)
    await new Promise((r) => setTimeout(r, seconds * 1000))
    master.disconnect(sp); sp.disconnect()
    return { rms: Math.sqrt(sum / Math.max(1, n)), peak, n }
  }, seconds)
}
async function moving() { const a = await state(); await page.waitForTimeout(400); const b = await state(); return Math.round((b.clock - a.clock) * 100) / 100 }
async function frameGaps(run) {
  await page.evaluate(() => { window.__gaps = []; let last = performance.now(); window.__stop = false; const f = (t) => { window.__gaps.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(f) }; requestAnimationFrame(f) })
  await run()
  return page.evaluate(() => { window.__stop = true; const g = window.__gaps.slice(1).sort((a, b) => a - b); return { frames: g.length, p50: g[Math.floor(g.length / 2)], p95: g[Math.floor(g.length * 0.95)], max: g.at(-1) } })
}
const rect = (selector) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }, selector)
const canvases = () => page.evaluate(() => [...document.querySelectorAll('canvas')].map((c) => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), cw: c.width, ch: c.height, dpr: devicePixelRatio, label: c.closest('[aria-label]')?.getAttribute('aria-label') ?? '' } }))

try {
  if (which === 'seek') {
    await openSong('test-video'); await waitReady(); await page.waitForTimeout(1000)
    const box = await seekBar().boundingBox(); results.seekBox = box
    log('탐색 바', box, await state())
    // 재생 시작 → 1.5초 뒤 끌기
    await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(1500)
    results.beforeDrag = await state(); results.playingRms = await rms(0.8)
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width * 0.3, y); await page.mouse.down(); await page.waitForTimeout(150)
    const samples = []
    for (let i = 0; i <= 10; i++) { await page.mouse.move(box.x + box.width * (0.3 + i * 0.04), y); await page.waitForTimeout(120); samples.push(await state()) }
    results.dragRms = await rms(0.8)
    results.duringDrag = samples; await shot('seek-drag')
    await page.mouse.up(); await page.waitForTimeout(1200)
    results.afterRelease = await state(); results.afterMove = await moving(); results.afterRms = await rms(0.8)
    log('끌기 전', results.beforeDrag, 'RMS', results.playingRms)
    log('끄는 동안(처음·끝)', samples[0], samples.at(-1), 'RMS', results.dragRms)
    log('놓은 뒤', results.afterRelease, 'RMS', results.afterRms)
    // 멈춘 상태에서 탭
    await page.getByRole('button', { name: '⏸ 일시 정지' }).click(); await page.waitForTimeout(300)
    await page.mouse.click(box.x + box.width * 0.1, y); await page.waitForTimeout(700)
    results.pausedTap = await state(); log('멈춘 상태 탭(10%)', results.pausedTap)
    // 키보드
    await seekBar().focus(); const k0 = await state()
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); const k1 = await state()
    await page.keyboard.press('Shift+ArrowLeft'); await page.waitForTimeout(300); const k2 = await state()
    await page.keyboard.press('End'); await page.waitForTimeout(300); const k3 = await state()
    await page.keyboard.press('Home'); await page.waitForTimeout(300); const k4 = await state()
    results.keys = { k0, k1, k2, k3, k4 }; log('키보드', [k0, k1, k2, k3, k4].map((s) => s.slider))
    // 재생 중 → 키 누르고 있기(자동 반복) → 떼면 이어 재생
    await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(800)
    await seekBar().focus(); results.beforeHold = await state(); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(250); const held = await state(); const heldRms = await rms(0.5)
    await page.keyboard.up('ArrowRight'); await page.waitForTimeout(800); const afterKey = await state()
    results.keyHold = { held, heldRms, afterKey }; log('키 누르는 동안', held, heldRms, '뗀 뒤', afterKey)
    await page.getByRole('button', { name: '⏸ 일시 정지' }).click()
    // 원곡 A/B 모드에서 끌기
    await page.getByRole('button', { name: '원곡 A/B' }).click(); await page.waitForTimeout(500)
    await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(1000)
    await page.mouse.move(box.x + box.width * 0.2, y); await page.mouse.down(); await page.waitForTimeout(150)
    await page.mouse.move(box.x + box.width * 0.6, y); await page.waitForTimeout(400)
    const origDrag = await state(); const origDragRms = await rms(0.5)
    await page.mouse.up(); await page.waitForTimeout(1000); const origAfter = await state()
    results.original = { origDrag, origDragRms, origAfter }; log('원곡 끌기', origDrag, origDragRms, '놓은 뒤', origAfter)
    await page.getByRole('button', { name: '⏸ 일시 정지' }).click()
    await page.getByRole('button', { name: '원곡 A/B' }).click(); await page.waitForTimeout(300)
    // 블록 반복 중 블록 밖으로 끌고 놓기
    const firstBlock = page.locator('[aria-label="상세 타임라인"] button[aria-pressed]').first()
    if (await firstBlock.count()) {
      await firstBlock.click(); await page.waitForTimeout(300)
      await page.getByRole('button', { name: '블록 반복', exact: true }).click(); await page.waitForTimeout(1000)
      await page.mouse.move(box.x + box.width * 0.5, y); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.9, y); await page.waitForTimeout(300)
      const repBefore = await moving(); const repDrag = await state(); const repDragMove = await moving(); await page.mouse.up(); await page.waitForTimeout(300); const repAfter = await state(); const repAfterMove = await moving()
      const repeating = await page.getByRole('button', { name: '블록 반복 중지' }).count()
      results.repeat = { repBefore, repDrag, repDragMove, repAfter, repAfterMove, repeating, block: await firstBlock.getAttribute('aria-label') }; log('반복 중 끌기', repDrag, '놓은 뒤', repAfter, '반복 유지', repeating)
      await page.getByRole('button', { name: '블록 반복 중지' }).click().catch(() => {})
    } else log('블록 없음 — 반복 확인 생략')
  }
  if (which === 'rmsat') {
    // 끌기 없이 같은 위치에서 재생한 출력 RMS(비교용) — 키보드로 위치를 옮긴 뒤 재생
    await openSong('test-video'); await waitReady(); await page.waitForTimeout(800)
    for (const at of [15.1, 17.0]) {
      await seekBar().focus(); await page.keyboard.press('Home'); await page.waitForTimeout(200)
      for (let i = 0; i < Math.floor(at / 5); i++) await page.keyboard.press('ArrowRight')
      for (let i = 0; i < Math.round(at % 5); i++) await page.keyboard.press('Shift+ArrowRight')
      await page.waitForTimeout(300)
      await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(150)
      const s0 = await state(); const r = await rms(0.8)
      results[at] = { from: s0.clock, ...r }; log('위치', s0.clock, 'RMS', r)
      await page.getByRole('button', { name: '⏸ 일시 정지' }).click(); await page.waitForTimeout(300)
    }
  }
  if (which === 'panels' || which === 'persist') {
    await size(1440, 900)
    await openSong('test-video'); await waitReady(); await page.waitForTimeout(1200)
    const vSep = page.getByRole('separator', { name: '인스펙터 폭 조절' }); const hSep = page.getByRole('separator', { name: '타임라인 높이 조절' })
    const read = async () => ({ inspector: (await rect('aside[aria-label="편집기 설정"]'))?.w, detail: (await rect('[aria-label="상세 타임라인"]'))?.h, monitorCanvas: (await canvases()).filter((c) => !c.label.includes('타임라인')).map((c) => `${c.w}x${c.h}/${c.cw}x${c.ch}`), stored: await page.evaluate(() => localStorage.getItem('thebooth.editor.layout.v1')), vNow: await vSep.getAttribute('aria-valuenow'), hNow: await hSep.getAttribute('aria-valuenow'), hMax: await hSep.getAttribute('aria-valuemax') })
    results.initial = await read(); log('처음', results.initial); await shot(`${which}-initial`)
    if (which === 'panels') {
      // 인스펙터 넓히기(왼쪽으로 150px), 끄는 동안 프레임 간격
      const vb = await vSep.boundingBox(); const hb = await hSep.boundingBox()
      results.vFrames = await frameGaps(async () => {
        await page.mouse.move(vb.x + vb.width / 2, vb.y + 200); await page.mouse.down()
        for (let i = 1; i <= 30; i++) { await page.mouse.move(vb.x + vb.width / 2 - i * 5, vb.y + 200); await page.waitForTimeout(16) }
        await page.mouse.up()
      })
      await page.waitForTimeout(500); results.afterV = await read(); log('인스펙터 끈 뒤', results.afterV, results.vFrames)
      // 최대·최소 넘겨 끌기
      const vb2 = await vSep.boundingBox()
      await page.mouse.move(vb2.x + 4, vb2.y + 200); await page.mouse.down(); await page.mouse.move(vb2.x - 900, vb2.y + 200, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(300)
      results.vMax = await read()
      const vb3 = await vSep.boundingBox()
      await page.mouse.move(vb3.x + 4, vb3.y + 200); await page.mouse.down(); await page.mouse.move(vb3.x + 900, vb3.y + 200, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(300)
      results.vMin = await read(); log('인스펙터 최대·최소', results.vMax.inspector, results.vMin.inspector)
      // 타임라인 키우기(위로 120px)
      results.hFrames = await frameGaps(async () => {
        await page.mouse.move(hb.x + 300, hb.y + hb.height / 2); await page.mouse.down()
        for (let i = 1; i <= 30; i++) { await page.mouse.move(hb.x + 300, hb.y + hb.height / 2 - i * 4); await page.waitForTimeout(16) }
        await page.mouse.up()
      })
      await page.waitForTimeout(600); results.afterH = await read(); log('타임라인 끈 뒤', results.afterH, results.hFrames); await shot('panels-resized')
      // 타임라인 최대로(모니터 160 유지?)
      const hb2 = await hSep.boundingBox()
      await page.mouse.move(hb2.x + 300, hb2.y + 3); await page.mouse.down(); await page.mouse.move(hb2.x + 300, 0, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700)
      results.hMax = { ...(await read()), monitorOpen: await page.getByRole('button', { name: '모니터 접기' }).count(), video: await rect('video') }
      log('타임라인 최대', results.hMax); await shot('panels-timeline-max')
      // 재생 중 크기 바꾸기 — 자막 캔버스가 따라가는지
      await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click(); await page.waitForTimeout(600)
      const hb3 = await hSep.boundingBox()
      results.playFrames = await frameGaps(async () => { await page.mouse.move(hb3.x + 300, hb3.y + 3); await page.mouse.down(); for (let i = 1; i <= 40; i++) { await page.mouse.move(hb3.x + 300, hb3.y + 3 + i * 5); await page.waitForTimeout(16) } await page.mouse.up() })
      await page.waitForTimeout(600); results.afterPlayResize = await read(); log('재생 중 크기 변경', results.playFrames, results.afterPlayResize)
      await page.getByRole('button', { name: '⏸ 일시 정지' }).click()
      // 키보드
      await vSep.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Shift+ArrowLeft'); await page.waitForTimeout(200)
      results.keyboard = await read(); log('키보드 ←, Shift+←', results.keyboard.inspector)
      // 여기서 한 번 저장 상태를 남겨 persist에서 확인
      results.saved = await page.evaluate(() => localStorage.getItem('thebooth.editor.layout.v1'))
    } else {
      log('다시 켠 뒤(저장값 그대로?)', results.initial)
      // 더블클릭 초기화
      await page.getByRole('separator', { name: '인스펙터 폭 조절' }).dblclick(); await page.waitForTimeout(300)
      await page.getByRole('separator', { name: '타임라인 높이 조절' }).dblclick(); await page.waitForTimeout(500)
      results.reset = await read(); log('더블클릭 뒤', results.reset)
    }
  }
  if (which === 'sizes') {
    await openSong('test-video'); await waitReady(); await page.waitForTimeout(800)
    for (const [w, h] of [[720, 520], [900, 700], [1100, 600], [1100, 760], [1440, 900]]) {
      await size(w, h)
      const r = await page.evaluate(() => ({ inner: [innerWidth, innerHeight], scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight,
        seps: [...document.querySelectorAll('[role=separator]')].map((s) => s.getAttribute('aria-label')),
        controls: (() => { const c = document.querySelector('[aria-label="재생 컨트롤"]'); const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), scrollW: c.scrollWidth } })(),
        slider: (() => { const s = document.querySelector('input[aria-label="재생 위치"]'); if (!s) return null; const r = s.getBoundingClientRect(); return { w: Math.round(r.width), y: Math.round(r.y) } })(),
        monitor: !!document.querySelector('video, canvas'), monitorBtn: [...document.querySelectorAll('button')].find((b) => /모니터 (접기|펼치기)/.test(b.textContent))?.textContent }))
      results[`${w}x${h}`] = r; log(`${w}×${h}`, JSON.stringify(r)); await shot(`size-${w}x${h}`)
    }
  }
} finally {
  writeFileSync(`${OUT}/${which}.json`, JSON.stringify(results, null, 2))
  await close()
}
