# District figures and light outlines for the nation pages, from the seven LengaMaps files. Run inside africa-data. Writes clean/districts/<ISO3>.json
import sqlite3, json, os, numpy as np, struct, sys
B='lengamaps/Africa_'; OUT=sys.argv[1] if len(sys.argv)>1 else 'clean/districts/'; os.makedirs(OUT,exist_ok=True)
def q(k,s): return sqlite3.connect('file:'+B+k+'_LengaMaps.gpkg?immutable=1',uri=True).execute(s).fetchall()
def rings(b):
    fl=b[3]; p=8+{0:0,1:32,2:48,3:48,4:64}[(fl>>1)&7]; out=[]
    def geom(p):
        e='<' if b[p] else '>'; t=struct.unpack_from(e+'I',b,p+1)[0]; n=struct.unpack_from(e+'I',b,p+5)[0]; p+=9; dim=2+(1 if t//1000 in(1,2) else 2 if t//1000==3 else 0); t%=1000
        if t==6:
            for _ in range(n): p=geom(p)
            return p
        assert t==3,t
        for _ in range(n):
            m=struct.unpack_from(e+'I',b,p)[0]; p+=4; out.append(np.frombuffer(b,e+'f8',m*dim,p).reshape(m,dim)[:,:2]); p+=m*dim*8
        return p
    geom(p); return out
r=lambda v,n=0: None if v is None or v!=v else (round(v,n) if n else int(round(v)))
rain={a:(b,c) for a,b,c in q('Rainfall_CHIRPS','select shapeID,rain_normal_1991_2020_mm,trend_mm_per_decade_1981_2025 from rainfall_districts')}
soil={a:(b,c) for a,b,c in q('Soil_Nutrients_iSDAsoil','select shapeID,ph_mean,soc_0_20_mean from soil_fertility')}
crop,best={},{}
for s,n,ha in q('Crop_Production_2020_MapSPAM','select shapeID,crop_name,harv_ha from crops_long where harv_ha>=1 order by shapeID,harv_ha desc'):
    if len(crop.setdefault(s,[]))<4: crop[s].append([n,r(ha)])
for s,n,pc in q('Crop_Suitability_GAEZv5',"select shapeID,crop,pct_area_medium_or_better from suitability_by_crop where input_level like 'high%' and pct_area_medium_or_better>=25 order by shapeID,pct_area_medium_or_better desc"):
    if len(best.setdefault(s,[]))<4: best[s].append([n,r(pc)])
N={}
for iso,s,n,a1,ha,pv,wi,gr,pop,den,lic,g in q('Solar_Wind','select iso3,shapeID,shapeName,adm1_name,area_ha,pv_kwh_kwp_year,wind_ms_mean,grid_10km_pct,pop_2026,density_km2,boundary_licence,geom from solar_wind_screening order by iso3,adm1_name,shapeName'):
    N.setdefault(iso,[]).append((s,n,a1,ha,pv,wi,gr,pop,den,lic,rings(g)))
tot=0
for iso,D in N.items():
    # Drop far islands from the frame only when they hold little land; keep the whole extent otherwise.
    P=np.concatenate([x for d in D for x in d[10]]); x0,y0=P.min(0); x1,y1=P.max(0); k=np.cos(np.radians((y0+y1)/2)); S=1000/max((x1-x0)*k,y1-y0); rows=[]
    for s,n,a1,ha,pv,wi,gr,pop,den,lic,R in D:
        path=''; parts=[]
        for x in R:
            X=np.round(np.c_[(x[:,0]-x0)*k*S,(y1-x[:,1])*S]/2).astype(int)*2   # 2-unit grid: neighbours share the same corners
            X=X[np.r_[True,(np.diff(X,axis=0)!=0).any(1)]]
            ch=True
            while ch and len(X)>4:                                                # points on a straight line, and there-and-back spikes
                a=X[:-1]; d1=X[1:-1]-X[:-2]; d2=X[2:]-X[1:-1]; cr=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; keep=np.r_[True,cr!=0,True]; ch=not keep.all(); X=X[keep]
            ar=abs(np.sum(X[:-1,0]*X[1:,1]-X[1:,0]*X[:-1,1]))/2 if len(X)>3 else 0
            parts.append((ar,X))
        parts.sort(key=lambda t:-t[0]); good=[X for i,(ar,X) in enumerate(parts) if ar>=12 or (i==0 and ar>0)]
        for X in good:
            dd=np.diff(X,axis=0)[:-1]; path+=f'M{X[0,0]} {X[0,1]}l'+' '.join(f'{a} {b}' for a,b in dd)+'z'
        if not path:
            c=np.concatenate(R).mean(0); cx,cy=round((c[0]-x0)*k*S),round((y1-c[1])*S); path=f'M{cx-3} {cy-3}h6v6h-6z'
        ra=rain.get(s,(None,None)); so=soil.get(s,(None,None))
        rows.append([n,a1 if a1!=n else None,r(ha/100),r(pop),r(den,1),r(ra[0]),r(ra[1],1),r(so[0],1),r(so[1],1),r(pv),r(wi,1),r(gr),crop.get(s,[]),best.get(s,[]),path])
    j={'w':r((x1-x0)*k*S),'h':r((y1-y0)*S),'licence':D[0][9],'rows':rows}; t=json.dumps(j,ensure_ascii=False,separators=(',',':')); open(OUT+iso+'.json','w',encoding='utf8').write(t); tot+=len(t)
    if len(t)>250000 or iso in('KEN','SYC','CPV','MUS'): print(iso,len(D),len(t)//1000,'kB')
print(len(N),'nations',tot//1000,'kB')
