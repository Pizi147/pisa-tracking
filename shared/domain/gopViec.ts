/**
 * GỘP VIỆC THEO LỚP (PR-GOP, đặc tả 2026-10-08 §5, §7 Q1; mockup cuối khoá 2 phần 4).
 *
 * Đợt 16 (N374, chủ SP 23/12): MỖI HV MỘT VIỆC, làm riêng. Chỉ ba thứ còn là một dòng LÀM CHUNG (`gopDuoc`): việc Case giống hết, Nhập điểm của lớp, báo PH Chuyển lớp cùng lớp mới.
 * Đợt 25d (N409, chủ SP 24/12): danh sách Công việc xếp HV cùng lớp + cùng loại việc dưới một dòng "n HV" (`gopDeHien`) — chỉ để NHÌN, web gọi sau cùng; máy chủ, số đếm, khoá việc không biết dòng này.
 * DÒNG GỘP = MỘT LỚP × MỘT LOẠI VIỆC × MỘT NGƯỜI GIỮ VIỆC. Bên trong là danh sách em (`con`), mỗi em giữ nguyên dòng việc cũ (khoá, nút,
 * hạn riêng) — làm xong em nào em đó rời danh sách. Hạn dòng = hạn sớm nhất; có em quá hạn → dòng quá hạn. Lớp chỉ còn một việc → dòng
 * như cũ. Cùng một hàm cho máy chủ (badge / summary đếm dòng, Nhắc tra khoá dòng) và giao diện.
 *
 * Giữ từng dòng: việc không gắn lớp. Khác người giữ việc thì không gộp: mỗi dòng một nút Nhắc cho đúng một người. Thẻ Chờ duyệt không phải dòng việc (hộp riêng).
 * OV-12c: bỏ gom Xác nhận nguyên nhân theo kỹ năng + lượt (OV-5a) — Case MT lấy nguyên nhân từ nhận xét (không còn việc đó).
 * N332 (chủ SP 22/12): việc Case chỉ gộp khi giống hết — loại việc · kỹ năng · lớp · lượt MT · loại PA · người (`duoiCase`). Nhập điểm gộp theo TUẦN THI trong MỘT lớp của cùng người giữ việc (SUA-2211-B: bỏ dòng "Cả lớp · n lớp" qua nhiều lớp).
 * GD-20c: Ghi kết quả PA gộp theo lớp + kỳ (hạn kỳ) — dòng gộp mở lưới (`moCaDong` ở web). N273 c17: chỉ HV cùng hạn.
 */
import { tuanLich } from './hienThiNgay.ts';
import { soSanhLop, soSanhLopCham } from './tenLop.ts';
import { hanHien, khoangHan, laKhan, mucCuaViec, treHien } from './tongQuan.ts';
import { dich, t } from '../i18n/index.ts';
import { boDau } from '../huongDan/kieu.ts';
import { soTenViet } from './tenViet.ts';
import { tenViecDu } from './tenViecDu.ts';
import { mondayOfDate } from './week.ts';


export type ViecGopDuoc = {
  key: string; group: string; urgency: 'overdue' | 'today' | 'normal'; due: string | null;
  studentId: number | null; studentName: string; classId: number | null; classCode: string | null;
  khung?: 'ft' | 'thuong' | null; ownerId: number | null;
  /** N280 ② (chủ SP 19/12): loại việc Trao đổi với PH (máy chủ `loaiBaoPh`) — dòng nhóm nhiều HV chỉ gộp cùng loại. */
  loaiBaoPh?: string | null;
  tieuDe: string; contextLabel: string | null; count: number | null; href: string; actionLabel: string;
  /** PR-DON: phần riêng của việc khi nằm trong dòng gộp (kỹ năng, bài, việc cụ thể) — dòng phụ của em; dòng đã gom sẵn: tên việc. Không có → dòng phụ chỉ là `contextLabel`. */
  phu?: string | null;
  /** Case sinh từ SOS (`origin_kind = 'mock'`, Case từ kết quả Test) — khác Case GV / QL tự tạo, chuyển cấp, khai bù. */
  caseSos?: boolean;
  /** SOS-TAM-PA: "Chọn PA" — một loại việc riêng, không gộp chung với Xác nhận PA (N332). */
  chonPa?: boolean;
  paCungLoai?: boolean;
  /** N332 (việc Case): môn của Case khi ô kỹ năng gộp mất (W1 / W2) · lượt Test (`mock2`, `progress1`; null = Case không có lượt) · loại PA — khoá gộp `khoaGopCua`. */
  kn?: string | null; mt?: string | null; loaiPa?: string | null;
  /** Nhập điểm: số bài (kỹ năng × em) — OV-11c: dòng gộp Nhập điểm một đơn vị "bài". */
  soBai?: number;
  /** Số bài quá hạn (Chấm Speaking, dòng gộp Nhập điểm) — thiếu thì việc quá hạn tính cả `soBai` (`demBai`). */
  baiQuaHan?: number;
  /** OV-13c: thứ Hai tuần thi (Case SOS FT, Nhập điểm) · mức SOS 1/2/3 của Case. */
  tuanThi?: string | null; sos?: number | null; /** N585: dòng nhiều HV khác mức — số HV chưa xong ở từng mức SOS (cùng một mức thì `sos`). */ demSos?: DemSos;
  /** CV-M1: trường của mục (`mucCuaViec`) + thứ tự dòng (`soSanhDongViec`): loại bài · hạng mục việc tay · lô Chuyển lớp · chi nhánh lớp · Khẩn · việc chính. */
  kind?: string | null; hangMuc?: string | null; /** N427: mục tự thêm của việc tay. */ nhomViec?: { id: number; ten: string; thuTu: number } | null;
  /** Báo PH Chuyển lớp: `tuan` = thứ Hai của tuần vào (ISO) · `huy` = báo lại vì huỷ lệnh (không gộp). */
  nhomChuyenLop?: { lopId: number; tuan?: string | null; huy?: boolean } | null; cn?: number | null; khan?: boolean; chaId?: number; /** YT-3: việc con SOS (lồng vào việc chính, không gộp). */ chaSos?: number; /** N434: việc chính SOS chưa chọn bước — nhiều HV cùng lớp gộp một dòng "n HV". */ chonBuoc?: true;
  /** CV-M1: trường riêng của dòng (`WorkItem`) — dòng gộp lấy chung / hợp của các việc. */
  ten?: string; kyNang?: string[]; bac?: string;
  gio?: string | null; choGvSua?: boolean; xuLyId?: number;
  /** N578: việc Báo cáo PH — HV đã viết đủ phần của người giữ / tổng HV ("3/10 HV"). */ hvBc?: { du: number; tong: number };
  /** Đợt 25d (N409): dòng "n HV" chỉ để nhìn (`gopDeHien`) — bấm thì xổ `con`, không mở panel; dòng Chấm Test nhiều lớp thì sang trang Test (`moSangTest`). */
  gopHien?: true;
};
/** Một em (một việc) trong dòng gộp: `conTen` đậm, `conPhu` mờ — mockup phần 4 ("Lý Minh Châu" / "Reading · MT2"). */
export type ConGop<T> = T & { conTen: string; conPhu: string };
export type DongGop<T> = T & { con: ConGop<T>[] };

