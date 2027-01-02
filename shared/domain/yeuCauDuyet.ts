/**
 * HỘP CHỜ DUYỆT (PR-DUYET, đặc tả §5.5, §7.6, Q27-3) — luật thuần dùng chung máy chủ và giao diện.
 *
 * Mọi thứ "ai đó xin Quản lý quyết" là MỘT thẻ trong bảng `yeu_cau_duyet`, hiện ở MỘT hộp (Công việc › Chờ duyệt).
 * Loại thẻ là một mảng: PR sau (SOS, YT4, LT2…) chỉ thêm khoá vào CUỐI `LOAI_YEU_CAU` + một dòng `LOAI_YC_META`.
 */
import { boDau } from '../huongDan/kieu.ts';
import { hanDuyetNgay, hanGiuPaGvNgay, hanTheoNgay, HAN_DUYET_NGAY } from './cases.ts';
import type { TrangThai } from './trangThai.ts';
import { t } from '../i18n/index.ts';
import { CHU_TOI_THIEU } from './khac.ts';
import type { DiemHv } from './diemDong.ts';
import { mucHan } from './hienThiNgay.ts';
import { addDaysIso } from './sos.ts';
import { hanTruocTuanVao } from './baoPhTvv.ts';

export const PHAN_LOAI = ['hoc-thuat', 'y-thuc', 'lich-thi', 'thong-tin-hv', 'bao-len', 'cong-viec'] as const;
export type PhanLoai = (typeof PHAN_LOAI)[number];
export const PHAN_LOAI_LABEL: Record<PhanLoai, string> = {
  'hoc-thuat': t('Học thuật'), 'y-thuc': t('Ý thức'), 'lich-thi': t('Dời lịch Test'), 'thong-tin-hv': t('Thông tin HV'), 'bao-len': t('Báo Head'), 'cong-viec': t('Công việc'),
};

/**
 * Mỗi PR thêm khoá của mình VÀO CUỐI mảng này (SOS: 'khong_theo_doi'; YT4: 'y_thuc' + 'bao_len_y_thuc'; CT: 'de_xuat_chuyen_lop', 'bao_len_ban_giao',
 * 'bao_len_chua_lenh'; LT2: 'ke_hoach_bo_tro', 'bao_len_mini_test', 'bao_len_cuoi_khoa' — thẻ "Quyết định Cuối khoá" đã bỏ theo Q30-3).
 */
export const LOAI_YEU_CAU = ['de_xuat_pa', 'xin_y_kien', 'lich_thi', 'sua_thong_tin', 'bao_len_nguyen_nhan', 'khong_theo_doi', 'y_thuc', 'bao_len_y_thuc', 'de_xuat_chuyen_lop', 'bao_len_ban_giao', 'bao_len_chua_lenh', 'ke_hoach_bo_tro', 'bao_len_mini_test', 'bao_len_cuoi_khoa', 'thu_hoi_y_thuc', 'xin_xoa', 'giu_pa_gv', 'sua_khai_bac', 'doi_han', 'bo_phoi_hop', 'bo_buoc_sos', 'ket_thuc_pa', 'ket_thuc_case'] as const;
export type LoaiYeuCau = (typeof LOAI_YEU_CAU)[number];

/**
 * OV-7a (chủ SP 13/10): loại thẻ NGƯỜI GỬI còn Sửa / Rút được khi Quản lý chưa trả lời — máy chủ (`khiSua` / `khiRut` của loại) và giao diện
 * (nút Sửa… / Rút trên thẻ) đọc CÙNG danh sách này. Rút = thẻ `tu_dong` lý do "Người gửi đã rút", không chuông.
 */
export const LOAI_NGUOI_XIN_SUA: readonly LoaiYeuCau[] = ['sua_thong_tin', 'de_xuat_chuyen_lop', 'khong_theo_doi', 'y_thuc', 'thu_hoi_y_thuc'];
export const LY_DO_RUT = t('Người gửi đã rút');
/** N434: người khác (Head) Khôi phục hết các bước của thẻ "Bỏ bước SOS". */
export const LY_DO_KHOI_PHUC_BUOC = t('Bước đã được khôi phục');
/** N334: dấu `loi_tu_duyet` của thẻ Head đã duyệt hoặc web tự duyệt rồi Head huỷ — thẻ chờ Head trả lời lại, không tự duyệt nữa (kể cả khi người gửi sửa). */
export const HEAD_DA_HUY = t('Head đã huỷ');
/** N170: thẻ "Đề nghị bỏ bước" gửi TRƯỚC ngày áp dụng N334 mà quá hạn duyệt → tự đóng; GVCN nhận chuông như bị từ chối với câu này. Thẻ gửi sau: bỏ bước theo người gửi. */
export const LY_DO_HET_HAN_BO = t('Hết hạn duyệt, bước chạy lại');
/** N70: thẻ sửa cấp bậc tự đóng vì bậc khai đã khác lúc gửi (Head / Quản trị vừa sửa thẳng) — ở shared để `loaiYeuCau.ts` ↔ `yThuc/xuLy.ts` không đọc hằng của nhau lúc nạp (vòng import). */
export const LY_DO_SUA_KHAI_LECH = t('Bậc đã đổi sau lúc gửi — gửi lại nếu vẫn cần sửa');
/** Head quá hạn duyệt → thẻ vi phạm tự chốt theo GVCN (`quetYThucHetHan`); `chotYeuCau` so lý do này để không gửi tin thứ hai (N279 ④). */
export const LY_DO_TU_CHOT_Y_THUC = t('Quá hạn Head chưa duyệt — giữ quyết định GVCN');

