// 동작 동일성 캡처용 실행기: 빌드한 렌더러(out/renderer)를 로컬 서버로 서빙하고 개발 모드 Electron을 임시 HOME으로 띄운다.
// 곡·모델은 실제 사용자 데이터의 APFS 복제본(cp -c, 원본과 블록 공유·쓰기 분리)을 임시 HOME에 두고 쓴다 — 원본은 건드리지 않는다.
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'

const { _electron: electron } = await import(process.env.PW_CORE ?? 'playwright-core')

export const SONG_ID = process.env.SONG_ID ?? '20261118-a19294'
const REAL_DATA = join(homedir(), 'Library/Application Support/thebooth')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm', '.png': 'image/png', '.json': 'application/json' }

function serveRenderer(app) {
  const root = join(app, 'out/renderer')
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^\/+/, '') || 'index.html'
    const file = join(root, path)
    if (!file.startsWith(root) || !existsSync(file)) { res.writeHead(404).end(); return }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file))
  })
  // 포트를 고정해 렌더러 출처(origin)가 실행마다 같게 한다(localStorage 등 출처별 저장소가 갈리지 않게)
  return new Promise((resolve) => server.listen(Number(process.env.RENDERER_PORT ?? 47321), '127.0.0.1', () => resolve(server)))
}

/** 임시 HOME: 곡 하나와 모델 폴더를 APFS 복제(cp -c)로 넣는다. Electron 데이터·설정·최근 목록은 비어 있다(첫 실행 상태). */
export function makeHome() {
  // 경로를 고정한다(화면에 보이는 폴더 경로가 실행마다 같게). 이전 실행이 남긴 것은 지우고 새로 만든다.
  const home = join(tmpdir(), 'booth-quality-home')
  rmSync(home, { recursive: true, force: true })
  mkdirSync(join(home, 'Documents'), { recursive: true })
  const data = join(home, 'Library/Application Support/thebooth')
  mkdirSync(join(data, 'songs'), { recursive: true })
  mkdirSync(join(home, 'Library/Caches/thebooth'), { recursive: true })
  const song = join(REAL_DATA, 'songs', SONG_ID)
  if (!existsSync(join(song, 'song.json'))) throw new Error(`곡 데이터 없음: ${song}`)
  execFileSync('cp', ['-cR', song, join(data, 'songs', SONG_ID)])
  if (existsSync(join(REAL_DATA, 'models'))) execFileSync('cp', ['-cR', join(REAL_DATA, 'models'), join(data, 'models')])
  return home
}

// macOS의 app.getPath('documents')는 HOME 환경변수를 따르지 않고 실제 사용자 문서 폴더를 준다(실측: 기본 프로젝트 폴더가
// ~/Documents/thebooth로 잡혀 실제 문서 폴더에 폴더가 생겼다. NODE_OPTIONS --require로 미리 바꾸기는 먹지 않았다).
// 실행 직후 main에서 임시 HOME의 Documents로 바꾸고, 렌더러를 다시 읽어 폴더 제안값을 새로 받게 한다.
export async function launch({ app, home }) {
  const require = createRequire(join(app, 'package.json'))
  const electronPath = require('electron')
  const server = await serveRenderer(app)
  const env = { ...process.env, HOME: home, UV_CACHE_DIR: join(homedir(), '.cache/uv'), ELECTRON_RENDERER_URL: `http://127.0.0.1:${server.address().port}`, TZ: 'Asia/Seoul', LANG: 'ko_KR.UTF-8' }
  const electronApp = await electron.launch({ executablePath: electronPath, args: ['.', '--force-device-scale-factor=1', '--force-color-profile=srgb', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--mute-audio'], cwd: app, env })
  const errors = []
  electronApp.process().stderr?.on('data', (d) => { if (/Error|Traceback/.test(String(d))) { errors.push(String(d).slice(0, 500)); process.stdout.write(`[main!] ${d}`) } })
  const documents = await electronApp.evaluate(({ app }, path) => { app.setPath('documents', path); return app.getPath('documents') }, join(home, 'Documents'))
  if (documents !== join(home, 'Documents')) { await electronApp.close(); server.close(); throw new Error(`문서 폴더 바꾸기 실패: ${documents}`) }
  const page = await electronApp.firstWindow()
  // 첫 로드가 끝난 뒤 다시 읽는다(첫 로드 중 reload는 main의 loadURL을 끊어 창이 닫힌다 — 실측)
  await page.waitForLoadState('load')
  await page.reload()
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text().slice(0, 500)); console.log('[console error]', m.text().slice(0, 300)) } })
  await electronApp.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w?.setContentSize(1280, 860); w?.setPosition(40, 40) })
  const close = async () => { await electronApp.close().catch(() => {}); server.close() }
  return { app: electronApp, page, errors, close }
}
