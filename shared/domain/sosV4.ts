/**
 * SOS v4 (PR-SOS, đặc tả 27/09 §3.1d + §5.3 S4-1…S4-7, Q28-1…Q28-5) — LUẬT THUẦN, không đụng database.
 *
 * Mock FT dưới kỳ vọng → Case tự tạo + PA theo quy chế "Chờ xác nhận" (preset=1, planned, confirmed_at NULL — biểu diễn có sẵn).
 * OV-12c (chủ SP 14/10): nguyên nhân Case MT = nhận xét + nhóm của ô (`cases/nguyenNhanO.ts`) → Case đi thẳng "Chờ xác nhận PA"; hạn 5 ngày — Gấp / SOS 3:
 * 3 ngày (tính cả ngày đầu, `soNgayHanXacNhan`): Xác nhận PA (PA chạy từ hôm đó) hoặc Không cần theo dõi (thẻ Chờ duyệt). Case MT chưa có mô tả (ô
 * không nhận xét — nhận xét không bắt buộc, N8): "Chờ mô tả Case". Progress Test lớp thường: MỘT bước "Xác nhận Case" (nhóm + mô tả + PA Bổ trợ), hạn 5 ngày cố định.
 * PA quy chế: GVBM không thay, không kết thúc sớm; tới mốc → "Ghi kết quả cuối". OV-13a (chủ SP 15/10): kỹ năng đạt ở lượt MT sau / Overall đạt → mốc
 * `dat_ky_vong` (Kết quả cuối ngay kỳ này) · "đến lúc thi" chưa có ngày thi → mốc MT cuối của lộ trình · GVCN / QL "Kết thúc PA" sớm, lý do ≥ 10 ký tự.
 * Case tạm (lượt chưa chốt): "Chờ chốt SOS" — không hạn / PA / việc.
 */
import { interventionKindsFor } from './cases.ts';
import { hanTheoNgay, soNgayHanXacNhan, type PlanDecision } from './cases.ts';
import { sosPlanEndDate, theoHanDot35, type AcademicSupportSpan } from './sos.ts';
import { CHU_THEM_PA, hanChuNhat, type DeadlineKind } from './display.ts';
import type { TrangThai } from './trangThai.ts';
import { ngay, tuanLich } from './hienThiNgay.ts';
import { mocChuBoTro } from './lopThuong.ts';
import { t } from '../i18n/index.ts';
import { CHU_TOI_THIEU } from './khac.ts';
import { kemKy, type PaKy } from './week.ts';
import { CHU_CASE_MO } from './trangThai.ts';

type MucHan = { sosLevel?: number | null; urgency?: string | null; thuong?: boolean };
/** Hạn theo số ngày (tính cả ngày đầu): 5 ngày ('2026-09-14' → '2026-09-18'); MT Gấp / SOS 3: 3 ngày (→ '2026-09-16'); Progress luôn 5. Còn dùng cho hạn Nhận Case. */
export const hanNhanCase = (ngay: string, muc: MucHan = {}) => hanTheoNgay(ngay, soNgayHanXacNhan({ ...muc, moc: ngay }));
/** Hạn Mô tả Case / Xác nhận PA (MT) / Xác nhận Case (Progress). N480 ①: Chủ nhật của tuần mở tuyến, tối thiểu 4 ngày, mọi mức; việc sinh trước mốc giữ cách cũ. */
export const hanXacNhan = (ngay: string, muc: MucHan = {}) => (theoHanDot35(ngay) ? hanChuNhat(ngay, 4) : hanNhanCase(ngay, muc));

export const GOI_Y_MO_TA_PA = t('Tập trung phần nào, kiến thức nào');   // Đợt 8 · N321                       // Q28-1; N273 c6: PA về chủ Case, bỏ "ai sẽ thực hiện"

/** Mốc quy chế tính từ NGÀY XÁC NHẬN PA (§3.1d, K3-46): dùng lại `sosPlanEndDate` với createdOn = ngày xác nhận. */
export function mocQuyChe(span: AcademicSupportSpan, ctx: { ngayXacNhan: string; nextMtSunday?: string | null; examDate?: string | null }): string | null {
  return sosPlanEndDate(span, { createdOn: ctx.ngayXacNhan, nextMtSunday: ctx.nextMtSunday, examDate: ctx.examDate });
}

