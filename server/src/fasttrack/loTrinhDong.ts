import { db } from '../db.ts';
import { loi } from '../util.ts';
import { laHeadQtCua, teachesClass, type Principal } from '../permissions.ts';
import { nhanLoTrinhMt } from '../../../shared/domain/index.ts';

/**
 * N198 (NV báo, chủ SP duyệt 10/12): lộ trình FT (LT1 / LT2 / RF / Khác) đã kết thúc → MT / Test của nó CHỈ XEM với mọi vai, trừ Head + Quản trị
 * (trong phạm vi) sửa như cũ (nhật ký như cũ). Lớp thường (route NULL) giữ như cũ (LOP-CU, chủ SP 11/11 — PTA đồng ý 10/12).
 * N199 (chủ SP 10/12): lượt có ô chờ mà tuần test ĐÃ TỚI lúc lộ trình kết thúc (`o_cho_tu <= ended_at`) = "đã test, chờ điểm" — vẫn là việc, GV nhập được
 * như lộ trình đang chạy tới khi đủ điểm (cờ `o_cho_tu` hết), rồi mới chỉ xem. Lượt chưa tới tuần đã huỷ lúc kết thúc (`huyMtLoTrinhDong`).
 * Dữ liệu cũ (chủ SP 10/12, "Theo đề xuất" PTA): lộ trình kết thúc TRƯỚC ngày deploy (`ended_at` < mốc) không có "chờ điểm" — lượt dở của nó không hiện lại là việc,
 * Head / QT vẫn nhập tay. Mốc = ngày migrate chạy lần đầu (`migratePrN199`), DB mới '' (luật áp từ đầu); thiếu khoá cũng coi như ''.
 * N363 (chủ SP 23/12, sửa N198): ĐIỂM của lượt đó GV / GVCN đang phân công ở lớp ghi trên lượt cũng sửa được (`diem`); dời tuần, tạo lượt, bỏ kỹ năng… vẫn chỉ Head + Quản trị.
 */

import { KHOA_MOC_N199, MOC_N199_SQL } from './mocN199.ts';
export { KHOA_MOC_N199, MOC_N199_SQL };

/** Mảnh SQL: lượt `a` thuộc lộ trình FT đã kết thúc và KHÔNG còn chờ điểm (N199) — chỉ xem, không là việc. Một lần đọc theo khoá chính. */
export const LT_DONG_SQL = (a: string) =>
  `EXISTS (SELECT 1 FROM learning_cycles ltd WHERE ltd.id = ${a}.cycle_id AND ltd.route IS NOT NULL AND ltd.status != 'active'
             AND NOT (${a}.status != 'cancelled' AND ${a}.o_cho_tu <= COALESCE(ltd.ended_at, '') AND COALESCE(ltd.ended_at, '') >= ${MOC_N199_SQL}))`;

type LuotLt = { cycle_status?: string | null; route?: string | null; cycle_ended_at?: string | null; status?: string | null; o_cho_tu?: string | null; moc_n199?: string | null };

/** Lượt của lộ trình FT đã kết thúc (cột `cycle_status` + `route` kèm sẵn ở `ATTEMPT_SELECT`; thiếu cột thì coi như đang chạy — máy chủ vẫn chặn lúc ghi). */
export const luotLtDong = (a: LuotLt): boolean => !!a.route && !!a.cycle_status && a.cycle_status !== 'active';

/** N199: lượt đó còn chờ điểm của tuần đã tới lúc kết thúc — sửa như lộ trình đang chạy (cùng điều kiện `LT_DONG_SQL`). */
export const choDiemLtDong = (a: LuotLt): boolean =>
  luotLtDong(a) && a.status !== 'cancelled' && !!a.o_cho_tu && a.o_cho_tu <= (a.cycle_ended_at ?? '') && (a.cycle_ended_at ?? '') >= (a.moc_n199 ?? '');

/** Lượt chỉ xem: lộ trình đã kết thúc, không còn chờ điểm. */
export const luotLtChiXem = (a: LuotLt): boolean => luotLtDong(a) && !choDiemLtDong(a);

/** Người xem bị khoá sửa lượt này (chỉ xem, không phải Head / Quản trị của lớp). `diem`: riêng ghi / sửa / xoá / khôi phục điểm — thêm GV, GVCN của lớp đó (N363). */
export const khoaLtDong = (p: Principal, a: LuotLt & { class_id?: number | null; student_id?: number | null }, diem = false): boolean =>
  luotLtChiXem(a) && !laHeadQtCua(p, a.class_id ? { classId: a.class_id } : { studentId: a.student_id ?? null })
  && !(diem && teachesClass(p, a.class_id ?? null));

/** Nhãn "LT1" / "RF 2" / tên Khác của một lộ trình — một câu (đếm cùng loại theo thứ tự mở, `id`: lộ trình đã về lộ trình cũ có `seq` nhỏ hơn, N558). */
export function nhanLoTrinhCua(cycleId: number): string {
  const c = db().prepare(
    `SELECT c.route, c.route_ten,
            (SELECT COUNT(*) FROM learning_cycles x WHERE x.student_id = c.student_id AND x.route = c.route AND x.route_ten IS c.route_ten AND x.id <= c.id) AS thu_tu
       FROM learning_cycles c WHERE c.id = ?`,
  ).get(cycleId) as any;
  return c ? nhanLoTrinhMt({ route: c.route, routeTen: c.route_ten, thuTu: c.thu_tu }) : '';
}

const chuChan = (nhan: string, diem = false) => loi(403, diem ? 'Lộ trình {lt} đã kết thúc: GV lớp đó, GVCN, Head hoặc Quản trị sửa được.'
  : 'Lộ trình {lt} đã kết thúc — chỉ Head hoặc Quản trị sửa được.', { lt: nhan });

/** Chặn ghi vào lượt `attemptId` (mọi đường ghi điểm / xoá điểm / dời / "-" / bỏ kỹ năng); `diem` = đường chỉ ghi điểm (N363). Một câu; lượt không có → bỏ qua (đường gọi tự 404). */
export function chanLuotLtDong(p: Principal, attemptId: number, diem = false): void {
  const a = db().prepare(
    `SELECT a.class_id, a.student_id, a.cycle_id, a.status, a.o_cho_tu, cy.route, cy.status AS cycle_status, cy.ended_at AS cycle_ended_at, ${MOC_N199_SQL} AS moc_n199
       FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = ?`,
  ).get(attemptId) as any;
  if (a && khoaLtDong(p, a, diem)) throw chuChan(nhanLoTrinhCua(a.cycle_id), diem);
}

/** Chặn tạo / dời lượt trong lộ trình `cycleId` đã kết thúc (Áp lịch gợi ý, Xếp MT mới khi em không còn lộ trình đang chạy). */
export function chanLtDong(p: Principal, cycle: { id: number; route?: string | null; status?: string | null; student_id?: number | null }, classId?: number | null): void {
  if (luotLtDong({ route: cycle.route, cycle_status: cycle.status }) && !laHeadQtCua(p, classId ? { classId } : { studentId: cycle.student_id ?? null })) {
    throw chuChan(nhanLoTrinhCua(cycle.id));
  }
}
