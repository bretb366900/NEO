#!/bin/bash
# mktrack.sh NAME REF START END : 以 REF 帧像素为参考，向前到 START、向后到 END
P=/home/user/NEO/projects/u17; T=/home/user/skills/video-motion-mimic/scripts/track_pixels.py
python3 $T $P ${1}_b $2 $3 && python3 $T $P ${1}_f $2 $4 && python3 - "$1" <<'PY'
import json,sys
n=sys.argv[1]; p='/home/user/NEO/projects/u17/data.json'; D=json.load(open(p)); T=D['tracks']
b=T.pop(n+'_b'); f=T.pop(n+'_f')
H=b['H'][::-1][:-1]+f['H'] if b['t0']<f['t0'] else None
# b is stored ascending already (idx sorted) -> b covers START..REF, f covers REF..END
H=b['H'][:-1]+f['H']
T[n]={'t0':b['t0'],'fps':30,'H':H,'players':{},'pixel':True}
json.dump(D,open(p,'w')); print(n,b['t0'],len(H))
PY
