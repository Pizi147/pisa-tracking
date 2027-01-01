/**
 * EM CHUYỂN LỚP — ĐẶT LẠI HẠN VIỆC TUYẾN CASE (chủ SP 10/11, spec sổ nghĩa vụ 1.2 b): "GV lớp cũ chịu việc nếu quá hạn thì tính quá hạn, sang GV mới reset lại hạn
 * theo luật và để GV mới làm, còn nếu GV cũ chưa làm mà chưa đến hạn thì thôi không tính, nhưng sang GV mới cũng reset lại hạn".
 * Gọi ngay sau khi Case đổi chủ vì chuyển lớp (ba đường: `doiChuTheoLopMoi` K8, lộ trình `luatLoTrinh`, cuối khoá `cuoiKhoa`). Việc còn mở của Case
 * (cùng điều kiện đặt lại hạn `viecCaseQuaHan`) → hạn MỚI theo luật của loại việc tính từ ngày chuyển:
 *   Xác nhận / Mô tả Case, Xác nhận PA — `hanXacNhan(ngày, mức SOS)` · Thêm PA — `planDueDate(ngày, mức gấp)` · Kết quả PA — `hanKyGhiKetQua(ngày)`.
 * Mỗi việc một dòng `viec_han_lan` (loai `chuyen_lop:<cột>`, hạn cũ → mới, `nguoi_cu`, `ngay`) — sổ nghĩa vụ dựng dòng "GV cũ" từ đây (quá hạn lúc chuyển → Chưa làm,
 * chưa tới hạn → không tính `chuyen-lop`). Đợt 39b-3 (N499 ⑤): lưới các kỳ Kết quả PA sau cũng đếm từ tuần đó (`kyMoiTuNgay`).
 * N83 (chủ SP 02/12): kỳ Kết quả PA đã quá hạn lúc chuyển KHÔNG đặt lại (giữ người lúc hạn). Mini Test không đặt lại (người giữ là GVCN lớp đang học — đi theo em).
 */
import { chenNhieuDong, db, docTruocGhi } from '../db.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { kyNangHangMuc, addDaysIso, caseDedupKey, caseTopicLabel, hanBaoPh, hanKyGhiKetQua, hanPhanMeeting, hanPhoiHop, hanTuNgay, kyMoiTuNgay, mondayOfDate, paKyCua, tinhLai, type DongPaKy, type PaKy, hanSos, hanThemPa, ngayTheoGioVN, planDueDate, theoHanDot35, urgencyFromSos } from '../../../shared/domain/index.ts';
import { COT_LOAI, cotLoai, DAT_LOAI, notify, writeAuditLo } from '../platform/audit.ts';
import { baoNhanCaseLop, type HvNhanCase } from './tinNhanCase.ts';
import { hanXacNhan } from '../../../shared/domain/sosV4.ts';
import { hanChuNhat } from '../../../shared/domain/display.ts';
import { CHO_THEM_PA_HET_SQL, viecCaseQuaHan } from '../migrate/prResetHanCase.ts';
import { BUOC_HAN, CHON_DA_MO, CHO_DOI_PA, CHUA_CHON, HET_PA_SQL, SOS_LUC, UNCONFIRMED_PRESET, hanCha } from './sosState.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';
import type { Ctx } from '../permissions.ts';
import type { GhiDao } from '../platform/ghiDao.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
/* `closeCasesBySystem` (systemClose.ts) — systemClose ĐĂNG KÝ khi nạp (`datDongKhep`), không import ngược: import thẳng tạo vòng nạp
   hanChuyenLop → systemClose → baoPhTvv → … → metrics (ReferenceError lúc nạp module, DEPLOY-3a). systemClose luôn nạp cùng đường tạo `cho_khep`. */
type DongKhep = (o: { actorUserId: number | null; studentId: number; reason: LyDoKhep; on: string; caseIds: number[] }) => { closedCaseIds: number[] };
let dongKhep: DongKhep | null = null;
export function datDongKhep(f: DongKhep): void { dongKhep = f; }
/* `chotTruocDoiNguoi` (phanTich/viecDaXong.ts) — đăng ký khi nạp như trên, cùng lý do vòng nạp. */
let chotTruoc: ((o: { caseIds: readonly number[] }) => void) | null = null;
export function datChotTruoc(f: typeof chotTruoc): void { chotTruoc = f; }

const COT = {
  'reset_case:han_xac_nhan': ['sos_cases', 'han_xac_nhan', 'chuyen_lop:han_xac_nhan'],
  'reset_case:han_them_pa': ['sos_cases', 'han_them_pa', 'chuyen_lop:han_them_pa'],
  'reset_case:action_due': ['case_interventions', 'action_due', 'chuyen_lop:action_due'],
} as const;

