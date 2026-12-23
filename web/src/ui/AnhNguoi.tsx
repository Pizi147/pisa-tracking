import { useState } from 'react';
import { useApi } from '../lib/useApi.ts';

/** Chữ đầu của hai từ cuối trong tên NGƯỜI DÙNG ("Lê Thu Hà" → TH). */
const chuDauTen = (ten: string | null) => (ten?.trim() || '?').split(/\s+/).slice(-2).map((w) => [...w][0]).join('').toUpperCase();

/** N369: ẢNH ĐẠI DIỆN của người dùng (không phải HV). Chưa có ảnh / ảnh hỏng → vòng chữ đầu. Danh sách ảnh tải MỘT lần cho cả app (`TINH`). Tên luôn đứng cạnh nên ẩn với trình đọc. */
export function AnhNguoi({ id, ten, co = 28 }: { id: number | null | undefined; ten: string | null; co?: 24 | 28 | 40 | 72 }) {
  const { data } = useApi<Record<string, string>>('/anh-nguoi');
  const [hong, setHong] = useState<string | null>(null);
  const tep = id ? data?.[id] : undefined;
  return (
    <span className="anh-nguoi" data-co={co} aria-hidden="true">
      {tep && tep !== hong ? <img alt="" src={`/api/anh-nguoi/${id}/${tep}`} onError={() => setHong(tep)} /> : chuDauTen(ten)}
    </span>
  );
}

/** Ảnh 24 + tên đậm (Phụ trách, Theo dõi trong panel việc). Không rõ là tài khoản nào ("GV Speaking", nhiều người gộp) → chỉ chữ. */
export function NguoiAnh({ id, ten }: { id: number | null | undefined; ten: string }) {
  return id ? <span className="nguoi-anh"><AnhNguoi id={id} ten={ten} co={24} /><b>{ten}</b></span> : <b>{ten}</b>;
}
