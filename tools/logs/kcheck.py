import numpy as np,pandas as pd
def lod(n,s=0):
    d=pd.read_pickle(n+'.pkl'); g=((d.depth+s)/.5).round()*.5; o={}
    for c in('dphi','nphi','gr','cal'):
        ok=(d[c+'_q']>.2)&~d[c+'_g']
        if c in('dphi','nphi'): ok&=(d[c]<.295)&(d[c]>-.09)
        o[c]=d[c].where(ok).groupby(g).median()
    return pd.DataFrame(o)
A=lod('K5'); full=np.arange(A.index.min(),A.index.max()+.5,.5); A=A.reindex(full).interpolate(limit=3,limit_area='inside')
sm=lambda X:X.rolling(9,center=True,min_periods=4).mean()
def align(n,cands,lo,hi):
    b=(9e9,0)
    for s in cands:
        X=lod(n,s).reindex(full).loc[lo:hi]; e=np.nanmedian(abs(X.dphi-A.dphi.loc[lo:hi])) if n!='KR' else np.nanmedian(abs(sm(X).dphi-sm(A).dphi.reindex(X.index)))
        if np.isfinite(e) and X.dphi.notna().sum()>250 and e<b[0]: b=(e,s)
    return b
def cmp(Y,nm,lo,hi):
    a=sm(A).loc[lo:hi]; y=sm(Y.reindex(full).interpolate(limit=3,limit_area='inside')).loc[lo:hi]; r=[]
    for c,u in(('dphi',100),('nphi',100),('gr',1),('cal',1)):
        e=((a[c]-y[c])*u).dropna(); m=pd.concat([a[c],y[c]],axis=1).dropna(); r.append(f'{c}: typ {e.abs().median():.2f} 90% {e.abs().quantile(.9):.2f} bias {e.mean():.2f} r {np.corrcoef(m.T)[0,1]:.3f} n{len(e)}')
    print(nm,lo,hi,' | '.join(r))
for lo,hi in((4000,5500),(5500,7000),(7000,8300),(8300,9540)):
    b=align('K2',np.arange(-30,30.5,.5),lo,hi); print('2in shift',b); cmp(lod('K2',b[1]),'5in vs 2in',lo,hi)
b=align('KR',np.arange(3700,9200,1.),3760,9600); b=align('KR',np.arange(b[1]-3,b[1]+3,.5),3760,9600); print('repeat starts',b); R=lod('KR',b[1]); cmp(R,'main vs repeat',R.index.min()+5,min(R.index.max()-5,9560))
A.to_pickle('KA.pkl')
t=pd.read_pickle('/home/claude/rrc/tops.pkl'); t=t[t.api=='17333475'].drop_duplicates(['name','depth']).sort_values('depth'); print(t.to_string())
