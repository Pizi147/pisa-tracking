/**
 * EM CHUYỂN LỚP — ĐẶT LẠI HẠN VIỆC TUYẾN CASE (chủ SP 10/11, spec sổ nghĩa vụ 1.2 b): "GV lớp cũ chịu việc nếu quá hạn thì tính quá hạn, sang GV mới reset lại hạn
 * theo luật và để GV mới làm, còn nếu GV cũ chưa làm mà chưa đến hạn thì thôi không tính, nhưng sang GV mới cũng reset lại hạn".
 * Gọi ngay sau khi Case đổi chủ vì chuyển lớp (ba đường: `doiChuTheoLopMoi` K8, lộ trình `luatLoTrinh`, cuối khoá `cuoiKhoa`). Việc còn mở của Case
 * (cùng điều kiện đặt lại hạn `viecCaseQuaHan`) → hạn MỚI theo luật của loại việc tính từ ngày chuyển:
 *   Xác nhận / Mô tả Case, Xác nhận PA — `hanXacNhan(ngày, mức SOS)` · Thêm PA — `planDueDate(ngày, mức gấp)` · Kết quả PA — `hanKyGhiKetQua(ngày)`.
 * Mỗi việc một dòng `viec_han_lan` (loai `chuyen_lop:<cột>`, hạn cũ → mới, `nguoi_cu`, `ngay`) — sổ nghĩa vụ dựng dòng "GV cũ" từ đây (quá hạn lúc chuyển → Chưa làm,
 * chưa tới hạn → không tính `chuyen-lop`). N83 (chủ SP 02/12): kỳ Kết quả PA đã quá hạn lúc chuyển KHÔNG đặt lại (giữ người lúc hạn). Mini Test không đặt lại (người giữ là GVCN lớp đang học — đi theo em).
 */
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { CASE_CATEGORY_SKILL, caseDedupKey, caseTopicLabel, hanKyGhiKetQua, hanThemPa, planDueDate, urgencyFromSos } from '../../../shared/domain/index.ts';
import { notify } from '../platform/audit.ts';
import { hanXacNhan } from '../../../shared/domain/sosV4.ts';
import { viecCaseQuaHan } from '../migrate/prResetHanCase.ts';
import { CHO_DOI_PA, UNCONFIRMED_PRESET } from './sosState.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';
/* `closeCasesBySystem` (systemClose.ts) — systemClose ĐĂNG KÝ khi nạp (`datDongKhep`), không import ngược: import thẳng tạo vòng nạp
   hanChuyenLop → systemClose → baoPhTvv → … → metrics (ReferenceError lúc nạp module, DEPLOY-3a). systemClose luôn nạp cùng đường tạo `cho_khep`. */
type DongKhep = (o: { actorUserId: number | null; studentId: number; reason: LyDoKhep; on: string; caseIds: number[] }) => { closedCaseIds: number[] };
let dongKhep: DongKhep | null = null;
export function datDongKhep(f: DongKhep): void { dongKhep = f; }

const COT = {
  'reset_case:han_xac_nhan': ['sos_cases', 'han_xac_nhan', 'chuyen_lop:han_xac_nhan'],
  'reset_case:han_them_pa': ['sos_cases', 'han_them_pa', 'chuyen_lop:han_them_pa'],
  'reset_case:action_due': ['case_interventions', 'action_due', 'chuyen_lop:action_due'],
} as const;

