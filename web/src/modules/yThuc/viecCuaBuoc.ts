/** PR-79: bước việc con giao tay — đủ vẽ khi người xem không mở được việc (403, N220) + việc chính để quay lại. */
export type XemCon = { ten: string | null; pt: string | null; han: string | null; gio?: string | null; cha: { id: number; ten: string } | null };

/** Nhóm + khoá dòng việc (cùng khoá máy chủ `mywork` / `giaoViec`) của bước có panel việc Ý thức. */
const NHOM: Record<string, (v: { id: number; mon?: string }, em: number) => [string, string]> = {
  xu_ly: (_v, em) => ['yt_xu_ly', `yt_xu_ly:${em}`],
  da_thuc_hien: (v) => ['yt_thuc_hien', `yt_thuc_hien:${v.id}`],
  tinh_hinh: (v) => ['yt_hoi_tinh_hinh', `yt_hoi_tinh_hinh:${v.id}`],
  /* KC-3 (N126 ①, N95): mọi loại bước có việc lưu sẵn — panel tự đọc theo id (quyền máy chủ); Meeting cần lượt Phối hợp → nơi gọi đọc khối trước (`moBuocChung`). */
  tra_lai: (v) => ['yt_tra_lai', `yt_tra_lai:${v.id}`],
  nhan_tin: (v) => ['nhan_tin', `nhan_tin:${v.id}`],
  bao_ph: (v) => ['bao_ph_yt', `bao-ph:${v.id}`],
  phoi_hop: (v) => ['phoi_hop_sos', `phoi_hop_viec:${v.id}`],
  mgmt: (v) => ['mgmt', `mgmt:${v.id}`],   // N137 bản sửa: bước việc con trong Tuyến → panel việc Vận hành (đọc theo id)
  /* L06 (T4): Bàn giao — Chuyển lớp (id = lớp nguồn, panel mở đúng em `lenh`) · Đổi GV (id = phiếu). */
  ban_giao: (v) => ['ban_giao', `ban_giao:${v.id}`],
  ban_giao_gv: (v) => ['ban_giao', `ban_giao_gv:${v.id}`],
  ban_giao_mon: (v) => ['ban_giao', `ban_giao_mon:${v.id}:${v.mon ?? ''}`],   // N204 H3: id = lớp nguồn — panel Bàn giao mở đúng môn
};

/**
 * PR4 (ĐB-1, Việc để sau đêm 02/12): bước của việc NGƯỜI KHÁC mà người xem có quyền làm (Xử lý vi phạm · Đã thực hiện · Trả lời tình hình) → dòng việc tối thiểu
 * dựng từ dữ liệu hồ sơ đã tải (0 request) để mở CÙNG panel việc v30 (`PanelViec`, khối đầu N113: Phụ trách · Theo dõi · Hạn) thay panel Ý thức cũ.
 * Quyền vẫn do máy chủ (panel đọc `/giao-viec/:loai/:id` của chính nó). Loại khác → null (nơi gọi giữ đường cũ).
 */
/** `W` = `WorkItem` của web (kiểu ở tệp .tsx — tệp này giữ thuần .ts để phép kiểm máy chủ nạp được). */
export function viecCuaBuoc<W>(v: { loai: string; id: number; mon?: string; lenh?: number; han?: string | null; ten?: string | null; cung?: number[]; xemCon?: XemCon | null }, o: { em: { id: number; ten: string } | null; lop: { id: number | null; code: string | null }; cauHoi?: string | null }): W | null {
  const f = NHOM[v.loai];
  /* T4: tuyến không theo em (Đổi GV — `em` null) vẫn dựng được dòng việc; chỉ Xử lý vi phạm khoá theo em. */
  if (!f || (!o.em && v.loai === 'xu_ly')) return null;
  const [group, key] = f(v, o.em?.id ?? 0);
  return { key, group, viecId: v.loai === 'xu_ly' ? null : v.id, studentId: o.em?.id ?? null, studentName: o.em?.ten ?? '', classId: v.loai === 'ban_giao' || v.loai === 'ban_giao_mon' ? v.id : o.lop.id, classCode: o.lop.code,
    ...(v.lenh ? { lenhId: v.lenh } : {}), ...(v.xemCon ? { xemCon: v.xemCon } : {}),
    /* PR-28 [XM-A7]: bước Trao đổi với PH của tuyến LÔ gộp nhiều việc (`cung`) → mở CẢ LÔ (panel lô đọc tên HV theo id, một GET). */
    ...(v.loai === 'bao_ph' && (v.cung?.length ?? 0) > 1 ? { con: v.cung!.map((id) => ({ key: `bao-ph:${id}`, group: 'bao_ph_yt', viecId: id, studentId: null, studentName: '', due: null })) } : {}),
    tieuDe: v.ten ?? '', due: v.han ?? null, reason: o.cauHoi ?? null, mine: false, ownerId: null, urgency: 'normal' } as unknown as W;
}

