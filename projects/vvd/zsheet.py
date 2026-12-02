import cv2,numpy as np,sys,json
# python3 zsheet.py out.jpg w h scale "t,cx,cy;t,cx,cy;..."   (crop centred on cx,cy; grid every 20px labelled abs)
out,w,h,sc=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4])
items=[[float(v) for v in s.split(',')] for s in sys.argv[5].split(';')]
ims=[]
for t,cx,cy in items:
    im=cv2.imread('/home/user/NEO/projects/vvd/frames/f%05d.jpg'%(round(t*30)+1))
    x0,y0=int(cx-w/2),int(cy-h/2); c=im[max(0,y0):y0+h,max(0,x0):x0+w]; c=cv2.copyMakeBorder(c,0,h-c.shape[0],0,w-c.shape[1],0)
    c=cv2.resize(c,(int(w*sc),int(h*sc)),interpolation=cv2.INTER_CUBIC)
    st=20 if w<=300 else 50
    for X in range((x0//st+1)*st,x0+w,st):
        u=int((X-x0)*sc); cv2.line(c,(u,0),(u,c.shape[0]),(255,255,255) if X%100==0 else (140,140,140),1)
        if X%100==0 or st==20 and X%40==0: cv2.putText(c,str(X),(u+2,12),0,0.38,(0,255,255),1)
    for Y in range((y0//st+1)*st,y0+h,st):
        v=int((Y-y0)*sc); cv2.line(c,(0,v),(c.shape[1],v),(255,255,255) if Y%100==0 else (140,140,140),1)
        if Y%100==0 or st==20 and Y%40==0: cv2.putText(c,str(Y),(2,v-2),0,0.38,(0,255,255),1)
    cv2.putText(c,'%.2f'%t,(4,c.shape[0]-6),0,0.6,(0,0,255),2); ims.append(c)
n=len(ims); cols=min(6,n); rows=(n+cols-1)//cols
while len(ims)<rows*cols: ims.append(np.zeros_like(ims[0]))
cv2.imwrite(out,np.vstack([np.hstack(ims[r*cols:(r+1)*cols]) for r in range(rows)]))
