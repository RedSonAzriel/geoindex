# Writes public/marcellus.json and public/utica.json: one row per producing horizontal in Pennsylvania, West Virginia and Ohio.
import json,pickle,glob,os,requests,warnings,numpy as np,pandas as pd,tifffile; from marc3 import S,T,contour; from marc2 import run; warnings.filterwarnings('ignore')
OUT='out/'; CX=.77*69.17; X0,Y0=np.floor(-82.7*CX),np.floor(37.1*69); UT,_=contour('netl14.pkl')
if not os.path.exists('dem_oh.tif'):
    r=requests.get('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage',params=dict(bbox='-83,38.4,-80.4,42',bboxSR=4326,imageSR=4326,size='1040,1440',format='tiff',pixelType='F32',interpolation='RSP_BilinearInterpolation',f='image'),timeout=200); open('dem_oh.tif','wb').write(r.content)
z=tifffile.imread('dem_oh.tif')*3.28084; ground=lambda lon,lat:z[np.clip(((42-lat)/3.6*1440).astype(int),0,1439),np.clip(((lon+83)/2.6*1040).astype(int),0,1039)]
# Pennsylvania, split by the state's own producing layer
a=pd.read_pickle('PA2.pkl'); a=a[a.conf=='Horizontal Well'].join(pd.read_pickle('paplay.pkl')).copy(); a['LL']=np.nan; a['valid']=~a.before2015; a['f']=np.where(a.before2015,a.firsthalf.fillna(24),a['first']).astype(int)
a['dep']=np.where(a.play=='utica',a.elev-UT(a.lon*.76,a.lat),a.top); a.loc[a.play=='utica','thk']=np.nan
# West Virginia
w=pd.read_pickle('WV2.pkl'); w=w[w.orient=='Deviated'].copy(); w['play']='marcellus'; w['dep']=w.TVD.where(w.TVD.between(3000,11000)); w['valid']=True; w['f']=w['first'].astype(int); w['op']=w['Last Producing Operator'].fillna(w['Operator at Completion']); w.loc[w.LL<1500,'LL']=np.nan
H=pd.read_pickle('wv_hz.pkl'); H=H[H['Completion Zone(s)'].fillna('').str.contains('Utica|Point Pleasant')].drop_duplicates('API Number',keep='last').set_index('API Number'); M=[]
yrs=set()
for f in sorted(set(glob.glob('wv/*H6A*.xlsx')+glob.glob('wv/*Horizontal*.xlsx')+glob.glob('wv/z/*.xlsx'))):
    x=pd.read_excel(f,dtype={'API':str})
    if 'Jan_Gas' not in x: print('skip',f,list(x)[:8]); continue
    yrs|=set(x.Year.dropna().astype(int)); x=x[x.API.isin(H.index)]
    for k,n in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()): M.append(pd.DataFrame(dict(id=x.API,t=(x.Year-2010)*12+k,gas=pd.to_numeric(x[n+'_Gas'],errors='coerce').fillna(0))))
