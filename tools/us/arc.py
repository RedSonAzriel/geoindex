import requests,json,sys,time
def get(url,where='1=1',n=1000,geom=True):
    out=[];ids=requests.get(url+'/query',params=dict(where=where,returnIdsOnly='true',f='json'),timeout=120).json(); k=ids['objectIdFieldName']; ids=sorted(ids['objectIds'] or [])
    for i in range(0,len(ids),n):
        for t in range(4):
            try:
                r=requests.post(url+'/query',data=dict(where=f'({where}) and {k}>={ids[i]} and {k}<={ids[min(i+n,len(ids))-1]}',outFields='*',outSR=4326,returnGeometry='true' if geom else 'false',f='json'),timeout=180).json(); out+=r['features']; break
            except Exception as e: time.sleep(3)
    print(url[-40:],len(ids),len(out)); return out
