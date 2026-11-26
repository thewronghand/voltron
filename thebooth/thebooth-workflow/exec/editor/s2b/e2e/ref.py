import sys, subprocess
from pathlib import Path
import numpy as np
from thebooth import library
home=Path(sys.argv[1]); C=Path(sys.argv[2]); res=sys.argv[3]; box=sys.argv[4]=='1'
W,H=map(int,res.split('x'))
root=home/"Library/Application Support/thebooth"
lib=library.Library(root/"songs", home/"Library/Caches/thebooth", root/"models")
sid=[s["id"] for s in lib.list() if s.get("title")=="ja-video"][0]
song=lib.read(sid); d=song.export_defaults
ass,_,probs=lib.preview_subtitles(sid,res,box,60,[],d.ruby,d.title_card,d.countdown)
tag=f"{res}-{'box' if box else 'nobox'}"
(C/f"ref-{tag}.ass").write_text(ass)
FF=str(Path.home()/"Library/Application Support/thebooth/models/ffmpeg-macos-arm64/ffmpeg")
TIMES=[1.5,3.0,4.6,5.6,6.5,7.6,9.0,12.5]
def raw(cmd):
    return np.frombuffer(subprocess.run(cmd,capture_output=True,check=True).stdout,dtype=np.uint8).reshape(H,W,3).astype(int)
print("tag      t     >16%    >48%   max  inkbox(mon)          inkbox(ref)")
for t in TIMES:
    ref=raw([FF,"-v","error","-f","lavfi","-i",f"color=c=0x101418:s={W}x{H}:r=30:d=20","-vf",f"format=yuv444p,ass={C/f'ref-{tag}.ass'},format=rgb24","-ss",str(t),"-frames:v","1","-f","rawvideo","-pix_fmt","rgb24","-"])
    mon=raw([FF,"-v","error","-i",str(C/f"m-{tag}-{t:g}.png"),"-f","rawvideo","-pix_fmt","rgb24","-"])
    diff=np.abs(ref-mon).max(axis=2)
    def ink(a):
        m=(np.abs(a-np.array([0x10,0x14,0x18])).max(axis=2)>40)
        ys,xs=np.nonzero(m)
        return (xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else None
    print(f"{tag} {t:5} {100*(diff>16).mean():7.3f} {100*(diff>48).mean():7.3f} {diff.max():4} {ink(mon)} {ink(ref)}")
