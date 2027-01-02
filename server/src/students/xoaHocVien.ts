/**
 * ⋮ HỒ SƠ HV › XOÁ HỌC VIÊN (PR-XOA, đặc tả 2026-09-24 §1) — Quản lý / Quản trị của em (`cycle.edit` theo phạm vi em, OV-12a chủ SP 14/10; trước đây chỉ
 * Quản trị), kiểm ở MÁY CHỦ. Chọn nhiều › Xoá (`hangLoat.ts`) đi qua đúng hàm này, mỗi em một request.
 *
 * Xoá HẲN mọi dòng gắn em, trực tiếp và gián tiếp, trong MỘT giao dịch: lỗi ở bất kỳ câu nào → cuộn lại, không dòng nào mất,
 * không tệp nào mất. Q-RL2b: tệp trong kho GIỮ (thùng rác 30 ngày) — `donThungRac` xoá khi quá hạn.
 *
 * DANH SÁCH BẢNG VIẾT CỨNG (Q6): dựng từ `PRAGMA foreign_key_list` lúc chạy là 62 câu mỗi lần trên Turso. Phép kiểm
 * `xoaDuLieu.tests.ts` (X1, X2, X4) dựng lại đồ thị từ PRAGMA và ĐỎ khi một bảng mới trỏ tới học viên mà mảng dưới đây quên.
 *
 * GOM THEO TẬP (Turso): mỗi câu xoá cả một tập bằng `WHERE … IN (SELECT …)`, tham số có tên `?1` — số câu cố định, không đổi theo
 * số lượt Test / Case của em. Thứ tự con → cha. Giữ lại: `audit_logs` cũ (Q1), `tasks` (chỉ gỡ liên kết, Q3), mã HV không tái dùng (Q8),
 * lớp của em không tự kết thúc (Q9).
 */
import { db, tx } from '../db.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { HttpError, notFound, loi } from '../util.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { boDongLuot } from '../classes/tinLuotChuyen.ts';
import { BoChup, ghiThungRac } from '../platform/thungRac.ts';
import { conLaiMs } from '../platform/hanGio.ts';
import { dongBoViecChinh, dungViecChinhLenh } from '../worklist/tuyenChinh.ts';
import { LO_LENH_SQL } from '../worklist/hieuLuc.ts';
import { DAU_ADMIN, DAU_GVCN } from '../worklist/tuyenLe.ts';
import { TIN_ADMIN_SQL } from '../worklist/viecAdmin.ts';
import { dongBoKhungChuyenLop } from '../classes/lienPhongBan.ts';

const CHI_QL = 'Chỉ Head của học viên này hoặc Quản trị hệ thống mới xoá được học viên.';

/** Bao đóng theo FK của `students` (41 bảng, PR-TK +2, PR-OV12g +1, OV-15c +1, SV-BAI-LOP +1, SV-YT-TVV +2, SV-S-EXPERT +1, UI-HO-SO-LOP +1, P9a XET-LAI +1) — phép kiểm X1 so bằng đúng với đồ thị dựng từ PRAGMA. */
export const BANG_CUA_HOC_VIEN: readonly string[] = [
  'students', 'hv_tvv_da_giu', 'enrollments', 'learning_cycles', 'lo_trinh_tiep_theo', 'lo_trinh_nhap', 'journey_events', 'teacher_estimates', 'cycle_target_revisions',
  'assessment_attempts', 'assessment_scores', 'attempt_skills', 'attempt_skill_skips', 'attempt_schedule_history', 'skill_move_requests',
  'sos_cases', 'case_interventions', 'case_followups', 'case_intervention_revisions', 'case_issues', 'case_sources', 'case_milestones',
  'sos_case_history', 'case_signals', 'task_students', 'task_case_links', 'khung_lap_hv',
  'violations', 'violation_history', 'discipline_measures', 'measure_violations', 'sos_coordination_actions',
  'yeu_cau_duyet', 'y_thuc_khai_bac', 'mini_test', 'lenh_chuyen_lop', 'ban_giao_mon', 'ket_qua_huy',
  'ban_chup_lo_trinh', 'ban_chup_luot', 'case_followup_buoi', 'gop_y_tuan', 'ghi_chu_lich_thi', 'bai_tren_lop', 'viec_bao_ph', 'viec_bao_ph_lan', 's_expert', 'danh_gia_dau_ra', 'xet_lai_lo_trinh',
  'ban_giao_gv_em',   // PR-B: góp ý bàn giao đổi GV của em
  'bao_cao_ph',   // BAO-CAO-PH: báo cáo gửi phụ huynh của em
  'bao_cao_ph_bo_em',   // BO-BAO-CAO-PH: đợt em không cần báo cáo PH
  'bao_cao_ph_ls',   // N172: lịch sử sửa báo cáo PH của em
  'bao_cao_ph_nguoi',   // Đợt 32b: người viết riêng của em
  'tinh_hinh_hoc_tap',   // TINH-HINH: tình hình học tập GV ↔ TVV của em
  'viec_xu_ly',   // BAOPH-0 (4.6): khối giao việc Xử lý vi phạm của em
  'thi_that_lich_su',   // HOC-TIEP: KQ thi thật lần trước của lộ trình Học tiếp
  'meeting_phan',   // GV-1: hai phần Meeting CX / GĐCN (Xếp lịch họp · Kết quả meeting) của hành động phối hợp của em
  'vi_pham_tra_lai',   // TL-1: yêu cầu trả lại vi phạm / lần xử lý của em
  'viec_sos_cha',   // N91: việc chính "SOS · {HV}" (hạn gia hạn · Hoàn thành) của lượt của HV
];

