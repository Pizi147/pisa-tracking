/**
 * CP-HV-LOP (PTA 01/12, do-compute #2): bộ nhớ ĐỌC theo tiến trình cho trang nặng gần tĩnh (`GET /hoc-vien-lop`: ~50 câu, ~170 KB).
 *   · Khoá do nơi gọi đặt và PHẢI chứa cả principal (người + vai + góc nhìn + phân công + chi nhánh) — không bao giờ trả bản của người này cho người khác.
 *   · Mọi câu GHI DB trong tiến trình (`ghiNhanBang`, db.ts — mọi đường, kể cả GET có ghi và ghi ngoài request) và mỗi request ghi khi xong (app.ts,
 *     sau COMMIT) đều xoá sạch + tăng thế hệ: lời đọc bắt đầu trước lần xoá không được lưu. Không có danh sách đường ghi để sót.
 *   · Bản hàm Netlify khác không biết lần ghi ở bản này → cũ tối đa `MS`; trình duyệt gửi `x-lu-ghi` (lần ghi của chính nó) vào khoá nên chính người
 *     vừa ghi luôn nhận bản tính lại.
 * ponytail: xoá hết ở mọi lần ghi (không theo bảng) — đúng tuyệt đối, giá là tỉ lệ trúng thấp hơn khi nhiều người cùng ghi.
 */
const MS = 60_000;
const TOI_DA = 50;
const bo = new Map<string, { luc: number; d: unknown }>();
let theHe = 0;

export function xoaBoNhoDoc(): void {
  theHe++;
  bo.clear();
}

export function nhoDoc<T>(khoa: string, tinh: () => T): T {
  const x = bo.get(khoa);
  if (x && Date.now() - x.luc < MS) return x.d as T;
  const g = theHe;
  const d = tinh();
  if (g === theHe) {
    bo.delete(khoa);
    bo.set(khoa, { luc: Date.now(), d });
    if (bo.size > TOI_DA) bo.delete(bo.keys().next().value as string);
  }
  return d;
}
