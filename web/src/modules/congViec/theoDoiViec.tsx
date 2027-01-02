import { useEffect, useRef, useState } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { DongTheoDoi, dongLichSuGiao, type KhoiGv, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { lucVn } from './gioVn.ts';
import { t } from '@shared/i18n/index.ts';

/** Máy chủ `server/src/worklist/theoDoiViec.ts` — việc có luồng riêng (chấm · Báo cáo PH · Case). */
export type LoaiTheoDoiViec = 'cham' | 'bc_ph' | 'case';
type TdViec = {
  loai: LoaiTheoDoiViec; khoa: string; theoDoi: { id: number; ten: string | null; vai?: string | null; nguon?: string }[];
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten: string | null }[];
  coTheSua: boolean; branchId: number | null;
};
/** Khoá việc chấm một người (không phải dòng gộp / Chấm Speaking chung) — cùng mẫu máy chủ. */
export const khoaChamTheoDoi = (key: string | undefined | null) => (key && /^score:\d+\|[a-z0-9_]+\|p\d+\|u\d+$/.test(key) ? key : null);

const duong = (loai: LoaiTheoDoiViec, khoa: string) => `/theo-doi-viec/${loai}?khoa=${encodeURIComponent(khoa)}`;
const LOI = () => Promise.reject(new Error(t('Không lưu được')));
/** Dữ liệu theo dõi → dáng khối CV-2 (chỉ các trường ô Theo dõi + Nhật ký đọc). */
const sangKhoi = (v: TdViec): KhoiGv => ({
  loai: v.loai as unknown as KhoiGv['loai'], id: 0, tieuDe: '', studentId: 0, mo: true, branchId: v.branchId,
  phuTrach: [], macDinh: [], duocGiao: false, giaoBoi: null, giaoLuc: null, han: null, hanMacDinh: null, hanChon: null, coTheSuaHan: false,
  theoDoi: v.theoDoi.map((n) => ({ nguon: 'tay', vai: null, ...n })), toiTheoDoi: false, coTheDoiNguoi: false, coTheSuaTheoDoi: v.coTheSua, hoanTacDuoc: false,
  moTa: null, coTheSuaMoTa: false,
  lichSu: v.lichSu.map((l) => ({ truong: l.truong, cu: l.cu, moi: l.moi, cuTen: l.cu ? l.ten : null, moiTen: l.moi ? l.ten : null, nguoi: l.nguoi, luc: l.luc })),
});

/**
 * PR Theo dõi việc (PTA 02/12): ô Theo dõi + Nhật ký cho việc chấm / Báo cáo PH / Case — đọc MỘT request khi mở panel (`khoa` null → không gọi),
 * thêm / bỏ trả lại bản mới (vẽ ngay, không đọc lại). Dùng lại `DongTheoDoi` (hàng ảnh + hộp chọn / xoá).
 */
