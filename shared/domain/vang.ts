/**
 * OV-11a (rà soát 14/10, TE-5, TE-6, CA3-1) · N38 (05/11) — MỘT luật cho mọi cổng ghi vắng: gõ "-", nút Vắng trong hộp, ⋯ "Vắng".
 * Thuần: không đọc DB, không tự đọc ngày.
 */
import { mondayOfDate } from './week.ts';
import { addDaysIso } from './sos.ts';
import { tuanKeTiep } from './chamDiem.ts';
import { tuanLich } from './hienThiNgay.ts';
import { dich, t } from '../i18n/index.ts';

/**
 * MT CŨ THEO TỪNG KỸ NĂNG (N38 · PR-MT-VANG L3): tuần thi (thứ Hai) của KỸ NĂNG đó cách tuần hiện tại ≥ 2 tuần. Chỉ dùng để xử lý "-"
 * (Không dự thi); định nghĩa MT cũ của cả lượt (`laMtCu` — hạn chấm, Case 4 tuần, T1) giữ nguyên. Lớp thường cùng mốc (mục 3).
 */
export const laMtCuKyNang = (tuanThi: string, homNay: string): boolean => addDaysIso(mondayOfDate(tuanThi), 14) <= mondayOfDate(homNay);

/**
 * N38 (PR-MT-VANG, chủ SP 05/11) — MỘT hàm cho mọi lối "-" Mock (gõ "-", nút Vắng, ⋯ Vắng). Ba câu: gõ "-" là dời sang TUẦN NGAY SAU TUẦN THI
 * (không theo tuần hiện tại — L1); vắng lần 2 là huỷ (L2); MT cũ của kỹ năng = Không dự thi (L3). `lan` = số lần vắng tính từ lần xếp tay gần nhất
 * (`absence_move_count`). Không còn "thẻ Quản lý" (L4): vướng lượt khác thì máy chủ vẫn dời, chỉ cảnh báo.
 */
export function chuyenVang(o: { lan: number; tuanThi: string; homNay: string }): { kq: 'doi' | 'huy' | 'khong-du-thi'; tuanDich: string | null } {
  if (laMtCuKyNang(o.tuanThi, o.homNay)) return { kq: 'khong-du-thi', tuanDich: null };
  if (o.lan >= 1) return { kq: 'huy', tuanDich: null };
  return { kq: 'doi', tuanDich: tuanKeTiep(mondayOfDate(o.tuanThi)) };
}

/** Hoàn tác "-" (21/10): 10 giây trên web; máy chủ nhận thêm 5 giây cho mạng chậm. */
export const HOAN_TAC_VANG_MS = 10_000;
export function duocHoanTacVang(ghiLuc: string | null | undefined, bayGio: number): boolean {
  return !!ghiLuc && bayGio - Date.parse(ghiLuc) <= HOAN_TAC_VANG_MS + 5_000;
}

/** Đợt 61 ý 47: đã dời vì vắng mà tuần mới chưa tới — ghi vắng nữa là không ghi gì, máy chủ từ chối bằng câu này. */
export const CAU_DA_DOI_VANG = '{x} đã ghi vắng, dời sang {tuan}. Tới tuần đó mới ghi vắng tiếp được.';

/**
 * Kết quả một lần ghi vắng (máy chủ trả): `doi` lần 1 dời tuần (`canhBao` khi vướng lượt khác — vẫn dời, L4) · `huy` lần 2 huỷ ·
 * `khong-du-thi` MT cũ / lớp thường ≥ 2 tuần · `cho-o-kia` "-" chưa chốt (hiếm: Writing "-" một task ghi cả hai từ CV-SUA-1011; MT0 theo luật Mock từ 14/11).
 */
export type KetQuaVang = { kq: 'doi' | 'huy' | 'khong-du-thi' | 'cho-o-kia'; tuanMoi?: string | null; canhBao?: string | null };

/** Thông báo sau khi ghi — nói đúng hậu quả (CA3-1). */
export function cauDaGhiVang(mon: string, tenHv: string | undefined, k: KetQuaVang | null | undefined): string {
  const em = tenHv ? ` · ${tenHv}` : '';
  if (k?.kq === 'khong-du-thi') return t('Đã huỷ {mon}{ai}', { mon, ai: em });
  const sau = k?.kq === 'doi' && k.tuanMoi ? t(' · dời {tuanMoi}', { tuanMoi: k.tuanMoi }) + (k.canhBao ? ` · ${dich(k.canhBao)}` : '') : k?.kq === 'huy' ? t(' · huỷ (vắng 2 lần)') : '';
  return t('Đã ghi vắng {mon}{em}{sau}', { mon, em, sau });
}

