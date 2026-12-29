# Lab porosity, Matthew D core (42-173-37530), Glasscock County: Al Saif, Texas A&M, 2024, Table 3. depth ft, porosity %, TOC wt%
import numpy as np,pandas as pd
CORE=np.array([(9273.18,10.760,3.08),(9282.24,10.0,6.44),(9286.78,10.638,4.67),(9304.56,9.756,6.16),(9311.75,9.888,3.16),(9320.08,9.42,6.65),(9329.5,10.673,9.41),(9337.83,9.097,2.87),(9349.44,9.802,9.39),(9362.35,8.876,7.33),(9366.53,8.683,6.95),(9369.69,8.331,1.87),(9376.18,7.542,1.82),(9382.83,9.039,.451),(9389.1,7.64,1.24),(9401.18,10.089,2),(9407.33,8.32,7.39),(9417.67,9.794,4.04),(9451.48,9.61,3.21),(9466.9,8.777,1.97),(9472.6,7.419,8.88),(9487.59,7.658,1.26),(9525.11,7.284,1.71),(9533.45,7.49,1.4),(9550.87,6.513,1.64),(9559.46,6.156,2.59),(9561.72,5.999,5.18),(9564.06,6.087,1.81),(9577.1,6.355,1.18),(9596.79,7.251,5.19),(9601.75,7.938,3.62),(9607.46,7.17,5.72),(9624.61,7.447,2.63),(9633.05,7.947,3.07),(9648.84,7.387,3.55),(9666.08,7.537,6.72),(9668.75,6.524,4.47),(9679.86,5.432,5.81),(9688.36,1.471,.13),(9696.8,1.386,.0547)])
if __name__=='__main__':
    c=pd.DataFrame(CORE,columns=['d','por','toc']); c['h']=9680-c.d; k=c[c.h>=0]; print(len(k),'Cline mean',k.por.mean().round(2),'sd',k.por.std().round(2),'toc',k.toc.mean().round(2),'corr por~toc',np.corrcoef(k.por,k.toc)[0,1].round(2))
    A=pd.read_pickle('KA.pkl'); M=pd.read_pickle('M5.pkl'); 
    for q in('dphi','nphi'): M.loc[M[q+'_q']<=.2,q]=np.nan
    M=M.groupby((M.depth*2).round()/2)[['dphi','nphi']].median()
    print('Bearkat rows near Strawn'); print(A.loc[9330:9440:10][['dphi','nphi','gr']].round(3).to_string())
    for nm,X,st in(('Bearkat',A,9358),('Bearkat414',A,9414),('Marlin',M,9436)):
        r=[]
        for lo in range(0,420,60):
            x=X.loc[st-lo-60:st-lo]; y=k[(k.h>=lo)&(k.h<lo+60)]; r.append((lo,len(y),y.por.mean().round(1),(x.dphi.mean()*100).round(1),(x.dphi.median()*100).round(1),(x.nphi.median()*100).round(1)))
        r=pd.DataFrame(r,columns='h n core dens_mean dens_med neut'.split()); print(nm); print(r.to_string()); x=X.loc[st-407:st]; print('all 407 ft: dens mean %.2f med %.2f neut %.1f'%(x.dphi.mean()*100,x.dphi.median()*100,x.nphi.median()*100),'profile r',r[['core','dens_mean']].dropna().corr().iloc[0,1].round(2))
