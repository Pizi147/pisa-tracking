/**
 * QUẢN TRỊ HỆ THỐNG › TÀI KHOẢN › ⋯ › XOÁ TÀI KHOẢN (PR-XOA, đặc tả 2026-09-24 §3) — CHỈ Quản trị hệ thống, kiểm ở MÁY CHỦ.
 *
 *   Rà 11/11 G5-10 (luật "không khoá cứng, luôn khôi phục được"): MỌI lần xoá là xoá MỀM — khôi phục ở Tài khoản › Đã xoá, web có Hoàn tác.
 *   Chưa có DẤU VẾT không cần gõ lại email / họ tên (không hậu quả lớn); có dấu vết vẫn gõ lại. (Trước: chưa có dấu vết → xoá HẲN.)
 *   Xoá MỀM (Q11): khoá và ẩn — `status='deleted'`, `deleted_at`, tên thêm " (đã xoá)" (lịch sử mọi nơi tự ghi kèm),
 *                      email giải phóng `da-xoa-{id}@invalid` (tạo lại được tài khoản cùng email), bỏ mật khẩu + mọi phiên, kết thúc vai và
 *                      phân công. Các ô chọn người đã lọc `status='active'` nên người đã xoá tự ẩn (Q13).
 *
 * "Dấu vết" = một dòng ở bảng dữ liệu nghiệp vụ trỏ tới người này — 61 cột `dau_vet` của `COT_TRO_TAI_KHOAN` (dựng từ `PRAGMA
 * foreign_key_list`, 70 cột trỏ `users`; phép kiểm T1 đỏ khi có cột mới chưa phân loại).
 * Chặn: tự xoá mình · Quản trị hệ thống cuối cùng · đang là GVCN lớp còn hoạt động. Cảnh báo (không chặn): lớp sẽ thiếu GV môn.
 * Việc đang giao (Q12 → Đợt 65b câu 12): bảng số việc theo loại, sang ai (`viecKhiXoa.ts`).
 */
