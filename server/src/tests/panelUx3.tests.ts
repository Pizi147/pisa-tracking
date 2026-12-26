/**
 * PHÉP KIỂM PR-UX3 — panel Học viên & Lớp theo khuôn chung + badge còn lại (spec 2026-09-23 §1 N-3, N-4, §3).
 * Harness do `run.ts` sở hữu và truyền vào — file này không tự mở database (trừ phép cần dữ liệu thật).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const REPO = path.join(ROOT, '..');

/** Bỏ chú thích để phép kiểm nguồn chỉ nhìn mã thật (như `hoSoHocVien.tests.ts`). */
function boChuThich(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}
const doc = (rel: string) => fs.readFileSync(path.join(REPO, rel), 'utf8');
export const docSach = (rel: string) => boChuThich(doc(rel));

export async function runPanelUx3Tests(t: YThucTestKit) {
  const { check, assert } = t;
  const d = await import('../../../shared/domain/index.ts');
  console.log('\nPR-UX3 · Panel Danh sách học sinh + badge còn lại');

  // ==================================================================== 1. Bộ chọn ngày / tuần / tháng (hàm thuần)

  check('UX3 (1) · dsNgayGan: "Hôm nay, 14/09/26" · "Hôm qua, 13/09/26" · "Thứ Bảy, 12/09/26"; luôn có năm (NHẸ HƠN 22/11)', () => {
    const ds = d.dsNgayGan('2026-09-14', 4);
    assert(ds.length === 4, `số ngày ${ds.length}`);
    assert(ds[0].nhan === 'Hôm nay, 14/09/26' && ds[0].giaTri === '2026-09-14', JSON.stringify(ds[0]));
    assert(ds[1].nhan === 'Hôm qua, 13/09/26', JSON.stringify(ds[1]));
    assert(ds[2].nhan === 'Thứ Bảy, 12/09/26' && ds[3].nhan === 'Thứ Sáu, 11/09/26', JSON.stringify(ds.slice(2)));
    assert(ds.every((x: any) => /\/26$/.test(x.nhan)), 'thiếu năm');
  });

  check('UX3 (1) · dsNgayGan: qua năm thì có năm; ngày hỏng → rỗng', () => {
    const ds = d.dsNgayGan('2027-01-01', 3);
    assert(ds[1].nhan === 'Hôm qua, 31/12/26', ds[1].nhan);
    assert(d.dsNgayGan('không phải ngày', 3).length === 0, 'ngày hỏng phải ra rỗng');
  });

  check('UX3 (1) · dsTuan: giá trị = thứ Hai, nhãn qua tuanLich (W4 AUG → W1 SEP), phụ "dd/mm/yy – dd/mm/yy"', () => {
    const ds = d.dsTuan('2026-08-26', 1, 2);
    assert(ds.map((x: any) => x.giaTri).join() === '2026-08-17,2026-08-24,2026-08-31,2026-09-07', ds.map((x: any) => x.giaTri).join());
    assert(ds.map((x: any) => x.nhan).join() === 'W3 AUG,W4 AUG,W1 SEP,W2 SEP', ds.map((x: any) => x.nhan).join());
    assert(ds[2].phu === '31/08/26 – 06/09/26', String(ds[2].phu));
  });

  check('UX3 (1) · dsTuan qua năm: tuần thuộc tháng của năm khác hiện kèm năm', () => {
    const ds = d.dsTuan('2026-12-23', 0, 2);
    assert(ds[0].nhan === 'W4 DEC' && ds[2].nhan === 'W1 JAN 2027', ds.map((x: any) => x.nhan).join());
  });

  check('UX3 (1) · cuoiTuan: Chủ nhật; có hôm nay thì cắt về hôm nay (máy chủ chặn tương lai)', () => {
    assert(d.cuoiTuan('2026-09-14') === '2026-09-20', d.cuoiTuan('2026-09-14'));
    assert(d.cuoiTuan('2026-09-14', '2026-09-16') === '2026-09-16', 'tuần hiện tại phải cắt về hôm nay');
    assert(d.cuoiTuan('2026-09-07', '2026-09-16') === '2026-09-13', 'tuần đã qua giữ Chủ nhật');
    assert(d.cuoiTuan('2026-09-16') === '2026-09-20', 'ngày giữa tuần vẫn ra Chủ nhật của tuần đó');
  });

  check('UX3 (1) · dsThang: "11/2026", qua năm sang 01/2027', () => {
    const ds = d.dsThang('2026-11-05', 3);
    assert(ds.map((x: any) => x.giaTri).join() === '2026-11,2026-12,2027-01', ds.map((x: any) => x.giaTri).join());
    assert(ds.map((x: any) => x.nhan).join() === '11/2026,12/2026,01/2027', ds.map((x: any) => x.nhan).join());
  });

  check('UX3 (1) · nhanDotNgan: mock → MT2, Progress Test, Final Test; không có đợt → null', () => {
    assert(d.nhanDotNgan('mock', 2) === 'MT2', 'mock');
    assert(d.nhanDotNgan('progress', 1) === 'Progress Test' && d.nhanDotNgan('final', 2) === 'Final Test', 'lớp thường không mang MT');
    assert(d.nhanDotNgan(null, null) === null, 'không có đợt');
  });

  // ==================================================================== 1. Chữ và badge

  check('UX3 (1) · CASE_OUTCOME_LABEL bằng đúng bốn nhãn FOLLOWUP_OUTCOME_LABEL trừ "Chưa đủ dữ liệu"; khoá giữ nguyên', () => {
    const cu = Object.keys(d.CASE_OUTCOME_LABEL).join();
    assert(cu === 'much_better,improved,unchanged,worse', cu);
    const moi = Object.values(d.CASE_OUTCOME_LABEL).join();
    assert(moi === 'Tiến bộ rõ,Tiến bộ một phần,Không tiến bộ,Kém hơn', moi);
    const theoDoi = [d.FOLLOWUP_OUTCOME_LABEL.improved, d.FOLLOWUP_OUTCOME_LABEL.partial, d.FOLLOWUP_OUTCOME_LABEL.unchanged, d.FOLLOWUP_OUTCOME_LABEL.worse].join();
    assert(theoDoi === moi, 'nhãn kết quả Case và kết quả PA phải cùng bộ chữ');
  });

  check('UX3 (1) · PLAN_DECISION_NGAN/NGHIA/NUT_LUU_KET_QUA đủ khoá, nghĩa ≤ 45 ký tự, không "Hãy"', () => {
    for (const k of d.PLAN_DECISIONS) {
      assert(d.PLAN_DECISION_NGAN[k] && d.PLAN_DECISION_NGHIA[k] && d.NUT_LUU_KET_QUA[k], `thiếu nhãn ${k}`);
      assert(d.PLAN_DECISION_NGHIA[k].length <= 45, `nghĩa ${k} dài ${d.PLAN_DECISION_NGHIA[k].length}`);
      assert(!/^Hãy/.test(d.PLAN_DECISION_NGHIA[k]), `nghĩa ${k} mở bằng "Hãy"`);
    }
    assert(d.PLAN_DECISION_NGAN.ask_manager === 'Xin hỗ trợ Head' && d.NUT_LUU_KET_QUA.keep === 'Lưu', 'chữ chốt');
  });

  check('UX3 (1) · viecTiepCuaEm: động từ + đối tượng, hạn tách riêng; không còn "Cập nhật"/"Xác định nguyên nhân"', () => {
    const v = d.viecTiepCuaEm({
      nhapDiem: { kyNang: ['listening', 'reading'], dot: 'Progress Test', quaHan: false },
      cases: [
        { caseId: 1, topic: 'writing2', viecTiep: { chu: 'Thêm PA', loaiHan: 'lap-pa', han: null } },
        { caseId: 2, topic: 'listening', viecTiep: { chu: 'Kết quả PA Nghe podcast', loaiHan: 'cap-nhat-pa', han: '2026-09-13', paId: 9 } },
      ],
      yThuc: null,
      homNay: '2026-09-16',
    });
    const nd = v.find((x: any) => /^Nhập điểm/.test(x.viec));
    assert(nd && nd.viec === 'Nhập điểm L, R · Progress Test' && nd.han === null, JSON.stringify(nd));
    const dp = v.find((x: any) => /^Thêm PA/.test(x.viec));
    assert(dp && dp.viec === 'Thêm PA W2' && dp.quaHanNgay === null, JSON.stringify(dp));
    const gk = v.find((x: any) => /^Kết quả/.test(x.viec));
    assert(gk && gk.viec === 'Kết quả PA L · kỳ W4 AUG – W1 SEP' && gk.han === 'hạn 13/09/26' && gk.quaHanNgay === 3 && gk.tone === 'danger'
      && gk.title === 'Kết quả PA Nghe podcast · Listening · kỳ W4 AUG – W1 SEP · hạn 13/09/26 · quá hạn 3 ngày', JSON.stringify(gk));
    assert(!/Cập nhật|Xác định nguyên nhân/.test(JSON.stringify(v)), JSON.stringify(v));
  });

  check('UX3 (1) · badgeLop: "{n} bài chờ chấm" (tooltip giữ câu cũ), "{n} HV cần xếp lớp tiếp" (PR-HVL B4: gộp hết khoá + chưa lộ trình)', () => {
    const b = d.badgeLop({ vai: 'gv', needsPlacement: true, canXepLop: 4, missingSkills: [], 
      phase: 'running', thieuLop: ['class_start_week'], soViecQuaHan: 2 });
    const tatCa = [...b.hien, ...b.an];
    assert(tatCa.find((x: any) => x.key === 'xep-lop')?.nhan === 'Cần xếp lớp tiếp · 4', 'xep-lop');
    assert(!tatCa.some((x: any) => x.key === 'cham'), 'badge "Chờ chấm" đã bỏ (chủ SP 29/11)');
    assert(!tatCa.some((x: any) => x.key === 'case'), 'badge "Case mở" đã bỏ');
    assert(b.hien.length === 2, 'tối đa 2 badge');
  });

  check('UX3 (1) · attemptProgressView: SOS tạm thời (IELTS "SOS 2 tạm thời"; lớp thường "1/3 môn đạt · tạm thời") có tamThoi + tooltip, không ⚠', () => {
    const ielts = d.attemptProgressView({ scored: 2, required: 4, passed: null, sos: 2 });
    assert(ielts.text === 'SOS 2 tạm thời · 2/4 kỹ năng' && ielts.tamThoi === true && ielts.title === 'Tạm thời: 2/4 kỹ năng có điểm', JSON.stringify(ielts));
    const ratio = d.attemptProgressView({ scored: 3, required: 4, passed: null, sos: 2, cheDo: 'ratio' });
    assert(ratio.text === '1/3 môn đạt · tạm thời' && ratio.tamThoi === true && ratio.title === 'Tạm thời: 3/4 môn có điểm', JSON.stringify(ratio));
    const dayDu = d.attemptProgressView({ scored: 4, required: 4, passed: false, sos: 2 });
    assert(!dayDu.tamThoi, 'đủ điểm thì không còn tạm thời');
    assert(!/⚠/.test(JSON.stringify([ielts, ratio, dayDu])), '⚠ chỉ nghĩa quá hạn');
  });

  check('UX3 (1) · ketQuaGanNhat: SOS tạm thời là "SOS 2" + sosTamThoi (không còn chữ "· tạm thời" trong badge)', () => {
    const k = d.ketQuaGanNhat({ mode: 'ielts_band', attemptLabel: 'MT2', sosLevel: 2, provisional: true, scored: 2, required: 4, failed: null,
      overall: null, expectation: 6.5, belowSkills: [], failedSkills: [] });
    assert(k.sos === 'SOS 2' && k.sosTamThoi === true, JSON.stringify(k));
  });

  check('UX3 (1) · tienDoCase: 4 dạng chữ, việc tiếp "Ghi kết quả PA"', () => {
    const f = d.tienDoCase;
    const PA = (o: any = {}) => ({ status: 'started', lastOutcome: null, actionDue: null, actionOverdue: false, pendingApproval: false, approvalDue: null, preset: false, confirmedAt: null, ...o });
    const C = { status: 'in_progress', followUntil: '2026-08-30', followOverdue: false };
    assert(f([], C).text === 'Chưa có PA', 'không PA');
    assert(f([PA()], C).text === '1 PA · chưa có kết quả', 'chưa có kết quả');
    assert(f([PA({ lastOutcome: 'improved' }), PA()], C).text === '2 PA · 1 có kết quả', 'một phần');
    assert(f([PA({ lastOutcome: 'improved' }), PA({ lastOutcome: 'partial' })], C).text === '2 PA · đủ kết quả', 'đủ');
    assert(f([], C).tiep?.text === 'Kết quả PA', 'việc tiếp');
  });

  // ==================================================================== 2. Máy chủ: chữ việc, đường dẫn mở ngăn Case, người làm PA

  const { conn } = t;
  const myworkSvc: any = await import('../worklist/mywork.ts');
  const casesSvc: any = await import('../cases/cases.ts');
  const nguoiXem = Object.values(t.P);

  check('UX3 (2) · việc "Ghi kết quả" mở thẳng ngăn Case đúng PA: href có case=, pa=, viec=ghi-ket-qua; nhãn không còn "Cập nhật"', () => {
    let thay = 0;
    for (const who of nguoiXem) {
      const nhom = (myworkSvc.myWork(who, {}).groups as any[]).find((g) => g.key === 'ghi_ket_qua_pa');
      if (!nhom) continue;
      assert(nhom.label === 'Kết quả PA', `nhãn nhóm: ${nhom.label}`);
      for (const it of nhom.items) {
        assert(!/Cập nhật/.test(`${it.tieuDe} ${it.actionLabel} ${it.statusLabel}`), `${it.key}: còn chữ "Cập nhật"`);
        if (!it.studentId) continue;
        thay++;
        const q = new URL(it.href, 'http://x').searchParams;
        assert(q.get('viec') === 'ghi-ket-qua' && q.get('case') === String(it.caseId) && /^\d+$/.test(q.get('pa') ?? ''), `href ${it.href}`);
      }
    }
    assert(thay >= 1, 'Dữ liệu mẫu phải có ít nhất một việc Ghi kết quả có học viên');
  });

  check('UX3 (2) · duongHoSoHocVien ↔ docThamSoHoSo: khoá "viec" đi và về; giá trị lạ bị bỏ', () => {
    const url = d.duongHoSoHocVien(7, { caseId: 3, paId: 9, viec: 'ghi-ket-qua' });
    assert(url === '/hoc-vien/7?case=3&pa=9&viec=ghi-ket-qua', url);
    const q = new URL(url, 'http://x').searchParams;
    assert(JSON.stringify(d.docThamSoHoSo((k: string) => q.get(k))) === JSON.stringify({ caseId: 3, paId: 9, viec: 'ghi-ket-qua' }), 'đọc lại');
    assert(d.docThamSoHoSo((k: string) => (k === 'viec' ? 'xoa-het' : null)).viec === undefined, 'giá trị lạ phải bị bỏ');
  });

  check('UX3 (2) · caseDetail: mỗi PA có khoá performerUserId (số hoặc null)', () => {
    const row = conn.prepare(
      `SELECT c.id FROM sos_cases c JOIN case_interventions iv ON iv.case_id = c.id AND iv.performer_user_id IS NOT NULL LIMIT 1`,
    ).get() as { id: number } | undefined;
    assert(row, 'Dữ liệu mẫu phải có Case có PA với người làm là tài khoản');
    const detail = casesSvc.caseDetail(t.P.admin, row!.id) as any;
    assert(detail.interventions.length > 0 && detail.interventions.every((i: any) => 'performerUserId' in i), 'thiếu khoá performerUserId');
    assert(detail.interventions.some((i: any) => typeof i.performerUserId === 'number'), 'phải có ít nhất một người làm là tài khoản');
  });

  // ==================================================================== 3-5. Ngăn Case một panel, Ghi kết quả, bảng kỹ năng (kiểm nguồn)

  check('UX3 (3) · NganCase là MỘT panel: không <Modal, không Lộ trình ${…}, không fmtDate; giao kèo data-pa-id giữ ở CasePanel', () => {
    const ngan = docSach('web/src/modules/students/NganCase.tsx');
    const thanCase = docSach('web/src/modules/cases/CasePanel.tsx');
    for (const [ten, src] of [['NganCase.tsx', ngan], ['CasePanel.tsx', thanCase]] as const) {
      assert(!/<Modal\b/.test(src), `${ten} còn <Modal`);
      assert(!/Lộ trình \$\{/.test(src), `${ten} còn "Lộ trình \${…}"`);
      assert(!/fmtDate\(/.test(src), `${ten} còn fmtDate(`);
    }
    assert(/data-pa-id=\{/.test(thanCase), 'CasePanel mất data-pa-id (giao kèo với Hành trình)');
    assert((ngan.match(/<KhungPanel\b/g) ?? []).length >= 1 && /quayLai/.test(ngan), 'NganCase phải dựng bằng KhungPanel có dòng quay lại');
  });

  check('UX3 (4) · Ghi kết quả / Thêm PA / Hoàn thành / Trả lời: panel, không <Modal, không type="date", không khongDoi=, không "Xin hỗ trợ từ Quản lý"', () => {
    for (const f of ['web/src/modules/cases/CapNhatTuan.tsx', 'web/src/modules/cases/ThaoTacCase.tsx', 'web/src/modules/cases/CasePanel.tsx']) {
      const src = docSach(f);
      assert(!/<Modal\b/.test(src), `${f} còn <Modal`);
      assert(!/type="date"/.test(src), `${f} còn type="date"`);
      assert(!/khongDoi=/.test(src), `${f} còn khongDoi=`);
      assert(!/Xin hỗ trợ từ Head/.test(src), `${f} còn "Xin hỗ trợ từ Quản lý"`);
      assert(!/fmtDate\(/.test(src), `${f} còn fmtDate(`);
    }
    const tt = docSach('web/src/modules/cases/ThaoTacCase.tsx');
    assert(/CASE_OUTCOMES\.map/.test(tt) && /CASE_OUTCOME_LABEL\[o\]/.test(tt), 'bốn nút Hoàn thành phải lấy từ CASE_OUTCOME_LABEL (nguồn duy nhất)');
    assert(!/ResultDialog|ApprovalDialog|OutcomeDialog|ActionDialog/.test(docSach('web/src/modules/cases/CasePanel.tsx')), 'CasePanel còn hộp thoại cũ');
  });

  check('UX3 (5) · SkillBoard: bảng hàng lớn/nhỏ, không form/hộp thoại trong trang, không fmtDate/"Cập nhật PA"; KetQuaDot không ⚠', () => {
    const sb = docSach('web/src/modules/cases/SkillBoard.tsx');
    for (const cam of ['CapNhatTuanForm', 'ActionDialog', 'OutcomeDialog', 'loai="cap-nhat-pa"', 'fmtDate(', 'Cập nhật PA']) {
      assert(!sb.includes(cam), `SkillBoard còn "${cam}"`);
    }
    assert(!doc('web/src/ui/KetQuaDot.tsx').includes("'⚠'"), "KetQuaDot còn '⚠'");
  });

  // ==================================================================== 6-8. Tạo Case, Ý thức, Học viên & Lớp

  check('UX3 (6) · QuickReport: chữ ký props giữ đủ khoá cũ + `lop` (PR-LT2a: `signal` đã bỏ cùng mô hình tín hiệu)', () => {
    const src = doc('web/src/modules/cases/QuickReport.tsx');
    const m = /export function QuickReport\(\{([\s\S]*?)\}: \{/.exec(src);
    assert(m, 'không đọc được chữ ký QuickReport');
    const khoa = m![1].split(',').map((x) => x.trim()).filter(Boolean);
    for (const k of ['open', 'onClose', 'studentId', 'studentName', 'cycleId', 'onDone', 'students', 'onPickStudent', 'lop']) {
      assert(khoa.includes(k), `QuickReport mất prop "${k}"`);
    }
    assert(!khoa.includes('signal'), 'QuickReport không còn prop `signal` (Tạo Case từ tín hiệu đã bỏ)');
  });

  check('UX3 (6) · mucQuanLyHocVien: HV lớp thường (GVCN) có Lộ trình tiếp theo + Chuyển lớp, KHÔNG Kết luận lộ trình; FT (QL) có; GVBM không có mục nào', () => {
    const quyenGvcn = { ghiLoTrinhTiep: true, chuyenLop: true, tamDung: true, quayLai: false, ketThuc: true, luuTru: false, boLuuTru: false };
    const thuong = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: quyenGvcn }, cycle: { ratio: true }, status: 'active' }).map((x: any) => x.key);
    assert(thuong.includes('lo-trinh-tiep') && thuong.includes('chuyen-lop') && !thuong.includes('outcome') && !thuong.includes('lo-trinh'), thuong.join());
    const quyenQl = { ...quyenGvcn, ghiLoTrinhTiep: false, luuTru: true };
    const ft = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: quyenQl }, cycle: { ratio: false }, status: 'active' }).map((x: any) => x.key);
    assert(ft.includes('outcome') && ft.includes('lo-trinh') && ft.includes('chuyen-lop') && ft.includes('tam-dung-ket-thuc'), ft.join());   // P7: không còn mục Lưu trữ riêng
    const gvbm = d.mucQuanLyHocVien({ canEdit: false, lopHoc: null, cycle: { ratio: false }, status: 'active' });
    assert(gvbm.length === 0, `GVBM có mục: ${JSON.stringify(gvbm)}`);
    assert(d.mucQuanLyHocVien({ canEdit: false, lopHoc: { quyen: { ...quyenQl, quayLai: true } }, cycle: null, status: 'inactive' }).some((x: any) => x.key === 'quay-lai'), 'HV tạm dừng phải có Quay lại học');
  });

  // ==================================================================== 10. Quét nguồn một lần: mọi panel UX3 theo một khuôn

  const PANEL_UX3 = [
    'cases/QuickReport', 'cases/CasePanel', 'cases/CapNhatTuan', 'cases/ThaoTacCase', 'cases/SkillBoard',
    'students/NganCase', 'students/ChuyenLopPanel', 'students/StudentManagePanel',   // OV-3b: LoTrinhTiepPanel đã xoá
    /* PR-YT4: bốn panel PA v3 → Xác nhận xử lý · Đã thực hiện · Khai bậc · Xem lần xử lý. */
    'yThuc/RecordViolationPanel', 'yThuc/XacNhanXuLyPanel', 'yThuc/KhaiBacPanel',   // PR-70 N278 ②: Đã thực hiện đã gỡ
    'yThuc/XuLyDaXong',   // PR-E N298: thay XemXuLyPanel
    'classes/TeacherAssignPanel',
  ].map((f) => `web/src/modules/${f}.tsx`);
  const CAM: [string, RegExp][] = [
    ['<Modal', /<Modal\b/], ['<Drawer', /<Drawer\b/], ['type="date"', /type="date"/], ['type="month"', /type="month"/], ['max-w-{sm..7xl} (bề rộng hộp cũ)', /max-w-(xs|sm|md|lg|xl|[2-7]xl)\b/],
    ['SectionNote', /SectionNote/], ['fmtDate(', /fmtDate\(/], ['(B05)', /\(B05\)/], ['[khoá]', /\[khoá\]/], ['HS', /\bHS\b/],
    ['Lộ trình ${', /Lộ trình \$\{/], ['Đã tốt hơn hẳn', /Đã tốt hơn hẳn/], ['Cập nhật kết quả', /Cập nhật kết quả/],
    ['Lưu ý bàn giao', /Lưu ý bàn giao/], ['← Chọn việc khác', /← Chọn việc khác/],
  ];

  check('UX3 (10) · 15 panel UX3: không hộp giữa màn, không ô lịch trình duyệt, không chữ dev/cũ (một lần quét)', () => {
    const vi: string[] = [];
    for (const f of PANEL_UX3) {
      const src = docSach(f);
      for (const [ten, re] of CAM) if (re.test(src)) vi.push(`${f}: ${ten}`);
    }
    assert(vi.length === 0, `Còn ${vi.length} chỗ:\n    ${vi.join('\n    ')}`);
  });

  check('UX3 (10) · mọi placeholder ở panel UX3: "Ví dụ: …" (≤ 45 ký tự), "Gõ …", "Chọn …" hoặc "Tìm …"', () => {
    const sai: string[] = [];
    for (const f of PANEL_UX3) {
      for (const m of docSach(f).matchAll(/placeholder="([^"]*)"/g)) {
        /* PR-PA (§8): ô người của mẫu PA (FormPa, Người dạy tuần này) — chữ mockup pa-dong-bo. */
        if (!/^(Ví dụ: .{1,45}|Gõ .*|Chọn .*|Tìm .*|Chi tiết nếu cần|Chưa chọn · gõ tên để tìm)$/.test(m[1])) sai.push(`${f}: "${m[1]}"`);
      }
    }
    assert(sai.length === 0, `Placeholder sai luật:\n    ${sai.join('\n    ')}`);
  });

  /* UI-Y-THUC-LOP / UI-Y-THUC-HV (luật V5: ⚠ = quá hạn): bảng lớp và tab HV vẽ ⚠ ở khối vi phạm / Trao đổi với PH QUÁ HẠN như mockup — không còn trong danh sách. */
  check('UX3 (7) · nhắc Ý thức không ⚠: HangTab, CanhBaoYThuc', () => {
    for (const f of ['web/src/ui/HangTab.tsx', 'web/src/modules/classes/CanhBaoYThuc.tsx']) {
      assert(!docSach(f).includes('⚠'), `${f} còn ⚠`);
    }
  });

  // ==================================================================== Biên và hồi quy (thêm sau khi bấm thử)

  check('UX3 (1) · dsNgayGan/dsThang: số lượng 0 → rỗng; dsTuan(0, 0) đúng MỘT tuần = thứ Hai của tuần hôm nay', () => {
    assert(d.dsNgayGan('2026-09-14', 0).length === 0 && d.dsThang('2026-09-14', 0).length === 0, 'rỗng');
    const t = d.dsTuan('2026-09-17', 0, 0);
    assert(t.length === 1 && t[0].giaTri === '2026-09-14', JSON.stringify(t));
  });

  check('UX3 (1) · cuoiTuan: đưa vào Chủ nhật thì giữ nguyên (không nhảy sang tuần sau)', () => {
    assert(d.cuoiTuan('2026-09-20') === '2026-09-20', d.cuoiTuan('2026-09-20'));
    assert(d.cuoiTuan('2026-09-20', '2026-09-30') === '2026-09-20', 'hôm nay sau Chủ nhật thì không cắt');
  });

  check('UX3 (1) · nhanDotNgan: loại lạ vẫn ra chữ ("Bài kiểm tra"), không ném lỗi; mock không có số → null', () => {
    assert(d.nhanDotNgan('x_la', 3) === 'Bài kiểm tra', String(d.nhanDotNgan('x_la', 3)));
    assert(d.nhanDotNgan('mock', null) === null, 'mock không số');
  });

  check('UX3 (1) · viecTiepCuaEm: Case xong / không việc không sinh dòng; danh sách xếp đỏ → vàng → xanh', () => {
    const v = d.viecTiepCuaEm({
      nhapDiem: null,
      cases: [
        { caseId: 1, topic: 'reading', viecTiep: null },
        { caseId: 2, topic: 'speaking', viecTiep: null },
        { caseId: 3, topic: 'listening', viecTiep: { chu: 'Kết quả PA A', loaiHan: 'cap-nhat-pa', han: '2026-09-20', paId: 1 } },
        { caseId: 4, topic: 'writing2', viecTiep: { chu: 'Thêm PA', loaiHan: 'lap-pa', han: null } },
        { caseId: 5, topic: 'reading', viecTiep: { chu: 'Kết quả PA B', loaiHan: 'cap-nhat-pa', han: '2026-09-10', paId: 2 } },
      ],
      yThuc: null,
      homNay: '2026-09-16',
    });
    assert(v.map((x: any) => x.tone).join() === 'danger,warn,info', v.map((x: any) => x.tone).join());
    assert(v.length === 3 && v[0].viec === 'Kết quả PA R · kỳ W4 AUG – W1 SEP' && v[0].quaHanNgay === 6, JSON.stringify(v));
  });

  check('UX3 (1) · tienDoCase: PA đã xong không tính là việc tiếp; Case đã xong không có việc tiếp', () => {
    const PA = (o: any = {}) => ({ status: 'started', lastOutcome: null, actionDue: null, actionOverdue: false, pendingApproval: false, approvalDue: null, preset: false, confirmedAt: null, ...o });
    const C = { status: 'in_progress', followUntil: null as string | null, followOverdue: false };
    assert(d.tienDoCase([PA({ status: 'completed', actionDue: '2026-08-01', actionOverdue: true })], C).tiep === null, 'PA xong vẫn cho việc tiếp');
    assert(d.tienDoCase([PA({ actionDue: '2026-08-01' })], { ...C, status: 'done' }).tiep === null, 'Case xong vẫn cho việc tiếp');
  });

  check('UX3 (1) · attemptProgressView: chưa có điểm nào → không tamThoi; SOS 0 chưa đủ điểm → không tamThoi', () => {
    assert(!d.attemptProgressView({ scored: 0, required: 4, passed: null, sos: null }).tamThoi, 'chưa có điểm');
    assert(!d.attemptProgressView({ scored: 2, required: 4, passed: null, sos: 0 }).tamThoi, 'SOS 0');
  });

  check('UX3 (1) · PLAN_DECISION_NGAN ngắn (≤ 16 ký tự) và các nhãn nút lưu khác nhau từng quyết định', () => {
    for (const k of d.PLAN_DECISIONS) assert(d.PLAN_DECISION_NGAN[k].length <= 16, `${k}: ${d.PLAN_DECISION_NGAN[k]}`);
    assert(new Set(d.PLAN_DECISIONS.map((k) => d.NUT_LUU_KET_QUA[k])).size === d.PLAN_DECISIONS.length, 'nút lưu trùng nhau');
  });

  check('UX3 (2) · duongHoSoHocVien: không truyền viec thì URL không có "viec" (hồi quy các đường dẫn cũ)', () => {
    assert(d.duongHoSoHocVien(7, { caseId: 3, paId: 9 }) === '/hoc-vien/7?case=3&pa=9', d.duongHoSoHocVien(7, { caseId: 3, paId: 9 }));
    assert(d.duongHoSoHocVien(7) === '/hoc-vien/7', 'hồ sơ trơn');
  });

  check('UX3 (6) · mucQuanLyHocVien: thứ tự OV-2b → P7 (Sửa thông tin · Chuyển lớp · Tạm dừng / Kết thúc học, rồi mục khác); N224: HV đã kết thúc học vẫn có mục (chỉ Tạm dừng)', () => {
    const q = { ghiLoTrinhTiep: true, chuyenLop: true, tamDung: true, quayLai: false, ketThuc: true, luuTru: true, boLuuTru: false };
    const ds = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: q }, cycle: { ratio: false }, status: 'active' }).map((x: any) => x.key);
    /* PR-OV2b (mockup overhaul-2 §6): bốn mục chính trước, mục khác (Lộ trình tiếp theo, Lộ trình, Kết quả thi thật…) sau, giữ thứ tự cũ. */
    assert(ds.slice(0, 3).join() === 'info,chuyen-lop,tam-dung-ket-thuc' && ds.indexOf('lo-trinh-tiep') < ds.indexOf('outcome'), ds.join());
    const xong = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: q }, cycle: null, status: 'finished' }).map((x: any) => x.key);
    assert(xong.includes('tam-dung-ket-thuc'), xong.join());   // N224 (chủ SP 15/12): TD ↔ KT — em Kết thúc học → Tạm dừng, có Hoàn tác
    assert(!d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: { ...q, tamDung: false } }, cycle: null, status: 'finished' }).map((x: any) => x.key).includes('tam-dung-ket-thuc'), 'không quyền Tạm dừng vẫn có mục');
    assert(d.mucQuanLyHocVien({ canEdit: true, lopHoc: null, cycle: null, status: 'active' }).map((x: any) => x.nhan).join() === 'Sửa thông tin,Lịch sử', 'chỉ có Sửa thông tin + Lịch sử (OV-13j → OV-15g một tên, A-043)');
  });

  check('UX3 (3) · ChonNgay.tsx không đọc đồng hồ trình duyệt (new Date/Date.now) và không dựng ô lịch', () => {
    const src = docSach('web/src/ui/ChonNgay.tsx');
    assert(!/new Date\(\)|Date\.now\(/.test(src), 'đọc đồng hồ trình duyệt');
    assert(!/type="date"|type="month"/.test(src), 'ô lịch trình duyệt');
  });

  check('UX3 (3) · ThanCase: "ghi trễ" (mờ), không "cập nhật trễ"; ngày qua hàm chung (không fmtDate)', () => {
    const src = docSach('web/src/modules/cases/CasePanel.tsx');
    assert(/ghi trễ/.test(src) && !/cập nhật trễ/.test(src), 'nhãn trễ');
    assert(!/fmtDate|toLocaleDateString/.test(src), 'ngày không qua hàm chung');
  });

  check('N421 · Lịch sử của Case: gom theo PA, "Kết quả đã ghi" dùng cùng dòng, mở ra không thiếu thông tin nào', () => {
    const src = docSach('web/src/modules/cases/CasePanel.tsx');
    const ham = (ten: string) => { const i = src.indexOf(`function ${ten}(`); assert(i > 0, `thiếu ${ten}`); return src.slice(i, src.indexOf('\n}', i)); };
    assert(/gomLichSu\(lichSu\)/.test(src) && /<DongKetQua /.test(ham('KetQuaDaGhi')), 'hai nơi phải dùng chung DongKetQua');
    const dong = ham('DongKetQua');
    for (const x of ['remainingIssue', 'decisionNote', 'metrics', 'soBuoi', 'observerName', 'nguoiDay', 'f.late', 'DongBuoiTutor', 'SuaXemLai', 'NutXoaKetQua', 'RutLai', 'ChuDich', 'nhanXetTutor']) assert(dong.includes(x), `dòng kết quả thiếu ${x}`);
    assert(dong.includes("f.nextStep !== 'continue'"), '"Giữ nguyên" không in');
    for (const x of ['dotHref', 'ChipSos', 'expectation', 'actorName', 'chon_pa']) assert(ham('buildLichSu').includes(x), `mốc thiếu ${x}`);
  });

  check('N423 · Lịch sử vi phạm: dòng đã xử lý bấm vào Vi phạm hay Kết quả đều mở lần xử lý (có Tuyến), ở hồ sơ HV và hồ sơ lớp', () => {
    const hv = docSach('web/src/modules/yThuc/StudentYThucSection.tsx');
    const dong = /<DongYtHv key=\{`x\$\{x\.id\}`\}[\s\S]*?<\/DongYtHv>/.exec(hv)?.[0] ?? '';
    assert(/^<DongYtHv [^\n]*onMo=\{\(\) => xemXl\(x\.id\)\}>/.test(dong), 'hồ sơ HV: bấm cả dòng phải mở lần xử lý');
    assert(/className="hs-yt-vp"[^\n]*onClick=\{\(\) => xemXl\(x\.id\)\}/.test(dong) && /<ChipBacNho [^\n]*onMo=\{\(\) => xemXl\(x\.id\)\}/.test(dong), 'hồ sơ HV: vi phạm là nút, bậc là badge bấm được');
    const le = /<DongYtHv key=\{`v\$\{x\.id\}`\}[^\n]*/.exec(hv)?.[0] ?? '';
    assert(le && !le.includes('onMo'), 'vi phạm lẻ không có tuyến, giữ hộp chi tiết');
    assert(/!tuNut\(e\) && !window\.getSelection\(\)\?\.toString\(\)/.test(docSach('web/src/modules/yThuc/DongYtHv.tsx')), 'bấm nút trong dòng hoặc bôi chữ không được mở');
    const lop = docSach('web/src/modules/yThuc/ClassYThucCard.tsx'); const i = lop.indexOf('return { key: `x${x.id}`');
    assert(i > 0 && /viPham: <button type="button" className=\{NUT_LS\}[^\n]*onClick=\{\(\) => xemXl\(x\.id\)\}/.test(lop.slice(i, i + 1500)) && /moBac: \(\) => xemXl\(x\.id\)/.test(lop.slice(i, i + 1500)), 'hồ sơ lớp: ô Vi phạm và badge bậc phải mở lần xử lý');
    assert(!/NUT_LS = '[^']*underline/.test(lop) && /\[data-kieu=ls\] \.hs-yt-vp:is\(:hover, \[aria-expanded=true\]\) \{ text-decoration: none/.test(docSach('web/src/index.css')), 'cột Vi phạm của Lịch sử không gạch dưới');
  });

  check('N415 · Công việc: mã lớp chữ thường màu phụ, tên HV đậm; HV của tôi: dòng lớp nền nhạt, tên HV thụt vào', () => {
    const css = docSach('web/src/index.css'), hv = docSach('web/src/modules/congViec/HvCuaToi.tsx');
    assert(/\n\s*\.cvA-lop \{ font-size: 13px; font-weight: 400;[^}]*color: var\(--text-dim\)/.test(css) && /\n\s*\.cvA-ten \{[^}]*font-weight: 700/.test(css), 'mã lớp 400, tên HV 700');
    assert(/:is\(\.cvA-con, \.cvA-xong\) \.cvA-ten \{ font-weight: 600; \}/.test(css), 'tên trong nhóm xổ ra 600');
    assert(/\.cvA-con \.cvA-ai \{ font-weight: 500; \}/.test(css) && !/cvA-con \.cvA-v:not\(\.cvA-1t\) \.cvA-ct \{ padding-left/.test(css), 'tên HV xổ ra thẳng hàng với dòng "n HV", không thụt');
    assert(/font-normal !text-\[color:var\(--text-dim\)\][^>]*>\{g\.ma\}/.test(hv) && /<li className=\{`\$\{LUOI_CON\}[^`]*pl-3/.test(hv), 'HV của tôi: mã lớp nhạt, tên HV thụt 12 px');
    assert(/it\.group === 'yt_xu_ly' && \(it\.gopHien \? it\.con! : \[it\]\)\.every\(/.test(docSach('web/src/modules/congViec/DanhSachViec.tsx')), 'dòng "n HV": bậc nếu xử lý cũng viền đứt như dòng từng HV');
    assert(/it\.bac && cha\?\.includes\(it\.bac\)/.test(docSach('web/src/modules/congViec/DanhSachViec.tsx')), 'bậc dòng nhóm đã ghi thì dòng từng HV không lặp');
    assert(/\n {2}\.cv-dau:has\(> \.o-cn\) \{ flex-wrap: wrap; \}/.test(css) && /\n {2}\.cv-dau:has\(> \.o-cn\) > h1 \{ flex: 0 1 auto;/.test(css), 'có ô chi nhánh: hụt chỗ thì xuống hàng, tên trang không co (mọi bề rộng)');
  });

  check('UX3 (5) · SkillBoard: hạn ghi kết quả chỉ từ actionDue (followupDue là ngày dự kiến kết thúc, không phải hạn — F11)', () => {
    /* PR-VAI-b (Task 6): `nextStepOf` chuyển thành hàm thuần `viecTiepHang` (shared). DON-MA: `SkillBoard()` (bảng 4 cột) đã xoá, không còn nơi gọi để soi. */
    const src = docSach('shared/domain/hoSoHocVien.ts');
    const m = /export function viecTiepHang[\s\S]*?\r?\n}\r?\n/.exec(src);
    assert(m, 'không thấy viecTiepHang');
    assert(!/followupDue/.test(m![0]), 'viecTiepHang dùng followupDue làm hạn');
    /* PR-SOS (K3-07): việc tiếp + hạn do máy chủ tính (`viecTiepCuaCase` — hạn ghi kết quả từ actionDue). */
    assert(/viecTiep/.test(m![0]), 'viecTiepHang phải dùng việc tiếp v4 (hạn từ actionDue ở máy chủ)');
  });

  check('UX3 (4) · Kết quả: Điều chỉnh chỉ gửi ô đã đổi (thanSuaPa — cùng luật Sửa PA, kiểm hành vi ở PA14 / PA17); không còn ô ngày', () => {
    const src = docSach('web/src/modules/cases/CapNhatTuan.tsx');
    assert(/thanSuaPa\(dc, gocDc/.test(src) && /body\.adjust = thanDc/.test(src), 'adjust phải gửi thanSuaPa (chỉ ô đã đổi)');
    /* PR-SOS (Q28-4): Điều chỉnh không còn ô ngày. */
    assert(!/followupDue/.test(src), 'adjust còn ngày kết thúc');
  });

  check('UX3 (7) · Ý thức: câu nhắc dùng CÙNG MỘT hàm ở ba nơi (không câu viết tay có ⚠ ở web)', () => {
    for (const f of ['web/src/modules/yThuc/ClassYThucCard.tsx', 'web/src/modules/yThuc/StudentYThucSection.tsx']) {
      assert(!/replace\(\/\^⚠/.test(doc(f)), `${f} còn cắt "⚠" khỏi câu máy chủ`);
    }
  });

  check('UX3 (8) · ChuyenLopPanel (PR-CT: ra quyết định): nút chính nói thẳng việc, gửi tuần bắt đầu (Thứ Hai tuần sau trở đi) — không còn ngày hiệu lực "hôm nay"', () => {
    const src = docSach('web/src/modules/students/ChuyenLopPanel.tsx');
    assert(/CHU_CHUYEN_LOP.quyetDinh/.test(src) && /Đề xuất chuyển lớp/.test(src) && /Duyệt và quyết định/.test(src), 'thiếu nút chính của ba chế độ');
    assert(!/effectiveDate/.test(src) && /\/students\/\$\{studentId\}\/transfer/.test(src) && /tuan,/.test(src), 'phải gửi tuần bắt đầu, không gửi effectiveDate');
  });

  // ==================================================================== 11. ⋮ Hồ sơ lớp › Xoá lớp / Kết thúc lớp (chỉ Quản trị hệ thống)

  const xoaKetThuc: any = await import('../classes/xoaKetThucLop.ts');
  const rac: any = await import('../platform/khoiPhucRac.ts');
  const intakeSvc: any = await import('../classes/intake.ts');
  const classesSvc: any = await import('../classes/classes.ts');
  const luuTruSvc: any = await import('../classes/luuTru.ts');
  const mbId = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as { id: number }).id;
  let soLop = 0;
  const taoLopTrong = (): { id: number; ma: string } => {
    soLop += 1;
    const ma = `MB-UX3 ${soLop}`;
    const c = intakeSvc.createClass(t.P.admin, { code: ma, branchId: mbId, kind: 'FOU', isFastTrack: false, startDate: '2026-08-03' }) as { id: number };
    return { id: c.id, ma };
  };
  const themHocVien = (classId: number, status: string) => {
    const sid = Number(conn.prepare(
      `INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', '2026-09-01')`,
    ).run(`PISA-UX3-${classId}-${status}`, `HV UX3 ${classId}`, `hv ux3 ${classId}`, mbId).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?,?, '2026-08-03', '2026-09-01')`)
      .run(sid, classId, status);
    return sid;
  };
  const demLop = (id: number) => (conn.prepare('SELECT COUNT(*) n FROM classes WHERE id = ?').get(id) as { n: number }).n;
  const ftId = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as { id: number }).id;

  check('UX3 (11) · GV gọi Xem / Xoá / Kết thúc / Mở lại lớp đều 403; Quản lý chi nhánh khác cũng 403; Quản lý gọi Xoá lớp 403 (máy chủ kiểm, không chỉ ẩn nút)', () => {
    const l = taoLopTrong();
    for (const who of [t.P.coreTeacher, t.P.subjectTeacher, t.P.cpManager]) {
      t.assertThrows(() => xoaKetThuc.xemXoaKetThuc(who, l.id), /Quản trị hệ thống/, 'xem');
      t.assertThrows(() => xoaKetThuc.xoaLop(who, l.id), /Quản trị hệ thống/, 'xoá');
      t.assertThrows(() => xoaKetThuc.ketThucLop(who, l.id), /Quản trị hệ thống/, 'kết thúc');
    }
    /* PR-LUI-b (06/10): Quản lý của lớp xem + kết thúc được; OV-12a (14/10): Quản lý xoá được lớp trống (phép kiểm OV12a-4). */
    assert(xoaKetThuc.xemXoaKetThuc(t.P.mbManager, l.id).coTheXoa === true, 'QL thấy Xoá lớp trống');
    assert(demLop(l.id) === 1, 'lớp phải còn nguyên sau các lần bị từ chối');
  });

  check('UX3 (11) · viewer.coTheXoaKetThuc: Quản trị hệ thống true; Quản lý và GV false (Quản lý có coTheKetThucLop)', () => {
    const l = taoLopTrong();
    assert(classesSvc.classOverview(t.P.admin, l.id).viewer.coTheXoaKetThuc === true, 'QT');
    assert(classesSvc.classOverview(t.P.mbManager, l.id).viewer.coTheXoaKetThuc === true, 'QL (OV-12a)');
    assert(classesSvc.classOverview(t.P.coreTeacher, ftId).viewer.coTheXoaKetThuc === false, 'GV');
    assert(classesSvc.classOverview(t.P.mbManager, l.id).viewer.coTheKetThucLop === true && classesSvc.classOverview(t.P.coreTeacher, ftId).viewer.coTheKetThucLop === false, 'coTheKetThucLop');
  });

  check('UX3 (11) · xemXoaKetThuc: lớp trống → coTheXoa; lớp có dữ liệu → không xoá được, có lý do', () => {
    const l = taoLopTrong();
    const trong = xoaKetThuc.xemXoaKetThuc(t.P.admin, l.id);
    assert(trong.coTheXoa === true && trong.coDuLieu === false && trong.ma === l.ma, JSON.stringify(trong));
    const co = xoaKetThuc.xemXoaKetThuc(t.P.admin, ftId);
    assert(co.coTheXoa === false && co.coDuLieu === true && co.dangGan.length > 0, JSON.stringify(co));
  });

  check('UX3 (11) · Xoá lớp trống (B1-02: không gõ mã, qua Thùng rác) → dòng lớp + phân công + kỹ năng mất, có audit "class.delete"; Khôi phục → lớp + phân công về đúng id; lần hai 409', () => {
    const l = taoLopTrong();
    const admin = (conn.prepare(`SELECT id FROM users WHERE id = ?`).get(t.P.admin.userId) as { id: number }).id;
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,NULL,1,'2026-09-01','active','2026-09-01')`)
      .run(admin, l.id);
    const { thungRacId } = xoaKetThuc.xoaLop(t.P.admin, l.id);
    assert(demLop(l.id) === 0, 'lớp vẫn còn');
    const dem = (b: string) => (conn.prepare(`SELECT COUNT(*) n FROM ${b} WHERE class_id = ?`).get(l.id) as { n: number }).n;
    assert(dem('teacher_assignments') === 0 && dem('class_skills') === 0, 'phân công / kỹ năng lớp còn sót');
    const au = conn.prepare(`SELECT actor_user_id, entity_label FROM audit_logs WHERE action = 'class.delete' AND entity_id = ?`).get(l.id) as any;
    assert(au && au.actor_user_id === t.P.admin.userId && au.entity_label === l.ma, `audit: ${JSON.stringify(au)}`);
    assert(rac.danhSachRac(t.P.admin, 'lop').some((m: any) => m.id === thungRacId && m.khoiPhucDuoc), 'Đã xoá phải có mục lớp, khôi phục được');
    const kp = rac.khoiPhucRac(t.P.admin, thungRacId);
    assert(kp.doiTuongId === l.id && demLop(l.id) === 1 && dem('teacher_assignments') === 1, `khôi phục: ${JSON.stringify(kp)}`);
    t.assertThrows(() => rac.khoiPhucRac(t.P.admin, thungRacId), /đã được khôi phục/, 'khôi phục lần hai');
    /* Rà PTA ⑥: id cũ đã có lớp mới dùng → khôi phục mang id MỚI, trả về cho web; mã đã có lớp khác → 409 nói "lớp mã …". */
    const l2 = taoLopTrong();
    const x2 = xoaKetThuc.xoaLop(t.P.admin, l2.id).thungRacId;
    const chiemId = intakeSvc.createClass(t.P.admin, { code: `${l2.ma} B`, branchId: mbId, kind: 'FOU', isFastTrack: false, startDate: '2026-08-03' }) as { id: number };
    const kp2 = rac.khoiPhucRac(t.P.admin, x2);
    assert((conn.prepare('SELECT code FROM classes WHERE id = ?').get(kp2.doiTuongId) as any)?.code === l2.ma, `id trả về đúng lớp khôi phục (${kp2.doiTuongId}, lớp chiếm ${chiemId.id})`);
    const l3 = taoLopTrong();
    const x3 = xoaKetThuc.xoaLop(t.P.admin, l3.id).thungRacId;
    intakeSvc.createClass(t.P.admin, { code: l3.ma, branchId: mbId, kind: 'FOU', isFastTrack: false, startDate: '2026-08-03' });
    t.assertThrows(() => rac.khoiPhucRac(t.P.admin, x3), /đã có lớp mã/, 'mã đã có lớp khác');
  });

  check('UX3 (11) · Xoá lớp có dữ liệu → 400 "dùng Kết thúc lớp": lớp có HV từng học; lớp có lượt Test', () => {
    const l = taoLopTrong();
    themHocVien(l.id, 'withdrawn');
    t.assertThrows(() => xoaKetThuc.xoaLop(t.P.admin, l.id), /Kết thúc lớp/, 'HV từng học');
    assert(demLop(l.id) === 1, 'lớp có HV từng học bị xoá');
    t.assertThrows(() => xoaKetThuc.xoaLop(t.P.admin, ftId), /Kết thúc lớp/, 'lớp có Test');
    assert(demLop(ftId) === 1, 'lớp có Test bị xoá');
  });

  check('UX3 (11) · Kết thúc lớp còn HV đang học → 400 kèm số HV; không còn ai → finished + finished_at hôm nay + vào Lưu trữ + audit', () => {
    const l = taoLopTrong();
    themHocVien(l.id, 'active');
    t.assertThrows(() => xoaKetThuc.ketThucLop(t.P.admin, l.id), /Còn 1 HV đang học — Kết thúc học/, 'còn HV: RKC-4b hỏi');   // OV-11g CA2-4: lớp thường nói chưa chốt lộ trình
    assert((conn.prepare('SELECT status FROM classes WHERE id = ?').get(l.id) as any).status === 'active', 'lớp bị đóng dù còn HV');
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ?`).run(l.id);
    const kq = xoaKetThuc.ketThucLop(t.P.admin, l.id);
    const c = conn.prepare('SELECT status, finished_at FROM classes WHERE id = ?').get(l.id) as any;
    assert(c.status === 'finished' && c.finished_at === kq.finishedAt, JSON.stringify(c));
    assert(luuTruSvc.danhSachLuuTru(t.P.admin, {}).lop.some((x: any) => x.id === l.id), 'lớp phải có ở khu Lưu trữ');
    const au = conn.prepare(`SELECT actor_user_id FROM audit_logs WHERE action = 'class.finished' AND entity_id = ?`).get(l.id) as any;
    assert(au && au.actor_user_id === t.P.admin.userId, 'thiếu audit kết thúc lớp');
    t.assertThrows(() => xoaKetThuc.ketThucLop(t.P.admin, l.id), /đã kết thúc/, 'kết thúc hai lần');
  });

  check('UX3 (11) · Kết thúc lớp rỗng cũng được (finished + Lưu trữ); panel web: không ô gõ mã, có Hoàn tác (B1-02), menu có đường kẻ trước Xoá/Kết thúc', () => {
    const l = taoLopTrong();
    xoaKetThuc.ketThucLop(t.P.admin, l.id);
    assert(luuTruSvc.danhSachLuuTru(t.P.admin, {}).lop.some((x: any) => x.id === l.id), 'lớp rỗng phải vào Lưu trữ');
    const pn = docSach('web/src/modules/classes/XoaKetThucLopPanel.tsx');
    assert(!/khop|Gõ lại mã lớp/.test(pn) && /btn btn-danger/.test(pn) && /thung-rac\/\$\{r\.thungRacId\}\/khoi-phuc/.test(pn), 'Xoá lớp: bỏ gõ mã, Hoàn tác qua Thùng rác');
    assert(!/<Modal\b|type="date"/.test(pn), 'panel xoá/kết thúc phải là KhungPanel');
    const dt = docSach('web/src/modules/classes/DauTrangLop.tsx');
    /* PR-OV3a: đường kẻ trước nhóm kết thúc (mục `nhom` null của menuHoSoLop). */
    assert(/keTruoc: !m\.nhom && !!truoc\?\.nhom/.test(dt) && /coTheXoaKetThuc/.test(dt), 'menu ⋯ hồ sơ lớp thiếu mục Xoá/Kết thúc sau đường kẻ');
  });

  void docSach;
}
