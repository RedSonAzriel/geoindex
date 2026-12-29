# Marcellus porosity from West Virginia Geological Survey digital logs, at the survey's own layer picks.
import re,glob,os,numpy as np,pandas as pd
def las(f):
    t=open(f,encoding='latin-1').read(); nul=float(re.search(r'NULL\s*\.\S*\s+([-\d.]+)',t).group(1)) if re.search(r'NULL\s*\.\S*\s+([-\d.]+)',t) else -999.25
    sec=re.split(r'^~',t,flags=re.M); cur=[s for s in sec if s[:1].upper()=='C'][0]; C=[]
    for l in cur.splitlines()[1:]:
        m=re.match(r'\s*([^\s#.][^.]*?)\s*\.(\S*)\s*(.*)',l)
        if m and not l.startswith('#'): C.append((m[1].strip().upper(),m[2].upper(),m[3]))
    A=[s for s in sec if s[:1].upper()=='A'][0]; A=A[A.index('\n')+1:]; v=np.array(A.split(),dtype=object); v=pd.to_numeric(v,errors='coerce').astype(float); n=len(C); v=v[:len(v)//n*n].reshape(-1,n); v[np.isclose(v,nul)|(v<-900)]=np.nan
    return C,v,t
if __name__=='__main__':
    import collections; K=collections.Counter(); 
    for f in sorted(glob.glob('las/*')):
        try: C,v,_=las(f)
        except Exception as e: print(f,repr(e)[:80]); continue
        for c in C: K[c[0],c[1]]+=1
    print([k for k in K.most_common(150)])
