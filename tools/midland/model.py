import numpy as np,pandas as pd
from scipy.spatial import cKDTree
from scipy.linalg import cho_factor,cho_solve
from sklearn.ensemble import HistGradientBoostingRegressor
w=pd.read_pickle('w.pkl')
w=w[(w.sandft.between(300,5000))&(w.watft.between(8,120))].copy()
F=['llen','lsand','lwat','tvd','tvd2','par','cod','yr']
def feats(d,ycap):
    return np.c_[np.log(d.len_ft/10000),np.log(d.sandft/1800),np.log(d.watft/42),(d.tvd_ft-8800)/1000,((d.tvd_ft-8800)/1000)**2,np.log1p(d.parents),np.log1p(d.codev),np.minimum(d.yr,ycap)-2020]
def krig(Xt,r,Xs,ell,nug,sill,k=60):
    # local simple kriging of residuals: x,y miles, depth scaled (300 ft ~ 1 'mile unit' via zs)
    tr=cKDTree(Xt); d,j=tr.query(Xs,k=min(k,len(Xt))); out=np.zeros(len(Xs)); var=np.zeros(len(Xs))
    for i in range(len(Xs)):
        P=Xt[j[i]]; D=np.linalg.norm(P[:,None]-P[None],axis=2); K=sill*np.exp(-D/ell)+nug*np.eye(len(P)); c=sill*np.exp(-d[i]/ell); f=cho_factor(K); s=cho_solve(f,c); out[i]=s@r[j[i]]; var[i]=sill+nug-c@s
    return out,var
def coords(d,zs): return np.c_[d.mx,d.my,d.tvd_ft/zs]
class M:
    def __init__(s,ell=6,ratio=1.2,zs=150,ridge=3,year=True): s.p=(ell,ratio,zs,ridge,year)
    def fit(s,d,y):
        ell,ratio,zs,ridge,year=s.p; s.ycap=d.yr.max(); X=feats(d,s.ycap); 
        if not year: X[:,-1]=0
        s.mu=X.mean(0); s.sd=X.std(0)+1e-9; Z=(X-s.mu)/s.sd; s.b0=y.mean(); s.b=np.linalg.solve(Z.T@Z+ridge*np.eye(Z.shape[1]),Z.T@(y-s.b0)); r=y-s.b0-Z@s.b
        # one GLS-like refinement: remove local mean then refit
        s.Xt=coords(d,zs); v=r.var(); s.nug=v*ratio/(1+ratio); s.sill=v/(1+ratio)
        for _ in range(3):
            tr=cKDTree(s.Xt); dd,j=tr.query(s.Xt,k=26); W=np.exp(-dd[:,1:]/ell); g=(W*r[j[:,1:]]).sum(1)/(W.sum(1)+ratio); s.b=np.linalg.solve(Z.T@Z+ridge*np.eye(Z.shape[1]),Z.T@(y-s.b0-g)); r=y-s.b0-Z@s.b
        s.r=r; e,_=krig(s.Xt,r,s.Xt[:0],ell,s.nug,s.sill) if False else (None,None); return s
    def predict(s,d):
        X=feats(d,s.ycap)
        if not s.p[4]: X[:,-1]=0
        g,v=krig(s.Xt,s.r,coords(d,s.p[2]),s.p[0],s.nug,s.sill); s.v=v; return s.b0+((X-s.mu)/s.sd)@s.b+g
class HGB:
    def fit(s,d,y): s.ycap=d.yr.max(); s.m=HistGradientBoostingRegressor(max_iter=250,learning_rate=.05,min_samples_leaf=25,l2_regularization=2,random_state=0).fit(np.c_[feats(d,s.ycap),d.mx,d.my],y); return s
    def predict(s,d): return s.m.predict(np.c_[feats(d,s.ycap),d.mx,d.my])
class Null:
    def fit(s,d,y): s.a=y.mean(); return s
    def predict(s,d): return np.full(len(d),s.a)
class NN:
    def fit(s,d,y): s.t=cKDTree(coords(d,150)); s.y=y; return s
    def predict(s,d): _,j=s.t.query(coords(d,150),k=10); return s.y[j].mean(1)
def smear(m,d,y,k=5,seed=0):
    # multiplicative factor so barrels, not logs, are unbiased: estimated on held-out blocks inside training data
    b=blocks(d,6); u=np.unique(b); rng=np.random.default_rng(seed); rng.shuffle(u); fold={x:i%k for i,x in enumerate(u)}; f=np.array([fold[x] for x in b]); p=np.zeros(len(d))
    for i in range(k): p[f==i]=m().fit(d[f!=i],y[f!=i]).predict(d[f==i])
    return p
def blocks(d,mi): return (np.floor(d.mx/mi).astype(int)*10007+np.floor(d.my/mi).astype(int)).values
def score(act,pred):
    e=pred/act-1; return dict(n=len(act),group_bias=round(100*(pred.sum()/act.sum()-1),1),median_abs=round(100*np.median(abs(e)),1),within5=round(100*(abs(e)<.05).mean(),1),within20=round(100*(abs(e)<.2).mean(),1),r2=round(1-((act-pred)**2).sum()/((act-act.mean())**2).sum(),3))
