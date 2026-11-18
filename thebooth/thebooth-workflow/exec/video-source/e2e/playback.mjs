// 영상 원본 곡의 재생(추출 f32 WAV)이 앱 <audio>에서 실제로 재생·탐색되는지 확인한다.
// video.mjs가 만든 임시 HOME을 BOOTH_HOME으로 넘겨 재사용한다.
import { launch } from '../../song-library/e2e/launch.mjs'

const { page, close } = await launch({ home: process.env.BOOTH_HOME })
await page.getByRole('cell', { name: '합성 영상' }).first().click()
await page.getByRole('tab', { name: '가사' }).click()
await page.getByRole('button', { name: '타이밍으로' }).click()
await page.locator('audio').waitFor({ state: 'attached', timeout: 30_000 })
const result = await page.evaluate(async () => {
  const audio = document.querySelector('audio')
  if (!audio) return { error: 'audio 요소 없음' }
  const kind = new URL(audio.src).searchParams.get('kind')
  await new Promise((resolve) => { if (audio.readyState >= 1) resolve(null); else audio.addEventListener('loadedmetadata', () => resolve(null), { once: true }) })
  audio.muted = true
  await audio.play()
  await new Promise((r) => setTimeout(r, 1500))
  const played = audio.currentTime
  audio.currentTime = 120
  await new Promise((r) => setTimeout(r, 1000))
  const sought = audio.currentTime
  audio.pause()
  return { kind, duration: audio.duration, played, sought, error: audio.error?.message ?? null }
})
console.log(JSON.stringify(result))
await close()