export function useTheoDoiViec(loai: LoaiTheoDoiViec, khoa: string | null) {
  const { homNay } = useNgayNghiepVu();
  const { data, reload } = useApi<TdViec>(khoa ? duong(loai, khoa) : null, [loai, khoa]);
  const [ban, setBan] = useState<TdViec | null>(null);
  useEffect(() => setBan(null), [data]);
  const v = ban ?? data ?? null;
  const g = v ? sangKhoi(v) : null;
  const thaoTac: ThaoTacKhoi = {
    doiNguoi: LOI, hoanTacNguoi: LOI, suaHan: LOI,
    themTheoDoi: async (_g, ids) => { const r = await api.post<TdViec>(duong(loai, khoa!), { userIds: ids }); setBan(r); return sangKhoi(r); },
    boTheoDoi: async (_g, uid) => { const r = await api.del<TdViec>(`/theo-doi-viec/${loai}/${uid}?khoa=${encodeURIComponent(khoa!)}`); setBan(r); return sangKhoi(r); },
  };
  /* Agent PR-38c · Cần thiết 1 (PTA 16/12): việc gom (chấm · Báo cáo PH) không vẽ Theo dõi khi chưa ai theo dõi (như Theo dõi BC đợt — "không vẽ khi không
     có dữ liệu"); đã có người theo dõi thì vẫn hiện để bỏ được. Nhật ký của việc gom không nhắc Theo dõi, không có dòng nào thì không vẽ. */
  const gom = loai !== 'case';
  const lichSu = dongLichSuGiao(g, homNay ?? '').sort((a, b) => b.luc.localeCompare(a.luc));
  /* N495 ⑮ (thay Đợt 3 · f, Đợt 7): Chấm và Báo cáo PH chưa ai theo dõi → không vẽ ô; Head xem đủ ở trang Test và Báo cáo. Đã có người thì ô vẫn hiện để bỏ được. */
  const o = g && !(gom && !g.theoDoi.length) ? <DongTheoDoi ds={[g]} dat={() => {}} reload={reload} thaoTac={thaoTac} /> : null;
  const nhatKy = g && !(gom && !lichSu.length) ? (
    <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={gom ? undefined : t('Người giao · Theo dõi')}>
      <DsLichSu rong={gom ? undefined : t('Chưa đổi người, hạn, theo dõi. Kết quả PA ở mục Lịch sử.')} dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
    </LichSuGap>
  ) : null;
  return { o, nhatKy };
}

/** Đợt 3 · Việc 8: dòng nhắc có khuôn theo khoá (máy chủ `docKhoiKhoa`). */
export type LoaiNhac = 'khai_bac' | 'ky_vong' | 'bc_ph_dot' | 'no_owner' | LoaiNhacMt;
/** Đợt 7 · Việc 1: dòng nhắc MT có khuôn (Theo dõi · Mô tả) — loại ghi đè ở máy chủ (`ghiDe.ts`). */
export type LoaiNhacMt = 'mt_trung' | 'xep_lai_vang' | 'mt_thi' | 'thieu_mt' | 'du_kien_thi';
type KhoiKhoa = TdViec & { id: number; coTheSuaTheoDoi: boolean; moTa: KhoiGv['moTa']; coTheSuaMoTa: boolean; viecCon: NonNullable<KhoiGv['viecCon']>; quanViecCon: boolean;
  trangThai?: { mo: boolean; pt: string | null; ptId: number | null; han: string | null; nhan: string | null };
  /** Khai bậc / Kỳ vọng: người được giao (ghi đè, null = theo luật) + người xem đổi được không. */ ghiDe?: { pt: { id: number; ten: string | null } | null; coThe: boolean } };
/** Nguồn khoá + phần lấy từ dòng Công việc (Phụ trách · Hạn tính theo luật — máy chủ không dựng lại danh sách). `tt`: mở từ việc con (không có dòng) → máy chủ trả trạng thái. */
export type NguonKhoa = { loai: LoaiNhac; khoa: string; tieuDe: string; pt: string | null; /** N369: tài khoản của `pt`. */ ptId?: number | null; han: string | null; tt?: boolean; /** N623: câu Mô tả tự điền (máy chủ). */ moTaMay?: string };
const duongKhoa = (n: NguonKhoa, them = '') => `/giao-viec-khoa/${n.loai}${them}?khoa=${encodeURIComponent(n.khoa)}`;

/**
 * Khối của dòng nhắc (dáng `KhoiGv` cho `ThanViec`): Theo dõi · Mô tả · Nhật ký · việc con từ `GET /giao-viec-khoa` (một request khi mở; GET không ghi), Phụ trách · Hạn
 * từ dòng. Đổi người ở cột Phụ trách của danh sách (`OPtGhiDe`) như trước; Khẩn ở nút Khẩn của dòng (`NutKhanDong`). Ghi trả lại bản mới (vẽ ngay, không đọc lại).
 */
