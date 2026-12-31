/**
 * HOÀN TÁC "NGAY HÔM NAY" (#8, G4-14 — bản rà 11/11, chủ SP "Theo hết 10 đề xuất"; luật "không khoá cứng"): Quản lý chuyển một em sang lớp mới NGAY (lệnh thi hành
 * trong cùng lần lưu) → chụp mọi dòng của ĐÚNG em đó mà lần chuyển chạm (`ghi_dao`, như đổi lộ trình / Duyệt), Hoàn tác = trả em về y như trước lúc lưu
 * (lớp cũ, lộ trình, bài, Case / PA, sổ nghĩa vụ; lệnh vừa tạo mất). Ai / gì đã đổi tiếp sau đó → 409 nói rõ (không đảo nửa chừng).
 *
 *   bảng      đo trên seed (FT ↔ FT, FT → RF, thường ↔ thường, thường → FT, FT → thường): danh sách `dongDaoChuyenNgay` — phép kiểm so CẢ DB trước / sau
 *             Hoàn tác (trừ `audit_logs`, `ghi_dao`) để bảng mới bị sót là đỏ ngay.
 *   quyền     như ra lệnh: một em = `duocChuyenLop` (`class.edit` hoặc Admin chi nhánh — N143) ở lớp nguồn (lớp em học trước khi chuyển); chốt cả lớp = `class.edit`.
 *   giữ       nhật ký (`audit_logs`) — Lịch sử sửa thấy cả lần chuyển lẫn lần Hoàn tác.
 */
