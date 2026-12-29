import zipfile,re,pandas as pd; from lxml import etree
N='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
def read(f):
    z=zipfile.ZipFile(f); ss=[]
    if 'xl/sharedStrings.xml' in z.namelist(): ss=[''.join(t.text or '' for t in s.iter(N+'t')) for s in etree.parse(z.open('xl/sharedStrings.xml')).getroot()]
    out={}
    for n in sorted(x for x in z.namelist() if re.match(r'xl/worksheets/[^/]+\.xml',x)):
        rows=[]
        for _,r in etree.iterparse(z.open(n),tag=N+'row',huge_tree=True):
            row=[]
            for c in r:
                m=re.match(r'[A-Z]+',c.get('r') or ''); 
                if m:
                    k=0
                    for ch in m.group(0): k=k*26+ord(ch)-64
                    row+=['']*(k-1-len(row))
                v=c.find(N+'v'); t=c.get('t'); x=v.text if v is not None else ''.join(q.text or '' for q in c.iter(N+'t')); row.append(ss[int(x)] if t=='s' and x else x)
            rows.append(row); r.clear()
        out[n]=rows
    return out