/** Dòng của NGƯỜI KHÁC trỏ vào dữ liệu của em (Q5) — đặt NULL, không xoá. Cả ba cột cho phép NULL. */
export const CANH_NULL: readonly string[] = ['sos_cases.previous_case_id', 'case_followups.evidence_attempt_id', 'tasks.source_sos_case_id', 'viec_khoa.hv_id'];

// ---------------------------------------------------------------- các tập (SQL con, tham số ?1)
const Y = 'SELECT id FROM learning_cycles WHERE student_id = ?1';
const A = `SELECT id FROM assessment_attempts WHERE student_id = ?1 OR cycle_id IN (${Y})`;
const C = `SELECT id FROM sos_cases WHERE student_id = ?1 OR attempt_id IN (${A}) OR cycle_id IN (${Y})`;
const I = `SELECT id FROM case_interventions WHERE case_id IN (${C})`;
const F = `SELECT id FROM case_followups WHERE case_id IN (${C}) OR intervention_id IN (${I})`;
const G = `SELECT id FROM case_signals WHERE student_id = ?1 OR case_id IN (${C}) OR attempt_id IN (${A}) OR cycle_id IN (${Y})`;
const V = `SELECT id FROM violations WHERE student_id = ?1 OR cycle_id IN (${Y})`;
const M = `SELECT id FROM discipline_measures WHERE student_id = ?1 OR cycle_id IN (${Y})`;
const X = `SELECT id FROM sos_coordination_actions WHERE student_id = ?1 OR attempt_id IN (${A})`;
const R = `SELECT id FROM skill_move_requests WHERE attempt_id IN (${A})`;
const Q = 'SELECT id FROM yeu_cau_duyet WHERE hoc_vien_id = ?1';
/** LPB-0: lệnh chuyển lớp của em (dòng em trong việc BPXL Nhận thông tin). */
const LE = `SELECT id FROM lenh_chuyen_lop WHERE student_id = ?1 OR tu_yeu_cau_id IN (${Q})`;

/** LPB-1 (N73 ⑤): việc khung của em (id = lộ trình · em · mốc PA) theo khoá mềm (loại, id) — dọn TRƯỚC khi xoá lộ trình / Case (tập id đọc từ chúng). */
const VIEC_KHUNG_EM = (loai: string, id: string) => `((${loai} IN ('chot_ngay_thi', 'buoc_tiep', 'thi_that') AND ${id} IN (${Y}))
      OR (${loai} = 'bo_sung_ho_so' AND ${id} = ?1) OR (${loai} = 'xep_lich_mt' AND ${id} IN (${I})))`;
/** Nhánh `CASE bang` (bảng phụ → loại) cho bản ghi đảo giao việc của khung việc. */
const BANG_KHUNG_EM = `WHEN 'viec_chot_ngay_thi' THEN 'chot_ngay_thi' WHEN 'viec_buoc_tiep' THEN 'buoc_tiep' WHEN 'viec_thi_that' THEN 'thi_that'
      WHEN 'viec_bo_sung_ho_so' THEN 'bo_sung_ho_so' WHEN 'viec_xep_lich_mt' THEN 'xep_lich_mt'`;

/** GV-1: việc của em theo khoá mềm (loại, id) — người theo dõi, lịch sử giao, lịch sử hạn, bản ghi đảo giao việc. */
export const VIEC_CUA_EM = (loai: string, id: string) => `((${loai} = 'bao_ph' AND ${id} IN (SELECT id FROM viec_bao_ph WHERE student_id = ?1 OR measure_id IN (${M}) OR bao_lai_cua IN (${M})))
      OR (${loai} = 'phoi_hop' AND ${id} IN (${X})) OR (${loai} = 'tinh_hinh' AND ${id} IN (SELECT id FROM tinh_hinh_hoc_tap WHERE student_id = ?1))
      OR (${loai} = 'meeting' AND ${id} IN (SELECT id FROM meeting_phan WHERE student_id = ?1 OR phoi_hop_id IN (${X}) OR xu_ly_id IN (${M})))
      OR (${loai} = 'sos' AND ${id} IN (${A}))   -- N91: việc chính SOS (ref = id lượt) — mô tả, lịch sử
      OR (${loai} = 'tra_lai' AND ${id} IN (SELECT id FROM vi_pham_tra_lai WHERE student_id = ?1 OR violation_id IN (${V}) OR measure_id IN (${M})))
      OR ${VIEC_KHUNG_EM(loai, id)})`;   // LPB-1

/** Tệp đính kèm theo liên kết mềm `owner_type/owner_id` (không có FK). `unit_report` không thuộc học viên. */
const DK_TEP = `(owner_type = 'sos_case' AND owner_id IN (${C}))
  OR (owner_type = 'case_intervention' AND owner_id IN (${I}))
  OR (owner_type = 'violation' AND owner_id IN (${V}))
  OR (owner_type = 'discipline_measure' AND owner_id IN (${M}))
  OR (owner_type = 'sos_coordination_action' AND owner_id IN (${X}))
  OR (owner_type LIKE 'gv\\_%' ESCAPE '\\' AND ${VIEC_CUA_EM('substr(owner_type, 4)', 'owner_id')})   -- N244: ảnh Mô tả / Kết quả của việc của HV
  OR (owner_type = 'task_comment' AND owner_id IN (SELECT id FROM viec_binh_luan WHERE ${VIEC_CUA_EM('loai', 'ref_id')} OR (loai = 'case' AND ref_id IN (${C}))))`;

