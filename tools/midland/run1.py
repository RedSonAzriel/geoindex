from model import *
import itertools,warnings; warnings.filterwarnings('ignore')
for q in (12,24,36):
    d=w[(w[f'c{q}']>2000)].copy(); y=np.log(d[f'c{q}']/d.len_ft).values; t_known=d.t0+q+1
    cut=2022*12; tr=(t_known<=cut).values; te=((d.yr>=2022)).values
    print(f'== {q} months: train {tr.sum()} wells known by Jan 2022, test {te.sum()} wells fracked 2022+')
    D=d[tr]; Y=y[tr]
    if q==12:
        best=None
        for ell,ra,zs in itertools.product((3,6,12),(.7,1.5,3),(100,200)):
            p=smear(lambda:M(ell,ra,zs),D,Y); s=((p-Y)**2).mean()
            if best is None or s<best[0]: best=(s,ell,ra,zs)
        print('chosen on training blocks only',best); par=best[1:]
    for n,m in (('avg per foot',Null),('10 nearest wells',NN),('rock mesh + completion',lambda:M(*par)),('same, no year trend',lambda:M(*par,3,False)),('boosted trees',HGB)):
        c=smear(m,D,Y); L=D.len_ft.values; act=D[f'c{q}'].values; k=act.sum()/(np.exp(c)*L).sum()
        P=k*np.exp(m().fit(D,Y).predict(d[te]))*d.len_ft.values[te]; print(f'{n:26s} train-blocks',score(act,k*np.exp(c)*L),'\n'+' '*27+'FUTURE',score(d[f'c{q}'].values[te],P))
