import sys; sys.path.insert(0,'/home/claude/rrc'); sys.path.insert(0,'/home/claude/tx')
import numpy as np,pandas as pd; from layers import predict
from sklearn.linear_model import LogisticRegression; from sklearn.preprocessing import StandardScaler; from sklearn.pipeline import make_pipeline
from sklearn.ensemble import HistGradientBoostingClassifier
d=pd.read_pickle('/home/claude/rrc/layers.pkl'); h=pd.read_pickle('/home/claude/tx/h.pkl').reset_index(drop=True); w=pd.read_pickle('/home/claude/tx/w2.pkl')
Z=['Upper Spraberry','Lower Spraberry','Dean','Wolfcamp','Strawn']
def add(f):
    q=f[['mx','my']].values
    for z in Z: f['t_'+z],f['d_'+z]=predict(d[d.z==z],q)
    f['toWC']=f.tvd_ft-f['t_Wolfcamp']; f['toDean']=f.tvd_ft-f['t_Dean']; f['toLS']=f.tvd_ft-f['t_Lower Spraberry']; f['wcThick']=f['t_Strawn']-f['t_Wolfcamp']; f['rel']=f.toWC/f.wcThick.clip(300); return f
h=add(h); w=add(w); h.to_pickle('hz.pkl'); w.to_pickle('wz.pkl')
k=w[w.zone.notna()&(w[['d_Dean','d_Wolfcamp','d_Lower Spraberry']].max(axis=1)<4)].copy(); print(len(k)); print(k.groupby('zone')[['toLS','toDean','toWC','rel']].describe(percentiles=[.1,.5,.9]).T.round(2).to_string()[:4200])
b=(np.floor(k.mx/6)*1000+np.floor(k.my/6)).values; u=np.unique(b); np.random.default_rng(1).shuffle(u); fo={x:i%5 for i,x in enumerate(u)}; f=np.array([fo[x] for x in b])
for nm,X in(('depth only',k[['tvd_ft','mx','my']]),('position to layers',k[['toLS','toDean','toWC','rel']])):
    p=np.empty(len(k),object)
    for i in range(5): m=make_pipeline(StandardScaler(),LogisticRegression(C=3,max_iter=2000)).fit(X[f!=i],k.zone[f!=i]); p[f==i]=m.predict(X[f==i])
    print(nm,'zone right on unseen 6-mile blocks',round((p==k.zone).mean()*100,1)); 
print(pd.crosstab(k.zone,p))