/** Thông báo theo liên kết mềm `entity_type/entity_id` (Q2). `nhac_viec` (entity_id NULL) giữ. */
const DK_THONG_BAO = `(entity_type = 'student' AND entity_id = ?1)
  OR (entity_type = 'assessment_attempt' AND entity_id IN (${A}))
  OR (entity_type = 'sos_case' AND entity_id IN (${C}))
  OR (entity_type = 'case_signal' AND entity_id IN (${G}))
  OR (entity_type = 'discipline_measure' AND entity_id IN (${M}))
  OR (entity_type = 'skill_move_requests' AND entity_id IN (${R}))
  OR (entity_type = 'case_intervention' AND entity_id IN (${I}))
  OR (entity_type = 'violation' AND entity_id IN (${V}))
  OR (entity_type = 'sos_coordination_action' AND entity_id IN (${X}))
  OR (entity_type = 'yeu_cau_duyet' AND entity_id IN (${Q}))
  OR (entity_type = 'viec_bao_ph' AND entity_id IN (SELECT id FROM viec_bao_ph WHERE student_id = ?1))`;

/**
 * THỨ TỰ CON → CHA trong `tx`. Tập được tính LẠI ở từng câu, nên một câu chỉ được dùng tập của bảng CHƯA xoá (ví dụ mọi câu dùng C
 * đứng trước câu xoá `sos_cases`). `attachments#tep` là câu ĐỌC khoá tệp để xoá trong kho sau khi chốt.
 */
