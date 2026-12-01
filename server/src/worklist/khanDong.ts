/**
 * KC-1b (N127, chủ SP 02/12 "Khẩn ở MỌI việc"; PTA đồng ý 02/12): Khẩn cấp cho việc THEO LUẬT (chấm, Case, Báo cáo PH, Mini Test, lịch MT…) — việc tính khi đọc,
 * không id → cờ lưu theo KHOÁ DÒNG `/my-work` (`viec_khan_dong`). Việc giao (N58 / khung / việc tay) giữ đường cũ `POST /giao-viec/:loai/:id/khan`.
 * Quyền = `quanKhanCn` (Head / Quản trị / CX / GĐCN của chi nhánh việc) như việc giao. Đọc cờ: cùng câu `ganKhan` (0 câu thêm).
 * Khẩn KHÔNG lan việc chính → việc con; dòng gộp hiện Khẩn khi có việc bên trong khẩn (chỉ hiển thị — `laKhan`).
 * ponytail: khoá dòng chấm gồm tuần (`p{tuần}`) — đổi lịch tuần thì khoá đổi, cờ cũ mất (PTA chấp nhận 02/12); cần giữ thì chuyển sang id `viec_khoa`.
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { GROUP_META, myWork, type WorkGroupKey, type WorkItem } from './mywork.ts';
import { phamViXemViec } from './xemViec.ts';
import { giaoCuaDong, quanKhanCn } from './giaoViec.ts';

const TRAN_KHOA = 300;

/** Việc theo luật (đi `viec_khan_dong`): không giao được, không phải việc khung (khung chưa có id vẫn đi khối giao), không phải dòng gộp. */
export const laViecLuat = (x: WorkItem & { con?: readonly unknown[] | null }) => !giaoCuaDong(x) && !x.khungViec && !x.con?.length;
/** `khanDuoc` cho việc theo luật (0 câu — vai nạp sẵn): người xem bật / tắt được Khẩn ở panel. Dòng gộp: theo từng việc bên trong. */
export function ganKhanDuoc(p: Principal, dong: readonly (WorkItem & { con?: readonly WorkItem[] | null })[] | undefined): void {
  for (const it of dong ?? []) {
    for (const x of [it, ...(it.con ?? [])]) if (laViecLuat(x) && quanKhanCn(p, x.cn ?? null)) (x as WorkItem & { khanDuoc?: boolean }).khanDuoc = true;
  }
}

/**
 * `POST /viec-khan` { khoa, khan, khanCu } — bật / tắt Khẩn việc theo luật. Việc phải đang ở "Tất cả" của người bật (cùng hàm danh sách — không ai bật được việc
 * ngoài phạm vi, việc đã xong / khoá bịa → 404). So-và-đổi theo `khanCu` (409). Bật → MỘT tin "Khẩn cấp" cho người giữ việc; tắt → gỡ tin chưa đọc.
 */
export function datKhanDong(p: Principal, body: { khoa?: unknown; khan?: unknown; khanCu?: unknown; nhom?: unknown }): { khoa: string; khan: boolean } {
  const khoa = typeof body.khoa === 'string' ? body.khoa : '';
  if (!khoa || khoa.length > TRAN_KHOA) throw badRequest('Khoá việc không hợp lệ.');
  if (typeof body.khan !== 'boolean' || typeof body.khanCu !== 'boolean') throw badRequest('Thiếu trạng thái Khẩn cấp — mở lại việc rồi thử lại.');
  if (!phamViXemViec(p)) throw forbidden('Chỉ Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.');
  /* Tốc độ (đo 02/12: có nhóm 33 câu · không nhóm 1306 câu): `nhom` (nhóm của dòng, web gửi) BẮT BUỘC — chỉ dựng nhóm đó; vẫn là hàm danh sách thật nên khoá
     không thuộc nhóm / phạm vi → 404. */
  if (typeof body.nhom !== 'string' || !Object.hasOwn(GROUP_META, body.nhom)) throw badRequest('Thiếu nhóm việc — tải lại danh sách rồi thử lại.');
  const it = myWork(p, { nguoi: 'tat-ca', chiNhom: new Set([body.nhom as WorkGroupKey]) }).items?.find((x: WorkItem) => x.key === khoa);
  if (!it) throw notFound('Việc này không còn — có thể đã xong. Tải lại danh sách.');
  if (!laViecLuat(it)) throw badRequest('Việc này bật Khẩn cấp ở khối Phụ trách · Hạn của việc.');
  if (!quanKhanCn(p, it.cn ?? null)) throw forbidden('Chỉ Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.');
  const khan = body.khan;
  const CHAM = 'Khẩn cấp vừa được người khác đổi — mở lại việc để xem.';
  tx(() => {
    const co = !!db().prepare('SELECT 1 AS c FROM viec_khan_dong WHERE khoa = ?').get(khoa);
    if (co !== body.khanCu) throw conflict(CHAM);
    if (co === khan) return;
    if (khan) db().prepare('INSERT INTO viec_khan_dong (khoa, boi, luc) VALUES (?, ?, ?)').run(khoa, p.userId, nowIso());
    else db().prepare('DELETE FROM viec_khan_dong WHERE khoa = ?').run(khoa);
    const aid = writeAudit({ actorUserId: p.userId, action: 'giao_viec.khan', entityType: 'viec_dong', entityId: null, entityLabel: `${it.tieuDe} · ${khoa}`,
      before: { khan: co }, after: { khan } });
    const tien = `khan-dong:${khoa}:`;
    if (!khan) { db().prepare('DELETE FROM notifications WHERE substr(dedup_key, 1, ?) = ? AND read_at IS NULL').run(tien.length, tien); return; }
    if (it.ownerId && it.ownerId !== p.userId) {
      notify({ userId: it.ownerId, kind: 'giao_viec', title: `Khẩn cấp · ${it.tieuDe}`, entityType: it.studentId ? 'student' : null, entityId: it.studentId,
        dedupKey: `${tien}${aid}`, duong: `/cong-viec?viec=${encodeURIComponent(khoa)}`, han: it.due ?? null });
    }
  });
  return { khoa, khan };
}
