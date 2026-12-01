/**
 * TUYẾN QUÁ HẠN · PR-B (spec `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 5.2, N125): MỘT bảng luật quá hạn cho mọi loại việc — máy chủ (hàm đêm,
 * Công việc N81) và web đọc chung. Việc quá hạn VẪN của người giữ; người theo dõi theo vai chỉ được BÁO (Đang theo dõi + một chuông). Máy chỉ tự chốt khi luật quyết được.
 * Khoá = nhóm Công việc (`WorkGroupKey` — cùng `nghia_vu.kieu` của sổ nghĩa vụ).
 */
/** Quá hạn ≥ `BAO_QUA_HAN_NGAY` ngày (tính cả ngày đầu quá hạn: hạn + 7 ≤ hôm nay) → báo người theo dõi theo vai. */
export const BAO_QUA_HAN_NGAY = 7;

/** Vai nhận báo quá hạn: Lead của vai (Lead TVV / GĐCN ở chi nhánh; Lead BPXL toàn hệ thống — PTA rà #2505 (10)) trước, không có thì Head chi nhánh. */
export type VaiBaoQuaHan = 'lead_tvv' | 'gdcn' | 'lead_bpxl' | 'head';

export type LuatQuaHan = {
  /** Vai nhận báo khi quá hạn ≥ BAO_QUA_HAN_NGAY (chỉ loại có dòng việc lưu — PTA mục 9). */
  bao?: VaiBaoQuaHan;
  /** N81: quá hạn > 30 ngày vẫn hiện ở Công việc (không ẩn). */
  khongAn30?: true;
  /** Máy tự chốt: sau `sauNgay` ngày (tính cả ngày đầu) từ mốc `tu` → kết quả `ketQua` (tính "xong muộn" cho người giữ — tự chốt KHÔNG xoá trễ). */
  tuChot?: { sauNgay: number; tu: 'tao' | 'vao_lop'; ketQua: string };
};

export const LUAT_QUA_HAN: Readonly<Record<string, LuatQuaHan>> = {
  yt_tra_lai: { bao: 'head', khongAn30: true },
  bao_ph_yt: { bao: 'lead_tvv', khongAn30: true },
  phoi_hop_tvv: { bao: 'lead_tvv', khongAn30: true },
  yt_hoi_tinh_hinh: { bao: 'head', khongAn30: true, tuChot: { sauNgay: 7, tu: 'tao', ketQua: 'Không có trả lời' } },
  nhan_tin: { bao: 'lead_bpxl', khongAn30: true, tuChot: { sauNgay: 7, tu: 'vao_lop', ketQua: 'Máy chốt · HV đã vào lớp' } },
  meeting_xep_lich: { bao: 'lead_bpxl', khongAn30: true },
  meeting_ket_qua: { bao: 'gdcn', khongAn30: true },
  phoi_hop_sos: { bao: 'head', khongAn30: true },
  yt_xu_ly: { bao: 'head', khongAn30: true },
  yt_thuc_hien: { bao: 'head', khongAn30: true },
  khai_bac: { khongAn30: true },
  thi_that: { khongAn30: true },
};

/** KQ thi thật: hạn 14 ngày tính cả ngày thi (`hanTheoNgay(ngày thi, 14)`); hạn đặt tay (gia hạn N119) thắng. */
export const HAN_KQ_THI_THAT_NGAY = 14;
/** MỘT hàm hạn việc "Cập nhật kết quả thi thật" cho mọi nơi (Công việc, hồ sơ HV, Học viên & Lớp, sổ): hạn đặt tay thắng, không thì 14 ngày tính cả ngày thi. */
export const hanKqThiThat = (ngayThi: string | null | undefined, hanChon?: string | null): string | null =>
  hanChon ?? (ngayThi ? addNgay(ngayThi, HAN_KQ_THI_THAT_NGAY - 1) : null);
const addNgay = (d: string, n: number) => { const x = new Date(`${d.slice(0, 10)}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/** Khai bậc HV cũ: hạn 7 ngày tính cả ngày sinh việc. */
export const HAN_KHAI_BAC_NGAY = 7;
/** Khoá `demo_config` migrate PR-B — GIÁ TRỊ = ngày lên bản: việc đang mở đã quá hạn mới lúc lên bản → hạn tính từ ngày này (không đỏ đồng loạt). */
export const KHOA_QUA_HAN_CHUNG = 'pr_qua_han_chung_da_chay';