export function datLaiHanKhiChuyenLop(ds: readonly { caseId: number; nguoiCu: number | null }[], ngay: string, boi: number | null, luc = nowIso(),
  /** N140: lúc THẢ Case (GV cũ đã xong kỳ cuối) đặt lại cả kỳ đã quá hạn — kỳ khoảng chờ không là nợ của người nhận. */ caQuaHan = false,
  /** A3 (spec A mục 3): ngày đổi người ghi vào nhật ký (mặc định `ngay`) — nhận Case: ngày SAU hạn kỳ cuối của GV cũ. */ ngayDoi = ngay,
  /** Đợt 62b: hạn trước khi Case rời người đang nhận lại (`hanTruocKhiRoi`). */ ve?: ReadonlyMap<string, HanVe>): number {
  if (!ds.length) return 0;
  const conn = db();
  const cu = new Map(ds.map((x) => [x.caseId, x.nguoiCu]));
  const nhatKy: unknown[][] = [];
  const ghi: [keyof typeof COT, number, string][] = [], ky: HanDoi[] = [];
  for (const v of hanTheoLuat(conn, [...cu.keys()], ngay)) {
    const veHan = ve?.get(`${COT[v.loai][2]}|${v.id}`);
    if (veHan && veHan.nay === v.han) {   // hạn đang có đúng là hạn lần đổi trước đặt: chưa ai ghi kết quả hay dời tay trong lúc đó
      if (v.loai === 'reset_case:action_due') ky.push(['pa', v.id, [], [veHan.han, veHan.ky4Tu]]); else ghi.push([v.loai, v.id, veHan.han]);
      nhatKy.push([COT[v.loai][2], v.id, v.han, veHan.han, boi, luc, cu.get(v.caseId) ?? null, ngayDoi, v.ky4Tu]);
      continue;
    }
    /* N83 (chủ SP 02/12): kỳ Kết quả PA ĐÃ QUÁ HẠN lúc chuyển giữ hạn cũ — việc của người giữ lúc hạn (`nguoiGiuKetQua`), GV mới không nhận. */
    const giu = !caQuaHan && v.loai === 'reset_case:action_due' && v.han < ngay, moi = giu ? v.han : v.ky?.han ?? v.moi;
    if (v.ky) ky.push(['pa', v.id, [], [moi, v.ky.ky4Tu]]); else if (moi !== v.han) ghi.push([v.loai, v.id, moi]);
    if (moi !== v.han) nhatKy.push([COT[v.loai][2], v.id, v.han, moi, boi, luc, cu.get(v.caseId) ?? null, ngayDoi, v.ky4Tu]);
  }
  ghiHanMoi(conn, ghi);
  ghiHanDoi(ky);
  /* N83: mốc chuyển của MỌI Case đổi chủ (`chuyen_lop:moc`, không hạn) — sổ nghĩa vụ chia người theo ngày (`chuLuc`) cả khi không việc nào đặt lại hạn. */
  for (const [caseId, nguoi] of cu) nhatKy.push(['chuyen_lop:moc', caseId, null, ngayDoi, boi, luc, nguoi, ngayDoi, null]);   // han_moi NOT NULL: ngày chuyển
  if (nhatKy.length) {
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay, gio_cu)   -- gio_cu của chuyen_lop:action_due = ky_4_tuan_tu trước lần đổi (Đợt 62b)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'), 0,
             json_extract(value, '$[4]'), json_extract(value, '$[5]'), json_extract(value, '$[6]'), json_extract(value, '$[7]'), json_extract(value, '$[8]') FROM json_each(?)`).run(JSON.stringify(nhatKy));
  }
  return nhatKy.filter((x) => x[0] !== 'chuyen_lop:moc').length;
}

type HanVe = { han: string; ky4Tu: string | null; /** hạn lần đổi gần nhất đã đặt */ nay: string };
/**
 * Đợt 62b (N539 ⑧): đổi GV rồi đổi về người cũ TRONG NGÀY → hạn các việc của Case ngay trước khi Case rời người đó (kể cả hạn chọn tay), lấy ở nhật ký `chuyen_lop:*`
 * từ lần rời gần nhất. Case nhận lần đầu, hoặc rời từ hôm trước → không có trong bảng, hạn tính lại từ hôm nay như thường. Một câu cả lô.
 */
function hanTruocKhiRoi(conn: any, ds: readonly CaseSang[], homNay: string): Map<string, HanVe> {
  const kq = new Map<string, HanVe>();
  for (const r of conn.prepare(`WITH roi AS (SELECT json_extract(j.value, '$[0]') AS c, (SELECT m.luc FROM viec_han_lan m WHERE m.loai = 'chuyen_lop:moc' AND m.viec_id = json_extract(j.value, '$[0]')
          AND m.nguoi_cu = json_extract(j.value, '$[1]') AND m.ngay = ?2 ORDER BY m.id DESC LIMIT 1) AS tu FROM json_each(?1) j)
      SELECT h.id AS id, h.loai AS loai, h.viec_id AS viec_id, h.han_cu AS han_cu, h.han_moi AS han_moi, h.gio_cu AS gio_cu FROM roi JOIN viec_han_lan h ON h.loai IN ('chuyen_lop:han_xac_nhan', 'chuyen_lop:han_them_pa') AND h.viec_id = roi.c AND h.luc >= roi.tu
      UNION ALL SELECT h.id, h.loai, h.viec_id, h.han_cu, h.han_moi, h.gio_cu FROM roi JOIN case_interventions iv ON iv.case_id = roi.c JOIN viec_han_lan h ON h.loai = 'chuyen_lop:action_due' AND h.viec_id = iv.id AND h.luc >= roi.tu
      ORDER BY 1`).all(JSON.stringify(ds.map((x) => [x.caseId, x.moi])), homNay) as any[]) {
    const k = `${r.loai}|${r.viec_id}`, co = kq.get(k);
    if (co) co.nay = r.han_moi; else kq.set(k, { han: r.han_cu, ky4Tu: r.gio_cu ?? null, nay: r.han_moi });
  }
  return kq;
}

/** Đợt 39b-3: bảng · các cột hạn mà một lượt đổi lớp / quay lại học đặt. */
const COT_DOI = { /* trước `pa`: Hoàn tác gỡ lần kéo mốc sau cùng trước. */ pa_moc: ['case_interventions', ['action_due', 'followup_due']], xac_nhan: ['sos_cases', ['han_xac_nhan']], them_pa: ['sos_cases', ['han_them_pa']], pa: ['case_interventions', ['action_due', 'ky_4_tuan_tu']], mini_test: ['mini_test', ['ngay_du_kien', 'han']] } as const;
type GiaTri = string | null;
/** Một dòng đổi hạn: loại · id · giá trị các cột trước · sau. */
export type HanDoi = [keyof typeof COT_DOI, number, GiaTri[], GiaTri[]];
/** Ghi giá trị sau (hoặc trả giá trị trước, chỉ dòng mà mọi cột còn đúng như lượt đó đặt: người khác đã đổi tiếp thì giữ). Mỗi loại một câu, không theo số dòng. */
export function ghiHanDoi(ds: readonly HanDoi[], tra = false): void {
  for (const k of Object.keys(COT_DOI) as (keyof typeof COT_DOI)[]) {
    const nhom = ds.filter((x) => x[0] === k), [bang, cot] = COT_DOI[k];
    if (!nhom.length) continue;
    const gt = (o: 2 | 3, i: number) => `json_extract(j.value, '$[${o}][${i}]')`;
    db().prepare(`UPDATE ${bang} SET ${cot.map((c, i) => `${c} = ${gt(tra ? 2 : 3, i)}`).join(', ')}${bang === 'mini_test' ? '' : ', updated_at = ?2'}
      FROM json_each(?1) j WHERE ${bang}.id = json_extract(j.value, '$[1]')${tra ? cot.map((c, i) => ` AND ${bang}.${c} IS ${gt(3, i)}`).join('') : ''}`)
      .run(JSON.stringify(nhom), ...(bang === 'mini_test' ? [] : [nowIso()]));
  }
}
/**
 * Đợt 39b-3 (N499 ⑤): HV vào lớp mới ngày `ngay` mà Case ở nguyên người (GV vẫn dạy HV, không chờ bàn giao) → PA đang chạy tính lại kỳ từ tuần đó (`kyMoiTuNgay`). Kỳ đang nợ
 * (quá hạn so với hôm nay, cả khi chọn ngày chuyển lùi) giữ hạn cũ, chỉ các kỳ sau đếm lại. Chuyển lùi xa mà hạn tính lại đã qua thì lấy kỳ kế tiếp trên lưới mới (43b-2). Case chờ bàn giao không đụng: GV cũ làm nốt kỳ của mình (N219, N465), người nhận thì `giaoChuCase` tính lại. Gọi sau khi Case đã giữ / giao.
 * 43b: Case vừa sang người khác trong chính lần chuyển này (mốc đổi người ghi từ lúc HV vào lớp mới) cũng không đụng: `giaoCaseLo` đã đếm hạn của người nhận từ hôm nay.
 */
export function kyMoiKhiDoiLop(studentIds: readonly number[], ngay: string): void {
  const ds = db().prepare(`SELECT id, kind, ${COT_KY} FROM case_interventions WHERE status = 'started' AND action_due IS NOT NULL AND COALESCE(approval_state, '') != 'pending'
      AND case_id IN (SELECT sc.id FROM sos_cases sc WHERE sc.student_id IN (SELECT value FROM json_each(?)) AND sc.status != 'done'
        AND NOT EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai IN ${LOAI_CHO_SQL} AND h.viec_id = sc.id)
        AND NOT EXISTS (SELECT 1 FROM viec_han_lan h JOIN enrollments e ON e.student_id = sc.student_id AND e.status = 'active' AND h.luc >= e.created_at
          WHERE h.loai = 'chuyen_lop:moc' AND h.viec_id = sc.id AND h.nguoi_cu IS NOT NULL))`).all(JSON.stringify(studentIds)) as any[];
  if (!ds.length) return;
  const nay = demoToday(), moc = ngay > nay ? ngay : nay;
  const ke = (iv: any, k: { han: string; ky4Tu: string }) => { if (k.han >= nay) return k.han; const pa = paKyCua(iv); return hanKyGhiKetQua(pa.batDau, addDaysIso(nay, -1), pa.soBuoi, pa.moc, k.ky4Tu); };
  ghiHanDoi(ds.flatMap((iv): HanDoi[] => { const k = kyMoiTuNgay(iv, ngay); return k ? [['pa', iv.id, [], [iv.action_due < moc ? iv.action_due : ke(iv, k), k.ky4Tu]]] : []; }));
}

/** Cột cho `paKyCua` (N469). */
const COT_KY = 'action_due, started_date, cycle_started_on, so_buoi, followup_due, preset, closed_reason, moc_quy_che, ky_4_tuan_tu';
/** Hạn Thêm PA tính lại từ `ngay` theo mức gấp của Case. */
const hanThemPaMoi = (c: { urgency?: string | null; sos_level?: number | null } | undefined, ngay: string): string => planDueDate(ngay, c?.urgency ?? urgencyFromSos(c?.sos_level ?? null));
/** Việc tuyến Case còn mở của `caseIds` (`viecCaseQuaHan`) + hạn MỚI theo luật loại việc tính từ `ngay` (đầu tệp). */
function hanTheoLuat(conn: any, caseIds: number[], ngay: string) {
  const ca = new Map((conn.prepare(`SELECT sc.id, sc.sos_level, sc.urgency, sc.han_them_pa, COALESCE(cl.is_fast_track, 1) AS ft FROM sos_cases sc
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN classes cl ON cl.id = a.class_id WHERE sc.id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(caseIds)) as any[]).map((r) => [r.id as number, r]));
  const paCua = new Map((conn.prepare(`SELECT id, case_id, kind, ${COT_KY} FROM case_interventions WHERE case_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(caseIds)) as any[]).map((r) => [r.id as number, r as { case_id: number; kind: string } & DongPaKy]));
  return viecCaseQuaHan(conn, ngay, caseIds).filter((v) => v.loai in COT).map((v) => {
    const loai = v.loai as keyof typeof COT;
    const caseId = loai === 'reset_case:action_due' ? paCua.get(v.id)!.case_id : v.id;
    const c = ca.get(caseId);
    const moi = loai === 'reset_case:han_xac_nhan' ? hanXacNhan(ngay, { sosLevel: c?.sos_level ?? null, urgency: c?.urgency ?? null, thuong: c ? !c.ft : false })
      : loai === 'reset_case:han_them_pa' ? hanThemPaMoi(c, ngay)
      : hanTuNgay(ngay, paKyCua(paCua.get(v.id)!));   // rà #2561: PA 1 buổi → kỳ 1 tuần; N469: số tuần theo ngày bắt đầu của chính PA
    return { loai, id: v.id, caseId, han: v.han, moi, ky4Tu: (loai === 'reset_case:action_due' ? paCua.get(v.id)!.ky_4_tuan_tu ?? null : null) as string | null, ky: loai === 'reset_case:action_due' ? kyMoiTuNgay(paCua.get(v.id)!, ngay) : null, cot: loai === 'reset_case:han_them_pa' ? (c?.han_them_pa ?? null) as string | null : v.han };
  });
}

/**
 * Đợt 62b (N539 ④): Case vừa hết PA vì xoá PA, hoặc vừa mở lại → hạn Thêm PA tính từ hôm nay (cột `han_them_pa`: dòng PA đã xoá, ngày mở lại không còn ở dữ liệu PA).
 * Còn PA chưa khép, hoặc Case đã xong → không đổi. Trả hạn cũ và hạn mới để Khôi phục PA trả lại. Gọi trong giao dịch của thao tác.
 */
export function datHanThemPaHomNay(caseId: number): { cu: string | null; moi: string } | null {
  const c = db().prepare(`SELECT urgency, sos_level, han_them_pa FROM sos_cases WHERE id = ? AND status != 'done'
    AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sos_cases.id AND iv.status IN ('planned', 'started'))`).get(caseId) as any;
  if (!c) return null;
  const moi = hanThemPaMoi(c, demoToday());
  db().prepare('UPDATE sos_cases SET han_them_pa = ? WHERE id = ?').run(moi, caseId);
  /* Nhật ký: lần Thêm PA sau còn biết hạn lúc đó khi cột bị đặt lại lần nữa (`phanTich/lanThemPa.ts`). */
  db().prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, luc) VALUES ('dat_lai:han_them_pa', ?, ?, ?, 0, ?)`).run(caseId, c.han_them_pa ?? null, moi, nowIso());
  return { cu: c.han_them_pa ?? null, moi };
}

/** Đợt 39b-3 (N499 ⑤): HV quay lại học ngày `ngay` → hạn Thêm PA của Case chưa có PA, cùng luật với lúc đổi lớp. Chỉ đọc. */
export const hanThemPaTuNgay = (studentId: number, ngay: string): HanDoi[] =>
  (db().prepare(`SELECT sc.id, sc.urgency, sc.sos_level, sc.han_them_pa FROM sos_cases sc WHERE sc.student_id = ? AND ${CHO_THEM_PA_HET_SQL()}`).all(studentId) as any[])
    .map((c) => ['them_pa', c.id, [c.han_them_pa], [hanThemPaMoi(c, ngay)]]);

