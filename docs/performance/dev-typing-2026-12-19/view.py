from metrics import rows,st
import sys
def measure(x):
 if x.get('keys'):
  x['t']=[y['frame'] for y in x['keys']]
  for j in [1,2]:
   if x['keys'][j]['count']==([0,27,28] if x['path'].endswith('dungeons') else [0,4,8])[j]:x['next'+str(j)]=x['keys'][j].get('next')
 if x.get('t'):x['frame']=st.median(x['t'])
 if x.get('changes'):
  first,final=(2,28) if x['path'].endswith('dungeons') else (0,8)
  e=x['edits']
  change=next((v for v in x['changes'] if v['n']==first and v['start']<e[4]),None)
  reset=next((v for v in x['changes'] if v['n']==final and v['start']>=e[4]),None)
  if change:
   x['start']=change['frame']-e[0]
   x['done']=max(0,change['frame']-e[3])
  if reset:x['reset']=max(0,reset['frame']-e[-1])
  x['updates']=len(x['changes'])
 return x
def collect(name):
 data=[measure(x) for x in rows(name)]
 for path,cpu,port in sorted(set((x['path'],x.get('cpu',0),x.get('port',3240)) for x in data)):
  sample=[x for x in data if (x['path'],x.get('cpu',0),x.get('port',3240))==(path,cpu,port) and (cpu or x['i'])]
  if sample:yield path,cpu,port,sample
def med(data,k):
 vals=[x[k] for x in data if x.get(k)!=None]
 return round(st.median(vals)) if vals else '—'
if __name__=='__main__':
 for name in sys.argv[1:]:
  for path,cpu,port,s in collect(name):
   print(name,path,cpu,port,len(s),*[k+'='+str(med(s,k)) for k in ('INP','frame','start','done','reset','updates','next1','next2','LCP','ttfb','lcp','load') if any(k in x for x in s)],'ok',sum(x.get('INP',999)<101 for x in s))
