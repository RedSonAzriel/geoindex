from trace import *; import pandas as pd
P=np.array(Image.open('/mnt/user-data/uploads/Downloads/15-151371_530904_429657.tif'))
OR=np.isin(P,[7]); YE=np.isin(P,[17]); TE=np.isin(P,[4,5,3,19]); DK=np.isin(P,[0,2,1]); INK=P!=16
def pinned(y):
    d=DK[y:y+250].mean(0); b=(-1,)
    for x0 in np.arange(376,394):
        for p in(24.85,24.9,24.95,25.,25.05):
            xs=np.round(x0+p*np.arange(21)).astype(int); s=np.maximum.reduce([d[xs-1],d[xs],d[xs+1]]); s=s.mean()+2*s[[0,10]].mean()   # the two thick lines
            if s>b[0]: b=(s,x0,p)
    return b
def geom(y0,y1):
    yy=np.arange(y0,y1-250,150); g=[]; x=(385,24.95)
    for y in yy:
        s,a_,b_=pinned(y); g.append((a_,b_,s)); x=(a_,b_)
    g=np.array(g); m=lambda i:pd.Series(g[:,i]).rolling(7,center=True,min_periods=1).median().values
    return (lambda y:np.interp(y,yy,m(0))),(lambda y:np.interp(y,yy,m(1))),g[:,2]
def cut(M,ys,x0,w,n): return M[ys[:,None],np.clip(np.round(x0[:,None]+w[:,None]*np.linspace(0,1,n)[None]).astype(int),0,P.shape[1]-1)].astype(np.float32)
def clean(R,nm):
    if nm in('dphi','cal'): return R
    R=R.copy(); n=R.shape[1]; g=R.mean(1)>.2; full=R.copy()
    for c in np.arange(0,n+1,25):                      # vertical grid line: keep ink only where a stroke crosses it
        c=min(c,n-1); lo,hi=max(0,c-3),min(n-1,c+3); side=np.maximum(full[:,max(0,lo-2)],full[:,min(n-1,hi+2)]); R[:,lo:hi+1]*=side[:,None]
    R[g]=0; up=np.vstack([np.zeros((1,n)),R[:-1]]); dn=np.vstack([R[1:],np.zeros((1,n))]); T=up+R+dn; T=T+np.roll(T,1,1)+np.roll(T,-1,1)
    return (R>0)*(T>=4).astype(np.float32)
def run(y0,y1,dep,name):
    xf,pf,s=geom(y0,y1); ys=np.arange(y0,y1); x0=xf(ys); w=pf(ys)*20; o={'y':ys,'depth':dep(ys)}
    por=lambda M:cut(M,ys,x0,w,500); left=lambda M:cut(M,ys,x0-326,w*.5,250)
    for nm,track,cols,k in(('dphi',por,((OR,0),(YE,.35)),.012),('nphi',por,((TE,0),),.012),('gr',left,((TE,0),),.015),('cal',left,((OR,0),),.03)):
        raw0=track(cols[0][0])
        E=np.ones((len(ys),500 if track is por else 250),np.float32); raw=clean(raw0,nm)
        for M,c in cols: E=np.where((raw if M is TE else track(M))>0,np.minimum(E,c),E)
        gridrow=(raw0.mean(1)>(.2 if nm in('nphi','gr') else .22))|(track(INK).mean(1)>.62); E[gridrow]=0; E[:,:3]=1; E[:,-3:]=1
        q=viterbi(E,k); n=E.shape[1]; hit=~gridrow&(raw[np.arange(len(q)),q]>0); near=pd.Series(hit.astype(float)).rolling(13,center=True,min_periods=1).mean().values
        c=q.astype(float)
        for i in np.flatnonzero(hit):
            l=h=q[i]
            while l>0 and raw[i,l-1]: l-=1
            while h<n-1 and raw[i,h+1]: h+=1
            if h-l<9: c[i]=(l+h)/2
        o[nm]={'dphi':.3-c/(n-1)*.4,'nphi':.3-c/(n-1)*.4,'gr':c/(n-1)*150,'cal':6+c/(n-1)*10}[nm]; o[nm+'_q']=near; o[nm+'_g']=gridrow; o[nm+'_x']=(x0 if track is por else x0-326)+c/(n-1)*(w if track is por else w*.5)
    d=pd.DataFrame(o); d.to_pickle(name+'.pkl'); print(name,'grid fit',s.min().round(2),np.median(s).round(2),{c:round(float((d[c+'_q']>.2).mean()),3) for c in('dphi','nphi','gr','cal')}); print('left edge range',x0.min(),x0.max()); return d
d5=lambda y:3800+(y-25981)/5.0808
if __name__=='__main__':
    run(24790,55500,d5,'K5'); run(5100,24150,lambda y:9628-(24180-y)/2.0323,'K2'); run(57920,60700,lambda y:(y-57920)/5.0808,'KR')