/**
 * Ô tìm ở Công việc: dòng khớp khi chữ gõ (`tim` đã bỏ dấu, chữ thường) nằm trong tên HV, mã lớp, tên việc — của dòng hoặc của việc con.
 * Dòng nhiều HV mang tên trong `tenHv` / `emBoSung` (tên dòng là tên lớp); `chuTim`, `lopTim` = chữ và lớp tìm được mà dòng không ghi (N475).
 */
type LopTim = readonly { id: number; ma: string }[];
type DongTim = { studentName?: string | null; conTen?: string | null; classCode?: string | null; tieuDe?: string | null; tenHv?: readonly string[] | null; chuTim?: readonly string[] | null; lopTim?: LopTim | null;
  emBoSung?: readonly { ten: string }[] | null; con?: readonly DongTim[] | null };
export const khopTimViec = (it: DongTim, tim: string): boolean =>
  [it.studentName, it.conTen, it.classCode, it.tieuDe, ...(it.tenHv ?? []), ...(it.chuTim ?? []), ...(it.lopTim ?? []).map((x) => x.ma), ...(it.emBoSung ?? []).map((x) => x.ten)].some((s) => !!s && boDau(s).toLowerCase().includes(tim))
  || !!it.con?.some((c) => khopTimViec(c, tim));

type DongLop = { classId?: number | null; classCode?: string | null; lopTim?: LopTim | null; con?: readonly DongLop[] | null };
/** Ô "Mọi lớp" ở Công việc: việc (hoặc việc con) của lớp đó. N475: việc Chấm Speaking không có lớp riêng, khớp theo `lopTim`. */
export const viecCuaLop = (it: DongLop, lop: number | null): boolean =>
  !lop || it.classId === lop || !!it.lopTim?.some((x) => x.id === lop) || !!it.con?.some((c) => viecCuaLop(c, lop));
/** Danh sách của ô đó: mỗi lớp một lần, xếp theo mã. */
export const lopCuaCacViec = (ds: readonly DongLop[]): { id: number; ma: string }[] => {
  const m = new Map<number, string>();
  const them = (x: DongLop) => {
    if (x.classId != null && x.classCode) m.set(x.classId, x.classCode);
    for (const l of x.lopTim ?? []) m.set(l.id, l.ma);
    x.con?.forEach(them);
  };
  ds.forEach(them);
  return [...m].map(([id, ma]) => ({ id, ma })).sort((a, b) => a.ma.localeCompare(b.ma, 'vi', { numeric: true }));
};

/** DON-HINH B7: tên việc trên dòng của chính em — bỏ tên em ở mọi vị trí; bỏ xong rỗng thì giữ nguyên. */
export function boTenEm(chu: string, ten: string | null | undefined): string {
  if (!ten) return chu;
  return chu.split(' · ').filter((x) => x !== ten).join(' · ').replaceAll(ten, '').replace(/\s+/g, ' ').trim() || chu;
}

/** Khoá Nhập điểm Speaking chấm chéo (T18, `mywork.ts`) — việc lẻ `…|cc`, dòng gộp theo tuần cũng `…|cc`. */
export const laViecChamCheo = (it: { key: string }): boolean => it.key.endsWith('|cc');
/** OV-13g (Q7); OV-14c: tên việc chấm chéo của GV Speaking ở Công việc › Chấm điểm. */
export const VIEC_CHAM_CHEO = 'Chấm Speaking';
/** OV-14c: khoá MỘT việc "Chấm Speaking · n bài" của GV Speaking — panel hàng đợi từng em. */
export const KHOA_CHAM_SPEAKING = 'score:cham-speaking|cc';

/** TUYEN-3 (rà PTA #2281): tên bước NGẮN cho dòng "Đang ở {bước} · {người}" — phần đầu tên ("Trao đổi với PH · Kết quả Progress" → "Trao đổi với PH"); "Nhận thông tin" → "Nhận tin". */
export const buocNgan = (ten: string): string => { const d = ten.split(' · ')[0]; return d === 'Nhận thông tin' ? 'Nhận tin' : d; };

