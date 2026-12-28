/**
 * ĐIỂM THEO LỚP (PR-DL) — luật thuần cho mã lượt ở tham số `luot`.
 * FT: `mt:<n>` (attempt_no); `mt:0` = MT0 em mang từ lớp thường (chủ SP 06/11). Lớp thường: `thuong:progress` | `thuong:final` | `thuong:mt0` (PR-OV1a) — chỉ theo `kind`, không số lượt
 * (DL-0, chủ sản phẩm 04/10: attempt_no lớp thường đánh theo lộ trình từng em, không dùng chung cả lớp).
 */
import { ATTEMPT_KIND_SHORT, khoaBai, nhanBai } from './normal.ts';
import { awaitingScore, type SkillProgress } from './fasttrack.ts';
import { chuOChuaLuu } from './chamDiem.ts';
import { tuanLich } from './hienThiNgay.ts';
import { mondayOfDate } from './week.ts';
import { t } from '../i18n/index.ts';

/** OV-6b2: `cp:<n>` = Checkpoint n của lớp liên tục (số Checkpoint là chung cả lớp: tuần học n × mỗi-n-tuần). */
export type MaLuot = { loai: 'mt'; so: number } | { loai: 'thuong'; kind: 'progress' | 'final' | 'mt0' } | { loai: 'cp'; so: number };

/** Sai dạng → null (máy chủ trả 400). Số MT dương (riêng `mt:0`), không số 0 đầu. */
export function docMaLuot(s: string): MaLuot | null {
  const mt = /^(mt|cp):([1-9]\d{0,5})$/.exec(s);
  if (mt) return { loai: mt[1] as 'mt' | 'cp', so: Number(mt[2]) };
  if (/^mt:(0|[1-9]\d{0,5})\.[1-9]$/.test(s)) return { loai: 'mt', so: Number(s.slice(3)) };   // Đợt 44: MT thêm `mt:4.1`
  if (s === 'mt:0') return { loai: 'mt', so: 0 };   // MT0-THEO-EM (chủ SP 06/11): MT0 em mang sang lớp FT
  if (s === 'thuong:progress' || s === 'thuong:final' || s === 'thuong:mt0') return { loai: 'thuong', kind: s.slice(7) as 'progress' | 'final' | 'mt0' };
  return null;
}

export function vietMaLuot(m: MaLuot): string {
  return m.loai === 'thuong' ? `thuong:${m.kind}` : `${m.loai}:${m.so}`;
}

export function nhanMaLuot(m: MaLuot): string {
  return m.loai === 'mt' ? `MT${m.so}` : m.loai === 'cp' ? nhanBai(khoaBai('checkpoint', m.so)) : ATTEMPT_KIND_SHORT[m.kind];
}

export type TomTatLuot = {
  ma: string; nhan: string; tuanStart: string | null; lichSu: boolean;
  duDiem: number; coLich: number; oTrong: number;
  /** SL1 (V2B-3): hạn sớm nhất của ô QUÁ HẠN của người xem trong lượt (GV = ô mình giữ, QL = mọi ô); null = không có. */
  quaHan?: string | null;
};
/** Nhãn lượt ở danh sách lượt của lớp: mọi bài của lớp không có Test đều tên "Test" nên kèm tuần (Đợt 50a); lượt khác giữ nhãn. */
export const nhanLuotTuan = (l: { nhan: string; tuanStart: string | null }): string => (l.nhan === 'Test' && l.tuanStart ? `Test · ${tuanLich(l.tuanStart)}` : l.nhan);

/**
 * Lượt mở sẵn (DL-6b): trong các lượt còn ô trống, ưu tiên (1) tuần lớn nhất ≤ tuần chứa `homNay` (bài đã qua / đang thi);
 * (2) không có → tuần tương lai gần nhất; (3) không có → lượt chưa xếp tuần (NULL); mọi lượt đủ → lượt cuối theo tuần (NULL cuối).
 * OV-11e (TE-11): hai lượt cùng tuần → lượt nhiều ô trống hơn (Final cả lớp trước MT0 một em), không theo thứ tự đầu vào.
 * SL1 (V2B-3): trước hết — lượt có ô quá hạn của người xem, hạn sớm nhất (cùng hạn: nhiều ô trống hơn).
 */
