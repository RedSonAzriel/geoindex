# World Bank World Development Indicators (CC BY 4.0), every year held, for the 54 African nations.
import json,urllib.request,time,os
C=';'.join(json.load(open('/home/claude/nations/tools/codes.json')))
I="""NY.GDP.MKTP.CD NY.GDP.PCAP.CD NY.GDP.PCAP.PP.KD NY.GDP.MKTP.KD.ZG FP.CPI.TOTL.ZG SP.POP.TOTL SP.POP.GROW SP.URB.TOTL.IN.ZS SP.POP.0014.TO.ZS SP.DYN.LE00.IN SP.DYN.TFRT.IN SE.ADT.LITR.ZS SL.UEM.TOTL.ZS SI.POV.DDAY SI.POV.GINI
NV.AGR.TOTL.ZS NV.IND.TOTL.ZS NV.IND.MANF.ZS NV.SRV.TOTL.ZS NV.AGR.TOTL.CD NV.IND.TOTL.CD NV.IND.MANF.CD NV.SRV.TOTL.CD SL.AGR.EMPL.ZS SL.IND.EMPL.ZS SL.SRV.EMPL.ZS
NE.EXP.GNFS.ZS NE.IMP.GNFS.ZS NE.EXP.GNFS.CD NE.IMP.GNFS.CD TX.VAL.FUEL.ZS.UN TX.VAL.MMTL.ZS.UN TX.VAL.FOOD.ZS.UN TX.VAL.AGRI.ZS.UN TX.VAL.MANF.ZS.UN TM.VAL.FUEL.ZS.UN TM.VAL.FOOD.ZS.UN
NY.GDP.TOTL.RT.ZS NY.GDP.PETR.RT.ZS NY.GDP.NGAS.RT.ZS NY.GDP.MINR.RT.ZS NY.GDP.COAL.RT.ZS NY.GDP.FRST.RT.ZS BX.KLT.DINV.CD.WD BX.KLT.DINV.WD.GD.ZS BX.TRF.PWKR.CD.DT BX.TRF.PWKR.DT.GD.ZS DT.ODA.ALLD.CD DT.DOD.DECT.CD DT.DOD.DECT.GN.ZS GC.DOD.TOTL.GD.ZS GC.TAX.TOTL.GD.ZS
ST.INT.ARVL ST.INT.RCPT.CD ST.INT.RCPT.XP.ZS IS.AIR.PSGR EG.ELC.ACCS.ZS EG.USE.ELEC.KH.PC EG.ELC.RNEW.ZS EG.FEC.RNEW.ZS IT.NET.USER.ZS IT.CEL.SETS.P2 AG.LND.TOTL.K2 AG.LND.AGRI.ZS AG.LND.ARBL.ZS AG.LND.FRST.ZS AG.YLD.CREL.KG SH.H2O.BASW.ZS ER.H2O.INTR.PC AG.LND.IRIG.AG.ZS PA.NUS.FCRF IS.SHP.GOOD.TU MS.MIL.XPND.GD.ZS""".split()
out={};meta={}
for k in I:
    for t in range(5):
        try:
            j=json.load(urllib.request.urlopen(f'https://api.worldbank.org/v2/country/{C}/indicator/{k}?format=json&per_page=20000&date=1960:2026',timeout=90)); break
        except Exception as e: j=None; time.sleep(5*(t+1))
    if not j or len(j)<2 or not j[1]: print('NONE',k,str(j)[:150],flush=True); continue
    rows=[(r['countryiso3code'],int(r['date']),r['value']) for r in j[1] if r['value'] is not None]
    meta[k]=dict(name=j[1][0]['indicator']['value'],updated=j[0]['lastupdated']); out[k]=rows
    print(k,len(rows),len({r[0] for r in rows}),max((r[1] for r in rows),default=None),flush=True)
json.dump(dict(meta=meta,data=out),open('/home/claude/nations/raw/wdi.json','w'))
print('DONE',sum(map(len,out.values())))
