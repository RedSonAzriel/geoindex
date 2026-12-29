import numpy as np,pandas as pd
def lod(n,ft,d0):
    d=pd.read_pickle(n+'.pkl'); d=d[~d.grid].copy(); d['depth']=d0+d.line*ft; g=(d.depth/.5).round()*.5
    ok=d.ph&(d.por<.298)&(d.por>-.002); o=pd.DataFrame(dict(por=d.por.where(ok).groupby(g).median(),n=ok.groupby(g).mean(),gr=d.gr.where(d.gh).groupby(g).median(),hi=(d.por>=.298).groupby(g).mean())); return o
A=lod('main5',2,4000); B=lod('main2',10,4000); R=lod('rep5',2,0)
# repeat pass: find its start depth from gamma ray only
best=min((np.nanmedian(abs((R.gr.values-A.gr.reindex(R.index+s).values))),s) for s in np.arange(10700,10860,.5)); print('repeat starts at',best)
R.index=R.index+best[1]
def cmp(X,Y,nm,lo,hi):
    j=X.join(Y,rsuffix='2',how='inner').loc[lo:hi]; 
    r=[]
    for c,u in(('por',100),('gr',1)):
        k=j[[c,c+'2']].dropna(); e=(k[c]-k[c+'2'])*u; r.append(f"{c}: n {len(k)} bias {e.mean():.2f} median miss {e.abs().median():.2f} 90th {e.abs().quantile(.9):.2f} corr {np.corrcoef(k[c],k[c+'2'])[0,1]:.3f}")
    print(nm,lo,hi,'|',' | '.join(r))
for lo,hi in((4000,5500),(5500,7000),(7000,8500),(8500,10000),(10000,11080)): cmp(A,B,'5in vs 2in',lo,hi)
sm=lambda X:X.rolling(9,center=True,min_periods=5).mean(); cmp(sm(A),sm(B),'5in vs 2in, 4-ft avg',7000,11080)
cmp(A,R,'main vs repeat',10780,11090); cmp(sm(A),sm(R),'main vs repeat 4-ft avg',10780,11090)
print('share read / above 30%:',A.por.notna().mean().round(3),(A.hi>.5).mean().round(3)); print(A.groupby(pd.cut(A.index,range(4000,11200,500))).agg(read=('por',lambda x:x.notna().mean()),hi=('hi','mean'),por=('por','median'),gr=('gr','median')).round(3))
A.to_pickle('A.pkl')
