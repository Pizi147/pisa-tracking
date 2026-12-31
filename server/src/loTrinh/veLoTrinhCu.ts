/**
 * VỀ LỘ TRÌNH CŨ (N558, chủ SP 30/12) — hoàn tác quyết định "Lộ trình mới" ĐÃ CHẠY, không hạn thời gian, cho người chọn được Bước tiếp. Xong thì Bước tiếp về "Chờ chọn".
 *  · Lộ trình mới còn trắng → gỡ hẳn: đảo đúng bản chụp của lần chuyển (`LOAI_DOI_LOP`), giữ lớp thì theo đường Hoàn tác sẵn có; đảo không được (bản chụp đã dọn,
 *    có dòng đã đổi) thì đi đường chung.
 *  · Đã có điểm, Case, vi phạm → không xoá gì: lộ trình mới đóng ("Đã về lộ trình cũ"), lộ trình cũ mở lại cùng đúng Case, PA, Phối hợp, MT đóng ở lần chuyển.
 * `seq` lớn nhất là "lộ trình hiện tại" ở mọi nơi đọc → lộ trình vừa đóng nhận `seq` nhỏ hơn mọi lộ trình; thứ tự mở đọc theo `id`.
 * Cả lần về chụp vào `ghi_dao` để Hoàn tác được.
 */
