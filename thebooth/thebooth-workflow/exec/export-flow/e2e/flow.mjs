// 출력 형식 우선 내보내기 E2E (합성 음성 + 지어낸 가사만 사용, 화면 캡처도 합성 곡만).
// 1) 합성 곡 추가 → 만들기  2) 음성만 내보내기(가사 단계 없음)  3) 영상·가사 없이
// 4) 영상·가사 넣기(4줄 미가창) → 부분 성공 안내 → 타이밍에서 위치 다시 정하기 → 임시 타이밍 확인 창 → 내보내기
// 5) 노래와 다른 가사 → 전체 실패 안내·정렬 기록 열기(Finder 대신 경로 가로채기)
// 6) 기존 보관함 곡 복사본(BOOTH_OLD_SONG) — 상태 문구·기본값만 텍스트로 확인, 캡처 없음.
// 실행: PW_CORE=<scratch>/pw/node_modules/playwright-core/index.mjs SYNTH=<scratch>/alignexp node flow.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch, makeHome } from '../../song-library/e2e/launch.mjs'

const SHOTS = '/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-workflow/exec/export-flow/screens'
mkdirSync(SHOTS, { recursive: true })
const SYNTH = process.env.SYNTH
const OUT = join(SYNTH, `out-${Date.now()}`)
for (const d of ['mp3', 'plain', 'lyrics', 'old']) mkdirSync(join(OUT, d), { recursive: true })

const HOME = makeHome()
if (process.env.BOOTH_OLD_SONG) {
  const id = process.env.BOOTH_OLD_SONG.split('/').pop()
  const songs = join(HOME, 'Library/Application Support/thebooth/songs'); mkdirSync(songs, { recursive: true })
  execFileSync('cp', ['-Rp', process.env.BOOTH_OLD_SONG, songs])
}
console.log('HOME', HOME, 'OUT', OUT)
const { app, page, close } = await launch({ home: HOME })
const opens = [join(SYNTH, 'synth.wav')]
const dirs = [join(OUT, 'mp3'), join(OUT, 'plain'), join(OUT, 'lyrics'), join(OUT, 'old')]
await app.evaluate(({ dialog, shell }, q) => {
  dialog.showOpenDialog = async (_w, options) => {
    const opts = options ?? _w
    const p = opts?.properties?.includes('openDirectory') ? q.dirs.shift() : q.opens.shift()
    return { canceled: !p, filePaths: p ? [p] : [] }
  }
  globalThis.__shown = []
  shell.showItemInFolder = (p) => { globalThis.__shown.push(p) }
}, { opens, dirs })

const shot = (name) => page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true })
const modal = () => page.getByRole('dialog')
const step = async (name, fn) => {
  try { await fn() } catch (error) {
    console.log(`실패: ${name}`, error.message.split('\n')[0])
    console.log((await page.locator('body').innerText()).replace(/^원곡: .*$/m, '원곡: <가림>').slice(0, 3000))
    await shot(`fail-${name.replace(/\s/g, '_')}`)
    await close(); process.exit(1)
  }
  console.log('완료:', name)
}
const pick = async (name) => { await modal().getByRole('radio', { name }).locator('xpath=ancestor::label[1]').click() }
const files = (d) => readdirSync(join(OUT, d))
const waitFile = async (d, ext, n = 1) => {
  for (let i = 0; i < 600; i++) {
    if (files(d).filter((f) => f.endsWith(ext)).length >= n) return
    await page.waitForTimeout(1000)
  }
  throw new Error(`${d}에 ${ext} 없음`)
}
const openExport = async () => { await page.getByRole('button', { name: '내보내기…' }).click(); await modal().waitFor() }
const toSettingsAndExport = async () => {
  await modal().getByRole('button', { name: '폴더 선택' }).click()
  await page.waitForTimeout(400)
  await modal().getByRole('button', { name: '내보내기', exact: true }).click()
}

