/**
 * PHÉP KIỂM ĐỢT 35d (kế hoạch `docs/superpowers/specs/2026-12-25-dot-35/ke-hoach.md`): Admin xoá / khôi phục từng kỹ năng của một lượt MT, đúng chi
 * nhánh của lớp (Việc 9) · Chốt cuối khoá chỉ chốt HV được tích (Việc 10; phần máy chủ + web ở `prCuoiKhoa.tests.ts` CK-15, CK-16).
 */
import { emailThu } from '../seed/emailThu.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';

export async function runPrDot35AdminTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 35d · Admin xoá từng kỹ năng của lượt MT');
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { ROLE_PERMISSIONS } = await import('../seed/data.ts');
  const { createApp } = await import('../app.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { boLichTuTao, duXacNhan, luotThu, nhanXetCaseThu } = await import('./luotThu.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const svc: any = await import('../fasttrack/attempts.ts');
  const scoring: any = await import('../fasttrack/scoring.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const kh: any = await import('../keHoach/keHoachTest.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const LOP = classId('MB FT 101');
  let seq = 0;
  const tao = (roles: { role: string; branches: string[] }[]) => accounts.createAccount(P.admin, {
    email: `d35.${++seq}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot35', fullName: `Thử D35 ${seq}`, roles }).userId as number;
  const mot = (role: string, cn: string) => tao([{ role, branches: [cn] }]);
  const ID = { adminMb: mot('office_admin', 'MB'), adminCp: mot('office_admin', 'CP'), tvv: mot('consultant', 'MB'), cx: mot('cx', 'MB'), bpxl: mot('scheduler', 'MB'),
    /* Vai kép: xếp lịch được mọi chi nhánh nhờ BPXL nhưng chỉ là Admin của CP → ở lớp MB vẫn là BPXL. */
    kep: tao([{ role: 'office_admin', branches: ['CP'] }, { role: 'scheduler', branches: ['MB'] }]) };
  const adminMb = loadPrincipal(ID.adminMb), adminCp = loadPrincipal(ID.adminCp);

  const nhap = (id: number, diem: Record<string, number>) => {
    for (const [k, b] of Object.entries(diem)) svc.saveScore(P.admin, id, k, { ...(k === 'listening' ? { rawScore: scoring.LISTENING_BY_RAW.indexOf(b) } : k === 'reading' ? { rawScore: scoring.READING_BY_RAW.indexOf(b) } : { criteria: tieuChiThu(b) }), lyDo: 'Phép kiểm' });
  };
  /** MT2 (một tuần trước) của HV vừa tạo. */
  const luot2 = (id1: number, sid: number, diem: Record<string, number>) => {
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: sid, cycleId: one('SELECT cycle_id cy FROM assessment_attempts WHERE id = ?', id1).cy, classId: LOP, no: 2, periodId: week.ensurePeriod(week.mondayOf(addDays(TODAY, -7))).id }).id as number;
    nhap(id, diem);
    return id;
  };
  /** HV mới ở MB FT 101 với MT1 tuần đã qua; `diem` = band từng ô (kỹ năng khác để trống). */
  const luot = (diem: Record<string, number> = {}, ad: { sid?: number } = {}) => {
    const ten = `D35 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d35-${seq}` });
    ad.sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", ad.sid).id as number;
    boLichTuTao(conn, cy);
    const id = luotThu(conn, svc.createAttempt, P.admin, { studentId: ad.sid, cycleId: cy, classId: LOP, no: 1, periodId: week.ensurePeriod(week.mondayOf(addDays(TODAY, -14))).id }).id as number;
    nhap(id, diem);
    return id;
  };
  const batBuoc = (id: number, k: string) => one('SELECT required r FROM attempt_skills WHERE attempt_id = ? AND skill = ?', id, k).r as number;
  const band = (id: number, k: string) => one('SELECT band b FROM assessment_scores WHERE attempt_id = ? AND skill = ?', id, k)?.b ?? null;
  const trangThai = (id: number) => one('SELECT status s FROM assessment_attempts WHERE id = ?', id).s as string;
  const caseCua = (sid: number, k: string) => one('SELECT * FROM sos_cases WHERE student_id = ? AND category = ? ORDER BY id DESC LIMIT 1', sid, k);

  const may = createApp().listen(0);
  const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
  const nho = new Map<number, string>();
  const goi = async (ai: number, url: string, body: unknown, xacNhan: string[] = [], method = 'POST') => {
    if (!nho.has(ai)) {
      const s = await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: ai }) });
      nho.set(ai, (s.headers.get('set-cookie') ?? '').split(';')[0]);
    }
    const res = await fetch(`${goc}${url}`, { method, headers: { 'content-type': 'application/json', cookie: nho.get(ai)!,
      ...(xacNhan.length ? { 'x-xac-nhan': xacNhan.map(encodeURIComponent).join(',') } : {}) }, body: JSON.stringify(body) });
    const j: any = await res.json().catch(() => null);
    xoaNho();
    return { ma: res.status, loi: j?.error as string | undefined, ct: j?.details, kq: j };
  };
  const xoa = (ai: number, id: number, k: string, them: object = {}, xn: string[] = []) => goi(ai, `/attempts/${id}/skills/${k}/skip`, { skipped: true, ...them }, xn);
  const CAU_DIEM = 'Kỹ năng đã có điểm — Xoá cả điểm?';
  const CAU_CHOT = 'Lượt đủ điểm, hệ thống sẽ chốt kết quả. Vẫn xoá?';

  try {
    await checkAsync('D35-1 · kỹ năng trống: Admin đúng chi nhánh xoá / khôi phục 200, ô trống về; Admin chi nhánh khác, GV, GVCN, TVV, CX 403; BPXL giữ luật cũ', async () => {
      const id = luot({ listening: 7 });
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['GV', P.subjectTeacher.userId], ['GVCN', P.coreTeacher.userId], ['TVV', ID.tvv], ['CX', ID.cx]] as const) {
        const r = await xoa(ai, id, 'speaking');
        assert(r.ma === 403 && batBuoc(id, 'speaking') === 1, `${vai}: ${r.ma} ${r.loi}`);
      }
      let r = await xoa(ID.adminMb, id, 'speaking');
      assert(r.ma === 200 && batBuoc(id, 'speaking') === 0, `Admin MB xoá: ${r.ma} ${r.loi}`);
      for (const [vai, ai] of [['Admin CP', ID.adminCp], ['GVCN', P.coreTeacher.userId]] as const) {
        r = await goi(ai, `/attempts/${id}/skills/speaking/skip`, { skipped: false });
        assert(r.ma === 403 && batBuoc(id, 'speaking') === 0, `${vai} khôi phục: ${r.ma}`);
      }
      r = await goi(ID.adminMb, `/attempts/${id}/skills/speaking/skip`, { skipped: false });
      assert(r.ma === 200 && batBuoc(id, 'speaking') === 1 && band(id, 'speaking') === null, `Admin MB khôi phục: ${r.ma} ${r.loi}`);
      assert((await xoa(ID.bpxl, id, 'reading')).ma === 200, 'BPXL xoá kỹ năng trống như cũ');
      assert((await xoa(ID.bpxl, id, 'listening')).ma === 403 && band(id, 'listening') === 7, 'BPXL: kỹ năng có điểm vẫn 403');
      assert((await xoa(ID.kep, id, 'listening', { xoaDiem: true })).ma === 403 && band(id, 'listening') === 7, 'Admin CP kiêm BPXL: ở lớp MB chỉ là BPXL');
    });

    await checkAsync('D35-2 · có điểm: Admin 409 (chưa đổi gì), `xoaDiem` → 200, W1 và W2 cùng mất, có nhật ký; khôi phục thì ô trống; Admin chi nhánh khác gửi `xoaDiem` 403', async () => {
      const id = luot({ writing1: 6, writing2: 6 });
      let r = await xoa(ID.adminMb, id, 'writing');
      assert(r.ma === 409 && r.loi === CAU_DIEM && batBuoc(id, 'writing') === 1 && band(id, 'writing1') === 6, `chưa xác nhận: ${r.ma} ${r.loi}`);
      assert((await xoa(ID.adminCp, id, 'writing', { xoaDiem: true })).ma === 403 && band(id, 'writing1') === 6, 'Admin CP');
      r = await xoa(ID.adminMb, id, 'writing', { xoaDiem: true });
      assert(r.ma === 200 && batBuoc(id, 'writing') === 0 && band(id, 'writing1') === null && band(id, 'writing2') === null, `xoaDiem: ${r.ma} ${r.loi}`);
      const nk = conn.prepare(`SELECT action || ':' || COALESCE(entity_label, '') m FROM audit_logs WHERE entity_type = 'assessment_attempt' AND entity_id = ? ORDER BY id`).all(id).map((x: any) => x.m).join(' | ');
      assert(/score\.\w+:writing1 \| score\.\w+:writing2 \| attempt\.skip_skill:/.test(nk), `thiếu nhật ký: ${nk}`);
      r = await goi(ID.adminMb, `/attempts/${id}/skills/writing/skip`, { skipped: false });
      assert(r.ma === 200 && batBuoc(id, 'writing') === 1 && band(id, 'writing1') === null, `khôi phục: ${r.ma}`);
    });

    await checkAsync('D35-3 · hộp MT (`/ke-hoach-test/dot`): có điểm → câu hỏi trả lời được ngay trong hộp chung (`canXacNhan`), đồng ý → xoá cả điểm', async () => {
      const id = luot({ listening: 6 });
      const gui = (ai: number, xn: string[] = []) => goi(ai, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'listening', bo: true }], hoanTac: true }, xn);
      assert((await gui(ID.adminCp)).ma === 403, 'Admin CP');
      let r = await gui(ID.adminMb);
      assert(r.ma === 409 && r.ct?.canXacNhan === true && r.ct.ma === CAU_DIEM && r.ct.nut === 'Xoá cả điểm' && band(id, 'listening') === 6, `hỏi: ${r.ma} ${JSON.stringify(r.ct)}`);
      r = await gui(ID.adminMb, [CAU_DIEM]);
      assert(r.ma === 200 && batBuoc(id, 'listening') === 0 && band(id, 'listening') === null, `đồng ý: ${r.ma} ${r.loi}`);
    });

    await checkAsync('D35-4 · Case chỉ dựa trên điểm đó → rút; Case đã có việc thật → giữ, báo xem lại', async () => {
      const mo = () => { const ad: { sid?: number } = {}; const id = luot({ listening: 4, reading: 5, writing1: 5, writing2: 5, speaking: 5 }, ad); return { id, sid: ad.sid!, c: caseCua(ad.sid!, 'listening') }; };
      const a = mo();
      assert(a.c?.status === 'open', `chưa có Case L: ${JSON.stringify(a.c)}`);
      assert((await xoa(ID.adminMb, a.id, 'listening', { xoaDiem: true })).ma === 200, 'xoá a');
      assert(one('SELECT status s FROM sos_cases WHERE id = ?', a.c.id).s === 'done', 'Case chỉ dựa trên điểm phải rút');
      const b = mo();
      nhanXetCaseThu(conn, svc.saveScore, P.admin, b.c.id, { primaryCode: d.issuesForTopic('listening', null)[0].code, moTa: 'HV nghe sót số và tên riêng ở Part 1.' });
      const iv = one('SELECT id FROM case_interventions WHERE case_id = ?', b.c.id);
      sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: 'Tutor Listening hai buổi mỗi tuần, chữa bài nghe.' }));
      assert((await xoa(ID.adminMb, b.id, 'listening', { xoaDiem: true })).ma === 200, 'xoá b');
      assert(one('SELECT status s FROM sos_cases WHERE id = ?', b.c.id).s !== 'done', 'Case có việc thật phải giữ');
      assert(one(`SELECT COUNT(*) n FROM notifications WHERE entity_type = 'sos_case' AND entity_id = ? AND title LIKE 'Xem lại Case%'`, b.c.id).n === 1, 'thiếu báo xem lại');
    });

    await checkAsync('D35-5 · xoá kỹ năng trống CUỐI CÙNG: hỏi trước "Lượt đủ điểm…" (chưa chốt gì), đồng ý → lượt chốt; còn kỹ năng trống khác thì không hỏi; Head cùng luật', async () => {
      for (const ai of [ID.adminMb, P.mbManager.userId]) {
        const ad: { sid?: number } = {};
        const id = luot({ listening: 4, reading: 7 }, ad);
        assert((await xoa(ai, id, 'writing')).ma === 200 && trangThai(id) === 'planned', 'còn S trống: không hỏi, chưa chốt');
        let r = await xoa(ai, id, 'speaking');
        assert(r.ma === 409 && r.ct?.canXacNhan === true && r.ct.ma === CAU_CHOT && batBuoc(id, 'speaking') === 1 && trangThai(id) === 'planned', `hỏi: ${r.ma} ${r.loi}`);
        r = await goi(ai, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'speaking', bo: true }] });
        assert(r.ma === 409 && r.ct?.ma === CAU_CHOT && batBuoc(id, 'speaking') === 1 && trangThai(id) === 'planned', `hộp MT hỏi: ${r.ma} ${r.loi}`);
        r = await xoa(ai, id, 'speaking', {}, [CAU_CHOT]);
        assert(r.ma === 200 && trangThai(id) === 'done' && caseCua(ad.sid!, 'listening')?.status === 'open' && !caseCua(ad.sid!, 'listening').tam, `đồng ý: ${r.ma} ${trangThai(id)}`);
      }
      /* Bỏ hết kỹ năng (không còn điểm nào) và xoá kỹ năng có điểm của lượt đã chốt: không phải "đủ điểm" → không hỏi câu này. */
      const trong = luot();
      for (const k of ['listening', 'reading', 'writing', 'speaking']) assert((await xoa(ID.adminMb, trong, k)).ma === 200, `lượt trống: ${k}`);
      const du = luot({ listening: 7, reading: 7, writing1: 7, writing2: 7, speaking: 7 });
      assert((await xoa(ID.adminMb, du, 'speaking', { xoaDiem: true })).ma === 200, 'lượt đã chốt: chỉ câu xoá điểm');
    });

    await checkAsync('D35-6 · Hoàn tác ở hộp MT: kỹ năng vừa xoá về như trước, kể cả điểm', async () => {
      const id = luot({ listening: 6 });
      const r = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'listening', bo: true }, { skill: 'speaking', bo: true }], hoanTac: true }, [CAU_DIEM]);
      assert(r.ma === 200 && r.kq?.dao && !batBuoc(id, 'listening') && !batBuoc(id, 'speaking'), `xoá: ${r.ma} ${r.loi}`);
      const h = await goi(ID.adminMb, '/ke-hoach-test/hoan-tac', { dao: [r.kq.dao] });
      assert(h.ma === 200 && batBuoc(id, 'listening') === 1 && batBuoc(id, 'speaking') === 1 && band(id, 'listening') === 6, `hoàn tác: ${h.ma} ${h.loi} ${band(id, 'listening')}`);
    });

    await checkAsync('D35-9 · hộp MT: xoá kỹ năng dưới kỳ vọng của lượt đã chốt → Case rút; Hoàn tác → điểm VÀ Case đang theo về lại (không mất SOS)', async () => {
      const ad: { sid?: number } = {};
      const id = luot({ listening: 4, reading: 5, writing1: 5, writing2: 5, speaking: 5 }, ad);
      const c = caseCua(ad.sid!, 'listening');
      assert(c?.status === 'open', 'chưa có Case L');
      const r = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'listening', bo: true }], hoanTac: true }, [CAU_DIEM]);
      assert(r.ma === 200 && r.kq?.dao && caseCua(ad.sid!, 'listening').status === 'done', `xoá: ${r.ma} ${r.loi}`);
      const h = await goi(ID.adminMb, '/ke-hoach-test/hoan-tac', { dao: [r.kq.dao] });
      const sau = conn.prepare(`SELECT id, status FROM sos_cases WHERE student_id = ? AND category = 'listening'`).all(ad.sid) as any[];
      const th = conn.prepare(`SELECT id, status, case_id FROM case_signals WHERE attempt_id = ? AND category = 'listening'`).all(id);
      assert(h.ma === 200 && band(id, 'listening') === 4 && trangThai(id) === 'done' && sau.length === 1 && sau[0].id === c.id && sau[0].status === 'open', `hoàn tác: ${h.ma} ${band(id, 'listening')} ${trangThai(id)} ${JSON.stringify(sau)} ${JSON.stringify(th)}`);
      assert(!(conn.prepare('SELECT 1 FROM ket_qua_huy WHERE attempt_id = ? AND khoi_phuc_luc IS NULL').get(id)), 'điểm đã về mà vẫn còn bản cất chờ khôi phục');
    });

    /** Mọi bảng trừ nhật ký, bản ghi Hoàn tác, phiên, bộ đếm phiên bản (`moc_he_thong`, chỉ tăng): rowid + cả dòng. */
    /** Tin gộp nhiều HV: HV ra khỏi tin rồi về lại lúc Hoàn tác thì đứng cuối (N541), không phải khác. */
    const xepHv = (d: any) => (typeof d.hv === 'string' && String(d.dedup_key).startsWith('case-mt:') ? { ...d, hv: JSON.stringify(JSON.parse(d.hv).sort()) } : d);
    const caDb = () => new Map((conn.prepare(`SELECT name n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT IN ('audit_logs', 'ghi_dao', 'demo_sessions', 'moc_he_thong')`).all() as { n: string }[])
      .map(({ n }) => [n, new Map((conn.prepare(`SELECT rowid AS r_, * FROM ${n}`).all() as any[]).map((d) => [d.r_, JSON.stringify(xepHv(d))]))]));
    const lech = (a: ReturnType<typeof caDb>, b: ReturnType<typeof caDb>) => [...a].flatMap(([n, x]) => [...new Set([...x.keys(), ...b.get(n)!.keys()])].filter((r) => x.get(r) !== b.get(n)!.get(r)).map((r) => `${n}#${r}: ${x.get(r)} → ${b.get(n)!.get(r)}`));
    const boS = (id: number, xn: string[], k = ['speaking']) => goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: k.map((skill) => ({ skill, bo: true })), hoanTac: true }, xn);
    const hoanTac = (dao: number) => goi(ID.adminMb, '/ke-hoach-test/hoan-tac', { dao: [dao] });
    const BA = { listening: 4, reading: 5, writing1: 5, writing2: 5 };

    await checkAsync('D35-11 · xoá kỹ năng trống cuối → máy chốt, mở Case SOS; Hoàn tác khi chưa ai làm gì → Case và việc SOS rút, CẢ DB về y như trước; chốt lại vẫn ra Case', async () => {
      const ad: { sid?: number } = {};
      const id = luot(BA, ad);
      const truoc = caDb();
      assert(caseCua(ad.sid!, 'listening')?.tam === 1, 'trước khi chốt phải là Case tạm');
      const r = await boS(id, [CAU_CHOT]);
      const viec = () => one(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, id).n;
      assert(r.ma === 200 && trangThai(id) === 'done' && caseCua(ad.sid!, 'listening').tam === 0 && viec() > 0, `chốt: ${r.ma} ${r.loi} · việc ${viec()}`);
      const h = await hoanTac(r.kq.dao);
      const l = lech(truoc, caDb());
      assert(h.ma === 200 && !l.length, `hoàn tác: ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 4000)}`);
      const r2 = await boS(id, [CAU_CHOT]);
      assert(r2.ma === 200 && caseCua(ad.sid!, 'listening').tam === 0 && viec() > 0, `chốt lại: ${r2.ma} ${r2.loi}`);
      assert((await hoanTac(r2.kq.dao)).ma === 200 && !lech(truoc, caDb()).length, 'hoàn tác lần hai');
    });

    await checkAsync('49a · 2a · tin Case SOS chung của lớp: HV khác vào tin sau thì Hoàn tác HV trước vẫn được, tin còn đúng HV khác; hai HV cùng Hoàn tác → cả DB y như trước', async () => {
      const a: { sid?: number } = {}, b: { sid?: number } = {}, ia = luot(BA, a), ib = luot(BA, b), truoc = caDb();
      const tin = () => conn.prepare(`SELECT title, hv FROM notifications WHERE dedup_key LIKE 'case-mt:%' AND EXISTS (SELECT 1 FROM json_each(hv) j WHERE j.value IN (?, ?))`).all(a.sid, b.sid) as { title: string; hv: string }[];
      const co = (sid: number) => tin().filter((x) => JSON.parse(x.hv).includes(sid)).length;
      const [ra, rb] = [await boS(ia, [CAU_CHOT]), await boS(ib, [CAU_CHOT])];
      assert(co(a.sid!) > 0 && co(b.sid!) > 0, `chốt hai HV: ${JSON.stringify(tin())}`);
      const h = await hoanTac(ra.kq.dao);
      assert(h.ma === 200 && co(a.sid!) === 0 && co(b.sid!) > 0 && tin().every((x) => JSON.parse(x.hv).length === 1 || x.title.includes(` ${JSON.parse(x.hv).length} HV `)), `Hoàn tác HV trước: ${h.ma} ${h.loi} ${JSON.stringify(tin())}`);
      const h2 = await hoanTac(rb.kq.dao), l = lech(truoc, caDb());
      assert(h2.ma === 200 && !l.length, `Hoàn tác HV sau: ${h2.ma} ${h2.loi}\n      ${l.join('\n      ').slice(0, 2000)}`);
    });

    await checkAsync('D35-13 · HV còn việc SOS và Case của MT1: MT2 chốt nhờ xoá kỹ năng → việc MT1 "Thay bởi MT2"; Hoàn tác → việc MT1 mở lại, cả DB y như trước; chốt lại → đóng lại', async () => {
      const ad: { sid?: number } = {};
      const id1 = luot({ ...BA, speaking: 5 }, ad);
      const id2 = luot2(id1, ad.sid!, BA);
      const cu = () => one(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`, id1).n;
      const truoc = caDb();
      assert(cu() > 0, 'MT1 phải còn việc SOS');
      for (const lan of [1, 2]) {
        const r = await boS(id2, [CAU_CHOT]);
        assert(r.ma === 200 && trangThai(id2) === 'done' && cu() === 0, `lần ${lan}: ${r.ma} ${r.loi} · việc MT1 còn ${cu()}`);
        const h = await hoanTac(r.kq.dao), l = lech(truoc, caDb());
        assert(h.ma === 200 && cu() > 0 && !l.length, `lần ${lan}: ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 4000)}`);
      }
    });

    const BON = { ...BA, speaking: 5 };
    /** Lệch ngoài điểm cất (`ket_qua_huy` giữ dòng đã khép làm lịch sử). */
    const lechTruCat = (a: ReturnType<typeof caDb>) => lech(a, caDb()).filter((x) => !x.startsWith('ket_qua_huy#'));

    await checkAsync('D35-14 · xoá Writing có điểm (W1 + W2 dưới kỳ vọng): hai Case cùng đóng "do xoá điểm" → nhập lại điểm mở đúng hai Case cũ; Hoàn tác ở hộp MT cũng vậy', async () => {
      const ad: { sid?: number } = {};
      const id = luot(BON, ad);
      const w = () => conn.prepare(`SELECT id, category c, status s, (SELECT h.field FROM sos_case_history h WHERE h.case_id = sos_cases.id AND h.field IN ('status', 'dong_do_xoa') ORDER BY h.id DESC LIMIT 1) h FROM sos_cases WHERE student_id = ? AND category LIKE 'writing%' ORDER BY id`).all(ad.sid) as any[];
      const cu = w();
      assert(cu.length === 2 && cu.every((c) => c.s === 'open'), `tiền đề: ${JSON.stringify(cu)}`);
      const truoc = caDb();
      const x = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'writing', bo: true }], hoanTac: true }, [CAU_DIEM]);
      assert(x.ma === 200 && w().every((c) => c.s === 'done' && c.h === 'dong_do_xoa'), `đóng do xoá điểm: ${x.ma} ${JSON.stringify(w())}`);
      const h = await hoanTac(x.kq.dao), l = lechTruCat(truoc);
      assert(h.ma === 200 && !l.length, `hoàn tác: ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 3000)}`);
      assert((await xoa(ID.adminMb, id, 'writing', { xoaDiem: true })).ma === 200 && (await goi(ID.adminMb, `/attempts/${id}/skills/writing/skip`, { skipped: false })).ma === 200, 'xoá rồi khôi phục');
      nhap(id, { writing1: 5, writing2: 5 });
      const sau = w();
      assert(sau.length === 2 && sau.every((c, i) => c.id === cu[i].id && c.s === 'open'), `nhập lại phải mở đúng Case cũ: ${JSON.stringify(sau)}`);
    });

    await checkAsync('D35-15 · Hoàn tác xoá kỹ năng ở LƯỢT CŨ (HV đã có MT2) → cả DB y như trước, Case đang theo MT2 không đổi; Case đã có người ghi thì giữ, điểm vẫn về', async () => {
      const ad: { sid?: number } = {};
      const id1 = luot(BON, ad);
      luot2(id1, ad.sid!, BON);
      for (const k of ['listening', 'writing']) {
        const truoc = caDb();
        const x = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id1, kyNang: [{ skill: k, bo: true }], hoanTac: true }, [CAU_DIEM]);
        const h = await hoanTac(x.kq?.dao), l = lechTruCat(truoc);
        assert(x.ma === 200 && h.ma === 200 && !l.length, `${k}: ${x.ma} ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 3000)}`);
      }
      const ad3: { sid?: number } = {};
      const id3 = luot(BON, ad3), c = caseCua(ad3.sid!, 'listening');
      const x = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id3, kyNang: [{ skill: 'listening', bo: true }], hoanTac: true }, [CAU_DIEM]);
      conn.prepare(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'Đã gặp HV', ?)`).run(c.id, P.coreTeacher.userId, new Date(Date.now() + 5).toISOString());
      const h = await hoanTac(x.kq.dao);
      const ds = conn.prepare(`SELECT id, status s FROM sos_cases WHERE student_id = ? AND category = 'listening'`).all(ad3.sid) as any[];
      assert(h.ma === 200 && band(id3, 'listening') === 4 && ds.length === 1 && ds[0].id === c.id && ds[0].s === 'open', `đã có người ghi: ${h.ma} ${h.loi} ${JSON.stringify(ds)}`);
    });

    await checkAsync('D35-16 · Hoàn tác lần xoá CÓ ĐIỂM: BPXL, Admin chi nhánh khác 403, chưa đổi gì; Head làm được; BPXL vẫn hoàn tác được lần xoá kỹ năng trống', async () => {
      const id = luot({ listening: 6 });
      const x = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'listening', bo: true }], hoanTac: true }, [CAU_DIEM]);
      for (const [vai, ai] of [['BPXL', ID.bpxl], ['Admin CP kiêm BPXL', ID.kep], ['Admin CP', ID.adminCp]] as const) {
        const h = await goi(ai, '/ke-hoach-test/hoan-tac', { dao: [x.kq.dao] });
        assert(h.ma === 403 && band(id, 'listening') === null && batBuoc(id, 'listening') === 0, `${vai}: ${h.ma} ${h.loi}`);
      }
      const h = await goi(P.mbManager.userId, '/ke-hoach-test/hoan-tac', { dao: [x.kq.dao] });
      assert(h.ma === 200 && band(id, 'listening') === 6, `Head: ${h.ma} ${h.loi}`);
      const y = await boS(id, []);
      assert(y.ma === 200 && (await goi(ID.bpxl, '/ke-hoach-test/hoan-tac', { dao: [y.kq.dao] })).ma === 200 && batBuoc(id, 'speaking') === 1, 'BPXL, kỹ năng trống');
    });

    await checkAsync('D35-17 · một lần lưu vừa xoá kỹ năng trống vừa xếp lại kỹ năng huỷ vì vắng → không hỏi "Lượt đủ điểm", không chốt, Case vẫn tạm', async () => {
      const ad: { sid?: number } = {};
      const id = luot({ listening: 4, writing1: 5, writing2: 5 }, ad);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled', huy_vang = 1 WHERE attempt_id = ? AND skill = 'reading'`).run(id);
      const r = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, force: true, kyNang: [{ skill: 'reading', periodId: week.ensurePeriod(week.mondayOf(TODAY)).id }, { skill: 'speaking', bo: true }] });
      const R = one(`SELECT sit_status s, required r FROM attempt_skills WHERE attempt_id = ? AND skill = 'reading'`, id);
      assert(r.ma === 200 && R.s === 'scheduled' && !batBuoc(id, 'speaking') && trangThai(id) === 'planned' && caseCua(ad.sid!, 'listening')?.tam === 1, `${r.ma} ${r.loi} ${JSON.stringify(R)} ${trangThai(id)} tạm ${caseCua(ad.sid!, 'listening')?.tam}`);
    });

    await checkAsync('D35-12 · Hoàn tác: Case đã có người làm (bình luận, xác nhận PA) → giữ nguyên; Case kia cùng lượt chưa ai làm → rút', async () => {
      for (const lam of ['bình luận', 'xác nhận PA'] as const) {
        const ad: { sid?: number } = {};
        const id = luot(BA, ad);
        const r = await boS(id, [CAU_CHOT]);
        assert(r.ma === 200, `${r.ma} ${r.loi}`);
        const L = caseCua(ad.sid!, 'listening'), R = caseCua(ad.sid!, 'reading');
        if (lam === 'bình luận') conn.prepare(`INSERT INTO viec_binh_luan (loai, ref_id, nguoi_id, noi_dung, tao_luc) VALUES ('case', ?, ?, 'Đã gặp HV', ?)`).run(L.id, P.coreTeacher.userId, new Date(Date.now() + 5).toISOString());
        else {
          nhanXetCaseThu(conn, svc.saveScore, P.admin, L.id, { primaryCode: d.issuesForTopic('listening', null)[0].code, moTa: 'HV nghe sót số và tên riêng ở Part 1.' });
          const iv = one('SELECT id FROM case_interventions WHERE case_id = ?', L.id);
          sosAuto.xacNhanPaQuyChe(P.admin, iv.id, duXacNhan(conn, iv.id, { description: 'Tutor Listening hai buổi mỗi tuần, chữa bài nghe.' }));
        }
        const pa = () => JSON.stringify(conn.prepare('SELECT * FROM case_interventions WHERE case_id = ?').all(L.id));
        const paTruoc = pa();
        const h = await hoanTac(r.kq.dao);
        const L2 = one('SELECT * FROM sos_cases WHERE id = ?', L.id), R2 = one('SELECT * FROM sos_cases WHERE id = ?', R.id);
        assert(L2?.tam === 0 && L2.status !== 'done' && pa() === paTruoc, `${lam}: Case L phải giữ · ${h.ma} ${h.loi} ${JSON.stringify(L2)}`);
        if (h.ma === 200) assert(R2?.tam === 1 && !one('SELECT 1 FROM case_interventions WHERE case_id = ?', R.id) && batBuoc(id, 'speaking') === 1, `${lam}: Case R phải về tạm ${JSON.stringify(R2)}`);
        else assert(false, `${lam}: Hoàn tác bị chặn ${h.ma} ${h.loi}`);
      }
    });

    await checkAsync('D35-10 · hộp MT, một lần lưu nhiều kỹ năng: xét kết quả CUỐI — đưa lại một môn thì không hỏi / không chốt oan; xoá hết cũng không hỏi', async () => {
      const ad: { sid?: number } = {};
      const id = luot({ listening: 4, writing1: 7, writing2: 7 }, ad);
      assert((await xoa(ID.adminMb, id, 'speaking')).ma === 200, 'xoá S trước');
      /* Web gửi theo thứ tự L, R, W, S: bỏ R + đưa lại S trong một lần lưu → lượt vẫn chờ S. */
      let r = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: [{ skill: 'reading', bo: true }, { skill: 'speaking', bo: false }] });
      assert(r.ma === 200 && !batBuoc(id, 'reading') && batBuoc(id, 'speaking') === 1 && trangThai(id) === 'planned' && caseCua(ad.sid!, 'listening')?.tam === 1, `bỏ R + đưa lại S: ${r.ma} ${r.loi} · tạm ${caseCua(ad.sid!, 'listening')?.tam}`);
      /* L có điểm, S trống: xoá cả hai → không còn kỹ năng nào, chỉ hỏi câu xoá điểm. */
      const id2 = luot({ speaking: 6 });
      for (const k of ['reading', 'writing']) assert((await xoa(ID.adminMb, id2, k)).ma === 200, k);
      r = await goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id2, kyNang: [{ skill: 'listening', bo: true }, { skill: 'speaking', bo: true }] }, [CAU_DIEM]);
      assert(r.ma === 200 && !batBuoc(id2, 'listening') && !batBuoc(id2, 'speaking'), `xoá hết: ${r.ma} ${r.loi}`);
    });
    /** MT1 còn trống S → xoá S, máy chốt. `bp` = việc Trao đổi với PH, `gm` = Meeting của GVCN; `mo()` = số việc SOS còn mở của lượt. */
    const chot = async () => {
      const ad: any = {}, id = luot(BA, ad), truoc = caDb(), r = await boS(id, [CAU_CHOT]);
      assert(r.ma === 200 && trangThai(id) === 'done', `chốt: ${r.ma} ${r.loi}`);
      return { sid: ad.sid as number, id, truoc, dao: r.kq.dao as number, L: caseCua(ad.sid, 'listening'),
        bp: one('SELECT v.* FROM viec_bao_ph v JOIN sos_coordination_actions a ON a.id = v.phoi_hop_id WHERE a.attempt_id = ?', id), gm: one("SELECT * FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'gvcn_meeting'", id),
        mo: () => one("SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'", id).n as number };
    };
    type Chot = Awaited<ReturnType<typeof chot>>;
    const HEAD = P.mbManager.userId as number, SAU = addDays(TODAY, 6) as string;
    const chu = (loai: string, id: number, khoi: string) => goi(HEAD, `/giao-viec/${loai}/${id}/chu`, { khoi, noiDung: 'Gọi hai lần, PH hẹn tối nay', noiDungCu: null }, [], 'PUT');
    const viecCon = (chaLoai: string, chaId: number) => goi(HEAD, '/mgmt-tasks', { title: 'Hẹn PH thứ Bảy', chaLoai, chaId, assigneeUserId: ID.tvv, due: SAU });
    const cha = (x: Chot, duong: string, body: unknown) => goi(HEAD, `/phoi-hop-sos/luot/${x.id}/viec-chinh/${duong}`, body);
    const GHI: Record<string, (x: Chot) => ReturnType<typeof goi>> = {
      'Trao đổi với PH · Kết quả': (x) => chu('bao_ph', x.bp.id, 'ket_qua'),
      'Trao đổi với PH · Mô tả': (x) => chu('bao_ph', x.bp.id, 'mo_ta'),
      'Trao đổi với PH · Khẩn': (x) => goi(HEAD, `/giao-viec/bao_ph/${x.bp.id}/khan`, { khan: true, khanCu: false }),
      'Trao đổi với PH · bình luận': (x) => goi(HEAD, `/binh-luan/bao_ph/${x.bp.id}`, { noiDung: 'Đã gọi, PH hẹn tối nay' }),
      'Trao đổi với PH · tệp': (x) => goi(HEAD, '/attachments/link', { ownerType: 'gv_bao_ph', ownerId: x.bp.id, url: 'https://example.com/anh', displayName: 'Ảnh tin nhắn' }),
      'Trao đổi với PH · đổi người': (x) => goi(HEAD, `/giao-viec/bao_ph/${x.bp.id}/phu-trach`, { userId: ID.tvv, phuTrachCu: x.bp.phu_trach_id }),
      'Trao đổi với PH · đổi hạn': (x) => goi(HEAD, `/giao-viec/bao_ph/${x.bp.id}/han`, { han: SAU, hanCu: null }),
      'Trao đổi với PH · việc con': (x) => viecCon('bao_ph', x.bp.id),
      'Trao đổi với PH · Hoàn thành': async (x) => { await chu('bao_ph', x.bp.id, 'ket_qua'); return goi(HEAD, `/giao-viec/bao_ph/${x.bp.id}/hoan-thanh`, { xong: true }); },
      'Meeting GVCN · Kết quả': (x) => chu('phoi_hop', x.gm.id, 'ket_qua'),
      'Meeting GVCN · Mô tả': (x) => chu('phoi_hop', x.gm.id, 'mo_ta'),
      'Meeting GVCN · việc con': (x) => viecCon('phoi_hop', x.gm.id),
      'việc chính SOS · Mô tả': (x) => cha(x, 'mo-ta', { moTa: 'HV cần theo sát', moTaCu: null }),
      'việc chính SOS · hạn': (x) => cha(x, 'han', { han: SAU, hanCu: null }),
      'việc chính SOS · đổi người': (x) => cha(x, 'phu-trach', { userId: ID.tvv, phuTrachCu: null }),
      'việc chính SOS · việc con': (x) => viecCon('sos', x.id),
    };
    /** Sổ của việc: người ghi gì thì sau Hoàn tác phải còn nguyên. */
    const SO_VIEC = /^(viec_|tasks|sos_coordination_actions|meeting_phan|attachments|task_)/;
    for (const [ten, ghi] of Object.entries(GHI)) await checkAsync(`D35-18 · có người ghi ở ${ten} rồi Admin Hoàn tác → việc đó giữ, không mất chữ, việc con không mồ côi; bước chưa ai ghi, Case chưa ai làm rút, lịch về`, async () => {
      const x = await chot(), g = await ghi(x), giua = caDb();
      assert(g.ma === 200 || g.ma === 201, `ghi: ${g.ma} ${g.loi}`);
      /* N541 (29/12): Hoàn tác làm lượt hết chốt thì bước CHƯA AI GHI rút ("SOS về tạm"); việc đã có người ghi, việc có việc con giữ. Đổi người, đổi hạn, Khẩn không phải là ghi. */
      const cuaGhi = /^việc chính|Khẩn|· đổi /.test(ten) ? null : ten.startsWith('Meeting') ? x.gm.id : x.bp.phoi_hop_id, cacBuoc = () => conn.prepare('SELECT id, status s, remove_reason_code r FROM sos_coordination_actions WHERE attempt_id = ?').all(x.id) as any[], buoc = cacBuoc();
      const h = await hoanTac(x.dao), sauHt = cacBuoc();
      const l = lech(giua, caDb()).filter((y) => SO_VIEC.test(y) && !/^(viec_xong_nguoi|sos_coordination_actions|viec_sos_cha)#/.test(y) && !/→ \{.*("ve_tam"|"bo_ly_do":"system_ve_tam")/.test(y));
      assert(sauHt.length === buoc.length && sauHt.every((b, i) => (b.id === cuaGhi ? b.s === buoc[i].s : b.r === 'system_ve_tam')), `bước: ${JSON.stringify(sauHt)}, đã ghi ${cuaGhi}`);
      assert(h.ma === 200 && !l.length, `hoàn tác ${h.ma} ${h.loi} · việc mở ${x.mo()}\n      ${l.join('\n      ').slice(0, 1500)}`);
      assert(batBuoc(x.id, 'speaking') === 1 && caseCua(x.sid, 'listening').tam === 1, 'lịch phải về, Case phải rút');
    });
    await checkAsync('D35-19 · chỉ thêm người theo dõi (Trao đổi với PH, Meeting, việc chính SOS) → việc SOS vẫn rút', async () => {
      for (const duong of ['bao_ph', 'phoi_hop', 'sos']) {
        const x = await chot();
        const g = duong === 'sos' ? await cha(x, 'theo-doi', { userIds: [ID.tvv] }) : await goi(HEAD, `/giao-viec/${duong}/${duong === 'bao_ph' ? x.bp.id : x.gm.id}/theo-doi`, { userIds: [ID.tvv] });
        const h = await hoanTac(x.dao);
        assert(g.ma === 200 && h.ma === 200 && x.mo() === 0 && caseCua(x.sid, 'listening').tam === 1, `${duong}: thêm ${g.ma} ${g.loi} · hoàn tác ${h.ma} · việc mở ${x.mo()}`);
      }
    });
    await checkAsync('D35-20 · hai lần lưu của một HV (xoá S trống làm chốt, rồi xoá L có điểm; hoặc chốt MT1 rồi chốt MT2): Hoàn tác 2 rồi 1, hoặc cả hai một lần → cả DB y như trước', async () => {
      for (const ca of ['xoá L', 'chốt MT2']) for (const cach of ['2 rồi 1', 'một lần']) {
        const ad: any = {}, id = luot(BA, ad), id2 = ca === 'chốt MT2' ? luot2(id, ad.sid, BA) : id, truoc = caDb();
        const x = await boS(id, [CAU_CHOT]), giua = caDb(), y = await boS(id2, [CAU_DIEM, CAU_CHOT], [ca === 'xoá L' ? 'listening' : 'speaking']);
        assert(x.ma === 200 && y.ma === 200, `${ca}: ${x.ma} ${x.loi} · ${y.ma} ${y.loi}`);
        if (cach === '2 rồi 1') {
          const h2 = await hoanTac(y.kq.dao), l2 = lechTruCat(giua);
          assert(h2.ma === 200 && !l2.length, `${ca}, hoàn tác 2: ${h2.ma} ${h2.loi}\n      ${l2.join('\n      ').slice(0, 1500)}`);
        }
        const h = await goi(ID.adminMb, '/ke-hoach-test/hoan-tac', { dao: cach === '2 rồi 1' ? [x.kq.dao] : [x.kq.dao, y.kq.dao] }), l = lechTruCat(truoc);
        assert(h.ma === 200 && !l.length, `${ca}, ${cach}: ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 2500)}`);
      }
    });
    await checkAsync('D35-21 · Case: ghi vào Case của lượt, thêm PA tay sau khi chốt → Case đó giữ đủ, Case kia rút; Case người tạo tay không đổi', async () => {
      const ma = d.issuesForTopic('listening', null)[0].code, tom = 'HV nghe sót số và tên riêng ở Part 1.';
      const LAM: Record<string, (x: Chot) => ReturnType<typeof goi>> = {
        'mô tả rồi ghi vào': (x) => {
          nhanXetCaseThu(conn, svc.saveScore, P.admin, x.L.id, { primaryCode: ma, moTa: tom });
          return goi(HEAD, '/cases/report', { studentId: x.sid, kyNang: [{ topic: 'listening', summary: tom, primaryCode: ma, gop: 'ghi-vao' }] });
        },
        'việc gắn Case': (x) => goi(HEAD, '/mgmt-tasks', { title: 'Soạn đề Listening', caseIds: [x.L.id], assigneeUserId: ID.tvv, due: SAU }),
        'PA tay': async (x) => {
          nhanXetCaseThu(conn, svc.saveScore, P.admin, x.L.id, { primaryCode: ma, moTa: tom });
          return goi(HEAD, `/cases/${x.L.id}/interventions`, { kind: 'extra_homework', description: 'Thêm bài nghe số và tên riêng.', startedDate: TODAY });
        },
      };
      const cua = (id: number) => JSON.stringify(['case_interventions', 'case_issues', 'case_sources', 'sos_case_history'].map((b) => conn.prepare(`SELECT * FROM ${b} WHERE case_id = ? ORDER BY id`).all(id)));
      for (const [ten, lam] of Object.entries(LAM)) {
        const x = await chot(), g = await lam(x), c = cua(x.L.id), h = await hoanTac(x.dao);
        assert(g.ma === 200 || g.ma === 201, `${ten}: ${g.ma} ${g.loi}`);
        assert(h.ma === 200 && caseCua(x.sid, 'listening').tam === 0 && cua(x.L.id) === c && caseCua(x.sid, 'reading').tam === 1 && x.mo() === 0, `${ten}: hoàn tác ${h.ma} ${h.loi}`);
      }
      const ad: any = {}, id = luot({ ...BA, listening: 7 }, ad);
      const t = await goi(HEAD, '/cases/report', { studentId: ad.sid, kyNang: [{ topic: 'listening', summary: tom, primaryCode: ma, title: 'Case tay' }] }), truoc = caDb();
      const r = await boS(id, [CAU_CHOT]), h = await hoanTac(r.kq?.dao), l = lech(truoc, caDb());
      assert(t.ma === 200 && r.ma === 200 && h.ma === 200 && !l.length, `Case tay: ${t.ma} ${t.loi} · ${r.ma} ${r.loi} · ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 1500)}`);
    });
    await checkAsync('D35-22 · việc MT1 vừa bị MT2 đóng có người bình luận → Hoàn tác vẫn mở lại việc MT1, rút việc MT2, bình luận còn', async () => {
      const ad: any = {}, id1 = luot({ ...BA, speaking: 5 }, ad), id2 = luot2(id1, ad.sid, BA);
      const mo = (id: number) => one("SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'", id).n as number;
      const co = mo(id1), gm = one("SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'gvcn_meeting'", id1).id as number;
      const r = await boS(id2, [CAU_CHOT]), b = await goi(HEAD, `/binh-luan/phoi_hop/${gm}`, { noiDung: 'Đã gặp HV' }), h = await hoanTac(r.kq?.dao);
      assert(r.ma === 200 && b.ma === 200 && h.ma === 200 && mo(id1) === co && mo(id2) === 0 && !!one("SELECT 1 FROM viec_binh_luan WHERE loai = 'phoi_hop' AND ref_id = ?", gm), `${r.ma} ${b.ma} ${b.loi} ${h.ma} ${h.loi} · MT1 ${mo(id1)}/${co} · MT2 ${mo(id2)}`);
    });
    await checkAsync('D35-23 · việc SOS của lượt từng bị gỡ vì điểm đổi, việc chính chưa khép: xoá kỹ năng rồi Hoàn tác → bước về "đã bỏ", việc chính không tự khép; xoá lại thì việc chính còn mở', async () => {
      const x = await chot(), k = await goi(ID.adminMb, `/attempts/${x.id}/skills/speaking/skip`, { skipped: false });
      /* Dữ liệu có từ trước trigger tự khép (như một lượt trên bản chép thật): bước đã gỡ mà việc chính không có dòng nào; bước của GVCN đứng TRƯỚC bước Trao đổi với PH. */
      const ph = one("SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND kind = 'talk_family'", x.id).id, doi = conn.prepare('UPDATE sos_coordination_actions SET kind = ? WHERE id = ?');
      doi.run('talk_student', ph); doi.run('talk_family', x.gm.id); doi.run('gvcn_meeting', ph);
      conn.prepare('UPDATE viec_bao_ph SET phoi_hop_id = ? WHERE id = ?').run(x.gm.id, x.bp.id);
      conn.prepare("UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_sos_changed' WHERE attempt_id = ?").run(x.id);
      conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_sos_changed', bo_luc = '2026-12-10T13:45:40.725Z' WHERE phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)").run(x.id);
      const cha = () => one('SELECT xong_luc FROM viec_sos_cha WHERE attempt_id = ?', x.id);
      for (const dong of ['đã tự khép vì bước GVCN xong', 'không có dòng', 'có dòng chưa khép']) {
        conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(x.id); conn.prepare('DELETE FROM viec_sos_cha WHERE attempt_id = ?').run(x.id);
        if (dong === 'có dòng chưa khép') conn.prepare('INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?, ?)').run(x.id, SAU);
        const daKhep = dong.startsWith('đã');
        conn.prepare('UPDATE sos_coordination_actions SET status = ?, remove_reason_code = ? WHERE id = ?').run(daKhep ? 'done' : 'removed', daKhep ? null : 'system_sos_changed', ph);
        if (daKhep) assert(!!cha()?.xong_luc, 'dựng dữ liệu: việc chính phải tự khép');
        else { conn.prepare("DELETE FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ?").run(x.id); if (dong === 'không có dòng') conn.prepare('DELETE FROM viec_sos_cha WHERE attempt_id = ?').run(x.id); else conn.prepare('UPDATE viec_sos_cha SET xong_luc = NULL, ly_do = NULL WHERE attempt_id = ?').run(x.id); }
        const truoc = caDb(), r = await boS(x.id, [CAU_CHOT]), mo = x.mo(), h = await hoanTac(r.kq?.dao), l = lech(truoc, caDb());
        assert(k.ma === 200 && r.ma === 200 && mo > 0 && h.ma === 200 && !l.length, `${dong}: ${k.ma} ${r.ma} ${r.loi} · việc mở ${mo} · ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 1500)}`);
      }
      const r = await boS(x.id, [CAU_CHOT]);
      assert(r.ma === 200 && x.mo() > 0 && !cha()?.xong_luc, 'xoá lại: việc chính phải còn mở');
    });
    /* PTA 26/12 ([XM] 9): "Khôi phục" kỹ năng ở hộp MT rồi Hoàn tác — trước đây 409 vì dòng `attempt_skill_skips` mất mà bản chụp ghi là "sửa". */
    const luuKn = (id: number, kn: Record<string, boolean>, xn: string[] = []) => goi(ID.adminMb, '/ke-hoach-test/dot', { attemptId: id, kyNang: Object.entries(kn).map(([skill, bo]) => ({ skill, bo })), hoanTac: true }, xn);
    const hoanTacNhieu = (dao: number[]) => goi(ID.adminMb, '/ke-hoach-test/hoan-tac', { dao });
    const KP: [string, () => number, string[]][] = [
      ['kỹ năng trống, lượt còn chờ điểm', () => luot({ listening: 7 }), []],
      ['kỹ năng trống cuối, máy đã chốt lượt', () => luot(BA), [CAU_CHOT]],
      ['kỹ năng đã có điểm', () => luot({ listening: 4, speaking: 5 }), [CAU_DIEM]],
    ];
    for (const [ten, dung, xn] of KP) await checkAsync(`D35-24 · Khôi phục ở hộp MT rồi Hoàn tác, ${ten}: xoá → lưu → khôi phục → lưu → hoàn tác 2 rồi 1 (hai lần bấm, hoặc một lần) → cả DB về y như trước từng lần lưu`, async () => {
      /* Xoá kỹ năng có điểm rồi Hoàn tác để lại bản điểm cất ĐÃ ĐÓNG (luật có sẵn, như D35-14). */
      const lechDau = (x: ReturnType<typeof caDb>) => (xn[0] === CAU_DIEM ? lechTruCat(x) : lech(x, caDb()));
      const id = dung(), a = caDb(), r1 = await luuKn(id, { speaking: true }, xn), b = caDb();
      assert(r1.ma === 200 && batBuoc(id, 'speaking') === 0, `xoá: ${r1.ma} ${r1.loi}`);
      const r2 = await luuKn(id, { speaking: false });
      assert(r2.ma === 200 && batBuoc(id, 'speaking') === 1 && !!r2.kq.dao, `khôi phục: ${r2.ma} ${r2.loi}`);
      const h2 = await hoanTac(r2.kq.dao), l2 = lech(b, caDb());
      assert(h2.ma === 200 && !l2.length, `hoàn tác khôi phục: ${h2.ma} ${h2.loi}\n      ${l2.join('\n      ').slice(0, 2500)}`);
      const h1 = await hoanTac(r1.kq.dao), l1 = lechDau(a);
      assert(h1.ma === 200 && !l1.length, `hoàn tác xoá: ${h1.ma} ${h1.loi}\n      ${l1.join('\n      ').slice(0, 2500)}`);
      const x1 = await luuKn(id, { speaking: true }, xn), x2 = await luuKn(id, { speaking: false }), h = await hoanTacNhieu([x1.kq.dao, x2.kq.dao]), l = lechDau(a);
      assert(x1.ma === 200 && x2.ma === 200 && h.ma === 200 && !l.length, `một lần: ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 2500)}`);
    });
    await checkAsync('D35-25 · Khôi phục S và xoá L trong cùng lần lưu rồi Hoàn tác → y như trước; HV khác vừa bị xoá kỹ năng (SQLite cấp lại đúng id cũ) không làm Hoàn tác bị chặn, dòng của HV đó còn nguyên', async () => {
      const id = luot({ reading: 6 }), r0 = await luuKn(id, { speaking: true }), a = caDb(), r = await luuKn(id, { speaking: false, listening: true }), h = await hoanTac(r.kq?.dao), l = lech(a, caDb());
      assert(r0.ma === 200 && r.ma === 200 && h.ma === 200 && !l.length, `cùng lần lưu: ${r.ma} ${r.loi} · ${h.ma} ${h.loi}\n      ${l.join('\n      ').slice(0, 2500)}`);
      const khac = luot({ reading: 6 }), dong = (x: number) => one('SELECT * FROM attempt_skill_skips WHERE attempt_id = ?', x), cu = dong(id);
      const r2 = await luuKn(id, { speaking: false }), r3 = await luuKn(khac, { speaking: true }), cuaKhac = dong(khac);
      assert(r2.ma === 200 && r3.ma === 200 && cuaKhac.id === cu.id, `dựng dữ liệu: id phải trùng (${cuaKhac?.id} / ${cu?.id})`);
      const h2 = await hoanTac(r2.kq.dao), ve = dong(id);
      assert(h2.ma === 200 && batBuoc(id, 'speaking') === 0 && ve?.skill === 'speaking' && ve.created_at === cu.created_at && JSON.stringify(dong(khac)) === JSON.stringify(cuaKhac), `id bị dùng lại: ${h2.ma} ${h2.loi}`);
    });
  } finally { await new Promise((r) => may.close(r)); }

  check('D35-7 · lớp thường: Admin bị chặn như Head, câu chặn như cũ', () => {
    const id = one(`SELECT a.id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id JOIN programmes pg ON pg.code = c.programme_code JOIN branches b ON b.id = c.branch_id
        WHERE b.code = 'MB' AND pg.scoring_mode = 'ratio' AND a.kind IN ('progress', 'final') AND a.status != 'cancelled' AND c.status = 'active' ORDER BY a.id LIMIT 1`)?.id as number;
    assert(id, 'thiếu bài lớp thường MB');
    const loi = (p: any) => { try { svc.setSkillSkip(p, id, 'reading', true, null); return null; } catch (e: any) { return `${e.status} ${e.message}`; } };
    assert(loi(adminMb) === loi(P.mbManager) && /^400 Lớp thường luôn phải đủ bốn môn/.test(loi(adminMb) ?? ''), `${loi(adminMb)} ≠ ${loi(P.mbManager)}`);
  });

  check('D35-8 · cờ nút = quyền ghi: lưới lịch, hồ sơ lượt sáng với Admin đúng chi nhánh, tắt ở chi nhánh khác; vai Admin không được cấp thêm quyền; nút mờ ghi "Chỉ Head, Admin"', () => {
    const id = luot({ listening: 7 });
    svc.setSkillSkip(adminMb, id, 'speaking', true, null);
    assert(kh.luoiFT(adminMb, LOP).huy === true && kh.luoiFT(adminMb, LOP).han === false, 'lưới: Xoá sáng, Dời hạn chấm vẫn tắt');
    const v = svc.attemptDetail(adminMb, id).viewer;
    assert(v.canSkipSkill === true && v.kyNangKhoiPhuc.join() === 'speaking', `hồ sơ lượt: ${JSON.stringify([v.canSkipSkill, v.kyNangKhoiPhuc])}`);
    const lopCp = classId('CP FT 110');
    assert(kh.luoiFT(adminCp, lopCp).huy === true, 'Admin CP ở lớp CP');
    assert(!ROLE_PERMISSIONS.office_admin.includes('attempt.skip_skill'), 'không cấp quyền mới cho vai');
    const q = { nhapDiem: true, quanLy: true, gvcn: false, laFt: true, dotHoanTat: false, huy: false, han: false };
    const viSao = (muc: string) => d.menuHopKyNang('khong-yeu-cau', q, false).find((m: any) => m.muc === muc).viSao;
    assert(viSao('bo-ky-nang') === 'Chỉ Head, Admin' && viSao('doi-han') === 'Chỉ Head', `${viSao('bo-ky-nang')} · ${viSao('doi-han')}`);
  });
}
