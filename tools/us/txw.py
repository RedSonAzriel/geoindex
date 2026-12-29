import gzip,pandas as pd,pickle; L=247
R=[];T=[];loc={}
api=None
with gzip.open('/home/claude/rrc/well.ebc.gz') as f:
    while True:
        b=f.read(L*200000)
        if not b: break
        for i in range(0,len(b)-L+1,L):
            t=b[i:i+2]
            if t==b'\xf0\xf1': s=b[i:i+110].decode('cp037'); api=s[2:10]; R.append((api,s[20:28],s[28:33]))
            elif t==b'\xf0\xf9':
                s=b[i+5:i+42].decode('cp037'); 
                if s[32:].isdigit() and int(s[32:])>300: T.append((api,s[:32].strip().upper(),int(s[32:])))
            elif t==b'\xf1\xf3': loc[api]=b[i+132:i+152].decode('cp037')
R=pd.DataFrame(R,columns=['api','date','depth']); R['depth']=pd.to_numeric(R.depth,errors='coerce'); R.to_pickle('txroot.pkl'); pd.DataFrame(T,columns=['api','name','depth']).to_pickle('txtops.pkl'); pd.Series(loc).to_pickle('txloc.pkl'); print(len(R),len(T),len(loc))
