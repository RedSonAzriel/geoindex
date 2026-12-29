import pandas as pd,numpy as np,glob,xl,arc,pickle,requests
# PA
fs=sorted(glob.glob('pa/*.csv')); h=pd.read_csv(fs[0],nrows=2); print(h.T.to_string())
use=['PERMIT_NUM','PRODUCTION_PERIOD_START_DATE','PRODUCTION_PERIOD_END_DATE','GAS_QUANTITY','GAS_OPERATING_DAYS','OIL_QUANTITY','CONDENSATE_QUANTITY','LATITUDE_DECIMAL','LONGITUDE_DECIMAL','CLIENT','WELL_STATUS']
use=[u for u in use if u in h.columns]; L=[]
for f in fs: L.append(pd.read_csv(f,usecols=use,low_memory=False))
p=pd.concat(L); p['t0']=pd.to_datetime(p.PRODUCTION_PERIOD_START_DATE); p['t1']=pd.to_datetime(p.PRODUCTION_PERIOD_END_DATE); print(len(p),p.PERMIT_NUM.nunique(),p.t0.min(),p.t0.max()); print((p.t1-p.t0).dt.days.value_counts().head(8)); p.to_pickle('pa.pkl')
for y,g in p.groupby(p.t0.dt.year): print(y,round(g.GAS_QUANTITY.sum()/1e9,2),'Tcf',g.PERMIT_NUM.nunique())
