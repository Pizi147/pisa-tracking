/**
 * DÒNG QUY CHẾ (overhaul V6, `04-thiet-ke.md` 5.3; mockup `thiet-ke/v21/trang-dau-gv.html` K2, K4, K5): một câu ≤ 90 ký tự ngay trên chân panel việc —
 * mặc định là gì · lưu xong ai nhận, hạn nào · chọn khác thì sao. Câu ở MỘT chỗ (không viết tay từng panel); chi tiết dài vào ⓘ.
 * GD-4b: các panel khác ở `quyCheCase.ts` · `quyCheYThuc.ts` · `quyCheVanHanh.ts` (bảng 83 câu mockup ⑤ R5.5). Vắng khi nhập điểm: `quyCheNhapDiem`.
 */
import { t } from '../i18n/index.ts';
import { chenHan } from './hanMacDinh.ts';
import type { LuaChonPa } from './chonPa.ts';

export type QuyChe = { chu: string; chiTiet?: string };

/** N331, N334: Chạy thêm = PA quy chế chạy cùng PA đang chạy; Thay = PA được tick khép; Giữ = không thêm PA, khác loại quy chế thì Head duyệt (quá 3 ngày chốt theo GV). */
export const quyCheChonPa = (chon: LuaChonPa | null, canHead: boolean): QuyChe => chon === 'thay'
  ? { chu: t('PA quy chế thay PA đã tick'), chiTiet: t('PA được thay không ghi thêm kỳ. PA đã tới mốc còn một lần Kết quả cuối.') }
  : chon === 'giu' && !canHead ? { chu: t('Không thêm PA, PA đang chạy giữ nguyên'), chiTiet: t('PA đã tới mốc chạy tiếp theo mốc mới của quy chế.') }
  : chon === 'giu' ? { chu: chenHan(t('Head duyệt trong {han:giu_pa_gv} · quá hạn theo bạn')), chiTiet: chenHan(t('Quá {han:giu_pa_gv} Head chưa trả lời: chốt theo PA của bạn.')) }
  : { chu: t('PA quy chế chạy cùng PA đang chạy'), chiTiet: t('Các PA chạy song song, mỗi PA có hạn và kết quả riêng.') };

/** Kết quả PA ghi theo kỳ của PA (`soTuan`, N469); chủ SP 13/11: không Hoàn tác — sai thì "Sửa kết quả" ở thẻ PA. */
export const quyCheKetQuaPa = (han: string | null, soTuan = 2): QuyChe => ({
  chu: [t('Kỳ {n} tuần', { n: soTuan }), han ? t('hạn {han}', { han }) : null, t('Lưu là chốt, đổi bằng Sửa')].filter(Boolean).join(' · '),
  chiTiet: t('Lưu nháp không chốt, việc và hạn không đổi. Đã lưu thì sửa ở thẻ PA › Sửa kết quả.'),
});

/** GD-20c (mockup ⑫ C2): lưới Ghi kết quả PA — mọi dòng lưu với Giữ nguyên; đổi quyết định ở panel đầy đủ. */
export const quyCheLuoiKetQua = (hanKe: string | null): QuyChe => ({
  chu: hanKe ? t('Lưu = Giữ nguyên PA, kỳ sau hạn {han} · đổi quyết định: Mở đầy đủ', { han: hanKe }) : t('Lưu = Giữ nguyên PA · đổi quyết định: Mở đầy đủ'),
  chiTiet: t('Lưu nháp không chốt, việc và hạn không đổi. Đã lưu thì sửa ở thẻ PA › Sửa kết quả.'),
});

/** Ý thức D1–D2: vi phạm sinh việc xem cho GVCN, 3 vi phạm / 2 tuần phải xử lý; nhắc nhở không tính. */
/** GD-19 (mockup ⑪ K6, lời 48): lối "Không xử lý" của panel Xử lý vi phạm. */
export const QUY_CHE_KHONG_XU_LY: QuyChe = { chu: t('Người ghi nhận lý do · vi phạm vẫn tính vào luật 3 vi phạm / 2 tuần'), chiTiet: t('GVCN đổi ý thì vẫn Xác nhận xử lý được ở tab Ý thức.') };
/* GD-19 (mockup ⑪ K5, lời 47): GVCN nhận TIN (không còn việc "xem"). N230 (chủ SP 15/12): bỏ "Yêu cầu GVCN xử lý". */
export const quyCheViPham = (chiNhac: boolean): QuyChe => chiNhac
  ? { chu: t('Không tính vào bậc · GVCN nhận tin ở chuông'), chiTiet: t('Không tính 3 vi phạm / 2 tuần · không lên bậc · không tạo việc') }
  : { chu: t('GVCN nhận tin ở chuông · đủ 3 trong 2 tuần thì phải xử lý'), chiTiet: t('Đủ 3 vi phạm trong 2 tuần: GVCN phải xử lý theo bậc.') };