/**
 * CV-M1 (N109 ⑤ ⑥, mockup v30 mục 14): GỘP = việc MỘT HV cùng mục + lớp + người → một dòng "n HV"; mỗi HV vẫn là việc riêng (`con`).
 * Mọi việc Case mở MỘT thân Case (N106). N332 (chủ SP 22/12): việc Case chỉ gộp khi GIỐNG HẾT — cùng loại việc, kỹ năng, lớp, lượt MT, loại PA, người
 * (`duoiCase`); Kết quả PA, Mô tả Case (N602 ①), Trao đổi với PH Chuyển lớp (N604) thêm cùng hạn.
 */
const PANEL_CASE = new Set(['cause', 'ghi_nhan_xet', 'xem_nx_s', 'nhan_case', 'no_plan', 'xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test']);
/** N332: phần đuôi khoá của việc Case; việc khác → rỗng. */
const duoiCase = (it: ViecGopDuoc): string => (!PANEL_CASE.has(it.group) ? ''
  : `|v${it.chonPa ? (it.paCungLoai ? 'chon_pa_cung' : 'chon_pa') : it.group}|k${it.kn ?? it.kyNang?.join('') ?? ''}|m${it.mt ?? ''}|p${it.loaiPa ?? ''}`);
/** N602 ①, N604: khoá dòng gộp Mô tả Case, Chuyển lớp không kèm hạn: link gửi trước khi tách theo hạn, hoặc hạn đã đổi. */
export const khoaBoHan = (khoa: string): string => khoa.replace(/(\|vghi_nhan_xet\|.*|\|lchuyen_lop)\|h[^|]*$/, '$1');
/** Khoá gộp Case trước N332 (link chuông đã gửi: không có `|v…|k…|m…|p…`) của một khoá mới; khoá khác giữ nguyên. */
export const khoaGopCu = (khoa: string): string => khoaBoHan(khoa).replace(/\|v[^|]*\|k[^|]*\|m[^|]*\|p[^|]*/, '');
/** "từ MB FT 103" · "học lại từ MB FT 103". */
export const tuLopCu = (nguon: string, huong?: string | null): string => `${huong === 'hoc_lai' ? 'học lại từ' : 'từ'} ${nguon}`;
/** Phần Chuyển lớp của việc báo PH — một chỗ cho dòng theo luật (`viecBaoPhCuaToi`) và dòng được giao (`dongViecGiao`); lệnh không có lớp mới → null. */
export const nhomChuyenLopCua = (l: { lopId: number | null; ma?: string | null; tuan?: string | null; huong?: string | null; nguon?: string | null; mau?: string | null }, homNay: string) =>
  (l.lopId == null ? null : {
    lopId: l.lopId, ma: l.ma ?? '', vao: l.tuan ? tuanLich(l.tuan, homNay) : null, tuan: l.tuan ? mondayOfDate(l.tuan) : null, huy: l.mau === 'huy',
    chiTiet: l.nguon ? tuLopCu(l.nguon, l.huong) : null,
  });
/** Đợt 16 (N374): danh sách ĐƯỢC LÀM CHUNG một dòng — nhóm việc thêm sau này mặc định mỗi HV làm riêng (chung dòng để nhìn: `gopDeHien`). */
const gopDuoc = (it: ViecGopDuoc) => it.classId !== null && it.chaId == null && it.chaSos == null && (it.group === 'score' || (it.studentId !== null
  && (PANEL_CASE.has(it.group) || (it.group === 'bao_ph_yt' && it.loaiBaoPh === 'chuyen_lop' && !!it.nhomChuyenLop && !it.nhomChuyenLop.huy))));
/**
 * KHOÁ ĐẾM (PTA 02/12 "gộp hiển thị không đổi số", giữ S11): trong MỘT dòng gộp CV-M1, các việc chung khoá này từng là MỘT dòng trước CV-M1 — cùng loại việc;
 * Case SOS FT Mô tả / Xác nhận PA thêm tuần thi + mức SOS. null = trước đây mỗi việc một dòng (Thêm PA Case SOS FT, Chọn PA, Phối hợp,
 * họp, việc tay, Sửa vi phạm, việc TVV không theo nguồn). Lớp / người / nguồn / chấm chéo đã nằm trong khoá dòng gộp. Chỉ dùng để đếm (`donViDem`).
 * N266 (PTA 17/12): Kết quả PA không tách theo kỳ trong khoá đếm — N273 c17: dòng gộp Kết quả PA đã theo hạn (`khoaGopCua`), số đếm = số dòng thấy được.
 * N246: Vi phạm / Đã thực hiện / Hỏi tình hình mỗi em một việc → đếm từng việc: số tab Ý thức = chip = số dòng.
 */
const DEM_TUNG_VIEC = new Set(['phoi_hop_sos', 'meeting_xep_lich', 'meeting_ket_qua', 'mgmt', 'yt_tra_lai', 'bao_ph_yt', 'thi_that', 'buoc_tiep', 'phoi_hop_tvv',
  'yt_xu_ly', 'yt_thuc_hien', 'yt_hoi_tinh_hinh']);
export const khoaDemCu = (it: Pick<ViecGopDuoc, 'group' | 'due' | 'khung' | 'caseSos' | 'chonPa' | 'tuanThi' | 'sos'>): string | null =>
  (it.chonPa || (it.khung === 'ft' && it.caseSos && it.group === 'no_plan') || DEM_TUNG_VIEC.has(it.group) ? null
    : [it.group, it.khung === 'ft' && it.caseSos && (it.group === 'ghi_nhan_xet' || it.group === 'xac_nhan_pa') ? `${it.tuanThi}:${it.sos ?? 0}` : ''].join('|'));