export function luotMacDinh(ds: TomTatLuot[], homNay: string): string | null {
  const tre = ds.filter((l) => l.quaHan).sort((a, b) => (a.quaHan! < b.quaHan! ? -1 : a.quaHan! > b.quaHan! ? 1 : b.oTrong - a.oTrong))[0];
  if (tre) return tre.ma;
  const xep = [...ds].sort((a, b) =>
    a.tuanStart === b.tuanStart ? 0 : a.tuanStart === null ? 1 : b.tuanStart === null ? -1 : a.tuanStart < b.tuanStart ? -1 : 1);
  const thuHai = mondayOfDate(homNay);
  const conTrong = xep.filter((l) => l.oTrong > 0);
  /* Cùng tuần: lượt nhiều ô trống nhất. */
  const nhieuNhat = (cung: TomTatLuot[]) => cung.reduce<TomTatLuot | undefined>((m, l) => (!m || l.oTrong > m.oTrong ? l : m), undefined);
  const cungTuan = (l: TomTatLuot | undefined) => (l ? nhieuNhat(conTrong.filter((x) => x.tuanStart === l.tuanStart)) : undefined);
  const daToi = cungTuan(conTrong.filter((l) => l.tuanStart !== null && l.tuanStart <= thuHai).at(-1));
  const tuongLai = cungTuan(conTrong.find((l) => l.tuanStart !== null && l.tuanStart > thuHai));
  return (daToi ?? tuongLai ?? conTrong.at(-1) ?? xep.at(-1))?.ma ?? null;
}

/** Dòng nhỏ dưới nút lượt: "6/7 đủ điểm" (tuần thi nằm dưới mã từng em — `dongThiHocVien`); không ai có lịch → "chưa ai có lịch". */
export function dongPhuLuot(l: TomTatLuot): string {
  return l.coLich ? t('{duDiem}/{coLich} có điểm đủ', { duDiem: l.duDiem, coLich: l.coLich }) : t('chưa ai có lịch');
}

/**
 * Dòng nhỏ dưới mã học viên ở Điểm theo lớp: tuần thi chung ("W1 OCT"); kỹ năng lệch tuần ghi thêm ("W1 OCT · S W2 OCT");
 * chưa kỹ năng nào có tuần → "Chưa xếp tuần". `muc` = các kỹ năng còn thi của em (nhãn ngắn + đầu tuần thi).
 */
export function dongThiHocVien(muc: { nhan: string; weekStart: string | null }[]): string {
  const dem = new Map<string, number>();
  for (const m of muc) if (m.weekStart) dem.set(m.weekStart, (dem.get(m.weekStart) ?? 0) + 1);
  if (!dem.size) return t('Chưa xếp tuần');
  const chung = [...dem].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  const lech = new Map<string | null, string[]>();
  for (const m of muc) if (m.weekStart !== chung) lech.set(m.weekStart, [...(lech.get(m.weekStart) ?? []), m.nhan]);
  const nhom = [...lech].sort((a, b) => (a[0] ?? '9') < (b[0] ?? '9') ? -1 : 1)
    .map(([w, ds]) => `${[...new Set(ds)].join(' ')} ${w ? tuanLich(w) : t('chưa xếp')}`);
  return [tuanLich(chung), ...nhom].join(' · ');
}

/**
 * "CHỈ Ô CÒN TRỐNG" (DL-5) — cùng nghĩa ô trống với số đếm máy chủ (G6): ô bắt buộc, chưa huỷ, chưa điểm, không mang dấu "-".
 * Không xét quyền sửa của người xem — khớp chip "MT2 còn 3 ô trống". OV-11e (T19): ô chưa tới tuần thi / chưa xếp tuần không là ô trống.
 */
const chuaToiTuan = (progress: string) => progress === 'upcoming' || progress === 'not_scheduled';
export const oTrongLuotFt = (c: { required: boolean; progress: string; band: number | null; noShow?: unknown }) =>
  c.required && c.progress !== 'cancelled' && !chuaToiTuan(c.progress) && c.band === null && !c.noShow;

/** Lớp thường: "-" chỉ tính là xong khi dấu nằm đúng tuần thi hiện tại của môn; môn đã dời sang tuần sau vẫn là ô trống. */
export const hangThuongConTrong = (r: {
  skillSchedule: { skill: string; progress: string; noShow: boolean; movedFrom: string | null; periodCode: string | null }[];
  result: { skills: { skill: string; score: number | null }[] };
}) => r.skillSchedule.some((s) => s.progress !== 'cancelled' && s.progress !== 'skipped' && !chuaToiTuan(s.progress) && !(s.noShow && s.movedFrom === s.periodCode)
  && (r.result.skills.find((k) => k.skill === s.skill)?.score ?? null) === null);

/**
 * HỘP HỎI ĐỔI LƯỢT (PR-DL) — luật thuần cho `DiemTheoLop`. `hoi` = lượt muốn sang khi còn ô đang lưu; `cho` = đã bấm "Đợi rồi
 * chuyển"; `chan` = hộp đang nói "n ô chưa lưu…" (không còn đích chờ). Chỉ tự chuyển khi đã bấm "Đợi rồi chuyển"; lưu hỏng thì
 * bỏ đích, để "Lưu lại" về sau không tự nhảy sang lượt cũ. `sang` = lượt cần chuyển ngay (hoặc null).
 */