export function datLaiHanKhiChuyenLop(ds: readonly { caseId: number; nguoiCu: number | null }[], ngay: string, boi: number | null, luc = nowIso(),
  /** N140: lúc THẢ Case (GV cũ đã xong kỳ cuối) đặt lại cả kỳ đã quá hạn — kỳ khoảng chờ không là nợ của người nhận. */ caQuaHan = false): number {
  if (!ds.length) return 0;
  const conn = db();
  const cu = new Map(ds.map((x) => [x.caseId, x.nguoiCu]));
  const ca = new Map((conn.prepare(`SELECT sc.id, sc.sos_level, sc.urgency, COALESCE(cl.is_fast_track, 1) AS ft FROM sos_cases sc
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN classes cl ON cl.id = a.class_id WHERE sc.id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...cu.keys()])) as any[]).map((r) => [r.id as number, r]));
  const paCua = new Map((conn.prepare(`SELECT id, case_id, so_buoi FROM case_interventions WHERE case_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...cu.keys()])) as any[]).map((r) => [r.id as number, r as { case_id: number; so_buoi: number | null }]));
  /* Theo lô (số câu không theo số Case): gom đổi theo (bảng, cột), một UPDATE mỗi cột + một INSERT nhật ký. */
  const doi = new Map<string, [number, string][]>();
  const nhatKy: unknown[][] = [];
  for (const v of viecCaseQuaHan(conn, ngay, [...cu.keys()])) {
    if (!(v.loai in COT)) continue;
    /* N83 (chủ SP 02/12): kỳ Kết quả PA ĐÃ QUÁ HẠN lúc chuyển giữ hạn cũ — việc của người giữ lúc hạn (`nguoiGiuKetQua`), GV mới không nhận. */
    if (!caQuaHan && v.loai === 'reset_case:action_due' && v.han < ngay) continue;
    const [bang, cot, loai] = COT[v.loai as keyof typeof COT];
    const caseId = v.loai === 'reset_case:action_due' ? paCua.get(v.id)!.case_id : v.id;
    const c = ca.get(caseId);
    const moi = v.loai === 'reset_case:han_xac_nhan' ? hanXacNhan(ngay, { sosLevel: c?.sos_level ?? null, urgency: c?.urgency ?? null, thuong: c ? !c.ft : false })
      : v.loai === 'reset_case:han_them_pa' ? planDueDate(ngay, c?.urgency ?? urgencyFromSos(c?.sos_level ?? null))
      : hanKyGhiKetQua(ngay, null, paCua.get(v.id)?.so_buoi);   // rà #2561: PA 1 buổi → kỳ 1 tuần
    if (moi === v.han) continue;
    const k = `${bang}.${cot}`;
    (doi.get(k) ?? doi.set(k, []).get(k)!).push([v.id, moi]);
    nhatKy.push([loai, v.id, v.han, moi, boi, luc, cu.get(caseId) ?? null, ngay]);
  }
  for (const [k, ds] of doi) {
    const [bang, cot] = k.split('.');
    conn.prepare(`UPDATE ${bang} SET ${cot} = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = ${bang}.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(ds));
  }
  /* N83: mốc chuyển của MỌI Case đổi chủ (`chuyen_lop:moc`, không hạn) — sổ nghĩa vụ chia người theo ngày (`chuLuc`) cả khi không việc nào đặt lại hạn. */
  for (const [caseId, nguoi] of cu) nhatKy.push(['chuyen_lop:moc', caseId, null, ngay, boi, luc, nguoi, ngay]);   // han_moi NOT NULL: ngày chuyển
  if (nhatKy.length) {
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'), 0,
             json_extract(value, '$[4]'), json_extract(value, '$[5]'), json_extract(value, '$[6]'), json_extract(value, '$[7]') FROM json_each(?)`).run(JSON.stringify(nhatKy));
  }
  return nhatKy.filter((x) => x[0] !== 'chuyen_lop:moc').length;
}

