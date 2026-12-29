from trace import *
import pandas as pd,sys
a=np.unpackbits(np.load('a.npy'),axis=1)[:,:2064].astype(bool)
SEC={'main5':(32387,103660,20.08,2.0,205,853),'rep5':(104630,107860,20.08,2.0,205,853),'main2':(2805,31215,40.0,10.0,240,888)}
def interp(ys,v): return lambda y:np.interp(y,ys,v)
def run(name):
    y0,y1,step,ft,gx,px=SEC[name]
    yy=np.arange(y0+10,y1-300,250); g=[];p=[];tg=(gx,48.45,10);tp=(px,48.33,20)
    for y in yy:
        s,x,q=columns(a,y,tg,300); g.append((x,q)); tg=(x,48.45,10); s,x,q=columns(a,y,tp,300); p.append((x,q)); tp=(x,48.33,20)
    g=np.array(g);p=np.array(p); med=lambda v:pd.Series(v).rolling(5,center=True,min_periods=1).median().values
    pf=interp(yy,med(p[:,0]));pp=interp(yy,med(p[:,1]));gf=interp(yy,med(g[:,0]));gp=interp(yy,med(g[:,1]))
    ink=a.copy(); 
    # straighten sideways drift before looking for horizontal lines
    ys=np.arange(y0-6,y1+6); xi=(np.round(pf(ys))[:,None]+np.arange(20,700)).astype(int); flat=a[ys[:,None],xi]
    grid=grid_rows(flat,0,len(ys),0,680,step)+y0-6
    ys=np.arange(y0,y1); lines=np.arange(len(grid)); L=np.interp(ys,grid,lines)
    P=straight(a,y0,y1,pf,pp,20,968,grid); G=straight(a,y0,y1,gf,gp,10,486,grid)
    U=np.concatenate([P[:,870:966],P[:,3:735]],1)          # left part: readings above 30%, drawn wrapped round to the right edge
    def tr(S,k,extra): 
        E=np.where(np.isnan(S),0,1-np.nan_to_num(S)).astype(np.float32)+np.float32(extra); q=viterbi(E,k); return centre(np.nan_to_num(S,nan=0)*1.0+np.where(np.isnan(S),np.nan,0),q)
    U[:,88:101]=np.where(np.isnan(U[:,88:101]),np.nan,0)       # the track border is not the curve
    extra=np.zeros(U.shape[1],np.float32); extra[:96]=.3        # wrapped readings must be brief or have no rival
    u,h=tr(U,.004,extra); v,hg=tr(G[:,3:484],.01,0)
    d=pd.DataFrame(dict(y=ys,line=L,por=.3-(u-96+3)/967*.4,ph=h,gr=(v+3)/485*150,gh=hg)); d['px']=pf(ys)+pp(ys)*20*((u-96+3)/967); d['gx']=gf(ys)+gp(ys)*10*(v+3)/485; d['w']=pp(ys)*20; d['grid']=np.isnan(P[:,0]); d.to_pickle(name+'.pkl'); np.save(name+'_grid.npy',grid)
    print(name,'lines',len(grid),'feet covered',(len(grid)-1)*ft,'curve found: por',h[~np.isnan(P[:,0])].mean().round(3),'gr',hg[~np.isnan(P[:,0])].mean().round(3),'spacing',np.diff(grid).std().round(2))
for n in sys.argv[1:] or SEC: run(n)
