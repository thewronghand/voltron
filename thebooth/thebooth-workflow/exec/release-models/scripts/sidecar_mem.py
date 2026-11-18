"""실제 사이드카(thebooth serve)에 만들기를 두 번 넣고 서버 프로세스 메모리를 잰다.

인자: 소스 폴더(PYTHONPATH), 음원, 가사 파일, 작업 폴더
임시 HOME에 모델 폴더만 링크해 실제 곡 보관함·캐시는 건드리지 않는다.
두 번째 곡은 메타데이터만 바꾼 사본이라 캐시를 타지 않고 분리부터 다시 돈다.
"""

import ctypes
import json
import os
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

CODE = Path("/Users/euihyeon/dev/voltron-personal/thebooth/thebooth-code")
REAL_MODELS = Path.home() / "Library/Application Support/thebooth/models"
TOKEN = "t" * 40
PORT = int(os.environ.get("MEM_PORT", "18765"))  # 연달아 돌리면 직전 서버가 포트를 쥐고 있을 수 있다
GB = 1024**3
_libproc = ctypes.CDLL("/usr/lib/libproc.dylib")


def footprint(pid: int) -> float:
    buf = (ctypes.c_uint64 * 40)()
    if _libproc.proc_pid_rusage(pid, 0, ctypes.byref(buf)) != 0:
        return 0.0
    return buf[9] / GB


def call(method: str, path: str, body: dict | None = None) -> dict:
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        f"http://127.0.0.1:{PORT}{path}",
        data=data,
        method=method,
        headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read() or b"{}")


src, song, lyrics, work = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4])
shutil.rmtree(work, ignore_errors=True)
home = work / "home"
(home / "Library/Application Support/thebooth").mkdir(parents=True)
(home / "Library/Application Support/thebooth/models").symlink_to(REAL_MODELS)
copy = work / "copy.mp3"
subprocess.run(
    ["ffmpeg", "-v", "error", "-i", str(song), "-c", "copy", "-metadata", "comment=memtest", str(copy)],
    check=True,
)

env = {**os.environ, "HOME": str(home), "PYTHONPATH": str(src), "THEBOOTH_TOKEN": TOKEN}
proc = subprocess.Popen(
    [str(CODE / ".venv/bin/python"), "-c", "from thebooth.cli import app; app()", "serve", "--port", str(PORT)],
    env=env,
    stdin=subprocess.PIPE,  # 사이드카는 stdin이 닫히면 앱이 꺼진 것으로 보고 종료한다
    stdout=open(work / "server.out", "w"),
    stderr=open(work / "server.err", "w"),
)
peak = [0.0]
stop = False


def poll() -> None:
    while not stop:
        peak[0] = max(peak[0], footprint(proc.pid))
        time.sleep(0.25)


try:
    for _ in range(120):
        try:
            call("GET", "/health")
            break
        except Exception:  # noqa: BLE001
            time.sleep(0.5)
    threading.Thread(target=poll, daemon=True).start()
    print(f"소스 {src}")
    print(f"서버 시작 직후 {footprint(proc.pid):.1f}GB")
    for run, path in enumerate((song, copy), start=1):
        song_id = call("POST", "/songs", {"source_path": str(path)})["id"]
        call("PUT", f"/songs/{song_id}/lyrics", {"lyrics_path": str(lyrics), "lyrics_lang": "ko"})
        call("PATCH", f"/songs/{song_id}", {"make_settings": {"model_id": "melband-roformer"}})
        peak[0] = 0.0
        started = time.time()
        job_id = call("POST", f"/songs/{song_id}/make")["job_id"]
        while True:
            state = call("GET", f"/jobs/{job_id}")
            if state["status"] in ("done", "failed", "cancelled"):
                break
            time.sleep(1)
        time.sleep(3)
        print(
            f"{run}번째 만들기: {state['status']} / {time.time() - started:.0f}초 / "
            f"최대 {peak[0]:.1f}GB / 끝난 뒤 {footprint(proc.pid):.1f}GB",
            flush=True,
        )
finally:
    stop = True
    proc.terminate()
    proc.wait(30)
