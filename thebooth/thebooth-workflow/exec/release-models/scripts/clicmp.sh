#!/bin/zsh
# main 소스와 브랜치 소스로 같은 CLI 명령을 돌려 출력 바이트를 비교한다.
# 매 실행마다 임시 HOME(모델 폴더만 링크)으로 캐시를 비워 분리부터 다시 돈다.
# 인자: 음원 경로, 가사 파일
S=/private/tmp/claude-501/-Users-euihyeon-dev-voltron-personal/9e3bdbd1-4399-479f-bf73-3c31932443b1/scratchpad
CODE=/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code
SONG="$1"
LYRICS="$2"
REAL_MODELS="$HOME/Library/Application Support/thebooth/models"

run() {
  local tag=$1 src=$2 combo=$3
  shift 3
  local home=$S/clihome/$tag-$combo out=$S/cliout/$tag-$combo
  rm -rf $home $out
  mkdir -p "$home/Library/Application Support/thebooth" $out
  ln -s "$REAL_MODELS" "$home/Library/Application Support/thebooth/models"
  (cd $out && HOME=$home PYTHONPATH=$src $CODE/.venv/bin/python -c 'import sys, thebooth; print(thebooth.__file__, file=sys.stderr); from thebooth.cli import app; app()' make "$SONG" "$@" > $out/stdout.txt 2> $out/stderr.txt)
  echo "$tag $combo EXIT=$?"
}

for tag in main branch; do
  if [[ $tag == main ]]; then src=$S/mainsrc/src; else src=$CODE/src; fi
  run $tag $src a -o a.mp3 --vocals a-vocals.mp3
  run $tag $src b -m melband-roformer --guide --pitch rmvpe --lyrics "$LYRICS" --lyrics-lang ko --video b.mp4 -o b.mp3
done
