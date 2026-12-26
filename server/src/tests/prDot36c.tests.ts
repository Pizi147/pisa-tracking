/**
 * Đợt 36c (viec-sot C2 · B1 · A5): việc báo PH của HV chưa có TVV thì Head chỉ gán TVV; bỏ chữ thừa ở tuyến và đầu trang Công việc.
 * Tệp chạy trên DB riêng: phần HTTP ghi thật, phần còn lại trong giao dịch cuộn lại.
 */
import { readFileSync } from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot36cTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t as any;
  const { xoaNho, soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const students: any = await import('../students/students.ts');
  const bp: any = await import('../yThuc/baoPhTvv.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  const { viecCuaHocVien } = await import('../students/viecHocVien.ts');
  const cases: any = await import('../cases/cases.ts');
  const { createApp } = await import('../app.ts');
  console.log('\nĐỢT 36c — Head gán TVV, bỏ chữ thừa');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const them = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const ma = (fn: () => unknown): number | null => { try { fn(); return null; } catch (e: any) { return e?.status ?? -1; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const cn = (code: string) => one('SELECT id FROM branches WHERE code = ?', code).id as number;
  const MB = cn('MB'), QL = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  let so = 0;
  const nguoi = (role: string, cns = ['MB']) => accounts.createAccount(P.admin, { email: `d36c.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d36c', fullName: `Thử D36C ${so}`, roles: [{ role, branches: cns }] }).userId as number;
  /* Chi nhánh không có Lead TVV → Head giữ việc của HV chưa có TVV. */
  conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'lead_consultant')`).run(MB);
  xoaNho();
  const lop = () => { const start = addDays(T2, -70); return intake.createClass(P.admin, { code: `MB D36C-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number; };
  const TVV = nguoi('consultant'), GVCN = nguoi('teacher'), LOP = lop(), LOP_MOI = lop();
  them(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-01-01','active',?)`, GVCN, LOP, NOW);
  const em = (tvv: number | null = null) => {
    const bd = addDays(T2, -70);
    const sid = them(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at, consultant_user_id) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D36C-${++so}`, `Học viên D36C ${so}`, `hoc vien d36c ${so}`, MB, NOW, tvv);
    them(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, LOP, bd, NOW);
    const cy = them(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, week.ensurePeriod(bd).id, bd, NOW);
    const mt = them(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`, cy, sid, LOP, week.ensurePeriod(addDays(T2, -28)).id, NOW);
    return { sid, mt };
  };
  const viec = (sid: number, nhan: string, han: string, o: Record<string, unknown>) => {
    const cot = { student_id: sid, nhan, han, trang_thai: 'mo', tao_luc: NOW, ...o };
    return them(`INSERT INTO viec_bao_ph (${Object.keys(cot).join(', ')}) VALUES (${Object.keys(cot).map(() => '?').join(', ')})`, ...Object.values(cot));
  };
  const viPham = (sid: number, o: Record<string, unknown> = {}) => viec(sid, 'Report 1', addDays(TODAY, 3), {
    measure_id: them(`INSERT INTO discipline_measures (student_id, class_id, kind, status, performed_on, created_at, created_by) VALUES (?,?, 'report_1', 'done', ?, ?, ?)`, sid, LOP, TODAY, NOW, GVCN), ...o });
  const hanhDong = (e: { sid: number; mt: number }, kind: string, status = 'pending') => them(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, performed_on, created_at) VALUES (?,?,?,1,?,?,?)`, e.mt, e.sid, kind, status, status === 'done' ? TODAY : null, NOW);
  const chuyenLop = (sid: number, o: Record<string, unknown> = {}) => viec(sid, 'Chuyển lớp', addDays(TODAY, 5), {
    lenh_chuyen_id: them(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, trang_thai, tao_luc) VALUES (?,?,?, 'chuyen_lop', 'giua-khoa', ?, ?, ?, 'cho', ?)`,
      sid, LOP, LOP_MOI, addDays(T2, 7), QL.userId, TODAY, NOW), ...o });
  /** Dòng báo PH của HV ở Công việc › Của tôi. */
  const dong = (u: number, sid: number) => { xoaNho(); return ((myWork(loadPrincipal(u), {}) as any).items as any[]).filter((i) => i.mine && i.studentId === sid && i.key.startsWith('bao-ph:')).sort((a, b) => a.viecId - b.viecId); };
  const xem = (u: number, id: number) => { xoaNho(); return bp.xemViecBaoPh(loadPrincipal(u), id); };
  const gan = (u: number, sid: number, tvv: number | null) => { xoaNho(); return students.updateStudent(loadPrincipal(u), sid, { consultantUserId: tvv }); };
  const HEAD = headCua(MB)!;

  /* ---------------------------------------------------------------- Việc 6 · Head gán TVV */
  check('D36C-1 · HV không TVV có 3 việc báo PH: Head thấy cả ba tên "Gán TVV"; gán một lần → cả ba sang TVV, Head hết dòng, hạn y nguyên, một tin; Hoàn tác → về lại Head', thu(() => {
    const e = em();
    const ids = [viPham(e.sid), viec(e.sid, 'Kết quả MT1', addDays(TODAY, 4), { phoi_hop_id: hanhDong(e, 'talk_family') }), chuyenLop(e.sid)];
    const han = (ds: any[]) => ds.map((x) => `${x.viecId}:${x.due}`).join(' ');
    const truoc = dong(HEAD, e.sid);
    assert(truoc.length === 3 && truoc.every((x) => x.ten === 'Gán TVV' && x.khongTvv === 'chua_co'), `Head: ${JSON.stringify(truoc.map((x) => [x.key, x.ten, x.khongTvv]))}`);
    const v = xem(HEAD, ids[0]);
    assert(v.ganTvv?.headGiu === true && v.ganTvv.lyDo === 'chua_co' && v.ganTvv.ds.some((x: any) => x.id === TVV), `panel: ${JSON.stringify(v.ganTvv)}`);
    const tin = () => one('SELECT COUNT(*) n FROM notifications WHERE user_id = ?', TVV).n as number, tin0 = tin();
    gan(HEAD, e.sid, TVV);
    const sau = dong(TVV, e.sid);
    assert(!dong(HEAD, e.sid).length && sau.length === 3 && han(sau) === han(truoc), `sang TVV: ${han(sau)} ≠ ${han(truoc)}`);
    assert(sau.every((x) => x.ten !== 'Gán TVV' && !x.khongTvv) && tin() === tin0 + 1 && xem(TVV, ids[0]).ganTvv === null, 'TVV: tên việc như cũ, đúng một tin, panel không còn ô gán');
    gan(HEAD, e.sid, null);
    const ve = dong(HEAD, e.sid);
    assert(!dong(TVV, e.sid).length && ve.length === 3 && han(ve) === han(truoc) && ve.every((x) => x.ten === 'Gán TVV'), `Hoàn tác: ${han(ve)}`);
  }));

  check('D36C-2 · một việc nhiều nội dung (hai vi phạm) của HV không TVV: dòng gộp vẫn tên "Gán TVV"; hồ sơ HV nút "Gán TVV"', thu(() => {
    const e = em(); viPham(e.sid); viPham(e.sid);
    const ds = dong(HEAD, e.sid);
    assert(ds.length === 1 && ds[0].noiDung?.so === 2 && ds[0].ten === 'Gán TVV', JSON.stringify(ds.map((x) => [x.ten, x.noiDung])));
    const p = loadPrincipal(HEAD);
    const kq = viecCuaHocVien(p, e.sid, cases.skillSupportBoard(p, e.sid), { trangThaiEm: 'active', lopId: LOP, chuongTrinh: null, yThuc: null, miniTest: null, dai: null } as any);
    assert(kq.cuaBan.find((x: any) => x.key === ds[0].key)?.nut === 'Gán TVV', `hồ sơ: ${JSON.stringify(kq.cuaBan.map((x: any) => [x.key, x.nut]))}`);
  }));

  check('D36C-3 · chi nhánh có Lead TVV đang giữ: dòng của Lead TVV tên cũ, ghi được, vẫn có ô gán (headGiu = false)', thu(() => {
    const LEAD = nguoi('lead_consultant'), e = em(), id = viPham(e.sid, { nguoi_luat: LEAD });
    const ds = dong(LEAD, e.sid), v = xem(LEAD, id);
    assert(ds.length === 1 && ds[0].ten !== 'Gán TVV' && !dong(HEAD, e.sid).length, JSON.stringify(ds.map((x) => x.ten)));
    assert(v.coTheGhi && v.ganTvv?.headGiu === false && v.ganTvv.ds.some((x: any) => x.id === TVV), JSON.stringify([v.coTheGhi, v.ganTvv]));
  }));

  check('D36C-4 · TVV của HV đã nghỉ: lý do "da_nghi", Head giữ', thu(() => {
    const cu = nguoi('consultant'), e = em(cu), id = viPham(e.sid);
    conn.prepare(`UPDATE users SET status = 'deleted' WHERE id = ?`).run(cu);
    const v = xem(HEAD, id), ds = dong(HEAD, e.sid);
    assert(v.ganTvv?.lyDo === 'da_nghi' && v.ganTvv.headGiu && !v.ganTvv.ds.some((x: any) => x.id === cu), JSON.stringify(v.ganTvv));
    assert(ds.length === 1 && ds[0].ten === 'Gán TVV' && ds[0].khongTvv === 'da_nghi', JSON.stringify(ds.map((x) => [x.ten, x.khongTvv])));
  }));

  check('D36C-5 · việc đã giao tay cho A (kể cả chính Head): không ô gán, tên cũ, người đó báo PH bình thường', thu(() => {
    const A = nguoi('teacher');
    for (const u of [A, HEAD]) {
      const e = em(), id = viPham(e.sid, { phu_trach_id: u, giao_boi: HEAD, giao_luc: NOW }), v = xem(u, id), ds = dong(u, e.sid);
      assert(v.ganTvv === null && v.coTheGhi && ds.length === 1 && ds[0].ten !== 'Gán TVV', JSON.stringify([u === HEAD ? 'Head' : 'A', v.ganTvv, v.coTheGhi, ds.map((x) => x.ten)]));
      bp.ghiKetQuaBaoPh(loadPrincipal(u), { viecIds: [id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã gọi mẹ HV' });
      assert(one('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'người được giao không báo được');
    }
  }));

  check('D36C-6 · GVCN chỉ xem, HV có TVV, việc đã xong → không ô gán', thu(() => {
    const e = em(), id = viPham(e.sid), co = em(TVV), idCo = viPham(co.sid);
    assert(xem(GVCN, id).ganTvv === null && !xem(GVCN, id).coTheGhi, 'GVCN có ô gán');
    assert(xem(TVV, id).ganTvv?.headGiu === false && xem(TVV, id).coTheGhi, 'TVV cùng chi nhánh làm thay: phải vẫn ghi Kết quả như trước');
    assert(xem(HEAD, idCo).ganTvv === null, 'HV có TVV vẫn có ô gán');
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ?`).run(id);
    assert(xem(HEAD, id).ganTvv === null, 'việc đã xong vẫn có ô gán');
  }));

  check('D36C-14 · chi nhánh chưa có TVV nào để gán → Head vẫn ghi được Kết quả ở panel (không kẹt việc)', thu(() => {
    const e = em(), id = viPham(e.sid);
    assert(xem(HEAD, id).ganTvv?.headGiu === true, 'có TVV để gán mà vẫn mời báo PH');
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE branch_id = ? AND role_id = (SELECT id FROM roles WHERE key = 'consultant')`).run(MB);
    const g = xem(HEAD, id).ganTvv;
    assert(g?.ds.length === 0 && g.headGiu === false, JSON.stringify(g));
  }));

  check('D36C-7 · quyền không đổi: Head gọi thẳng đường ghi kết quả vẫn được; gán TVV chi nhánh khác vẫn 400', thu(() => {
    const e = em(), id = viPham(e.sid), KHAC = nguoi('consultant', ['CP']);
    assert(ma(() => gan(HEAD, e.sid, KHAC)) === 400 && one('SELECT consultant_user_id c FROM students WHERE id = ?', e.sid).c === null, 'gán TVV chi nhánh khác');
    bp.ghiKetQuaBaoPh(loadPrincipal(HEAD), { viecIds: [id], ketQua: 'da_bao', ngay: TODAY, ghiChu: 'Đã gọi mẹ HV' });
    assert(one('SELECT trang_thai FROM viec_bao_ph WHERE id = ?', id).trang_thai === 'xong', 'Head không ghi được');
  }));

  check('D36C-8 · bảng Phối hợp: ganTvv đúng lúc Head giữ; có TVV / giao tay / Lead TVV giữ / đã xong → false', thu(() => {
    const LEAD = nguoi('lead_consultant');
    const doc = (tvv: number | null, o: Record<string, unknown> = {}) => {
      const e = em(tvv), hd = hanhDong(e, 'cx_meeting_family', 'done');
      viec(e.sid, 'Meeting CX', addDays(TODAY, 4), { phoi_hop_id: hd, ...o });
      xoaNho();
      return ph.tvvCuaHanhDong(loadPrincipal(HEAD), [hd]).get(hd).ganTvv;
    };
    assert(doc(null) === true, 'Head giữ');
    assert([doc(TVV), doc(null, { phu_trach_id: GVCN }), doc(null, { nguoi_luat: LEAD }), doc(null, { trang_thai: 'xong' })].every((x) => x === false), 'chỗ khác phải false');
  }));

  check('D36C-9 · tốc độ: panel một việc +1 câu (danh sách TVV) chỉ khi HV không có TVV', thu(() => {
    const e = em(), id = viPham(e.sid), p = loadPrincipal(HEAD);
    const dem = () => chayTrongRequest('GET', () => { const a = soCauSql(); bp.xemViecBaoPh(p, id); return soCauSql() - a; }) as number;
    const khong = dem();
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id = ?').run(TVV, e.sid);
    const co = dem();
    console.log(`      (đo: GET /y-thuc/bao-ph/:id — HV có TVV ${co} câu · không TVV ${khong} câu)`);
    assert(khong - co <= 1, `không TVV ${khong} câu, có TVV ${co} câu`);
  }));

  await checkAsync('D36C-10 · lô Chuyển lớp 3 HV, một HV không TVV: HV đó coThe = false, ganTvv = lý do; hai HV kia như cũ; gán xong thì cả lô như nhau', async () => {
    const ds = [em(TVV), em(), em(TVV)], ids = ds.map((e) => chuyenLop(e.sid));
    xoaNho();
    const may = createApp().listen(0);
    try {
      const goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
      const vao = async (userId: number) => (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId }) })).headers.get('set-cookie')?.split(';')[0] ?? '';
      const cookie = await vao(HEAD);
      let cau = 0;   // số câu SQL của lần đọc lô gần nhất (máy chủ thử chạy cùng tiến trình)
      const lo = async (ck = cookie) => { xoaNho(); const c0 = soCauSql(); const r = await fetch(`${goc}/y-thuc/bao-ph-lo?ids=${ids.join()}`, { headers: { cookie: ck } }); const j = (await r.json()) as Record<string, any>; cau = soCauSql() - c0; return j; };
      const doc = (x: Record<string, any>) => ids.map((id) => `${x[id]?.coThe}/${x[id]?.ganTvv ?? '-'}`).join(' ');
      await lo();   // lần đọc đầu của máy chủ vừa bật tốn thêm câu khởi động
      const a = doc(await lo());
      assert(a === 'true/- false/chua_co true/-', a);
      const cauKhong = cau;
      const gv = doc(await lo(await vao(GVCN)));
      assert(gv === 'false/- false/- false/-', `GVCN chỉ xem: ${gv}`);
      const tv = doc(await lo(await vao(TVV)));
      assert(tv === 'true/- true/- true/-', `TVV cùng chi nhánh làm thay: ${tv}`);
      const r = await fetch(`${goc}/students/${ds[1].sid}`, { method: 'PATCH', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify({ consultantUserId: TVV }) });
      const b = doc(await lo());
      assert(r.status === 200 && b === 'true/- true/- true/-', `${r.status} ${b}`);
      console.log(`      (đo: GET /y-thuc/bao-ph-lo 3 HV — một HV không TVV ${cauKhong} câu · đủ TVV ${cau} câu)`);
      assert(cauKhong - cau <= 1, `lô có HV không TVV: ${cauKhong} câu, đủ TVV ${cau} câu`);   // +1 có từ trước 36c (đường không TVV)
    } finally { may.close(); xoaNho(); }
  });

  const web = (f: string) => readFileSync(`web/src/modules/${f}`, 'utf8');
  check('D36C-11 · web: panel, lô, bảng Phối hợp gán TVV tại chỗ — không link sang hồ sơ HV, không câu "GVCN báo", ô tự lưu bằng đường sửa HV sẵn có', () => {
    const panel = web('congViec/PanelBaoPhTvv.tsx'), bang = web('yThuc/BangPhoiHop.tsx'), o = web('congViec/OGanTvv.tsx');
    assert(!panel.includes('Gán TVV cho HV ›') && panel.includes('<OGanTvv'), 'panel còn link hoặc chưa có ô gán');
    assert(/const g = headGiu \? \{ \.\.\.gv\.g, hoanThanh: null \}/.test(panel), 'panel Head chưa bỏ Kết quả / Hoàn thành');
    assert(!bang.includes('GVCN báo') && bang.includes('<GanTaiDong'), 'bảng Phối hợp còn câu cũ hoặc chưa gán tại dòng');
    assert(o.includes('api.patch(`/students/${studentId}`, { consultantUserId:') && o.includes('hoanTac:'), 'ô gán không đi đường sửa HV / không Hoàn tác');
  });

  check('D36C-12 · B1: dòng tóm tuyến không ghi "Đang ở … · tên người", giữ "Xong {ngày}"', () => {
    const s = web('yThuc/DongTuyenHs.tsx'), ham = s.slice(s.indexOf('export function chuTomTuyen('), s.indexOf('/** Hạn của bước đang ở'));
    assert(ham.includes("t('Xong')") && ham.includes('ngayNgan(tom.ketThucLuc)'), 'mất "Xong {ngày}"');
    assert(!s.includes("t('Đang ở')") && !ham.includes('dangO'), 'còn "Đang ở"');
  });

  check('D36C-13 · A5: số đầu trang Công việc lúc tìm không có chữ "Khớp:"; lọc mà vừa làm xong hết thì "Không còn việc đang mở"', () => {
    const s = web('congViec/HoTroHocVienTab.tsx');
    assert(!s.includes('Khớp:'), 'còn "Khớp:"');
    assert(/coLoc \? \(vuaXong\.some\([\s\S]{0,120}\? t\('Không còn việc đang mở'\) : t\('Không có việc nào khớp bộ lọc'\)\)/.test(s), 'câu trống lúc lọc chưa tách');
    assert(s.includes('{coLoc && nutXoaLoc}'), 'có "+ n việc đã xong khớp" thì mất nút Xoá lọc');
    assert(web('congViec/DanhSachViec.tsx').includes('!(dx.chiCuoi && coTren) && <p'), 'Đã xong: ghi "không khớp" ngay dưới dòng vừa xong');
  });
}
