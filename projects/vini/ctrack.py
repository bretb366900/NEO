import cv2,numpy as np,json,sys
# 按球衣颜色逐帧找人：python3 ctrack.py <name> <t0> <t1> <x> <y> <kit: barca|orange|green>
name,t0,t1,x,y,kit=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),float(sys.argv[5]),sys.argv[6]
def mask(im):
    h=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); H,S,V=h[...,0],h[...,1],h[...,2]
    if kit=='barca': m=(((H>=100)&(H<=135)&(S>=70)&(V<=190))|(((H>=165)|(H<=6))&(S>=90)&(V<=190)))
    elif kit=='orange': m=(H>=3)&(H<=22)&(S>=120)&(V>=110)
    elif kit=='white': m=(S<=45)&(V>=185)
    elif kit=='yellow': m=(H>=20)&(H<=34)&(S>=110)&(V>=150)
    else: m=(H>=30)&(H<=60)&(S>=110)&(V>=130)
    m=m.astype(np.uint8); m[:330]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,5),np.uint8)); return m
step=1 if t1>t0 else -1
out=[]; cx,cy=x,y-20
for k in range(round(t0*30)+1,round(t1*30)+1+step,step):
    im=cv2.imread('frames/f%05d.jpg'%k); m=mask(im)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m); best=None
    for i in range(1,n):
        xx,yy,w,h,a=st[i]
        if a<40 or h<12 or w>90: continue
        d=np.hypot(cen[i][0]-cx,(yy+h)-(cy+20))
        if d<45 and (best is None or d<best[0]): best=(d,i)
    if best:
        i=best[1]; xx,yy,w,h,a=st[i]; cx,cy=cen[i][0],yy+h-20; out.append([round((k-1)/30,4),float(xx+w/2),float(yy+h)])
F=json.load(open('feet.json')); F[name]=sorted(out); json.dump(F,open('feet.json','w')); print(name,len(out),out[:1],out[-1:])