import { DS_JSON, chayHenNgay, db, ghiGop, tx } from '../db.ts';
import { CASE_CATEGORY_LABEL, SYSTEM_CLOSE_REASON_LABEL, CO_DIEM_SQL, caseDedupKey, categoryOf, duongHoSoHocVien } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { HttpError, badRequest, conflict, forbidden, loi, notFound, nowIso } from '../util.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { can, type Principal } from '../permissions.ts';
import { ghiHanhTrinh, ghiNhatKy, notifyLo } from '../platform/audit.ts';
import { chupKhac, daoDuoc, daoLai, luuGhiDao, timGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { mondayOf } from '../platform/week.ts';
import { LOAI_DOI_LOP, dongDaoLoTrinhMoi, theoViec } from '../classes/hoanTacChuyenNgay.ts';
import { dungChuyenLop } from '../classes/dungTuyen.ts';
import { dongBoKhungChuyenLop, goTinGom } from '../classes/lienPhongBan.ts';
import { boLenhCho, demLaiSapNhan } from '../classes/lenhChuyen.ts';
import { DOI } from '../classes/tinLuotChuyen.ts';
import { dongBoGvcnMoi } from '../classes/viecGvcnMoi.ts';
import { lopHienTaiCua } from '../classes/luatLoTrinh.ts';
import { goLoTrinhTrang, vuongGoLoTrinh } from '../students/students.ts';
import { ganChuCaseThieu } from '../cases/owner.ts';
import { closeCasesBySystem, dongPhoiHopLoTrinh, moLaiCaseHeThongDong, moLaiPhoiHopLoTrinh, type ChupCaseDong } from '../cases/systemClose.ts';
import { moLaiMtLoTrinh } from '../fasttrack/mt0.ts';
import { O_CHO_TU_SQL, capNhatConOCho } from '../fasttrack/conOCho.ts';
import { nhanLoTrinhCua } from '../fasttrack/loTrinhDong.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { VE_LO_TRINH_CU } from '../yThuc/access.ts';
import { chotHanXuLy } from '../yThuc/trangThai.ts';
import { rutBaoPhRoiLop } from '../yThuc/phoiHop.ts';
import { goKhepGiuaChung, goTinTuXongSos } from '../yThuc/sosCha.ts';
import { docViec, hanKhiBoXong, sauDoiChiNhanhEm } from '../worklist/giaoViec.ts';
import { XEP_LICH_SQL } from '../worklist/nguoiNhan.ts';
import { TIN_TU, dungTuyenLe, khoaHenBuocTiep } from '../worklist/tuyenLe.ts';
import { ghiBanChup } from './banChup.ts';
import { lopCuoiCuaLoTrinh } from './thiThat.ts';
import { CHI_QL, chanLopNgoai, chonDuoc, docLoTrinh, hoanTac, nguoiLam, trangThaiBuocTiep, type GhiBuocTiep, type TrangThaiBuocTiep } from './buocTiep.ts';

const LOAI = 'buoc_tiep.ve_lo_trinh_cu', CHU = VE_LO_TRINH_CU, LY_DO = 'ket_thuc_lo_trinh';
const J = (x: unknown) => JSON.stringify(x);
type Moi = { id: number; status: string; buoc_tiep: string | null; started_at: string; sau: number };

/** Lộ trình đang học và số lộ trình mở sau `c` (1 = đúng lộ trình quyết định này mở). */
const docMoi = (c: any): Moi => db().prepare(`SELECT id, status, buoc_tiep, started_at, (SELECT COUNT(*) FROM learning_cycles y WHERE y.student_id = ?1 AND y.seq > ?2) AS sau
    FROM learning_cycles WHERE student_id = ?1 ORDER BY seq DESC, id DESC LIMIT 1`).get(c.student_id, c.seq) as Moi;
/** Vì sao chưa về được (null = được). Không phải Lộ trình mới đã chạy → 0 câu. */
function vuong(c: any): string | null {
  if (c.buoc_tiep !== 'lo_trinh_moi' || c.buoc_tiep_hen || c.seq === c.seq_cuoi) return 'Chỉ về được khi Lộ trình mới đã bắt đầu.';
  if (c.em_status !== 'active' || c.em_archived || c.ghi_danh !== 'active') return 'HV đang nghỉ: hoàn tác lần nghỉ trước, rồi về lộ trình cũ.';
  const m = docMoi(c);
  if (m.sau !== 1 || m.status !== 'active') return 'HV đã sang lộ trình khác nữa: về lộ trình liền trước đã.';
  return m.buoc_tiep ? 'Lộ trình mới đã chọn bước tiếp: bỏ bước tiếp đó trước.' : null;
}
export const coTheVe = (c: any): boolean => vuong(c) === null;
/** Mã Hoàn tác của lần về gần nhất còn đảo được. */
export function maDaoVe(cycleId: number): string | null {
  const g = timGhiDao(db(), LOAI, 'learning_cycles', cycleId);
  return daoDuoc(g) ? String(g!.id) : null;
}

type LopVe = { id: number; code: string; branch_id: number | null; status: string; is_fast_track: number };
const docLop = (id: number | null) => (id ? db().prepare('SELECT id, code, branch_id, status, is_fast_track FROM classes WHERE id = ?').get(id) as LopVe | undefined : undefined) ?? null;

function moDau(p: Principal, cycleId: number) {
  const c = docLoTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c)) throw forbidden(CHI_QL);
  const v = vuong(c);
  if (v) throw conflict(v);
  const g = JSON.parse(c.buoc_tiep_json ?? '{}') as GhiBuocTiep, moi = docMoi(c), lopCu = docLop(c.bc_class_id ?? lopCuoiCuaLoTrinh(c.id));
  /* Bài trên lớp, Báo cáo PH ở lớp mới cũng là dữ liệu của lộ trình mới: giữ lộ trình đó, hộp không nói "chưa có dữ liệu". */
  const chonLop = lopCu?.status !== 'active', giu = vuongGoLoTrinh(moi.id) !== null || (c.lop_id !== lopCu?.id && coDuLieuLop(c.student_id, c.lop_id));
  return { c, g, moi, lopCu, chonLop, giu, /** Còn trắng và lớp cũ còn chạy → gỡ được đúng như trước. */ gon: !giu && !chonLop };
}

/** GET /cycles/:id/ve-lo-trinh-cu — hộp hỏi: về lộ trình, lớp nào · lộ trình mới gỡ hẳn hay giữ · lớp cũ đã kết thúc thì phải chọn lớp · HV về trạng thái nào (chọn lúc HV đang nghỉ). */
export function xemVeLoTrinhCu(p: Principal, cycleId: number) {
  const { c, g, moi, lopCu, chonLop, giu, gon } = moDau(p, cycleId);
  return { loTrinh: nhanLoTrinhCua(c.id), loTrinhMoi: nhanLoTrinhCua(moi.id), lop: lopCu && { id: lopCu.id, code: lopCu.code }, lopNay: { id: c.lop_id as number, code: c.lop_code as string }, chonLop, giu,
    ve: !gon || g.lenhId ? null : g.tuTamDung ? 'tam_dung' as const : g.tuLuuTru && !g.ketThucHoc ? 'luu_tru' as const : null };
}

