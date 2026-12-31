/**
 * Đợt 43c · Việc 12 (N494 mục 8 ②, N499 ⑧): việc vừa sinh KHÔNG bật khung, chỉ có "Xem việc" ở thông báo: Case của Xét kỳ vọng, phần Báo cáo PH của đợt vừa mở,
 * việc họp chuyển theo người xếp lịch mới, SOS vừa ra khi nhập điểm. Lần lưu đã xong nên đọc lỗi thì ghi log và trả [], như `viecSinhCua`.
 */
import { DS_JSON, db } from '../db.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { layVuaRaSos } from '../platform/nguCanhRequest.ts';
import type { ViecSinh } from '../../../shared/domain/index.ts';
import { phanCongDangHoatDong, type Principal } from '../permissions.ts';
import { locXemCase } from '../cases/cases.ts';
import { viecBaoCaoPhGv } from '../classes/xuatBaoCaoPh.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { kiemXemTuyen } from '../yThuc/tuyen.ts';

const anToan = (viec: string, doc: () => ViecSinh[]): ViecSinh[] => {
  try { return doc(); } catch (e) { console.error('[viec-sinh]', viec, e); return []; }
};
const EM = `json_object('id', s.id, 'ten', s.full_name, 'lop', (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)) AS hv`;
type Dong = { id: number; ten: string; u: number | null; nguoi: string | null; hv: string };
const raViec = (p: Principal, loai: string, ds: Dong[]): ViecSinh[] => ds.map((r) => ({ loai, id: r.id, ten: r.ten, nguoi: r.nguoi, laToi: r.u === p.userId, han: null, em: JSON.parse(r.hv) }));

/** Case vừa tạo khi lưu Kỳ vọng: số câu không theo số Case. HV đã sang lớp FT chi nhánh khác thì người lưu không mở được Case nên không kể. */
export const caseVuaTao = (p: Principal, ids: readonly number[]): ViecSinh[] => (!ids.length ? [] : anToan('case', () => raViec(p, 'case', db().prepare(
  `SELECT k.id, k.title AS ten, k.owner_user_id AS u, u.full_name AS nguoi, ${EM} FROM sos_cases k JOIN students s ON s.id = k.student_id LEFT JOIN users u ON u.id = k.owner_user_id
    WHERE k.id IN (${DS_JSON}) ORDER BY s.full_name, k.id`).all(JSON.stringify(locXemCase(p, ids))) as Dong[])));

/** Việc Xếp lịch họp vừa đổi người theo lớp: một câu cho cả lô. */
export const hopVuaChuyen = (p: Principal, ids: readonly number[]): ViecSinh[] => (!ids.length ? [] : anToan('meeting', () => raViec(p, 'meeting', db().prepare(
  `SELECT mp.id, 'Xếp lịch meeting' AS ten, mp.nguoi_luat AS u, u.full_name AS nguoi, ${EM} FROM meeting_phan mp JOIN students s ON s.id = mp.student_id LEFT JOIN users u ON u.id = mp.nguoi_luat
    WHERE mp.id IN (${DS_JSON}) ORDER BY s.full_name, mp.id`).all(JSON.stringify(ids)) as Dong[])));

/** Phần Báo cáo PH phải viết ở lớp đang đứng cho đợt vừa thêm. Đợt mở ngày sau chưa có việc nên trả []. `ma`: mã đợt của lớp đó. */
export const bcPhVuaMo = (p: Principal, classId: number, ma: string): ViecSinh[] => anToan('bc_ph', () => {
  const pc = phanCongDangHoatDong().filter((a) => a.classId === classId), homNay = demoToday();
  const nguoi = [...new Set(pc.map((a) => a.userId))].map((userId) => ({ userId, assignments: pc.filter((a) => a.userId === userId) }));
  return viecBaoCaoPhGv(nguoi, homNay, getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay, { tatCa: new Set([classId]) }).filter((v) => v.classId === classId && v.dot === ma)
    .map((v) => ({ loai: 'bc_ph', id: v.userId, khoa: `bc-ph:${v.userId}:${v.classId}:${v.dot}`, ten: 'Viết Báo cáo PH', nguoi: v.ten, laToi: v.userId === p.userId, han: v.han, em: null }));
});

/** SOS vừa ra ở lần lưu điểm này. Không ra SOS thì 0 câu; người không xem được tuyến thì []. */
export function sosVuaRa(p: Principal): ViecSinh[] {
  const ids = layVuaRaSos();
  return !ids.length ? [] : anToan('sos_cha', () => ids.flatMap((id) => {
    try { const em = kiemXemTuyen(p, { loai: 'phoi_hop', khoa: String(id) }); return [{ loai: 'sos_cha', id, ten: `SOS · ${em?.ten ?? ''}`, nguoi: null, laToi: false, han: null, em }]; }
    catch (e: any) { if (e?.status === 403 || e?.status === 404) return []; throw e; }
  }));
}