/** OV-13a (A): loại mốc của PA quy chế khi kỹ năng đã đạt kỳ vọng (lượt MT sau / Overall đạt) — `followup_due` = ngày đạt, lần ghi tới là Kết quả cuối. */
export const MOC_DAT_KY_VONG = 'dat_ky_vong';
/** OV-13a (C): lý do "Kết thúc PA" quy chế sớm (GVCN / QL) — tối thiểu ký tự. */
export const LY_DO_KET_THUC_PA_TOI_THIEU = CHU_TOI_THIEU;   // N50 (6)

/**
 * CHỮ MỐC của PA quy chế: `đến MT2 · W2 OCT` · `1 tháng · đến W3 OCT` · `đến lúc thi · chưa có ngày thi`. PA chưa xác nhận: chỉ phần đầu
 * (mốc tính lúc xác nhận). `mtKe` = số MT kế tiếp của lượt đã sinh PA.
 */
export function mocChuPa(x: {
  span: string | null; followupDue: string | null; mtKe: number | null; daXacNhan: boolean;
  /** OV-13a (B): MT cuối của lộ trình — "đến lúc thi" chưa có ngày thi lấy mốc này (`đến MT6 · W4 NOV`). */
  mtCuoi?: { so: number; chuNhat: string } | null;
  /** Đợt 61: Thứ Hai tuần thi của MT kế. Xếp bù dời `followupDue` mà MT không dời → chữ "đến MTn" nói tuần của MT. */ tuanMtKe?: string | null;
}, homNay: string): string {
  if (x.span === MOC_DAT_KY_VONG) return x.followupDue ? t('đã đạt kỳ vọng · {tuan}', { tuan: tuanLich(x.followupDue, homNay) }) : t('đã đạt kỳ vọng');   // OV-13a (A)
  if (x.span === 'mini_test') return x.daXacNhan && x.followupDue ? t('đến Mini Test · {ngay}', { ngay: ngay(x.followupDue, homNay) }) : t('đến Mini Test');   // PR-LT2b
  /* PR-LT2a: PA bổ trợ. PR-S5F-b: mốc Cuối khoá có từ lúc tạo PA (`taoPaBoTro`) — PA chưa chạy (BE chờ kế hoạch) cũng nói mã tuần. */
  if (x.span === 'den_cuoi_khoa') return x.daXacNhan || x.followupDue ? mocChuBoTro(x.followupDue, homNay) : t('đến Cuối khoá');
  const dau = x.span === 'one_month' ? t('1 tháng') : x.span === 'until_next_mt' ? (x.mtKe ? t('đến MT{mtKe}', { mtKe: x.mtKe }) : t('đến MT kế tiếp'))
    : x.span === 'until_exam' ? t('đến lúc thi') : '';
  if (!dau || !x.daXacNhan) return dau;
  if (x.span === 'until_exam' && x.followupDue && x.mtCuoi && x.followupDue === x.mtCuoi.chuNhat) {
    return `${t('đến MT{mtKe}', { mtKe: x.mtCuoi.so })} · ${tuanLich(x.followupDue, homNay)}`;   // OV-13a (B): chưa có ngày thi → MT cuối
  }
  if (x.followupDue) return `${dau} · ${x.span === 'until_next_mt' ? tuanLich(x.tuanMtKe ?? x.followupDue, homNay) : t('đến {x}', { x: x.span === 'until_exam' ? ngay(x.followupDue, homNay) : tuanLich(x.followupDue, homNay) })}`;   // UXF-b (Q8): ngày chỉ cho ngày thi
  return `${dau} · ${x.span === 'until_exam' ? t('chưa có ngày thi') : t('chưa có lịch')}`;
}

/**
 * Lần ghi này là lần CUỐI của PA bắt buộc (T22, K5-25, M-17): kỳ đang ghi chạm/qua mốc, hoặc ghi sau mốc. OV-12a: bổ trợ miễn phí (`mienPhi`, mốc Mini Test)
 * chỉ là lần cuối khi ghi từ ngày Mini Test — hạn kỳ hai tuần thường sau ngày Mini Test, lần ghi trước đó vẫn là Kết quả thường ("ghi bất cứ lúc nào").
 */
