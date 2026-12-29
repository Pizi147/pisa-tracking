/**
 * PHÉP KIỂM ĐỢT 40c-1 (N493, N506 ③; `docs/superpowers/specs/2026-12-26-sau-v75/40c-danh-sach-hv.md` Việc 1 đến 6): Danh sách Học Viên.
 * Phần máy chủ chạy hàm thật trong giao dịch cuộn lại; phần web đọc mã (mẫu `prUiHvLop`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot40c1Tests(t: any) {
  const { assert, conn, P, classId, addDays } = t;
  console.log('\nĐợt 40c-1 · Danh sách Học Viên');
  const d: any = await import('../../../shared/domain/index.ts');
  const hvl: any = await import('../classes/hocVienLop.ts');
  const sos: any = await import('../classes/hocVienSos.ts');
  const tuyen: any = await import('../yThuc/tuyen.ts');
  const { navOf } = await import('../platform/nav.ts') as any;
  const intake: any = await import('../classes/intake.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { setConfig } = await import('../demoConfig.ts');
  const { xoaNho, soCauSql, chayTrongRequest }: any = await import('../platform/nguCanhRequest.ts');
  const TODAY: string = t.TODAY > d.CHO_MAI_TU_NGAY_GHI ? t.TODAY : addDays(d.CHO_MAI_TU_NGAY_GHI, 1);
  const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
  const doc = (f: string) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const check = t.check as (ten: string, fn: () => void) => void;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { setConfig('demo_date', TODAY); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => { const r = conn.prepare(sql).run(...a); xoaNho(); return r; };
  const FT = classId('MB FT 101');
  let so = 0;
  const hvMoi = (lop = FT): number => {
    const ten = `D40C1 HV ${++so}-${Math.random().toString(36).slice(2, 6)}`;
    intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-05-04' }], idempotencyKey: `d40c1-${ten}` });
    const sid = mot('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    const cy = mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid)?.id;
    if (cy) boLichTuTao(conn, cy);
    xoaNho();
    return sid;
  };
  const dong = (p: any, sid: number, f: object = {}) => { xoaNho(); return hvl.danhSachHocVienLop(p, f).hocVien.find((h: any) => h.id === sid); };
  const taiKhoan = (role: string, ten: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `d40c1.${ten}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d40c1-thu', fullName: `D40C1 ${ten}`, roles: [{ role, branches: ['MB'] }] }).userId as number);
  const phamViPham = (p: any, sid: number, n: number) => { for (let i = 0; i < n; i++) { viol.recordViolation(p, { studentId: sid, category: 'homework', ten: `Không làm bài ${i + 1}`, occurredOn: TODAY }); xoaNho(); } };

  // ---------------------------------------------------------------- Việc 1
  check('40c1-1a · dòng HV có ngày sinh, Đầu vào (MT0 liên kết thắng cột), Target; HV lớp thường có vi phạm vẫn có Ý thức', thu(() => {
    const sid = hvMoi(), cy = mot("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", sid).id;
    chay("UPDATE learning_cycles SET baseline_score = NULL, baseline_attempt_id = NULL WHERE id = ?", cy);
    bang([dong(P.mbManager, sid).ngaySinh, dong(P.mbManager, sid).dauVao, dong(P.mbManager, sid).target], ['2010-05-04', null, { so: 7, kck: false }], 'chưa có đầu vào');
    chay('UPDATE learning_cycles SET baseline_score = 5.5 WHERE id = ?', cy);
    bang(dong(P.mbManager, sid).dauVao, 5.5, 'cột đầu vào');
    const mt0 = Number(chay(`INSERT INTO assessment_attempts (student_id, cycle_id, class_id, attempt_no, kind, status, created_at) VALUES (?, ?, ?, 0, 'mt0', 'done', ?)`, sid, cy, FT, new Date().toISOString()).lastInsertRowid);
    for (const k of ['listening', 'reading', 'writing1', 'writing2', 'speaking']) chay('INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?, ?, 6, ?, ?)', mt0, k, P.admin.userId, new Date().toISOString());
    chay('UPDATE learning_cycles SET baseline_attempt_id = ? WHERE id = ?', mt0, cy);
    bang(dong(P.mbManager, sid).dauVao, 6, 'MT0 liên kết');
    const thuong = mot("SELECT c.id FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = 'MB' AND c.programme_code != 'FT' AND c.status = 'active' ORDER BY c.id LIMIT 1").id;
    const s2 = mot("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY id LIMIT 1", thuong).id;
    phamViPham(P.mbManager, s2, 3);
    const h2 = dong(P.mbManager, s2);
    assert(h2.khung === 'thuong' && h2.yThuc?.dang === true && !!h2.yThuc.bac, `lớp thường: ${JSON.stringify(h2.yThuc)}`);
  }));

  check('40c1-1b · Ý thức: còn việc xử lý → bậc sắp lên, nét đứt; xử lý xong còn báo PH hoặc họp → bậc mới, vẫn nét đứt; hết tuyến → liền; BPXL không nhận', thu(() => {
    const sid = hvMoi(), bpxl = taiKhoan('scheduler', 'bpxl'), y = (p = P.mbManager) => { const x = dong(p, sid)?.yThuc; return x ? [x.bac, x.dang] : null; };
    bang(y(), null, 'HV chưa có gì');
    xu.khaiBac(P.coreTeacher, sid, { bac: 1 }); xoaNho();
    bang(y(), [d.nhanLoaiXuLy(d.kindCuaBac(1)), false], 'bậc đã có');
    phamViPham(P.coreTeacher, sid, 3);
    const KE = d.nhanLoaiXuLy(d.kindCuaBac(2));
    bang(y(), [KE, true], 'còn việc xử lý');
    const vp = hang("SELECT id FROM violations WHERE student_id = ?", sid).map((r) => r.id);
    const lan = xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: vp, performedOn: TODAY, performerName: null, note: 'Nhắc nhở HV sau giờ học D40C1' }).id; xoaNho();
    assert(mot("SELECT COUNT(*) n FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo'", sid).n > 0, 'xử lý xong phải có việc báo PH');
    bang(y(), [KE, true], 'chờ báo PH');
    chay("UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE student_id = ?", sid);
    chay("UPDATE meeting_phan SET trang_thai = 'bo' WHERE student_id = ?", sid);
    bang(y(), [KE, false], 'hết tuyến');
    chay("INSERT INTO meeting_phan (xu_ly_id, student_id, phan, branch_id, trang_thai, tao_luc) VALUES (?, ?, 'thu', NULL, 'mo', ?)", lan, sid, new Date().toISOString());
    bang(y(), [KE, true], 'còn họp');
    const cuaBpxl = dong(bpxl, sid, { phamVi: 'chi-nhanh' });
    assert(cuaBpxl && !('yThuc' in cuaBpxl) && !JSON.stringify(cuaBpxl).includes(KE), `BPXL nhận Ý thức: ${JSON.stringify(cuaBpxl)}`);
  }));

  check('40c1-1c · Phối hợp n/m cùng số với đầu tuyến SOS của lượt; BPXL gọi Đang SOS không nhận Case, kỹ năng, phối hợp', thu(() => {
    const r = sos.dangSos(P.mbManager, { phamVi: 'chi-nhanh' }).rows;
    assert(r.filter((x: any) => x.phoiHop).length > 2, 'seed cần vài lượt có phối hợp');
    for (const x of r) { xoaNho(); if (!x.phoiHop) continue; const u = tuyen.dungTuyen(P.mbManager, { loai: 'phoi_hop', khoa: String(x.attemptId) }); bang(x.phoiHop, { xong: u.xong, tong: u.tong }, `lượt ${x.attemptId}`); }
    assert(new Set(r.flatMap((x: any) => (x.phoiHop ? [`${x.phoiHop.xong}/${x.phoiHop.tong}`] : []))).size > 1, 'seed cần lượt ở các mức khác nhau');
    let loi: any = null, cuaBpxl: any = null;
    xoaNho(); try { cuaBpxl = sos.dangSos(taiKhoan('scheduler', 'bpxl2'), { phamVi: 'chi-nhanh' }); } catch (e) { loi = e; }
    assert(loi?.status === 403 || !/kyNang|cases|phoiHop/.test(JSON.stringify(cuaBpxl)), `BPXL: ${JSON.stringify(cuaBpxl)?.slice(0, 200)}`);
  }));

  // ---------------------------------------------------------------- Việc 2
  type H = { ten: string; sos: number; qua: boolean; pa?: boolean };
  const HV: H[] = [{ ten: 'a', sos: 3, qua: true }, { ten: 'b', sos: 2, qua: false }, { ten: 'c', sos: 1, qua: true }, { ten: 'd', sos: 0, qua: true }, { ten: 'e', sos: 2, qua: true }];
  const nhom = () => d.nhomTatCa({ sos: (h: H) => h.sos, yThuc: () => false, viec: { coViec: () => true, quaHan: (h: H) => h.qua }, thiThangNay: () => false, choKq: () => false, chuaLich: () => false });
  const loc = (...k: string[]) => HV.filter((h) => d.khopTich(h, nhom(), new Set(k))).map((h) => h.ten).join('');
  check('40c1-2a · ô tích: cùng nhóm là hoặc, khác nhóm là và; không tích thì thấy hết; số cạnh ô = bấm vào còn bao nhiêu', () => {
    bang([loc('sos3', 'sos2', 'qua-han'), loc(), loc('sos1'), loc('sos3', 'khong-co-o-nay')], ['ae', 'abcde', 'c', 'a'], 'lọc');
    const dem = d.demTich(HV, nhom(), new Set(['sos3', 'qua-han']));
    bang([dem.get('sos3'), dem.get('sos2'), dem.get('sos1'), dem.get('qua-han'), dem.get('co-viec')], [1, 1, 1, 1, 1], 'đếm khi tích SOS 3 + Quá hạn');
    bang([d.demTich(HV, nhom(), new Set()).get('qua-han'), d.demTich([...HV, { ...HV[0] }], nhom(), new Set(), (h: H) => h.ten).get('sos3')], [4, 1], 'đếm khi chưa tích, HV hai lớp');
    const ma = nhom().map((n: any) => [n.k, n.muc.length]);
    bang(ma, [['chu-y', 4], ['viec', 2], ['thi', 3]], 'bộ ô');
    const bpxl = d.nhomTatCa({ sos: () => 0, yThuc: null, viec: null, thiThangNay: () => false, choKq: () => false, chuaLich: () => false });
    assert(!bpxl.some((n: any) => n.k === 'viec' || n.muc.some((m: any) => m.k === 'y-thuc')), 'BPXL có ô Ý thức, CX có ô việc');
  });
  check('40c1-2b · link cũ ra đúng ô; Đang SOS trống tham số tích sẵn ba mức; tich=- là bỏ hết', () => {
    const doc1 = (goc: string, q: string) => { const u = new URLSearchParams(q); return [...d.docTich(goc, (k: string) => u.get(k))].join(); };
    for (const [goc, q, mong] of [
      ['tat-ca', '', ''], ['tat-ca', 'qh=1', 'qua-han'], ['tat-ca', 'view=qua-han&classId=3', 'qua-han'], ['tat-ca', 'view=can-lam', 'qua-han'], ['tat-ca', 'view=can-lam&loc=cho-duyet', ''], ['tat-ca', 'thi=1', 'thi-thang-nay'],
      ['tat-ca', 'loc=da-thi', 'cho-kq'], ['tat-ca', 'view=da-thi', 'cho-kq'], ['tat-ca', 'view=tam-dung', 'tam-dung'], ['tat-ca', 'loc=sap-thi', 'sap-thi'], ['tat-ca', 'view=thieu_tt', 'thieu_tt'],
      ['tat-ca', 'view=cho-buoc-tiep', 'cho-buoc-tiep'], ['tat-ca', 'view=can-chu-y', 'can-chu-y'], ['tat-ca', 'tich=sos3,qua-han&thi=1', 'sos3,qua-han'], ['tat-ca', 'tich=-&thi=1', ''],
      ['sos', '', 'sos3,sos2,sos1'], ['sos', 'muc=3', 'sos3'], ['sos', 'muc=2', 'sos2'], ['sos', 'muc=1', 'sos1'], ['sos', 'muc=23', 'sos3,sos2'], ['sos', 'muc=pa', 'pa-qua'], ['sos', 'tich=-', ''],
      ['lich-thi', '', ''], ['lich-thi', 'locThi=chua-chot', 'chua-chot'], ['phan-cong', 'qh=1', ''],
    ]) bang(doc1(goc, q), mong, `${goc} ?${q}`);
  });
  check('40c1-2c · chia trang 20: lớp 12, 15, 5 HV → trang 1 là 12 + 8, trang 2 là 7 (tiếp, số của cả lớp) + 5', () => {
    const ds = [['A', 12], ['B', 15], ['C', 5]].flatMap(([lop, n]) => Array.from({ length: n as number }, (_, i) => ({ lop: lop as string, i })));
    const trang = (n: number) => { const c = d.catTrang(ds.length, n, 20), lat = ds.slice(c.dau, c.cuoi), g = d.nhomTrenTrang(ds, lat, (x: any) => x.lop); return [...g].map(([k, v]: any) => [k, lat.filter((x) => x.lop === k).length, v.tatCa.length, v.tiep]); };
    bang([trang(1), trang(2)], [[['A', 12, 12, false], ['B', 8, 15, false]], [['B', 7, 15, true], ['C', 5, 5, false]]], 'chia trang');
    const pt = doc('web/src/ui/PhanTrang.tsx'), tr = doc('web/src/modules/students/StudentsPage.tsx');
    assert(/tuy\?: \{ co: readonly CoTrang\[\]; macDinh: CoTrang; khoa: string \}/.test(pt), 'usePhanTrang thiếu cỡ riêng');
    assert(/co: \[20, 50\], macDinh: 20, khoa: 'hvl'/.test(tr), 'Đang SOS phải 20 / 50');
  });

  // ---------------------------------------------------------------- Việc 3
  check('40c1-3 · đầu trang: mặc định Tất cả lớp, nút chính duy nhất là + Thêm học viên, không Bộ lọc thêm, không Chuyển đến / đi', () => {
    const tr = doc('web/src/modules/students/StudentsPage.tsx'), cot = doc('web/src/modules/students/CotLoc.tsx');
    assert(!/khungMuon \?\? 'ft'/.test(tr) && /khungMuon \?\? 'tat-ca'/.test(tr), 'mặc định loại lớp');
    const dau = tr.slice(tr.indexOf('<h1'), tr.indexOf('<HangTab'));
    bang([(dau.match(/btn-primary/g) ?? []).length, /btn-primary[^\n]*'\+ Thêm học viên'/.test(dau)], [1, true], 'nút chính đầu trang');
    assert(dau.indexOf("t('+ Lớp')") < dau.indexOf("t('+ Thêm học viên')"), '+ Thêm học viên ngoài cùng');
    assert(!/Bộ lọc thêm/.test(tr), 'còn Bộ lọc thêm');
    assert(!/Chuyển đến|Chuyển đi\b/.test(tr + doc('web/src/modules/students/DanhSachHvLop.tsx')), 'có dòng Chuyển lớp');
    assert(/type="checkbox"/.test(cot) && /localStorage/.test(cot), 'cột ô tích thật, nhớ thu mở');
    for (const f of ['StudentsPage', 'GocLichThi']) assert(/<CotLoc /.test(doc(`web/src/modules/students/${f}.tsx`)), `${f} thiếu CotLoc`);
  });
  check('40c1-3b · số trên tab Đang SOS mang mức và kỹ năng cho ô SOS của dòng (không thêm câu); BPXL vẫn không xem được', thu(() => {
    const a = sos.demSos(P.mbManager, {}).rows, b = sos.dangSos(P.mbManager, {}).rows;
    assert(a.length > 0, 'cần HV SOS ở seed');
    for (const r of a) { const x = b.find((y: any) => y.studentId === r.studentId); bang([r.sosLevel, r.kyNang], [x.sosLevel, x.kyNang], 'mức, kỹ năng'); }
    let loi = 0; try { sos.dangSos(taiKhoan('scheduler', 'bpxl3'), {}); } catch (e: any) { loi = e.status; }
    bang(loi, 403, 'BPXL');
  }));

  // ---------------------------------------------------------------- Việc 4
  check('40c1-4a · bảng Tất cả đúng cột và thứ tự khung v75, mỗi cột có bề ngang ít nhất; BPXL không có Ý thức; đầu lớp chỉ thông tin căn bản', () => {
    const ds = doc('web/src/modules/students/DanhSachHvLop.tsx'), tr = doc('web/src/modules/students/StudentsPage.tsx');
    const khoi = /const COT_HV: CotBang\[\] = \[([\s\S]*?)\n\];/.exec(ds)![1];
    bang([...khoi.matchAll(/key: '([a-z]+)'/g)].map((m) => m[1]), ['ten', 'vao', 'target', 'thi', 'tvv', 'y', 'sos', 'viec', 'nut'], 'thứ tự cột');
    const rong = [...khoi.matchAll(/rong: (\d+)/g)].map((m) => +m[1]);
    assert(rong.length === 9 && rong.reduce((a, b) => a + b, 0) <= 1040, `tổng bề ngang ít nhất ${rong} phải vừa 1280 khi mở cột lọc`);
    assert(/c\.key !== 'y' \|\| xemYThuc/.test(ds) && /xemYThuc: xemYThucTheoVai\(session\?\.roles\)/.test(tr), 'BPXL còn cột Ý thức');
    const dau = tr.slice(tr.indexOf('function DauLop('), tr.indexOf('/** N368 ④ (khung'));
    assert(dau && !/quá hạn|Chấm Test|soViecQuaHan=\{[^0]/i.test(dau), 'đầu lớp còn số việc / quá hạn / Chấm Test');
    assert(/session\?\.nav\?\.workApprove/.test(dau), 'Chờ duyệt chỉ người duyệt');
  });

  // ---------------------------------------------------------------- Việc 5
  check('40c1-5a · catTheoNhom: lớp cắt trang lặp đầu mục "tiếp"; lớp gập không tính dòng, hiện đúng một trang; mọi HV hiện đúng một lần', () => {
    const { catTheoNhom, catTrang } = d;
    const day = (k: string, n: number, mo = true) => ({ k, mo, ds: Array.from({ length: n }, (_, i) => `${k}${i}`) });
    const nhom = [day('a', 3), day('b', 2, false), day('c', 4), day('e', 1, false)];
    const trang = [1, 2, 3, 4].map((tr) => catTheoNhom(nhom, catTrang(7, tr, 2)).map((g: any) => `${g.k}${g.tiep ? '+' : ''}${g.mo ? g.hien.length : '-'}`).join(' '));
    bang(trang, ['a2', 'a+1 b- c1', 'c+2', 'c+1 e-'], 'bốn trang');
    bang(catTheoNhom(nhom.map((g) => ({ ...g, mo: false })), catTrang(0, 1, 2)).map((g: any) => g.k), ['a', 'b', 'c', 'e'], 'gập hết vẫn thấy mọi lớp');
  });
  check('40c1-5 · Đang SOS: đúng cột khung v75, theo lớp mở sẵn; dòng mở có đúng một nút chính là Hồ sơ HV, thêm Tuyến SOS, + Case', () => {
    const ds = doc('web/src/modules/students/DanhSachHvLop.tsx'), mr = doc('web/src/modules/students/MoRongSos.tsx'), tr = doc('web/src/modules/students/StudentsPage.tsx');
    const khoi = /const COT_SOS: CotBang\[\] = \[([\s\S]*?)\n\];/.exec(ds)![1];
    bang([...khoi.matchAll(/key: '([a-z]+)'/g)].map((m) => m[1]), ['ten', 'muc', 'kn', 'tu', 'ovr', 'case', 'ph', 'viec'], 'thứ tự cột');
    assert([...khoi.matchAll(/rong: (\d+)/g)].reduce((n, m) => n + +m[1], 0) <= 1040, 'vừa 1280 khi mở cột lọc');
    bang([(mr.match(/btn-primary/g) ?? []).length, /btn-primary[^\n]*t\('Hồ sơ HV'\)/.test(mr)], [1, true], 'nút chính của dòng mở');
    assert(/t\('Tuyến SOS'\)/.test(mr) && /coTheBaoCase && /.test(mr) && /onChiTiet\(/.test(mr), 'Tuyến SOS, + Case theo quyền, bấm Case mở Case');
    assert(/catTheoNhom\(/.test(tr) && /params\.get\('gap'\)/.test(tr), 'nhóm theo lớp, lớp gập nhớ ở URL');
  });

  // ---------------------------------------------------------------- Việc 6
  check('40c1-6a · trang đầu: GV đang có lớp → Danh sách, thanh Danh sách · Công việc · Test; GV chưa có lớp và mọi vai khác không đổi', thu(() => {
    const thanh = (p: any) => { const n = navOf(p); return [n.trangDauDs, d.khuVucHienThi(n).map((k: any) => k.key).join()]; };
    for (const k of ['w1Teacher', 'subjectTeacher', 'sTeacher']) bang(thanh(P[k]), [true, 'hoc-vien,cong-viec,test'], k);
    bang(thanh(taiKhoan('teacher', 'gvmoi')), [false, 'cong-viec,hoc-vien'], 'GV chưa có lớp');
    for (const [vai, muc] of [['consultant', 'cong-viec,hoc-vien,test'], ['scheduler', 'test,hoc-vien,cong-viec,phan-tich']] as const) bang(thanh(taiKhoan(vai, `td${vai}`)), [false, muc], vai);
    for (const k of ['mbManager', 'admin']) { const [ds, m] = thanh(P[k]); bang([ds, String(m).startsWith('tong-quan,hoc-vien')], [false, true], k); }
    const kiem = accounts.createAccount(P.admin, { email: `d40c1.kiem${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d40c1-thu', fullName: 'D40C1 kiem', roles: [{ role: 'teacher', branches: ['MB'] }, { role: 'consultant', branches: ['MB'] }] }).userId as number;
    chay('UPDATE teacher_assignments SET user_id = ? WHERE id = (SELECT id FROM teacher_assignments WHERE user_id = ? AND status = ? LIMIT 1)', kiem, P.w1Teacher.userId ?? P.w1Teacher.id, 'active'); xoaNho();
    assert(loadPrincipal(kiem).assignments.length === 1, 'tiền đề: có lớp');
    bang(navOf(loadPrincipal(kiem)).trangDauDs, false, 'GV kiêm TVV có lớp');
    const ov = doc('web/src/modules/worklist/OverviewPage.tsx');
    assert(ov.indexOf('nav?.trangDauDs') > 0 && ov.indexOf('nav?.trangDauDs') < ov.indexOf("to={`/cong-viec"), 'OverviewPage: Danh sách trước Công việc');
  }));
  check('40c1-6c · tên việc "Chọn bước SOS" kèm lượt, không lặp chữ SOS (cả dòng chưa rõ lượt)', () => {
    const v = (x: object) => d.tenViecDu({ group: 'phoi_hop_sos', key: 'phoi_hop_viec:1', tieuDe: 'Chọn bước SOS · Lê An', studentName: 'Lê An', ...x });
    bang(v({ attemptNo: 2 }), { viec: 'Chọn bước SOS', dau: 'MT2', nhat: null }, 'có lượt'); bang(v({}), { viec: 'Chọn bước SOS', dau: null, nhat: null }, 'chưa rõ lượt');
    bang(v({ tieuDe: 'Trao đổi ngắn với HV · Lê An', attemptNo: 2 }).dau, 'SOS', 'việc phối hợp khác giữ SOS');
  });
  check('40c1-6b · mở trang: mọi lớp gập, kể cả chỉ có một lớp (N506 ③); chỉ mở theo URL hoặc khi đang tìm', () => {
    const tr = doc('web/src/modules/students/StudentsPage.tsx');
    assert(/const moSet = new Set\(moUrl !== null \? moUrl\.split\(','\)\.map\(Number\) : q\.trim\(\) \? nhomLop\.map\(\(g\) => g\.id\) : \[\]\);/.test(tr), 'moSet có đường tự mở khác');
  });
}
