// 3단계 확인용 곡 준비: 가사 있는 시험 영상 + 가사 없는 6분 시험 음원을 임시 HOME 보관함에 만든다
// 사용: PW_CORE=... BOOTH_HOME=<임시 HOME> MEDIA=<시험 미디어 폴더> node setup.mjs
import { launch, makeHome } from './launch.mjs'
import { readFileSync } from 'node:fs'
const M = process.env.MEDIA
const home = process.env.BOOTH_HOME ?? makeHome()
console.log('HOME', home)
const { app, page, close } = await launch({ home })
page.setDefaultTimeout(60_000)
const modal = () => page.getByRole('dialog').last()
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
async function add(file) {
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, file)
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('dialog').getByText('가사(선택)').first().waitFor()
  await modal().getByRole('button', { name: '다음', exact: true }).click()
}
async function waitEnd() {
  const t = Date.now()
  while (await page.getByRole('dialog').getByText('가사(선택)').first().isVisible().catch(() => false)) {
    if (Date.now() - t > 40 * 60_000) throw new Error('시간 초과')
    await page.waitForTimeout(2000)
  }
  await page.getByText(/분리 완료 · 음표 완료/).first().waitFor({ timeout: 40 * 60_000 })
  log(`만들기 끝 ${Math.round((Date.now() - t) / 1000)}초`)
}
try {
  await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
  if (process.env.ONLY === 'loud') {
    await add(M + (process.env.FILE ?? '/test-loud.mp3')); await modal().getByRole('button', { name: '가사 없이 만들기' }).click(); await waitEnd()
    await page.getByRole('button', { name: '← 목록' }).click(); await page.getByText('곡 보관함').first().waitFor(); log('완료'); process.exit(0)
  }
  await add(M + '/test-video.mp4')
  await modal().locator('textarea').first().fill(readFileSync(M + '/lyrics.txt', 'utf8'))
  await modal().locator('#lyrics-language').click(); await page.getByRole('option', { name: '한국어' }).click()
  await page.waitForTimeout(800)
  await modal().getByRole('button', { name: /^만들기$|저장하고 만들기/ }).first().click()
  await waitEnd()
  await page.getByRole('button', { name: '← 목록' }).click(); await page.getByText('곡 보관함').first().waitFor()
  await add(M + '/test-long.mp3')
  await modal().getByRole('button', { name: '가사 없이 만들기' }).click()
  await waitEnd()
  await page.getByRole('button', { name: '← 목록' }).click(); await page.getByText('곡 보관함').first().waitFor()
  log('완료')
} finally { await close() }
