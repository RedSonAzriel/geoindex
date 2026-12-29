import pandas as pd,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
A=pd.read_pickle('KA.pkl').loc[3790:9540]; N='42-173-33475_traced'
with open(N+'.las','w') as f:
    f.write("""~VERSION INFORMATION
 VERS.   2.0 : CWLS LOG ASCII STANDARD
 WRAP.   NO  : ONE LINE PER DEPTH STEP
~WELL INFORMATION
 STRT.FT   3790.0 : START DEPTH
 STOP.FT   9540.0 : STOP DEPTH
 STEP.FT      0.5 : STEP
 NULL.    -999.25 : NULL VALUE
 COMP.  LAREDO PETROLEUM INC : COMPANY
 WELL.  UNDERWOOD 9 #1HR : WELL (STATE LISTS IT AS BEARKAT 901HR)
 CNTY.  GLASSCOCK : COUNTY
 STAT.  TEXAS : STATE
 SRVC.  SCHLUMBERGER : SERVICE COMPANY
 DATE.  17-JAN-2009 : LOG DATE
 API.   42-173-33475 : API NUMBER
~CURVE INFORMATION
 DEPT.FT   : DEPTH FROM KELLY BUSHING
 DPHZ.V/V  : DENSITY POROSITY, LIMESTONE 2.71 G/CC, OPEN HOLE
 TNPH.V/V  : THERMAL NEUTRON POROSITY, LIMESTONE, OPEN HOLE
 GR.GAPI   : GAMMA RAY (READINGS ABOVE 150 WRAP ROUND ON THE PAPER AND MAY READ LOW)
 HCAL.IN   : HOLE WIDTH, BIT SIZE ABOUT 8.75
~OTHER
 TRACED BY SOFTWARE FROM A PAPER SCAN (RAILROAD COMMISSION OF TEXAS). NOT ORIGINAL DIGITAL DATA.
 NOT REVIEWED BY AN ENGINEER. NEUTRON ABOVE 0.295 IS OFF SCALE AND NULL OR UNRELIABLE, MOSTLY 8,300 TO 9,350 FT.
~ASCII
""")
    for d,q in A.iterrows(): f.write(f"{d:9.1f} "+" ".join(f"{(v if v==v else -999.25):10.{n}f}" for v,n in((q.dphi,4),(q.nphi,4),(q.gr,2),(q.cal,2)))+"\n")
B=A.loc[6000:]; s=lambda v:v.rolling(9,center=True,min_periods=3).mean(); T=[('Clearfork',3868,6270),('Dean',6270,6338),('Wolfcamp',6338,8243),('Canyon',8243,9358),('Strawn',9358,9540)]
f,ax=plt.subplots(1,2,figsize=(8,10.5),sharey=True,gridspec_kw=dict(width_ratios=[1,1.8],wspace=.05),facecolor='white')
for a in ax:
    for i,(n,t,b) in enumerate(T): a.axhspan(max(t,6000),b,color=['#eef3f8','#fdf6e6'][i%2],lw=0); a.axhline(t,color='#94a3b8',lw=.8)
    a.spines[['right','bottom']].set_visible(False); a.xaxis.tick_top(); a.xaxis.set_label_position('top')
ax[0].plot(s(B.gr),B.index,color='#15803d',lw=.8); ax[0].set_xlim(0,148); ax[0].set_xlabel('Gamma ray (API units)\nhigher means more shale'); ax[0].set_ylabel('Depth (ft)'); ax[0].set_ylim(9540,6000)
ax[1].plot(s(B.nphi)*100,B.index,color='#1d4ed8',lw=.8,label='Neutron'); ax[1].plot(s(B.dphi)*100,B.index,color='#c2410c',lw=.9,label='Density'); ax[1].set_xlim(30,-6); ax[1].set_xlabel('Porosity as printed (%)\nwide gap = mostly shale effect')
for n,t,b in T: ax[1].text(-5.6,(max(t,6000)+b)/2,n,ha='right',va='center',fontsize=10,color='#334155',fontweight='bold')
ax[1].legend(loc='lower left',frameon=True,fontsize=10); f.suptitle('Well 42-173-33475, Glasscock County: traced from the paper scan (4-ft average)',fontsize=11,y=.985); f.savefig(N+'.png',dpi=130,bbox_inches='tight')
