/**
 * PR-88 (N295 ㉔): báo trước khi LƯU ĐÈ quyết định chuyển lớp người khác vừa đổi. `moc` = lớp nguồn + nội dung quyết định lúc panel mở (máy chủ trả ở xem trước /
 * roster); web gửi lại khi lưu. So NỘI DUNG, không so `sua_luc` (cột này còn đổi khi GVCN xác nhận bàn giao). Không gửi mốc → như cũ.
 */
import { createHash } from 'node:crypto';
import { db } from '../db.ts';
import { loi } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { LENH_TU_DUYET_SQL, ghepMucTieu, mondayOfDate, tuanLich } from '../../../shared/domain/index.ts';
import { duocChuyenLop } from './quyenChuyenLop.ts';
import { COT_QD, LOAI_TUAN_SAU, khacQuyetDinh } from './hoanTacLenh.ts';

type Dong = Record<string, any>;
/** Ô tính vào mốc — ai ra quyết định không tính: lưu lại y như cũ thì không có gì để mất. */
export const cotMoc = (): string[] => [...COT_QD.filter((c) => c !== 'nguoi_ra_lenh'), 'han_gvcn'];

export const mocQuyetDinh = (lopNguonId: number, l: Dong | null | undefined): string => `${lopNguonId}:${l
  ? createHash('sha1').update(JSON.stringify(cotMoc().map((c) => (c === 'han_gvcn' ? l[c] != null : l[c] ?? null)))).digest('hex').slice(0, 16) : '-'}`;

/** Lớp nguồn lúc panel mở (null = không gửi mốc). */
export const lopCuaMoc = (moc: unknown): number | null => (typeof moc === 'string' ? Number(moc.split(':')[0]) || null : null);

/**
 * Đợt 22c Việc 12: quyết định mới nhất do CHÍNH người đang gửi vừa lưu (rớt mạng lúc máy chủ trả lời) → kèm nội dung + mã Hoàn tác của lượt đó. Web thấy trùng nội dung
 * vừa gửi thì coi là đã lưu, không gửi lần hai; khác thì vẫn báo. `kiemMoc` không nhận nội dung đang gửi nên phần so nằm ở web (`daLuuRoi`).
 */
function cuaToi(p: Principal, sid: number, l: Dong) {
  const daChuyen = l.trang_thai === 'da_chuyen';
  const g = db().prepare(`SELECT id, du_lieu FROM ghi_dao WHERE bang = 'students' AND doi_tuong_id = ? AND loai = ? AND nguoi = ? AND dao_luc IS NULL AND luc >= ? ORDER BY id DESC LIMIT 1`)
    .get(sid, daChuyen ? 'lenh.chuyen_ngay' : LOAI_TUAN_SAU, p.userId, l.tao_luc) as { id: number; du_lieu: string } | undefined;
  const sau = g && !daChuyen ? (JSON.parse(g.du_lieu) as { bang: string; sau: Dong[] }[]).find((m) => m.bang === 'lenh_chuyen_lop')?.sau[0] : undefined;
  /* Vào lớp rồi rời ngay trong tuần thì `raLenh` tự bỏ Bàn giao, dù ô đang bật → không so ô này. */
  const vao = l.han_gvcn == null && (db().prepare('SELECT substr(started_at, 1, 10) AS v FROM enrollments WHERE student_id = ? AND class_id = ? ORDER BY id DESC LIMIT 1').get(sid, l.lop_nguon_id) as Dong | undefined)?.v;
  return {
    lopDichId: l.lop_dich_id, tuan: l.tuan_bat_dau, lyDo: l.ly_do, mucTieu: ghepMucTieu(l.muc_tieu, !!l.khong_cam_ket), resetBac: !!l.reset_bac, banGiao: vao && mondayOfDate(vao) === mondayOfDate(l.tuan_bat_dau) ? undefined : l.han_gvcn != null,
    cuoiKhoa: l.boi_canh === 'cuoi-khoa', yeuCau: l.tu_yeu_cau_id, daChuyen, dao: g && (daChuyen || (sau && sau.id === l.id && !khacQuyetDinh(l, sau))) ? g.id : null,
  };
}

