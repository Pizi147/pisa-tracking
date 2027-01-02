/**
 * CHUÔNG (PR-TB3 B2 — N209 4.2 · N211, mockup `thiet-ke/2026-12-12-nhac-viec/`; thay CHUÔNG V2 11/11): hộp chuông = MỌI tin liên quan tới mình (tin việc cũng là tin),
 * một danh sách, chưa đọc trước — `truongTin` tách tin thành nhãn loại · ai · việc · HV · lớp · hạn. Số trên chuông + "(n)" trên tab = số tin chưa đọc (`tinMoi.n`).
 * Việc gấp nằm ở Nhắc việc (`chiaNhacViec`). `gomViecChuong` / `gomViecTheoTab` còn là phép đối chiếu "một số mọi nơi" của badge / Công việc.
 */
import { dich, t } from '../i18n/index.ts';
import { demDongViec, donViDem, dongNhinThay, laDuyetHanVh, laGanHan, laKhan, tabCuaViec, nhanTabCv, TAB_CV, type DongDem } from './tongQuan.ts';
import { gopDeHien, laChaSos, laViecChamCheo, type ViecGopDuoc } from './gopViec.ts';
import { ngayTheoGioVN } from './display.ts';
import { mondayOfDate } from './week.ts';
import { addDaysIso } from './sos.ts';
import { bacDu, bacNgan } from './yThuc.ts';
import { daQuaHan, soHanGio } from './hienThiNgay.ts';
import type { LoaiBaoPh } from './baoPhTvv.ts';
import { chuTenViec, tenViecDu, type ViecCoTen } from './tenViecDu.ts';

/** Tên loại việc — CÙNG chữ `GROUP_META.label` của máy chủ (`mywork.ts`; phép kiểm CHUONG-V2-1 so hai bảng). */
export const NHAN_LOAI_VIEC: Record<string, string> = {
  cause: t('Xác nhận Case'), ghi_nhan_xet: t('Mô tả Case'), xac_nhan_pa: t('Xác nhận PA'), xem_nx_s: t('Xác nhận Case Speaking'), nhan_case: t('Nhận Case'),
  phoi_hop: t('Trao đổi với PH về kết quả Test'), phoi_hop_sos: t('Phối hợp SOS'), phoi_hop_tvv: t('Trao đổi với PH · Meeting CX/GĐCN với HV'), khai_bac: t('Xác nhận cấp bậc vi phạm HV cũ'), ky_vong_dau_ra: t('Xét kỳ vọng sau lên FT'),
  thi_that: t('Cập nhật kết quả thi thật'), buoc_tiep: t('Chọn bước tiếp'), bo_sung_ho_so: t('Bổ sung hồ sơ thiếu'), mini_test: t('Ghi Mini Test'),
  score: t('Nhập điểm'), no_plan: t('Thiếu PA học thuật'), ghi_ket_qua_pa: t('Kết quả PA'), no_owner: t('Chưa có người phụ trách'),
  chot_len_ft: t('Chốt lộ trình'), missing_data: t('Thiếu dữ liệu đánh giá'), yt_xu_ly: t('Xử lý vi phạm'),
  bao_ph_yt: t('Trao đổi với PH'), yt_hoi_tinh_hinh: t('Tình hình học tập'), yt_tra_lai: t('Sửa vi phạm'), yt_thuc_hien: t('Thực hiện xử lý'), ban_giao: t('Bàn giao'),
  bao_cao_ph: t('Viết Báo cáo PH'), bc_ph_dot: t('Theo dõi Báo cáo PH'), mgmt: t('Việc được giao'),
  meeting_xep_lich: t('Xếp lịch meeting'), meeting_ket_qua: t('Kết quả meeting'),   // GV-1 (N58)
  nhan_tin: t('Nhận thông tin'),   // LPB-0 (N73)
};

export type DongViecChuong = DongDem & { group: string; mine: boolean; cn?: number | null; due?: string | null; choGvSua?: boolean };
export type LoaiViecChuong = { loai: string; ten: string; n: number; quaHan: number; ganHan: number; cn: Map<number, number>; keys: string[] };

/**
 * Gom việc của tôi theo loại. Cùng tập + cùng đơn vị với `demSo` (máy chủ): dòng của tôi (hoặc dòng gộp có con của tôi) → dòng nhìn thấy
 * (`dongNhinThay`) → bỏ chấm chéo. Tổng `n` các loại = `demDongViec(...).n`; tổng quá hạn + gần hạn (`laGanHan`, N148) = `canLamNgay` (badge, số chuông).
 * Xếp: loại có quá hạn → có gần hạn → nhiều việc.
 */
