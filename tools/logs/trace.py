"""Trace gamma ray and neutron porosity from a scanned paper log (1-bit TIFF).
Grid lines give position and depth; the curve is the cheapest continuous dark path between them."""
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None

def load(p): return ~np.array(Image.open(p).convert('1'))   # True = ink

def columns(a,y,tpl,span):
    """Left edge and pixel pitch of the vertical grid in rows y..y+span, near template (x0,pitch,n)."""
    d=a[y:y+span].mean(0); x0,p,n=tpl; best=(-1,x0,p)
    for dp in np.linspace(-.35,.35,15):
        for dx in np.arange(-22,23):
            xs=np.round(x0+dx+(p+dp)*np.arange(n+1)).astype(int); s=np.maximum.reduce([d[xs-1],d[xs],d[xs+1]]).mean()
            if s>best[0]+1e-9: best=(s,x0+dx,p+dp)
    return best

def grid_rows(a,y0,y1,xa,xb,step):
    """Rows of horizontal grid lines: rows that are dark across nearly the whole track. Followed line by line so paper stretch is taken up."""
    r=a[y0:y1,xa:xb].mean(1); out=[]; y=float(np.argmax(r[:int(step*1.5)])); s=step
    while y<len(r)-2:
        lo=max(0,int(round(y-.22*step))); hi=min(len(r),int(round(y+.22*step))+1); w=r[lo:hi]; m=w>.55
        if m.any(): q=lo+np.average(np.flatnonzero(m),weights=w[m]); s=.97*s+.03*(q-(out[-1] if out else q-s)); s=min(max(s,step*.985),step*1.015); y=q; hit=True
        out.append(y); y+=s
    return np.array(out)+y0

def viterbi(E,k):
    n,m=E.shape; u=np.arange(m)*k; C=E[0].astype(np.float32).copy(); B=np.zeros((n,m),np.int32); idx=np.arange(m)
    for i in range(1,n):
        f=C-u; fa=np.minimum.accumulate(f); ia=np.maximum.accumulate(np.where(f<=fa,idx,0))
        g=(C+u)[::-1]; ga=np.minimum.accumulate(g); ib=m-1-np.maximum.accumulate(np.where(g<=ga,idx,0)); ib=ib[::-1]; ga=ga[::-1]
        L=fa+u; R=ga-u; t=L<=R; B[i]=np.where(t,ia,ib); C=np.where(t,L,R)+E[i]; C-=C.min()
    p=np.empty(n,int); p[-1]=C.argmin()
    for i in range(n-1,0,-1): p[i-1]=B[i,p[i]]
    return p

def straight(a,y0,y1,x0f,pf,n,width,gridy):
    """Cut the track out, straightened to a fixed width, with grid lines removed. Returns ink (1), blank (0), unknown (nan)."""
    ys=np.arange(y0,y1); X=x0f(ys)[:,None]+pf(ys)[:,None]*n*np.linspace(0,1,width)[None]; xi=np.round(X).astype(int); S=a[ys[:,None],xi].astype(np.float32)
    pos=np.linspace(0,width-1,n+1)
    for q in pos:                                     # a vertical line counts as ink only if ink touches it on a side
        c=int(round(q)); lo,hi=max(0,c-3),min(width-1,c+3); side=np.maximum(S[:,max(0,lo-1)],S[:,min(width-1,hi+1)]); S[:,lo:hi+1]=np.minimum(S[:,lo:hi+1],side[:,None])
    k=np.unique(np.concatenate([np.round(gridy+j).astype(int) for j in(-2,-1,0,1,2)])); k=k[(k>=y0)&(k<y1)]-y0
    full=k[a[k+y0][:,int(x0f(y0))+4:int(x0f(y0)+pf(y0)*n)-4].mean(1)>.5]; S[full]=np.nan
    return S

def centre(S,p):
    out=p.astype(float); hit=np.zeros(len(p),bool); m=S.shape[1]
    for i,x in enumerate(p):
        r=S[i]
        if np.isnan(r[0]): continue
        if r[x]<.5:
            c=[q for q in(x-2,x-1,x+1,x+2) if 0<=q<m and r[q]>.5]
            if not c: continue
            x=c[0]
        l=x
        while l>0 and r[l-1]>.5: l-=1
        h=x
        while h<m-1 and r[h+1]>.5: h+=1
        hit[i]=True
        if h-l<9: out[i]=(l+h)/2
    return out,hit
