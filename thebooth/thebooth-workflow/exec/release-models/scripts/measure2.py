"""만들기 한 번을 한 프로세스에서 돌리며 단계별 최대 메모리를 잰다 (앱 사이드카와 같은 조건).

잰 값: 메모리 사용량(phys_footprint — 활성 상태 보기의 '메모리'와 같은 기준), RSS, MPS 드라이버 할당량.
"""

import ctypes
import os
import sys
import tempfile
import threading
import time
from pathlib import Path

import torch

from thebooth import paths, pipeline
from thebooth.progress import NullProgress

_libproc = ctypes.CDLL("/usr/lib/libproc.dylib")
GB = 1024**3


def footprint() -> tuple[float, float]:
    buf = (ctypes.c_uint64 * 40)()
    _libproc.proc_pid_rusage(os.getpid(), 0, ctypes.byref(buf))
    # rusage_info_v0: uuid(16바이트=2칸) 뒤로 7번째가 resident_size, 8번째가 phys_footprint
    return buf[9] / GB, buf[8] / GB


def mps() -> float:
    try:
        return torch.mps.driver_allocated_memory() / GB
    except Exception:  # noqa: BLE001
        return 0.0


class Meter(NullProgress):
    def __init__(self) -> None:
        self.stage_name = "준비"
        self.peaks: dict[str, list[float]] = {}
        self.order: list[str] = []
        self.started = time.time()
        self.stop = False
        threading.Thread(target=self._poll, daemon=True).start()

    def stage(self, name: str, total: int | None = None) -> None:
        self.sample()
        self.stage_name = name

    def message(self, text: str) -> None:
        print(f"[{time.time() - self.started:6.0f}s] {text[:80]}", file=sys.stderr, flush=True)

    def sample(self) -> None:
        fp, rss = footprint()
        peak = self.peaks.get(self.stage_name)
        if peak is None:
            self.order.append(self.stage_name)
            peak = self.peaks[self.stage_name] = [0.0, 0.0, 0.0, time.time()]
        peak[0], peak[1], peak[2] = max(peak[0], fp), max(peak[1], rss), max(peak[2], mps())

    def _poll(self) -> None:
        while not self.stop:
            self.sample()
            time.sleep(0.25)


song, lyrics, model_id, out = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], Path(sys.argv[4])
for run in (1, 2):
    meter = Meter()
    with tempfile.TemporaryDirectory() as cache:
        pipeline.make(
            song,
            out / f"mr{run}.mp3",
            0,
            models_root=paths.models_dir(),
            cache_root=Path(cache),
            model_id=model_id,
            guide=True,
            lyrics=lyrics,
            lyrics_lang="ko",
            video_output=out / f"out{run}.mp4",
            progress=meter,
        )
    meter.stop = True
    meter.sample()
    print(f"== {run}번째 실행: 모델 {model_id} / {time.time() - meter.started:.0f}초")
    print(f"{'단계':<14}{'메모리GB':>9}{'RSS GB':>8}{'MPS GB':>8}")
    for name in meter.order:
        fp, rss, gpu, _ = meter.peaks[name]
        print(f"{name:<14}{fp:>9.1f}{rss:>8.1f}{gpu:>8.1f}")
    fp, rss = footprint()
    print(f"{'끝난 뒤(잔류)':<14}{fp:>9.1f}{rss:>8.1f}{mps():>8.1f}", flush=True)
