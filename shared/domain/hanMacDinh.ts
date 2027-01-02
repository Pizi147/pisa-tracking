/**
 * HẠN MẶC ĐỊNH (QTV2-HAN, chủ SP 11/11 "luật lệ hạn mặc định" — Quản trị sửa, Quản lý xem; spec `2026-11-11-quan-tri-v2-design.md` mục 5.4, 6).
 *
 * MỘT chỗ giữ 13 hạn đang viết cứng rải trong mã. Bản 1 = đúng giá trị cũ (`HAN_MAC_DINH_GOC`) ⇒ ngày đầu không đổi hành vi.
 * ÁP CHO VIỆC SINH SAU: mỗi hàm hạn tra `hanTai(ma, moc)` — bản có hiệu lực TẠI MỐC CỦA CHÍNH VIỆC ĐÓ (ngày lưu, ngày phát hiện, tuần thi, ngày
 * ra lệnh…, cùng đồng hồ nghiệp vụ với `tu` của bản). Việc sinh trước lần sửa tra ra bản cũ ⇒ giữ hạn cũ; không thêm cột chụp.
 * Nguồn danh sách bản: máy chủ (`platform/cauHinh.ts`, nhớ theo tiến trình) và web (phiên đăng nhập) gọi `datNguonHan`. Chưa đặt → bản gốc.
 */
import { banTaiMoc, type BanPhienBan } from './phienBan.ts';
import { t, type Khoa } from '../i18n/index.ts';
import { HAN_KHAI_BAC_NGAY, HAN_KQ_THI_THAT_NGAY } from './quaHan.ts';

export const HAN_MAC_DINH_GOC = {
  /** Chấm Mock / Test lớp thường: thứ `thu` (2 = T2 … 8 = CN) của tuần lệch `tuanLech` so với tuần thi (T19: T4 tuần sau). */
  cham_test: { tuanLech: 1, thu: 4 },
  /** N335: chấm Final của lớp có HV lên FT — cần điểm trước tuần MT0 + bổ trợ (T2 tuần sau). Lớp không ai lên FT theo `cham_test`. */
  cham_final_len_ft: { tuanLech: 1, thu: 2 },
  /** Xác nhận Case · thêm PA: `ngay` thường, `ngayGap` khi Case gấp / SOS 3 (Progress Test lớp thường luôn `ngay`). */
  xac_nhan_case: { ngay: 5, ngayGap: 3 },
  xac_minh_tin_hieu: { ngay: 3 },
  ql_duyet_pa: { ngay: 5 },
  /** PA khác quy chế (`giu_pa_gv`, SOS-TAM-PA): hạn = hết ngày gửi + `ngay`; quá hạn QL chưa trả lời máy chốt theo GV (luật 11/11). */
  giu_pa_gv: { ngay: 3 },
  /** Ghi kết quả PA: mỗi `kyTuan` tuần một lần, hết thứ `thu` của tuần sau kỳ (OV-12a: thứ Ba; N325: PA bắt đầu từ ngày áp dụng → thứ Năm). */
  ghi_kq_pa: { kyTuan: 2, thu: 3 },
  /** PA quy chế "1 tháng": ngày tạo + `ngay`, tới Chủ nhật kế. */
  ket_thuc_pa: { ngay: 31 },
  xu_ly_vi_pham: { ngay: 5 },
  /** Trao đổi với PH sau xử lý vi phạm (N2): `ngay` ngày lịch TÍNH CẢ ngày lưu (lưu T2 14/09 → hết T6 18/09). */
  bao_ph_vi_pham: { ngay: 5 },
  /** N325: Trao đổi với PH loại khác (Test, SOS, sau họp, chuyển lớp, Tình hình học tập) — `khoaHanBaoPh`. */
  bao_ph_khac: { ngay: 5 },
  /** TL-1 (N61): GV sửa vi phạm bị TVV trả lại — `ngay` ngày lịch TÍNH CẢ ngày trả (trả T2 14/09 → hết T4 16/09). */
  tra_lai_vi_pham: { ngay: 3 },
  /** Meeting CX / GĐCN (N58, chủ SP 22/11) — PR-63 (PTA 18/12) bỏ: hạn theo dòng Meeting CX ở Case & SOS (`hanPhanMeeting`, sos.ts), không hiện ở Hạn mặc định;
   *  GIỮ khoá: việc tạo TRƯỚC mốc lên bản (`KHOA_HAN_MEETING`) vẫn tính theo đây, bản hạn đã lưu vẫn hợp lệ. */
  meeting_xep_lich: { ngay: 5 },
  meeting_ket_qua: { ngay: 14 },
  /** N325: Xếp lịch họp của lần xử lý vi phạm — N430 bỏ: hạn = Chủ nhật tuần giao (`hanPhanMeeting`), không hiện ở Hạn mặc định; GIỮ khoá cho việc tạo TRƯỚC mốc `KHOA_HAN_BPXL`. */
  xep_lich_vi_pham: { ngay: 5 },
  /** N325: việc chính Phối hợp SOS (việc con giữ `HAN_SOS_CON_NGAY`). */
  sos_chinh: { ngay: 5 },
  /** Chốt lộ trình lớp thường (N20): thứ `thu` của tuần lệch `tuanLech` so với tuần Final (T5 tuần trước). */
  chot_lo_trinh: { tuanLech: -1, thu: 5 },
  /** Bàn giao chuyển lớp (OV-13l) — S3 XM-1 (PTA 09/12) bỏ: hạn theo tuần vào lớp (N333, `hanBanGiaoLenh`), không hiện ở Hạn mặc định; GIỮ khoá để bản hạn đã lưu vẫn hợp lệ. */
  ban_giao_chuyen_lop: { ngay: 7 },
  /** Bàn giao đổi GV (N29): hạn `ngay`; GV cũ còn xem chỉ đọc thêm `xemNgay` (N68: cả em chuyển lớp — `xemCuDen`). */
  ban_giao_doi_gv: { ngay: 5, xemNgay: 30 },
  buoc_tiep_sau_thi: { ngay: 7 },
  /** Xét lại lộ trình (N21) — N108 (chủ SP 01/12) bỏ việc: không còn dùng, không hiện ở Hạn mặc định; GIỮ khoá để bản hạn đã lưu vẫn hợp lệ khi lưu lại. */
  xet_lai: { tuanLech: 1, thu: 8 },
} as const;