/**
 * N140 (chủ SP 06/12, Q01 — sửa N83 / N79 phần Case; spec `docs/superpowers/specs/2026-12-06-ra-soat/A-trach-nhiem-case.md`): Case đang mở GIỮ ở chủ hiện tại (GV cũ) khi
 * em chuyển lớp / đổi GV / đổi chương trình — không đổi chủ, không đặt lại hạn, không máy đóng — tới khi GV cũ làm xong KỲ CUỐI của mình (`kyCuoiXong`).
 * Một Case một dòng `viec_han_lan`: `cho_chuyen` (bàn giao sau kỳ cuối; `han_cu` = khoá chống trùng cũ để dựng lại lúc thả) · `cho_khep` (đổi chương trình — máy khép
 * sau kỳ cuối; `han_cu` = lý do `moved_to_ft` / `moved_to_normal`). `nguoi_cu` = chủ, `ngay` = `han_moi` = mốc (ngày chuyển / hiệu lực), `nguoi_moi` = người nhận chọn
 * tay (null = chủ theo lớp ĐANG học lúc thả). Case đã giữ (chuyển nhiều lần A → B → C, K4): GIỮ mốc + người cũ của lần đầu, người nhận = lần chọn mới nhất;
 * `cho_khep` không quay về `cho_chuyen`. Khoá chống trùng của Case giữ bỏ (`dedup_key` NULL) — SOS / Case mới của GV mới không gộp vào Case cũ (T26).
 */
export const LOAI_GIU_SQL = `('cho_chuyen', 'cho_khep')`;
export type LyDoKhep = 'moved_to_ft' | 'moved_to_normal';

export function henChuyenCase(ds: readonly { caseId: number; nguoiCu: number; moc: string;
  /** Người nhận CHỌN TAY lúc chuyển lớp (`d.nguoiNhan`, PTA rà #2475) — ưu tiên khi bàn giao; không có → chọn theo lớp. */ nguoiMoi?: number | null;
  /** Đổi chương trình (S17): khép sau kỳ cuối thay cho bàn giao. */ khep?: LyDoKhep | null }[], boi: number | null, luc = nowIso()): void {
  if (!ds.length) return;
  const conn = db();
  const ids = JSON.stringify(ds.map((x) => x.caseId));
  const cu = new Map((conn.prepare(`SELECT viec_id, loai, han_cu, nguoi_cu, ngay FROM viec_han_lan WHERE loai IN ${LOAI_GIU_SQL} AND viec_id IN (SELECT value FROM json_each(?))`)
    .all(ids) as any[]).map((r) => [r.viec_id as number, r]));
  const khoa = new Map((conn.prepare(`SELECT id, dedup_key FROM sos_cases WHERE id IN (SELECT value FROM json_each(?))`).all(ids) as any[]).map((r) => [r.id as number, r.dedup_key as string | null]));
  const j = JSON.stringify(ds.map((x) => {
    const c = cu.get(x.caseId);
    const khep = x.khep ?? (c?.loai === 'cho_khep' ? c.han_cu : null);
    return [x.caseId, c?.nguoi_cu ?? x.nguoiCu, c?.ngay ?? x.moc, x.nguoiMoi ?? null, khep ? 'cho_khep' : 'cho_chuyen',
      khep ?? (c ? c.han_cu : khoa.get(x.caseId) ?? null)];
  }));
  conn.prepare(`DELETE FROM viec_han_lan WHERE loai IN ${LOAI_GIU_SQL} AND viec_id IN (SELECT value FROM json_each(?))`).run(ids);
  conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay, nguoi_moi)
    SELECT json_extract(value, '$[4]'), json_extract(value, '$[0]'), json_extract(value, '$[5]'), json_extract(value, '$[2]'), 0, ?, ?,
           json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]') FROM json_each(?)`).run(boi, luc, j);
  conn.prepare(`UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE dedup_key IS NOT NULL AND id IN (SELECT value FROM json_each(?))`).run(luc, ids);
}

/**
 * N140: Case đang giữ → người giữ (chủ lúc giữ); PA của Case giữ → người giữ. MỘT câu mỗi request (nhớ theo bảng — chỉ `viec_han_lan` + `case_interventions`,
 * không đọc `sos_cases` vì trigger ghi bảng đó). Dùng chung cho người giữ Kết quả PA (`nguoiGiuKetQua`), quyền sửa Case (`suaDuocCase`) và dòng việc Case.
 */
