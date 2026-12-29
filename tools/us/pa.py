import re,requests,html,time,os
s=requests.Session(); U='https://greenport.pa.gov/ReportExtracts/OG/'
def page():
    h=s.get(U+'OilGasWellProdReport',timeout=90).text
    return re.search(r'__RequestVerificationToken" type="hidden" value="([^"]+)',h).group(1),h
t,h=page(); sel=re.search(r'id="RptPeriodsid".*?</select>',h,re.S).group(0)
P=[(a,html.unescape(b)) for a,b in re.findall(r'<option value="(\d+)">(.*?)</option>',sel)]; P=[p for p in P if 'nconventional' in p[1]]; print(len(P),P[-12:])
os.makedirs('pa',exist_ok=True)
for i in range(0,len(P),6):
    f=f'pa/{i:03d}.csv'
    if os.path.exists(f): continue
    t,_=page(); r=s.post(U+'ExportOGProdReport',data=[('RptPeriodsid',a) for a,_ in P[i:i+6]]+[('Operator',''),('perNum',''),('__RequestVerificationToken',t)],timeout=600)
    print(i,P[i][1],r.status_code,r.headers.get('content-type'),len(r.content),r.content[:300] if i==0 else '',flush=True)
    if 'html' in r.headers.get('content-type','html'): print(r.text[:300]); break
    open(f,'wb').write(r.content); time.sleep(2)
