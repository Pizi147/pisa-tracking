/**
 * Đợt 35d (chủ SP 25/12: "Rút Case chưa ai làm"): PHẦN SOS của lần lưu "Xoá kỹ năng" ở hộp MT. Xoá kỹ năng trống cuối làm máy chốt lượt: Case tạm thành Case thật,
 * sinh PA quy chế, việc phối hợp SOS, chuông; việc của lượt cũ khép. Lần lưu chụp các dòng đó (`chupKhac`) thành bản ghi riêng cạnh bản ghi lịch; Hoàn tác xét TỪNG
 * Case và phần việc SOS của lượt: chưa ai làm gì từ lúc lưu → trả y như trước; đã có người làm → giữ nguyên, không chặn phần lịch.
 */
import { chayHenNgay, db } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { chupKhac, daoDuoc, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { writeAudit } from '../platform/audit.ts';
import { theoViec } from '../classes/hoanTacChuyenNgay.ts';
import { coNguoiLam } from '../yThuc/chonBuocSos.ts';
import { goThayMt } from '../yThuc/phoiHop.ts';
import { goKhepGiuaChung } from '../yThuc/sosCha.ts';
import { goChuCase } from '../cases/sos.ts';

const LOAI = 'ke_hoach.lich.sos';
type Dong = Record<string, unknown>;
type Muc = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: Dong[]; sau: Dong[] };

/** Bảng cha trước bảng con; điều kiện theo HV nên bền qua lần lưu (luật của `chupKhac`). Bảng sót → D35-11 (so cả DB) đỏ. */
export function dongSos(sid: number): DongChup[] {
  const cs = '(SELECT id FROM sos_cases WHERE student_id = ?)', ph = '(SELECT id FROM sos_coordination_actions WHERE student_id = ?)', bp = '(SELECT id FROM viec_bao_ph WHERE student_id = ?)';
  const theo = (bang: string, dk: string, n = 1): DongChup => ({ bang, dk, args: Array(n).fill(sid), k: 'ca' });
  return [
    theo('sos_cases', 'student_id = ?'), theo('case_interventions', `case_id IN ${cs}`), theo('case_signals', 'student_id = ?'),
    ...['case_issues', 'case_sources', 'case_milestones', 'sos_case_history'].map((b) => theo(b, `case_id IN ${cs}`)),
    theo('viec_sos_cha', 'attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)'),
    theo('sos_coordination_actions', 'student_id = ?'), theo('meeting_phan', `student_id = ? OR phoi_hop_id IN ${ph}`, 2),
    theo('viec_bao_ph', 'student_id = ?'), theo('viec_bao_ph_lan', `viec_id IN ${bp}`), theo('thung_rac', 'hoc_vien_id = ?'),
    ...['viec_theo_doi', 'viec_giao_lan'].map((bang): DongChup => ({ bang, args: [JSON.stringify([sid])], k: 'ca',
      dk: `${theoViec()} OR (loai = 'case' AND ref_id IN (SELECT id FROM sos_cases WHERE student_id IN (SELECT value FROM json_each(?1))))
        OR (loai = 'sos' AND ref_id IN (SELECT id FROM assessment_attempts WHERE student_id IN (SELECT value FROM json_each(?1))))` })),
    theo('notifications', `(entity_type = 'sos_case' AND entity_id IN ${cs}) OR (entity_type = 'case_intervention' AND entity_id IN (SELECT id FROM case_interventions WHERE case_id IN ${cs}))
      OR (entity_type = 'sos_coordination_action' AND entity_id IN ${ph}) OR (entity_type = 'viec_bao_ph' AND entity_id IN ${bp})`, 4),
    /* Chuông của lượt: dòng MỚI do bản ghi lịch chụp; ở đây dòng cũ mà lần lưu ghi lại. */
    { bang: 'notifications', dk: `entity_type = 'assessment_attempt' AND entity_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)`, args: [sid], k: 'sua' },
  ];
}