import { DS_JSON, chayHenNgay, db, docKhiMo, ghiGop, tx } from '../db.ts';
import { badRequest, forbidden, loi, notFound } from '../util.ts';
import { can, type Principal } from '../permissions.ts';
import { GhiDao, HOAN_TAC_PHUT, daoDuocLuot, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { writeAudit } from '../platform/audit.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import type { DongDao } from '../duyet/loaiYeuCau.ts';
import { demoToday } from '../demoConfig.ts';
import { DE_XUAT_CHO, LOI_LENH_HEAD, boiCanhTheoLop, dongDeXuatCho, dongTuBody, khoaLenhNguoiKhac, raLenh } from './lenhChuyen.ts';
import { LOAI_KY_VONG, daoKyVong, luuKyVong } from '../normal/kyVong.ts';
import { coTheChotLoTrinh, duocChuyenLop } from './quyenChuyenLop.ts';
import { VIEC_THEO_EM, theoGvcnHienTai } from '../worklist/giaoViec.ts';
import { CO_VIEC_GVCN_SQL } from './viecGvcnMoi.ts';
import { DAU_ADMIN, DAU_GVCN, KHOA_GVCN_MOI } from '../worklist/tuyenLe.ts';
import { LO_LENH_SQL } from '../worklist/hieuLuc.ts';
import { TIN_ADMIN_SQL } from '../worklist/viecAdmin.ts';
import { hoiBaoPhRoiLop } from '../yThuc/phoiHop.ts';
import { moLaiLop } from './xoaKetThucLop.ts';
import { giuLanDaBao, traAdminChuyen } from './lienPhongBan.ts';
import { suaTinBaoPh } from '../yThuc/baoPhTvv.ts';
import { boDongLuot } from './tinLuotChuyen.ts';
import { baoHenNghi, laNghi } from './henNghi.ts';
import { LOAI_TUAN_SAU, goTinDeXuat, khacQuyetDinh, hoanTacLenhTuanSau, raLenhCoHoanTac } from './hoanTacLenh.ts';

const LOAI = 'lenh.chuyen_ngay';
/** Lần chuyển XOÁ dòng của các bảng này → bản chụp phải ghi "xoá" để đảo chèn lại: Mini Test chưa ghi bị đóng (N335) · nháp lộ trình của Head (Đợt 61). */
export const BANG_XOA_KHI_CHUYEN = ['mini_test', 'lo_trinh_nhap'];
const q = (n: number) => Array.from({ length: n }, () => '?').join(',');
/** Dòng (người theo dõi, lịch sử giao) của MỌI loại việc theo em — một tham số JSON (`?1`) cho mọi nhánh. */
export const theoViec = () => VIEC_THEO_EM.map((x) => `(loai = '${x.loai}' AND ref_id IN (SELECT v.id FROM ${x.bang} v WHERE ${x.sid} IN (SELECT value FROM json_each(?1))))`).join(' OR ');
/* Hàm, không tính sẵn lúc nạp: tệp này và `giaoViec.ts` nạp vòng nhau. */
export const viecChuaChup = () => VIEC_THEO_EM.filter((x) => !['bao_ph', 'phoi_hop', 'meeting'].includes(x.loai));
const dangGiao = (x: (typeof VIEC_THEO_EM)[number]) => `SELECT v.id FROM ${x.bang} v WHERE v.phu_trach_id IS NOT NULL AND ${x.sid} IN (SELECT value FROM json_each(?1))`;
/**
 * N287 ③: người được giao ở MỌI loại việc theo HV bị gỡ khi sang chi nhánh mình không có vai (`donGiaoHetHieuLuc`) — các bảng `dongDaoChuyenNgay` chưa chụp sẵn.
 * Một câu hỏi trước loại nào đang giao, chỉ chụp loại đó (thường không có loại nào).
 */
function dongDaoViecGiao(sids: readonly number[]): DongDao[] {
  const json = JSON.stringify(sids), ds = viecChuaChup();
  const co = new Set((db().prepare(ds.map((x) => `SELECT '${x.loai}' AS loai WHERE EXISTS (${dangGiao(x)})`).join(' UNION ALL ')).all(json) as { loai: string }[]).map((r) => r.loai));
  return ds.filter((x) => co.has(x.loai)).map((x) => ({ bang: x.bang, dk: `id IN (${dangGiao(x)})`, args: [json], k: 'sua' }));
}

/**
 * Bảng cha trước bảng con (đảo xoá dòng thêm theo thứ tự ngược — con trước cha). `lopIds` = lớp nguồn + lớp đích (lớp thường hết em thì tự kết thúc).
 * DUONG-LUI-2 (P1-09): nhận MỘT em hoặc cả lô em (chốt cả lớp Cuối khoá "Ngay hôm nay").
 */
export function dongDaoChuyenNgay(sidVao: number | readonly number[], lopIds: readonly number[], /** Lần này là Lộ trình mới sang lớp khác (N559). */ ltm = false, /** Việc Admin đang có không vào bản chụp: Admin làm tiếp thì vẫn Hoàn tác được, nơi gọi gọi `traAdminChuyen` sau khi đảo. */ adminRieng = false): DongDao[] {
  const x = ltm ? null : db().prepare(`SELECT COUNT(*) AS n, ${adminRieng ? `(SELECT group_concat(c.id) FROM lenh_chuyen_lop l JOIN tasks v ON v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa IN ${LO_LENH_SQL('l.id')} JOIN tasks c ON c.parent_task_id = v.id
      WHERE l.trang_thai = 'cho' AND l.student_id IN (SELECT value FROM json_each(?1)) AND c.title LIKE '${DAU_ADMIN}%')` : 'NULL'} AS ad FROM lenh_chuyen_lop l WHERE l.student_id IN (SELECT value FROM json_each(?1)) AND l.trang_thai = 'cho'
      AND (${CO_VIEC_GVCN_SQL('l')} OR EXISTS (SELECT 1 FROM tasks v WHERE v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa IN ${LO_LENH_SQL('l.id')}))`).get(JSON.stringify([sidVao].flat())) as { n: number; ad: string | null };
  const coGvcnMoi = !x || x.n > 0, bo = x?.ad ? ` AND id NOT IN (${x.ad})` : '';
  const sids = typeof sidVao === 'number' ? [sidVao] : [...sidVao];
  const em = `IN (${q(sids.length)})`, lop = `IN (${q(lopIds.length)})`;
  /* Đợt 23: em đang chờ sang lớp KHÁC lớp đích của lần này → tin của lớp đó cũng đổi ("Sắp nhận" đếm lại, "không chuyển tới nữa"). */
  const lopTin = [...new Set([...lopIds, ...(db().prepare(`SELECT lop_dich_id AS id FROM lenh_chuyen_lop WHERE student_id ${em} AND trang_thai = 'cho' AND lop_dich_id IS NOT NULL`).all(...sids) as { id: number }[]).map((r) => r.id)])];
  const caseEm = `case_id IN (SELECT id FROM sos_cases WHERE student_id ${em})`;
  const luotEm = `attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id ${em})`;
  return [
    { bang: 'students', dk: `id ${em}`, args: sids, k: 'sua' },
    { bang: 'classes', dk: `id ${lop}`, args: [...lopIds], k: 'sua' },
    { bang: 'enrollments', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'learning_cycles', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'lo_trinh_tiep_theo', dk: `student_id ${em}`, args: sids, k: 'ca' },
    /* Chốt Cuối khoá lớp thường xoá nháp của em (`raLenh`). */
    { bang: 'lo_trinh_nhap', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'assessment_attempts', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'attempt_skills', dk: luotEm, args: sids, k: 'ca' },
    { bang: 'attempt_schedule_history', dk: luotEm, args: sids, k: 'them' },
    { bang: 'sos_cases', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'case_interventions', dk: caseEm, args: sids, k: 'ca' },
    { bang: 'mini_test', dk: `student_id ${em}`, args: sids, k: 'ca' },   // N335: sang FT muộn thì máy đóng Mini Test chưa ghi; lên lớp kế thì sinh mới
    { bang: 'case_milestones', dk: caseEm, args: sids, k: 'them' },
    { bang: 'sos_case_history', dk: caseEm, args: sids, k: 'them' },
    { bang: 'case_signals', dk: `student_id ${em}`, args: sids, k: 'ca' },
    /* N246: chuyển lớp chốt lại hạn vi phạm chờ GVCN quyết theo mốc lớp mới (`chotHanXuLy` ghiDe) — Hoàn tác trả hạn cũ. */
    { bang: 'violations', dk: `student_id ${em}`, args: sids, k: 'sua' },
    /* B-1 (N24 ③): Lộ trình mới / Cuối khoá đóng việc Phối hợp SOS chờ (`dongPhoiHopLoTrinh`) — Hoàn tác trả việc về như cũ. */
    { bang: 'sos_coordination_actions', dk: `student_id ${em}`, args: sids, k: 'ca' },
    /* PR-84: đổi chi nhánh → phần Meeting (họp SOS + họp vi phạm N282) theo chi nhánh mới, người được giao hết vai ở đó thì gỡ (`sauDoiChiNhanhEm`). */
    { bang: 'meeting_phan', dk: `student_id ${em} OR phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE student_id ${em})`, args: [...sids, ...sids], k: 'sua' },
    /* BAOPH-0 (rà #2233 P1-3): việc TVV đóng / sinh theo nguồn ở trên — chụp cùng (+ người theo dõi việc mới) để Hoàn tác không để việc mồ côi. */
    { bang: 'viec_bao_ph', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'viec_sos_cha', dk: luotEm, args: sids, k: 'ca' },   // N254: Học tiếp dời hạn việc chính Phối hợp SOS (`han_chon`)
    { bang: 'viec_bao_ph_lan', dk: `viec_id IN (SELECT id FROM viec_bao_ph WHERE student_id ${em})`, args: sids, k: 'them' },   // rà vòng 2 P2 (1): lần ghi của việc sinh trong lần chuyển
    /* PR-84: + họp; đổi chi nhánh thì Head / CX chi nhánh cũ rời, chi nhánh mới vào — trả cả dòng đã gỡ. Kèm dòng lịch sử "đổi người phụ trách" của lần chuyển. */
    { bang: 'viec_theo_doi', dk: theoViec(), args: [JSON.stringify(sids)], k: 'ca' },
    { bang: 'viec_giao_lan', dk: theoViec(), args: [JSON.stringify(sids)], k: 'them' },
    ...dongDaoViecGiao(sids),
    /* LPB-0 (N73): việc BPXL Nhận thông tin của lớp (nguồn / đích) + dòng em của các lệnh + người theo dõi — sinh / đổi theo lệnh, Hoàn tác trả như trước. */
    { bang: 'viec_nhan_tin', dk: `class_id ${lop}`, args: [...lopIds], k: 'ca' },
    { bang: 'viec_nhan_tin_dong', dk: `lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id ${em})`, args: sids, k: 'ca' },
    { bang: 'viec_theo_doi', dk: `loai = 'nhan_tin' AND ref_id IN (SELECT id FROM viec_nhan_tin WHERE class_id ${lop})`, args: [...lopIds], k: 'them' },
    { bang: 'lenh_chuyen_lop', dk: `student_id ${em}`, args: sids, k: 'ca' },
    { bang: 'ban_giao_mon', dk: `lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id ${em})`, args: sids, k: 'ca' },
    /* N204 H1: khung một lần chuyển neo ở một lệnh CÙNG LÔ. S3 D1 (L30): việc chính của tuyến Chuyển lớp (khoá = lệnh) sinh / dừng theo lệnh — Hoàn tác trả như trước. Việc chính MỚI bị xoá thì `donViec` dọn HV /
       lịch sử / người theo dõi của nó; lịch sử thêm vào việc chính CŨ (Dừng hẳn) chụp riêng. */
    /* PR-88: + lô hôm nay của lớp nguồn — HV chưa có quyết định thì lô chưa nối tới HV lúc chụp "trước", việc chính SẴN CÓ của HV khác bị coi là mới và Hoàn tác xoá mất. */
    ...((viecChinh: string, args: unknown[]): DongDao[] => [
      /* Đợt 70 (N569): cả việc con giao tay của việc chính (Admin nhận thông tin). */
      { bang: 'tasks', dk: `(id IN (${viecChinh}) OR parent_task_id IN (${viecChinh}))${bo}`, args: [...args, ...args], k: 'ca' },
      { bang: 'task_history', dk: `task_id IN (SELECT id FROM tasks WHERE (id IN (${viecChinh}) OR parent_task_id IN (${viecChinh}))${bo})`, args: [...args, ...args], k: 'them' },
      { bang: 'notifications', dk: `entity_type = 'task' AND entity_id IN (${viecChinh})`, args, k: 'them' },
      /* N178: + việc "Trao đổi với PH · kết luận FT" (khoá = HV) sinh khi chốt Kỳ vọng kèm lần chuyển (`chotCaLop` → `luuKyVong`). */
    ])(`SELECT id FROM tasks WHERE (tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN (SELECT l2.id FROM lenh_chuyen_lop l1 JOIN lenh_chuyen_lop l2 ON l2.lop_nguon_id = l1.lop_nguon_id
      AND l2.ngay_ra_lenh = l1.ngay_ra_lenh WHERE l1.student_id ${em}
      UNION SELECT id FROM lenh_chuyen_lop WHERE lop_nguon_id ${lop} AND ngay_ra_lenh = ?)) OR (tuyen_loai = 'ket_luan_ft' AND tuyen_khoa ${em})`, [...sids, ...lopIds, demoToday(), ...sids]),
    /* N227 ②: việc Lộ trình mới / Quay lại học còn mở của em được nối dòng "Chuyển sang …" + đổi lớp (`noiChuyenLopTuyenLe`) — Hoàn tác trả mô tả + Liên quan như cũ. */
    ...(coGvcnMoi ? dongGvcnMoi(em, sids, bo) : [{ bang: 'tasks', dk: `id IN (SELECT t.id FROM tasks v JOIN task_students ts ON ts.task_id = v.id JOIN tasks t ON t.id = v.id OR t.parent_task_id = v.id
      WHERE ts.student_id ${em} AND v.tuyen_loai IN ('lo_trinh_moi', 'quay_lai') AND v.progress NOT IN ('done', 'stopped'))`, args: sids, k: 'sua' } as DongDao]),
    /* PTA 17/12: việc con "GVCN nhận thông tin" sang GVCN lớp mới kèm chuông giao — Hoàn tác thu chuông đó (Phụ trách về người cũ nhờ dòng `ca` trên). */
    { bang: 'notifications', dk: 'dedup_key GLOB ?', args: [`gv:van_hanh:*:giao:${KHOA_GVCN_MOI}*`], k: 'them' },
    { bang: 'ban_chup_lo_trinh', dk: `student_id ${em}`, args: sids, k: 'them' },
    { bang: 'ban_chup_luot', dk: `ban_chup_id IN (SELECT id FROM ban_chup_lo_trinh WHERE student_id ${em})`, args: sids, k: 'them' },
    { bang: 'nghia_vu', dk: `hoc_vien ${em}`, args: sids, k: 'ca' },
    /* Nhật ký dời hạn khi chuyển lớp: `viec_id` là Case (hạn xác nhận / thêm PA) hoặc PA (hạn kết quả) — bản chép thật 07/11 có cả hai. */
    { bang: 'viec_han_lan', dk: `(loai IN ('cho_chuyen', 'cho_khep', 'cho_nhan') AND viec_id IN (SELECT id FROM sos_cases WHERE student_id ${em})) OR ((loai LIKE 'chuyen_lop:%' OR loai LIKE 'hoc_tiep:%') AND (viec_id IN (SELECT id FROM sos_cases WHERE student_id ${em}) OR viec_id IN (SELECT id FROM case_interventions WHERE ${caseEm})))
      OR (loai = 'hoc_tiep:sca.han_chon' AND viec_id IN (SELECT id FROM sos_coordination_actions WHERE student_id ${em}))
      OR (loai = 'hoc_tiep:sos_cha.han_chon' AND viec_id IN (SELECT id FROM assessment_attempts WHERE student_id ${em}))
      OR (loai = 'hoc_tiep:bao_ph.han_chon' AND viec_id IN (SELECT id FROM viec_bao_ph WHERE student_id ${em}))
      OR (loai = 'hoc_tiep:mp.han_chon' AND viec_id IN (SELECT id FROM meeting_phan WHERE student_id ${em}))`, args: [...sids, ...sids, ...sids, ...sids, ...sids, ...sids, ...sids], k: 'ca' },   // Đợt 32e (N465): `ca` — chuyển tiếp / về lại lớp cũ xoá dòng giữ có sẵn, Hoàn tác trả lại · rà lại #2896 (N219 A4): + `hoc_tiep:*` (Hoàn tác Học tiếp đổi lớp không để nhật ký mồ côi)   // PTA rà #2475: `cho_chuyen` chỉ theo Case của em (id PA có thể trùng id Case em khác)
    { bang: 'journey_events', dk: `student_id ${em}`, args: sids, k: 'them' },
    /* Chuông của lần chuyển (vào lớp, giao Case, N279 ① việc Trao đổi với PH mới — đứng SAU `viec_bao_ph`: đảo gỡ tin trước việc) — Hoàn tác thì gỡ, không để GV lớp mới thấy em "đã chuyển vào". */
    { bang: 'notifications', dk: `(entity_type = 'student' AND entity_id ${em}) OR (entity_type = 'sos_case' AND entity_id IN (SELECT id FROM sos_cases WHERE student_id ${em}))
      OR (entity_type = 'viec_bao_ph' AND entity_id IN (SELECT id FROM viec_bao_ph WHERE student_id ${em}))`, args: [...sids, ...sids, ...sids], k: 'them' },
    /* Đợt 32e (N465): chuông "Nhận Case" có sẵn mà lần chuyển gỡ (`goChuongNhanCu`) — Hoàn tác trả lại. */
    { bang: 'notifications', dk: `entity_type = 'sos_case' AND dedup_key LIKE 'case_nhan:%' AND entity_id IN (SELECT id FROM sos_cases WHERE student_id ${em})`, args: sids, k: 'sua' },
    /* Chuông cấp lớp "Sắp nhận / Đã nhận n em" (`thongBaoSapNhan` — đếm lại, sửa tại chỗ theo khoá) — Hoàn tác trả về như trước, GVCN lớp mới không thấy em "đã nhận". */
    { bang: 'notifications', dk: `entity_type = 'class' AND entity_id IN (${q(lopTin.length)})`, args: lopTin, k: 'ca' },
  ];
}

/** Bản ghi đảo của Bước tiếp đổi lớp (Học tiếp, Lộ trình mới) trên lộ trình cũ, và các dòng nó chụp. */
export const LOAI_DOI_LOP = 'buoc_tiep.doi_lop';
export const dongDaoLoTrinhMoi = (sid: number, cycleId: number, lopIds: readonly number[], ltm = true): DongDao[] => [...dongDaoChuyenNgay(sid, lopIds, ltm),
  { bang: 'thi_that_lich_su', dk: 'cycle_id = ?', args: [cycleId], k: 'them' },
  { bang: 'cycle_target_revisions', dk: 'cycle_id = ?', args: [cycleId], k: 'them' }];
/**
 * N559: việc GVCN lớp mới của Lộ trình mới (dưới việc chính Chuyển lớp; làm ngay thì cùng việc chính Lộ trình mới vừa sinh) + lịch sử, tin của việc, tin GV lớp cũ. Chuyển lớp thường không có
 * việc này nên chỉ chụp việc Lộ trình mới, Quay lại học đang mở như trước.
 */
const dongGvcnMoi = (em: string, sids: readonly number[], bo = ''): DongDao[] => {
  const viec = `SELECT id FROM (SELECT t.id AS id FROM tasks v JOIN task_students ts ON ts.task_id = v.id JOIN tasks t ON t.id = v.id OR t.parent_task_id = v.id WHERE ts.student_id ${em} AND v.tuyen_loai IN ('lo_trinh_moi', 'quay_lai')
      UNION SELECT t.id FROM task_students ts JOIN tasks t ON t.id = ts.task_id JOIN tasks v ON v.id = t.parent_task_id WHERE ts.student_id ${em} AND v.tuyen_loai = 'chuyen_lop' AND (t.title LIKE '${DAU_GVCN}%' OR t.title LIKE '${DAU_ADMIN}%')) WHERE 1${bo}`, args = [...sids, ...sids];
  return [
    { bang: 'tasks', dk: `id IN (${viec})`, args, k: 'ca' },
    { bang: 'task_history', dk: `task_id IN (${viec})`, args, k: 'them' },
    { bang: 'notifications', dk: `id IN (SELECT n_.id FROM (${viec}) t_ JOIN notifications n_ ON n_.dedup_key >= 'gv:van_hanh:' || t_.id || ':' AND n_.dedup_key < 'gv:van_hanh:' || t_.id || ';')`, args, k: 'ca' },
    /* N569: tin để biết của Admin, theo việc chính của HV. */
    { bang: 'notifications', dk: `id IN (SELECT n_.id FROM task_students s_ JOIN tasks v_ ON v_.id = s_.task_id AND v_.tuyen_loai IN ('lo_trinh_moi', 'chuyen_lop') JOIN notifications n_ ON ${TIN_ADMIN_SQL('n_', 'v_.id')} WHERE s_.student_id ${em})`, args: [...sids], k: 'ca' },
    { bang: 'notifications', dk: `entity_type = 'student' AND entity_id ${em} AND dedup_key GLOB 'cl-*'`, args: [...sids], k: 'sua' }];
};

/** Bản ghi Hoàn tác gắn với: một em (`students`, Chuyển lớp một em) hoặc lớp nguồn (`classes`, chốt Cuối khoá cả lớp). */
type DoiTuong = { bang: 'students' | 'classes'; id: number };

/**
 * Chạy `fn` (ra lệnh "Ngay hôm nay", trong giao dịch) có chụp để Hoàn tác. `daChuyen(kq)` = đã có em sang lớp mới chưa — chưa (lệnh để tuần sau, lỗi) thì
 * không lưu bản chụp. Trả kết quả + `dao` (id bản ghi Hoàn tác) khi đã chuyển. `sids` = em của lần lưu (một em hoặc một lô Cuối khoá).
 */
export function chuyenNgayCoHoanTac<T>(p: Principal, sids: number | readonly number[], lopIds: readonly number[], fn: () => T, daChuyen: (kq: T) => boolean, doi?: DoiTuong): T & { dao?: number } {
  return ghiGop(() => chuyenNgayGop(p, sids, lopIds, fn, daChuyen, doi));   // Đợt 21 (N399): giao dịch gộp (db.ts)
}
function chuyenNgayGop<T>(p: Principal, sids: number | readonly number[], lopIds: readonly number[], fn: () => T, daChuyen: (kq: T) => boolean,
  doi: DoiTuong = { bang: 'students', id: typeof sids === 'number' ? sids : sids[0] }): T & { dao?: number } {
  const conn = db();
  const deXuat: DongDao = { bang: 'yeu_cau_duyet', dk: `${DE_XUAT_CHO} AND doi_tuong_id IN (${DS_JSON})`, args: [JSON.stringify([sids].flat())], k: 'sua' };
  docKhiMo([() => dongDaoViecGiao([sids].flat())]);
  return tx(() => {
    const g = new GhiDao(conn);
    const ds = dongDaoChuyenNgay(sids, [...new Set(lopIds)], false, true);
    g.docCho([...ds, deXuat]);
    for (const d of ds) if (d.k !== 'them') g.sua(d.bang, d.dk, ...d.args);
    /* PR-84: đề xuất của GVCN đóng theo lượt lưu (`dongDeXuatCho`) — chụp ở đây, không ở `dongDaoChuyenNgay` (đường Duyệt tự chụp thẻ của nó). */
    g.sua(deXuat.bang, deXuat.dk, ...deXuat.args);
    /* Sổ nghĩa vụ ghi lúc COMMIT (`henTruocCommit`) — chạy ngay trong vùng theo dõi để dòng sổ của lần chuyển cũng được chụp (bản chép thật 16/11). */
    const fnDu = () => { const r = fn(); chayHenNgay(); g.docChoSau(ds.filter((d) => d.k !== 'sua')); return r; };
    const kq = ds.filter((d) => d.k !== 'sua').reduce<() => T>((f, d) => () => g.theoDoi(d.bang, d.dk, d.args, f), fnDu)();
    if (!daChuyen(kq)) return kq as T & { dao?: number };
    g.xoaThat('viec_theo_doi');
    for (const bang of BANG_XOA_KHI_CHUYEN) g.xoaThat(bang);
    g.xoaThat('notifications');   // PR-75: tin "Sắp nhận" bị gỡ trong lần chuyển → đảo chèn lại (trước đây rowid vừa xoá được tin khác dùng lại nên không lộ)
    g.xoaThat('viec_han_lan');   // Đợt 32e: dòng giữ Case bị bỏ trong lần chuyển
    for (const bang of new Set(['yeu_cau_duyet', ...ds.filter((d) => d.k !== 'them').map((d) => d.bang)])) g.boKhongDoi(bang);
    return { ...kq, dao: luuGhiDao(conn, { loai: LOAI, bang: doi.bang, id: doi.id, nguoi: p.userId, ghi: g }) };
  });
}

/**
 * POST /classes/:id/transition — chốt cả lớp (trang Cuối khoá). DUONG-LUI-2 (P1-09): có dòng "Ngay hôm nay" → chụp cả lô để Hoàn tác (như Chuyển lớp
 * một em #8), web không hỏi lại trước khi chốt; chỉ tuần sau → lệnh chờ, cả lô một bản ghi Hoàn tác (Đợt 22b, K5).
 * Rà PTA ②: `kyVong` (dòng Kỳ vọng FT của các em chuyển ngay) lưu TRONG cùng giao dịch + ảnh chụp — Hoàn tác đảo cả Case Kỳ vọng trên lộ trình FT mới.
 */
export function chotCaLop(p: Principal, lopId: number, b: { tuanChung?: string | null; dongs?: unknown; kyVong?: unknown }) {
  if (!coTheChotLoTrinh(p, lopId)) throw forbidden('Chỉ Head / Quản trị chốt lộ trình của lớp.');   // N63 ①: CX chỉ xem (kiểm TRƯỚC khi ghi)
  const dongs = Array.isArray(b.dongs) ? b.dongs.map(dongTuBody) : [];
  const kyVong = Array.isArray(b.kyVong) ? b.kyVong : [];
  const ra = () => {
    const kq = raLenh(p, { lopNguonId: lopId, boiCanh: boiCanhTheoLop(lopId), tuanChung: b.tuanChung ?? null, caLop: true, dongs });
    const kv = kyVong.filter((x: any) => kq.ok.includes(Number(x?.sid)));
    if (kv.length) luuKyVong(p, lopId, { dong: kv });
    return kq;
  };
  const homNay = demoToday();
  const sids = dongs.map((d) => d.studentId).filter(Number.isInteger);
  /* Kỳ vọng chỉ đi kèm "Ngay hôm nay" (web); gửi kèm tuần sau thì bản chụp quyết định không gồm Case Kỳ vọng → không hứa Hoàn tác. */
  if (!dongs.some((d) => (d.tuan ?? b.tuanChung) === homNay)) return kyVong.length || !sids.length ? ra() : raLenhCoHoanTac(p, sids, lopId, ra);
  if (!sids.length) throw badRequest('Chưa chọn học viên nào để chuyển.');
  const lopIds = [lopId, ...dongs.map((d) => d.toClassId).filter((x): x is number => Number.isInteger(x) && x! > 0)];
  return chuyenNgayCoHoanTac(p, sids, lopIds, ra, (x) => x.daChuyen.length > 0, { bang: 'classes', id: lopId });
}

/** Các lời gọi của một lần bấm Chốt đi liền nhau (web gửi lần lượt, mỗi lời gọi ≤ 10 s). ponytail: gom theo giờ — hai lần bấm cách nhau dưới 30 s tính là một lượt (nút ghi rõ số HV); cần tách hẳn thì web gửi mã lượt và `ghi_dao` thêm cột. */
const CUNG_LUOT_MS = 30_000;
/** HV có quyết định được ghi trong một lần lưu. */
const hvQuyetDinh = (g: BanGhiDao): number[] => (JSON.parse(g.du_lieu) as { bang: string; sau: any[] }[]).filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => m.sau.filter((d) => !d.__mat).map((d) => d.student_id as number));
/**
 * Đợt 25b (Q4, N407): lượt chốt gần nhất của lớp mà người xem còn hoàn tác được — mở lại trang vẫn có nút. Hết khi có HV của lượt được bàn giao, quyết định đã đổi / huỷ,
 * lượt đã hoàn tác; lượt có Kỳ vọng: 15 phút. Chỉ người đã chốt. Chưa từng chốt → một câu đọc.
 */