/**
 * Dòng Nhập điểm gộp theo tuần thi qua nhiều lớp (OV-13c). Chấm chéo không gom theo tuần: QL "Tất cả" (u0) gom theo lớp như cũ; GV Speaking có
 * MỘT việc "Chấm Speaking" (OV-14c, `KHOA_CHAM_SPEAKING`, không gắn lớp).
 */
const theoTuanThi = (it: ViecGopDuoc) => it.group === 'score' && !!it.tuanThi && !laViecChamCheo(it);
/** MT-QUA-THI: việc "MT sau ngày thi" (lẻ `mt-thi:{lộ trình}` · link dòng gộp trước Đợt 16 `…|mt-thi`) — mục "MT sau ngày thi" (Đợt 8). */
export const laViecLichMt = (it: { key: string }): boolean => it.key.startsWith('mt-thi:') || it.key.endsWith('|mt-thi');
/** Khoá dòng gộp mà việc này thuộc về; việc giữ từng dòng → null. Giao diện dùng để giữ việc vừa xong trong dòng gộp của nó. */
export function khoaGopCua(it: ViecGopDuoc): string | null {
  if (!gopDuoc(it)) return null;
  /* SUA-2211-B (chủ SP 22/11 ý 9 "'cả lớp'? Không có ý nghĩa… Đồng bộ hết chia ra từng lớp đi"): Nhập điểm theo tuần thi gom TRONG MỘT LỚP — mỗi lớp một dòng. */
  if (theoTuanThi(it)) return `gop:score:t${it.tuanThi}:c${it.classId}:u${it.ownerId ?? 0}:${it.khung ?? ''}`;
  const muc = mucCuaViec(it);
  const k = `gop:${muc}:${PANEL_CASE.has(it.group) ? 'case' : it.group}:${it.classId}:u${it.ownerId ?? 0}${duoiCase(it)}`;
  /* RA-LUONG-1: dòng gộp chấm chéo (QL "Tất cả", gom theo lớp) giữ đuôi `|cc` như việc lẻ — không thì nó lọt vào Chấm điểm (không đếm) và mở panel Nhập điểm cả dòng. */
  if (laViecChamCheo(it)) return `${k}|cc`;
  /* N273 c17 (chủ SP 18/12): Kết quả PA chỉ gộp HV CÙNG HẠN (kỳ) — đuôi `|h{hạn}` (`|`, không `:` — khoá người `|u…` của `viecNguoiKhac` ở moViec.ts). */
  if (muc === 'kq-pa') return `${k}|h${it.due ?? ''}`;
  /* N602 ① (sửa N273, N583): Mô tả Case cũng vậy, kể cả giờ, để việc trễ và việc chưa trễ không chung dòng. */
  if (it.group === 'ghi_nhan_xet') return `${k}|h${it.due ?? ''}${it.gio ?? ''}`;
  /* N374: báo PH Chuyển lớp cùng lớp mới (lớp của dòng); N604: cùng hạn. Link cũ không hạn hoặc có đuôi `|t{ngày}` → `timDongTheoKhoa`. */
  return it.nhomChuyenLop ? `${k}|l${it.loaiBaoPh}|h${it.due ?? ''}${it.gio ?? ''}` : k;
}
/**
 * Khoá dòng gộp TRƯỚC Đợt 16 — chỉ `timDongTheoKhoa` (moViec.ts) gọi, để link chuông / thư đã gửi vẫn mở đúng việc. Không dùng để gộp dòng.
 */
export function khoaGopTruocDot16(it: ViecGopDuoc): string | null {
  if (it.classId === null || (it.studentId === null && it.group !== 'score') || ['mgmt', 'meeting_xep_lich', 'meeting_ket_qua'].includes(it.group)
    || it.chaId != null || it.chaSos != null || it.key.startsWith('sos_cha:')) return null;
  if (PANEL_CASE.has(it.group) || it.group === 'score') return khoaGopCua(it);   // hai nhóm này khoá không đổi
  const k = `gop:${mucCuaViec(it)}:${it.group === 'thi_that' || it.group === 'buoc_tiep' ? 'thi-that' : it.group}:${it.classId}:u${it.ownerId ?? 0}`;
  if (laViecLichMt(it)) return `${k}|mt-thi`;
  return it.loaiBaoPh ? `${k}|l${it.loaiBaoPh}` : k;
}
/** AUDIT-1611 P1-02: số bài + bài quá hạn của các dòng (một hàm cho đầu mục / badge tab Chấm Speaking). */
export const demBai = (ds: readonly Pick<ViecGopDuoc, 'soBai' | 'baiQuaHan' | 'urgency'>[]) => ({
  n: ds.reduce((s, x) => s + (x.soBai ?? 0), 0),
  quaHan: ds.reduce((s, x) => s + (x.baiQuaHan ?? (x.urgency === 'overdue' ? x.soBai ?? 0 : 0)), 0),
});
const nang = (u: ViecGopDuoc['urgency']) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);
/**
 * N135 (chủ SP 03/12, SỬA thứ tự N109 ⑤): THỨ TỰ DÒNG mọi mục — việc Chấm Speaking chung đầu (OV-14c) → Khẩn → quá hạn → hạn sớm (không hạn cuối) → cùng hạn theo lớp
 * (`soSanhLop`, tên kiểu Việt N123; dòng không lớp cuối) → HV. Gộp dòng (N109 ⑤) giữ — dòng gộp đứng theo hạn của nó. MỘT hàm cho máy chủ (`dong`) và mục ở web (`chiaMucTab`).
 */
