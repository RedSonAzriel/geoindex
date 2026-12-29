import re,sys,html,requests
def open_link(l):
    s=requests.Session(); s.headers['User-Agent']='Mozilla/5.0'; r=s.get(f'https://mft.rrc.texas.gov/link/{l}'); return s,r.text
def rows(t):
    out=[]
    for m in re.finditer(r'<tr[^>]*data-ri="(\d+)"[^>]*data-rk="([^"]*)".*?</tr>',t,re.S):
        x=re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',m[0]))).strip(); out.append((m[1],m[2],x,re.findall(r'id="(fileTable:\d+:[^"]+)"',m[0])))
    return out
def get(l,ri,path):
    s,t=open_link(l); r=[x for x in rows(t) if x[0]==str(ri)][0]; form=re.search(r'<form id="fileList_SUBMIT|<form id="(fileList|fileForm|[^"]*)"[^>]*>(?=(?:(?!</form>).)*fileTable)',t,re.S)
    vs=re.search(r'name="javax.faces.ViewState"[^>]*value="([^"]*)"',t)[1]; a=[i for i in r[3]][0]
    fid=[f for f in re.findall(r'<form id="([^"]+)"',t)]; hid=dict(re.findall(r'<input type="hidden" name="([^"]+)" value="([^"]*)"',t))
    d={**hid,'javax.faces.ViewState':html.unescape(vs),a:a,'fileList_SUBMIT':'1','fileTable_selection':''}
    q=s.post('https://mft.rrc.texas.gov/webclient/godrive/PublicGoDrive.xhtml',data=d,stream=True)
    print(q.status_code,q.headers.get('content-type'),q.headers.get('content-disposition'),q.headers.get('content-length'))
    if 'html' in (q.headers.get('content-type') or ''): open('err.html','wb').write(q.content); return
    n=0
    with open(path,'wb') as f:
        for c in q.iter_content(1<<20): f.write(c); n+=len(c)
    print(path,n)
if __name__=='__main__':
    if len(sys.argv)<3: s,t=open_link(sys.argv[1]); R=rows(t); print(len(R)); [print(x[0],x[1],x[2][:110],x[3]) for x in R[:6]+R[-3:]]
    else: get(sys.argv[1],sys.argv[2],sys.argv[3])
