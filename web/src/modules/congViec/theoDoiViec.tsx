import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { DongTheoDoi, dongLichSuGiao, type KhoiGv, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { lucVn } from './gioVn.ts';
import { t } from '@shared/i18n/index.ts';

/** Máy chủ `server/src/worklist/theoDoiViec.ts` — việc có luồng riêng (chấm · Báo cáo PH · Case). */
export type LoaiTheoDoiViec = 'cham' | 'bc_ph' | 'case';
type TdViec = {
  loai: LoaiTheoDoiViec; khoa: string; theoDoi: { id: number; ten: string | null }[];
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
  theoDoi: v.theoDoi.map((n) => ({ ...n, nguon: 'tay', vai: null })), toiTheoDoi: false, coTheDoiNguoi: false, coTheSuaTheoDoi: v.coTheSua, hoanTacDuoc: false,
  moTa: null, coTheSuaMoTa: false,
  lichSu: v.lichSu.map((l) => ({ truong: l.truong, cu: l.cu, moi: l.moi, cuTen: l.cu ? l.ten : null, moiTen: l.moi ? l.ten : null, nguoi: l.nguoi, luc: l.luc })),
});

/**
 * PR Theo dõi việc (PTA 02/12): ô Theo dõi + Nhật ký cho việc chấm / Báo cáo PH / Case — đọc MỘT request khi mở panel (`khoa` null → không gọi),
 * thêm / bỏ trả lại bản mới (vẽ ngay, không đọc lại). Dùng lại `DongTheoDoi` (ô "Vy, Tâm +1 ▾" + hộp chọn / xoá) của CV-2.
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
  const o = g && !(gom && !g.theoDoi.length) ? <DongTheoDoi gon ds={[g]} dat={() => {}} reload={reload} thaoTac={thaoTac} /> : null;
  const nhatKy = g && !(gom && !lichSu.length) ? (
    <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={gom ? undefined : t('Người giao · Theo dõi · Lịch sử')}>
      <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
    </LichSuGap>
  ) : null;
  return { o, nhatKy };
}