type DongXep = { key: string; urgency: string; due: string | null; classCode?: string | null; cn?: number | null; khan?: boolean; con?: readonly { khan?: boolean }[] | null;
  studentName?: string | null };
/** N135: Khẩn → quá hạn → hạn sớm (không hạn cuối) — phần đầu chung của mọi thứ tự dòng. Hạn = hạn ghi ở ô Hạn (`hanHien`). */
const theoHan = (a: Pick<DongXep, 'urgency' | 'due' | 'khan' | 'con'>, b: Pick<DongXep, 'urgency' | 'due' | 'khan' | 'con'>) =>
  Number(laKhan(b)) - Number(laKhan(a)) || Number(treHien(b)) - Number(treHien(a)) || (hanHien(a).due ?? '9999').localeCompare(hanHien(b).due ?? '9999');
const lopXep = (a: DongXep, b: DongXep) => (a.classCode ? (b.classCode ? soSanhLop({ code: a.classCode, branchId: a.cn }, { code: b.classCode, branchId: b.cn }) : -1) : b.classCode ? 1 : 0);
/** Hạn rồi lớp — phần đầu chung của `soSanhDongViec` và Mọi việc (`chiaMucHan` chen loại việc trước tên HV). */
export const soSanhHanLop = (a: DongXep, b: DongXep): number =>
  Number(b.key === KHOA_CHAM_SPEAKING) - Number(a.key === KHOA_CHAM_SPEAKING) || theoHan(a, b) || lopXep(a, b);
export const soSanhDongViec = (a: DongXep, b: DongXep): number => soSanhHanLop(a, b)
  || (a.studentName && b.studentName ? soTenViet(a.studentName, b.studentName) : 0);
const sapViec = (a: ViecGopDuoc, b: ViecGopDuoc) =>
  nang(a.urgency) - nang(b.urgency) || (a.due ?? '9999').localeCompare(b.due ?? '9999') || soTenViet(a.studentName, b.studentName);

/**
 * XEP-CHAM-TEST (chủ SP 16/11, plan.md #1771): MỌI danh sách chấm Test cùng luật với Chấm Speaking — lớp thường có bài lên đầu → mã lớp số nhỏ trước
 * (`soSanhLopCham`) → trong lớp tuần gần nhất lên đầu. Dòng gộp nhiều lớp (Nhập điểm theo tuần, OV-13c) đứng theo lớp đầu của nó.
 */
type ViecCham = { classCode?: string | null; khung?: string | null; tuanThi?: string | null; con?: readonly ViecCham[] | null };
const lopCham = (x: ViecCham) => ({ code: x.classCode ?? '', thuong: x.khung === 'thuong', coBai: true });
const lopDauCham = (x: ViecCham) => (x.con?.length ? x.con.map(lopCham).sort(soSanhLopCham)[0] : lopCham(x));
export const soSanhViecCham = (a: ViecCham, b: ViecCham): number =>
  soSanhLopCham(lopDauCham(a), lopDauCham(b)) || (b.tuanThi ?? '').localeCompare(a.tuanThi ?? '');

function conCua<T extends ViecGopDuoc>(it: T): ConGop<T> {
  const rieng = it.phu ?? '';
  if (it.studentId !== null) {
    const phu = [...new Set([rieng, it.contextLabel].filter((x): x is string => !!x))];
    return { ...it, conTen: it.studentName, conPhu: phu.join(' · ') };
  }
  /* Dòng đã gom sẵn (Nhập điểm theo bài, Thiếu dữ liệu): tên = việc + bài, phụ = số em. */
  const phu = it.group === 'score' && it.soBai ? `${it.soBai} bài` : it.count !== null && it.count > 1 ? `${it.count} HV` : '';
  return { ...it, conTen: [rieng || it.tieuDe, it.contextLabel].filter(Boolean).join(' · '), conPhu: phu };
}

export type DemSos = Partial<Record<1 | 2 | 3, number>>;
/** Nhãn "SOS n" do máy chủ gửi kèm → mức; nhãn khác → null. */
export function mucSosTheoNhan(text: string): number | null {
  const m = /^SOS\s*([123])\b/.exec(text);
  return m ? Number(m[1]) : null;
}
/** N585: mức SOS của các HV trong một dòng — mỗi HV tính một lần ở mức nặng nhất. Mọi HV cùng mức → `sos`; khác mức, hay chỉ vài HV có mức → `demSos`. */
function mucSosNhom(ds: readonly ViecGopDuoc[]): Pick<ViecGopDuoc, 'sos' | 'demSos'> {
  const theoHv = new Map<number, number>();
  for (const x of ds) if (x.studentId !== null) theoHv.set(x.studentId, Math.max(theoHv.get(x.studentId) ?? 0, x.sos ?? mucSosTheoNhan((x as { level?: { text: string } | null }).level?.text ?? '') ?? 0));
  const muc = [...theoHv.values()], dem: DemSos = {};
  for (const m of muc) if (m) dem[m as 1 | 2 | 3] = (dem[m as 1 | 2 | 3] ?? 0) + 1;
  if (!Object.keys(dem).length) return { sos: undefined, demSos: undefined };
  return muc.every((m) => m === muc[0]) ? { sos: muc[0], demSos: undefined } : { sos: undefined, demSos: dem };
}

