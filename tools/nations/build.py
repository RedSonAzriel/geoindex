# One file of figures per nation, from the raw downloads. Run: python3 tools/build.py
import json,zipfile,pandas as pd,numpy as np,os,re
B='/home/claude/nations/'; C=json.load(open(B+'tools/codes.json')); OUT=B+'out/'; os.makedirs(OUT,exist_ok=True)
M49=dict(DZA=12,AGO=24,BEN=204,BWA=72,BFA=854,BDI=108,CPV=132,CMR=120,CAF=140,TCD=148,COM=174,COD=180,COG=178,CIV=384,DJI=262,EGY=818,GNQ=226,ERI=232,SWZ=748,ETH=231,GAB=266,GMB=270,GHA=288,GIN=324,GNB=624,KEN=404,LSO=426,LBR=430,LBY=434,MDG=450,MWI=454,MLI=466,MRT=478,MUS=480,MAR=504,MOZ=508,NAM=516,NER=562,NGA=566,RWA=646,STP=678,SEN=686,SYC=690,SLE=694,SOM=706,ZAF=710,SSD=728,SDN=729,TZA=834,TGO=768,TUN=788,UGA=800,ZMB=894,ZWE=716)
I={v:k for k,v in M49.items()}; N={c:{} for c in C}
sig=lambda v,n=4: float(f'{v:.{n}g}')
# 1. World Bank
w=json.load(open(B+'raw/wdi.json')); META=w['meta']
for k,rows in w['data'].items():
    for c,y,v in rows:
        if c in N: N[c].setdefault('s',{}).setdefault(k,[]).append([y,sig(v)])
for c in C:
    for k in N[c]['s']: N[c]['s'][k].sort()
# 2. UN: value added by industry, US$ at the prices of each year
u=pd.read_excel(B+'raw/una2.bin',header=2); U=[('farm','Agriculture, hunting, forestry, fishing (ISIC A-B)'),('mine_util',None),('make','Manufacturing (ISIC D)'),('build','Construction (ISIC F)'),('trade','Wholesale, retail trade, restaurants and hotels (ISIC G-H)'),('move','Transport, storage and communication (ISIC I)'),('other','Other Activities (ISIC J-P)')]
ys=[y for y in u.columns if str(y).isdigit()]
for c in C:
    d=u[u.CountryID=={'TZA':835}.get(c,M49[c])].set_index('IndicatorName')
    if c=='SDN' or not len(d): d=d if len(d) else d
    if not len(d): print('UN none',c); continue
    f=lambda n: d.loc[n,ys].astype(float) if n in d.index else pd.Series(np.nan,index=ys)
    v={k:f(n) for k,n in U if n}; v['mine_util']=f('Mining, Manufacturing, Utilities (ISIC C-E)')-v['make']; tot=sum(v[k] for k,_ in U)
    N[c]['un']={'keys':[k for k,_ in U],'rows':[[int(y)]+[round(float(v[k][y]/tot[y]*100),1) if v[k][y]>=0 else None for k,_ in U] for y in ys if tot[y]>0 and all(np.isfinite(v[k][y]) for k,_ in U)]}
# 3. FAO
def fao(f):
    z=zipfile.ZipFile(B+'raw/'+f); n=[x for x in z.namelist() if 'NOFLAG' in x][0]; d=pd.read_csv(z.open(n),encoding='latin1',low_memory=False); d['c']=d['Area Code (M49)'].astype(str).str.strip("'").astype(int).map(I); return d[d.c.notna()]
