import json,cv2,sys
from feet import frames
tr=json.load(open('tracks.json'));tiles=[]
for key in sys.argv[1:]:
    pts=tr[key];sel=pts[::max(1,len(pts)//6)][:6]
    fr=dict((round(t,3),f) for t,f in frames('src.webm',pts[0][0],pts[-1][0]))
    for t,x,y,hx,hy in sel:
        f=fr[min(fr,key=lambda k:abs(k-t))].copy();x,y=int(x),int(y)
        hx,hy=int(hx),int(hy);cv2.circle(f,(hx,hy),2,(255,255,0),-1);cv2.circle(f,(x,y),2,(0,0,255),-1);cv2.line(f,(x-8,y),(x+8,y),(0,0,255),1)
        c=f[max(0,y-50):y+15,max(0,x-35):x+35];c=cv2.resize(c,(140,130),interpolation=cv2.INTER_NEAREST)
        cv2.putText(c,f"{key} {t:.2f}",(2,10),0,.3,(0,255,255),1);tiles.append(c)
import numpy as np
rows=[np.hstack(tiles[i:i+8]+[np.zeros_like(tiles[0])]*(8-len(tiles[i:i+8]))) for i in range(0,len(tiles),8)]
cv2.imwrite('viz.png',np.vstack(rows))
