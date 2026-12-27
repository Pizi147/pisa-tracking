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
import { GROUP_META, NHOM_VIEC_TVV, myWork, type WorkGroupKey, type WorkItem } from './mywork.ts';
import { phamViXemViec } from './xemViec.ts';
import { giaoCuaDong, quanKhanCn, vaiHeadQt } from './giaoViec.ts';
import { khoaCoKhan, tenTinDong } from '../../../shared/domain/index.ts';
import { MINI_TEST_CHO_SQL, MINI_TEST_TOI_LUOT_SQL } from '../normal/cuoiKhoa.ts';
import { PA_GIU_MINI_TEST } from '../cases/giuKetQua.ts';
import { demoToday } from '../demoConfig.ts';

const TRAN_KHOA = 300;

/** Việc theo luật (đi `viec_khan_dong`): không giao được, không phải việc khung (khung chưa có id vẫn đi khối giao), không phải dòng gộp. */
/* YT-3 rà PTA (6): việc chính "SOS · {HV}" (`sos_cha:`) là MỘT việc dù lồng việc con — Khẩn của chính nó (không lan việc con). */
export const laViecLuat = (x: WorkItem & { con?: readonly unknown[] | null }) => !giaoCuaDong(x) && !x.khungViec && (!x.con?.length || x.key.startsWith('sos_cha:'));
/** N203 ② (chủ SP 10/12): việc theo luật phía TVV (+ Chốt ngày thi) — Head / Quản trị / CX / GĐCN; việc học thuật của GV (Case, chấm, Mini Test…) — Head / GĐCN / Quản trị. */
const quanKhanViecLuat = (p: Principal, it: WorkItem): boolean =>
  NHOM_VIEC_TVV.has(it.group) || it.key.startsWith('chot-ngay-thi:') ? quanKhanCn(p, it.cn ?? null, [it.ownerId]) : vaiHeadQt(p, it.cn ?? null);