export type MaHan = keyof typeof HAN_MAC_DINH_GOC;
/** Tên việc của từng hạn (màn Hạn mặc định + nhật ký "trước → sau"). Trường phụ: `ngayGap` "(gấp)", `xemNgay` "(còn xem)". */
export const TEN_HAN: Record<MaHan, string> = {
  cham_test: 'Chấm Mock / Test lớp thường', cham_final_len_ft: 'Chấm Final lớp có HV lên FT', xac_nhan_case: 'Xác nhận Case · thêm PA', xac_minh_tin_hieu: 'Xác nhận nguyên nhân Case', ql_duyet_pa: 'Head trả lời Chờ duyệt',
  giu_pa_gv: 'Head trả lời PA khác quy chế',
  ghi_kq_pa: 'Ghi kết quả PA', ket_thuc_pa: 'PA quy chế "1 tháng"', xu_ly_vi_pham: 'Xử lý vi phạm', bao_ph_vi_pham: 'Trao đổi với PH sau xử lý vi phạm', bao_ph_khac: 'Trao đổi với PH việc khác', tra_lai_vi_pham: 'Vi phạm bị trả lại',
  meeting_xep_lich: 'Xếp lịch meeting', meeting_ket_qua: 'Kết quả meeting', xep_lich_vi_pham: 'Xếp lịch meeting vi phạm', sos_chinh: 'Phối hợp SOS',   // Đợt 3 · Việc 11: một tên
  chot_lo_trinh: 'Chốt lộ trình lớp thường', ban_giao_chuyen_lop: 'Bàn giao chuyển lớp', ban_giao_doi_gv: 'Bàn giao đổi GV', buoc_tiep_sau_thi: 'Bước tiếp sau thi thật', xet_lai: 'Xét lại lộ trình',
};
const TEN_TRUONG_HAN: Record<string, string> = { ngay: '', ngayGap: ' (gấp)', xemNgay: ' (còn xem)', kyTuan: ' (tuần)', tuanLech: ' (tuần)', thu: ' (thứ)' };
/** Nhãn một trường của một hạn cho nhật ký: "Meeting CX / GĐCN", "Xác nhận Case · thêm PA (gấp)". */
/* Hạn đã chuyển nhà (chỉ còn trong nhật ký cũ): Meeting CX / GĐCN → Quản trị › Case & SOS (PTA 11/11, một hạn một chỗ sửa). */
const TEN_HAN_CU: Record<string, string> = { meeting_cx: 'Meeting CX / GĐCN' };
export const laMaHanNhatKy = (ma: string) => Object.hasOwn(TEN_HAN, ma) || Object.hasOwn(TEN_HAN_CU, ma);
export const nhanTruongHan = (ma: MaHan | string, truong: string) => `${(TEN_HAN as Record<string, string>)[ma] ?? TEN_HAN_CU[ma] ?? ma}${TEN_TRUONG_HAN[truong] ?? ` (${truong})`}`;
export type HanMacDinh = { -readonly [K in MaHan]: { -readonly [F in keyof (typeof HAN_MAC_DINH_GOC)[K]]: number } };
export const MA_HAN = Object.keys(HAN_MAC_DINH_GOC) as MaHan[];
/** Một phiên bản: `tu` = NGÀY có hiệu lực (giờ VN, đồng hồ nghiệp vụ); bản gốc `tu` = '' (trước mọi việc). */
export type BanHan = BanPhienBan<HanMacDinh>;