export const CAU_XOA_HOC_VIEN: readonly { bang: string; sql: string }[] = [
  /* cắt vòng learning_cycles ↔ assessment_attempts */
  { bang: 'learning_cycles', sql: 'UPDATE learning_cycles SET baseline_attempt_id = NULL, outcome_attempt_id = NULL WHERE student_id = ?1' },
  /* Q5: dòng của em khác trỏ vào dữ liệu của em → NULL */
  { bang: 'sos_cases', sql: `UPDATE sos_cases SET previous_case_id = NULL WHERE previous_case_id IN (${C}) AND id NOT IN (${C})` },
  { bang: 'case_followups', sql: `UPDATE case_followups SET evidence_attempt_id = NULL WHERE evidence_attempt_id IN (${A}) AND id NOT IN (${F})` },
  { bang: 'tasks', sql: `UPDATE tasks SET source_sos_case_id = NULL WHERE source_sos_case_id IN (${C})` },
  /* Đợt 3 · Việc 7: dòng nhắc nhớ HV (`viec_khoa.hv_id`) — giữ dòng (theo dõi / Mô tả của dòng khác khoá), bỏ HV và tên việc mang tên HV; chụp → khôi phục em thì về. */
  { bang: 'viec_khoa', sql: 'UPDATE viec_khoa SET hv_id = NULL, nhan = NULL WHERE hv_id = ?1' },
  /* liên kết mềm */
  { bang: 'attachments#tep', sql: `SELECT url FROM attachments WHERE kind = 'file' AND (${DK_TEP})` },
  { bang: 'attachments', sql: `DELETE FROM attachments WHERE ${DK_TEP}` },
  { bang: 'notifications', sql: `DELETE FROM notifications WHERE ${DK_THONG_BAO}` },
  /* PR-CT: quyết định chuyển lớp + dòng bàn giao của em (lệnh trỏ thẻ Chờ duyệt nên xoá TRƯỚC thẻ) */
  /* GV-1: người theo dõi + lịch sử giao của việc của em (khoá mềm loai / ref_id, không khoá ngoại) — trước các bảng việc (câu con đọc chúng). LPB-1: trước lộ trình / Case (khung việc đọc id từ chúng). */
  /* VH-1b (N62): + mô tả của việc (khoá mềm loai / ref_id) — id việc dùng lại không thừa hưởng mô tả của em đã xoá. */
  ...([['viec_theo_doi', 'ref_id'], ['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'], ['viec_ten', 'ref_id'], ['viec_han_gio', 'ref_id'], ['viec_binh_luan', 'ref_id'], ['viec_ket_qua', 'ref_id'], ['viec_khan', 'ref_id']] as const).map(([bang, cot]) => ({ bang, sql: `DELETE FROM ${bang} WHERE ${VIEC_CUA_EM('loai', cot)}` })),
  /* GV-1: bản ghi đảo "giao việc" của việc của em (Hoàn tác đổi người) — không còn việc để đảo. */
  { bang: 'ghi_dao', sql: `DELETE FROM ghi_dao WHERE loai = 'giao_viec' AND ${VIEC_CUA_EM(`CASE bang WHEN 'viec_bao_ph' THEN 'bao_ph' WHEN 'sos_coordination_actions' THEN 'phoi_hop' WHEN 'tinh_hinh_hoc_tap' THEN 'tinh_hinh' WHEN 'meeting_phan' THEN 'meeting' WHEN 'vi_pham_tra_lai' THEN 'tra_lai' ${BANG_KHUNG_EM} END`, 'doi_tuong_id')}` },
  /* Rà PTA #2280: việc con của khung việc của em — cha_id NULL (giữ cha_loai: không lên bảng Vận hành), id lộ trình / em dùng lại không thừa hưởng.
     PTA 02/12 (sau #2432): MỌI việc của em (`VIEC_CUA_EM` ⊇ khung) — cả việc con tay của việc chính SOS (cha_loai 'sos', id = lượt) và của Trao đổi với PH / Phối hợp…;
     chụp vào thùng rác như câu khác → khôi phục em thì việc con gắn lại. */
  { bang: 'tasks', sql: `UPDATE tasks SET cha_id = NULL WHERE ${VIEC_CUA_EM('cha_loai', 'cha_id')}` },
  { bang: 'viec_chot_ngay_thi', sql: `DELETE FROM viec_chot_ngay_thi WHERE id IN (${Y})` },
  { bang: 'viec_buoc_tiep', sql: `DELETE FROM viec_buoc_tiep WHERE id IN (${Y})` },
  { bang: 'viec_thi_that', sql: `DELETE FROM viec_thi_that WHERE id IN (${Y})` },
  { bang: 'viec_bo_sung_ho_so', sql: 'DELETE FROM viec_bo_sung_ho_so WHERE id = ?1' },
  { bang: 'viec_xep_lich_mt', sql: `DELETE FROM viec_xep_lich_mt WHERE id IN (${I})` },
  { bang: 'xet_lai_lo_trinh', sql: `DELETE FROM xet_lai_lo_trinh WHERE student_id = ?1 OR lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id = ?1 OR tu_yeu_cau_id IN (${Q})) OR lenh_moi_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id = ?1 OR tu_yeu_cau_id IN (${Q}))` },   // P9a XET-LAI
  { bang: 'ban_giao_gv_em', sql: 'DELETE FROM ban_giao_gv_em WHERE student_id = ?1' },   // PR-B: góp ý bàn giao đổi GV (việc của lớp giữ)
  { bang: 'ban_giao_mon', sql: `DELETE FROM ban_giao_mon WHERE lenh_id IN (SELECT id FROM lenh_chuyen_lop WHERE student_id = ?1 OR tu_yeu_cau_id IN (${Q}))` },
  /* LPB-0: dòng em trong việc BPXL Nhận thông tin (liên kết mềm tới lệnh) — việc của lớp giữ; hết em thì không hiện ở Công việc. */
  { bang: 'viec_nhan_tin_dong', sql: `DELETE FROM viec_nhan_tin_dong WHERE lenh_id IN (${LE})` },
  /* Rà PTA #2777 (2): việc chính Chuyển lớp của lệnh (khoá = id lệnh, không AUTOINCREMENT) — gỡ khoá tuyến (đã Dừng hẳn ở `xoaHocVien`) để lệnh mới dùng lại
     id không mở lại việc cũ mang tên HV đã xoá; việc giữ lại như việc thường (Q3). Chụp thùng rác → khôi phục HV thì khoá về. */
  /* N178: việc "Trao đổi với PH · kết luận FT" khoá = id HV — gỡ khoá cùng lý do. */
  { bang: 'tasks', sql: `UPDATE tasks SET tuyen_loai = NULL, tuyen_khoa = NULL WHERE (tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN (${LE})) OR (tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?1)` },
  { bang: 'lenh_chuyen_lop', sql: `DELETE FROM lenh_chuyen_lop WHERE student_id = ?1 OR tu_yeu_cau_id IN (${Q})` },
  /* PR-DUYET: thẻ Chờ duyệt của em (đối tượng là PA/đề nghị dời/lộ trình của em — xoá cùng em) */
  { bang: 'yeu_cau_duyet', sql: 'DELETE FROM yeu_cau_duyet WHERE hoc_vien_id = ?1' },
  /* Case học thuật và mọi thứ treo dưới Case */
  { bang: 'task_case_links', sql: `DELETE FROM task_case_links WHERE case_id IN (${C})` },
  { bang: 'task_students', sql: `DELETE FROM task_students WHERE student_id = ?1 OR case_id IN (${C}) OR intervention_id IN (${I})` },
  { bang: 'khung_lap_hv', sql: 'DELETE FROM khung_lap_hv WHERE student_id = ?1' },   // Đợt 98: việc lặp còn đó, các lần sau không kèm HV này
  { bang: 'case_intervention_revisions', sql: `DELETE FROM case_intervention_revisions WHERE case_id IN (${C}) OR intervention_id IN (${I}) OR followup_id IN (${F})` },
  { bang: 'case_followup_buoi', sql: `DELETE FROM case_followup_buoi WHERE followup_id IN (${F})` },   // OV-12h (CASCADE cũng xoá — ghi rõ cho phép kiểm bao đóng)
  { bang: 'case_followups', sql: `DELETE FROM case_followups WHERE id IN (${F})` },
  /*
   * `superseded_by` trỏ PA cùng Case — cùng câu nên FK (kiểm cuối câu) vẫn đúng. PA của Case KHÁC lỡ trỏ vào PA của em (dữ liệu lỗi) thì
   * theo luật bao đóng cũng thuộc em; con của nó chưa xoá nên FK hỏng → cả giao dịch lui, không mất gì.
   */
  { bang: 'case_interventions', sql: `DELETE FROM case_interventions WHERE case_id IN (${C}) OR superseded_by IN (${I}) OR moc_tu_luot IN (${A})` },
  { bang: 'case_issues', sql: `DELETE FROM case_issues WHERE case_id IN (${C})` },
  { bang: 'case_sources', sql: `DELETE FROM case_sources WHERE case_id IN (${C})` },
  { bang: 'sos_case_history', sql: `DELETE FROM sos_case_history WHERE case_id IN (${C})` },
  { bang: 'case_milestones', sql: `DELETE FROM case_milestones WHERE case_id IN (${C}) OR attempt_id IN (${A})` },
  { bang: 'case_signals', sql: `DELETE FROM case_signals WHERE id IN (${G})` },
  { bang: 'sos_cases', sql: `DELETE FROM sos_cases WHERE id IN (${C})` },
  /* Ý thức: vi phạm ↔ PA xử lý (Q4 — PA của em khác lỡ nối vi phạm của em: chỉ mất dòng nối) */
  { bang: 'meeting_phan', sql: `DELETE FROM meeting_phan WHERE student_id = ?1 OR phoi_hop_id IN (${X}) OR xu_ly_id IN (${M})` },   // GV-1: trước sos_coordination_actions · N282: + Meeting của lần xử lý
  { bang: 'viec_sos_cha', sql: `DELETE FROM viec_sos_cha WHERE attempt_id IN (${A})` },   // N91: trước assessment_attempts
  { bang: 'viec_xu_ly', sql: `DELETE FROM viec_xu_ly WHERE id = ?1 OR student_id = ?1` },   // BAOPH-0 (4.6)
  { bang: 'vi_pham_tra_lai', sql: `DELETE FROM vi_pham_tra_lai WHERE student_id = ?1 OR violation_id IN (${V}) OR measure_id IN (${M})` },   // TL-1: trước vi phạm / lần xử lý
  /* SV-YT-TVV: việc Trao đổi với PH của em / của lần xử lý của em (+ lịch sử ghi) trước lần xử lý */
  { bang: 'viec_bao_ph_lan', sql: `DELETE FROM viec_bao_ph_lan WHERE viec_id IN (SELECT id FROM viec_bao_ph WHERE student_id = ?1 OR measure_id IN (${M}) OR bao_lai_cua IN (${M}))` },
  { bang: 'viec_bao_ph', sql: `DELETE FROM viec_bao_ph WHERE student_id = ?1 OR measure_id IN (${M}) OR bao_lai_cua IN (${M})` },
  /* TINH-HINH: sau việc TVV (viec_bao_ph.tinh_hinh_id trỏ vào đây, không khoá ngoại) */
  { bang: 'tinh_hinh_hoc_tap', sql: `DELETE FROM tinh_hinh_hoc_tap WHERE student_id = ?1` },
  { bang: 'measure_violations', sql: `DELETE FROM measure_violations WHERE violation_id IN (${V}) OR measure_id IN (${M})` },
  { bang: 'violation_history', sql: `DELETE FROM violation_history WHERE violation_id IN (${V})` },
  { bang: 'discipline_measures', sql: `DELETE FROM discipline_measures WHERE id IN (${M}) OR thay_cho IN (${M})` },   // N159 x4: thay_cho trỏ lần cũ CÙNG em — một câu, FK kiểm cuối câu
  { bang: 'violations', sql: `DELETE FROM violations WHERE id IN (${V})` },
  { bang: 'sos_coordination_actions', sql: `DELETE FROM sos_coordination_actions WHERE id IN (${X})` },
  /* PR-LT2b: Mini Test trỏ lộ trình + bài Cuối khoá của em */
  { bang: 'mini_test', sql: `DELETE FROM mini_test WHERE student_id = ?1 OR cycle_id IN (${Y}) OR tu_attempt_id IN (${A})` },
  /* lượt Test — PR-MTa: kết quả MT đã huỷ do dời vượt (lượt bị vượt và lượt vượt đều của em) */
  { bang: 'ket_qua_huy', sql: `DELETE FROM ket_qua_huy WHERE attempt_id IN (${A}) OR vuot_boi_attempt_id IN (${A})` },
  { bang: 'skill_move_requests', sql: `DELETE FROM skill_move_requests WHERE attempt_id IN (${A})` },
  { bang: 'assessment_scores', sql: `DELETE FROM assessment_scores WHERE attempt_id IN (${A})` },
  { bang: 'attempt_skills', sql: `DELETE FROM attempt_skills WHERE attempt_id IN (${A})` },
  { bang: 'attempt_skill_skips', sql: `DELETE FROM attempt_skill_skips WHERE attempt_id IN (${A})` },
  { bang: 'attempt_schedule_history', sql: `DELETE FROM attempt_schedule_history WHERE attempt_id IN (${A})` },
  { bang: 'teacher_estimates', sql: `DELETE FROM teacher_estimates WHERE student_id = ?1 OR cycle_id IN (${Y})` },
  { bang: 'journey_events', sql: `DELETE FROM journey_events WHERE student_id = ?1 OR cycle_id IN (${Y})` },
  /* Đợt 55b: chỉ chụp dòng sổ đã dời hạn (hạn gốc không tính lại được). Dòng khác đi theo MT (trigger `trg_attempt_xoa_so`), khôi phục thì tính lại (`khoiPhucRac`). */
  { bang: 'nghia_vu', sql: `DELETE FROM nghia_vu WHERE khoa IN (SELECT n.khoa FROM (${A}) a JOIN nghia_vu n ON n.khoa >= 'bai:' || a.id || ':' AND n.khoa < 'bai:' || a.id || ';') AND han_goc IS NOT han` },
  { bang: 'assessment_attempts', sql: `DELETE FROM assessment_attempts WHERE id IN (${A})` },
  /* lộ trình, lớp, em */
  { bang: 'y_thuc_khai_bac', sql: `DELETE FROM y_thuc_khai_bac WHERE student_id = ?1 OR chuoi_cycle_id IN (${Y})` },
  { bang: 'cycle_target_revisions', sql: `DELETE FROM cycle_target_revisions WHERE cycle_id IN (${Y})` },
  { bang: 'lo_trinh_tiep_theo', sql: 'DELETE FROM lo_trinh_tiep_theo WHERE student_id = ?1' },
  { bang: 'lo_trinh_nhap', sql: 'DELETE FROM lo_trinh_nhap WHERE student_id = ?1' },   // OV-3b
  /* PR-TK: bản chụp lộ trình (bảng dòng lượt trước, bảng chính sau) — đứng trước learning_cycles / students */
  { bang: 'ban_chup_luot', sql: `DELETE FROM ban_chup_luot WHERE ban_chup_id IN (SELECT id FROM ban_chup_lo_trinh WHERE student_id = ?1 OR cycle_id IN (${Y}))` },
  { bang: 'ban_chup_lo_trinh', sql: `DELETE FROM ban_chup_lo_trinh WHERE student_id = ?1 OR cycle_id IN (${Y})` },
  { bang: 'thi_that_lich_su', sql: `DELETE FROM thi_that_lich_su WHERE student_id = ?1 OR cycle_id IN (${Y})` },   // HOC-TIEP
  { bang: 'gop_y_tuan', sql: 'DELETE FROM gop_y_tuan WHERE student_id = ?1' },   // PR-OV12g
  { bang: 'bai_tren_lop', sql: 'DELETE FROM bai_tren_lop WHERE student_id = ?1' },   // SV-BAI-LOP
  { bang: 's_expert', sql: 'DELETE FROM s_expert WHERE student_id = ?1' },   // SV-S-EXPERT
  { bang: 'danh_gia_dau_ra', sql: 'DELETE FROM danh_gia_dau_ra WHERE student_id = ?1' },   // UI-HO-SO-LOP
  { bang: 'bao_cao_ph', sql: 'DELETE FROM bao_cao_ph WHERE student_id = ?1' },   // BAO-CAO-PH
  { bang: 'bao_cao_ph_bo_em', sql: 'DELETE FROM bao_cao_ph_bo_em WHERE student_id = ?1' },   // BO-BAO-CAO-PH
  { bang: 'bao_cao_ph_ls', sql: 'DELETE FROM bao_cao_ph_ls WHERE student_id = ?1' },   // N172
  { bang: 'bao_cao_ph_nguoi', sql: 'DELETE FROM bao_cao_ph_nguoi WHERE student_id = ?1' },   // Đợt 32b
  { bang: 'ghi_chu_lich_thi', sql: `DELETE FROM ghi_chu_lich_thi WHERE student_id = ?1 OR cycle_id IN (${Y})` },   // OV-15c
  { bang: 'enrollments', sql: 'DELETE FROM enrollments WHERE student_id = ?1' },
  { bang: 'learning_cycles', sql: 'DELETE FROM learning_cycles WHERE student_id = ?1' },
  /* Đợt 76a (N582): TVV đã từng phụ trách. Dòng của TVV đang phụ trách do trigger xoá, và trigger tạo lại khi khôi phục (chụp nữa thì trùng khoá). */
  { bang: 'hv_tvv_da_giu', sql: 'DELETE FROM hv_tvv_da_giu WHERE student_id = ?1 AND user_id IS NOT (SELECT consultant_user_id FROM students WHERE id = ?1)' },
  { bang: 'students', sql: 'DELETE FROM students WHERE id = ?1' },
];

