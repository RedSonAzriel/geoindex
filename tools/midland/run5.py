# Look-back test of the scenario planner: stand at January of year Y, know only what was reported by then, be told how many
# wells were later drilled and their average length, sand, water and depth, and forecast the whole group's oil.
from model import *
import warnings,sys; warnings.filterwarnings('ignore')
O=np.load('O.npy'); W=w.reset_index(drop=True); last=2026*12+8; par=(6,.7,100,3,False); B,D=.845,.206
C=lambda t:(1-(1+B*D*t)**(1-1/B))/(D*(1-B)); g=lambda a:(1+B*D*a)**(-1/B); c12=C(12.)
print('curve multiples 24/36/60', C(24.)/c12,C(36.)/c12,C(60.)/c12)
def month(i,a): return O[i,a] if 0<=a<O.shape[1] and O[i,a]==O[i,a] else 0
def go(Y,cen=None,rad=None,mod=None):
    T=Y*12; n=min(60,last-T+1); S=W if cen is None else W[np.hypot(W.mx-cen[0],W.my-cen[1])<=rad]
    e=S[S.t0<=T-6]; age=(T-e.t0.values).astype(int); q=np.array([np.nanmean(O[i,a-3:a]) for i,a in zip(e.i,age)]); q=np.nan_to_num(q)
    P=np.array([(q*g(age+m+.5)/g(age-1.5)).sum() for m in range(n)]) if len(e) else np.zeros(n)
    young=S[(S.t0>T-6)&(S.t0<T)]; N=S[(S.t0>=T)&(S.t0<T+n)]; N=N[(N.tvd_ft-N.tvd_ft.median()).abs()<=400]; A=np.zeros(n); Ae=np.zeros(n)
    for fr,tgt in((e,Ae),(young,A),(N,A)):
        for i,t0 in zip(fr.i,fr.t0): 
            for m in range(n): tgt[m]+=month(i,int(T+m-t0))
    A=A+Ae
    if len(N)<8: return None
    m0,k,kd=mod; av=N.mean(numeric_only=True).to_frame().T; 
    pts=[(cen[0]+.7*rad*u*np.cos(h),cen[1]+.7*rad*u*np.sin(h)) for u,h in [(0,0)]+[(1,j*np.pi/3) for j in range(6)]]
    av=pd.concat([av]*7,ignore_index=True); av['mx']=[a for a,_ in pts]; av['my']=[b for _,b in pts]; KN=W[(W.t0<T)]
    near=np.array([((np.hypot(KN.mx-a,KN.my-b)<=3)&((KN.tvd_ft-av.tvd_ft.iloc[0]).abs()<=1000)).sum() for a,b in pts]); ok=near>=8
    if not ok.any(): return None
    per=float((np.exp(m0.predict(av))[ok]).mean()*av.len_ft.iloc[0]*k)
    # wells spread evenly inside each year
    nw=np.zeros(n)
    for z in range(0,n,12): c=((N.t0>=T+z)&(N.t0<T+z+12)).sum(); L=min(12,n-z); nw[z:z+L]=c/L
    nw0=np.zeros(n); Pn=np.zeros(n)
    for s in range(n): 
        a=np.arange(n-s); Pn[s:]+=nw[s]*per/c12*(C(a+.5)-C(np.maximum(a-.5,0)))
    a0=T-young.t0.values
    Py=np.array([(per/c12*(C(a0+m+1.)-C(a0+m*1.))).sum() for m in range(n)]) if len(young) else 0
    An=np.zeros(n)
    for i,t0 in zip(N.i,N.t0):
        for m in range(n): An[m]+=month(i,int(T+m-t0))
    q0=min(n,36); xo=P[:q0].sum()/max(1,Ae[:q0].sum())-1; xn=Pn[:q0].sum()/An[:q0].sum()-1; P=P+Pn+Py
    return dict(Y=Y,old=len(e),new=len(N),**{f'm{q}':round(100*(P[:q].sum()/A[:q].sum()-1),1) for q in(12,24,36,60) if q<=n},xo=100*xo,xn=100*xn,share=An[:q0].sum()/A[:q0].sum())
rng=np.random.default_rng(1); res=[]
for Y in range(2019,2025):
    T=Y*12; tr=W[(W.t0+13<=T)&(W.c12>2000)]; y=np.log(tr.c12/tr.len_ft).values; mo=M(*par).fit(tr,y); p=smear(lambda:M(*par),tr,y); o=np.argsort(-tr.t0.values,kind='stable')[:200]; L=tr.len_ft.values
    k=tr.c12.values[o].sum()/(np.exp(p[o])*L[o]).sum(); mod=(mo,k,None); print(Y,'k',round(k,3))
    pts=W[W.t0<T].sample(min(60,(W.t0<T).sum()),random_state=Y); 
    for r in(3,5):
        for a,b in zip(pts.mx,pts.my):
            z=go(Y,(a,b),r,mod)
            if z and z['old']>=5: z['r']=r; res.append(z)
R=pd.DataFrame(res); 
for r,x in R.groupby('r'):
    for c in('m12','m24','m36'): v=x[c].dropna(); print(r,'mi',c,'n',len(v),'median',v.median().round(1),'P10',v.quantile(.1).round(1),'P90',v.quantile(.9).round(1),'typical miss',v.abs().median().round(1),'within 20%',(v.abs()<20).mean().round(2))
R.to_pickle('look.pkl')

for r,x in R.groupby('r'): print(r,'existing part median',x.xo.median().round(1),'new part median',x.xn.median().round(1),'new share',x.share.median().round(2),'areas',len(x)); print(x.groupby('Y')[['m12','m24','m36','xo','xn']].median().round(1))
