from model import *
import warnings; warnings.filterwarnings('ignore')
par=(6,.7,100)
d=w[(w.c12>2000)].copy().reset_index(drop=True); y=np.log(d.c12/d.len_ft).values; d['tf']=(d.start.dt.year*12+d.start.dt.month-1)
ok6=(d.c6>1000).values; y6=np.where(ok6,np.log(np.maximum(d.c6,1)/d.len_ft),np.nan)
# walk forward every 6 months. At decision time T only outcomes already reported (2 month lag) may be used.
rows=[]
for T in range(2019*12,2025*12+7,6):
    k12=(d.t0+12+2<=T).values; k6=(d.t0+6+2<=T).values&ok6; te=(d.tf>=T).values&(d.tf<T+6).values
    if te.sum()<20 or k12.sum()<200: continue
    for nm,m in (('avg',Null),('model',lambda:M(*par,3,False))):
        D=d[k12]; Y=y[k12]; mm=m().fit(D,Y); p=mm.predict(d[te])
        oof=smear(m,D,Y); k_all=D.c12.sum()/(np.exp(oof)*D.len_ft).sum()
        # six-month model gives fresher evidence of drift
        D6=d[k6]; Y6=y6[k6]; o6=smear(m,D6,Y6); 
        s6=D6.t0.values.argsort()[::-1]; s12=D.t0.values.argsort()[::-1]
        r=dict(T=T,nm=nm,none=k_all)
        for K in (25,50,100,200,400): 
            j=s12[:K]; r[f'c12_{K}']=D.c12.values[j].sum()/(np.exp(oof[j])*D.len_ft.values[j]).sum()
            j=s6[:K]; r[f'c6_{K}']=k_all*(D6.c6.values[j].sum()/(np.exp(o6[j])*D6.len_ft.values[j]).sum())/(D6.c6.sum()/(np.exp(o6)*D6.len_ft).sum())
        a=pd.DataFrame(dict(i=np.where(te)[0],p=np.exp(p)*d.len_ft.values[te],act=d.c12.values[te])); 
        for c,v in r.items(): a[c]=v
        rows.append(a)
R=pd.concat(rows); R.to_pickle('wf.pkl')
cs=['none']+[f'{a}_{K}' for a in('c12','c6') for K in(25,50,100,200,400)]
for nm in('avg','model'):
    q=R[R.nm==nm]; print('==',nm,len(q),'wells')
    for c in cs:
        P=q.p*q[c]; e=P/q.act-1; per=(P.groupby(q['T']).sum()/q.act.groupby(q['T']).sum()-1)*100
        print(f'{c:8s} overall {100*(P.sum()/q.act.sum()-1):6.1f}%  typical half-year miss {per.abs().mean():5.1f}%  worst {per.abs().max():5.1f}%  halves within5 {(per.abs()<5).sum()}/{len(per)}  median well {100*e.abs().median():.1f}%  R2 {1-((q.act-P)**2).sum()/((q.act-q.act.mean())**2).sum():.3f}')
q=R[R.nm=='model']; print((q.p*q.c12_200).groupby(q['T']).sum().div(q.act.groupby(q['T']).sum()).sub(1).mul(100).round(1).to_dict())