/** Lớp HV về: lớp cũ; đã kết thúc thì lớp Fast Track người bấm chọn (cùng quyền lúc chọn Lộ trình mới sang lớp khác). */
function lopVe(p: Principal, q: Principal, m: ReturnType<typeof moDau>, lopId: unknown): LopVe {
  if (!m.chonLop) return m.lopCu!;
  const ten = m.lopCu?.code ?? '';
  if (!lopId) throw loi(400, 'Lớp {x} đã kết thúc: chọn lớp cho HV.', { x: ten });
  const id = Number(lopId), l = Number.isInteger(id) && id > 0 ? docLop(id) : null;
  if (!l) throw badRequest('Lớp không hợp lệ.');
  chanLopNgoai(p, m.c, id);
  if (q !== p && !can(q, PERMISSIONS.CLASS_EDIT, { classId: id })) throw forbidden('Lớp chuyển đến nằm ngoài chi nhánh của bạn.');
  if (l.status !== 'active' || !l.is_fast_track) throw badRequest('Chọn lớp Fast Track đang học.');
  return l;
}

/** Quyết định chạy trước N558 không có danh sách: Case, tín hiệu, Phối hợp của lộ trình đóng vì "Kết thúc lộ trình" đúng ngày chuyển. Trạng thái cũ theo lịch sử Case. */
function doDaDong(c: any, moi: Moi): Required<Pick<GhiBuocTiep, 'dongCaseLt' | 'dongPhoiHop'>> {
  const conn = db(), ngay = J([String(c.ended_at ?? '').slice(0, 10), moi.started_at.slice(0, 10)]);
  const cua = 'COALESCE(sc.cycle_id, (SELECT a.cycle_id FROM assessment_attempts a WHERE a.id = sc.attempt_id)) = ?';
  const ds = conn.prepare(`SELECT sc.*, (SELECT h.old_value FROM sos_case_history h WHERE h.case_id = sc.id AND h.field = 'status' AND h.new_value = 'done' ORDER BY h.id DESC LIMIT 1) AS cu
      FROM sos_cases sc WHERE sc.student_id = ? AND ${cua} AND sc.status = 'done' AND sc.system_close_reason = '${LY_DO}' AND substr(sc.closed_at, 1, 10) IN (${DS_JSON})`).all(c.student_id, c.id, ngay) as any[];
  const pa = conn.prepare(`SELECT id, case_id, confirmed_at FROM case_interventions WHERE status = 'cancelled' AND closed_reason = '${LY_DO}' AND case_id IN (${DS_JSON})`).all(J(ds.map((x) => x.id))) as any[];
  const nhan = SYSTEM_CLOSE_REASON_LABEL[LY_DO];
  const chup = ds.map((x): ChupCaseDong => ({
    id: x.id, status: x.cu && x.cu !== 'done' ? x.cu : 'open', closed_at: null, closed_by: null, outcome_note: null,
    disposition: x.disposition_note === nhan && x.disposition === 'other' ? null : x.disposition ?? null, disposition_note: x.disposition_note === nhan ? null : x.disposition_note ?? null,
    dedup_key: caseDedupKey({ category: x.category ?? categoryOf(x.topic), studentId: c.student_id, cycleId: c.id, parallel: !!x.parallel }),
    pa: pa.filter((y) => y.case_id === x.id).map((y) => ({ id: y.id, status: y.confirmed_at ? 'started' : 'planned' })),
  }));
  return {
    dongCaseLt: { chup, tinHieu: (conn.prepare(`SELECT id FROM case_signals WHERE student_id = ? AND cycle_id = ? AND status = 'withdrawn' AND withdrawn_reason = ?`).all(c.student_id, c.id, nhan) as any[]).map((r) => r.id) },
    dongPhoiHop: (conn.prepare(`SELECT x.id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id WHERE a.cycle_id = ? AND x.status = 'removed'
        AND x.remove_reason_code = 'system_ket_thuc_lo_trinh' AND substr(x.removed_at, 1, 10) IN (${DS_JSON})`).all(c.id, ngay) as any[]).map((r) => r.id),
  };
}

