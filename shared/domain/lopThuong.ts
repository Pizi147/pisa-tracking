/**
 * LỚP THƯỜNG · GIỮA KHOÁ (PR-LT2a, đặc tả 27/09 §6.1–6.2 N1–N5, Q-F, T57, T58, M-03, M-05) — LUẬT THUẦN, không đụng database.
 *
 * Môn < 70% ở Giữa khoá → Case tự tạo `[Giữa khoá] G+V không đạt` (không nhãn SOS) + PA Bổ trợ bắt buộc đến Cuối khoá, trừ buổi Free.
 * FOU: 2 buổi/tuần CHUNG cho mọi môn trượt (một nhóm); BE/ELE: 1 buổi/tuần/môn (nhóm một dòng). Pre FOU không có Giữa khoá (PF2).
 * LT2b thêm hàm Cuối khoá (% hướng) CUỐI file này.
 */
import { mocThuong } from './sos.ts';
import { programmeOf, RATIO_PASS_THRESHOLD, tenMonNgan, nhanBaiThuong } from './normal.ts';
import { tuanLich } from './hienThiNgay.ts';
import { t } from '../i18n/index.ts';
import { chuPhanTram, O_TRONG } from './display.ts';

/** N1: FOU bổ trợ CHUNG 2 buổi/tuần cho mọi môn trượt; BE/ELE 1 buổi/tuần/môn. Pre FOU (và FT) không có Giữa khoá → null. */
export function boTroGiuaKhoa(ct: string | null | undefined): { buoiMoiTuan: number; chung: boolean } | null {
  const c = programmeOf(ct);
  /* CAU-HINH-CASE-SOS: số buổi / tuần Quản trị đặt (bản gốc FOU 2, BE / ELE 1); PA đã tạo giữ số trong mô tả. */
  const m = mocThuong().progress;
  if (c === 'FOU') return { buoiMoiTuan: m.fou, chung: true };
  if (c === 'BE' || c === 'ELE') return { buoiMoiTuan: m.beEle, chung: false };
  return null;
}

/** Nhóm PA bổ trợ: FOU `gk:{attemptId}` (mọi môn trượt của một bài); BE/ELE `gk:{attemptId}:{skill}`. */
export const nhomBoTro = (ct: string | null | undefined, attemptId: number, skill: string) =>
  boTroGiuaKhoa(ct)?.chung ? `gk:${attemptId}` : `gk:${attemptId}:${skill}`;

/** Mô tả PA (T46). Lớp không có Giữa khoá → chuỗi rỗng (không bịa số buổi). */
export function moTaBoTro(ct: string | null | undefined, skill: string): string {
  const b = boTroGiuaKhoa(ct);
  if (!b) return '';
  return b.chung
    ? t('Bổ trợ {buoiMoiTuan} buổi/tuần · chung các môn trượt · đến Cuối khoá · trừ buổi Free', { buoiMoiTuan: b.buoiMoiTuan })
    : t('Bổ trợ {buoiMoiTuan} buổi/tuần · {tenMonNgan} · đến Cuối khoá · trừ buổi Free', { buoiMoiTuan: b.buoiMoiTuan, tenMonNgan: tenMonNgan(ct, skill) });
}
/** Mô tả lưu ở PA Bổ trợ: không ghi số buổi (N547). Câu báo phụ huynh, thẻ duyệt vẫn nói đủ bằng `moTaBoTro`. */
export function moTaPaBoTro(ct: string | null | undefined, skill: string): string {
  const b = boTroGiuaKhoa(ct);
  if (!b) return '';
  return b.chung ? t('Bổ trợ · chung các môn trượt · đến Cuối khoá · trừ buổi Free') : t('Bổ trợ · {tenMonNgan} · đến Cuối khoá · trừ buổi Free', { tenMonNgan: tenMonNgan(ct, skill) });
}

/** Tên Case lớp thường: `[Progress Test] G+V không đạt [SOS 2]` — OV-12c (chủ SP 14/10, bỏ T58 ở Case): nhãn SOS theo số môn trượt của lượt. */
export function tenCaseThuong(x: { dot: 'progress' | 'final'; giua: string; sos?: number | null; /** Đợt 50b */ tenBai?: string | null }): string {
  return `[${x.tenBai ?? nhanBaiThuong(x.dot)}] ${x.giua}${x.sos ? ` [SOS ${x.sos}]` : ''}`;
}

/**
 * PR-U12: tên bài trong bảng hồ sơ — `Giữa khoá` / `Cuối khoá`; bảng có ≥ 2 bài cùng loại thì đánh số theo thời gian
 * (`attemptNo` tăng dần — bảng xếp mới trước, nên không đánh theo thứ tự hàng).
 */
export function tenBaiThuong(
  rows: readonly { kind: string; attemptNo: number }[], a: { kind: string; attemptNo: number; tenBai?: string },
): string {
  if (a.tenBai) return a.tenBai;   // Đợt 50b: tên riêng của lớp, không đánh số
  const ten = nhanBaiThuong(a.kind, a.attemptNo);
  if (a.kind === 'checkpoint') return ten;   // số đang lưu, không đếm lại (Đợt 66b); Đợt 50a: "Test" phân biệt bằng tuần
  const cung = rows.filter((r) => (r.kind === 'final') === (a.kind === 'final'));
  return cung.length > 1 ? `${ten} ${cung.filter((r) => r.attemptNo <= a.attemptNo).length}` : ten;
}

