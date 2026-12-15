/**
 * N203 (chủ SP 10/12, thay phần "không ẩn" của N90): việc / Case mở QUÁ HẠN > 30 ngày (`quaHan30`) TỰ ĐÓNG — giữ lịch sử, mở lại được.
 *  - Hàm đêm (`doiChieuSo`, sau sổ việc của chi nhánh): lý do `qua_han_30` "Quá hạn > 30 ngày — tự đóng", một chuông mỗi người phụ trách.
 *  - Kịch bản dọn lúc deploy (`scripts/n203-don.mjs`): lý do `don_qua_han` "Dọn quá hạn > 30 ngày (10/12)", không chuông. CÙNG hàm này.
 * Đóng THẬT: Case (+ PA đang chạy) của việc gắn Case · Trao đổi với PH · Phối hợp SOS · Tình hình · Meeting · Trả lại vi phạm · Nhận thông tin · việc Vận hành.
 * Việc tính khi đọc (không có dòng để đóng: Bước tiếp, Bàn giao, KQ thi thật, Khai bậc, Xử lý vi phạm bắt buộc, Đã thực hiện, Phối hợp SOS theo lớp, xem NX S)
 * → `boQua30` của Công việc ẩn như N81 (trừ `KHONG_AN_30`: Kết quả PA tự sang kỳ kế; Chọn bước tiếp, KQ thi thật không ẩn — N237 ②). Chấm điểm: `huyQuaHan30` (N81) như cũ.
 * Mỗi lần ghi một nhật ký `qua_han_30.dong` (ảnh chụp trước) — `moLaiQuaHan30(id)` trả đúng các dòng lần đó đóng (dòng người đã sửa sau thì giữ).
 * Đã mở lại thì 30 ngày sau mới đóng lại: dòng có trong nhật ký đóng 30 ngày gần nhất (mở lại ở chính việc) hoặc được `moLaiQuaHan30` trong 30 ngày qua — bỏ qua.
 */
import { db, theoLo, tx } from '../db.ts';
import { addDays, nowIso } from '../util.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong, type ChupCaseDong } from '../cases/systemClose.ts';
import { SYSTEM_CLOSE_REASON_LABEL, NGAY_QUA_HAN_BO } from '../../../shared/domain/index.ts';
import { viecCuaKhoa } from './quaHan.ts';

export type LyDoQuaHan = 'qua_han_30' | 'don_qua_han';
const MA: Record<LyDoQuaHan, string> = { qua_han_30: 'system_qua_han_30', don_qua_han: 'system_don_qua_han' };
/** Khoá sổ việc gắn Case (`soNghiaVu` CASE_KHOA): Xác nhận Case · Mô tả Case · Thêm PA · Xác nhận PA. */
const KHOA_CASE = /^(?:cause|ghi_nhan_xet|support|xnpa-case):(\d+)$/;
const NHOM = ['baoPh', 'phoiHop', 'tinhHinh', 'meeting', 'traLai', 'nhanTin'] as const;

/** Dòng việc quá hạn (sổ nghĩa vụ hoặc tính lại) — `nguoi` nhận chuông. */
export type ViecQuaHan = { kieu: string; khoa: string; han: string | null; nguoi: number | null };
export type ChupQuaHan30 = { lyDo: LyDoQuaHan; case: (ChupCaseDong & { sid: number })[]; baoPh: number[]; phoiHop: number[]; tinhHinh: number[]; meeting: number[]; traLai: number[];
  nhanTin: number[]; viecTay: { id: number; progress: string }[] };
export type KqQuaHan30 = { chup: ChupQuaHan30; caseIds: number[]; auditId: number | null; chuong: number };

const idMo = (bang: string, mo: string, ids: number[]) => {
  const out: number[] = [];
  theoLo([...new Set(ids)], (lo, ph) => { out.push(...(db().prepare(`SELECT id FROM ${bang} WHERE ${mo} AND id IN (${ph})`).all(...lo) as any[]).map((r) => r.id as number)); });
  return out;
};
const capNhat = (ids: readonly number[], sql: (ph: string) => string, ...truoc: unknown[]) =>
  theoLo([...ids], (lo, ph) => { db().prepare(sql(ph)).run(...truoc, ...lo); });

