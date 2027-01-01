import zipfile,pandas as pd,json
C=json.load(open('/home/claude/nations/tools/codes.json')); z=zipfile.ZipFile('/home/claude/nations/raw/BACI_HS22_V202601.zip')
cc=pd.read_csv(z.open('country_codes_V202601.csv')); iso=dict(zip(cc.country_code,cc.country_iso3)); nm=dict(zip(cc.country_iso3,cc.country_name)); inv={v:k for k,v in iso.items()}; miss=[c for c in C if c not in inv]; print('not in trade data',miss)
codes={inv[c] for c in C if c in inv}; out=[]
for y in (2022,2023,2024):
    for d in pd.read_csv(z.open(f'BACI_HS22_Y{y}_V202601.csv'),chunksize=2_000_000,dtype={'k':str}): out.append(d[d.i.isin(codes)|d.j.isin(codes)])
d=pd.concat(out); d['v']=pd.to_numeric(d.v,errors='coerce'); d['i']=d.i.map(iso); d['j']=d.j.map(iso); d['h']=d.k.str.zfill(6).str[:4]; d.groupby(['t','i','j','h'],as_index=False).v.sum().to_parquet('/home/claude/nations/raw/trade4.parquet'); json.dump(nm,open('/home/claude/nations/raw/partners.json','w'))
d=pd.read_parquet('/home/claude/nations/raw/trade4.parquet'); e=d[d.i.isin(C)&(d.t==2024)].groupby(['i','h']).v.sum().reset_index(); e['r']=e.groupby('i').v.rank(ascending=False); m=d[d.j.isin(C)&(d.t==2024)].groupby(['j','h']).v.sum().reset_index(); m['r']=m.groupby('j').v.rank(ascending=False)
need=sorted(set(e[e.r<=8].h)|set(m[m.r<=6].h)); p=pd.read_csv(z.open('product_codes_HS22_V202601.csv'),dtype=str); p['h']=p.code.str.zfill(6).str[:4]; f=p.groupby('h').description.first(); print(len(need))
for h in need: print(h,f.get(h,'?')[:58])
