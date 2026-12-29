/**
 * U02 (SUA-RA-1311, đề bài 13/11): "Quay lại học · n em" ở Lưu trữ — chạy từng em, ghi KẾT QUẢ TỪNG EM để vùng kết quả nằm lại sau khi toast tắt
 * ("Xong n/m · Cần chọn lớp · Không lưu được"); "Thử lại" gửi lại ĐÚNG các em lỗi (`ids` = phần lỗi, `truoc` = kết quả lần trước, giữ các em khác).
 * Thuần (không React) để phép kiểm máy chủ chạy được; `goi` = `api` của web.
 */
export type KetQuaEm = { id: number; ten: string; tt: 'xong' | 'chon-lop' | 'loi'; loi?: string };
type Goi = { get: <T>(u: string) => Promise<T>; post: (u: string, b: unknown) => Promise<unknown> };

export async function quayLaiLo(ids: readonly number[], tenCua: (id: number) => string, goi: Goi, truoc: readonly KetQuaEm[] = []): Promise<KetQuaEm[]> {
  const ra = new Map(truoc.map((x) => [x.id, x]));
  const luot = `ql-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;   // N539 ⑳: cả lần bấm = một lượt, mỗi người nhận một tin "n HV"
  for (const id of ids) {
    const ten = tenCua(id);
    try {
      const tt = await goi.get<{ duoc: boolean; lyDo: string | null; chonLop: boolean; cycleId: number | null; hocTiep: { duoc: boolean } }>(`/students/${id}/quay-lai`);
      if (!tt.duoc) { ra.set(id, { id, ten, tt: 'loi', loi: tt.lyDo || 'Chỉ người xử lý Lưu trữ (Head, GĐCN, Admin, Lead TVV, TVV, CX) làm được việc này.' }); continue; }   // N224: ngoài quyền — lý do của máy chủ
      /* N224 ⑥: làm loạt = Học tiếp về lớp cũ; cần chọn lớp / chọn cách (không có lộ trình dở, Bước tiếp chờ chọn) → hộp một em. */
      if (tt.chonLop || tt.cycleId || !tt.hocTiep.duoc) { ra.set(id, { id, ten, tt: 'chon-lop' }); continue; }
      await goi.post(`/students/${id}/quay-lai`, { cach: 'hoc_tiep', ...(ids.length > 1 ? { luot } : {}) });
      ra.set(id, { id, ten, tt: 'xong' });
    } catch (e: any) {
      if (e?.huy) continue;   // Đóng hộp xác nhận = không làm em này, không phải lỗi (giữ kết quả cũ nếu có)
      ra.set(id, { id, ten, tt: 'loi', loi: e?.message ?? '' });
    }
  }
  return [...ra.values()];
}

/** Một em "Cần chọn lớp" vừa xong ở panel (Xử lý tiếp) → đánh dấu xong. */
export const danhDauXong = (kq: readonly KetQuaEm[], id: number): KetQuaEm[] => kq.map((x) => (x.id === id ? { ...x, tt: 'xong' as const, loi: undefined } : x));
