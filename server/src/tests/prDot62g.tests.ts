/**
 * PHÉP KIỂM ĐỢT 62g (N541, chủ SP 29/12): lượt đã chốt SOS mà hết chốt → SOS tạm, việc SOS chưa ai ghi rút ngay ở mọi vai; phần đã ghi giữ; chốt lại thì việc sinh lại,
 * hạn theo lần chốt mới. Gọi qua API như web; cờ `TU_CHON` tắt (máy thật: SOS chốt chỉ sinh việc Chọn bước).
 */
import { emailThu } from '../seed/emailThu.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';

export async function runPrDot62gTests(t: any) {
  const { checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 62g · SOS về tạm thì rút việc');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { boLichTuTao, luotThu } = await import('./luotThu.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const absence: any = await import('../fasttrack/absence.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const cha: any = await import('../yThuc/sosCha.ts');
  const { myWork } = await import('../worklist/mywork.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const LOP = classId('MB FT 101');
  let seq = 0;
  const mot = (role: string) => accounts.createAccount(P.admin, { email: `d62g.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot62', fullName: `Thử D62g ${seq}`, roles: [{ role, branches: ['MB'] }] }).userId as number;
  const ID = { tvv: mot('consultant'), cx: mot('cx'), bpxl: mot('scheduler') };
  const HEAD = P.mbManager.userId as number;
  const GVCN = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active' ORDER BY id LIMIT 1", LOP).u as number;
  const VAI = [...new Set([GVCN, HEAD, ID.tvv, ID.cx, ID.bpxl, ...all("SELECT DISTINCT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active'", LOP).map((r) => r.u as number)])];
  const tuan = (n: number) => week.ensurePeriod(week.mondayOf(addDays(TODAY, 7 * n)));

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`, phien = new Map<number, string>();
  const goi = async (ai: number, url: string, body?: unknown, method = body === undefined ? 'GET' : 'POST') => {
    if (!phien.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      phien.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const res = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: phien.get(ai)! }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const kq: any = await res.json().catch(() => null);
    xoaNho();
    return { ma: res.status, loi: kq?.error as string | undefined, kq };
  };

  const nhap = (id: number, diem: Record<string, number>) => {
    for (const [k, b] of Object.entries(diem)) svc.saveScore(P.admin, id, k, { ...(k === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(b) } : k === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(b) } : { criteria: tieuChiThu(b) }), lyDo: 'Phép kiểm' });
    xoaNho();
  };
  const LRW = ['listening', 'reading', 'writing'];
  /** HV mới, MT1 tuần này, Speaking dưới kỳ vọng, ba kỹ năng còn lại trống. */
  const tam = (speaking = 4) => {
    const ten = `D62g HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d62g-${seq}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(ID.tvv, sid);
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id as number;
    boLichTuTao(conn, cy);
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: sid, cycleId: cy, classId: LOP, no: 1, periodId: tuan(0).id }).id as number;
    nhap(id, { speaking });
    return { id, sid };
  };
  const huyLrw = (id: number) => { for (const k of LRW) absence.huyDiemKn(P.admin, id, k, true, 'HV không thi'); xoaNho(); };
  /** Ca của chủ SP: huỷ L R W → máy chốt SOS. */
  const chot = (speaking = 4) => { const x = tam(speaking); huyLrw(x.id); return x; };
  const doi = (id: number, n = 1, skills = LRW, them: object = {}) => goi(HEAD, '/ke-hoach-test/dot', { attemptId: id, kyNang: skills.map((skill) => ({ skill, periodId: tuan(n).id })), hoanTac: true, force: true, ...them });
  const hoanTac = (dao: number) => goi(HEAD, '/ke-hoach-test/hoan-tac', { dao: [dao] });

  const kq = (id: number) => { xoaNho(); return svc.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', id)); };
  const dong = (id: number) => all('SELECT * FROM sos_coordination_actions WHERE attempt_id = ? ORDER BY id', id);
  const cho = (id: number) => dong(id).filter((x) => x.status === 'pending');
  const chonCua = (id: number) => dong(id).find((x) => x.kind === 'chon_buoc_sos');
  const caseS = (sid: number) => one("SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'speaking' AND status != 'done' ORDER BY id DESC LIMIT 1", sid);
  const soCase = (sid: number) => one("SELECT COUNT(*) n FROM sos_cases WHERE student_id = ? AND topic = 'speaking'", sid).n as number;
  /** Việc SOS / Case của HV ở Công việc của mọi vai: `người: khoá`. Việc nhập điểm, lịch Test không phải việc SOS. */
  const viecSos = (sid: number, id: number): string[] => VAI.flatMap((u) => { xoaNho(); return ((myWork(loadPrincipal(u), {}) as any).items ?? [])
    .filter((i: any) => (i.studentId === sid || i.attemptId === id) && /^(sos|phoi|bao_ph|meeting|case|pa|xac_nhan|chon|ket_qua)/.test(i.key)).map((i: any) => `${u}: ${i.key}`); });
  const tinChuaDoc = (id: number, sid: number): string[] => {
    const cs = all('SELECT id FROM sos_cases WHERE student_id = ?', sid).map((c) => c.id), v = dong(id).map((x) => x.id);
    return all('SELECT dedup_key k, title, entity_type e, entity_id i FROM notifications WHERE read_at IS NULL')
      .filter((n) => n.k.startsWith(`sos:${id}:`) || n.k.startsWith(`gv:sos:${id}:`) || (n.e === 'sos_case' && cs.includes(n.i)) || v.some((x) => n.k.startsWith(`gv:phoi_hop:${x}:`)) || (n.k.startsWith('case-mt:') && one('SELECT 1 x FROM notifications n, json_each(n.hv) j WHERE n.dedup_key = ? AND j.value = ? AND n.read_at IS NULL', n.k, sid)))
      .map((n) => `${n.k} ${n.title}`);
  };
  const viecChinh = (id: number) => { xoaNho(); return cha.chaCuaLuot([id], loadPrincipal(GVCN)).get(id); };
  const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as { n: string }[])
    .map(({ n }) => [n, new Map((conn.prepare(`SELECT rowid AS r_, * FROM ${n}`).all() as any[]).map((r) => [r.r_, JSON.stringify(r)]))]));
  const lech = (a: ReturnType<typeof caDb>, b: ReturnType<typeof caDb>) => [...a].flatMap(([n, x]) => [...new Set([...x.keys(), ...b.get(n)!.keys()])].filter((r) => x.get(r) !== b.get(n)!.get(r)).map((r) => `${n}#${r}: ${x.get(r)} → ${b.get(n)!.get(r)}`));

  ph.TU_CHON.bat = false; xoaNho();
  try {
    await checkAsync('62g-1 · ca chủ SP: S dưới kỳ vọng, huỷ L R W → có việc Chọn bước; xếp lại L R W sang tuần khác → không vai nào còn việc, tin chưa đọc hết, Case về tạm', async () => {
      const x = chot();
      assert(kq(x.id).chot && chonCua(x.id)?.status === 'pending' && viecSos(x.sid, x.id).length > 0, `dựng: chốt ${kq(x.id).chot}, ${JSON.stringify(dong(x.id).map((r) => [r.kind, r.status]))}, việc ${viecSos(x.sid, x.id)}`);
      assert(tinChuaDoc(x.id, x.sid).length > 0 && caseS(x.sid)?.chon_sos === 'cho', `dựng: tin ${tinChuaDoc(x.id, x.sid)}, Case ${JSON.stringify(caseS(x.sid))}`);
      const r = await doi(x.id);
      assert(r.ma === 200 && !kq(x.id).chot, `dời: ${r.ma} ${r.loi}, chốt ${kq(x.id).chot}`);
      assert(!cho(x.id).length && !viecSos(x.sid, x.id).length, `việc còn: ${JSON.stringify(cho(x.id).map((y) => y.kind))} · ${viecSos(x.sid, x.id)}`);
      assert(!tinChuaDoc(x.id, x.sid).length, `tin còn: ${tinChuaDoc(x.id, x.sid).join(' | ')}`);
      const c = caseS(x.sid);
      assert(c?.tam === 1 && c.chon_sos === null && c.han_xac_nhan === null, `Case: ${JSON.stringify(c)}`);
      assert(!viecChinh(x.id) || viecChinh(x.id).trangThai === 'mo', 'việc chính hiện thành đã xong');
      assert(!viecChinh(x.id), 'việc chính còn');
    });
  } finally {
    ph.TU_CHON.bat = true; xoaNho(); may.close();
  }
}