export function laLanGhiCuoi(pa: { preset: boolean; followupDue: string | null; actionDue: string | null; mienPhi?: boolean;
  /** N331: PA "Được thay", còn nợ Kết quả cuối — lần ghi kế luôn là lần cuối. */
  duocThay?: boolean;
  /** N131 (PTA 02/12): Bổ trợ miễn phí có tổng buổi → lần CUỐI = đã dạy + buổi kỳ này ≥ tổng (KHÔNG theo ngày mốc). Nơi ghi kết quả truyền; nơi chỉ hỏi
   *  "việc tới lượt chưa" (Công việc, lưới) không truyền → theo ngày như cũ. Chưa đủ buổi mà muốn khép: "Kết thúc PA" (PR-2). */
  buoi?: { daDay: number; kyNay: number; tong: number | null } }, ngayGhi: string): boolean {
  if (pa.duocThay) return true;
  if (!pa.preset || !pa.followupDue) return false;
  if (pa.mienPhi && pa.buoi?.tong) return pa.buoi.daDay + pa.buoi.kyNay >= pa.buoi.tong;
  if (pa.mienPhi) return ngayGhi >= pa.followupDue;
  return (pa.actionDue !== null && pa.followupDue < pa.actionDue) || ngayGhi > pa.followupDue;
}

/** Quyết định được phép (T63, K3-12). Lần cuối: [] — form thành "Ghi kết quả cuối", không có khối Quyết định. */
export function quyetDinhChoPa(pa: { preset: boolean; mienPhi?: boolean }, lanCuoi: boolean): PlanDecision[] {
  if (lanCuoi) return [];
  /* Đợt 39b (N494): "Thay PA" của PA quy chế là đề xuất PA khác (Head duyệt), không phải `replace` · Bổ trợ miễn phí kết thúc ở thẻ PA (còn Mini Test). */
  return (['keep', 'replace', 'ask_manager', 'xin_ket_thuc'] as const).filter((x) => !(x === 'replace' && pa.preset) && !(x === 'xin_ket_thuc' && pa.mienPhi));
}

/**
 * Đợt 39b (N494, khung v75): form kết quả hiện hai nút Tiếp tục · Điều chỉnh; Thay PA, Xin hỗ trợ Head, Kết thúc PA mở BÊN TRONG Điều chỉnh.
 */
export function nhomQuyetDinh(ds: readonly PlanDecision[]): { tren: PlanDecision[]; dieuChinh: PlanDecision[] } {
  const dieuChinh = ds.filter((x) => x !== 'keep');
  const tren = (['keep', 'adjust'] as const).filter((x) => (x === 'adjust' ? dieuChinh.length > 0 : ds.includes(x)));
  return { tren, dieuChinh };
}

/** Số MT trên tên Case SOS: lượt mới nhất Case được MỞ / LẶP (mốc `opened` · `repeat`) — KHÔNG tính lượt đạt / đóng sau đó; không có mốc thì lượt gốc.
 *  Một hàm cho thẻ Case, Ngăn Case và bảng Case lớp (trước lệch: Case 40 "[MT1]" chỗ này "[MT2]" chỗ kia). */
export function mtTenCase(lanMoLap: readonly number[], goc: number | null | undefined): number | null {
  return lanMoLap.length ? Math.max(...lanMoLap) : goc ?? null;
}

/** Tên Case SOS ở chỗ chỉ có chữ (thông báo, hành trình, Việc): `[MT1] Reading không đạt [SOS 3]` (T21). */
export function tenCaseSos(x: { mt: number | null; giua: string; sos: number | null; kck?: boolean | number | null }): string {
  /* OV-9: Case nhẹ của em KCK — không mức SOS, đuôi [KCK]. */
  return [x.mt ? `[MT${x.mt}]` : '', x.giua, x.kck ? '[KCK]' : x.sos ? `[SOS ${x.sos}]` : ''].filter(Boolean).join(' ');
}

