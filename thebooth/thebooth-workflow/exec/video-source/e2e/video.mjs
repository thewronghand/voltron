// 영상 원본 E2E: 합성 화면 + 폭탄마 소리로 만든 mkv(VP9·Opus)를 곡으로 추가 → 만들기 → 가사 정렬
// → 배경 라디오(원본 영상 기본) 확인 → 원본 영상 MP4 1080p 내보내기 → 단색으로 바꿔 한 번 더 → 결과 해상도·길이 확인.
// song-library/e2e/launch.mjs(임시 HOME, 모델·캐시 링크, 빌드 렌더러 정적 서버)를 재사용한다.
// 합성 영상은 레포 밖(~/Downloads/yt-test/thebooth-out)에만 만든다.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { launch, makeHome, setChecked } from '../../song-library/e2e/launch.mjs'

const SHOTS = '/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/video-source/screens'
mkdirSync(SHOTS, { recursive: true })
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
const FF = join(homedir(), 'Library/Application Support/thebooth/models/ffmpeg-macos-arm64/ffmpeg')
const SRC = '/Users/euihyeon/Downloads/yt-test'
const OUT = `${SRC}/thebooth-out/video-e2e-${Date.now()}`
mkdirSync(OUT, { recursive: true })
const VIDEO = `${OUT}/합성 영상.mkv`
execFileSync(FF, ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=24', '-i', `${SRC}/Bomber (Re-Recording) [XifmeRdJCjo].mp3`,
  '-map', '0:v', '-map', '1:a', '-shortest', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '600k', '-c:a', 'libopus', VIDEO])
console.log('합성 영상 생성 완료')

const HOME = process.env.BOOTH_HOME ?? makeHome()
console.log('HOME', HOME)
const { app, page, close } = await launch({ home: HOME })
const dirs = [OUT, `${OUT}/solid`]
mkdirSync(`${OUT}/solid`, { recursive: true })
await app.evaluate(({ dialog }, q) => {
  dialog.showOpenDialog = async (_w, options) => {
    const opts = options ?? _w
    const p = opts?.properties?.includes('openDirectory') ? q.dirs.shift() : q.opens.shift()
    return { canceled: !p, filePaths: p ? [p] : [] }
  }
}, { opens: [VIDEO], dirs })

const main = page.locator('main')
const step = async (name, fn) => {
  try { await fn() } catch (error) {
    console.log(`실패: ${name}`, error.message.split('\n')[0])
    console.log((await page.locator('body').innerText()).slice(0, 2000))
    await close(); process.exit(1)
  }
  console.log('완료:', name)
}

await step('영상 추가하고 만들기', async () => {
  await page.getByText(/파일을 끌어다 놓거나/).waitFor({ timeout: 90_000 })
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('button', { name: '파일 선택', exact: true }).click()
  await page.getByRole('button', { name: '추가하고 만들기' }).click()
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === '폴더 선택')
    return button && !button.closest('fieldset')?.disabled
  }, null, { timeout: 15 * 60_000 })
})

await step('가사 붙여넣기·정렬', async () => {
  await page.getByRole('tab', { name: '가사' }).click()
  await page.locator('#lyrics-text').fill(readFileSync(`${SRC}/bomber-lyrics.txt`, 'utf-8'))
  await page.getByText(/\d+블록 · .*한 줄이 한 블록/).waitFor({ timeout: 30_000 })
  await page.getByRole('button', { name: '저장하고 정렬' }).click()
  await page.getByRole('tab', { name: '만들기·내보내기' }).click()
  await main.getByText('가사 정렬: 완료').waitFor({ timeout: 30 * 60_000 })
})

const form = main.locator('section', { has: page.getByRole('heading', { name: '내보내기' }) })
const radio = (name) => form.getByRole('radio', { name })
await step('배경 라디오 기본값', async () => {
  await setChecked(form.getByRole('checkbox', { name: 'MP4' }), true)
  console.log('원본 영상 선택됨:', await radio('원본 영상').isChecked(), '/ 박스:', await form.getByRole('checkbox', { name: '자막 박스' }).isChecked())
  await form.getByText('원본 영상에 가사·자막이 들어 있으면 겹쳐 보입니다.').waitFor()
  await radio('배경 이미지').locator('xpath=ancestor::label[1]').click()
  await page.waitForTimeout(300)
  await shot(page, '1-image-without-file')
  await radio('원본 영상').locator('xpath=ancestor::label[1]').click()
  await form.getByRole('combobox', { name: '해상도' }).click()
  await page.getByRole('option', { name: /1920/ }).click()
  await setChecked(form.getByRole('checkbox', { name: 'MP3' }), false)
  await form.getByRole('button', { name: '폴더 선택' }).click()
  await page.waitForTimeout(500)
  await shot(page, '2-export-source-video')
})

const exportOnce = async (label, dir) => {
  const t = Date.now()
  await main.getByRole('button', { name: '내보내기', exact: true }).click()
  // 이전 내보내기의 '완료' 문구가 남아 있으므로 결과 MP4가 폴더에 생길 때까지 기다린다
  while (!readdirSync(dir).some((f) => f.endsWith('.mp4'))) {
    if (Date.now() - t > 20 * 60_000) throw new Error('내보내기 시간 초과')
    await page.waitForTimeout(500)
  }
  await page.getByText('내보내기 완료').first().waitFor({ timeout: 60_000 })
  console.log(`${label} 내보내기 ${Math.round((Date.now() - t) / 1000)}초`)
}
await step('원본 영상 배경 내보내기', async () => { await exportOnce('원본 영상', OUT); await shot(page, '3-exported-source') })

await step('단색으로 바꿔 내보내기', async () => {
  await radio('단색(검은 화면)').locator('xpath=ancestor::label[1]').click()
  await page.waitForTimeout(300)
  console.log('단색 선택 후 박스:', await form.getByRole('checkbox', { name: '자막 박스' }).isChecked())
  await form.getByRole('button', { name: /폴더 (선택|바꾸기)/ }).click()
  await page.waitForTimeout(500)
  await exportOnce('단색', `${OUT}/solid`)
})

for (const dir of [OUT, `${OUT}/solid`]) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mp4'))) {
    try { execFileSync(FF, ['-i', join(dir, f)], { stdio: 'pipe' }) } catch (e) {
      const s = String(e.stderr)
      console.log(dir === OUT ? '[원본 영상]' : '[단색]', (s.match(/Duration: [^,]*/) ?? [''])[0], (s.match(/Video: [^\n]*/) ?? [''])[0].slice(0, 120))
    }
  }
}
console.log('OUT', OUT)
await close()
