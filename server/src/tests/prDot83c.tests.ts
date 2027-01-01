/**
 * PHÉP KIỂM ĐỢT 83c (N601): tên môn Foundation, nhãn S2 / S3, Đang SOS, tutor, tên ô Môn học, câu Hoàn tác trùng, hướng dẫn, chữ Anh, đường cũ.
 */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

const TREO = new Promise<never>(() => {});

export async function runPrDot83cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 83c · Tên môn, nhãn SOS, tutor, hướng dẫn, Hoàn tác (N601)');
  const d: any = await import('../../../shared/domain/index.ts'), i18n: any = await import('../../../shared/i18n/index.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const sosCha: any = await import('../yThuc/sosCha.ts'), lpb: any = await import('../classes/lienPhongBan.ts'), gv: any = await import('../phanTich/giaoVien.ts');
  const hvSos: any = await import('../classes/hocVienSos.ts'), chuY: any = await import('../worklist/hvCanChuY.ts'), meeting: any = await import('../worklist/meeting.ts'), week: any = await import('../platform/week.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const lam = <T,>(f: () => T): T => { xoaNho(); return f(); };
  const doc = (f: string) => readFileSync(f, 'utf8');
  const nhu = (a: unknown, b: unknown, ma: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ma}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any, all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const FOU = classId('MB FOU 12') as number, MB = one('SELECT branch_id b FROM classes WHERE id = ?', FOU).b as number;
  const M = 'web/src/modules/';

  /* ================================================================ Mục 1 */
  check('D83c-1a · Case của lượt mang chương trình; khung SOS gọi tên môn theo nó', thu(() => {
    const c = one("SELECT c.id, g.attempt_id a FROM sos_cases c JOIN case_signals g ON g.case_id = c.id AND g.status != 'withdrawn' WHERE c.tam = 0 AND c.category IN ('writing', 'speaking', 'reading', 'listening') LIMIT 1");
    conn.prepare("UPDATE sos_cases SET goc_programme_code = 'FOU' WHERE id = ?").run(c.id);
    const x = lam(() => sosCha.caseCuaLuot([c.a])).get(c.a).find((y: any) => y.id === c.id);
    nhu(x.ct, 'FOU', 'chương trình của Case');
  }));
  await checkAsync('D83c-1b · thanh Bạn cần làm, khối Case: lớp Foundation ghi G+V, không ghi W', async () => {
    const g = await moDomGia(`import { ThanhCanLam } from './modules/congViec/ThanhCanLam.tsx'; import { KhoiCasePa, MoCaseTaiCho } from './modules/congViec/KhoiCasePa.tsx';
      export const Thanh = ({ cases }) => <MoCaseTaiCho.Provider value={() => {}}><ThanhCanLam tuyen={{ buoc: [], em: null, cha: { cases } }} /><KhoiCasePa cases={cases} /></MoCaseTaiCho.Provider>;`);
    const cs = (ct: string) => ({ id: 50, kyNang: 'writing', ct, band: null, kyVong: null, nguyenNhan: null, moTa: null, mtId: null, truoc: null, cacPa: [], trangThai: 'cho_mo_ta', tiepMt: null, nguoiGiu: 'GV Mẫu', nguoiGiuId: 7, viecTiep: null });
    await g.ve('Thanh', { cases: [cs('FOU')] });
    assert(/Mô tả Case\s*G\+V/.test(g.chu()) && g.chu().includes('Grammar + Vocabulary'), g.chu().slice(0, 400));
    await g.ve('Thanh', { cases: [cs('FT')] });
    assert(/Mô tả Case\s*W/.test(g.chu()) && g.chu().includes('Writing'), g.chu().slice(0, 400)); await g.het();
    for (const f of ['congViec/PanelViec.tsx', 'congViec/KhungViecChung.tsx', 'yThuc/KhoiTuyen.tsx']) assert(!/tenMon(Ngan)?\(null, [\w.]*kyNang\)/.test(doc(M + f)), f);
    assert(!/tenMonNgan\(null, c\.kyNang\)/.test(doc('server/src/yThuc/tuyen.ts')), 'chuỗi chấm Tuyến');
  });
  check('D83c-1c · khung tin Đổi GV của lớp Foundation: dòng đổi mang chương trình của lớp', thu(() => {
    const ng = all("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' LIMIT 1", FOU)[0].u, luc = new Date().toISOString();
    const doi = Number(conn.prepare("INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_boi, tao_luc) VALUES (?, 'writing', ?, ?, ?, 'da_ap', ?, ?)").run(FOU, ng, ng, TODAY, ng, luc).lastInsertRowid);
    const cot = all("SELECT name FROM pragma_table_info('viec_nhan_tin') WHERE \"notnull\" = 1 AND dflt_value IS NULL AND pk = 0").map((x) => x.name);
    const gt: Record<string, unknown> = { loai: 'doi_gv', class_id: FOU, trang_thai: 'mo', branch_id: MB, tao_boi: ng };
    const v = Number(conn.prepare(`INSERT INTO viec_nhan_tin (${cot.join()}) VALUES (${cot.map(() => '?').join()})`).run(...cot.map((c: string) => gt[c] ?? luc)).lastInsertRowid);
    conn.prepare("INSERT INTO viec_nhan_tin_dong (viec_id, doi_id) VALUES (?, ?)").run(v, doi);
    const x = lam(() => lpb.xemNhanTin(P.admin, v)).doi[0];
    nhu([x.khoa, x.ct, d.tenMon(x.ct, x.khoa)], ['writing', 'FOU', 'Grammar + Vocabulary'], 'dòng đổi');
    assert(/tenMon\(d\.ct, d\.khoa\)/.test(doc(`${M}congViec/PanelNhanTin.tsx`)), 'màn');
  }));
  check('D83c-1d · Phân tích › Giáo viên, trang GV: chỉ dạy Foundation thì G+V, P; dạy nhiều chương trình thì tên chung', thu(() => {
    const u = one("SELECT u.id FROM users u WHERE NOT EXISTS (SELECT 1 FROM teacher_assignments a WHERE a.user_id = u.id) AND u.status = 'active' LIMIT 1").id;
    const mau = one("SELECT * FROM teacher_assignments WHERE class_id = ? AND skill = 'writing' AND status = 'active' LIMIT 1", FOU);
    const gan = (lop: number, skill: string) => { const r = { ...mau, class_id: lop, skill, user_id: u, is_core: 0 }; delete r.id; const k = Object.keys(r); conn.prepare(`INSERT INTO teacher_assignments (${k.join()}) VALUES (${k.map(() => '?').join()})`).run(...Object.values(r)); };
    gan(FOU, 'writing'); gan(FOU, 'speaking');
    const ky = { ct: 'thuong', tu: addDays(TODAY, -28), den: TODAY, v2: true };
    const mon = (cn: number | null) => lam(() => gv.phanTichGiaoVien(P.admin, { ...ky, cn })).hang.find((h: any) => h.id === u)?.mon;
    nhu([mon(MB), mon(null)], ['G+V · P', 'G+V · P'], 'chỉ Foundation');
    const khac = one("SELECT c.id FROM classes c WHERE c.branch_id = ? AND c.status = 'active' AND c.is_fast_track = 0 AND c.programme_code NOT IN ('FOU', 'PRE_FOU') ORDER BY c.id LIMIT 1", MB).id;
    gan(khac, 'writing');
    nhu([mon(MB), mon(null)], ['W · P', 'W · P'], 'dạy thêm chương trình khác');
  }));

  /* ================================================================ Mục 2 */
  check('D83c-2 · nhãn SOS rời là S1, S2, S3 ở dòng trạng thái HV, cột bảng, tệp Excel; màu ô Excel vẫn nhận ra', () => {
    nhu(d.cotTongHopFor('FT').filter((c: any) => /^sos[123]$/.test(c.khoa)).map((c: any) => c.nhan('FT')), ['S1', 'S2', 'S3'], 'cột Tổng hợp');
    for (const [f, re] of [[`${M}congViec/CaseLo.tsx`, /`SOS \$\{/], ['shared/domain/hoSoHocVien.ts', /SOS \$\{k\.sos\}|SOS \{sos\} tạm thời/], [`${M}phanTich/SapThiSos.tsx`, /SOS \$\{mo/], [`${M}worklist/TongQuanVai.tsx`, /tieuDe=\{`SOS/],
      [`${M}worklist/LopToiDay.tsx`, /· SOS \$\{/], [`${M}phanTich/xuatMock.ts`, /`SOS \$\{/], [`${M}phanTich/xuatV2.ts`, /\/SOS 1\//]] as const) assert(!re.test(doc(f)), f);
    const re = /\\bS\(\[123\]\)\$/; assert(re.test(doc(`${M}phanTich/xuatV2.ts`)), 'tô màu theo cột S1 đến S3');
  });

  /* ================================================================ Mục 3 */
  const dsSos = () => lam(() => hvSos.dangSos(P.admin, { branchId: null, phamVi: 'tat-ca' })).rows as any[];
  check('D83c-3a · Đang SOS: HV chỉ còn Case tạm hoặc Case ẩn sau thi thật có `caseAn`; không có Case nào thì 0; HV có Case hiện thì 0', thu(() => {
    const r = dsSos().find((x) => x.cases.some((c: any) => !c.done));
    assert(r && r.caseAn === 0, 'HV đang có Case ở danh sách');
    conn.prepare("UPDATE sos_cases SET tam = 1 WHERE student_id = ? AND status != 'done'").run(r.studentId);
    const tam = dsSos().find((x) => x.studentId === r.studentId);
    assert(tam.cases.filter((c: any) => !c.done).length === 0, 'Case tạm không vào danh sách');
    if (!tam.cases.length) assert(tam.caseAn > 0, `Case tạm: ${tam.caseAn}`);
    conn.prepare('DELETE FROM case_milestones WHERE case_id IN (SELECT id FROM sos_cases WHERE student_id = ?)').run(r.studentId);
    conn.prepare("UPDATE sos_cases SET status = 'done' WHERE student_id = ?").run(r.studentId);
    const khong = dsSos().find((x) => x.studentId === r.studentId);
    assert(khong.caseAn === 0, 'không còn Case mở');
  }));
  check('D83c-3b · số "chưa có phương án" ở danh sách = Tổng quan CX (S3), kể cả HV chỉ còn Case tạm', thu(() => {
    const cx = P.admin;
    const s3 = dsSos().filter((x) => x.sosLevel === 3 && !x.cases.length);
    for (const x of s3.slice(0, 1)) conn.prepare("UPDATE sos_cases SET tam = 1, status = 'open' WHERE id = (SELECT MIN(id) FROM sos_cases WHERE student_id = ?)").run(x.studentId);
    for (const ct of ['ft', 'thuong']) {
      const chua = dsSos().filter((x) => x.ft === (ct === 'ft') && x.sosLevel === 3 && ((!x.cases.length && !x.caseAn) || x.cases.some((c: any) => !c.done && !c.pa.length))).length;
      nhu(chua, lam(() => chuY.hvCanChuY(cx, { branchId: null, ct })).chuaPa, `S3 chưa có phương án · ${ct}`);
    }
  }));
  await checkAsync('D83c-3c · dòng HV chỉ còn Case tạm: ghi "1 Case", không đỏ "Chưa có PA", không "Chưa mở Case"; không có Case nào thì vẫn đỏ', async () => {
    const g = await moDomGia(`export { BangSosGon } from './modules/students/DanhSachHvLop.tsx';`, { api: () => TREO } as any);
    const hv = (them: any) => ({ attemptId: 1, studentId: 1, ten: 'HV Mẫu', ma: 'M1', classId: 3, classCode: 'MB FT 1', branchName: 'Monbay', ft: true, luot: 'MT2', tuan: TODAY, sosLevel: 2, kyNang: ['reading'], tam: true, caseAn: 0, cases: [], tvv: null,
      lienHe: { phone: null, parentName: null, parentRelation: null, parentPhone: null }, ct: null, mon: null, phoiHop: null, ...them });
    const ve = async (r: any) => { await g.ve('BangSosGon', { nhom: [{ id: 3, nhan: 'MB FT 1', dau: null, mo: true, onMo() {}, rows: [r] }], hang: new Map(), nguCanh: null, onMo() {}, onTuyen() {}, viec: new Map(), onMoViec() {}, lop: new Map(), onDoi() {} }); return g.chu(); };
    const a = await ve(hv({ caseAn: 1 })); assert(a.includes('1 Case') && !/Chưa mở Case|Chưa có PA/.test(a), a);
    const b = await ve(hv({})); assert(b.includes('Chưa mở Case') && b.includes('Chưa có PA'), b); await g.het();
  });

  /* ================================================================ Mục 4 */
  await checkAsync('D83c-4a · Kết quả PA Kèm 1-1 với GV: không còn ô đánh giá tutor; lưu lại kết quả cũ thì đánh giá cũ gửi kèm đủ', async () => {
    const cu = { tutor: 'Cô Hà', tutorUserId: null, nhanXet: 'Chữa Section 3 điền bảng', soBuoi: null, hinhThuc: 'online', chuanBi: true, taiLieu: false, feedbackGv: true, danhGia: 4, nhanXetTutor: 'Dạy kỹ' };
    const g = await moDomGia(`import { useState } from 'react'; import { DongTutorO, DongBuoiTutor } from './modules/cases/BuoiTutorO.tsx';
      export const Thu = ({ cu, giu }) => { const [b, setB] = useState(cu); giu(b); return <><div className="o"><DongTutorO i={0} b={b} dat={(p) => setB((x) => ({ ...x, ...p }))} paId={1} lf={new Proxy({}, { get: (_, k) => (k === 'o' ? () => ({}) : () => undefined) })} loi={[]} nhieu={false} coSo={false} /></div><div className="ls"><DongBuoiTutor b={cu} i={0} nhieu={false} /></div></>; };`, { api: () => TREO } as any);
    let b: any = null; await g.ve('Thu', { cu, giu: (x: any) => { b = x; } });
    const o = g.doc.body.querySelector('.o'), ls = g.doc.body.querySelector('.ls').textContent;
    assert(!/Đánh giá|Về tutor|Cả 3 Có/.test(o.textContent) && !o.querySelector('details'), o.textContent);
    await g.go(o.querySelector('textarea'), 'Chữa Section 3, đúng 9/13'); nhu(b, { ...cu, nhanXet: 'Chữa Section 3, đúng 9/13' }, 'dòng gửi đi');
    assert(ls.includes('4/5') && ls.includes('Dạy kỹ'), `lịch sử: ${ls}`); await g.het();
  });
  check('D83c-4b · trang Họp: không còn đơn vị Tutor part-time, hai dòng Số lượng / Chất lượng; số đã ghi còn trong DB', thu(() => {
    const kyId = week.ensurePeriod(TODAY).id ?? week.ensurePeriod(TODAY), u = one("SELECT id FROM reporting_units WHERE code = 'TUTOR'").id;
    const ghi = one('SELECT COUNT(*) n FROM unit_reports WHERE reporting_unit_id = ?', u).n;
    const b = lam(() => meeting.meetingBoard(P.admin, kyId));
    assert(b.units.length > 0 && b.units.every((x: any) => x.kind === 'branch' && x.unitId !== u) && !JSON.stringify(b.units).includes('tutor_'), JSON.stringify(b.units.map((x: any) => x.unitName)));
    nhu(b.totals.total, b.units.length * 3, 'tổng ô'); nhu(one('SELECT COUNT(*) n FROM unit_reports WHERE reporting_unit_id = ?', u).n, ghi, 'số đã ghi');
  }));

  /* ================================================================ Mục 5, 6, 7, 8 */
  check('D83c-5 · một tên "Môn học" cho ô chọn môn ở Lộ trình mới, Học tiếp, Quay lại học, Hồ sơ, Thêm HV', () => {
    for (const f of ['congViec/PanelSauThi.tsx', 'students/PanelBuocTiep.tsx', 'students/PanelLoTrinhMoi.tsx', 'students/QuayLaiHoc.tsx', 'students/hoSo/KhungThiThat.tsx']) { const s = doc(M + f); assert(!s.includes('Kỹ năng học') && s.includes("t('Môn học')"), f); }
    assert(doc(`${M}students/IntakePanel.tsx`).includes("t('Môn học')"), 'Thêm HV');
    assert(!/\['Kỹ năng học'/.test(doc('server/src/loTrinh/buocTiep.ts')), 'bảng Trước và nay của thẻ');
  });
  check('D83c-6 · Hoàn tác hồ sơ cá nhân, tài khoản, thông tin HV gặp người khác vừa sửa: câu riêng của Hoàn tác, không phải câu của Lưu', () => {
    for (const [f, n] of [['platform/ProfilePage.tsx', 1], ['platform/AccountsAdmin.tsx', 1], ['students/StudentManagePanel.tsx', 1]] as const) assert((doc(M + f).match(/cauHoanTacTrung\(e\)/g) ?? []).length >= n, f);
  });
  check('D83c-7 · hướng dẫn GV, sổ tay in: đổi Target không buộc ghi lý do; không còn việc Nhập điểm MT cũ; ai trả lại vi phạm nói đủ', () => {
    const h = doc('shared/huongDan/gv.ts'), s = doc('docs/cam-nang/noi-dung/gv.mjs');
    assert(!/Target cần ghi lý do|một lý do chung cho/.test(h), 'hướng dẫn trong app');
    assert(!/Speaking chấm chung|'Nhập điểm MT cũ', 'Mock Test|'TVV trả lại vi phạm bạn ghi'/.test(s) && s.includes('TVV, GVCN, CX hoặc Head trả lại vi phạm bạn ghi'), 'sổ tay in');
  });
  check('D83c-8 · tiếng Anh: "1 incident", "2 incidents"', () => {
    nhu([i18n.dichSang('en', '{n} vi phạm', { n: 1 }), i18n.dichSang('en', '{n} vi phạm', { n: 2 }), i18n.dichMau('en', '1 vi phạm'), i18n.dichSang('en', '{n} vi phạm đưa vào', { n: 1 })], ['1 incident', '2 incidents', '1 incident', '1 incident included'], 'số ít, số nhiều');
  });

  /* ================================================================ Mục 9, 10 */
  await checkAsync('D83c-9, 10 · tên môn có "/" và "%" tới đúng đường ghi điểm; đường cũ không còn', async () => {
    const { createApp } = await import('../app.ts');
    const may = createApp().listen(0), goc = `http://127.0.0.1:${(may.address() as any).port}/api`;
    try {
      const ck = (await fetch(`${goc}/demo/session`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ userId: P.admin.userId }) })).headers.get('set-cookie')!.split(';')[0]!;
      const goi = async (method: string, url: string) => { const r = await fetch(goc + url, { method, headers: { 'content-type': 'application/json', cookie: ck }, ...(method === 'GET' ? {} : { body: '{}' }) }); return [r.status, JSON.stringify(await r.json().catch(() => null))] as const; };
      const la = await goi('PUT', '/khong-co-duong-nay');
      for (const m of ['m:Văn/Sử & Địa', 'm:Toán 50%']) {
        const r = await goi('PUT', `/regular/attempts/999999/scores/${encodeURIComponent(m)}`);
        assert(r[1] !== la[1] && r[0] < 500, `${m}: ${r.join(' ')}`);
      }
      for (const [m, u] of [['POST', '/tinh-hinh/1/tra-loi'], ['POST', '/tinh-hinh/1/tra-loi/hoan-tac'], ['GET', `/admin/accounts/${P.admin.userId}/xoa`]]) { const r = await goi(m, u); nhu([r[0], /[Kk]hông/.test(r[1])], [la[0], /[Kk]hông/.test(la[1])], `${m} ${u}`); assert(r[0] === 404, r.join(' ')); }
    } finally { may.close(); }
  });

  /* ================================================================ Mục 11 */
  const intake: any = await import('../classes/intake.ts'), accounts: any = await import('../platform/accounts.ts'), bt: any = await import('../loTrinh/buocTiep.ts'), yc: any = await import('../duyet/yeuCau.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts'), hvTt: any = await import('../students/trangThaiHv.ts'), mgmt: any = await import('../worklist/mgmttasks.ts'), lichThi: any = await import('../classes/lichThi.ts'), ttl: any = await import('../classes/thongTinLop.ts');
  const mw: any = await import('../worklist/mywork.ts'), bl: any = await import('../worklist/binhLuan.ts'), { loadPrincipal }: any = await import('../permissions.ts'), { voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const HEAD = P.mbManager, NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string;
  const ghi = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  let so = 0;
  const nguoi = (role: string) => lam(() => accounts.createAccount(P.admin, { email: `d83c.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d83c', fullName: `Người D83C ${so}`, roles: [{ role, branches: ['MB'] }] })).userId as number;
  const lop = () => {
    const bd = addDays(T2, -70), id = lam(() => intake.createClass(P.admin, { code: `MB D83C-${++so}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: bd, startPeriodId: week.ensurePeriod(bd).id })).id as number;
    const g = { gvcn: nguoi('teacher'), gvbm: nguoi('teacher') };
    for (const [u, mon, chinh] of [[g.gvcn, null, 1], [g.gvbm, 'reading', 0]] as const) ghi(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, mon, chinh, NOW);
    return { id, ...g };
  };
  const emMoi = (l: number, o: { thi?: boolean; tvv?: number } = {}) => {
    const ten = `Học viên D83C ${++so}`, bd = addDays(T2, -70), ky = (n: string) => week.ensurePeriod(n).id as number;
    const sid = ghi(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, consultant_user_id, created_at) VALUES (?,?,?,?, 'active', ?, ?)`, `PISA-D83C-${so}`, ten, ten.toLowerCase(), MB, o.tvv ?? null, NOW);
    ghi(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, l, bd, NOW);
    const cy = ghi(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',6.5,?,?, 'active', ?)`, sid, ky(bd), bd, NOW);
    if (o.thi) ghi('UPDATE learning_cycles SET thi_that_l = 6, thi_that_r = 6, thi_that_w = 6, thi_that_s = 6, thi_that_ngay = ?, outcome_score = 6 WHERE id = ?', addDays(T2, -3), cy);
    const mt = ghi(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,1,'mock',?,?,'completed',?)`, cy, sid, l, ky(addDays(T2, -28)), NOW);
    xoaNho(); return { sid, cy, mt, ten };
  };
  const caseMoi = (x: { sid: number; cy: number; mt: number }, giu: number) => {
    const c = ghi(`INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?,?, 'reading', 'reading', 'mock', ?, 'in_progress', ?, 'Case thử', ?)`, x.sid, x.cy, x.mt, TODAY, `d83c-${x.sid}`, NOW);
    ghi('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?', giu, c); return c;
  };
  const nhac = (hv: { ten: string }, u?: number) => all(`SELECT user_id u, title t, body b FROM notifications WHERE (instr(title, ?1) OR instr(COALESCE(body, ''), ?1)) AND (?2 IS NULL OR user_id = ?2) ORDER BY id`, hv.ten, u ?? null);

  check('D83c-5b · hẹn lưu trước đợt này còn tên "Kỹ năng học": đổi tuần thì tin Cập nhật không nói tới môn, mô tả việc một dòng "Môn học"', thu(() => {
    const A = lop(), x = emMoi(A.id, { thi: true, tvv: nguoi('consultant') }), vao = (tuan: number) => ({ chon: 'hoc_tiep', batDau: addDays(T2, tuan * 7), mucTieu: '7', taoViec: true, monDangKy: ['listening', 'reading'] });
    lam(() => bt.chonBuocTiepCoHoanTac(HEAD, x.cy, vao(3)));
    const doi = (bang: string, cot: string) => conn.prepare(`UPDATE ${bang} SET ${cot} = replace(${cot}, 'Môn học', 'Kỹ năng học') WHERE ${cot} LIKE '%Môn học%'`).run().changes;
    assert(doi('learning_cycles', 'buoc_tiep_json') && doi('tasks', 'note'), 'dựng: hẹn và việc tên cũ'); conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(NOW);
    lam(() => bt.chonBuocTiepCoHoanTac(HEAD, x.cy, vao(4)));
    const cn = all(`SELECT body b FROM notifications WHERE title LIKE 'Cập nhật · %' AND read_at IS NULL`).map((n) => n.b as string); assert(cn.length && cn.every((b) => /Bắt đầu: /.test(b) && !/Môn học|Kỹ năng học/.test(b)), JSON.stringify(cn));
    const mt = all(`SELECT t.note n FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? AND t.progress != 'stopped' AND t.note LIKE '%Bắt đầu%'`, x.sid).map((t) => t.n as string); assert(mt.length, 'có việc');
    for (const n of mt) nhu(n.split('\n').filter((d) => /^- (Môn|Kỹ năng) học/.test(d)), ['- Môn học: L · R'], 'mô tả');
  }));
  check('D83c-11a · chốt ngày thi rồi Hoàn tác: việc "Nhập dự kiến thi" trở lại; lộ trình còn MT cuối thì mốc về MT cuối', thu(() => {
    for (const coMt of [false, true]) {
      const L = lop(), x = emMoi(L.id), c = caseMoi(x, L.gvbm), pa = ghi(`INSERT INTO case_interventions (case_id, kind, status, preset, moc_quy_che, started_date, created_at) VALUES (?, 'tutor', 'started', 1, 'until_exam', ?, ?)`, c, TODAY, NOW);
      if (!coMt) ghi('UPDATE assessment_attempts SET planned_period_id = NULL WHERE id = ?', x.mt);
      else ghi(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, created_at) VALUES (?,?,2,'mock',?,?,'planned',?)`, x.cy, x.sid, L.id, week.ensurePeriod(addDays(T2, 56)).id, NOW);
      const moc = () => one('SELECT followup_due m FROM case_interventions WHERE id = ?', pa).m, viec = () => lam(() => mw.myWork(HEAD, { nguoi: 'tat-ca' })).items.some((i: any) => i.key === `moc:${pa}`);
      if (!coMt) nhu([moc(), viec()], [null, true], 'dựng: có việc');
      const thi = addDays(T2, 40);
      lam(() => lichThi.luuLichThi(HEAD, x.cy, { ketLuan: 'chot-ngay', ngay: thi })); nhu([moc()?.slice(0, 10), viec()], [thi, false], 'đã chốt');
      lam(() => lichThi.luuLichThi(HEAD, x.cy, { boLich: true })); nhu([moc()?.slice(0, 10) ?? null, viec()], coMt ? [addDays(T2, 62), false] : [null, true], `Hoàn tác, ${coMt ? 'có MT cuối' : 'chưa có MT'}`);
    }
  }));
  for (const chon of ['hoc_tiep', 'lo_trinh_moi']) for (const con of ['ph', 'ph+meeting+gvcn']) check(`D83c-11b · ${chon === 'hoc_tiep' ? 'Học tiếp' : 'Lộ trình mới'} kèm đổi lớp, việc con ${con}, rồi Hoàn tác: việc chính SOS còn mở, Lịch sử không có lần tự xong`, thu(() => {
    const A = lop(), B = lop(), x = emMoi(A.id, { thi: true, tvv: nguoi('consultant') });
    const nguon = (kind: string) => ghi(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, preset, status, created_at) VALUES (?,?,?,1,'pending',?)`, x.mt, x.sid, kind, NOW);
    if (con.includes('ph')) ghi(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc, phoi_hop_id) VALUES (?, 'Thử', ?, 'mo', ?, ?)`, x.sid, addDays(TODAY, 4), NOW, nguon('talk_family'));
    if (con.includes('meeting')) { const m = nguon('cx_meeting_student'); for (const phan of ['xep_lich', 'ket_qua']) ghi(`INSERT INTO meeting_phan (phoi_hop_id, phan, branch_id, trang_thai, tao_luc, student_id) VALUES (?,?,?, 'mo', ?, ?)`, m, phan, MB, NOW, x.sid); }
    if (con.includes('gvcn')) nguon('talk_student');
    const nay = () => [one('SELECT con_mo n FROM v_sos_cha_dem WHERE attempt_id = ?', x.mt)?.n, one('SELECT xong_luc x FROM viec_sos_cha WHERE attempt_id = ?', x.mt)?.x ?? null, one(`SELECT COUNT(*) n FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con'`, x.mt).n];
    const truoc = nay(); assert(truoc[0] > 0 && !truoc[1], `dựng: ${JSON.stringify(truoc)}`);
    const r = lam(() => bt.chonBuocTiepCoHoanTac(HEAD, x.cy, { chon, batDau: 'ngay', route: 'LT2', mucTieu: '7', lopMoiId: B.id })) as any; assert(r.dao, 'dựng: có Hoàn tác');
    lam(() => bt.hoanTacHocTiepDoiLop(HEAD, x.cy, r.dao)); nhu(nay(), truoc, 'sau Hoàn tác');
  }));
  for (const lam2 of ['xong', 'đang làm', 'bình luận']) check(`D83c-11c · duyệt chuyển lớp từ tuần sau, việc "Admin nhận thông tin" đã ${lam2}, Head Huỷ quyết định ở thẻ: huỷ được như ở Chuyển lớp, phần Admin đã ghi còn; Hoàn tác huỷ trả đúng`, thu(() => {
    const ad = nguoi('office_admin'), A = lop(), B = lop(), x = emMoi(A.id, { tvv: nguoi('consultant') }), tuan = addDays(T2, 14);
    const id = lam(() => lenh.guiDeXuatChuyenLop(loadPrincipal(A.gvcn), x.sid, { toClassId: B.id, tuan, lyDo: 'Hợp trình độ' })).id as number;
    lam(() => yc.duyetYeuCau(HEAD, id, { duLieu: { lopDichId: B.id, tuan } }));
    const viec = () => all(`SELECT t.id, t.title, t.assignee_user_id u, t.progress p, t.parent_task_id cha FROM tasks t JOIN task_students s ON s.task_id = t.id WHERE s.student_id = ? ORDER BY t.id`, x.sid), v = viec().find((y) => /^Admin nhận thông tin/.test(y.title));
    assert(v, `dựng: việc của Admin ${JSON.stringify(viec())} ${ad}`);
    if (lam2 === 'bình luận') lam(() => bl.vietBinhLuan(loadPrincipal(v.u), 'van_hanh', v.id, { noiDung: 'Admin đã xếp chỗ' })); else lam(() => mgmt.updateMgmtTask(loadPrincipal(v.u), v.id, { progress: lam2 === 'xong' ? 'done' : 'doing' }));
    const truoc = JSON.stringify(viec());
    let loi = ''; try { lam(() => yc.huyQuyetDinh(HEAD, id)); } catch (e: any) { loi = `${e.status} ${e.message}`; }
    nhu([loi, one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t, all(`SELECT 1 FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, x.sid).length], ['', 'cho', 0], 'Huỷ quyết định');
    lam(() => yc.boHuyQuyetDinh(HEAD, id)); nhu(JSON.stringify(viec()), truoc, 'Hoàn tác huỷ');
  }));
  check('D83c-11c · duyệt chuyển lớp "Ngay hôm nay": Admin chỉ có tin, không có việc để làm; Head Huỷ quyết định được, HV về lớp cũ', thu(() => {
    const ad = nguoi('office_admin'), A = lop(), B = lop(), x = emMoi(A.id, { tvv: nguoi('consultant') });
    const id = lam(() => lenh.guiDeXuatChuyenLop(loadPrincipal(A.gvcn), x.sid, { toClassId: B.id, tuan: T2, lyDo: 'Hợp trình độ' })).id as number, lopNay = () => one(`SELECT class_id c FROM enrollments WHERE student_id = ? AND status = 'active'`, x.sid).c;
    lam(() => yc.duyetYeuCau(HEAD, id, { duLieu: { lopDichId: B.id, tuan: TODAY } }));
    nhu([lopNay(), all(`SELECT 1 FROM tasks WHERE assignee_user_id = ?`, ad).length], [B.id, 0], 'duyệt');
    conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(NOW); lam(() => yc.huyQuyetDinh(HEAD, id));
    nhu([lopNay(), one('SELECT trang_thai t FROM yeu_cau_duyet WHERE id = ?', id).t], [A.id, 'cho'], 'Huỷ quyết định');
  }));
  check('D83c-11d · Tạm dừng, Quay lại học rồi Hoàn tác: người giữ Case không có tin "vào Thùng rác"', thu(() => {
    for (const doi of [false, true]) {
      const A = lop(), B = lop(), x = emMoi(A.id), c = caseMoi(x, A.gvbm);
      lam(() => voiXacNhan(() => hvTt.doiTrangThai(HEAD, x.sid, { status: 'inactive', date: TODAY, reason: 'Thử' }))); conn.prepare('DELETE FROM notifications').run();
      lam(() => voiXacNhan(() => hvTt.quayLaiHoc(HEAD, x.sid, doi ? { lopMoiId: B.id } : {})));
      lam(() => voiXacNhan(() => hvTt.hoanTacQuayLai(HEAD, x.sid)));
      nhu([one('SELECT status s FROM students WHERE id = ?', x.sid).s, !!one('SELECT 1 x FROM sos_cases WHERE id = ?', c)], ['inactive', true], 'dựng');
      nhu(all('SELECT title t, body b FROM notifications WHERE user_id = ?', A.gvbm).filter((n) => /Thùng rác/.test(`${n.t} ${n.b}`)), [], doi ? 'sang lớp khác' : 'về lớp cũ');
    }
  }));
  check('D83c-11e · đổi chương trình lớp sang chương trình ít môn hơn rồi gửi lại chương trình cũ (Hoàn tác): phân công GV từng môn còn đủ', thu(() => {
    const id = lam(() => intake.createClass(P.admin, { code: 'MB ELE 9831', branchId: MB, kind: 'ELE', startDate: T2, startPeriodId: week.ensurePeriod(T2).id })).id as number, [a, b] = [nguoi('teacher'), nguoi('teacher')];
    for (const [u, mon, chinh] of [[a, null, 1], [a, 'listening', 0], [b, 'reading', 0], [b, 'writing', 0], [a, 'speaking', 0]] as const) ghi(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, mon, chinh, NOW);
    const pc = () => JSON.stringify(all(`SELECT id, user_id, skill, is_core, effective_from, effective_to FROM teacher_assignments WHERE class_id = ? AND status = 'active' ORDER BY id`, id)), truoc = pc();
    const sua = (x: object) => lam(() => voiXacNhan(() => ttl.capNhatThongTinLop(HEAD, id, x)));
    for (const k of ['PREFOU', 'FOU', 'BE']) { sua({ programmeCode: k }); sua({ programmeCode: 'ELE', hoanTac: true }); nhu(pc(), truoc, `qua ${k}`); }
  }));
  check('85-7 · đổi lớp thường sang Fast Track: câu hỏi nói W1, W2 chưa có GV; chương trình cùng môn thì không thêm câu', thu(() => {
    const A = lop(); ghi(`UPDATE classes SET code = 'MB ELE 9832', kind = 'ELE', programme_code = 'ELE', is_fast_track = 0, route = NULL WHERE id = ?`, A.id); emMoi(A.id); ghi(`DELETE FROM teacher_assignments WHERE class_id = ?`, A.id);
    for (const [mon, chinh] of [[null, 1], ['listening', 0], ['reading', 0], ['writing', 0], ['speaking', 0]] as const) ghi(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, A.gvbm, A.id, mon, chinh, NOW);
    const hoi = (k: string) => { try { lam(() => ttl.capNhatThongTinLop(HEAD, A.id, { programmeCode: k })); return ''; } catch (e: any) { return `${e.status} ${e.message}`; } };
    assert(/^409 .*chương trình mới\. W1, W2 chưa có GV\.$/.test(hoi('FT')), hoi('FT')); assert(/^409 .*chương trình mới\.$/.test(hoi('BE')), hoi('BE'));
  }));
  for (const chon of ['hoc_tiep', 'lo_trinh_moi']) for (const [tu, sang] of [['giữ lớp', 'lớp khác'], ['lớp khác', 'giữ lớp']]) for (const doc2 of ['chưa', 'sau hẹn', 'sau đổi']) check(`D83c-11f · hẹn ${chon === 'hoc_tiep' ? 'Học tiếp' : 'Lộ trình mới'} đổi từ ${tu} sang ${sang} rồi Hoàn tác, đọc tin: ${doc2}: không thêm tin "Dừng hẳn"`, thu(() => {
    nguoi('office_admin'); const A = lop(), B = lop(), x = emMoi(A.id, { thi: true, tvv: nguoi('consultant') });
    const vao = (k: string) => ({ chon, route: 'LT2', batDau: addDays(T2, 21), mucTieu: '7', taoViec: true, ...(k === 'lớp khác' ? { lopMoiId: B.id } : {}) });
    lam(() => bt.chonBuocTiepCoHoanTac(HEAD, x.cy, vao(tu))); const docHet = () => conn.prepare('UPDATE notifications SET read_at = ? WHERE read_at IS NULL').run(NOW); if (doc2 === 'sau hẹn') docHet();
    const dem = () => nhac(x).filter((n) => /^Dừng hẳn/.test(n.t)).map((n) => `${n.u} ${n.t}`), truoc = dem();
    lam(() => bt.chonBuocTiepCoHoanTac(HEAD, x.cy, vao(sang))); assert(!(tu === 'giữ lớp' && dem().length), `lúc đổi: ${dem()}`); if (doc2 === 'sau đổi') docHet(); lam(() => bt.boChonBuocTiep(HEAD, x.cy, true));
    nhu(dem(), truoc, 'sau Hoàn tác');
  }));
}