/** N334: quá hạn mà Head (người giao) chưa trả lời → làm theo người gửi; thẻ `duyet` không có người duyệt, câu này ở `tra_loi`. */
export const LY_DO_TU_DUYET = t('Tự duyệt vì quá hạn');
/** Giữ PA của GV khi Head quá hạn trả lời (`sosAuto.ts`) — cùng nhãn "Tự duyệt · quá hạn". */
export const LY_DO_TU_CHOT_PA = t('Quá hạn Head chưa trả lời — chốt theo PA của GV');

/** `da_tra_loi` chỉ của Xin ý kiến; `tu_dong` = hệ thống tự đóng (đối tượng không còn ý nghĩa). */
export const TRANG_THAI_YC = ['cho', 'duyet', 'tu_choi', 'tu_dong', 'da_tra_loi'] as const;
export type TrangThaiYc = (typeof TRANG_THAI_YC)[number];

/** Báo QL = 'nhac' (K1-57: không duyệt, chỉ nhắc) · Xin ý kiến = 'tra-loi' (T64) · còn lại Duyệt/Từ chối. */
export type KieuNut = 'duyet-tu-choi' | 'tra-loi' | 'nhac';

export type LoaiYcMeta = {
  phanLoai: PhanLoai;
  nhan: string;
  kieuNut: KieuNut;
  /** Hạn duyệt mặc định (ngày, tính cả ngày gửi — M-16). `null` = hạn do luồng nguồn truyền vào (hoặc không có). */
  hanNgay: number | null;
  /** QTV2-HAN: hạn lấy từ "QL trả lời Chờ duyệt" ở Hạn mặc định (bản tại ngày gửi); `hanNgay` = bản gốc. */
  theoCauHinh?: true;
  /** Duyệt hàng loạt được (chỉ khi đang lọc đúng một loại). */
  hangLoat: boolean;
};

