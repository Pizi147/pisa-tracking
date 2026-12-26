# Cách dùng: đầu chay.mjs. Chỉ chạy trên bản chép database.
# Nhân "thế giới" demo lên K bản + rải lịch sử việc đã xong theo tháng (chỉ để đo số dòng đọc).
import sqlite3,sys,re,shutil,datetime
src,dst,K,H=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
c0=sqlite3.connect(src); c0.execute('pragma wal_checkpoint(truncate)'); c0.close()
shutil.copy(src,dst)
c=sqlite3.connect(dst); c.execute('pragma foreign_keys=off'); c.execute('pragma journal_mode=wal')
trg=c.execute("select name,sql from sqlite_master where type='trigger'").fetchall()
for n,_ in trg: c.execute(f'drop trigger "{n}"')
KEEP={'branches','reporting_units','programmes','programme_skills','programme_checkpoints','routes','roles','permissions','role_permissions','report_periods','demo_config','moc_he_thong','student_code_seq','demo_sessions','sysconfig'}
tabs=[r[0] for r in c.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'")]
info={t:[(r[1],r[5]) for r in c.execute(f'pragma table_info("{t}")')] for t in tabs}
fk={t:{r[3]:r[2] for r in c.execute(f'pragma foreign_key_list("{t}")')} for t in tabs}
uniq={t:{col for i in c.execute(f'pragma index_list("{t}")').fetchall() if i[2] for (_,_,col) in c.execute(f'pragma index_info("{i[1]}")')} for t in tabs}
NON={'branch_id','chi_nhanh','chi_nhanh_id','period_id','tuan_goc_id','week_id','cn','role_id','permission_id'}
IDLIKE=re.compile(r'(_id|_boi|_by)$|^(ref_id|hoc_vien|nguoi|lop|nguoi_\w+|boi|owner_id|entity_id)$')
OFF=1_000_000
GOC={t:c.execute(f'select * from "{t}"').fetchall() for t in tabs}
def clone(t,k,over=None):
    cols=[x for x,_ in info[t]]
    rows=GOC[t]
    out=[]
    for r in rows:
        d=dict(zip(cols,r))
        for x in cols:
            v=d[x]
            if v is None: continue
            f=fk[t].get(x)
            if x=='id' and isinstance(v,int): d[x]=v+k*OFF
            elif f: d[x]=v if f in KEEP or not isinstance(v,int) else v+k*OFF
            elif x not in NON and IDLIKE.search(x) and isinstance(v,int) and v>0: d[x]=v+k*OFF
            elif isinstance(v,str) and x in ('khoa','dedup_key','idempotency_key','migration_key','code','student_code','email','dung_khoa') :
                if t=='nghia_vu' and v.startswith('bai:'): d[x]=re.sub(r':(\d+):',lambda m:f':{int(m.group(1))+k*OFF}:',v,count=1)
                elif t=='nghia_vu' or t=='viec_xong_nguoi': d[x]=re.sub(r':(\d+)',lambda m:f':{int(m.group(1))+k*OFF}',v)
                elif x=='email': d[x]=f'k{k}.{v}'
                elif x=='code' and t=='tasks': d[x]=f'{v}-{k}'
                else: d[x]=f'{v} K{k}'
        if over: over(d)
        out.append([d[x] for x in cols])
    c.executemany(f'insert or ignore into "{t}" values ({",".join("?"*len(cols))})',out)
    return len(out)
for k in range(1,K):
    for t in tabs:
        if t in KEEP: continue
        clone(t,k)
c.commit()
# Lịch sử: chép Case đã xong + PA + kết quả, báo PH, lệnh chuyển lớp, sổ — lùi ngày 45 ngày mỗi bậc
def shift(days):
    ds=re.compile(r'^\d{4}-\d{2}-\d{2}')
    def f(d):
        for x,v in d.items():
            if isinstance(v,str) and ds.match(v):
                try: n=(datetime.date.fromisoformat(v[:10])-datetime.timedelta(days=days)).isoformat()
                except ValueError: continue
                d[x]=n+v[10:]
    return f
HT=['sos_cases','case_issues','case_interventions','case_followups','case_milestones','sos_case_history']
base={t:c.execute(f'select max(id) from "{t}"').fetchone()[0] or 0 for t in tabs if ('id',1) in info[t]}
def hist(h):
    P=100*OFF*h
    def copy(t,maps,extra=None):
        cols=[x for x,_ in info[t]]
        rows=c.execute(f'select * from "{t}" where id<{100*OFF}').fetchall(); out=[]
        for r in rows:
            d=dict(zip(cols,r)); shift(45*h)(d); d['id']+=P
            for x in maps:
                if d.get(x): d[x]+=P
            for x in ('dedup_key','idempotency_key','migration_key'):
                if x in d: d[x]=None
            if extra: extra(d)
            out.append([d[x] for x in cols])
        c.executemany(f'insert or ignore into "{t}" values ({",".join("?"*len(cols))})',out)
    def dong(d): d['status']='done'; d['mo_ta_luc']=d.get('mo_ta_luc') or d['created_at']
    copy('sos_cases',['previous_case_id'],dong)
    copy('case_issues',['case_id'])
    def pa(d):
        if d['status'] in('active','planned','pending'): d['status']='done'
        if d['preset'] and not d['confirmed_at']: d['confirmed_at']=d['created_at']
    copy('case_interventions',['case_id','superseded_by'],pa)
    copy('case_followups',['case_id','intervention_id'])
    copy('case_milestones',['case_id'])
    copy('viec_bao_ph',['bao_lai_cua_x'],lambda d:d.update(trang_thai='xong'))
    copy('viec_bao_ph_lan',['viec_id'])
    def lenh(d): d['trang_thai']='xong'; d['xac_nhan_luc']=d['xac_nhan_luc'] or d['tao_luc']
    copy('lenh_chuyen_lop',[],lenh); copy('ban_giao_mon',['lenh_id'])
for h in range(1,H+1): hist(h)
c.commit()
for n,s in trg: c.execute(s)
c.commit()
c.execute('analyze') if len(sys.argv)>5 else None
c.commit(); c.execute('pragma wal_checkpoint(truncate)')
print({t:c.execute(f'select count(*) from "{t}"').fetchone()[0] for t in ('students','classes','users','assessment_attempts','attempt_skills','assessment_scores','sos_cases','case_interventions','case_followups','viec_bao_ph','lenh_chuyen_lop','ban_giao_mon','nghia_vu','audit_logs','violations')})
