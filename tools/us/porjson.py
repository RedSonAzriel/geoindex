import pickle,json,numpy as np,pandas as pd,sys; sys.path.insert(0,'/home/claude/logs'); from core import CORE
f=lambda v,r=3:None if v is None or v!=v else round(float(v),r)
def prof(z,a,b,step):
    o=[]
    for d in np.arange(a,b,step):
        m=z[(z.d>=d)&(z.d<d+step)]; g=lambda c,r:f(m[c].median(),r) if c in m and m[c].notna().any() else None
        o.append([round(float(d+step/2)),g('rhob',3),g('nphi',3),g('gr',0),g('toc',1),g('phie',3)])
    return o
K=pd.read_pickle('/home/claude/logs/KA.pkl').reset_index(names='d'); K['rhob']=2.71-1.71*K.dphi; ok=K.cal<9.75; wash=lambda a,b:round(float((~ok&K.cal.notna())[(K.d>=a)&(K.d<b)].mean()*100))
A=pd.read_pickle('/home/claude/logs/A.pkl').reset_index(names='d'); A['nphi']=A.por
M=pd.read_pickle('/home/claude/logs/M5.pkl'); 
for q in('dphi','nphi'): M.loc[M[q+'_q']<=.2,q]=np.nan
M=M.rename(columns={'depth':'d'}) if 'depth' in M else M.reset_index(names='d'); M['rhob']=2.71-1.71*M.dphi
def lay(z,L,w=None): return [dict(n=n,top=a,base=b,rhob=f(z[(z.d>=a)&(z.d<b)].rhob.median()) if 'rhob' in z else None,lo=f(z[(z.d>=a)&(z.d<b)].rhob.quantile(.1)) if 'rhob' in z else None,hi=f(z[(z.d>=a)&(z.d<b)].rhob.quantile(.9)) if 'rhob' in z else None,nphi=f(z[(z.d>=a)&(z.d<b)].nphi.median()),gr=f(z[(z.d>=a)&(z.d<b)].gr.median(),0) if 'gr' in z else None,wash=w(a,b) if w else None) for n,a,b in L]
mid=[dict(api=17333475,name='Underwood 9 #1HR',county='Glasscock',year=2009,layers=lay(K,[('Wolfcamp',6338,8243),('Cline and Canyon',8243,9358),('Strawn',9358,9540)],wash),log=prof(K,6250,9600,10)),
 dict(api=17335138,name='Marlin 47 #2H',county='Glasscock',year=2012,layers=lay(M,[('Wolfcamp, lower part',8465,8827),('Cline and Canyon',8827,9436)])),
 dict(api=31737349,name='Kimberly #701',county='Martin',year=None,layers=lay(A,[('Spraberry',8150,9355),('Dean',9355,9640),('Wolfcamp',9640,10675),('Strawn',10675,11050)]),log=prof(A,8100,11050,10))]
D,R=pickle.load(open('por.pkl','rb')); q=R[(R['cov']>.9)&(R.base-R.top>=20)].drop_duplicates('api').sort_values('rhob'); mar=[]
for r in q.itertuples():
    o=dict(api=int(r.api[2:]),county=r.county,top=int(r.top),base=int(r.base),rhob=f(r.rhob),nphi=f(r.nphi),gr=f(r.gr,0),toc=f(r.toc,1),phie=f(r.phie))
    if r.api in('4704103640','4703300527','4709501121','4706700653'): o['log']=prof(D[r.api],r.top-120,r.base+30,2)
    mar.append(o)
b=9680; z=K[(K.d>=9358-407)&(K.d<9358)]; mid[0]['cline']=f(z.rhob.median()); z=M[(M.d>=9436-407)&(M.d<9436)]; mid[1]['cline']=f(z.rhob.median()); print(mid[0]['cline'],mid[1]['cline']); core=[[round(b-d),round(p,1),round(t,1)] for d,p,t in CORE if d<=b]
json.dump(dict(midland=mid,core=core,marcellus=mar),open('/home/claude/geoindex/public/porosity.json','w'),separators=(',',':')); print(json.dumps([dict(x,log=len(x.get('log',[]))) for x in mid],indent=0)); print(len(mar),sum(1 for m in mar if m['toc']),sum(1 for m in mar if m['nphi']),len(core)); t=[m for m in mar if m['toc']]; print(np.mean([m['toc'] for m in t]),np.mean([m['rhob'] for m in mar]),np.mean([m['nphi'] for m in mar if m['nphi']]))