export function caseDangGiu(): { theoCase: ReadonlyMap<number, number>; theoPa: ReadonlyMap<number, number> } {
  return nhoTheoBang(['viec_han_lan', 'case_interventions'], 'n140-case-giu', () => {
    const theoCase = new Map<number, number>(), theoPa = new Map<number, number>();
    for (const r of db().prepare(`SELECT h.viec_id, h.nguoi_cu, iv.id AS pa FROM viec_han_lan h LEFT JOIN case_interventions iv ON iv.case_id = h.viec_id
        WHERE h.loai IN ${LOAI_GIU_SQL} AND h.nguoi_cu IS NOT NULL ORDER BY h.id, iv.id`).all() as any[]) {
      theoCase.set(r.viec_id, r.nguoi_cu);
      if (r.pa != null) theoPa.set(r.pa, r.nguoi_cu);
    }
    return { theoCase, theoPa };
  });
}

/**
 * N140: GV cũ đã XONG KỲ CUỐI của mình chưa (spec A mục 2, PTA duyệt K1–K8) — Case giữ đủ điều kiện thả. Kỳ cuối = kỳ chứa NGÀY CUỐI GV cũ giữ (`moc − 1`):
 *  · bước tuyến Case của GV cũ chưa xong — cùng điều kiện cột `han_xac_nhan` của `viecCaseQuaHan`: Mô tả / Xác nhận Case; Xác nhận PA máy gán TRƯỚC mốc (rà #2683:
 *    PA máy gán từ mốc trở đi là việc người nhận; Speaking chờ chấm chéo là chờ người khác — không chặn); Thêm PA phát sinh TRƯỚC mốc (Case mô tả / xác nhận trước mốc,
 *    hoặc không có bước đó) — Thêm PA phát sinh từ mốc trở đi là việc người nhận;
 *  · PA đang chạy bắt đầu trước mốc (trừ Bổ trợ miễn phí — Người dạy giữ, GV-CU-BO-TRO): kỳ chứa `moc − 1` (hạn = `hanKyGhiKetQua(batDau, moc)`) chưa ghi
 *    (`action_due` ≤ hạn kỳ đó) → chưa. PA không lịch kỳ (Tự học, không hạn — K1) không đòi gì.
 * Xét việc ĐÃ GHI, không xét hôm nay ("tới ngày cuối kỳ mà chưa làm thì CHƯA đủ"). Hai câu cho cả lô.
 */
export function kyCuoiXong(ds: readonly { caseId: number; moc: string }[]): Set<number> {
  const out = new Set(ds.map((x) => x.caseId));
  if (!ds.length) return out;
  const conn = db();
  const moc = new Map(ds.map((x) => [x.caseId, x.moc.slice(0, 10)]));
  for (const r of conn.prepare(`SELECT sc.id, sc.han_xac_nhan, sc.mo_ta_luc, sc.detected_at, sc.created_at, sc.urgency, sc.sos_level, sc.kck, sc.han_them_pa,
        NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary') AS chua_mo_ta,
        EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND iv.kind != 'bo_tro'
                  AND NOT ${CHO_DOI_PA('iv')} AND substr(iv.created_at, 1, 10) < json_extract(j.value, '$[1]')) AS pa_cho,
        (sc.kck = 0 AND sc.tam = 0 AND sc.disposition IS NULL AND COALESCE(sc.sos_level, 1) > 0
          AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status != 'cancelled')) AS cho_them_pa
      FROM json_each(?) j JOIN sos_cases sc ON sc.id = json_extract(j.value, '$[0]') WHERE sc.status != 'done'`).all(JSON.stringify([...moc])) as any[]) {
    const xacNhan = r.han_xac_nhan != null && (r.chua_mo_ta || r.pa_cho);
    const themPa = r.cho_them_pa && hanThemPa(r) && !(r.mo_ta_luc && String(r.mo_ta_luc).slice(0, 10) >= moc.get(r.id)!);
    if (xacNhan || themPa) out.delete(r.id);
  }
  for (const r of conn.prepare(`SELECT case_id, action_due, COALESCE(started_date, cycle_started_on) AS bd, so_buoi FROM case_interventions
      WHERE case_id IN (SELECT value FROM json_each(?)) AND status = 'started' AND action_due IS NOT NULL AND kind != 'bo_tro_mien_phi'
        AND COALESCE(approval_state, '') != 'pending'`).all(JSON.stringify([...moc.keys()])) as any[]) {
    const m = moc.get(r.case_id)!, bd = String(r.bd ?? r.action_due).slice(0, 10);
    if (bd >= m) continue;   // PA bắt đầu từ mốc: không có kỳ của GV cũ
    if (String(r.action_due).slice(0, 10) <= hanKyGhiKetQua(bd, m, r.so_buoi)) out.delete(r.case_id);
  }
  return out;
}

