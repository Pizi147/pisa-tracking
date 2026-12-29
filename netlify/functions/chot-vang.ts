/**
 * HÀM ĐỊNH KỲ CỦA BẢN CHÍNH — quét sáng thứ Hai (RB-1: chuyển lớp tới hạn, chuông chấm chéo). Lịch ở `netlify.toml` (`[functions."chot-vang"]`). Không có logic
 * nghiệp vụ ở đây: mọi thứ ở `server/src/ops/chotVangDinhKy.ts`. Kết quả in ra log (Netlify › Logs › Functions › chot-vang).
 */
import { chotVangDinhKy } from '../../server/src/ops/chotVangDinhKy.ts';
import { chayVoiHan } from '../../server/src/platform/hanGio.ts';
import { choViecNenKhoTep } from '../../server/src/platform/khoTep.ts';

/* File này CHỈ chạy trên Netlify — luôn là bản chính (cùng lý do `api.ts`). */
process.env.BAN_CHINH = '1';

export const handler = async () => {
  try {
    /* N546: Netlify cắt hàm định kỳ sau 30 giây. Có hạn thì không mở giao dịch sát giờ (bị cắt giữa chừng là giữ khoá ghi); phần chưa xong lượt 06:05 và lượt quét khi đọc làm tiếp. */
    const kq = chayVoiHan(Date.now() + 28_000, () => chotVangDinhKy());
    /* Q-RL2a: dọn thùng rác xoá tệp trong Blobs ở nền — chờ xong trước khi hàm tắt (không thì tệp mồ côi mãi). */
    await choViecNenKhoTep();
    console.log('[chot-vang]', JSON.stringify(kq));
    return { statusCode: 200, body: JSON.stringify(kq) };
  } catch (e) {
    console.error('[chot-vang] lỗi', e);
    return { statusCode: 500, body: JSON.stringify({ ok: false }) };
  }
};
