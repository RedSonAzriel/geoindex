import k; from trace import *; import pandas as pd
F='/mnt/user-data/uploads/Downloads/15-665681_666690_567678.tif'
im=Image.open(F); P=np.array(im); pal=np.array(im.getpalette()).reshape(-1,3); print([(i,tuple(pal[i])) for i in np.unique(P[29000:34000])])
R,G,B=[pal[P][...,i].astype(int) for i in range(3)]; Image.open(F).convert('RGB').save('m.png')
OR=(R>150)&(G<130)&(B<110); TE=(B>130)&(R<110)&(G>80); DK=(R<90)&(G<90)&(B<90); INK=(R+G+B)<680
y0,y1=29260,34560; dep=lambda y:8400+(y-29456)/5.0114
ys=np.arange(y0,y1); lock=[]
yy=np.arange(y0,y1-250,150)
for y in yy:
    d=DK[y:y+250].mean(0); lock.append(max((np.mean([max(d[int(round(x+t))-1:int(round(x+t))+2]) for t in(0,125.2,250.4,375.6,500.8)]),x) for x in np.arange(340,357)))
print('left edge',sorted({l[1] for l in lock}),'fit',min(l[0] for l in lock)); x0=np.interp(ys,yy,pd.Series([l[1] for l in lock]).rolling(5,center=True,min_periods=1).median())
def cut(M): return M[ys[:,None],np.clip(np.round(x0[:,None]+500.8*np.linspace(0,1,501)[None]).astype(int),0,P.shape[1]-1)].astype(np.float32)
o={'depth':dep(ys),'y':ys}
for nm,M,kk in(('dphi',OR,.012),('nphi',TE,.012)):
    raw=cut(M); g=(raw.mean(1)>.2)|(cut(INK).mean(1)>.6)
    if nm=='nphi': raw=k.clean(raw,nm)
    E=1-raw; E[g]=0; E[:,:3]=1; E[:,-3:]=1; q=viterbi(E,kk); hit=~g&(raw[np.arange(len(q)),q]>0)
    o[nm]=.3-q/500*.4; o[nm+'_q']=pd.Series(hit.astype(float)).rolling(13,center=True,min_periods=1).mean().values; o[nm+'_x']=x0+q*500.8/500
d=pd.DataFrame(o); d.to_pickle('M5.pkl')
from PIL import ImageDraw
for a,f in((30600,'mo.png'),(32000,'mo2.png')):
    im=Image.open('m.png').crop((270,a,869,a+500)); im=Image.fromarray((np.array(im)//2+127).astype(np.uint8)).resize((1198,1000)); g=ImageDraw.Draw(im); s=d[(d.y>=a)&(d.y<a+500)]
    for c,col in(('dphi_x',(200,0,0)),('nphi_x',(0,0,230))): g.line([((x-270)*2,i*2) for i,x in enumerate(s[c])],fill=col,width=2)
    im.save(f)
for c in('dphi','nphi'): d.loc[d[c+'_q']<=.2,c]=np.nan
t=pd.read_pickle('/home/claude/rrc/tops.pkl'); t=t[t.api=='17335138'].sort_values('depth'); print(t.to_string())
for a,b in((8370,8465),(8465,9400),(8370,9400)): z=d[(d.depth>a)&(d.depth<b)]; print(a,b,'density %.1f (%.1f-%.1f) neutron %.1f read %.2f %.2f'%(z.dphi.median()*100,z.dphi.quantile(.1)*100,z.dphi.quantile(.9)*100,z.nphi.median()*100,z.dphi.notna().mean(),z.nphi.notna().mean()))