import { db, tx } from '../db.ts';
import { PERMISSIONS, soSanhLop, tenMon, type Chia, type DaLuu, type ViecChuyen } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, canXacNhan, notFound, nowIso } from '../util.ts';
import { apChia, cauHetVai, docChia, hvVeDuoc, traChia, xemChuyen, type DaChia } from './chiaNghi.ts';
import { CHUA_CHIA, gomTinChuyen, mocTin, thuTinChuyen } from './tinNghi.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit } from './audit.ts';
import { baoHeadChuaNguoi, khoaTinXoa, lopSeThieu, viecCuaNguoi, xemViecKhiXoa, type LopThieu } from './viecKhiXoa.ts';
import { donGiaoHetHieuLuc, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { xetLaiHen } from '../worklist/viecHen.ts';
import { baoLopMatGv, goBaoLopMatGv } from '../classes/lienPhongBan.ts';
import { goTinVeBaoPh, leadConGiu, veLeadBaoPh, veLeadMoi, viecBaoPhTheoLuat } from '../yThuc/baoPhTvv.ts';
import { HOAN_TAC_PHUT_NGUOI_NGHI, chuyenViecNguoiNghi, mucViecGiao, traLaiViecNguoiNghi, veLaiNguoiCu, type MucChuyen } from '../cases/owner.ts';

const CHI_ADMIN = 'Chỉ Quản trị hệ thống mới xoá được tài khoản.';
const DA_XOA = 'Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.';

type Loai = 'dau_vet' | 'thiet_lap';
const c = (bang: string, cot: string, loai: Loai, nhan: string) => ({ bang, cot, loai, nhan });
const DV = 'dau_vet' as const;
const TL = 'thiet_lap' as const;

/** 80 cột FK trỏ `users.id` (PR-HSM thêm `assessment_scores.examiner_user_id`; PR-LT2b thêm 2; PR-CT thêm 4 cột quyết định chuyển lớp / bàn giao) (bảng tham chiếu của kế hoạch). `nhan` gộp dòng "Có dấu vết" của panel. */
export const COT_TRO_TAI_KHOAN: readonly { bang: string; cot: string; loai: Loai; nhan: string }[] = [
  /* thiết lập (9) — xoá hẳn thì xoá theo; xoá mềm xử lý riêng (Q11) */
  c('user_roles', 'user_id', TL, 'vai trò'), c('user_permissions', 'user_id', TL, 'quyền riêng'), c('user_emails', 'user_id', TL, 'email phụ'),
  c('user_skills', 'user_id', TL, 'kỹ năng'), c('gv_cham_cot', 'user_id', TL, 'GV chấm S đã chọn'), c('gv_cham_cot', 'examiner_user_id', TL, 'GV chấm S đã chọn'), c('user_prefs', 'user_id', TL, 'tuỳ chọn'), c('demo_sessions', 'user_id', TL, 'phiên đăng nhập'),
  c('teacher_assignments', 'user_id', TL, 'phân công'), c('notifications', 'user_id', TL, 'thông báo'), c('task_followers', 'user_id', TL, 'theo dõi công việc'),
  c('tuyen_bo_theo_doi', 'user_id', TL, 'bỏ theo dõi tuyến'),   // TUYEN-0
  c('push_dang_ky', 'user_id', TL, 'thông báo đẩy'),   // S5 PR 2: xoá mềm → xoá đăng ký (không đẩy tới tài khoản đã xoá)
  c('lop_xep_lich', 'user_id', TL, 'lớp nhận xếp lịch'),   // VAI-0 (N77): tài khoản xoá mềm → `cvxlCuaLop` bỏ qua, việc về BPXL chi nhánh
  c('thu_nhac', 'user_id', TL, 'thư nhắc việc'),   // Đợt 15: sổ "tuần này đã gửi"
  /* dấu vết (66) */
  c('assessment_attempts', 'created_by', DV, 'lượt Test'), c('assessment_attempts', 'deadline_override_by', DV, 'lượt Test'),
  c('assessment_scores', 'entered_by', DV, 'điểm đã nhập'), c('assessment_scores', 'no_show_by', DV, 'điểm đã nhập'),
  c('assessment_scores', 'examiner_user_id', DV, 'điểm đã nhập'), c('assessment_scores', 'nhan_xet_phu_trach_by', DV, 'điểm đã nhập'),   // OV-13k
  c('attachments', 'uploaded_by', DV, 'tệp đính kèm'),
  /* PR-OV2a: TVV phụ trách em — dấu vết (xoá mềm), KHÔNG thiết lập: thiết lập bị DELETE theo, sẽ xoá luôn học viên. */
  c('students', 'consultant_user_id', DV, 'học viên phụ trách tư vấn'),
  c('attempt_schedule_history', 'actor_user_id', DV, 'lịch Test'), c('attempt_skill_skips', 'created_by', DV, 'lịch Test'),
  c('attempt_skills', 'scope_by', DV, 'lịch Test'), c('attempt_skills', 'sit_by', DV, 'lịch Test'), c('attempt_skills', 'deadline_override_by', DV, 'lịch Test'),
  c('audit_logs', 'actor_user_id', DV, 'nhật ký thao tác'),
  c('case_followups', 'observer_user_id', DV, 'Case'),
  c('case_followups', 'phu_trach_user_id', DV, 'Case'),   // PR-LUI-a2: Người phụ trách của lần ghi kết quả PA
  c('case_intervention_revisions', 'actor_user_id', DV, 'Case'), c('case_intervention_revisions', 'old_performer_user_id', DV, 'Case'),
  c('case_intervention_revisions', 'new_performer_user_id', DV, 'Case'),
  c('case_interventions', 'performer_user_id', DV, 'Case'), c('case_interventions', 'recorded_by', DV, 'Case'),
  c('case_interventions', 'approval_by', DV, 'Case'), c('case_interventions', 'confirmed_by', DV, 'Case'),
  c('case_issues', 'created_by', DV, 'Case'), c('case_milestones', 'created_by', DV, 'Case'), c('case_sources', 'created_by', DV, 'Case'),
  c('case_signals', 'owner_user_id', DV, 'Case chờ xác nhận nguyên nhân'), c('case_signals', 'resolved_by', DV, 'Case chờ xác nhận nguyên nhân'),
  c('cycle_target_revisions', 'actor_user_id', DV, 'lộ trình'),
  c('discipline_measures', 'owner_user_id', DV, 'lần xử lý'), c('discipline_measures', 'performed_by', DV, 'lần xử lý'),
  c('discipline_measures', 'confirmed_by', DV, 'lần xử lý'), c('discipline_measures', 'created_by', DV, 'lần xử lý'),
  c('viec_bao_ph', 'bo_boi', DV, 'việc Trao đổi với PH'), c('viec_bao_ph_lan', 'ghi_boi', DV, 'việc Trao đổi với PH'),   // SV-YT-TVV
  c('viec_han_lan', 'boi', DV, 'việc Trao đổi với PH'),   // HAN-BAO-PH: người đổi hạn
  /* GV-1 (N58): giao việc — người được giao / người giao / người theo dõi / người làm phần Meeting (dấu vết: xoá mềm giữ lịch sử). */
  ...(['viec_bao_ph', 'sos_coordination_actions', 'tinh_hinh_hoc_tap', 'meeting_phan', 'viec_xu_ly', 'discipline_measures', 'viec_nhan_tin',
    /* LPB-1 (N73 ⑤): khung việc TVV / Bàn giao / việc Head */
    'viec_chot_ngay_thi', 'viec_buoc_tiep', 'viec_thi_that', 'viec_bo_sung_ho_so', 'viec_ban_giao', 'viec_ban_giao_mon', 'ban_giao_gv', 'viec_chot_lo_trinh', 'viec_xet_lai', 'viec_xep_lich_mt',
    'viec_khoa',   // N154 PR2: người được giao việc tính khi đọc
  ] as const).flatMap((b) => [c(b, 'phu_trach_id', DV, 'giao việc'), c(b, 'giao_boi', DV, 'giao việc')]),
  c('viec_nhan_tin', 'nguoi_luat', DV, 'giao việc'), c('viec_nhan_tin', 'tao_boi', DV, 'giao việc'), c('viec_nhan_tin', 'xong_boi', DV, 'giao việc'),   // LPB-0
  c('meeting_phan', 'xong_boi', DV, 'giao việc'), c('meeting_phan', 'nhap_ho_boi', DV, 'giao việc'),
  c('viec_sos_cha', 'xong_boi', DV, 'giao việc'),   // N91: người Hoàn thành việc chính SOS
  c('viec_sos_cha', 'phu_trach_id', DV, 'giao việc'),   // N273 c19: Head đổi người phụ trách việc chính SOS
  c('viec_xong_nguoi', 'nguoi', DV, 'giao việc'),   // XM-2 N142: người phụ trách lúc xong
  c('doi_nguoi_cham', 'tao_boi', DV, 'đổi người chấm'),   // N225
  c('meeting_phan', 'nguoi_luat', DV, 'giao việc'), c('viec_bao_ph', 'nguoi_luat', DV, 'giao việc'), c('lop_xep_lich', 'gan_boi', DV, 'giao việc'),   // VAI-0 (N74): người theo luật hết hiệu lực → `luatMeeting` lùi
  /* TL-1 (N61): trả lại vi phạm — người trả / người nhận / người xử lý / giao việc (dấu vết). */
  ...(['nguoi_tra', 'nguoi_nhan', 'xong_boi', 'phu_trach_id', 'giao_boi'] as const).map((cot) => c('vi_pham_tra_lai', cot, DV, 'trả lại vi phạm')),
  c('task_groups', 'tao_boi', DV, 'hạng mục công việc'),   // VH-1
  c('viec_mo_ta', 'sua_boi', DV, 'mô tả việc'),   // VH-1b
  c('viec_ten', 'sua_boi', DV, 'tên việc'),   // N167 tên ghi đè
  c('viec_han_gio', 'boi', DV, 'giờ hạn của việc'),   // N326
  c('viec_binh_luan', 'nguoi_id', DV, 'bình luận việc'),   // N194
  c('viec_binh_luan_cam_xuc', 'nguoi_id', DV, 'cảm xúc bình luận'),   // N360
  c('viec_ket_qua', 'sua_boi', DV, 'kết quả việc'),   // CV-M2
  c('viec_khan', 'boi', DV, 'giao việc'), c('viec_khan_dong', 'boi', DV, 'giao việc'),   // KHAN (N84) · KC-1b (N127)
  c('khung_lap', 'tao_boi', DV, 'việc lặp'), c('khung_lap', 'dung_boi', DV, 'việc lặp'), c('khung_lap_viec', 'assignee_user_id', DV, 'việc lặp'), c('khung_lap_nguoi', 'user_id', DV, 'việc lặp'),   // Đợt 98
  c('viec_theo_doi', 'user_id', DV, 'giao việc'), c('viec_theo_doi', 'them_boi', DV, 'giao việc'), c('viec_giao_lan', 'boi', DV, 'giao việc'),
  c('tinh_hinh_hoc_tap', 'nguoi_gui', DV, 'tình hình học tập'), c('tinh_hinh_hoc_tap', 'tra_loi_boi', DV, 'tình hình học tập'), c('tinh_hinh_hoc_tap', 'rut_boi', DV, 'tình hình học tập'),   // TINH-HINH
  c('journey_events', 'created_by', DV, 'hành trình'), c('lo_trinh_tiep_theo', 'updated_by', DV, 'lộ trình tiếp theo'),
  c('lo_trinh_tiep_theo', 'quyet_boi', DV, 'lộ trình tiếp theo'), c('mini_test', 'ghi_boi', DV, 'Mini Test'),
  c('lo_trinh_tiep_theo', 'kq_de_xuat_boi', DV, 'lộ trình tiếp theo'), c('lo_trinh_nhap', 'sua_boi', DV, 'nháp lộ trình'),   // OV-3b
  c('ket_qua_huy', 'huy_boi', DV, 'kết quả MT đã huỷ'), c('ket_qua_huy', 'khoi_phuc_boi', DV, 'kết quả MT đã huỷ'),
  c('measure_violations', 'added_by', DV, 'lần xử lý'),
  c('skill_move_requests', 'requested_by', DV, 'xin dời lịch'), c('skill_move_requests', 'decided_by', DV, 'xin dời lịch'),
  c('sos_case_history', 'actor_user_id', DV, 'Case'),
  c('sos_cases', 'outcome_by', DV, 'Case'), c('sos_cases', 'owner_user_id', DV, 'Case'), c('sos_cases', 'reported_by', DV, 'Case'),
  c('sos_cases', 'closed_by', DV, 'Case'), c('sos_cases', 'acknowledged_by', DV, 'Case'), c('sos_cases', 'head_confirmed_by', DV, 'Case'),
  c('sos_coordination_actions', 'performed_by', DV, 'Phối hợp SOS'), c('sos_coordination_actions', 'removed_by', DV, 'Phối hợp SOS'),
  c('task_history', 'actor_user_id', DV, 'công việc'), c('task_updates', 'actor_user_id', DV, 'công việc'),
  c('tasks', 'assignee_user_id', DV, 'công việc'), c('tasks', 'watcher_user_id', DV, 'công việc'),
  c('tasks', 'created_by', DV, 'công việc'), c('tasks', 'help_user_id', DV, 'công việc'),
  c('teacher_estimates', 'assessed_by', DV, 'ước lượng'),
  c('unit_report_history', 'actor_user_id', DV, 'họp đơn vị'), c('unit_report_task_links', 'created_by', DV, 'họp đơn vị'),
  c('unit_reports', 'reporter_user_id', DV, 'họp đơn vị'), c('unit_reports', 'submitted_by', DV, 'họp đơn vị'),
  /* Q10: lịch sử duyệt / cấp quyền cho NGƯỜI KHÁC — xoá hẳn là mất căn cứ "ai duyệt" */
  c('user_permissions', 'granted_by', DV, 'duyệt, cấp quyền'), c('users', 'approved_by', DV, 'duyệt, cấp quyền'),
  c('yeu_cau_duyet', 'nguoi_xin', DV, 'yêu cầu duyệt'), c('yeu_cau_duyet', 'nguoi_duyet', DV, 'yêu cầu duyệt'),
  c('violation_history', 'actor_user_id', DV, 'vi phạm'), c('violations', 'reported_by', DV, 'vi phạm'), c('violations', 'invalidated_by', DV, 'vi phạm'),
  c('violations', 'ghi_nhan_boi', DV, 'vi phạm'), c('violations', 'khong_xu_ly_boi', DV, 'vi phạm'),   // LG-12: ai "Không xử lý"
  c('y_thuc_khai_bac', 'khai_boi', DV, 'xác nhận cấp bậc vi phạm'), c('y_thuc_khai_bac', 'sua_boi', DV, 'xác nhận cấp bậc vi phạm'),
  c('lenh_chuyen_lop', 'nguoi_ra_lenh', DV, 'quyết định chuyển lớp'), c('lenh_chuyen_lop', 'huy_boi', DV, 'quyết định chuyển lớp'),
  c('lenh_chuyen_lop', 'xac_nhan_boi', DV, 'bàn giao'), c('ban_giao_mon', 'nguoi_ghi', DV, 'bàn giao'),
  /* PC-GV-A: đổi phân công có hiệu lực (người giao · người nhận · người lưu). */
  c('doi_phan_cong', 'nguoi_cu', DV, 'đổi phân công'), c('doi_phan_cong', 'nguoi_moi', DV, 'đổi phân công'), c('doi_phan_cong', 'tao_boi', DV, 'đổi phân công'),
  /* PR-B: việc bàn giao khi đổi GV (GV cũ · người viết · người tạo · GV mới · người ghi góp ý). */
  c('ban_giao_gv', 'nguoi_cu', DV, 'bàn giao đổi GV'), c('ban_giao_gv', 'nguoi_lam', DV, 'bàn giao đổi GV'), c('ban_giao_gv', 'tao_boi', DV, 'bàn giao đổi GV'),
  c('ban_giao_gv_mon', 'nguoi_moi', DV, 'bàn giao đổi GV'), c('ban_giao_gv_em', 'nguoi_ghi', DV, 'bàn giao đổi GV'),
  c('gop_y_tuan', 'ghi_boi', DV, 'góp ý hàng tuần'),   // OV-12g
  c('bai_tren_lop', 'ghi_boi', DV, 'tiến độ trên lớp'), c('bai_tren_lop', 'sua_boi', DV, 'tiến độ trên lớp'),   // SV-BAI-LOP
  c('tien_do_lop', 'ghi_boi', DV, 'tiến độ trên lớp'), c('tien_do_lop', 'sua_boi', DV, 'tiến độ trên lớp'),   // S12
  c('bai_chung', 'ghi_boi', DV, 'tiến độ trên lớp'), c('bai_chung', 'sua_boi', DV, 'tiến độ trên lớp'),   // Đợt 42d-1
  c('s_expert', 'them_boi', DV, 'S Expert'), c('s_expert', 'sua_boi', DV, 'S Expert'), c('s_expert', 'cham_boi', DV, 'S Expert'), c('s_expert', 'xoa_boi', DV, 'S Expert'),   // SV-S-EXPERT · SV-LOP
  c('danh_gia_dau_ra', 'sua_boi', DV, 'đánh giá đầu ra'),   // UI-HO-SO-LOP
  c('bao_cao_ph', 'sua_boi', DV, 'báo cáo PH'),   // BAO-CAO-PH
  c('bao_cao_ph_dot', 'nguoi', DV, 'đợt báo cáo PH'),   // BC-DOT-QL
  c('bao_cao_ph_bo_em', 'nguoi', DV, 'bỏ báo cáo PH của HV'),   // BO-BAO-CAO-PH
  c('bao_cao_ph_ls', 'nguoi', DV, 'lịch sử báo cáo PH'),   // N172
  c('bao_cao_ph_nguoi', 'user_id', DV, 'giao việc'), c('bao_cao_ph_nguoi', 'giao_boi', DV, 'giao việc'),   // Đợt 32b: người viết báo cáo PH
  c('xet_lai_lo_trinh', 'nguoi_id', DV, 'xét lại lộ trình'),   // P9a XET-LAI
  c('thi_that_lich_su', 'chon_boi', DV, 'Học tiếp sau thi'),   // HOC-TIEP
  c('ghi_chu_lich_thi', 'created_by', DV, 'ghi chú lịch Test'),   // OV-15c
  c('tutors', 'created_by', DV, 'danh sách tutor'), c('tutors', 'updated_by', DV, 'danh sách tutor'),   // TU-a
  /* TU2-1: dòng danh bạ của GV (đã dạy tutor) — dấu vết, GIỮ liên kết khi xoá mềm: Khôi phục không sinh dòng danh bạ thứ hai; GV đã xoá tự rời ô chọn (status). */
  c('tutors', 'user_id', DV, 'dạy tutor'),
  c('tutor_nhan_xet', 'nguoi_id', DV, 'nhận xét về tutor'),
  c('bang_quy_doi', 'nguoi_id', DV, 'bảng quy đổi band'),   // BAND-QUY-DOI
  c('cau_hinh_phien_ban', 'nguoi_id', DV, 'cấu hình hệ thống'),   // QTV2-HAN · CAU-HINH-CASE-SOS (cùng bảng)
];

const COT_DAU_VET = COT_TRO_TAI_KHOAN.filter((x) => x.loai === 'dau_vet');
/**
 * Câu đếm mọi cột dấu vết (tham số ?1), CHIA NHÓM ≤ 20 vế UNION ALL (PR-XOA-b): Turso từ chối câu gộp quá ~50 vế ("too many terms
 * in compound SELECT", đo trên DB thử 24/09: 50 được, 64 hỏng) — file cục bộ cho tới 500 nên phép kiểm không thấy.
 */
export const VE_TOI_DA_MOT_CAU = 20;
export const CAU_DAU_VET: string[] = [];
for (let i = 0; i < COT_DAU_VET.length; i += VE_TOI_DA_MOT_CAU) {
  CAU_DAU_VET.push(COT_DAU_VET.slice(i, i + VE_TOI_DA_MOT_CAU)
    .map((x) => `SELECT '${x.bang}.${x.cot}' AS k, COUNT(*) AS n FROM ${x.bang} WHERE ${x.cot} = ?1`)
    .join('\nUNION ALL '));
}

export type XemXoaTaiKhoan = {
  id: number; ten: string; email: string | null; vai: string[]; chiNhanh: string[];
  soDauVet: number;
  /** Gộp theo nhãn, chỉ nhãn > 0, giảm dần. */
  chiTiet: { nhan: string; so: number }[];
  cach: 'mem'; chan: string | null; canhBao: string[];
  /** Đợt 76b: có lớp đang chạy mất GV → hộp có ô tích "Báo BPXL, Admin". */ lopMat: boolean;
  viec: ViecChuyen;
};

type Nguoi = {
  id: number; full_name: string; email: string | null; status: string; approval_state: string;
  vai: string | null; chi_nhanh: string | null; la_qt: number; so_qt_khac: number; lop_gvcn: string | null;
};

/** Người + vai + chi nhánh + đủ dữ kiện để chặn — MỘT câu. */
export function docNguoi(userId: number, homNay: string): Nguoi {
  const u = db().prepare(
    `SELECT u.id, u.full_name, u.email, u.status, u.approval_state,
            (SELECT group_concat(DISTINCT r.name_vi) FROM user_roles ur JOIN roles r ON r.id = ur.role_id
              WHERE ur.user_id = u.id AND ur.status = 'active') AS vai,
            (SELECT group_concat(DISTINCT b.name) FROM user_roles ur JOIN branches b ON b.id = ur.branch_id
              WHERE ur.user_id = u.id AND ur.status = 'active') AS chi_nhanh,
            EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                     WHERE ur.user_id = u.id AND ur.status = 'active' AND r.key = 'system_admin') AS la_qt,
            (SELECT COUNT(DISTINCT u2.id) FROM users u2 JOIN user_roles ur ON ur.user_id = u2.id JOIN roles r ON r.id = ur.role_id
              WHERE r.key = 'system_admin' AND ur.status = 'active' AND u2.status = 'active' AND u2.id != u.id) AS so_qt_khac,
            (SELECT group_concat(code, ', ') FROM (SELECT DISTINCT c.code FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
              WHERE ta.user_id = u.id AND ta.is_core = 1 AND ta.status = 'active' AND c.status = 'active'
                AND (ta.effective_to IS NULL OR ta.effective_to >= ?2))) AS lop_gvcn
       FROM users u WHERE u.id = ?1`,
  ).get(userId, homNay) as Nguoi | undefined;
  if (!u || u.approval_state === 'pending') throw notFound('Không tìm thấy tài khoản.');
  return u;
}

export function lyDoChan(p: Principal, u: Nguoi): string | null {
  if (u.id === p.userId) return 'Không tự xoá tài khoản của chính mình.';
  if (u.la_qt && u.status === 'active' && u.so_qt_khac === 0) return 'Đây là Quản trị hệ thống cuối cùng.';
  /* RKC-6 (chủ SP 07/11 "không chặn cứng"): đang là GVCN → cảnh báo + hỏi lúc xoá (lớp sẽ thiếu GVCN); chưa có email → gõ lại HỌ TÊN để xác nhận. */
  return null;
}

/** Lớp người này đang là GVCN (lớp còn hoạt động), sắp theo mã (PR-UXF-a U1: group_concat không hứa thứ tự). */
const lopGvcnCua = (u: Nguoi): string | null => (u.lop_gvcn ? u.lop_gvcn.split(', ').sort((a, b) => soSanhLop({ code: a }, { code: b })).join(', ') : null);
/** Chữ phải gõ lại để xác nhận xoá: email, chưa có email thì họ tên. */

function demDauVet(userId: number): { tong: number; theoCot: Map<string, number> } {
  const rows = CAU_DAU_VET.flatMap((cau) => db().prepare(cau).all(userId) as { k: string; n: number }[]);
  const theoCot = new Map(rows.map((r) => [r.k, Number(r.n)]));
  return { tong: rows.reduce((s, r) => s + Number(r.n), 0), theoCot };
}

/** Việc của tài khoản sẽ về ai khi xoá (4 câu). Chỉ Quản trị hệ thống. Đợt 83c: không còn đường web gọi (hộp chuyển đọc `viecGiu.ts`); phép kiểm dùng để so số với lúc xoá thật. */
export function xemXoaTaiKhoan(p: Principal, userId: number): XemXoaTaiKhoan {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, CHI_ADMIN);
  const homNay = demoToday();
  const u = docNguoi(userId, homNay);
  if (u.status === 'deleted') throw badRequest(DA_XOA);
  const dv = demDauVet(userId);
  const gop = new Map<string, number>();
  for (const x of COT_DAU_VET) {
    const n = dv.theoCot.get(`${x.bang}.${x.cot}`) ?? 0;
    if (n) gop.set(x.nhan, (gop.get(x.nhan) ?? 0) + n);
  }
  const conn = db();
  const canhBao: string[] = [];
  /* GVBM đang dạy lớp còn hoạt động — lớp sẽ thiếu GV môn đó. */
  const mon = conn.prepare(
    `SELECT DISTINCT c.code, c.programme_code, ta.skill FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.user_id = ?1 AND ta.skill IS NOT NULL AND ta.status = 'active' AND c.status = 'active'
        AND (ta.effective_to IS NULL OR ta.effective_to >= ?2)
      ORDER BY ta.skill`,
  ).all(userId, homNay) as { code: string; programme_code: string | null; skill: string }[];
  mon.sort((a, b) => soSanhLop(a, b));   // PR-UXF-a U1 (sort ổn định giữ thứ tự môn trong lớp)
  /* Gộp theo môn — một GV Speaking dạy 4 lớp là MỘT dòng "Lớp A, B, C, D sẽ thiếu GV môn Speaking.", không phải bốn. */
  const theoMon = new Map<string, string[]>();
  /* Gộp theo TÊN MÔN hiện ra (MH2): ô `writing` là "Writing" ở BE nhưng "Grammar + Vocabulary" ở FOU. */
  for (const m of mon) { const ten = tenMon(m.programme_code, m.skill); theoMon.set(ten, [...(theoMon.get(ten) ?? []), m.code]); }
  for (const [ten, lop] of theoMon) canhBao.push(`Lớp ${lop.join(', ')} sẽ thiếu GV môn ${ten}.`);
  if (lopGvcnCua(u)) canhBao.unshift(`Lớp ${lopGvcnCua(u)} sẽ thiếu GVCN — phân công GVCN mới sau khi xoá.`);   // RKC-6
  /* OV-11b (QT-10e): TVV đang phụ trách học viên (chưa lưu trữ) — xoá thì các em không còn TVV. */
  const soHv = (conn.prepare('SELECT COUNT(*) n FROM students WHERE consultant_user_id = ?1 AND (archived_at IS NULL OR status = \'inactive\')').get(userId) as { n: number }).n;
  if (soHv > 0) canhBao.push(`${soHv} học viên sẽ không còn TVV.`);
  const chan = lyDoChan(p, u);
  return {
    id: u.id, ten: u.full_name, email: u.email,
    vai: u.vai ? u.vai.split(',') : [], chiNhanh: u.chi_nhanh ? u.chi_nhanh.split(',') : [],
    soDauVet: dv.tong,
    chiTiet: [...gop].map(([nhan, so]) => ({ nhan, so })).sort((a, b) => b.so - a.so),
    cach: 'mem' as const, chan, canhBao, lopMat: !chan && (mon.length > 0 || !!lopGvcnCua(u)) && lopSeThieu(userId).length > 0,
    viec: chan ? { tong: 0, loai: [], casePa: [], theoHv: [] } : xemViecKhiXoa(p, userId, !!(dv.theoCot.get('sos_cases.owner_user_id') || dv.theoCot.get('case_interventions.performer_user_id')), () => xoaTaiKhoanTrongGd(u, homNay, p.userId, { baoDoi: false })),
  };
}