/** Sổ việc (đã ghi) quá hạn > 30 ngày — một chi nhánh (hàm đêm, ngay sau `ghiSoViecChiNhanh`) hoặc mọi chi nhánh. */
export function viecQuaHan30TuSo(homNay: string, cn?: number): ViecQuaHan[] {
  return db().prepare(`SELECT kieu, khoa, han, nguoi FROM nghia_vu WHERE loai = 'viec' AND xong_luc IS NULL AND khong_tinh IS NULL AND han < ?${cn == null ? '' : ' AND chi_nhanh = ?'}`)
    .all(...[addDays(homNay, -NGAY_QUA_HAN_BO), ...(cn == null ? [] : [cn])]) as ViecQuaHan[];
}

/** Khoá (`case:id`, `baoPh:id`…) các dòng máy đã đóng / được mở lại trong 30 ngày qua — một câu (chỉ mục `idx_audit_viec`). */
function vuaDong(moc: string): Set<string> {
  const out = new Set<string>();
  for (const r of db().prepare(`SELECT d.after_json FROM audit_logs d WHERE d.entity_type = 'he_thong' AND d.action = 'qua_han_30.dong'
      AND (d.created_at >= ?1 OR EXISTS (SELECT 1 FROM audit_logs m WHERE m.entity_type = 'he_thong' AND m.action = 'qua_han_30.mo_lai' AND m.entity_id = d.id AND m.created_at >= ?1))`)
    .all(moc) as { after_json: string }[]) {
    const c = JSON.parse(r.after_json) as ChupQuaHan30;
    c.case.forEach((x) => out.add(`case:${x.id}`));
    for (const k of NHOM) c[k].forEach((id) => out.add(`${k}:${id}`));
    c.viecTay.forEach((v) => out.add(`viecTay:${v.id}`));
  }
  return out;
}

/**
 * Tìm + (khi `ghi`) đóng. `ds`: việc quá hạn có dòng sổ · `viecTayCn`: chi nhánh của việc Vận hành (null = Toàn hệ thống, undefined = mọi việc tay).
 * Chạy thử (`ghi` false): KHÔNG câu ghi nào — trả đúng các dòng sẽ đóng.
 */
