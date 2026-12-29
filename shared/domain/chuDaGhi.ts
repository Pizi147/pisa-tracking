/**
 * "BẠN ĐÃ GHI" (overhaul V6 đợt 4 — H1 / H2, mockup ⑫ khung A, B, E1, E2): câu GV đã ghi trên web (nhận xét bài Test, kết quả PA, mô tả Case, vi phạm / xử lý,
 * Tình hình học tập) gợi ý cho ô chữ Báo cáo PH / bàn giao. KHÔNG AI, KHÔNG tự điền: GV bấm "Chèn". Máy chủ: `GET /classes/:id/chu-da-ghi` (một lần cho lớp).
 */
import { t } from '../i18n/index.ts';
import { tuanLich } from './hienThiNgay.ts';
import { INTERVENTION_KIND_LABEL, outcomeLabelFor, type InterventionKind } from './cases.ts';
import { TRANG_THAI_VP_LABEL, XU_LY_STATUS_LABEL, nhanLoaiXuLy } from './yThuc.ts';
import { tenMonNgan } from './normal.ts';
import type { DiemGocBc } from './baoCaoPh.ts';

/**
 * Một câu đã ghi. `loai`: nx-mt (nhận xét bài Test) · kq-pa (kết quả PA) · case (mô tả Case đang mở, trống = chưa mô tả) · vi-pham · xu-ly · tinh-hinh (Tình hình học tập GV báo TVV
 * / GVCN trả lời TVV). `ngay` ISO; `tuan` thứ Hai tuần thi (nx-mt). Nguồn (web ghép chữ, dịch được): `luot` "MT2" · `diem` band hoặc "18/25" (nx-mt) ·
 * `pa` { kind, moTa } + `tienTrien` (kq-pa) · `xuLy` { kind, ten } (xu-ly, vi-pham đã vào lần xử lý) · `cach` (vi-pham) · `nguoiId` / `nguoi` người ghi.
 * `id`: dòng của bảng gốc (nx-mt: bài thi), để bấm mở đúng Case / vi phạm.
 */
export type ChuDaGhi = {
  id: number; loai: 'nx-mt' | 'kq-pa' | 'case' | 'vi-pham' | 'xu-ly' | 'tinh-hinh'; ngay: string; chu: string;
  tuan?: string | null; luot?: string | null; diem?: string | null; pa?: { kind: string; moTa: string | null } | null; tienTrien?: string | null;
  xuLy?: { kind: string; ten: string | null; /** Ngày xử lý (vi-pham). */ ngay?: string | null } | null; cach?: CachViPham; nguoiId: number | null; nguoi: string | null;
};
/** Vi phạm đi tới đâu (N498 ④): đã xử lý · chờ Head duyệt · Head đã duyệt, chưa thực hiện · chỉ ghi nhận · Không xử lý · nhắc nhở · chưa xử lý. */
export type CachViPham = 'xong' | 'cho' | 'da_duyet' | 'ghi_nhan' | 'khong' | 'nhac' | 'chua';
/** Một em: câu theo mã kỹ năng (`writing1`, `reading`…) + phần Chung (vi phạm · xử lý · tình hình · Case tổng hợp) + bậc Ý thức nay (chỉ khi người đọc được xem). */
export type ChuDaGhiEm = { id: number; bac?: string | null; /** Điểm bài Test của đợt theo kỹ năng (chỉ với `?dot=`). */ diem?: Record<string, DiemGocBc>; kyNang: Record<string, ChuDaGhi[]>; chung: ChuDaGhi[] };
/** `yThuc`: người đọc được xem Ý thức của lớp; false thì không có bậc, vi phạm, xử lý nào trong `em` ("Không có bậc" khác "không được xem"). */
export type DuLieuChuDaGhi = { khoang: { tu: string; den: string }; yThuc: boolean; em: ChuDaGhiEm[] };

/** Chữ "cách xử lý" của một vi phạm ở hàng tham khảo: tên lần xử lý (`bac`: vẽ như chip bậc) hoặc tình trạng; `cho`: còn chờ (chữ vàng). */
export function nhanCachXuLy(x: Pick<ChuDaGhi, 'cach' | 'xuLy'>): { nhan: string; bac: boolean; cho: boolean } {
  switch (x.cach) {
    case 'xong': return { nhan: x.xuLy ? nhanLoaiXuLy(x.xuLy.kind, x.xuLy.ten) : TRANG_THAI_VP_LABEL.da_xu_ly, bac: !!x.xuLy && x.xuLy.kind !== 'other' && !x.xuLy.ten, cho: false };
    case 'cho': return { nhan: TRANG_THAI_VP_LABEL.cho_duyet, bac: false, cho: true };
    case 'da_duyet': return { nhan: XU_LY_STATUS_LABEL.da_duyet, bac: false, cho: true };
    case 'ghi_nhan': return { nhan: TRANG_THAI_VP_LABEL.da_ghi_nhan, bac: false, cho: false };
    case 'khong': return { nhan: t('Không xử lý'), bac: false, cho: false };
    case 'nhac': return { nhan: t('Nhắc nhở'), bac: false, cho: false };
    default: return { nhan: t('Chưa xử lý'), bac: false, cho: true };
  }
}