export type HoiDoiLuot = { hoi: string | null; cho: boolean; chan: boolean };
export const HOI_DOI_LUOT_RONG: HoiDoiLuot = { hoi: null, cho: false, chan: false };
export function yeuCauDoiLuot(ma: string, dangLuu: boolean, soLoi: number): { h: HoiDoiLuot; sang: string | null } {
  if (dangLuu) return { h: { hoi: ma, cho: false, chan: false }, sang: null };
  if (soLoi) return { h: { hoi: null, cho: false, chan: true }, sang: null };
  return { h: HOI_DOI_LUOT_RONG, sang: ma };
}
export function buocHoiDoiLuot(h: HoiDoiLuot, dangLuu: boolean, soLoi: number): { h: HoiDoiLuot; sang: string | null } {
  if (h.hoi && !dangLuu) {
    if (soLoi) return { h: { hoi: null, cho: false, chan: true }, sang: null };
    return { h: HOI_DOI_LUOT_RONG, sang: h.cho ? h.hoi : null };
  }
  if (h.chan && !soLoi) return { h: HOI_DOI_LUOT_RONG, sang: null };
  return { h, sang: null };
}

/**
 * CÂU CHẶN KHI CÒN Ô CHƯA LƯU — gọi đúng tên nút cần bấm. `soLoi` = mọi ô chưa lưu; `soHopLyDo` = phần trong đó là hộp lý do
 * sửa điểm đang mở (nút "Lưu" trong hộp); phần còn lại là ô lưu hỏng / gõ sai (nút "Lưu lại" ở ô). `dich`: đổi lượt hay đổi lớp.
 */
export function cauChanDoiLuot(soLoi: number, soHopLyDo: number, dich: 'luot' | 'lop'): string {
  const n = Math.max(soLoi, 1), hop = Math.min(soHopLyDo, n), o = n - hop;
  const nut = hop === 0 ? t('Bấm "Lưu lại" ở ô đó') : o === 0 ? t('Bấm "Lưu" trong hộp lý do') : t('Bấm "Lưu lại" ở ô lỗi, "Lưu" ở hộp lý do');
  return t('{chuOChuaLuu}. {nut} rồi mới chuyển {x}.', { chuOChuaLuu: chuOChuaLuu(n), nut, x: dich === 'lop' ? t('lớp') : t('lượt') });
}

/** SL1 (CV-01): em của MỘT việc nhập điểm — việc một em (`studentId`) hoặc nhóm em (`emIds`); null = không giới hạn (cả lớp). */
export function emCuaViec(v: { studentId?: number | null; emIds?: readonly number[] | null }): readonly number[] | null {
  return v.studentId != null ? [v.studentId] : v.emIds?.length ? v.emIds : null;
}
/** Lượt (attempt) của các em đó trong một lưới chấm — panel của việc chỉ vẽ những hàng này (số hàng = số em trên dòng việc). */
export function attemptCuaEm(rows: readonly { studentId: number; attemptId: number }[], em: readonly number[] | null): Set<number> {
  const co = em ? new Set(em) : null;
  return new Set(rows.filter((r) => !co || co.has(r.studentId)).map((r) => r.attemptId));
}

/**
 * N39 (chủ SP 05/11, PR-MT-CHAM): panel việc chấm Mock theo tuần + lớp — lượt có bài ở tuần `tuan` trong cột của việc (`kns`; `writing` khớp W1/W2),
 * cả bài đã chấm (để sửa). Em không thi tuần đó không vào panel ("chấm cho 2 em mà hiện cả lớp").
 */
export function attemptCoBaiTuan(rows: readonly { attemptId: number; cells: readonly { skill: string; weekStart?: string | null; band: number | null; progress: string }[] }[],
  tuan: string, kns: readonly string[] | null): Set<number> {
  const cot = (s: string) => !kns || kns.some((k) => s === k || (k === 'writing' && s.startsWith('writing')));
  /* "Có bài" = đã có điểm hoặc đang chờ điểm (due / sat) — ô nhập bù lịch sử chưa điểm, chưa tới lịch, vắng, huỷ không tính. */
  const coBai = (c: { band: number | null; progress: string }) => c.band !== null || awaitingScore(c.progress as SkillProgress);
  return new Set(rows.filter((r) => r.cells.some((c) => c.weekStart === tuan && cot(c.skill) && coBai(c))).map((r) => r.attemptId));
}

/** Link `?trong=` của Điểm theo lớp (Công việc "MT cũ", Lịch Test): `cu` → "Chỉ ô còn trống" + hàng MT cũ; có tham số khác → chỉ ô còn trống; không có → không lọc sẵn. */
export const locTuThamSoTrong = (trong: string | null): 'trong' | 'cu' | undefined => (trong === 'cu' ? 'cu' : trong === null ? undefined : 'trong');
