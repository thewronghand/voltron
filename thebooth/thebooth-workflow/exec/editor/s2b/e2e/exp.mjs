import { launch } from './launch.mjs'
const { app, page, close } = await launch({ home: process.env.BOOTH_HOME })
const modal = () => page.getByRole('dialog').last()
try {
  await page.getByText('곡 보관함').first().waitFor({ timeout: 120000 })
  await page.getByRole('button', { name: /‘ja-video’ 내보내기/ }).click()
  await modal().getByText('출력 형식').waitFor()
  await modal().locator('input[name=export-format][value=mp4]').check({ force: true })
  await modal().getByRole('button', { name: '다음', exact: true }).click()
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }) }, new URL('./out6/', import.meta.url).pathname)
  const pick = modal().getByRole('button', { name: '폴더 선택' }); if (await pick.isVisible().catch(() => false)) { await pick.click(); await page.waitForTimeout(500) }
  console.log('요약', (await modal().innerText()).split('\n').filter((l) => /×|루비|카드|카운트/.test(l)).join(' | '))
  await page.screenshot({ path: 'shots2/exp-settings.png' })
  await modal().getByRole('button', { name: '내보내기', exact: true }).click()
  await page.getByText('만들어진 파일').first().waitFor({ timeout: 600000 })
  console.log('done')
} finally { await close() }
