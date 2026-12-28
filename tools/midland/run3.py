from model import *
import model,warnings; warnings.filterwarnings('ignore')
rng=np.random.default_rng(1); R=pd.read_pickle('wf.pkl'); q=R[R.nm=='model'].copy(); q['P']=q.p*q.c12_100
w2=w[w.c12>2000].reset_index(drop=True); q['mx']=w2.mx.values[q.i]; q['my']=w2.my.values[q.i]
# A: chance that a group lands within 5%: random wells of one half-year, and neighbours (one operator-size patch)
def grp(q,n,near,reps=4000):
    e=[]; G=[g for _,g in q.groupby('T') if len(g)>=n]; wt=np.array([len(g) for g in G])/sum(len(g) for g in G)
    for _ in range(reps):
        g=G[rng.choice(len(G),p=wt)]
        if near: c=g.iloc[rng.integers(len(g))]; j=np.argsort((g.mx-c.mx)**2+(g.my-c.my)**2).values[:n]
        else: j=rng.choice(len(g),n,replace=False)
        e.append(g.P.values[j].sum()/g.c12.values[j].sum()-1 if 'c12' in g else g.P.values[j].sum()/g.act.values[j].sum()-1)
    e=np.array(e); return round(100*(abs(e)<.05).mean()),round(100*(abs(e)<.10).mean()),round(100*np.quantile(abs(e),.8),1)
print('A future wells: group size -> % within 5, % within 10, miss not exceeded 80% of time')
for n in(1,5,10,25,50,100,200): print(n,'random',grp(q,n,False),'neighbours',grp(q,n,True))
# B: same-era test on unseen land (blocked), all years
D=w2; Y=np.log(D.c12/D.len_ft).values; par=(6,.7,100); base=lambda:M(*par)
o=smear(base,D,Y); k=D.c12.sum()/(np.exp(o)*D.len_ft).sum(); D=D.copy(); D['P']=k*np.exp(o)*D.len_ft; D['T']=0
print('B unseen land, same era',score(D.c12.values,D.P.values)); n0=smear(Null,D,Y); k0=D.c12.sum()/(np.exp(n0)*D.len_ft).sum(); print('  average per foot',score(D.c12.values,(k0*np.exp(n0)*D.len_ft).values))
for n in(1,10,25,50,100,200,400): print(n,'random',grp(D,n,False),'neighbours',grp(D,n,True))
res=np.log(D.c12/D.P); s=res.std(); print('residual log sd',round(s,3),'raw log sd',round(Y.std(),3)); t=cKDTree(D[['mx','my']]); 
for lo,hi in((0,1),(1,3),(3,6),(6,12),(12,25)):
    pr=t.query_pairs(hi,output_type='ndarray'); dd=np.linalg.norm(D[['mx','my']].values[pr[:,0]]-D[['mx','my']].values[pr[:,1]],axis=1); pr=pr[dd>=lo]; pr=pr[rng.choice(len(pr),min(len(pr),200000),replace=False)]; z=(res-res.mean()).values/s; print(f'  error correlation {lo}-{hi} mi',round((z[pr[:,0]]*z[pr[:,1]]).mean(),3))
cv=np.sqrt(np.exp(s*s)-1); print('wells needed if errors independent, 80/90/95%:',[round((zz*cv/.05)**2) for zz in(1.2816,1.6449,1.96)])
# C: does brine / extra info help on unseen land
F0=model.feats
def test(name,f): model.feats=f; oo=smear(base,D,Y); print(f'C {name:34s} log-MSE {((oo-Y)**2).mean():.5f}')
test('all inputs',F0)
test('+ brine salinity',lambda d,y:np.c_[F0(d,y),np.log(d.tds/1e5),d.dbrine])
for i,n in enumerate(('length','sand/ft','water/ft','depth','depth^2','older neighbours','co-developed','year')): test('without '+n,lambda d,y,i=i:np.delete(F0(d,y),i,1) if i!=7 else np.c_[F0(d,y)[:,:7],F0(d,y)[:,7]*0])
model.feats=F0; class_no=lambda:M(6,1e6,100); oo=smear(class_no,D,Y); print('C without the map (completion only)',round(((oo-Y)**2).mean(),5))
m=base().fit(D,Y); print('coefs per unit',dict(zip(F,(m.b/m.sd).round(3))))