export const LOAI_YC_META: Record<LoaiYeuCau, LoaiYcMeta> = {
  de_xuat_pa: { phanLoai: 'hoc-thuat', nhan: t('Đề xuất PA'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: true },
  xin_y_kien: { phanLoai: 'hoc-thuat', nhan: t('Xin ý kiến'), kieuNut: 'tra-loi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  lich_thi: { phanLoai: 'lich-thi', nhan: t('Dời lịch Test lần 2'), kieuNut: 'duyet-tu-choi', hanNgay: null, hangLoat: true },
  sua_thong_tin: { phanLoai: 'thong-tin-hv', nhan: t('Đề xuất sửa'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  bao_len_nguyen_nhan: { phanLoai: 'bao-len', nhan: t('Case quá hạn xác nhận'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  /* PR-SOS (S4-5, T23): GVBM xin không theo dõi Case SOS chờ nguyên nhân — Quản lý duyệt trong 5 ngày. */
  khong_theo_doi: { phanLoai: 'hoc-thuat', nhan: t('Không cần theo dõi'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* PR-YT4 (V4-9, V4-10): Meeting CX/GĐCN · WL 3 · Đình chỉ · Khác — QL duyệt trong 5 ngày. */
  y_thuc: { phanLoai: 'y-thuc', nhan: t('Xử lý vi phạm'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* PR-YT4 (V4-4, V4-5, K3-37, Q9): một thẻ mỗi em — không duyệt, QL biết và nhắc. */
  bao_len_y_thuc: { phanLoai: 'bao-len', nhan: t('Ý thức quá hạn'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  /* PR-CT (Q30-1, Q30-2, Q30-4): GVCN đề xuất chuyển lớp (5 ngày) · Báo QL bàn giao quá hạn 3 ngày (một thẻ mỗi lớp nguồn) · Báo QL lớp hết khoá còn em chưa có lệnh. */
  de_xuat_chuyen_lop: { phanLoai: 'thong-tin-hv', nhan: t('Đề xuất chuyển lớp'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  bao_len_ban_giao: { phanLoai: 'bao-len', nhan: t('Bàn giao quá hạn'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  bao_len_chua_lenh: { phanLoai: 'bao-len', nhan: t('Lớp hết khoá · chưa có quyết định chuyển lớp'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  /* PR-LT2a (T54, M-05): kế hoạch bài giảng PA bổ trợ Giữa khoá. PR-CT2: CHỈ ĐỌC LỊCH SỬ — không còn đường tạo; duyệt / từ chối → 409. */
  ke_hoach_bo_tro: { phanLoai: 'hoc-thuat', nhan: t('Kế hoạch bổ trợ'), kieuNut: 'duyet-tu-choi', hanNgay: 3, hangLoat: false },
  /* PR-LT2b (M-05, T76): Mini Test dưới 70% — QL xử lý case-by-case. Bài Cuối khoá dời quá tuần cuối khoá (K4-23) — QL biết và nhắc. */
  bao_len_mini_test: { phanLoai: 'bao-len', nhan: t('Mini Test chưa đạt'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  bao_len_cuoi_khoa: { phanLoai: 'bao-len', nhan: t('Final Test dời quá hạn'), kieuNut: 'nhac', hanNgay: null, hangLoat: false },
  /* LUAT-5 (luật 5, 21/10): GVCN xin thu hồi một lần xử lý đã lưu — lý do bắt buộc, QL duyệt trong 5 ngày. */
  thu_hoi_y_thuc: { phanLoai: 'y-thuc', nhan: t('Thu hồi xử lý vi phạm'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* N37 (chủ SP 05/11): GV xin xoá Case SOS / PA theo quy chế (MỘT loại, đối tượng Case hoặc PA) — QL duyệt thì vào Thùng rác. */
  xin_xoa: { phanLoai: 'hoc-thuat', nhan: t('Xin xoá'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* SOS-TAM-PA (chủ SP 11/11): GV giữ PA của mình khác PA quy chế lúc SOS chốt — QL duyệt trong hết ngày gửi + `giu_pa_gv.ngay` (Hạn mặc định, gốc 3; `hanDuyetMacDinh` tính riêng), quá hạn máy chốt theo GV. */
  giu_pa_gv: { phanLoai: 'hoc-thuat', nhan: t('PA khác quy chế'), kieuNut: 'duyet-tu-choi', hanNgay: 4, hangLoat: false },
  /* N70 (chủ SP 24/11): GVCN SỬA bậc đã khai — một thẻ đang chờ mỗi em (đối tượng `hoc_vien_khai_bac` = em); hạn + hết hạn như thẻ Ý thức (máy chốt theo GVCN — chủ SP 24/11 chốt "N70: tự áp theo GVCN"). */
  sua_khai_bac: { phanLoai: 'y-thuc', nhan: t('Sửa cấp bậc vi phạm'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* N119 (chủ SP 02/12): người NHẬN việc qua giao tay đề nghị hạn mới (hạn + lý do) — Head chi nhánh duyệt thì hạn đổi; hạn thẻ như thẻ khác. */
  doi_han: { phanLoai: 'cong-viec', nhan: t('Đề nghị đổi hạn'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* N170 (chủ SP 08/12): GVCN đề nghị bỏ một bước Phối hợp SOS hệ thống sinh — Head chi nhánh (QT) duyệt trong 3 ngày (tính cả ngày gửi); quá hạn = bỏ theo người gửi (N334). */
  bo_phoi_hop: { phanLoai: 'cong-viec', nhan: t('Đề nghị bỏ bước'), kieuNut: 'duyet-tu-choi', hanNgay: 3, hangLoat: false },
  bo_buoc_sos: { phanLoai: 'cong-viec', nhan: t('Bỏ bước SOS'), kieuNut: 'duyet-tu-choi', hanNgay: 3, hangLoat: false },   // N434: bước GVCN bỏ lúc mở tuyến
  /* Đợt 39b (N494): GV, GVCN xin kết thúc PA (form Kết quả PA, "Kết thúc sớm…") — PA chạy tới khi Head duyệt; quá hạn = theo người gửi (N334). */
  ket_thuc_pa: { phanLoai: 'hoc-thuat', nhan: t('Kết thúc PA'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
  /* Đợt 54 (N517 ②): GV, GVCN chốt Case lúc còn PA đang chạy — Case, PA giữ nguyên tới khi Head duyệt; quá hạn = theo người gửi (N334). */
  ket_thuc_case: { phanLoai: 'hoc-thuat', nhan: t('Chốt Case'), kieuNut: 'duyet-tu-choi', hanNgay: HAN_DUYET_NGAY, theoCauHinh: true, hangLoat: false },
};

export function laPhanLoai(x: unknown): x is PhanLoai {
  return typeof x === 'string' && (PHAN_LOAI as readonly string[]).includes(x);
}

/** Hạn duyệt mặc định của một loại, tính từ ngày gửi (cả ngày gửi). `null` khi loại không có hạn mặc định. */
export function hanDuyetMacDinh(loai: LoaiYeuCau, ngayXin: string): string | null {
  const m = LOAI_YC_META[loai];
  const n = loai === 'giu_pa_gv' ? hanGiuPaGvNgay(ngayXin.slice(0, 10)) + 1 : m.theoCauHinh ? hanDuyetNgay(ngayXin.slice(0, 10)) : m.hanNgay;
  return n ? hanTheoNgay(ngayXin.slice(0, 10), n) : null;
}
/** N333: thẻ Đề xuất chuyển lớp — sớm hơn trong hai mốc: hạn duyệt mặc định · Chủ nhật trước tuần GVCN chọn (chưa chọn / "Ngay hôm nay" → mặc định). */
export function hanDuyetChuyenLop(tuan: string | null, ngayXin: string): string {
  const han = hanDuyetMacDinh('de_xuat_chuyen_lop', ngayXin)!;
  const cn = tuan && tuan > ngayXin ? hanTruocTuanVao(tuan, ngayXin, 0) : han;
  return cn < han ? cn : han;
}

export type KhoaChip = 'tat-ca' | PhanLoai;
/** Số thẻ trên từng chip — đủ 6 khoá kể cả số 0 (Q12: chip đứng cố định). */
export function demChip(ds: readonly { phanLoai: PhanLoai }[]): Record<KhoaChip, number> {
  const kq = { 'tat-ca': ds.length } as Record<KhoaChip, number>;
  for (const k of PHAN_LOAI) kq[k] = 0;
  for (const x of ds) kq[x.phanLoai] += 1;
  return kq;
}

/** PR-GVb (D01/Q-B): trần một lần duyệt / nhắc hàng loạt — máy chủ (`duyetNhieu`, `nhacNhieu`) và web cùng đọc. */
export const TRAN_HANG_LOAT = 50;

/** PR-GVb (J5b, Q-D 02/10): thẻ QL phải quyết (Duyệt/Từ chối, Trả lời) · thẻ chỉ để QL nhắc (Báo QL, tab Nhắc việc — PR-NV). */
export type NhomHop = 'can-quyet' | 'de-biet';
export function nhomCuaLoai(loai: string): NhomHop {
  return (LOAI_YC_META as Record<string, LoaiYcMeta>)[loai]?.kieuNut === 'nhac' ? 'de-biet' : 'can-quyet';
}
/** Phân loại có ít nhất một loại thẻ phải quyết — chip của tab Chờ duyệt. */
export const PHAN_LOAI_CAN_QUYET: readonly PhanLoai[] = PHAN_LOAI.filter((k) =>
  LOAI_YEU_CAU.some((l) => LOAI_YC_META[l].phanLoai === k && LOAI_YC_META[l].kieuNut !== 'nhac'));

/**
 * MỘT HÀM ĐẾM cho mọi con số của hộp (chip, badge Công việc, dải Tổng quan). PR-GVb (J5b): `tong` = thẻ PHẢI QUYẾT (= chip "Tất cả" của tab
 * Chờ duyệt = số dòng có nút Duyệt/Trả lời) · `deBiet` = thẻ tab Nhắc việc, KHÔNG cộng vào badge · `baoLen` giữ cho tương thích (= deBiet).
 */
export function demHop(ds: readonly { loai: string; phanLoai: PhanLoai; hanDuyet: string | null }[], homNay: string) {
  const quyet = ds.filter((x) => nhomCuaLoai(x.loai) === 'can-quyet');
  const biet = ds.filter((x) => nhomCuaLoai(x.loai) === 'de-biet');
  const qua = (x: { hanDuyet: string | null }) => !!x.hanDuyet && x.hanDuyet < homNay;
  const chip = demChip(quyet);
  /* PR-TB3: `homNay` = thẻ phải quyết hạn ĐÚNG hôm nay — dòng Chờ duyệt ở tab Hôm nay của Nhắc việc (quá hạn → Muộn). */
  /* N349: `ganHan` = thẻ phải quyết hạn trong 3 ngày, cùng mốc vàng của ngày hạn trên dòng. */
  return { chip, tong: quyet.length, quaHan: quyet.filter(qua).length, ganHan: quyet.filter((x) => !!x.hanDuyet && mucHan(x.hanDuyet, homNay) === 'sap').length, homNay: quyet.filter((x) => x.hanDuyet === homNay).length,
    /* N362: `toi` = còn hạn, từ mai tới ngày thứ 7 — cùng khoảng "Sắp tới" của `chiaNhacViec`. */
    toi: quyet.filter((x) => !!x.hanDuyet && x.hanDuyet > homNay && x.hanDuyet <= addDaysIso(homNay, 6)).length, deBiet: biet.length, deBietQuaHan: biet.filter(qua).length, baoLen: biet.length };
}

type ChonDuoc = { id: number; loai: string; hangLoat: boolean };
/** Bấm ô chọn một thẻ: chỉ loại `hangLoat`; khác loại với thẻ đang chọn → bắt đầu lại; không quá `TRAN_HANG_LOAT`. */
export function chonMot<T extends ChonDuoc>(ds: readonly T[], chon: ReadonlySet<number>, id: number, v: boolean): Set<number> {
  const the = ds.find((x) => x.id === id);
  if (!the || !the.hangLoat) return new Set(chon);
  const loaiDang = ds.find((x) => chon.has(x.id))?.loai ?? null;
  const next = new Set(loaiDang && loaiDang !== the.loai ? [] : chon);
  if (!v) { next.delete(id); return next; }
  if (next.size >= TRAN_HANG_LOAT) return next;
  next.add(id);
  return next;
}
/** "Chọn hết n": mọi thẻ đang chờ CÙNG loại (theo thứ tự danh sách), tối đa `TRAN_HANG_LOAT`. */
export function chonHet<T extends ChonDuoc & { trangThai: string }>(ds: readonly T[], loai: string): Set<number> {
  return new Set(ds.filter((x) => x.loai === loai && x.hangLoat && x.trangThai === 'cho').slice(0, TRAN_HANG_LOAT).map((x) => x.id));
}

/** N362 mục 11: "Đề xuất PA" từ chối chung một lý do chỉ khi các thẻ cùng kỹ năng (Writing 1 / 2 = Writing) và cùng lớp; loại khác không đổi. Máy chủ và nút dùng chung. */
export function tuChoiChungDuoc(ds: readonly { loai: string; lopId: number | null; duLieu?: { kyNang?: unknown } | null }[]): boolean {
  if (ds[0]?.loai !== 'de_xuat_pa') return true;
  return new Set(ds.map((x) => `${String(x.duLieu?.kyNang ?? '').replace(/^writing.*/, 'writing')}|${x.lopId ?? ''}`)).size === 1;
}

/** Kết quả hàng loạt một câu: "Đã duyệt 7/9 — 2 không có quyền". Lý do gom theo mã (PR-GVb G7). */
/** Lỗi "thẻ đã được xử lý" (người khác chốt trước / thẻ chết tự đóng — máy chủ `quyetDinh`): web báo trung tính, không đỏ (chủ SP 07/11, mục 7). */
/** PR-05 (B1-16): câu mới ghi người + lúc ("đã được A duyệt lúc …", `details.daXuLy`) — vẫn là "đã có người xử lý". */
export const laDaXuLy = (e: { status?: number; message?: string; details?: { daXuLy?: unknown } } | null | undefined): boolean =>
  e?.status === 400 && (!!e.details?.daXuLy || /đã được xử lý|^Yêu cầu này đã được .+ lúc /.test(e.message ?? ''));
export function tomTatKetQuaHangLoat(viec: 'duyet' | 'tu-choi', ok: number, loi: readonly { ma: number; loi: string }[]): string {
  const dong = viec === 'duyet' ? t('duyệt') : t('từ chối');
  const dau = t('Đã {dong} {ok}/{x}', { dong, ok, x: ok + loi.length });
  if (!loi.length) return dau;
  const nhom: [string, number][] = [
    [t('không có quyền'), loi.filter((l) => l.ma === 403).length],
    [t('đã có người xử lý'), loi.filter((l) => laDaXuLy({ status: l.ma, message: l.loi })).length],
    [t('không còn'), loi.filter((l) => l.ma === 404).length],
  ];
  /* PR-NV: hết giờ giữa chừng (503) — nói cuối, kèm việc cần làm (chủ sản phẩm 05/10: "20 chưa nhắc, bấm lại"). */
  const chuaKip = loi.filter((l) => l.ma === 503).length;
  const khac = loi.length - chuaKip - nhom.reduce((s, [, n]) => s + n, 0);
  if (khac) nhom.push([t('lỗi khác'), khac]);
  if (chuaKip) nhom.push([t('chưa {dong}, bấm lại', { dong }), chuaKip]);
  return `${dau} — ${nhom.filter(([, n]) => n > 0).map(([c, n]) => `${n} ${c}`).join(', ')}`;
}

/**
 * Thứ tự thẻ: quá hạn → hạn gần → không hạn; cùng hạn: gửi trước đứng trước.
 * Hạn là ngày ISO nên so chuỗi đã đúng — thẻ quá hạn có hạn sớm nhất, tự đứng đầu.
 */
export function sapThe<T extends { hanDuyet: string | null; taoLuc: string }>(ds: readonly T[]): T[] {
  return [...ds].sort((a, b) => {
    if (a.hanDuyet !== b.hanDuyet) {
      if (!a.hanDuyet) return 1;
      if (!b.hanDuyet) return -1;
      return a.hanDuyet < b.hanDuyet ? -1 : 1;
    }
    return a.taoLuc < b.taoLuc ? -1 : a.taoLuc > b.taoLuc ? 1 : 0;
  });
}

/** QL tự gửi rồi tự duyệt (Q-D). Người xin `null` = hệ thống (Báo QL) → không bao giờ là tự duyệt. */
export type VaiNguoiXin = 'GVCN' | 'GVBM' | 'TVV' | 'Head';

export function laTuDuyet(nguoiXin: number | null, nguoiDuyet: number): boolean {
  return nguoiXin !== null && nguoiXin === nguoiDuyet;
}

/** Đường tới đúng thẻ: người duyệt → Công việc › Chờ bạn duyệt (AUDIT-UI B6; Báo QL → lọc "Báo QL"), người xin → Yêu cầu của tôi. */
export function duongThe(id: number, vai: 'duyet' | 'nguoi-xin' | 'de-biet'): string {
  /* PR-GVb (J5b): thẻ Báo QL — bộ lọc `xem=de-biet` (mã giữ cho link cũ). */
  if (vai === 'de-biet') return `/cong-viec?nhom=duyet&xem=de-biet&the=${id}`;
  return vai === 'duyet' ? `/cong-viec?nhom=duyet&the=${id}` : `/cong-viec/yeu-cau?the=${id}`;
}

/** Trạng thái thẻ → nhãn chung §7.3 (`NhanTrangThai`) + chữ riêng của hộp. */
export function nhanTrangThaiYc(tt: TrangThaiYc, tuDuyet = false): { t: TrangThai; chu: string } {
  switch (tt) {
    case 'cho': return { t: 'cho-duyet', chu: t('Chờ duyệt') };
    case 'duyet': return { t: 'xong', chu: tuDuyet ? t('Đã duyệt · tự duyệt') : t('Đã duyệt') };
    case 'da_tra_loi': return { t: 'xong', chu: t('Đã trả lời') };
    /* PR-GVb (chủ sản phẩm 03/10): Bị từ chối = người xin phải làm lại → kiểu Cần làm ở mọi nơi. */
    case 'tu_choi': return { t: 'can-lam', chu: t('Bị từ chối') };
    case 'tu_dong': return { t: 'da-huy', chu: t('Tự đóng') };
  }
}

/** N406 ③: HV có từ hai lần xử lý cùng chờ duyệt → mỗi thẻ thêm ngày gửi + vài chữ đầu của lý do. Thẻ khác không có trong Map. */
export function phanBietLan(ds: readonly Pick<TheYeuCauDto, 'id' | 'loai' | 'trangThai' | 'hocVienId' | 'taoLuc' | 'lyDo'>[]): Map<number, { luc: string; lyDo: string }> {
  const cho = ds.filter((y) => y.loai === 'y_thuc' && y.trangThai === 'cho' && y.hocVienId != null);
  return new Map(cho.filter((y) => cho.some((x) => x.id !== y.id && x.hocVienId === y.hocVienId)).map((y) => {
    const chu = (y.lyDo ?? '').trim().split(/\s+/).filter(Boolean);
    return [y.id, { luc: y.taoLuc, lyDo: chu.slice(0, 6).join(' ') + (chu.length > 6 ? '…' : '') }];
  }));
}

/** N334: nhãn của MỘT thẻ — thẻ web tự làm theo người gửi vì quá hạn (không ai duyệt) ghi "Tự duyệt · quá hạn", khác "Đã duyệt · tự duyệt" (Head duyệt yêu cầu của mình). */
export const tuLamTheoNguoiGui = (y: Pick<TheYeuCauDto, 'trangThai' | 'nguoiDuyet' | 'lyDoDong'>): boolean =>
  y.trangThai === 'duyet' ? !y.nguoiDuyet : y.trangThai === 'tu_dong' && (y.lyDoDong === LY_DO_TU_CHOT_Y_THUC || y.lyDoDong === LY_DO_TU_CHOT_PA);
export function nhanThe(y: Pick<TheYeuCauDto, 'trangThai' | 'tuDuyet' | 'nguoiDuyet' | 'lyDoDong'>): { t: TrangThai; chu: string } {
  return tuLamTheoNguoiGui(y) ? { t: 'xong', chu: t('Tự duyệt · quá hạn') } : nhanTrangThaiYc(y.trangThai, y.tuDuyet);
}

/**
 * 42c (N495 ⑪): thẻ theo trường, một khung cho mọi loại. `ht` hiện tại, `dn` đề nghị (phần tử đầu là dòng đậm; dòng "Nhãn: giá trị" web tách nhãn),
 * `lyDo` một đoạn chữ hoặc cặp tên và lý do, `khongTraLoi` hết hạn mà chưa ai trả lời thì sao (`null` = thẻ không còn chờ).
 */
export type TruongYeuCau = {
  ht: string[]; dn: string[]; nhanHt?: string; nhanDn?: string;
  lyDo: string | [string, string][] | null; canCu: [string, string][];
  duyetThi: string | null; tuChoiThi: string | null; khongTraLoi: string | null;
};

/** Một thẻ như máy chủ trả cho giao diện (`GET /yeu-cau`). Chữ đã dựng sẵn — giao diện không tự ghép từ mã. */
export type TheYeuCauDto = {
  id: number;
  /** Id đối tượng gốc (đề nghị dời, PA…) — PR-XLMT: hồ sơ Mock tìm đúng thẻ Lịch thi của một đề nghị dời. */
  doiTuongId?: number | null;
  loai: LoaiYeuCau;
  nhanLoai: string;
  phanLoai: PhanLoai;
  nhanPhanLoai: string;
  kieuNut: KieuNut;
  hangLoat: boolean;
  tieuDe: string;
  /** Ngữ cảnh ngắn sau học viên · lớp (ví dụ "MT2"). */
  phu: string | null;
  dong: string[];
  neuDuyet: string | null;
  truong: TruongYeuCau;
  /** Đường "Mở" (hồ sơ HV / Ngăn Case / trang lượt thi). */
  mo: string | null;
  hocVienId: number | null;
  hocVien: string | null;
  lopId: number | null;
  lop: string | null;
  nguoiXinId: number | null;
  /** `null` = hệ thống (Báo QL). */
  nguoiXin: string | null;
  /** [XM] #939: vai người gửi với em / lớp của thẻ (máy chủ gắn trong câu đọc tên). */
  vaiNguoiXin: VaiNguoiXin | null;
  nguoiDuyet: string | null;
  lyDo: string | null;
  lyDoTuChoi: string | null;
  traLoi: string | null;
  lyDoDong: string | null;
  hanDuyet: string | null;
  /** N334: thẻ đang chờ, hết hạn mà người này chưa trả lời thì web làm theo yêu cầu. `null` = loại không tự duyệt / thẻ gửi trước ngày áp dụng / đã xử lý. */
  tuDuyetHet: 'Head' | 'Người giao' | null;
  /** N334: hết hạn mà chưa làm theo được — lý do (thẻ vẫn chờ). */
  loiTuDuyet: string | null;
  trangThai: TrangThaiYc;
  tuDuyet: boolean;
  taoLuc: string;
  xuLyLuc: string | null;
  duLieu: Record<string, unknown> | null;
  /** N353 (chỉ "Yêu cầu của tôi"): bị từ chối còn phải làm — trong 30 ngày, chưa gửi lại; cùng luật số ở cột mục (`cuaToiTuChoi`). */
  conViec?: boolean;
  /** PR-LUI-a2: tab Đã xử lý — Quản lý huỷ được quyết định này (loại có đường đảo, quyết hôm nay, nguồn chưa chạy). */
  coTheHuy?: boolean;
  /** Thẻ Xin ý kiến đã trả lời mà người xem được sửa câu trả lời (cùng quyền duyệt thẻ). */
  suaTraLoiDuoc?: boolean;
  /** PANEL-MC (DUYET-QL, chỉ tab Chờ duyệt): SOS hiện tại của em (`latestAttempts`, như chỉ số SOS hiện tại; null = không em / không SOS) — chip ở dòng thẻ. */
  sos?: { muc: number; tam: boolean; kyNang: string[] } | null;
  /** PANEL-MC: dòng điểm lượt gần nhất của em — bối cảnh trong panel duyệt. */
  diemHv?: DiemHv | null;
  /** PANEL-MC: số dòng nhật ký của thẻ (thẻ + đối tượng gốc + Case của PA) — "Lịch sử · n"; mở bằng `GET /lich-su?loai=yeu-cau&id=`. */
  soLichSu?: number;
};

/* 42c: loại mà Hiện tại / Đề nghị đã nói đủ vế sau của tiêu đề ("· MB FT 102 · từ W1 OCT") → tên thẻ chỉ còn việc. */
const VE_TRUNG: ReadonlySet<LoaiYeuCau> = new Set(['xin_y_kien', 'xin_xoa', 'y_thuc', 'sua_khai_bac', 'sua_thong_tin', 'de_xuat_chuyen_lop', 'bo_phoi_hop', 'bo_buoc_sos'] as LoaiYeuCau[]);
/** 42c: tên thẻ ở đầu khung và ở dòng: việc, rồi vế sau (kỹ năng, bài Test). Chữ Việt, nơi vẽ tự dịch từng vế. */
export function tenTheYc(y: Pick<TheYeuCauDto, 'loai' | 'nhanLoai' | 'tieuDe' | 'phu'>): [string, ...string[]] {
  if (y.loai === 'sua_thong_tin' || y.loai === 'bo_buoc_sos') return [y.nhanLoai];
  const [viec, ...ve] = y.tieuDe.split(' · ');
  return VE_TRUNG.has(y.loai) ? [viec] : [viec, ...ve, ...(y.phu ?? '').split(' · ').filter((x) => x && !/^(Tutor|Kèm 1-1|Bổ trợ)$|^Duyệt = /.test(x))];
}
/** 42c: dòng tóm tắt "cũ → mới" của danh sách bên trái. */
export const tomTatYeuCau = (y: Pick<TheYeuCauDto, 'truong'>): { cu: string | null; moi: string } => ({ cu: y.truong.nhanHt ? null : y.truong.ht[0] ?? null, moi: y.truong.dn[0] ?? '' });

/** 42c: ô tìm của trang Duyệt: không dấu, trong tên HV, lớp, tên yêu cầu, người gửi (trên danh sách đã tải). */
export function locTimYeuCau<Y extends Pick<TheYeuCauDto, 'hocVien' | 'lop' | 'tieuDe' | 'nguoiXin'>>(ds: readonly Y[], q: string): Y[] {
  const chu = (s: string) => boDau(s).toLowerCase(), x = chu(q.trim());
  return ds.filter((y) => !x || chu([y.hocVien, y.lop, y.tieuDe, y.nguoiXin].filter(Boolean).join(' ')).includes(x));
}

/** 42c: thẻ mở tiếp sau khi quyết `vuaXong` (theo thứ tự đang thấy `ds`): thẻ còn lại đứng sau, hết thì thẻ đứng trước. */
export function theKeTiep(ds: readonly number[], vuaXong: readonly number[]): number | null {
  const i = ds.findIndex((x) => vuaXong.includes(x)), con = (x: number) => !vuaXong.includes(x);
  return ds.slice(Math.max(i, 0)).find(con) ?? ds.filter(con).at(-1) ?? null;
}

/**
 * 42c: thẻ ở cột phải trang Duyệt. Danh sách tải lại nền không được đổi thẻ dưới con trỏ: thẻ đang hiện (`cu`) còn trong danh sách thì giữ, dù có thẻ mới đứng đầu.
 * `giu` = đang gõ dở hoặc đang mở panel con: giữ cả khi thẻ đã rời danh sách. `chon` = thẻ vừa bấm; `link` = thẻ từ chuông (`daXuLy` nếu đã có người quyết); `dau` = dòng đầu.
 */
export function theDangXem<T extends { id: number }>(x: { giu: boolean; cu: T | null; chon: number | null; link: number | null; ds: readonly T[]; dau: T | null; daXuLy?: T | null }): T | null {
  if (x.giu && x.cu) return x.cu;
  const co = (id: number | null | undefined) => (id == null ? undefined : x.ds.find((y) => y.id === id));
  return co(x.chon) ?? (x.chon == null ? co(x.link) ?? x.daXuLy : null) ?? co(x.cu?.id) ?? x.dau;
}

/** PR-GVb (J5b): `cho` = thẻ PHẢI QUYẾT (= chip "Tất cả" = badge); `quaHan` = trong đó thẻ đỏ; `deBiet`/`deBietQuaHan` = thẻ Nhắc việc, KHÔNG cộng vào `cho` — xem `demHop`. */
export type DemYeuCau = {
  cho: number; quaHan: number; /** N349: thẻ phải quyết hạn trong 3 ngày (chỉ người duyệt). */ ganHan?: number; /** PR-TB3: thẻ phải quyết hạn hôm nay (chỉ người duyệt). */ homNay?: number; /** N362: thẻ phải quyết hạn từ mai tới ngày thứ 7 (chỉ người duyệt). */ toi?: number; baoLen: number; deBiet: number; deBietQuaHan: number; cuaToiCho: number; cuaToiTuChoi: number;
  /** PR-VAI-a (Q17): chip từng phân loại (thẻ phải quyết) — chỉ người duyệt. */
  chip?: Record<KhoaChip, number>;
  /** N210: chỉ khi hỏi `cuaToi` — số thẻ phải quyết MỌI chi nhánh trong quyền (công tắc tải hộp ở trang chi nhánh khác); `cho` chỉ đếm chi nhánh mình là Head. */
  choPhamVi?: number;
};

/**
 * N210 · PR-05 (B1-01, B1-02): chi nhánh người này làm Head / GĐCN = vai `manager` có quyền duyệt. `null` = Head toàn hệ thống · `[]` = không làm Head ở đâu (QT thuần).
 * Máy chủ (`cuaToi` của `/yeu-cau` và `/yeu-cau/dem`) và web (`phamViChoDuyet`) cùng gọi — một luật.
 */
export function cnLamHead(vai: readonly { role: string; branchId: number | null; duyet: boolean }[]): number[] | null {
  const g = vai.filter((x) => x.role === 'manager' && x.duyet);
  return g.some((x) => x.branchId === null) ? null : [...new Set(g.map((x) => x.branchId as number))];
}
/**
 * PR-05 (B1-01, B1-02): phạm vi "Chờ duyệt" khi người xem CHƯA chọn chi nhánh (tab Công việc · Tổng quan) — cùng tham số cho danh sách `/yeu-cau` VÀ số `/yeu-cau/dem`,
 * nên số trên tab = số thẻ liệt kê. Làm Head ≥ 1 chi nhánh → `cuaToi=1` (= chuông, N210). Head toàn hệ thống / QT thuần → '' (mọi chi nhánh trong quyền:
 * QT thuần không có chuông "Chờ bạn duyệt", nhưng tab đếm đúng các thẻ đang liệt kê).
 */
export const phamViChoDuyet = (head: readonly number[] | null): '' | 'cuaToi=1' => (head?.length ? 'cuaToi=1' : '');

/** PR-05 (B1-09): lý do Từ chối theo luật N50 (6) — trống "Chưa điền", ngắn hơn `CHU_TOI_THIEU` báo số ký tự. Web (thẻ, Từ chối nhiều) và máy chủ (`kiemLyDoTuChoi`) cùng ngưỡng. */
export const loiLyDoTuChoi = (chu: string | null | undefined): string | null => {
  const n = (chu ?? '').trim().length;
  return !n ? t('Chưa điền') : n < CHU_TOI_THIEU ? t('Cần ít nhất {n} ký tự', { n: CHU_TOI_THIEU }) : null;
};

export type ChipDem = { key: string; nhan: string; so: number; den: string; quaHan?: boolean };
/**
 * PR-GVb (J5): hàng chip dải Chờ duyệt ở Tổng quan QL — từng phân loại phải quyết (> 0, thứ tự `PHAN_LOAI_CAN_QUYET`) · "Quá hạn". PR-NV (T8): không còn chip Nhắc việc — dải chỉ nói việc phải quyết.
 * `den` = query mở hộp đã lọc (nối thêm `&cn=` ở web).
 */
export function chipChoDuyet(d: DemYeuCau): ChipDem[] {
  const kq: ChipDem[] = PHAN_LOAI_CAN_QUYET.filter((k) => (d.chip?.[k] ?? 0) > 0)
    .map((k) => ({ key: k, nhan: PHAN_LOAI_LABEL[k], so: d.chip![k], den: `?phan=${k}` }));
  if (d.quaHan > 0) kq.push({ key: 'qua-han', nhan: t('Quá hạn'), so: d.quaHan, den: '?qua-han=1', quaHan: true });
  return kq;
}

/** Trường của thẻ Đề xuất sửa (PR-DUYET T44) — MỘT bản cho máy chủ (`duyet/deXuatSua.ts`) và web (`DeXuatSuaPanel`). PR-CT: bỏ 'lop' — dùng Đề xuất chuyển lớp. */
export const TRUONG_DE_XUAT = ['target', 'lo-trinh', 'lich-mt', 'khac'] as const;
export type TruongDeXuat = (typeof TRUONG_DE_XUAT)[number];