/** Dữ liệu GV ghi theo HV + lớp, không theo lộ trình: có ở lớp mới thì phải giữ ghi danh lớp đó. */
const BANG_THEO_LOP = ['bai_tren_lop', 'bao_cao_ph', 'gop_y_tuan', 'danh_gia_dau_ra', 'tinh_hinh_hoc_tap'];
const coDuLieuLop = (sid: number, lop: number): boolean => !!db().prepare(BANG_THEO_LOP.map((b) => `SELECT 1 AS co FROM ${b} WHERE student_id = ?1 AND class_id = ?2`).join(' UNION ALL ') + ' LIMIT 1').get(sid, lop);
/** Đảo đúng bản chụp của lần chuyển đã mở lộ trình `moi`. false = không có, hoặc có dòng đã đổi, đã thêm (không ghi gì). */
function daoBanChup(p: Principal, cycleId: number, moi: number): boolean {
  const g = timGhiDao(db(), LOAI_DOI_LOP, 'learning_cycles', cycleId);
  const cuaMoi = (JSON.parse(g?.du_lieu ?? '[]') as { k: string; bang: string; truoc: { __r: number }[] }[]).some((m) => m.k === 'tao' && m.bang === 'learning_cycles' && m.truoc.some((d) => d.__r === moi));
  if (!cuaMoi) return false;
  const luot = J((db().prepare('SELECT id FROM assessment_attempts WHERE cycle_id = ?').all(moi) as { id: number }[]).map((r) => r.id));
  return thuLai(() => {
    daoLai(db(), g!, p.userId);
    /* Dòng thêm sau lần chuyển (MT xếp tay, Hành trình) không có trong bản chụp: khoá ngoại hoãn tới COMMIT nên phải tự kiểm ở đây. */
    if (db().prepare(`SELECT 1 AS co FROM assessment_attempts WHERE cycle_id = ?1 UNION ALL SELECT 1 FROM journey_events WHERE cycle_id = ?1 UNION ALL SELECT 1 FROM attempt_skills WHERE attempt_id IN (SELECT value FROM json_each(?2))
        UNION ALL SELECT 1 FROM attempt_schedule_history WHERE attempt_id IN (SELECT value FROM json_each(?2)) LIMIT 1`).get(moi, luot)) throw conflict('Lộ trình mới đã có thêm dữ liệu.');
  });
}
/** Chạy trong savepoint; vướng (409) → cuộn lại phần đó, trả false. */
function thuLai(fn: () => void): boolean {
  try { tx(fn); return true; } catch (e) {
    if (e instanceof HttpError && e.status === 409) return false;
    throw e;
  }
}

