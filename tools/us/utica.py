import pandas as pd,numpy as np,pickle,glob,warnings; warnings.filterwarnings('ignore')
# Pennsylvania rock layers
f=pd.read_csv('pa_form_All.csv',encoding='utf-8-sig',low_memory=False); f['id']='37'+f.API.str.replace('-',''); f=f[f.FORMATION_TYPE=='Producing']; g=f.groupby('id').FORMATION.agg(lambda s:set(s.dropna()))
DEEP={'UTICA SHALE','POINT PLEASANT','TRENTON LIMESTONE','BLACK RIVER LIMESTONE','TRENTON GRAVEL'}; MAR={'MARCELLUS','UNION SPRINGS','CHERRY VALLEY LIMESTONE','HAMILTON','ONONDAGA LIMESTONE'}; UP={'BURKET','GENESEE','GENESEO','MIDDLESEX','RHINESTREET SHALE','RHINESTREET','TULLY'}
def play(s):
    d,m,u=bool(s&DEEP),bool('MARCELLUS' in s or 'UNION SPRINGS' in s),bool(s&UP)
    return 'both' if d and m else 'utica' if d else 'marcellus' if m else 'upper' if u else 'marcellus?' if s&MAR else 'other'
P=g.map(play); a=pd.read_pickle('PA2.pkl'); a=a[a.conf=='Horizontal Well'].copy(); a['play']=P.reindex(a.index); print(a.play.value_counts(dropna=False)); print(a.groupby('play').c12.apply(lambda s:s.astype(float).describe()[['count','50%']]).unstack().round(0))
b=a[a.play=='both']; print(b.farm.head(25).tolist()); print(a[(a.play=='marcellus')&a.farm.fillna('').str.contains(r'UTICA|\bUT\b| U$|[0-9]U$')].farm.head(20).tolist(),(a[(a.play=='marcellus')].farm.fillna('').str.contains('UTICA')).sum())
a[['play']].to_pickle('paplay.pkl')
L=[]
for q in ['2020_AllQtrs_FINAL_11172022','2021_AllQtrs_FINAL_11172022','2022_AllQtrs_FINAL_03032023','2023_AllQtrs_FINAL_05312024','2024_AllQtrs','2025_AllQtrs_FINAL_20260420','2026_3rd_Quarter_20261124']:
    d=pd.read_excel(f'oh/{q}.xlsx',dtype={0:str}); d.columns='api yr q op cty twp name oil gas brine days first'.split(); L.append(d)
o=pd.concat(L); o['id']=o.api.str[:10]; o['q']=pd.to_numeric(o.q,errors='coerce'); o=o[o.q.between(1,4)]; o['first']=pd.to_datetime(o['first'],errors='coerce'); print(len(o),o.id.nunique(),o.groupby('yr').gas.sum()/1e9); print('dup',o.duplicated(['id','yr','q']).sum()); o.to_pickle('ohq.pkl')
h=pd.DataFrame([x['attributes'] for x in pickle.load(open('oh4.pkl','rb'))]); h['id']=h.API_WELLNO.str[:10]; print(h[['BH_LAT','TOE_LAT83','HEEL_LAT83']].notna().mean(),h.id.is_unique); print(o.id.drop_duplicates().isin(h.id).mean()); ln=[(x['attributes']['API_WELLNO'][:10],x['geometry']['paths'][0]) for x in pickle.load(open('oh6.pkl','rb')) if x.get('geometry') and x['geometry'].get('paths')]; print(len(ln),pd.Series([len(p) for _,p in ln]).value_counts().head())
fd=o.groupby('id')['first'].min(); print(fd.dt.year.value_counts().sort_index().to_dict(),fd.isna().sum())
