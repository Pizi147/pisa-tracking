/**
 * CV-3b / CV-5 (N106 PTA chốt): Ghi nhanh Kết quả PA lô — phần THUẦN (web `CaseLo` dùng, phép kiểm `prGhiNhanh` + `prTutorLo` khoá).
 *  · Tick được: việc máy chủ báo ghi nhanh được (`ghiNhanh` — PA thường, hoặc PA Tutor `loTutorDuoc`; không Mini Test / kết quả cuối) và chưa lưu trong lần mở.
 *  · Thân gửi từng PA: MỘT Tiến triển + MỘT nhận xét chung (đã cắt khoảng trắng), quyết định Giữ nguyên — như lưới cũ.
 *    PA Tutor (góp ý GV 03/12 B): thêm Số buổi đã học chung (a) + MỘT dòng Tutor tên trống (số buổi = a, Nội dung chung); "b" điền sẵn của PA.
 *  · Lưu MỘT lời gọi cả lô (`POST /interventions/ket-qua-lo`, mỗi PA một savepoint): PA lỗi giữ lại kèm lý do, PA khác vẫn lưu; PA không còn trong danh
 *    sách đọc lại / Tutor có nháp khác (`loiGhiRieng`) → lỗi tại dòng, không gửi.
 */
import { type BuoiTutor, nguoiCuaPa, nhapGonLuoi, soBuoiTu, thanKetQuaTuan } from './paDongBo.ts';
import { t } from '../i18n/index.ts';

export type ViecGhiNhanh = { key: string; paId?: number | null; ghiNhanh?: boolean };
export type PaGhiNhanh = {
  id: number; kind: string; cycleNo: number; performer: string | null; performerUserId: number | null;
  nhap: { luc?: string | null; soBuoi?: number | null; buoi?: BuoiTutor[] | null } | null;
  /** "b" điền sẵn của kỳ (luoi-ket-qua `buoiKy`) — PA Tutor. */
  buoiKy?: number | null;
};
/** Phần chung của lô. `soBuoi` / `noiDung`: chỉ PA Tutor dùng. */
export type ChungGhiNhanh = { outcome: string; note: string; homNay?: string | null; soBuoi?: string; noiDung?: string };

export const tickGhiNhanhDuoc = (x: ViecGhiNhanh, daLuu: ReadonlySet<string>): boolean => !!x.ghiNhanh && !!x.paId && !daLuu.has(x.key);

/** N259 (chủ SP 16/12): Ghi nhanh chỉ gộp PA cùng lớp + cùng kỹ năng — khoá nhóm của một việc Kết quả PA (máy chủ `ghiKetQuaLo` kiểm lại). */
export type ViecNhomGhiNhanh = ViecGhiNhanh & { studentId?: number | null; classId?: number | null; kyNang?: readonly string[] | null };
export const nhomGhiNhanh = (x: { classId?: number | null; kyNang?: readonly string[] | null }): string => `${x.classId ?? ''}|${(x.kyNang ?? []).join(' ')}`;
/** Việc `x` tick được: ghi nhanh được + nhóm của nó còn ≥ 2 HV ghi nhanh được (gộp mới có nghĩa). */
export const oTickGhiNhanh = (x: ViecNhomGhiNhanh, ds: readonly ViecNhomGhiNhanh[], daLuu: ReadonlySet<string>): boolean =>
  tickGhiNhanhDuoc(x, daLuu) && new Set(ds.filter((y) => tickGhiNhanhDuoc(y, daLuu) && nhomGhiNhanh(y) === nhomGhiNhanh(x)).map((y) => y.studentId ?? -1)).size >= 2;
/** N236 + N259: cột ô tick chỉ khi gộp còn làm được — có nhóm (lớp + kỹ năng) ≥ 2 HV còn ghi nhanh được (chưa lưu); không thì cả cột ẩn. */
export const coOTickGhiNhanh = (ds: readonly ViecNhomGhiNhanh[], daLuu: ReadonlySet<string>): boolean => ds.some((x) => oTickGhiNhanh(x, ds, daLuu));
/** PR-45 (chủ SP 16/12, ảnh "Kết quả PA · UB FT 29"): HV có ≥ 2 PA trong cùng Case (cùng kỹ năng) → MỘT mục — một tab, một dòng, một ô tick. Khoá = HV + Case. */
export const khoaCaseLo = (x: { key: string; studentId?: number | null; caseId?: number | null }): string => `${x.studentId ?? -1}|${x.caseId ?? x.key}`;
/** Gom việc theo `khoaCaseLo` (mục đầu của nhóm = PA tới trước trong danh sách); nhóm xếp theo kỹ năng L → R → W → S (PTA 16/12), cùng hạng giữ thứ tự xuất hiện. */
const hangKyNang = (x: { kyNang?: readonly string[] | null; kn?: string | null }): number => {
  const i = 'LRWS'.indexOf(((x.kyNang?.[0] ?? x.kn ?? '')[0] ?? '').toUpperCase());
  return i < 0 ? 9 : i;
};
export function gomTheoCase<T extends { key: string; studentId?: number | null; caseId?: number | null; kyNang?: readonly string[] | null; kn?: string | null }>(ds: readonly T[]): T[][] {
  const m = new Map<string, T[]>();
  for (const x of ds) { const k = khoaCaseLo(x); const g = m.get(k); if (g) g.push(x); else m.set(k, [x]); }
  return [...m.values()].sort((a, b) => hangKyNang(a[0]) - hangKyNang(b[0]));
}
/** N259: PA đã tick đầu tiên quyết nhóm; PA khác nhóm → lý do cạnh ô | null. */
export function lechNhomGhiNhanh(x: { classId?: number | null; kyNang?: readonly string[] | null }, mau: { classId?: number | null; kyNang?: readonly string[] | null } | null | undefined): string | null {
  if (!mau) return null;
  if ((x.classId ?? null) !== (mau.classId ?? null)) return t('khác lớp');
  return nhomGhiNhanh(x) !== nhomGhiNhanh(mau) ? t('khác kỹ năng') : null;
}