export function gomViecChuong<T extends DongViecChuong>(dong: readonly T[], homNay = '', cuaToi: (d: T) => boolean = (d) => d.mine): LoaiViecChuong[] {
  const ra = new Map<string, LoaiViecChuong>();
  for (const x of donViDem(dongCuaToi(dong, cuaToi)) as T[]) {   // CV-M1: cùng đơn vị đếm badge (`demDongViec`)
    if (laViecChamCheo(x)) continue;
    const g: LoaiViecChuong = ra.get(x.group) ?? { loai: x.group, ten: NHAN_LOAI_VIEC[x.group] ?? x.group, n: 0, quaHan: 0, ganHan: 0, cn: new Map(), keys: [] };
    g.n++;
    if (x.urgency === 'overdue') g.quaHan++;
    else if (laGanHan(x, homNay)) g.ganHan++;
    if (x.cn != null) g.cn.set(x.cn, (g.cn.get(x.cn) ?? 0) + 1);
    g.keys.push(x.key);
    ra.set(x.group, g);
  }
  return xepLoaiViec([...ra.values()]);
}

/**
 * GD-19 (mockup ⑪ K1, lời 47 ý 4): việc của tôi gom theo TAB Công việc — cùng tên, thứ tự, đếm với hàng tab (`tabCuaViec`, `TAB_CV` — CV-M1: mọi vai cùng năm nhóm).
 * Cùng tập với `gomViecChuong` (tổng n = số chuông); tab rỗng không có; không có thanh Chấm Speaking. `gap`: TỪNG việc (dòng gộp trải `con`), xếp quá hạn → hôm nay → hạn sớm.
 */
export type TabViecChuong<T> = { tab: string; ten: string; n: number; quaHan: number; ganHan: number; gap: T[] };
export function gomViecTheoTab<T extends DongViecChuong>(dong: readonly T[], homNay = '',
  cuaToi: (d: T) => boolean = (d) => d.mine): TabViecChuong<T>[] {
  const ra = new Map<string, TabViecChuong<T>>();
  for (const x of dongNhinThay(dongCuaToi(dong, cuaToi)) as T[]) {
    if (laViecChamCheo(x)) continue;
    const k = tabCuaViec(x);
    const g = ra.get(k) ?? { tab: k, ten: nhanTabCv(k), n: 0, quaHan: 0, ganHan: 0, gap: [] };
    /* CV-M1 (PTA 02/12): số = đơn vị đếm (`donViDem`, cùng badge) — dòng gộp mới không đổi số. */
    for (const u of donViDem([x])) { g.n++; if (u.urgency === 'overdue') g.quaHan++; else if (laGanHan(u, homNay)) g.ganHan++; }
    /* Phần mở hiện TỪNG việc (mockup ⑪ K1b: "Lớp · việc" + em): dòng gộp theo lớp trải `con` ra. */
    const con = (x as { con?: readonly T[] | null }).con;
    g.gap.push(...(laChaSos(x) ? donViDem([x]) : con?.length ? con : [x]));
    ra.set(k, g);
  }
  const w = (u: string) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
  for (const g of ra.values()) g.gap.sort((a, b) => w(a.urgency) - w(b.urgency) || (a.due ?? '9999').localeCompare(b.due ?? '9999'));
  const thuTu: readonly string[] = TAB_CV;
  return [...ra.values()].sort((a, b) => thuTu.indexOf(a.tab) - thuTu.indexOf(b.tab));
}

/**
 * GD-9 ([XM-9a]): DÒNG CỦA TÔI — dòng của tôi hoặc dòng gộp có con của tôi. MỘT hàm cho chuông (`gomViecChuong`) và đầu trang Công việc của GV / TVV
 * (trang đó còn liệt kê việc LÀM THAY — `mine: false` — nhưng không đếm vào "n việc", cùng số chuông · Tổng quan "Việc của tôi" · `summary.viec`).
 */
export const dongCuaToi = <T extends { mine: boolean; con?: readonly unknown[] | null }>(dong: readonly T[], cuaToi: (d: T) => boolean = (d) => d.mine): T[] =>
  dong.flatMap((d) => {
    const con = ((d.con ?? []) as readonly T[]).filter(cuaToi);
    return cuaToi(d) ? [d] : !con.length ? [] : laChaSos(d as { key?: unknown }) ? con : [d];   // N583: dòng SOS của người khác — chỉ việc con của tôi là của tôi
  });

