import os,json,statistics as st,sys
def rows(f):
 return [json.loads(x) for x in open(f if os.path.exists(f) else f+'.jsonl')] if os.path.exists(f) or os.path.exists(f+'.jsonl') else []
def summary(f):
 data=rows(f)
 for path,cpu in sorted(set((x['path'],x.get('cpu',0)) for x in data)):
  r=[x for x in data if x['path']==path and x.get('cpu',0)==cpu and (cpu or x['i'])]
  if not r:continue
  for x in r:
   if x.get('keys'):
    x['t']=[y['frame'] for y in x['keys'] if 'frame' in y]
    for j in [1,2]:
     if x['keys'][j]['count']==([0,27,28] if path.endswith('dungeons') else [0,4,8])[j]:x[str(j)]=x['keys'][j]['last']
   if x.get('t'):x['key']=st.median(x['t'])
  keys=['INP','key','1','2','LCP'] if cpu else (['ttfb','end'] if 'end' in r[0] else ['ttfb','lcp','tbt','load'])
  yield (path,cpu),[round(st.median([x[k] for x in r if k in x])) if any(k in x for x in r) else '-' for k in keys]
if __name__=="__main__":
 for f in sys.argv[1:]:
  for k,v in summary(f):print(f,*k,*v)
