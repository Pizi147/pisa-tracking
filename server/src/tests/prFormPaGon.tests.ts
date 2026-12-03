/**
 * PHÉP KIỂM FORM-PA-GON (góp ý GV 03/12 mục C — mockup `thiet-ke/v33/gop-y-gv.html`, chủ SP duyệt 03/12): form Xác nhận PA gọn.
 *  · Nội dung điền sẵn câu mẫu theo loại PA (XM-1 duyệt: để nguyên vẫn lưu được); loại không có mẫu đủ nghĩa → trống, GV tự viết.
 *  · Ba lối ít dùng (Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi…) vào ⋯; Người dạy / Số buổi vào "Thêm chi tiết".
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrFormPaGonTests(t: YThucTestKit) {
  const { check, assert } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const mt: any = await import('../../../web/src/modules/cases/miniTestCau.ts');
  const cases: any = await import('../cases/cases.ts');
  console.log('\nFORM-PA-GON · Xác nhận PA gọn');

  check('FPG-1 · câu mẫu Nội dung theo loại PA: Tutor / Tự học / Tăng cường có mẫu đủ ≥ 8 ký tự, lưu thẳng được; loại khác trống', () => {
    const tu = d.mauNoiDungPa('tutor', 'Reading', 'đến MT3');
    assert(tu === 'Học Tutor Reading 1–1, 2 buổi / tuần, đến MT3.', tu);
    assert(d.mauNoiDungPa('tutor', 'Reading', null) === 'Học Tutor Reading 1–1, 2 buổi / tuần, đến MT kế tiếp.', 'không mốc → "đến MT kế tiếp"');
    assert(d.mauNoiDungPa('self_study', 'Writing') === 'Tự học Writing theo lộ trình, nộp bài hằng tuần cho GV.', d.mauNoiDungPa('self_study', 'Writing'));
    assert(d.mauNoiDungPa('extra_homework', 'Listening') === 'Thêm 2 bài Listening / tuần, GV chữa trên lớp.', d.mauNoiDungPa('extra_homework', 'Listening'));
    assert(d.mauNoiDungPa('tutor', null, 'đến MT3') === 'Học Tutor 1–1, 2 buổi / tuần, đến MT3.', 'không kỹ năng: không hai dấu cách');
    for (const k of ['teaching_adjust', 'extra_support', 'other_proposal', 'bo_tro']) assert(d.mauNoiDungPa(k, 'Reading', 'đến MT3') === '', `${k} không có mẫu`);
    for (const k of ['tutor', 'self_study', 'extra_homework']) {
      const v = { ...d.paMoi(k), description: d.mauNoiDungPa(k, 'Speaking', 'đến MT4') };
      assert(d.loiFormPa(v, { toiThieu: d.CHU_TOI_THIEU_CASE }).every((l: any) => l.khoa !== 'noi-dung'), `${k}: mẫu phải qua kiểm Nội dung`);
      assert(v.description.length <= d.TRAN_CHU.noiDungPa, `${k}: mẫu ≤ trần`);
    }
  });

  check('FPG-2 · web: Xác nhận PA điền mẫu + nhãn "mẫu · sửa được"; ba lối phụ vào ⋯; Người dạy / Số buổi trong "Thêm chi tiết"', () => {
    const goc = join(process.cwd(), 'web/src/modules');
    const xn = readFileSync(join(goc, 'yThuc/CaseSosControls.tsx'), 'utf8');
    assert(/mauNoiDungPa\(/.test(xn), 'XacNhanPaPanel phải điền sẵn câu mẫu (mauNoiDungPa)');
    assert(xn.includes("t('mẫu · sửa được')"), 'nhãn "mẫu · sửa được" cạnh Nội dung khi còn đúng mẫu');
    assert(/<MenuDong/.test(xn), 'ba lối ít dùng vào ⋯');
    const fp = readFileSync(join(goc, 'cases/FormPa.tsx'), 'utf8');
    assert(fp.includes("t('Thêm chi tiết')"), 'Người dạy / Số buổi gập vào "Thêm chi tiết" khi Xác nhận PA');
  });

  check('FPG-3 · web: việc Xác nhận PA → Case gập một dòng (Xem Case ▾ bung tại chỗ), Kết luận chỉ tiêu đề; danh sách mục Phương án mở đầu "Xác nhận PA" / "Thêm PA"', () => {
    const goc = join(process.cwd(), 'web/src');
    const cp = readFileSync(join(goc, 'modules/cases/CasePanel.tsx'), 'utf8');
    assert(/const viecXn = \(dichMo\?\.loai === 'xac-nhan-pa' \|\| dichMo\?\.loai === 'ghi-ket-qua' \|\| dichMo\?\.loai === 'them-pa'\)/.test(cp) && cp.includes('data-case-gap') && cp.includes("t('sau kết quả PA')"), 'Case gập (Xác nhận PA, Kết quả PA, Thêm PA — v33 c1g) + Kết luận gọn khi Xác nhận PA');
    const ng = readFileSync(join(goc, 'modules/students/NganCase.tsx'), 'utf8');
    assert(ng.includes('MenuPaDau.Provider') && /Object\.values\(menuPa\)\.flat\(\)/.test(ng), 'NganCase gộp mục ⋯ của form vào ⋯ đầu panel');
    const ds = readFileSync(join(goc, 'modules/congViec/DanhSachViec.tsx'), 'utf8');
    assert(/it\.group === 'xac_nhan_pa' \?/.test(ds) && ds.includes('cv-viec'), 'dòng Phương án mở đầu bằng việc cần làm');
  });

  check('FPG-4 · web: Kết quả PA Tutor — "Đánh giá tutor" gập mặc định (mở sẵn khi đã có đánh giá); Quyết định chọn sẵn Giữ nguyên (XM-2)', () => {
    const goc = join(process.cwd(), 'web/src/modules/cases');
    const bt = readFileSync(join(goc, 'BuoiTutorO.tsx'), 'utf8');
    assert(/<details className="group rounded-\[10px\] border"[^>]*open=\{coGi \|\| undefined\}/.test(bt) && bt.includes("t('Đánh giá tutor')"), 'Đánh giá tutor gập');
    const cn = readFileSync(join(goc, 'CapNhatTuan.tsx'), 'utf8');
    assert(cn.includes("useState<PlanDecision | ''>(g?.decision ?? (pa.lanCuoi ? '' : 'keep'))"), 'Quyết định mặc định Giữ nguyên');
  });

  check('FPG-5 · c2d Kết quả cuối Bổ trợ miễn phí: % Mini Test tự tính; tick "hoàn thành Case" tự bật từ đúng ngưỡng (70 % = bật, 69 % / tổng trống = tắt); Người dạy gập "Thêm chi tiết"', () => {
    const nguong = d.nguongMiniTest(null);
    assert(Math.abs(nguong - 0.7) < 1e-9, `ngưỡng chung Mini Test 70 % (đang ${nguong})`);
    const bat = (dung: string, tong: string) => d.hoanThanhCaseBatSan({ ketThuc: true, outcome: 'partial', boTroMienPhi: true, mtTyLe: mt.tyLeMiniTest(dung, tong), mtNgay: null });
    assert(mt.tyLeMiniTest('14', '20') === 0.7 && mt.chuPtMiniTest(0.7) === '70', '14 / 20 → 70 %');
    assert(bat('14', '20') === true && bat('7', '10') === true && bat('21', '30') === true && bat('70', '100') === true, 'đúng 70 % → bật');
    assert(bat('69', '100') === false && bat('13', '20') === false, '69 % / 65 % → tắt');
    assert(mt.tyLeMiniTest('14', '') === null && bat('14', '') === false && bat('', '20') === false, 'tổng / đúng trống → không %, tắt');
    assert(mt.tyLeMiniTest('21', '20') === null && mt.tyLeMiniTest('5', '0') === null, 'đúng > tổng, tổng 0 → không %');
    const cn = readFileSync(join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    assert(/coMiniTest && <ThemChiTiet[\s\S]{0,600}\{oNguoi && [\s\S]{0,200}<Truong nhan=\{t\('Ngày ghi'\)\}/.test(cn), 'lần cuối Bổ trợ miễn phí: Người dạy + Ngày ghi vào "Thêm chi tiết" (c2d-xm: không dòng "Ghi ngày · Đổi")');
    assert(/coMiniTest \? null : moNgay/.test(cn), 'form c2d không còn dòng "Ghi ngày · Đổi" riêng');
    assert(/nutI=\{viTriI === 'mt' \? nutQc : undefined\}/.test(cn) && /\{viTriI === 'qd' && nutQc\}/.test(cn) && /\{viTriI === 'ngay' && nutQc\}/.test(cn),
      'ⓘ quy chế cạnh nhãn nó giải thích (Mini Test · Quyết định · dòng Ghi ngày), không đứng trơ đầu hàng nút');
    assert(cn.includes("mtNgay: g?.miniTest?.ngay ?? homNay"), 'Ngày làm = hôm nay');
  });

  check('FPG-6 · c2d [XM-c2d-2]: chi tiết Case trả miniTestTong = tổng câu Mini Test ghi gần nhất của cùng nhóm bổ trợ (chưa ai ghi → null); web điền sẵn ô tổng', () => {
    const { conn, P } = t as any;
    const m = conn.prepare(`SELECT m.id, m.nhom_bo_tro, m.student_id, iv.id AS iv_id, iv.case_id
      FROM mini_test m JOIN case_interventions iv ON iv.nhom_bo_tro = m.nhom_bo_tro AND iv.kind = 'bo_tro_mien_phi'
      JOIN sos_cases sc ON sc.id = iv.case_id AND COALESCE(sc.student_id, (SELECT a.student_id FROM assessment_attempts a WHERE a.id = sc.attempt_id)) = m.student_id
      WHERE m.ty_le IS NULL AND m.khong_lam IS NULL ORDER BY m.id LIMIT 1`).get() as any;
    assert(m?.case_id, 'demo phải có Mini Test chờ gắn PA Bổ trợ miễn phí');
    const tong = () => cases.caseDetail(P.admin, m.case_id).interventions.find((x: any) => x.id === m.iv_id)?.miniTestTong;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare('UPDATE mini_test SET so_cau_tong = NULL WHERE nhom_bo_tro = ?').run(m.nhom_bo_tro);
      assert(tong() === null, `chưa ai ghi tổng câu → null (đang ${tong()})`);
      /* Hai lần ghi trong nhóm (dòng khác ngoài nhóm không tính): lấy lần ghi gần nhất. */
      const id2 = (conn.prepare(`INSERT INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han, ty_le, ngay_lam, ghi_luc, so_cau_dung, so_cau_tong)
        SELECT (SELECT MIN(id) FROM students WHERE id != ?), cycle_id, tu_attempt_id, 'mt:khac', so_buoi, ngay_du_kien, han, 0.8, han, '2099-01-01T00:00:00Z', 24, 30 FROM mini_test WHERE id = ?`).run(m.student_id, m.id) as any).lastInsertRowid;
      assert(tong() === null, 'nhóm khác không tính');
      conn.prepare("UPDATE mini_test SET nhom_bo_tro = ?, ghi_luc = '2026-01-01T00:00:00Z', so_cau_tong = 30 WHERE id = ?").run(m.nhom_bo_tro, id2);
      conn.prepare("UPDATE mini_test SET so_cau_tong = 20, ghi_luc = '2026-02-01T00:00:00Z' WHERE id = ?").run(m.id);
      assert(tong() === 20, `lần ghi gần nhất (20), đang ${tong()}`);
    } finally { conn.exec('ROLLBACK'); }
    const cn = readFileSync(join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    assert(/mtTong: g\?\.miniTest\?\.tong != null \? String\(g\.miniTest\.tong\) : pa\.miniTestTong != null \? String\(pa\.miniTestTong\) : ''/.test(cn), 'web điền sẵn ô tổng từ miniTestTong');
  });
}