/** Thứ tự dòng loại: có quá hạn → có gần hạn → nhiều việc (dòng thêm từ Chờ duyệt / thông báo xếp chung một luật). */
export const xepLoaiViec = <L extends Pick<LoaiViecChuong, 'quaHan' | 'ganHan' | 'n'>>(ds: L[]): L[] =>
  ds.sort((a, b) => Number(b.quaHan > 0) - Number(a.quaHan > 0) || Number(b.ganHan > 0) - Number(a.ganHan > 0) || b.n - a.n);

/** "● n mới" (chủ SP 11/11, XM-2): việc chưa có ở lần mở chuông trước. `daThay` null = chưa từng mở (máy mới) → không báo mới. */
export const soViecMoi = (keys: readonly string[], daThay: ReadonlySet<string> | null) => (daThay ? keys.filter((k) => !daThay.has(k)).length : 0);

/**
 * NHẮC VIỆC (N327 thay nghĩa tab N209 4.1 — mockup `thiet-ke/v51/nhac-viec-han.html`): dòng việc của tôi (DÒNG NHÌN THẤY như trang Công việc, bỏ bài chấm chéo — cùng
 * tập đếm của badge) chia ba mục: Hôm nay (chưa qua giờ) · Muộn (quá hạn, kể cả qua giờ) · Sắp tới (từ mai tới ngày thứ 7 tính cả hôm nay; Khẩn / bị trả lại hạn xa hơn
 * hoặc không hạn cũng ở đây). Tab Quan trọng = cả ba mục. `n` = số trên nút = Hôm nay + Muộn, đếm như Công việc (`demNhacViec`). Nguồn: bản `/my-work` App đã tải (0 request thêm).
 */
export type DongNhacViec = Omit<DongDem, 'con'> & { mine: boolean; due?: string | null; gio?: string | null; khan?: boolean; group: string; loaiBaoPh?: string | null; nguoiTra?: string | null; con?: readonly DongNhacViec[] | null };
export const laBiTraLai = (d: { group: string; nguoiTra?: string | null; con?: readonly { group: string; nguoiTra?: string | null }[] | null }): boolean =>
  d.group === 'yt_tra_lai' || !!d.nguoiTra || !!d.con?.some((c) => c.group === 'yt_tra_lai' || !!c.nguoiTra);
export type MucNhacViec = 'nay' | 'muon' | 'toi';
export const MUC_NHAC_VIEC: readonly MucNhacViec[] = ['nay', 'muon', 'toi'];
/** Hạn sớm trước (tính cả giờ), cùng hạn → Khẩn trước (web xếp lại sau khi chen dòng "✓ Xong"). */
export const xepNhacViec = <T extends DongNhacViec>(ds: T[]): T[] => ds.sort((a, b) => soHanGio(a.due, a.gio, b.due, b.gio) || Number(laKhan(b)) - Number(laKhan(a)));
/** Đợt 25 c8: số của một mục — cùng đơn vị với `demDongViec` (dòng gộp nhiều HV đếm từng việc của nó, "Duyệt hạn" không đếm). */
export const demNhacViec = (muc: MucNhacViec, ds: readonly DongNhacViec[]): number =>
  donViDem(ds).filter((x) => !laDuyetHanVh(x) && (muc === 'toi' || x.urgency === 'overdue' || x.urgency === 'today')).length;
