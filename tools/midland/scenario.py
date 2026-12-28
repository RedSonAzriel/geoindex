# Writes public/midland-wells.json for the scenario planner: monthly history of single-well leases (as quarters) and every horizontal drilled.
import numpy as np,pandas as pd,json,os
w=pd.read_pickle('w.pkl'); h=pd.read_pickle('h.pkl'); O=np.load('O.npy'); cut=2026*12+5   # June 2026: later months were still being reported
X0,Y0=-6050,2140; b36=lambda v:np.base_repr(int(v),36).lower(); rows=[]
for r in w.itertuples():
    t0=int(r.t0); n=cut-t0+1
    if n<1: continue
    o=np.nan_to_num(O[r.i][:n]); lead=t0%3; z=np.r_[np.zeros(lead),o]; z=np.r_[z,np.zeros(-len(z)%3)]; q=np.round(z.reshape(-1,3).sum(1)/100)
    rows.append([round(r.mx-X0,1),round(r.my-Y0,1),int(round(r.tvd_ft/50)),t0-2015*12,int(round(o[-3:].mean())),int(round(r.len_ft/50)),' '.join(b36(v) for v in q)])
H=h.dropna(subset=['mx','my','tvd_ft','len_ft']); al=[]
for a in zip(((H.mx-X0)*10).round().astype(int),((H.my-Y0)*10).round().astype(int),(H.tvd_ft/50).round().astype(int),(H.len_ft/50).round().astype(int)): al+=map(int,a)
json.dump(dict(origin=[X0,Y0],from_=[2015,1],through=[2026,6],b=.845,di=.206,wells=rows,drilled=al),open('midland-wells.json','w'),separators=(',',':'))
print(len(rows),len(al)//4,min(al)); os.system('ls -la midland-wells.json; gzip -c midland-wells.json|wc -c')
