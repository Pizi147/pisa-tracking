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
    assert(/coMiniTest && oNguoi && <ThemChiTiet/.test(cn), 'lần cuối Bổ trợ miễn phí: Người dạy vào "Thêm chi tiết"');
    assert(cn.includes("mtNgay: g?.miniTest?.ngay ?? homNay"), 'Ngày làm = hôm nay');
  });
}
