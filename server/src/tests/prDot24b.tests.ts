/**
 * PHÉP KIỂM ĐỢT 24b — gom lỗi nhỏ trên màn (docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md; N401 ④ ⑥ ⑦ ⑫).
 * Phần web đọc nguồn (mẫu `prDot22c`), phần máy chủ chạy hàm thật trên DB phép kiểm.
 */
import fs from 'node:fs';
import path from 'node:path';
import { dichMau, dichSang } from '../../../shared/i18n/index.ts';

export async function runPrDot24bTests(t: any) {
  const { check, assert } = t;
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  console.log('\nĐỢT 24b — lỗi nhỏ trên màn');

  check('24B-④ · Duyệt đề xuất chuyển lớp: bấm Duyệt là lưu, không mở hộp thứ hai; bảng ở panel lấy đúng danh sách việc máy chủ dựng', () => {
    const s = doc('web/src/modules/students/ChuyenLopPanel.tsx');
    assert(/if \(!duyet && viecGiao\.length && daHoi\.current\?\.viec !== viec\) \{[^\n]*\n\s*hop\.mo\(/.test(s), 'hộp chỉ mở khi KHÔNG phải duyệt');
    const kh = s.slice(s.indexOf('function SeGiao('), s.indexOf('export type DuyetDeXuat'));
    assert(/xepViecSeGiao\(/.test(kh) && /nguoiNhan\(/.test(kh), 'bảng vẽ từ danh sách việc thật (cùng thứ tự, cùng cách ghi tên với hộp)');
    assert(/<SeGiao thuc=\{!!duyet\}/.test(s), 'chỉ panel duyệt đổi; panel tự quyết giữ bảng cũ + hộp');
  });

  check('24B-⑦ · Nút đếm giây của hai hộp giao việc ghi "· 5s", không "(5)"', () => {
    for (const f of ['web/src/ui/HopGiaoViec.tsx', 'web/src/modules/classes/HopLuuPhanCong.tsx']) {
      const s = doc(f);
      assert(s.includes('` · ${con}s`') && !s.includes('(${con})'), f);
    }
  });

  check('24B-7 · Tin cảm xúc / bình luận của Case: cuộn tới dòng trong khối của mình, không lấy dòng đầu tiên của cả trang (bản nền)', () => {
    const s = doc('web/src/modules/congViec/BinhLuanViec.tsx');
    assert(!s.includes('document.getElementById(`bl-${to}`)'), 'tìm cả trang → trúng bản nền');
    assert(s.includes('khoi.current?.querySelector(`#bl-${to}`)?.scrollIntoView('), 'tìm trong khối');
  });

  check('24B-4 · Câu lỗi rồi "Chữ còn nguyên.": đúng MỘT dấu chấm giữa hai câu (câu hết phiên không có dấu chấm, câu máy chủ có)', () => {
    const { noiCau } = t.dm;
    assert(noiCau('Bạn cần đăng nhập lại để lưu', 'Chữ còn nguyên.') === 'Bạn cần đăng nhập lại để lưu. Chữ còn nguyên.', 'thiếu dấu chấm');
    assert(noiCau('Không lưu được. ', 'Chữ còn nguyên.') === 'Không lưu được. Chữ còn nguyên.', 'hai dấu chấm');
    for (const f of ['web/src/modules/congViec/BinhLuanViec.tsx', 'web/src/modules/congViec/KhoiEmBaoPh.tsx'])
      assert(/noiCau\([^)]*t\('Chữ còn nguyên\.'\)\)/.test(doc(f)), f);
  });

  check('24B-⑥ · Ô hạn có giờ thì ghi giờ: hồ sơ HV, tab Ý thức, Trao đổi với PH; không còn chỗ chỉ tô màu theo giờ mà giấu giờ', () => {
    const quet = (d: string): string[] => fs.readdirSync(path.join(process.cwd(), d), { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? quet(`${d}/${x.name}`) : /\.tsx?$/.test(x.name) ? [`${d}/${x.name}`] : []));
    const con = quet('web/src').filter((f) => doc(f).includes('gioMau'));
    assert(!con.length, `còn giấu giờ: ${con.join(', ')}`);
    assert(/function HanO\([\s\S]{0,400}<GioHan gio=\{gio\} \/>/.test(doc('web/src/modules/yThuc/NhomYThucLop.tsx')), 'dòng tab Ý thức của lớp');
    assert(/ngayNgan\(y\.han\)\}<GioHan gio=\{y\.gio\} \/>/.test(doc('web/src/modules/yThuc/TraLai.tsx')), 'dải Chờ GV sửa ở Trao đổi với PH');
  });

  check('24B-11 · Công việc: tìm tên HV ra cả dòng nhiều HV (Nhập điểm, Chấm Speaking, Bàn giao, dòng gộp Case / Trao đổi với PH)', () => {
    const { khopTimViec } = t.dm;
    const lop = { studentName: 'Lớp MB FT 101', classCode: 'MB FT 101', tieuDe: 'Nhập điểm Listening', tenHv: ['Đỗ Thử Một', 'Lê Thử Hai'] };
    assert(khopTimViec(lop, 'do thu mot') && !khopTimViec(lop, 'thu ba'), 'dòng Nhập điểm một lớp');
    assert(khopTimViec({ studentName: 'W3 SEP', classCode: 'MB FOU 12', tieuDe: 'Nhập điểm', con: [{ conTen: 'Nhập điểm Reading', classCode: null, tenHv: ['Lê Thử Hai'] }] }, 'thu hai'), 'dòng gộp: tên nằm ở việc con');
    assert(khopTimViec({ studentName: 'Lớp MB FT 101', classCode: null, tieuDe: 'Mô tả Case', con: [{ conTen: 'Lê Thử Hai', classCode: null }] }, 'thu hai'), 'dòng gộp Case');
    assert(khopTimViec({ studentName: 'Hồ sơ học viên', classCode: null, tieuDe: 'Bổ sung hồ sơ', emBoSung: [{ ten: 'Lê Thử Hai' }] }, 'thu hai'), 'Bổ sung hồ sơ');
    assert(/khopTimViec\(it, tim\)/.test(doc('web/src/modules/congViec/HoTroHocVienTab.tsx')), 'Công việc dùng hàm này');
  });

  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  check('24B-11 · Máy chủ: mọi dòng việc nhiều HV gửi đủ tên (`tenHv` khớp `emIds`) cho ô tìm — mọi người dùng mẫu', () => {
    const thay = new Set<string>(); const sai: string[] = [];
    for (const u of t.conn.prepare(`SELECT id FROM users WHERE status = 'active'`).all() as { id: number }[]) {
      const p = loadPrincipal(u.id); if (!p) continue;
      for (const it of (myWork(p, {}).dong as any[]).flatMap((x) => [x, ...(x.con ?? [])])) {
        if (it.studentId != null || it.con || it.emBoSung) continue;
        if (it.key === 'score:cham-speaking|cc') { thay.add('cham'); if (it.tenHv?.length !== it.count) sai.push(it.key); continue; }
        if (!it.emIds) continue;
        thay.add(it.group);
        if (it.tenHv?.length !== it.emIds.length) sai.push(`${it.key}: ${it.tenHv?.length ?? 0}/${it.emIds.length}`);
      }
    }
    assert(['score', 'cham', 'ban_giao', 'missing_data', 'chot_len_ft'].every((g) => thay.has(g)), `dữ liệu mẫu có đủ loại: ${[...thay]}`);
    assert(!sai.length, [...new Set(sai)].slice(0, 8).join(' · '));
  });

  check('24B-⑫ · Tìm HV không có trong lớp của mình nhưng có ở lớp khác: một dòng (chữ + nút), không khung trống cao; nút cũ còn đủ', () => {
    const s = doc('web/src/modules/students/StudentsPage.tsx');
    assert(!/<Empty title=\{[^\n]*Không có trong lớp của bạn/.test(s), 'vẫn là khung trống cao');
    assert(/data\.lopKhac \? \(\s*<div className="flex [^"]*">\s*<span[^>]*>\{t\('Không có trong lớp của bạn'\)\}<\/span>\s*\{nutTim\}/.test(s), 'một dòng chữ + nút');
    for (const n of ['Tìm ở Mọi chi nhánh', 'Tìm ở Lớp thường', 'Tìm ở Fast Track', 'Bỏ tìm']) assert(s.includes(`t('${n}')`), n);
  });

  const violationSvc: any = await import('../yThuc/violations.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  check('24B-12 · Sửa vi phạm có Hoàn tác: trả đúng nội dung cũ (nhóm, môn, ngày, chữ, Vi phạm / Nhắc nhở); người khác đã sửa tiếp thì 409, không ghi đè', () => {
    const v = t.conn.prepare(`SELECT id FROM violations WHERE chi_nhac = 0 AND id NOT IN (SELECT violation_id FROM measure_violations) ORDER BY id LIMIT 1`).get() as { id: number };
    const xem = () => { xoaNho(); const d = violationSvc.violationDetail(t.P.admin, v.id); return d.violation ?? d; };
    const doc1 = () => { const x = xem(); return [x.ten, x.moTa, x.categories, x.skills, x.occurredOn, !!x.chiNhac, t.conn.prepare('SELECT han_xu_ly AS h FROM violations WHERE id = ?').get(v.id).h]; };
    t.conn.exec('BEGIN IMMEDIATE');
    try {
      xoaNho();
      const x = xem(), truoc = JSON.stringify(doc1());
      const cu = { categories: x.categories, skills: x.skills, occurredOn: x.occurredOn, ten: x.ten, description: x.moTa, chiNhac: !!x.chiNhac };
      const sua = { categories: ['homework', 'other'], skills: ['reading'], occurredOn: t.addDays(x.occurredOn, -1), ten: 'Nội dung mới', description: 'Mô tả mới', chiNhac: true };
      const m = violationSvc.editViolation(t.P.admin, v.id, { ...sua, capNhatLuc: x.updatedAt ?? x.createdAt });
      assert(JSON.stringify(doc1()) !== truoc, 'lần sửa phải đổi dữ liệu');
      violationSvc.editViolation(t.P.admin, v.id, { ...cu, capNhatLuc: m.updatedAt! }); xoaNho();
      assert(JSON.stringify(doc1()) === truoc, `Hoàn tác: ${JSON.stringify(doc1())} ≠ ${truoc}`);
      const b1 = violationSvc.editViolation(t.P.admin, v.id, { ten: 'Lần một' });
      violationSvc.editViolation(t.P.mbManager, v.id, { ten: 'Người khác sửa' });
      const giu = JSON.stringify(doc1()); let loi: any = null;
      try { violationSvc.editViolation(t.P.admin, v.id, { ...cu, capNhatLuc: b1.updatedAt! }); } catch (e) { loi = e; }
      assert(loi?.status === 409 && JSON.stringify(doc1()) === giu, 'người khác đã sửa: phải 409, không ghi đè');
      assert(Array.isArray(loi.details?.categories) && loi.details?.chiNhac === false, 'bản mới kèm đủ nhóm + loại (gốc để Hoàn tác khi lưu lại sau 409)');
    } finally { t.conn.exec('ROLLBACK'); xoaNho(); }
    const s = doc('web/src/modules/yThuc/RecordViolationPanel.tsx');
    assert(/toast\.hoanTac\(t\('Đã lưu vi phạm'\), \(\) => void hoanTacSua\(violation\.id, cu, banMoi, anhVua\)/.test(s), 'nút Hoàn tác sau khi sửa');
    assert(/\.\.\.cu, capNhatLuc: banVuaLuu/.test(s), 'Hoàn tác gửi kèm phiên bản vừa lưu');
  });

  check('24B-13 · Thông tin lớp: mở ô GV (hoặc Tuần khai giảng) mà chưa đổi gì thì ✕ không hỏi "Bỏ chữ đang gõ?"; đổi thật thì vẫn hỏi', () => {
    const { daDoiPhanCong } = t.dm; const gop = ['listening', 'reading', 'grammar_vocab'];
    const goc = { gvcn: 7, listening: 7, reading: 7, grammar_vocab: 7, pronunciation: 9 };
    assert(!daDoiPhanCong(goc, { gvcn: 7, 'gop-fou': 7, pronunciation: 9 }, gop), 'vừa mở, ô gộp FOU');
    assert(!daDoiPhanCong(goc, { ...goc }, gop) && !daDoiPhanCong({ gvcn: 7 }, { gvcn: 7, speaking: '' }, null), 'chỉ bấm Tách từng môn; ô vốn trống');
    assert(daDoiPhanCong(goc, { gvcn: 8, 'gop-fou': 7, pronunciation: 9 }, gop) && daDoiPhanCong(goc, { gvcn: 7, 'gop-fou': 7, pronunciation: '' }, gop), 'đổi người / bỏ người');
    assert(daDoiPhanCong({ listening: 7 }, { 'gop-fou': 7 }, gop), 'gộp lại làm môn đang trống có người');
    assert(/<PhanThongTin tieuDe=\{t\('Phân công'\)\}[^\n]*daDoi=\{daDoiPhanCong\(banDau\.current, chon, fou\.gop\)\}/.test(doc('web/src/modules/classes/TeacherAssignPanel.tsx')), 'phần Phân công');
    assert(/daDoi=\{touched\}/.test(doc('web/src/modules/classes/ClassProgressPanel.tsx')), 'phần Tuần khai giảng / Lịch Test');
  });

  check('24B-14 · Hình: ✓ đã lưu đứng cạnh ô điểm ở trang một lượt Test; chữ tắt bỏ phần trong ngoặc; Phụ trách Case có ảnh', () => {
    const { chuDauTen } = t.dm;
    assert(chuDauTen('Lê Thu Hà') === 'TH' && chuDauTen('Trần Phong (bạn)') === 'TP' && chuDauTen('Trang (bạn)') === 'T' && chuDauTen('') === '?' && chuDauTen(null) === '?', 'chữ tắt');
    /* `DauO` không `lon` neo tuyệt đối: ô cha không `relative` thì ✓ bay lên góc trang. */
    const luot = doc('web/src/modules/fasttrack/LuotThuongPage.tsx');
    assert((luot.match(/<DauO/g) ?? []).length === 1 && luot.includes('<DauO lon '), 'trang một lượt: dấu nằm cạnh ô');
    assert(/<GiaTriSua kieu="chon" nhan=\{t\('Đổi người phụ trách'\)\}[^\n]*\n\s*<NguoiAnh id=\{data\.ownerUserId\}/.test(doc('web/src/modules/cases/CasePanel.tsx')), 'ảnh ở Phụ trách của Case');
  });

  check('24B-15 · Chữ: không "Case Case", không "GVCN: GVCN…"; dòng việc con ghi tên việc; bản Anh "1 time", nhóm vi phạm có dịch', () => {
    const loi = t.dm.kiemPhanCong('FT', t.dm.ENTRY_SKILLS, [{ userId: 1, skill: null, isCore: true }, { userId: 2, skill: 'listening', isCore: false }]);
    assert(loi[0].khoa === 'gvcn' && !/^GVCN/.test(loi[0].lyDo), `mọi nơi đều ghép "GVCN: " phía trước: ${loi[0].lyDo}`);
    assert(dichMau('en', loi[0].lyDo) !== loi[0].lyDo, 'câu có bản Anh');
    assert(dichSang('en', '{n} lần', { n: 1 }) === '1 time' && dichSang('en', '{n} lần', { n: 3 }) === '3 times', 'số lần đứng một mình');
    for (const f of ['server/src/cases/hanChuyenLop.ts', 'server/src/worklist/mywork.ts']) assert(!/caseTopicLabel\([^)]*\)+ : 'Case'/.test(doc(f)), `${f}: Case chưa có kỹ năng → "Nhận Case Case"`);
    assert(/v\.chu\.endsWith\('Case'\) \? nhan\.replace\(\/\^Case \?\/, ''\)/.test(doc('web/src/modules/fasttrack/MockDetailPage.tsx')), '"Còn lại" của lượt Test: "Xác nhận Case" + "Case R"');
    assert(/it\.group === 'mgmt' && it\.classCode && it\.hocVienLienQuan\) return \[tenViec\(tenTrongDong\(it\)\)\]/.test(doc('web/src/modules/congViec/DanhSachViec.tsx')), 'ô HV đã là tên HV → ô chi tiết ghi tên việc');
    assert(/const nhom = v\.nhom && dich\(v\.nhom\)/.test(doc('web/src/modules/yThuc/DongYt31.tsx')), 'nhóm vi phạm ở tab Ý thức');
    for (const f of ['ClassYThucCard', 'StudentYThucSection']) assert(/const gopTen = \(ds: readonly string\[\]\) => \[\.\.\.ds\.map\(dichDu\)/.test(doc(`web/src/modules/yThuc/${f}.tsx`)), `${f}: cột Vi phạm của lịch sử`);
  });

  check('24B-20 · Chữ xuống dòng không để lại "·" cuối dòng: đầu cột Nhận xét chung (Theo dõi Báo cáo PH), chip SOS ở Tổng kết FT', () => {
    const bc = doc('web/src/modules/congViec/PanelTheoDoiBc.tsx');
    assert(!bc.includes("'GVCN · '") && bc.includes("? 'GVCN\\n' : ''"), 'GVCN một dòng, ngày một dòng');
    const tk = doc('web/src/modules/students/NganTongKet.tsx');
    assert(!tk.includes('`SOS ${l.sos} · ${') && tk.includes('`SOS ${l.sos} ·\\u00a0${'), 'dấu · dính với kỹ năng đầu');
  });

  check('24B-23 · Mô tả máy tự ghi của Xử lý vi phạm đếm đúng số đang tích; hai câu dịch thừa đã bỏ', () => {
    const { moTaViPham } = t.dm;
    const vp = ['2026-10-01', '2026-10-03', '2026-10-05'].map((ngay) => ({ ngay }));
    assert(moTaViPham(vp, 'RP1 (bậc kế)') === '**RP1** (bậc kế) · 3 vi phạm · 01/10 – 05/10', moTaViPham(vp, 'RP1 (bậc kế)'));
    assert(moTaViPham(vp.slice(0, 1), null) === '1 vi phạm · 01/10', 'một mục, chưa có bậc');
    assert(t.dm.moTaDangTich(['2026-10-05', '2026-10-01'], 'RP1') === '**RP1** (bậc kế) · 2 vi phạm · 01/10 – 05/10', 'đang tích hai mục, tích ngược ngày');
    const s = doc('web/src/modules/yThuc/XacNhanXuLyPanel.tsx');
    assert(/const moTaTich = xl && chon\.size \? moTaDangTich\(/.test(s) && /<ThanViec gv=\{gvTich\}/.test(s), 'panel vẽ mô tả theo ô đang tích');
    for (const f of ['hslFt', 'viPhamB']) assert(!/'Lịch gốc'|gộp vi phạm vào lần đó'/.test(doc(`shared/i18n/en/${f}.ts`)), `${f}: còn câu thừa`);
  });

  /* Mục 26 (Đợt 22d thấy): dòng nhắc giao được — quyền chỉ đến từ ghi đè thì không tự thêm mình vào Theo dõi được, hết giao là hết đọc. */
  {
    const { conn, P } = t;
    const accounts: any = await import('../platform/accounts.ts');
    const td: any = await import('../worklist/theoDoiViec.ts');
    const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
    const id = (sql: string) => conn.prepare(sql).get()?.id as number | undefined;
    const MB = `(SELECT id FROM branches WHERE code = 'MB')`, HV = `SELECT e.student_id FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.branch_id = ${MB} WHERE e.status = 'active'`;
    const LOAI: [string, string, string][] = [
      ['khai_bac', 'khai_bac', `SELECT id FROM classes WHERE branch_id = ${MB} LIMIT 1`], ['ky_vong', 'kyvong', `SELECT id FROM classes WHERE branch_id = ${MB} LIMIT 1`],
      ['mt_cu', 'lich-su', `SELECT id FROM classes WHERE branch_id = ${MB} LIMIT 1`], ['mt_trung', 'mt-trung', `SELECT id FROM students WHERE id IN (${HV}) LIMIT 1`],
      ['xep_lai_vang', 'xep-lai-vang', `SELECT id FROM assessment_attempts WHERE student_id IN (${HV}) LIMIT 1`], ['mt_thi', 'mt-thi', `SELECT id FROM learning_cycles WHERE student_id IN (${HV}) LIMIT 1`],
      ['du_kien_thi', 'moc', `SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.student_id IN (${HV}) LIMIT 1`],
    ];
    let so = 0;
    for (const [loai, tt, sql] of LOAI) check(`24B-26 · ${loai}: người được giao không tự thêm mình vào Theo dõi; hết giao thì không đọc được nữa`, () => {
      conn.exec('BEGIN IMMEDIATE');
      try {
        xoaNho();
        const nguon = id(sql);
        assert(nguon, `seed: thiếu ${loai} ở MB`);
        const tk = (role = 'teacher') => loadPrincipal(accounts.createAccount(P.admin, { email: `dot24b.${loai}.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot24b', fullName: `DOT24B ${so}`, roles: [{ role, branches: ['MB'] }] }).userId as number);
        const nhan = tk(), khach = tk(), khoa = `${tt}:${nguon}`;
        const docDuoc = (p: any) => { xoaNho(); return ma(() => td.docKhoiKhoa(p, loai, khoa)); };
        const them = (p: any, ds: number[]) => { xoaNho(); return ma(() => td.themTheoDoiKhoa(p, loai, khoa, { userIds: ds })); };
        assert(docDuoc(nhan) === 403, 'chưa giao: phải 403');
        conn.prepare('INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id) VALUES (?, ?, ?, ?)').run(loai, khoa, `${t.TODAY}T01:00:00.000Z`, nhan.userId);
        assert(docDuoc(nhan) === 200, 'được giao: đọc được');
        assert(them(nhan, [nhan.userId]) === 400, 'tự thêm mình');
        assert(them(nhan, [nhan.userId, khach.userId]) === 200 && docDuoc(khach) === 200, 'chọn kèm người khác: người khác vẫn được thêm');
        assert(them(P.mbManager, [P.mbManager.userId]) === 200, 'Head có quyền sẵn: vẫn tự theo dõi được');
        conn.prepare('UPDATE viec_khoa SET phu_trach_id = NULL WHERE loai = ? AND khoa = ?').run(loai, khoa);
        assert(docDuoc(nhan) === 403, 'hết giao mà vẫn đọc được');
      } finally { conn.exec('ROLLBACK'); xoaNho(); }
    });
  }
}
