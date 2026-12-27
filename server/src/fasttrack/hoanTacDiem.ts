import { db, tx } from '../db.ts';
import { loi, notFound } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { GhiDao, HOAN_TAC_PHUT, chayCoChup, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { writeAudit } from '../platform/audit.ts';
import { demoToday } from '../demoConfig.ts';
import { DA_HUY_THAT_SQL } from '../../../shared/domain/index.ts';
import { capNhatTinVang } from '../keHoach/tinVang.ts';
import { capNhatConOCho } from './conOCho.ts';
import { chamBuBaiCu, luotChiGhiDiem, refreshOutcome } from './attempts.ts';
import { refreshRegularOutcome } from '../normal/regular.ts';
import { entrySkillsOf } from './scoring.ts';
import { mocPaTheoDao } from './skillSchedule.ts';
import { dongDaoChuyenNgay } from '../classes/hoanTacChuyenNgay.ts';

/**
 * Rà chặn cứng ④ (PTA rà #2602): HOÀN TÁC SỬA ĐIỂM ĐÈ. Lần lưu đè một điểm bằng điểm khác chụp dòng ô (`ghi_dao` loại `sua_diem`) — CHỈ khi lần lưu
 * KHÔNG gây hệ quả ngoài ô (lượt, kỹ năng, Case / PA / tín hiệu / thẻ / chuông / mốc / Hành trình của HV y nguyên — `dauHeQua`) và không phải Thi lại.
 * Có hệ quả (vd sửa qua ngưỡng kỳ vọng làm Case khép, PA huỷ, chuông) → không cấp Hoàn tác (sửa lại thì đi đường thường, hệ quả tính lại như luật).
 * Đảo = trả NGUYÊN dòng ô (điểm, người nhập, lúc nhập, nhận xét, GV chấm, nhóm nguyên nhân) — chỉ người vừa lưu, trong `HOAN_TAC_PHUT`, dòng còn y như sau lần lưu.
 */
export const LOAI_SUA_DIEM = 'sua_diem';

/** Đợt 9: nhập điểm vào phần ĐÃ HUỶ (kèm "Thi tuần") — Hoàn tác trả điểm, tuần và trạng thái huỷ; tín hiệu / Case dựng trên điểm đó tính lại theo luật xoá điểm. */
const LOAI_BO_HUY = 'bo_huy_diem';
/** Đợt 45: "Bỏ vắng" — Hoàn tác trả đúng dấu, lịch, lần vắng như trước khi bỏ. Ghi lại "-" là một lần vắng MỚI: môn đang huỷ thì bị chặn, lịch được giữ thì dời thêm một tuần. */
export const LOAI_BO_VANG = 'bo_vang';

/** Dấu "hệ quả" của một lượt + HV, MỘT câu — so trước / sau lần lưu. Bỏ `updated_at` (ghi lại y giá trị không phải hệ quả). */
export function dauHeQua(attemptId: number): string {
  const r = db().prepare(
    `SELECT
       json_object('s', a.status, 'h', a.cancel_reason, 'o', a.o_cho_tu, 'b', a.bo_mon) AS luot,
       (SELECT json_group_array(json_array(skill, sit_status, planned_period_id)) FROM attempt_skills WHERE attempt_id = a.id) AS kn,
       (SELECT json_group_array(json_array(id, status, outcome, closed_at)) FROM sos_cases WHERE student_id = a.student_id) AS ca,
       (SELECT json_group_array(json_array(iv.id, iv.status, iv.closed_reason, iv.action_due)) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.student_id = a.student_id) AS pa,
       (SELECT json_group_array(json_array(id, status, case_id)) FROM case_signals WHERE student_id = a.student_id) AS sig, (SELECT MAX(id) FROM notifications) AS chuong, (SELECT MAX(id) FROM case_milestones) AS moc,
       (SELECT MAX(id) FROM sos_case_history) AS ls, (SELECT MAX(id) FROM journey_events) AS ht, (SELECT MAX(id) FROM yeu_cau_duyet) AS the,
       (SELECT json_group_array(json_array(id, trang_thai)) FROM yeu_cau_duyet WHERE hoc_vien_id = a.student_id) AS theHv
     FROM assessment_attempts a WHERE a.id = ?`,
  ).get(attemptId);
  return JSON.stringify(r ?? null);
}

/** Bắt đầu một lần lưu điểm: chụp dòng ô + dấu hệ quả. Gọi TRONG giao dịch lưu, trước khi ghi. */
export function batDauChupDiem(conn: any, attemptId: number, skill: string) {
  const g = new GhiDao(conn);
  g.sua('assessment_scores', 'attempt_id = ? AND skill = ?', attemptId, skill);
  return { g, dau: dauHeQua(attemptId) };
}

/** Kết thúc: đè điểm khác (`doiDiem`), không Thi lại, không hệ quả → lưu bản đảo, trả id `dao`; còn lại null. */
export function ketThucChupDiem(conn: any, p: Principal, c: { g: GhiDao; dau: string }, attemptId: number, doiDiem: boolean, kieu: 'ft' | 'thuong'): number | null {
  if (!doiDiem || c.g.rong || dauHeQua(attemptId) !== c.dau) return null;
  return luuGhiDao(conn, { loai: LOAI_SUA_DIEM, bang: kieu, id: attemptId, nguoi: p.userId, ghi: c.g });
}

/** Chấm bù Final đủ điểm sinh bổ trợ (Case, PA, Mini Test) hoặc việc Trao đổi với PH ở lộ trình mới (`capNhatCuoiKhoaSauChuyen`) — chụp kèm để Hoàn tác gỡ theo, đã có người làm tiếp thì `daoLai` chặn. */
const BANG_SAU_FINAL = new Set(['sos_cases', 'case_interventions', 'mini_test', 'case_milestones', 'sos_case_history', 'sos_coordination_actions', 'viec_bao_ph', 'viec_bao_ph_lan', 'viec_theo_doi', 'viec_giao_lan', 'viec_han_lan', 'journey_events', 'notifications']);
function dongSauFinal(conn: any, attemptId: number) {
  const a = conn.prepare('SELECT kind, student_id FROM assessment_attempts WHERE id = ?').get(attemptId) as { kind: string; student_id: number };
  return a.kind === 'final' ? dongDaoChuyenNgay(a.student_id, []).filter((d) => BANG_SAU_FINAL.has(d.bang)) : [];
}

/** Chạy `luu` (điểm + bỏ huỷ + tuần, hoặc Bỏ vắng — một giao dịch) có chụp ô, lịch kỹ năng, lượt và bản điểm cất; trả kèm `dao`. */
export function luuCoHoanTacHuy(conn: any, p: Principal, attemptId: number, assessed: string, luu: () => any, loai = LOAI_BO_HUY, kieu: 'ft' | 'thuong' = 'ft') {
  const o = kieu === 'thuong' ? [assessed] : entrySkillsOf(assessed as Parameters<typeof entrySkillsOf>[0]);
  return tx(() => {
    const { kq, g } = chayCoChup(conn, [
      { bang: 'assessment_scores', dk: `attempt_id = ? AND skill IN (${o.map(() => '?').join(',')})`, args: [attemptId, ...o], k: 'ca' },
      { bang: 'attempt_skills', dk: 'attempt_id = ? AND skill = ?', args: [attemptId, assessed], k: 'sua' },
      { bang: 'assessment_attempts', dk: 'id = ?', args: [attemptId], k: 'sua' },
      { bang: 'ket_qua_huy', dk: 'attempt_id = ?', args: [attemptId], k: 'sua' },
      ...(kieu === 'thuong' ? dongSauFinal(conn, attemptId) : []),
    ], luu);
    return { ...kq, dao: luuGhiDao(conn, { loai, bang: kieu, id: attemptId, nguoi: p.userId, ghi: g }) };
  });
}

/** POST /diem/hoan-tac { dao } — chỉ người vừa lưu, trong `HOAN_TAC_PHUT`; ô đã đổi tiếp → 409. Trả dòng ô sau khi đảo. */
export function hoanTacSuaDiem(p: Principal, daoVao: unknown) {
  const conn = db();
  const g = conn.prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai IN (?, ?, ?)').get(Number(daoVao), LOAI_SUA_DIEM, LOAI_BO_HUY, LOAI_BO_VANG) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  if (g.nguoi !== p.userId) throw loi(403, 'Chỉ người vừa sửa điểm hoàn tác được — người khác sửa trực tiếp ở ô.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw loi(409, 'Đã quá {n} phút — sửa điểm trực tiếp ở ô.', { n: HOAN_TAC_PHUT });
  return tx(() => {
    /* Ô vừa nhập = dòng ô có điểm khác bản chụp (Writing vào phần đã huỷ chụp cả hai task). */
    const cacO = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[] }[]).filter((m) => m.bang === 'assessment_scores')
      .flatMap((m) => m.truoc.map((d) => ({ d, moi: m.k === 'tao', nay: conn.prepare('SELECT * FROM assessment_scores WHERE rowid = ?').get(d.__r) as any })));
    const { d: dong, nay: hienTai } = cacO.find((x) => (g.loai === LOAI_BO_VANG ? x.d.no_show_period_id : x.moi || x.nay?.band !== x.d.band || x.nay?.raw_score !== x.d.raw_score)) ?? cacO[0];
    const oNay = cacO.flatMap((x) => x.nay?.skill ?? []);
    const chiGhi = g.bang === 'thuong' ? chamBuBaiCu(conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(g.doi_tuong_id) as any, oNay) : luotChiGhiDiem(g.doi_tuong_id, oNay);   // N363: hỏi TRƯỚC khi đảo
    daoLai(conn, g, p.userId);
    mocPaTheoDao(g);
    const sau = conn.prepare('SELECT * FROM assessment_scores WHERE rowid = ?').get(dong?.__r) as any;
    if (g.loai !== LOAI_SUA_DIEM) {
      /* Writing: task kia có điểm sau đó thì phần thi không còn "đã huỷ" được nữa (ô "chưa chấm" thì được: W1 có điểm, W2 chưa chấm). */
      if (conn.prepare(`SELECT 1 FROM assessment_scores s JOIN attempt_skills k ON k.attempt_id = s.attempt_id AND ${DA_HUY_THAT_SQL('k')} AND k.skill = CASE WHEN s.skill LIKE 'writing%' THEN 'writing' ELSE s.skill END
          WHERE s.attempt_id = ? AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)`).get(g.doi_tuong_id)) throw loi(409, 'Không hoàn tác được: đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.');
      if (g.bang === 'thuong') refreshRegularOutcome(p, g.doi_tuong_id, chiGhi); else refreshOutcome(p, g.doi_tuong_id, false, chiGhi);
    }
    capNhatConOCho([g.doi_tuong_id]);
    if (g.loai === LOAI_BO_VANG) {   // tin vắng của BPXL và nhật ký ô: như lúc ghi "-", không phải sửa điểm
      const v = conn.prepare(`SELECT a.class_id, a.kind, rp.code, rp.week_start FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = ? WHERE a.id = ?`).get(sau.no_show_period_id, g.doi_tuong_id) as any;
      if (v.kind === 'mock' && v.week_start) capNhatTinVang(v.class_id, v.week_start, false, demoToday());
      writeAudit({ actorUserId: p.userId, action: 'score.no_show', entityType: 'assessment_attempt', entityId: g.doi_tuong_id, entityLabel: hienTai.skill, before: hienTai, after: { noShow: true, week: v.code, hoanTac: true } });
      return { score: sau };
    }
    writeAudit(g.bang === 'thuong'
      ? { actorUserId: p.userId, action: 'regular.score', entityType: 'assessment_score', entityId: sau?.id ?? hienTai.id, entityLabel: hienTai.skill, before: hienTai, after: { ...sau, lyDo: 'Hoàn tác' } }
      : { actorUserId: p.userId, action: 'score.edit', entityType: 'assessment_attempt', entityId: g.doi_tuong_id, entityLabel: hienTai.skill, before: hienTai, after: { ...sau, lyDo: 'Hoàn tác' } });
    return { score: sau ?? null };
  });
}