const GOC: BanHan = { id: 0, tu: '', v: HAN_MAC_DINH_GOC as unknown as HanMacDinh };
let nguon: () => readonly BanHan[] = () => [GOC];
/** Máy chủ / web đặt nguồn danh sách bản (cũ → mới). Phép kiểm đặt lại `datNguonHan(null)` = chỉ bản gốc. */
export function datNguonHan(f: (() => readonly BanHan[]) | null): void { nguon = f ?? (() => [GOC]); }
/** Mọi bản (cũ → mới) — câu SQL cần cửa sổ rộng nhất qua mọi bản rồi lọc lại bằng hàm theo bản của từng việc. */
export const cacBanHan = (): readonly BanHan[] => nguon();

/** Bản có hiệu lực tại `moc` (ngày / lúc của việc; thiếu = bây giờ = bản mới nhất). Khoá thiếu trong bản (bản cũ hơn mã) → giá trị gốc. */
export function hanTai<K extends MaHan>(ma: K, moc?: string | null): HanMacDinh[K] {
  return ((banTaiMoc(nguon(), moc) ?? GOC).v[ma] ?? HAN_MAC_DINH_GOC[ma]) as HanMacDinh[K];
}

/** N479: ô hết tác dụng với việc mới → ẩn ở màn Hạn mặc định; GIỮ khoá và số trong dữ liệu vì việc sinh trước ngày lên bản vẫn đọc. */
const HAN_AN: Partial<Record<MaHan, readonly string[]>> = { bao_ph_khac: ['ngay'], sos_chinh: ['ngay'], ban_giao_doi_gv: ['ngay'], xac_nhan_case: ['ngay', 'ngayGap'] };
export const truongHanHien = (ma: MaHan): string[] => Object.keys(HAN_MAC_DINH_GOC[ma]).filter((k) => !HAN_AN[ma]?.includes(k));
/** Bản lưu của một hạn: ô đang hiện lấy ở `moi`, ô đã ẩn giữ số của bản đang có. */
export const ghepHanHien = (ma: MaHan, cu: Record<string, number>, moi: Record<string, number>): Record<string, number> =>
  ({ ...cu, ...Object.fromEntries(truongHanHien(ma).map((k) => [k, moi[k]])) });

/** Ngày lệch từ thứ Hai của tuần mốc: `tuanLech` tuần + (`thu` − 2) ngày. */
export const lechTuThuHai = (v: { tuanLech: number; thu: number }) => 7 * v.tuanLech + (v.thu - 2);

const GIOI: Record<string, [number, number]> = { ngay: [1, 60], ngayGap: [1, 60], xemNgay: [0, 60], kyTuan: [1, 4], tuanLech: [-2, 2], thu: [2, 8] };
/** Kiểm một bản trước khi lưu — trả câu lỗi đầu tiên (kèm mã hạn) hoặc null. Số nguyên trong giới hạn; gấp ≤ thường; đủ mọi khoá, không khoá lạ. */
export function kiemHanMacDinh(v: unknown): { ma: MaHan | null; loi: string } | null {
  if (!v || typeof v !== 'object') return { ma: null, loi: 'Thiếu dữ liệu hạn.' };
  const o = v as Record<string, Record<string, unknown>>;
  for (const ma of Object.keys(o)) if (!Object.hasOwn(HAN_MAC_DINH_GOC, ma)) return { ma: null, loi: `Hạn không có: ${ma}.` };
  for (const ma of MA_HAN) {
    const goc = HAN_MAC_DINH_GOC[ma] as Record<string, number>;
    const x = o[ma];
    if (!x || typeof x !== 'object') return { ma, loi: 'Thiếu giá trị.' };
    for (const k of Object.keys(goc)) {
      const n = x[k];
      const [a, b] = GIOI[k];
      if (typeof n !== 'number' || !Number.isInteger(n) || n < a || n > b) return { ma, loi: `Phải là số nguyên từ ${a} đến ${b}.` };
    }
    if (Object.keys(x).some((k) => !Object.hasOwn(goc, k))) return { ma, loi: 'Có trường lạ.' };
  }
  if ((o.xac_nhan_case.ngayGap as number) > (o.xac_nhan_case.ngay as number)) return { ma: 'xac_nhan_case', loi: 'Hạn Case gấp không dài hơn hạn thường.' };
  return null;
}