export function chiaNhacViec<T extends DongNhacViec>(dong: readonly T[], homNay: string, gioNay: string): Record<MucNhacViec, T[]> & { n: number } {
  const ra: Record<MucNhacViec, T[]> = { nay: [], muon: [], toi: [] };
  const tuan = homNay && addDaysIso(homNay, 6);
  /* Dòng gộp đếm MỘT (PA của một HV) thì hiện một dòng như Công việc. */
  for (const d of dongCuaToi(dong).flatMap((x) => { const dv = donViDem([x]); return dv.length === 1 ? [x] : laChaSos(x) ? dv : dongNhinThay([x]); })) {   // N583: việc chính, việc con SOS mỗi việc một dòng
    if (laViecChamCheo(d) || !(d.mine || (d.con as readonly T[] | null | undefined)?.some((c) => c.mine))) continue;
    if (d.urgency === 'overdue' || (d.urgency === 'today' && daQuaHan(d.due, d.gio, homNay, gioNay))) ra.muon.push(d);
    else if (d.urgency === 'today') ra.nay.push(d);
    else if ((!!d.due && d.due > homNay && d.due <= tuan) || laKhan(d) || laBiTraLai(d)) ra.toi.push(d);
  }
  for (const m of MUC_NHAC_VIEC) xepNhacViec(ra[m]);
  return { ...ra, n: demDongViec(dongCuaToi(dong), homNay).canLamNgay };   // Đợt 80a câu 1 (N148): số trên nút = số ở menu Công việc (`demSo` máy chủ)
}
/** Tên nhóm trong khung = tên loại việc; Trao đổi với PH ghi rõ về việc gì (`loaiBaoPh`). */
const TEN_BAO_PH: Record<LoaiBaoPh, string> = {
  test: t('Trao đổi với PH về kết quả Test'), vi_pham: t('Trao đổi với PH về vi phạm'), nhac_nho: t('Trao đổi với PH về nhắc nhở'), tinh_hinh: t('Trao đổi với PH về tình hình học tập'),
  sos: t('Trao đổi với PH về Phối hợp SOS'), meeting: t('Trao đổi với PH sau meeting'), chuyen_lop: t('Trao đổi với PH về chuyển lớp'),
};
/** N493: tên nhóm = tên việc ở danh sách (`tenViecDu`); bốn loại này tách thêm theo đầu việc chính ("Nhận thông tin · Chuyển lớp"). */
const NHOM_THEO_DAU: ReadonlySet<string> = new Set(['nhan_tin', 'meeting_xep_lich', 'meeting_ket_qua', 'ban_giao']);
/** Các loại này đứng chung một nhóm dưới tên loại: tên từng việc quá riêng (việc giao tay, bước SOS) hoặc thiếu chữ khi tách khỏi số vi phạm. */
const NHOM_THEO_LOAI: ReadonlySet<string> = new Set(['mgmt', 'phoi_hop_sos', 'yt_xu_ly']);
export function tenNhomNhac(d: { group: string; loaiBaoPh?: string | null; chonBuoc?: true }): string {
  const ten = 'tieuDe' in d ? tenViecDu({ ...(d as ViecCoTen), tenRieng: undefined }) : null, baoPh = TEN_BAO_PH[d.loaiBaoPh as LoaiBaoPh];
  if (baoPh) return ten?.viec === t('Gán TVV') ? ten.viec : baoPh;
  if (!ten || (NHOM_THEO_LOAI.has(d.group) && !d.chonBuoc)) return NHAN_LOAI_VIEC[d.group] ?? d.group;
  return NHOM_THEO_DAU.has(d.group) ? chuTenViec(ten) : ten.viec;
}
/** Gom một mục theo loại việc: loại có hạn sớm nhất đứng trước, trong loại giữ thứ tự `xepNhacViec`. Không cắt bớt. N578: có `homNay` thì Báo cáo PH cùng kỳ của nhiều lớp chung một dòng như Công việc. */
export function gomNhacViec<T extends DongNhacViec>(ds: readonly T[], homNay?: string, xong?: ReadonlySet<string>): { ten: string; ds: T[] }[] {
  const ra = new Map<string, T[]>();
  for (const d of xepNhacViec([...ds])) { const k = tenNhomNhac(d); ra.set(k, [...(ra.get(k) ?? []), d]); }
  return [...ra].map(([ten, x]) => ({ ten, ds: homNay && x[0].group === 'bao_cao_ph' ? gopDeHien(x as unknown as ViecGopDuoc[], (g) => g, homNay, xong) as unknown as T[] : x }));
}
type EmNhac = { studentId?: number | null; studentName?: string | null };
/**
 * Hai cột đầu của một dòng: `lop` (null = việc không theo lớp, việc giao tay: `chu` đứng cả hai cột) · `chu` = tên HV / "n HV" / phần chữ còn lại sau khi bỏ mã lớp ·
 * `ten` = tên các HV (rê chuột) · `viec` = tên việc con SOS: việc chính và việc con của một HV đứng chung nhóm "Phối hợp SOS". `xong` = việc vừa xong còn đứng lại (dòng là bản lúc chưa xong): Báo cáo PH ghi đủ HV.
 */