/**
 * LỚP THƯỜNG "-" (Q1 14/10, N38 mục 3): dời sang TUẦN NGAY SAU TUẦN THI (như Mock L1); tuần thi cách tuần hiện tại ≥ 2 tuần → Không dự thi
 * (không dời, không tính vắng, hết nợ). Vắng bao nhiêu lần cũng không huỷ.
 */
export function luatVangThuong(tuanThi: string, homNay: string): { khongDuThi: true } | { khongDuThi: false; tuanMoi: string } {
  if (laMtCuKyNang(tuanThi, homNay)) return { khongDuThi: true };
  return { khongDuThi: false, tuanMoi: tuanKeTiep(mondayOfDate(tuanThi)) };
}

/**
 * ĐỢT 26 (N410) — GHI VẮNG BÂY GIỜ THÌ RA SAO: máy chủ gắn vào ô, nút "Vắng → …" và hộp ghi vắng chỉ đọc. `tuanMoi` = thứ Hai (ISO).
 * `lan` = số lần vắng đã có (Mock; lớp thường vắng bao nhiêu lần cũng dời). Lớp đã kết thúc → Không dự thi (không còn tuần để dời).
 */
export type VangRa = { kq: 'doi' | 'huy' | 'khong-du-thi'; tuanMoi: string | null };
export function vangSeRa(o: { thuong: boolean; lan: number; tuanThi: string | null; homNay: string; ketThuc: boolean }): VangRa | null {
  if (!o.tuanThi) return null;
  if (o.ketThuc) return { kq: 'khong-du-thi', tuanMoi: null };
  if (o.thuong) {
    const l = luatVangThuong(o.tuanThi, o.homNay);
    return l.khongDuThi ? { kq: 'khong-du-thi', tuanMoi: null } : { kq: 'doi', tuanMoi: l.tuanMoi };
  }
  const c = chuyenVang({ lan: o.lan, tuanThi: o.tuanThi, homNay: o.homNay });
  return { kq: c.kq, tuanMoi: c.tuanDich };
}

/** Chữ nút ghi vắng — nói trước kết quả: "Vắng → W4 SEP" · "Vắng → huỷ bài" · chưa biết thì "Vắng". */
export const chuNutVang = (v: VangRa | null | undefined, homNay: string): string =>
  !v ? t('Vắng') : v.kq === 'doi' ? t('Vắng → {tuan}', { tuan: tuanLich(v.tuanMoi, homNay) }) : t('Vắng → huỷ bài');

/** Câu đầu hộp ghi vắng: hậu quả của ĐÚNG lần này (N410) — thay câu nói chung "lần đầu dời, vắng 2 lần thì huỷ". */
export function cauVangRa(mon: string, v: VangRa, tuanThi: string | null, homNay: string): string {
  if (v.kq === 'doi') return t('Dời {mon} sang {tuan}', { mon, tuan: tuanLich(v.tuanMoi, homNay) });
  if (v.kq === 'huy') return t('Vắng lần 2: huỷ bài {mon}', { mon });
  return tuanThi && laMtCuKyNang(tuanThi, homNay) ? t('Đã qua 2 tuần: huỷ bài {mon}', { mon }) : t('Lớp đã kết thúc: huỷ bài {mon}', { mon });
}

/** ĐỢT 26 — mục ⋯ gỡ vắng; `tuan` = tuần bài về (null: bài không đổi tuần, hoặc giữ lịch vì buổi đã có điểm). */
export const chuBoVang = (tuan: string | null): string => (tuan ? t('Bỏ vắng, về {tuan}', { tuan }) : t('Bỏ vắng'));

/**
 * ĐỢT 26 — ô lớp thường ĐÃ GHI VẮNG vẽ gì ở tuần đang xem: tuần có dấu → "-" và "→ tuần mới"; tuần khác (bài đã sang) → ô TRỐNG và "vắng tuần cũ";
 * Không dự thi (không dời) → "-". `movedFromStart` = thứ Hai của tuần có dấu.
 */
export function oVang(o: { noShow: boolean; khongDuThi: boolean; movedFromStart: string | null; weekStart: string | null; tuanXem: string }):
  { hienDau: boolean; duoi: { chieu: 'den' | 'tu'; tuan: string } | null } {
  if (o.khongDuThi) return { hienDau: true, duoi: null };
  if (!o.noShow || !o.movedFromStart) return { hienDau: false, duoi: null };
  if (o.tuanXem !== o.movedFromStart) return { hienDau: false, duoi: { chieu: 'tu', tuan: o.movedFromStart } };
  return { hienDau: true, duoi: o.weekStart && o.weekStart !== o.movedFromStart ? { chieu: 'den', tuan: o.weekStart } : null };
}