/** Theo lô (số câu không theo số việc): một UPDATE mỗi cột. `ds` = [khoá `COT`, id việc, hạn mới]. */
function ghiHanMoi(conn: any, ds: [keyof typeof COT, number, string][]) {
  const doi = new Map<keyof typeof COT, [number, string][]>();
  for (const [k, id, moi] of ds) (doi.get(k) ?? doi.set(k, []).get(k)!).push([id, moi]);
  for (const [k, ds] of doi) {
    const [bang, cot] = COT[k];
    conn.prepare(`UPDATE ${bang} SET ${cot} = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = ${bang}.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(ds));
  }
}

/**
 * N216 (chủ SP 13/12, N219 A4): HỌC TIẾP — Case / PA ẩn chờ Bước tiếp hiện lại; hạn việc còn mở tính lại từ ngày chọn (`ngay`) theo luật loại việc, chỉ khi DÀI hơn
 * (không rút hạn đang có), cả kỳ đã quá hạn (ẩn không phải lỗi của ai). Người giữ không đổi (không phải chuyển lớp: không dòng `chuyen_lop:*`, sổ nghĩa vụ không chia người).
 * Nhật ký `viec_han_lan` loai `hoc_tiep:<cột>`, `han_cu` = giá trị CỘT trước (Thêm PA: NULL = công thức), `luc` = khoá lần chọn — `hoanTacHanHocTiep` trả về.
 */
export function datLaiHanKhiHocTiep(studentId: number, cycleId: number, ngay: string, boi: number | null, luc: string): number {
  const conn = db();
  /* Case mở của lộ trình — cùng cách `CASE_SAU_THI_SQL` (tamDung.ts). */
  const caseIds = (conn.prepare(`SELECT sc.id FROM sos_cases sc WHERE sc.student_id = ?1 AND sc.status != 'done' AND COALESCE(sc.cycle_id,
      (SELECT ax.cycle_id FROM assessment_attempts ax WHERE ax.id = sc.attempt_id),
      (SELECT cyz.id FROM learning_cycles cyz WHERE cyz.student_id = ?1 AND cyz.route IS NOT NULL AND substr(cyz.started_at, 1, 10) <= date(sc.created_at, '+7 hours')
        ORDER BY cyz.seq DESC LIMIT 1)) = ?2`).all(studentId, cycleId) as any[]).map((r) => r.id as number);
  const ds = caseIds.length ? hanTheoLuat(conn, caseIds, ngay).filter((v) => v.moi > v.han) : [];
  if (ds.length) ghiHanMoi(conn, ds.map((v) => [v.loai, v.id, v.moi]));
  const nk = [...ds.map((v) => [`hoc_tiep:${COT[v.loai][1]}`, v.id, v.cot, v.moi]), ...hanPhoiHopHocTiep(conn, cycleId, ngay)];
  if (!nk.length) return 0;
  conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, ngay)
    SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]'), 2, ?, ?, ? FROM json_each(?)`)
    .run(boi, luc, ngay, JSON.stringify(nk));
  return nk.length;
}

/** N254 (PTA 16/12): việc Phối hợp SOS của lộ trình — ẩn sau thi thật (N46) như Case — Học tiếp hiện lại: hạn theo cột `han_chon` (bảng · khoá dòng). */
const COT_PH = {
  'hoc_tiep:sca.han_chon': ['sos_coordination_actions', 'id'],
  'hoc_tiep:sos_cha.han_chon': ['viec_sos_cha', 'attempt_id'],
  'hoc_tiep:bao_ph.han_chon': ['viec_bao_ph', 'id'],
  'hoc_tiep:mp.han_chon': ['meeting_phan', 'id'],
} as const;

/**
 * Hạn việc Phối hợp SOS đang mở của lộ trình tính lại như sinh ngày `ngay` (dòng phối hợp · việc TVV báo PH · phần Meeting · việc chính GVCN), chỉ khi DÀI hơn — ghi `han_chon`.
 * Trả dòng nhật ký `[loai, id, han_chon cũ, hạn mới]`. Ba câu đọc + tối đa bốn câu ghi, không theo số việc.
 * N479: việc chính theo bước muộn nhất → phần Meeting (sinh từ mốc Đợt 35c) dời cùng, không thì tuyến chỉ còn họp quá hạn ngay lúc HV quay lại; phần sinh trước mốc giữ hạn.
 */
function hanPhoiHopHocTiep(conn: any, cycleId: number, ngay: string): [string, number, string | null, string][] {
  const ds: [keyof typeof COT_PH, number, string | null, string][] = [];
  const LUOT = `SELECT id FROM assessment_attempts WHERE cycle_id = ? AND status != 'cancelled' AND COALESCE(kind, 'mock') = 'mock'`;
  for (const x of conn.prepare(`SELECT id, kind, created_at, han_chon, pb_moc FROM sos_coordination_actions x WHERE status = 'pending' AND attempt_id IN (${LUOT}) AND NOT ${CHON_DA_MO('x')}`).all(cycleId) as any[]) {
    const cu = hanPhoiHop(x.kind, x.created_at, x.han_chon, x.pb_moc ?? null), moi = hanPhoiHop(x.kind, ngay, null, x.pb_moc ?? null);
    if (cu && moi && moi > cu) ds.push(['hoc_tiep:sca.han_chon', x.id, x.han_chon ?? null, moi]);
  }
  const moiPh = hanBaoPh(ngay, 'sos');
  /* Việc TVV báo PH và phần Meeting: một câu (`phan` null = việc TVV). */
  for (const v of conn.prepare(`SELECT v.id AS id, NULL AS phan, v.han AS han, v.han_chon AS han_chon, NULL AS tao_luc FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
      WHERE v.trang_thai = 'mo' AND x.attempt_id IN (${LUOT})
    UNION ALL SELECT mp.id, mp.phan, NULL, mp.han_chon, mp.tao_luc FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id
      WHERE mp.trang_thai = 'mo' AND x.status != 'removed' AND x.attempt_id IN (${LUOT})`).all(cycleId, cycleId) as any[]) {
    if (!v.phan) { if (moiPh > (v.han_chon ?? v.han)) ds.push(['hoc_tiep:bao_ph.han_chon', v.id, v.han_chon ?? null, moiPh]); continue; }
    const tao = ngayTheoGioVN(v.tao_luc) ?? v.tao_luc.slice(0, 10), moi = hanPhanMeeting(v.phan, ngay, false);
    if (theoHanDot35(tao) && moi > (v.han_chon ?? hanPhanMeeting(v.phan, tao, false))) ds.push(['hoc_tiep:mp.han_chon', v.id, v.han_chon ?? null, moi]);
  }
  ghiHanPhoiHop(conn, ds);
  /* N479: tuyến mở từ mốc Đợt 35c → việc chính theo bước muộn nhất vừa dời ở trên; chưa ai sửa tay thì không ghi (tự theo), đã sửa tay thì chỉ kéo khi dài hơn. */
  const cha: typeof ds = [];
  for (const a of conn.prepare(`SELECT a.id, vc.han_chon, ${SOS_LUC} AS sos_luc, ${BUOC_HAN}
      FROM assessment_attempts a LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id WHERE a.id IN (${LUOT}) AND vc.xong_luc IS NULL
        AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending')
        AND ${CHUA_CHON} IS NULL`).all(cycleId) as any[]) {   // N434: chưa mở tuyến thì hạn việc chính là hạn việc chọn (dời ở vòng trên)
    const theoBuoc = theoHanDot35(ngayTheoGioVN(a.sos_luc) ?? '');
    const moi = theoBuoc ? hanCha(a) : hanSos(ngay), cu = a.han_chon ?? (theoBuoc ? moi : hanSos(a.sos_luc));
    if (cu && moi && moi > cu) cha.push(['hoc_tiep:sos_cha.han_chon', a.id, a.han_chon ?? null, moi]);
  }
  ghiHanPhoiHop(conn, cha);
  return [...ds, ...cha];
}
function ghiHanPhoiHop(conn: any, ds: readonly [keyof typeof COT_PH, number, string | null, string][]): void {
  for (const k of Object.keys(COT_PH) as (keyof typeof COT_PH)[]) {
    const nhom = ds.filter((d) => d[0] === k).map((d) => [d[1], d[3]]);
    if (!nhom.length) continue;
    const [bang, khoa] = COT_PH[k];
    if (bang === 'viec_sos_cha') conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)
        WHERE true ON CONFLICT(attempt_id) DO UPDATE SET han_chon = excluded.han_chon`).run(JSON.stringify(nhom));
    else conn.prepare(`UPDATE ${bang} SET han_chon = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = ${bang}.${khoa})
        WHERE ${khoa} IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(JSON.stringify(nhom));
  }
}

/** Hoàn tác Học tiếp: hạn về giá trị cột trước — chỉ việc mà hạn hiện tại còn đúng hạn Học tiếp đặt (người khác đã đổi tiếp → giữ); xoá nhật ký lần đó. */
export function hoanTacHanHocTiep(luc: string) {
  const conn = db();
  const ds = conn.prepare(`SELECT loai, viec_id, han_cu, han_moi FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND luc = ?`).all(luc) as any[];
  for (const l of ds) {
    const ph = COT_PH[l.loai as keyof typeof COT_PH];
    const c = Object.values(COT).find((x) => `hoc_tiep:${x[1]}` === l.loai);
    const [bang, cot, khoa] = ph ? [ph[0], 'han_chon', ph[1]] : [c![0], c![1], 'id'];
    conn.prepare(`UPDATE ${bang} SET ${cot} = ? WHERE ${khoa} = ? AND ${cot} = ?`).run(l.han_cu, l.viec_id, l.han_moi);
  }
  if (ds.length) conn.prepare(`DELETE FROM viec_han_lan WHERE loai LIKE 'hoc_tiep:%' AND luc = ?`).run(luc);
}