export function useKhoiKhoa(n: NguonKhoa | null) {
  const { data, error, reload } = useApi<KhoiKhoa>(n ? `${duongKhoa(n)}${n.tt ? '&tt=1' : ''}` : null, [n?.loai, n?.khoa, n?.tt]);
  const [ban, setBan] = useState<KhoiKhoa | null>(null);
  useEffect(() => setBan(null), [data]);
  const v = ban ?? data ?? null;
  const tt = ban?.trangThai ?? data?.trangThai ?? null;   // chỉ bản GET có (`tt`); bản ghi trả về không mang — giữ của lần đọc
  const vua = useRef<{ cu: number | null; moi: number | null } | null>(null);   // lần đổi người vừa rồi — Hoàn tác đổi lại
  const sang = (x: KhoiKhoa): KhoiGv => {
    const gd = x.ghiDe ?? v?.ghiDe;   // bản ghi Theo dõi / Mô tả không mang — giữ của lần đọc
    const pt = gd?.pt?.ten ?? (tt ? tt.pt : n!.pt), han = tt ? tt.han : n!.han;
    return {
    ...sangKhoi(x), loai: `k:${n!.loai}` as unknown as KhoiGv['loai'], id: x.id, tieuDe: n!.tieuDe, phuTrach: pt ? [{ id: gd?.pt?.id ?? 0, ten: pt, anhId: gd?.pt?.id ?? (tt ? tt.ptId : n!.ptId) }] : [],
    duocGiao: !!gd?.pt, coTheDoiNguoi: !!gd?.coThe, hoanTacDuoc: !!vua.current, macDinh: [{ id: 0, ten: '' }],   // người theo luật không có tên ở đây → "Về mặc định" trơn
    han, hanMacDinh: han, moTa: x.moTa, moTaTuDong: n!.moTaMay ?? null, coTheSuaMoTa: x.coTheSuaMoTa, coTheSuaTep: false, tep: [], coTheSuaTheoDoi: x.coTheSuaTheoDoi,
    viecCon: x.viecCon, quanViecCon: x.quanViecCon, hoanThanh: null, ketQua: null, coTheSuaKetQua: false,
  }; };
  const dat = (x: KhoiKhoa) => { setBan(x); return sang(x); };
  /* Bấm thử Đợt 3 (PTA 22/12, K4): ô Phụ trách đổi tại chỗ bằng đường ghi đè của cột Phụ trách (`OPtGhiDe`) — cùng quyền, cùng 409; đọc lại khối + danh sách. */
  const doiPt = async (moi: number | null, cu: number | null, hoanTac = false) => {
    await api.post(`/ghi-de/${n!.loai}`, { khoa: n!.khoa, userId: moi, phuTrachCu: cu, ...(hoanTac ? { hoanTac } : {}) });
    invalidate('/my-work');
    return dat(await api.get<KhoiKhoa>(`${duongKhoa(n!)}&tt=1`));
  };
  const thaoTac: ThaoTacKhoi = {
    doiNguoi: async (g, uid) => { const cu = g.duocGiao ? g.phuTrach[0]?.id ?? null : null; vua.current = { cu, moi: uid }; return doiPt(uid, cu); },
    hoanTacNguoi: async () => { const l = vua.current; vua.current = null; return l ? doiPt(l.cu, l.moi, true) : LOI(); },
    suaHan: LOI, chuTep: 'k',
    themTheoDoi: async (_g, ids) => dat(await api.post<KhoiKhoa>(duongKhoa(n!, '/theo-doi'), { userIds: ids })),
    boTheoDoi: async (_g, uid) => dat(await api.del<KhoiKhoa>(duongKhoa(n!, `/theo-doi/${uid}`))),
    suaChu: async (_g, _khoi, noiDung, noiDungCu) => dat(await api.put<KhoiKhoa>(duongKhoa(n!, '/mo-ta'), { moTa: noiDung, moTaCu: noiDungCu })),
  };
  const g = v && n ? sang(v) : null;
  return { gv: { g, reload, dat: () => {} }, thaoTac, loi: !!error, xong: tt ? !tt.mo : false };   // bản mới đã đặt trong `thaoTac`
}
