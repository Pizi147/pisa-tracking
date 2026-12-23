/**
 * CHỌN PA khi MT mới còn SOS mà HV còn PA đang chạy ở kỹ năng đó (N331, N334, N341) — phần dữ liệu dùng chung của Xác nhận PA (Chạy thêm · Thay),
 * Giữ PA (`giuPaGv`), Head duyệt / hết 3 ngày và các đường Hoàn tác. Luật chọn sẵn, tới mốc, cần Head: `shared/domain/chonPa.ts`.
 */
import { db } from '../db.ts';
import { canHeadDuyetGiu, caseTopicLabel, chonSanPa, daToiMoc, mocChuPa, ngayTheoGioVN, tuanLich, type LuaChonPa, type PaChay } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, conflict, loi, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';
import { resultOf, scoresOf } from '../fasttrack/attempts.ts';
import { caseAccess, mtKeTheoPa } from './cases.ts';
import { rutDoiPa, tenLoaiPa } from './doiPa.ts';
import { KHOA_LO_PA, apDungGiuPaGv, mocPaQuyChe } from './sosAuto.ts';
import { CASE_SAU_THI_SQL, HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { CASE_CUNG_KY_NANG, CHO_DOI_PA, CO_THE_KHONG_THEO_DOI, PA_DE_CHON, TOI_DA_PA_CHAY, UNCONFIRMED_PRESET, donPaChoCu, dongBoTrangThaiCase } from './sosState.ts';

/** Cột PA mà Xác nhận PA / Chọn PA / chạy PA Bổ trợ / Sửa PA lúc xác nhận ghi — chụp vào nhật ký, Hoàn tác trả lại đúng. */
export const COT_PA_XAC_NHAN = ['description', 'performer_user_id', 'performer_name', 'so_buoi', 'status', 'started_date', 'cycle_no', 'cycle_started_on',
  'action_due', 'followup_due', 'confirmed_by', 'confirmed_at', 'completed_date', 'closed_reason', 'superseded_by', 'preset', 'moc_quy_che', 'moc_tu_luot'] as const;
export type AnhPa = Record<string, unknown>;
export const chupPa = (iv: any): AnhPa => Object.fromEntries(COT_PA_XAC_NHAN.map((k) => [k, iv[k] ?? null]));
/** Trả PA về ảnh chụp — CHỈ cột có trong ảnh (nhật ký cũ chụp ít cột hơn). */
export function traPa(conn: any, id: number, anh: AnhPa): void {
  const cot = COT_PA_XAC_NHAN.filter((k) => k in anh);
  conn.prepare(`UPDATE case_interventions SET ${cot.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...cot.map((k) => anh[k] ?? null), nowIso(), id);
}

const PA_VUA_XONG = 'PA này vừa xong, mở lại để chọn.';
export const conPaChay = () => conflict('Case còn PA đang chạy: chọn Chạy thêm, Thay hoặc Giữ.');
export const paVuaXong = () => conflict(PA_VUA_XONG);

/**
 * PA ĐANG CHẠY để GV chọn quanh PA quy chế chờ `q`: của mọi Case đang mở cùng HV, cùng kỹ năng (trường hợp 3), PA Case này trước. Case kia mà người bấm
 * không sửa được thì PA của nó đứng ngoài. PA gốc đang chờ Head đổi vẫn trong danh sách (chọn xong thì thẻ rút).
 */
export function paDangChay(p: Principal | null, caseId: number): any[] {
  const ds = db().prepare(`SELECT g.*, u.full_name AS nguoi, kc.title AS case_ten, (SELECT l.attempt_no FROM assessment_attempts l WHERE l.id = kc.attempt_id) AS case_mt
      FROM sos_cases c JOIN case_interventions g ON g.case_id IN ${CASE_CUNG_KY_NANG('c')} JOIN sos_cases kc ON kc.id = g.case_id LEFT JOIN users u ON u.id = g.performer_user_id
     WHERE c.id = ? AND ${PA_DE_CHON('g')} ORDER BY g.case_id != c.id, g.id`).all(caseId) as any[];
  const duoc = new Map<number, boolean>([[caseId, true]]);
  return ds.filter((g) => {
    if (p && !duoc.has(g.case_id)) {
      try { caseAccess(g.case_id).requireEdit(p, ''); duoc.set(g.case_id, true); } catch { duoc.set(g.case_id, false); }
    }
    return duoc.get(g.case_id) ?? true;
  });
}
export const sangPaChay = (g: any): PaChay => ({ id: g.id, loai: g.kind, quyChe: g.preset === 1, mocQuyChe: g.moc_quy_che ?? null, mocNgay: g.followup_due ?? null });

/** `thayIds` gửi lên → các PA bị thay. Rỗng / mã lạ → 400; PA của HV này nhưng vừa xong → 409. */
export function paBiThay(ds: readonly any[], caseId: number, thayIds: unknown): any[] {
  if (!Array.isArray(thayIds) || !thayIds.length || !thayIds.every((x) => Number.isInteger(x))) throw badRequest('Chọn ít nhất một PA để thay.');
  return [...new Set(thayIds as number[])].map((id) => {
    const g = ds.find((x) => x.id === id);
    if (g) return g;
    const cu = db().prepare(`SELECT iv.status FROM case_interventions iv JOIN sos_cases c ON c.id = ? WHERE iv.id = ? AND iv.case_id IN ${CASE_CUNG_KY_NANG('c')}`)
      .get(caseId, id) as any;
    if (cu && (cu.status === 'completed' || cu.status === 'cancelled')) throw paVuaXong();
    throw badRequest('PA cần thay không thuộc HV và kỹ năng này.');
  });
}

/** Thẻ Head cũ của (các) Case tự rút khi GV đã chọn PA cho MT mới (trường hợp 5): Đề xuất PA (khác), Giữ PA. Gọi TRONG giao dịch. */
export function rutTheCu(caseIds: readonly number[], nguoi: number): void {
  const conn = db();
  const ds = conn.prepare(`SELECT y.* FROM case_interventions iv JOIN yeu_cau_duyet y ON y.doi_tuong_id = iv.id AND y.doi_tuong_loai = 'intervention'
      WHERE iv.case_id IN (SELECT value FROM json_each(?)) AND y.trang_thai = 'cho' AND y.loai IN ('de_xuat_pa', 'giu_pa_gv')`).all(JSON.stringify(caseIds)) as any[];
  for (const y of ds) {
    if (y.loai === 'giu_pa_gv') apDungGiuPaGv(y, 'tra', nguoi); else rutDoiPa(y);
    chotYeuCau(conn, { loai: y.loai, doiTuongLoai: 'intervention', doiTuongId: y.doi_tuong_id }, 'tu_dong', { nguoiDuyet: nguoi, lyDo: 'GV đã chọn PA cho MT mới' });
  }
  for (const id of caseIds) donPaChoCu(id);
}

/**
 * KÉO MỐC PA đang chạy theo MT mới: mốc quy chế của PA chờ `q`, đếm từ hôm nay ("đến lúc thi" từ ngày bắt đầu PA — cùng luật `keHoachMocQuyChe`, migrate chạy
 * lại không đổi). PA của GV vẫn là PA của GV (`preset = 0`). Trả mốc mới.
 */
export function keoMoc(g: any, q: any): string | null {
  const conn = db(), today = demoToday();
  conn.prepare('UPDATE case_interventions SET moc_quy_che = ?, moc_tu_luot = COALESCE(?, (SELECT attempt_id FROM sos_cases WHERE id = ?)) WHERE id = ?')
    .run(q.moc_quy_che, q.moc_tu_luot ?? null, q.case_id, g.id);
  const moc = mocPaQuyChe(g.id, q.moc_quy_che, ngayTinhMoc(g, q.moc_quy_che, today));
  conn.prepare('UPDATE case_interventions SET followup_due = ?, updated_at = ? WHERE id = ?').run(moc, nowIso(), g.id);
  return moc;
}
export const ngayTinhMoc = (g: any, span: string, today: string): string => (span === 'until_exam' ? g.started_date ?? g.cycle_started_on ?? today : today);
/** Kéo mọi PA đã tới mốc trong `ds`. Trả các PA vừa kéo. */
export function keoPaToiMoc(ds: readonly any[], q: any): any[] {
  const doi = q.moc_quy_che ? ds.filter((g) => daToiMoc(sangPaChay(g), demoToday())) : [];
  for (const g of doi) keoMoc(g, q);
  return doi;
}

/**
 * THAY PA `g` bằng PA mới `q`. Đã tới mốc và đang chạy → "Được thay", CÒN NỢ Kết quả cuối (`started` + `closed_reason = 'superseded'`; hạn cuối = ngày lượt,
 * không muộn hơn hôm nay / mốc cũ). Chưa tới mốc, chưa bắt đầu → kết thúc hôm nay, không đòi kết quả.
 */
export function thayPa(g: any, q: any, actor: number | null): void {
  const conn = db(), today = demoToday();
  if (g.status === 'started' && daToiMoc(sangPaChay(g), today)) {
    const luot = (conn.prepare(`SELECT m.occurred_on AS d FROM case_milestones m WHERE m.case_id = ?1 AND m.attempt_id = COALESCE(?2, (SELECT attempt_id FROM sos_cases WHERE id = ?1)) ORDER BY m.id DESC LIMIT 1`).get(q.case_id, q.moc_tu_luot ?? null) as any)?.d ?? today;
    const moc = [luot, today, ...(g.followup_due ? [g.followup_due as string] : [])].sort()[0];
    conn.prepare(`UPDATE case_interventions SET closed_reason = 'superseded', superseded_by = ?, followup_due = ?, updated_at = ? WHERE id = ?`).run(q.id, moc, nowIso(), g.id);
    if (moc !== g.followup_due) ghiLichSu(g.case_id, 'pa_het_moc', g.followup_due ?? null, moc, actor);
  } else {
    conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'superseded', superseded_by = ?, updated_at = ? WHERE id = ?`).run(today, q.id, nowIso(), g.id);
  }
}

