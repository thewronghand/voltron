// 3-흐름 실제 앱 확인: 곡 추가 → 편집기 + 만들기 Modal → 만들기 → 내보내기 (네 경우)
// 사용: PW_CORE=... node flow.mjs <case>  (case: voice | video | lyrics | partial | all)
import { launch, makeHome, shot } from './launch.mjs'
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const M = new URL('../media/', import.meta.url).pathname
const which = process.argv[2] ?? 'all'
const home = process.env.BOOTH_HOME ?? makeHome()
console.log('HOME', home)
const { app, page, close } = await launch({ home })
page.setDefaultTimeout(60_000)

async function nextDialog(path) {
  await app.evaluate(({ dialog }, p) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] })
  }, path)
}
const modal = () => page.getByRole('dialog').last()
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

async function waitText(re, timeout = 30 * 60_000) {
  await page.getByText(re).first().waitFor({ timeout })
}

async function addSong(file) {
  await nextDialog(file)
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('dialog').getByText('가사(선택)').first().waitFor()
  log('만들기 Modal 뜸')
}

async function makeWithoutLyrics(name) {
  await shot(page, `${name}-1-make-settings`)
  // Esc로 닫히지 않는지
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  if (!(await page.getByRole('dialog').getByText('가사(선택)').first().isVisible())) throw new Error('Esc로 만들기 Modal이 닫힘')
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await shot(page, `${name}-2-make-lyrics`)
  await modal().getByRole('button', { name: '가사 없이 만들기' }).click()
  log('만들기 시작')
}

async function makeWithLyrics(name, file) {
  await shot(page, `${name}-1-make-settings`)
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  const area = modal().locator('textarea').first()
  await area.fill(readFileSync(file, 'utf8'))
  await modal().locator('#lyrics-language').click()
  await page.getByRole('option', { name: '한국어' }).click()
  await page.waitForTimeout(800)
  await shot(page, `${name}-2-make-lyrics`)
  return area
}

async function waitMakeEnd(name) {
  // 진행 표시가 끝나면 Modal이 닫히거나(성공) 정렬 실패 안내가 뜬다
  const started = Date.now()
  for (;;) {
    const open = await page.getByRole('dialog').getByText('가사(선택)').first().isVisible().catch(() => false)
    if (!open) break
    if (await modal().getByRole('button', { name: '편집기로' }).isVisible().catch(() => false)) { log('정렬 실패 안내'); await shot(page, `${name}-3-make-alignfail`); break }
    if (await modal().getByRole('button', { name: '다음', exact: true }).isVisible().catch(() => false) && Date.now() - started > 5000) { await shot(page, `${name}-3-make-back-settings`); throw new Error('설정 단계로 돌아옴(만들기 실패)') }
    if (Date.now() - started > 40 * 60_000) throw new Error('만들기 시간 초과')
    await page.waitForTimeout(2000)
  }
  log(`만들기 끝 ${Math.round((Date.now() - started) / 1000)}초`)
  await page.waitForTimeout(1500)
  await shot(page, `${name}-4-editor`)
}

async function exportFrom(name, format, { fromEditor = true } = {}) {
  if (fromEditor) await page.getByRole('button', { name: '내보내기', exact: true }).click()
  await modal().getByText('출력 형식').first().waitFor()
  await modal().locator(`input[name=export-format][value=${format}]`).check({ force: true })
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  const pick = modal().getByRole('button', { name: '폴더 선택' })
  if (await pick.isVisible().catch(() => false)) { await nextDialog(new URL('./out4/', import.meta.url).pathname); await pick.click(); await page.waitForTimeout(800) }
  await shot(page, `${name}-5-export-settings`)
  await modal().getByRole('button', { name: '내보내기', exact: true }).click()
  log('내보내기 시작')
  const started = Date.now()
  // 임시 타이밍 확인 창
  for (;;) {
    const confirmBtn = page.getByRole('dialog').getByRole('button', { name: '내보내기', exact: true })
    if (await page.getByText(/임시 타이밍입니다/).first().isVisible().catch(() => false)) { await shot(page, `${name}-5b-unresolved-confirm`); await confirmBtn.last().click(); log('임시 타이밍 확인') }
    if (await page.getByText('만들어진 파일').first().isVisible().catch(() => false)) break
    if (await page.getByText(/내보내기 실패/).first().isVisible().catch(() => false)) { await shot(page, `${name}-6-export-fail`); throw new Error('내보내기 실패') }
    if (Date.now() - started > 20 * 60_000) throw new Error('내보내기 시간 초과')
    await page.waitForTimeout(1500)
  }
  log(`내보내기 끝 ${Math.round((Date.now() - started) / 1000)}초`)
  await shot(page, `${name}-6-export-done`)
  const files = await modal().locator('li li').allInnerTexts()
  log('파일', files)
  await modal().getByRole('button', { name: '닫기' }).first().click()
}