/** Đường chung: đóng (hoặc gỡ, khi trắng) lộ trình mới, mở lại lộ trình cũ ở lớp `lop`. */
function moLai(p: Principal, m: ReturnType<typeof moDau>, lop: LopVe, dong: Pick<GhiBuocTiep, 'dongCaseLt' | 'dongPhoiHop'>, homNay: string): void {
  const conn = db(), { c, moi } = m, sid = c.student_id as number, enr = lopHienTaiCua(sid);
  if (!m.giu) goLoTrinhTrang(moi.id);
  else {
    closeCasesBySystem({ actorUserId: p.userId, studentId: sid, reason: LY_DO, on: homNay, cycleIds: [moi.id] });
    dongPhoiHopLoTrinh([moi.id], homNay);
    conn.prepare(`UPDATE learning_cycles SET status = 'completed', ended_at = ?, seq = (SELECT MIN(seq) - 1 FROM learning_cycles WHERE student_id = ?) WHERE id = ?`).run(homNay, sid, moi.id);
    ghiBanChup(conn, [moi.id], { lyDo: 've_lo_trinh_cu', ngay: homNay, lopId: enr.class_id, routeMoi: null });
  }
  const doiLop = enr.class_id !== lop.id;
  if (doiLop) {
    conn.prepare(`UPDATE enrollments SET status = 'transferred', ended_at = ?, end_reason = ?, end_kind = 'chuyen_lop' WHERE id = ?`).run(homNay, CHU, enr.id);
    const cu = m.chonLop ? undefined : conn.prepare(`SELECT id FROM enrollments WHERE student_id = ? AND class_id = ? AND id != ? ORDER BY id DESC LIMIT 1`).get(sid, lop.id, enr.id) as { id: number } | undefined;
    if (cu) conn.prepare(`UPDATE enrollments SET status = 'active', ended_at = NULL, end_reason = NULL, end_kind = NULL WHERE id = ?`).run(cu.id);
    else conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`).run(sid, lop.id, homNay, nowIso());
    const sangCn = conn.prepare('UPDATE students SET branch_id = ?1 WHERE id = ?2 AND branch_id IS NOT ?1').run(lop.branch_id, sid).changes > 0;
    sauDoiChiNhanhEm([sid], p.userId, sangCn ? [sid] : [], new Map([[sid, enr.branch_id as number | null]]));
  }
  conn.prepare(`UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?`).run(c.id);
  /* Lộ trình đang học không có bản chụp của lần đóng vừa gỡ. */
  const bc = conn.prepare('SELECT id FROM ban_chup_lo_trinh WHERE cycle_id = ? ORDER BY lan DESC LIMIT 1').get(c.id) as { id: number } | undefined;
  if (bc) { conn.prepare('DELETE FROM ban_chup_luot WHERE ban_chup_id = ?').run(bc.id); conn.prepare('DELETE FROM ban_chup_lo_trinh WHERE id = ?').run(bc.id); }
  const mt = moLaiMtLoTrinh(p.userId, [c.id], CHU);
  if (m.chonLop && doiLop) {   // như Chuyển lớp FT → FT: bài chưa thi đi theo lớp mới chọn, bài đã thi ở lại
    const di = (conn.prepare(`SELECT a.id FROM assessment_attempts a WHERE a.cycle_id = ? AND a.status = 'planned' AND NOT COALESCE(${O_CHO_TU_SQL} < ?, ${CO_DIEM_SQL('a')})`).all(c.id, mondayOf(homNay)) as { id: number }[]).map((r) => r.id);
    conn.prepare(`UPDATE assessment_attempts SET class_id = ? WHERE id IN (${DS_JSON})`).run(lop.id, J(di));
    capNhatConOCho([...new Set([...mt, ...di])]);
  } else capNhatConOCho(mt);
  if (dong.dongCaseLt) moLaiCaseHeThongDong({ actorUserId: p.userId, studentId: sid, reason: LY_DO, chup: dong.dongCaseLt.chup, tinHieu: dong.dongCaseLt.tinHieu, lyDo: CHU });
  if (dong.dongPhoiHop?.length) moLaiPhoiHopLoTrinh(dong.dongPhoiHop);
  if (doiLop) { rutBaoPhRoiLop({ studentIds: [sid] }); chotHanXuLy([sid], { ghiDe: true }); }
}

/** Việc con SOS của lộ trình cũ đã mở lại: việc chính máy tự khép từ ngày chuyển (hết việc con mở lúc đó, hoặc trigger khép giữa chừng khi đảo) mở lại như chưa từng khép; tin "Xong" chưa đọc gỡ. */
function moChaSos(c: any, phoiHop: readonly number[]): void {
  const conn = db(), tu = String(c.ended_at ?? '').slice(0, 10);
  if (!tu) return;
  goTinTuXongSos({ phoiHop });
  const luot = J((conn.prepare('SELECT d.attempt_id AS id FROM assessment_attempts a JOIN v_sos_cha_dem d ON d.attempt_id = a.id WHERE a.cycle_id = ? AND d.con_mo > 0').all(c.id) as { id: number }[]).map((r) => r.id));
  conn.prepare(`DELETE FROM viec_giao_lan WHERE loai = 'sos' AND truong = 'tu_xong_con' AND date(luc, '+7 hours') >= ? AND ref_id IN (${DS_JSON})`).run(tu, luot);
  if (!conn.prepare(`UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE ly_do = 'tu_xong' AND date(xong_luc, '+7 hours') >= ? AND attempt_id IN (${DS_JSON})`).run(tu, luot).changes) return;
  conn.prepare(`DELETE FROM viec_sos_cha WHERE COALESCE(xong_luc, han_chon, phu_trach_id) IS NULL AND attempt_id IN (${DS_JSON})`).run(luot);   // dòng trống = chưa có dòng
}

/** Dừng việc còn mở của quyết định cũ: tuyến Lộ trình mới (cả việc sinh lúc lưu hẹn), tuyến Chuyển lớp. Quyết định chuyển lớp thành "đã huỷ": không còn phiếu Bàn giao. */
function dungViecCu(p: Principal, c: any, g: GhiBuocTiep, moi: number): void {
  for (const khoa of [moi, khoaHenBuocTiep(c.id)]) dungTuyenLe('lo_trinh_moi', khoa, CHU, '', p.userId);
  const l = g.lenhId ? db().prepare(`SELECT l.id, l.student_id AS sid, l.lop_nguon_id AS nguon, c.code AS ma, l.lop_dich_id AS dich, (SELECT json_group_array(DISTINCT 'cl-nt:' || d.viec_id || ':' || l.id) FROM viec_nhan_tin_dong d WHERE d.lenh_id = l.id) AS nt,
      (SELECT json_group_array('bao-ph-moi:' || v.id || ':' || v.tao_luc) FROM viec_bao_ph v WHERE v.lenh_chuyen_id = l.id) AS ph, (SELECT json_group_array('bao-ph-moi:' || v.id || ':${DOI}') FROM viec_bao_ph v WHERE v.lenh_chuyen_id = l.id) AS doi FROM lenh_chuyen_lop l JOIN classes c ON c.id = l.lop_nguon_id WHERE l.id = ?`).get(g.lenhId) as
      { id: number; sid: number; nguon: number; ma: string; dich: number | null; nt: string; ph: string; doi: string } | undefined : undefined;
  if (!g.lenhId || !l) return;   // bấm Ngay: bản chụp đã gỡ cả quyết định
  dungChuyenLop(p, [g.lenhId]);
  const luc = nowIso();
  db().prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy', huy_boi = ?, huy_luc = ?, ly_do_huy = ?, sua_luc = ? WHERE id = ?`).run(p.userId, luc, CHU, luc, g.lenhId);
  /* Khung dừng TRƯỚC việc con: việc con cuối dừng trước thì khung tự thành "Xong". Không tin: mỗi người có một tin "HV về lại" (`baoVe`). */
  dongBoKhungChuyenLop([g.lenhId], null);
  dongBoGvcnMoi([{ id: g.lenhId, ltm: null, trang: 'huy', chiLuu: false }], p.userId, true);   // N559: việc Nhận thông tin của GVCN lớp mới
  goTinChuyen(p, l);
}
/** Tin của quyết định cũ (đảo bản chụp chèn lại, hoặc còn từ lúc hẹn) không còn đúng: gỡ như lúc Huỷ quyết định. Tin chung với HV khác thì chỉ bớt HV này. */
function goTinChuyen(p: Principal, l: { id: number; sid: number; nguon: number; ma: string; dich: number | null; nt: string; ph: string; doi: string }): void {
  goTinGom({ khoa: [`cl-bg:${l.nguon}:${l.id}`, `cl-ltm:${l.id}`, `cl-khong-bg:${l.id}`, `cl-ngay:${l.dich}:${l.id}`, ...JSON.parse(l.nt) as string[], ...JSON.parse(l.doi) as string[]], ph: JSON.parse(l.ph) });
  if (!l.dich) return;
  demLaiSapNhan(p, { id: l.nguon, code: l.ma }, [{ lop: l.dich, lenh: l.id, sid: l.sid }], demoToday());
  db().prepare(`DELETE FROM notifications WHERE dedup_key >= ?1 AND dedup_key < ?2 AND entity_id = ?3`).run(`khong-toi:${l.id}:`, `khong-toi:${l.id};`, l.dich);   // "không chuyển tới nữa" nói cùng chuyện với tin "HV về lại"
}

