# 믹서·키·가이드

## 키를 바꿀 때 여러 트랙을 모두 받은 뒤 한 번에 바꾼다
- 결정: 재생 중 키를 바꾸면 필요한 트랙(MR·보컬·켜진 가이드)을 모두 받은 뒤 한 번에 교체한다. 가이드가 켜져 있으면 같은 키로 함께 바꾸고, 꺼져 있으면 켤 때 그 키로 받는다.
- 이유: 재생 중에 키가 섞여 들리지 않게.
- 관련 코드: `app/src/renderer/src/features/editor/mixerEngine.ts` `MixerEngine.replaceTracks`, `app/src/renderer/src/features/editor/useMixer.ts` `applyKey`.

## 편집기 재생은 곡 전체를 최종 키로 만든 트랙을 쓴다
- 결정: 고른 키를 들으려면 곡 전체를 최종 키(total)로 바꾼 트랙을 사이드카에 만들어 편집기 재생에 쓴다. 사이드카는 키별로 캐시한다.
- 이유: 처음 만드는 키는 시간이 걸리고, 만든 결과는 내보내기에서도 다시 쓴다.
- 관련 코드: `useMixer.ts` `hearKey`, `applyKey`, `chooseReadyKey`, `app/src/renderer/src/lib/api.ts`(semitones 요청).

## 음표가 사라져도 저장된 가이드 켜기 값은 그대로 둔다
- 결정: 음표가 없어지면 켜져 있던 가이드 상태를 실제 트랙과 맞추되, 저장된 켜기 값은 바꾸지 않는다.
- 이유: 다시 만들어 음표가 생기면 돌아오고, 그 전에 내보내면 내보내기 화면이 음표가 필요하다고 알린다.
- 관련 코드: `useMixer.ts` `useMixer`(guideRevision).

## 이번에 저장한 항목만 실패 기록에서 지운다
- 결정: 믹서 설정(가이드 켜기·키) 저장이 성공하면 그 항목만 실패 기록에서 지운다.
- 이유: 다른 항목의 실패는 다시 시도할 수 있게 남긴다.
- 관련 코드: `useMixer.ts` `saveMixer`, `failedMixer`.

## 편집기를 닫으면 저장 실패 기록을 비운다
- 결정: 편집기가 숨겨지면 실패 기록을 비우고, 다음에 열 때는 트랙 조작을 기본값으로 시작한다.
- 이유: 다시 열 때는 저장된 값으로 시작하므로 이전 저장 실패를 다시 시도하지 않는다.
- 관련 코드: `useMixer.ts` `useMixer`(visible이 false일 때의 effect), `failedMixer`.

## 꺼진 가이드는 음량·뮤트·솔로를 흐리게 둔다
- 결정: 가이드가 꺼져 있으면 가이드 줄의 음량·뮤트·솔로를 흐리게 그린다.
- 이유: 켜진 것으로 보이지 않게.
- 관련 코드: `app/src/renderer/src/features/editor/Mixer.tsx` `Mixer`.

## 디코드 직전에 전달 객체의 원본 참조를 비운다
- 결정: 받은 음원 데이터를 디코드할 때 `decodeAudioData` 호출 전에 전달 객체(PlaybackData)의 data를 빈 버퍼로 바꾼다. 원본을 잡은 지역 참조는 호출이 끝나면 비운다.
- 이유: 전달 객체에도 원본이 남지 않게.
- 관련 코드: `mixerEngine.ts` `MixerEngine.decode`.
