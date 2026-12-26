/**
 * VAI CỦA MỘT DÒNG SỔ NGHĨA VỤ — MỘT hàm cho Bảng vận hành (cột vai) và tab Giáo viên / hồ sơ GV ("phần GV" = vai GV · GVCN). PTA chốt 02/12 (A · C):
 * vai đọc TẠI chi nhánh của dòng; grant toàn hệ thống (`branch_id` NULL — Quản trị, Head toàn hệ thống) chỉ dùng khi vai ở chi nhánh không khớp kiểu việc —
 * người đang dạy ở chi nhánh không thành Head cho "Xác nhận PA" của chính lớp mình chỉ vì có grant toàn hệ thống.
 */
import { DS_JSON, db } from '../db.ts';
import type { VaiVh } from '../../../shared/domain/index.ts';

/** Vai thường giữ từng kiểu việc (thứ tự ưu tiên) — vai thật = vai đầu mà người có; không có vai nào → vai cao nhất người đang có (Head giữ thay khi lùi). */
const VAI_KIEU: Record<string, readonly VaiVh[]> = {
  xac_nhan_pa: ['Head', 'GV'],
  ban_giao: ['GVCN'], yt_xu_ly: ['GVCN'], yt_thuc_hien: ['GVCN'], yt_hoi_tinh_hinh: ['GVCN'], yt_tra_lai: ['GVCN'], phoi_hop_sos: ['GVCN'], khai_bac: ['GVCN'],
  bao_ph_yt: ['TVV'], phoi_hop_tvv: ['TVV'], bo_sung_ho_so: ['TVV'], thi_that: ['TVV'], buoc_tiep: ['TVV'],   // N6: hai việc sau thi của TVV; HV không có TVV → Head (đường lùi)
  meeting_xep_lich: ['BPXL', 'TVV'], nhan_tin: ['BPXL', 'TVV'],
  meeting_ket_qua: ['CX', 'GĐCN'],
  bc_ph_qua_han: ['Head'],   // việc đã bỏ (Đợt 47) — dòng cũ trong sổ, nếu có, vẫn tính cho Head
};
/** Việc học thuật (Case, PA, Mini test…) → GV. */
const vaiKieu = (kieu: string): readonly VaiVh[] => VAI_KIEU[kieu] ?? ['GV'];
const ROLE_VAI: Record<string, VaiVh> = { manager: 'Head', system_admin: 'Head', branch_director: 'GĐCN', cx: 'CX', consultant: 'TVV', lead_consultant: 'TVV', scheduler: 'BPXL', teacher: 'GV' };
const THU_TU_LUI: readonly VaiVh[] = ['Head', 'GĐCN', 'CX', 'TVV', 'BPXL', 'GV'];
const CO_VAI: Record<VaiVh, VaiVh> = { GV: 'GV', GVCN: 'GV', TVV: 'TVV', BPXL: 'BPXL', CX: 'CX', 'GĐCN': 'GĐCN', Head: 'Head' };
const RONG: ReadonlySet<VaiVh> = new Set();

/**
 * Vai của một dòng: vai đầu trong `vaiKieu` mà người có Ở CHI NHÁNH (`co`, GVCN = có vai giáo viên); rồi vai đầu khớp trong grant toàn hệ thống (`toan`);
 * không khớp → vai cao nhất của người (lùi về Head…); người không còn vai → vai thường.
 * ponytail: vai đọc theo HIỆN TẠI (`user_roles` không có lịch sử) — người đã rời vai thì việc cũ tính theo vai thường của kiểu việc.
 */
export function vaiDong(loai: string, kieu: string, co: ReadonlySet<VaiVh>, toan: ReadonlySet<VaiVh> = RONG): VaiVh {
  /* Bài chấm luôn là phần GV: người chấm là GV của lượt đó — kể cả Head / Quản trị dạy lớp hoặc chấm S chéo mà không có vai giáo viên ở chi nhánh. */
  if (loai === 'bai' || loai === 'bcph') return 'GV';   // N231: Báo cáo PH — phần của GV / GVCN được phân công
  const ds = vaiKieu(kieu);
  return ds.find((v) => co.has(CO_VAI[v])) ?? ds.find((v) => toan.has(CO_VAI[v])) ?? THU_TU_LUI.find((v) => co.has(v) || toan.has(v)) ?? ds[0];
}
/** Phần GV (tab Giáo viên, hồ sơ GV): bài + việc có vai GV / GVCN. */
export const laPhanGv = (v: VaiVh): boolean => v === 'GV' || v === 'GVCN';

export type VaiNguoi = { ten: string; /** Có vai ở chi nhánh nào đó trong phạm vi hoặc toàn hệ thống. */ moi: Set<VaiVh>; cn: Map<number, Set<VaiVh>>; toan: Set<VaiVh> };
/** Tên + vai (theo từng chi nhánh trong phạm vi + grant toàn hệ thống) của các người — một câu. */
export function nguoiVai(ids: readonly number[], cns: readonly number[]): Map<number, VaiNguoi> {
  const out = new Map<number, VaiNguoi>();
  if (!ids.length) return out;
  for (const r of db().prepare(`SELECT u.id, u.full_name AS ten, ur.branch_id AS cn, r.key FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id IN (SELECT value FROM json_each(?)))
      LEFT JOIN roles r ON r.id = ur.role_id
     WHERE u.id IN (${DS_JSON})`).all(JSON.stringify(cns), JSON.stringify(ids)) as any[]) {
    const u = out.get(r.id) ?? out.set(r.id, { ten: String(r.ten ?? ''), moi: new Set(), cn: new Map(), toan: new Set() }).get(r.id)!;
    const v = r.key ? ROLE_VAI[r.key] : undefined;
    if (!v) continue;
    u.moi.add(v);
    if (r.cn == null) u.toan.add(v); else (u.cn.get(r.cn) ?? u.cn.set(r.cn, new Set()).get(r.cn)!).add(v);
  }
  return out;
}
/** Vai của dòng (người, chi nhánh) theo `nguoiVai` đã nạp. */
export const vaiCua = (ai: ReadonlyMap<number, VaiNguoi>, nguoi: number, cn: number, loai: string, kieu: string): VaiVh => {
  const u = ai.get(nguoi);
  return vaiDong(loai, kieu, u?.cn.get(cn) ?? RONG, u?.toan ?? RONG);
};
