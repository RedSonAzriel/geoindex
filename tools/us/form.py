# Pennsylvania's well formations report, exported as CSV the way the page's own export button does it.
import re,html,requests,sys
U='http://cedatareporting.pa.gov/Reportserver/Pages/ReportViewer.aspx?/Public/DEP/OG/SSRS/OG_Well_Formations'
s=requests.Session(); s.headers['User-Agent']='Mozilla/5.0'
C='ReportViewerControl$ctl04$ctl'
def parse(h):
    d={}
    for t in re.findall(r'<input[^>]*>',h):
        n=re.search(r'name="([^"]*)"',t); v=re.search(r'value="([^"]*)"',t); ty=(re.search(r'type="([^"]*)"',t) or [0,'text'])[1]
        if n and ty not in('submit','button','image') and (ty!='checkbox' or 'checked=' in t): d[html.unescape(n[1])]=html.unescape(v[1]) if v else ('on' if ty=='checkbox' else '')
    S={}
    for m in re.finditer(r'<select[^>]*name="([^"]*)"[^>]*>(.*?)</select>',h,re.S):
        o=[(a,html.unescape(re.sub('<[^>]+>','',b)).replace('\xa0',' '),'selected' in x) for x,a,b in re.findall(r'(<option[^>]*value="([^"]*)"[^>]*>)(.*?)</option>',m[2],re.S)]; S[m[1]]=o
        sel=[a for a,_,q in o if q]; d[m[1]]=sel[0] if sel else (o[0][0] if o else '')
    return d,S
h=s.get(U,timeout=120).text; d,S=parse(h)
def post(target):
    global h,d,S
    d['__EVENTTARGET']=target; d['__EVENTARGUMENT']=''; r=s.post(U,data=d,timeout=900); h=r.text; d,S=parse(h); return r
def pick(i,want):
    n=f'{C}{i}$ddValue'; o=S[n]; v=[a for a,t,_ in o if t.strip()==want or t.startswith(want)]; print(i,want,v[:1],len(o)); d[n]=v[0]
boxes=[k for k in re.findall(r'name="(ReportViewerControl\$ctl04\$ctl09\$divDropDown\$ctl\d+)"',h)]; 
pick('03','All'); post(C+'03$ddValue'); print([ (k[-12:],len(v),[t for _,t,q in v if q][:1]) for k,v in S.items()])
pick('05','All'); post(C+'05$ddValue'); pick('07','All') if len(S[C+'07$ddValue'])>1 else None; post(C+'07$ddValue')
form=sys.argv[1]
print([ (k[-12:],len(v),[t for _,t,q in v if q][:1]) for k,v in S.items()])
pick('11','(Null)'); pick('13',form); pick('15','Yes'); 
for b in boxes: d[b]='on'
d[C+'17$cbNull']='on'; d.pop(C+'17$txtValue',None); d[C+'00']='View Report'
r=post(''); print(r.status_code,len(h)); m=re.search(r'"ExportUrlBase":"([^"]+)"',h); print(bool(m),re.findall(r'(?:Report Server Error|error)[^<]{0,200}',h)[:3])
if m:
    e='http://cedatareporting.pa.gov'+m[1].encode().decode('unicode_escape')+'CSV'; q=s.get(e,timeout=900); print(q.status_code,q.headers.get('content-type'),len(q.content),q.text[:600]); open('pa_form_'+form.split()[0]+'.csv','wb').write(q.content)
