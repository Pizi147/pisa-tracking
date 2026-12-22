/**
 * N330 (chủ SP 22/12): `npm run dong-chi-nhanh` — cất dữ liệu một chi nhánh ra tệp rồi xoá sạch khỏi bản chép.
 * Dữ liệu giả: chi nhánh HD của seed (GV Yến chỉ dạy HD, GV Dũng dạy CP + HD) + vài dòng dựng thêm ở `dung`. Mỗi ca cuộn lại khi xong (`thu`).
 */
import cp from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as XLSX from 'xlsx';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDongChiNhanhTests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nN330 · Đóng một chi nhánh (dong-chi-nhanh)');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { khoiPhucTaiKhoan } = await import('../platform/xoaTaiKhoan.ts');
  const pt: any = await import('../phanTich/chiNhanh.ts');
  const { xemDongChiNhanh, dongChiNhanh } = await import('../ops/dongChiNhanh.ts');

  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const so = (sql: string, ...a: unknown[]) => Number(mot(`SELECT COUNT(*) AS n FROM ${sql}`, ...a).n);
  const loiCua = (fn: () => unknown): string => { try { fn(); return ''; } catch (e: any) { return String(e?.message ?? e); } };
  const tam = fs.mkdtempSync(path.join(os.tmpdir(), 'dong-cn-'));
  let lan = 0;
  /** Thư mục lưu trữ mới cho mỗi ca; ghi trong một giao dịch rồi cuộn lại. */
  const thu = (fn: (luu: string) => void) => {
    const luu = path.join(tam, String(++lan));
    fs.mkdirSync(luu);
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(luu); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const HD = mot(`SELECT id FROM branches WHERE code = 'HD'`).id as number;
  const CP = mot(`SELECT id FROM branches WHERE code = 'CP'`).id as number;
  const LUC = '2026-09-01T02:00:00.000Z';
  const them = (bang: string, o: Record<string, unknown>) => Number(conn.prepare(`INSERT INTO ${bang} (${Object.keys(o).join(', ')}) VALUES (${Object.keys(o).map(() => '?').join(', ')})`).run(...Object.values(o)).lastInsertRowid);
  const bangCo = hang(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'`).map((x) => x.name as string);
  const demHet = () => JSON.stringify(bangCo.map((b) => [b, so(`"${b}"`)]));
  const GV = (ma: string) => mot(`SELECT DISTINCT u.id FROM users u JOIN teacher_assignments ta ON ta.user_id = u.id JOIN classes c ON c.id = ta.class_id
    WHERE u.status = 'active' AND c.branch_id = ?1 AND ${ma === 'chi' ? 'NOT' : ''} EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.status = 'active' AND r.branch_id IS NOT ?1)`, HD).id as number;
  const gvHai = GV('hai'), gvChi = GV('chi');

  /** Thêm: vi phạm, chuông, nhật ký, việc chỉ gắn HV đóng, việc gắn HV hai chi nhánh, việc của chi nhánh, việc chi nhánh khác. */
  const dung = () => {
    const hv = mot('SELECT s.id, s.full_name AS ten, e.class_id AS lop FROM students s JOIN enrollments e ON e.student_id = s.id JOIN sos_cases c ON c.student_id = s.id WHERE s.branch_id = ? ORDER BY s.id LIMIT 1', HD)
      ?? mot('SELECT s.id, s.full_name AS ten, e.class_id AS lop FROM students s JOIN enrollments e ON e.student_id = s.id WHERE s.branch_id = ? ORDER BY s.id LIMIT 1', HD);
    const hvCp = mot('SELECT id FROM students WHERE branch_id = ? ORDER BY id LIMIT 1', CP).id as number;
    hv.ten = 'Mai Riêng Một';   // seed có HV trùng tên ở chi nhánh khác — tên trùng thì nhật ký mồ côi được giữ
    conn.prepare('UPDATE students SET full_name = ? WHERE id = ?').run(hv.ten, hv.id);
    const luot = mot('SELECT id FROM assessment_attempts WHERE student_id = ? LIMIT 1', hv.id).id as number;
    const lopTen = mot('SELECT code FROM classes WHERE id = ?', hv.lop).code as string;
    const vp = them('violations', { student_id: hv.id, class_id: hv.lop, category: 'bai_tap', occurred_on: '2026-09-01', reported_on: '2026-09-01', reported_by: gvChi, description: 'Không nộp bài', created_at: LUC });
    const viec = (ma: string, cn: number | null, o: Record<string, unknown> = {}) => them('tasks', { code: `DCN-${ma}`, title: `Việc ${ma}`, branch_id: cn, created_by: P.admin.userId, created_at: LUC, ...o });
    const gan = (task: number, sid: number) => them('task_students', { task_id: task, student_id: sid, created_at: LUC });
    const v = {
      chi: viec('chi', CP), chung: viec('chung', HD, { class_id: hv.lop }), chungLop: viec('chungLop', null, { class_id: hv.lop }), cuaCn: viec('cn', HD), khac: viec('khac', CP), con: 0,
    };
    v.con = viec('con', null, { parent_task_id: v.chi });
    gan(v.chi, hv.id); gan(v.chung, hv.id); gan(v.chung, hvCp); gan(v.chungLop, hv.id); gan(v.chungLop, hvCp); gan(v.khac, hvCp);
    for (const [loai, id] of [['van_hanh', v.cuaCn], ['van_hanh', v.khac], ['sos', luot], ['bo_sung_ho_so', hv.id]] as const) them('viec_theo_doi', { loai, ref_id: id, user_id: P.admin.userId, nguon: 'tay', luc: LUC });
    const tin = (o: Record<string, unknown>) => them('notifications', { user_id: P.admin.userId, kind: 'thu', title: 'Tin thử', dedup_key: `dcn:${++lan}`, created_at: LUC, ...o });
    const tinMat = [tin({ entity_type: 'student', entity_id: hv.id }), tin({ entity_type: 'classes', entity_id: hv.lop }), tin({ duong: `/hoc-vien/${hv.id}?tab=y-thuc` }), tin({ duong: `/cong-viec?viec=${encodeURIComponent(`score:${hv.lop}|mock|p1|u2`)}` }),
      tin({ title: `Lớp ${lopTen} thiếu GV` }), tin({ dedup_key: `gv:van_hanh:${v.cuaCn}:giao:1` })];
    const tinCon = [tin({ entity_type: 'student', entity_id: hvCp }), tin({ entity_type: 'task', entity_id: v.khac })];
    const nk = (o: Record<string, unknown>) => Number(conn.prepare('INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(P.admin.userId, o.action ?? 'thu', o.loai, o.id ?? null, o.nhan ?? null, null, o.sau ?? null, LUC).lastInsertRowid);
    const nkMat = [nk({ loai: 'violation', id: vp }), nk({ loai: 'class', id: hv.lop }), nk({ loai: 'attempt', id: luot }), nk({ loai: 'users', id: gvHai, nhan: 'Phân công Hải Dương' }), nk({ loai: 'meeting_phan', id: 999999, nhan: `Xếp lịch họp · ${hv.ten}` })];
    const nkCon = [nk({ loai: 'student', id: hvCp }), nk({ loai: 'users', id: gvHai }), nk({ loai: 'meeting_phan', id: 999999, nhan: `Xếp lịch họp · ${mot('SELECT full_name AS ten FROM students WHERE id = ?', hvCp).ten}` })];
    conn.prepare('UPDATE users SET requested_branches = ? WHERE id = ?').run('["CP","HD"]', gvHai);
    them('thung_rac', { loai: 'case', doi_tuong_id: 999999, nhan: 'Case cũ', hoc_vien_id: hv.id, du_lieu: '{}', xoa_luc: LUC });
    them('attachments', { owner_type: 'violation', owner_id: vp, kind: 'file', url: 'violation/thu.pdf', display_name: 'thu.pdf', uploaded_by: gvChi, created_at: LUC });
    return { hv, hvCp, luot, v, tinMat, tinCon, nkMat, nkCon };
  };
  /** Dữ liệu các chi nhánh khác, đọc bằng câu riêng (không qua lõi). */
  const khac = () => JSON.stringify([
    hang('SELECT * FROM students WHERE branch_id IS NOT ? ORDER BY id', HD), hang('SELECT * FROM classes WHERE branch_id IS NOT ? ORDER BY id', HD).map((c) => ({ ...c, previous_class_id: 0 })),
    ...['assessment_attempts', 'sos_cases', 'enrollments', 'learning_cycles', 'violations', 'discipline_measures', 'journey_events']
      .map((b) => hang(`SELECT id FROM ${b} WHERE student_id IN (SELECT id FROM students WHERE branch_id IS NOT ?) ORDER BY id`, HD)),
    hang('SELECT s.* FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id JOIN students h ON h.id = a.student_id WHERE h.branch_id IS NOT ? ORDER BY s.id', HD),
    hang('SELECT khoa FROM nghia_vu WHERE chi_nhanh IS NOT ? ORDER BY khoa', HD),
  ]);
  const phanTich = () => { xoaNho(); return JSON.stringify(['ft', 'thuong'].map((ct) => { try { return pt.chiNhanhV2(P.admin, { branchId: CP, ct, tu: '2026-01-01', den: '2026-12-31' }); } catch (e: any) { return String(e?.message); } })); };

  check('DCN-1 · xem trước: đúng số lớp / HV / Test / việc / người, liệt kê HV; không ghi gì', () => thu(() => {
    dung();
    const truoc = demHet(), ghi = mot('SELECT total_changes() AS n').n;
    const x = xemDongChiNhanh('hd')!;
    assert(mot('SELECT total_changes() AS n').n === ghi && demHet() === truoc, 'xem trước đã ghi vào DB');
    assert(x.ma === 'HD' && x.ten === 'Hải Dương', JSON.stringify([x.ma, x.ten]));
    assert(x.so.lop === so('classes WHERE branch_id = ?', HD) && x.so.test === so('assessment_attempts a JOIN students s ON s.id = a.student_id WHERE s.branch_id = ?', HD), JSON.stringify(x.so));
    assert(x.hocVien.length === so('students WHERE branch_id = ?', HD) && x.hocVien.every((h) => h.ma && h.ten), 'danh sách HV');
    const chiODay = so(`(SELECT r.user_id FROM user_roles r JOIN users u ON u.id = r.user_id WHERE r.status = 'active' AND u.status = 'active' GROUP BY r.user_id HAVING MIN(COALESCE(r.branch_id, 0) = ?1) = 1)`, HD);
    const oDay = so(`(SELECT DISTINCT r.user_id FROM user_roles r JOIN users u ON u.id = r.user_id WHERE r.status = 'active' AND u.status = 'active' AND r.branch_id = ?)`, HD);
    assert(chiODay > 0 && x.so.nguoiKhoa === chiODay && x.so.nguoiGiu === oDay - chiODay, `người: ${JSON.stringify(x.so)} ≠ ${chiODay} / ${oDay}`);
    assert(!x.cheo.length, `seed không có dữ liệu chéo: ${JSON.stringify(x.cheo)}`);
    assert(x.bang.find((b) => b.bang === 'students')?.dong === x.hocVien.length && x.bang.some((b) => b.bang === 'branches' && b.dong === 1), 'số dòng từng bảng');
    assert(xemDongChiNhanh('XX') === null, 'mã lạ → không có chi nhánh');
  }));

  check('DCN-2 · --lam: hai tệp đủ dòng; mọi thứ của chi nhánh đi hết; chi nhánh khác + Phân tích y nguyên; lần hai = không có chi nhánh', () => thu((luu) => {
    const d = dung();
    const truoc = khac(), pt0 = phanTich(), tenLop = hang('SELECT id, code FROM classes WHERE branch_id = ?', HD), hvMat = hang('SELECT id FROM students WHERE branch_id = ?', HD).map((x) => x.id as number);
    const r = dongChiNhanh('HD', luu)!;
    xoaNho();

    assert(/^hai-duong-\d{4}-\d{2}-\d{2}$/.test(path.basename(r.thuMuc)), r.thuMuc);
    assert(fs.existsSync(path.join(r.thuMuc, 'pisa-truoc-khi-dong-HD.sqlite')), 'thiếu bản đầy đủ');
    const wb = XLSX.read(fs.readFileSync(path.join(r.thuMuc, 'HD-du-lieu.xlsx')));
    assert(wb.SheetNames[0] === 'Tóm tắt' && wb.SheetNames.includes('Tệp'), wb.SheetNames.join(','));
    const trang = (ten: string) => XLSX.utils.sheet_to_json(wb.Sheets[ten], { header: 1 }) as any[][];
    for (const b of r.bang) if (b.bang !== 'demo_sessions') assert(trang(b.bang).length - 1 === b.dong, `trang ${b.bang}: ${trang(b.bang).length - 1} ≠ ${b.dong}`);
    assert(JSON.stringify(trang('Tóm tắt')).includes(d.hv.ten) && JSON.stringify(trang('Tệp')).includes('violation/thu.pdf'), 'Tóm tắt có HV, Tệp có đường dẫn');

    assert(!so('branches WHERE id = ?', HD) && !so('students WHERE id IN (SELECT value FROM json_each(?))', JSON.stringify(hvMat)), 'còn chi nhánh / HV');
    for (const b of bangCo) for (const c of hang(`PRAGMA table_info("${b}")`).map((x) => x.name as string)) {
      if (['branch_id', 'chi_nhanh', 'chi_nhanh_id', 'cn', 'noi_day_branch_id'].includes(c)) assert(!so(`"${b}" WHERE ${c} = ?`, HD), `${b}.${c} còn chi nhánh`);
      if (['class_id', 'lop_id', 'lop', 'lop_nguon_id', 'lop_dich_id', 'previous_class_id'].includes(c)) assert(!so(`"${b}" WHERE ${c} IN (SELECT value FROM json_each(?))`, JSON.stringify(tenLop.map((l) => l.id))), `${b}.${c} còn lớp`);
      if (['student_id', 'hoc_vien_id', 'hoc_vien', 'hv_id'].includes(c)) assert(!so(`"${b}" WHERE ${c} IN (SELECT value FROM json_each(?))`, JSON.stringify(hvMat)), `${b}.${c} còn HV`);
    }
    assert(!conn.prepare('PRAGMA foreign_key_check').all().length, 'khoá ngoại hỏng');
    for (const chu of ['Hải Dương', ...tenLop.map((l) => l.code as string)]) {
      assert(!so(`notifications WHERE title || COALESCE(body, '') LIKE '%' || ? || '%'`, chu) && !so(`audit_logs WHERE COALESCE(entity_label, '') || COALESCE(before_json, '') || COALESCE(after_json, '') LIKE '%' || ? || '%'`, chu), `chuông / nhật ký còn "${chu}"`);
    }
    const con = (bang: string, ids: number[]) => so(`${bang} WHERE id IN (SELECT value FROM json_each(?)) AND created_at = ?`, JSON.stringify(ids), LUC);
    assert(con('notifications', d.tinMat) === 0 && con('notifications', d.tinCon) === d.tinCon.length, `chuông: ${con('notifications', d.tinMat)} / ${con('notifications', d.tinCon)}`);
    assert(con('audit_logs', d.nkMat) === 0 && con('audit_logs', d.nkCon) === d.nkCon.length, `nhật ký: ${con('audit_logs', d.nkMat)} / ${con('audit_logs', d.nkCon)}`);
    assert(so('viec_theo_doi WHERE luc = ?', LUC) === 1, 'theo dõi: chỉ còn của việc chi nhánh khác');
    assert(!so('thung_rac WHERE nhan = ?', 'Case cũ'), 'thùng rác còn');
    assert(mot('SELECT requested_branches AS r FROM users WHERE id = ?', gvHai).r === '["CP"]', 'mã HD ở chi nhánh xin');

    assert(khac() === truoc, 'dữ liệu chi nhánh khác đổi');
    assert(phanTich() === pt0, 'Phân tích chi nhánh khác đổi');
    assert(xemDongChiNhanh('HD') === null && dongChiNhanh('HD', luu) === null, 'lần hai');
  }));

  check('DCN-3 · việc: chỉ gắn HV đóng thì đi cả cây; gắn HV hai chi nhánh thì còn, chỉ gỡ HV đóng, sang chi nhánh HV còn lại', () => thu((luu) => {
    const { v, hvCp } = dung();
    dongChiNhanh('HD', luu);
    const co = (id: number) => mot('SELECT branch_id AS cn, class_id AS lop FROM tasks WHERE id = ?', id);
    assert(!co(v.chi) && !co(v.con) && !co(v.cuaCn), 'việc của chi nhánh đóng / chỉ gắn HV đóng còn');
    assert(co(v.khac)?.cn === CP, 'việc chi nhánh khác');
    assert(co(v.chung)?.cn === CP && co(v.chung).lop === null, `việc chung: ${JSON.stringify(co(v.chung))}`);
    assert(co(v.chungLop)?.cn === CP && co(v.chungLop).lop === null, `việc chung lấy chi nhánh từ lớp: ${JSON.stringify(co(v.chungLop))}`);
    assert(JSON.stringify(hang('SELECT student_id AS s FROM task_students WHERE task_id = ?', v.chung)) === JSON.stringify([{ s: hvCp }]), 'việc chung còn đúng HV chi nhánh kia');
  }));

  check('DCN-4 · người: dạy hai chi nhánh giữ tài khoản + lớp kia, mất vai; chỉ dạy ở đây thì khoá, khôi phục được; Quản trị không khoá', () => thu((luu) => {
    dung();
    them('user_roles', { user_id: P.admin.userId, role_id: mot(`SELECT id FROM roles WHERE key = 'manager'`).id, branch_id: HD, status: 'active', created_at: LUC });
    const lopKia = so(`teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id = ? AND ta.status = 'active' AND c.branch_id = ?`, gvHai, CP);
    assert(lopKia > 0, 'seed: GV hai chi nhánh phải có lớp ở CP');
    const email = mot('SELECT email FROM users WHERE id = ?', gvChi).email;
    dongChiNhanh('HD', luu);
    xoaNho();
    const tt = (id: number) => mot('SELECT status FROM users WHERE id = ?', id).status;
    assert(tt(gvHai) === 'active' && tt(P.admin.userId) === 'active', 'khoá nhầm người');
    assert(loadPrincipal(gvHai).grants.every((g: any) => g.branchId !== HD) && loadPrincipal(gvHai).grants.some((g: any) => g.branchId === CP), 'vai GV hai chi nhánh');
    assert(so(`teacher_assignments WHERE user_id = ? AND status = 'active'`, gvHai) === lopKia, 'lớp kia của GV hai chi nhánh');
    assert(tt(gvChi) === 'deleted', 'GV chỉ dạy ở đây phải khoá');
    khoiPhucTaiKhoan(P.admin, gvChi);
    assert(tt(gvChi) === 'active' && mot('SELECT email FROM users WHERE id = ?', gvChi).email === email, 'khôi phục tài khoản');
  }));

  check('DCN-5 · HV chi nhánh khác từng học lớp ở đây → xem trước nêu rõ, --lam dừng, chưa tạo tệp nào', () => thu((luu) => {
    const { hv, hvCp } = dung();
    them('enrollments', { student_id: hvCp, class_id: hv.lop, status: 'transferred', started_at: '2026-07-01', created_at: LUC });
    const truoc = demHet();
    assert(xemDongChiNhanh('HD')!.cheo.some((c) => c.bang === 'enrollments' && c.dong === 1), 'xem trước phải nêu ghi danh chéo');
    assert(/chi nhánh khác/.test(loiCua(() => dongChiNhanh('HD', luu))), 'phải dừng');
    assert(demHet() === truoc && !fs.readdirSync(luu).length, 'đã xoá / đã ghi tệp');
  }));

  check('DCN-8 · người chỉ có vai ở đây nhưng còn được phân công lớp chi nhánh khác → xem trước nêu, --lam dừng', () => thu((luu) => {
    dung();
    them('teacher_assignments', { user_id: gvChi, class_id: mot('SELECT id FROM classes WHERE branch_id = ? ORDER BY id LIMIT 1', CP).id, skill: 'reading', status: 'active', effective_from: '2026-07-01', created_at: LUC });
    const truoc = demHet();
    assert(xemDongChiNhanh('HD')!.cheo.some((c) => c.bang === 'teacher_assignments' && c.dong === 1), 'xem trước phải nêu');
    assert(/chi nhánh khác/.test(loiCua(() => dongChiNhanh('HD', luu))) && demHet() === truoc, 'phải dừng');
  }));

  check('DCN-6 · tệp Excel ghi dở, bản .sqlite hỏng, thư mục đã có, hoặc xoá lỗi giữa chừng → không mất dòng nào', () => thu((luu) => {
    dung();
    const truoc = demHet(), goc = fs.writeFileSync;
    (fs as any).writeFileSync = (f: any, d: any, ...a: any[]) => goc(f, String(f).endsWith('.xlsx') ? d.slice(0, d.length >> 1) : d, ...a);
    try { assert(/Excel/.test(loiCua(() => dongChiNhanh('HD', luu))), 'Excel dở phải dừng'); } finally { (fs as any).writeFileSync = goc; }
    assert(demHet() === truoc && !fs.readdirSync(luu).length, 'Excel dở: đã xoá dòng / còn tệp dở');

    const chep = fs.copyFileSync;
    (fs as any).copyFileSync = (tu: any, den: any, ...a: any[]) => { chep(tu, den, ...a); goc(den, Buffer.alloc(fs.statSync(den).size)); };   // đủ byte, hỏng nội dung
    let hong = '';
    try { hong = loiCua(() => dongChiNhanh('HD', luu)); } finally { (fs as any).copyFileSync = chep; }
    assert(/\.sqlite/.test(hong) && demHet() === truoc && !fs.readdirSync(luu).length, `bản .sqlite hỏng phải dừng: ${hong}`);

    conn.exec(`CREATE TRIGGER dcn_loi BEFORE DELETE ON branches BEGIN SELECT RAISE(ABORT, 'lỗi thử'); END`);
    const e = loiCua(() => dongChiNhanh('HD', luu));
    assert(/lỗi thử/.test(e) && demHet() === truoc, `lỗi giữa chừng phải trả lại hết: ${e}`);
    conn.exec('DROP TRIGGER dcn_loi');
    assert(fs.readdirSync(luu).length === 1 && /đã có/i.test(loiCua(() => dongChiNhanh('HD', luu))) && demHet() === truoc, 'thư mục đã có thì từ chối');
  }));

  check('DCN-7 · dòng lệnh: có biến Turso, thiếu PISA_DB, tệp không có, hoặc --lam thiếu LUU_TRU_DIR → từ chối trước khi mở database', () => {
    const chay = (env: Record<string, string>, ...a: string[]) => {
      const { TURSO_DATABASE_URL: _u, TURSO_AUTH_TOKEN: _t, PISA_DB: _d, LUU_TRU_DIR: _l, ...sach } = process.env;
      const r = cp.spawnSync(process.execPath, [fileURLToPath(new URL('../ops/runDongChiNhanh.js', import.meta.url)), ...a], { env: { ...sach, ...env } as any, encoding: 'utf8', timeout: 60_000 });
      return { ma: r.status, chu: r.stdout + r.stderr };
    };
    const khong = path.join(tam, 'khong-co.sqlite');
    for (const [ten, r, chu] of [
      ['Turso', chay({ TURSO_DATABASE_URL: 'libsql://x.invalid', PISA_DB: khong }, 'HD'), /TURSO_DATABASE_URL/],
      ['thiếu PISA_DB', chay({}, 'HD'), /PISA_DB/],
      ['tệp không có', chay({ PISA_DB: khong }, 'HD'), /không có tệp/i],
      ['thiếu LUU_TRU_DIR', chay({ PISA_DB: khong }, 'HD', '--lam'), /LUU_TRU_DIR/],
      ['thiếu mã', chay({ PISA_DB: khong }), /Cách gõ/],
    ] as const) assert(r.ma === 1 && chu.test(r.chu), `${ten}: ${r.ma} ${r.chu}`);
    assert(!fs.existsSync(khong), 'đã tạo database mới');
  });
  try { fs.rmSync(tam, { recursive: true, force: true }); } catch { /* Windows còn giữ tệp: thư mục tạm của máy */ }
}
