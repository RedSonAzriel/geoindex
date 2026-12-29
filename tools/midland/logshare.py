# Share of Midland Basin completion filings (form L-1) that say an electric log was run or is on file.
import zipfile,glob,re,collections,pandas as pd
C={'329','317','227','173','461','383','003','135','115','033','235','105','451'}; hz=set(pd.read_pickle('/home/claude/tx2/h.pkl').api10.str[2:])
i=open('/home/claude/rrc/cm.txt',errors='ignore').read(); a=[m for m in re.finditer(r'\n *W-2 Data Column',i)]; 
rec={}
for f in glob.glob('/home/claude/rrc/comp/*.zip'):
    z=zipfile.ZipFile(f)
    for n in z.namelist():
        if not n.endswith('.dat'): continue
        t=z.read(n).decode('latin1'); head=t.split('\n')[0]; p=re.search(r'^PACKET\{(.*)$',t,re.M)
        if not p: continue
        q=p[1].split('{'); api=q[5]
        if api[:3] not in C: continue
        l=re.search(r'^L-1\{(.*)$',t,re.M); rec[api]=dict(api=api,file=f,first='New' if False else q[4],w2=(re.search(r'^W-2\{(.*)$',t,re.M) or [0,None])[1],l1=l[1].split('{')[3:] if l else None,head=head)
d=pd.DataFrame(rec.values()); d['hz']=d.api.isin(hz); print(len(d),'wells;',d.hz.sum(),'horizontal; with L-1 form',d.l1.notna().mean().round(2)); print(d.l1.dropna().head(6).tolist())
k=d[d.l1.notna()].copy()
for j,c in enumerate(['notrun','run','confreq','confgr','onfile','attached']): k[c]=k.l1.str[j]
print(k.groupby('hz')[['notrun','run','confreq','confgr','onfile','attached']].agg(lambda x:(x=='Y').mean().round(3))); print(k.hz.value_counts())
print(d.w2.dropna().map(lambda m:m.split('{')[-12:]).head(5).tolist(), d['head'].head(4).tolist())

W=d[d.w2.notna()].copy(); W['f']=W.w2.str.split('{'); print(W.f.str.len().value_counts().head(3)); N=W.f.str.len().mode()[0]; W=W[W.f.str.len()==N]
for c in range(N):
    v=W.f.str[c]; u=v.value_counts()
    if len(u)<=14 and u.index.str.fullmatch(r'\d{1,2}|').all() and len(u)>3: print(c,dict(u))
print(W.f.str[-6:].head(4).tolist()); tx=W[W.w2.str.contains('GAMMA|MWD|MUD',case=False)]; print('mentions gamma/MWD/mud',W.hz.sum(), tx.hz.sum())
print(d.groupby(['hz',d.l1.notna()]).size()); print(d[d.l1.isna()]['head'].str.replace(r'^\d+\{','',regex=True).str.slice(0,60).value_counts().head(8)); print(d[d.l1.notna()]['head'].str.replace(r'^\d+\{','',regex=True).str.slice(0,90).value_counts().head(8))
d.to_pickle('/home/claude/rrc/ls.pkl')
