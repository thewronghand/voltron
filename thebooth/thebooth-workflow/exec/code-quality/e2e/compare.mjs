// before/after 두 캡처 폴더 비교: 이미지(같은 바이트인지, 다르면 다른 픽셀 수), 영역별 텍스트, 프레임 통계를 표로 낸다.
// 사용: node compare.mjs <A 폴더> <B 폴더> [--threshold=0]
// 종료 코드: 0 = 이미지·텍스트 모두 같음, 1 = 차이 있음(표 확인), 2 = 사용법 오류
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { diffPng } from './png.mjs'

const [A, B] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const threshold = Number(process.argv.find((a) => a.startsWith('--threshold='))?.split('=')[1] ?? 0)
if (!A || !B) { console.error('사용: node compare.mjs <A 폴더> <B 폴더> [--threshold=0]'); process.exit(2) }
const readJson = (dir, name) => existsSync(join(dir, name)) ? JSON.parse(readFileSync(join(dir, name), 'utf8')) : null

let differences = 0
// 이미지
const pngs = [...new Set([...readdirSync(A), ...readdirSync(B)].filter((n) => n.endsWith('.png')))].sort()
console.log(`## 이미지 (${A} vs ${B}, 채널 차이 > ${threshold}을 다른 픽셀로 셈)\n`)
console.log('| 파일 | 결과 | 다른 픽셀 | 비율 | 차이 상자 [x0,y0,x1,y1] |')
console.log('|---|---|---:|---:|---|')
for (const name of pngs) {
  const left = join(A, name); const right = join(B, name)
  if (!existsSync(left) || !existsSync(right)) { differences++; console.log(`| ${name} | ${existsSync(left) ? 'B에 없음' : 'A에 없음'} | | | |`); continue }
  const a = readFileSync(left); const b = readFileSync(right)
  if (a.equals(b)) { console.log(`| ${name} | 같은 바이트 | 0 | 0 | |`); continue }
  const result = diffPng(a, b, threshold)
  if (result.sizeMismatch) { differences++; console.log(`| ${name} | 크기 다름 ${result.sizeMismatch} | | | |`); continue }
  if (result.diffPixels > 0) differences++
  console.log(`| ${name} | ${result.diffPixels ? '다름' : threshold > 0 ? `기준(${threshold}) 이하 차이만` : '바이트만 다름(픽셀 같음)'} | ${result.diffPixels} | ${(result.diffPixels / result.total * 100).toFixed(3)}% | ${result.box ? JSON.stringify(result.box) : ''} |`)
}

// 텍스트
const ta = readJson(A, 'texts.json') ?? {}; const tb = readJson(B, 'texts.json') ?? {}
console.log('\n## 영역별 텍스트\n')
console.log('| 단계 | 영역 | 결과 |')
console.log('|---|---|---|')
const textDetails = []
for (const stepName of [...new Set([...Object.keys(ta), ...Object.keys(tb)])].sort()) {
  const sa = ta[stepName] ?? {}; const sb = tb[stepName] ?? {}
  for (const region of [...new Set([...Object.keys(sa), ...Object.keys(sb)])]) {
    const va = JSON.stringify(sa[region] ?? null); const vb = JSON.stringify(sb[region] ?? null)
    if (va === vb) { console.log(`| ${stepName} | ${region} | 같음 |`); continue }
    differences++
    console.log(`| ${stepName} | ${region} | **다름** |`)
    const la = String(sa[region] ?? '').split('\n'); const lb = String(sb[region] ?? '').split('\n')
    const lines = []
    for (let i = 0; i < Math.max(la.length, lb.length); i++) if (la[i] !== lb[i]) lines.push(`  ${i + 1}: A=${JSON.stringify(la[i] ?? null)} B=${JSON.stringify(lb[i] ?? null)}`)
    textDetails.push(`- ${stepName} / ${region}\n${lines.slice(0, 10).join('\n')}${lines.length > 10 ? `\n  … ${lines.length - 10}줄 더` : ''}`)
  }
}
if (textDetails.length) console.log(`\n텍스트 차이 상세:\n${textDetails.join('\n')}`)

// 프레임 통계
const fa = readJson(A, 'frames.json'); const fb = readJson(B, 'frames.json')
console.log('\n## 재생 중 rAF 간격 (ms)\n')
console.log('| 항목 | A | B |')
console.log('|---|---:|---:|')
for (const key of ['seconds', 'frames', 'meanMs', 'p50Ms', 'p95Ms', 'p99Ms', 'maxMs', 'over33ms', 'over50ms', 'positionAfterPause']) console.log(`| ${key} | ${fa?.[key] ?? '-'} | ${fb?.[key] ?? '-'} |`)

// 실행 정보
const ra = readJson(A, 'run.json'); const rb = readJson(B, 'run.json')
console.log('\n## 실행 정보\n')
console.log(`- A: 커밋 ${ra?.commit} (src 변경 ${ra?.dirty ? '있음' : '없음'}), 빠진 단계 ${ra?.missing?.length ?? '-'}, 불안정 캡처 ${Object.entries(ra?.shots ?? {}).filter(([, v]) => !v.stable).map(([k]) => k).join(', ') || '없음'}`)
console.log(`- B: 커밋 ${rb?.commit} (src 변경 ${rb?.dirty ? '있음' : '없음'}), 빠진 단계 ${rb?.missing?.length ?? '-'}, 불안정 캡처 ${Object.entries(rb?.shots ?? {}).filter(([, v]) => !v.stable).map(([k]) => k).join(', ') || '없음'}`)
console.log(`\n차이 항목 ${differences}개`)
process.exit(differences ? 1 : 0)
