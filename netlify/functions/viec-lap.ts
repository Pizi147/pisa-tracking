/**
 * HÀM ĐỊNH KỲ CỦA BẢN CHÍNH — việc lặp tới giờ thì hiện ra (Đợt 98, N640). Lịch 15 phút một lượt ở `netlify.toml` (`[functions."viec-lap"]`). Không có logic
 * nghiệp vụ ở đây: mọi thứ ở `server/src/worklist/khungLap.ts`. Không có gì tới giờ thì một câu đọc. Lượt nào hỏng thì lượt sau, rồi hàm đêm `doi-chieu-so` làm lại.
 */
import { sinhViecLap } from '../../server/src/worklist/khungLap.ts';

/* File này CHỈ chạy trên Netlify — luôn là bản chính (cùng lý do `api.ts`). */
process.env.BAN_CHINH = '1';

export const handler = async () => {
  try {
    const kq = sinhViecLap();
    console.log('[viec-lap]', JSON.stringify(kq));
    return { statusCode: 200, body: JSON.stringify(kq) };
  } catch (e) {
    console.error('[viec-lap] lỗi', e);
    return { statusCode: 500, body: JSON.stringify({ ok: false }) };
  }
};
