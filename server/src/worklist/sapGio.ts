/**
 * Đợt 23 · Việc 6 (N397): tin "Sắp tới giờ hạn" — trang đang mở báo việc của mình còn không quá 1 giờ (`POST /notifications/sap-gio`), máy chủ kiểm lại rồi ghi một tin cho mỗi
 * việc mỗi mốc giờ. Giờ chỉ lấy từ `viec_han_gio` (giờ họp không tính). Giờ đặt khi còn dưới 1 giờ thì thôi: tin giao việc / đổi hạn đã ghi giờ. Không đẩy điện thoại.
 * Việc xong, bỏ, đổi giờ → tin ẩn lúc đọc (`SAP_GIO_HET`, `khungHet` ở `platform/thongBao.ts`).
 */
import { db } from '../db.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import type { Principal } from '../permissions.ts';
import { notifyLo, type TinMoi } from '../platform/audit.ts';
import { badRequest, notFound } from '../util.ts';
import { daQuaHan, soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { tenTinDong } from '../../../shared/domain/tenViecDu.ts';
import { giaoCuaDong } from './giaoViec.ts';
import { hanTin } from './hanGio.ts';
import { GROUP_META, myWork, type WorkGroupKey, type WorkItem } from './mywork.ts';

const TOI_DA = 20, TRAN_KHOA = 300;
/** Ngày + giờ Việt Nam của mốc `ms` cộng 1 giờ. */
const sau1Gio = (ms: number): [string, string] => { const s = new Date(ms + 8 * 3_600_000).toISOString(); return [s.slice(0, 10), s.slice(11, 16)]; };
/** Bản ghi giữ giờ của một dòng: việc chính SOS theo lượt; Trao đổi với PH gộp nhiều nội dung thì giờ có thể ở nội dung bất kỳ. */
const viecCua = (it: WorkItem): [string, number][] => {
  if (it.key.startsWith('sos_cha:')) return [['sos', it.attemptId!]];
  if (it.noiDung) return it.noiDung.ids.map((id) => ['bao_ph', id]);
  const g = giaoCuaDong(it);
  return g ? [g] : [];
};

export function baoSapGio(p: Principal, body: { viec?: unknown }): { ok: true; n: number } {
  const vao = body.viec;
  if (!Array.isArray(vao) || !vao.length || vao.length > TOI_DA
    || vao.some((v) => typeof v?.khoa !== 'string' || !v.khoa || v.khoa.length > TRAN_KHOA || typeof v.nhom !== 'string' || !Object.hasOwn(GROUP_META, v.nhom))) {
    throw badRequest('Danh sách việc không hợp lệ.');
  }
  /* Chỉ dựng các nhóm web gửi, bằng đúng hàm danh sách "Của tôi" (như `datKhanDong`). */
  const cuaToi = new Map(((myWork(p, { chiNhom: new Set(vao.map((v) => v.nhom as WorkGroupKey)) }).items ?? []) as WorkItem[]).filter((x) => x.mine).map((x) => [x.key, x]));
  const viec = [...new Set(vao.map((v) => v.khoa as string))].map((khoa) => {
    const it = cuaToi.get(khoa);
    if (!it) throw notFound('Việc này không còn — có thể đã xong. Tải lại danh sách.');
    return it;
  }).filter((it) => it.due && it.gio && !it.choGvSua);   // chờ GV sửa: chưa tới lượt người giữ, như `ganGio` không tính Muộn

  const luc = new Map((db().prepare(`SELECT g.loai, g.ref_id, g.ngay, g.gio, g.luc FROM json_each(?) j
      JOIN viec_han_gio g ON g.loai = json_extract(j.value, '$[0]') AND g.ref_id = json_extract(j.value, '$[1]')`).all(JSON.stringify(viec.flatMap(viecCua))) as any[])
    .map((r) => [`${r.loai}:${r.ref_id}:${r.ngay} ${r.gio}`, r.luc as string]));
  const homNay = demoToday(), nay = gioNay(), toi = sau1Gio(Date.parse(`${homNay}T${nay}:00+07:00`));   // giờ nghiệp vụ, đúng cả khi đặt ngày demo
  const tin = viec.flatMap((it): TinMoi[] => {
    const ngay = it.due!.slice(0, 10), gio = it.gio!;
    const viecGio = viecCua(it).map(([loai, id]) => `${loai}:${id}:${ngay} ${gio}`).find((k) => luc.has(k));
    if (!viecGio || daQuaHan(ngay, gio, homNay, nay) || soHanGio(ngay, gio, ...toi) > 0 || soHanGio(ngay, gio, ...sau1Gio(Date.parse(luc.get(viecGio)!))) <= 0) return [];
    return [{ nhom: 'biet', userId: p.userId, kind: 'giao_viec', title: `Sắp tới giờ hạn · ${tenTinDong(it)}`, body: `Hạn ${hanTin(ngay, gio)}`, entityType: it.studentId ? 'student' : null, entityId: it.studentId,
      dedupKey: `sap-gio:${viecGio}`, duong: `/cong-viec?viec=${encodeURIComponent(it.key)}`, han: ngay }];
  });
  const co = new Set((db().prepare('SELECT dedup_key AS k FROM notifications WHERE user_id = ? AND dedup_key IN (SELECT value FROM json_each(?))')
    .all(p.userId, JSON.stringify(tin.map((t) => t.dedupKey))) as { k: string }[]).map((r) => r.k));
  const moi = tin.filter((t) => !co.has(t.dedupKey));
  if (moi.length) notifyLo(moi);
  return { ok: true, n: moi.length };
}
