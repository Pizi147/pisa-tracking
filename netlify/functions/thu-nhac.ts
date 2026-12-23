/**
 * HÀM ĐỊNH KỲ CỦA BẢN CHÍNH — thư nhắc việc 7 giờ sáng thứ Hai (N361, N368 ③). Lịch ở `netlify.toml` (`[functions."thu-nhac"]`). Không có logic
 * nghiệp vụ ở đây: mọi thứ ở `server/src/ops/thuNhacViec.ts`. Kết quả in ra log (Netlify › Logs › Functions › thu-nhac); `conLai` khác 0 ở lượt 07:25 = còn người chưa nhận.
 */
import { guiThuNhac } from '../../server/src/ops/thuNhacViec.ts';

/* File này CHỈ chạy trên Netlify — luôn là bản chính (cùng lý do `api.ts`). */
process.env.BAN_CHINH = '1';

export const handler = async () => {
  try {
    const kq = await guiThuNhac();
    console.log('[thu-nhac]', JSON.stringify(kq));
    return { statusCode: 200, body: JSON.stringify(kq) };
  } catch (e) {
    console.error('[thu-nhac] lỗi', e);
    return { statusCode: 500, body: JSON.stringify({ ok: false }) };
  }
};
