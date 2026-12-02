import cv2,numpy as np,json,sys,os
# python3 headtrack.py name t0 t1 x,y,w,h   （t0 帧给框；向 t1 逐帧 CSRT；输出每帧 [秒, 框中心x, 框顶y]，写入 heads.json[name]，与已有同名数据合并）
name,t0,t1=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); box=tuple(int(v) for v in sys.argv[4].split(','))
fr=lambda k: cv2.imread('frames/f%05d.jpg'%k)
k0,k1=round(t0*30)+1,round(t1*30)+1; step=1 if k1>k0 else -1
tr=cv2.TrackerCSRT_create(); tr.init(fr(k0),box); out=[[round((k0-1)/30,4),box[0]+box[2]/2,box[1],box[1]+box[3]]]
for k in range(k0+step,k1+step,step):
    ok,b=tr.update(fr(k))
    if not ok: print('lost at',(k-1)/30); break
    out.append([round((k-1)/30,4),b[0]+b[2]/2,b[1],b[1]+b[3]])
H=json.load(open('heads.json')) if os.path.exists('heads.json') else {}
d={round(p[0],4):p for p in H.get(name,[])}
for p in out: d[round(p[0],4)]=p
H[name]=[d[k] for k in sorted(d)]; json.dump(H,open('heads.json','w')); print(name,len(H[name]))
