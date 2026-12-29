import re,requests
s=requests.Session(); U='https://greenport.pa.gov/ReportExtracts/OG/'
h=s.get(U+'OilGasWellInventoryReport',timeout=90).text; t=re.search(r'__RequestVerificationToken" type="hidden" value="([^"]+)',h).group(1); print(re.search(r'id="Unconvid".*?</select>',h,re.S).group(0)[:600]); print(re.findall(r'name="([^"]+)"',h)[:20])
r=s.post(U+'WellIvventoryExport',data=dict(Operator='',Unconvid='Y',__RequestVerificationToken=t),timeout=600); print(r.status_code,r.headers.get('content-type'),len(r.content),r.content[:1500]); open('pa_inv.csv','wb').write(r.content)