/**
 * N140: THẢ Case giữ (`henChuyenCase`) khi GV cũ đã xong kỳ cuối (`kyCuoiXong`). `cho_khep` → máy khép đúng lý do đổi chương trình (`closeCasesBySystem`, PTA XM-3:
 * 0 bước thêm). `cho_chuyen` → chủ mới: người chọn tay (còn làm) → chủ theo lớp em ĐANG học (`chuTheoLop` = luật `suggestCaseOwner`); PA đang chạy GV cũ thực hiện
 * đi theo (trừ PA Bổ trợ / Bổ trợ miễn phí — Người dạy giữ, GV-CU-BO-TRO; Tự học không người); khoá chống trùng dựng lại nếu chưa Case nào giữ; hạn việc còn mở tính lại từ hôm nay
 * (`datLaiHanKhiChuyenLop`, cả kỳ đã quá hạn — kỳ khoảng chờ không là nợ người nhận) + mốc sổ nghĩa vụ. (PR-A2 thay bước giao bằng lựa chọn Tiếp tục / Dừng hẳn.)
 * Case đã đóng / chủ đã đổi tay → bỏ dòng giữ. Không ai nhận ở lớp mới → bỏ dòng giữ, Case ở GV cũ (như N83).
 * Gọi NGAY trong đường ghi bước Case / Kết quả PA (`dongBoTrangThaiCase` — `caseIds`), lúc giữ (Case không còn gì của GV cũ thả luôn) và ở lượt quét khi đọc.
 */