/**
 * Hàm Netlify bị cắt ở 10 s (Q7): 37 câu × tới ~100 ms trên Turso ≈ 4 s. `tx` tự chặn khi còn < 2,5 s là chưa đủ cho việc dài
 * này — còn ít hơn chừng này thì không bắt đầu xoá.
 */
export const XOA_CAN_CON_MS = 7_000;   // Q-RL2b: chụp vào thùng rác (đa số câu DELETE … RETURNING, vài câu SELECT trước) — thêm 1 s

/** "Những gì sẽ mất" — đúng thứ tự hiển thị của panel. */
const LOAI_MAT: { khoa: string; nhan: string; sql: string }[] = [
  { khoa: 'luotTest', nhan: 'Lượt Test', sql: `SELECT COUNT(*) FROM (${A})` },
  { khoa: 'diem', nhan: 'Điểm đã nhập', sql: `SELECT COUNT(*) FROM assessment_scores WHERE attempt_id IN (${A})` },
  { khoa: 'caseHocThuat', nhan: 'Case học thuật', sql: `SELECT COUNT(*) FROM (${C})` },
  { khoa: 'paHocThuat', nhan: 'PA học thuật', sql: `SELECT COUNT(*) FROM (${I})` },
  { khoa: 'ghiKetQua', nhan: 'Kết quả PA', sql: `SELECT COUNT(*) FROM (${F})` },
  { khoa: 'tinHieu', nhan: 'Case chờ xác nhận nguyên nhân', sql: `SELECT COUNT(*) FROM (${G})` },
  { khoa: 'viPham', nhan: 'Vi phạm', sql: `SELECT COUNT(*) FROM (${V})` },
  { khoa: 'paXuLy', nhan: 'Lần xử lý', sql: `SELECT COUNT(*) FROM (${M})` },
  { khoa: 'phoiHop', nhan: 'Phối hợp SOS', sql: `SELECT COUNT(*) FROM (${X})` },
  { khoa: 'tep', nhan: 'Tệp, liên kết đính kèm', sql: `SELECT COUNT(*) FROM attachments WHERE ${DK_TEP}` },
  { khoa: 'thongBao', nhan: 'Thông báo', sql: `SELECT COUNT(*) FROM notifications WHERE ${DK_THONG_BAO}` },
  { khoa: 'lopTungHoc', nhan: 'Lớp từng học', sql: 'SELECT COUNT(*) FROM enrollments WHERE student_id = ?1' },
];
/** Công việc (của Quản lý) nối tới em hoặc Case của em — GIỮ lại, chỉ bỏ liên kết (Q3). */
const CONG_VIEC_NOI = `SELECT COUNT(*) FROM (
  SELECT task_id FROM task_students WHERE student_id = ?1 OR case_id IN (${C}) OR intervention_id IN (${I})
  UNION SELECT task_id FROM task_case_links WHERE case_id IN (${C})
  UNION SELECT id FROM tasks WHERE source_sos_case_id IN (${C}))`;