/**
 * N140 (chủ SP 06/12, Q01 — sửa N83 / N79 phần Case; spec `docs/superpowers/specs/2026-12-06-ra-soat/A-trach-nhiem-case.md`): Case đang mở GIỮ ở chủ hiện tại (GV cũ) khi
 * em chuyển lớp / đổi GV / đổi chương trình — không đổi chủ, không đặt lại hạn, không máy đóng — tới khi GV cũ làm xong KỲ CUỐI của mình (`kyCuoiXong`).
 * Một Case một dòng `viec_han_lan`: `cho_chuyen` (bàn giao sau kỳ cuối; `han_cu` = khoá chống trùng cũ để dựng lại lúc thả) · `cho_khep` (đổi chương trình — máy khép
 * sau kỳ cuối; `han_cu` = lý do `moved_to_ft` / `moved_to_normal`). `nguoi_cu` = chủ, `ngay` = `han_moi` = mốc (ngày chuyển / hiệu lực), `nguoi_moi` = người nhận chọn
 * tay (null = chủ theo lớp ĐANG học lúc thả). Case đã giữ (chuyển nhiều lần A → B → C, K4): GIỮ mốc + người cũ của lần đầu, người nhận = lần chọn mới nhất;
 * `cho_khep` không quay về `cho_chuyen`. Khoá chống trùng của Case giữ bỏ (`dedup_key` NULL) — SOS / Case mới của GV mới không gộp vào Case cũ (T26).
 * 43b (thay N140 ở chuyển lớp, đổi GV): cột `mac_dinh` của dòng `cho_chuyen` là cờ SANG THẲNG — 1: tới mốc và lớp có người là đổi chủ ngay, không chờ kỳ cuối, không mời
 * nhận, Case giữ khoá chống trùng; 2: như 1 nhưng chỉ chờ GV đúng môn (ô GV vừa để trống, GVCN không nhận thay); 0: luật cũ (GV nghỉ / mất vai, Case treo từ trước 43b).
 */
export const LOAI_GIU_SQL = `('cho_chuyen', 'cho_khep')`;
/** N140 (PR-A2): + `cho_nhan` — GV cũ đã xong kỳ cuối, người nhận (`nguoi_moi`) chưa chọn Tiếp tục / Dừng hẳn; chủ vẫn GV cũ, `han_moi` = hạn chọn, `han_cu` = khoá chống trùng cũ. */
export const LOAI_CHO_SQL = `('cho_chuyen', 'cho_khep', 'cho_nhan')`;
export type LyDoKhep = 'moved_to_ft' | 'moved_to_normal';
/** Đợt 32e (N465): Case `sos_cases` của câu ngoài đang chờ BÀN GIAO ở bước nào — `cho_chuyen` / `cho_nhan` (đã báo chuông Nhận Case) / null (không tính `cho_khep`). */
export const CHO_BAN_GIAO_SQL = `(SELECT h_b.loai FROM viec_han_lan h_b WHERE h_b.loai IN ('cho_chuyen', 'cho_nhan') AND h_b.viec_id = sos_cases.id)`;
/** Dòng `notifications` là chuông "Nhận Case" của người không còn là người nhận; `?` = JSON id Case. Khoảng khoá `case_nhan:{id}:` đi chỉ mục dedup. */
export const CHUONG_NHAN_CU_SQL = `rowid IN (SELECT n.rowid FROM json_each(?) j JOIN notifications n ON n.dedup_key > 'case_nhan:' || j.value || ':' AND n.dedup_key < 'case_nhan:' || j.value || ';'
      WHERE n.entity_type = 'sos_case' AND NOT EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai = 'cho_nhan' AND h.viec_id = n.entity_id AND h.nguoi_moi = n.user_id))`;
/** Đợt 32e (N465): HV chuyển tiếp lúc Case đang chờ bàn giao → gỡ chuông CHƯA ĐỌC của người nhận cũ (đã đọc thì giữ). Gọi sau `giuVaTha`. */
export function goChuongNhanCu(caseIds: readonly number[]): void {
  if (caseIds.length) db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND ${CHUONG_NHAN_CU_SQL}`).run(JSON.stringify(caseIds));
}

/** Chuông "Nhận Case" của người được mời — một chữ cho lượt quét (`banGiaoCaseCho`) và lúc trả lại lời mời (`baoNhanCase`). */
const tinNhanCase = (caseId: number, moi: number, c: { topic: string | null; goc_programme_code: string | null; full_name: string | null }) => ({ nhom: 'viec' as const, kind: 'case_giao',
  dedupKey: `case_nhan:${caseId}:${moi}`, title: `Nhận Case${c.topic ? ` ${caseTopicLabel(c.topic, c.goc_programme_code)}` : ''} · ${c.full_name ?? 'Học viên'} — Tiếp tục hoặc Dừng hẳn` });
export function baoNhanCase(caseId: number, moi: number): void {
  const c = db().prepare(`SELECT sc.topic, sc.goc_programme_code, s.full_name FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
    LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) WHERE sc.id = ?`).get(caseId) as any;
  notify({ ...tinNhanCase(caseId, moi, c), userId: moi, entityType: 'sos_case', entityId: caseId });
}

export function henChuyenCase(ds: readonly { caseId: number; nguoiCu: number; moc: string;
  /** Người nhận CHỌN TAY lúc chuyển lớp (`d.nguoiNhan`, PTA rà #2475) — ưu tiên khi bàn giao; không truyền → giữ người của lần trước (N69); null → xoá người cũ, chọn theo lớp (32f). */ nguoiMoi?: number | null;
  /** Đổi chương trình (S17): khép sau kỳ cuối thay cho bàn giao. */ khep?: LyDoKhep | null;
  /** 43b: cờ sang thẳng (đầu mục); không truyền → giữ cờ của dòng cũ. */ thang?: 1 | 2 }[], boi: number | null, luc = nowIso()): void {
  if (!ds.length) return;
  const conn = db();
  const ids = JSON.stringify(ds.map((x) => x.caseId));
  /* K4: Case đang `cho_nhan` (GV đầu đã xong kỳ cuối) chuyển tiếp → giữ lại như `cho_chuyen` cùng người cũ + mốc; `giuVaTha` thả ngay cho người nhận mới. */
  const cu = new Map((conn.prepare(`SELECT sc.id, sc.dedup_key AS khoa, h.loai, h.han_cu, h.nguoi_cu, h.ngay, h.nguoi_moi, h.mac_dinh FROM sos_cases sc
      LEFT JOIN viec_han_lan h ON h.loai IN ${LOAI_CHO_SQL} AND h.viec_id = sc.id WHERE sc.id IN (SELECT value FROM json_each(?))`)
    .all(ids) as any[]).map((r) => [r.id as number, r]));
  /* 43b: Case đang chờ nhận (GV cũ đã xong kỳ cuối) chuyển tiếp → đổi người từ ngày sau kỳ cuối đó, kỳ khoảng chờ không là nợ của GV cũ. */
  const cuoi = hanKyCuoi(ds.flatMap((x) => { const c = x.thang && cu.get(x.caseId); return c && c.loai === 'cho_nhan' ? [{ caseId: x.caseId, moc: c.ngay as string }] : []; }));
  const j = JSON.stringify(ds.map((x) => {
    const c = cu.get(x.caseId);
    const khep = x.khep ?? (c?.loai === 'cho_khep' ? c.han_cu : null);
    const sauCuoi = cuoi.has(x.caseId) ? addDaysIso(cuoi.get(x.caseId)!, 1) : x.moc;
    return [x.caseId, c?.nguoi_cu ?? x.nguoiCu, x.thang && !khep ? (sauCuoi < x.moc ? sauCuoi : x.moc) : c?.ngay ?? x.moc, x.nguoiMoi !== undefined ? x.nguoiMoi : c?.loai === 'cho_chuyen' ? c.nguoi_moi : null,   // giữ lại người chọn tay khi lần sau không chọn (N69)
      khep ? 'cho_khep' : 'cho_chuyen',
      khep ?? c?.han_cu ?? c?.khoa ?? null, khep ? 0 : x.thang ?? c?.mac_dinh ?? 0];
  }));
  conn.prepare(`DELETE FROM viec_han_lan WHERE loai IN ${LOAI_CHO_SQL} AND viec_id IN (SELECT value FROM json_each(?))`).run(ids);
  conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay, nguoi_moi)
    SELECT json_extract(value, '$[4]'), json_extract(value, '$[0]'), json_extract(value, '$[5]'), json_extract(value, '$[2]'), json_extract(value, '$[6]'), ?, ?,
           json_extract(value, '$[1]'), json_extract(value, '$[2]'), json_extract(value, '$[3]') FROM json_each(?)`).run(boi, luc, j);
  /* 43b: Case sang thẳng giữ khoá — SOS / Case mới trong lúc chờ gộp vào đúng Case sẽ về GV mới, không mở Case thứ hai. */
  conn.prepare(`UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE dedup_key IS NOT NULL AND id IN (SELECT value FROM json_each(?))
    AND NOT EXISTS (SELECT 1 FROM viec_han_lan h WHERE h.loai = 'cho_chuyen' AND h.viec_id = sos_cases.id AND h.mac_dinh > 0)`).run(luc, ids);
}

/**
 * N140: Case đang giữ → người giữ (chủ lúc giữ); PA của Case giữ → người giữ. MỘT câu mỗi request (nhớ theo bảng — chỉ `viec_han_lan` + `case_interventions`,
 * không đọc `sos_cases` vì trigger ghi bảng đó). Dùng chung cho người giữ Kết quả PA (`nguoiGiuKetQua`), quyền sửa Case (`suaDuocCase`) và dòng việc Case.
 */