export function dongNhac(d: EmNhac & { group: string; classCode?: string | null; ten?: string; title?: string; emIds?: readonly number[]; emTen?: readonly string[] | null; count?: number | null; emBoSung?: readonly { id: number; ten: string }[]; con?: readonly EmNhac[] | null; gopHien?: true; actionLabel?: string | null; hvBc?: { du: number; tong: number }; tenHv?: readonly string[] }, xong = false):
  { lop: string | null; chu: string; ten: string[]; viec?: string } {
  /* N578: "2 lớp" | kỳ; một lớp: mã lớp | "3/10 HV" (còn một HV thì tên HV, như Công việc). */
  if (d.gopHien && d.group === 'bao_cao_ph') { const x = tenViecDu(d as unknown as ViecCoTen); return { lop: (d.actionLabel ?? '').split(' · ').map((s) => dich(s)).join(' · '), chu: [x.dau, x.nhat].filter(Boolean).join(' · '), ten: [] }; }
  const lop = d.group === 'mgmt' ? null : d.classCode || null;
  if (!lop) return { lop, chu: d.studentName || bacDu(d.ten || d.title), ten: [] };   // Đợt 85: tên bậc như dòng Công việc, đầu khung việc
  if (d.hvBc) return { lop, chu: d.count === 1 && d.tenHv?.length === 1 ? d.tenHv[0] : t('{a}/{b} HV', { a: xong ? d.hvBc.tong : d.hvBc.du, b: d.hvBc.tong }), ten: [...(d.tenHv ?? [])] };
  const em = new Map<number, string>();
  for (const x of d.con?.length ? d.con : [d]) if (x.studentId != null) em.set(x.studentId, x.studentName ?? '');
  for (const x of d.emBoSung ?? []) em.set(x.id, x.ten);
  const ten = em.size ? [...em.values()] : [...(d.emTen ?? [])];
  const n = em.size || d.emIds?.length || d.count || ten.length;
  const chu = n === 1 && ten[0] ? ten[0] : n ? t('{n} HV', { n }) : (d.studentName ?? '').split(' · ').filter((x) => x !== lop && x !== `Lớp ${lop}`).join(' · ');
  return { lop, chu, ten, ...(d.group === 'phoi_hop_sos' && !laChaSos(d as { key?: unknown }) && 'tieuDe' in d && { viec: tenViecDu(d as unknown as ViecCoTen).viec }) };
}

type TinChuong = { kind: string | null; entity_type?: string | null; con_viec?: number | null };

/**
 * Tin trỏ tới VIỆC — không hiện ở Cập nhật (việc đã đếm ở khối trên, từ `/my-work`; việc xong thì không nơi nào còn báo).
 * `sos` gắn Case là việc (Mô tả / Xác nhận Case); `sos` gắn lượt (gửi GVCN) là tin.
 */
export const KIND_VIEC = new Set(['cham_qua_han', 'case_chua_chot_pa', 'chot_lo_trinh', 'bao_ph_xu_ly', 'xuat_bc_ph_qua_han', 'case_giao', 'sos_new',
  'discipline', 'phoi_hop', 'duyet_moi', 'duyet_qua_han', 'lam_lai_ban_giao', 'nhan_xet_speaking', 'dang_ky', 'schedule_move',
  'nhac_viec', 'nhac_ban_giao', 'overdue_score', 'overdue_task',
  'yt_da_duyet']);   // QL duyệt đề xuất Ý thức → việc "Ghi Đã thực hiện" (`yt_thuc_hien`) ở khối trên
export const laTinViec = (n: TinChuong) => KIND_VIEC.has(n.kind ?? '') || (n.kind === 'sos' && n.entity_type === 'sos_case');

/** Việc không có trong `/my-work` nhưng vẫn là việc của người nhận (thông báo còn chờ) — thêm một dòng loại ở khối Việc cần làm. */
export const VIEC_TU_TIN: Record<string, string> = { dang_ky: t('Duyệt tài khoản'), schedule_move: t('Đề nghị dời lịch Test') };
export const laViecTuTin = (n: TinChuong) => n.con_viec === 1 && n.kind != null && n.kind in VIEC_TU_TIN;

