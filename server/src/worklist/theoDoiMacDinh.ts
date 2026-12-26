/**
 * PR ① N167 + N173 (`docs/superpowers/specs/2026-12-09-lam-not/ban-giao-tuyen-viec.md` mục 8, PTA chốt 08/12): người theo dõi MẶC ĐỊNH — TÍNH KHI ĐỌC,
 * không ghi dòng `viec_theo_doi`. Đổi Head / GĐCN / Admin / GV lớp thì tự đúng. `viec_theo_doi` chỉ còn: thêm tay + dòng cũ (T2: đọc hợp hai nguồn).
 * Người mặc định tự bỏ (T1) = một dòng lịch sử "bỏ" (`viec_giao_lan` truong 'theo_doi', moi NULL) — thêm lại được.
 * Theo luật L04 · L04a · bảng L01a (`docs/chuyen-giao-lms/luat-cong-viec.md`) + N173 (Admin chi nhánh ở việc VẬN HÀNH lớp, không ở việc học thuật).
 * N470 (chủ SP 25/12): việc của HV thêm TVV, dòng chính SOS thêm GVBM lớp HV ĐANG học, Xếp lịch MT thêm BPXL chi nhánh.
 * 0 câu: Head / GĐCN / Admin / BPXL / TVV còn vai từ tập vai nhớ theo request (`giuVai`), GV lớp từ phân công nhớ theo tiến trình (`phanCongDangHoatDong`).
 */
import { demoToday } from '../demoConfig.ts';
import { phanCongDangHoatDong } from '../permissions.ts';
import { adminO, bpxlO, headGdcnO, laTvvO } from './nguoiNhan.ts';

/**
 * Nhóm luật (bảng L01a): ai theo dõi mặc định. `giao_tay` (T4) — việc giao tay thường: chỉ người giao chọn + L04a; `khong` — chấm / nhập điểm, Báo cáo PH.
 * XM-A1–A4 (PTA chốt 08/12, ban-giao 8.6): A1 Admin chỉ ở việc khung vận hành · A2 `bao_ph` Chuyển lớp có Admin · A3 bước tiếp / chốt lộ trình không Admin · A4 Meeting không Admin.
 */
export type NhomTheoDoi = 'sos' | 'vi_pham' | 'ban_giao' | 'van_hanh_lop' | 'xep_lich' | 'buoc_tiep' | 'chot_lo_trinh' | 'hv' | 'giao_tay' | 'khong';
/* `tvv`: TVV của HV khi việc gắn HV (nơi gọi truyền) · `bpxl`: chỉ Xếp lịch MT, không bao giờ ở bàn giao (N57). */
const LUAT: Record<NhomTheoDoi, { ql: boolean; gvbm: boolean; gvcn: boolean; admin: boolean; tvv: boolean; bpxl: boolean }> = {
  sos: { ql: true, gvbm: true, gvcn: true, admin: false, tvv: true, bpxl: false },   // N470 (sửa N258): việc chính SOS = GVCN · GVBM · TVV · Head CN · GĐCN; bước con: chỉ Trao đổi với PH có người theo dõi (PR-90, N279 ③)
  vi_pham: { ql: true, gvbm: true, gvcn: true, admin: false, tvv: true, bpxl: false },
  ban_giao: { ql: true, gvbm: true, gvcn: false, admin: true, tvv: true, bpxl: false },
  van_hanh_lop: { ql: true, gvbm: true, gvcn: false, admin: true, tvv: true, bpxl: false },
  xep_lich: { ql: true, gvbm: true, gvcn: false, admin: true, tvv: false, bpxl: true },
  buoc_tiep: { ql: true, gvbm: true, gvcn: false, admin: false, tvv: true, bpxl: false },
  chot_lo_trinh: { ql: true, gvbm: false, gvcn: false, admin: false, tvv: false, bpxl: false },
  /** L04 chung — việc về một HV ngoài bảng L01a (Tình hình học tập, Trao đổi với PH khác): Head CN · GĐCN · GVBM · TVV. */
  hv: { ql: true, gvbm: true, gvcn: false, admin: false, tvv: true, bpxl: false },
  giao_tay: { ql: false, gvbm: false, gvcn: false, admin: false, tvv: false, bpxl: false },
  khong: { ql: false, gvbm: false, gvcn: false, admin: false, tvv: false, bpxl: false },
};

/** Nhãn vai của người theo dõi mặc định (web: chip, cùng khoá `VaiTheoDoi`). `gv` = GVBM · `giao` = người giao · `viec_con` = người có việc con / bước (L04a). */
export type VaiMacDinh = 'head' | 'gdcn' | 'admin' | 'gvcn' | 'gv' | 'tvv' | 'bpxl' | 'giao' | 'viec_con';
/** `giu` (N494 ④): GVBM / TVV đang giữ một bước của tuyến — vẫn theo dõi, có tên ở khung; chỉ "Đang theo dõi" bỏ dòng (đã ở "Của tôi"). */
export type NguoiMacDinh = { u: number; k: VaiMacDinh; giu?: true };