function ghiLichSu(caseId: number, field: string, cu: string | null, moi: string, actor: number | null): void {
  db().prepare('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(caseId, field, cu, moi, actor, nowIso());
}
const tenCac = (ds: readonly any[]) => [...new Set(ds.map((g) => tenLoaiPa(g.kind)))].join(', ');
/** Một dòng lịch sử Case dễ đọc (`chon_pa`) ở Case của PA chờ + Case kia có PA bị thay: "Thay Tự học bằng Học Tutor · MT2 SOS 3". */
export function ghiLichSuChon(q: any, chon: LuaChonPa, ds: readonly any[], actor: number | null, duoi: string | null = null): void {
  const c = db().prepare('SELECT a.attempt_no AS mt, sc.sos_level AS sos FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = COALESCE(?, sc.attempt_id) WHERE sc.id = ?').get(q.moc_tu_luot ?? null, q.case_id) as any;
  const viec = chon === 'thay' ? `Thay ${tenCac(ds)} bằng ${tenLoaiPa(q.kind)}` : chon === 'giu' ? `Giữ ${tenCac(ds)}` : `Chạy thêm ${tenLoaiPa(q.kind)}`;
  const luot = [c?.mt != null ? `MT${c.mt}` : '', c?.sos ? `SOS ${c.sos}` : ''].filter(Boolean).join(' ');
  const chu = [viec, duoi ?? luot].filter(Boolean).join(' · ');
  for (const id of new Set([q.case_id as number, ...(chon === 'thay' ? ds.map((g) => g.case_id as number) : [])])) ghiLichSu(id, 'chon_pa', null, chu, actor);
}

/** Phần nhật ký của một lần chọn: PA khác bị đổi (ảnh TRƯỚC) + dòng lịch sử vừa ghi — `traChonPa` đảo đúng chừng này. */
export type NhatKyChon = { paDoi: { id: number; caseId: number; truoc: AnhPa }[]; lichSu: number[] };
/** Chạy `lam` (đổi các PA trong `ds`), trả phần nhật ký: chỉ PA thật sự đổi. */
export function theoDoiChon(ds: readonly any[], caseId: number, lam: () => void): NhatKyChon {
  const conn = db();
  const tu = ((conn.prepare('SELECT MAX(id) m FROM sos_case_history').get() as any).m ?? 0) as number;
  lam();
  const sau = new Map((conn.prepare('SELECT * FROM case_interventions WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ds.map((g) => g.id))) as any[]).map((r) => [r.id as number, chupPa(r)]));
  const paDoi = ds.map((g) => ({ id: g.id as number, caseId: g.case_id as number, truoc: chupPa(g) })).filter((x) => JSON.stringify(x.truoc) !== JSON.stringify(sau.get(x.id)));
  const cs = [...new Set([caseId, ...ds.map((g) => g.case_id as number)])];
  const lichSu = (conn.prepare(`SELECT id FROM sos_case_history WHERE id > ? AND field IN ('chon_pa', 'pa_het_moc', 'pa_gv_quy_che') AND case_id IN (SELECT value FROM json_each(?))`)
    .all(tu, JSON.stringify(cs)) as any[]).map((r) => r.id as number);
  for (const id of cs) if (id !== caseId) dongBoTrangThaiCase(id);
  return { paDoi, lichSu };
}
/** Lý do KHÔNG đảo được phần PA khác của lần chọn (null = được): PA đó đã có kết quả / đã đổi sau lần chọn, hoặc Case của nó đã đóng. */
export function chanTraChonPa(conn: any, nk: { id: number; created_at: string }, sau: any): string | null {
  const ds = (sau?.paDoi ?? []) as NhatKyChon['paDoi'];
  if (!ds.length) return null;
  const ids = JSON.stringify(ds.map((x) => x.id));
  if (conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id IN (SELECT value FROM json_each(?)) AND created_at >= ? LIMIT 1').get(ids, nk.created_at)) return 'PA đang chạy đã có kết quả sau lần chọn — không hoàn tác được; sửa kết quả nếu cần.';
  if (conn.prepare(`SELECT 1 FROM audit_logs WHERE entity_type = 'case_intervention' AND entity_id IN (SELECT value FROM json_each(?)) AND id > ? LIMIT 1`).get(ids, nk.id)) return 'PA đang chạy đã đổi sau lần chọn — sửa PA nếu cần.';
  if (conn.prepare(`SELECT 1 FROM sos_cases WHERE status = 'done' AND id IN (SELECT value FROM json_each(?)) LIMIT 1`).get(JSON.stringify(ds.map((x) => x.caseId)))) return 'Case đã đóng — Mở lại Case trước.';
  return null;
}
/** Đảo phần PA khác. `paGvThay` = nhật ký trước N157 (PA GV từng khép "Được thay thế", 4 cột). */
export function traChonPa(conn: any, sau: any): void {
  for (const x of [...(sau?.paDoi ?? []), ...(sau?.paGvThay ?? [])] as NhatKyChon['paDoi']) traPa(conn, x.id, x.truoc);
  if (sau?.lichSu?.length) conn.prepare('DELETE FROM sos_case_history WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(sau.lichSu));
  for (const id of new Set(((sau?.paDoi ?? []) as NhatKyChon['paDoi']).map((x) => x.caseId))) dongBoTrangThaiCase(id);
}

/** Dữ liệu màn Chọn PA của PA quy chế chờ `q` (dòng `case_interventions`) — null khi HV không còn PA nào đang chạy ở kỹ năng đó (Xác nhận PA như thường). */
export function duLieuChonPa(p: Principal, q: any) {
  const ds = paDangChay(p, q.case_id);
  if (!ds.length) return null;
  const today = demoToday(), pa = ds.map(sangPaChay), moi = { loai: q.kind as string, mocQuyChe: (q.moc_quy_che ?? '') as string };
  const mtKe = mtKeTheoPa(q.case_id)(q);
  const chuMoc = (g: any | null) => mocChuPa({ span: q.moc_quy_che ?? null, followupDue: q.moc_quy_che ? mocPaQuyChe(q.id, q.moc_quy_che, ngayTinhMoc(g ?? {}, q.moc_quy_che, today)) : null, mtKe, daXacNhan: true }, today);
  /* PA chưa tới mốc chạy tiếp tới mốc của chính nó. */
  const mocRieng = (g: any) => mocChuPa({ span: g.moc_quy_che ?? null, followupDue: g.followup_due ?? null, mtKe: mtKeTheoPa(g.case_id)(g), daXacNhan: true }, today)
    || (g.followup_due ? `đến ${tuanLich(g.followup_due, today)}` : null);
  /* Mức SOS và kỹ năng của lượt này so với lượt trước của Case (N331: GV thấy vì sao PA đổi). */
  /* `sua` = GV đã chọn PA cho chính lượt này rồi điểm bị sửa (E): mức SOS lúc đó và lúc sửa — so trong cùng một MT. */
  const luot = db().prepare(`SELECT a.*, (SELECT h.old_value || '|' || h.created_at FROM case_interventions x JOIN sos_case_history h ON h.case_id = x.case_id AND h.field = 'sos_level' AND h.created_at >= x.confirmed_at
       WHERE x.case_id = ?2 AND x.preset = 1 AND a.id = ?1 AND (x.moc_tu_luot = a.id OR (x.moc_tu_luot IS NULL
         AND EXISTS (SELECT 1 FROM case_milestones m WHERE m.case_id = x.case_id AND m.attempt_id = a.id AND m.kind IN ('opened', 'repeat') AND m.created_at <= x.created_at))) ORDER BY x.id DESC, h.id LIMIT 1) AS sua,
      (SELECT COALESCE(topic, category) FROM sos_cases WHERE id = ?2) AS ky_nang FROM assessment_attempts a WHERE a.id = COALESCE(?1, (SELECT attempt_id FROM sos_cases WHERE id = ?2))
      OR a.id = (SELECT m.attempt_id FROM case_milestones m WHERE m.case_id = ?2 AND m.kind IN ('opened', 'repeat') AND m.attempt_id != COALESCE(?1, (SELECT attempt_id FROM sos_cases WHERE id = ?2)) ORDER BY m.id DESC LIMIT 1)
     ORDER BY a.attempt_no DESC`).all(q.moc_tu_luot ?? null, q.case_id) as any[];
  const [nay, truoc] = luot.map((a) => {
    const o = scoresOf(a.id);
    return { mt: a.attempt_no as number, r: resultOf(a, o), diem: o.find((s) => s.skill === a.ky_nang)?.band ?? null };
  });
  const [sosSua, lucSua] = ((luot[0]?.sua ?? '') as string).split('|');
  const cu = lucSua ? undefined : truoc;
  const duoi = (x?: { r: ReturnType<typeof resultOf> }) => (x?.r.verdicts ?? []).filter((v) => v.passed === false).map((v) => v.skill as string);
  const khac = (a?: typeof nay, b?: typeof nay) => (cu ? duoi(a).filter((s) => !duoi(b).includes(s)).map((s) => caseTopicLabel(s)) : []);
  return {
    paChay: ds.map((g, i) => ({ ...pa[i], ten: (g.description ?? null) as string | null, nguoi: (g.nguoi ?? g.performer_name ?? null) as string | null, tu: (g.started_date ?? null) as string | null,
      nguon: g.preset === 1 ? 'quy_che' as const : 'gv' as const, caseId: g.case_id as number, toiMoc: daToiMoc(pa[i], today), mocMoi: daToiMoc(pa[i], today) ? chuMoc(g) : mocRieng(g),
      mt: g.preset === 1 ? (mtKeTheoPa(g.case_id)(g) ?? 1) - 1 || null : null,
      tenCase: g.case_id === q.case_id ? null : g.case_mt ? `Case MT${g.case_mt}` : `Case ${g.case_ten ?? ''}`.trim() })),
    ...(({ chon, thayIds }) => ({ chonSan: chon, thayIds }))(chonSanPa(pa, moi, today)),
    duBa: ds.filter((g) => g.case_id === q.case_id && g.superseded_by == null).length >= TOI_DA_PA_CHAY,
    canHead: canHeadDuyetGiu(pa, moi),
    mtCu: lucSua ? nay.mt : cu?.mt ?? null, mtMoi: nay?.mt ?? null, sosCu: lucSua ? Number(sosSua) || null : cu?.r.sosLevel ?? null, sosMoi: nay?.r.sosLevel ?? null,
    suaDiem: lucSua ? ngayTheoGioVN(lucSua) : null,
    themKyNang: khac(nay, cu), botKyNang: khac(cu, nay),
    diemCu: cu?.diem ?? null, diemMoi: nay?.diem ?? null, kyVong: nay?.r.expectation ?? null,
    quyChe: chuMoc(null),
  };
}
const TRAN_CHON_PA = 50;
/** Dữ liệu ba lựa chọn cho CẢ nhóm "Chọn PA" (panel nhiều HV): PA không còn chờ chọn, đang chờ Head, hoặc người gọi không sửa được Case thì không có trong kết quả.
 *  ponytail: ~8 câu / HV như màn một HV (nhóm theo N332 thường ≤ 10 HV); gộp câu theo lô khi nhóm lớn hơn. */
export type HvThieuMoTa = { caseId: number; luc: string | null; kyNang: string; ct: string | null; hvId: number; hv: string; kind: string; moTa: string | null; nguoi: string | null };
/**
 * N364: HV cùng nhóm (`KHOA_LO_PA`, cùng người phụ trách Case) mà Case chưa có Mô tả — dòng "Thiếu Mô tả" của bảng Chọn PA. Việc của HV đó vẫn là "Mô tả Case"
 * (không sinh việc thứ hai, không vào số đếm của nhóm); viết xong tại dòng thì chọn PA được luôn.
 */
const hvThieuMoTa = (id: number): any[] => db().prepare(`SELECT iv.*, sc.updated_at AS case_luc, sc.topic, st.id AS hv_id, st.full_name AS hv, u.full_name AS nguoi,
      COALESCE(sc.goc_programme_code, (SELECT y.programme_code FROM learning_cycles y WHERE y.id = COALESCE(sc.cycle_id, a.cycle_id))) AS ct
    FROM case_interventions g JOIN sos_cases gc ON gc.id = g.case_id
      JOIN sos_cases sc ON sc.owner_user_id = gc.owner_user_id AND sc.topic = gc.topic AND sc.status != 'done' AND sc.tam = 0
      JOIN case_interventions iv ON iv.case_id = sc.id AND iv.kind = g.kind AND iv.status = 'planned' AND ${UNCONFIRMED_PRESET('iv')} AND NOT ${CHO_DOI_PA('iv')}
      JOIN assessment_attempts a ON a.id = sc.attempt_id AND a.kind = 'mock'
      JOIN students st ON st.id = COALESCE(sc.student_id, a.student_id) AND ${HV_DANG_HOC_SQL('st')}
      LEFT JOIN users u ON u.id = iv.performer_user_id
    WHERE g.id = ? AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
      AND NOT ${CO_THE_KHONG_THEO_DOI('sc')} AND NOT ${CASE_SAU_THI_SQL('sc', 'st.id')}
      AND ${KHOA_LO_PA} = (SELECT ${KHOA_LO_PA} FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = g.id)
    ORDER BY st.full_name, iv.id LIMIT ${TRAN_CHON_PA}`).all(id) as any[];
export function duLieuChonPaNhieu(p: Principal, ids: readonly number[]): { id: number; chonPa: NonNullable<ReturnType<typeof duLieuChonPa>>; thieu?: HvThieuMoTa }[] {
  const mot = [...new Set(ids)];
  if (!mot.length || mot.length > TRAN_CHON_PA || !mot.every((x) => Number.isInteger(x) && x > 0)) throw loi(400, 'Chọn từ 1 đến {n} PA.', { n: TRAN_CHON_PA });
  const ds = db().prepare(`SELECT iv.* FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id IN (SELECT value FROM json_each(?)) AND ${UNCONFIRMED_PRESET('iv')}
      AND iv.status = 'planned' AND iv.kind != 'bo_tro' AND NOT ${CHO_DOI_PA('iv')} AND sc.status != 'done'`).all(JSON.stringify(mot)) as any[];
  return [...ds, ...hvThieuMoTa(mot[0]).filter((x) => !mot.includes(x.id))].flatMap((q) => {
    try { caseAccess(q.case_id).requireEdit(p, ''); } catch { return []; }
    const chonPa = duLieuChonPa(p, q);
    if (!chonPa) return [];
    return [{ id: q.id as number, chonPa, ...(q.hv_id ? { thieu: { caseId: q.case_id, luc: q.case_luc ?? null, kyNang: q.topic, ct: q.ct ?? null, hvId: q.hv_id, hv: q.hv, kind: q.kind, moTa: q.description ?? null, nguoi: q.nguoi ?? q.performer_name ?? null } } : {}) }];
  });
}