/**
 * Rà #2689 (3): ngữ cảnh quyền "Quản lý duyệt Case" (CASE_APPROVE) cho Case giữ / chờ nhận — LỚP EM ĐANG HỌC (ghi danh active / paused mới nhất, cùng lớp chọn
 * người nhận ở `banGiaoCaseCho`), không lớp của lượt / chi nhánh cũ. Dùng chung: `nhanCase`, `banGiaoNgay`, `giuNguoiKhac`, cờ panel, dòng Nhận Case (/my-work).
 * Một câu, nhớ theo bảng ghi danh; chỉ gọi khi Case đang giữ / chờ nhận.
 */
export function ctxLopNhan(studentId: number | null | undefined): Ctx {
  if (studentId == null) return {};
  /* N201: lần đầu trong request đọc lớp của MỌI em có Case giữ / chờ nhận — một câu, thay một câu mỗi Case (/my-work gọi theo từng dòng). Lô chỉ là tập em:
     lệch (Case mới chưa thấy) thì rơi về câu đơn; lớp lấy từ ghi danh nên khoá theo `enrollments` vẫn đúng. */
  const lo = nhoTheoBang(['enrollments', 'viec_han_lan'], 'n201-lop-nhan-giu', () => {
    const giu = caseDangGiu();
    const ids = [...new Set([...giu.theoCase.keys(), ...giu.choNhan.keys()])];
    const m = new Map<number, number | null>();
    if (!ids.length) return m;
    for (const r of db().prepare(`SELECT st.sid, (SELECT e.class_id FROM enrollments e WHERE e.student_id = st.sid AND e.status IN ('active', 'paused')
          ORDER BY e.id DESC LIMIT 1) AS cid
        FROM (SELECT DISTINCT COALESCE(sc.student_id, a.student_id) AS sid FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
              WHERE sc.id IN (SELECT value FROM json_each(?))) st WHERE st.sid IS NOT NULL`).all(JSON.stringify(ids)) as any[]) m.set(r.sid, r.cid ?? null);
    return m;
  });
  const lop = lo.has(studentId) ? lo.get(studentId)! : nhoTheoBang(['enrollments'], 'n140-lop-nhan:' + studentId, () => (db().prepare(
    `SELECT class_id FROM enrollments WHERE student_id = ? AND status IN ('active', 'paused') ORDER BY id DESC LIMIT 1`).get(studentId) as any)?.class_id ?? null);
  return lop != null ? { classId: lop } : { studentId };
}

export type ChoNhan = { nguoiCu: number; nguoiMoi: number; han: string };
export function caseDangGiu(): { theoCase: ReadonlyMap<number, number>; theoPa: ReadonlyMap<number, number>;
  /** PR-A2: Case chờ người nhận chọn (`cho_nhan`) — không ai có việc của Case (trừ dòng "Nhận Case" của người nhận); sửa chỉ quyền duyệt Case. */ choNhan: ReadonlyMap<number, ChoNhan>;
  /** PA của Case `cho_nhan` (ẩn dòng Kết quả PA trong lúc chờ). */ paChoNhan: ReadonlySet<number> } {
  return nhoTheoBang(['viec_han_lan', 'case_interventions'], 'n140-case-giu', () => {
    const theoCase = new Map<number, number>(), theoPa = new Map<number, number>(), choNhan = new Map<number, ChoNhan>(), paChoNhan = new Set<number>();
    for (const r of db().prepare(`SELECT h.loai, h.viec_id, h.nguoi_cu, h.nguoi_moi, h.han_moi, iv.id AS pa, iv.kind
        FROM viec_han_lan h LEFT JOIN case_interventions iv ON iv.case_id = h.viec_id
        WHERE h.loai IN ${LOAI_CHO_SQL} AND h.nguoi_cu IS NOT NULL ORDER BY h.id, iv.id`).all() as any[]) {
      if (r.loai === 'cho_nhan') {
        choNhan.set(r.viec_id, { nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi, han: r.han_moi });
        /* PA Bổ trợ: Người dạy giữ (GV-CU-BO-TRO), không bàn giao — việc của PA đó vẫn hiện trong lúc chờ. */
        if (r.pa != null && r.kind !== 'bo_tro' && r.kind !== 'bo_tro_mien_phi') paChoNhan.add(r.pa);
        continue;
      }
      theoCase.set(r.viec_id, r.nguoi_cu);
      if (r.pa != null) theoPa.set(r.pa, r.nguoi_cu);
    }
    return { theoCase, theoPa, choNhan, paChoNhan };
  });
}

/**
 * Rà A2 (2): MỘT điều kiện "người giữ còn làm được Case" — tài khoản hoạt động + vai đang hiệu lực CÓ `sos.edit` phủ chi nhánh `cn` (chi nhánh lớp em đang học,
 * không có → hồ sơ em). Dùng ở `giuMatVai`, `banGiaoCaseCho` (`cu_con_lam`) và `suaDuocCase` (qua `giuMatVai`) — trước ba chỗ xét ba chi nhánh / mọi vai.
 */
export const GIU_CON_LAM_SQL = (uid: string, cn: string) => `EXISTS (SELECT 1 FROM users u_g JOIN user_roles ur_g ON ur_g.user_id = u_g.id
  JOIN role_permissions rp_g ON rp_g.role_id = ur_g.role_id JOIN permissions pm_g ON pm_g.id = rp_g.permission_id AND pm_g.key = 'sos.edit'
  WHERE u_g.id = ${uid} AND u_g.status = 'active' AND u_g.deleted_at IS NULL AND ur_g.status = 'active' AND (ur_g.branch_id IS NULL OR ur_g.branch_id = ${cn}))`;

/**
 * N219 A2 (đảo rà #2683 (1) — trái N140 + khuôn N219: "kể cả khi GV cũ hết vai — người quản lý xử lý thay, ghi đúng người thực hiện"): Case đang GIỮ mà người giữ
 * không còn vai ở chi nhánh của em (lớp đang học, không có → hồ sơ em) → Head chi nhánh đó làm thay kỳ cuối (Công việc "Làm thay {tên}"); sổ vẫn ghi người giữ.
 * 0 câu khi không Case nào đang giữ; một câu cho cả lô, nhớ theo bảng.
 */
export function giuMatVai(): ReadonlyMap<number, { nguoiCu: number; ten: string; cn: number | null }> {
  const theoCase = caseDangGiu().theoCase;
  if (!theoCase.size) return new Map();
  return nhoTheoBang(['viec_han_lan', 'user_roles', 'users', 'enrollments'], 'n219-giu-mat-vai', () => new Map((db().prepare(
    `SELECT t.id, t.nguoi_cu, u.full_name, t.cn FROM (SELECT json_extract(j.value, '$[0]') AS id, json_extract(j.value, '$[1]') AS nguoi_cu,
        COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = COALESCE(sc.student_id, a.student_id)
                    AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1), s.branch_id) AS cn
      FROM json_each(?) j JOIN sos_cases sc ON sc.id = json_extract(j.value, '$[0]') LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)) t JOIN users u ON u.id = t.nguoi_cu
     WHERE NOT ${GIU_CON_LAM_SQL('u.id', 't.cn')}`).all(JSON.stringify([...theoCase])) as any[])
    .map((r) => [r.id as number, { nguoiCu: r.nguoi_cu as number, ten: r.full_name as string, cn: (r.cn ?? null) as number | null }])));
}

/**
 * N140: GV cũ đã XONG KỲ CUỐI của mình chưa (spec A mục 2, PTA duyệt K1–K8) — Case giữ đủ điều kiện thả. Kỳ cuối = kỳ chứa NGÀY CUỐI GV cũ giữ (`moc − 1`):
 *  · bước tuyến Case của GV cũ chưa xong — cùng điều kiện cột `han_xac_nhan` của `viecCaseQuaHan`: Mô tả / Xác nhận Case; Xác nhận PA máy gán TRƯỚC mốc (rà #2683:
 *    PA máy gán từ mốc trở đi là việc người nhận; Speaking chờ chấm chéo là chờ người khác — không chặn); Thêm PA phát sinh TRƯỚC mốc (Case mô tả / xác nhận trước mốc,
 *    hoặc không có bước đó; Case hết PA trước mốc) — Thêm PA phát sinh từ mốc trở đi là việc người nhận;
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
                  AND NOT ${CHO_DOI_PA('iv')} AND date(iv.created_at, '+7 hours') < json_extract(j.value, '$[1]')) AS pa_cho,
        (${CHO_THEM_PA_HET_SQL()}) AS cho_them_pa, ${HET_PA_SQL()} AS het_pa,
        (SELECT date(MAX(h.luc), '+7 hours') FROM viec_han_lan h WHERE h.loai = 'dat_lai:han_them_pa' AND h.viec_id = sc.id AND h.luc >= sc.created_at) AS dat_lai
      FROM json_each(?) j JOIN sos_cases sc ON sc.id = json_extract(j.value, '$[0]') WHERE sc.status != 'done'`).all(JSON.stringify([...moc])) as any[]) {
    const xacNhan = r.han_xac_nhan != null && (r.chua_mo_ta || r.pa_cho);
    /* Việc Thêm PA có từ ngày nào. Head xoá PA cuối, mở lại Case: từ hôm đó (`datHanThemPaHomNay`) — dòng PA đã mất, `het_pa` chỉ còn ngày của PA xong trước. */
    const tu = [r.het_pa ?? r.mo_ta_luc, r.dat_lai].filter(Boolean).map((x) => String(x).slice(0, 10)).sort().at(-1);
    const themPa = r.cho_them_pa && hanThemPa(r) && !(tu && tu >= moc.get(r.id)!);
    if (xacNhan || themPa) out.delete(r.id);
  }
  for (const r of conn.prepare(`SELECT case_id, ${COT_KY} FROM case_interventions
      WHERE case_id IN (SELECT value FROM json_each(?)) AND status = 'started' AND action_due IS NOT NULL AND kind != 'bo_tro_mien_phi'
        AND COALESCE(approval_state, '') != 'pending'`).all(JSON.stringify([...moc.keys()])) as any[]) {
    const m = moc.get(r.case_id)!, pa = paKyCua(r);
    if (pa.batDau >= m || vuaTinhLai(r, pa, m)) continue;   // PA bắt đầu từ mốc: không có kỳ của GV cũ
    if (String(r.action_due).slice(0, 10) <= hanKyGhiKetQua(pa.batDau, m, pa.soBuoi, pa.moc, pa.ky4Tu)) out.delete(r.case_id);
  }
  return out;
}