/** `cho-nguyen-nhan` = Progress chờ "Xác nhận Case"; `cho-nhan-xet` = Case MT chưa có mô tả (ô không nhận xét — N8, MO-TA-CASE). */
export type TrangThaiCaseV4 = 'tam' | 'cho-nguyen-nhan' | 'cho-nhan-xet' | 'cho-duyet-khong-theo-doi' | 'cho-xac-nhan-pa' | 'cho-duyet-doi-pa' | 'dang-lam' | 'xong' | 'huy-khong-theo-doi' | 'he-thong-dong' | 'rut-sua-diem';

export type ChonSos = 'cho' | 'xin_bo' | 'bo';

export type CaseV4Input = {
  status: 'open' | 'in_progress' | 'done'; fromSos: boolean; hasCause: boolean; dismissed: boolean; systemClosed: boolean;
  choDuyetKhongTheoDoi: boolean; coPaChoXacNhan: boolean; hanXacNhan: string | null;
  /** Chữ lý do hệ thống đóng có sẵn (vd "Lượt Test đã huỷ") — chỉ dùng khi `systemClosed`. */
  lyDoHeThong?: string | null;
  /** PR-S5F-b: Case rút khỏi danh sách vì điểm nguồn được sửa/huỷ (`retireCaseForCorrectedScore`) — không phải "Xong". */
  rutSuaDiem?: boolean;
  /** OV-12c: Case SOS Mock Test — nguyên nhân lấy từ nhận xét của ô; thiếu = "Chờ mô tả Case", không phải "Xác nhận Case". */
  laMt?: boolean;
  /** OV-13b: PA quy chế chưa xác nhận đã gửi "Đề xuất PA khác" — chờ Quản lý duyệt (PA gốc chưa chạy). */
  choDoiPa?: boolean;
  /** OV-13a (Q2): Case tạm của lượt Mock FT chưa chốt — "Chờ chốt SOS", không hạn / việc. */
  tam?: boolean;
  /** Đợt 41b: kỹ năng chờ GVCN chọn (`sos_cases.chon_sos`). Case thật đang mở mà `'cho'` giữ nhãn cũ. */
  chonSos?: ChonSos | null;
  /** N355 ③: Case có PA bổ trợ sau Final đang chạy — chưa xác nhận cũng đọc theo PA đó (trạng thái, hạn), không "Chờ xác nhận Case" với hạn cũ; bước Xác nhận Case vẫn còn (`sos.awaitingCause`). */
  boTroFinal?: boolean;
  /** N331: PA quy chế chờ mà Case còn PA khác loại đang chạy (cùng loại: "Xác nhận PA", N520, `phaiChonPa`) — bước là "Chọn PA" (khoá trạng thái vẫn `cho-xac-nhan-pa`). */
  coPaChay?: boolean;
};
const theoBoTroFinal = (c: CaseV4Input) => !!c.boTroFinal && c.fromSos && !c.hasCause;

/** MỘT nhãn trạng thái cho một Case (§7.3) — xét từ trên xuống. */
export function trangThaiCaseV4(c: CaseV4Input, homNay: string): { k: TrangThaiCaseV4; t: TrangThai; chu: string; han: string | null } {
  if (c.systemClosed) return { k: 'he-thong-dong', t: 'da-huy', chu: c.lyDoHeThong ? t('Hệ thống đóng · {lyDoHeThong}', { lyDoHeThong: c.lyDoHeThong }) : t('Hệ thống đóng'), han: null };
  if (c.rutSuaDiem) return { k: 'rut-sua-diem', t: 'da-huy', chu: t('Đã rút (sửa điểm)'), han: null };
  if (c.status === 'done' && c.chonSos === 'bo') return { k: 'huy-khong-theo-doi', t: 'da-huy', chu: t('Đã bỏ'), han: null };
  if (c.dismissed) return { k: 'huy-khong-theo-doi', t: 'da-huy', chu: t('Đã huỷ · không cần theo dõi'), han: null };
  if (c.status === 'done') return { k: 'xong', t: 'xong', chu: t('Xong'), han: null };
  if (c.tam) return { k: 'tam', t: 'dang-lam', chu: c.chonSos === 'cho' ? t('Chờ GVCN chọn') : c.chonSos === 'xin_bo' ? t('Chờ Head duyệt bỏ') : t('Chờ chốt SOS'), han: null };
  if (c.choDuyetKhongTheoDoi) return { k: 'cho-duyet-khong-theo-doi', t: 'cho-duyet', chu: t('Chờ Head duyệt · không theo dõi'), han: null };
  if (theoBoTroFinal(c)) return { k: 'dang-lam', t: 'dang-lam', chu: CHU_CASE_MO, han: null };
  const tt: TrangThai = c.hanXacNhan && c.hanXacNhan < homNay ? 'qua-han' : 'can-lam';
  if (c.fromSos && !c.hasCause) return c.laMt ? { k: 'cho-nhan-xet', t: tt, chu: t('Chờ mô tả Case'), han: c.hanXacNhan }
    : { k: 'cho-nguyen-nhan', t: tt, chu: t('Chờ xác nhận Case'), han: c.hanXacNhan };
  if (c.fromSos && c.coPaChoXacNhan) return { k: 'cho-xac-nhan-pa', t: tt, chu: c.coPaChay ? t('Chờ chọn PA') : t('Chờ xác nhận PA'), han: c.hanXacNhan };
  if (c.fromSos && c.choDoiPa) return { k: 'cho-duyet-doi-pa', t: 'cho-duyet', chu: t('Chờ duyệt đổi PA'), han: null };
  return { k: 'dang-lam', t: 'dang-lam', chu: CHU_CASE_MO, han: null };
}

