/**
 * PR "dữ liệu A3" (spec `2026-12-06-ra-soat/A-trach-nhiem-case.md` mục 7 + bàn giao `2026-12-09-lam-not/ban-giao-case-pa.md`).
 *
 * (a) N157 — MỞ LẠI PA GV mà "Xác nhận PA quy chế" luật cũ đã khép "Được thay thế" (chủ SP 08/12 đồng ý). MIGRATE TỰ CHẠY MỘT LẦN (khoá `demo_config`):
 *     nguồn = nhật ký `case.preset.confirm` có `paGvThay` (bản trước của từng PA GV). PA còn đúng dấu luật cũ (`completed` · `superseded` · trỏ PA quy chế đó) → trả các
 *     cột về bản trước; kỳ Kết quả đã qua (hạn < hôm nay) → kỳ mới từ hôm nay (không để việc quá hạn do máy khép nhầm). Case đủ 3 PA đang chạy → bỏ qua, báo.
 *     Mỗi PA một dòng nhật ký `case.intervention.mo_lai_n157` (bản trước | sau) → `khoiPhucPaN157` trả lại.
 * (b) N140 nhóm 1 — Case máy đóng "Lên FT / lớp thường" mà PA còn kỳ quá hạn chưa ghi của GV cũ: mở lại + GIỮ ở GV cũ (`cho_khep`, máy khép sau kỳ cuối như luật N140).
 *     KHÔNG tự chạy: lệnh riêng có cờ (`moLaiCaseN140.ts`), chỉ khi chủ SP duyệt lúc deploy. `dongLaiCaseN140` trả lại.
 */
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { SYSTEM_CLOSE_REASON_LABEL, hanKyGhiKetQua } from '../../../shared/domain/index.ts';
import { TOI_DA_PA_CHAY, dongBoTrangThaiCase, soPaDangChay } from '../cases/sosState.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong, type ChupCaseDong } from '../cases/systemClose.ts';
import { henChuyenCase, type LyDoKhep } from '../cases/hanChuyenLop.ts';

export const KHOA_MO_LAI_PA_N157 = 'pr_a3_mo_lai_pa_n157';
const VIEC_PA = 'case.intervention.mo_lai_n157';
const COT_PA = ['status', 'completed_date', 'closed_reason', 'superseded_by', 'action_due', 'cycle_started_on'] as const;
const ghiNhatKy = (conn: any, action: string, loai: string, id: number, nhan: string, truoc: unknown, sau: unknown) =>
  conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at) VALUES (NULL, ?, ?, ?, ?, ?, ?, ?)`)
    .run(action, loai, id, nhan, JSON.stringify(truoc), JSON.stringify(sau), nowIso());

/** (a) Không khoá (phép kiểm gọi thẳng). `lower(action)`: bản chính có dòng ACTION viết hoa. Trả PA đã mở + PA bỏ qua (kèm lý do). */
export function moLaiPaN157(conn: any): { moLai: number[]; boQua: { id: number; lyDo: string }[] } {
  const ra = { moLai: [] as number[], boQua: [] as { id: number; lyDo: string }[] };
  const homNay = demoToday();
  const nk = conn.prepare(`SELECT entity_id AS q, after_json AS sau FROM audit_logs
    WHERE lower(action) = 'case.preset.confirm' AND entity_type = 'case_intervention' AND after_json LIKE '%paGvThay%' ORDER BY id`).all() as any[];
  for (const h of nk) {
    let ds: { id: number; truoc: Record<string, unknown> }[] = [];
    try { ds = JSON.parse(h.sau)?.paGvThay ?? []; } catch { continue; }
    for (const x of ds) {
      const pa = conn.prepare(`SELECT iv.*, sc.status AS ca FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`).get(x.id) as any;
      if (!pa || pa.status !== 'completed' || pa.closed_reason !== 'superseded' || pa.superseded_by !== h.q) continue;   // đã đổi sau đó (người sửa / đã mở lại) → giữ
      if (pa.ca === 'done') { ra.boQua.push({ id: x.id, lyDo: `Case ${pa.case_id} đã đóng` }); continue; }
      if (soPaDangChay(pa.case_id) >= TOI_DA_PA_CHAY) { ra.boQua.push({ id: x.id, lyDo: `Case ${pa.case_id} đủ ${TOI_DA_PA_CHAY} PA đang chạy` }); continue; }
      const truoc = Object.fromEntries(COT_PA.map((k) => [k, pa[k] ?? null]));
      const quaHan = (x.truoc.status === 'started') && pa.action_due && pa.action_due < homNay;
      const sau = {
        ...truoc,
        status: x.truoc.status ?? 'started', completed_date: x.truoc.completed_date ?? null, closed_reason: x.truoc.closed_reason ?? null, superseded_by: x.truoc.superseded_by ?? null,
        ...(quaHan ? { action_due: hanKyGhiKetQua(homNay, homNay, pa.so_buoi), cycle_started_on: homNay } : {}),
      };
      conn.prepare(`UPDATE case_interventions SET ${COT_PA.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...COT_PA.map((k) => sau[k]), nowIso(), x.id);
      dongBoTrangThaiCase(pa.case_id);
      ghiNhatKy(conn, VIEC_PA, 'case_intervention', x.id, `Case ${pa.case_id} · ${pa.kind}`, truoc, sau);
      ra.moLai.push(x.id);
    }
  }
  return ra;
}

