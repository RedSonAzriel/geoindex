import re,sys,mft
def dl(link,ri,path):
    s,t=mft.open_link(link); i=t.index('<form id="fileList"'); f=t[i:t.index('</form>',i)]; d={}
    for x in re.findall(r'<input[^>]*>',f):
        n=re.search(r'name="([^"]*)"',x); v=re.search(r'value="([^"]*)"',x)
        if n and 'checkbox' not in x: d[n[1]]=mft.html.unescape(v[1]) if v else ''
    b=[r for r in mft.rows(t) if r[0]==str(ri)][0][3][0]; d[b]=b
    q=s.post('https://mft.rrc.texas.gov/webclient/godrive/PublicGoDrive.xhtml',data=d,stream=True); print(q.status_code,q.headers.get('Content-Disposition'),q.headers.get('Content-Length')); assert 'html' not in q.headers.get('content-type','')
    with open(path,'wb') as o:
        for c in q.iter_content(1<<20): o.write(c)
if __name__=='__main__': dl(sys.argv[1],sys.argv[2],sys.argv[3])