/** Câu cho MỘT phần (khoá phần Báo cáo PH / môn bàn giao): `chung` → phần Chung; `writing` gồm W1 + W2. Trùng chữ → một dòng (giữ dòng mới nhất); Case chưa mô tả thì mỗi Case một dòng. Mới nhất trước. */
export function chuCuaPhan(em: ChuDaGhiEm | null | undefined, khoa: string): ChuDaGhi[] {
  if (!em) return [];
  const ds = khoa === 'chung' ? em.chung
    : (khoa === 'writing' ? ['writing', 'writing1', 'writing2'] : [khoa]).flatMap((k) => em.kyNang[k] ?? []);
  const da = new Set<string>();
  return [...ds].sort((a, b) => b.ngay.localeCompare(a.ngay)).filter((x) => { const k = x.chu || `#${x.id}`; return !da.has(k) && !!da.add(k); });
}

/** "Chèn cho n em" ở bàn giao (H2, [XM-2]): câu đầu của ô — nhận xét Test gần nhất, không có thì mô tả Case; phần Chung (`chung`): câu mới nhất. Không có → null. */
export function cauBanGiao(em: ChuDaGhiEm | null | undefined, khoa: string): ChuDaGhi | null {
  const ds = chuCuaPhan(em, khoa);
  return khoa === 'chung' ? ds[0] ?? null : ds.find((x) => x.loai === 'nx-mt') ?? ds.find((x) => x.loai === 'case') ?? null;
}

/** Dòng nguồn: phần đậm (lượt / tên PA / loại) + phần phụ (tuần · điểm / Tiến triển / người khác ghi). `toiId`: người đang xem — chính mình ghi thì không ghi tên. */
export function nguonChuDaGhi(x: ChuDaGhi, toiId: number | null, homNay: string, mon?: string | null): { dau: string; phu: string[] } {
  const tuan = tuanLich(x.tuan ?? x.ngay, homNay);
  const ai = x.nguoi && x.nguoiId !== toiId ? t('{ten} ghi', { ten: x.nguoi }) : null;
  const phu = (...a: (string | null | undefined)[]) => [...a, ai].filter((s): s is string => !!s);
  /* kq-pa: tên LOẠI PA (ngắn, như mockup A1 "PA Bổ trợ Reading"), không mô tả PA — dòng nguồn một dòng còn chỗ cho tuần · Tiến triển. */
  switch (x.loai) {
    case 'nx-mt': return { dau: x.luot ?? t('Test'), phu: phu(tuan, x.diem ? [mon ? tenMonNgan(null, mon) : null, x.diem].filter(Boolean).join(' ') : null) };
    case 'kq-pa': return { dau: (x.pa && INTERVENTION_KIND_LABEL[x.pa.kind as InterventionKind]) || t('Kết quả PA'), phu: phu(tuan, x.tienTrien ? outcomeLabelFor(x.tienTrien) : null) };
    case 'case': return { dau: t('Mô tả Case'), phu: phu(tuan) };
    case 'vi-pham': return { dau: t('Vi phạm'), phu: phu(tuan) };
    case 'xu-ly': return { dau: x.xuLy ? nhanLoaiXuLy(x.xuLy.kind, x.xuLy.ten) : t('Xử lý'), phu: phu(tuan) };
    default: return { dau: t('Tình hình học tập'), phu: phu(tuan) };
  }
}

/** Chèn câu vào CUỐI ô (không đè chữ đang có): ô trống → câu; có chữ → thêm một dấu cách (đã có dấu xuống dòng cuối thì giữ). */
export const chenCau = (chu: string, cau: string): string => (!chu.trim() ? cau : /\s$/.test(chu) ? chu + cau : `${chu} ${cau}`);
/** "Hoàn tác chèn": gỡ đúng đoạn đã chèn (lần cuối nó xuất hiện, kèm dấu cách đã thêm); GV đã sửa mất đoạn đó → giữ nguyên ô. */
export function goCau(chu: string, cau: string): string {
  const i = chu.lastIndexOf(cau);
  if (i < 0) return chu;
  const truoc = chu.slice(0, i), sau = chu.slice(i + cau.length);
  return (sau ? truoc + sau.replace(/^ /, '') : truoc.replace(/ $/, ''));
}