/** Dựng dòng nhóm: `it` = trường nền · `nhom` = các việc tính số và hạn · `con` = các việc xổ ra. */
/** N578: việc Báo cáo PH của một lớp (dòng nhóm mất `classId`, loại việc vẫn chung). */
const laBcLop = (it: ViecGopDuoc): boolean => it.group === 'bao_cao_ph' && it.studentId === null;
function dongNhom<T extends ViecGopDuoc>(it: T, nhom: readonly T[], con: ConGop<T>[], khoa: string, nhanLoai: string): DongGop<T> {
  /* Mức gấp của dòng = việc gấp nhất (theo hạn) — không theo việc đứng đầu khi con xếp theo lớp (XEP-CHAM-TEST). */
  const dau = [...nhom].sort(sapViec)[0];
  /*
   * OV-11c (TE-4, CV-17): MỘT đơn vị mỗi dòng — Nhập điểm đếm "bài" (kỹ năng × em); việc theo em đếm em KHÁC NHAU (một em hai PA vẫn "1 em");
   * còn lại (dòng đã gom sẵn) "việc".
   */
  const laBai = it.group === 'score';
  const theoEm = !laBai && nhom.every((x) => x.studentId !== null);
  const theoLop = laBcLop(it);
  const donVi = laBai ? 'bài' : theoEm ? 'HV' : theoLop ? 'lớp' : 'việc';
  const dem = (ds: readonly T[]) => (laBai ? ds.reduce((n, x) => n + (x.soBai ?? x.count ?? 1), 0) : theoEm ? new Set(ds.map((x) => x.studentId)).size : theoLop ? new Set(ds.map((x) => x.classId)).size : ds.length);
  const so = dem(nhom);
  /* Plan mục 4: một em hai việc (hai PA) — "1 em · 2 việc", không mất số việc. */
  const chuSo = (theoEm || theoLop) && nhom.length > so ? `${so} ${donVi} · ${nhom.length} việc` : `${so} ${donVi}`;
  const quaHan = dem(nhom.filter((x) => x.urgency === 'overdue'));
  const due = nhom.map((x) => x.due).filter((x): x is string => !!x).sort()[0] ?? null;
  const chung = [...new Set(nhom.map((x) => x.contextLabel))];
  const href = [...new Set(nhom.map((x) => x.href))];
  const chuQuaHan = quaHan ? `${quaHan} ${donVi} quá hạn` : null;
  /* OV-13c: dòng tuần thi (Nhập điểm một lớp) · dòng Case SOS (lượt · tuần · mức SOS). */
  const tuan = theoTuanThi(it) ? tuanLich(it.tuanThi) : null;
  return {
    ...it,
    key: khoa, urgency: dau.urgency, due,
    /* CV-M1 (mockup v30 `dongGop`): tên / bậc chung khi mọi việc giống nhau · kỹ năng hợp · mức SOS theo HV (N585). */
    ten: nhom.every((x) => x.ten === it.ten) ? it.ten : undefined, bac: nhom.every((x) => x.bac === it.bac) ? it.bac : undefined,
    kyNang: nhom.some((x) => x.kyNang?.length) ? [...new Set(nhom.flatMap((x) => x.kyNang ?? []))] : undefined,
    ...mucSosNhom(nhom), phanBiet: undefined,   // chữ phân biệt là của từng việc
    studentId: null, studentName: tuan ?? `Lớp ${it.classCode ?? ''}`.trim(),
    attemptId: null, attemptNo: null, caseId: null, level: null, nhac: undefined,
    tieuDe: `${nhanLoai} · ${tuan ?? it.classCode ?? ''} · ${chuSo}`,
    contextLabel: tuan
      ? chuQuaHan   // SUA-2211-B: dòng tuần là MỘT lớp — mã lớp đã ở tên dòng
      : chuQuaHan ?? (chung.length === 1 ? chung[0] : null),
    /* AUDIT-1611 P1-02: dòng gộp Nhập điểm mang TỔNG bài của các lớp con (không giữ số của lớp con đầu) — mọi nơi cộng `soBai` tự đúng. */
    ...(laBai ? { soBai: so, baiQuaHan: quaHan } : {}),
    count: nhom.length, actionLabel: chuSo,
    reason: chuSo,
    href: href.length === 1 ? href[0] : '/cong-viec?khung=tat-ca',
    con,
  } as unknown as DongGop<T>;
}

/**
 * `items` phẳng (mỗi phần tử một việc) → dòng hiển thị. Dòng gộp đứng ở chỗ việc đầu tiên của nó, rồi mọi dòng sắp lại theo hạn
 * (quá hạn → hôm nay → hạn gần → không hạn), thứ tự ổn định. `nhan(group)` = tên loại việc (`GROUP_META`).
 */
export function gopViecTheoLop<T extends ViecGopDuoc>(items: readonly T[], nhan: (group: string) => string): (T | DongGop<T>)[] {
  const theoKhoa = new Map<string, T[]>();
  for (const it of items) {
    const k = khoaGopCua(it);
    if (!k) continue;
    (theoKhoa.get(k) ?? theoKhoa.set(k, []).get(k)!).push(it);
  }
  const daDat = new Set<string>();
  const out: (T | DongGop<T>)[] = [];
  for (const it of items) {
    const k = khoaGopCua(it);
    const nhom = k ? theoKhoa.get(k)! : null;
    if (!k || !nhom || nhom.length < 2) { out.push(it); continue; }
    if (daDat.has(k)) continue;
    daDat.add(k);
    const nhanLoai = it.chonPa && !it.paCungLoai ? 'Chọn PA' : nhan(it.group);   // khoá gộp đã tách theo loại việc
    /* XEP-CHAM-TEST: lớp con của dòng Nhập điểm theo thứ tự chấm (panel nhiều lớp + "Lớp tiếp" đi theo); việc khác theo hạn. */
    const con = [...nhom].sort(it.group === 'score' ? soSanhViecCham : sapViec).map((x) => conCua(x));
    out.push(dongNhom(it, nhom, con, k, nhanLoai));
  }
  return out.sort(soSanhDongViec);   // sort ổn định: bằng nhau giữ thứ tự vào
}