/**
 * ĐỢT 26 — chữ trong ô số câu đúng ra lệnh gì về dấu "-": `ghi` · `go` (bỏ vắng) · `thoi` (bỏ bản nháp, không gửi) · null (đi đường nhập điểm).
 * `hienDau` = ô đang hiện "-"; `daDoi` = môn đã dời vì vắng (dù ô ở tuần mới đang trống); `goLai` = người dùng vừa gõ thật.
 * Ô trống ở tuần mới mà xoá trống → null: không bao giờ gỡ vắng từ một ô không hiện "-".
 */
export function lenhDau(o: { chu: string; hienDau: boolean; daDoi: boolean; chuaToiTuan: boolean; goLai: boolean }): 'ghi' | 'go' | 'thoi' | null {
  if (o.chu === '-') return (o.hienDau && !o.goLai) || (o.daDoi && o.chuaToiTuan) ? 'thoi' : 'ghi';
  return o.chu === '' && o.hienDau ? 'go' : null;
}

/**
 * LÝ DO "ĐÃ HUỶ" MỘT KỸ NĂNG MT (Rulebook §21.4 T5, UI-CHAM-TEST): vắng lần 2 (`huyVang`) → "vắng 2 lần" · huỷ khác của kỹ năng (thẻ dời cũ bị
 * từ chối / hết hạn — dữ liệu trước N38) → "QL từ chối dời". MT cũ "-" không phải huỷ (Không dự thi, N38 L3). Cả lượt huỷ → null.
 */
export function lyDoHuy(o: { huyVang?: boolean; huyTay?: boolean; huyQuaHan?: boolean; sit?: string | null }): string | null {
  if (o.huyQuaHan) return t('chưa chấm');   // N484: quá 30 ngày chưa chấm (`huy_vang = 3`) — còn thiếu điểm, không phải huỷ
  if (o.huyVang) return t('vắng 2 lần');
  if (o.huyTay) return null;   // NHAP-DIEM-b: Huỷ điểm tay — chỉ "huỷ"
  return o.sit === 'cancelled' ? t('Head từ chối dời') : null;
}

/** N342: mã riêng cho ô "-" ở MT cũ (`no_show_cu`), không có trong `attempt_skills.huy_vang`. */
const MA_KHONG_THI = 4;
/** N314: lý do từ mã `attempt_skills.huy_vang` của kỹ năng đã huỷ (1 vắng 2 lần · 2 huỷ tay · 3 chưa chấm · 4 "-" ở MT cũ · khác: dữ liệu trước N38). Chip rê thấy lý do nên huỷ tay cũng có chữ. */
export const lyDoHuyTuMa = (ma: number | null | undefined): string =>
  ma === MA_KHONG_THI ? t('không thi') : lyDoHuy({ huyVang: ma === 1, huyTay: ma === 2, huyQuaHan: ma === 3, sit: 'cancelled' }) ?? t('huỷ tay');

/** N314: từ dòng lịch kỹ năng ĐÃ NẠP của một lượt — kỹ năng phải học bị huỷ (mã lý do) · đang vắng. Bảng điểm MT vẽ "Đã huỷ" / "Vắng"; "–" chỉ còn nghĩa chưa có điểm.
 *  N342: ô "-" ở MT cũ (`no_show_cu`, dòng điểm `diem` đã nạp) cũng là "Đã huỷ"; W1 và W2 cùng "-" thì gộp `writing` như kỹ năng huỷ. */
export function huyVangKn(rows: readonly { skill: string; required?: number; sit_status: string; huy_vang?: number | null }[] | undefined,
  diem?: readonly { skill: string; band?: number | null; raw_score?: number | null; no_show_cu?: number | null }[]): { huyKn: Record<string, number>; vangKn: string[] } {
  const hoc = (rows ?? []).filter((k) => k.required !== 0);
  const cu = (diem ?? []).filter((d) => d.no_show_cu && (d.band ?? null) === null && (d.raw_score ?? null) === null
    && hoc.some((k) => k.skill === d.skill || (k.skill === 'writing' && d.skill.startsWith('writing')))).map((d) => d.skill);
  const caW = cu.includes('writing1') && cu.includes('writing2');
  return { huyKn: Object.fromEntries([...[...new Set(cu.map((k) => (caW && k.startsWith('writing') ? 'writing' : k)))].map((k) => [k, MA_KHONG_THI] as const),
    ...hoc.filter((k) => k.sit_status === 'cancelled').map((k) => [k.skill, k.huy_vang ?? 0] as const)]),
    vangKn: hoc.filter((k) => k.sit_status === 'absent').map((k) => k.skill) };
}
