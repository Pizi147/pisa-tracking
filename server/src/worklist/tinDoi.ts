/**
 * Đợt 96 (N637, `docs/superpowers/specs/2027-01-02-dot-96/ke-hoach.md` mục 4): tin "ai đổi gì" của một việc, khoá `gv:{loại}:{id}:doi:{người sửa}:{nhật ký}`.
 * Một lần Lưu một tin. Sửa lại đúng một ô đó trong 30 phút kể từ lần đầu mà người nhận CHƯA ĐỌC thì sửa chữ tin đó, giữ "cũ" của lần đầu; về đúng như cũ thì gỡ.
 * Người phụ trách không phải ô tự lưu: mỗi lần đổi một tin, Hoàn tác gỡ đúng tin của lần đó.
 */
import { createHash } from 'node:crypto';
import { db } from '../db.ts';
import { chuMotDong } from '../../../shared/domain/chuDinhDang.ts';
import { NHAN_O_DOI, type MucDoi, type ODoi } from '../../../shared/domain/tinChuong.ts';
import { hanTin } from './hanGio.ts';

const KHUNG_MS = 30 * 60_000, THU_TU = Object.keys(NHAN_O_DOI);
const dau = (x: string | null | undefined): string => (x ? createHash('sha1').update(x).digest('base64url').slice(0, 12) : '');
/** `cu`, `moi` = giá trị đang lưu (so "về như cũ"); `hien` = chữ hiện trong tin, khi khác giá trị lưu. */
export const mucDoi = (o: ODoi, cu: string | null | undefined, moi: string | null | undefined, hien: readonly [string | null, string | null] = [cu || null, moi || null]): MucDoi =>
  ({ o, cu: hien[0], moi: hien[1], tu: dau(cu), den: dau(moi) });
/** Tin chỉ mang đoạn đầu của mô tả mới. */
export const mucMoTa = (cu: string | null, moi: string | null): MucDoi => { const s = chuMotDong(moi); return mucDoi('mo_ta', cu, moi, [null, s.length > 120 ? `${s.slice(0, 120).trimEnd()}…` : s || null]); };
/** `cu`, `moi` = "yyyy-mm-dd" hoặc "yyyy-mm-dd hh:mm" (`hanKemGio`). */
export const mucHan = (cu: string | null, moi: string | null): MucDoi => { const chu = (h: string | null) => (h ? hanTin(h.slice(0, 10), h.slice(11, 16) || null) : null); return mucDoi('han', cu, moi, [chu(cu), chu(moi)]); };

/** Các ô thật sự đổi, theo thứ tự kể. */
export const mucThat = (muc: readonly MucDoi[]): MucDoi[] => muc.filter((m) => m.tu !== m.den).sort((a, b) => THU_TU.indexOf(a.o) - THU_TU.indexOf(b.o));
/** Hai bản thân tin: đủ, và không kèm nội dung (người chỉ thấy tên việc). */
export const thanDoi = (muc: readonly MucDoi[]) => ({ du: JSON.stringify({ doi: muc }), kin: JSON.stringify({ doi: muc.map(({ o, tu, den }) => ({ o, tu, den })) }) });
export const nhanDoi = (ten: string | null | undefined, muc: readonly MucDoi[]): string => `${ten ?? 'Ai đó'} đã đổi ${muc.map((m) => NHAN_O_DOI[m.o]).join(', ')}`;

type Dong = { id: number; u: number; khoa: string; title: string; body: string | null; luc: string; eid: number | null };
/** Tin báo sửa chưa đọc của việc `goc` ("gv:{loại}:{id}") do `nguoi` sửa; mới trước. */
export const docTinDoi = (goc: string, nguoi: number) => (): Dong[] => db().prepare(`SELECT id, user_id AS u, dedup_key AS khoa, title, body, created_at AS luc, entity_id AS eid FROM notifications
    WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NULL ORDER BY id DESC /* mot */`).all(`${goc}:doi:${nguoi}:`, `${goc}:doi:${nguoi};`) as Dong[];
export type TinSua = { khoa: string; title: string; body: string };
/**
 * Lần sửa một ô `muc` gặp tin chưa đọc của đúng ô đó: `go` = người có tin vừa gỡ vì chữ về như cũ, `sua` = người → tin cần viết lại. `eid`: tin của đúng HV đó (hạn bàn giao từng HV).
 */
export function gopTinDoi(goc: string, nguoi: number, muc: readonly MucDoi[], eid: number | null = null): { go: number[]; sua: Map<number, TinSua> } {
  const go: number[] = [], xoa: number[] = [], sua = new Map<number, TinSua>(), [m] = muc;
  if (muc.length !== 1 || m.o === 'nguoi') return { go, sua };
  for (const r of docTinDoi(goc, nguoi)()) {
    const ds = (JSON.parse(r.body ?? '{}') as { doi?: MucDoi[] }).doi;
    if (ds?.length !== 1 || ds[0].o !== m.o || r.eid !== eid || sua.has(r.u) || go.includes(r.u) || Date.now() - Date.parse(r.luc) > KHUNG_MS) continue;
    if (ds[0].tu === m.den) { go.push(r.u); xoa.push(r.id); } else sua.set(r.u, { khoa: r.khoa, title: r.title, body: JSON.stringify({ doi: [{ ...ds[0], den: m.den, ...('moi' in ds[0] && { moi: m.moi }) }] }) });
  }
  if (xoa.length) db().prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(xoa));
  return { go, sua };
}