p=fao('Production_Crops_Livestock_E_Africa.zip'); vp=fao('Value_of_Production_E_Africa.zip'); t=fao('Trade_CropsLivestock_E_Africa.zip'); print('FAO nations',p.c.nunique(),vp.c.nunique(),t.c.nunique(), set(C)-set(vp.c))
Y=lambda d: sorted(int(x[1:]) for x in d if re.fullmatch(r'Y\d{4}',x))
short=lambda s: re.sub(r'\s*\((corn)\)','',{'Cassava, fresh':'Cassava','Meat of cattle with the bone, fresh or chilled':'Beef','Meat of chickens, fresh or chilled':'Chicken','Meat of sheep, fresh or chilled':'Sheep meat','Meat of goat, fresh or chilled':'Goat meat','Raw milk of cattle':'Cow milk','Raw milk of camel':'Camel milk','Raw milk of goats':'Goat milk','Raw milk of sheep':'Sheep milk','Hen eggs in shell, fresh':'Eggs','Groundnuts, excluding shelled':'Groundnuts','Plantains and cooking bananas':'Plantains','Seed cotton, unginned':'Cotton','Beans, dry':'Dry beans','Cow peas, dry':'Cowpeas','Meat of pig with the bone, fresh or chilled':'Pork','Meat of camels, fresh or chilled':'Camel meat','Game meat, fresh, chilled or frozen':'Game meat','Natural rubber in primary forms':'Rubber','Cashew nuts, in shell':'Cashews','Coconuts, in shell':'Coconuts','Coffee, green':'Coffee','Tea leaves':'Tea','Onions and shallots, dry (excluding dehydrated)':'Onions','Other vegetables, fresh n.e.c.':'Other vegetables','Edible roots and tubers with high starch or inulin content, n.e.c., fresh':'Other roots and tubers','Mangoes, guavas and mangosteens':'Mangoes and guavas','Maize (corn)':'Maize','Kola nuts':'Kola nuts','Unmanufactured tobacco':'Tobacco','Chillies and peppers, green (Capsicum spp. and Pimenta spp.)':'Peppers','Other fruits, n.e.c.':'Other fruit','Other tropical fruits, n.e.c.':'Other tropical fruit','Other pulses n.e.c.':'Other pulses'}.get(s,s))
v=vp[vp.Element=='Gross Production Value (constant 2014-2016 thousand I$)']; single=v[~v.Item.str.contains('total|Total|Primary|primary|Cereals|indigenous|Agriculture|Crops$|Food$|Non Food|Livestock|Vegetables and Fruit|Roots and|Meat$|Milk,|Sugar Crops|Oilcrops|Eggs Primary',regex=True)]
Yv=Y(v); pr=p[p.Element=='Production']; Yp=Y(p)
for c in C:
    d=single[single.c==c].copy()
    if not len(d): continue
    ly=Yv[-1]; d['last']=d[f'Y{ly}']; top=d.dropna(subset=['last']).nlargest(10,'last'); ag=v[(v.c==c)&(v.Item=='Agriculture')]; L=[]
    for _,r in top.iterrows():
        q=pr[(pr.c==c)&(pr['Item Code']==r['Item Code'])&(pr.Unit=='t')]; ser=[[y,int(q.iloc[0][f'Y{y}'])] for y in Yp if len(q) and pd.notna(q.iloc[0][f'Y{y}'])] if len(q) else []
        L.append(dict(n=short(r.Item),v=sig(r['last']/1000,3),t=ser))
    N[c]['farm']={'year':ly,'top':L,'index':[[y,sig(ag.iloc[0][f'Y{y}']/1e3)] for y in Yv if len(ag) and pd.notna(ag.iloc[0][f'Y{y}'])]}
    for el,key in (('Export value','out'),('Import value','in')):
        q=t[(t.c==c)&(t.Element==el)]; 
        for y in reversed(Y(t)):
            if q[f'Y{y}'].notna().sum()>10: break
        N[c]['farm'][key+'_year']=y
# 4. Trade
lab=dict((x.strip()[:4],x.strip()[5:]) for x in open(B+'tools/labels.txt').read().split('|')); d=pd.read_parquet(B+'raw/trade4.parquet'); pn=json.load(open(B+'raw/partners.json')); fix={'Viet Nam':'Vietnam','USA':'United States','Dem. Rep. of the Congo':'DR Congo','Congo':'Republic of the Congo','United Rep. of Tanzania':'Tanzania','Rep. of Korea':'South Korea','Russian Federation':'Russia','Türkiye':'Turkey','China, Hong Kong SAR':'Hong Kong',"Côte d'Ivoire":"Côte d'Ivoire",'Other Asia, not elsewhere specified':'Taiwan and other Asia','Areas, not elsewhere specified':'Not stated','Central African Rep.':'Central African Republic','South African Customs Union':'South Africa','Southern African Customs Union (...1999)':'South Africa'}
part=lambda k: fix.get(re.sub(r' \(.*$','',pn.get(k,k)),re.sub(r' \(.*$','',pn.get(k,k))).replace('Belgium-Luxembourg','Belgium'); ships={'8901','8905','8906','8908','8904'}
for c in C:
    o={}
    for key,a,b,n in (('exports','i','j',10),('imports','j','i',8)):
        e=d[(d[a]==c)]; y=2024; x=e[e.t==y]; tot=x.v.sum(); g=x.groupby('h').v.sum().nlargest(n); q=x.groupby(b).v.sum().nlargest(8); mi=[h for h in g.index if h not in lab]
        if mi: print('no label',c,mi)
        o[key]={'total':sig(tot/1e6,4),'goods':[[lab.get(h,h),round(z/tot*100,1)] for h,z in g.items()],'with':[[part(k),round(z/tot*100,1)] for k,z in q.items()],'ships':round(float(x[x.h.isin(ships)].v.sum()/tot*100),1)}
    N[c]['trade']=dict(year=2024,**o)
