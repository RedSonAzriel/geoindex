import requests,time,pickle,sys
from concurrent.futures import ThreadPoolExecutor
B="https://gis.rrc.texas.gov/server/rest/services/rrc_public/RRC_Public_Viewer_Srvs/MapServer/"
def ids(l): return requests.get(B+f'{l}/query',params=dict(where='1=1',outStatistics='[{"statisticType":"max","onStatisticField":"OBJECTID","outStatisticFieldName":"m"}]',f='json'),timeout=120).json()['features'][0]['attributes']
def run(l,f,geo):
    m=int(list(ids(l).values())[0]); print(l,m,flush=True)
    def g(i):
        for t in range(6):
            try:
                r=requests.post(B+f'{l}/query',data=dict(where=f'OBJECTID>{i} and OBJECTID<={i+1000}',outFields=f,outSR=4326,returnGeometry='true',geometryPrecision=6,f='json'),timeout=180).json()
                return r['features']
            except Exception as e: time.sleep(3*(t+1))
        print('miss',i,flush=True); return []
    with ThreadPoolExecutor(3) as p: o=[x for q in p.map(g,range(0,m,1000)) for x in q]
    pickle.dump(o,open(f'tx{l}.pkl','wb')); print(l,len(o),flush=True)
run(8,'API',1); run(9,'API,GIS_SYMBOL_DESCRIPTION',1); run(10,'OBJECTID',1)
