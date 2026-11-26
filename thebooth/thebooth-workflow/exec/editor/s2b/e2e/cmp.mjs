import { launch } from './launch.mjs'
const { app, page, close } = await launch({ home: process.env.BOOTH_HOME })
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
const RES = process.env.RES ?? '1280x720'; const [W, H] = RES.split('x').map(Number)
const BOX = process.env.BOX !== '0'
const SC = Number(process.env.SCALE ?? 1); const CW = W / SC, CH = H / SC
const TIMES = [1.5, 3.0, 4.6, 5.6, 6.5, 7.6, 9.0, 12.5]
try {
  await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]?.setContentSize(1600, 1000) })
  await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
  await page.getByText('ja-video', { exact: true }).click()
  await page.getByRole('button', { name: '← 목록' }).waitFor(); await page.waitForTimeout(3000)
  await page.getByRole('tab', { name: '화면' }).click()
  await page.getByLabel('미리보기 배경').selectOption('solid'); await page.waitForTimeout(800)
  await page.getByLabel('미리보기 해상도').selectOption(RES); await page.waitForTimeout(800)
  const boxCb = page.getByRole('checkbox', { name: '자막 박스' })
  if ((await boxCb.isChecked()) !== BOX) { await boxCb.locator('xpath=ancestor::label[1]').click(); await page.waitForTimeout(800) }
  log('dpr', await page.evaluate(() => devicePixelRatio))
  await page.evaluate(([w, h]) => { const s = document.querySelector('[data-testid=editor-monitor-stage]'); s.style.cssText += `;position:fixed;left:0;top:0;width:${w}px;height:${h}px;max-width:none;z-index:9999;border-radius:0`; window.dispatchEvent(new Event('resize')) }, [CW, CH])
  await page.waitForTimeout(2500)
  for (const t of TIMES) {
    await page.evaluate((t) => { const a = document.querySelector('audio'); a.currentTime = t; a.dispatchEvent(new Event('seeked')); a.dispatchEvent(new Event('timeupdate')) }, t)
    await page.waitForTimeout(900)
    await page.screenshot({ path: `cmp/m-${RES}-${BOX ? 'box' : 'nobox'}-${t}.png`, clip: { x: 0, y: 0, width: CW, height: CH } })
  }
  log('done')
} finally { await close() }
