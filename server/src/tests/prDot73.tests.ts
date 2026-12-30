/**
 * PHÉP KIỂM ĐỢT 73 (N572, chủ SP 30/12): Trao đổi với PH mỗi lần một việc riêng, kể cả cùng HV, cùng loại. Dữ liệu vẫn một hàng `viec_bao_ph` mỗi việc như trước;
 * hết lượt gom lúc đọc, hết trigger lan người giữ. Mọi ca ghi chạy trong giao dịch cuộn lại.
 */
import fs from 'node:fs';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot73Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 73 · Trao đổi với PH: mỗi lần một việc riêng (N572)');
  const intake: any = await import('../classes/intake.ts'), viol: any = await import('../yThuc/violations.ts'), xu: any = await import('../yThuc/xuLy.ts');
  const gv: any = await import('../worklist/giaoViec.ts'), ht: any = await import('../worklist/hoanThanh.ts'), bp: any = await import('../yThuc/baoPhTvv.ts');
  const hv: any = await import('../students/viecHocVien.ts'), dx: any = await import('../phanTich/viecDaXong.ts'), tl: any = await import('../yThuc/traLai.ts');
  const { myWork } = await import('../worklist/mywork.ts') as any;
  const tb: any = await import('../platform/thongBao.ts');
  const mig: any = await import('../migrate/prN223.ts'), tk: any = await import('../platform/accounts.ts');
  const { gopDeHien, tenViecDu } = await import('../../../shared/domain/index.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { viecNhacCu } = await import('./nhacCu.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const doc = <T = any>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const bang = (co: unknown, can: unknown, ten: string) => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const gvcn = P.coreTeacher;
  const [TVV, TVV2] = all(`SELECT ur.user_id id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN branches b ON b.id = ur.branch_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND b.code = 'MB' ORDER BY ur.user_id`).map((r) => r.id as number);
  const tvv = loadPrincipal(TVV);
  let seq = 0;
  const em = () => {
    seq += 1;
    const ten = `D73 ${seq} ${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d73-${ten}` });
    const sid = one('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id);
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, sid);
    xoaNho();
    return sid;
  };
  const vp = (sid: number, ten: string) => doc(() => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1) }).violation.id as number);
  const xuLy = (sid: number, v: number) => { const mid = doc(() => xu.xacNhanXuLy(gvcn, sid, { violationIds: [v], performedOn: TODAY, performerName: null, note: 'Nhờ TVV báo PH' }).id as number); return { mid, id: one('SELECT id FROM viec_bao_ph WHERE measure_id = ?', mid).id as number }; };
  /** HV có hai lần xử lý, hai việc báo PH: hạn của việc sau muộn hơn một ngày. */
  const hai = (sid = em()) => {
    const [v1, v2] = [vp(sid, 'Thiếu bài a'), vp(sid, 'Thiếu bài b')];   // ghi hết vi phạm rồi mới xử lý (N384)
    const a = xuLy(sid, v1), b = xuLy(sid, v2);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(addDays(TODAY, 2), a.id);
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(addDays(TODAY, 3), b.id);
    xoaNho();
    return { sid, a: a.id, b: b.id, ma: a.mid, mb: b.mid };
  };
  const cong = (p: any, sid: number) => doc(() => (myWork(p, {}).items as any[]).filter((x) => x.studentId === sid && x.key.startsWith('bao-ph:'))).sort((x: any, y: any) => x.viecId - y.viecId);
  const tt = (id: number) => one('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t as string;
  const pt = (id: number) => one('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', id).p as number | null;
  const ghi = (id: number, noiDung: string) => doc(() => ht.suaKhoiChu(tvv, 'bao_ph', id, { khoi: 'ket_qua', noiDung, noiDungCu: null }));
  const xong = (id: number, o: object = {}) => doc(() => ht.hoanThanhViec(tvv, 'bao_ph', id, { xong: true, ...o }));
  const giao = (id: number, uid: number | null, cu: number | null = null) => doc(() => gv.doiPhuTrach(P.admin, 'bao_ph', id, { userId: uid, phuTrachCu: cu }));
  const tin = () => all(`SELECT user_id u, title, entity_id e FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%' ORDER BY id`);

  check('D73-1 · Hai lần xử lý của một HV: hai dòng ở Công việc và hồ sơ HV, mỗi dòng hạn riêng, đếm 2; khung mỗi việc chỉ có nội dung của mình', thu(() => {
    const truoc = doc(() => myWork(tvv, {}).summary.viec as number), x = hai();
    bang(cong(tvv, x.sid).map((d: any) => [d.key, d.due, d.loaiBaoPh, 'noiDung' in d, '_em' in d]),
      [[`bao-ph:${x.a}`, addDays(TODAY, 2), 'vi_pham', false, false], [`bao-ph:${x.b}`, addDays(TODAY, 3), 'vi_pham', false, false]], 'Công việc');
    assert(doc(() => myWork(tvv, {}).summary.viec) === truoc + 2, 'đếm hai việc');
    const hs = doc(() => hv.viecCuaHocVien(tvv, x.sid, { rows: [] }, { trangThaiEm: 'active', lopId: classId('MB FT 101'), chuongTrinh: null, yThuc: null, miniTest: null, dai: null }));
    bang([...hs.cuaBan, ...hs.nguoiKhac].filter((d: any) => d.key.startsWith('bao-ph:')).map((d: any) => d.viecId).sort((m: number, n: number) => m - n), [x.a, x.b], 'hồ sơ HV');
    const [va, vb] = [x.a, x.b].map((id) => doc(() => bp.xemViecBaoPh(tvv, id)));
    bang([va.boiCanh.viPham.map((v: any) => v.ten), vb.boiCanh.viPham.map((v: any) => v.ten), 'noiDung' in va], [['Thiếu bài a'], ['Thiếu bài b'], false], 'khung');
  }));

  check('D73-2 · Hoàn thành một việc: việc kia còn mở, giữ hạn, không mang Kết quả; Hoàn tác đúng một việc; Bỏ và Khôi phục đúng một việc', thu(() => {
    const x = hai();
    ghi(x.a, 'Đã báo PH bài a');
    xong(x.a, { cung: [x.b] });   // trang mở từ trước còn gửi `cung`: không kéo việc kia
    bang([tt(x.a), tt(x.b), cong(tvv, x.sid).map((d: any) => [d.viecId, d.due])], ['xong', 'mo', [[x.b, addDays(TODAY, 3)]]], 'xong một việc');
    assert(!doc(() => gv.xemGiaoViec(tvv, 'bao_ph', x.b)).ketQua?.noiDung, 'việc kia chưa có Kết quả');
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.a, { xong: false, nhanh: true }));
    bang([tt(x.a), tt(x.b), cong(tvv, x.sid).map((d: any) => d.due)], ['mo', 'mo', [addDays(TODAY, 2), addDays(TODAY, 3)]], 'Hoàn tác');
    doc(() => bp.boViecBaoPh(tvv, x.b, { lyDo: 'other', lyDoKhac: 'PH đã biết' }));
    bang([tt(x.a), tt(x.b)], ['mo', 'bo'], 'bỏ một việc');
    doc(() => bp.khoiPhucViecBaoPh(tvv, x.b));
    bang([tt(x.a), tt(x.b)], ['mo', 'mo'], 'khôi phục một việc');
  }));

  check('D73-3 · Đổi người phụ trách một việc: việc kia giữ người cũ; Hoàn thành rồi Hoàn tác vẫn đúng người của việc đó; việc mới sinh về người đang gọi PH của HV', thu(() => {
    const sid = em(), v = ['c1', 'c2'].map((x) => vp(sid, `Thiếu bài ${x}`)), a = xuLy(sid, v[0]).id, b = xuLy(sid, v[1]).id;
    giao(b, TVV2);
    bang([pt(a), pt(b)], [null, TVV2], 'chỉ việc được giao');
    bang([cong(tvv, sid).map((d: any) => d.viecId), cong(loadPrincipal(TVV2), sid).map((d: any) => d.viecId)], [[a], [b]], 'mỗi người một việc');
    ghi(b, 'Đã báo PH'); xong(b);
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', b, { xong: false, nhanh: true }));
    bang([pt(a), pt(b)], [null, TVV2], 'Hoàn tác giữ người của từng việc');
    giao(a, TVV2); giao(b, null, TVV2);
    bang([pt(a), pt(b)], [TVV2, null], 'trả một việc về theo luật');
    const moi = Number(conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, bao_lai_cua) SELECT student_id, nhan, han, 'mo', tao_luc, measure_id FROM viec_bao_ph WHERE id = ?`).run(b).lastInsertRowid);
    bang(pt(moi), TVV2, 'việc mới theo người của việc mở cũ nhất');
  }));

  check('D73-4 · Mỗi việc mới một tin "Việc mới"; bỏ việc nào thì tin việc đó ẩn; HV đổi chi nhánh đếm đủ số việc', thu(() => {
    const n0 = tin().length, x = hai();
    const m = tin().slice(n0);
    bang(m.map((d) => [d.u, d.e, d.title.startsWith('Việc mới · Trao đổi với PH · ')]), [[TVV, x.a, true], [TVV, x.b, true]], 'tin');
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE id = ?`).run(x.a);
    const maTin = new Map(all(`SELECT id, entity_id e FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%'`).map((d) => [d.id, d.e]));
    const hien = doc(() => (tb.thongBaoCua(TVV) as any[]).map((d) => maTin.get(d.id)).filter(Boolean));
    assert(hien.includes(x.b) && !hien.includes(x.a), `tin còn hiện: ${JSON.stringify(hien)}`);
  }));

  check('D73-5 · Lần ghi cũ báo chung nhiều nội dung: mở việc nào chỉ thấy việc đó, Kết quả cũ đọc được ở từng việc; Mở lại chỉ một việc; Đã hoàn thành đủ dòng', thu(() => {
    const x = hai(), luc = new Date().toISOString();
    for (const id of [x.a, x.b]) {
      conn.prepare(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_chu, ghi_boi, ghi_luc) VALUES (?, 'da_bao', ?, 'Báo chung hai nội dung', ?, ?)`).run(id, TODAY, TVV, luc);
      conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`).run(id);
    }
    for (const [id, ten] of [[x.a, 'Thiếu bài a'], [x.b, 'Thiếu bài b']] as const) {
      const v = doc(() => bp.xemViecBaoPh(tvv, id)), g = doc(() => gv.xemGiaoViec(tvv, 'bao_ph', id));
      bang(['noiDung' in v, v.boiCanh.viPham.map((y: any) => y.ten), v.lan.map((l: any) => l.ghiChu), g.ketQua?.noiDung], [false, [ten], ['Báo chung hai nội dung'], 'Báo chung hai nội dung'], `việc ${ten}`);
    }
    doc(() => ht.hoanThanhViec(tvv, 'bao_ph', x.b, { xong: false }));
    bang([tt(x.a), tt(x.b)], ['xong', 'mo'], 'Mở lại');
  }));

  check('D73-6 · Dòng "n HV": HV có hai việc ra hai dòng con, nhãn "2 HV · 3 việc"; chỉ một HV thì không gộp', thu(() => {
    const x = hai(), y = em(), z = xuLy(y, vp(y, 'Thiếu bài c')).id;
    conn.prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id IN (?, ?, ?)').run(addDays(TODAY, 3), x.a, x.b, z);
    const ds = [...cong(tvv, x.sid), ...cong(tvv, y)];
    const [d, ...du] = gopDeHien(ds, () => 'Trao đổi với PH', TODAY);
    bang([du.length, d.gopHien, d.actionLabel, d.con?.map((c: any) => c.key)], [0, true, '2 HV · 3 việc', [x.a, x.b, z].map((i) => `bao-ph:${i}`)], 'dòng nhóm');
    bang(d.con.map((c: any) => tenViecDu(c).nhat).filter((c: string) => /nội dung/.test(c ?? '')), [], 'dòng con không ghi "n nội dung"');
    bang(gopDeHien(cong(tvv, x.sid), () => 'Trao đổi với PH', TODAY).map((c: any) => c.key), [`bao-ph:${x.a}`, `bao-ph:${x.b}`], 'một HV hai việc: hai dòng');
  }));

  check('D73-7 · TVV trả lại một lần xử lý: việc của lần đó dừng, việc kia vẫn chạy hạn; nhắc nhở cũ mỗi vi phạm một việc, kể cả ở Đang theo dõi và Đã hoàn thành', thu(() => {
    const x = hai();
    doc(() => tl.traLai(tvv, { measureId: x.ma, lyDo: 'Ghi rõ ngày vi phạm' }));
    const choA = one('SELECT tra_lai_id t FROM viec_bao_ph WHERE id = ?', x.a).t, choB = one('SELECT tra_lai_id t FROM viec_bao_ph WHERE id = ?', x.b).t;
    assert(choA != null && choB == null, `dừng: ${choA} ${choB}`);
    const b = cong(tvv, x.sid).find((d: any) => d.viecId === x.b);
    bang([b?.due, !!b?.choGvSua], [addDays(TODAY, 3), false], 'việc kia');
    const s = em(), nn = viecNhacCu(s, ['n1', 'n2'].map((x) => vp(s, `Nhắc nhở ${x}`)), TODAY) as number[];
    bang(cong(tvv, s).map((d: any) => d.viecId), [...nn].sort((m, n) => m - n), 'nhắc nhở');
    for (const id of nn) doc(() => gv.themTheoDoi(P.admin, 'bao_ph', id, { userIds: [P.mbManager.userId] }));
    const td = () => { const r = doc(() => gv.viecTheoDoi(P.mbManager)); return (r.nhom as any[]).flatMap((g) => [...g.mo, ...g.vuaXong]).filter((d) => d.loai === 'bao_ph' && nn.includes(d.refId)).length; };
    assert(td() === 2, `Đang theo dõi: ${td()}`);
    for (const id of nn) { ghi(id, 'Đã báo PH'); xong(id); }
    assert(td() === 2, `Đang theo dõi, vừa xong: ${td()}`);
    const cn = one("SELECT id FROM branches WHERE code = 'MB'").id as number;
    const da = doc(() => dx.viecXongCn({ cns: [cn], khung: 'ft', tu: addDays(TODAY, -30), cuoi: addDays(TODAY, 30), homNay: TODAY }).get(cn) as any[]).filter((d) => nn.some((id) => d.key === `bao-ph:${id}`));
    assert(da.length === 2, `Đã hoàn thành: ${da.length}`);
  }));

  check('D73-8 · Migrate: bỏ trigger lan người giữ, không đổi hàng nào kể cả HV đang có hai người giữ; chạy lại không ghi gì; schema.sql khớp', thu(() => {
    const x = hai();
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(TVV2, x.b);
    conn.exec(`DROP TRIGGER IF EXISTS trg_bao_ph_em_doi_nguoi; CREATE TRIGGER trg_bao_ph_em_doi_nguoi AFTER UPDATE OF phu_trach_id ON viec_bao_ph WHEN 0 BEGIN SELECT 1; END; DROP TRIGGER trg_bao_ph_em_moi;`);
    const anh = () => JSON.stringify(all('SELECT * FROM viec_bao_ph ORDER BY id')), ds = () => all(`SELECT name FROM sqlite_master WHERE type = 'trigger' AND name LIKE 'trg_bao_ph_em_%' ORDER BY name`).map((r) => r.name);
    const truoc = anh(), n1: string[] = [], n2: string[] = [];
    mig.migratePrN223(conn, n1);
    bang([anh() === truoc, ds(), n1.length], [true, Object.keys(mig.TRIGGER_BAO_PH_EM).sort(), 1], 'lần một');
    mig.migratePrN223(conn, n2);
    bang([anh() === truoc, n2], [true, []], 'lần hai');
    const gon = (s: string) => s.replace(/\s+/g, ' ').trim(), sch = fs.readFileSync('server/src/schema.sql', 'utf8');
    bang((sch.match(/CREATE TRIGGER trg_bao_ph_em_\w+/g) ?? []).length, Object.keys(mig.TRIGGER_BAO_PH_EM).length, 'schema.sql');
    for (const [ten, sql] of Object.entries(mig.TRIGGER_BAO_PH_EM) as [string, string][]) assert(gon(sch).includes(gon(sql)), `schema.sql lệch ${ten}`);
  }));

  check('D73-10 · Nhiều việc của một HV sinh cùng lúc, HV chưa có TVV: cùng một Lead TVV giữ, mỗi việc một tin; bỏ việc đầu thì tin việc kia còn', thu(() => {
    const MB = one("SELECT id FROM branches WHERE code = 'MB'").id;
    const lead = [1, 2].map((i) => { const id = tk.createAccount(P.admin, { email: `d73.lead${i}${tk.EMAIL_SUFFIX}`, password: 'matkhau-dot73', fullName: `Lead D73 ${i}`, roles: [{ role: 'lead_consultant', branches: ['MB'] }] }).userId as number; return id; });
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE branch_id = ? AND user_id NOT IN (?, ?) AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(MB, ...lead);
    const nhac = (sid: number, ten: string) => doc(() => viol.recordViolation(P.subjectTeacher, { studentId: sid, category: 'homework', ten, occurredOn: addDays(TODAY, -1), chiNhac: true }).violation.id as number);
    const s1 = em(), s2 = em();
    conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE id IN (?, ?)').run(s1, s2);
    const [a, b] = viecNhacCu(s1, [nhac(s1, 'Nhắc a'), nhac(s1, 'Nhắc b')], TODAY);
    const luat = (id: number) => one('SELECT nguoi_luat u FROM viec_bao_ph WHERE id = ?', id).u as number | null;
    assert(lead.includes(luat(a)!) && luat(b) === luat(a), `hai việc hai người giữ: ${luat(a)}, ${luat(b)}`);
    const giu = luat(a)!, tinCua = (id: number) => tin().filter((x) => x.e === id && x.u === giu).length;
    bang([tinCua(a), tinCua(b)], [1, 1], 'mỗi việc một tin');
    const maTin = new Map(all("SELECT id, entity_id e FROM notifications WHERE dedup_key LIKE 'bao-ph-moi:%'").map((d) => [d.id, d.e]));
    const chuong = () => doc(() => tb.thongBaoCua(giu) as any[]).map((x) => maTin.get(x.id)).filter((e) => e === a || e === b).sort((x, y) => x - y);
    bang(chuong(), [a, b], 'chuông');
    conn.prepare("UPDATE viec_bao_ph SET trang_thai = 'bo' WHERE id = ?").run(a);
    bang(chuong(), [b], 'bỏ việc đầu');
    /* Lô nhiều HV: HV một việc vẫn chung một tin; HV có việc thứ hai thì việc đó tin riêng. */
    const s3 = em(), s4 = em(), vps = [[s3, nhac(s3, 'Lô a')], [s4, nhac(s4, 'Lô b')], [s3, nhac(s3, 'Lô c')]] as const, n0 = tin().length;
    const lo = vps.map(([sid, v]) => Number(conn.prepare(`INSERT INTO viec_bao_ph (nhac_nho_id, student_id, nhan, han, trang_thai, tao_luc) VALUES (?, ?, 'Nhắc nhở', ?, 'mo', ?)`).run(v, sid, addDays(TODAY, 3), new Date().toISOString()).lastInsertRowid));
    doc(() => bp.chotLeadBaoPh(lo));
    bang(tin().slice(n0).map((x) => x.e), [lo[0], lo[2]], 'lô: một tin 2 HV + một tin cho việc thứ hai');
  }));

  check('D73-9 · Web: khung một nội dung, không thẻ, không ô tích; không gửi nhiều việc một lần', () => {
    const f = (p: string) => fs.readFileSync(`web/src/modules/congViec/${p}`, 'utf8');
    for (const p of ['PanelBaoPhTvv.tsx', 'PanelBaoPhNhieu.tsx', 'KhoiEmBaoPh.tsx']) assert(!/KhoiNoiDung|tichNoiDung|chiaTich|motNoiDung|ketQuaTu|cung:/.test(f(p)), p);
  });
  /* ---- N573: việc con giao tay mang Mô tả + tệp của việc chính, dòng gập sẵn. */
  const mg: any = await import('../worklist/mgmttasks.ts'), att: any = await import('../platform/attachments.ts'), th: any = await import('../yThuc/tinhHinh.ts');
  const mc: any = await import('../worklist/moTaChinh.ts');
  const { soCauSql } = await import('../platform/nguCanhRequest.ts') as any;
  const thuA = (fn: () => Promise<void>) => async () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); await fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const tep = (loai: string, id: number, ten: string, khoi: string | null, boi = P.admin.userId) => Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at, khoi) VALUES (?, ?, 'link', ?, ?, ?, ?, ?)`)
    .run(loai, id, `https://example.com/${ten}`, ten, boi, new Date().toISOString(), khoi).lastInsertRowid);
  const viecTay = (o: object, ai = P.admin) => doc(() => mg.createMgmtTask(ai, { title: 'Việc D73', due: TODAY, assigneeUserId: TVV, ...o }).id as number);
  const mtc = (p: any, id: number) => { const m = doc(() => mg.mgmtTaskDetail(p, id)).moTaChinh; return m && [m.chu, m.tep.map((x: any) => x.displayName)]; };
  const mo = async (p: any, id: number): Promise<number> => { xoaNho(); try { await att.openAttachment(p, id); return 200; } catch (e: any) { return e?.status ?? 500; } finally { xoaNho(); } };
  const goMoTa = (ai: any, loai: string, id: number, noiDung: string) => doc(() => ht.suaKhoiChu(ai, loai, id, { khoi: 'mo_ta', noiDung, noiDungCu: null }));
  let soNgoai = 0;
  const ngoai = () => {
    soNgoai += 1;
    const cn = one(`SELECT code FROM branches WHERE code != 'MB' ORDER BY id`).code as string;
    const id = tk.createAccount(P.admin, { email: `d73n.${soNgoai}${tk.EMAIL_SUFFIX}`, password: 'matkhau-dot73', fullName: `Thử D73 ${soNgoai}`, roles: [{ role: 'consultant', branches: [cn] }] }).userId as number;
    xoaNho();
    return loadPrincipal(id);
  };

  check('D73-11 · Việc chính giao tay (N573): việc con có đúng chữ người giao gõ + tệp ở Mô tả, không tệp Kết quả của người làm; không chữ không tệp, hoặc chữ máy điền → không có; việc cháu lấy việc ngay trên nó', thu(() => {
    const cha = viecTay({ note: 'Chuẩn bị họp PH, xem tệp' }), con = viecTay({ parentTaskId: cha, assigneeUserId: TVV2 });
    bang(mtc(loadPrincipal(TVV2), con), ['Chuẩn bị họp PH, xem tệp', []], 'chỉ có chữ');
    tep('task', cha, 'anh-mo-ta', 'mo_ta'); tep('task', cha, 'giao-kem', null); tep('task', cha, 'nguoi-lam', null, TVV); tep('task', cha, 'anh-kq', 'ket_qua');
    bang(mtc(loadPrincipal(TVV2), con), ['Chuẩn bị họp PH, xem tệp', ['anh-mo-ta', 'giao-kem']], 'chữ + tệp');
    bang(mtc(P.admin, cha), null, 'việc chính không có dòng');
    const chau = viecTay({ note: 'Gọi trước 17h' });
    conn.prepare('UPDATE tasks SET parent_task_id = ? WHERE id = ?').run(con, chau);
    bang(mtc(P.admin, chau), null, 'việc ngay trên nó không có chữ');
    conn.prepare("UPDATE tasks SET note = 'Chữ của việc con' WHERE id = ?").run(con);
    bang(mtc(P.admin, chau), ['Chữ của việc con', []], 'việc cháu');
    const rong = viecTay({}), conRong = viecTay({ parentTaskId: rong });
    bang(mtc(P.admin, conRong), null, 'không chữ, không tệp');
    conn.prepare("UPDATE tasks SET source_type = 'tuyen', note = '**HV** · câu máy' WHERE id = ?").run(rong);
    bang(mtc(P.admin, conRong), null, 'việc chính máy sinh: câu máy không tính');
    conn.prepare("UPDATE tasks SET source_type = 'tuyen' WHERE id = ?").run(con);
    bang(mtc(P.admin, con), null, 'việc con máy sinh không đổi');
  }));

  check('D73-12 · Mọi loại việc chính (N573): chữ người gõ, câu lập sẵn không tính; chữ + tệp không quá một câu SQL', thu(() => {
    const { sid, a, ma } = hai(), s2 = em(), s3 = em();
    const con = (chaLoai: string, chaId: number) => viecTay({ chaLoai, chaId });
    const xlMo = (vp(s2, 'Thiếu bài c'), con('xu_ly', s2)), ph = con('bao_ph', a);
    bang([mtc(P.admin, xlMo), mtc(P.admin, ph)], [null, null], 'câu lập sẵn');
    goMoTa(gvcn, 'xu_ly', s2, 'Hẹn HV thứ Hai'); goMoTa(P.admin, 'bao_ph', a, 'Gọi buổi tối'); tep('gv_bao_ph', a, 'anh-ph', 'mo_ta'); tep('gv_bao_ph', a, 'kq-ph', 'ket_qua');
    bang([mtc(P.admin, xlMo), mtc(P.admin, ph)], [['Hẹn HV thứ Hai', []], ['Gọi buổi tối', ['anh-ph']]], 'chữ người gõ');
    bang(mtc(P.admin, con('xu_ly', sid)), ['Nhờ TVV báo PH', []], 'Xử lý vi phạm đã xong: chữ của lần xử lý');
    const v3 = vp(s3, 'Thiếu bài d'), m3 = doc(() => xu.xacNhanXuLy(gvcn, s3, { violationIds: [v3], performedOn: TODAY, performerName: null, moTaTuyChon: true }).id as number);
    bang(mtc(P.admin, con('xu_ly', s3)), null, `câu máy tự ghi ở lần xử lý (${one('SELECT note n FROM discipline_measures WHERE id = ?', m3).n})`);
    const [t1] = doc(() => th.guiTinhHinh(tvv, { chieu: 'tvv_gvcn', studentIds: [sid], noiDung: 'HV học thế nào' })).ids;
    bang(mtc(P.admin, con('tinh_hinh', t1)), ['HV học thế nào', []], 'tình hình');
    const at = one(`SELECT attempt_id a FROM sos_coordination_actions WHERE attempt_id IS NOT NULL AND status = 'pending' AND attempt_id NOT IN (SELECT ref_id FROM viec_mo_ta WHERE loai = 'sos') ORDER BY id LIMIT 1`).a as number, sos = con('sos', at);
    bang(mtc(P.admin, sos), null, 'SOS: câu lập sẵn');
    tep('gv_sos', at, 'anh-sos', 'mo_ta');
    bang(mtc(P.admin, sos), [null, ['anh-sos']], 'SOS: chỉ có tệp');
    const kh = Number(conn.prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES ('ky_vong', 'd73', ?)`).run(TODAY).lastInsertRowid), nhac = viecTay({});
    conn.prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('k:ky_vong', ?, 'Chữ dòng nhắc', ?, ?)`).run(kh, P.admin.userId, TODAY);
    conn.prepare(`UPDATE tasks SET cha_loai = 'khoa', cha_id = ? WHERE id = ?`).run(kh, nhac);
    bang(mtc(tvv, nhac), ['Chữ dòng nhắc', []], 'dòng nhắc');
    for (const [loai, id, dangMo] of [['van_hanh', nhac, true], ['xu_ly', sid, false], ['xu_ly', s2, true], ['da_thuc_hien', ma, true], ['sos', at, true], ['khoa', kh, true], ['bao_ph', a, true]] as const) {
      const truoc = soCauSql(); mc.moTaChinhCua(loai, id, dangMo);
      bang(soCauSql() - truoc, 1, `số câu ${loai}`);
    }
  }));

  await checkAsync('D73-13 · Người giữ việc con ngoài phạm vi HV (N573): đọc chữ, mở đúng tệp Mô tả của việc chính đó; không tệp Kết quả, không việc khác; thôi giữ, chỉ theo dõi, người ngoài → không', thuA(async () => {
    const { a, b } = hai(), n = ngoai(), x = ngoai();
    goMoTa(P.admin, 'bao_ph', a, 'Gọi buổi tối'); goMoTa(P.admin, 'bao_ph', b, 'Việc kia');
    const t = tep('gv_bao_ph', a, 'anh', 'mo_ta'), kq = tep('gv_bao_ph', a, 'kq', 'ket_qua'), kia = tep('gv_bao_ph', b, 'kia', 'mo_ta');
    const id = viecTay({ chaLoai: 'bao_ph', chaId: a, assigneeUserId: n.userId, theoDoiIds: [x.userId] });
    bang([mtc(n, id), await mo(n, t), await mo(n, kq), await mo(n, kia)], [['Gọi buổi tối', ['anh']], 200, 403, 403], 'người giữ');
    bang([mtc(x, id), await mo(x, t)], [null, 403], 'người ngoài phạm vi chỉ theo dõi việc con');
    conn.prepare('UPDATE tasks SET assignee_user_id = ? WHERE id = ?').run(TVV, id);
    bang([await mo(n, t), mtc(tvv, id), await mo(tvv, t)], [403, ['Gọi buổi tối', ['anh']], 200], 'thôi giữ');
    const at = one(`SELECT attempt_id a FROM sos_coordination_actions WHERE attempt_id IS NOT NULL AND status = 'pending' ORDER BY id LIMIT 1`).a as number, ts = tep('gv_sos', at, 'anh-sos', 'mo_ta');
    bang(await mo(n, ts), 404, 'SOS: chưa giữ việc con');
    const s = viecTay({ chaLoai: 'sos', chaId: at, assigneeUserId: n.userId, theoDoiIds: [x.userId] });
    bang([mtc(n, s)?.[1], await mo(n, ts), mtc(x, s), await mo(x, ts)], [['anh-sos'], 200, null, 404], 'SOS');
    const cha = viecTay({ note: 'Chữ việc chính' }), con = viecTay({ parentTaskId: cha, assigneeUserId: n.userId, theoDoiIds: [x.userId] }), tt = tep('task', cha, 'giao', 'mo_ta');
    bang([mtc(n, con), await mo(n, tt), mtc(x, con), await mo(x, tt)], [['Chữ việc chính', ['giao']], 200, null, 403], 'việc chính giao tay');
  }));

  check('D73-14 · Web (N573): dòng gập sẵn, dùng thanh gập Case & phương án, đứng trước Mô tả việc con', () => {
    const f = fs.readFileSync('web/src/modules/congViec/KhoiGiaoViec.tsx', 'utf8');
    assert(/function MoTaChinhGap[\s\S]{0,120}useState\(false\)[\s\S]{0,400}className="cpa-dau" aria-expanded=\{mo\}/.test(f) && /moTaChinh=\{coChu && g\.moTaChinh \? <MoTaChinhGap key=\{g\.id\}/.test(f), 'dòng gập');
  });
}