/** GV hai lớp, người xếp lịch hai lớp, TVV của HV: mỗi người ĐÚNG một tin; tin máy vừa gửi họ trong lần này (dừng việc, đổi người giữ Case…) gỡ. */
function baoVe(p: Principal, sid: number, cycleId: number, lops: readonly number[], lop: LopVe, veLopCu: boolean, tu: string): void {
  const conn = db();
  const r = conn.prepare(`SELECT s.full_name AS ten, (SELECT u.id FROM users u WHERE u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL) AS tvv,
      (SELECT json_group_array(DISTINCT ta.user_id) FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE ta.class_id IN (${DS_JSON}) AND ta.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL) AS gv,
      (SELECT json_group_array(json(${XEP_LICH_SQL('l.id', 'l.branch_id')})) FROM classes l WHERE l.id IN (${DS_JSON})) AS xl FROM students s WHERE s.id = ?`).get(J(lops), J(lops), sid) as { ten: string; tvv: number | null; gv: string; xl: string };
  const nhan = [...new Set([...JSON.parse(r.gv) as number[], ...(JSON.parse(r.xl) as number[][]).flat(), ...(r.tvv ? [r.tvv] : [])])].filter((u) => u !== p.userId);
  conn.prepare(`DELETE FROM notifications WHERE ${TIN_TU} AND user_id IN (${DS_JSON})`).run(tu, J(nhan));
  notifyLo(nhan.map((userId) => ({ nhom: 'biet', userId, kind: 'hv_moi', title: `HV về lại ${veLopCu ? 'lớp cũ' : 'lộ trình cũ'} · ${r.ten} · ${lop.code}`, body: `${nhanLoTrinhCua(cycleId)} · chờ chọn bước tiếp`,
    entityType: 'student', entityId: sid, hv: [sid], dedupKey: `ve-lo-trinh-cu:${cycleId}:${tu}`, duong: duongHoSoHocVien(sid, { buocTiep: cycleId }) })));
}