/** MỘT câu đếm cho cả xem trước và `soDong` của audit. */
const CAU_DEM = `SELECT ${LOAI_MAT.map((l) => `(${l.sql}) AS ${l.khoa}`).join(', ')}, (${CONG_VIEC_NOI}) AS congViec`;
/** OV-12a: cùng câu cho CẢ TẬP em (Chọn nhiều › Xoá) — `?1` là mảng JSON id, mọi `= ?1` thành `IN (json_each)`: một câu, một tham số (Turso). */
const CAU_DEM_NHIEU = CAU_DEM.replaceAll('= ?1', 'IN (SELECT value FROM json_each(?1))');
/** "Những gì sẽ mất" của nhiều em gộp lại — chỉ loại > 0, thứ tự như `LOAI_MAT`. */
export function matNhieuEm(ids: number[]): { nhan: string; so: number }[] {
  if (!ids.length) return [];
  const r = db().prepare(CAU_DEM_NHIEU).get(JSON.stringify(ids)) as Record<string, number>;
  return LOAI_MAT.map((l) => ({ nhan: l.nhan, so: Number(r[l.khoa] ?? 0) })).filter((x) => x.so > 0);
}

export type XemXoaHocVien = {
  id: number; ma: string; ten: string; lop: string | null; email: string | null; dangHoc: boolean;
  /** Lớp gần nhất của em — xoá xong web về hồ sơ lớp này (G5-12: "Quay lại về đúng nguồn"). */ lopId: number | null;
  /** Chỉ loại > 0, thứ tự như `LOAI_MAT`. */
  mat: { khoa: string; nhan: string; so: number }[];
  congViecGoLienKet: number;
};

