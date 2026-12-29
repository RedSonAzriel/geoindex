# Does knowing a well's position among the rock layers improve the first-year oil forecast?
from model import *
import model,warnings; warnings.filterwarnings('ignore')
z=pd.read_pickle('/home/claude/rrc/wz.pkl')
cols=['toLS','toDean','toWC','rel','wcThick','t_Dean','t_Wolfcamp']; A=w.merge(z[['i']+cols],on='i'); A=A[A.c12>2000].reset_index(drop=True); A['okz']=1
for c in cols: A[c]=A[c].fillna(A[c].median())
base=model.feats
def layers(d,y):
    X=base(d,y); a=np.clip(d.toWC/1000,-1.5,2); r=np.clip(d.toLS/1000,-1,3)
    # smooth bumps along the column, one roughly per bench
    bump=[np.exp(-0.5*((d.toWC-c)/140)**2) for c in(-780,-290,-40,110,370,900)]
    return np.c_[X[:,:3],X[:,5:7],np.array(bump).T,np.clip(d.wcThick/1000,.3,3),X[:,-1]]
def coords_rel(d,zs): return np.c_[d.mx,d.my,d.toWC/zs]
yv=np.log(A.c12/A.len_ft).values; bl=blocks(A,6); u=np.unique(bl); np.random.default_rng(3).shuffle(u); fo={x:i%5 for i,x in enumerate(u)}; f=np.array([fo[x] for x in bl])
co=model.coords
def test(nm,ft,cr,zs):
    model.feats=ft; model.coords=cr; p=np.zeros(len(A)); mk=lambda:M(6,.7,zs,3,False)
    # last column is always year and is zeroed
    for i in range(5): p[f==i]=mk().fit(A[f!=i],yv[f!=i]).predict(A[f==i])
    s=score(A.c12,np.exp(p)*A.len_ft*A.c12.sum()/(np.exp(p)*A.len_ft).sum()); out=[]
    for Y in range(2020,2025):
        T=Y*12; tr=(A.t0+13<=T).values; te=((A.t0>=T)&(A.t0<T+12)).values; m=mk().fit(A[tr],yv[tr]); q=np.exp(m.predict(A[te]))*A.len_ft[te]; ptr=smear(mk,A[tr].reset_index(drop=True),yv[tr]); o=np.argsort(-A.t0[tr].values,kind='stable')[:200]; k=A.c12[tr].values[o].sum()/(np.exp(ptr[o])*A.len_ft[tr].values[o]).sum(); e=q*k/A.c12[te]-1; out.append((round(100*(q.sum()*k/A.c12[te].sum()-1),1),round(100*np.median(abs(e)),1)))
    print(nm,'new land:',{k:s[k] for k in('median_abs','within20','r2')},'| future years (group miss, typical well miss):',out)
test('now: true depth',base,co,100)
test('layers as terms',layers,co,100)
for zs in(60,100,160): test(f'layers + neighbours matched by layer, zs {zs}',layers,coords_rel,zs)
model.feats=base; test('true depth, neighbours by layer',base,coords_rel,100)