/**
 * ĐỀ XUẤT PA KHÁC (OV-13b, mockup OV-13 §8–§9): PA mặc định (quy chế · Bổ trợ) đổi sang loại khác qua Quản lý duyệt. Loại đổi được = PA hỗ trợ
 * thường (trừ loại của PA gốc); lý do ≥ `DOI_PA_TOI_THIEU` ký tự.
 */
/** CAU-HINH-CASE-SOS: loại đổi được = PA "GV tự làm" chưa ẩn của cấu hình. */
export const loaiPaDoi = (): readonly string[] => interventionKindsFor().selfServe;
export const DOI_PA_TOI_THIEU = CHU_TOI_THIEU;   // N50 (6)
export const laPaMacDinh = (pa: { preset?: boolean | number | null; kind: string }) => pa.preset === true || pa.preset === 1 || pa.kind === 'bo_tro';

/** OV-13b: GHI NHANH trên dòng (Tiến triển + Nhận xét, Quyết định mặc định Giữ nguyên) — cùng thân `POST /interventions/:id/result` với panel. */
export const ketQuaNhanh = (outcome: string, note: string) => ({ decision: 'keep' as const, outcome, note: note.trim() });

/** J9: bỏ phần mốc máy gán ở đuôi tên PA (`Tutor · đến lúc thi` → `Tutor`); tên người dạy tự viết giữ nguyên. PA quy chế máy đặt tên "Kèm 1-1 · đến …" (26/12 tới 02/01) là Tutor (N634). */
export const tenPaGon = (ten: string) => ten.replace(/^Kèm 1-1(?= · đến (lúc thi|MT\d+)$)/, 'Tutor').replace(/ · (đến lúc thi|đến MT\d+|1 tháng)$/, '');

/** Một PA như `viecTiepCuaCase` cần. Chỉ truyền PA CHƯA huỷ. */
export type PaViecTiep = {
  id: number; ten: string; batBuoc: boolean; choXacNhan: boolean; xong: boolean;
  actionDue: string | null; followupDue: string | null; choDuyet?: boolean;
  /** OV-12a: PA bổ trợ miễn phí — lần cuối theo ngày Mini Test (`laLanGhiCuoi`). */
  mienPhi?: boolean;
  /** N331: "Được thay", còn nợ Kết quả cuối. */
  duocThay?: boolean;
  /** PR-S5F-a: PA bổ trợ Giữa khoá của lớp CŨ (Case đã đi theo em sang lớp mới) — người dạy cũ ghi tiếp; việc tiếp ưu tiên PA ở lớp mới. */
  lopCu?: boolean;
  /** N469: kỳ của PA (`paKyCua`) — đi theo việc tiếp để mọi chip hạn ra cùng chữ kỳ. */
  ky?: PaKy;
};
export type ViecTiepCase = { chu: string; loaiHan: DeadlineKind | null; han: string | null; paId?: number; ky?: PaKy; /** LG-13: lần ghi cuối (Kết quả cuối). */ cuoi?: true };