/** Đợt 25d: khoá sáu điều của dòng "n HV" (lớp · loại việc · lý do · người phụ trách · khoảng hạn · Khẩn); việc đứng riêng → null. Mục (`mucCuaViec`) tách Meeting của vi phạm khỏi Meeting của SOS. */
const khoaHien = (it: ViecGopDuoc & { con?: readonly { khan?: boolean }[] | null }, homNay: string): string | null =>
  (laBcLop(it) && it.classId !== null && !it.con ? `hien:bcph:u${it.ownerId ?? 0}|${(it.contextLabel ?? '').replace(/\s+/g, '_')}|${khoangHan(it, homNay)}|${laKhan(it) ? 'khan' : ''}`   // N578: cùng kỳ, nhiều lớp → "n lớp"
    : it.classId === null || it.studentId === null || (it.con && !it.chonBuoc) || PANEL_CASE.has(it.group) || it.group === 'score' || it.group === 'mgmt' || (laChaSos(it) && !it.chonBuoc) || it.loaiBaoPh === 'chuyen_lop' || it.nhomChuyenLop ? null
    : `hien:${mucCuaViec(it)}:${it.chonBuoc ? 'chon_buoc' : it.group}:${it.classId}:u${it.ownerId ?? 0}|l${it.loaiBaoPh ?? ''}|n${tenViecDu(it).viec.replace(/\s+/g, '_')}|${khoangHan(it, homNay)}|${laKhan(it) ? 'khan' : ''}`);
/** Đợt 39a-2: danh sách của chính người chấm → mỗi tuần thi một dòng Chấm Test (nhiều lớp). Lớp vừa chấm xong đứng riêng cuối mục: dòng này không xổ nên ẩn trong nhóm là mất dấu "Xong". */
const khoaCham = (it: ViecGopDuoc, homNay: string, xong: ReadonlySet<string>): string | null =>
  (xong.has(it.key) ? null : `hien:cham:t${it.tuanThi}:u${it.ownerId ?? 0}|${khoangHan(it, homNay)}|${laKhan(it) ? 'khan' : ''}`);
/**
 * Đợt 25d (N409): các dòng ĐÃ XẾP của một mục → cùng danh sách, HV giống cả sáu điều (`khoaHien`) nằm dưới một dòng "n HV" đứng ở chỗ việc đầu tiên. Chỉ để nhìn: `con` là
 * chính các việc đó, mở và lưu riêng. Dòng nhóm chỉ mang trường mọi HV đều giống; phần khác nhau ở dòng từng HV.
 * `xong` = việc vừa xong còn đứng lại: cuối nhóm, không tính vào số và hạn; xong cả nhóm thì ra từng dòng. `gopCham` = gộp dòng Chấm Test theo tuần (`khoaCham`).
 */
export function gopDeHien<T extends ViecGopDuoc>(items: readonly T[], nhan: (group: string) => string, homNay: string, xong: ReadonlySet<string> = new Set(), gopCham = false): (T | DongGop<T>)[] {
  const khoa = items.map((it) => (gopCham && theoTuanThi(it) ? khoaCham(it, homNay, xong) : khoaHien(it, homNay)));
  const theoKhoa = new Map<string, T[]>();
  items.forEach((it, i) => { const k = khoa[i]; if (k) (theoKhoa.get(k) ?? theoKhoa.set(k, []).get(k)!).push(it); });
  return items.flatMap((it, i): (T | DongGop<T>)[] => {
    const k = khoa[i], nhom = k ? theoKhoa.get(k)! : [it];
    const chua = nhom.filter((x) => !xong.has(x.key));
    if (!k || nhom.length < 2 || !chua.length || (it.loaiBaoPh && new Set(nhom.map((x) => x.studentId)).size < 2) || (laBcLop(it) && new Set(nhom.map((x) => x.classId)).size < 2)) return [it];   // N572: hai việc báo PH của một HV là hai dòng, không "1 HV · 2 việc"
    if (nhom[0] !== it) return [];
    const chung = { ...Object.fromEntries(Object.entries(it).filter(([ten, gt]) => nhom.every((x) => (x as Record<string, unknown>)[ten] === gt))), key: k } as T;
    /* Việc đang tạm dừng ("Chờ GV sửa") không quyết hạn của nhóm khi còn việc đang chạy. */
    const chay = chua.filter((x) => !x.choGvSua);
    const som = (chay.length ? chay : chua).map((x) => ({ ...x, ...hanHien(x) })).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || (a.gio ?? '99').localeCompare(b.gio ?? '99'))[0];
    const con = [...chua, ...nhom.filter((x) => xong.has(x.key))].map((x) => conCua(x));
    return [{ ...dongNhom(chung, chua, con, k, it.chonBuoc ? t('Chọn bước SOS') : nhan(it.group)), due: som.due, gio: som.gio, gopHien: true,
      kyNang: nhom.every((x) => `${x.kyNang}` === `${it.kyNang}`) ? it.kyNang : undefined }];   // kỹ năng: giống hết mới lên dòng nhóm (không hợp)
  });
}

