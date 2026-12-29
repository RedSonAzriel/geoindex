import json,pickle,numpy as np,pandas as pd,xl; from scipy.spatial import cKDTree; from marc3 import S,T
a=pd.read_pickle('PA2.pkl'); b=pd.read_pickle('WV2.pkl'); OUT='out/'; CX=.77*69.17; X0,Y0=np.floor(-82.7*CX),np.floor(37.1*69)
a=a[a.conf=='Horizontal Well'].copy(); a['LL']=np.nan; a['dep']=a.top; a['valid']=~a.before2015; a['f']=np.where(a.before2015,a.firsthalf.fillna(24),a['first']).astype(int)
b=b[b.orient=='Deviated'].copy(); b['dep']=b.TVD.where(b.TVD.between(3000,11000)); b['valid']=True; b['f']=b['first'].astype(int); b['op']=b['Last Producing Operator'].fillna(b['Operator at Completion']); b.loc[b.LL<1500,'LL']=np.nan
sc=xl.read('wvg/WVGESScannedLogsOnondagaAndDeeper_07302025.xlsx'); sc=list(sc.values())[0]; sc=pd.DataFrame(sc[1:],columns=sc[0]); 
o=[]
for q in pickle.load(open('oh4.pkl','rb')):
    r=q['attributes']
    if r['Marcellus_Shale'] and r['WL_STATUS_DESC']=='Producing' and not r['Utica_Shale']: o.append(dict(id=r['API_WELLNO'][:10],lat=q['geometry']['y'],lon=q['geometry']['x'],op=r['CO_NAME'],st='OH',f=0,c12=np.nan,LL=np.nan,dep=np.nan,valid=False,thk=np.nan))