/** Đợt 39b-3: lưới PA vừa đếm lại trong chính tuần mốc `m` (quay lại học rồi đổi lớp ngay) và không nợ kỳ nào → cả kỳ là của người nhận, GV cũ không có kỳ cuối. */
const vuaTinhLai = (iv: { action_due: string }, pa: PaKy, m: string): boolean => tinhLai(pa.ky4Tu) && pa.ky4Tu! >= mondayOfDate(m) && iv.action_due > pa.ky4Tu!;

/** Hạn kỳ cuối của GV cũ (kỳ chứa `moc − 1`, như `kyCuoiXong`) theo Case — muộn nhất trong các PA có lịch kỳ bắt đầu trước mốc; không có thì vắng. Một câu cả lô. */
function hanKyCuoi(ds: readonly { caseId: number; moc: string }[]): Map<number, string> {
  const kq = new Map<number, string>(), moc = new Map(ds.map((x) => [x.caseId, x.moc.slice(0, 10)]));
  if (!ds.length) return kq;
  for (const iv of db().prepare(`SELECT case_id, ${COT_KY} FROM case_interventions WHERE case_id IN (SELECT value FROM json_each(?)) AND status = 'started'
      AND action_due IS NOT NULL AND kind != 'bo_tro_mien_phi' AND COALESCE(approval_state, '') != 'pending'`).all(JSON.stringify([...moc.keys()])) as any[]) {
    const m = moc.get(iv.case_id)!, pa = paKyCua(iv);
    if (pa.batDau >= m || vuaTinhLai(iv, pa, m)) continue;
    const h = hanKyGhiKetQua(pa.batDau, m, pa.soBuoi, pa.moc, pa.ky4Tu);
    if (h > (kq.get(iv.case_id) ?? '')) kq.set(iv.case_id, h);
  }
  return kq;
}

/**
 * N140: THẢ Case giữ (`henChuyenCase`) khi GV cũ đã xong kỳ cuối (`kyCuoiXong`). `cho_khep` → máy khép đúng lý do đổi chương trình (`closeCasesBySystem`, PTA XM-3:
 * 0 bước thêm). `cho_chuyen` → PR-A2: dòng thành `cho_nhan` — người nhận (người chọn tay còn làm → chủ theo lớp em ĐANG học, `chuTheoLop` = luật `suggestCaseOwner`)
 * chọn Tiếp tục / Dừng hẳn (`nhanCase.ts`), hạn chọn = `hanXacNhan(hôm nay, mức SOS)`; chủ, PA, hạn GIỮ NGUYÊN tới lúc chọn (không tự mở kỳ mới — T25).
 * Case đã đóng / chủ đã đổi tay → bỏ dòng giữ. Người nhận = GV cũ / HV không còn lớp → bỏ dòng giữ, Case ở GV cũ (như N83), dựng lại khoá chống trùng.
 * Đợt 32f (N465): lớp HV đang học chưa ai nhận → GIỮ tiếp ở GV cũ tới khi lớp có người, lượt quét sau mời nhận.
 * 43b: dòng có cờ sang thẳng (`mac_dinh`) bỏ hai bước chờ kỳ cuối và mời nhận — tới mốc, lớp có người thì Case + PA đổi chủ luôn (`giaoCaseLo`). Đổi người tính từ mốc khi
 * sang ngay trong lần chuyển này; chờ lớp có GV thì từ hôm Case thật sự sang (GV cũ giữ tới lúc đó).
 * `o.ngay` (K2 — Head "Bàn giao ngay"): thả không chờ kỳ cuối / mốc. Gọi NGAY trong đường ghi bước Case / Kết quả PA (`dongBoTrangThaiCase` — `caseIds`),
 * lúc giữ (Case không còn gì của GV cũ thả luôn) và ở lượt quét khi đọc.
 */
export function banGiaoCaseCho(caseIds?: readonly number[], luc = nowIso(), /** người thao tác khi thả NGAY lúc giữ (`giuVaTha`); quét / đường ghi → máy (null) */ boi: number | null = null,
  o: { ngay?: boolean; /** đổi GV của lớp: tin nhận lớp đã ghi số Case (`baoNhanLop`) */ khongTin?: boolean } = {}): number {
  const conn = db();
  /* N219 A2 (đảo rà #2683 (1)): GV cũ nghỉ / mất vai vẫn GIỮ tới hết kỳ cuối — Head làm thay (`giuMatVai`), hoặc Head "Bàn giao ngay" (K2). */
  const cho = conn.prepare(`SELECT t.*, (SELECT c.is_fast_track FROM classes c WHERE c.id = t.lop) AS ft_lop, COALESCE((SELECT c.branch_id FROM classes c WHERE c.id = t.lop), t.cn) AS cn_em,
      ${GIU_CON_LAM_SQL('t.nguoi_cu', 'COALESCE((SELECT c_l.branch_id FROM classes c_l WHERE c_l.id = t.lop), t.cn)')} AS cu_con_lam
    FROM (SELECT h.id AS hid, h.loai, h.han_cu, h.viec_id AS case_id, h.nguoi_cu, h.ngay, h.mac_dinh, h.luc, sc.owner_user_id,
        CASE WHEN EXISTS (SELECT 1 FROM users u JOIN user_roles ur ON ur.user_id = u.id WHERE u.id = h.nguoi_moi AND u.status = 'active' AND u.deleted_at IS NULL
                            AND ur.status = 'active') THEN h.nguoi_moi END AS nguoi_chon, sc.status, sc.category, sc.topic, sc.goc_programme_code,
        sc.sos_level, sc.urgency, COALESCE(cl.is_fast_track, 1) AS ft,
        COALESCE(sc.student_id, a.student_id) AS sid, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id, s.full_name, s.branch_id AS cn,
        (SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      LEFT JOIN classes cl ON cl.id = a.class_id LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
     WHERE h.loai IN ${LOAI_GIU_SQL}${caseIds ? ' AND h.viec_id IN (SELECT value FROM json_each(?))' : ''}) t`).all(...(caseIds ? [JSON.stringify(caseIds)] : [])) as any[];
  if (!cho.length) return 0;
  const homNay = demoToday();
  const dangGiu = (r: any) => r.status !== 'done' && r.owner_user_id === r.nguoi_cu;
  const toiMoc = (r: any) => String(r.ngay).slice(0, 10) <= homNay;
  /* N273 c10 (chủ SP 18/12): chờ khép vì lên FT — tới mốc là máy khép, không chờ GV cũ xong kỳ cuối / Xác nhận (dòng giữ cũ từ N140 cũng khép ở lượt quét). */
  const khepFt = (r: any) => r.loai === 'cho_khep' && r.han_cu === 'moved_to_ft';
  const thang = (r: any) => r.loai === 'cho_chuyen' && r.mac_dinh > 0;   // 43b
  const xong = kyCuoiXong(o.ngay ? [] : cho.filter((r) => dangGiu(r) && toiMoc(r) && !khepFt(r) && !thang(r)).map((r) => ({ caseId: r.case_id as number, moc: r.ngay as string })));
  let n = 0;
  const bo: number[] = [];
  const khoa = new Map<string, number>();   // khoá chống trùng dựng lại → Case (một khoá một Case)
  const nhan: [number, number, string, string | null][] = [];
  const sang = new Map<string, CaseSang[]>();   // 43b: ngày đổi người → Case sang thẳng
  const bao: unknown[][] = [];   // chuông "Nhận Case" — một câu chèn cả lô
  let chuLo: ReturnType<typeof chuTheoLopLo> | undefined;   // đọc lười: chỉ khi có Case thả mà không người chọn tay — một câu cho cả lô
  const chuLop = (...a: Parameters<ReturnType<typeof chuTheoLopLo>>) => (chuLo ??= chuTheoLopLo(cho.filter((r) => dangGiu(r) && r.nguoi_chon == null).map((r) => r.lop)))(...a);
  /* PTA rà #2907 (1): GV cũ mất vai mà không ai làm thay được (`headCua` của chi nhánh em null — không Head chi nhánh, không Head chung, không QT) → thả ngay
     như trước, Case không kẹt. 0 câu thêm: còn vai xét trong câu trên (`cu_con_lam`, cùng điều kiện `giuMatVai`), `headCua` chỉ khi GV cũ mất vai. */
  const khongAiThay = (r: any) => !r.cu_con_lam && headCua(r.cn_em ?? null) == null;
  for (const r of cho) {
    /* PR-08 (B3-01): người nhận chọn = chính chủ (đổi A → B rồi B → A) — không còn gì để bàn giao, bỏ dòng giữ ngay (không chờ kỳ cuối), dựng lại khoá. */
    if (!dangGiu(r) || (r.loai === 'cho_chuyen' && r.nguoi_chon === r.owner_user_id)) { bo.push(r.hid); if (r.status !== 'done' && r.loai === 'cho_chuyen' && r.han_cu && !khoa.has(r.han_cu)) khoa.set(r.han_cu, r.case_id); continue; }
    /* chưa tới mốc / chưa xong kỳ cuối (GV cũ hoặc Head làm thay) — còn giữ (K2 Head "Bàn giao ngay" — `o.ngay` — không chờ) */
    if (!o.ngay && (!toiMoc(r) || (!thang(r) && !xong.has(r.case_id) && !khongAiThay(r) && !khepFt(r)))) continue;
    let k: string | null = r.loai === 'cho_chuyen' ? r.han_cu : null;
    if (r.loai === 'cho_khep') {
      if (!dongKhep) continue;   // systemClose chưa nạp (tiến trình lẻ) — giữ dòng, lần thả sau khép
      if (r.sid != null && dongKhep({ actorUserId: boi, studentId: r.sid, reason: r.han_cu as LyDoKhep, on: homNay, caseIds: [r.case_id] }).closedCaseIds.includes(r.case_id)) {
        bo.push(r.hid); n += 1; continue;
      }
      /* Rà #2683: máy không khép được (không HV / Case không thuộc chương trình cũ) → Case đi theo em như bàn giao thường; khoá chống trùng dựng theo Case. */
      k = caseDedupKey({ category: r.category, studentId: r.sid, cycleId: r.cycle_id });
    }
    const moi = r.nguoi_chon ?? chuLop(r.lop ?? null, r.category ?? null, r.mac_dinh === 2);   // PTA rà #2475: người nhận chọn tay (còn làm) trước
    if (moi === null && r.loai === 'cho_chuyen' && r.lop != null && !khongAiThay(r)) continue;   // 32f: lớp chưa có GV → còn giữ (GV cũ mất vai mà không ai làm thay thì thả như dưới)
    if (moi === null || moi === r.owner_user_id) { bo.push(r.hid); if (k && !khoa.has(k)) khoa.set(k, r.case_id); continue; }
    if (thang(r)) {
      const n0 = r.luc === luc ? String(r.ngay).slice(0, 10) : homNay;
      (sang.get(n0) ?? sang.set(n0, []).get(n0)!).push({ caseId: r.case_id, cu: r.owner_user_id, moi });
      bo.push(r.hid); if (k && !khoa.has(k)) khoa.set(k, r.case_id);
      n += 1; continue;
    }
    nhan.push([r.hid, moi, hanChuNhat(homNay, 4), k]);   // N581 câu 12: Chủ nhật, tối thiểu 4 ngày, mọi mức; lời mời đang mở giữ hạn đã ghi
    const tin = tinNhanCase(r.case_id, moi, r);
    bao.push([moi, tin.kind, tin.title, 'sos_case', r.case_id, tin.dedupKey, luc, ...cotLoai(tin)]);
    n += 1;
  }
  if (sang.size) chotTruoc?.({ caseIds: [...sang.values()].flat().map((x) => x.caseId) });   // N142: người lúc xong, trước khi đổi chủ
  if (bo.length) conn.prepare(`DELETE FROM viec_han_lan WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(bo));
  const hvSang: HvNhanCase[] = [], dong = new Map(cho.map((r) => [r.case_id as number, r]));
  for (const [n0, ds] of sang) {
    const xong = new Set(giaoCaseLo(ds, boi, luc, n0));
    for (const x of ds) { const r = dong.get(x.caseId); if (xong.has(x.caseId) && r.lop != null && r.sid != null) hvSang.push({ lop: r.lop, gv: x.moi, ngay: n0 < homNay ? n0 : homNay, sid: r.sid }); }
  }
  if (!o.khongTin) baoNhanCaseLop(hvSang, boi);
  dungLaiKhoaLo([...khoa]);
  if (nhan.length) {
    conn.prepare(`UPDATE viec_han_lan SET loai = 'cho_nhan', nguoi_moi = json_extract(j.value, '$[1]'), han_moi = json_extract(j.value, '$[2]'), han_cu = json_extract(j.value, '$[3]'),
        boi = ?1, luc = ?2 FROM json_each(?3) j WHERE viec_han_lan.id = json_extract(j.value, '$[0]')`).run(boi, luc, JSON.stringify(nhan));
  }
  /* như `notify` (platform/audit.ts) — theo lô */
  chenNhieuDong(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at, ${COT_LOAI})`, bao,
    ` ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, ${DAT_LOAI}`);
  return n;
}

