import glob,numpy as np,pandas as pd,pickle; from por import las
c=pd.read_pickle('ctrl.pkl'); c['api']=c.api.astype(float).astype(int).astype(str); D={}; R=[]
def pick(C,v,names,lo,hi,frac=False):
    for n in names:
        for i,(m,u,_) in enumerate(C):
            if m==n:
                x=v[:,i].copy()
                if frac:
                    q=np.nanmedian(np.abs(x)) if np.isfinite(x).any() else np.nan
                    if u in('%','PERC') or q>1.2: x=x/100
                x[(x<lo)|(x>hi)]=np.nan
                if np.isfinite(x).sum()>200: return x,m
    return np.full(len(v),np.nan),None
for f in sorted(glob.glob('las/*')):
    a=f.split('/')[-1][:10]
    try: C,v,_=las(f)
    except Exception as e: continue
    d=v[:,0]; rb,rn=pick(C,v,['RHOB','RHOZ','CDT','DEN','RHOBEDIT','CDL','ZDEN','RHO8','DENS','DPHI' ] ,1.8,3.1); nn,nm=pick(C,v,['NPHI','NPRL','NPL','TNPH','NPOR','NPHS','CNLS','CNC','NPLS'],-.05,.7,True); g,_=pick(C,v,['GR','GRGC','HGR','ECGR','GRC','GR_EDTC'],0,2000)
    toc,_=pick(C,v,['TOC'],0,30); phie,_=pick(C,v,['PHIE'],0,.4); vk,_=pick(C,v,['VKER'],0,.6); vc,_=pick(C,v,['VCLAY'],0,1); 
    z=pd.DataFrame(dict(d=d,rhob=rb,nphi=nn,gr=g,toc=toc,phie=phie,vker=vk,vclay=vc)); D[a]=z; k=c[c.api==a]
    if not len(k): R.append(dict(api=a,rn=rn,nm=nm)); continue
    k=k.iloc[0]; t,b=float(k.OKCA_MD),(float(k.TRSZ_MD) or float(k.ONDG_MD)); m=z[(z.d>=t)&(z.d<b)]; mh=z[(z.d>=t-200)&(z.d<t)]
    R.append(dict(api=a,county=k.countyname,lat=k.lat_dd,lon=k.lon_dd,top=t,base=b,net=k.MRCL_NSTHK,rn=rn,nm=nm,n=len(m),rhob=m.rhob.mean(),cov=m.rhob.notna().mean() if len(m) else 0,nphi=m.nphi.mean(),gr=m.gr.mean(),toc=m.toc.mean(),phie=m.phie.mean(),vker=m.vker.mean(),vclay=m.vclay.mean(),rh_above=mh.rhob.mean(),org=m[m.gr>200].rhob.mean(),norg=(m.gr>200).mean()))
R=pd.DataFrame(R); pickle.dump((D,R),open('por.pkl','wb')); print(len(R),R.rn.value_counts(dropna=False).to_dict(),R.nm.value_counts(dropna=False).to_dict(),'no control',R.county.isna().sum())
q=R[(R['cov']>.9)]; q=q.assign(dp=(2.71-q.rhob)/1.71*100); print(len(q)); print(q[['top','net','rhob','dp','nphi','gr','toc','phie','vker','vclay','rh_above','org','norg']].describe().round(3).to_string()); print(q[q.toc.notna()][['api','county','top','base','rhob','dp','nphi','toc','phie','vker','vclay']].round(3).to_string())
print(len(set(R.api)-set(c.api)))
