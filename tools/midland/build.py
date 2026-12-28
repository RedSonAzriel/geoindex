import pandas as pd,numpy as np
from scipy.spatial import cKDTree
L=pd.read_csv('lat.csv',dtype={'api10':str}); L=L[L.api10.str.len()>=9]; L['api10']='42'+L.api10.str[:8]; L=L.sort_values('len_ft').drop_duplicates('api10',keep='last')
a=pd.read_csv('allff.csv',dtype={'api10':str}); a['start']=pd.to_datetime(a.start)
num=['tvd_ft','water_gal','sand_pct','water_pct']; 
def prep(d):
    d=d.merge(L[['api10','slat','slon','blat','blon','len_ft']],on='api10',how='left')
    d['sand_lb']=np.where((d.water_pct>50)&(d.sand_pct>1)&(d.sand_pct<40),d.water_gal*8.34*d.sand_pct/d.water_pct,np.nan)
    d['hz']=(d.len_ft>3500)&(d.len_ft<18500)&d.tvd_ft.between(5500,12500)
    d['mx']=(d.slon+d.blon)/2*np.cos(np.radians(32))*69.17; d['my']=(d.slat+d.blat)/2*69.0  # miles
    return d
a=prep(a); h=a[a.hz].copy(); print('all horizontals with length',len(h))
w=pd.read_csv('wells.csv',dtype={'api10':str}); w['start']=pd.to_datetime(w.start); w['end']=pd.to_datetime(w.end,errors='coerce',format='mixed'); w=prep(w); w=w[w.hz].copy(); print('single-well-lease horizontals',len(w))
m=pd.read_csv('months.csv'); m=m[m.ym<=202609]; m['t']=(m.ym//100)*12+m.ym%100-1
f=m[m.oil>0].groupby('key').t.min(); w['t0']=w.key.map(f); w['te']=w.end.dt.year*12+w.end.dt.month-1; w['lag']=w.t0-w.te
print('lag from frac to first oil',w.lag.describe()[['25%','50%','75%']].tolist(),'outside window',((w.lag<-1)|(w.lag>9)).sum()); w=w[w.lag.between(-1,9)&(w.t0>2015*12)]
g={k:v for k,v in m.groupby('key')}; T=140; O=np.full((len(w),T),np.nan); G=O.copy(); last=2026*12+8
for i,(k,t0) in enumerate(zip(w.key,w.t0.astype(int))):
    n=min(T,last-t0+1); o=np.zeros(n); c=np.zeros(n); d=g[k]; j=d.t.values-t0; ok=(j>=0)&(j<n); o[j[ok]]=d.oil.values[ok]; c[j[ok]]=d.csgd.values[ok]; O[i,:n]=o; G[i,:n]=c
w['n']=(~np.isnan(O)).sum(1)
for q in(6,12,24,36,60): w[f'c{q}']=np.where(w.n>=q+1,np.nansum(O[:,1:q+1],1),np.nan); w[f'g{q}']=np.where(w.n>=q+1,np.nansum(G[:,1:q+1],1),np.nan)
# neighbours: horizontals completed earlier within 0.75 mile of midpoint and similar depth
X=h[['mx','my']].values; tr=cKDTree(X); hs=h.start.values; hz=h.tvd_ft.values; ha=h.api10.values
nb=[];ds=[];co=[]
for x,y,s,z,ap in zip(w.mx,w.my,w.start.values,w.tvd_ft,w.api10):
    j=np.array(tr.query_ball_point([x,y],1.0)); j=j[ha[j]!=ap]; dd=np.hypot(X[j,0]-x,X[j,1]-y); prior=(hs[j]<s-np.timedelta64(180,'D')); same=np.abs(hz[j]-z)<400
    nb.append((prior&same).sum()); co.append(((np.abs(hs[j]-s)<=np.timedelta64(180,'D'))&same).sum()); k=j[prior&same]; ds.append(dd[prior&same].min() if len(k) else 2)
w['parents']=nb; w['codev']=co; w['dpar']=ds
w['yr']=w.start.dt.year+w.start.dt.dayofyear/365; w['sandft']=w.sand_lb/w.len_ft; w['watft']=w.water_gal/42/w.len_ft
B=pd.read_csv('brine.csv'); B['tds']=pd.to_numeric(B.TDSUSGS,errors='coerce'); B['up']=pd.to_numeric(B.DEPTHUPPER,errors='coerce'); B=B.dropna(subset=['LATITUDE','LONGITUDE','tds'])
b=cKDTree(np.c_[B.LONGITUDE*np.cos(np.radians(32))*69.17,B.LATITUDE*69.0]); d,j=b.query(w[['mx','my']].values,k=8); W=1/(d+1)**2; w['tds']=(W*B.tds.values[j]).sum(1)/W.sum(1); w['dbrine']=d[:,0]
w=w.reset_index(drop=True); w['i']=range(len(w)); w.to_pickle('w.pkl'); np.save('O.npy',O); np.save('G.npy',G); h.to_pickle('h.pkl')
print(len(w),w[['len_ft','tvd_ft','sandft','watft','c12','c24','c36','c60','g12','parents','codev','tds']].describe(percentiles=[.1,.5,.9]).T.round(1).to_string()); print(w.yr.astype(int).value_counts().sort_index().to_string()); print(w.co.value_counts().to_string())
print('p10/p90 of c12 per ft',np.nanpercentile(w.c12/w.len_ft,90)/np.nanpercentile(w.c12/w.len_ft,10))
print(B.groupby(B.FORMATION.str.upper().str.strip()).tds.agg(['size','median']).sort_values('size',ascending=False).head(14))
print(h[['len_ft','tvd_ft','sand_lb','water_gal']].describe(percentiles=[.1,.5,.9]).round(0).to_string())