type Em = { id: number; student_code: string; full_name: string; email: string | null; status: string; lop: string | null; lop_dang_hoc: number;
  branch_id: number | null; lop_id: number | null };

function docEm(sid: number): Em {
  const s = db().prepare(
    `SELECT s.id, s.student_code, s.full_name, s.email, s.status, s.branch_id,
            (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id
              WHERE e.student_id = s.id AND e.status IN ('active','paused') ORDER BY e.id DESC LIMIT 1) AS lop,
            (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id ORDER BY (e.status IN ('active','paused')) DESC, e.id DESC LIMIT 1) AS lop_id,
            EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active') AS lop_dang_hoc
       FROM students s WHERE s.id = ?1`,
  ).get(sid) as Em | undefined;
  if (!s) throw notFound('Học viên đã bị xoá hoặc không tồn tại.');
  return s;
}

function demMat(sid: number): { soDong: Record<string, number>; congViec: number } {
  const r = db().prepare(CAU_DEM).get(sid) as Record<string, number>;
  const soDong: Record<string, number> = {};
  for (const l of LOAI_MAT) soDong[l.khoa] = Number(r[l.khoa] ?? 0);
  return { soDong, congViec: Number(r.congViec ?? 0) };
}

/** GET /students/:id/xoa — bảng "những gì sẽ mất" cho panel (2 câu). Quản lý / Quản trị của em. */
export function xemXoaHocVien(p: Principal, studentId: number): XemXoaHocVien {
  const s = docEm(studentId);   // OV-12a: em đã bị xoá → 404 trước (quyền theo phạm vi em cần em còn tồn tại)
  require_(p, PERMISSIONS.CYCLE_EDIT, { studentId }, CHI_QL);
  const { soDong, congViec } = demMat(studentId);
  return {
    id: s.id, ma: s.student_code, ten: s.full_name, lop: s.lop ?? null, lopId: s.lop_id ?? null, email: s.email || null,   // VN-1: phân biệt em trùng tên
    dangHoc: s.status === 'active' && !!s.lop_dang_hoc,
    mat: LOAI_MAT.filter((l) => soDong[l.khoa] > 0).map((l) => ({ khoa: l.khoa, nhan: l.nhan, so: soDong[l.khoa] })),
    congViecGoLienKet: congViec,
  };
}

/**
 * POST /students/:id/xoa — xoá MỘT em. Rà 11/11 G5-12: không còn gõ "XOÁ" (đã có Thùng rác 30 ngày + Hoàn tác — xác nhận chỉ khi hậu quả lớn);
 * Xoá nhiều em (`hangLoat`) vẫn gõ XOÁ. `maXacNhan` cũ vẫn nhận (bỏ qua).
 * Q-RL2b (N24 ②): mọi dòng sắp mất / bị NULL chụp vào thùng rác cùng giao dịch → Hoàn tác / Khôi phục 30 ngày; tệp trong kho giữ tới khi dọn.
 */