/**
 * CV-CHUNG PR3 (N126 ⑯): Đang theo dõi — tuyến có ĐÚNG MỘT bước đang ở (đang / tạm dừng) và bước đó có việc người xem được mở → mở chính panel việc đó.
 * Nhiều bước cùng lúc, không bước đang ở (đã kết thúc), bước không có việc / không quyền xem → null (giữ khối Tuyến).
 */
export function buocDaiDien<B extends { trangThai: string; viec?: { loai: string; id: number; xem?: string } | null; khongQuyen?: boolean }>(buoc: readonly B[]): B | null {
  const dang = buoc.filter((b) => b.viec?.loai !== 'mgmt' && (b.trangThai === 'dang' || b.trangThai === 'tam_dung'));   // PR-79: việc con giao tay không phải bước đang ở
  return dang.length === 1 && moDuocBuoc(dang[0]) ? dang[0] : null;
}

/**
 * N152 (chủ SP 07/12): bước bấm được — có việc VÀ (đọc được nội dung, hoặc máy chủ cho chỉ xem qua tuyến `xem`: panel chỉ đọc, chữ theo quyền nội dung).
 * Một luật cho khối Tuyến, ô Đang ở, Đang theo dõi.
 */
export const moDuocBuoc = (b: { viec?: { xem?: string } | null; khongQuyen?: boolean } | null | undefined): boolean => !!b?.viec && (!b.khongQuyen || !!b.viec.xem);

/** Đợt 42e: dòng việc đang mở (`WorkItem`) có phải việc `v` vừa sinh không, theo đúng khoá các nơi mở dựng (`NHOM`, `moBuocChung`). */
export function laDongCua(khoa: string, v: { loai: string; id: number; em: { id: number } | null; khoa?: string }): boolean {
  if (v.khoa) return khoa === v.khoa;
  if (v.loai === 'case' || v.loai === 'sos_cha') return khoa === `${v.loai}:${v.id}`;
  if (khoa.startsWith('xem_viec:')) return khoa.endsWith(`|${v.loai}:${v.id}`);
  if (v.loai === 'meeting') return khoa === `meeting_xep_lich:${v.id}` || khoa === `meeting_ket_qua:${v.id}`;
  return NHOM[v.loai]?.(v, v.em?.id ?? 0)[1] === khoa;
}

/** Đợt 42e: khoá các bước có việc đang chạy mà lúc mở khung (`truoc`) chưa chạy. Việc con giao tay không tính (người dùng tự tạo ở chính khung đó). */
export const buocDangChay = (buoc: readonly { khoa: string; trangThai: string; viec?: { loai: string } | null }[]): string[] =>
  buoc.filter((b) => b.trangThai === 'dang' && b.viec && b.viec.loai !== 'mgmt').map((b) => b.khoa);
/**
 * Mốc so bước sau mỗi lần tuyến tải về (`cu` → `nay`): người xem chưa ghi gì từ lúc mở thì mốc là bản mới nhất (bản nhớ cũ không làm mốc); vừa ghi thì giữ, bước mới là của lần ghi đó (bước đã xong nay chạy lại là mở lại, không phải việc vừa giao);
 * lần tải sau nữa có bước mới mà không ai ở đây ghi = người khác làm → vào mốc, không báo là của mình.
 */
export const mocBuoc = (truoc: readonly string[], cu: Buoc, nay: Buoc, daGhi: boolean, vuaGhi: boolean): readonly string[] =>
  (!daGhi ? buocDangChay(nay) : vuaGhi ? [...truoc, ...cu.filter((b) => b.trangThai === 'xong').map((b) => b.khoa)] : [...truoc, ...buocMoi(buocDangChay(cu), nay)]);
type Buoc = Parameters<typeof buocDangChay>[0];
export const buocMoi = (truoc: readonly string[], sau: Parameters<typeof buocDangChay>[0]): string[] => buocDangChay(sau).filter((k) => !truoc.includes(k));
