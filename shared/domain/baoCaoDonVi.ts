/**
 * BÁO CÁO ĐƠN VỊ — luật lọc ở trình duyệt (PR-BC, D9). Máy chủ đã chỉ trả đơn vị người xem được thấy
 * (`visibleUnits`); ở đây chỉ THU HẸP, không bao giờ mở rộng.
 * Đợt 83c (N472, N478 câu 1): bỏ đơn vị "Tutor part-time" (D9-a cũ). Việc không thuộc chi nhánh nào hiện ở mọi chi nhánh.
 */
export type DonViBaoCao = { unitId: number; branchId: number | null; trangThai: { ma: 'da-nop' | 'nhap' | 'chua' } };
/** 'tat-ca' | id chi nhánh dạng chuỗi */
export type LocChiNhanhBaoCao = string;

/** Một dòng (đơn vị, việc) có `branchId` khớp lựa chọn chi nhánh không. Dùng chung cho ma trận và "Việc được giao" (D9-b). */
export function khopChiNhanhBaoCao(branchId: number | null, cn: LocChiNhanhBaoCao): boolean {
  if (cn === 'tat-ca') return true;
  if (branchId === null) return /^\d+$/.test(cn);
  return String(branchId) === cn;
}

export function locDonViBaoCao<U extends DonViBaoCao>(units: U[], loc: { chiNhanh: LocChiNhanhBaoCao; trangThai: U['trangThai']['ma'] | null }): U[] {
  return units.filter((u) => khopChiNhanhBaoCao(u.branchId, loc.chiNhanh) && (!loc.trangThai || u.trangThai.ma === loc.trangThai));
}

export function demTrangThaiDonVi(units: DonViBaoCao[]): { daNop: number; nhap: number; chua: number } {
  const n = { daNop: 0, nhap: 0, chua: 0 };
  for (const u of units) n[u.trangThai.ma === 'da-nop' ? 'daNop' : u.trangThai.ma === 'nhap' ? 'nhap' : 'chua']++;
  return n;
}

/** Lựa chọn của bộ lọc — chỉ chi nhánh CÓ đơn vị trong `units`; `so` = số dòng sẽ hiện. Dưới 3 lựa chọn thực → [] (bộ lọc thừa, ẩn). */
export function luaChonChiNhanhBaoCao(units: DonViBaoCao[], branches: { id: number; name: string }[]): { key: string; nhan: string; so: number }[] {
  const ten = new Map(branches.map((b) => [b.id, b.name]));
  const muc: { key: string; nhan: string; so: number }[] = [];
  for (const u of units) {
    if (u.branchId === null || muc.some((m) => m.key === String(u.branchId))) continue;
    const key = String(u.branchId);
    muc.push({ key, nhan: ten.get(u.branchId) ?? `Chi nhánh ${u.branchId}`, so: locDonViBaoCao(units, { chiNhanh: key, trangThai: null }).length });
  }
  return muc.length < 3 ? [] : [{ key: 'tat-ca', nhan: 'Tất cả', so: units.length }, ...muc];
}
