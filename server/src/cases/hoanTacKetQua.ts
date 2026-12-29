/**
 * Đợt 39b — bản ghi đảo của lần ghi kết quả PA: phần đi kèm lần ghi CUỐI (Chốt Case, hoặc Tiếp tục theo dõi: mô tả Case + PA mới / mốc mới) lưu `ghi_dao` loại
 * `ket_qua_cuoi` theo id PA. Dòng kết quả và dòng PA vừa khép không nằm trong bản này: `daoKetQua` tự trả, nên sửa chữ hay sửa nội dung PA đã khép không làm hỏng bản.
 */
import { createHash } from 'node:crypto';
import { MOC_DAT_KY_VONG } from '../../../shared/domain/index.ts';
import { db, guiHetGhi, tx } from '../db.ts';
import { type BanGhiDao, type DongChup, chupKhac, coNguoiGhi, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';

const CASE = '(SELECT value FROM json_each(?1))';
const PA = `(SELECT id FROM case_interventions WHERE case_id IN ${CASE})`;
/** Thẻ của các PA, và thẻ xin Chốt Case (Đợt 54). */
const DK_THE = `(doi_tuong_loai = 'intervention' AND doi_tuong_id IN ${PA}) OR (doi_tuong_loai = 'sos_case' AND loai = 'ket_thuc_case' AND doi_tuong_id IN ${CASE})`;
const THE = `SELECT id FROM yeu_cau_duyet WHERE ${DK_THE}`;
/** Chuông của các Case, PA, thẻ này: tìm theo khoá (chỉ mục `ix_notifications_dedup`), không quét cả bảng theo đối tượng. */
const CHUONG = `dedup_key IN (SELECT 'pa_moi:' || id FROM case_interventions WHERE case_id IN ${CASE}
    UNION ALL SELECT k.value || y.id FROM (${THE}) y, json_each('["duyet_ket_qua:","tu_duyet:","duyet-yt:"]') k)
  OR id IN (SELECT n.id FROM json_each(?1) j CROSS JOIN notifications n ON n.dedup_key >= 'case_dong_gv:' || j.value || ':' AND n.dedup_key < 'case_dong_gv:' || j.value || ';')`;

/** Dòng mà phần đi kèm lần ghi cuối của PA `paId` có thể đổi (bảng cha trước bảng con). `cungPa`: PA chạy tiếp với mốc mới nên cả dòng PA đó cũng chụp. */
export function dongDiKem(sid: number, caseId: number, paId: number, cungPa: boolean): DongChup[] {
  const a = [JSON.stringify([caseId])];
  return [
    { bang: 'sos_cases', dk: `id IN ${CASE}`, args: a, k: 'sua' },
    ...['case_issues', 'sos_case_history', 'case_milestones'].map((bang): DongChup => ({ bang, dk: `case_id IN ${CASE}`, args: a, k: 'ca' })),
    { bang: 'case_interventions', dk: `case_id IN ${CASE}${cungPa ? '' : ' AND id != ?2'}`, args: cungPa ? a : [...a, paId], k: 'ca' },
    { bang: 'yeu_cau_duyet', dk: DK_THE, args: a, k: 'ca' },
    { bang: 'journey_events', dk: `student_id = ?2 AND ((ref_table = 'sos_cases' AND ref_id IN ${CASE}) OR (ref_table = 'case_interventions' AND ref_id IN ${PA}))`, args: [...a, sid], k: 'ca' },
    { bang: 'notifications', dk: CHUONG, args: a, k: 'ca' },
    { bang: 'ghi_dao', dk: `loai = 'hoan_thanh_case' AND bang = 'sos_cases' AND doi_tuong_id IN ${CASE}`, args: a, k: 'them' },
  ];
}

/** Mọi dòng mà một lần SỬA kết quả PA có thể đổi, ở các Case `caseIds` (bộ bổ trợ: mọi Case của bộ), bảng cha trước bảng con. */
export function dongKetQuaPa(sid: number, caseIds: readonly number[]): DongChup[] {
  const ds = JSON.stringify(caseIds), a = [ds], hv = [ds, sid];
  const theoCase = (bang: string): DongChup => ({ bang, dk: `case_id IN ${CASE}`, args: a, k: 'ca' });
  const MT = '(SELECT id FROM mini_test WHERE student_id = ?2)';
  return [
    { bang: 'sos_cases', dk: `id IN ${CASE}`, args: a, k: 'sua' },
    ...['case_issues', 'sos_case_history', 'case_milestones', 'case_interventions'].map(theoCase),
    { bang: 'viec_han_lan', dk: `loai = 'dat_lai:han_them_pa' AND viec_id IN ${CASE}`, args: a, k: 'ca' },   // Đợt 62b: mở lại Case đặt hạn Thêm PA
    { bang: 'task_students', dk: `student_id = ?2 AND intervention_id IN ${PA}`, args: hv, k: 'sua' },   // PA mới bị bỏ thì việc đang gắn nó được gỡ
    { bang: 'mini_test', dk: 'student_id = ?', args: [sid], k: 'sua' },
    theoCase('case_followups'),
    { bang: 'case_followup_buoi', dk: `followup_id IN (SELECT id FROM case_followups WHERE case_id IN ${CASE})`, args: a, k: 'ca' },
    theoCase('case_intervention_revisions'),
    { bang: 'yeu_cau_duyet', dk: `${DK_THE} OR (doi_tuong_loai = 'mini_test' AND doi_tuong_id IN ${MT})`, args: hv, k: 'ca' },
    { bang: 'journey_events', dk: `student_id = ?2 AND ((ref_table = 'sos_cases' AND ref_id IN ${CASE}) OR (ref_table = 'case_interventions' AND ref_id IN ${PA})
      OR (ref_table = 'case_followups' AND ref_id IN (SELECT id FROM case_followups WHERE case_id IN ${CASE})) OR (ref_table = 'mini_test' AND ref_id IN ${MT}))`, args: hv, k: 'ca' },
    { bang: 'attachments', dk: `owner_type = 'case_intervention' AND owner_id IN ${PA}`, args: a, k: 'ca' },
    { bang: 'notifications', dk: CHUONG, args: a, k: 'ca' },
    { bang: 'ghi_dao', dk: `(bang = 'case_interventions' AND loai = 'ket_qua_cuoi' AND doi_tuong_id IN ${PA}) OR (bang = 'sos_cases' AND loai = 'hoan_thanh_case' AND doi_tuong_id IN ${CASE})`, args: a, k: 'ca' },
  ];
}

/**
 * Đợt 53c: xoá kết quả của Case đã hoàn thành thì Case phải mở lại. `dao` = bản đảo của lần mở lại đó, `dau` = dấu mọi dòng của Case ngay sau khi xoá: lúc Khôi phục kết quả
 * mà Case còn y vậy thì đóng lại như trước lúc xoá, đã có người đổi thì giữ. `dao` null = Case mở lại bằng đường riêng (kỹ năng GVCN bỏ, máy đóng), chỉ báo.
 */
export type CaseLucXoa = { caseId: number; hv: number; dao: number | null; dau: string; luc: string };
export function moLaiCoChup(nguoi: number, hv: number, c: { id: number; chon_sos: string | null; system_close_reason: string | null }, moLai: () => void): number | null {
  if (c.chon_sos || c.system_close_reason) { moLai(); return null; }
  const { g } = chupKhac(db(), dongKetQuaPa(hv, [c.id]), moLai);
  return luuGhiDao(db(), { loai: 'xoa_ket_qua', bang: 'sos_cases', id: c.id, nguoi, ghi: g });
}
const NGOAI_CASE = new Set(['mini_test', 'task_students', 'notifications', 'ghi_dao', 'viec_han_lan']);   // hạn đổi thì dòng Case đã khác
export const dauCase = (hv: number, caseId: number): string => createHash('sha1').update(JSON.stringify(dongKetQuaPa(hv, [caseId]).filter((d) => !NGOAI_CASE.has(d.bang))
  .map((d) => db().prepare(`SELECT * FROM ${d.bang} WHERE ${d.dk}`).all(...d.args)))).digest('hex');
/** Gọi TRƯỚC khi chép kết quả lại: từ lúc xoá chưa ai đổi gì ở Case. */
export const caseChuaDoi = (x: CaseLucXoa): boolean => dauCase(x.hv, x.caseId) === x.dau && !coNguoiGhi(db(), [['sos_cases', x.caseId, x.luc]]);
/** Trong giao dịch khôi phục, SAU khi chép kết quả lại: đóng lại Case. false = không đóng được, Case giữ đang mở. */
export function dongLaiCase(x: CaseLucXoa, nguoi: number): boolean {
  const conn = db(), g = x.dao == null ? undefined : conn.prepare('SELECT * FROM ghi_dao WHERE id = ?').get(x.dao) as BanGhiDao | undefined;
  const ca = g && (JSON.parse(g.du_lieu) as { k: string; bang: string; sau: Record<string, unknown>[] }[]).find((m) => m.k === 'sua' && m.bang === 'sos_cases')?.sau[0];
  if (!g || !ca) return false;
  try {
    tx(() => {
      /* Sau lần mở lại, lần xoá chỉ đổi trạng thái suy từ PA của dòng Case (`caseChuaDoi` đã xét) → về đúng dòng lúc vừa mở lại cho `daoLai` so. */
      const cot = Object.keys(ca).filter((k) => k !== '__r');
      conn.prepare(`UPDATE sos_cases SET ${cot.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((k) => ca[k]), x.caseId);
      daoLai(conn, g, nguoi);
      guiHetGhi();
    });
    return true;
  } catch (e: any) { if (e?.status !== 409) throw e; return false; }
}

/** Bản đi kèm của lần ghi `f` (lần gần nhất của PA). Bản lưu trước lúc ghi `f` là của lần ghi đã xoá, không tính. */
export function banCuoiCua(conn: any, f: { intervention_id: number; created_at: string }): BanGhiDao | null {
  const g = timGhiDao(conn, 'ket_qua_cuoi', 'case_interventions', f.intervention_id);
  return g && g.luc >= f.created_at ? g : null;
}
type Muc = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: Record<string, any>[] };
const mucPa = (g: BanGhiDao, k: Muc['k']) => (JSON.parse(g.du_lieu) as Muc[]).filter((m) => m.k === k && m.bang === 'case_interventions').flatMap((m) => m.truoc);
/** Id PA mới mà lần ghi cuối thêm (null = Chốt Case, hoặc PA cũ chạy tiếp). */
export const paMoiCua = (g: BanGhiDao): number | null => mucPa(g, 'tao')[0]?.id ?? null;
/** Dòng PA `paId` ngay trước phần đi kèm (null = không đổi mốc). */
export const paTruocCua = (g: BanGhiDao, paId: number): any => mucPa(g, 'sua').find((r) => r.id === paId) ?? null;

/** Mốc cho đợt theo dõi tới của PA quy chế: cùng loại mốc (kỹ năng đã đạt thì loại mốc ngay trước đó), tính theo lượt MT mới nhất của Case. */
export function mocDotToi(iv: any): { case_id: number; moc_quy_che: string; moc_tu_luot: number | null } {
  const conn = db();
  const span = iv.moc_quy_che === MOC_DAT_KY_VONG
    ? (conn.prepare(`SELECT old_value v FROM sos_case_history WHERE case_id = ? AND field = 'pa_moc' AND new_value = ? ORDER BY id DESC LIMIT 1`).get(iv.case_id, MOC_DAT_KY_VONG) as any)?.v ?? 'until_next_mt'
    : iv.moc_quy_che;
  const luot = conn.prepare(`SELECT attempt_id a FROM case_milestones WHERE case_id = ? AND attempt_id IS NOT NULL ORDER BY attempt_no DESC, id DESC LIMIT 1`).get(iv.case_id) as any;
  return { case_id: iv.case_id, moc_quy_che: span, moc_tu_luot: luot?.a ?? iv.moc_tu_luot ?? null };
}