/** Nhãn loại tin ở hàng trên của một tin Cập nhật. */
const LOAI_TIN: Record<string, string> = {
  duyet_ket_qua: t('Yêu cầu'), duyet_tu_choi: t('Yêu cầu'), duyet_tu_duyet: t('Yêu cầu'), bao_len: t('Yêu cầu'),
  transfer_in: t('Chuyển lớp'), sap_nhan: t('Chuyển lớp'), huy_lenh: t('Chuyển lớp'), lenh_loi: t('Chuyển lớp'), lenh_doi: t('Chuyển lớp'), cl_luot: t('Chuyển lớp'),
  ban_giao: t('Bàn giao'), ban_giao_gv: t('Bàn giao'),
  doi_lich_thuong: t('Lịch Test'), tu_doi_lich: t('Lịch Test'), doi_lich_mt: t('Lịch Test'), doi_lich_lop: t('Lịch lớp'), hv_moi: t('Học viên'), doi_tvv: t('Học viên'), ket_thuc_lop: t('Lịch lớp'), ket_thuc_hoc: t('Học viên'),
  hen_quay_lai_loi: t('Học viên'),   // N224 ⑩: hẹn Quay lại học tới tuần không làm được
  phan_cong_gvcn: t('Phân công'), phan_cong_moi: t('Phân công'), sap_day: t('Phân công'), nghi_chua_nguoi: t('Phân công'), thoi_day: t('Phân công'), phan_cong_loi: t('Phân công'),
  case_dong_gv: 'Case', bo_tro_mien_phi: 'Case', case_giao: 'Case', sos: 'SOS', sos_new: 'SOS', yt_da_duyet: t('Ý thức'), discipline_de_biet: t('Ý thức'), buoc_tiep_loi: t('Lộ trình'), hoc_tiep: t('Lộ trình'),
  bc_ph_dot: t('Báo cáo PH'), bc_ph_han: t('Báo cáo PH'), bc_ph_moi: t('Báo cáo PH'), tvv_lam_not: t('Học viên'),   // N234 PR-C C3: tin sáng Admin theo dõi đợt
};
export const loaiTin = (kind: string | null | undefined) => LOAI_TIN[kind ?? ''] ?? t('Thông báo');

export type KetQuaTin = { tone: 'ok' | 'bad' | 'trung'; chu: string };
/**
 * Tách một tin thành KẾT QUẢ (đứng đầu nội dung, chữ + màu — không chỉ màu) và phần còn lại. Chữ tiêu đề do máy chủ viết (`yeuCau.ts`, `xuLy.ts`):
 * "Yêu cầu {loại} · {em} · Đã duyệt | Bị từ chối: {lý do} | Đã trả lời: {…} | Tự đóng: {…}". Tin lỗi của chính thao tác
 * mình (lệnh chuyển / phân công / bước tiếp) → "Lỗi". Không khớp mẫu → không tách (giữ nguyên tiêu đề).
 */
const KQ_YC: [RegExp, KetQuaTin['tone'], string][] = [
  [/ · Đã duyệt$/, 'ok', t('Đã duyệt')], [/ · Bị từ chối:? ?/, 'bad', t('Từ chối')], [/ · Đã trả lời:? ?/, 'trung', t('Đã trả lời')], [/ · Tự đóng:? ?/, 'trung', t('Tự đóng')],
];
/** N334: tin quá hạn đứng ĐẦU tiêu đề ("Đã làm theo yêu cầu, Head chưa trả lời trong hạn · {loại} · {HV}"). */
const DAU_YC: [string, KetQuaTin['tone'], string][] = [['Đã làm theo yêu cầu, ', 'ok', t('Đã làm theo yêu cầu')], ['Chưa làm theo được: ', 'bad', t('Chưa làm theo được')]];
export function tachTin(n: { kind: string | null; title: string }): { kq: KetQuaTin | null; chu: string } {
  /* GD-4d (⓪ dòng 18, ⑤ H5): tên bậc trong tin (chuỗi máy chủ "Thu hồi Report 2") viết hoa, dạng tắt — một khái niệm một cách viết. */
  const tieuDe = bacNgan(n.title ?? '');
  if (n.kind === 'duyet_ket_qua' || n.kind === 'duyet_tu_choi') {
    for (const [dau, tone, chu] of DAU_YC) if (tieuDe.startsWith(dau)) return { kq: { tone, chu }, chu: tieuDe[dau.length].toUpperCase() + tieuDe.slice(dau.length + 1) };
    for (const [re, tone, chu] of KQ_YC) {
      const m = re.exec(tieuDe);
      if (!m) continue;
      const truoc = tieuDe.slice(0, m.index).replace(/^Yêu cầu /, ''), sau = tieuDe.slice(m.index + m[0].length).trim();
      return { kq: { tone, chu }, chu: sau ? `${truoc} — ${sau}` : truoc };
    }
  }
  if (n.kind === 'duyet_tu_duyet' && tieuDe.startsWith('Head tự duyệt · ')) return { kq: { tone: 'trung', chu: t('Tự duyệt') }, chu: tieuDe.slice('Head tự duyệt · '.length) };
  if (n.kind === 'lenh_loi' || n.kind === 'phan_cong_loi' || n.kind === 'buoc_tiep_loi' || n.kind === 'hen_quay_lai_loi') return { kq: { tone: 'bad', chu: t('Lỗi') }, chu: tieuDe };
  return { kq: null, chu: tieuDe };
}