/**
 * VIỆC TIẾP của một Case (K3-07, thay `nextStepOf` và B1) — một việc. Không còn "Xác minh SOS", "Xác nhận PA gợi ý",
 * "Chờ QL trả lời". `hanLapPa`: hạn Thêm PA của Case tay (nếu biết). `hetPa` (Đợt 62b, `HET_PA_SQL`): mọi PA đã xong mà Case còn phải có PA → "Thêm PA".
 */
export function viecTiepCuaCase(c: CaseV4Input, pas: PaViecTiep[], homNay: string, hanLapPa: string | null = null, hetPa = false): ViecTiepCase | null {
  const s = trangThaiCaseV4(c, homNay);
  if (s.k === 'xong' || s.k === 'huy-khong-theo-doi' || s.k === 'he-thong-dong' || s.k === 'rut-sua-diem' || s.k === 'tam') return null;
  if (s.k === 'cho-nguyen-nhan') return { chu: t('Xác nhận Case'), loaiHan: 'xac-minh-sos', han: c.hanXacNhan };
  if (s.k === 'cho-nhan-xet') return { chu: t('Mô tả Case'), loaiHan: 'xac-minh-sos', han: c.hanXacNhan };
  if (s.k === 'cho-duyet-khong-theo-doi') return { chu: t('Chờ Head duyệt · không theo dõi'), loaiHan: null, han: null };
  /* OV-13b: PA gốc chưa chạy chờ QL duyệt đổi PA — việc của QL, không hạn (PA gốc không phải "đang chạy"). */
  if (s.k === 'cho-duyet-doi-pa') return { chu: t('Chờ duyệt đổi PA'), loaiHan: null, han: null };
  const choXn = theoBoTroFinal(c) ? undefined : pas.find((p) => p.choXacNhan && !p.xong);
  if (choXn) return { chu: c.coPaChay ? t('Chọn PA {tenPaGon}', { tenPaGon: tenPaGon(choXn.ten) }) : t('Xác nhận PA {tenPaGon}', { tenPaGon: tenPaGon(choXn.ten) }), loaiHan: 'xac-minh-sos', han: c.hanXacNhan, paId: choXn.id };
  const chayTatCa = pas.filter((p) => !p.xong && !p.choXacNhan && !p.choDuyet);
  /* PR-S5F-a: có PA ở lớp mới (bổ trợ miễn phí) thì việc tiếp là của PA đó; PA lớp cũ chỉ thành việc tiếp khi không còn PA nào khác, ghi rõ "(lớp cũ)". */
  const chay = chayTatCa.some((p) => !p.lopCu) ? chayTatCa.filter((p) => !p.lopCu) : chayTatCa;
  const cu = (p: PaViecTiep) => (p.lopCu ? t(' (lớp cũ)') : '');
  const cuoi = chay.find((p) => laLanGhiCuoi({ preset: p.batBuoc, followupDue: p.followupDue, actionDue: p.actionDue, mienPhi: p.mienPhi, duocThay: p.duocThay }, homNay));
  if (cuoi) return { chu: t('Kết quả cuối {tenPaGon}{cu}', { tenPaGon: tenPaGon(cuoi.ten), cu: cu(cuoi) }), loaiHan: 'cap-nhat-pa', han: cuoi.actionDue, paId: cuoi.id, ...kemKy(cuoi.ky), cuoi: true };
  const ganNhat = [...chay].sort((a, b) => (a.actionDue ?? '9999').localeCompare(b.actionDue ?? '9999'))[0];
  if (ganNhat) return { chu: t('Kết quả PA {tenPaGon}{cu}', { tenPaGon: tenPaGon(ganNhat.ten), cu: cu(ganNhat) }), loaiHan: 'cap-nhat-pa', han: ganNhat.actionDue, paId: ganNhat.id, ...kemKy(ganNhat.ky) };
  if (!pas.length || (hetPa && pas.every((p) => p.xong))) return { chu: CHU_THEM_PA, loaiHan: 'lap-pa', han: hanLapPa };
  if (pas.every((p) => p.xong)) return { chu: t('Chốt Case'), loaiHan: null, han: null };
  return null;   // chỉ còn PA chờ Quản lý duyệt — việc của Quản lý
}