export function luotChotGanNhat(p: Principal, lopId: number): { dao: number[]; ngay: boolean; ok: number[] } | null {
  if (!coTheChotLoTrinh(p, lopId)) return null;
  const conn = db();
  const dau = conn.prepare(`SELECT id, nguoi, luc, dao_luc FROM ghi_dao WHERE bang = 'classes' AND doi_tuong_id = ? AND loai IN (?, ?, ?) ORDER BY id DESC LIMIT 500`)
    .all(lopId, LOAI, LOAI_TUAN_SAU, LOAI_KY_VONG) as { id: number; nguoi: number | null; luc: string; dao_luc: string | null }[];
  const het = dau.findIndex((g, i) => g.nguoi !== p.userId || !!g.dao_luc || (i > 0 && Date.parse(dau[i - 1].luc) - Date.parse(g.luc) > CUNG_LUOT_MS));
  const ids = dau.slice(0, het < 0 ? dau.length : het).map((g) => g.id);
  if (!ids.length) return null;
  let ds = conn.prepare(`SELECT * FROM ghi_dao WHERE id IN (${DS_JSON}) ORDER BY id`).all(JSON.stringify(ids)) as BanGhiDao[];
  /* Chốt lại HV vừa chốt là lượt MỚI (Hoàn tác về quyết định trước đó): cắt ở lần lưu cũ của HV ấy; Kỳ vọng luôn lưu sau quyết định nên phần đầu còn lại không bắt đầu bằng Kỳ vọng. */
  const daCo = new Set<number>();
  let cat = ds.length - 1;   // `findLastIndex` không có ở lib ES2022
  for (; cat >= 0; cat--) {
    const hv = hvQuyetDinh(ds[cat]);
    if (hv.some((s) => daCo.has(s))) break;
    for (const s of hv) daCo.add(s);
  }
  if (cat >= 0) {
    ds = ds.slice(cat + 1);
    while (ds[0]?.loai === LOAI_KY_VONG) ds.shift();
  }
  if (ds.some((g) => g.loai === LOAI_KY_VONG && Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000)) return null;
  const muc = ds.flatMap((g) => (JSON.parse(g.du_lieu) as { bang: string; sau: any[] }[]).filter((m) => m.bang === 'lenh_chuyen_lop' || (g.loai === LOAI_KY_VONG && m.bang === 'lo_trinh_tiep_theo'))
    .flatMap((m) => m.sau.filter((d) => !d.__mat).map((d) => ({ g, bang: m.bang, d }))));
  const lenhLuu = muc.filter((x) => x.bang === 'lenh_chuyen_lop');
  const nay = new Map((conn.prepare(`SELECT l.*, (SELECT MAX(b.ghi_luc) FROM ban_giao_mon b WHERE b.lenh_id = l.id) AS mon_luc FROM lenh_chuyen_lop l WHERE l.id IN (${DS_JSON})`)
    .all(JSON.stringify(lenhLuu.map((x) => x.d.id))) as any[]).map((l) => [l.id, l]));
  for (const { g, d } of lenhLuu) {
    const l = nay.get(d.id);
    if (!l || l.xac_nhan_luc > g.luc || l.mon_luc > g.luc) return null;
    if (g.loai === LOAI_TUAN_SAU && (l.trang_thai !== 'cho' || khacQuyetDinh(l, d))) return null;
  }
  /* "Từ tuần …" đảo theo quyết định (vừa kiểm), không theo từng dòng chụp. */
  if (!daoDuocLuot(ds.filter((g) => g.loai !== LOAI_TUAN_SAU))) return null;
  return { dao: ds.map((g) => g.id), ngay: ds.some((g) => g.loai === LOAI), ok: [...new Set(muc.map((x) => x.d.student_id as number))] };
}

