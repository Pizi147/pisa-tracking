/** Nhóm + khoá dòng việc (cùng khoá máy chủ `mywork` / `giaoViec`) của bước có panel việc Ý thức. */
const NHOM: Record<string, (v: { id: number }, em: number) => [string, string]> = {
  xu_ly: (_v, em) => ['yt_xu_ly', `yt_xu_ly:${em}`],
  da_thuc_hien: (v) => ['yt_thuc_hien', `yt_thuc_hien:${v.id}`],
  tinh_hinh: (v) => ['yt_hoi_tinh_hinh', `yt_hoi_tinh_hinh:${v.id}`],
};

/**
 * PR4 (ĐB-1, Việc để sau đêm 02/12): bước của việc NGƯỜI KHÁC mà người xem có quyền làm (Xử lý vi phạm · Đã thực hiện · Trả lời tình hình) → dòng việc tối thiểu
 * dựng từ dữ liệu hồ sơ đã tải (0 request) để mở CÙNG panel việc v30 (`PanelViec`, khối đầu N113: Phụ trách · Theo dõi · Hạn) thay panel Ý thức cũ.
 * Quyền vẫn do máy chủ (panel đọc `/giao-viec/:loai/:id` của chính nó). Loại khác → null (nơi gọi giữ đường cũ).
 */
/** `W` = `WorkItem` của web (kiểu ở tệp .tsx — tệp này giữ thuần .ts để phép kiểm máy chủ nạp được). */
export function viecCuaBuoc<W>(v: { loai: string; id: number; han?: string | null }, o: { em: { id: number; ten: string }; lop: { id: number | null; code: string | null }; cauHoi?: string | null }): W | null {
  const f = NHOM[v.loai];
  if (!f) return null;
  const [group, key] = f(v, o.em.id);
  return { key, group, studentId: o.em.id, studentName: o.em.ten, classId: o.lop.id, classCode: o.lop.code, due: v.han ?? null,
    reason: o.cauHoi ?? null, mine: false, ownerId: null, urgency: 'normal' } as unknown as W;
}