export function banGiaoCaseCho(caseIds?: readonly number[], luc = nowIso(), /** người thao tác khi thả NGAY lúc giữ (`giuVaTha`); quét / đường ghi → máy (null) */ boi: number | null = null): number {
  const conn = db();
  /* `cu_con_lam` (rà #2683): GV cũ còn làm (tài khoản hoạt động + vai còn hiệu lực ở chi nhánh lớp em — cùng điều kiện `suaDuocCase`); nghỉ / mất vai → coi như xong, thả ngay. */
  const cho = conn.prepare(`SELECT t.*, EXISTS (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id = u.id WHERE u.id = t.nguoi_cu AND u.status = 'active'
        AND u.deleted_at IS NULL AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = COALESCE((SELECT c.branch_id FROM classes c WHERE c.id = t.lop), t.cn))) AS cu_con_lam
    FROM (SELECT h.id AS hid, h.loai, h.han_cu, h.viec_id AS case_id, h.nguoi_cu, h.ngay, sc.owner_user_id,
        CASE WHEN EXISTS (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id = u.id WHERE u.id = h.nguoi_moi AND u.status = 'active' AND u.deleted_at IS NULL
                            AND ur.status = 'active') THEN h.nguoi_moi END AS nguoi_chon, sc.status, sc.category, sc.topic, sc.goc_programme_code,
        COALESCE(sc.student_id, a.student_id) AS sid, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id, s.full_name, s.branch_id AS cn,
        (SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
     WHERE h.loai IN ${LOAI_GIU_SQL}${caseIds ? ' AND h.viec_id IN (SELECT value FROM json_each(?))' : ''}) t`).all(...(caseIds ? [JSON.stringify(caseIds)] : [])) as any[];
  if (!cho.length) return 0;
  const homNay = demoToday();
  const dangGiu = (r: any) => r.status !== 'done' && r.owner_user_id === r.nguoi_cu;
  const toiMoc = (r: any) => String(r.ngay).slice(0, 10) <= homNay;
  const xong = kyCuoiXong(cho.filter((r) => dangGiu(r) && toiMoc(r) && r.cu_con_lam).map((r) => ({ caseId: r.case_id as number, moc: r.ngay as string })));
  let n = 0;
  const bo: number[] = [];
  const khoa = new Map<string, number>();   // khoá chống trùng dựng lại → Case (một khoá một Case)
  const giao: { r: any; moi: number }[] = [];
  for (const r of cho) {
    if (!dangGiu(r)) { bo.push(r.hid); if (r.status !== 'done' && r.loai === 'cho_chuyen' && r.han_cu && !khoa.has(r.han_cu)) khoa.set(r.han_cu, r.case_id); continue; }
    if (!toiMoc(r) || (r.cu_con_lam && !xong.has(r.case_id))) continue;   // chưa tới mốc / GV cũ còn làm mà chưa xong kỳ cuối — còn giữ
    let k: string | null = r.loai === 'cho_chuyen' ? r.han_cu : null;
    if (r.loai === 'cho_khep') {
      if (!dongKhep) continue;   // systemClose chưa nạp (tiến trình lẻ) — giữ dòng, lần thả sau khép
      bo.push(r.hid);
      if (r.sid != null && dongKhep({ actorUserId: boi, studentId: r.sid, reason: r.han_cu as LyDoKhep, on: homNay, caseIds: [r.case_id] }).closedCaseIds.includes(r.case_id)) { n += 1; continue; }
      /* Rà #2683: máy không khép được (không HV / Case không thuộc chương trình cũ) → Case đi theo em như bàn giao thường; khoá chống trùng dựng lại theo Case. */
      k = caseDedupKey({ category: r.category, studentId: r.sid, cycleId: r.cycle_id });
    } else bo.push(r.hid);
    if (k && !khoa.has(k)) khoa.set(k, r.case_id);
    const moi = r.nguoi_chon ?? chuTheoLop(r.lop ?? null, r.category ?? null);   // PTA rà #2475: người nhận chọn tay (còn làm) trước
    if (moi !== null && moi !== r.owner_user_id) giao.push({ r, moi });
  }
  if (bo.length) conn.prepare(`DELETE FROM viec_han_lan WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(bo));
  if (khoa.size) {
    conn.prepare(`UPDATE sos_cases SET dedup_key = (SELECT json_extract(j.value, '$[0]') FROM json_each(?1) j WHERE json_extract(j.value, '$[1]') = sos_cases.id)
      WHERE id IN (SELECT json_extract(value, '$[1]') FROM json_each(?1)) AND status != 'done' AND dedup_key IS NULL
        AND NOT EXISTS (SELECT 1 FROM sos_cases x, json_each(?1) j WHERE json_extract(j.value, '$[1]') = sos_cases.id AND x.dedup_key = json_extract(j.value, '$[0]'))`)
      .run(JSON.stringify([...khoa]));
  }
  /* Rà #2683: theo lô — đổi chủ, lịch sử, tên, PA đi theo + lịch sử PA: mỗi bước một câu cho cả lô (không theo số Case / PA). */
  const doiChu: { caseId: number; nguoiCu: number | null }[] = [];
  if (giao.length) {
    const jg = JSON.stringify(giao.map((g) => [g.r.case_id, g.moi, g.r.owner_user_id]));
    const daDoi = new Set((conn.prepare(`UPDATE sos_cases SET owner_user_id = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = sos_cases.id),
        updated_at = ?2 WHERE id IN (SELECT json_extract(j.value, '$[0]') FROM json_each(?1) j WHERE json_extract(j.value, '$[2]') = sos_cases.owner_user_id) RETURNING id`)
      .all(jg, luc) as any[]).map((x) => x.id as number));
    const ok = giao.filter((g) => daDoi.has(g.r.case_id));
    if (ok.length) {
      const jo = JSON.stringify(ok.map((g) => [g.r.case_id, g.moi, g.r.owner_user_id]));
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
        SELECT json_extract(value, '$[0]'), 'owner_user_id', CAST(json_extract(value, '$[2]') AS TEXT), CAST(json_extract(value, '$[1]') AS TEXT), ?, ? FROM json_each(?)`).run(boi, luc, jo);
      const ten = new Map((conn.prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`)
        .all(JSON.stringify([...new Set(ok.flatMap((g) => [g.moi, g.r.owner_user_id]))])) as any[]).map((u) => [u.id as number, u.full_name as string]));
      const tenCua = (u: number) => ten.get(u) ?? '—';
      const theoCase = new Map(ok.map((g) => [g.r.case_id as number, g]));
      const pas = conn.prepare(`UPDATE case_interventions SET performer_user_id = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = case_interventions.case_id),
          performer_name = NULL, updated_at = ?2
        WHERE status IN ('planned', 'started') AND kind NOT IN ('bo_tro', 'bo_tro_mien_phi', 'self_study')
          AND case_id IN (SELECT json_extract(j.value, '$[0]') FROM json_each(?1) j WHERE json_extract(j.value, '$[2]') = case_interventions.performer_user_id)
        RETURNING id, case_id`).all(jo, luc) as any[];
      if (pas.length) {
        conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
          SELECT json_extract(value, '$[0]'), 'pa_performer', json_extract(value, '$[1]'), json_extract(value, '$[2]'), ?, ? FROM json_each(?)`)
          .run(boi, luc, JSON.stringify(pas.map((pa) => {
            const g = theoCase.get(pa.case_id)!, cu = tenCua(g.r.owner_user_id);
            return [pa.case_id, cu, `${cu} → ${tenCua(g.moi)} (bàn giao sau kỳ cuối · PA ${pa.id})`];
          })));
      }
      for (const { r, moi } of ok) {
        notify({ userId: moi, kind: 'case_giao', title: `Phụ trách Case ${r.topic ? caseTopicLabel(r.topic, r.goc_programme_code) : ''} · ${r.full_name ?? ''}`,
          entityType: 'sos_case', entityId: r.case_id, dedupKey: `case_giao:${r.case_id}` });
        doiChu.push({ caseId: r.case_id, nguoiCu: r.owner_user_id });
      }
      n += ok.length;
    }
  }
  /* Chủ SP 10/11: người nhận làm với hạn tính lại từ hôm nay (cả kỳ đã quá hạn trong khoảng chờ) + mốc `chuyen_lop:moc` cho sổ nghĩa vụ. */
  datLaiHanKhiChuyenLop(doiChu, homNay, boi, luc, true);
  return n;
}