const ONLY_OLD = process.env.ONLY_OLD === '1'
if (!ONLY_OLD) {
await step('곡 추가하고 만들기', async () => {
  await page.getByText(/파일을 끌어다 놓거나/).waitFor({ timeout: 90_000 })
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('button', { name: '파일 선택', exact: true }).click()
  await page.getByRole('button', { name: '추가하고 만들기' }).click()
  await page.getByRole('button', { name: '내보내기…' }).waitFor({ timeout: 15 * 60_000 })
  for (let i = 0; i < 900; i++) {
    const text = await page.locator('main').innerText()
    if (!text.includes('진행 중') && /분리: (완료|준비)/.test(text)) break
    await page.waitForTimeout(1000)
  }
  console.log('만들기 후 상태:', (await page.locator('main').innerText()).match(/(분리|음표|가사 정렬): [^\n]*/g))
  console.log('탭 수:', await page.getByRole('tab').count(), '/ 가사 상태:', (await page.locator('main').innerText()).match(/가사[^\n]*/g)?.slice(0, 3))
  await shot('1-detail')
})

await step('음성만 내보내기', async () => {
  await openExport()
  await pick('음성 (MP3)')
  const stepper = await modal().getByLabel('내보내기 단계').innerText()
  console.log('음성 단계 표시:', stepper.replace(/\s+/g, ' '))
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  console.log('음성 설정에 가사·배경 칸:', await modal().getByText('자막 박스').count(), await modal().getByText('배경 선택').count(), await modal().locator('#lyrics-text').count())
  await shot('2-audio-settings')
  await toSettingsAndExport()
  await waitFile('mp3', '.mp3')
  console.log('음성 결과:', files('mp3'))
})

await step('영상 가사 없이', async () => {
  await page.waitForTimeout(1500)
  await openExport()
  await pick('영상 (MP4)')
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await shot('3-video-lyrics-step')
  await pick('가사 없이')
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await shot('3-video-settings')
  await toSettingsAndExport()
  await waitFile('plain', '.mp4')
  console.log('가사 없는 영상 결과:', files('plain'))
})

await step('영상 가사 넣기 부분 실패', async () => {
  await page.waitForTimeout(1500)
  await openExport()
  await pick('영상 (MP4)')
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await pick('가사 넣기')
  await page.locator('#lyrics-language').click()
  await page.getByRole('option', { name: '한국어' }).click()
  await page.locator('#lyrics-text').fill(readFileSync(join(SYNTH, 'lyrics16.txt'), 'utf-8'))
  await page.waitForTimeout(800)
  await modal().getByRole('button', { name: '저장하고 정렬' }).click()
  await modal().getByText(/맞추지 못했습니다/).first().waitFor({ timeout: 20 * 60_000 })
  console.log('부분 실패 안내:', (await modal().innerText()).match(/[^\n]*맞추지 못했습니다[^\n]*/g))
  console.log('다음 버튼 사용 가능:', await modal().getByRole('button', { name: '다음', exact: true }).isEnabled())
  await shot('4-partial-notice')
})

await step('타이밍 위치 다시 정하기', async () => {
  const timing = modal().getByRole('button', { name: /타이밍/ }).first()
  if (await timing.count()) await timing.click()
  await modal().getByRole('button', { name: '다음 줄로' }).waitFor({ timeout: 60_000 })
  await modal().getByRole('button', { name: '다음 줄로' }).click()
  await page.waitForTimeout(500)
  await shot('5-timing-failed-block')
  await modal().getByRole('button', { name: '위치 다시 정하기' }).click()
  const start = modal().getByLabel('줄 시작 초'); const end = modal().getByLabel('줄 끝 초')
  console.log('허용 범위 안내:', (await modal().innerText()).match(/[^\n]*범위[^\n]*/g)?.slice(0, 3))
  const s = Number(await start.inputValue()); const e = Number(await end.inputValue())
  await start.fill((s + 0.1).toFixed(2)); await end.fill((e - 0.1).toFixed(2))
  await modal().getByRole('button', { name: '줄 위치 저장' }).click()
  await page.waitForTimeout(1500)
  await shot('5-timing-after-span')
  console.log('요약:', (await modal().innerText()).match(/[^\n]*(맞춰야|확인 권장)[^\n]*/g)?.slice(0, 4))
})

await step('임시 타이밍 확인 창 후 내보내기', async () => {
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await toSettingsAndExport()
  const confirm = page.getByText(/임시 타이밍입니다/)
  await confirm.waitFor({ timeout: 10_000 })
  console.log('확인 창:', await confirm.innerText())
  await shot('6-confirm-temporary')
  await page.getByRole('button', { name: /내보내기|확인|계속/ }).last().click()
  await waitFile('lyrics', '.mp4')
  console.log('가사 영상 결과:', files('lyrics'))
})

await step('노래와 다른 가사 전체 실패', async () => {
  await page.waitForTimeout(1500)
  await openExport()
  await pick('영상 (MP4)')
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await modal().getByRole('button', { name: '가사 편집' }).click().catch(() => {})
  const wrong = readFileSync(join(SYNTH, 'lyrics_extra.txt'), 'utf-8').repeat(3)
  await page.locator('#lyrics-text').fill(wrong)
  await page.waitForTimeout(800)
  await modal().getByRole('button', { name: '저장하고 정렬' }).click()
  await modal().getByText(/맞지 않는 것 같습니다|20ms 미만|정렬하지 못했습니다/).first().waitFor({ timeout: 20 * 60_000 })
  await page.waitForTimeout(1500)
  console.log('전체 실패 안내:', (await modal().innerText()).match(/[^\n]*(맞지 않는|맞추지 못|실패)[^\n]*/g)?.slice(0, 6))
  await modal().getByText(/20ms 미만|맞지 않는 것 같습니다/).first().scrollIntoViewIfNeeded()
  await shot('7-failure-notice')
  await modal().getByRole('button', { name: '정렬 기록 열기' }).first().click()
  await page.waitForTimeout(800)
  const shown = await app.evaluate(() => globalThis.__shown)
  console.log('정렬 기록 열기 경로:', shown)
  if (shown[0]) console.log('기록 첫 줄들:', readFileSync(shown[0].replace(HOME, HOME), 'utf-8').split('\n').slice(0, 10))
  await modal().getByRole('button', { name: '닫기', exact: true }).last().click()
  const closeConfirm = page.getByText(/저장하지 않은 가사/)
  if (await closeConfirm.count()) await page.getByRole('button', { name: /닫기|확인/ }).last().click()
  await page.waitForTimeout(800)
  console.log('상세 가사 상태:', (await page.locator('main').innerText()).match(/가사[^\n]*/g)?.slice(0, 3))
  await shot('8-detail-after-failure')
})

}
if (process.env.BOOTH_OLD_SONG) {
  await step('기존 곡 열기(캡처 없음)', async () => {
    if (!ONLY_OLD) await page.getByRole('button', { name: '목록으로' }).first().click()
    const rows = page.getByRole('row')
    await rows.nth(1).waitFor()
    const id = process.env.BOOTH_OLD_SONG.split('/').pop()
    console.log('목록 행 수:', await rows.count())
    // 머리글 행을 빼고, 합성 곡(제목 synth)이 아닌 행
    await page.getByRole('row').filter({ hasNotText: 'synth' }).nth(1).click()
    await page.getByRole('button', { name: '내보내기…' }).waitFor({ timeout: 30_000 })
    const text = await page.locator('main').innerText()
    console.log('기존 곡 상태 줄:', text.match(/(분리|음표|가사)[^\n]{0,30}/g)?.slice(0, 5), '/ id 일치:', existsSync(join(HOME, 'Library/Application Support/thebooth/songs', id)))
    await openExport()
    console.log('기존 곡 기본 형식 음성 선택:', await modal().getByRole('radio', { name: '음성 (MP3)' }).isChecked())
    await modal().getByRole('button', { name: '다음', exact: true }).click()
    await toSettingsAndExport()
    await waitFile('old', '.mp3')
    console.log('기존 곡 결과 파일 수:', files('old').length)
  })
}

await close()
console.log('끝')
