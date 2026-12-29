import gzip,collections,re,numpy as np,pandas as pd
C={'329','317','227','173','461','383','003','135','115','033','235','105','451'}; L=248
f=gzip.open('well.ebc.gz'); probe=f.read(L*40).decode('cp037'); 
L=next(n for n in range(200,300) if probe[n:n+2] in('02','03','13') and probe[:2]=='01' and all(probe[i*n:i*n+2].isdigit() for i in range(20))); print('record length',L); f.close()
rows=[];loc={};el={};cnt=collections.Counter();api=None;last=0;allc=collections.Counter()
with gzip.open('well.ebc.gz') as f:
    while True:
        b=f.read(L*200000)
        if not b: break
        for i in range(0,len(b)-L+1,L):
            t=b[i:i+2]
            if t==b'\xf0\xf1':
                a=b[i+2:i+10].decode('cp037'); allc[a[:3]]+=1
                if a[:3] in C: api=a; date=b[i+20:i+28].decode('cp037'); cnt[a[:3]]+=1
                else: api=None
            elif api:
                if t==b'\xf0\xf9':
                    d=b[i+37:i+42].decode('cp037'); rows.append((api,date,b[i+5:i+37].decode('cp037').strip().upper(),int(d) if d.isdigit() else 0))
                elif t==b'\xf1\xf3': loc[api]=b[i:i+L].decode('cp037')
                elif t==b'\xf0\xf3' and api not in el: el[api]=b[i+85:i+89].decode('cp037')
print(len(allc),'counties',cnt); df=pd.DataFrame(rows,columns=['api','date','name','depth']); print(len(df),df.api.nunique(),df[df.api.str[:3]=='461'].api.nunique()); df.to_pickle('tops.pkl'); pd.Series(loc).to_pickle('loc.pkl'); pd.Series(el).to_pickle('el.pkl')
s=pd.Series(loc); print(s[s.index.str[:3]=='329'].sample(3,random_state=1).tolist())