/**
 * GD-19 (mockup ⑪ K3): nhãn + nội dung một tin — tin vi phạm ghi "Vi phạm mới" / "Nhắc nhở" (chữ đỏ cho vi phạm), nội dung bỏ phần đầu đã nói ở loại.
 * Chuông và pop-up tin mới (PR-TB3) dùng chung.
 */
export function nhanTin(n: { kind: string | null; title?: string | null }): { loai: string; viPham: boolean; chu: string; kq: KetQuaTin | null } {
  const tit = dich(n.title ?? '');
  if (n.kind === 'discipline_de_biet') {
    const m = /^(Vi phạm mới|Nhắc nhở|Không xử lý vi phạm) · (.*)$/.exec(n.title ?? '');
    if (m) return { loai: dich(m[1] === 'Không xử lý vi phạm' ? t('GVCN không xử lý') : m[1]), viPham: m[1] !== 'Nhắc nhở', chu: m[2], kq: null };
  }
  /* TL-2 (mockup v22 T6a): tin trả lại vi phạm — kết quả ("GV đã sửa", "GV đã trả lời"…) / "Vi phạm bị trả lại" là LOẠI tin, nội dung bỏ phần đầu. */
  if (n.kind === 'tra_lai_vi_pham') {
    const m = /^(GV đã sửa|Gửi lại, không sửa|GV đã trả lời|GV đã xoá vi phạm|GVCN đã thu hồi|TVV đã rút yêu cầu|GVCN đã rút yêu cầu|TVV đã báo PH|Vi phạm bị trả lại|Lần xử lý bị trả lại) · (.*)$/.exec(n.title ?? '');
    if (m) return { loai: dich(m[1]), viPham: false, chu: m[2].replace(/^(Vi phạm|Lần xử lý) bị trả lại · /, ''), kq: null };
  }
  /* N295 ㉕ · N305: tin một lượt chuyển lớp "Chuyển lớp | Bàn giao | Nhận thông tin | Trao đổi với PH · 3 HV" — phần đầu là loại tin. */
  if (n.kind === 'cl_luot') return { loai: tit.split(' · ')[0], viPham: false, chu: tit.replace(/^[^·]+ · /, ''), kq: null };
  const { kq, chu } = tachTin({ kind: n.kind, title: tit });
  return { loai: loaiTin(n.kind), viPham: false, chu, kq };
}

/**
 * PR-TB3 B2 (N209 4.2, mockup `nhac-viec.js` dongTin): một tin = các TRƯỜNG, không câu văn — nhãn loại · (ai) · giờ / việc (đậm) / HV · lớp · hạn.
 * Tách từ tiêu đề máy chủ "Sự kiện · việc · … · HV · hạn dd/mm" (chỗ gửi không đổi): loại tin chưa có tên riêng → đoạn đầu (ngắn) là nhãn; "A nhắc bạn trong
 * bình luận" → "Nhắc tên bạn" + ai; đoạn trùng tên HV / lớp của tin và "hạn …" sang hàng ba. `muc` = màu nhãn (chữ vẫn nói đủ): khan · tra · ok.
 * Chuông và pop-up tin mới dùng chung.
 */
