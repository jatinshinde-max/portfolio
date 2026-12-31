import json,sys
for f in sys.argv[1:]:
  d=json.load(open(f)); print('=====',f,d['page'],d.get('fatal'))
  for k,v in d.items():
    if k.startswith('startup'): print(k,{x:v[x] for x in ('loaderMs','mbFirst12s','mbVideo','mbGlb')},'LT',v['longTasks'].get('n'),v['longTasks'].get('max'))
    if k.startswith('opening-desktop'):
      print(k,{x:v[x] for x in v if x not in('phases','errs')})
      for ph,m in v['phases'].items(): print('  ',ph,'seeks',m['seeks'],'overlap',m['seeksWhilePending'],'frames',m['presentedFrames'],'lag mean/p95',m['lagDuringScroll'].get('mean'),m['lagDuringScroll'].get('p95'),'settle',m['settleMs'],'seek p50/p95',m['seekMs'].get('p50'),m['seekMs'].get('p95'),'LT',m['longTasks'].get('n'))
    if k.startswith('opening-mobile'): print(k,{x:v[x] for x in v if x not in('errs',)})
    if k.startswith('worlds'): print(k,json.dumps({x:v[x] for x in v if x not in('perUrl','videos')})); print('   ',v['perUrl'])
