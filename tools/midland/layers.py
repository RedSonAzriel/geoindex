import re,numpy as np,pandas as pd
from scipy.spatial import cKDTree
df=pd.read_pickle('tops.pkl'); loc=pd.read_pickle('loc.pkl'); h=pd.read_pickle('/home/claude/tx/h.pkl')
def zd(s):
    k='{ABCDEFGHI'; m='}JKLMNOPQR'; c=s[-1]; 
    if c in k: s=s[:-1]+str(k.index(c))
    elif c in m: s=s[:-1]+str(m.index(c))
    return int(s)/1e7 if s.strip().isdigit() else np.nan
L=pd.DataFrame({'lat':[zd(x[132:142]) for x in loc],'lon':[-abs(zd(x[142:152])) for x in loc]},index=loc.index); L=L[(L.lat.between(30.5,33.5))&(L.lon.between(-103.5,-100.3))]; print('located',len(L))
PAT=[('San Andres',r'^(TOP (OF )?|T\.? ?)?SAN ANDRES( |$)(?!BASE)'),('Clearfork',r'^(TOP (OF )?|T\.? ?)?CLEAR ?FORK( |$)|^UPPER CLEAR'),('Upper Spraberry',r'^(TOP (OF )?|T\.? ?)?(UPPER SPRABERRY|SPRABERRY UPPER|U\.? SPRABERRY|SPRABERRY$)'),('Lower Spraberry',r'^(TOP (OF )?|T\.? ?)?(LOWER SPRABERRY|SPRABERRY LOWER|L\.? SPRABERRY)(?!.*(BASE|SHALE|DEAN))'),('Dean',r'^(TOP (OF )?|T\.? ?)?DEAN( SAND)?$'),('Wolfcamp',r'^(TOP (OF )?|T\.? ?)?(WOLFCAMP|WOLFCAMP A|UPPER WOLFCAMP|WOLFCAMP UPPER)$'),('Wolfcamp B',r'^(TOP (OF )?|T\.? ?)?(WOLFCAMP B|MIDDLE WOLFCAMP|WOLFCAMP MIDDLE|WOLFCAMP B1|WOLFCAMP B UPPER)$'),('Wolfcamp C',r'^(TOP (OF )?|T\.? ?)?(WOLFCAMP C|LOWER WOLFCAMP|WOLFCAMP LOWER)$'),('Cline',r'^(TOP (OF )?|T\.? ?)?(CLINE( SHALE)?|WOLFCAMP D)$'),('Strawn',r'^(TOP (OF )?|T\.? ?)?STRAWN( LIME)?$'),('Mississippian',r'^(TOP (OF )?|T\.? ?)?(MISSISSIPPIAN|BARNETT)( LIME| SHALE)?$')]
def nm(s):
    for z,p in PAT:
        if re.search(p,s): return z
u={s:nm(s) for s in df.name.unique()}; df['z']=df.name.map(u); d=df[df.z.notna()&(df.depth>500)&~df.api.isin(h.api10.astype(str).str[2:10])]
d=d.groupby(['api','z']).depth.median().reset_index().merge(L,left_on='api',right_index=True); C=np.cos(np.radians(32))*69.17
d['x']=d.lon*C; d['y']=d.lat*69.0; print(d.z.value_counts())
# keep the basin window; robust clean: drop tops far from the median of 12 neighbours, twice
X0,X1,Y0,Y1=h.mx.min()-4,h.mx.max()+4,h.my.min()-4,h.my.max()+4; d=d[d.x.between(X0,X1)&d.y.between(Y0,Y1)]; out=[]
for z,g in d.groupby('z'):
    for _ in range(3):
        t=cKDTree(g[['x','y']].values); _,j=t.query(g[['x','y']].values,k=min(16,len(g))); m=np.median(g.depth.values[j[:,1:]],axis=1); r=g.depth.values-m; s=max(60,1.4826*np.median(np.abs(r))); g=g[np.abs(r)<4*s]
    out.append(g)
d=pd.concat(out); d.to_pickle('layers.pkl'); print('clean',d.z.value_counts().to_dict())
def predict(tr,xy,k=14):
    t=cKDTree(tr[['x','y']].values); q,j=t.query(xy,k=min(k,len(tr))); w=1/(q+.35)**2; v=tr.depth.values[j]; m=np.median(v,axis=1,keepdims=True); w=w*np.exp(-((v-m)/150.)**2); 
    return (w*v).sum(1)/w.sum(1),q[:,min(4,q.shape[1]-1)]
if __name__=='__main__':
    rng=np.random.default_rng(0)
    for z,g in d.groupby('z'):
        # hold out whole 3-mile blocks
        b=(np.floor(g.x/3)*1000+np.floor(g.y/3)).values; ub=np.unique(b); test=np.isin(b,rng.choice(ub,len(ub)//5,replace=False)); p,_=predict(g[~test],g[test][['x','y']].values); e=p-g[test].depth.values; t=test&False
        f=rng.random(len(g))<.2; p2,_=predict(g[~f],g[f][['x','y']].values); e2=p2-g[f].depth.values
        print(f'{z:16s} n {len(g):6d} new 3-mile block: median miss {np.median(abs(e)):.0f} ft, 90% within {np.quantile(abs(e),.9):.0f} | scattered: {np.median(abs(e2)):.0f} / {np.quantile(abs(e2),.9):.0f}')
