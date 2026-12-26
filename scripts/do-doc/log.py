"""Log hàm Netlify 24 giờ → giây và credit theo đường; ba cột cuối (lượt mạng, ms chờ, dòng đọc Turso) có từ bản GIAM-DOC-TURSO.
   python3 scripts/do-doc/log.py <tệp log>"""
import re,collections,sys
dur={};mem={};init={};req={};hour=collections.Counter();hc=collections.Counter()
from datetime import datetime
ts={}
for l in open(sys.argv[1],encoding='utf8'):
    m=re.match(r'(\w+ \d+, \d+:\d+:\d+ [AP]M): (\w+) (.*)',l)
    if not m: continue
    t,i,r=m.groups()
    t=datetime.strptime('2026 '+t,'%Y %b %d, %I:%M:%S %p')
    if r.startswith('Duration'):
        d=float(re.search(r'Duration: ([\d.]+) ms',r).group(1)); dur[i]=dur.get(i,0)+d
        mem[i]=int(re.search(r'Usage: (\d+)',r).group(1)); ts[i]=t
        q=re.search(r'Init Duration: ([\d.]+)',r)
        if q: init[i]=float(q.group(1))
    q=re.search(r'\[(t|cham)\] (\w+) (\S+) (\d+) ms · (\d+) câu, (\d+) dòng(?: · Turso (\d+) lượt (\d+) ms (\d+) đọc)?(.*)',r)
    if q: req.setdefault(i,[]).append((q.group(2),q.group(3),int(q.group(4)),int(q.group(5)),int(q.group(6)),q.group(1),q.group(10),t,*(int(q.group(i) or 0) for i in (7,8,9))))
if __name__=='__main__':
    print('inv',len(dur),'sum s',sum(dur.values())/1000,'init',len(init),sum(init.values())/1000)
    print('req',sum(len(v) for v in req.values()),'multi',sum(len(v)>1 for v in req.values()),'noreq',len(set(dur)-set(req)))
    print('credit',sum(dur.values())/1000/3600*10)
    print(collections.Counter(x//50*50 for x in mem.values()))
    R=collections.defaultdict(list)
    for i,v in req.items():
        for a in v:
            p=re.sub(r'\?.*','',a[1]); p=re.sub(r'/\d+','/#',p); R[a[0]+' '+p].append((a[2],a[3],a[4],dur.get(i,0),*a[8:]))
    tot=sum(dur.values())
    print('%-55s %5s %8s %6s %6s %6s %6s %6s %6s %6s %8s'%('đường','lần','giây','%','tb','p50','p95','câu','lượt','chờ','đọc'))
    for k,v in sorted(R.items(),key=lambda x:-sum(a[3] for a in x[1]))[:70]:
        d=sorted(a[3] for a in v); n=len(v)
        print('%-55s %5d %8.1f %6.1f %6.0f %6.0f %6.0f %6.1f %6.1f %6.0f %8.0f'%(k,n,sum(d)/1000,sum(d)/tot*100,sum(d)/n,d[n//2],d[int(n*.95)],sum(a[1] for a in v)/n,*(sum(a[j] for a in v)/n for j in (4,5,6))))