/* MOCKUP-1111 màn 1 (dải Việc của tôi hồ sơ lớp) — mockup v8: tên kỹ năng trong ô việc viết tắt "L · R" — ô một dòng. */
const TAT: Record<string, string> = { 'Writing Task 1': 'W1', 'Writing Task 2': 'W2', Listening: 'L', Reading: 'R', Writing: 'W', Speaking: 'S' };
const gonKyNang = (s: string) => s.replace(/Writing Task [12]|Listening|Reading|Writing|Speaking/g, (k) => TAT[k]).replace(/, /g, ' · ');

/**
 * Tách tiêu đề việc thành TÊN VIỆC (động từ, giữ đủ) + PHẦN PHỤ (em nếu việc của một em · kỹ năng · số + đơn vị; cắt "…" trước).
 * Bỏ mã lớp (đang ở chính lớp đó). Nhập điểm: tên = nhãn hành động, phần phụ = kỹ năng · n bài.
 */
export function tachViec(it: { tieuDe: string; actionLabel: string; group: string; studentId: number | null; studentName: string; classCode: string | null; soBai?: number }): { ten: string; phu: string } {
  const tieuDe = dich(it.tieuDe);
  const hd = dich(it.actionLabel);
  if (it.group === 'score' && tieuDe.startsWith(hd)) {
    const kn = gonKyNang(tieuDe.slice(hd.length).trim());
    const em = it.studentId !== null ? it.studentName : '';
    return { ten: hd, phu: [em, kn, it.soBai ? t('{soBai} bài', { soBai: it.soBai }) : ''].filter(Boolean).join(' · ') };
  }
  const [ten, ...con] = tieuDe.split(' · ');
  const em = it.studentId !== null ? con.find((x) => x.startsWith(it.studentName)) ?? it.studentName : '';
  const phu = con.filter((x) => x !== it.classCode && x !== em).map(gonKyNang);
  return { ten, phu: [em, ...phu].filter(Boolean).join(' · ') };
}

/** YT-3 (N91 một mô hình): dòng việc chính "SOS · {HV}" (`sos_cha:{lượt}`). */
export const laChaSos = (it: { key?: unknown }): boolean => String(it.key ?? '').startsWith('sos_cha:');
type ViecSos = { key: string; ownerId: number | null; attemptId?: number | null; chaSos?: number; ten?: string; tieuDe: string; con?: unknown; studentId?: number | null; phoiHopId?: number | null; /** N282 */ xuLyId?: number | null };
/** N139: việc con SOS của người KHÁC người giữ việc chính (phần Meeting, việc TVV phối hợp, việc con đã giao) — gộp vào dòng SOS của HV khi dòng đó có trong danh sách ("Tất cả" / "Của GV"). */
const laConSosNguoiKhac = (x: ViecSos): boolean => (x.key.startsWith('meeting_') && x.xuLyId == null) || x.key.startsWith('phoi_hop_viec:') || x.phoiHopId != null;
/**
 * YT-3 (N91): lồng việc con Phối hợp SOS (`phoi_hop_viec:` có `chaSos` = lượt) vào dòng việc chính `sos_cha:{lượt}` CÙNG người giữ — `con` của dòng (đếm theo việc con —
 * `donViDem`, không nhân đôi). Không thấy việc chính (đã Hoàn thành tay, khác người giữ) → việc con đứng riêng. Dòng việc chính là BẢN SAO (danh sách phẳng giữ nguyên).
 * MỘT hàm cho Công việc (`dungDong`), hồ sơ lớp máy chủ (`viecTheoEm`) và web (`viecLopTuDong`).
 */
export function longViecConSos<T extends ViecSos>(ds: readonly T[]): T[] {
  const cha = new Set(ds.filter(laChaSos).map((x) => `${x.attemptId}|${x.ownerId}`));
  if (!cha.size) return [...ds];
  /* N139 (chủ SP 03/12): MỘT HV × lượt SOS = MỘT dòng — việc con của người khác (Meeting, TVV, việc đã giao) cùng HV cũng gộp vào dòng SOS (không hiện, `con` để đếm "Bạn"). */
  const chaHv = new Map(ds.filter(laChaSos).map((x) => [x.studentId, `${x.attemptId}|${x.ownerId}`] as const));
  const con = new Map<string, ConGop<T>[]>();
  const out = ds.filter((x) => {
    if (laChaSos(x)) return true;
    const k = x.key.startsWith('phoi_hop_viec:') && x.chaSos != null && cha.has(`${x.chaSos}|${x.ownerId}`) ? `${x.chaSos}|${x.ownerId}`
      : x.studentId != null && laConSosNguoiKhac(x) ? chaHv.get(x.studentId) : undefined;
    if (!k) return true;
    (con.get(k) ?? con.set(k, []).get(k)!).push({ ...x, conTen: x.ten ?? x.tieuDe, conPhu: '' });
    return false;
  });
  return out.map((x) => { const c = laChaSos(x) ? con.get(`${x.attemptId}|${x.ownerId}`) : undefined; return c?.length ? { ...x, con: c } : x; });
}
/** Dòng Chấm Test → từng việc của máy chủ: dòng nhiều lớp chứa dòng lớp, dòng lớp chứa các loại bài cùng tuần. */
export const laCham = <T extends { con?: readonly T[] | null }>(d: T): T[] => (d.con?.length ? d.con.flatMap((x) => laCham(x)) : [d]);
/** Dòng → việc (lá): dòng gộp thay bằng `con`; việc chính SOS giữ CẢ dòng (không `con`) + việc con (YT-3). */
export const laCuaDong = <T extends { key?: unknown; con?: readonly T[] | null }>(d: T): T[] => (d.con?.length ? (laChaSos(d) ? [{ ...d, con: undefined }, ...d.con] : [...d.con]) : [d]);
