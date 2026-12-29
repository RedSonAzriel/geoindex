# Writes public/midland-section.json: layer depth grids and every horizontal, for the cross-section page.
import sys; sys.path.insert(0,'/home/claude/rrc')
import json,os,numpy as np,pandas as pd; from layers import predict
d=pd.read_pickle('/home/claude/rrc/layers.pkl'); h=pd.read_pickle('/home/claude/tx2/h.pkl').reset_index(drop=True); w=pd.read_pickle('/home/claude/tx/w.pkl')
X0,Y0=-6050,2140; C=np.cos(np.radians(32))*69.17; S=1.5
h['x1']=h.slon*C-X0;h['y1']=h.slat*69-Y0;h['x2']=h.blon*C-X0;h['y2']=h.blat*69-Y0
gx=np.arange(np.floor(h.mx.min()-X0),h.mx.max()-X0+S,S); gy=np.arange(np.floor(h.my.min()-Y0),h.my.max()-Y0+S,S); G=np.array([(x,y) for y in gy for x in gx]); layers={}
for z in('Upper Spraberry','Lower Spraberry','Dean','Wolfcamp','Strawn'):
    v,q=predict(d[d.z==z],G+[X0,Y0]); v=np.where(q<4,np.round(v/5),0).astype(int); layers[z]=v.tolist(); print(z,(v>0).mean().round(2),np.percentile(v[v>0]*5,[5,50,95]))
o=dict(zip(w.api10.astype(str),(w.c12/w.len_ft).round(1))); ok=h.dropna(subset=['x1','y1','x2','y2','tvd_ft']); ok=ok[(ok.len_ft.between(2000,20000))]
W=[]; 
for r in ok.itertuples():
    v=o.get(str(r.api10)); W+= [round(r.x1*100),round(r.y1*100),round(r.x2*100),round(r.y2*100),round(r.tvd_ft/10),(r.start.year-2010)*12+r.start.month-1,0 if v is None or v!=v or v<=0 else round(v*10),int(str(r.api10)[2:])]
json.dump(dict(origin=[X0,Y0],step=S,x0=float(gx[0]),y0=float(gy[0]),nx=len(gx),ny=len(gy),tops=107008,layers=layers,wells=W),open('/home/claude/geoindex/public/midland-section.json','w'),separators=(',',':'))
print(len(W)//8, sum(1 for i in range(6,len(W),8) if W[i]), min(W)); os.system('ls -la /home/claude/geoindex/public/midland-section.json; gzip -c /home/claude/geoindex/public/midland-section.json | wc -c')
# does the lateral run surface-to-bottom? heel offset small relative to length
az=np.degrees(np.arctan2(ok.x2-ok.x1,ok.y2-ok.y1))%180; print(np.percentile(az,[5,25,50,75,95]).round())