/** Mọi dòng một lần về chạm tới: như lần chuyển ngay, thêm việc có HV này (cả tuyến) và sổ của việc, bản ghi đảo của lần chuyển. */
function dongChup(sid: number, cycleId: number, lops: readonly number[]): DongChup[] {
  const hv = J([sid]), viec = J((db().prepare(`WITH v AS (SELECT t.id, t.parent_task_id AS cha FROM tasks t JOIN task_students ts ON ts.task_id = t.id WHERE ts.student_id = ?)
      SELECT id AS id FROM v UNION SELECT cha FROM v WHERE cha IS NOT NULL UNION SELECT k.id FROM tasks k JOIN v ON k.parent_task_id = v.id`).all(sid) as { id: number }[]).map((r) => r.id));
  const so = (bang: string, cot: string): DongChup => ({ bang, dk: `${theoViec().replaceAll('ref_id', cot)} OR (loai = 'van_hanh' AND ${cot} IN (SELECT value FROM json_each(?2)))`, args: [hv, viec], k: 'ca' });
  return [...dongDaoLoTrinhMoi(sid, cycleId, lops),
    { bang: 'tasks', dk: `id IN (${DS_JSON})`, args: [viec], k: 'sua' }, { bang: 'task_students', dk: `task_id IN (${DS_JSON})`, args: [viec], k: 'ca' }, { bang: 'task_history', dk: `task_id IN (${DS_JSON})`, args: [viec], k: 'ca' },
    ...['viec_theo_doi', 'viec_giao_lan', 'viec_mo_ta', 'viec_ten', 'viec_han_gio', 'viec_khan'].map((b) => so(b, 'ref_id')), so('viec_han_lan', 'viec_id'),
    { bang: 'viec_nhan_tin', dk: `id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id = ?))`, args: [sid], k: 'sua' },
    { bang: 'viec_buoc_tiep', dk: 'id = ?', args: [cycleId], k: 'ca' },
    { bang: 'viec_giao_lan', dk: `loai = 'sos' AND ref_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)`, args: [sid], k: 'ca' },   // lần tự khép việc chính SOS
    { bang: 'ghi_dao', dk: 'loai = ? AND doi_tuong_id = ?', args: [LOAI_DOI_LOP, cycleId], k: 'sua' },
    { bang: 'notifications', dk: `dedup_key >= 'cl-luot:' AND dedup_key < 'cl-luot;' AND instr(body, ?)`, args: [`"sid":${sid},`], k: 'sua' },   // tin gộp nhiều HV: `goTinChuyen` bớt dòng
    { bang: 'notifications', dk: `entity_type = 'task' AND entity_id IN (${DS_JSON})`, args: [viec], k: 'ca' }];
}

