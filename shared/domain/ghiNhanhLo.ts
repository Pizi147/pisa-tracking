/**
 * CV-3b / CV-5 (N106 PTA chốt): Ghi nhanh Kết quả PA lô — phần THUẦN (web `CaseLo` dùng, phép kiểm `prGhiNhanh` khoá).
 *  · Tick được: việc máy chủ báo ghi nhanh được (`ghiNhanh` — PA thường, không Tutor / Mini Test / kết quả cuối) và chưa lưu trong lần mở.
 *  · Thân gửi từng PA: MỘT Tiến triển + MỘT nhận xét chung (đã cắt khoảng trắng), quyết định Giữ nguyên — như lưới cũ.
 *  · Lưu lần lượt (Netlify cắt lời gọi dài): PA lỗi giữ lại kèm lý do, PA khác vẫn lưu; PA không còn trong danh sách đọc lại → lỗi tại dòng.
 */
import { nguoiCuaPa, thanKetQuaTuan } from './paDongBo.ts';

export type ViecGhiNhanh = { key: string; paId?: number | null; ghiNhanh?: boolean };
export type PaGhiNhanh = { id: number; kind: string; cycleNo: number; performer: string | null; performerUserId: number | null; nhap: { luc?: string | null } | null };

export const tickGhiNhanhDuoc = (x: ViecGhiNhanh, daLuu: ReadonlySet<string>): boolean => !!x.ghiNhanh && !!x.paId && !daLuu.has(x.key);

export function thanGhiNhanh(pa: PaGhiNhanh, o: { outcome: string; note: string; homNay?: string | null }) {
  return {
    decision: 'keep', outcome: o.outcome, note: o.note.trim(), observedOn: o.homNay || undefined, ky: pa.cycleNo, nhapCoSo: pa.nhap?.luc ?? null, tuLuoi: true,
    ...thanKetQuaTuan({ kind: pa.kind, soBuoi: null }, '1', nguoiCuaPa(pa)),
  };
}

/** Lưu lần lượt `ds` (đã tick). `gui(paId, than)` ném lỗi = PA đó lỗi. Trả khoá đã lưu + lý do lỗi theo khoá. */
export async function luuGhiNhanh(ds: readonly ViecGhiNhanh[], pas: readonly PaGhiNhanh[], o: { outcome: string; note: string; homNay?: string | null },
  gui: (paId: number, than: ReturnType<typeof thanGhiNhanh>) => Promise<unknown>, chuPaDoi: string, chuLoi: string): Promise<{ ok: string[]; loi: Record<string, string> }> {
  const paCua = new Map(pas.map((p) => [p.id, p]));
  const ok: string[] = [];
  const loi: Record<string, string> = {};
  for (const x of ds) {
    const pa = x.paId ? paCua.get(x.paId) : undefined;
    if (!pa) { loi[x.key] = chuPaDoi; continue; }
    try { await gui(pa.id, thanGhiNhanh(pa, o)); ok.push(x.key); }
    catch (e: any) { loi[x.key] = e?.message || chuLoi; }
  }
  return { ok, loi };
}
