import pandas as pd,numpy as np,xl,pickle
from scipy.interpolate import LinearNDInterpolator
def run(m):  # m: DataFrame id, t(month index from 2010), gas (mcf) -> per-well metrics
    m=m.groupby(['id','t']).gas.sum().reset_index().sort_values(['id','t']); out={}
    for i,g in m.groupby('id'):
        q=g.gas.values;t=g.t.values; k=np.argmax(q>0) if (q>0).any() else -1
        if k<0: continue
        t0=t[k]; s=np.zeros(t[-1]-t0+1); s[t[k:]-t0]=q[k:]; out[i]=dict(first=int(t0),n=len(s),c12=s[:12].sum() if len(s)>=12 else np.nan,c24=s[:24].sum() if len(s)>=24 else np.nan,c60=s[:60].sum() if len(s)>=60 else np.nan,cum=s.sum(),peak=s.max(),last=s[-1],zero12=int((s[:12]<=0).sum()),prod=s.astype('f4'))
    return pd.DataFrame(out).T
if __name__=='__main__':
    p=pd.read_pickle('pa.pkl'); p['days']=(p.t1-p.t0).dt.days; print('dup',p.duplicated(['PERMIT_NUM','t0','days']).sum()); d=p[p.duplicated(['PERMIT_NUM','t0','days'],keep=False)].sort_values(['PERMIT_NUM','t0']); print(d.head(6)[['PERMIT_NUM','t0','GAS_QUANTITY','CLIENT','WELL_STATUS']])
    p=p.sort_values('GAS_QUANTITY').drop_duplicates(['PERMIT_NUM','t0','days'],keep='last'); half=p[p.days>40]; mon=p[p.days<=40].copy(); mon['id']='37'+mon.PERMIT_NUM.str.replace('-',''); mon['t']=(mon.t0.dt.year-2010)*12+mon.t0.dt.month-1; mon['gas']=mon.GAS_QUANTITY.fillna(0)
    old=set('37'+half[half.GAS_QUANTITY.fillna(0)>0].PERMIT_NUM.str.replace('-','')); a=run(mon[['id','t','gas']]); a['before2015']=a.index.isin(old); h=half.copy(); h['id']='37'+h.PERMIT_NUM.str.replace('-',''); a['pre']=h.groupby('id').GAS_QUANTITY.sum().reindex(a.index).fillna(0)
    f=h[h.GAS_QUANTITY.fillna(0)>0].groupby('id').t0.min(); f=(f.dt.year-2010)*12+f.dt.month-1; a['firsthalf']=f.reindex(a.index)
    g=mon.sort_values('t').groupby('id').last(); a=a.join(g[['LATITUDE_DECIMAL','LONGITUDE_DECIMAL','CLIENT','WELL_STATUS']]).rename(columns=dict(LATITUDE_DECIMAL='lat',LONGITUDE_DECIMAL='lon',CLIENT='op',WELL_STATUS='status')); a['st']='PA'
    print(p.groupby(p.t0.dt.year).GAS_QUANTITY.sum()/1e9)
    r=xl.read('wvg/WVGES Marcellus Wells.xlsx'); w=r['xl/worksheets/sheet3.xml']; W=pd.DataFrame(w[2:],columns=w[1]); q=r['xl/worksheets/sheet7.xml']; Q=pd.DataFrame(q[2:],columns=q[1]); r=xl.read('wvg/WVGES Horizontal Wells.xlsx'); H=r['xl/worksheets/sheet3.xml']; H=pd.DataFrame(H[2:],columns=H[1])
    W.to_pickle('wv_marc.pkl'); H.to_pickle('wv_hz.pkl'); print(W['Well Type'].value_counts().head(3),len(W),W['API Number'].nunique()); print(Q['WELL ORIENTATION'].value_counts(),Q.YEAR.max())
    M=[]; mo='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
    # A well that changed hands has one row per operator. Take each month from whoever reported it; where both did, the figures are near copies.
    gc=[c for c in Q if c.startswith('G_')]; Q[gc]=Q[gc].apply(pd.to_numeric,errors='coerce').fillna(0); Q=Q.groupby(['API','YEAR'],as_index=False).agg({**{c:'max' for c in gc},'WELL ORIENTATION':'first'})
    for k,x in enumerate(mo): M.append(pd.DataFrame(dict(id=Q.API,t=(pd.to_numeric(Q.YEAR)-2010)*12+k,gas=pd.to_numeric(Q['G_'+x],errors='coerce').fillna(0))))
    M=pd.concat(M); M=M[M.t<=191]
    x=pd.read_excel('wv/2026Q2_Horizontal_H6A_Production_Totals.xlsx',dtype={'API':str})
    for k,n in enumerate(['Jan','Feb','Mar','Apr','May','Jun']): M=pd.concat([M,pd.DataFrame(dict(id=x.API,t=192+k,gas=pd.to_numeric(x[n+'_Gas'],errors='coerce').fillna(0)))])
    o=Q.drop_duplicates('API').set_index('API'); b=run(M[M.id.isin(set(W['API Number']))]); b['orient']=o['WELL ORIENTATION'].reindex(b.index); b['st']='WV'
    print('WV wells',len(b),b.orient.value_counts()); y=M[M.id.isin(b.index)]; print((y.groupby(2010+y.t//12).gas.sum()/1e9).round(2).tail(12))
    W['TVD']=pd.to_numeric(W['TVD on Cmpl Rpt'],errors='coerce'); W['PT']=pd.to_numeric(W['Target Fm TVD on Pmt'],errors='coerce'); W['LL']=pd.to_numeric(W['Lateral Length'],errors='coerce'); 
    for c,n in(('Surface Loc Latitude','lat'),('Surface Loc Longitude','lon'),('Btm Hole Loc Latitude','blat'),('Btm Hole Loc Longitude','blon'),('Elevation (ft)','elev')): W[n]=pd.to_numeric(W[c],errors='coerce')
    V=W.sort_values('LL').groupby('API Number').last(); b=b.join(V[['lat','lon','blat','blon','elev','TVD','PT','LL','LL Source','Operator at Completion','Last Producing Operator','Completion Date','Btm Hole Flag','Scanned/Raster Logs at WVGES','Digitized/LAS Logs at WVGES','Rock Pressure at Surface (psi)','Deepest Fm Penetrated','Completion Zone(s)']]); 
    a.to_pickle('PA.pkl'); b.to_pickle('WV.pkl'); print(b[['TVD','PT','LL','blat','elev']].notna().mean()); print(b[b.LL>1000][['LL','TVD']].describe()); print(b['LL Source'].value_counts(),b['Btm Hole Flag'].value_counts())
    print(a.before2015.value_counts(),a.c12.astype(float).describe())
