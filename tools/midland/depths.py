# Depth and completion date for every well in the area, from the root record of the state well database.
import gzip,pandas as pd; L=247
C={'329','317','227','173','461','383','003','135','115','033','235','105','451'}; r=[]
with gzip.open('/home/claude/rrc/well.ebc.gz') as f:
    while True:
        b=f.read(L*200000)
        if not b: break
        for i in range(0,len(b)-L+1,L):
            if b[i:i+2]==b'\xf0\xf1':
                s=b[i:i+110].decode('cp037')
                if s[2:5] in C: r.append((s[2:10],s[20:28],s[28:33],s[33:110]))
d=pd.DataFrame(r,columns=['api','date','depth','rest']); d['depth']=pd.to_numeric(d.depth,errors='coerce'); d.to_pickle('/home/claude/rrc/depths.pkl'); print(len(d))
