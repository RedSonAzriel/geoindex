import sys,json,re,os,numpy as np,pandas as pd,pickle; sys.path.insert(0,'/home/claude/rrc')
from scipy.spatial import cKDTree; from reg import BOX,tops
OUT='/home/claude/app/out/'; os.makedirs(OUT,exist_ok=True)
p=pd.read_csv('prod.csv',header=None,names='k ym oil gas cond csgd'.split()); p['t']=(p.ym//100-2010)*12+p.ym%100-1; al=pd.read_pickle('alone.pkl'); last=p.t.max()-3
p['o']=p.oil+p.cond; p['g']=p.gas+p.csgd; p=p[(p.t<=last)]; f=p[(p.o>0)|(p.g>0)].groupby('k').t.min(); p['a']=p.t-p.k.map(f); q=p[p.a.between(0,11)].groupby('k').agg(o=('o','sum'),g=('g','sum'),n=('a','count')); q['f']=f; q=q[(q.f+11<=last)&(q.n==12)]
al=al.join(q,on='k').dropna(subset=['f']).sort_values('f').drop_duplicates('api').set_index('api'); print('first years',len(al))
h=pd.read_pickle('txh.pkl'); h=h[h.len_ft.between(1500,25000)].copy(); h['t']=(h.date.dt.year-2010)*12+h.date.dt.month-1; h=h.join(al[['o','g','f']],on='api'); bad=((h.f-h.t)<-4)|((h.f-h.t)>36)|(h.f<=-203); h.loc[bad,['o','g']]=np.nan; print('horizontals',len(h),'year one',h.o.notna().sum())
T=tops(); T=T[~T.api.isin(h.api)&(T.depth>500)]
P=lambda s:re.compile(r'^(TOP (OF )?|T/|T\.? ?)?('+s+r')( - .*)?$')
Y=dict(delaware=[('Bell Canyon','BELL CANYON|LAMAR'),('Cherry Canyon','CHERRY CANYON'),('Brushy Canyon','BRUSHY CANYON'),('Bone Spring','BONE SPRINGS?|BONE SPRINGS? LIME'),('Wolfcamp','WOLFCAMP')],
 platform=[('San Andres','SAN ANDRES'),('Clearfork','CLEAR ?FORK|UPPER CLEAR ?FORK'),('Wolfcamp','WOLFCAMP'),('Strawn','STRAWN'),('Devonian','DEVONIAN')],
 southtexas=[('Olmos','OLMOS'),('Austin Chalk','AUSTIN CHALK|AUSTIN'),('Eagle Ford','EAGLE ?FORD( SHALE)?'),('Buda','BUDA( LIME)?')],
 fortworth=[('Caddo','CADDO( LIME)?'),('Marble Falls','MARBLE FALLS( LIME)?'),('Barnett','BARNETT( SHALE)?|UPPER BARNETT( SHALE)?'),('Ellenburger','ELLENBURGER|ELLENBERGER|VIOLA')],
 easttexas=[('Austin Chalk','AUSTIN CHALK|AUSTIN'),('James Lime','JAMES( LIME)?'),('Pettit','PETTIT|PETTET'),('Travis Peak','TRAVIS PEAK'),('Cotton Valley','COTTON VALLEY( SAND)?'),('Bossier','BOSSIER( SHALE)?'),('Haynesville','HAYNESVILLE( SHALE)?')],
 panhandle=[('Brown Dolomite','BROWN DOLOMITE|BROWN DOLO.?|BD'),('Tonkawa','TONKAWA|TONK'),('Cleveland','CLEVELAND( SAND)?'),('Marmaton','MARMATON'),('Atoka','ATOKA'),('Morrow','MORROW')])
def predict(tr,xy,k=14,sc=150.):
    t=cKDTree(tr[['x','y']].values); q,j=t.query(xy,k=min(k,len(tr))); w=1/(q+.35)**2; v=tr.depth.values[j]; m=np.median(v,axis=1,keepdims=True); w=w*np.exp(-((v-m)/sc)**2)+1e-12; return (w*v).sum(1)/w.sum(1),q[:,min(4,q.shape[1]-1)]
mid=set(pd.read_pickle('/home/claude/tx2/h.pkl').api10.astype(str).str[2:]); log={}
for o in pickle.load(open('tx8.pkl','rb')): log[o['attributes']['API']]=(o['geometry']['x'],o['geometry']['y'])
_c=pd.read_csv('comp.dsv',sep='}',dtype=str,usecols=[4,5],on_bad_lines='skip',encoding='latin-1'); done=set(_c.API_COUNTY_CODE.str.strip()+_c.API_UNIQUE_NO.str.strip())
LG=pd.DataFrame([(a,*v) for a,v in log.items()],columns=['api','lon','lat']); LG=LG[LG.api.str.fullmatch(r'\d{8}')]; S0=json.load(open('mid0.json')); stats={}; seen=set()
C=np.cos(np.radians(32))*69.17
for n,(a,b,c,d) in BOX.items():
    C=np.cos(np.radians((max(c,26)+min(d,36.5))/2))*69.17; step=1.5 if n in('delaware',) else 2 if n in('fortworth','platform','panhandle','easttexas') else 3
    k=h.slon.between(a,b)&h.slat.between(c,d); w=h[k].copy()
    if n=='platform':
        w['mid']=w.api.isin(mid); near=cKDTree(w[~w.mid][['slon','slat']].values*[C,69]).query(w[['slon','slat']].values*[C,69])[0]; w=w[~w.mid|(near<4)]
    X0,Y0=np.floor(a*C),np.floor(c*69); w['x1']=w.slon*C-X0; w['y1']=w.slat*69-Y0; w['x2']=w.blon*C-X0; w['y2']=w.blat*69-Y0; tot=len(w); w0=w[['api']]
    w=w[(w.tvd>1500)&w.t.notna()&(w.t>-240)]; xy=w[['x1','y1']].values; _,j=cKDTree(xy).query(xy,k=16); m=np.median(w.tvd.values[j[:,1:]],axis=1); far=np.abs(w.tvd.values-m); md=far>2500; miss=len(w[md]); w=w[~md]
    t=T[T.lon.between(a-.1,b+.1)&T.lat.between(c-.1,d+.1)].copy(); t['x']=t.lon*C-X0; t['y']=t.lat*69-Y0; Z={}; ac={}
    nx=int((b-a)*C/step)+2; ny=int((d-c)*69/step)+2; G=np.array([(i*step,j*step) for j in range(ny) for i in range(nx)]); hw=cKDTree(w[['x1','y1']].values).query(G)[0]<4
    for z,pat in Y[n]:
        r=P(pat); u={s:bool(r.match(s)) for s in t.name.unique()}; g=t[t.name.map(u)].groupby('api').agg(x=('x','first'),y=('y','first'),depth=('depth','median'))
        for _ in range(3): q,j=cKDTree(g[['x','y']].values).query(g[['x','y']].values,k=min(12,len(g))); m=np.median(g.depth.values[j[:,1:]],axis=1); r=g.depth.values-m; s=max(60,1.4826*np.median(np.abs(r))); g=g[np.abs(r)<4*s]
        bl=(np.floor(g.x/3)*1000+np.floor(g.y/3)).values; ub=np.unique(bl); te=np.isin(bl,np.random.default_rng(0).choice(ub,len(ub)//5,replace=False)); e,dd=predict(g[~te],g[te][['x','y']].values); e=np.abs(e-g[te].depth.values)[dd<5]
        v,q=predict(g,G); v=np.where((q<5)&hw,np.round(v/5),0).astype(int); Z[z]=v; ac[z]=(len(g),int(np.median(e)),int(np.quantile(e,.9)),round((v>0).sum()/hw.sum(),2))
    # layers must be in order: hide a layer where it comes out above the one over it
    prev=np.zeros(len(G),int)
    for z,_ in Y[n]: Z[z]=np.where(Z[z]>prev,Z[z],0); prev=np.maximum(prev,Z[z])
    W=[]
    for r in w.itertuples(): 
        o=0 if r.o!=r.o else round(r.o/r.len_ft*10); g=0 if r.g!=r.g else round(r.g/r.len_ft*10); W+=[round(r.x1*100),round(r.y1*100),round(r.x2*100),round(r.y2*100),round(r.tvd/10),int(r.t),o,int(r.api),g]
    seen|=set(w.api); L=LG[LG.lon.between(a,b)&LG.lat.between(c,d)]; Q=np.c_[np.round((L.lon*C-X0)*100),np.round((L.lat*69-Y0)*100),L.api.astype(int)].astype(int); Q=Q[np.argsort(Q[:,2])]
    json.dump(dict(per=9,origin=[X0,Y0],cx=round(C,4),left=int((w0.api.isin(done)&~w0.api.isin(w.api)).sum()),blank=int((~w0.api.isin(done)&~w0.api.isin(w.api)).sum()),step=step,x0=0,y0=0,nx=nx,ny=ny,tops=int(sum(ac[z][0] for z in ac)),order=[z for z,_ in Y[n]],miss={z:ac[z][1:3] for z in ac},layers={z:Z[z].tolist() for z in Z},wells=W),open(OUT+f'section-{n}.json','w'),separators=(',',':'))
    json.dump(dict(origin=[X0,Y0],cx=round(C,4),wells=Q.ravel().tolist()),open(OUT+f'logs-{n}.json','w'),separators=(',',':'))
    stats[n]=dict(in_box=tot,used=len(w),odd_depth=miss,year1=int((np.array(W[6::9])+np.array(W[8::9])>0).sum()),logs=len(Q),depth=np.percentile(w.tvd,[5,50,95]).tolist(),layers=ac); print(n,stats[n],flush=True)
print('all horizontals',len(h),'shown somewhere',len(seen|(mid&set(h.api)))); 
C=np.cos(np.radians(32))*69.17
# Midland: same wells, positions moved to the map's current coordinates, plus its log index
X0,Y0=S0['origin']; H=h.set_index('api'); W=S0['wells']; mv=0
for i in range(0,len(W),8):
    a=str(W[i+7]).zfill(8)
    if a in H.index: r=H.loc[a]; W[i:i+4]=[round((r.slon*C-X0)*100),round((r.slat*69-Y0)*100),round((r.blon*C-X0)*100),round((r.blat*69-Y0)*100)]; mv+=1
_x=np.array(W).reshape(-1,8); _have=set(str(v).zfill(8) for v in _x[:,7]); _d=h[~h.api.isin(_have)&h.t.notna()&(h.t>-240)&h.tvd.between(5500,12500)]; _q,_j=cKDTree(_x[:,:2]/100).query(np.c_[_d.slon*C-X0,_d.slat*69-Y0],k=15); _d=_d[(_q[:,0]<1)&(np.abs(_d.tvd.values-np.median(_x[_j,4]*10,axis=1))<2500)]
for r in _d.itertuples(): W+=[round((r.slon*C-X0)*100),round((r.slat*69-Y0)*100),round((r.blon*C-X0)*100),round((r.blat*69-Y0)*100),round(r.tvd/10),int(r.t),0,int(r.api)]
print('midland added',len(_d)); _x=np.array(W).reshape(-1,8); _sh=set(str(v).zfill(8) for v in _x[:,7]); _n=h[~h.api.isin(_sh)]; _q=cKDTree(_x[:,:2]/100).query(np.c_[_n.slon*C-X0,_n.slat*69-Y0])[0]; _n=_n[_q<1]; S0['left']=int(_n.api.isin(done).sum()); S0['blank']=int((~_n.api.isin(done)).sum()); print('midland left',S0['left'],S0['blank'])
print('midland moved',mv,len(W)//8); json.dump(S0,open(OUT+'midland-section.json','w'),separators=(',',':'))
x0,x1,y0,y1=S0['x0'],S0['x0']+S0['nx']*S0['step'],S0['y0'],S0['y0']+S0['ny']*S0['step']; x=LG.lon*C-X0; y=LG.lat*69-Y0; k=x.between(x0,x1)&y.between(y0,y1); Q=np.c_[np.round(x[k]*100),np.round(y[k]*100),LG.api[k].astype(int)].astype(int); Q=Q[np.argsort(Q[:,2])]; json.dump(dict(origin=[X0,Y0],wells=Q.ravel().tolist()),open(OUT+'logs-midland.json','w'),separators=(',',':')); print('midland logs',len(Q)); json.dump(stats,open('txstats.json','w'),default=str)