/** Chạy `fn` (lần lưu lịch, trong giao dịch) có chụp phần SOS; `fn` không cấp `dao` hoặc không đụng SOS → không lưu gì thêm. */
export function chupSosKem<T extends { dao?: number }>(p: Principal, sid: number, fn: () => T): T {
  const { kq, g } = chupKhac(db(), dongSos(sid), fn);
  if (kq.dao && !g.rong) luuGhiDao(db(), { loai: LOAI, bang: 'ghi_dao', id: kq.dao, nguoi: p.userId, ghi: g });
  return kq;
}

/**
 * Lô nhiều HV (Xếp hàng loạt có Thi lại): chụp phần SOS của MỘT HV ngay trong giao dịch của HV đó — người khác sửa Case của HV này lúc máy còn lưu HV sau thì lần sửa ấy
 * không lẫn vào bản chụp. Chưa có bản ghi lịch nên để `doi_tuong_id = 0`, xong lô `noiSosLo` nối vào. Trả id bản ghi, null = không đụng SOS.
 */
export function chupSosMotEm(p: Principal, sid: number, fn: () => void): number | null {
  const { g } = chupKhac(db(), dongSos(sid), () => { fn(); chayHenNgay(); });
  return g.rong ? null : luuGhiDao(db(), { loai: LOAI, bang: 'ghi_dao', id: 0, nguoi: p.userId, ghi: g });
}
export const noiSosLo = (dao: number, ids: readonly number[]): void => {
  if (ids.length) db().prepare('UPDATE ghi_dao SET doi_tuong_id = ? WHERE id IN (SELECT value FROM json_each(?))').run(dao, JSON.stringify(ids));
};

/** Dòng thuộc Case nào (0 = phần việc SOS của lượt). */
function caseCuaDong(muc: readonly Muc[]): (m: Muc, i: number) => number {
  const du = (m: Muc, i: number): Dong => ({ ...m.truoc[i], ...m.sau[i] });
  const pa = new Map(muc.filter((m) => m.bang === 'case_interventions').flatMap((m) => m.truoc.map((_, i) => [du(m, i).id, Number(du(m, i).case_id)] as const)));
  return (m, i) => {
    const d = du(m, i);
    if (m.bang === 'sos_cases') return Number(d.id);
    if (m.bang === 'notifications') return Number(d.entity_type === 'sos_case' ? d.entity_id : d.entity_type === 'case_intervention' ? pa.get(d.entity_id) ?? 0 : 0);
    if (m.bang === 'viec_theo_doi' || m.bang === 'viec_giao_lan') return d.loai === 'case' ? Number(d.ref_id) : 0;
    if (m.bang === 'thung_rac') return d.loai === 'case' ? Number(d.doi_tuong_id) : 0;
    return Number(d.case_id ?? m.truoc[i].case_id ?? 0);
  };
}

/** Nhật ký Case do MÁY ghi dưới tên người lưu ở lần lưu sau và lúc Hoàn tác lần đó: không phải có người làm Case (D35-20; máy đổi Case thật thì dòng Case đổi, `daoDuoc` thấy). */
const NHAT_KY_MAY = `'case.hoan_tac_chot', 'case.retired_score_fixed'`;
/** Các Case có người ghi gì sau lúc lưu mà dòng đã chụp không đổi: bình luận, PA / kết quả thêm (nhật ký có người), tệp, việc gắn Case. Phần việc SOS: `coNguoiLam`. */
function caseCoNguoiLam(ids: readonly number[], luc: string): Set<number> {
  const PA = 'SELECT case_id FROM case_interventions WHERE id =';
  return new Set((db().prepare(`WITH c AS (SELECT value AS id FROM json_each(?1))
      SELECT ref_id AS id FROM viec_binh_luan WHERE loai = 'case' AND ref_id IN c AND tao_luc > ?2
      UNION SELECT entity_id FROM audit_logs WHERE entity_type = 'sos_case' AND entity_id IN c AND actor_user_id IS NOT NULL AND action NOT IN (${NHAT_KY_MAY}) AND created_at > ?2
      UNION SELECT iv.case_id FROM case_interventions iv JOIN audit_logs l ON l.entity_type = 'case_intervention' AND l.entity_id = iv.id WHERE iv.case_id IN c AND l.actor_user_id IS NOT NULL AND l.created_at > ?2
      UNION SELECT CASE owner_type WHEN 'sos_case' THEN owner_id ELSE (${PA} owner_id) END FROM attachments WHERE created_at > ?2
        AND ((owner_type = 'sos_case' AND owner_id IN c) OR (owner_type = 'case_intervention' AND (${PA} owner_id) IN c))
      UNION SELECT case_id FROM task_case_links WHERE case_id IN c AND created_at > ?2`)
    .all(JSON.stringify(ids), luc) as { id: number }[]).map((r) => Number(r.id)));
}

