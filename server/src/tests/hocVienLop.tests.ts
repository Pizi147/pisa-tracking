/**
 * PHÉP KIỂM PR-Qa — Học viên & Lớp + Hồ sơ lớp (đặc tả 2026-09-22-ux-toan-web-truoc-deploy-design §1, §3.6, §3.7, §4, §7 dòng Qa;
 * kiểm kê Q1–Q5, Q10–Q13, K2-6a, YT-8). Tên mỗi phép kiểm bắt đầu bằng "PR-Qa ·".
 *
 * Harness do `run.ts` sở hữu và truyền vào — file này không tự mở database. Lớp và học viên dùng để đếm do CHÍNH file này tạo
 * (mã lớp "MB FT QA…", "MB FOU QA…"), nên số đếm không lẫn dữ liệu demo. Ngày demo cố định TODAY = 2026-09-14 (thứ Hai).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runHocVienLopTests(t: YThucTestKit) {
  const { viecTiepLop: vtl } = await import('./viecTiepLop.ts');   // UI-HO-SO-LOP
  const { check, assert, assertThrows, conn, TODAY, P, addDays, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const week: any = await import('../platform/week.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const classes: any = await import('../classes/classes.ts');
  const standingMod: any = await import('../students/standing.ts');
  const violations: any = await import('../yThuc/violations.ts');
  const dongHv: any = await import('../classes/dongHocVien.ts');
  const casesMod: any = await import('../cases/cases.ts');
  const { chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  /**
   * Mô-đun chưa có thì phép kiểm ĐỎ với câu nói rõ thiếu gì, không làm sập cả bộ (cùng mẹo với luatMayChu.tests.ts).
   * `then` trả `undefined` để `await load(...)` không tưởng đây là promise.
   */
  const load = async (p: string): Promise<any> => import(p).catch((e) =>
    new Proxy({}, { get: (_x, k) => {
      if (k === 'then') return undefined;
      throw new Error(`Chưa có mô-đun ${p} (${String(k)}) — ${e.message}`);
    } }));
  const hvl: any = await load('../classes/hocVienLop.ts');
  const ptl: any = await load('../classes/phanTichLop.ts');
  const ttl: any = await load('../classes/thongTinLop.ts');
  const REPO = pathMod.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
  const eq = (got: unknown, want: unknown, m: string) =>
    assert(JSON.stringify(got) === JSON.stringify(want), `${m}: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`);
  console.log('\nPR-Qa · Học viên & Lớp + Hồ sơ lớp');

  // ------------------------------------------------------------------ Task 1 · G-6

  check('PR-Qa · G-6 chuỗi có giờ (UTC) đổi sang giờ Việt Nam rồi mới lấy ngày', () => {
    eq(d.ngay('2026-09-22T18:30:00Z', '2026-09-22'), '23/09/2026', '01:30 sáng 23/09/2026 giờ VN');
    eq(d.ngay('2026-09-22T16:59:59Z', '2026-09-22'), '22/09/2026', '23:59:59 giờ VN vẫn là 22/09/2026');
    eq(d.ngay('2026-09-22 20:00:00', '2026-09-22'), '23/09/2026', 'Dạng SQLite (UTC, không ghi múi giờ)');
    eq(d.ngay('2026-09-22T08:00:00+07:00', '2026-09-22'), '22/09/2026', 'Có ghi múi giờ +07:00');
    eq(d.ngay('2026-12-31T17:00:00Z', '2026-09-22'), '01/01/2027', 'Sang năm mới theo giờ VN phải ghi năm');
    eq(d.shortDate('2026-09-22T18:30:00Z', '2026-09-22'), '23/09/2026', 'shortDate (display.ts) cùng luật');
    eq(d.shortDate('2027-01-05', '2026-12-31T18:00:00Z'), '05/01/2027', 'Hôm nay là một mốc giờ: 01/01/2027 giờ VN');
    eq(d.tuanLich('2026-09-27T20:00:00Z', '2026-09-22'), 'W1 OCT', '20:00 UTC Chủ nhật 27/09 = thứ Hai 28/09 giờ VN');
    eq(d.businessDateText('2026-09-14', '2026-09-19T10:20:00Z', '2026-09-19'), 'Ngày nghiệp vụ 14/09/2026 · Ghi nhận 19/09/2026', 'Không đổi');
  });

  check('PR-Qa · G-6 ngày không tồn tại bị từ chối (31/02, 29/02 năm thường, tháng 13, giờ 25)', () => {
    for (const s of ['2026-02-31', '2026-02-29', '2026-13-01', '2026-00-10', '2026-09-31', '2026-09-22T25:00:00Z']) {
      eq(d.ngay(s, '2026-09-22'), '—', `ngay ${s}`);
      eq(d.shortDate(s, '2026-09-22'), '—', `shortDate ${s}`);
      eq(d.tuanLich(s, '2026-09-22'), '—', `tuanLich ${s}`);
    }
    eq(d.ngay('2028-02-29', '2028-01-01'), '29/02/2028', 'Năm nhuận 2028 có 29/02');
    eq(d.ngayTheoGioVN('2026-02-31'), null, 'ngayTheoGioVN từ chối 31/02');
    eq(d.ngayTheoGioVN('2026-09-22'), '2026-09-22', 'ngày trần giữ nguyên');
    assert(/Chưa có hạn/.test(d.deadlineView({ kind: 'nhap-diem', due: '2026-02-31', today: '2026-09-14' }).text),
      'Hạn là ngày không tồn tại = chưa có hạn');
  });

  // ------------------------------------------------------------------ Task 2 · nợ PR-O

  check('PR-Qa · Nợ PR-O: tên web "PISA Tracking" ở tab, thanh trên, màn chào, API (YC-6, PR-HK2); thanh dưới điện thoại z-30', () => {
    const html = fsMod.readFileSync(pathMod.join(REPO, 'index.html'), 'utf8');
    assert(/<title>PISA Tracking<\/title>/.test(html) && !/Bản demo nội bộ/.test(html), 'index.html còn tiêu đề cũ');
    for (const f of ['web/src/App.tsx', 'web/src/modules/platform/WelcomePage.tsx', 'server/src/index.ts']) {
      const src = fsMod.readFileSync(pathMod.join(REPO, f), 'utf8');
      assert(src.includes('PISA Tracking') && !/Pisa Tracking/.test(src), `${f}: tên web phải là "PISA Tracking"`);
    }
    const app = fsMod.readFileSync(pathMod.join(REPO, 'web/src/App.tsx'), 'utf8');
    const dong = app.split('\n').find((l) => l.includes('md:hidden fixed bottom-0'));
    assert(!!dong && /\bz-30\b/.test(dong) && !/\bz-40\b/.test(dong), `Thanh dưới: ${dong}`);
  });

  // ------------------------------------------------------------------ Task 3 · luật thuần

  check('PR-Qa · Q4 chip lọc: nhãn THUAT_NGU, khoá URL cũ vẫn mở đúng chip, missing_scores sang Test › Lịch Test', () => {
    eq(d.LOC_HOC_VIEN.map((k: string) => d.LOC_HOC_VIEN_NHAN[k].nhan),
      ['Tất cả', 'Cần làm', 'Quá hạn', 'Chờ duyệt', 'Đang SOS', 'Thiếu thông tin', 'Thi thật xong · chờ KQ'], 'Nhãn chip');
    eq(d.docThamSoLoc(null), { loc: 'tat-ca' }, 'Không có view');
    eq(d.docThamSoLoc('classes'), { loc: 'tat-ca' }, 'view=classes cũ');
    eq(d.docThamSoLoc('sos_open'), { loc: 'sos' }, 'signals.ts dùng sos_open');
    eq(d.docThamSoLoc('case_no_plan'), { loc: 'can-lam' }, 'WeeklyBoard: ba chip Case cũ gộp thành Cần làm (K2-03)');
    eq(d.docThamSoLoc('case_overdue'), { loc: 'can-lam' }, 'BranchPulse');
    eq(d.docThamSoLoc('case_working'), { loc: 'can-lam' }, 'Link cũ');
    eq(d.docThamSoLoc('missing_scores'), { chuyenDen: '/test/lich' }, 'Việc nhập điểm nằm ở khu Test');
    eq(d.docThamSoLoc('la'), { loc: 'tat-ca' }, 'Khoá lạ');
  });

  check('PR-Qa · Q3/Q12 Phạm vi: chỉ lựa chọn có nghĩa, mặc định theo vai', () => {
    eq(d.phamViCoThe({ dayLop: true, capChiNhanh: false, toanHeThong: false, soChiNhanh: 0 }), ['toi'], 'GV');
    eq(d.phamViCoThe({ dayLop: false, capChiNhanh: true, toanHeThong: false, soChiNhanh: 1 }), ['chi-nhanh'], 'Head một chi nhánh');
    eq(d.phamViCoThe({ dayLop: true, capChiNhanh: true, toanHeThong: false, soChiNhanh: 2 }), ['toi', 'chi-nhanh', 'tat-ca'], 'Head hai chi nhánh có dạy');
    eq(d.phamViCoThe({ dayLop: false, capChiNhanh: false, toanHeThong: true, soChiNhanh: 0 }), ['chi-nhanh', 'tat-ca'], 'Quản trị');
    eq(d.phamViMacDinh(['toi', 'chi-nhanh']), 'toi', 'Có dạy → Lớp tôi dạy');
    eq(d.phamViMacDinh(['chi-nhanh', 'tat-ca']), 'tat-ca', 'Quản trị → Tất cả');
    eq(d.phamViMacDinh(['chi-nhanh']), 'chi-nhanh', 'Head một chi nhánh');
    eq(d.phamViCoThe({ dayLop: false, capChiNhanh: true, toanHeThong: false, soChiNhanh: 1, cuaToi: true }), ['cua-toi', 'chi-nhanh'], 'TVV có HV (PR-OV2a)');
    eq(d.phamViMacDinh(['cua-toi', 'chi-nhanh']), 'cua-toi', 'TVV → HV của tôi');
    eq(d.PHAM_VI_NHAN, { 'cua-toi': 'HV của tôi', toi: 'Lớp tôi dạy', 'chi-nhanh': 'Chi nhánh', 'tat-ca': 'Tất cả' }, 'Nhãn');
  });

  check('PR-Qa · §3.6 Kết quả gần nhất FT: Overall to + "Thiếu x" + chip SOS; dòng phụ đợt · kỳ vọng · kỹ năng thiếu', () => {
    const ft = { mode: 'ielts_band', attemptLabel: 'MT2', sosLevel: 1, provisional: false, scored: 4, required: 4, failed: null,
      overall: 6.0, expectation: 6.5, belowSkills: [{ skill: 'listening', band: 5.5 }], failedSkills: [] };
    eq(d.ketQuaGanNhat(ft), { chinh: '6.0', lech: '−0.5', dat: false, sos: 'SOS 1', dong1: 'MT2 · kỳ vọng 6.5', dong2: 'Không đạt: L' }, 'Đủ điểm');
    eq(d.ketQuaGanNhat({ ...ft, overall: null, scored: 2, sosLevel: 2, provisional: true,
      belowSkills: [{ skill: 'writing', band: 5.5 }, { skill: 'speaking', band: 6.0 }] }),
      { chinh: '—', lech: null, dat: false, sos: 'SOS 2', dong1: 'MT2 · kỳ vọng 6.5 · 2/4 kỹ năng có điểm', dong2: 'Không đạt: W S', sosTamThoi: true }, 'Tạm thời');
    eq(d.ketQuaGanNhat({ ...ft, overall: 6.5, expectation: 6.0, sosLevel: 0, belowSkills: [] }),
      { chinh: '6.5', lech: null, dat: true, sos: null, dong1: 'MT2 · kỳ vọng 6.0', dong2: null }, 'Đạt: chỉ ✓ nhỏ');
    eq(d.ketQuaGanNhat(null), { chinh: '—', lech: null, dat: false, sos: null, dong1: 'Chưa có kết quả', dong2: null }, 'Chưa thi');
  });

  check('PR-Qa · §2/§3.6 Kết quả gần nhất lớp thường: "3/4 môn đạt", không "kỳ vọng", không "MT"', () => {
    const th = { mode: 'ratio', attemptLabel: 'Progress Test', sosLevel: 1, provisional: false, scored: 4, required: 4, failed: 1,
      overall: null, expectation: null, belowSkills: [], failedSkills: [{ skill: 'writing', score: 12, total: 20 }] };
    const k = d.ketQuaGanNhat(th);
    eq(k, { chinh: '3/4 môn đạt', lech: null, dat: false, sos: null, dong1: 'Progress Test', dong2: 'Không đạt: W' }, 'Đủ điểm (T58: lớp thường không SOS)');
    eq(d.ketQuaGanNhat({ ...th, attemptLabel: 'Final Test', scored: 2, failed: 0, sosLevel: null, failedSkills: [] }),
      { chinh: '2/2 môn đạt', lech: null, dat: false, sos: null, dong1: 'Final Test · 2/4 môn có điểm', dong2: null }, 'Còn thiếu môn');
    eq(d.ketQuaGanNhat({ ...th, sosLevel: 0, failed: 0, failedSkills: [] }).dat, true, 'Đạt đủ bốn môn');
    assert(!/kỳ vọng|MT\d|Overall|Normal|SOS|…/.test(JSON.stringify(k)), `Chữ FT / SOS / "…" lọt vào lớp thường: ${JSON.stringify(k)}`);
  });

  check('PR-Qa · §3.6 cột Khoá lớp thường "FOU · tuần 8/8" + "kết thúc W4 SEP"; "tiếp theo: …" chỉ khi đã ghi', () => {
    const k = { maChuongTrinh: 'FOU', tuanHienTai: 8, tongTuan: 8, tuanKetThuc: '2026-09-21', tiepTheo: null, homNay: '2026-09-14' };
    eq(d.khoaLopThuong(k), { chinh: 'FOU · tuần 8/8', phu: 'kết thúc W4 SEP' }, 'Tuần cuối');
    eq(d.khoaLopThuong({ ...k, tuanHienTai: 10 }).chinh, 'FOU · tuần 8/8', 'Quá số tuần vẫn ghi tuần 8/8');
    eq(d.khoaLopThuong({ ...k, tuanHienTai: 0 }).chinh, 'FOU · chưa khai giảng', 'Chưa khai giảng');
    eq(d.khoaLopThuong({ ...k, tiepTheo: 'Fast Track' }).phu, 'tiếp theo: Fast Track', 'Đã ghi lộ trình tiếp theo (PR-LT)');
  });

  check('PR-Qa · Q7 hộp lớp: tối đa 2 badge theo thứ tự ưu tiên, phần còn lại gom "+n"', () => {
    const goc = { needsPlacement: true, canXepLop: 4, missingSkills: ['writing'], 
      phase: 'final_week', thieuLop: ['class_start_week'], soChoDuyet: 2, soViecQuaHan: 1 };
    const ql = d.badgeLop({ ...goc, vai: 'ql' });
    eq(ql.hien.map((x: any) => x.nhan), ['Chờ duyệt · 2', 'Cần xếp lớp tiếp · 4'], 'B4: Head — chờ duyệt, cần xếp lớp trước');
    eq(ql.an.map((x: any) => x.key), ['qua-han', 'thieu-gv', 'chang', 'thieu-tt'], 'Phần gom (Head)');
    const gv = d.badgeLop({ ...goc, vai: 'gv' });
    eq(gv.hien.map((x: any) => x.key), ['qua-han', 'chang'], 'B4: GV — việc của mình trước (không còn "Chờ chấm", chủ SP 29/11)');
    eq(gv.an.map((x: any) => x.key), ['thieu-gv', 'thieu-tt', 'xep-lop', 'cho-duyet'], 'Phần gom (GV)');
    eq([...ql.hien, ...ql.an].find((x: any) => x.key === 'qua-han').tone, 'danger', 'qua-han tone danger');
    eq([...ql.hien, ...ql.an].find((x: any) => x.key === 'cho-duyet').tone, 'muted', 'cho-duyet tone muted (OV-15a bỏ tím)');
    const c = d.badgeLop({ vai: 'gv', needsPlacement: false, canXepLop: 8, missingSkills: [], phase: 'running', thieuLop: [] });
    eq(c.hien, [], 'Không còn badge "Case mở" (K2-06)');
    assert(!/Progress(?! Test)|Final(?! Test)/.test(Object.values(d.CLASS_PHASE_LABEL).join(' ')), 'CLASS_PHASE_LABEL còn Progress/Final');
    eq(d.CLASS_PHASE_LABEL.progress_week, 'Progress Test tuần này', 'Chữ chặng thi');
  });

  check('PR-Qa · §3.7 dòng GV bộ môn gom theo người ("L · R Trần Ngọc Hà"), kỹ năng thiếu người ghi "Chưa phân công"', () => {
    const n = d.nhomGiaoVienBoMon(['listening', 'reading', 'writing1', 'writing2', 'speaking'], [
      { skill: 'listening', id: 7, name: 'Trần Ngọc Hà' }, { skill: 'reading', id: 7, name: 'Trần Ngọc Hà' },
      { skill: 'writing1', id: 8, name: 'Lê Minh Khoa' }, { skill: 'speaking', id: 9, name: 'Phạm Thu Trang' }]);
    eq(n.map((g: any) => `${g.nhan}|${g.ten}|${g.id}`), ['L · R|Trần Ngọc Hà|7', 'W1|Lê Minh Khoa|8', 'W2|Chưa phân công|null', 'S|Phạm Thu Trang|9'], 'Nhóm');
    eq(n[0].title, 'Listening · Reading', 'Tooltip tên đầy đủ (G-7)');
  });

  check('PR-Qa · Q1 → F14 menu ⋯ dòng học viên: việc HẰNG NGÀY (việc quản lý = `mucQuanLyDong`, cùng ⋯ hồ sơ HV)', () => {
    const q = { dangHoc: true, coTheGhiViPham: true, coTheBaoCase: true, coTheNhapDiem: true };
    /* PR-YT4 (K2-30): bỏ mục Hồ sơ (tên đã là liên kết), "+ Vi phạm / Nhắc nhở". MENU-DONG 29/10: + Case đứng đầu. */
    eq(d.mucMenuDongHocVien(q), ['case', 'vi-pham', 'nhap-diem'], 'Mặc định');
    eq(d.mucMenuDongHocVien({ ...q, dangHoc: false }), [], 'HV không đang học: không việc hằng ngày');
    eq(d.mucMenuDongHocVien({ ...q, coTheGhiViPham: false, coTheNhapDiem: false }), ['case'], 'Theo quyền');
    eq(d.mucMenuDongHocVien({ ...q, coTheGhiKqThi: true }), ['case', 'vi-pham', 'nhap-diem', 'ghi-kq-thi'], 'Chủ SP 26/11: HV Đã thi · chờ KQ + nhập được → "Ghi KQ thi thật" sau Nhập điểm');
    eq(d.MUC_MENU_DONG_NHAN['ghi-kq-thi'], 'Ghi KQ thi thật', 'Chữ mục Ghi KQ thi thật');
    eq(d.MUC_MENU_DONG_NHAN['vi-pham'], 'Vi phạm / Nhắc nhở', 'Chữ');
    /* F14: việc quản lý theo quyền LỚP — QL lớp thường: Sửa thông tin · Chuyển lớp… · Tạm dừng / Kết thúc │ Cuối khoá… · Lịch sử · Xoá; GVCN: Đề xuất chuyển lớp…; OV-3b: GVCN không Cuối khoá. */
    const ql = { suaHocVien: true, chuyenTiep: true, suaThongTin: false, suaThem: false, suaLoTrinh: true, gvLop: false };
    const k = (x: any, em: any = { status: 'active', ft: false }) => d.mucQuanLyDong(x, em).map((m: any) => m.key);
    eq(k(ql), ['info', 'chuyen-lop', 'tam-dung-ket-thuc', 'lo-trinh-tiep', 'lich-su-sua', 'xoa-hoc-vien'], 'QL lớp thường');
    eq(k({ ...ql, chuyenTiep: false, suaLoTrinh: false, gvLop: true }), ['info', 'tam-dung-ket-thuc', 'de-xuat-chuyen-lop', 'lich-su-sua'], 'GVCN: Đề xuất chuyển lớp… thay Chuyển lớp…, không Cuối khoá');
    eq(k(ql, { status: 'active', ft: true }), ['info', 'chuyen-lop', 'tam-dung-ket-thuc', 'lo-trinh', 'outcome', 'lich-su-sua', 'xoa-hoc-vien'], 'QL FT: Lịch MT + Kết quả thi thật, không Cuối khoá');
    /* N224 (chủ SP 15/12): em Kết thúc học → Tạm dừng được (TD ↔ KT, có Hoàn tác) — thêm mục Tạm dừng / Kết thúc học (hộp chỉ Tạm dừng). */
    eq(k(ql, { status: 'finished', ft: true }), ['info', 'tam-dung-ket-thuc', 'lo-trinh', 'outcome', 'quay-lai', 'lich-su-sua', 'xoa-hoc-vien'], 'Em đã kết thúc: Tạm dừng (N224) + Quay lại học như hồ sơ');
    eq(k({ ...ql, chuyenTiep: false, suaLoTrinh: false, suaHocVien: false, gvLop: true }), ['de-xuat-sua'], 'GVBM: Đề xuất sửa thông tin… như hồ sơ');
  });

  check('PR-Qa · §3.6 xếp A→Z hoặc "Cần chú ý trước"; lớp mở sẵn', () => {
    const r = [
      { ten: 'Nguyễn Minh An', quaHan: false, canhBao: false, sosLevel: 0, soCaseMo: 0 },
      { ten: 'Bùi Thảo Vy', quaHan: false, canhBao: false, sosLevel: 2, soCaseMo: 1 },
      { ten: 'Đỗ Minh Khôi', quaHan: true, canhBao: false, sosLevel: 1, soCaseMo: 2 },
    ];
    eq(d.sapXepHocVien(r, 'ten').map((x: any) => x.ten), ['Bùi Thảo Vy', 'Đỗ Minh Khôi', 'Nguyễn Minh An'], 'A→Z tiếng Việt');
    eq(d.sapXepHocVien(r, 'chu-y').map((x: any) => x.ten), ['Đỗ Minh Khôi', 'Bùi Thảo Vy', 'Nguyễn Minh An'], 'Quá hạn trước, rồi mức SOS');
    eq(d.lopMoSan({ thamSoOpen: null, lopHien: [3, 5, 7], dangLoc: false }), [], 'Không tự mở lớp nào (T17)');
    eq(d.lopMoSan({ thamSoOpen: null, lopHien: [3, 5, 7], dangLoc: true }), [3, 5, 7], 'Đang lọc: mở các lớp còn hiện');
    eq(d.lopMoSan({ thamSoOpen: [], lopHien: [3, 5], dangLoc: false }), [], 'Người dùng đã đóng hết');
    eq(d.lopMoSan({ thamSoOpen: [5, 9], lopHien: [3, 5], dangLoc: false }), [5], 'Theo URL, bỏ lớp không còn hiện');
  });

  check('PR-Qa · Q13 việc tiếp theo: nhập điểm + việc của Case, quá hạn lên đầu, chữ hạn trùng <Han>', () => {
    /* PR-HVL (K2-04): việc của Case lấy NGUYÊN `viecTiepCuaCase` (đầu vào `viecTiep`); `viecTiepTheoCua` cũ đã bị `viecTiepCuaEm` thay. */
    const v = d.viecTiepCuaEm({
      nhapDiem: { kyNang: ['listening', 'writing'], dot: 'Progress Test', quaHan: false },
      cases: [
        { caseId: 1, topic: 'writing2', viecTiep: { chu: 'Thêm PA', loaiHan: 'lap-pa', han: null } },
        { caseId: 2, topic: 'listening', viecTiep: { chu: 'Kết quả PA Nghe podcast', loaiHan: 'cap-nhat-pa', han: '2026-09-13', paId: 9 } },
        { caseId: 3, topic: 'reading', viecTiep: { chu: 'Kết quả PA Đọc báo', loaiHan: 'cap-nhat-pa', han: '2026-09-20', paId: 10 } },
        { caseId: 4, topic: 'speaking', viecTiep: null },
      ],
      yThuc: null,
      homNay: '2026-09-14',
    });
    eq(v.map((x: any) => [x.viec, x.han, x.quaHanNgay, x.tone, x.title]), [
      /* PR-S5F-b (mockup 21) → OV-12a: việc ghi kết quả PA nói KỲ (hai tuần) của kết quả. */
      ['Kết quả PA L · kỳ W4 AUG – W1 SEP', 'hạn 13/09/2026', 1, 'danger', 'Kết quả PA Nghe podcast · Listening · kỳ W4 AUG – W1 SEP · hạn 13/09/2026 · quá hạn 1 ngày'],
      ['Nhập điểm L, W · Progress Test', null, null, 'warn', 'Nhập điểm L, W · Progress Test'],
      ['Thêm PA W2', null, null, 'warn', 'Thêm PA · Writing Task 2'],
      ['Kết quả PA R · kỳ W1–W2 SEP', 'hạn 20/09/2026', null, 'info', 'Kết quả PA Đọc báo · Reading · kỳ W1–W2 SEP · hạn 20/09/2026'],
    ], 'Thứ tự và chữ (Case không việc bị bỏ)');
    /* Ý kiểm cũ "Case nói trước" (chonCaseChinh) nay là thứ tự hàng của `hangCanHoTro` — kiểm ở prHvl.tests.ts (T19). */
  });

  check('PR-Qa · Q2 tên GV chưa là link khi chưa có trang hồ sơ GV; GV chỉ xem được hồ sơ của chính mình', () => {
    eq(d.CO_TRANG_HO_SO_GIAO_VIEN, true, 'PR-GV bật');
    eq(d.duongHoSoGiaoVien(7, { userId: 1, laQuanLy: true }, false), null, 'Chưa có trang → không link');
    eq(d.duongHoSoGiaoVien(7, { userId: 1, laQuanLy: true }, true), '/giao-vien/7', 'QL');
    eq(d.duongHoSoGiaoVien(7, { userId: 9, laQuanLy: false }, true), null, 'GV xem đồng nghiệp');
    eq(d.duongHoSoGiaoVien(9, { userId: 9, laQuanLy: false }, true), '/giao-vien/9', 'GV xem chính mình');
    eq(d.laVaiQuanLy(['teacher']), false, 'GV');
    eq(d.laVaiQuanLy(['manager']), true, 'QL');
  });

  check('PR-Qa · Q4 hồ sơ lớp 3 tab, không còn tab Giáo viên; OV-13f Thiếu email tách riêng; dòng phụ ≤ 60 ký tự', () => {
    /* PR-TK: lớp ĐANG HỌC vẫn 3 tab; lớp đã kết thúc có thêm "Tổng kết" đứng đầu (`tabHienCuaLop`). */
    eq(d.tabHienCuaLop(false).map((k: string) => d.TAB_HO_SO_LOP_NHAN[k]), ['Học viên', 'Ý thức & Phối hợp', 'Phân tích lớp'], 'Tab');
    eq(d.tabHoSoLop('giao-vien'), 'hoc-vien', 'Link cũ tab Giáo viên về tab Học viên');
    eq(d.tabHoSoLop('phan-tich'), 'phan-tich', 'Tab Phân tích lớp');
    eq(d.tachThieuEmail(['Email', 'Ngày sinh']).map((x: any) => `${x.viec}|${x.phu}`), ['Thiếu email|null', 'Thiếu thông tin|Ngày sinh'], 'OV-13f: Thiếu email tách riêng');
    eq(d.tachThieuEmail(['Email']).length, 1, 'OV-13f: chỉ thiếu email → một dòng');
    eq(d.tachThieuEmail([]).map((x: any) => x.viec), ['Thiếu thông tin'], 'OV-13f: không biết ô → Thiếu thông tin');
    eq(d.catDongPhu('x'.repeat(70)).length, 60, 'G-3');
  });

  // ------------------------------------------------------------------ helper dữ liệu riêng của PR-Qa

  const NOW = new Date().toISOString();
  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  let soThuTu = 0;
  const taoLop = (code: string, kind: 'FT' | 'FOU'): number =>
    (intake.createClass(P.admin, { code, branchId: MB, kind, isFastTrack: kind === 'FT', startDate: '2026-08-03' }) as any).id as number;
  function taoHocVien(o: { cid: number; ft: boolean; target?: number; ten?: string }): { sid: number; cycleId: number } {
    soThuTu += 1;
    const tag = `QA-${soThuTu}`;
    const ten = o.ten ?? `Hoc vien ${tag}`;
    const sid = Number(conn.prepare(
      `INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
    ).run(`PISA-${tag}`, ten, ten.toLowerCase(), MB, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-08-03', ?)`)
      .run(sid, o.cid, NOW);
    const cycleId = Number(conn.prepare(
      `INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at)
       VALUES (?, 1, ?, ?, ?, '2026-08-03', 'active', ?)`,
    ).run(sid, o.ft ? 'LT1' : null, o.ft ? null : 'FOU', o.target ?? null, NOW).lastInsertRowid);
    return { sid, cycleId };
  }
  function themLuot(o: { sid: number; cid: number; cycleId: number; no: number; kind: 'mock' | 'progress' | 'final'; weekStart: string }): number {
    const periodId = week.ensurePeriod(o.weekStart).id;
    const id = Number(conn.prepare(
      /* Target lúc lượt như `createAttempt`: bảng Phân tích lớp so Target này (chủ SP 02/11). */
      `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, status, target_at_attempt, created_at)
       VALUES (?,?,?,?,?,?, 'planned', (SELECT target_score FROM learning_cycles WHERE id = ?), ?)`,
    ).run(o.cycleId, o.sid, o.no, o.kind, o.cid, periodId, o.cycleId, NOW).lastInsertRowid);
    skillSchedule.ensureSkillRows(id);
    return id;
  }
  const bandFT = (attemptId: number, bands: Record<string, number>) => {
    for (const [k, b] of Object.entries(bands)) {
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at) VALUES (?,?,?,?,?)`)
        .run(attemptId, k, b, P.admin.userId, NOW);
    }
  };
  const diemThuong = (attemptId: number, diem: Record<string, [number, number]>) => {
    for (const [k, [s, tong]] of Object.entries(diem)) {
      conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, entered_by, entered_at) VALUES (?,?,?,?,?,?)`)
        .run(attemptId, k, s, tong, P.admin.userId, NOW);
    }
  };
  const LOP_FT = taoLop('MB FT QA1', 'FT');
  const LOP_THUONG = taoLop('MB FOU QA1', 'FOU');

  // ------------------------------------------------------------------ Task 4 · Standing

  check('PR-Qa · §3.6 FT: standingFor trả Overall, kỳ vọng CỦA ĐỢT ĐÓ và kỹ năng dưới kỳ vọng', () => {
    const a = taoHocVien({ cid: LOP_FT, ft: true, target: 6.5 });
    const at = themLuot({ ...a, cid: LOP_FT, no: 2, kind: 'mock', weekStart: '2026-09-07' });
    /* OV-1c: L 4.5 (không 5.0) — Overall 6.0 = kỳ vọng là không SOS; nay Overall 5.5 dưới kỳ vọng nên còn SOS 1. */
    bandFT(at, { listening: 4.5, reading: 6.0, writing1: 6.0, writing2: 6.0, speaking: 6.0 });
    const s = standingMod.standingFor([a.sid]).get(a.sid);
    eq([s.expectation, s.overall], [6, 5.5], 'MT2: kỳ vọng 6.5 − 0.5; Overall (4.5+6+6+6)/4 = 5.625 → 5.5');
    eq(s.belowSkills, [{ skill: 'listening', band: 4.5 }], 'Chỉ L dưới kỳ vọng');
    eq(s.failedSkills, [], 'FT không có môn đúng/tổng');
    eq(d.ketQuaGanNhat(s), { chinh: '5.5', lech: '−0.5', dat: false, sos: 'SOS 1', dong1: 'MT2 · kỳ vọng 6.0', dong2: 'Không đạt: L' }, 'Chữ cột');
  });

  check('PR-Qa · §3.6 lớp thường: standingFor trả môn chưa đạt kèm đúng/tổng', () => {
    const b = taoHocVien({ cid: LOP_THUONG, ft: false });
    const at = themLuot({ ...b, cid: LOP_THUONG, no: 1, kind: 'progress', weekStart: '2026-09-07' });
    diemThuong(at, { listening: [30, 40], reading: [32, 40], writing: [12, 20], speaking: [8, 10] });
    const s = standingMod.standingFor([b.sid]).get(b.sid);
    eq(s.failedSkills, [{ skill: 'writing', score: 12, total: 20 }], 'W 12/20 = 60% < 70%');
    eq([s.overall, s.expectation, s.belowSkills], [null, null, []], 'Lớp thường không có Overall/kỳ vọng');
    // PR-MON (MH2): em lớp FOU — ô W hiện G+V.
    eq(d.ketQuaGanNhat(s), { chinh: '3/4 môn đạt', lech: null, dat: false, sos: 'SOS 1', dong1: 'Progress Test', dong2: 'Không đạt: G+V' }, 'Chữ cột (OV-12c: SOS theo số môn trượt)');
  });

  // ------------------------------------------------------------------ Task 5 · GET /hoc-vien-lop

  check('PR-Qa · Q3/Q12 Phạm vi theo vai: GV "Lớp tôi dạy", QL/Quản trị mở "Chi nhánh" (T6); link cũ ?branchId= = một chi nhánh', () => {
    const gv = hvl.danhSachHocVienLop(P.subjectTeacher, {});
    assert(gv.phamVi.dangDung === 'toi' && !gv.phamVi.coThe.includes('tat-ca'), `GV: ${JSON.stringify(gv.phamVi)}`);
    const cuaGv = new Set(P.subjectTeacher.assignments.map((a: any) => a.classId));
    assert(gv.rows.length > 0 && gv.rows.every((r: any) => cuaGv.has(r.id)), 'GV chỉ thấy lớp mình dạy');
    const ql = hvl.danhSachHocVienLop(P.mbManager, {});
    assert(ql.phamVi.dangDung === 'chi-nhanh', `QL: ${JSON.stringify(ql.phamVi)}`);
    const qlCn = hvl.danhSachHocVienLop(P.mbManager, { phamVi: 'chi-nhanh' });
    assert(qlCn.rows.every((r: any) => r.branchId === MB), 'QL MB chỉ thấy lớp MB');
    const qt = hvl.danhSachHocVienLop(P.admin, {});
    assert(qt.phamVi.dangDung === 'chi-nhanh' && qt.phamVi.coThe.includes('tat-ca'), `Quản trị: ${JSON.stringify(qt.phamVi)}`);
    const cu = hvl.danhSachHocVienLop(P.admin, { branchId: MB });
    assert(cu.phamVi.dangDung === 'chi-nhanh' && cu.phamVi.chiNhanh === MB && cu.rows.every((r: any) => r.branchId === MB),
      'Có branchId mà không ghi phạm vi = xem chi nhánh đó');
    const la = hvl.danhSachHocVienLop(P.subjectTeacher, { phamVi: 'tat-ca' });
    eq(la.phamVi.dangDung, 'toi', 'Phạm vi không có quyền thì về mặc định');
  });

  check('PR-Qa · Q4 số đếm chip = số học viên mang cờ đó; khớp hàng đợi Case và mức SOS của máy chủ', () => {
    const r = hvl.danhSachHocVienLop(P.admin, {});
    /* UX-1: đếm theo id em, em Kết thúc học (hiện mờ) không vào số. */
    const soEm = (f: (h: any) => boolean) => new Set(r.hocVien.filter((h: any) => !h.ketThuc && f(h)).map((h: any) => h.id)).size;
    eq(r.dem['tat-ca'], soEm(() => true), 'Tất cả');
    for (const k of d.LOC_HOC_VIEN) eq(r.dem[k], soEm((h) => h.loc.includes(k)), `Chip ${k}`);
    /* PR-HVL (K2-03): ba chip Case cũ đã gộp thành "Cần làm" (kiểm chi tiết ở prHvl.tests.ts); "Đang SOS" chỉ Fast Track (T58). */
    const ftIds = r.hocVien.filter((h: any) => h.khung === 'ft').map((h: any) => h.id);
    const sos = [...standingMod.standingFor(ftIds).values()].filter((s: any) => (s.sosLevel ?? 0) > 0).length;
    eq(r.dem.sos, sos, 'Đang SOS = standing của HV Fast Track');
    assert(r.dem.sos > 0 && r.dem.thieu_tt >= 0, 'Bộ demo có HV đang SOS');
  });

  check('PR-Qa · Q1/Q3 tìm theo tên học viên: chỉ HV khớp; tìm theo mã lớp: cả lớp', () => {
    const e = taoHocVien({ cid: LOP_FT, ft: true, ten: 'Qa Tim Kiem Duy Nhat' });
    const r = hvl.danhSachHocVienLop(P.admin, { q: 'Tim Kiem Duy Nhat' });
    assert(r.rows.some((x: any) => x.id === LOP_FT), 'Lớp chứa HV phải hiện');
    eq(r.hocVien.map((h: any) => h.id), [e.sid], 'Chỉ HV khớp được đếm');
    const c = hvl.danhSachHocVienLop(P.admin, { q: 'MB FT QA1' });
    const soEm = (conn.prepare(`SELECT COUNT(*) AS n FROM enrollments WHERE class_id = ? AND status = 'active'`).get(LOP_FT) as any).n;
    assert(c.rows.length === 1 && c.hocVien.length === soEm, `Tìm mã lớp: ${c.rows.length} lớp, ${c.hocVien.length}/${soEm} HV`);
  });

  check('D-01 (N46) · MỘT lớp: hộp lớp (Học viên & Lớp) = "n Case đang mở" đầu hồ sơ lớp = tổng cột Case; HV đã có KQ thi thật thì cả ba cùng bớt', () => {
    const lop = hvl.danhSachHocVienLop(P.admin, {}).rows.find((x: any) => x.code === 'MB FT 101');
    const ba = () => {
      const r = hvl.danhSachHocVienLop(P.admin, {}).rows.find((x: any) => x.id === lop.id).soCaseMo as number;
      const tong = classes.classRoster(P.admin, lop.id).filter((s: any) => !s.archived).reduce((n: number, s: any) => n + s.openCases, 0);
      return [r, classes.classOverview(P.admin, lop.id).soCaseMo as number, tong];
    };
    const [a0, b0, c0] = ba();
    assert(a0 === b0 && b0 === c0 && a0 > 0, `tiền đề: ${a0}/${b0}/${c0}`);
    const cy = conn.prepare(`SELECT cy.id FROM sos_cases sc JOIN learning_cycles cy ON cy.id = sc.cycle_id JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' AND e.class_id = ?
        WHERE sc.status != 'done' AND sc.tam = 0 AND cy.route IS NOT NULL AND cy.thi_that_khong_thi = 0 AND cy.thi_that_l IS NULL AND cy.outcome_score IS NULL AND COALESCE(cy.outcome, 'unknown') = 'unknown' LIMIT 1`).get(lop.id) as any;
    assert(cy, 'seed: Case mở của HV FT chưa thi trong lớp');
    conn.prepare('UPDATE learning_cycles SET thi_that_khong_thi = 1 WHERE id = ?').run(cy.id);
    try {
      const [a1, b1, c1] = ba();
      assert(a1 === b1 && b1 === c1 && a1 < a0, `sau KQ thi thật: ${a1}/${b1}/${c1} (trước ${a0})`);
    } finally { conn.prepare('UPDATE learning_cycles SET thi_that_khong_thi = 0 WHERE id = ?').run(cy.id); }
  });

  check('PR-Qa · Q2/Q5 "n Case đang mở" của lớp = tổng cột Case của danh sách lớp; cờ nút theo quyền', () => {
    const r = hvl.danhSachHocVienLop(P.admin, {});
    for (const lop of r.rows.filter((x: any) => x.code === 'MB FT 101' || x.code === 'MB FOU 12')) {
      const tong = classes.classRoster(P.admin, lop.id).filter((s: any) => !s.archived).reduce((n: number, s: any) => n + s.openCases, 0);
      eq(lop.soCaseMo, tong, `${lop.code}: hộp lớp và danh sách`);
      assert(lop.gvcn && lop.gvcn.name, `${lop.code} thiếu GVCN`);
    }
    const s = hvl.danhSachHocVienLop(P.sTeacher, {}).rows.find((x: any) => x.code === 'MB FT 101');
    assert(s && s.viewer.coTheGhiViPham && s.viewer.coTheNhapDiem && !s.viewer.coTheSuaHocVien, `GV Speaking: ${JSON.stringify(s?.viewer)}`);
    const g = hvl.danhSachHocVienLop(P.coreTeacher, {}).rows.find((x: any) => x.code === 'MB FT 101');
    assert(g && g.viewer.coTheSuaHocVien, 'GVCN sửa được học viên lớp mình');
    const fou = r.rows.find((x: any) => x.code === 'MB FOU 12');
    assert(fou && fou.tuanKetThuc && /^\d{4}-\d{2}-\d{2}$/.test(fou.tuanKetThuc), 'Lớp thường có tuần kết thúc khoá');
  });

  // ------------------------------------------------------------------ Task 6 · dòng học viên, hồ sơ lớp

  check('PR-Qa · YT-8 (PR-YT4) nhãn Ý thức ở dòng học viên: 3 vi phạm / 2 tuần → Cần xử lý — cùng số với huy hiệu tab Ý thức', () => {
    const ft = classId('MB FT 101');
    const e = taoHocVien({ cid: ft, ft: true, target: 6.5 });
    for (const d of [0, 1, 2]) {
      violations.recordViolation(P.w1Teacher, {
        studentId: e.sid, category: 'homework', description: 'Không làm bài tập về nhà (phép kiểm PR-Qa)', occurredOn: addDays(TODAY, -d),
      });
    }
    const roster = classes.classRoster(P.coreTeacher, ft);
    const row = roster.find((s: any) => s.id === e.sid);
    assert(row?.canhBaoYThuc?.nhom === 'bat_buoc' && row.canhBaoYThuc.so === 3, `Nhãn: ${JSON.stringify(row?.canhBaoYThuc)}`);
    eq(roster.filter((s: any) => s.canhBaoYThuc).length, dongHv.soEmCanXuLyYThuc(P.coreTeacher, ft), 'Khớp tab Ý thức');
  });

  check('PR-Qa · Q13 Việc tiếp theo ở dòng học viên: nhập điểm quá hạn (đỏ) lên đầu; lớp thường mang tuần thi từng môn', () => {
    const b = taoHocVien({ cid: LOP_THUONG, ft: false });
    /* PR-MTa T19 thay tuần 07/09 (hạn CN 13/09): hạn lớp thường nay hết thứ Tư tuần sau — tuần 31/08 hạn 09/09, quá hạn ở 14/09. */
    const at = themLuot({ ...b, cid: LOP_THUONG, no: 1, kind: 'progress', weekStart: '2026-08-31' });
    diemThuong(at, { listening: [30, 40], reading: [32, 40], speaking: [8, 10] });
    /* PR-UXF-a VN29: việc nhập điểm = ô được PHÂN CÔNG (cùng luật hàng đợi Công việc) — Quản trị không phải người nhập; kiểm bằng GVBM môn W. */
    assert(!(vtl(P.admin, LOP_THUONG).get(b.sid) ?? []).some((v: any) => v.dich.loai === 'nhap-diem'), 'Quản trị không nhận việc nhập điểm');
    const gvW = (conn.prepare(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id = u.id JOIN roles r ON r.id = ur.role_id WHERE r.key = 'teacher' AND ur.branch_id = ? ORDER BY u.id LIMIT 1`).get(MB) as any).id as number;
    const pcW = Number(conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, 'writing', 0, 'active', '2026-08-03', ?)`)
      .run(LOP_THUONG, gvW, NOW).lastInsertRowid);
    const row = { ...classes.classRoster(loadPrincipal(gvW), LOP_THUONG).find((s: any) => s.id === b.sid), viecTiepTheo: vtl(loadPrincipal(gvW), LOP_THUONG).get(b.sid) ?? [] };
    conn.prepare('DELETE FROM teacher_assignments WHERE id = ?').run(pcW);
    /* PR-N1 A6: máy chủ truyền hạn nhập điểm → việc trễ nói đủ "quá hạn n ngày". */
    // PR-MON (MH2): lớp FOU — ô W hiện G+V.
    eq(row.viecTiepTheo[0], { viec: 'Nhập điểm G+V · Progress Test', han: 'hạn 09/09/2026', quaHanNgay: 5, tone: 'danger', dich: { loai: 'nhap-diem' }, title: 'Nhập điểm G+V · Progress Test · hạn 09/09/2026 · quá hạn 5 ngày' }, 'Writing tuần 31/08/2026 chưa có điểm, hạn thứ Tư 09/09/2026 đã qua');
    const t = row.timeline.find((x: any) => x.kind === 'progress');
    eq(t.tuanMon.writing, '2026-08-31', 'Tuần thi của môn Writing');
    assert(row.viecTiepTheo.every((v: any) => !/MT\d|kỳ vọng/.test(v.viec)), 'Chữ FT lọt vào lớp thường');
  });

  check('PR-Qa · Q4/K2-6a hồ sơ lớp: cờ nút theo quyền, số Case đang mở, cảnh báo Ý thức của tab', () => {
    const ft = classId('MB FT 101');
    const g = classes.classOverview(P.coreTeacher, ft);
    assert(g.viewer.canRecordViolation && g.viewer.canReportCase && g.viewer.canEnterScores, `GVCN: ${JSON.stringify(g.viewer)}`);
    const s = classes.classOverview(P.sTeacher, ft);
    assert(s.viewer.canRecordViolation && !s.viewer.canEditProgress && !s.viewer.canAssign, `GV Speaking: ${JSON.stringify(s.viewer)}`);
    const tong = classes.classRoster(P.admin, ft).filter((x: any) => !x.archived).reduce((n: number, x: any) => n + x.openCases, 0);
    eq(classes.classOverview(P.admin, ft).soCaseMo, tong, 'Số Case đang mở = tổng cột Case');
    eq(g.canhBaoYThuc, dongHv.soEmCanXuLyYThuc(P.coreTeacher, ft), 'Cảnh báo tab Ý thức');
  });

  // ------------------------------------------------------------------ Task 7 · Phân tích lớp

  /* V5 C09, C10 (SV-SO2): ô chỉ tính lượt ĐỦ Overall; Overall < kỳ vọng (5.5 < 6.0) → xét từng kỹ năng như cũ (thiếu Overall → ngoài mẫu: phép kiểm SVSO2 T08). */
  check('PR-Qa · §3.7 Phân tích lớp FT: 5 kỹ năng × MT1…MT5, ô = số HV đạt / số HV có điểm (lượt đủ Overall, luật Overall)', () => {
    const cid = taoLop('MB FT QA3', 'FT');
    const a = taoHocVien({ cid, ft: true, target: 6.5 });
    const b = taoHocVien({ cid, ft: true, target: 6.5 });
    bandFT(themLuot({ ...a, cid, no: 2, kind: 'mock', weekStart: '2026-09-07' }), { listening: 5.0, reading: 6.0, writing1: 5.5, writing2: 5.5, speaking: 5.5 });
    bandFT(themLuot({ ...b, cid, no: 2, kind: 'mock', weekStart: '2026-09-07' }), { listening: 6.5, reading: 5.5, writing1: 5.0, writing2: 5.0, speaking: 5.0 });
    const r = ptl.phanTichLop(P.admin, cid);
    eq([r.loai, r.dong.map((x: any) => x.nhan).join(' '), r.cot.map((x: any) => x.nhan).join(' ')],
      ['ft', 'Overall L R W1 W2 S', 'MT1 MT2 MT3 MT4 MT5'], 'Khung');   // V8-HSL-2: dòng đầu "Overall" (mockup v8 D)
    eq(r.o['listening|mt2'], { dat: 1, tong: 2 }, 'L MT2 (kỳ vọng 6.0)');
    eq(r.o['reading|mt2'], { dat: 1, tong: 2 }, 'R MT2');
    eq(r.o['listening|mt1'] ?? null, null, 'Đợt chưa có điểm');
    eq(r.soHocVien, 2, 'Sĩ số');
    assertThrows(() => ptl.phanTichLop(P.subjectTeacher, cid), /phạm vi/, 'GV không dạy lớp này');
  });

  check('PR-Qa · §3.7 Phân tích lớp thường: 4 môn × Progress Test / Final Test, ô = n/N HV đạt (từ 70%)', () => {
    const cid = taoLop('MB FOU QA3', 'FOU');
    const a = taoHocVien({ cid, ft: false });
    const b = taoHocVien({ cid, ft: false });
    diemThuong(themLuot({ ...a, cid, no: 1, kind: 'progress', weekStart: '2026-09-07' }), { writing: [12, 20], listening: [30, 40] });
    diemThuong(themLuot({ ...b, cid, no: 1, kind: 'progress', weekStart: '2026-09-07' }), { writing: [15, 20] });
    const r = ptl.phanTichLop(P.admin, cid);
    eq([r.loai, r.dong.map((x: any) => x.nhan).join(' '), r.cot.map((x: any) => x.nhan).join(' ')],
      ['thuong', 'Cả bài L R G+V P', 'Progress Test Final Test'], 'Khung');   // PR-MON (MH2): lớp FOU; PR-HVL (K2-40): dòng đầu "Cả bài"
    assert(r.o['ca-bai|progress'] === undefined, '"Cả bài" chỉ tính khi bài đủ điểm (HV mới có 1–2 môn thì chưa có % tổng)');
    eq(r.o['writing|progress'], { dat: 1, tong: 2 }, 'W Progress Test');
    eq(r.o['listening|progress'], { dat: 1, tong: 1 }, 'L Progress Test');
    assert(!/MT\d|kỳ vọng|Progress(?! Test)|Final(?! Test)/.test(JSON.stringify(r)), 'Chữ FT lọt vào lớp thường');
  });

  // ------------------------------------------------------------------ Task 8 · Sửa thông tin lớp

  check('PR-Qa · Q8 Sửa thông tin lớp: mã có tiền tố chi nhánh, không trùng; chỉ người có quyền sửa lớp; có nhật ký', () => {
    const cid = taoLop('MB FT 9904', 'FT');
    assertThrows(() => ttl.capNhatThongTinLop(P.sTeacher, cid, { so: '9914' }), /quyền/, 'GV bộ môn');
    /* PR-Dọn (Q22): bỏ khoá kiểu cũ `code` / `route` — web gửi `so` / `loTrinh` (máy ghép tên lớp). */
    assertThrows(() => ttl.capNhatThongTinLop(P.admin, cid, { so: '101' }), /Đã có lớp/, 'Trùng mã');
    assertThrows(() => ttl.capNhatThongTinLop(P.admin, cid, { loTrinh: 'LT9' }), /LT1, LT2 hoặc RF/, 'LT lạ');
    const r = ttl.capNhatThongTinLop(P.admin, cid, { so: '9914', loTrinh: 'LT2', note: 'Lớp tối' });
    eq([r.code, r.route, r.note], ['MB FT 9914', 'LT2', 'Lớp tối'], 'Đã lưu');
    const log = conn.prepare(`SELECT before_json, after_json FROM audit_logs WHERE action = 'class.info' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(cid) as any;
    assert(log && /MB FT 9904"/.test(log.before_json) && /MB FT 9914/.test(log.after_json), `Nhật ký: ${JSON.stringify(log)}`);
  });

  check('PR-Qa · Q8 đổi chương trình chỉ khi lớp chưa có học viên và chưa có bài Test; kỹ năng lớp theo chương trình mới', () => {
    const rong = taoLop('MB FT 9905', 'FT');
    ttl.capNhatThongTinLop(P.admin, rong, { programmeCode: 'FOU' });
    const c = conn.prepare('SELECT programme_code, is_fast_track, route FROM classes WHERE id = ?').get(rong) as any;
    const ks = (conn.prepare('SELECT skill FROM class_skills WHERE class_id = ? ORDER BY skill').all(rong) as any[]).map((x) => x.skill).join(',');
    eq([c.programme_code, c.is_fast_track, c.route, ks], ['FOU', 0, null, 'listening,reading,speaking,writing'], 'Lớp trống đổi được');
    assertThrows(() => ttl.capNhatThongTinLop(P.admin, rong, { loTrinh: 'LT1' }), /Fast Track/, 'Lớp thường không có LT');
    const coEm = taoLop('MB FT 9906', 'FT');
    taoHocVien({ cid: coEm, ft: true });
    assertThrows(() => ttl.capNhatThongTinLop(P.admin, coEm, { programmeCode: 'FOU' }), /vẫn đổi chương trình/, 'Lớp có học viên: RKC-4b hỏi');
  });

  check('PR-Qa · Q8 đổi chương trình: phân công kỹ năng KHÔNG còn ở chương trình mới bị KẾT THÚC (không xoá); phân công vẫn khớp thì giữ nguyên', () => {
    const cid = taoLop('MB FT 9907', 'FT');
    // writing1 chỉ có ở FT, không có ở FOU (REGULAR_SKILLS = listening/reading/writing/speaking) → phải bị kết thúc.
    const idMat = Number(conn.prepare(
      `INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, 'writing1', 0, 'active', '2026-08-03', ?)`,
    ).run(cid, P.sTeacher.userId, NOW).lastInsertRowid);
    // listening có ở cả FT lẫn FOU → vẫn còn khớp, không được đụng tới.
    const idConKhop = Number(conn.prepare(
      `INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, 'listening', 1, 'active', '2026-08-03', ?)`,
    ).run(cid, P.coreTeacher.userId, NOW).lastInsertRowid);
    ttl.capNhatThongTinLop(P.admin, cid, { programmeCode: 'FOU' });
    const mat = conn.prepare('SELECT status, effective_to FROM teacher_assignments WHERE id = ?').get(idMat) as any;
    eq([mat?.status, mat?.effective_to], ['ended', TODAY], 'writing1 kết thúc đúng ngày, KHÔNG bị xoá (dòng vẫn còn)');
    const conKhop = conn.prepare('SELECT status, effective_to FROM teacher_assignments WHERE id = ?').get(idConKhop) as any;
    eq([conKhop?.status, conKhop?.effective_to], ['active', null], 'listening vẫn khớp chương trình mới nên giữ nguyên active');
  });

  // ------------------------------------------------------------------ Task 12 · chữ trên màn lớp thường (§2, §6)

  check('PR-Qa · §2/§6 chữ: bảng lớp thường không "MT", "kỳ vọng", "Progress/Final", "Normal"; không còn "case SOS" ở danh sách', () => {
    const doc = (p: string) => fsMod.readFileSync(pathMod.join(REPO, p), 'utf8');
    const thuong = doc('web/src/modules/classes/BangDiemLopThuong.tsx');
    assert(!/MT\d|MT\$\{|kỳ vọng|Progress(?! Test)|Final(?! Test)|Normal/.test(thuong), 'BangDiemLopThuong.tsx có chữ FT/tiếng Anh');
    assert(!/case SOS/.test(doc('web/src/modules/students/StudentsPage.tsx')), 'Q2: còn nhãn "case SOS"');
    const roster = doc('web/src/modules/classes/BangHoSoLop.tsx');   // UI-HO-SO-LOP: bảng FT mới
    assert(!/Lớp Normal|isRatio|REGULAR_SKILL_LABEL/.test(roster), 'BangHoSoLop.tsx còn nhánh lớp thường');
    assert(!/ENTRY_SKILL_SHORT\[k as EntrySkill\] \?\? k/.test(roster), 'Chữ thô `writing` (§6)');
    for (const p of ['web/src/modules/classes/DauTrangLop.tsx', 'web/src/modules/classes/BangCanHoTro.tsx', 'web/src/modules/students/BangHocVienLop.tsx']) {
      assert(!/SectionNote|\d{4}-\d{2}-\d{2}/.test(doc(p)), `${p}: khối chữ cho dev (G-5) / ngày ISO (G-6)`);
    }
  });

  // ------------------------------------------------------------------ Task 17 (fix sau rà soát cuối) · điểm a

  check('PR-Qa · điểm a rà soát cuối: coTheTaoLop chỉ true khi thật sự tạo được lớp (không phải nút bấm ra 403)', () => {
    eq(hvl.danhSachHocVienLop(P.admin, {}).coTheTaoLop, true, 'Quản trị hệ thống — grant branchId null phủ mọi chi nhánh');
    eq(hvl.danhSachHocVienLop(P.mbManager, {}).coTheTaoLop, true, 'Head chi nhánh MB');
    eq(hvl.danhSachHocVienLop(P.coreTeacher, {}).coTheTaoLop, false, 'GVCN không tạo được lớp mới (hasAssignment đòi ctx.classId)');
    eq(hvl.danhSachHocVienLop(P.subjectTeacher, {}).coTheTaoLop, false, 'GV bộ môn cũng vậy');
  });

  // ------------------------------------------------------------------ Task 17 (fix sau rà soát cuối) · điểm b (Q5/G-10)

  check('PR-Qa · điểm b rà soát cuối (Q5/G-10): badge "n Case đang mở" khớp ĐÚNG danh sách listCases mà người xem thấy được', () => {
    /*
     * Tái hiện đúng kịch bản phát hiện: một Case gắn với bài Test ở LỚP A (lúc đánh giá), rồi em chuyển
     * sang LỚP B (lớp đang học). Một GV chỉ dạy lớp B không có phân công ở lớp A, nên `listCases()` (lọc
     * quyền theo lớp LÚC ĐÁNH GIÁ — nợ để lại của cases.ts, xem task-17-fix-report.md) sẽ KHÔNG trả case
     * này cho GV đó, dù em nay đã học lớp B. TRƯỚC khi sửa, badge (đếm thô trên sos_cases, không lọc quyền)
     * vẫn đếm case này cho lớp B — lệch với "Cần hỗ trợ" (0). SAU khi sửa, cả hai phải khớp nhau (0 = 0).
     */
    const lopA = taoLop('MB FT QA17A', 'FT');
    const lopB = taoLop('MB FT QA17B', 'FT');
    const hv = taoHocVien({ cid: lopA, ft: true, target: 6.5 });
    const at = themLuot({ ...hv, cid: lopA, no: 2, kind: 'mock', weekStart: '2026-09-07' });
    conn.prepare(
      `INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, status, sos_level, title, detected_at, created_at)
       VALUES (?, ?, ?, 'listening', 'listening', 'teacher_report', 'open', 1, 'PR-Qa T17 case', ?, ?)`,
    ).run(hv.sid, hv.cycleId, at, TODAY, NOW);
    // Em chuyển sang lớp B — lớp lúc đánh giá (attempt) vẫn là A, nhưng lớp ĐANG HỌC nay đã là B.
    conn.prepare(`UPDATE enrollments SET class_id = ? WHERE student_id = ? AND status = 'active'`).run(lopB, hv.sid);

    // Một GV mới, chỉ có phân công (teacher_assignments) ở lớp B — không hề dạy lớp A.
    const teacherRoleId = (conn.prepare(`SELECT id FROM roles WHERE key = 'teacher'`).get() as any).id;
    const uid = Number(conn.prepare(
      `INSERT INTO users (code, full_name, title, status, created_at) VALUES ('QA17-GV', 'GV QA17 Chỉ Dạy Lớp B', 'GV', 'active', ?)`,
    ).run(NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) VALUES (?, ?, ?, 'active', ?)`)
      .run(uid, teacherRoleId, MB, NOW);
    conn.prepare(
      `INSERT INTO teacher_assignments (user_id, class_id, is_core, effective_from, status, created_at) VALUES (?, ?, 1, '2026-08-03', 'active', ?)`,
    ).run(uid, lopB, NOW);
    const gv = loadPrincipal(uid);

    const dsGvThay = casesMod.listCases(gv, { classId: lopB }).rows.filter((c: any) => c.status !== 'done').length;
    const badge = hvl.danhSachHocVienLop(gv, {}).rows.find((r: any) => r.id === lopB)?.soCaseMo;
    eq(badge, dsGvThay, 'Badge lớp B phải khớp ĐÚNG danh sách "Cần hỗ trợ" mà GV lớp B thấy được — không đếm dư');
    /* PR-Dọn (Q5): nợ đã trả — listCases xét quyền theo CÙNG lớp với bộ lọc (lớp đang học B), nên GV lớp B thấy Case cũ của em. */
    eq(dsGvThay, 1, 'PR-Dọn Q5: GV lớp B (lớp đang học) thấy Case gắn bài ở lớp A');
  });

  // ------------------------------------------------------------------ Task 17 (fix sau rà soát planning) · Important

  /** Đếm số lần `conn.prepare` được gọi trong `fn` — cùng kỹ thuật với run.ts (mục 11, "chỉ dùng một nhóm truy vấn"). */
  function demTruyVan(fn: () => void): number {
    let n = 0;
    const orig = conn.prepare.bind(conn);
    (conn as any).prepare = (sql: string) => { n += 1; return orig(sql); };
    try { fn(); } finally { (conn as any).prepare = orig; }
    return n;
  }

  /** Thêm N Case mới (học viên mới, mỗi em một Case) vào một lớp đã có sẵn — dùng để phình số Case mà không đổi số lớp/chi nhánh. */
  function themNhieuCase(cid: number, soLuong: number) {
    for (let i = 0; i < soLuong; i += 1) {
      const hvMoi = taoHocVien({ cid, ft: true, target: 6.5 });
      const at = themLuot({ ...hvMoi, cid, no: 2, kind: 'mock', weekStart: '2026-09-07' });
      conn.prepare(
        `INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, status, sos_level, title, detected_at, created_at)
         VALUES (?, ?, ?, 'listening', 'listening', 'teacher_report', 'open', 1, 'PR-Qa T17-fix đếm truy vấn', ?, ?)`,
      ).run(hvMoi.sid, hvMoi.cycleId, at, TODAY, NOW);
    }
  }

  check('PR-Qa (17, fix planning) · danhSachHocVienLop: số câu lệnh không tăng theo số Case (chỉ theo số chi nhánh/lớp)', () => {
    const ft = classId('MB FT 101');
    /* S4: `quetYeuCau` giới hạn theo tiến trình (quét lại sau ghi) — gọi một lần trước khi đo để cả hai lần đo cùng KHÔNG có lượt quét, chỉ đo danh sách. */
    const do_ = () => { hvl.danhSachHocVienLop(P.admin, {}); return demTruyVan(() => { hvl.danhSachHocVienLop(P.admin, {}); }); };
    const truoc = do_();
    themNhieuCase(ft, 18); // phình thêm 18 Case (+ 18 học viên/lượt/lộ trình) vào MỘT lớp đã có sẵn — không thêm lớp/chi nhánh nào.
    const sau = do_();
    assert(sau <= truoc + 3,
      `Thêm 18 Case khiến danhSachHocVienLop tăng từ ${truoc} lên ${sau} câu lệnh — nghi vấn quét theo từng Case (N+1)`);
  });

  check('PR-Qa (17, fix planning) · classOverview: số câu lệnh không tăng theo số Case của lớp', () => {
    const cid = taoLop('MB FT QA17C', 'FT');
    /* PR-YT4: lớp RỖNG thì cửa trạng thái Ý thức không nạp gì (0 câu) — đo từ lớp đã có 1 em để so đúng "theo số Case". */
    themNhieuCase(cid, 1);
    const truoc = demTruyVan(() => { classes.classOverview(P.admin, cid); });
    themNhieuCase(cid, 14); // lớp này giờ có 15 Case đang mở.
    const sau = demTruyVan(() => { classes.classOverview(P.admin, cid); });
    assert(sau <= truoc + 3,
      `Thêm 15 Case khiến classOverview tăng từ ${truoc} lên ${sau} câu lệnh — nghi vấn quét theo từng Case (N+1)`);
    eq(classes.classOverview(P.admin, cid).soCaseMo, 15, 'Số Case đang mở phải khớp đúng 15 Case vừa thêm');
  });

  // ------------------------------------------------------------------ Task 17 (fix round 2 — review Opus) · phép kiểm hiệu năng "có răng"

  /*
   * `P.admin` KHÔNG bắt được lỗi "quét toàn hệ thống thay vì theo phạm vi": grant của Quản trị hệ thống có
   * `branchId: null`, nên `can()` (`permissions.ts` — `grantCovers`: `if (g.branchId === null) return true;`)
   * trả `true` NGAY, không hỏi database (không qua `branchOfClass`/`branchesOfStudent`) — số câu `prepare` của
   * Quản trị không đổi dù `listCases` bên trong có quét toàn hệ thống hay không. Hai phép kiểm trên vẫn giữ lại
   * (chứng minh không có N+1 tuyệt đối — số câu không tỉ lệ với số Case), nhưng cần THÊM một phép kiểm dùng vai
   * KHÔNG PHẢI Quản trị: `P.mbManager` (grant `branchId` = MB cụ thể) — mỗi Case cần `can()` đều phải hỏi
   * database thật (`branchOfClass`/`branchesOfStudent`), nên nếu code quay lại quét toàn hệ thống, thêm Case ở
   * một CHI NHÁNH KHÁC (ngoài phạm vi QL MB) sẽ vẫn làm số câu `prepare` tăng — bắt đúng lỗi planning lo ngại.
   */

  /** Thêm N Case ở một lớp thuộc một CHI NHÁNH cụ thể — học viên tạo MỚI, gắn thẳng branchId đó (không mượn `taoHocVien`, vốn luôn gắn branch_id = MB). */
  function themNhieuCaseTaiChiNhanh(cid: number, branchId: number, soLuong: number) {
    for (let i = 0; i < soLuong; i += 1) {
      soThuTu += 1;
      const tag = `QA17R2-${soThuTu}`;
      const ten = `Hoc vien ${tag}`;
      const sid = Number(conn.prepare(
        `INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
      ).run(`PISA-${tag}`, ten, ten.toLowerCase(), branchId, NOW).lastInsertRowid);
      conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-08-03', ?)`)
        .run(sid, cid, NOW);
      conn.prepare(
        `INSERT INTO sos_cases (student_id, topic, category, origin_kind, status, sos_level, title, detected_at, created_at)
         VALUES (?, 'listening', 'listening', 'teacher_report', 'open', 1, 'PR-Qa T17-fix round2 đếm truy vấn', ?, ?)`,
      ).run(sid, TODAY, NOW);
    }
  }

  check('PR-Qa (17, fix round 2) · vai QL chi nhánh MB: thêm Case ở CHI NHÁNH KHÁC không làm tăng số câu lệnh', () => {
    const mbClass = classId('MB FT 101');
    const CP = (conn.prepare(`SELECT id FROM branches WHERE code = 'CP'`).get() as any).id as number;
    assert(CP && CP !== MB, `Cần một chi nhánh KHÁC MB để phép kiểm có ý nghĩa (CP=${CP}, MB=${MB})`);
    // taoLop (helper của file này) luôn gắn branch_id = MB — tạo thẳng bằng intake.createClass với branchId = CP
    // để có một lớp THẬT SỰ thuộc chi nhánh khác (mã lớp phải bắt đầu bằng đúng mã chi nhánh CP).
    const cpClass = (intake.createClass(P.admin, {
      code: 'CP FT QA17R2', branchId: CP, kind: 'FT', isFastTrack: true, startDate: '2026-08-03',
    }) as any).id as number;

    const truocDsHv = demTruyVan(() => { hvl.danhSachHocVienLop(P.mbManager, {}); });
    const truocOverview = demTruyVan(() => { classes.classOverview(P.mbManager, mbClass); });
    themNhieuCaseTaiChiNhanh(cpClass, CP, 15); // 15 Case ở lớp thuộc CP — ngoài phạm vi QL MB.
    const sauDsHv = demTruyVan(() => { hvl.danhSachHocVienLop(P.mbManager, {}); });
    const sauOverview = demTruyVan(() => { classes.classOverview(P.mbManager, mbClass); });

    assert(sauDsHv <= truocDsHv + 3,
      `Thêm 15 Case ở chi nhánh CP khiến danhSachHocVienLop (QL MB) tăng từ ${truocDsHv} lên ${sauDsHv} câu lệnh — nghi vấn quét ngoài phạm vi chi nhánh`);
    assert(sauOverview <= truocOverview + 3,
      `Thêm 15 Case ở chi nhánh CP khiến classOverview (QL MB, lớp MB) tăng từ ${truocOverview} lên ${sauOverview} câu lệnh — nghi vấn quét ngoài phạm vi chi nhánh`);
  });

  check('GIAM-DOC-BC c · listCases: tài khoản kiêm QL chi nhánh + Quản trị (phạm vi toàn hệ thống, grant QL đứng trước) — không hỏi chi nhánh từng HV', () => {
    /* Bản chính: QL + QT + GV — `scopeFor(ATTEMPT_VIEW).all` nhưng `can()` gặp grant QL (theo chi nhánh) trước → `branchesOfStudent` một câu mỗi em. */
    const kiem = { ...P.mbManager, grants: [...P.mbManager.grants, ...P.admin.grants], roleKeys: [...new Set([...P.mbManager.roleKeys, ...P.admin.roleKeys])] };
    let cnEm = 0, tong = 0, json = '';
    const orig = conn.prepare.bind(conn);
    (conn as any).prepare = (sql: string) => { tong += 1; if (/^SELECT DISTINCT c\.branch_id AS b FROM enrollments/.test(sql.trim())) cnEm += 1; return orig(sql); };
    try { json = chayTrongRequest('GET', () => JSON.stringify(casesMod.listCases(kiem, {}).rows)); } finally { (conn as any).prepare = orig; }
    const qt = demTruyVan(() => { chayTrongRequest('GET', () => casesMod.listCases(P.admin, {})); });
    assert(json.length > 2, 'phép kiểm rỗng: không có Case nào');
    assert(cnEm === 0 && tong <= qt + 5, `${cnEm} câu chi nhánh từng HV · ${tong} câu (Quản trị thuần ${qt}) — listCases phải nạp trước phạm vi HV, không N+1`);
    assert(json === JSON.stringify(casesMod.listCases(kiem, {}).rows), 'danh sách Case khác khi đọc ngoài request (không nạp trước)');
  });

  // ------------------------------------------------------------------ Task 17 (fix round 2 — review Opus) · badge lệch khi học viên tạm dừng

  check('PR-Qa (17, fix round 2) · classOverview: học viên đã TẠM DỪNG không được tính vào "n Case đang mở" (khớp lại "Cần hỗ trợ")', () => {
    const cid = taoLop('MB FT QA17E', 'FT');
    const a = taoHocVien({ cid, ft: true, target: 6.5 });
    const at = themLuot({ ...a, cid, no: 2, kind: 'mock', weekStart: '2026-09-07' });
    conn.prepare(
      `INSERT INTO sos_cases (student_id, cycle_id, attempt_id, topic, category, origin_kind, status, sos_level, title, detected_at, created_at)
       VALUES (?, ?, ?, 'listening', 'listening', 'teacher_report', 'open', 1, 'PR-Qa T17R2 paused', ?, ?)`,
    ).run(a.sid, a.cycleId, at, TODAY, NOW);
    eq(classes.classOverview(P.admin, cid).soCaseMo, 1, 'Trước khi tạm dừng: 1 Case đang mở, đúng bằng danh sách "Cần hỗ trợ"');

    // Không có hàm nghiệp vụ sẵn để "tạm dừng" một enrollment (đã tìm trong students.ts/intake.ts/transition.ts) — cập nhật thẳng cột trạng thái.
    conn.prepare(`UPDATE enrollments SET status = 'paused' WHERE student_id = ? AND class_id = ?`).run(a.sid, cid);

    const roster = casesMod.listCases(P.admin, { classId: cid }).rows.filter((c: any) => c.status !== 'done').length;
    eq(classes.classOverview(P.admin, cid).soCaseMo, 0,
      'HV đã tạm dừng không còn trong roster "Cần hỗ trợ" — badge phải về 0, không đếm Case của HV qua fallback lớp lúc đánh giá');
    eq(roster, 1, 'Nợ để lại quirk cases.ts: listCases({classId}) vẫn trả case này qua fallback a.class_id — badge KHÔNG được dùng con số này thẳng');
  });
  const lt: any = await import('../classes/lichThi.ts');
  check('PR-18 (K4-13, K5-15) · Lịch thi: mọi dòng trang = đúng điều kiện `vaoLichThi` mà chip "Lịch thi N" dùng trên danh sách đã tải; em ngoài tháng không vào', () => {
    for (const thang of [null, TODAY.slice(0, 7)]) {
      const trang = lt.danhSachLichThi(P.admin, { thang });
      for (const r of trang.rows) assert(d.vaoLichThi(r.lichThi, !r.thuong, trang.thang), `HV ${r.studentId} (${JSON.stringify(r.lichThi)}) không thuộc ${trang.thang}`);
    }
    const l = (trangThai: string, thang: string | null) => ({ trangThai, ngay: null, thang, tuan: null });
    assert(d.vaoLichThi(l('chua-co', null), true, ['2026-09']) && !d.vaoLichThi(l('chua-co', null), false, ['2026-09']), 'chưa có dự kiến: chỉ em FT');
    assert(d.vaoLichThi(l('da-thi', '2026-09'), false, ['2026-09']) && !d.vaoLichThi(l('da-thi', '2026-07'), true, ['2026-09']), 'đã thi tháng ngoài khoảng không vào');
  });

  check('PR-18 (K4-12) · badgeLop: thiếu GVCN → chip "Thiếu GVCN" (Phân công), thiếu tuần bắt đầu → "Thiếu tuần đầu" không số', () => {
    const goc = { vai: 'ql' as const, needsPlacement: false, canXepLop: 0, missingSkills: [] as string[], phase: 'running' };
    const tat = (b: any) => [...b.hien, ...b.an];
    const gv = tat(d.badgeLop({ ...goc, thieuLop: ['core_teacher'] }));
    assert(gv.some((x: any) => x.key === 'thieu-gv' && /Thiếu GVCN/.test(x.nhan)) && !gv.some((x: any) => x.key === 'thieu-tt'), JSON.stringify(gv));
    const tt = tat(d.badgeLop({ ...goc, thieuLop: ['class_start_week'] }));
    assert(tt.some((x: any) => x.key === 'thieu-tt' && x.nhan === 'Thiếu tuần đầu'), JSON.stringify(tt));
    assert(!tat(d.badgeLop({ ...goc, thieuLop: [] })).some((x: any) => /^thieu-/.test(x.key)), 'không thiếu → không chip');
  });

  check('PR-18 (K4-18, B5-15, K4-20) · idTrungTen; dienTheoGvcn điền ô dạy được một phần khi không ô nào khớp đủ; hoàn tác chuyển ngay ghi before.classId', () => {
    const tr = d.idTrungTen([{ id: 1, fullName: 'Nguyễn An' }, { id: 2, fullName: ' nguyễn  an' }, { id: 3, fullName: 'Lê Bình' }]);
    assert(tr.has(1) && tr.has(2) && !tr.has(3), JSON.stringify([...tr]));
    const o = d.oPhanCong('FOU', ['listening', 'reading', 'writing', 'speaking'], { tach: false });
    const c = d.dienTheoGvcn(o, { gvcn: 7 }, 'gvcn', 7, [{ id: 7, skills: ['reading', 'writing'] }], 'FOU');
    assert(c['gop-fou'] === 7 && d.kiemPhanCong('FOU', ['listening', 'reading', 'writing', 'speaking'], d.slotsTuO(o, c)).every((x: any) => x.khoa !== 'gvcn'), JSON.stringify(c));
    const src = fsMod.readFileSync(pathMod.join(REPO, 'server/src/classes/hoanTacChuyenNgay.ts'), 'utf8');
    assert(/before: \{ classId: lopDang\.get\(em\) \}/.test(src), 'audit hoàn tác thiếu before.classId');
  });

  /* HV-LOC-TVV (chủ SP 28/11): ô TVV — chạy trong tệp này (cùng trang Học viên & Lớp), không đăng ký tệp riêng ở run.ts: tệp độc lập mới đổi cách
     chia nhóm của check và làm lộ lỗi có sẵn (libsql panic khi `prOv11f` rồi `khung` chung một nhóm). */
  await (await import('./prHvLocTvv.tests.ts')).runPrHvLocTvvTests(t as any);
}
