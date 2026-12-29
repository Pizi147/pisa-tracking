/**
 * Đợt 40b (N479, N499 ④): KHÔI PHỤC vi phạm máy tự rút (`rut_luc`, GV không phản hồi trả lại) và Hoàn tác trong `HOAN_TAC_PHUT` phút.
 * Khôi phục = ghi lại như vi phạm chờ xử lý, hạn đếm từ hôm nay (`khoi_phuc_luc`). Lần xử lý đã huỷ, bậc, `phan_hoi_ngay` giữ nguyên; không vào lần đang dở, không tin TVV.
 * Đường gọi: `khoiPhucViPham` / `hoanTacKhoiPhuc` (xuLy.ts) rẽ sang đây.
 */
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { can, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { DA_DOI_SAU, HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, timGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { conflict, forbidden, nowIso } from '../util.ts';
import { dongDotXuLyCu } from '../worklist/giaoViec.ts';
import { canManageDiscipline, chanLanLoTrinhCu, laLanLoTrinhCu, studentCtx } from './access.ts';
import { nguoiNhanTin, tinViPhamMoi } from './nhacNho.ts';
import { chotHanXuLy, trangThaiYThuc } from './trangThai.ts';
import { addHistory, violationsByIds, type ViolationView } from './violations.ts';
import { baoKhiGhiViPham } from './xuLy.ts';

const LOAI = 'khoi_phuc_rut';
type Vp = { student_id: number; reported_by: number; cycle_id: number | null };

/** GVCN lớp HV đang học, Head, Admin; người ghi khi còn dạy HV. Người được giao việc, GVCN lớp cũ: không. */
const coQuyen = (p: Principal, v: Vp): boolean => canManageDiscipline(p, v.student_id)
  || (v.reported_by === p.userId && can(p, PERMISSIONS.VIOLATION_RECORD, studentCtx(v.student_id)));
export const khoiPhucRutDuoc = (p: Principal, v: Vp & { rut_luc: string | null }): boolean => !!v.rut_luc && coQuyen(p, v) && !laLanLoTrinhCu(v);

/* `nhac`: trước khi rút đã là nhắc nhở. Dòng rút trước Đợt 40b chưa có lịch sử `rut` → lần đổi `chi_nhac` cuối, việc Trao đổi với PH của nhắc nhở, nhật ký lúc ghi. */
const DONG = `SELECT v.id, v.student_id, v.reported_by, v.cycle_id, v.rut_luc, v.khoi_phuc_luc, s.full_name AS ten, s.student_code AS ma,
    COALESCE((SELECT h.old_value FROM violation_history h WHERE h.violation_id = v.id AND h.field = 'rut' ORDER BY h.id DESC LIMIT 1),
      (SELECT h.new_value FROM violation_history h WHERE h.violation_id = v.id AND h.field = 'chi_nhac' ORDER BY h.id DESC LIMIT 1),
      EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.nhac_nho_id = v.id)
        OR EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'violation' AND a.action = 'violation.record' AND a.entity_id = v.id AND a.after_json LIKE '%"chiNhac":true%')) AS nhac
  FROM violations v JOIN students s ON s.id = v.student_id WHERE v.id = ?`;
type DongRut = Vp & { id: number; rut_luc: string | null; khoi_phuc_luc: string | null; ten: string; ma: string; nhac: string | number };
function docRut(p: Principal, id: number): DongRut {
  const r = db().prepare(DONG).get(id) as DongRut;
  if (!coQuyen(p, r)) throw forbidden('Chỉ người ghi vi phạm, GVCN hoặc Head khôi phục được vi phạm này.');
  chanLanLoTrinhCu(r);
  return r;
}

export function khoiPhucRut(p: Principal, id: number): { ok: true; violation: ViolationView } {
  const r = docRut(p, id), sid = r.student_id, luc = nowIso(), nhac = Number(r.nhac) === 1;
  const conn = db(), tinRut = `vp-rut:${id}`;
  tx(() => {
    const truoc = trangThaiYThuc([sid]).get(sid)!;
    dongDotXuLyCu([truoc]);   // như lúc ghi: đợt mới không mang hạn của đợt trước
    const { g } = chayCoChup(conn, [
      { bang: 'violations', dk: 'id = ?', args: [id], k: 'sua' },
      { bang: 'notifications', dk: 'dedup_key = ?', args: [`yt-bat-buoc:${sid}:${demoToday()}`], k: 'ca' },
      { bang: 'notifications', dk: 'dedup_key = ?', args: [tinRut], k: 'sua' },
      { bang: 'notifications', dk: 'dedup_key = ?', args: [`vp-cn:[${id}]`], k: 'ca' },
    ], () => {
      if (!conn.prepare(`UPDATE violations SET chi_nhac = ?, rut_luc = NULL, khoi_phuc_luc = ?, updated_at = ?, han_xu_ly = NULL WHERE id = ? AND rut_luc = ?`)
        .run(nhac ? 1 : 0, luc, luc, id, r.rut_luc).changes) throw conflict(DA_KHOI_PHUC);
      conn.prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(tinRut);
      xoaNho();
      const trang = trangThaiYThuc([sid]), nhan = nguoiNhanTin([sid]);
      if (!baoKhiGhiViPham(p, trang.get(sid)!, r.ten, nhan.get(sid)?.giu ?? null, truoc.soBatBuoc > 0)) tinViPhamMoi([id], { chiGvcn: true, boi: p.userId, trang, nhan });   // N503: GVCN phải quyết như vi phạm mới
      chotHanXuLy([sid], { trang, nhan });
    });
    luuGhiDao(conn, { loai: LOAI, bang: 'violations', id, nguoi: p.userId, ghi: g });
    addHistory(id, 'khoi_phuc', r.khoi_phuc_luc, luc, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'violation.khoi_phuc_rut', entityType: 'violation', entityId: id, entityLabel: `${r.ma} · Khôi phục vi phạm hệ thống rút` });
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([id])[0] };
}
export const DA_KHOI_PHUC = 'Vi phạm này đã được khôi phục — tải lại trang.';

/** Lần khôi phục máy rút gần nhất chưa Hoàn tác, khi sau đó chưa có Khôi phục từ Lịch sử (N158) nào khác. */
export function lanKhoiPhucRut(v: { id: number; khoi_phuc_luc: string | null }): BanGhiDao | null {
  const g = v.khoi_phuc_luc ? timGhiDao(db(), LOAI, 'violations', v.id) : null;
  return g && v.khoi_phuc_luc! <= g.luc ? g : null;
}

/** Trả dòng vi phạm y như trước Khôi phục. Đã vào lần xử lý, đã ghi nhận, đã sửa, đang bị trả lại → 409. */
export function hoanTacKhoiPhucRut(p: Principal, id: number, g: BanGhiDao): { ok: true; violation: ViolationView } {
  const r = docRut(p, id), sid = r.student_id, conn = db();
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Quá thời gian Hoàn tác — vi phạm đã ở cụm chờ.');
  tx(() => {
    if (conn.prepare(`SELECT 1 FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id WHERE mv.violation_id = ?1 AND m.status IN ('done', 'cho_duyet', 'da_duyet')
        UNION ALL SELECT 1 FROM vi_pham_tra_lai WHERE violation_id = ?1 AND trang_thai = 'mo' LIMIT 1`).get(id)) throw conflict(DA_DOI_SAU);
    daoLai(conn, g, p.userId);
    xoaNho();
    const trang = trangThaiYThuc([sid]);
    chotHanXuLy([sid], { trang });
    dongDotXuLyCu([trang.get(sid)!]);
    addHistory(id, 'khoi_phuc', r.khoi_phuc_luc, null, p.userId, 'Hoàn tác');
    writeAudit({ actorUserId: p.userId, action: 'violation.khoi_phuc_rut.hoan_tac', entityType: 'violation', entityId: id, entityLabel: `${r.ma} · Hoàn tác Khôi phục vi phạm hệ thống rút` });
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([id])[0] };
}