export function dongQuaHan30(ds: readonly ViecQuaHan[], o: { homNay: string; lyDo: LyDoQuaHan; ghi: boolean; viecTayCn?: number | null; chuong?: boolean }): KqQuaHan30 {
  const moc = addDays(o.homNay, -NGAY_QUA_HAN_BO);
  const bo = vuaDong(moc);
  const nguoiCua = new Map<string, number | null>();
  const caseIds: number[] = [], theo: Record<(typeof NHOM)[number], number[]> = { baoPh: [], phoiHop: [], tinhHinh: [], meeting: [], traLai: [], nhanTin: [] };
  for (const d of ds) {
    if (!d.han || d.han >= moc) continue;
    const k = d.khoa.replace(/^viec:/, '').replace(/~c\d+$/, '');
    const c = KHOA_CASE.exec(k);
    if (c) { if (bo.has(`case:${c[1]}`)) continue; caseIds.push(Number(c[1])); nguoiCua.set(`case:${c[1]}`, d.nguoi); continue; }
    const v = viecCuaKhoa(d.khoa);
    const nhom = v && ({ bao_ph: 'baoPh', phoi_hop: 'phoiHop', tinh_hinh: 'tinhHinh', meeting: 'meeting', tra_lai: 'traLai', nhan_tin: 'nhanTin' } as const)[v.loai as string];
    if (!v || !nhom || bo.has(`${nhom}:${v.id}`)) continue;   // việc tính khi đọc — Công việc ẩn (N81) · vừa mở lại
    theo[nhom].push(v.id);
    nguoiCua.set(`${nhom}:${v.id}`, d.nguoi);
  }
  /* Chỉ dòng CÒN MỞ (sổ có thể trễ vài phút so với bảng việc). */
  const chup: ChupQuaHan30 = {
    lyDo: o.lyDo, case: [],
    baoPh: idMo('viec_bao_ph', `trang_thai = 'mo'`, theo.baoPh), phoiHop: idMo('sos_coordination_actions', `status = 'pending'`, theo.phoiHop),
    tinhHinh: idMo('tinh_hinh_hoc_tap', `trang_thai = 'mo'`, theo.tinhHinh), meeting: idMo('meeting_phan', `trang_thai = 'mo'`, theo.meeting),
    traLai: idMo('vi_pham_tra_lai', `trang_thai = 'mo'`, theo.traLai), nhanTin: idMo('viec_nhan_tin', `trang_thai = 'mo'`, theo.nhanTin),
    viecTay: [],
  };
  const tay = db().prepare(`SELECT id, progress, assignee_user_id AS nguoi FROM tasks WHERE progress NOT IN ('done', 'stopped') AND due_date IS NOT NULL AND substr(due_date, 1, 10) < ?
      ${o.viecTayCn === undefined ? '' : o.viecTayCn === null ? 'AND branch_id IS NULL' : 'AND branch_id = ?'}`)
    .all(...[moc, ...(o.viecTayCn == null ? [] : [o.viecTayCn])]) as { id: number; progress: string; nguoi: number | null }[];
  for (const t of tay) { if (bo.has(`viecTay:${t.id}`)) continue; chup.viecTay.push({ id: t.id, progress: t.progress }); nguoiCua.set(`viecTay:${t.id}`, t.nguoi); }
  const caseMo: { id: number; sid: number }[] = [];
  theoLo([...new Set(caseIds)], (lo, ph) => {
    caseMo.push(...db().prepare(`SELECT sc.id, COALESCE(sc.student_id, a.student_id) AS sid FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE sc.id IN (${ph}) AND sc.status != 'done'`).all(...lo) as { id: number; sid: number }[]);
  });
  const kq: KqQuaHan30 = { chup, caseIds: caseMo.map((c) => c.id), auditId: null, chuong: 0 };
  if (!o.ghi || !(caseMo.length + chup.viecTay.length + NHOM.reduce((s, k) => s + chup[k].length, 0))) return kq;
  const lyDo = SYSTEM_CLOSE_REASON_LABEL[o.lyDo], ma = MA[o.lyDo];
  return tx(() => {
    const luc = nowIso(), ngay = o.homNay;
    const theoEm = new Map<number, number[]>();
    for (const c of caseMo) theoEm.set(c.sid, [...(theoEm.get(c.sid) ?? []), c.id]);
    for (const [sid, ids] of theoEm) {
      const r = closeCasesBySystem({ actorUserId: null, studentId: sid, reason: o.lyDo, on: ngay, caseIds: ids });
      chup.case.push(...r.chup.map((x) => ({ ...x, sid })));
    }
    capNhat(chup.baoPh, (ph) => `UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = '${ma}', bo_boi = NULL, bo_luc = ? WHERE id IN (${ph}) AND trang_thai = 'mo'`, luc);
    capNhat(chup.phoiHop, (ph) => `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = '${ma}', removed_by = NULL, removed_at = ?, updated_at = ?
      WHERE id IN (${ph}) AND status = 'pending'`, ngay, luc);
    capNhat(chup.tinhHinh, (ph) => `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'rut', rut_boi = NULL, rut_luc = ? WHERE id IN (${ph}) AND trang_thai = 'mo'`, luc);
    capNhat(chup.meeting, (ph) => `UPDATE meeting_phan SET trang_thai = 'bo' WHERE id IN (${ph}) AND trang_thai = 'mo'`);
    capNhat(chup.traLai, (ph) => `UPDATE vi_pham_tra_lai SET trang_thai = 'rut', xong_boi = NULL, xong_luc = ? WHERE id IN (${ph}) AND trang_thai = 'mo'`, luc);
    capNhat(chup.nhanTin, (ph) => `UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_boi = NULL, xong_luc = ? WHERE id IN (${ph}) AND trang_thai = 'mo'`, luc);
    for (const id of chup.nhanTin) db().prepare(`INSERT INTO viec_ket_qua (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('nhan_tin', ?, ?, NULL, ?) ON CONFLICT (loai, ref_id) DO NOTHING`).run(id, lyDo, luc);
    for (const v of chup.viecTay) {
      db().prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = ?, review_on = NULL, completed_at = NULL, updated_at = ? WHERE id = ?`).run(lyDo, luc, v.id);
      db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', ?, 'stopped', NULL, ?)`).run(v.id, v.progress, luc);
    }
    kq.auditId = writeAudit({ actorUserId: null, action: 'qua_han_30.dong', entityType: 'he_thong', entityId: null, entityLabel: lyDo, before: null, after: chup });
    if (o.chuong) {
      const dem = new Map<number, number>();
      const cong = (k: string) => { const u = nguoiCua.get(k); if (u) dem.set(u, (dem.get(u) ?? 0) + 1); };
      chup.case.forEach((c) => cong(`case:${c.id}`));
      for (const nhom of NHOM) chup[nhom].forEach((id) => cong(`${nhom}:${id}`));
      chup.viecTay.forEach((v) => cong(`viecTay:${v.id}`));
      for (const [uid, n] of dem) {
        notify({ nhom: 'biet' /* [XM-12] việc đã tự đóng = rời Nhắc việc; tin này là chỗ duy nhất báo — bảng 5 xếp qua_han bỏ */, userId: uid, kind: 'qua_han', title: `${n} việc quá hạn > 30 ngày đã tự đóng`, body: 'Giữ lịch sử — mở lại ở chính việc / Case nếu còn cần.',
          dedupKey: `qua-han-30:${ngay}:${kq.auditId}:${uid}`, duong: '/cong-viec' });
        kq.chuong += 1;
      }
    }
    return kq;
  });
}

