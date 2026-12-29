import pandas as pd,numpy as np,pickle,requests,time
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree
def contour(f,k='Feet'):
    P=[]
    for x in pickle.load(open(f,'rb')):
        for q in x['geometry']['paths']:
            q=np.array(q)[:,:2]; s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; n=max(2,int(s[-1]/.02)); t=np.linspace(0,s[-1],n); P.append(np.c_[np.interp(t,s,q[:,0]),np.interp(t,s,q[:,1]),np.full(n,x['attributes'][k])])
    P=np.vstack(P); u=pd.DataFrame(P).round(4).drop_duplicates([0,1]).values; return LinearNDInterpolator(u[:,:2]*[.76,1],u[:,2]),sorted(set(u[:,2]))
S,lv=contour('netl11.pkl'); T,lt=contour('netl17.pkl'); print(lv,lt)
if __name__=="__main__":
    a=pd.read_pickle("PA.pkl"); b=pd.read_pickle('WV.pkl'); 
    i=pd.read_csv('pa_inv.csv',low_memory=False); i['id']='37'+i.API.str.replace('-',''); i=i.drop_duplicates('id').set_index('id'); a['conf']=i.CONFIGURATION.reindex(a.index); a['farm']=i.FARM.reindex(a.index); a['spud']=pd.to_datetime(i.SPUD_DATE.reindex(a.index),errors='coerce'); a['county']=i.COUNTY.reindex(a.index); print(a.conf.value_counts(dropna=False))
    # ground elevation
    def elev(pts):
        out={}; u=sorted({(round(x,3),round(y,3)) for x,y in pts}); print(len(u),'points')
        for k in range(0,len(u),200):
            c=u[k:k+200]
            for t in range(5):
                try:
                    r=requests.post('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples',data=dict(geometry=__import__('json').dumps(dict(points=c,spatialReference=dict(wkid=4326))),geometryType='esriGeometryMultipoint',returnFirstValueOnly='true',f='json'),timeout=120).json(); 
                    for s in r['samples']: out[c[s['locationId']]]=float(s['value'])*3.28084
                    break
                except Exception as e: time.sleep(4)
        return out
    import os
    if not os.path.exists('elev.pkl'): pickle.dump(elev([(x,y) for x,y in a[['lon','lat']].dropna().values]),open('elev.pkl','wb'))
    E=pickle.load(open('elev.pkl','rb')); a['elev']=[E.get((round(x,3),round(y,3)),np.nan) for x,y in a[['lon','lat']].fillna(0).values]; print('elev',a.elev.notna().mean())
    for d in(a,b): d['top_ss']=S(d.lon*.76,d.lat); d['thk']=T(d.lon*.76,d.lat); d['top']=d.elev-d.top_ss
    h=b[(b.LL>1500)&b['Completion Zone(s)'].fillna('').str.contains('Marcellus')]; e=(h.TVD-h.top.astype(float)).astype(float); print('WV horizontal TVD minus contour top',e.describe(percentiles=[.05,.25,.5,.75,.95]).round(0).to_dict())
    c=pd.read_pickle('ctrl.pkl'); c['mt']=c.OKCA_MD.replace(0,np.nan).astype(float); c['bt']=c.USPG_MD.replace(0,np.nan).astype(float); 
    c=c[c.mt>0]; ts=S(c.lon_dd*.76,c.lat_dd); e=c.mt-(c.LOG_ELEV.astype(float)-ts); print('WVGES picks vs contour',e.describe(percentiles=[.05,.25,.5,.75,.95]).round(0).to_dict())
    a.to_pickle('PA2.pkl'); b.to_pickle('WV2.pkl'); print(a[['elev','top','thk']].astype(float).describe().round(0))
