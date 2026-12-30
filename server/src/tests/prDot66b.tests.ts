/**
 * PHÉP KIỂM ĐỢT 66b: lỗi bấm thử Đợt 65. Chuông khi xoá rồi khôi phục tài khoản · "Của BPXL" của Lead = tổng từng người (N561) · một tên cho Checkpoint ·
 * Checkpoint chưa thi ở lớp cũ dời sang lớp mới lúc Head xếp (N562) · chữ hộp Chuyển lớp, hộp Xoá tài khoản, ô GV của lớp · cột HV của "nhận thông tin".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailThu } from '../seed/emailThu.ts';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

export async function runPrDot66bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 66b · Lỗi bấm thử Đợt 65');
  const d: any = await import('../../../shared/domain/index.ts');
  const { dichMau }: any = await import('../../../shared/i18n/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const luat: any = await import('../classes/luatLoTrinh.ts');
  const keHoach: any = await import('../keHoach/keHoachTest.ts');
  const hoanTacLich: any = await import('../keHoach/hoanTacLich.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const xoa: any = await import('../platform/xoaTaiKhoan.ts');
  const standing: any = await import('../students/standing.ts');
  const tl: any = await import('../worklist/tuyenLe.ts');
  const { myWork }: any = await import('../worklist/mywork.ts');
  const { loadPrincipal }: any = await import('../permissions.ts');
  const { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');

  const web = (f: string) => fs.readFileSync(path.join(REPO, 'web/src', f), 'utf8');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); const r = fn(); xoaNho(); return r; };
  const loi = (fn: () => unknown): any => { try { lam(fn); return null; } catch (e) { xoaNho(); return e; } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const NOW = new Date().toISOString(), T2 = week.mondayOf(TODAY) as string, MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const tuan = (n: number) => addDays(T2, 7 * n) as string, ky = (n: number) => week.ensurePeriod(tuan(n)).id as number;
  let so = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d66b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d66b', fullName: `Người D66B ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;

  // ---------------------------------------------------------------- 1 · chuông khi xoá rồi khôi phục tài khoản
  check('66b-1 · Xoá tài khoản rồi Khôi phục: chuông còn đủ, đúng tin đã đọc và chưa đọc; tin máy gửi trong lúc bị xoá không nhân đôi', thu(() => {
    const u = nguoi();
    const tin = (k: string, doc: string | null) => chay(`INSERT INTO notifications (user_id, kind, title, dedup_key, read_at, created_at) VALUES (?, 'thu_66b', ?, ?, ?, ?)`, u, `Tin ${k}`, `thu66b:${k}`, doc, NOW);
    tin('a', NOW); tin('b', null); tin('c', null);
    const xem = () => all(`SELECT id, title, read_at FROM notifications WHERE user_id = ? AND kind = 'thu_66b' ORDER BY id`, u);
    const truoc = xem();
    lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, u)));
    assert(one('SELECT status FROM users WHERE id = ?', u).status === 'deleted', 'chưa xoá');
    tin('d', null);
    lam(() => xoa.khoiPhucTaiKhoan(P.admin, u));
    bang(xem().slice(0, 3), truoc, 'chuông sau Khôi phục'); bang(xem().map((r) => r.title), ['Tin a', 'Tin b', 'Tin c', 'Tin d'], 'đủ, không lặp');
  }));

  // ---------------------------------------------------------------- 2 · "Của BPXL" của Lead BPXL
  check('66b-2 · N561: "Của BPXL" của Lead BPXL có cả việc còn xa và việc của người kiêm vai quản lý; "Của GV", "Của TVV" của vai khác giữ như cũ', () => {
    const s = web('modules/congViec/HoTroHocVienTab.tsx');
    assert(/ai === 'gv' && laLeadBpxl \? !it\.mine : khopNguoiViec\(it, ai\)\s+&& \(ai !== 'gv' \|\| \(viecGapCuaGv\(it, homNay\) && \(!laLeadTvv \|\| /.test(s), 'khopNguoi: Lead BPXL chưa thấy đủ việc của đội');
  });

  // ---------------------------------------------------------------- 5 · một tên cho Checkpoint
  check('66b-5 · Checkpoint mang số đang lưu ở mọi hàm đặt tên: "Checkpoint 3", không "MT3", không "Progress", không đếm lại; bài khác giữ tên cũ', () => {
    const cp = { kind: 'checkpoint', attemptNo: 3 };
    bang([d.nhanBaiThuong('checkpoint', 3), d.nhanBaiThuong('checkpoint:3'), d.tenLoaiBai('checkpoint', 3), d.tenBaiThuong([{ kind: 'checkpoint', attemptNo: 1 }, cp], cp)], Array(4).fill('Checkpoint 3'), 'tên');
    const g = d.nhanGhim({ cheDo: 'ratio', kind: 'checkpoint', attemptNo: 3, overall: null, soCoDiem: 4, soYeuCau: 4, soDat: 4, sosLevel: 0 });
    assert(g.gon === 'Checkpoint 3' && !/Progress|MT3/.test(JSON.stringify(g)), JSON.stringify(g));
    bang(d.luotViec({ group: 'score', kind: 'checkpoint', attemptNo: 3, tieuDe: 'Nhập điểm R', key: '' }), 'Checkpoint 3', 'việc chấm');
    bang(d.luotViec({ group: 'mo_ta', contextLabel: 'Checkpoint 3 · W1 DEC', tieuDe: '', key: '' }), 'Checkpoint 3', 'nhãn có sẵn');
    bang(d.caseTitle({ category: 'reading', latestAttemptNo: 3, latestAttemptKind: 'checkpoint', chuongTrinh: 'KET' }).split(' - ')[0], 'Checkpoint 3', 'tên Case');
    bang([d.nhanBaiThuong('checkpoint', 101), d.tenLoaiBai('checkpoint', 101), d.nhanBaiThuong('progress', 1), d.nhanBaiThuong('final', 2), d.tenLoaiBai('mock', 4)], ['Test', 'Test', 'Progress Test', 'Final Test', 'MT'], 'bài khác');
  });

  // ---------------------------------------------------------------- 6 · Checkpoint chưa thi ở lớp cũ
  const GV = one(`SELECT ta.user_id AS id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE c.code = 'MB PET 01' AND ta.is_core = 1 AND ta.status = 'active'`).id as number;
  const MON = ['listening', 'speaking', 'reading', 'writing'], deu = (n: number) => Object.fromEntries(MON.map((k) => [k, ky(n)]));
  const lopKet = (truoc = 9) => lam(() => intake.taoLopVaPhanCong(P.mbManager, { branchId: MB, chuongTrinh: 'KET', so: String(70 + ++so), startPeriodId: ky(-truoc),
    slots: [{ skill: null, userId: GV, isCore: true }, ...MON.map((skill) => ({ skill, userId: GV, isCore: false }))] }).id as number);
  const them = (lop: number, n: number) => lam(() => intake.commitIntake(P.admin, { classId: lop, taoViec: false, rows: Array.from({ length: n }, () => ({ fullName: `Thử D66B HV${++so}`, startWeek: tuan(-9), email: emailThu(), dob: '2012-01-01' })) })).studentIds as number[];
  const xep = (lop: number, sid: number, n: number, w: number) => lam(() => keHoach.xepMoiThuong(P.mbManager, { classId: lop, studentId: sid, kind: `cp${n}`, tuan: deu(w), force: true })).id as number;
  const luot = (sid: number) => all(`SELECT a.id, a.attempt_no so, a.class_id lop, a.status, p.week_start w FROM assessment_attempts a LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.student_id = ? AND a.kind = 'checkpoint' ORDER BY a.attempt_no`, sid);
  /** Dữ liệu cũ (trước N562): HV sang lớp mới mà lượt vẫn ở lớp cũ. */
  const sang = (sid: number, lop: number) => { chay('UPDATE enrollments SET class_id = ? WHERE student_id = ?', lop, sid); xoaNho(); };
  const chamMot = (id: number) => { chay(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, entered_by, entered_at) VALUES (?, 'reading', 10, 20, ?, ?)`, id, GV, NOW); xoaNho(); };
  const ten = (sid: number) => one('SELECT full_name n FROM students WHERE id = ?', sid).n as string;
  const chup = (ss: number[]) => JSON.stringify(ss.map((s) => [luot(s), all(`SELECT k.* FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id WHERE a.student_id = ? ORDER BY k.id`, s).map(({ updated_at: _, ...r }) => r)]));

  check('66b-6a · N562: xếp Checkpoint cho HV còn đúng lượt đó chưa thi ở lớp cũ = dời chính lượt đó sang lớp này, tuần này; HV đã có điểm giữ nguyên, ghi tên và lý do; Hoàn tác trả đúng lượt cũ', thu(() => {
    const cu = lopKet(), moi = lopKet(6), [a, b, c] = them(cu, 3), maCu = one('SELECT code FROM classes WHERE id = ?', cu).code;
    const ia = xep(cu, a, 1, -2), ib = xep(cu, b, 1, -2); chamMot(ib); chay('UPDATE attempt_skills SET deadline_override = ? WHERE attempt_id = ?', tuan(-1), ia);
    for (const s of [a, b, c]) sang(s, moi);
    const truoc = chup([a, b, c]);
    const r = lam(() => keHoach.xepCaLopDeXuat(P.mbManager, moi));
    bang([r.daLuu, r.dong.filter((x: any) => x.loi).map((x: any) => [x.ten, x.loi])], [2, [[ten(b), `Đã thi Checkpoint 1 ở lớp ${maCu}`]]], 'kết quả');
    bang(luot(a).map((x) => [x.id, x.so, x.lop, x.status]), [[ia, 1, moi, 'planned']], 'lượt cũ dời, không tạo lượt mới');
    assert(luot(a)[0].w >= T2 && luot(a)[0].w === luot(c)[0].w, `cùng tuần cả lớp: ${luot(a)[0].w}, ${luot(c)[0].w}`);
    bang(one('SELECT COUNT(deadline_override) n FROM attempt_skills WHERE attempt_id = ?', ia).n, 0, 'hạn chấm riêng của tuần cũ');
    bang(luot(b).map((x) => [x.id, x.lop, x.w]), [[ib, cu, tuan(-2)]], 'lượt có điểm giữ');
    assert(lam(() => keHoach.luoiThuong(P.mbManager, moi)).cot.some((x: any) => x.kind === 'cp1' || x.kind === 'checkpoint:1' || /1$/.test(x.kind)), 'lưới lớp mới có cột');
    lam(() => hoanTacLich.hoanTacXep(P.mbManager, r.dao)); bang(chup([a, b, c]), truoc, 'Hoàn tác');
  }));
  check('66b-6b · Xếp một HV: dời lượt chưa thi, lượt có điểm báo lý do; lượt chưa thi mang số khác ở lớp cũ theo lớp mới như lúc chuyển lớp (N562), không đánh lại số', thu(() => {
    const cu = lopKet(), moi = lopKet(6), [a, b, c] = them(cu, 3);
    const ia = xep(cu, a, 1, -2), ib = xep(cu, b, 1, -2), ic = xep(cu, c, 1, 3); chamMot(ib);
    for (const s of [a, b, c]) sang(s, moi);
    bang(xep(moi, a, 1, 1), ia, 'cùng lượt');
    bang(luot(a).map((x) => [x.so, x.lop, x.w]), [[1, moi, tuan(1)]], 'sang lớp này, tuần này');
    const e = loi(() => keHoach.xepMoiThuong(P.mbManager, { classId: moi, studentId: b, kind: 'cp1', tuan: deu(1), force: true }));
    assert(e?.status === 400 && /^Đã thi Checkpoint 1 ở lớp /.test(e.message), String(e?.message));
    bang(lam(() => standing.standingFor([b])).get(b).attemptLabel, 'Checkpoint 1', 'kết quả gần nhất');
    xep(moi, c, 2, 4);
    bang(luot(c).map((x) => [x.id === ic, x.so, x.lop, x.status, x.w]), [[true, 1, moi, 'planned', tuan(1)], [false, 2, moi, 'planned', tuan(4)]], 'lượt sót theo lớp mới');
  }));
  check('66b-6c · Câu báo sau "Xếp cả lớp": tên từng HV lỗi, gộp theo lý do; lý do có bản Anh', () => {
    bang(d.loiXepTheoLyDo([{ ten: 'A', loi: 'x' }, { ten: 'B', loi: null }, { ten: 'C', loi: 'y' }, { ten: 'D', loi: 'x' }]), [{ ten: 'A, D', loi: 'x' }, { ten: 'C', loi: 'y' }], 'gộp');
    bang(dichMau('en', 'Đã thi Checkpoint 1 ở lớp MB KET 01'), 'Already took Checkpoint 1 in class MB KET 01', 'bản Anh');
    assert(/loiXepTheoLyDo\(r\.dong\)/.test(web('modules/test/keHoach/LopKeHoach.tsx')), 'LopKeHoach chưa ghi tên HV');
  });

  // ---------------------------------------------------------------- 7 · hộp Chuyển lớp
  check('66b-7 · Hộp Chuyển lớp: KET, PET sang KET, PET ghi "Checkpoint chưa thi theo lịch lớp mới", không câu cũ; lớp thường khác giữ', thu(() => {
    const cu = lopKet(), moi = lopKet(6), [a] = them(cu, 1);
    bang(lam(() => luat.xemChuyenLop(P.mbManager, a, moi)).khiChuyen, ['Giữ khoá KET', 'Checkpoint chưa thi theo lịch lớp mới'], 'khối');
    bang(dichMau('en', 'Checkpoint chưa thi theo lịch lớp mới'), 'Untaken Checkpoints follow the new class schedule', 'bản Anh');
    assert(/khoa === 'giu' && !xemLop\.khiChuyen\.includes\(CP_THEO_LOP_MOI\)/.test(web('modules/students/ChuyenLopPanel.tsx')), 'dòng "Ngay hôm nay" còn câu cũ');
  }));

  // ---------------------------------------------------------------- 8 · hộp Xoá tài khoản
  check('66b-8 · Hộp Xoá tài khoản: số Case, PA và sang ai, đúng như khi xoá; người không có việc ở Công việc vẫn hiện; tổng "Việc đang giữ" không đổi', thu(() => {
    const co = one(`SELECT owner_user_id u, COUNT(*) n FROM sos_cases WHERE status != 'done' AND owner_user_id IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 1`);
    assert(co?.n > 0, 'dựng: cần người có Case');
    const x = lam(() => xoa.xemXoaTaiKhoan(P.admin, co.u)).viec, tong = lam(() => myWork(loadPrincipal(co.u))).summary.viec;
    bang(x.tong, tong, 'tổng việc');
    const kq = lam(() => voiXacNhan(() => xoa.xoaTaiKhoan(P.admin, co.u))).chuyen, dong = (n: string) => x.casePa.find((r: any) => r.nhan === n);
    bang([dong('Case')?.so ?? 0, dong('PA')?.so ?? 0], [kq.soCaseGiu, kq.soPa], 'Case, PA');
    for (const r of x.casePa) assert(r.so > 0 && r.den.reduce((s: number, g: any) => s + g.so, 0) === r.so, JSON.stringify(r));
    assert(x.casePa.every((r: any) => r.nhan !== 'Case' || r.den[0].ai === 'Head làm thay'), 'Case không tự đổi chủ (N140)');
    const u = nguoi(); chay(`UPDATE sos_cases SET owner_user_id = ? WHERE id = (SELECT MIN(id) FROM sos_cases WHERE status != 'done')`, u);
    bang(lam(() => xoa.xemXoaTaiKhoan(P.admin, u)).viec.casePa.map((r: any) => [r.nhan, r.den]), [['Case', [{ ai: 'Head làm thay', so: 1 }]]], 'một Case');
    bang(lam(() => xoa.xemXoaTaiKhoan(P.admin, nguoi())).viec, { tong: 0, loai: [], casePa: [] }, 'không có gì');
    assert(/d\.viec\.casePa/.test(web('modules/platform/XoaTaiKhoanPanel.tsx')), 'hộp chưa vẽ');
  }));

  // ---------------------------------------------------------------- 9 · ô GV của lớp
  check('66b-9 · Ô GV của lớp: ✕ là bỏ chọn ở Thông tin lớp; ô trống ghi "Chưa có" ở Thông tin lớp, Tạo lớp, góc Phân công GV', () => {
    const luoi = web('modules/classes/ClassCreatePanel.tsx'), khung = luoi.slice(luoi.indexOf('export function LuoiPhanCong'));
    assert(/choTrong=\{t\('Chưa có'\)\}/.test(khung) && /xBo=\{!!nhanTrong\}/.test(khung), 'LuoiPhanCong');
    assert(/nhanTrong=\{\(k\) => nhieuNguoi\[k\]\?\.join\(' · '\) \?\? t\('Chưa có'\)\}/.test(web('modules/classes/TeacherAssignPanel.tsx')), 'Thông tin lớp');
    assert(/choTrong=\{t\('Chưa có'\)\}/.test(web('modules/classes/LuoiTaoLop.tsx')), 'Tạo lớp');
    for (const f of ['modules/classes/ClassCreatePanel.tsx', 'modules/classes/LuoiTaoLop.tsx', 'modules/students/phanCongGv/OGv.tsx']) assert(!/— Chưa chọn —|Bỏ trống \(/.test(web(f)), `${f}: còn chữ cũ`);
    assert(!/hoặc Bỏ trống/.test(fs.readFileSync(path.join(REPO, 'server/src/classes/classes.ts'), 'utf8') + fs.readFileSync(path.join(REPO, 'shared/domain/phanCongGv.ts'), 'utf8')), 'câu lỗi còn "Bỏ trống"');
  });

  // ---------------------------------------------------------------- 10 · cột HV của "GVCN / BPXL nhận thông tin"
  check('66b-10 · Việc "BPXL nhận thông tin · {HV}" mà HV không còn hồ sơ: cột HV vẫn là tên HV, không phải tên việc; việc tay khác không đoán tên', thu(() => {
    const FT = one(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
    const hv = one(`SELECT s.id, s.full_name ten FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' WHERE e.class_id = ? ORDER BY s.id`, FT);
    lam(() => tl.tuyenLe(P.mbManager, 'hv_moi', { khoa: 966_001, lop: FT, hv: [hv], dong: [], tao: true }));
    const con = all(`SELECT id, assignee_user_id u FROM tasks WHERE parent_task_id = (SELECT id FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = 966001)`);
    assert(con.length > 0, 'dựng');
    const ten = (c: any) => (lam(() => myWork(loadPrincipal(c.u))).items as any[]).find((i) => i.key === `mgmt:${c.id}`)?.hocVienLienQuan;
    bang(con.map(ten), con.map(() => hv.ten), 'còn hồ sơ');
    chay('DELETE FROM task_students WHERE task_id IN (SELECT id FROM tasks WHERE id = ?1 OR parent_task_id = ?1)', one('SELECT parent_task_id p FROM tasks WHERE id = ?', con[0].id).p);
    bang(con.map(ten), con.map(() => hv.ten), 'HV đã xoá hồ sơ');
    chay('UPDATE tasks SET title = ? WHERE id = ?', 'Gọi PH · Lịch học', con[0].id);
    bang(ten(con[0]) ?? null, null, 'việc tay');
  }));
}