/** `khanDuoc` cho việc theo luật (0 câu — vai nạp sẵn): người xem bật / tắt được Khẩn ở panel. Dòng gộp: theo từng việc bên trong. */
export function ganKhanDuoc(p: Principal, dong: readonly (WorkItem & { con?: readonly WorkItem[] | null })[] | undefined): void {
  for (const it of dong ?? []) {
    for (const x of [it, ...(it.con ?? [])]) if (laViecLuat(x) && quanKhanViecLuat(p, x)) (x as WorkItem & { khanDuoc?: boolean }).khanDuoc = true;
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
  if (!quanKhanViecLuat(p, it)) throw forbidden(NHOM_VIEC_TVV.has(it.group) ? 'Chỉ Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.' : 'Việc học thuật: chỉ Head, GĐCN hoặc Quản trị của chi nhánh bật / tắt được Khẩn cấp.');
  const khan = body.khan;
  const CHAM = 'Khẩn cấp vừa được người khác đổi — mở lại việc để xem.';
  /* Rà bảo mật #2558: cờ theo khoá CỜ (`khoaCoKhan` — bỏ |q, |u{người}) + HẠN lúc bật; dòng cũ khác hạn = cờ của việc đã xong → coi như chưa bật, bật lại ghi đè. */
  const kc = khoaCoKhan(khoa), han = it.due ?? null;
  /* Tin "Khẩn cấp": MỘT khoá mỗi (việc, người giữ) — bật / tắt / bật lại không gửi lặp; tắt gỡ tin chưa đọc theo khoá chính xác (chỉ mục `ix_notifications_dedup`). */
  const khoaTin = it.ownerId ? `khan-dong:${kc}:${it.ownerId}` : null;
  tx(() => {
    const r = db().prepare('SELECT han FROM viec_khan_dong WHERE khoa = ?').get(kc) as { han: string | null } | undefined;
    const co = !!r && (r.han ?? null) === han;
    if (co !== body.khanCu) throw conflict(CHAM);
    if (co === khan) return;
    if (khan) db().prepare('INSERT INTO viec_khan_dong (khoa, han, boi, luc) VALUES (?, ?, ?, ?) ON CONFLICT(khoa) DO UPDATE SET han = excluded.han, boi = excluded.boi, luc = excluded.luc')
      .run(kc, han, p.userId, nowIso());
    else db().prepare('DELETE FROM viec_khan_dong WHERE khoa = ?').run(kc);
    writeAudit({ actorUserId: p.userId, action: 'giao_viec.khan', entityType: 'viec_dong', entityId: null, entityLabel: `${it.tieuDe} · ${khoa}`,
      before: { khan: co }, after: { khan } });
    if (!khan) { if (khoaTin) db().prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(khoaTin); return; }
    if (khoaTin && it.ownerId !== p.userId) {
      notify({ nhom: 'viec', userId: it.ownerId!, kind: 'giao_viec', title: `Khẩn cấp · ${tenTinDong(it)}`, entityType: it.studentId ? 'student' : null, entityId: it.studentId,
        dedupKey: khoaTin, duong: `/cong-viec?viec=${encodeURIComponent(khoa)}`, han });
    }
  });
  return { khoa, khan };
}

/**
 * L53 (chủ SP 07/12): Khẩn cấp của Case mở NGOÀI Công việc (hồ sơ HV, hồ sơ lớp, Theo dõi) — khoá dòng `/my-work` của VIỆC TIẾP của Case (cùng mẫu khoá
 * `mywork.ts`: cause · ghi_nhan_xet · xnpa · action · minitest · support) + cờ đang bật (cùng hạn lúc bật, như `ganKhan`). MỘT câu đọc. Bật / tắt đi `datKhanDong` (kiểm lại
 * bằng danh sách thật). Việc tiếp không có dòng tương ứng (chờ duyệt, Hoàn thành Case…) → null (không nút).
 */
export function khanViecCase(p: Principal, caseId: number, k: string | null | undefined, vt: { loaiHan?: string | null; han?: string | null; paId?: number | null } | null, cn: number | null) {
  if (!vt) return null;
  const [khoa, nhom] = k === 'cho-nguyen-nhan' ? [`cause:${caseId}`, 'cause'] : k === 'cho-nhan-xet' ? [`ghi_nhan_xet:${caseId}`, 'ghi_nhan_xet']
    : vt.loaiHan === 'xac-minh-sos' && vt.paId ? [`xnpa:${vt.paId}`, 'xac_nhan_pa'] : vt.loaiHan === 'cap-nhat-pa' && vt.paId ? [`action:${vt.paId}`, 'ghi_ket_qua_pa']
    : vt.loaiHan === 'lap-pa' ? [`support:${caseId}`, 'no_plan'] : [null, null];
  if (!khoa) return null;
  /* Việc để sau 07/12 ④: lần ghi cuối PA Bổ trợ miễn phí đang chờ Mini Test → dòng Công việc là `minitest:{id}` (hạn của Mini Test), không `action:` —
     cùng điều kiện sinh dòng ở `mywork.ts` (còn chờ + tới ngày buổi cuối). Một câu, chỉ khi việc tiếp là Kết quả PA. */
  const mt = nhom === 'ghi_ket_qua_pa' ? db().prepare(`SELECT m.id, m.han FROM case_interventions iv JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro
      WHERE iv.id = ? AND iv.id = ${PA_GIU_MINI_TEST('m.nhom_bo_tro')} AND ${MINI_TEST_CHO_SQL()} AND ${MINI_TEST_TOI_LUOT_SQL()} ORDER BY m.id LIMIT 1`).get(vt.paId, demoToday()) as { id: number; han: string | null } | undefined : undefined;
  const [k2, n2, han] = mt ? [`minitest:${mt.id}`, 'mini_test', mt.han ?? null] : [khoa, nhom, vt.han ?? null];
  const r = db().prepare('SELECT han FROM viec_khan_dong WHERE khoa = ?').get(khoaCoKhan(k2)) as { han: string | null } | undefined;
  return { khoa: k2, nhom: n2, khan: !!r && (r.han ?? null) === han, duoc: vaiHeadQt(p, cn) };   // N203 ②: Case = học thuật
}