/** Mở lại đúng các dòng một lần `dongQuaHan30` đóng (nhật ký `auditId`). Dòng người đã sửa / đóng lại sau đó giữ nguyên. */
export function moLaiQuaHan30(auditId: number, actorUserId: number | null): { moLai: number } {
  const a = db().prepare(`SELECT after_json FROM audit_logs WHERE id = ? AND action = 'qua_han_30.dong'`).get(auditId) as { after_json: string } | undefined;
  if (!a) throw new Error(`Không có nhật ký qua_han_30.dong #${auditId}`);
  const c = JSON.parse(a.after_json) as ChupQuaHan30;
  const ma = MA[c.lyDo], lyDo = SYSTEM_CLOSE_REASON_LABEL[c.lyDo];
  return tx(() => {
    const luc = nowIso();
    let n = 0;
    const theoEm = new Map<number, ChupCaseDong[]>();
    for (const x of c.case) theoEm.set(x.sid, [...(theoEm.get(x.sid) ?? []), x]);
    for (const [sid, chup] of theoEm) n += moLaiCaseHeThongDong({ actorUserId, studentId: sid, reason: c.lyDo, chup, tinHieu: [], lyDo: `Mở lại · ${lyDo}` }).moLai.length;
    const chay = (ids: readonly number[], sql: (ph: string) => string, ...truoc: unknown[]) =>
      theoLo([...ids], (lo, ph) => { n += db().prepare(sql(ph)).run(...truoc, ...lo).changes; });
    chay(c.baoPh, (ph) => `UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'bo' AND bo_ly_do = '${ma}'`);
    chay(c.phoiHop, (ph) => `UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?
      WHERE id IN (${ph}) AND status = 'removed' AND remove_reason_code = '${ma}'`, luc);
    chay(c.tinhHinh, (ph) => `UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo', rut_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND rut_boi IS NULL`);
    chay(c.meeting, (ph) => `UPDATE meeting_phan SET trang_thai = 'mo' WHERE id IN (${ph}) AND trang_thai = 'bo'`);
    chay(c.traLai, (ph) => `UPDATE vi_pham_tra_lai SET trang_thai = 'mo', xong_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'rut' AND xong_boi IS NULL`);
    chay(c.nhanTin, (ph) => `UPDATE viec_nhan_tin SET trang_thai = 'mo', xong_luc = NULL WHERE id IN (${ph}) AND trang_thai = 'xong' AND xong_boi IS NULL`);
    theoLo(c.nhanTin, (lo, ph) => { db().prepare(`DELETE FROM viec_ket_qua WHERE loai = 'nhan_tin' AND noi_dung = ? AND ref_id IN (${ph})`).run(lyDo, ...lo); });
    for (const v of c.viecTay) {
      if (!db().prepare(`UPDATE tasks SET progress = ?, stop_reason = NULL, updated_at = ? WHERE id = ? AND progress = 'stopped' AND stop_reason = ?`).run(v.progress, luc, v.id, lyDo).changes) continue;
      db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', 'stopped', ?, ?, ?)`).run(v.id, v.progress, actorUserId, luc);
      n += 1;
    }
    writeAudit({ actorUserId, action: 'qua_han_30.mo_lai', entityType: 'he_thong', entityId: auditId, entityLabel: lyDo, before: null, after: { moLai: n } });
    return { moLai: n };
  });
}