/**
 * Quyết định của HV khác lúc panel mở → 409 nói ai vừa làm gì, kèm `moc` mới để "Lưu đè" gửi lại (người thứ ba xen giữa vẫn bị báo). HV đã sang lớp → không có `moc`.
 * Chỉ người chuyển lớp được ở lớp nguồn của mốc mới nhận câu này (có tên HV). Gọi TRONG giao dịch ghi. Một câu.
 */
export function kiemMoc(p: Principal, sid: number, moc: unknown): void {
  const lopId = lopCuaMoc(moc);
  if (!lopId || !duocChuyenLop(p, lopId)) return;
  const r = db().prepare(
    `SELECT l.*, s.full_name AS hv, e.class_id AS lop_nay, c.code AS lop_nay_ma, d.code AS dich, CASE WHEN ${LENH_TU_DUYET_SQL('l')} THEN NULL ELSE ra.full_name END AS ai_ra, hu.full_name AS ai_huy,
        EXISTS (SELECT 1 FROM enrollments x WHERE x.student_id = s.id AND x.class_id = ?) AS tung_hoc
       FROM students s
       LEFT JOIN enrollments e ON e.id = (SELECT id FROM enrollments WHERE student_id = s.id AND status = 'active' ORDER BY id DESC LIMIT 1)
       LEFT JOIN classes c ON c.id = e.class_id
       LEFT JOIN lenh_chuyen_lop l ON l.id = (SELECT id FROM lenh_chuyen_lop WHERE student_id = s.id ORDER BY trang_thai = 'cho' DESC, sua_luc DESC, id DESC LIMIT 1)
       LEFT JOIN classes d ON d.id = l.lop_dich_id LEFT JOIN users ra ON ra.id = l.nguoi_ra_lenh LEFT JOIN users hu ON hu.id = l.huy_boi
      WHERE s.id = ?`,
  ).get(lopId, sid) as Dong | undefined;
  if (!r?.tung_hoc || !r.lop_nay) return;
  const cuaMinh = r.ai_ra != null && r.nguoi_ra_lenh === p.userId && r.lop_nguon_id === lopId;
  if (r.lop_nay !== lopId) {
    throw loi(409, '{hv} đã sang lớp {lop}', { hv: r.hv, lop: r.lop_nay_ma },
      { trung: true, ...(cuaMinh && r.trang_thai === 'da_chuyen' && r.lop_dich_id === r.lop_nay ? { cuaToi: cuaToi(p, sid, r) } : {}) });
  }
  const cho = r.trang_thai === 'cho' ? r : null, moi = mocQuyetDinh(lopId, cho);
  if (moi === moc) return;
  const chiTiet = { trung: true, moc: moi, theDong: !!cho && !cho.loi, ...(cho && cuaMinh ? { cuaToi: cuaToi(p, sid, cho) } : {}) };   // `theDong`: quyết định đã đóng thẻ đề xuất → Lưu đè đi đường chuyển lớp, không duyệt thẻ
  if (cho) throw loi(409, '{ai} vừa lưu: {hv} → {lop}', { ai: r.ai_ra ?? 'Hệ thống', hv: r.hv, lop: [r.dich, tuanLich(r.tuan_bat_dau, demoToday())].filter(Boolean).join(' · ') }, chiTiet);
  throw loi(409, '{ai} vừa huỷ quyết định của {hv}', { ai: r.ai_huy ?? 'Hệ thống', hv: r.hv }, chiTiet);
}

/** Roster: quyết định đang chờ (JSON của câu roster) → lớp · tuần để hiện + mốc. Các ô khác (lý do…) không ra web. */
export function lenhVaMoc(lopId: number, json: string | null): { lenhChuyen?: { lop: string | null; tuan: string; banGiao: boolean }; mocChuyen: string } {
  const l = json ? JSON.parse(json) as Dong : null;
  return { ...(l ? { lenhChuyen: { lop: l.lop, tuan: l.tuan, banGiao: l.han_gvcn != null } } : {}), mocChuyen: mocQuyetDinh(lopId, l) };
}