/** Dựng lại khoá chống trùng cũ (`[khoá, Case]`, khoá không trùng nhau) — Case còn mở, khoá đang trống và chưa Case nào giữ khoá đó (có rồi → để trống: hai Case cùng kỹ năng,
 *  người phụ trách tự Dừng một cái). Một câu cả lô. */
export function dungLaiKhoaLo(ds: readonly [string, number][]): void {
  if (!ds.length) return;
  db().prepare(`UPDATE sos_cases SET dedup_key = (SELECT json_extract(j.value, '$[0]') FROM json_each(?1) j WHERE json_extract(j.value, '$[1]') = sos_cases.id)
    WHERE id IN (SELECT json_extract(value, '$[1]') FROM json_each(?1)) AND status != 'done' AND dedup_key IS NULL
      AND NOT EXISTS (SELECT 1 FROM sos_cases x, json_each(?1) j WHERE json_extract(j.value, '$[1]') = sos_cases.id AND x.dedup_key = json_extract(j.value, '$[0]'))`)
    .run(JSON.stringify(ds));
}

/** Dựng lại khoá chống trùng cũ (`han_cu` của dòng giữ) nếu Case còn mở và chưa Case nào giữ khoá đó (có rồi → để trống: hai Case cùng kỹ năng, người phụ trách tự Dừng một cái). */
export function dungLaiKhoa(caseId: number, khoa: string | null | undefined): void {
  if (khoa) dungLaiKhoaLo([[khoa, caseId]]);
}

/**
 * PR-A2: người nhận chọn TIẾP TỤC — chủ Case cũ → `moi`, PA đang chạy chủ cũ thực hiện đi theo (trừ Bổ trợ / Bổ trợ miễn phí — Người dạy giữ, GV-CU-BO-TRO;
 * `PA_KHONG_THEO_CHU`) + lịch sử `pa_performer`; hạn việc còn mở tính lại từ hôm nay (`datLaiHanKhiChuyenLop`, cả kỳ đã quá hạn trong khoảng chờ) + mốc sổ nghĩa vụ.
 * Trả false khi chủ đã đổi tay (không ghi gì).
 */