export function xoaHocVien(p: Principal, studentId: number, _input: { maXacNhan?: unknown; daKiemQuyen?: boolean; /** Hoàn tác thêm HV: việc của lô này do `dungTuyenLe` dừng và báo sau khi xoá hết. */ lo?: number } = {}): { ok: true; ma: string; soDong: Record<string, number>; thungRacId: number } {
  const s = docEm(studentId);   // OV-12a: em đã bị xoá → 404 trước
  /* R2 C5: Hoàn tác Thêm HV (`hoanTacNhap`) đã kiểm quyền thêm HV ở lớp của lô — người thêm bỏ được em mình vừa thêm. */
  if (!_input.daKiemQuyen) require_(p, PERMISSIONS.CYCLE_EDIT, { studentId }, CHI_QL);
  const chup = new BoChup(db());
  return tx(() => {
    const con = conLaiMs();
    if (con !== null && con < XOA_CAN_CON_MS) throw new HttpError(503, 'Máy chủ đang bận, chưa xoá gì. Thử lại sau ít phút.');
    const conn = db();
    const dem = demMat(studentId).soDong;
    /* LPB-0 (rà PTA #2266): việc BPXL Nhận thông tin còn mở mà em này là em cuối → đóng (hết em), TRƯỚC khi xoá dòng. N203 (C): chụp vào thùng rác —
       khôi phục em thì việc mở lại như cũ. */
    const hetEm = `trang_thai = 'mo' AND id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE lenh_id IN (${LE}))
        AND NOT EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = viec_nhan_tin.id AND COALESCE(d.mau, '') != 'x' AND d.lenh_id NOT IN (${LE}))`;
    chup.chupSua('viec_nhan_tin', hetEm, studentId);
    conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'het_em', bo_luc = ?2 WHERE ${hetEm}`).run(studentId, new Date().toISOString());
    /* N203 (C, N12): việc tay (không phải việc chính tuyến / việc con — chúng theo việc chính) còn mở CHỈ gắn em này → Dừng hẳn (không để việc mở mất tên HV, vẫn quá hạn); chụp → khôi phục em thì việc về như cũ. */
    /* N569: cả việc con "Admin nhận thông tin", "GVCN nhận thông tin" chỉ còn HV này; tin chưa đọc của chúng gỡ. Còn HV khác thì việc, tin tính lại theo các HV đó (dưới, sau khi xoá). */
    const viecTay = `progress NOT IN ('done', 'stopped') AND tuyen_loai IS NULL AND (parent_task_id IS NULL AND cha_loai IS NULL OR parent_task_id IS NOT NULL AND (title LIKE '${DAU_ADMIN}%' OR title LIKE '${DAU_GVCN}%')${_input.lo ? ` AND parent_task_id NOT IN (SELECT id FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ${Number(_input.lo)})` : ''}) AND id IN (SELECT task_id FROM task_students WHERE student_id = ?1)
        AND NOT EXISTS (SELECT 1 FROM task_students ts WHERE ts.task_id = tasks.id AND ts.student_id != ?1)`;
    const conLo = (conn.prepare(`SELECT DISTINCT x.id FROM lenh_chuyen_lop l JOIN lenh_chuyen_lop x ON x.id IN ${LO_LENH_SQL('l.id')} AND x.trang_thai != 'huy' WHERE l.id IN (${LE}) AND x.id NOT IN (${LE})`).all(studentId) as { id: number }[]).map((r) => r.id);
    chup.chay(`DELETE FROM notifications WHERE read_at IS NULL AND id IN (SELECT n.id FROM tasks t JOIN notifications n ON (n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;') OR (${TIN_ADMIN_SQL('n', 't.parent_task_id')})
        WHERE t.parent_task_id IS NOT NULL AND t.id IN (SELECT id FROM tasks WHERE ${viecTay}))`, studentId);
    chup.chupSua('tasks', viecTay, studentId);
    conn.prepare(`UPDATE tasks SET progress = 'stopped', stop_reason = 'Học viên đã bị xoá', review_on = NULL, updated_at = ?2 WHERE ${viecTay}`).run(studentId, new Date().toISOString());
    /* Rà PTA #2777 (2): việc chính Chuyển lớp còn mở của lệnh em → Dừng hẳn (máy) TRƯỚC khi gỡ khoá / xoá lệnh — không để lưới đêm đánh "tự xong". */
    /* N204 H1: khung một lần chuyển neo ở lệnh của em mà lô còn em khác → dời neo sang lệnh khác của lô (khung giữ cho các em còn lại; chụp → khôi phục em trả neo). Các em còn lại đã xong hết → khung tự xong ngay (dưới, sau khi xoá; N284 bỏ quét đêm). */
    const khac = `(SELECT MIN(x.id) FROM lenh_chuyen_lop x WHERE x.id IN ${LO_LENH_SQL('tasks.tuyen_khoa')} AND x.id NOT IN (${LE}))`;
    const neo = `tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN (${LE}) AND ${khac} IS NOT NULL`;
    chup.chupSua('tasks', neo, studentId);
    const neoMoi = (conn.prepare(`UPDATE tasks SET tuyen_khoa = ${khac} WHERE ${neo} RETURNING tuyen_khoa AS k`).all(studentId) as { k: number | string }[]).map((r) => Number(r.k));
    dungViecChinhLenh(LE, 'Học viên đã bị xoá', studentId);
    for (const c of CAU_XOA_HOC_VIEN) {
      if (c.bang === 'attachments#tep') {
        for (const r of conn.prepare(c.sql).all(studentId) as { url: string }[]) chup.tep.push(r.url);
        continue;
      }
      chup.chay(c.sql, studentId);
    }
    boDongLuot({ sid: studentId, tu: '' });   // N295 ㉕: tên HV trong tin một lượt chuyển lớp
    dongBoKhungChuyenLop(conLo, null);   // N569: việc, tin của Admin và tên việc chính theo các HV còn lại
    dongBoViecChinh({ lenh: neoMoi, boi: p.userId, dungLai: true });
    const thungRacId = ghiThungRac(conn, { loai: 'hoc_vien', doiTuongId: studentId, nhan: `${s.full_name} · ${s.student_code}${s.lop ? ` · ${s.lop}` : ''}`,
      classId: s.lop_id, branchId: s.branch_id, nguoi: p.userId, chup });
    writeAudit({
      actorUserId: p.userId, action: 'student.delete', entityType: 'student', entityId: studentId,
      entityLabel: `${s.full_name} · ${s.student_code}`,
      before: { ma: s.student_code, ten: s.full_name, lop: s.lop ?? null, trangThai: s.status },
      after: { soDong: dem, soTep: chup.tep.length, thungRacId },
    });
    return { ok: true as const, ma: s.student_code, soDong: dem, thungRacId };
  });
}
