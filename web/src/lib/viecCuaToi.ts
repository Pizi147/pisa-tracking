import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { boVuaLam, demDongViec, type DongViecToi } from '@shared/domain/tongQuan.ts';
import { useNgayNghiepVu } from '../ui/ngayNghiepVu.ts';
import { useSession } from './session.tsx';
import { useChiNhanhMacDinh } from '../ui/chiNhanhMacDinh.ts';

/**
 * DEM-VIEC (chủ SP 18/11 "thấy ghi có việc quá hạn nhưng vào xem không thấy gì"): MỘT đường `/my-work` "Của tôi" mặc định — badge, chuông, ô Tổng quan
 * "Việc của tôi", cột "Việc của tôi" HV & Lớp và Công việc "Của tôi" (chưa chọn chi nhánh khác) đọc CÙNG đường → cùng danh sách, cùng số, một GET.
 * GV thuần: không chi nhánh (Công việc lọc chi nhánh tại máy). Vai khác (QL · Quản trị · Admin · TVV): chi nhánh mặc định như ô Chi nhánh Công việc.
 */
export function useDuongViecCuaToi(): string | null {
  const { session } = useSession();
  const cn = useChiNhanhMacDinh({ boQuaDich: true, viec: true });
  const nav = session?.nav;
  if (!session?.authenticated || !nav?.workSupport) return null;
  const gvThuong = !nav.workOps && !nav.workChamDiem && !nav.hvCuaToi;
  return gvThuong || !cn ? '/my-work' : `/my-work?branchId=${cn}`;
}

/**
 * Số "Việc của tôi" của người đang đăng nhập — `summary` của `/my-work` mà khung App đã tải cho badge Công việc (một GET, `demDongViec`).
 * Ô "Việc của tôi ›" ở Tổng quan đọc từ đây (XM 3, rà 11/11) — không tự gọi `/my-work` lần nữa. `null` = chưa tải / vai không có Công việc.
 */
export type SoViecCuaToi = { viec: number; viecQuaHan: number; canLamNgay: number };
export const ViecCuaToiCtx = createContext<SoViecCuaToi | null>(null);
export const useSoViecCuaToi = () => useContext(ViecCuaToiCtx);
/** GD-14: số thẻ chờ bạn duyệt (`/yeu-cau/dem` khung App đã tải cho badge / chuông) — ô "Chờ duyệt ›" Tổng quan Quản trị đọc từ đây, không GET lần nữa. */
export const DemYeuCauCtx = createContext<{ cho: number; quaHan: number; choPhamVi?: number } | null>(null);
export const useDemYeuCau = () => useContext(DemYeuCauCtx);

/*
 * K2-14 (PR-20a, TOC-PUT #1a): việc vừa làm trong panel (Công việc `daLam`) — badge menu / Nhắc việc / ô "Việc của tôi" giảm NGAY, không GET lại `/my-work`.
 * Khoá dòng / việc con vừa làm; Hoàn tác gỡ khoá; bản `/my-work` mới về (đã tính lại ở máy chủ) thì xoá hết.
 */
let vuaLam: ReadonlySet<string> = new Set();
const nghe = new Set<() => void>();
export const danhDauVuaLam = (k: string, co: boolean) => {
  if (vuaLam.has(k) === co) return;
  const n = new Set(vuaLam); if (co) n.add(k); else n.delete(k);
  vuaLam = n; nghe.forEach((f) => f());
};
const dangKy = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
/** Số "Việc của tôi" (`demSo` máy chủ: dòng của tôi → `demDongViec`) tính lại tại máy khi có việc vừa làm; không có thì dùng nguyên `summary`. */
export function useViecSauLam<T extends DongViecToi>(ban: { summary: SoViecCuaToi; dong?: readonly T[] } | null | undefined) {
  const an = useSyncExternalStore(dangKy, () => vuaLam);
  const { homNay } = useNgayNghiepVu();
  useEffect(() => { if (vuaLam.size) { vuaLam = new Set(); nghe.forEach((f) => f()); } }, [ban]);   // bản mới đã tính lại ở máy chủ
  return useMemo(() => {
    if (!ban?.dong || !an.size) return { dong: ban?.dong, summary: ban?.summary ?? null };
    const dong = boVuaLam(ban.dong, an);
    const m = demDongViec(dong.filter((d) => d.mine || !!d.con?.some((c) => (c as DongViecToi).mine)), homNay);
    return { dong, summary: { ...ban.summary, viec: m.n, viecQuaHan: m.quaHan, canLamNgay: m.canLamNgay } };
  }, [ban, an, homNay]);
}