/** N140: giữ các Case rồi thả NGAY Case không còn gì của GV cũ (kỳ cuối đã xong / không có — K1): như bàn giao cũ, không để Case treo vô cớ. Trả số Case thả ngay. */
export function giuVaTha(ds: Parameters<typeof henChuyenCase>[0], boi: number | null, luc = nowIso()): number {
  if (!ds.length) return 0;
  henChuyenCase(ds, boi, luc);
  return banGiaoCaseCho(ds.map((x) => x.caseId), luc, boi);
}

/** Cùng luật `suggestCaseOwner` (cases/owner.ts — không nhập để tránh vòng nạp module): GV đúng kỹ năng của hạng mục, không có → GVCN; người có vai còn hiệu lực ở chi nhánh lớp. */
function chuTheoLop(classId: number | null, category: string | null): number | null {
  if (!classId) return null;
  const ds = db().prepare(`SELECT ta.user_id, ta.skill, ta.is_core FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
     WHERE ta.class_id = ?1 AND ta.status = 'active' AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2)   -- hiệu lực hôm nay (như phanCongDangHieuLuc)
       AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))
     ORDER BY ta.id`).all(classId, demoToday()) as { user_id: number; skill: string | null; is_core: number }[];
  const skill = CASE_CATEGORY_SKILL[category as string] ?? null;
  return ((skill ? ds.find((r) => r.skill === skill) : undefined) ?? ds.find((r) => r.is_core === 1))?.user_id ?? null;
}