async function backToList() {
  await page.getByRole('button', { name: '← 목록' }).click()
  const leave = page.getByRole('dialog').getByRole('button', { name: /버리고|목록으로/ })
  if (await leave.isVisible().catch(() => false)) await leave.click()
  await page.getByText('곡 보관함').first().waitFor()
}

try {
  await page.getByText('곡 보관함').first().waitFor({ timeout: 10 * 60_000 })
  await shot(page, '0-list')
  if (which === 'voice' || which === 'all') {
    log('== 음성만')
    await addSong(join(M, 'test-voice.mp3'))
    await makeWithoutLyrics('voice')
    await waitMakeEnd('voice')
    await exportFrom('voice', 'mp3')
    await backToList()
  }
  if (which === 'video' || which === 'all') {
    log('== 가사 없는 영상')
    await addSong(join(M, 'test-video-nolyrics.mp4'))
    await makeWithoutLyrics('video')
    await waitMakeEnd('video')
    await backToList()
    // 목록 행 아이콘에서 내보내기
    await shot(page, 'video-4b-list')
    await page.getByRole('button', { name: /‘test-video-nolyrics’ 내보내기/ }).click()
    await exportFrom('video', 'mp4', { fromEditor: false })
  }
  if (which === 'lyrics' || which === 'all') {
    log('== 가사 있는 영상')
    await addSong(join(M, 'test-video.mp4'))
    await makeWithLyrics('lyrics', join(M, 'lyrics8.txt'))
    await submitLyrics('lyrics')
    await waitMakeEnd('lyrics')
    await exportFrom('lyrics', 'mp4')
    await backToList()
  }
  if (which === 'partial' || which === 'all') {
    log('== 정렬 부분 실패')
    await addSong(join(M, 'test-video-partial.mp4'))
    await makeWithLyrics('partial', join(M, 'lyrics12.txt'))
    await submitLyrics('partial')
    await waitMakeEnd('partial')
    await page.getByRole('tab', { name: '가사' }).click().catch(() => {})
    await shot(page, 'partial-4b-lyrics-tab')
    await exportFrom('partial', 'mp4')
    await backToList()
  }
  await shot(page, '9-list-end')
  log('완료')
} catch (error) {
  console.log('실패:', error.message)
  await shot(page, 'zz-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await close()
}

async function submitLyrics(name) {
  // 가사 편집기의 다음 단계(루비 확인 등)를 거쳐 '만들기'를 누른다
  for (let i = 0; i < 6; i++) {
    const make = modal().getByRole('button', { name: '만들기', exact: true })
    if (await make.isVisible().catch(() => false) && await make.isEnabled().catch(() => false)) { await shot(page, `${name}-2b-before-make`); await make.click(); log('가사 저장·만들기'); return }
    const next = modal().getByRole('button', { name: '다음', exact: true })
    if (await next.isVisible().catch(() => false) && await next.isEnabled().catch(() => false)) { await next.click(); await page.waitForTimeout(800); continue }
    await page.waitForTimeout(1000)
  }
  await shot(page, `${name}-2z-no-make`)
  throw new Error('가사 단계에서 만들기 버튼을 찾지 못함')
}