/** Khôi phục (a): PA còn đúng trạng thái lúc mở lại (đang chạy / chờ bắt đầu, chưa có Kết quả mới) → về bản trước; CHỈ dòng nhật ký đã khôi phục đổi `…_khoi_phuc`. Trả id PA. */
export function khoiPhucPaN157(conn: any): number[] {
  const ra: number[] = [];
  for (const h of conn.prepare(`SELECT id AS id, entity_id AS pa, before_json AS truoc, after_json AS sau FROM audit_logs WHERE action = '${VIEC_PA}' ORDER BY id DESC`).all() as any[]) {
    const truoc = JSON.parse(h.truoc);
    const iv = conn.prepare('SELECT case_id, status FROM case_interventions WHERE id = ?').get(h.pa) as any;
    if (!iv || iv.status !== JSON.parse(h.sau).status || conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(h.pa)) continue;   // đã đổi sau khi mở → giữ, dòng nhật ký giữ nguyên
    conn.prepare(`UPDATE case_interventions SET ${COT_PA.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...COT_PA.map((k) => truoc[k]), nowIso(), h.pa);
    dongBoTrangThaiCase(iv.case_id);
    conn.prepare(`UPDATE audit_logs SET action = '${VIEC_PA}_khoi_phuc' WHERE id = ?`).run(h.id);
    ra.push(h.pa);
  }
  return ra;
}

export function migratePrA3MoLaiPa(conn: any, applied: string[]) {
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_MO_LAI_PA_N157)) return;
  const k = moLaiPaN157(conn);
  if (k.moLai.length || k.boQua.length) {   // DB không có PA luật cũ → không ghi khoá (migrate chạy lặp không đổi dòng — DEPLOY-1c); quét lại rẻ, không đổi gì
    conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_MO_LAI_PA_N157, demoToday(), nowIso());
    applied.push(`N157: mở lại ${k.moLai.length} PA GV bị khép "Được thay thế" (${k.moLai.join(', ') || '—'})`
      + (k.boQua.length ? `; bỏ qua ${k.boQua.map((b) => `PA ${b.id} — ${b.lyDo}`).join('; ')}` : '') + ' (khôi phục: khoiPhucPaN157).');
  }
}

/* ---------- (b) N140 nhóm 1 — chỉ chạy bằng lệnh có cờ ---------- */
const VIEC_CASE = 'case.mo_lai_n140';
const NHAN_LY_DO: Record<LyDoKhep, string> = SYSTEM_CLOSE_REASON_LABEL;   // N273 c10: trùng nhãn máy ghi (trước tự gõ "Sang lớp thường" ≠ "Chuyển sang lớp thường")

/** Case máy đóng vì đổi chương trình mà PA còn kỳ Kết quả quá hạn chưa ghi lúc đóng (truy vấn A của đối chiếu N140) — CHỈ ĐỌC. N273 c10: lên FT thì máy khép, không giữ — chỉ "Sang lớp thường". */
export function caseN140Nhom1(conn: any): { id: number; sid: number; owner: number; reason: LyDoKhep; ngay: string }[] {
  return conn.prepare(`SELECT sc.id AS id, sc.student_id AS sid, sc.owner_user_id AS owner, sc.system_close_reason AS reason, substr(sc.closed_at, 1, 10) AS ngay FROM sos_cases sc
    WHERE sc.status = 'done' AND sc.system_close_reason = 'moved_to_normal' AND sc.owner_user_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status = 'cancelled' AND iv.closed_reason = 'system_closed'
        AND iv.action_due IS NOT NULL AND substr(iv.action_due, 1, 10) < substr(sc.closed_at, 1, 10))
    ORDER BY sc.id`).all() as any[];
}

/** (b) Mở lại như trước khi máy đóng (trạng thái theo nhật ký `case.system_close`; PA máy huỷ về đang chạy) rồi giữ ở GV cũ (`cho_khep`, mốc = ngày đóng). Gọi trong tx. */
export function moLaiCaseN140(conn: any): { moLai: number[]; boQua: number[] } {
  const ra = { moLai: [] as number[], boQua: [] as number[] };
  for (const c of caseN140Nhom1(conn)) {
    const truoc = conn.prepare(`SELECT before_json AS b FROM audit_logs WHERE lower(action) = 'case.system_close' AND entity_type = 'sos_case' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(c.id) as any;
    const ca = conn.prepare('SELECT disposition, disposition_note FROM sos_cases WHERE id = ?').get(c.id) as any;
    const mayGhi = ca.disposition_note === NHAN_LY_DO[c.reason];   // `closeCasesBySystem` điền disposition 'other' + nhãn lý do khi Case chưa có
    const chup: ChupCaseDong = {
      id: c.id, status: (truoc ? JSON.parse(truoc.b)?.status : null) ?? 'in_progress', closed_at: null, closed_by: null, outcome_note: null,
      disposition: mayGhi && ca.disposition === 'other' ? null : ca.disposition, disposition_note: mayGhi ? null : ca.disposition_note,
      dedup_key: null,   // Case giữ bỏ khoá chống trùng (`henChuyenCase`) — không đụng Case mới của GV mới
      pa: (conn.prepare(`SELECT id, CASE WHEN started_date IS NOT NULL THEN 'started' ELSE 'planned' END AS status FROM case_interventions
        WHERE case_id = ? AND status = 'cancelled' AND closed_reason = 'system_closed'`).all(c.id) as any[]).map((p) => ({ id: p.id, status: p.status })),
    };
    const k = moLaiCaseHeThongDong({ actorUserId: null, studentId: c.sid, reason: c.reason, chup: [chup], tinHieu: [], lyDo: 'N140: GV cũ còn kỳ Kết quả chưa ghi' });
    if (!k.moLai.length) { ra.boQua.push(c.id); continue; }
    henChuyenCase([{ caseId: c.id, nguoiCu: c.owner, moc: c.ngay, khep: c.reason }], null);
    dongBoTrangThaiCase(c.id);
    ghiNhatKy(conn, VIEC_CASE, 'sos_case', c.id, NHAN_LY_DO[c.reason], { status: 'done', reason: c.reason, ngay: c.ngay, sid: c.sid }, { chup });
    ra.moLai.push(c.id);
  }
  return ra;
}

/** Khôi phục (b): Case còn mở + còn giữ `cho_khep` → bỏ dòng giữ, máy đóng lại đúng lý do + ngày cũ; dòng nhật ký đổi `…_khoi_phuc`. Trả id Case. */
export function dongLaiCaseN140(conn: any): number[] {
  const ra: number[] = [];
  for (const h of conn.prepare(`SELECT id AS id, entity_id AS ca, before_json AS truoc FROM audit_logs WHERE action = '${VIEC_CASE}' ORDER BY id DESC`).all() as any[]) {
    const t = JSON.parse(h.truoc);
    const giu = conn.prepare(`DELETE FROM viec_han_lan WHERE loai = 'cho_khep' AND viec_id = ?`).run(h.ca).changes;
    if (giu && closeCasesBySystem({ actorUserId: null, studentId: t.sid, reason: t.reason, on: t.ngay, caseIds: [h.ca] }).closedCaseIds.length) ra.push(h.ca);
    conn.prepare(`UPDATE audit_logs SET action = '${VIEC_CASE}_khoi_phuc' WHERE id = ?`).run(h.id);
  }
  return ra;
}
