from model import *
import json,warnings; warnings.filterwarnings('ignore')
O=np.load('O.npy'); d=w[w.c12>2000].reset_index(drop=True); par=(6,.7,100,3,False)
y=np.log(d.c12/d.len_ft).values
# interval coverage on unseen blocks
b=blocks(d,6); u=np.unique(b); np.random.default_rng(3).shuffle(u); fo={x:i%5 for i,x in enumerate(u)}; f=np.array([fo[x] for x in b]); z=np.zeros(len(d)); sd=np.zeros(len(d))
for i in range(5): m=M(*par).fit(d[f!=i],y[f!=i]); p=m.predict(d[f==i]); sd[f==i]=np.sqrt(m.v); z[f==i]=(y[f==i]-p)/sd[f==i]
print('80% interval covers',(abs(z)<1.2816).mean().round(3),'90%',(abs(z)<1.645).mean().round(3),'z sd',z.std().round(3),'median sd',np.median(sd).round(3))
# decline: group ratios by vintage, forecast later from first 12 months using only older wells
for q in(24,36,60):
    e=w[(w.c12>2000)&(w[f'c{q}']>0)]; r=e[f'c{q}']/e.c12; print(f'c{q}/c12 group {e[f"c{q}"].sum()/e.c12.sum():.3f} p10-p90 {r.quantile(.1):.2f}-{r.quantile(.9):.2f}  by year',(e.groupby(e.yr.astype(int))[f'c{q}'].sum()/e.groupby(e.yr.astype(int)).c12.sum()).round(2).to_dict())
    out=[]
    for Y in range(2018,2025):
        T=Y*12; tr=e[e.t0+q+2<=T]; te=e[(e.t0>=T)&(e.t0<T+12)]
        if len(tr)>=60 and len(te)>=40: k=tr[f'c{q}'].sum()/tr.c12.sum(); a=te[f'c{q}']; P=te.c12*k; out.append((Y,len(te),round(100*(P.sum()/a.sum()-1),1),round(100*(P/a-1).abs().median(),1)))
    print('   look-back: year, wells, group miss %, typical single-well miss %',out)
# average type curve and Arps fit on wells with 60+ months
s=w[(w.n>=85)].i.values; q=np.nanmean(O[s][:,1:85],0); t=np.arange(84)+.5
from scipy.optimize import least_squares
fit=least_squares(lambda p:np.log(p[0]/(1+p[1]*p[2]*t)**(1/p[1]))-np.log(q),[q[0],1.2,.2],bounds=([1,.1,.001],[1e6,2.5,5]),x_scale=[1e4,1,.1]).x
h=np.cumsum(fit[0]/(1+fit[1]*fit[2]*t)**(1/fit[1]))[[11,23,35,59,83]]/np.cumsum(q)[[11,23,35,59,83]]-1
print('Arps on average well: qi,b,Di/mo',fit.round(3),'n',len(s),'fit error cum %',(100*h).round(1))
# from first 24 months only, forecast to month 84
fi=least_squares(lambda p:np.log(p[0]/(1+p[1]*p[2]*t[:24])**(1/p[1]))-np.log(q[:24]),[q[0],1.2,.2],bounds=([1,.1,.001],[1e6,2.5,5]),x_scale=[1e4,1,.1]).x; print(' fit on 24 months -> 84 month cum error %',round(100*(np.cumsum(fi[0]/(1+fi[1]*fi[2]*t)**(1/fi[1]))[-1]/q.sum()-1),1),fi.round(3))
# recent practice for site needs
r=w[w.yr>=2023]; H=pd.read_pickle('h.pkl'); H=H[(H.start>='2023-01-01')]; H['sf']=H.sand_lb/H.len_ft; H['wf']=H.water_gal/42/H.len_ft; g=H[(H.sf.between(300,5000))&(H.wf.between(8,120))]; print('recent horizontals',len(g)); print(g[['sf','wf','len_ft','tvd_ft']].quantile([.1,.25,.5,.75,.9]).round(0).to_string())
# export
m=M(*par).fit(d,y); p=smear(lambda:M(*par),d,y); L=d.len_ft.values; order=np.argsort(-d.t0.values,kind='stable')[:200]; kall=d.c12.sum()/(np.exp(p)*L).sum(); k200=d.c12.values[order].sum()/(np.exp(p[order])*L[order]).sum(); print('correction all',kall,'latest200',k200, 'latest100',d.c12.values[order[:100]].sum()/(np.exp(p[order[:100]])*L[order[:100]]).sum())
B=pd.read_csv('brine.csv'); B['tds']=pd.to_numeric(B.TDSUSGS,errors='coerce'); B=B.dropna(subset=['LATITUDE','LONGITUDE','tds']); B['dep']=pd.to_numeric(B.DEPTHUPPER,errors='coerce').fillna(0)
rec=lambda s:s.sort_values() 
js=dict(built='2026-12-28',n=len(d),mu=m.mu.tolist(),sd=m.sd.tolist(),b=m.b.tolist(),b0=float(m.b0),nug=float(m.nug),sill=float(m.sill),ell=6,zs=100,inflate=float(max(1,z.std())),kAll=float(kall),k200=float(k200),
 needs={k:g[c].quantile([.1,.25,.5,.75,.9]).round(1).tolist() for k,c in(('sand','sf'),('water','wf'))},needsWells=len(g),
 wells=[[round(a,2),round(b_,2),int(t_),round(r_,3)] for a,b_,t_,r_ in zip(d.mx+7000 if False else d.mx,d.my,d.tvd_ft,m.r)],
 brine=[[round(a,4),round(b_,4),int(t_),int(z_),str(fm).title()[:22] if isinstance(fm,str) else ''] for a,b_,t_,z_,fm in zip(B.LATITUDE,B.LONGITUDE,B.tds,B.dep,B.FORMATION)])
q0=d.iloc[[5,500,2500]]; js['check']=[dict(lat=float(a.my/69.0),lon=float(a.mx/(np.cos(np.radians(32))*69.17)),len=float(a.len_ft),sand=float(a.sandft),water=float(a.watft),tvd=float(a.tvd_ft),parents=int(a.parents),codev=int(a.codev),ln=float(v)) for (_,a),v in zip(q0.iterrows(),m.predict(q0))]
json.dump(js,open('midland.json','w'),separators=(',',':')); import os; print(os.path.getsize('midland.json')); print(js['check'][0]); print(d.mx.min(),d.mx.max(),d.my.min(),d.my.max())