o=pd.DataFrame(o).set_index('id'); D=pd.concat([a,b,o]); D=D[D.lat.between(37.1,42.3)&D.lon.between(-82.7,-74.8)]; D['c12']=np.where(D.valid&(D.zero12.fillna(0).astype(int)<=6),D.c12.astype(float),np.nan); print(D.st.value_counts(),D.c12.notna().groupby(D.st).sum())
ops=[x for x in D.op.fillna('').str.strip().str.title().value_counts().index]; I={x:i for i,x in enumerate(ops)}; ST={'PA':37,'WV':47,'OH':34}; W=[]
z=lambda v,k=1:0 if v is None or v!=v else int(round(float(v)/k))
for i,r in D.sort_values('f').iterrows(): W+=[z((r.lon*CX-X0)*100),z((r.lat*69-Y0)*100),ST[r.st],int(i[2:10]),0 if r.st=='OH' else int(r.f)+1000,z(r.c12,1e3) if r.c12>1e4 else 0,z(r.LL,10),z(r.dep,10),z(r.thk,5),I[(r.op or '').strip().title()]]
json.dump(dict(origin=[X0,Y0],cx=CX,per=10,ops=ops,wells=W),open(OUT+'marcellus.json','w'),separators=(',',':')); print(len(W)//10,len(ops))
# West Virginia cross-section, depths below sea level
c=pd.read_pickle('ctrl.pkl'); H=pd.read_pickle('wv_hz.pkl'); num=lambda k:pd.to_numeric(H[k],errors='coerce')
h=pd.DataFrame(dict(api=H['API Number'],slat=num('Surface Loc Latitude'),slon=num('Surface Loc Longitude'),blat=num('Btm Hole Loc Latitude'),blon=num('Btm Hole Loc Longitude'),el=num('Elevation (ft)'),tvd=num('TVD on Cmpl Rpt'),LL=num('Lateral Length'),dt=pd.to_datetime(H['Completion Date'],errors='coerce'),z=H['Completion Zone(s)'].fillna(''),dz=H['Deepest Fm Penetrated'].fillna(''))).sort_values('LL').drop_duplicates('api',keep='last')
n0=len(h); h=h.dropna(subset=['slat','slon','blat','blon','el','tvd','dt']); h['ss']=h.tvd-h.el; h=h[h.ss.between(500,12000)]; h['len']=np.hypot((h.blon-h.slon)*CX,(h.blat-h.slat)*69)*5280; h=h[h.len.between(1500,30000)]; print('WV horizontals',n0,'usable',len(h)); print(h.z.str.contains('Marcellus').sum(),h.z.str.contains('Utica|Point Pleasant').sum()); h['c12']=b.c12.astype(float).reindex(h.api).values
step=2; nx=int((-77.7+82.7)*CX/step)+2; ny=int((40.7-37.1)*69/step)+2; G=np.array([(i*step,j*step) for j in range(ny) for i in range(nx)]); hx=np.c_[h.slon*CX-X0,h.slat*69-Y0]; hw=cKDTree(hx).query(G)[0]<8; Z={}; ac={}
def predict(tr,xy,k=8):
    t=cKDTree(tr[['x','y']].values); q,j=t.query(xy,k=k); w=1/(q+1)**2; return (w*tr.v.values[j]).sum(1)/w.sum(1),q[:,2]
c['x']=c.lon_dd*CX-X0; c['y']=c.lat_dd*69-Y0
for nm,k in(('Tully','TLLY_MD'),('Marcellus','OKCA_MD'),('Onondaga','ONDG_MD')):
    g=c[(c[k]>500)&(c.LOG_ELEV>300)].copy(); g['v']=g[k].astype(float)-g.LOG_ELEV.astype(float); q,j=cKDTree(g[['x','y']].values).query(g[['x','y']].values,k=8); r=g.v.values-np.median(g.v.values[j[:,1:]],axis=1); g=g[np.abs(r)<900]
    inp=cKDTree(hx).query(g[['x','y']].values)[0]<8; e=[]
    for i in np.flatnonzero(inp): far=np.hypot(g.x-g.x.iloc[i],g.y-g.y.iloc[i])>3; e.append(predict(g[far],g[['x','y']].values[i:i+1])[0][0]-g.v.iloc[i])
    e=np.abs(e); v,q=predict(g,G); Z[nm]=np.where(hw&(q<25),np.round(v/5),0).astype(int); ac[nm]=(len(g),int(np.median(e)),int(np.quantile(e,.9)))
print(ac); mv,_=predict(c[(c.OKCA_MD>500)&(c.LOG_ELEV>300)].assign(v=lambda d:d.OKCA_MD.astype(float)-d.LOG_ELEV.astype(float)),hx); k=h.z.str.contains('Marcellus').values; print('Marcellus laterals below mapped top',np.percentile((h.ss.values-mv)[k],[5,25,50,75,95]).round())
prev=0*hw.astype(int)
for nm in Z: Z[nm]=np.where(Z[nm]>prev,Z[nm],0); prev=np.maximum(prev,Z[nm])
W=[]
for r in h.itertuples(): W+=[z((r.slon*CX-X0)*100),z((r.slat*69-Y0)*100),z((r.blon*CX-X0)*100),z((r.blat*69-Y0)*100),z(r.ss,10),(r.dt.year-2010)*12+r.dt.month-1,0,int(r.api[2:]),0 if not r.c12>1e4 or not r.LL>1500 else round(r.c12/r.LL*10)]
json.dump(dict(per=9,origin=[X0,Y0],cx=CX,sea=1,left=n0-len(h),blank=0,step=step,x0=0,y0=0,nx=nx,ny=ny,order=list(Z),miss={k:ac[k][1:] for k in ac},tops=sum(v[0] for v in ac.values()),layers={k:v.tolist() for k,v in Z.items()},wells=W),open(OUT+'section-marcellus.json','w'),separators=(',',':'))
s=sc.drop_duplicates('API Number'); q=np.c_[np.round((pd.to_numeric(s['Surface Longitude (decimal degrees)'])*CX-X0)*100),np.round((pd.to_numeric(s['Surface Latitude (decimal degrees)'])*69-Y0)*100),s['API Number'].str[2:].astype(int)].astype(int); json.dump(dict(origin=[X0,Y0],cx=CX,wells=q.ravel().tolist()),open(OUT+'logs-marcellus.json','w'),separators=(',',':')); print('scanned wells',len(q)); print(len(W)//9)
