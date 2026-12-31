import { db, tx } from '../db.ts';
import { badRequest, chuTuDo, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { can, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { O_TRONG, PERMISSIONS, TRAN_CHU_DAI } from '../../../shared/domain/index.ts';
import { addJourney, writeAudit } from '../platform/audit.ts';
import { GhiDao, HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { LOAI_CHO_SQL, banGiaoCaseCho, ctxLopNhan, dungLaiKhoa, giaoChuCase } from './hanChuyenLop.ts';
import { caseDetail, caseTitleOf, loadCase } from './cases.ts';
import { ghiMoc } from './sosAuto.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';

/**
 * N140 PR-A2 (spec A mục 4): NGƯỜI NHẬN CHỌN sau khi GV cũ xong kỳ cuối (dòng `viec_han_lan` `cho_nhan`, `banGiaoCaseCho`).
 *  · Tiếp tục → người nhận thành chủ, PA đang chạy đi theo, hạn tính lại từ hôm nay, khoá chống trùng dựng lại (`giaoChuCase`).
 *  · Dừng hẳn (lý do tuỳ chọn) → Case đóng bởi người nhận (`closed_by`, `disposition = 'other'`, KHÔNG `system_close_reason`), PA còn chạy huỷ `dung_sau_ban_giao`
 *    (ngoài Hiệu quả PA — chỉ `completed` được đếm).
 * Ai chọn: người nhận, hoặc Quản lý duyệt Case (`CASE_APPROVE`) — làm thay, Tiếp tục thì chủ vẫn là người nhận. Hoàn tác ngắn (`hoanTacNhanCase`) đảo về chờ chọn.
 */
const LOAI_DAO = 'nhan_case';

function dongCho(caseId: number): { id: number; nguoi_cu: number; nguoi_moi: number; han_cu: string | null; ngay: string } {
  const h = db().prepare(`SELECT id, nguoi_cu, nguoi_moi, han_cu, ngay FROM viec_han_lan WHERE loai = 'cho_nhan' AND viec_id = ?`).get(caseId) as any;
  if (!h) throw conflict('Case này không còn chờ nhận — tải lại trang.');
  return h;
}

export function nhanCase(p: Principal, caseId: number, input: { chon?: unknown; lyDo?: unknown }) {
  const chon = input.chon;
  if (chon !== 'tiep_tuc' && chon !== 'dung') throw badRequest('Chọn Tiếp tục hoặc Dừng hẳn.');
  const lyDo = chuTuDo(input.lyDo, 'Lý do', TRAN_CHU_DAI);
  const conn = db();
  const c = loadCase(caseId);
  if (c.status === 'done') throw conflict('Case đã đóng.');
  return tx(() => {
    const h = dongCho(caseId);
    if (h.nguoi_moi !== p.userId && !can(p, PERMISSIONS.CASE_APPROVE, ctxLopNhan(c.eff_student_id))) {
      throw forbidden('Chỉ người nhận Case hoặc Head chọn được.');
    }
    const ten = (u: number) => (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(u) as any)?.full_name ?? O_TRONG;
    const luc = nowIso(), homNay = demoToday();
    const g = new GhiDao(conn);
    g.sua('sos_cases', 'id = ?', caseId);
    g.sua('case_interventions', `case_id = ? AND status IN ('planned', 'started')`, caseId);
    g.xoa('viec_han_lan', 'id = ?', h.id);
    const moi = [
      ['viec_han_lan', `loai LIKE 'chuyen_lop:%' AND (viec_id = ?1 OR viec_id IN (SELECT id FROM case_interventions WHERE case_id = ?1))`],
      ['sos_case_history', 'case_id = ?1'], ['case_milestones', 'case_id = ?1'], ['journey_events', `ref_table = 'sos_cases' AND ref_id = ?1`],
    ] as const;
    const lam = () => {
      conn.prepare('DELETE FROM viec_han_lan WHERE id = ?').run(h.id);
      if (chon === 'tiep_tuc') {
        chotTruocDoiNguoi({ caseIds: [caseId] });   // XM-2 N142 (gọi ở đây, không trong giaoChuCase: tránh import vòng hanChuyenLop ↔ viecDaXong)
        if (!giaoChuCase(caseId, h.nguoi_cu, h.nguoi_moi, p.userId, luc, h.ngay)) throw conflict('Người phụ trách Case vừa đổi — tải lại trang.');
        dungLaiKhoa(caseId, h.han_cu);
        return;
      }
      const note = `Dừng sau bàn giao từ ${ten(h.nguoi_cu)}${lyDo ? ` · ${lyDo}` : ''}`;
      conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'dung_sau_ban_giao', updated_at = ? WHERE case_id = ? AND status IN ('planned', 'started')`)
        .run(luc, caseId);
      conn.prepare(`UPDATE sos_cases SET status = 'done', closed_at = ?, closed_by = ?, dismiss_reason_code = 'other', dismiss_reason_text = ?, disposition = 'other',
          outcome_note = ?, updated_at = ? WHERE id = ?`).run(homNay, h.nguoi_moi, lyDo, note, luc, caseId);
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', ?, 'done', ?, ?)`)
        .run(caseId, c.status, p.userId, luc);
      ghiMoc(caseId, 'closed', homNay, note, p.userId, `dung_ban_giao:${caseId}:${luc}`);
      addJourney({ studentId: c.eff_student_id, cycleId: c.eff_cycle_id ?? null, eventType: 'case_closed', eventDate: homNay, title: 'Dừng Case sau bàn giao',
        detail: note, refTable: 'sos_cases', refId: caseId, createdBy: p.userId, dedupKey: `case_dung_ban_giao:${caseId}:${luc}` });
    };
    moi.reduce<() => void>((f, [bang, dk]) => () => g.theoDoi(bang, dk, [caseId], f), lam)();
    luuGhiDao(conn, { loai: LOAI_DAO, bang: 'sos_cases', id: caseId, nguoi: p.userId, ghi: g });
    writeAudit({ actorUserId: p.userId, action: chon === 'tiep_tuc' ? 'case.nhan_tiep_tuc' : 'case.nhan_dung', entityType: 'sos_case', entityId: caseId,
      entityLabel: caseTitleOf(c), before: { owner: h.nguoi_cu, status: c.status }, after: { owner: chon === 'tiep_tuc' ? h.nguoi_moi : h.nguoi_cu, lyDo } });
    return caseDetail(p, caseId);
  });
}

/** Hoàn tác ngắn: chỉ người vừa làm, trong `HOAN_TAC_PHUT` phút, khi chưa ai đổi Case / PA sau đó (`daoLai` báo 409 nếu có). */
function hoanTac(p: Principal, caseId: number, loai: string, action: string) {
  const conn = db();
  return tx(() => {
    const g = timGhiDao(conn, loai, 'sos_cases', caseId);
    if (!g || g.nguoi !== p.userId || Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Không hoàn tác được nữa.');
    daoLai(conn, g, p.userId);
    writeAudit({ actorUserId: p.userId, action, entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(loadCase(caseId)) });
    return caseDetail(p, caseId);
  });
}
/** Hoàn tác Tiếp tục / Dừng hẳn — Case về chờ chọn (cả PA đã huỷ / đã chuyển). */
export const hoanTacNhanCase = (p: Principal, caseId: number) => hoanTac(p, caseId, LOAI_DAO, 'case.nhan_hoan_tac');
/** Rà #2689 (6): Hoàn tác "Bàn giao ngay" — Case về giữ ở GV cũ (dòng giữ, khoá, chuông Nhận Case như trước). */
export const hoanTacBanGiaoNgay = (p: Principal, caseId: number) => hoanTac(p, caseId, 'ban_giao_ngay', 'case.ban_giao_ngay_hoan_tac');

/**
 * K2 (spec A mục 4.6): Head "Bàn giao ngay" — GV cũ vắng lâu / mất vai, Case đang giữ: thả ngay cho người nhận chọn (không chờ kỳ cuối). Lý do bắt buộc.
 * Kỳ GV cũ chưa ghi vẫn là "Chưa làm" của GV cũ ở sổ nghĩa vụ (không đặt lại hạn ở bước này).
 */
export function banGiaoNgay(p: Principal, caseId: number, input: { lyDo?: unknown }) {
  const lyDo = chuTuDo(input.lyDo, 'Lý do', TRAN_CHU_DAI);
  if (!lyDo) throw badRequest('Ghi lý do bàn giao ngay.');
  const c = loadCase(caseId);
  if (!can(p, PERMISSIONS.CASE_APPROVE, ctxLopNhan(c.eff_student_id))) throw forbidden('Chỉ Head bàn giao ngay được.');
  return tx(() => {
    const h = db().prepare(`SELECT loai FROM viec_han_lan WHERE loai = 'cho_chuyen' AND viec_id = ?`).get(caseId) as any;
    if (!h) throw notFound('Case này không đang giữ chờ bàn giao.');
    const conn = db();
    const { kq, g } = chayCoChup(conn, [
      { bang: 'viec_han_lan', dk: `viec_id = ? AND loai IN ${LOAI_CHO_SQL}`, args: [caseId], k: 'ca' },
      { bang: 'sos_cases', dk: 'id = ?', args: [caseId], k: 'sua' },
      { bang: 'notifications', dk: `entity_type = 'sos_case' AND entity_id = ? AND dedup_key LIKE 'case_nhan:%'`, args: [caseId], k: 'ca' },
    ], () => banGiaoCaseCho([caseId], nowIso(), p.userId, { ngay: true }));
    if (!kq) throw conflict('Không tìm được người nhận ở lớp HV đang học — chọn người phụ trách Case.');
    luuGhiDao(conn, { loai: 'ban_giao_ngay', bang: 'sos_cases', id: caseId, nguoi: p.userId, ghi: g });   // rà #2689 (6): Hoàn tác ngắn
    writeAudit({ actorUserId: p.userId, action: 'case.ban_giao_ngay', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c), after: { lyDo } });
    return caseDetail(p, caseId);
  });
}