/** Đảo phần SOS đi kèm bản ghi lịch `dao` (SAU khi lịch đã đảo, cùng giao dịch): Xếp hàng loạt có Thi lại thì mỗi HV một bản ghi. Trả false = có phần phải giữ vì đã có người làm. */
export function daoSosKem(p: Principal, dao: number): boolean {
  const ds = db().prepare(`SELECT * FROM ghi_dao WHERE loai = ? AND bang = 'ghi_dao' AND doi_tuong_id = ? AND dao_luc IS NULL ORDER BY id DESC`).all(LOAI, dao) as BanGhiDao[];
  return ds.map((g) => daoMot(p, dao, g)).every(Boolean);   // rỗng = lần lưu không đụng SOS
}
function daoMot(p: Principal, dao: number, g: BanGhiDao): boolean {
  const conn = db();
  const muc = JSON.parse(g.du_lieu) as Muc[], cua = caseCuaDong(muc);
  const nhom = [...new Set(muc.flatMap((m) => m.truoc.map((_, i) => cua(m, i))))];
  const loc = (giu: (c: number) => boolean): BanGhiDao => ({ ...g, du_lieu: JSON.stringify(muc
    .map((m) => { const o = m.truoc.map((_, i) => i).filter((i) => giu(cua(m, i))); return { ...m, truoc: o.map((i) => m.truoc[i]), sau: o.map((i) => m.sau[i]) }; }).filter((m) => m.truoc.length)) });
  const buoc = muc.filter((m) => m.bang === 'sos_coordination_actions').flatMap((m) => m.sau);
  const lam = caseCoNguoiLam(nhom.filter(Boolean), g.luc);
  /* Chỉ việc sắp bị rút (đang chờ sau lần lưu); việc lượt cũ vừa khép thì mở lại, chữ còn nguyên. +1 ms: không tính dòng máy ghi cùng lúc lưu. */
  const rut = buoc.filter((d) => d.status === 'pending');
  if (coNguoiLam(rut.map((d) => Number(d.id)), new Date(Date.parse(g.luc) + 1).toISOString(), [...new Set(rut.map((d) => Number(d.attempt_id)))])) lam.add(0);
  const dao2 = nhom.filter((c) => !lam.has(c) && daoDuoc(loc((x) => x === c)));
  if (!dao2.length) return false;
  const luot = [...new Set(buoc.map((d) => Number(d.attempt_id)))], goKhep = goKhepGiuaChung(luot);
  daoLai(conn, loc((c) => dao2.includes(c)), p.userId);
  goKhep();
  goChuCase([...new Set(muc.filter((m) => m.bang === 'sos_cases').flatMap((m) => m.sau.map((d) => Number(d.attempt_id))))]);   // N503
  if (dao2.includes(0)) goThayMt(luot, p.userId);
  for (const id of dao2.filter(Boolean)) writeAudit({ actorUserId: p.userId, action: 'case.hoan_tac_chot', entityType: 'sos_case', entityId: id, after: { dao } });
  return dao2.length === nhom.length;
}
