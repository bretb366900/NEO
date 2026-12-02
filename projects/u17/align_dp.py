import wave,numpy as np,json,re,sys
w=wave.open('voice48.wav'); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
hop=sr//100; e=np.array([np.sqrt((x[i:i+hop]**2).mean()) for i in range(0,len(x)-hop,hop)]); db=20*np.log10(e+1e-6)
thr=np.percentile(db,15)+0.35*(np.percentile(db,90)-np.percentile(db,15))
sil=db<thr
# pauses: runs of silence >= 0.12s ; record (start,end)
P=[];i=0
while i<len(sil):
    if sil[i]:
        j=i
        while j<len(sil) and sil[j]: j+=1
        if j-i>=12: P.append((i/100,j/100))
        i=j
    else: i+=1
lines=[l.strip() for l in open('script.txt') if l.strip()]
n=[len(re.sub(r'[，。、；：？！,.?!\s]','',l)) for l in lines]
s0=P[0][1] if P[0][0]<0.05 else 0.0; eN=P[-1][0] if P[-1][1]>len(x)/sr-0.05 else len(x)/sr
speech=eN-s0; rate=speech/sum(n)
# boundaries between line k and k+1 map to pause index; DP
B=[(a,b) for a,b in P if a>s0+0.2 and b<eN-0.2]
L=len(lines); INF=1e18
# dp[k][j]: line k ends at pause j (line k+1 starts at B[j][1])
import math
def cost(start,end,k):
    d=end-start; exp=n[k]*rate; return ((d-exp)/max(0.4,exp))**2
dp=[[INF]*len(B) for _ in range(L)]; bk=[[-1]*len(B) for _ in range(L)]
for j in range(len(B)): dp[0][j]=cost(s0,B[j][0],0)
for k in range(1,L-1):
    for j in range(len(B)):
        best=INF;bj=-1
        for i in range(max(0,j-12),j):
            c=dp[k-1][i]+cost(B[i][1],B[j][0],k)-0.15*(B[j][1]-B[j][0])
            if c<best: best=c;bj=i
        dp[k][j]=best; bk[k][j]=bj
best=INF;bj=-1
for j in range(len(B)):
    c=dp[L-2][j]+cost(B[j][1],eN,L-1)
    if c<best: best=c;bj=j
seq=[bj]
for k in range(L-2,0,-1): seq.append(bk[k][seq[-1]])
seq=seq[::-1]
out=[];st=s0
for k in range(L):
    en=B[seq[k]][0] if k<L-1 else eN
    out.append({'start':round(st,2),'end':round(en,2),'text':lines[k]})
    if k<L-1: st=B[seq[k]][1]
json.dump(out,open('vo_timing.json','w'),ensure_ascii=False,indent=0)
print('cost',round(best,2),'pauses',len(B))
for o in out: print(o['start'],o['end'],o['text'])
