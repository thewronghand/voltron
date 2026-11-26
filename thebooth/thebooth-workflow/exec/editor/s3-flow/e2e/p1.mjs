import { launch, makeHome } from './launch.mjs'
const M = new URL('../media/', import.meta.url).pathname
const home = process.env.BOOTH_HOME ?? makeHome()
const { app, page, close } = await launch({ home })
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
page.on('response', (r) => { if (/preview\/video/.test(r.url()) && r.request().method() === 'POST') log('proxy 시작 요청', r.status()) })
try {
  await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, M + 'test-video-long.mp4')
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('dialog').getByText('가사(선택)').first().waitFor({ timeout: 120000 })
  log('Modal 뜸')
  await page.waitForTimeout(1500)
  await page.getByRole('dialog').last().getByRole('button', { name: '다음', exact: true }).click()
  await page.getByRole('dialog').last().getByRole('button', { name: '가사 없이 만들기' }).click()
  log('만들기 시작')
  const t = Date.now()
  while (await page.getByRole('dialog').getByText('가사(선택)').first().isVisible().catch(() => false)) { if (Date.now() - t > 30 * 60_000) throw new Error('시간 초과'); await page.waitForTimeout(2000) }
  log(`만들기 끝 ${Math.round((Date.now() - t) / 1000)}초`)
  await page.waitForTimeout(8000)
  log('실패 문구', await page.getByText(/미리보기 영상을 만들지 못했습니다/).count(), '진행 중 문구', await page.getByText(/미리보기 영상/).allInnerTexts())
  await page.screenshot({ path: 'shots2/p1-after.png' })
} finally { await close() }