/** PA không đi theo chủ Case khi nhận (`giaoChuCase`): Bổ trợ / Bổ trợ miễn phí — Người dạy giữ (GV-CU-BO-TRO). Tự học thường không người; có người (= chủ cũ) thì đi theo chủ. */
export const PA_KHONG_THEO_CHU: ReadonlySet<string> = new Set(['bo_tro', 'bo_tro_mien_phi']);
export type CaseSang = { caseId: number; cu: number; moi: number };
/** Đổi chủ cả lô: Case, PA đi theo (trừ `PA_KHONG_THEO_CHU`), lịch sử, hạn tính lại từ hôm nay, mốc `ngayDoi`. Chủ vừa đổi tay thì bỏ qua. Trả id Case đổi được. Số câu không theo số Case. */
export function giaoCaseLo(ds: readonly CaseSang[], boi: number | null, luc: string, /** ngày đổi người ở sổ nghĩa vụ */ ngayDoi?: string, viSao = 'theo Case'): number[] {
  if (!ds.length) return [];
  const conn = db(), homNay = demoToday(), j = JSON.stringify(ds.map((x) => [x.caseId, x.cu, x.moi]));
  const o = (i: number) => `json_extract(j.value, '$[${i}]')`;
  const xong = new Set((conn.prepare(`UPDATE sos_cases SET owner_user_id = ${o(2)}, updated_at = ?1 FROM json_each(?2) j
      WHERE sos_cases.id = ${o(0)} AND sos_cases.owner_user_id = ${o(1)} RETURNING id`).all(luc, j) as any[]).map((r) => r.id as number));
  const doi = ds.filter((x) => xong.has(x.caseId));
  if (!doi.length) return [];
  const pas = conn.prepare(`UPDATE case_interventions SET performer_user_id = ${o(2)}, performer_name = NULL, updated_at = ?1 FROM json_each(?2) j
      WHERE case_interventions.case_id = ${o(0)} AND case_interventions.performer_user_id = ${o(1)} AND case_interventions.status IN ('planned', 'started')
        AND case_interventions.kind NOT IN (SELECT value FROM json_each(?3)) RETURNING id, case_id`)
    .all(luc, JSON.stringify(doi.map((x) => [x.caseId, x.cu, x.moi])), JSON.stringify([...PA_KHONG_THEO_CHU])) as { id: number; case_id: number }[];
  const cua = new Map(doi.map((x) => [x.caseId, x]));
  chenNhieuDong('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)',
    doi.map((x) => [x.caseId, 'owner_user_id', String(x.cu), String(x.moi), boi, luc]));
  /* Tên người lấy ngay trong câu ghi: bớt một lượt mạng. */
  if (pas.length) conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
      SELECT ${o(0)}, 'pa_performer', COALESCE(c.full_name, '–'), COALESCE(c.full_name, '–') || ' → ' || COALESCE(m.full_name, '–') || ${o(3)}, ?1, ?2
        FROM json_each(?3) j LEFT JOIN users c ON c.id = ${o(1)} LEFT JOIN users m ON m.id = ${o(2)} ORDER BY j.key`)
    .run(boi, luc, JSON.stringify(pas.map((pa) => { const x = cua.get(pa.case_id)!; return [x.caseId, x.cu, x.moi, ` (${viSao} · PA ${pa.id})`]; })));
  docTruocGhi([() => hanTruocKhiRoi(conn, doi, homNay), () => hanTheoLuat(conn, doi.map((x) => x.caseId), homNay)]);   // một lượt mạng
  const ve = hanTruocKhiRoi(conn, doi, homNay);   // trước khi ghi nhật ký của lần này
  datLaiHanKhiChuyenLop(doi.map((x) => ({ caseId: x.caseId, nguoiCu: x.cu })), homNay, boi, luc, true, ngayDoi && ngayDoi < homNay ? ngayDoi : homNay, ve);
  return doi.map((x) => x.caseId);
}
export function giaoChuCase(caseId: number, cu: number, moi: number, boi: number | null, luc = nowIso(), /** mốc giữ (`ngay` của dòng chờ nhận) */ moc?: string): boolean {
  /* A3 (spec A mục 3): mốc đổi người = ngày SAU hạn kỳ cuối của GV cũ (không quá hôm nay) — kỳ khoảng chờ không là "Chưa làm" của GV cũ, kỳ GV cũ bỏ dở vẫn là của họ. */
  const cuoi = moc ? hanKyCuoi([{ caseId, moc }]).get(caseId) : null;
  return giaoCaseLo([{ caseId, cu, moi }], boi, luc, moc && (cuoi ? addDaysIso(cuoi, 1) : moc.slice(0, 10)), 'nhận Case sau kỳ cuối').length === 1;
}

/** N140: giữ các Case rồi thả NGAY Case không còn gì của GV cũ (kỳ cuối đã xong / không có — K1): như bàn giao cũ, không để Case treo vô cớ. Trả số Case thả ngay. */
export function giuVaTha(ds: Parameters<typeof henChuyenCase>[0], boi: number | null, luc = nowIso(), o: { khongTin?: boolean } = {}): number {
  if (!ds.length) return 0;
  henChuyenCase(ds, boi, luc);
  return banGiaoCaseCho(ds.map((x) => x.caseId), luc, boi, o);
}

/**
 * PR-A2 (chủ SP 07/12: "GV cũ mất vai xong được hồi phục lại thì việc sẽ về đúng GV đó"): người được CẤP LẠI vai / khôi phục tài khoản → Case đang giữ / chờ nhận
 * mà người đó là chủ và lại là chủ theo lớp em đang học (`chuTheoLop` — cùng lớp / chi nhánh, phân công còn) → bỏ dòng giữ, Case + PA + việc về lại họ (Head thôi làm thay;
 * kết quả Head đã ghi giữ người ghi). Case giữ vì chuyển lớp (chủ theo lớp là GV khác) không đụng. Nhật ký mỗi Case. Không bước thêm. Trả số Case.
 */
export function veLaiNguoiCu(userId: number, boi: number | null, luc = nowIso(), o: { /** rà #2689 (2): chỉ Case của HV thuộc các chi nhánh vừa cấp lại vai */ chiNhanhIds?: readonly number[] } = {}): number {
  const conn = db();
  const cn = o.chiNhanhIds ? new Set(o.chiNhanhIds) : null;
  if (cn && !cn.size) return 0;
  const ds = (conn.prepare(`SELECT t.*, COALESCE((SELECT c.branch_id FROM classes c WHERE c.id = t.lop), t.cn_hv) AS cn FROM (SELECT h.id, h.loai, h.viec_id, h.han_cu, sc.category,
        s.branch_id AS cn_hv,
        (SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
     WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.nguoi_cu = ?1 AND sc.owner_user_id = ?1 AND sc.status != 'done') t`).all(userId) as any[])
    .filter((r) => !cn || cn.has(r.cn));
  if (!ds.length) return 0;
  const chuLop = chuTheoLopLo(ds.map((r) => r.lop));
  const ve = ds.filter((r) => chuLop(r.lop ?? null, r.category ?? null) === userId);
  if (!ve.length) return 0;
  /* rà #2689 (5)(7): theo lô — bỏ dòng giữ / chờ nhận, chuông "Nhận Case" của các Case đó, dựng lại khoá, nhật ký */
  conn.prepare('DELETE FROM viec_han_lan WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(ve.map((r) => r.id)));
  const caseIds = JSON.stringify(ve.map((r) => r.viec_id));
  conn.prepare(`DELETE FROM notifications WHERE entity_type = 'sos_case' AND entity_id IN (SELECT value FROM json_each(?)) AND dedup_key LIKE 'case_nhan:' || entity_id || ':%'`).run(caseIds);
  dungLaiKhoaLo(ve.filter((r) => r.han_cu).map((r) => [r.han_cu as string, r.viec_id as number]));
  writeAuditLo(ve.map((r) => ({ actorUserId: boi, action: 'case.ve_lai_nguoi_cu', entityType: 'sos_case', entityId: r.viec_id, before: { loai: r.loai }, after: { owner: userId, _nguon: 'cấp lại vai' } })));
  return ve.length;
}

/**
 * Cùng luật `suggestCaseOwner` (cases/owner.ts — không nhập để tránh vòng nạp module): GV đúng kỹ năng của hạng mục, không có → GVCN; người có vai còn hiệu lực ở chi nhánh lớp.
 * Một câu cho mọi lớp của lô (0 câu khi không lớp nào) → hàm chọn theo (lớp, hạng mục).
 */
export function chuTheoLopLo(lops: readonly (number | null)[], /** Đợt 79c: người sắp nghỉ, không tính */ tru: number | null = null): (classId: number | null, category: string | null, /** 43b: chỉ GV đúng môn, không về GVCN */ chiMon?: boolean) => number | null {
  const ids = [...new Set(lops.filter((x): x is number => x != null))];
  const theoLop = new Map<number, { user_id: number; skill: string | null; is_core: number }[]>();
  if (ids.length) {
    for (const r of db().prepare(`SELECT ta.class_id, ta.user_id, ta.skill, ta.is_core FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
       WHERE ta.class_id IN (SELECT value FROM json_each(?1)) AND ta.user_id IS NOT ?3 AND ta.status = 'active' AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2)   -- hiệu lực hôm nay (như phanCongDangHieuLuc)
         AND EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = ta.user_id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id = c.branch_id))
       ORDER BY ta.id`).all(JSON.stringify(ids), demoToday(), tru) as any[]) (theoLop.get(r.class_id) ?? theoLop.set(r.class_id, []).get(r.class_id)!).push(r);
  }
  return (classId, category, chiMon) => {
    const ds = classId == null ? [] : theoLop.get(classId) ?? [];
    const skill = kyNangHangMuc(category);
    const chung = skill === 'writing1' || skill === 'writing2' ? ds.find((r) => r.skill === 'writing') : undefined;   // N208: lớp không tách ô (như `oCuaHangMuc`)
    return ((skill ? ds.find((r) => r.skill === skill) : undefined) ?? chung ?? (chiMon ? undefined : ds.find((r) => r.is_core === 1)))?.user_id ?? null;
  };
}

/** Case đang chờ bàn giao về lại "giữ ở GV cũ" (mốc, khoá chống trùng không đổi), gỡ chuông chưa đọc; lượt quét sau mời người theo lớp HV đang học. */
export function boNguoiNhan(ids: readonly number[], g?: GhiDao): void {
  if (!ids.length) return;
  const j = JSON.stringify(ids), dk = `loai IN ('cho_chuyen', 'cho_nhan') AND viec_id IN (SELECT value FROM json_each(?))`;
  g?.sua('viec_han_lan', dk, j);
  db().prepare(`UPDATE viec_han_lan SET loai = 'cho_chuyen', nguoi_moi = NULL, han_moi = ngay WHERE ${dk}`).run(j);
  g?.xoa('notifications', `read_at IS NULL AND ${CHUONG_NHAN_CU_SQL}`, j);
  goChuongNhanCu(ids);
}
/** Đợt 34: Case từ Thùng rác về cùng HV mà người nhận đã hết vai ở chi nhánh của HV (lớp đang học, không có thì hồ sơ) → về giữ ở GV cũ, mời lại theo lớp. */
export function boNguoiNhanMatVai(caseIds: readonly number[]): void {
  if (!caseIds.length) return;
  /* Điều kiện nằm trong câu ghi: đọc trước rồi mới ghi thì "Quay lại học" thêm một lượt mạng, quá trần GB-16. */
  db().prepare(`UPDATE viec_han_lan SET loai = 'cho_chuyen', nguoi_moi = NULL, han_moi = ngay WHERE id IN (SELECT h.id FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
     WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.nguoi_moi IS NOT NULL AND h.viec_id IN (SELECT value FROM json_each(?))
       AND NOT ${GIU_CON_LAM_SQL('h.nguoi_moi', `COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1), s.branch_id)`)})`)
    .run(JSON.stringify(caseIds));
  goChuongNhanCu(caseIds);
}
/** Đợt 32f (N465): gỡ GV / Hoàn tác xếp GV / bỏ môn (Đợt 34) mà lớp không còn ai nhận → Case đang chờ người đó về lại giữ ở GV cũ. */
export const traVeGiu = (cap: readonly { classId: number; userId: number }[], g?: GhiDao): void => boNguoiNhan(caseMatNguoiNhan(cap), g);

/** Đợt 32f (N465): Case đang chờ bàn giao cho người vừa thôi dạy lớp HV đang học (`cap`) mà lớp không còn ai nhận. */
function caseMatNguoiNhan(cap: readonly { classId: number; userId: number }[]): number[] {
  if (!cap.length) return [];
  const mat = new Set(cap.map((x) => `${x.classId}|${x.userId}`));
  const ds = (db().prepare(`SELECT h.viec_id, h.nguoi_moi, sc.category,
        (SELECT e.class_id FROM enrollments e WHERE e.student_id = COALESCE(sc.student_id, a.student_id) AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop
      FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
     WHERE h.loai IN ('cho_chuyen', 'cho_nhan') AND h.nguoi_moi IN (SELECT value FROM json_each(?)) AND sc.status != 'done'`).all(JSON.stringify([...new Set(cap.map((x) => x.userId))])) as any[])
    .filter((r) => mat.has(`${r.lop}|${r.nguoi_moi}`));
  if (!ds.length) return [];
  const chuLop = chuTheoLopLo(ds.map((r) => r.lop));
  return ds.filter((r) => chuLop(r.lop, r.category ?? null) === null).map((r) => r.viec_id as number);
}
