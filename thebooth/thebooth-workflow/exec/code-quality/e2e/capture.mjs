// 동작 동일성 캡처: 같은 곡·같은 순서·같은 대기로 화면을 찍고, 영역별 텍스트와 재생 프레임 통계를 남긴다.
// 사용: PW_CORE=<playwright-core/index.mjs> APP=<thebooth-code/app> OUT=<결과 폴더> [PLAY_SECONDS=10] [BUILD=0] node capture.mjs
// 자세한 내용은 README.md
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch, makeHome } from './launch.mjs'
import { diffPng } from './png.mjs'

const APP = process.env.APP ?? '/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code/app'
const OUT = process.env.OUT
if (!OUT) throw new Error('OUT(결과 폴더)이 필요합니다')
const PLAY_SECONDS = Number(process.env.PLAY_SECONDS ?? 10)
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })

if (process.env.BUILD !== '0') {
  const started = Date.now()
  execFileSync('pnpm', ['build'], { cwd: APP, stdio: ['ignore', 'ignore', 'inherit'] })
  console.log(`pnpm build ${Math.round((Date.now() - started) / 1000)}초`)
}

const home = makeHome()
const { app, page, errors, close } = await launch({ app: APP, home })
page.setDefaultTimeout(60_000)
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const shots = {}
const texts = {}
const missing = []

/** 두 번 연속 같은 이미지가 나올 때까지 찍는다(최대 12번). 애니메이션은 Playwright가 멈추고 캐럿은 숨긴다. */
async function stableShot(target, name, mask = []) {
  let previous = null; let attempts = 0; let buffer = null
  for (; attempts < 12; attempts++) {
    if (buffer) previous = buffer
    buffer = await target.screenshot({ animations: 'disabled', caret: 'hide', mask, maskColor: '#ff00ff' })
    if (previous && buffer.equals(previous)) break
    await page.waitForTimeout(400)
  }
  writeFileSync(join(OUT, `${name}.png`), buffer)
  shots[name] = { attempts: Math.min(attempts + 1, 12), stable: attempts < 12 }
  if (attempts >= 12) { shots[name].lastDiff = diffPng(previous, buffer); log(`[불안정] ${name}`, JSON.stringify(shots[name].lastDiff)) }
}

/** 영역별 innerText. 없는 영역은 null. */
async function textOf(name, regions) {
  const result = {}
  for (const [key, locator] of Object.entries(regions)) {
    result[key] = (await locator.count()) ? (await locator.first().innerText()).replace(/[ \t]+\n/g, '\n').trim() : null
  }
  texts[name] = result
}

const dialog = () => page.getByRole('dialog').last()
const editorRegions = () => ({
  header: page.locator('header').last(),
  monitor: page.getByRole('region', { name: '영상 미리보기' }),
  controls: page.locator('[aria-label="재생 컨트롤"]'),
  mixer: page.getByRole('region', { name: '믹서' }),
  inspector: page.locator('aside[aria-label="편집기 설정"]'),
  timeline: page.locator('section[aria-label="타임라인"]')
})

async function step(name, fn) {
  try { await fn() } catch (error) { missing.push({ step: name, error: String(error?.message ?? error).split('\n')[0] }); log(`[실패] ${name}`, String(error).split('\n')[0]) }
}

async function closeDialog() {
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').first().waitFor({ state: 'detached', timeout: 10_000 }).catch(() => {})
}

/** 재생 위치 슬라이더로 정지 상태에서 탐색한다(Home=0, →=+5초, Shift+→=+1초). */
async function seekTo(seconds) {
  const bar = page.getByRole('slider', { name: '재생 위치', exact: true })
  await bar.focus(); await page.keyboard.press('Home')
  for (let i = 0; i < Math.floor(seconds / 5); i++) await page.keyboard.press('ArrowRight')
  for (let i = 0; i < seconds % 5; i++) await page.keyboard.press('Shift+ArrowRight')
  await bar.blur()
  await page.waitForTimeout(800)
}