export type TruongTin = { loai: string; muc: '' | 'khan' | 'tra' | 'ok'; ai: string | null; viec: string; hv: string | null; lop: string | null; han: string | null };
const NHAN_DAU_TOI_DA = 24;
export function truongTin(n: { kind: string | null; title?: string | null; ten_hv?: string | null; lop?: string | null }): TruongTin {
  const { loai: l0, viPham, chu, kq } = nhanTin(n);
  let loai = kq?.chu ?? l0, ai: string | null = null;
  const doan = chu.split(' · ');
  if (!kq && l0 === loaiTin(null) && doan.length > 1) {
    const tag = /^(.+) nhắc bạn trong bình luận$/.exec(doan[0]);
    const xong = doan[0] !== 'Mọi việc con đã xong' && /^(.+) đã xong$/.exec(doan[0]);   // N269 ②: chuông việc tay "A đã xong · việc" → nhãn Xong (✓) + người
    const cx = /^(.+?)(?: và (\d+) người khác)? đã thả (?:cảm xúc|\S+)$/.exec(doan[0]);   // chủ SP 24/12: chuông cảm xúc (`bl:cx:`)
    if (cx) { loai = t('Thả cảm xúc'); ai = cx[2] ? t('{ten} và {n} người khác', { ten: cx[1], n: Number(cx[2]) }) : cx[1]; doan.shift(); }
    else if (tag) { loai = t('Nhắc tên bạn'); ai = tag[1]; doan.shift(); } else if (xong) { loai = t('Xong'); ai = xong[1]; doan.shift(); } else if (doan[0].length <= NHAN_DAU_TOI_DA) loai = doan.shift()!;
  }
  let han: string | null = null, hv: string | null = null;
  const con = doan.filter((d) => {
    const h = /^hạn (\d{2}\/\d{2}(?:\/\d{2,4})?)$/.exec(d);
    if (h) { han = h[1]; return false; }
    if (n.ten_hv && d === n.ten_hv) { hv = d; return false; }
    return !(n.lop && d === n.lop);
  });
  const viec = con.join(' · ') || loai;
  hv ??= n.ten_hv && !viec.includes(n.ten_hv) ? n.ten_hv : null;
  const lop = n.lop && !viec.includes(n.lop) ? n.lop : null;
  const muc = kq ? (kq.tone === 'ok' ? 'ok' : kq.tone === 'bad' ? 'tra' : '')
    : viPham || /trả lại|Từ chối|Lỗi/.test(loai) ? 'tra' : /^(Khẩn|SOS)/.test(loai) ? 'khan' : /^(Xong|Có kết quả|Đã duyệt)/.test(loai) ? 'ok' : '';
  return { loai, muc, ai, viec, hv, lop, han };
}

/** N638: mở chuông hiện bấy nhiêu tin mới nhất. */
export const SO_TIN_GON = 8;
type MocTin = { created_at: string; id: number };
/** Mốc trang: tin mới đến sau không làm lệch trang kế. */
export const mocTin = (n: MocTin): string => `${n.created_at}_${n.id}`;
export const tinCuHon = (a: MocTin, b: MocTin): boolean => a.created_at < b.created_at || (a.created_at === b.created_at && a.id < b.id);
/** Bản mới tải (trang đầu) ghép với các tin đã xem thêm: liền nhau thì nối tiếp; hở (nhiều tin mới hơn một trang) thì về bản mới, người dùng bấm Xem thêm lại. */
export const ghepTrangTin = <T extends MocTin>(moi: { ds: T[]; con: boolean }, daNap?: { ds: T[]; con: boolean }): { ds: T[]; con: boolean } => {
  const cuoi = moi.ds.at(-1);
  if (!daNap?.ds.length || !moi.con || !cuoi || tinCuHon(daNap.ds[0], cuoi)) return moi;
  return { ds: [...moi.ds, ...daNap.ds.filter((n) => tinCuHon(n, cuoi))], con: daNap.con };
};

/** Nhóm ngày trong hộp chuông: Hôm nay · Hôm qua · Tuần này (từ T2) · Trước đó — theo giờ VN, so với ngày nghiệp vụ. */
export type NhomNgayTin = 'hom-nay' | 'hom-qua' | 'tuan-nay' | 'truoc';
export const NHAN_NHOM_NGAY: Record<NhomNgayTin, string> = { 'hom-nay': t('Hôm nay'), 'hom-qua': t('Hôm qua'), 'tuan-nay': t('Tuần này'), truoc: t('Trước đó') };
export function nhomNgayTin(iso: string | null | undefined, homNay: string): NhomNgayTin {
  const d = ngayTheoGioVN(iso);
  if (!d || d >= homNay) return 'hom-nay';
  if (d === addDaysIso(homNay, -1)) return 'hom-qua';
  return d >= mondayOfDate(homNay) ? 'tuan-nay' : 'truoc';
}