/**
 * POST /admin/accounts/:id/xoa — xoá mềm (G5-10), trong MỘT giao dịch. DUONG-LUI-2 (B1-11): không bắt gõ lại email / họ tên — xoá mềm có Hoàn tác +
 * Khôi phục ở Đã xoá (như Xoá học viên G5-12); panel vẫn nêu hậu quả (dấu vết, lớp thiếu GVCN — hỏi một câu).
 */
export function xoaTaiKhoan(p: Principal, userId: number, o: ChonNghi = {}): { ok: true; cach: 'mem'; chuyen: ReturnType<typeof chuyenViecNguoiNghi>; dem?: DaLuu } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, CHI_ADMIN);
  const homNay = demoToday();
  const u = docNguoi(userId, homNay);
  if (u.status === 'deleted') throw badRequest(DA_XOA);
  const chan = lyDoChan(p, u);
  if (chan) throw badRequest(chan);
  const coNguoi = new Set(o.chia?.phan.some(([, k]) => k === 'gvcn') ? (db().prepare('SELECT code FROM classes WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(o.chia.phan.filter(([, k]) => k === 'gvcn').map(([l]) => l))) as { code: string }[]).map((c) => c.code) : []);
  const thieuGvcn = lopGvcnCua(u)?.split(', ').filter((c) => !coNguoi.has(c)).join(', ');
  if (thieuGvcn) canXacNhan('Người này đang là GVCN lớp {ds} — vẫn xoá? Lớp sẽ thiếu GVCN.', { ds: thieuGvcn }, 'Vẫn xoá');
  const viec = viecCuaNguoi(userId);
  let lop: LopThieu[] = [];
  const xem = xemChuyen(p, userId, { cua: 'xoa' });   // Đợt 79c: số trên tin = số trên hộp
  return tx(() => {
    const moc = mocTin(), kq = xoaCoChia(p, u, homNay, o, () => { lop = lopSeThieu(userId); });
    /* Lỗi lúc báo Head không được làm hỏng lần xoá. */
    try { tx(() => baoHeadChuaNguoi(p, u, viec, lop)); } catch (e) { console.error('[xoa-tai-khoan] báo Head lớp thiếu GV, việc chưa có người:', e); }
    gomTinChuyen(xem, o.chia ?? CHUA_CHIA, moc, kq.nhatKyId);
    return kq;
  });
}

/** Đợt 77e, TRONG tx: ghi phần người dùng đã chọn người nhận rồi mới xoá; `giua` chạy ở giữa (đọc lớp còn thiếu GV). */
export function xoaCoChia(p: Principal, u: Nguoi, homNay: string, o: ChonNghi, giua?: () => void) {
  const da = o.chia ? apChia(p, u.id, o.chia, o.baoDoi !== false) : null;
  giua?.();
  return { ...xoaTaiKhoanTrongGd(u, homNay, p.userId, o, da), ...(da ? { dem: da.dem } : {}) };
}

/** Đợt 76b: người dùng chọn gì lúc xoá, gỡ vai. `chia` (Đợt 77e): người nhận từng HV, từng phần của lớp, việc riêng; phần để trống về Head. `theoLop`: việc chia cho GV môn, GVCN của lớp thay vì về Head (N581 câu 5). `baoDoi` false: bỏ tích "Báo BPXL, Admin" (câu 7). */
export type ChonNghi = { theoLop?: boolean; baoDoi?: boolean; chia?: Chia };
/** Lựa chọn từ web: thiếu thì theo mặc định của hộp (về Head, có báo); không phải đúng / sai → 400. */
export function docChonNghi(b: unknown): ChonNghi {
  const v = (b ?? {}) as Record<string, unknown>, co = (k: string, macDinh: boolean): boolean => {
    if (v[k] === undefined) return macDinh;
    if (typeof v[k] !== 'boolean') throw badRequest('Lựa chọn không hợp lệ — tải lại trang rồi thử lại.');
    return v[k] as boolean;
  };
  return { theoLop: co('theoLop', false), baoDoi: co('baoDoi', true), ...(v.chia === undefined ? {} : { chia: docChia(v.chia) }) };
}
/** Lõi xoá mềm, chạy TRONG giao dịch của nơi gọi, KHÔNG xét quyền / điều kiện chặn. `boi` null = máy làm (N330, đóng chi nhánh): việc giữ luật theo lớp, không về Head. */
export function xoaTaiKhoanTrongGd(u: Nguoi, homNay: string, boi: number | null, o: ChonNghi = {}, da: DaChia | null = null): { ok: true; cach: 'mem'; chuyen: ReturnType<typeof chuyenViecNguoiNghi>; nhatKyId: number } {
  const userId = u.id;
  const conn = db();
  const soDauVet = demDauVet(userId).tong;   // tính lại TRONG giao dịch (nhật ký): hai Quản trị bấm cùng lúc, hoặc người này vừa ghi gì đó
  const cach = 'mem' as const;   // G5-10: luôn xoá mềm (khôi phục được)
  /*
   * G5-10 (rà PTA #1418): Hoàn tác / Khôi phục phải trả ĐỦ — chụp vào nhật ký (`before`) các dòng sắp bỏ: email phụ, quyền riêng, phân công đang chạy.
   * Mật khẩu GIỮ (đăng nhập + phiên đã chặn status khác 'active' — `auth.ts`); tuỳ chọn + theo dõi việc + chuông giữ (Đợt 66b: tài khoản khoá không ai mở được chuông, máy vẫn gửi thêm như thường; đăng ký đẩy bỏ nên không đẩy).
   */
  const emailPhu = (conn.prepare('SELECT email, created_at FROM user_emails WHERE user_id = ?1').all(userId) as any[]);
  const quyenRieng = (conn.prepare('SELECT permission_id, branch_id, note, granted_by, created_at FROM user_permissions WHERE user_id = ?1').all(userId) as any[]);
  const phanCong = (conn.prepare(`SELECT id, effective_to AS den FROM teacher_assignments WHERE user_id = ?1 AND status = 'active'`).all(userId) as any[]);
  /* N203 (C, N69): HV người này phụ trách (TVV) → không còn TVV (đúng câu cảnh báo); id nhớ ở nhật ký để Khôi phục trả lại. */
  const hvTvv = (conn.prepare('SELECT id FROM students WHERE consultant_user_id = ?1').all(userId) as any[]).map((r) => r.id as number);
  const baoPh = viecBaoPhTheoLuat(userId);
  if (hvTvv.length) conn.prepare('UPDATE students SET consultant_user_id = NULL WHERE consultant_user_id = ?1').run(userId);
  conn.prepare(
    `UPDATE users SET status = 'deleted', deleted_at = ?2, full_name = full_name || ' (đã xoá)', email = 'da-xoa-' || id || '@invalid'
      WHERE id = ?1`,
  ).run(userId, nowIso());
  for (const bang of ['demo_sessions', 'user_emails', 'user_permissions', 'push_dang_ky']) {
    conn.prepare(`DELETE FROM ${bang} WHERE user_id = ?1`).run(userId);
  }
  /* `user_roles` không có effective_to — đóng như setRoles (Q11). RKC-6: nhớ đúng các dòng vai vừa đóng (nhật ký) để Khôi phục trả lại. */
  const roleIds = (conn.prepare(`SELECT id FROM user_roles WHERE user_id = ?1 AND status = 'active'`).all(userId) as any[]).map((r) => r.id as number);
  conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?1 AND status = 'active'`).run(userId);
  conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ?2 WHERE user_id = ?1 AND status = 'active'`)
    .run(userId, homNay);
  const roi: NonNullable<Parameters<typeof donGiaoHetHieuLuc>[0]['roi']> = [];
  donGiaoHetHieuLuc({ userId, roi, veHead: boi !== null && !o.theoLop, nhan: o.chia?.viec }, boi);   // GV-1 (N58, 2): việc giao cho người bị xoá → về người theo luật (có lịch sử); dòng theo dõi giữ (Khôi phục), chuông bỏ người đã xoá
  const chuyen = chuyenViecNguoiNghi(userId, boi as number, undefined, { theoLop: o.theoLop, roi, phan: da?.phan });   // cột người làm nhận NULL (máy làm). N69: Case / PA / tín hiệu / lần xử lý người này đứng tên → người theo luật (Khôi phục trong 15 phút trả lại)
  /* Đợt 71k (N76b): việc Trao đổi với PH người này giữ, kể cả việc giao tay vừa rời người → Lead TVV của chi nhánh. Đứng trước mục `v`: Hoàn tác trả Lead cũ rồi mới trả việc giao tay. */
  const lead = veLeadBaoPh([...baoPh, ...roi.filter((r) => r.loai === 'bao_ph').map((r) => r.id)], { id: userId, ten: u.full_name }, boi);
  chuyen.soBaoPh = lead.length;
  chuyen.ds.push(...lead, ...mucViecGiao(roi));
  theoDoiVaiBaoPh({ studentIds: [...new Set([...hvTvv, ...lead.map((m) => m.sid!)])] });
  const doiGv = boi === null || o.baoDoi === false ? [] : baoLopMatGv(boi, userId, phanCong.filter((x) => !x.den || x.den >= homNay).map((x) => x.id as number), da?.lo[0]);
  const nhatKyId = writeAudit({
    actorUserId: boi, action: 'user.delete', entityType: 'users', entityId: userId, entityLabel: u.full_name,
    before: { email: u.email, vai: u.vai ? u.vai.split(',') : [], roleIds, emailPhu, quyenRieng, phanCong, hvTvv }, after: { cach, soDauVet, chuyen, ...(doiGv.length ? { doiGv } : {}), ...(da ? { chia: da } : {}) },
  });
  return { ok: true as const, cach, chuyen, nhatKyId };   // E-5: web báo "Đã chuyển n Case · m PA"
}

/**
 * KHÔI PHỤC TÀI KHOẢN ĐÃ XOÁ MỀM (RKC-6, PTA quyết 8) — CHỈ Quản trị hệ thống. Trả: trạng thái dùng được, tên bỏ " (đã xoá)", email cũ (nhật ký lúc xoá)
 * nếu chưa ai dùng, các dòng vai đã đóng lúc xoá (nhật ký `roleIds`; nhật ký cũ không có → vai cùng tên, dòng đóng gần nhất). G5-10 (từ #1418, nhật ký mới):
 * email phụ, quyền riêng, phân công lớp đã đóng lúc xoá (chỗ đã có người khác → bỏ qua + cảnh báo); mật khẩu không bị xoá nên đăng nhập lại được ngay.
 * Nhật ký cũ (trước #1418): mật khẩu đã mất → cảnh báo Đặt lại mật khẩu, phân công làm lại. Nhật ký `user.restore`; lỡ tay thì Xoá lại.
 */
export function khoiPhucTaiKhoan(p: Principal, userId: number): { ok: true; canhBao: string[] } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống mới khôi phục được tài khoản.');
  const conn = db();
  const u = conn.prepare('SELECT id, full_name, email, status, deleted_at FROM users WHERE id = ?').get(userId) as any;
  if (!u) throw notFound('Không tìm thấy tài khoản.');
  if (u.status !== 'deleted') throw badRequest('Tài khoản này chưa bị xoá.');
  const nk = conn.prepare(`SELECT id, before_json, after_json, created_at FROM audit_logs WHERE action = 'user.delete' AND entity_id = ? ORDER BY id DESC LIMIT 1`).get(userId) as any;
  let truoc: { email?: string | null; vai?: string[]; roleIds?: number[]; emailPhu?: { email: string; created_at: string }[];
    quyenRieng?: { permission_id: number; branch_id: number | null; note: string | null; granted_by: number | null; created_at: string }[]; phanCong?: { id: number; den: string | null }[]; hvTvv?: number[] } = {};
  try { truoc = JSON.parse(nk?.before_json ?? '{}'); } catch { truoc = {}; }
  const canhBao: string[] = [];
  return tx(() => {
    /* Kiểm lại TRONG giao dịch: hai Quản trị bấm Khôi phục cùng lúc → người sau 400, không trả việc hai lần. */
    if ((conn.prepare('SELECT status FROM users WHERE id = ?').get(userId) as any)?.status !== 'deleted') throw badRequest('Tài khoản này chưa bị xoá.');
    const moc = mocTin();
    let email: string = u.email;
    if (truoc.email) {
      const trung = conn.prepare(`SELECT 1 FROM users WHERE lower(email) = lower(?) AND id != ? LIMIT 1`).get(truoc.email, userId);
      if (trung) canhBao.push(`Email ${truoc.email} đã có tài khoản khác — đặt email mới ở ⋯ › Sửa thông tin.`);
      else email = truoc.email;
    } else canhBao.push('Tài khoản chưa có email — thêm ở ⋯ › Sửa thông tin.');
    const ten = String(u.full_name).replace(/ \(đã xoá\)$/, '');
    conn.prepare(`UPDATE users SET status = 'active', deleted_at = NULL, full_name = ?, email = ? WHERE id = ?`).run(ten, email, userId);
    let soVai = 0;
    if (truoc.roleIds?.length) {
      soVai = conn.prepare(`UPDATE user_roles SET status = 'active' WHERE user_id = ? AND status = 'ended' AND id IN (${truoc.roleIds.map(() => '?').join(',')})`)
        .run(userId, ...truoc.roleIds).changes;
    } else if (truoc.vai?.length) {
      for (const tenVai of truoc.vai) {
        const r = conn.prepare(`SELECT ur.id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ? AND ur.status = 'ended' AND r.name_vi = ?
          ORDER BY ur.id DESC LIMIT 1`).get(userId, tenVai) as any;
        if (r) soVai += conn.prepare(`UPDATE user_roles SET status = 'active' WHERE id = ?`).run(r.id).changes;
      }
    }
    if (!soVai) canhBao.push('Chưa có vai trò — cấp vai ở nút Sửa.');
    else theoDoiVaiBaoPh({ userId });   // TD-HEAD-CX (rà PTA (5)): Head / CX được khôi phục → theo dõi cả việc sinh trong lúc tài khoản bị xoá
    for (const e of truoc.emailPhu ?? []) {
      const trung = conn.prepare(`SELECT 1 FROM users WHERE lower(email) = lower(?) AND id != ? UNION ALL SELECT 1 FROM user_emails WHERE lower(email) = lower(?) AND user_id != ? LIMIT 1`)
        .get(e.email, userId, e.email, userId);
      if (trung) canhBao.push(`Email phụ ${e.email} đã thuộc tài khoản khác — không trả lại.`);
      else conn.prepare('INSERT OR IGNORE INTO user_emails (user_id, email, created_at) VALUES (?, ?, ?)').run(userId, e.email, e.created_at);
    }
    for (const q of truoc.quyenRieng ?? []) {
      conn.prepare('INSERT OR IGNORE INTO user_permissions (user_id, permission_id, branch_id, note, granted_by, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(userId, q.permission_id, q.branch_id, q.note, q.granted_by, q.created_at);
    }
    let soPc = 0;
    for (const pc of truoc.phanCong ?? []) {
      const a = conn.prepare(`SELECT ta.id, ta.class_id, ta.skill, ta.is_core, c.code FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
        WHERE ta.id = ? AND ta.user_id = ? AND ta.status = 'ended'`).get(pc.id, userId) as any;
      if (!a) continue;
      /* Chỗ đó đã có người khác đang giữ (GVCN của lớp / GV cùng môn) → không chen vào, báo để QL quyết. */
      const coNguoi = conn.prepare(`SELECT 1 FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND user_id != ?
        AND ${a.is_core ? 'is_core = 1' : 'skill = ?'} LIMIT 1`).get(...(a.is_core ? [a.class_id, userId] : [a.class_id, userId, a.skill]));
      if (coNguoi) { canhBao.push(`Lớp ${a.code}: ${a.is_core ? 'GVCN' : a.skill} đã có người khác — phân công lại ở hồ sơ lớp nếu cần.`); continue; }
      soPc += conn.prepare(`UPDATE teacher_assignments SET status = 'active', effective_to = ? WHERE id = ?`).run(pc.den ?? null, a.id).changes;
    }
    /* N203 (C): HV lúc xoá bỏ trống TVV → trả lại người này (em đã có TVV khác thì giữ). Số HV dùng lại được: em tạo sau lúc xoá tài khoản là người khác, không tính. */
    const hvCu = truoc.hvTvv?.length ? conn.prepare('SELECT id, full_name AS ten, consultant_user_id AS tvv FROM students WHERE created_at <= ? AND id IN (SELECT value FROM json_each(?))')
      .all(u.deleted_at ?? nk.created_at, JSON.stringify(truoc.hvTvv)) as { id: number; ten: string; tvv: number | null }[] : [];
    const trong = hvCu.filter((h) => h.tvv === null), duoc = hvVeDuoc(userId, trong.map((h) => h.id)), veLai = [...duoc], hetVaiHv = trong.filter((h) => !duoc.has(h.id)).map((h) => h.ten);   // Đợt 77e: HV đã sang chi nhánh khác thì không về
    if (veLai.length) conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id IN (SELECT value FROM json_each(?))').run(userId, JSON.stringify(veLai));
    let giuHv = hvCu.length - trong.length;
    /* E-7 (N69): trong 15 phút trả lại việc đã chuyển mà chưa ai sửa tiếp; quá hạn thì nói rõ việc giữ nguyên cho ai. */
    let sau: { chuyen?: { luc?: string; ds?: MucChuyen[] }; doiGv?: number[]; chia?: DaChia } = {};
    try { sau = JSON.parse(nk?.after_json ?? '{}') ?? {}; } catch { /* nhật ký cũ hỏng: không có gì để trả */ }
    const dsChuyen = sau.chuyen?.ds ?? [], trongHan = Date.now() - Date.parse(nk?.created_at) <= HOAN_TAC_PHUT_NGUOI_NGHI * 60_000;
    goBaoLopMatGv(sau.doiGv, p.userId);
    if (dsChuyen.length) {
      if (trongHan) {
        const r = traLaiViecNguoiNghi(userId, p.userId, dsChuyen);
        if (r.giu) canhBao.push(`${r.giu} Case / PA / việc đã được sửa tiếp sau khi chuyển — giữ nguyên, đổi lại ở từng Case.`);
      } else {
        const nguoi = [...new Set(dsChuyen.filter((m) => m.moi && m.k !== 'l' && m.k !== 'v').map((m) => m.moi))];   // `g` (N140): Case giữ, không chuyển — về lại qua `veLaiNguoiCu`; `n`: lời mời, không phải việc đã chuyển; `l`: báo riêng ở dưới
        const tenCua = (ds: readonly number[]) => (ds.length ? (conn.prepare(`SELECT full_name FROM users WHERE id IN (${ds.map(() => '?').join(',')})`).all(...ds) as any[]).map((u) => u.full_name).join(', ') : '');
        const ten = tenCua(nguoi), tenViec = tenCua([...new Set(dsChuyen.filter((m) => m.moi && m.k === 'v').map((m) => m.moi))]);
        if (ten) canhBao.push(`Case / PA đã chuyển cho ${ten} giữ nguyên — đổi lại ở từng Case.`);
        if (tenViec) canhBao.push(`Việc được giao đã chuyển cho ${tenViec} giữ nguyên — giao lại ở từng việc.`);
        const lead = leadConGiu(dsChuyen.filter((m) => m.k === 'l')).join(', ');
        if (lead) canhBao.push(`Việc Trao đổi với PH đã chuyển cho ${lead} giữ nguyên — giao lại ở từng việc.`);
      }
    }
    /* Đợt 77e: phần đã chọn người nhận về lại trong 15 phút; quá hạn thì ở lại người nhận và nói ai. */
    if (sau.chia && trongHan) {
      const r = traChia(p, userId, sau.chia);
      giuHv += r.giuHv;
      hetVaiHv.push(...r.hetVai.hv);
      canhBao.push(...cauHetVai(ten, { hv: [], lop: r.hetVai.lop }));
      if (r.giuLop.length) canhBao.push(`Lớp ${r.giuLop.join(', ')}: đã đổi GV tiếp — giữ nguyên, phân công lại nếu cần.`);
    } else if (sau.chia) {
      const con = conn.prepare(`SELECT u.full_name AS ten, COUNT(*) AS hv FROM json_each(?) j JOIN students s ON s.id = j.value ->> 0 AND s.consultant_user_id = j.value ->> 1 JOIN users u ON u.id = s.consultant_user_id GROUP BY u.id ORDER BY 2 DESC`)
        .all(JSON.stringify(sau.chia.hv)) as { ten: string; hv: number }[];
      if (con.length) canhBao.push(`HV đã chuyển giữ nguyên: ${con.map((r) => `${r.ten} ${r.hv}`).join(', ')} — đổi lại ở Danh sách học sinh.`);
      const lop = conn.prepare(`SELECT DISTINCT c.code FROM json_each(?) j JOIN classes c ON c.id = j.value ->> 0 ORDER BY 1`).all(JSON.stringify(sau.chia.phan)) as { code: string }[];
      if (lop.length) canhBao.push(`Lớp ${lop.map((l) => l.code).join(', ')} đã có GV mới — giữ nguyên, phân công lại nếu cần.`);
    }
    if (trongHan) thuTinChuyen(p.userId, { id: userId, ten }, nk.id, moc, sau.chuyen?.luc ?? dsChuyen[0]?.luc, sau.chia);
    canhBao.push(...cauHetVai(ten, { hv: hetVaiHv, lop: [] }));
    if (giuHv) canhBao.push(`${giuHv} học viên đã có TVV khác — giữ nguyên.`);
    if (veLai.length) theoDoiVaiBaoPh({ studentIds: veLai });   // Đợt 71k: TVV giữ lại việc → Lead TVV, Head về theo dõi
    if (soVai) veLeadMoi(userId, p.userId);
    goTinVeBaoPh();
    xetLaiHen(p.userId);
    conn.prepare(`DELETE FROM notifications WHERE read_at IS NULL AND kind = 'nghi_chua_nguoi' AND dedup_key GLOB ? || '*'`).run(khoaTinXoa(userId));   // Đợt 65b
    veLaiNguoiCu(userId, p.userId);   // N140 PR-A2 (chủ SP 07/12): Case chờ nhận khi nghỉ về lại người được khôi phục
    const coMatKhau = !!(conn.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as any)?.password_hash;
    if (!coMatKhau) canhBao.push(truoc.phanCong ? 'Đặt lại mật khẩu để người này đăng nhập.' : 'Đặt lại mật khẩu để người này đăng nhập; phân công lớp làm lại ở hồ sơ lớp.');
    writeAudit({ actorUserId: p.userId, action: 'user.restore', entityType: 'users', entityId: userId, entityLabel: ten,
      before: { status: 'deleted' }, after: { status: 'active', email, soVai, soPc } });
    return { ok: true as const, canhBao };
  });
}