# 5. USGS minerals
m=pd.read_csv(B+'raw/mcs_MCS2026_Commodities_Data.csv',encoding='cp1252'); m=m[m.Section.str.contains('World')]; NM={'Algeria':'DZA','Angola':'AGO','Botswana':'BWA','Burundi':'BDI','Cameroon':'CMR','Congo (Kinshasa)':'COD','Côte d’Ivoire':'CIV','Egypt':'EGY','Ethiopia':'ETH','Gabon':'GAB','Ghana':'GHA','Guinea':'GIN','Kenya':'KEN','Lesotho':'LSO','Madagascar':'MDG','Mali':'MLI','Mauritania':'MRT','Morocco':'MAR','Mozambique':'MOZ','Namibia':'NAM','Nigeria':'NGA','Rwanda':'RWA','Senegal':'SEN','Sierra Leone':'SLE','South Africa':'ZAF','Tanzania':'TZA','Togo':'TGO','Tunisia':'TUN','Uganda':'UGA','Zambia':'ZMB','Zimbabwe':'ZWE'}
num=lambda s: float(re.sub(r'[^\d.]','',str(s)) or 'nan') if re.search(r'\d',str(s)) else float('nan')
m['x']=m.Value.map(num); print(m.groupby('Statistics').size().to_dict())
wt=m[m.Country.str.contains('World total',na=False)]
for (ct,cm,dt,un),g in m[m.Country.isin(NM)&(m.Statistics=='Production')].fillna({'Statistics_detail':''}).groupby(['Country','Commodity','Statistics_detail','Unit']):
    g=g[g.x>0].sort_values('Year')
    if not len(g): continue
    r=g.iloc[-1]; k=wt[(wt.Commodity==cm)&(wt.Statistics=='Production')&(wt.Statistics_detail.fillna('').str.replace(': rounded','',regex=False).str.replace(' (rounded)','',regex=False)==dt)&(wt.Year==r.Year)]; sh=r.x/k.iloc[0].x*100 if len(k) and k.iloc[0].x>0 else None
    N[NM[ct]].setdefault('mine',[]).append(dict(n=cm,d=dt,u=un.strip(),y=str(r.Year),v=float(r.x),share=round(sh,1) if sh and sh<=100 else None))
# 6. USGS mines, plants, deposits, ports; power by fuel
import pyogrio,warnings; warnings.filterwarnings('ignore')
G='/vsizip/'+B+'raw/africa_gis.gdb.zip/'+zipfile.ZipFile(B+'raw/africa_gis.gdb.zip').namelist()[0].split('/')[0]; NAT=json.load(open(B+'tools/names.json')); GN={v:k for k,v in NAT.items()}; GN.update({'Cabo Verde':'CPV','Cape Verde':'CPV','Congo (Brazzaville)':'COG','Congo (Kinshasa)':'COD','Democratic Republic of the Congo':'COD','Republic of the Congo':'COG','Congo':'COG','The Gambia':'GMB','Gambia, The':'GMB','Gambia':'GMB','São Tomé and Principe':'STP','Sao Tome and Principe':'STP','São Tomé e Príncipe':'STP','Cote d\'Ivoire':'CIV','Swaziland':'SWZ'})
rd=lambda l: pyogrio.read_dataframe(G,layer=l,read_geometry=False); ok=lambda v: None if v is None or str(v).strip().lower() in ('','nan','<null>','none','unspecified','na') else str(v).strip()
lost=set()
def each(l):
    for r in rd(l).to_dict('records'):
        k=GN.get(re.sub('[\'\u2019\x92]+',"'",str(r['Country']))); 
        if not k: lost.add(r['Country']); continue
        yield k,r
U_={'Metric tons':'t','Kilograms':'kg','Carats':'carats'}
S={}
for k,r in each('AFR_Mineral_Facilities'):
    if r['FeatureTyp'] not in ('Mines and Quarries','Mineral Processing Plants','Brine'): continue
    w=ok(r['DsgAttr02']); S.setdefault((k,r['FeatureNam'],round(r['Latitude'],3),round(r['Longitude'],3)),[]).append((w,r))
