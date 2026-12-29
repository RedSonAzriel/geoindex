import pandas as pd,numpy as np
A=pd.read_pickle('KA.pkl').loc[3790:9600]; R=[('Clearfork',3868,6270),('Dean',6270,6338),('Wolfcamp',6338,8243),('Canyon',8243,9358),('Strawn',9358,9540)]
g=lambda f,r:(1.71*f-(2.71-r))/(r-1)
o=[]
for n,a,b in R:
    x=A.loc[a:b]; ok=x.cal<9.75; c=x[x.gr<60]
    o.append((n,a,b,round((~ok&x.cal.notna()).mean()*100),*(round(v*100,1) for v in(x.nphi.median(),c.nphi.median(),x.dphi.median(),x.dphi.quantile(.1),x.dphi.quantile(.9),c.dphi.median(),(x.nphi-x.dphi).median(),g(x.dphi.median(),2.65),g(x.dphi.median(),2.68))),round(x.gr.median()),round((x.gr<60).mean()*100),round(x.nphi.notna().mean()*100),round(x.dphi.notna().mean()*100)))
print(pd.DataFrame(o,columns='layer top base wash% neut neut_clean dens d10 d90 dens_clean gap d@2.65 d@2.68 gr clean% nread dread'.split()).to_string())
w=A.loc[6338:8243].dropna(); print('Wolfcamp: r(neut,gr) %.2f r(dens,gr) %.2f r(gap,gr) %.2f'%(np.corrcoef(w.nphi,w.gr)[0,1],np.corrcoef(w.dphi,w.gr)[0,1],np.corrcoef(w.nphi-w.dphi,w.gr)[0,1]))