export type NguonMacDinh = {
  nhom: NhomTheoDoi; cn: number | null;
  /** Lớp mà GV (mọi phân công đang hiệu lực) là GVBM của việc: lớp của HV; chuyển lớp / đổi GV: lớp nguồn + lớp đích. Rỗng khi việc không về HV / lớp. */
  lop?: readonly (number | null | undefined)[];
  gvcn?: number | null; giaoBoi?: number | null;
  /** N470: TVV phụ trách HV của việc (việc chính nhiều HV: nhiều người) — hết vai ở chi nhánh thì không tính; đang giữ việc thì `tru` bỏ ra. */
  tvv?: readonly (number | null | undefined)[];
  /** N470: người đang giữ một bước của tuyến — GVBM / TVV gắn cờ `giu`, nơi dựng danh sách không thêm dòng (vai khác giữ như cũ). */
  giuBuoc?: readonly (number | null)[];
  /** L04a: người giữ việc con / bước của tuyến — đang làm, đã làm, hoặc chờ tới lượt. */
  giu?: readonly (number | null | undefined)[];
  /** Người đang phụ trách — không theo dõi việc của chính mình. */
  tru?: readonly (number | null | undefined)[];
  /** T1: người đã tự bỏ / bị bỏ (lịch sử theo dõi mới nhất là "bỏ"). */
  daBo?: (u: number) => boolean;
};

/** GV lớp (mọi phân công đang hiệu lực hôm nay) — 0 câu khi phân công đã nhớ. */
export function gvCuaLop(lops: readonly (number | null | undefined)[], homNay = demoToday()): number[] {
  const ds = new Set(lops.filter((x): x is number => x != null));
  if (!ds.size) return [];
  return [...new Set(phanCongDangHoatDong().filter((r) => ds.has(r.classId) && r.effectiveFrom <= homNay && (r.effectiveTo == null || r.effectiveTo >= homNay)).map((r) => r.userId))];
}

/** GVCN lớp (phân công chính `is_core` đang hiệu lực, sớm nhất — như `gvcnCuaEm`) — 0 câu khi phân công đã nhớ. */
export function gvcnCuaLop(lop: number | null | undefined, homNay = demoToday()): number | null {
  if (lop == null) return null;
  return phanCongDangHoatDong().find((r) => r.classId === lop && r.isCore && r.effectiveFrom <= homNay && (r.effectiveTo == null || r.effectiveTo >= homNay))?.userId ?? null;
}

/** Người theo dõi mặc định của MỘT việc — thứ tự vai: Head · GĐCN · Admin · GVCN · GVBM · TVV · BPXL · người giao · việc con (một người một nhãn, nhãn đầu thắng). */
export function theoDoiMacDinh(n: NguonMacDinh): NguoiMacDinh[] {
  const l = LUAT[n.nhom];
  const ra: NguoiMacDinh[] = [];
  const them = (u: number | null | undefined, k: VaiMacDinh) => { if (u && !ra.some((x) => x.u === u)) ra.push({ u, k }); };
  if (l.ql) for (const x of headGdcnO(n.cn)) them(x.u, x.k === 'manager' ? 'head' : 'gdcn');
  if (l.admin) for (const u of adminO(n.cn)) them(u, 'admin');
  if (l.gvcn) them(n.gvcn, 'gvcn');
  if (l.gvbm) for (const u of gvCuaLop(n.lop ?? [])) them(u, 'gv');
  if (l.tvv) for (const u of n.tvv ?? []) if (u && laTvvO(u, n.cn)) them(u, 'tvv');
  if (l.bpxl) for (const u of bpxlO(n.cn)) them(u, 'bpxl');
  them(n.giaoBoi, 'giao');
  for (const u of n.giu ?? []) them(u, 'viec_con');
  const tru = new Set(n.tru ?? []);
  return ra.filter((x) => !tru.has(x.u) && !n.daBo?.(x.u)).map((x) => ((x.k === 'gv' || x.k === 'tvv') && n.giuBuoc?.includes(x.u) ? { ...x, giu: true as const } : x));
}

/** Lịch sử theo dõi (`viec_giao_lan`, sắp CŨ → MỚI) → người có lần cuối là "bỏ" (T1). */
export const daBoTheoLichSu = (lan: readonly { truong: string; cu: string | null; moi: string | null }[]) => (uid: number) => {
  const s = String(uid);
  const cuoi = lan.filter((l) => l.truong === 'theo_doi' && (l.cu === s || l.moi === s)).at(-1);
  return !!cuoi && cuoi.moi === null;
};
