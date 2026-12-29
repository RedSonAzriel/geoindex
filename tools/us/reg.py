import numpy as np,pandas as pd,re
BOX=dict(delaware=(-105,-102.75,30.3,32.02),panhandle=(-103.1,-99.9,34.3,36.6),fortworth=(-99.6,-96.7,31.55,34.1),easttexas=(-96.7,-93.4,30.95,33.6),southtexas=(-101.6,-95.0,25.8,31.0),platform=(-103.1,-100.0,30.6,34.3))
def zd(s):
    k='{ABCDEFGHI';m='}JKLMNOPQR';c=s[-1]
    if c in k: s=s[:-1]+str(k.index(c))
    elif c in m: s=s[:-1]+str(m.index(c))
    return int(s)/1e7 if s.strip().isdigit() else np.nan
def region(lon,lat,skip=()):
    r=np.full(len(lon),'',object)
    for n,(a,b,c,d) in BOX.items(): k=(r=='')&(lon>=a)&(lon<b)&(lat>=c)&(lat<d); r[k]=n
    return r
def tops():
    try: return pd.read_pickle('tt.pkl')
    except FileNotFoundError: pass
    l=pd.read_pickle('txloc.pkl'); L=pd.DataFrame({'lat':[zd(x[:10]) for x in l],'lon':[-abs(zd(x[10:])) for x in l]},index=l.index); L=L[L.lat.between(25.7,36.6)&L.lon.between(-106.7,-93.4)]
    g=pd.DataFrame.from_records([(o['attributes']['API'],o['geometry']['x'],o['geometry']['y']) for o in __import__('pickle').load(open('tx9.pkl','rb')) if o.get('geometry')],columns=['api','glon','glat']).drop_duplicates('api').set_index('api')
    m=L.join(g,how='inner'); print('state file minus map, ft: east',((m.lon-m.glon)*np.cos(np.radians(m.lat))*365220).median().round(),'north',((m.lat-m.glat)*364320).median().round(),'within 1000 ft',(np.hypot((m.lon-m.glon)*np.cos(np.radians(m.lat))*365220,(m.lat-m.glat)*364320)<1000).mean())
    t=pd.read_pickle('txtops.pkl').drop_duplicates().merge(L,left_on='api',right_index=True); t['r']=region(t.lon.values,t.lat.values); t.to_pickle('tt.pkl'); return t
if __name__=='__main__':
    t=tops(); h=pd.read_pickle('txh.pkl'); h=h[h.len_ft>1500]; r=region((h.slon).values,h.slat.values); print(pd.Series(r).value_counts())
    for n in BOX:
        q=t[t.r==n]; v=q.groupby('name').api.nunique().sort_values(ascending=False).head(45); print(n,q.api.nunique(),{k:int(x) for k,x in v.items()})