for (k,nm_,la,lo),L in S.items():
    r=L[0][1]; cap=r['DsgAttr07']; w=list(dict.fromkeys(x for x,_ in L if x))
    N[k].setdefault('sites',[]).append([nm_,', '.join(w),'plant' if r['FeatureTyp']=='Mineral Processing Plants' else 'mine',la,lo,ok(r['OperateNam']),(f"{cap:,.0f} "+U_.get(r['DsgAttr08'],str(r['DsgAttr08']).lower())) if len(L)==1 and cap and cap>0 and ok(r['DsgAttr08']) and not ok(r['DsgAttr10']) else None,None if 'Active' in str(r['LocOpStat']) else {'C&M':'paused'}.get(r['LocOpStat'],str(r['LocOpStat']).lower())])
for k,r in each('AFR_Mineral_Deposits'): N[k].setdefault('deposits',[]).append([r['FeatureNam'],', '.join(x for x in (ok(r[f'DsgAttr0{i}']) for i in range(1,4)) if x),round(r['Latitude'],3),round(r['Longitude'],3)])
for k,r in each('AFR_Infra_Transport_Ports'):
    p_=N[k].setdefault('ports',[]); q=[r['FeatureNam'],round(r['Latitude'],3),round(r['Longitude'],3)]
    if not any(x[0]==q[0] for x in p_): p_.append(q)
for k,r in each('AFR_Infra_Power_Stations'):
    f=ok(r['DsgAttr04']); mw=r['DsgAttr02']
    if f and mw and mw>0: e=N[k].setdefault('power',{}); e[f]=round(e.get(f,0)+mw,1)
from shapely.geometry import MultiPolygon
g=pyogrio.read_dataframe(G,layer='AFR_Political_ADM0_Boundaries'); print('crs',g.crs); g=g.to_crs(4326)
for _,r in g.iterrows():
    k=GN.get(re.sub('[\'\u2019\x92]+',"'",str(r['Country'])))
    if not k: lost.add('shape '+str(r['Country'])); continue
    m_=r.geometry; P_=sorted(getattr(m_,'geoms',[m_]),key=lambda q:-q.area); big=P_[0].area; x0,y0,x1,y1=m_.bounds; tol=max(x1-x0,y1-y0)/260
    N[k]['shape']=[[[round(a,3),round(b,3)] for a,b,*_ in q.simplify(tol).exterior.coords] for q in P_[:25] if q.area>big*0.0006]
print('USGS names not used',lost,[c for c in C if 'shape' not in N[c]])
for c in C: json.dump(N[c],open(OUT+c+'.json','w'),ensure_ascii=False,separators=(',',':'))
last=lambda c,k: (N[c]['s'].get(k) or [None])[-1]
K=['SP.POP.TOTL','NY.GDP.MKTP.CD','NY.GDP.PCAP.CD','NY.GDP.MKTP.KD.ZG','FP.CPI.TOTL.ZG','NV.AGR.TOTL.ZS','NV.IND.MANF.ZS','NV.SRV.TOTL.ZS','SL.AGR.EMPL.ZS','ST.INT.ARVL','ST.INT.RCPT.CD','NE.EXP.GNFS.ZS','DT.DOD.DECT.GN.ZS','BX.TRF.PWKR.DT.GD.ZS','EG.ELC.ACCS.ZS','IT.NET.USER.ZS','SP.DYN.LE00.IN','SI.POV.DDAY','SP.URB.TOTL.IN.ZS','NY.GDP.TOTL.RT.ZS']
json.dump({'built':__import__('datetime').date.today().isoformat(),'names':{k:META[k]['name'] for k in META},'all':{c:dict({k:last(c,k) for k in K},top=N[c]['trade']['exports']['goods'][:3],farm=[a['n'] for a in N[c]['farm']['top'][:3]]) for c in C}},open(OUT+'index.json','w'),ensure_ascii=False,separators=(',',':'))
print({c:os.path.getsize(OUT+c+'.json')//1024 for c in C})
for c in ('KEN','COD','SSD'):
    x=N[c]; print(c,x['trade']['exports'],x['farm']['top'][0]['n'],[a['n'] for a in x['farm']['top']],x['un']['rows'][-1] if 'un' in x else None,x.get('mine'))
