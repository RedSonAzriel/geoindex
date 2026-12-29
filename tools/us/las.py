import re,requests,os,xl,time
from concurrent.futures import ThreadPoolExecutor
D='https://downloads.wvgs.wvnet.edu/diglogs/'; s=requests.Session(); os.makedirs('las',exist_ok=True)
r=xl.read('wvg/WVGESDigitizedLogsOnondagaAndDeeper_07302025.xlsx'); r=list(r.values())[0]; h=r[0]; g=[dict(zip(h,q)) for q in r[1:]]; g=[q for q in g if q.get('Density Top Depth (ft)')]; print(len(r)-1,'digitized',len(g),'with density',sum(1 for q in g if q.get('Neutron Top Depth (ft)')),'also neutron')
want={q['API Number'][-10:]:q for q in g}; F=[]
for c in sorted({q['County Name'].lower() for q in g}):
    t=s.get(D+c.replace(' ','')+'/',timeout=60).text; n=re.findall(r'HREF="([^"]+)"',t,re.I); F+=[x for x in n if re.search(r'\.(las|zip)$',x,re.I)]; 
print(len(F),F[:10]); M=[x for x in F if any(a in x or a[2:] in x for a in want)]; print(len(M),M[:8])
def d(x):
    f='las/'+os.path.basename(x)
    if not os.path.exists(f): open(f,'wb').write(s.get('https://downloads.wvgs.wvnet.edu'+x,timeout=120).content)
with ThreadPoolExecutor(3) as p: list(p.map(d,M))
print(len(os.listdir('las')))
