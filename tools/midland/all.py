# Adds drilled horizontals that never appeared in the fracturing disclosures, with depth and date from the state record.
import pandas as pd,numpy as np
from scipy.spatial import cKDTree
d=pd.read_pickle('/home/claude/rrc/depths.pkl').drop_duplicates('api',keep='last').set_index('api'); h=pd.read_pickle('/home/claude/tx/h.pkl').reset_index(drop=True); h['src']='frac'
L=pd.read_csv('/home/claude/tx/lat.csv',dtype={'api10':str}); L=L[L.api10.str.len()>=9].copy(); L['a']=L.api10.str[:8]; L=L.sort_values('len_ft').drop_duplicates('a',keep='last'); L=L[~L.a.isin(h.api10.str[2:])&L.len_ft.between(3500,18500)&~L.sym.isin([2,9])]
L['tvd_ft']=L.a.map(d.depth); L['start']=pd.to_datetime(L.a.map(d.date),errors='coerce',format='%Y%m%d')-pd.Timedelta(days=21)
L['mx']=(L.slon+L.blon)/2*np.cos(np.radians(32))*69.17; L['my']=(L.slat+L.blat)/2*69
q,_=cKDTree(h[['mx','my']].values).query(L[['mx','my']].fillna(0).values); L=L[q<2]; print('drilled, near',len(L)); ok=L.tvd_ft.between(5500,12500)&L.start.notna()&(L.start>='1985'); print('usable',ok.sum(),'dropped',(~ok).sum())
L=L[ok]; L['api10']='42'+L.a; L['src']='state'; A=pd.concat([h,L[['api10','start','tvd_ft','slat','slon','blat','blon','len_ft','mx','my','src']]],ignore_index=True); A.to_pickle('h.pkl'); print(len(A),A.start.dt.year.value_counts().sort_index().to_string())
