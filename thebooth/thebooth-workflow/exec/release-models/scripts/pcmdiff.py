import subprocess, sys
import numpy as np
def pcm(p):
    raw = subprocess.run(["ffmpeg","-v","error","-i",p,"-f","f32le","-ac","2","-"],capture_output=True,check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)
for f in ("a.mp3","a-vocals.mp3"):
    m, m2, b = (pcm(f"cliout/{t}-a/{f}") for t in ("main","main2","branch"))
    for name,(x,y) in {"main-main2":(m,m2),"main-branch":(m,b),"main2-branch":(m2,b)}.items():
        d = x-y
        print(f"{f} {name}: 최대 {np.abs(d).max():.2e} RMS {np.sqrt((d**2).mean()):.2e} (신호 RMS {np.sqrt((x**2).mean()):.2e})")