assert set(range(2018,2027))<=yrs,yrs
M=pd.concat(M); M=M[M.t<=197].groupby(['id','t'],as_index=False).gas.max(); g0=M.t.min(); u=run(M); n=lambda c:pd.to_numeric(H[c],errors='coerce').reindex(u.index)
u=u.assign(st='WV',play='utica',lat=n('Surface Loc Latitude'),lon=n('Surface Loc Longitude'),LL=n('Lateral Length'),dep=n('TVD on Cmpl Rpt'),op=H['Last Producing Operator'].reindex(u.index),thk=np.nan); u['f']=u['first'].astype(int); u['valid']=u.f>g0+1; u['t2']=ground(u.lon.values,u.lat.values)-UT(u.lon*.76,u.lat); e=(u.dep-u.t2).astype(float); print('WV Utica',len(u),'valid',u.valid.sum(),'first month in file',g0,'depth minus contour',e.describe().round(0).to_dict())
# Ohio: quarters to the first 365 days. A change of operator gives a quarter two rows, which are added.
q=pd.read_pickle('ohq.pkl').drop_duplicates(['id','yr','q','gas','days','op']); q=q.sort_values('gas').groupby(['id','yr','q'],as_index=False).agg(gas=('gas','sum'),op=('op','last'),first=('first','min')); q['s']=pd.to_datetime(dict(year=q.yr.astype(int),month=q.q.astype(int)*3-2,day=1)); q['e']=q.s+pd.offsets.QuarterEnd(0); fd=q.groupby('id')['first'].min(); R=[]
for i,x in q[q.gas>0].sort_values('s').groupby('id'):
    x=q[q.id==i].sort_values('s'); d0=fd[i]; g=x.s[x.gas>0].iloc[0]; ok=pd.notna(d0) and d0>=pd.Timestamp('2020-01-01') and d0<=x.e[x.gas>0].iloc[0] and d0>=g-pd.Timedelta(days=95); c=np.nan
    if ok and d0<g: d0=g  # dated in the quarter before the first gas: count from the first quarter with gas
    if ok:
        end=d0+pd.Timedelta(days=365); y=x[(x.e>=d0)&(x.s<end)]
        if len(y) and x.e.max()>=end and len(y)>=((end-y.s.min()).days//92): c=sum(v.gas*min(1,max(0,((min(v.e,end)-max(v.s,d0)).days+1)/((v.e-max(v.s,d0)).days+1))) for v in y.itertuples())
    f=d0 if pd.notna(d0) and 2008<=d0.year<=2026 else (g if g>pd.Timestamp('2020-01-01') else pd.NaT); R.append((i,c,(f.year-2010)*12+f.month-1 if pd.notna(f) else None,x.op.iloc[-1]))
R=pd.DataFrame(R,columns=['id','c12','f','op']).set_index('id')
h=pd.DataFrame([x['attributes'] for x in pickle.load(open('oh4.pkl','rb'))]); h['id']=h.API_WELLNO.str[:10]; h=h.sort_values('BH_LAT').drop_duplicates('id',keep='last').set_index('id'); h=h[(h.Utica_Shale==1)^(h.Marcellus_Shale==1)]
o=h.join(R,how='left'); o=o[(o.WL_STATUS_DESC=='Producing')|o.f.notna()]; o['play']=np.where(o.Marcellus_Shale==1,'marcellus','utica'); o['lat']=o.WH_LAT; o['lon']=o.WH_LONG; o['LL']=np.hypot((o.BH_LONG-o.HEEL_LONG83)*CX,(o.BH_LAT-o.HEEL_LAT83)*69)*5280; o.loc[~o.LL.between(1500,30000),'LL']=np.nan; o['st']='OH'; o['valid']=True; o['zero12']=0; o['op']=o.op.fillna(o.CO_NAME); g=ground(o.lon.values,o.lat.values); o['dep']=np.where(o.play=='utica',g-UT(o.lon*.76,o.lat),np.nan); o['thk']=np.nan
print('Ohio',o.play.value_counts().to_dict(),'year one',o[o.c12.notna()].play.value_counts().to_dict(),'length',o.LL.notna().mean())
D=pd.concat([a,w,u,o]); D=D[D.lat.between(37.1,42.3)&D.lon.between(-82.7,-74.8)]; D['c12']=np.where(D.valid&(D.zero12.fillna(0).astype(int)<=6),D.c12.astype(float),np.nan); ST={'PA':37,'WV':47,'OH':34}; z_=lambda v,k=1:0 if v is None or v!=v else int(round(float(v)/k))
for play in('marcellus','utica'):
    E=D[D.play==play]; ops=list(E.op.fillna('').str.strip().str.title().value_counts().index); I={x:i for i,x in enumerate(ops)}; W=[]
    for i,r in E.sort_values('f').iterrows(): W+=[z_((r.lon*CX-X0)*100),z_((r.lat*69-Y0)*100),ST[r.st],int(i[2:10]),0 if r.f!=r.f else int(r.f)+1000,z_(r.c12,1e3) if r.c12>1e4 else 0,z_(r.LL,10),z_(r.dep,10),z_(r.thk,5),I[(r.op or '').strip().title() if isinstance(r.op,str) else '']]
    json.dump(dict(origin=[X0,Y0],cx=CX,per=10,ops=ops,wells=W),open(OUT+play+'.json','w'),separators=(',',':')); print(play,E.st.value_counts().to_dict(),'year one',E[E.c12>1e4].st.value_counts().to_dict(),'median c12',E.groupby('st').c12.median().round(0).to_dict(),'len',E.groupby('st').LL.median().to_dict())