/**
 * MỘT chữ kết quả lớp thường cho mọi nơi (T58): Giữa khoá `2/4 môn đạt`, đếm trên đủ số môn phải thi kể cả khi chưa chấm đủ (N601), + phu `Không đạt: G+V P`; Pre FOU và đủ môn có `pct` (% tổng).
 * KHÔNG bao giờ có chữ "SOS". LT2b thêm hướng Cuối khoá SAU chữ này.
 */
export function nhanKetQuaThuong(r: {
  kind: 'progress' | 'final'; ct: string | null; scored: number; required: number;
  failedSkills: string[]; tyLeTong: number | null; khongChiaMon: boolean;
  /** OV-6b1: ngưỡng đạt của lớp (`RegularResult.passThreshold`). */
  nguong?: number;
  /** Đợt 50a: tổng điểm / tổng tối đa các môn đã chấm — chỉ hiện khi `nguong` = 0 ("18/25 · 72%"). */
  diem?: number | null; tong?: number | null;
}): { chinh: string; phu: string | null; pct: string | null; dat: boolean | null } {
  const pct = r.tyLeTong != null ? chuPhanTram(r.tyLeTong * 100) : null;
  if (r.nguong === 0) {   // Đợt 50a: chương trình không xét đạt — chỉ điểm
    const so = r.scored > 0 && r.diem != null && r.tong != null ? `${r.diem}/${r.tong}` : null;
    return { chinh: [so, pct].filter(Boolean).join(' · ') || (r.scored > 0 ? t('{a}/{b} môn có điểm', { a: r.scored, b: r.required }) : O_TRONG), phu: null, pct, dat: null };
  }
  if (r.khongChiaMon) return { chinh: pct ?? O_TRONG, phu: null, pct, dat: r.tyLeTong != null ? r.tyLeTong >= (r.nguong ?? RATIO_PASS_THRESHOLD) : null };
  if (r.scored <= 0) return { chinh: O_TRONG, phu: null, pct: null, dat: null };
  const truot = r.failedSkills.length;
  const thieu = r.scored < r.required;
  const chinh = r.kind === 'final' && pct ? pct
    : t('{dat}/{tong} môn đạt', { dat: r.scored - truot, tong: r.required });
  return {
    chinh, pct,
    phu: truot ? t('Không đạt: {x}', { x: r.failedSkills.map((s) => tenMonNgan(r.ct, s)).join(' ') }) : null,
    dat: truot > 0 ? false : thieu ? null : true,
  };
}

/**
 * 4 nội dung Trao đổi với PH về kết quả Test (quy định mục II.1): kết quả · môn khó khăn · nguyên nhân (Mô tả Xác nhận Case;
 * chưa có → "GVBM chưa xác nhận") · phương án hỗ trợ + khả năng phải học lại. N156 (chủ SP 08/12): mỗi phần một dòng ký hiệu nhẹ (`chuDinhDang` —
 * nhãn **đậm**, nhấn *nghiêng*); Mô tả việc ghép thành danh sách (`dsNoiDung`), chỗ chữ trơn dùng `chuTron`.
 */
export function noiDungBaoPh(x: { ketQua: string; monTruot: string[]; nguyenNhan: string[]; boTro: string }): [string, string, string, string] {
  return [
    t('**Thực trạng kết quả học tập:** {ketQua}', { ketQua: x.ketQua }),
    t('**Kỹ năng đang gặp khó khăn:** {x}', { x: x.monTruot.join(', ') || O_TRONG }),
    t('**Nguyên nhân / đánh giá ban đầu của giáo viên:** {x}', { x: x.nguyenNhan.filter(Boolean).join(' · ') || `*${t('GVBM chưa xác nhận')}*` }),
    t('**Phương án hỗ trợ:** {boTro}. *Khả năng phải học lại level nếu không pass bài Final Test.*', { boTro: x.boTro }),
  ];
}

/** N156: các dòng nội dung → Mô tả dạng danh sách (`- ` mỗi dòng; bản chụp chữ trơn trước N156 cũng thành gạch đầu dòng). */
export const dsNoiDung = (dong: readonly string[]) => dong.map((x) => `- ${x}`).join('\n');

/** Chữ mốc PA bổ trợ: `đến Cuối khoá · W4 OCT` / `đến Cuối khoá · chưa có lịch`. */
export function mocChuBoTro(followupDue: string | null, homNay: string): string {
  return followupDue ? t('đến Cuối khoá · {tuanLich}', { tuanLich: tuanLich(followupDue, homNay) }) : t('đến Cuối khoá · chưa có lịch');
}

/** Tên các môn của một nhóm theo `ct`, dạng `G+V, P` (dùng cho tiêu đề việc/thẻ). */
export const tenNhomMon = (ct: string | null | undefined, skills: readonly string[]) => skills.map((s) => tenMonNgan(ct, s)).join(', ');

/**
 * OV-6b2 — KẾT QUẢ CHECKPOINT (PET, KET): đủ điểm mọi môn mới kết luận. Đạt mọi môn → "Đạt"; môn chưa đạt → chip "SOS · L+S" (chỉ để nhìn —
 * KHÔNG Case / PA / việc, chủ SP 11/10). Chưa đủ điểm → null. Đợt 50a: bài không xét đạt (`chi-diem`) → null.
 */
export function chipCheckpoint(r: { complete: boolean; skills: readonly { skill: string; outcome: string }[] }, ct: string | null):
  { chu: string; dat: boolean } | null {
  if (!r.complete || r.skills.some((s) => s.outcome === 'chi-diem')) return null;
  const truot = r.skills.filter((s) => s.outcome === 'fail').map((s) => tenMonNgan(ct, s.skill));
  return truot.length ? { chu: `SOS · ${truot.join(' ')}`, dat: false } : { chu: t('Đạt'), dat: true };
}
