import cv2,numpy as np,json,sys,os
# 从躯干跟踪点往下找鞋底：python3 shoe.py src_name dst_name [halfw] [maxdown]
src,dst=sys.argv[1],sys.argv[2]; hw=int(sys.argv[3]) if len(sys.argv)>3 else 22; md=int(sys.argv[4]) if len(sys.argv)>4 else 90
F=json.load(open('feet.json')); out=[]
for t,x,y in F[src]:
    im=cv2.imread('frames/f%05d.jpg'%(round(t*30)+1)); h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV)
    x0,x1=int(x-hw),int(x+hw); y0=int(y-4); win=h[y0:y0+md,x0:x1]
    grass=(win[...,0]>=28)&(win[...,0]<=95)&(win[...,1]>=50)
    cnt=(~grass).sum(1); gap=0; last=0
    for r in range(len(cnt)):
        if cnt[r]>=3: last=r; gap=0
        else:
            gap+=1
            if gap>=3: break
    rows=np.nonzero(~grass[max(0,last-3):last+1])[1]
    cx=x0+rows.mean() if len(rows) else x
    out.append([t,float(cx),float(y0+last+1)])
F[dst]=out; json.dump(F,open('feet.json','w')); print(dst,[[round(a,2),int(b),int(c)] for a,b,c in out[::10]])