/** Góp ý GV 03/12 B: PA Tutor ghi theo lô được — không phải kết quả cuối, nháp (nếu có) gọn một dòng Tutor như lưới (`nhapGonLuoi`). */
export const loTutorDuoc = (pa: { kind: string; lanCuoi?: boolean }, nhapBuoi: readonly BuoiTutor[] | null | undefined): boolean =>
  pa.kind === 'tutor' && !pa.lanCuoi && nhapGonLuoi(nhapBuoi);

/** PA Tutor của lô phải ghi riêng: nháp nhiều dòng / có đánh giá, hoặc nháp đã có Số buổi đã học khác số chung. → câu ngắn | null. */
export function loiGhiRieng(pa: PaGhiNhanh, soBuoi: string | undefined): string | null {
  if (pa.kind !== 'tutor' || !pa.nhap) return null;
  if (!nhapGonLuoi(pa.nhap.buoi)) return t('Ghi riêng ở thân Case');
  const a = soBuoiTu(soBuoi);
  return pa.nhap.soBuoi != null && a != null && pa.nhap.soBuoi !== a ? t('Ghi riêng ở thân Case') : null;
}

export function thanGhiNhanh(pa: PaGhiNhanh, o: ChungGhiNhanh) {
  const tutor = pa.kind === 'tutor';
  const a = tutor ? soBuoiTu(o.soBuoi) : null;
  return {
    decision: 'keep', outcome: o.outcome, note: o.note.trim(), observedOn: o.homNay || undefined, ky: pa.cycleNo, nhapCoSo: pa.nhap?.luc ?? null, tuLuoi: true,
    ...thanKetQuaTuan({ kind: pa.kind, soBuoi: null }, tutor ? o.soBuoi ?? '' : '1', nguoiCuaPa(pa)),
    ...(tutor ? {
      ...(pa.buoiKy != null ? { buoiDuKien: pa.buoiKy } : {}),
      buoi: a ? [{ tutor: '', soBuoi: a, nhanXet: (o.noiDung ?? '').trim() }] : [],
    } : {}),
  };
}
export type ThanGhiNhanh = ReturnType<typeof thanGhiNhanh>;
export type KetQuaLo = { ok: number[]; loi: Record<string, string> };

/**
 * Lưu `ds` (đã tick) MỘT lời gọi: `guiLo(items)` → `{ ok: paId[], loi: { paId: câu } }`; ném lỗi = cả lô lỗi (chưa lưu gì). Trả khoá đã lưu + lý do lỗi theo khoá.
 */
export async function luuGhiNhanh(ds: readonly ViecGhiNhanh[], pas: readonly PaGhiNhanh[], o: ChungGhiNhanh,
  guiLo: (items: { paId: number; than: ThanGhiNhanh }[]) => Promise<KetQuaLo>, chuPaDoi: string, chuLoi: string): Promise<{ ok: string[]; loi: Record<string, string> }> {
  const paCua = new Map(pas.map((p) => [p.id, p]));
  const loi: Record<string, string> = {};
  const gui: { key: string; paId: number; than: ThanGhiNhanh }[] = [];
  for (const x of ds) {
    const pa = x.paId ? paCua.get(x.paId) : undefined;
    if (!pa) { loi[x.key] = chuPaDoi; continue; }
    const rieng = loiGhiRieng(pa, o.soBuoi);
    if (rieng) { loi[x.key] = rieng; continue; }
    gui.push({ key: x.key, paId: pa.id, than: thanGhiNhanh(pa, o) });
  }
  const ok: string[] = [];
  if (!gui.length) return { ok, loi };
  try {
    const kq = await guiLo(gui.map(({ paId, than }) => ({ paId, than })));
    const daLuu = new Set(kq.ok);
    for (const g of gui) {
      if (daLuu.has(g.paId)) ok.push(g.key);
      else loi[g.key] = kq.loi[String(g.paId)] || chuLoi;
    }
  } catch (e: any) { for (const g of gui) loi[g.key] = e?.message || chuLoi; }
  return { ok, loi };
}
