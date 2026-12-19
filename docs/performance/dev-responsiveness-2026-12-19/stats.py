from metrics import *
for name in sys.argv[1:]:
 r=rows(name)
 for path,cpu in sorted(set((x['path'],x.get('cpu',0))for x in r)):
  xs=[x for x in r if (x['path'],x.get('cpu',0))==(path,cpu) and (cpu or x['i'])]
  if not xs:continue
  for x in xs:
   if 't'in x:x['frame']=st.median(x['t'])
   if 'keys'in x:
    x['frame']=st.median(k['frame']for k in x['keys'])
    for j in [1,2]:
     k=x['keys'][j]
     if k['count']==([0,27,28] if path.endswith('dungeons') else [0,4,8])[j]:x['dom'+str(j)]=k['last'];x['next'+str(j)]=k.get('next')
  print(name,path,cpu,len(xs),*[k+'='+str(round(st.median(ys))) for k in ('INP','frame','dom1','next1','next2','LCP','ttfb','lcp','load','requests','bytes','tbt','end') if (ys:=[x[k]for x in xs if x.get(k)!=None])])