/** 재생 중 rAF 간격(ms) 분포 */
async function measureFrames(seconds) {
  return page.evaluate((seconds) => new Promise((resolve) => {
    const gaps = []; let last = null; const end = performance.now() + seconds * 1000
    const tick = (now) => {
      if (last !== null) gaps.push(now - last)
      last = now
      if (now < end) requestAnimationFrame(tick)
      else {
        const sorted = [...gaps].sort((a, b) => a - b)
        const pick = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]
        const round = (x) => Math.round(x * 100) / 100
        resolve({ seconds, frames: gaps.length, meanMs: round(gaps.reduce((a, b) => a + b, 0) / gaps.length), p50Ms: round(pick(0.5)), p95Ms: round(pick(0.95)), p99Ms: round(pick(0.99)), maxMs: round(sorted.at(-1)), over50ms: gaps.filter((g) => g > 50).length, over33ms: gaps.filter((g) => g > 33.4).length })
      }
    }
    requestAnimationFrame(tick)
  }), seconds)
}

try {
  // 1. 폴더 정하기(첫 실행)
  await page.getByText('저장 폴더 정하기').waitFor({ timeout: 300_000 })
  const setupText = await page.getByRole('region', { name: '폴더 정하기' }).innerText()
  // 제안 폴더가 임시 HOME 안이 아니면 실제 문서 폴더에 폴더가 생기므로 여기서 멈춘다
  if (!setupText.includes(join(home, 'Documents'))) throw new Error(`제안 폴더가 임시 HOME 밖: ${setupText}`)
  await stableShot(page, '01-folder-setup')
  await textOf('01-folder-setup', { main: page.getByRole('region', { name: '폴더 정하기' }) })
  await page.getByRole('button', { name: '이 위치로 시작' }).click()

  // 2. 시작 화면(이전 곡 옮기기 안내) → 나중에(이전 곡 목록)
  await page.getByRole('heading', { name: '시작하기' }).waitFor()
  await page.getByRole('button', { name: '나중에' }).waitFor()
  await stableShot(page, '02-start')
  await textOf('02-start', { main: page.locator('main, body').first() })
  await page.getByRole('button', { name: '나중에' }).click()
  await page.getByRole('list', { name: '이전 곡 목록' }).waitFor()
  await stableShot(page, '03-start-legacy-list')
  await textOf('03-start-legacy-list', { main: page.locator('main, body').first() })

  // 3. 환경 설정 모달(실행 환경·폴더·모델)
  await step('04-settings', async () => {
    await page.getByRole('button', { name: '환경 설정' }).first().click()
    await dialog().getByRole('region', { name: '모델' }).waitFor()
    await dialog().getByRole('region', { name: '모델' }).locator('article, li').first().waitFor()
    await stableShot(page, '04-settings')
    for (const [file, region] of [['04a-settings-runtime', '실행 환경'], ['04b-settings-folders', '폴더'], ['04c-settings-models', '모델']]) {
      const locator = dialog().getByRole('region', { name: region, exact: true })
      await locator.scrollIntoViewIfNeeded(); await stableShot(locator, file)
    }
    await textOf('04-settings', { runtime: dialog().getByRole('region', { name: '실행 환경', exact: true }), folders: dialog().getByRole('region', { name: '폴더', exact: true }), models: dialog().getByRole('region', { name: '모델', exact: true }) })
    await closeDialog()
  })

  // 4. 편집기: 이전 곡 열기
  await page.getByRole('list', { name: '이전 곡 목록' }).getByRole('button', { name: '열기' }).first().click()
  const mixer = page.getByRole('region', { name: '믹서' })
  await mixer.getByRole('button', { name: 'MR 뮤트' }).and(page.locator(':enabled')).waitFor({ timeout: 120_000 })
  await page.getByRole('region', { name: '영상 미리보기' }).waitFor()
  await page.waitForTimeout(1500)
  await stableShot(page, '05-editor')
  await textOf('05-editor', editorRegions())
  await step('05-editor-parts', async () => {
    await stableShot(page.locator('section[aria-label="타임라인"]'), '05a-timeline')
    await stableShot(page.getByRole('region', { name: '영상 미리보기' }), '05b-monitor')
    await stableShot(mixer, '05c-mixer')
    await stableShot(page.locator('aside[aria-label="편집기 설정"]'), '05d-inspector')
  })

  // 5. 재생: 처음부터 PLAY_SECONDS 동안 재생하며 rAF 간격을 잰다 → 일시 정지
  await step('06-playback-frames', async () => {
    await page.getByRole('button', { name: '▶ 곡 전체 재생' }).click()
    await page.getByRole('button', { name: '⏸ 일시 정지' }).waitFor()
    await page.waitForTimeout(500)
    const frames = await measureFrames(PLAY_SECONDS)
    await page.getByRole('button', { name: '⏸ 일시 정지' }).click()
    await page.getByRole('button', { name: '▶ 곡 전체 재생' }).waitFor()
    frames.positionAfterPause = await page.locator('[aria-label="재생 컨트롤"] span').first().innerText()
    writeFileSync(join(OUT, 'frames.json'), JSON.stringify(frames, null, 2) + '\n')
    log('프레임', JSON.stringify(frames))
  })

  // 6. 고정 위치로 탐색한 뒤 정지 상태 캡처(타임라인 커서·모니터 자막)
  for (const seconds of [5, 17, 20, 45]) {
    await step(`07-seek-${seconds}s`, async () => {
      await seekTo(seconds)
      const name = `07-seek-${String(seconds).padStart(2, '0')}s`
      await stableShot(page, name)
      await stableShot(page.getByRole('region', { name: '영상 미리보기' }), `${name}-monitor`)
      await stableShot(page.locator('section[aria-label="타임라인"]'), `${name}-timeline`)
      await textOf(name, { controls: page.locator('[aria-label="재생 컨트롤"]'), inspector: page.locator('aside[aria-label="편집기 설정"]'), timeline: page.locator('section[aria-label="타임라인"]') })
    })
  }
  await seekTo(0)

  // 7. 다시 만들기(음원 처리) 모달 + 맛보기 패널 → 다음(가사 넣기)
  await step('08-make', async () => {
    await page.getByRole('button', { name: '다시 만들기' }).click()
    await dialog().locator('section[aria-labelledby="make-taste"]').waitFor()
    await page.waitForTimeout(1000)
    await stableShot(page, '08-make')
    await stableShot(dialog().locator('section[aria-labelledby="make-taste"]'), '08a-taste')
    await textOf('08-make', { dialog: dialog(), taste: dialog().locator('section[aria-labelledby="make-taste"]') })
    await step('09-make-lyrics', async () => {
      await dialog().getByRole('button', { name: '다음', exact: true }).click()
      await dialog().getByRole('heading', { name: '가사 넣기' }).or(dialog().getByText('가사 넣기').first()).waitFor()
      await page.waitForTimeout(1000)
      await stableShot(page, '09-make-lyrics')
      await textOf('09-make-lyrics', { dialog: dialog() })
    })
    await dialog().getByRole('button', { name: '닫기', exact: true }).last().click()
    // 닫기 확인이 뜨면 버린다(가사 단계는 아무것도 바꾸지 않았다)
    await page.waitForTimeout(500)
    if (await page.getByRole('dialog').count()) await closeDialog()
  })

  // 8. 가사 편집(편집기 인스펙터 가사 탭 → 가사 편집)
  await step('10-lyrics-editor', async () => {
    const inspector = page.locator('aside[aria-label="편집기 설정"]')
    await inspector.getByRole('tab', { name: '가사' }).click()
    await stableShot(inspector, '10a-inspector-lyrics-tab')
    await inspector.getByRole('button', { name: '가사 편집' }).click()
    await dialog().waitFor()
    await page.waitForTimeout(1000)
    await stableShot(page, '10-lyrics-editor')
    await textOf('10-lyrics-editor', { dialog: dialog() })
    await dialog().getByRole('button', { name: '닫기', exact: true }).last().click()
    await page.waitForTimeout(500)
    if (await page.getByRole('dialog').count()) await closeDialog()
    await inspector.getByRole('tab', { name: '화면' }).click()
    await stableShot(inspector, '10b-inspector-screen-tab')
    await textOf('10b-inspector-screen-tab', { inspector })
    await inspector.getByRole('tab', { name: '블록' }).click()
  })

  // 9. 내보내기 모달(형식 → 설정)
  await step('11-export', async () => {
    await page.getByRole('button', { name: '내보내기' }).first().click()
    await dialog().getByLabel('내보내기 단계').waitFor()
    await page.waitForTimeout(800)
    await stableShot(page, '11-export-format')
    await textOf('11-export-format', { dialog: dialog() })
    await dialog().getByRole('button', { name: '다음', exact: true }).click()
    await page.waitForTimeout(800)
    await stableShot(page, '11-export-settings')
    await textOf('11-export-settings', { dialog: dialog() })
    await dialog().getByRole('button', { name: '닫기', exact: true }).last().click()
    await page.waitForTimeout(500)
    if (await page.getByRole('dialog').count()) await closeDialog()
  })

  // 10. 패널 크기 조절: 드래그 전후
  await step('12-separator', async () => {
    await page.mouse.move(5, 5)
    await stableShot(page, '12-separator-before')
    const drag = async (label, dx, dy) => {
      const box = await page.getByRole('separator', { name: label }).boundingBox()
      const x = box.x + box.width / 2; const y = box.y + box.height / 2
      await page.mouse.move(x, y); await page.mouse.down()
      for (let i = 1; i <= 10; i++) await page.mouse.move(x + (dx * i) / 10, y + (dy * i) / 10)
      await page.mouse.up(); await page.mouse.move(5, 5)
      await page.waitForTimeout(800)
    }
    await drag('인스펙터 폭 조절', -120, 0)
    await drag('타임라인 높이 조절', 0, -100)
    await stableShot(page, '12-separator-after')
    texts['12-separator'] = {
      inspector: await page.getByRole('separator', { name: '인스펙터 폭 조절' }).getAttribute('aria-valuenow'),
      timeline: await page.getByRole('separator', { name: '타임라인 높이 조절' }).getAttribute('aria-valuenow')
    }
    await textOf('12-separator-after', editorRegions())
    texts['12-separator-after'].separators = texts['12-separator']; delete texts['12-separator']
  })
} catch (error) {
  missing.push({ step: '(중단)', error: String(error?.message ?? error).split('\n')[0] })
  log('[중단]', error)
  await page.screenshot({ path: join(OUT, 'zz-abort.png') }).catch(() => {})
} finally {
  writeFileSync(join(OUT, 'texts.json'), JSON.stringify(texts, null, 2) + '\n')
  writeFileSync(join(OUT, 'run.json'), JSON.stringify({ app: APP, commit: execFileSync('git', ['-C', APP, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(), dirty: execFileSync('git', ['-C', APP, 'status', '--porcelain', '--', 'src'], { encoding: 'utf8' }).trim() !== '', shots, missing, errors }, null, 2) + '\n')
  // 저장 안 한 작업 공간이라 닫기 확인이 창 닫기를 막는다 — 창을 destroy(닫기 이벤트 없음)해 앱이 정상 종료 경로(사이드카 정리)를 타게 한다
  await app.evaluate(({ BrowserWindow }) => { for (const w of BrowserWindow.getAllWindows()) w.destroy() }).catch(() => {})
  await Promise.race([close(), new Promise((r) => setTimeout(r, 15_000))])
  try { app.process().kill('SIGKILL') } catch { /* 이미 끝남 */ }
  // 강제 종료로 남은 사이드카(이 임시 HOME으로 띄운 thebooth serve)를 정리한다
  const leftovers = execFileSync('ps', ['-axeww', '-o', 'pid=,command='], { encoding: 'utf8' }).split('\n').filter((l) => /thebooth serve/.test(l) && l.includes(`HOME=${home}`)).map((l) => Number(l.trim().split(/\s+/)[0]))
  for (const pid of leftovers) { try { process.kill(pid, 'SIGTERM') } catch { /* 이미 끝남 */ } }
  if (leftovers.length) log(`남은 사이드카 정리: ${leftovers.join(', ')}`)
  log(`끝: 캡처 ${Object.keys(shots).length}장, 빠진 단계 ${missing.length}개`)
  if (missing.length) { console.log(JSON.stringify(missing, null, 2)); process.exitCode = 2 }
}
