import { launch, makeHome } from './launch.mjs'
import { readFileSync } from 'node:fs'
const M = new URL('../media/', import.meta.url).pathname
const home = process.env.BOOTH_HOME ?? makeHome()
console.log('HOME', home)
const { app, page, close } = await launch({ home })
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const modal = () => page.getByRole('dialog').last()
try {
  await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, M + 'ja-video.mp4')
  await page.getByRole('button', { name: '추가', exact: true }).click()
  await page.getByRole('dialog').getByText('가사(선택)').first().waitFor()
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await modal().locator('textarea').first().fill(readFileSync(M + 'ja-three.txt', 'utf8'))
  await page.waitForTimeout(1500)
  const rubyBox = modal().getByText('루비 처리').first()
  await rubyBox.click(); await page.waitForTimeout(1500)
  await page.screenshot({ path: 'shots2/ruby-1-paste.png' })
  await modal().getByRole('button', { name: '다음 · 루비 확인' }).click(); await page.waitForTimeout(800)
  for (let i = 0; i < 10; i++) { const b = modal().getByRole('button', { name: /이 블록의 추정 확인/ }).first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(300) }
  await page.screenshot({ path: 'shots2/ruby-2-confirm.png' })
  await modal().getByRole('button', { name: '만들기', exact: true }).last().click(); log('만들기 시작')
  const t = Date.now()
  while (await page.getByRole('dialog').getByText('가사(선택)').first().isVisible().catch(() => false)) { if (Date.now() - t > 20 * 60_000) throw new Error('시간 초과'); if (await modal().getByRole('button', { name: '편집기로' }).isVisible().catch(() => false)) { await page.screenshot({ path: 'shots2/ruby-3-fail.png' }); throw new Error('정렬 실패') } await page.waitForTimeout(2000) }
  log('만들기 끝'); await page.waitForTimeout(3000)
  // 가수
  const artist = page.getByRole('button', { name: /가수/ }).first()
  await artist.click(); await page.keyboard.type('시험 가수'); await page.keyboard.press('Enter'); await page.waitForTimeout(800)
  await page.getByRole('tab', { name: '화면' }).click(); await page.waitForTimeout(500)
  await page.screenshot({ path: 'shots2/ruby-4-screen-tab.png' })
  log('song id', await page.evaluate(() => location.href))
} finally { await close() }