type KetQuaVe = TrangThaiBuocTiep & { dao: number | null; /** Tên Case không mở lại được. */ khongMoLai: string[] };
/** POST /cycles/:id/ve-lo-trinh-cu { lopId? } */
export const veLoTrinhCu = (p: Principal, cycleId: number, v: { lopId?: unknown }): KetQuaVe => ghiGop(() => veGop(p, cycleId, v));
function veGop(p: Principal, cycleId: number, v: { lopId?: unknown }): KetQuaVe {
  return tx(() => {
    const m = moDau(p, cycleId), { c, g, moi } = m, sid = c.student_id as number, q = nguoiLam(p, c), lop = lopVe(p, q, m, v.lopId), conn = db(), homNay = demoToday(), tu = nowIso();
    const lopDi = c.lop_id as number, lops = [...new Set([lopDi, lop.id, ...(m.lopCu ? [m.lopCu.id] : [])])];
    conn.pragma('defer_foreign_keys = ON');
    const dong = g.dongCaseLt ? g : g.lenhId || !g.loTrinhMoi ? doDaDong(c, moi) : g, caseDong = J(dong.dongCaseLt?.chup.map((x) => x.id) ?? []);
    const { g: ghi } = chupKhac(conn, dongChup(sid, cycleId, lops), () => {
      boLenhCho(sid, `HV đã về lộ trình cũ`, p.userId);
      const nhu = m.gon && (g.lenhId ? daoBanChup(p, cycleId, moi.id) : thuLai(() => hoanTac(q, c)));
      if (!nhu) moLai(q, m, lop, dong, homNay);
      moChaSos(c, dong.dongPhoiHop ?? []);
      dungViecCu(p, c, g, moi.id);
      conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_luc = NULL, buoc_tiep_boi = NULL, buoc_tiep_hen = NULL, buoc_tiep_json = NULL WHERE id = ? AND buoc_tiep = ?').run(cycleId, 'lo_trinh_moi');
      ganChuCaseThieu({ studentIds: [sid], actorId: p.userId, luc: nowIso(), ngay: homNay });   // lớp cũ đã đổi GV: Case về GV đang dạy
      ghiSoHocVien([sid]);
      if (!nhu || !g.lenhId) ghiHanhTrinh({ studentId: sid, cycleId, eventType: 'buoc_tiep', eventDate: homNay, title: 'Sau thi: về lộ trình cũ', detail: `lớp ${lop.code}`, refTable: 'learning_cycles', refId: cycleId, createdBy: p.userId, dedupKey: `buoc_tiep:${cycleId}:${tu}` });
      hanKhiBoXong(p, docViec('buoc_tiep', cycleId));   // như bỏ chọn: hạn chọn đã qua → hôm nay + 3
      chayHenNgay();
      baoVe(p, sid, cycleId, [...new Set([lopDi, lop.id])], lop, lopDi !== lop.id && !m.chonLop, tu);
    });
    ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId, before: { buocTiep: 'lo_trinh_moi' }, after: { buocTiep: null, _hoan: true, _nguon: CHU, lop: lop.code, ...(m.giu ? { loTrinhGiu: moi.id } : {}) } });
    const dao = ghi.rong ? null : luuGhiDao(conn, { loai: LOAI, bang: 'learning_cycles', id: cycleId, nguoi: p.userId, ghi });
    const khongMoLai = (conn.prepare(`SELECT category, topic FROM sos_cases WHERE status = 'done' AND id IN (${DS_JSON}) ORDER BY id`).all(caseDong) as { category: string | null; topic: string | null }[])
      .map((x) => `Case ${CASE_CATEGORY_LABEL[(x.category ?? categoryOf(x.topic)) as keyof typeof CASE_CATEGORY_LABEL] ?? x.topic ?? ''}`.trim());
    return { ...trangThaiBuocTiep(p, cycleId)!, dao, khongMoLai };
  });
}

/** POST /cycles/:id/ve-lo-trinh-cu/hoan-tac { dao } — trả đúng như trước lần về (HV ở lại lộ trình mới); đã đổi tiếp → 409. */
export const hoanTacVeLoTrinhCu = (p: Principal, cycleId: number, dao: unknown): TrangThaiBuocTiep | null => ghiGop(() => {
  const c = docLoTrinh(cycleId);
  if (!c) throw notFound('Không tìm thấy lộ trình');
  if (!chonDuoc(p, c)) throw forbidden(CHI_QL);
  const conn = db(), g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai = '${LOAI}' AND bang = 'learning_cycles' AND doi_tuong_id = ?`).get(Number(dao), cycleId) as BanGhiDao | undefined;
  if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
  tx(() => {
    conn.pragma('defer_foreign_keys = ON');
    const khep = goKhepGiuaChung((conn.prepare('SELECT id FROM assessment_attempts WHERE student_id = ?').all(c.student_id) as { id: number }[]).map((r) => r.id));   // trả từng việc con: trigger khép việc chính giữa chừng
    daoLai(conn, g, p.userId);
    khep();
    ghiNhatKy({ actorUserId: p.userId, action: 'cycle.buoc_tiep', entityType: 'learning_cycle', entityId: cycleId, before: { buocTiep: null }, after: { buocTiep: 'lo_trinh_moi', _hoan: true, _nguon: `Hoàn tác ${CHU}` } });
  });
  return trangThaiBuocTiep(p, cycleId);
});