/**
 * POST /students/:id/hoan-tac-chuyen-ngay { dao } (một em) · POST /classes/:id/hoan-tac-chuyen-ngay { dao: id | id[] } (chốt Cuối khoá cả lớp: mọi lô
 * của lần chốt, đảo lô sau trước trong MỘT giao dịch — tất cả hoặc không, rà PTA ③) — trả em về lớp cũ y như trước lần chuyển ngay.
 * Đợt 22b: lượt chốt cả lớp gồm cả bản ghi "Từ tuần …" (`hoanTacLenhTuanSau`) và Kỳ vọng (`daoKyVong`) — cùng một lời gọi.
 * Quyền: `class.edit` lớp nguồn (lớp ghi danh trước đó); cả lớp = quyền chốt (`coTheChotLoTrinh`).
 */
export function hoanTacChuyenNgay(p: Principal, sid: number, daoVao: unknown, bang: DoiTuong['bang'] = 'students'): { lopId: number | null } {
  const conn = db();
  const ids = [...new Set((Array.isArray(daoVao) ? daoVao : [daoVao]).map(Number))];
  if (!ids.length || ids.length > 500 || ids.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest('Danh sách hoàn tác không hợp lệ.');
  const doc = (id: number) => {
    const g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai IN (?, ?, ?) AND bang = ? AND doi_tuong_id = ?`).get(id, LOAI, LOAI_TUAN_SAU, bang === 'classes' ? LOAI_KY_VONG : LOAI, bang, sid) as BanGhiDao | undefined;
    if (!g) throw notFound('Không còn bản ghi để hoàn tác.');
    return g;
  };
  const moi = ids.map(doc);
  /* N63 ① (rà PTA #1950): Hoàn tác lần chốt cả lớp (trang Cuối khoá) = quyết định lộ trình — CX không đảo; Hoàn tác chuyển lớp một em giữ `class.edit`. */
  if (bang === 'classes' && !coTheChotLoTrinh(p, sid)) throw forbidden('Chỉ Head / Quản trị chốt lộ trình của lớp.');
  const ds = moi.filter((g) => g.loai === LOAI).map((g) => {
    /* Lớp nguồn = ghi danh bị đóng ("transferred") trong bản chụp — quyền kiểm theo lớp em học TRƯỚC lần chuyển. */
    const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: any[]; sau?: any[] }[];
    const ghiDanh = (muc.find((m) => m.bang === 'enrollments')?.truoc ?? []).filter((e) => e.status === 'active');
    const lopNguon = ghiDanh[0]?.class_id as number | undefined;
    /* N143 (rà PTA #2694): Hoàn tác chuyển ngay MỘT em = cùng quyền ra lệnh (`duocChuyenLop`: `class.edit` hoặc Admin chi nhánh lớp nguồn); chốt cả lớp giữ `class.edit`. */
    if (!lopNguon) throw forbidden('Chỉ Head phụ trách lớp cũ của HV hoàn tác được lần chuyển này.');
    if (bang === 'students' && !duocChuyenLop(p, lopNguon)) throw forbidden('Bạn không có quyền chuyển lớp học viên này.');
    if (bang !== 'students' && !can(p, PERMISSIONS.CLASS_EDIT, { classId: lopNguon })) throw forbidden('Chỉ Head phụ trách lớp cũ của HV hoàn tác được lần chuyển này.');
    /* Rà PTA #1950 vòng 3: chuyển ngay MỘT em theo quyết định Cuối khoá NGƯỜI KHÁC ra (Head) — CX không đảo (`khoaLenhNguoiKhac`, cùng luật sửa / huỷ lệnh).
       Lệnh đọc từ bản chụp (dòng tạo / sửa của `lenh_chuyen_lop`), 0 câu thêm. */
    if (bang === 'students' && muc.filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => [...m.truoc, ...(m.sau ?? [])])
      .some((l) => l?.boi_canh && !l.__mat && khoaLenhNguoiKhac(p, l))) throw forbidden(LOI_LENH_HEAD);
    /* N215 (rà PTA #2897): lớp tự kết thúc trong lần chuyển (bản chụp: trước chưa kết thúc → sau `finished`) — đảo sẽ mở lại; 0 câu thêm. */
    const lopMoLai = muc.filter((m) => m.bang === 'classes').flatMap((m) => m.truoc.filter((d, i) => d.status !== 'finished' && m.sau?.[i]?.status === 'finished').map((d) => d.id as number));
    /* Rà #2949 (1): N229 — lần chuyển không đổi dòng lớp (lớp không đóng ngay) nên bản chụp không có lớp cũ. Lớp cũ kết thúc SAU lần chuyển: lượt quét ngày
       (`dongLopTrong`, người làm = hệ thống) → Hoàn tác mở lại lớp (cùng đường Mở lại lớp, `heQua`) rồi trả HV về; người đóng tay → 409 (không trả HV vào lớp đã
       kết thúc, không tự lật quyết định của người). Một câu đọc mỗi bản ghi. */
    const dongSau = conn.prepare(`SELECT c.code, (SELECT a.actor_user_id FROM audit_logs a WHERE a.entity_type = 'class' AND a.action = 'class.finished'
        AND a.entity_id = c.id AND a.created_at >= ? ORDER BY a.id DESC LIMIT 1) AS nguoi,
        EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'class' AND a.action = 'class.finished' AND a.entity_id = c.id AND a.created_at >= ?) AS co
      FROM classes c WHERE c.id = ? AND c.status = 'finished'`).get(g.luc, g.luc, lopNguon) as { code: string; nguoi: number | null; co: number } | undefined;
    if (dongSau?.co && dongSau.nguoi !== null) throw loi(409, 'Lớp {ma} đã kết thúc sau lần chuyển — Mở lại lớp rồi hoàn tác.', { ma: dongSau.code });
    const lopQuetDong = dongSau?.co ? [lopNguon] : [];
    return { g, ghiDanh, lopNguon, lopMoLai, lopQuetDong, deXuat: muc.find((m) => m.bang === 'yeu_cau_duyet')?.truoc ?? [],
      lucLuu: muc.filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => m.sau ?? []).filter((l) => l.sua_luc).sort((a, b) => (a.sua_luc < b.sua_luc ? -1 : 1)).map((l) => ({ sid: l.student_id as number, tu: l.sua_luc as string })) };
  });
  return tx(() => {
    /* Dòng thêm (lộ trình mới, lượt MT…) xoá trước, dòng sửa (ghi danh cũ, lượt đổi lớp…) trả sau — khoá ngoại kiểm lúc chốt giao dịch. */
    conn.pragma('defer_foreign_keys = ON');
    for (const id of new Set(ds.flatMap((x) => x.lopQuetDong))) moLaiLop(p, id, { heQua: true, lyDo: 'Hoàn tác chuyển lớp — lớp đã tự vào Lưu trữ sau lần chuyển' });
    let lopTuanSau: number | null = null;
    for (const g of [...moi].sort((a, b) => b.id - a.id)) {
      if (g.loai === LOAI_TUAN_SAU) { lopTuanSau = hoanTacLenhTuanSau(p, g).lopId; continue; }   // PR-84: chỉ đảo dòng quyết định
      if (g.loai === LOAI_KY_VONG) { daoKyVong(p, g); continue; }
      const x = ds.find((y) => y.g === g)!;
      const dsEm = [...new Set(x.ghiDanh.map((e) => e.student_id as number))];
      /* PR-18 (K4-20): lớp em đang ở (lớp đích của lần chuyển) TRƯỚC khi đảo — Lịch sử ghi "Lớp: MB FT 998 → MB FT 997", không "trống → …". Một câu mỗi bản ghi. */
      const lopDang = new Map((conn.prepare(`SELECT student_id, class_id FROM enrollments WHERE status = 'active' AND student_id IN (SELECT value FROM json_each(?))`)
        .all(JSON.stringify(dsEm)) as { student_id: number; class_id: number }[]).map((r) => [r.student_id, r.class_id]));
      /* Đề xuất mới gửi ở lớp vừa rời (lớp đích) tự đóng trước — mỗi HV một đề xuất chờ. */
      if (x.deXuat.length) dongDeXuatCho(x.deXuat.map((y) => y.doi_tuong_id), p.userId);
      const giu = giuLanDaBao(x.g);
      daoLai(conn, giu.g, p.userId);
      giu.sauDao();
      goTinDeXuat(x.deXuat);
      traAdminChuyen((JSON.parse(g.du_lieu) as { bang: string; truoc: any[] }[]).filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => m.truoc.filter((l) => l.trang_thai === 'cho').map((l) => l.id as number)), p.userId);   // N569
      /* Hẹn Tạm dừng / Kết thúc học chờ lại: ai mất tin hẹn chưa đọc vì lần này thì có lại. */
      baoHenNghi((JSON.parse(g.du_lieu) as { bang: string; truoc: any[] }[]).filter((m) => m.bang === 'lenh_chuyen_lop').flatMap((m) => m.truoc.filter((l) => l.trang_thai === 'cho' && laNghi(l.huong)).map((l) => l.id as number)), p.userId);
      /* Lịch sử sửa của TỪNG em thấy lần Hoàn tác. */
      for (const em of dsEm) {
        writeAudit({ actorUserId: p.userId, action: 'student.transfer', entityType: 'student', entityId: em,
          ...(lopDang.has(em) ? { before: { classId: lopDang.get(em) } } : {}), after: { classId: x.lopNguon, _hoan: true, _nguon: 'Hoàn tác chuyển ngay' } });
      }
    }
    /* Việc Trao đổi với PH về lớp, tuần cũ: tin "Cập nhật" của lần chuyển gỡ, người giữ đã đọc nó thì có tin ghi lại lớp, tuần cũ (`baoDoiLich`). */
    suaTinBaoPh(ds.flatMap((x) => (JSON.parse(x.g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.bang === 'viec_bao_ph' && m.k === 'sua')
      .flatMap((m) => m.truoc.filter((d, i) => d.trang_thai === 'mo' && d.lenh_mau !== m.sau[i].lenh_mau).map((d) => d.id as number))), demoToday());
    boDongLuot({ hv: ds.flatMap((x) => x.lucLuu) });   // N295 ㉕ · Đợt 61: chốt cả lớp cũng gỡ tin lượt ("Bàn giao · Chuyển lớp · n HV"), một lần cho mọi lô
    /* BAOPH-0 (lộ ra khi em có việc Trao đổi với PH mới): người theo dõi nguồn `gvcn` của việc còn mở về GVCN lớp cũ — tính lại sau khi đảo (như Hoàn tác phân công). */
    if (ds.length) theoGvcnHienTai([...new Set(ds.flatMap((x) => x.ghiDanh.map((e) => e.student_id as number)))], true);
    /* N215 (rà PTA #2897): lớp cũ đã kết thúc (trước N229: tự kết thúc lúc chuyển) rồi mở lại do đảo — bản chụp chỉ gồm em được chuyển, nên Trao đổi với PH của em Tạm dừng
       rút vì lớp kết thúc hồi theo lớp (cùng đường Mở lại lớp). Chỉ khi có lớp thật sự mở lại (không thêm câu cho lần Hoàn tác thường). */
    const moLai = [...new Set(ds.flatMap((x) => x.lopMoLai))];
    if (moLai.length) hoiBaoPhRoiLop(moLai);
    return { lopId: ds[0]?.lopNguon ?? lopTuanSau };
  });
}
