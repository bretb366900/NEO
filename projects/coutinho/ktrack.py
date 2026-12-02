import cv2,numpy as np,json,sys,os
TOP=int(os.environ.get('TOP','270'))
# 鞋底逐帧跟踪：python3 ktrack.py name kit t0 t1 x y [key t,x,y ...]  （以上一帧位置为中心找最近的同色块；key 用来重新锚定）
name,kit,t0,t1,x,y=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]),float(sys.argv[6])
keys={}
for k in sys.argv[7:]:
    a=[float(v) for v in k.split(',')]; keys[round(a[0],2)]=np.array(a[1:])
def mask(im):
    h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); H,S,V=h[...,0],h[...,1],h[...,2]
    if kit=='yellow': m=(H>=17)&(H<=33)&(S>=100)&(V>=185)
    elif kit=='green': m=(H>=55)&(H<=90)&(S>=90)&(V>=60)&(V<=210)
    elif kit=='black': m=(V<=85)&(S<=170)
    elif kit=='red': m=(((H<=8)|(H>=170))&(S>=120)&(V>=90))
    elif kit=='white': m=(S<=40)&(V>=190)
    elif kit=='teal': m=(H>=85)&(H<=105)&(S>=60)&(V>=90)
    elif kit=='blue': m=(H>=88)&(H<=110)&(S>=90)&(V>=120)
    m=m.astype(np.uint8); m[:TOP]=0
    return cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((11,5),np.uint8))
step=1 if t1>t0 else -1; ref=np.array([x,y]); out=[]; miss=[]
for k in range(round(t0*30)+1, round(t1*30)+1+step, step):
    t=(k-1)/30; kk=[v for a,v in keys.items() if abs(a-t)<0.02]
    if kk: ref=kk[0]
    im=cv2.imread('frames/f%05d.jpg'%k); m=mask(im)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m); best=None
    for i in range(1,n):
        xx,yy,w,hh,ar=st[i]
        if ar<int(os.environ.get('AMIN','25')) or hh<10 or w>int(os.environ.get('WMAX','70')): continue
        ys,xs=np.nonzero(lab[yy:yy+hh,xx:xx+w]==i); yb=ys.max(); sel=ys>=yb-4
        p=np.array([xx+xs[sel].mean(), yy+yb+1]); d=np.linalg.norm(p-ref)
        if d<float(os.environ.get('GATE','40')) and (best is None or d<best[0]): best=(d,p)
    if best: ref=best[1]; out.append([round(t,4),float(ref[0]),float(ref[1])])
    else: miss.append(round(t,2))
F=json.load(open('feet.json')) if __import__('os').path.exists('feet.json') else {}
F[name]=sorted(out); json.dump(F,open('feet.json','w')); print(name,len(out),'miss',len(miss),miss[:12])
