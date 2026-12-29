import pandas as pd,numpy as np
A=pd.read_pickle('A.pkl').loc[4000:11100]; t=pd.read_pickle('/home/claude/rrc/tops.pkl'); t=t[t.api=='31737349'].sort_values('depth').drop_duplicates('depth'); print(t[['name','depth','date']].to_string())
# drop single-sample jumps: more than 8 points from the 5-ft median on both neighbours
m=A.por.rolling(11,center=True,min_periods=3).median(); prev=(A.por-A.por.shift(1)).abs(); nxt=(A.por-A.por.shift(-1)).abs(); bad=(prev>.08)&(nxt>.08)&((A.por-m).abs()>.08); print('single jumps removed',bad.sum()); A.loc[bad,'por']=np.nan
T=[(n,float(d)) for n,d in zip(t.name,t.depth)]; e=[d for _,d in T]+[11092.]
r=[]
for i,(n,d) in enumerate(T):
    x=A.loc[max(d,4000):e[i+1]]
    if len(x)<20: continue
    r.append((n,d,e[i+1],round(x.por.median()*100,1),round(x.por.quantile(.1)*100,1),round(x.por.quantile(.9)*100,1),round((x.hi>.5).mean()*100),round(x.gr.median()),round((x.gr<60).mean()*100), round(x.por[x.gr<60].median()*100,1)))
print(pd.DataFrame(r,columns='layer top base por p10 p90 above30pct gr clean_share por_clean'.split()).to_string())
x=A[['por','gr']].dropna().loc[7000:]; print('porosity vs gamma correlation',np.corrcoef(x.por,x.gr)[0,1])
with open('42-317-37349_traced.las','w') as f:
    f.write("""~VERSION INFORMATION
 VERS.   2.0 : CWLS LOG ASCII STANDARD
 WRAP.   NO  : ONE LINE PER DEPTH STEP
~WELL INFORMATION
 STRT.FT   4000.0 : START DEPTH
 STOP.FT  %.1f : STOP DEPTH
 STEP.FT      0.5 : STEP
 NULL.    -999.25 : NULL VALUE
 COMP.  HENRY RESOURCES LLC : COMPANY
 WELL.  KIMBERLY #701 : WELL
 FLD.   SPRABERRY (TREND AREA) : FIELD
 CNTY.  MARTIN : COUNTY
 STAT.  TEXAS : STATE
 SRVC.  HALLIBURTON : SERVICE COMPANY
 DATE.  17-JAN-2012 : LOG DATE
 API.   42-317-37349 : API NUMBER
~CURVE INFORMATION
 DEPT.FT   : DEPTH FROM KELLY BUSHING
 CNPOR.V/V : COMPENSATED NEUTRON POROSITY, CASED HOLE, NOT CORRECTED
 GR.GAPI   : GAMMA RAY, CASED HOLE
~OTHER
 TRACED BY SOFTWARE FROM A PAPER SCAN (RAILROAD COMMISSION OF TEXAS). NOT ORIGINAL DIGITAL DATA.
 TYPICAL TRACING ERROR ABOUT 0.007 V/V. READINGS ABOVE 0.298 OR BELOW 0 ARE NULL. NOT REVIEWED BY AN ENGINEER.
~ASCII
"""%A.index[-1])
    for d,q in A.iterrows(): f.write(f"{d:9.1f} {q.por if q.por==q.por else -999.25:10.4f} {q.gr if q.gr==q.gr else -999.25:10.2f}\n")
