/**
 * PHÉP KIỂM FORM-PA-GON (góp ý GV 03/12 mục C — mockup `thiet-ke/v33/gop-y-gv.html`, chủ SP duyệt 03/12): form Xác nhận PA gọn.
 *  · Đợt 8 · N321 (chủ SP 22/12, thay XM-1): Nội dung mở ra trống, GV tự ghi — bỏ câu mẫu theo loại PA.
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

  check('FPG-1 · N321: Nội dung PA không điền sẵn — mọi loại mở ra trống và báo thiếu Nội dung khi lưu; nháp câu mẫu cũ coi là trống', () => {
    assert(d.mauNoiDungPa === undefined, 'không còn câu mẫu');
    for (const k of ['tutor', 'self_study', 'extra_homework', 'teaching_adjust', 'extra_support']) {
      assert(d.paMoi(k).description === '', `${k}: Nội dung mở ra trống`);
      assert(d.loiFormPa(d.paMoi(k), { toiThieu: d.CHU_TOI_THIEU_CASE }).some((l: any) => l.khoa === 'noi-dung'), `${k}: trống → báo thiếu Nội dung`);
    }
    assert(d.laCauMauPaCu('Học Tutor Reading 1–1, 2 buổi / tuần, đến MT kế tiếp.') && !d.laCauMauPaCu('Học Tutor Reading: luyện dạng True/False/Not Given'), 'nhận câu mẫu cũ, không nhầm chữ GV');
  });

  check('FPG-2 · web: Xác nhận PA ô Nội dung trống (không "mẫu · sửa được"); ba lối phụ vào ⋯; Người dạy / Số buổi trong "Thêm chi tiết"', () => {
    const goc = join(process.cwd(), 'web/src/modules');
    const xn = readFileSync(join(goc, 'yThuc/CaseSosControls.tsx'), 'utf8');
    assert(!/mauNoiDungPa\(/.test(xn) && !xn.includes("t('mẫu · sửa được')"), 'XacNhanPaPanel không điền sẵn câu mẫu');
    assert(/<MenuDong/.test(xn), 'ba lối ít dùng vào ⋯');
    const fp = readFileSync(join(goc, 'cases/FormPa.tsx'), 'utf8');
    assert(fp.includes("t('Thêm chi tiết')"), 'Người dạy / Số buổi gập vào "Thêm chi tiết" khi Xác nhận PA');
  });

  check('FPG-3 · web: việc Xác nhận PA → Case gập một dòng (Xem Case ▾ bung tại chỗ), Kết luận chỉ tiêu đề; danh sách mục Phương án mở đầu "Xác nhận PA" / "Thêm PA"', () => {
    const goc = join(process.cwd(), 'web/src');
    const cp = readFileSync(join(goc, 'modules/cases/CasePanel.tsx'), 'utf8');
    assert(/const viecXn = \(dichMo\?\.loai === 'xac-nhan-pa' \|\| dichMo\?\.loai === 'ghi-ket-qua' \|\| dichMo\?\.loai === 'them-pa' \|\| \(!dichMo && paCungLoai != null\)\) && ttCase === 'xong'/.test(cp) && cp.includes('data-case-gap') && cp.includes("t('sau kết quả PA')"), 'Case gập (Xác nhận PA, Kết quả PA, Thêm PA — v33 c1g) + Kết luận gọn khi Xác nhận PA');
    const ng = readFileSync(join(goc, 'modules/students/NganCase.tsx'), 'utf8');
    assert(ng.includes('MenuPaDau.Provider') && /Object\.values\(menuPa\)\.flat\(\)/.test(ng), 'NganCase gộp mục ⋯ của form vào ⋯ đầu panel');
    const viec = (group: string, tieuDe: string) => d.tenViecDu({ key: 'x:1', group, tieuDe, contextLabel: 'MT2' }).viec;
    assert(viec('xac_nhan_pa', 'Xác nhận PA · Reading · A') === 'Xác nhận PA' && viec('xac_nhan_pa', 'Chọn PA · Reading · A') === 'Chọn PA' && viec('no_plan', 'Thêm PA học thuật · Reading') === 'Thêm PA', 'dòng Phương án mở đầu bằng việc cần làm');
  });

  check('FPG-4 · web: Kết quả PA Tutor — "Đánh giá tutor" gập mặc định (mở sẵn khi đã có đánh giá); Quyết định không chọn sẵn (Đợt 39b, N494 thay XM-2)', () => {
    const goc = join(process.cwd(), 'web/src/modules/cases');
    const bt = readFileSync(join(goc, 'BuoiTutorO.tsx'), 'utf8');
    assert(/<details className="group rounded-khung border"[^>]*open=\{coGi \|\| undefined\}/.test(bt) && bt.includes("t('Đánh giá tutor')"), 'Đánh giá tutor gập');
    const cn = readFileSync(join(goc, 'CapNhatTuan.tsx'), 'utf8');
    assert(cn.includes("useState<LuaChonKq | ''>((g && luaChonDaGhi(g)) ?? qdMc?.chon ?? '')"), 'Quyết định không chọn sẵn');
  });

  check('FPG-5 · c2d Kết quả cuối Bổ trợ miễn phí: % Mini Test tự tính; đúng ngưỡng 70 % là đạt; Người dạy gập "Thêm chi tiết"', () => {
    const nguong = d.nguongMiniTest(null);
    assert(Math.abs(nguong - 0.7) < 1e-9, `ngưỡng chung Mini Test 70 % (đang ${nguong})`);
    const bat = (dung: string, tong: string) => { const x = mt.tyLeMiniTest(dung, tong); return x !== null && x >= nguong; };
    assert(mt.tyLeMiniTest('14', '20') === 0.7 && mt.chuPtMiniTest(0.7) === '70', '14 / 20 → 70 %');
    assert(bat('14', '20') === true && bat('7', '10') === true && bat('21', '30') === true && bat('70', '100') === true, 'đúng 70 % → đạt');
    assert(bat('69', '100') === false && bat('13', '20') === false, '69 % / 65 % → chưa đạt');
    assert(mt.tyLeMiniTest('14', '') === null && bat('14', '') === false && bat('', '20') === false, 'tổng / đúng trống → không %');
    assert(mt.tyLeMiniTest('21', '20') === null && mt.tyLeMiniTest('5', '0') === null, 'đúng > tổng, tổng 0 → không %');
    const cn = readFileSync(join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    assert(/coMiniTest && <ThemChiTiet[\s\S]{0,600}\{oNguoi && [\s\S]{0,200}<Truong nhan=\{t\('Ngày ghi'\)\}/.test(cn), 'lần cuối Bổ trợ miễn phí: Người dạy + Ngày ghi vào "Thêm chi tiết" (c2d-xm: không dòng "Ghi ngày · Đổi")');
    assert(/coMiniTest \? null : moNgay/.test(cn), 'form c2d không còn dòng "Ghi ngày · Đổi" riêng');
    assert(/nutI=\{viTriI === 'mt' \? nutQc : undefined\}/.test(cn) && /\{viTriI === 'qd' && nutQc\}/.test(cn) && /\{viTriI === 'ngay' && nutQc\}/.test(cn),
      'ⓘ quy chế cạnh nhãn nó giải thích (Mini Test · Quyết định · dòng Ghi ngày), không đứng trơ đầu hàng nút');
    assert(cn.includes("mtNgay: g?.miniTest?.ngay ?? homNay"), 'Ngày làm = hôm nay');
  });

  check('FPG-6 · c2d [XM-c2d-2, PTA 03/12]: miniTestTong = tổng câu Mini Test ghi gần nhất của HV có bài Final gốc cùng LỚP + cùng lượt Final + cùng KỸ NĂNG (khác lớp / khác kỹ năng / chưa ai ghi → null); web điền sẵn ô tổng', () => {
    const { conn, P } = t as any;
    /* Cặp HV cùng lượt Final của cùng lớp, cùng một kỹ năng bổ trợ: `m` (Mini Test còn chờ, PA cần điền) · `m2` (bạn cùng lượt). */
    const m = conn.prepare(`SELECT m.id, m2.id AS id2, a2.id AS a2, iv.id AS iv_id, iv.case_id, sc.topic
      FROM mini_test m JOIN assessment_attempts a ON a.id = m.tu_attempt_id
      JOIN mini_test m2 ON m2.id != m.id JOIN assessment_attempts a2 ON a2.id = m2.tu_attempt_id AND a2.class_id = a.class_id AND a2.kind = a.kind
        AND a2.planned_period_id IS a.planned_period_id AND a2.attempt_no = a.attempt_no
      JOIN case_interventions iv ON iv.nhom_bo_tro = m.nhom_bo_tro AND iv.kind = 'bo_tro_mien_phi' JOIN sos_cases sc ON sc.id = iv.case_id
      WHERE m.ty_le IS NULL AND m.khong_lam IS NULL
        AND EXISTS (SELECT 1 FROM case_interventions i2 JOIN sos_cases s2 ON s2.id = i2.case_id WHERE i2.nhom_bo_tro = m2.nhom_bo_tro AND s2.topic = sc.topic)
      ORDER BY m.id LIMIT 1`).get() as any;
    assert(m?.case_id, 'demo phải có hai HV cùng lượt Final cùng lớp, cùng kỹ năng bổ trợ (mt:355 · mt:356)');
    const tong = () => cases.caseDetail(P.admin, m.case_id).interventions.find((x: any) => x.id === m.iv_id)?.miniTestTong;
    conn.exec('BEGIN IMMEDIATE');
    try {
      conn.prepare('UPDATE mini_test SET so_cau_tong = NULL').run();
      assert(tong() === null, `chưa ai ghi tổng câu → null (đang ${tong()})`);
      conn.prepare("UPDATE mini_test SET so_cau_tong = 25, ty_le = 0.8, ghi_luc = '2026-02-01T00:00:00Z' WHERE id = ?").run(m.id2);
      conn.prepare("UPDATE mini_test SET so_cau_tong = 30, ghi_luc = '2026-01-01T00:00:00Z' WHERE id = ?").run(m.id);
      assert(tong() === 25, `bạn cùng lớp + lượt + kỹ năng, lần ghi gần nhất (25), đang ${tong()}`);
      conn.prepare('UPDATE mini_test SET so_cau_tong = NULL WHERE id = ?').run(m.id);
      const lop = conn.prepare('SELECT class_id FROM assessment_attempts WHERE id = ?').get(m.a2).class_id;
      conn.prepare('UPDATE assessment_attempts SET class_id = (SELECT MIN(id) FROM classes WHERE id != ?) WHERE id = ?').run(lop, m.a2);
      assert(tong() === null, `bạn khác lớp → null (đang ${tong()})`);
      conn.prepare('UPDATE assessment_attempts SET class_id = ? WHERE id = ?').run(lop, m.a2);
      assert(tong() === 25, 'trả lớp → lại điền');
      conn.prepare(`UPDATE sos_cases SET topic = 'khac_ky_nang' WHERE topic = ? AND id IN (SELECT i2.case_id FROM case_interventions i2 JOIN mini_test x ON x.nhom_bo_tro = i2.nhom_bo_tro WHERE x.id = ?)`).run(m.topic, m.id2);
      assert(tong() === null, `bạn khác kỹ năng → null (đang ${tong()})`);
    } finally { conn.exec('ROLLBACK'); }
    const cn = readFileSync(join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    assert(/mtTong: g\?\.miniTest\?\.tong != null \? String\(g\.miniTest\.tong\) : pa\.miniTestTong != null \? String\(pa\.miniTestTong\) : ''/.test(cn), 'web điền sẵn ô tổng từ miniTestTong');
  });
}