/** LG-13 (H8, overhaul V6 đợt 4): bốn bước của panel "Case theo bước" — thứ tự dải bước. */
export const BUOC_CASE = ['cho-mo-ta', 'cho-chon-pa', 'dang-chay', 'cho-ket-qua-cuoi'] as const;
export type BuocCase = (typeof BUOC_CASE)[number];
export const NHAN_BUOC_CASE: Record<BuocCase, string> = {
  'cho-mo-ta': t('Chờ mô tả'), 'cho-chon-pa': t('Chờ chọn PA'), 'dang-chay': t('Đang chạy'), 'cho-ket-qua-cuoi': t('Chờ kết quả cuối'),
};
/** Bước của một dòng panel: `buoc` máy chủ; dòng cũ chỉ có `nhom` (Case chưa chốt PA) thì suy từ nhóm. Không rõ → Chờ chọn PA (việc của QL). */
export function buocCuaDong(r: { buoc?: BuocCase | null; nhom?: string | null }): BuocCase {
  return r.buoc ?? (r.nhom === 'choNhanXet' ? 'cho-mo-ta' : r.nhom === 'paXong' ? 'cho-ket-qua-cuoi' : 'cho-chon-pa');
}
/**
 * Bước của một Case từ trạng thái v4 + việc tiếp ĐÃ TÍNH (`viecTiepCuaCase`) — không đọc thêm. Case xong / huỷ / tạm / chờ duyệt không theo dõi → null.
 * Chờ mô tả = Xác nhận / Mô tả Case · Chờ chọn PA = chưa PA, PA chờ xác nhận, chờ duyệt (đổi) PA · Chờ kết quả cuối = lần ghi cuối hoặc mọi PA xong (Chốt Case).
 */
export function buocCase(k: TrangThaiCaseV4, v: ViecTiepCase | null): BuocCase | null {
  if (k === 'cho-nguyen-nhan' || k === 'cho-nhan-xet') return 'cho-mo-ta';
  if (k === 'cho-xac-nhan-pa' || k === 'cho-duyet-doi-pa') return 'cho-chon-pa';
  if (k !== 'dang-lam') return null;
  if (!v || v.loaiHan === 'lap-pa' || v.loaiHan === 'xac-minh-sos') return 'cho-chon-pa';   // null ở đây = chỉ còn PA chờ QL duyệt
  if (v.loaiHan === 'cap-nhat-pa') return v.cuoi ? 'cho-ket-qua-cuoi' : 'dang-chay';
  return 'cho-ket-qua-cuoi';   // Chốt Case: mọi PA đã xong
}

/**
 * LÝ DO CẠNH NÚT HOÀN THÀNH (K3 §4a, K3-09). Chỉ truyền PA chưa huỷ. RKC-2a (chủ SP 07/11 "không chặn cứng"): KHÔNG chặn, nút luôn hiện —
 * máy chủ (`closeCaseOutcome`) hỏi một câu rồi kết thúc sớm các PA còn mở, kể cả PA quy chế. `an` (tên cũ) = còn PA quy chế chưa khép → lý do là `dong`
 * (web ghi "chờ PA … · mốc"); không thì `ly_do`.
 */
export function chanHoanThanh(pas: { batBuoc: boolean; xong: boolean; choDuyet: boolean; followupDue: string | null; mocChu: string }[]): { an: boolean; dong: string | null; ly_do: string[] } {
  const batBuoc = pas.find((p) => p.batBuoc && !p.xong);
  const ly_do: string[] = [];
  if (!pas.length) ly_do.push(t('Case chưa có phương án nào — chưa làm gì cho HV thì chưa có gì để kết luận.'));
  const choDuyet = pas.filter((p) => p.choDuyet).length;
  if (choDuyet) ly_do.push(t('{choDuyet} phương án đang chờ Head duyệt.', { choDuyet }));
  const chay = pas.filter((p) => !p.xong && !p.choDuyet).length;
  if (chay) ly_do.push(t('{chay} phương án chưa cập nhật kết quả cuối cùng.', { chay }));
  return { an: !!batBuoc, dong: batBuoc ? t('Hoàn thành được sau khi PA theo quy chế kết thúc ({mocChu})', { mocChu: batBuoc.mocChu }) : null, ly_do };
}