/* ---------------------------------------------------------------- HD3-1: hạn thành chữ (Hướng dẫn + câu gợi ý nhóm việc) */
/**
 * HD3-2 (15 mục 8.2): hạn NGOÀI Hạn mặc định (Quản trị chưa sửa được) — MỘT nguồn cho mã tính hạn và chữ Hướng dẫn (mã chèn `{hang:ma}`):
 * Tình hình học tập (GVCN trả lời, tính cả ngày hỏi) · Khai bậc HV cũ (việc tự hết sau n ngày từ khi tạo hồ sơ) · Mini Test (n ngày LỊCH sau ngày Mini Test).
 */
/* PR-73: `kq_thi_that` / `han_khai_bac` = mã chèn cho hằng của `quaHan.ts` (`khai_bac` 14 = cửa sổ HV trước mốc, `tuNgayKhaiBac`). */
export const HAN_HANG = { tinh_hinh: 3, khai_bac: 14, mini_test: 2, chon_buoc_sos: 2, kq_thi_that: HAN_KQ_THI_THAT_NGAY, han_khai_bac: HAN_KHAI_BAC_NGAY } as const;
/** N333, N479: hạn không đếm ngày thành chữ — `chu_nhat`, `cn_doi_gv` = `hanTruocTuanVao` · `cn_3`, `cn_4` = `hanChuNhat` · `cn_sau` = `hanChuNhatSau`. */
const CHU_HANG: Record<string, Khoa> = { chu_nhat: 'Chủ nhật trước tuần HV vào lớp, tối thiểu 3 ngày', cn_doi_gv: 'Chủ nhật trước tuần GV mới dạy, tối thiểu 3 ngày',
  cn_3: 'Chủ nhật, tối thiểu 3 ngày', cn_4: 'Chủ nhật, tối thiểu 4 ngày', cn_sau: 'Chủ nhật tuần sau' };
const THU_HD: Record<number, Khoa> = { 2: 'thứ Hai', 3: 'thứ Ba', 4: 'thứ Tư', 5: 'thứ Năm', 6: 'thứ Sáu', 7: 'thứ Bảy', 8: 'Chủ nhật' };
const TUAN_HD: Record<number, Khoa> = { [-2]: '2 tuần trước', [-1]: 'tuần trước', 0: 'cùng tuần', 1: 'tuần sau', 2: '2 tuần sau' };
const DON_VI: Record<string, 'ngay' | 'tuan'> = { ngay: 'ngay', ngayGap: 'ngay', xemNgay: 'ngay', kyTuan: 'tuan' };
const soVoi = (n: number, dv: 'ngay' | 'tuan') => (dv === 'tuan' ? t('{n} tuần', { n }) : t('{n} ngày', { n }));
/** Một giá trị hạn thành chữ: `{ngay}` "5 ngày" · `{tuanLech, thu}` "thứ Tư tuần sau" · `{kyTuan}` "2 tuần". Mã / trường lạ → null. */
function chuHan(ma: string, truong?: string): string | null {
  if (!(MA_HAN as string[]).includes(ma)) return null;
  const v = hanTai(ma as MaHan) as Record<string, number>;
  if (truong === 'thu') return THU_HD[v.thu] ? t(THU_HD[v.thu]) : null;   // Kết quả PA: "hết thứ Năm"
  if (truong) return truong in v && DON_VI[truong] ? soVoi(v[truong], DON_VI[truong]) : null;
  if ('tuanLech' in v) return THU_HD[v.thu] && TUAN_HD[v.tuanLech] !== undefined ? t('{thu} {tuan}', { thu: t(THU_HD[v.thu]), tuan: t(TUAN_HD[v.tuanLech]) }) : null;
  if ('kyTuan' in v) return soVoi(v.kyTuan, 'tuan');
  return 'ngay' in v ? soVoi(v.ngay, 'ngay') : null;
}
/**
 * MÃ CHÈN HẠN (đặc tả 15 mục 4.4): `{han:ma}` / `{han:ma.truong}` trong chữ thẻ (sau `t()`) → số của bản Hạn mặc định đang hiệu lực (phiên đã nạp —
 * 0 câu đọc thêm). Quản trị đổi hạn thì hướng dẫn tự đúng. Mã sai giữ nguyên để phép HD-HAN bắt.
 */
export const chenHan = (s: string): string => s.replace(/\{han:(\w+)(?:\.(\w+))?\}/g, (m, ma: string, truong?: string) => chuHan(ma, truong) ?? m)
  .replace(/\{hang:(\w+)\}/g, (m, ma: string) => (Object.hasOwn(HAN_HANG, ma) ? soVoi(HAN_HANG[ma as keyof typeof HAN_HANG], 'ngay') : Object.hasOwn(CHU_HANG, ma) ? t(CHU_HANG[ma]) : m));
