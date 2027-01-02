import { tenMonNgan } from './normal.ts';

/**
 * NHÃN TIẾNG VIỆT CHO NHẬT KÝ THAY ĐỔI (PR-N1, UX-A A7): Quản trị › Nhật ký không hiện mã máy (`attempt.cancel_part`).
 * Mã mới chưa có nhãn → "Thao tác hệ thống" (mã thô vẫn ở `title` cho người cần tra). Phép kiểm N1 (11) quét mọi
 * `action: 'x.y'` ở máy chủ, nên thêm mã mới mà quên nhãn thì phép kiểm đỏ.
 */
const NHAN_NHAT_KY: Record<string, string> = {
  'attachment.add': 'Thêm bằng chứng', 'attachment.delete': 'Xoá bằng chứng',
  'attempt.absence_move': 'Dời lịch Test vì vắng', 'attempt.absence_move_undo': 'Huỷ quyết định dời lịch Test', 'attempt.absence_auto_move': 'Hệ thống tự dời do vắng lần 1', 'attempt.cancel': 'Huỷ cả lượt MT',
  'attempt.cancel_appointment': 'Huỷ lịch Test môn', 'attempt.doi_lop_tu_dong': 'Hệ thống chuyển bài sang lớp HV đang học',
  'attempt.ve_lop_luc_thi': 'Hệ thống trả bài về lớp lúc thi', 'attempt.ve_lop_luc_thi_khoi_phuc': 'Khôi phục lớp của bài (bỏ trả về lớp lúc thi)',
  'nguoi.thay': 'Đổi TVV, GV cho nhiều HV, lớp', 'nguoi.thay_hoan': 'Hoàn tác đổi TVV, GV cho nhiều HV, lớp',
  'attempt.tra_lop_cu': 'Hệ thống trả bài nhập nhầm về lớp cũ', 'attempt.tra_lop_cu_hoan_tac': 'Hoàn tác trả bài về lớp cũ', 'attempt.cancel_part': 'Huỷ phần còn lại của lượt',
  'attempt.unschedule': 'Huỷ lịch lượt (bỏ tuần, giữ lượt)',
  'attempt.huy_vang': 'Huỷ kỹ năng (vắng 2 lần)',
  'attempt.huy_tay': 'Huỷ điểm',   // GD-11c: một tên với ⋯ "Huỷ điểm" (NHAP-DIEM-a) — dòng nhật ký cũ cũng đọc tên mới
  'attempt.create': 'Tạo lượt Test', 'attempt.no_show_settled': 'Chốt vắng', 'attempt.recreate': 'Tạo lại lượt Test (số dùng lại)',
  'attempt.restore_part': 'Khôi phục phần đã huỷ', 'attempt.restore_skill': 'Khôi phục kỹ năng', 'attempt.khoi_phuc': 'Khôi phục lượt MT',
  'attempt.skip_skill': 'Xoá kỹ năng khỏi MT', 'attempt.sit_status': 'Ghi đã làm bài / vắng', 'attempt.skill_week': 'Dời lịch Test',
  'case.auto_from_sos': 'Tạo Case từ SOS', 'case.auto_from_giua_khoa': 'Tạo Case từ Progress Test', 'case.bo_tro.nop_ke_hoach': 'Nộp kế hoạch bổ trợ', 'case.backfill': 'Nhập bù Case đã xong', 'case.backfill.done': 'Nhập bù Case đã xong',
  /* N140 PR-A2 */ 'case.nhan_tiep_tuc': 'Nhận Case (Tiếp tục)', 'case.nhan_dung': 'Dừng Case sau bàn giao', 'case.nhan_hoan_tac': 'Hoàn tác nhận Case',
  'case.ban_giao_ngay': 'Bàn giao Case ngay', 'case.ban_giao_ngay_hoan_tac': 'Hoàn tác bàn giao Case ngay', 'case.ve_lai_nguoi_cu': 'Trả Case về GV cũ',
  'case.classify': 'Phân loại Case', 'case.close': 'Đóng Case', 'case.disposition': 'Kết luận Case', 'case.dismiss': 'Không cần theo dõi',
  'case.intervention': 'Thêm PA', 'case.intervention.complete': 'Kết thúc PA', 'case.intervention.reopen': 'Mở lại PA đã kết thúc', 'pa.xep_bu': 'Xếp bù tuần sau (HV vắng)', 'pa.xep_bu_hoan_tac': 'Hoàn tác xếp bù', 'case.outcome': 'Chốt Case', 'case.outcome_request': 'Xin chốt Case',
  'case.reopen': 'Mở lại Case', 'case.edit': 'Sửa Case', 'case.xac_nhan_s': 'Xác nhận Case Speaking', 'case.delete': 'Xoá Case', 'case.follow_until': 'Đổi hạn theo dõi Case', 'intervention.delete': 'Xoá PA', 'xin_xoa.request': 'Xin xoá Case / PA', 'intervention.undo_add': 'Hoàn tác thêm PA',
  'case.plan.approved': 'Duyệt đề xuất PA', 'case.plan.declined': 'Từ chối đề xuất PA', 'case.plan.comment': 'Góp ý đề xuất PA',
  'case.preset.confirm': 'Xác nhận PA theo quy chế', 'case.preset.replace': 'Thay PA theo quy chế', 'case.confirm': 'Xác nhận Case',
  'case.preset.confirm_undo': 'Hoàn tác xác nhận PA', 'case.confirm_undo': 'Hoàn tác xác nhận Case', 'case.xac_nhan_s_undo': 'Hoàn tác xác nhận Case Speaking',   // HOAN-TAC-XN
  'case.dismiss.request': 'Gửi Không cần theo dõi',
  'case.report': 'Tạo Case', 'case.report.merge': 'Ghi vào Case đang có', 'case.result.update': 'Kết quả PA', 'case.result.edit': 'Sửa kết quả PA', 'case.result.undo': 'Hoàn tác kết quả PA', 'case.result.edit_undo': 'Hoàn tác sửa kết quả PA', 'case.intervention.end_request': 'Xin kết thúc PA', 'case.result.delete': 'Xoá kết quả PA', 'case.plan.doi_pa': 'Đề xuất PA khác', 'case.plan.giu_pa_gv': 'Giữ PA của GV (gửi Head duyệt)', 'case.followup.edit': 'Sửa xem lại', 'intervention.edit': 'Sửa PA',
  'case.retired_score_fixed': 'Huỷ Case vì sửa điểm', 'case.xoa_overall_dat': 'Xoá Case vì HV đạt lại (chưa có PA xác nhận)', 'case.system_close': 'Hệ thống đóng Case', 'case.system_reopen': 'Mở lại Case hệ thống đã đóng', 'case.mo_lai_xoa_diem': 'Mở lại Case (nhập lại điểm)',
  'case.tam': 'Tạo Case tạm (chờ chốt SOS)', 'case.hoan_tac_chot': 'Hoàn tác xoá kỹ năng: Case về như trước', 'sos_coordination.go_thay_mt': 'Hoàn tác xoá kỹ năng: mở lại việc SOS của MT cũ', 'case.xoa_tam': 'Xoá Case tạm (trước khi chốt SOS)', 'case.bo_tam': 'Bỏ Case tạm vào Thùng rác (hết SOS trước khi chốt)', 'case.xoa_cho_chot_sos': 'Xoá Case "Chờ chốt SOS" cũ (đổi luật)',
  'class.assign': 'Phân công giáo viên', 'class.assign.hoan_tac': 'Hoàn tác phân công giáo viên', 'class.create': 'Tạo lớp', 'class.bulk_create': 'Tạo nhiều lớp', 'class.delete': 'Xoá lớp', 'class.finished': 'Kết thúc lớp', 'class.finish_scheduled': 'Hẹn kết thúc lớp', 'class.finish_cancelled': 'Huỷ hẹn kết thúc lớp', 'class.reopened': 'Mở lại lớp',
  'bao_cao_ph.luu': 'Viết báo cáo PH', 'bao_cao_ph.nguoi': 'Đổi người viết báo cáo PH', 'bao_cao_ph.nguoi_hoan': 'Hoàn tác đổi người viết báo cáo PH', 'bao_cao_ph.dat_nhanh': 'Đặt nhanh báo cáo PH', 'bao_cao_ph.hoan_dat_nhanh': 'Hoàn tác đặt nhanh báo cáo PH', 'bao_cao_ph.xuat': 'Xuất báo cáo PH',
  'bao_cao_ph.dot_bo': 'Bỏ đợt báo cáo PH', 'bao_cao_ph.dot_khoi_phuc': 'Khôi phục đợt báo cáo PH', 'bao_cao_ph.dot_them': 'Thêm đợt báo cáo PH',
  'bao_cao_ph.dot_xoa': 'Xoá đợt báo cáo PH', 'bao_cao_ph.dot_hoan_xoa': 'Khôi phục đợt báo cáo PH đã xoá', 'bao_cao_ph.dot_sua': 'Sửa đợt báo cáo PH', 'bao_cao_ph.dot_han': 'Sửa hạn đợt báo cáo PH', 'bao_cao_ph.bo_em': 'Bỏ báo cáo PH của học viên', 'bao_cao_ph.bo_em_khoi_phuc': 'Khôi phục báo cáo PH của học viên', 'bao_cao_ph.bo_phan': 'Báo cáo PH theo kỹ năng (cần / không cần)', 'xet_lai.quyet': 'Xét lại lộ trình', 'xet_lai.hoan_tac': 'Hoàn tác xét lại lộ trình', 'xet_lai.nhan_xet': 'Nhận xét xét lại (GVCN lớp mới)',
  'lenh_chuyen.tao': 'Quyết định chuyển lớp', 'lenh_chuyen.sua': 'Sửa quyết định chuyển lớp', 'lenh_chuyen.huy': 'Huỷ quyết định chuyển lớp', 'lenh_chuyen.khoi_phuc': 'Khôi phục quyết định chuyển lớp',
  'lenh_chuyen.thi_hanh': 'Thi hành quyết định chuyển lớp', 'ban_giao.ghi_mon': 'Ghi bàn giao môn', 'ban_giao.xac_nhan': 'GVCN xác nhận bàn giao', 'ban_giao.sua': 'Sửa bàn giao đã xác nhận', 'ban_giao.mo_lai': 'Mở lại bàn giao đã xác nhận', 'ban_giao.hoan_tac_mo_lai': 'Hoàn tác mở lại bàn giao', 'ban_giao.go_chen': 'Hoàn tác chèn bàn giao môn', 'ban_giao.bo_mon': 'Bỏ khỏi bàn giao', 'ban_giao.han': 'Sửa hạn bàn giao', 'ban_giao_lenh.xoa': 'Bỏ bàn giao', 'ban_giao.khoi_phuc_mon': 'Khôi phục môn vào bàn giao',
  'ban_giao_gv.gop_y': 'Góp ý bàn giao đổi GV', 'ban_giao_gv.nhan_xet': 'Nhận xét chung bàn giao đổi GV', 'ban_giao_gv.xac_nhan': 'Xác nhận bàn giao đổi GV', 'ban_giao_gv.xac_nhan_hv': 'Xác nhận một phần bàn giao đổi GV', 'ban_giao_gv.hoan_tac_xac_nhan': 'Hoàn tác xác nhận bàn giao đổi GV', 'ban_giao_gv.mo_lai': 'Mở lại bàn giao đổi GV', 'ban_giao_gv.mo_lai_hoan_tac': 'Hoàn tác mở lại bàn giao đổi GV', 'ban_giao_gv.go_chen': 'Hoàn tác chèn góp ý bàn giao đổi GV',
  'class.info': 'Sửa thông tin lớp', 'class.progress': 'Đổi tiến độ lớp', 'class.progress.doi_bai': 'Dời bài theo mốc lớp', 'class.transition': 'Chuyển tiếp lớp',
  'class.sua_ca_lop': 'Sửa thông tin cả lớp',   // OV-15i1: một mục cho cả lô (Lịch sử lớp)
  'cycle.baseline.clear': 'Xoá điểm đầu vào', 'cycle.baseline.set': 'Ghi điểm đầu vào', 'cycle.create': 'Mở lộ trình',
  'cycle.outcome': 'Kết luận lộ trình', 'cycle.thi_that': 'Kết quả thi thật', 'cycle.buoc_tiep': 'Bước tiếp sau thi', 'cycle.han_sau_thi': 'Gia hạn sau thi', 'cycle.mon_dang_ky': 'Đổi môn học', 'cycle.target.revise': 'Đổi Target', 'cycle.update': 'Sửa lộ trình',
  'discipline.acknowledge': 'Ghi nhận vi phạm (đã xem)', 'discipline.handle': 'Xác nhận xử lý vi phạm', 'discipline.edit': 'Sửa vi phạm của lần xử lý', 'discipline.delete': 'Xoá lần xử lý',
  'discipline.propose': 'Đề xuất Head duyệt xử lý Ý thức', 'discipline.apply': 'Head áp xử lý Ý thức', 'discipline.performed': 'Đã thực hiện xử lý Ý thức',
  'discipline.not_performed': 'Đưa lần xử lý về Chưa thực hiện', 'discipline.edit_info': 'Sửa ngày / người / mô tả lần xử lý', 'discipline.edit_files': 'Sửa tệp đính kèm lần xử lý', 'discipline.unacknowledge': 'Bỏ ghi nhận vi phạm',
  'discipline.declare_level': 'Xác nhận cấp bậc vi phạm từ trước', 'discipline.declare_level_edit': 'Sửa cấp bậc vi phạm', 'discipline.declare_level_undo': 'Hoàn tác cấp bậc vi phạm', 'discipline.declare_level_request': 'Gửi Head duyệt sửa cấp bậc vi phạm',
  'discipline.revoke_request': 'Xin thu hồi lần xử lý', 'discipline.revoke': 'Thu hồi lần xử lý', 'discipline.revoke_undo': 'Huỷ thu hồi lần xử lý', 'discipline.revoke_undo_undo': 'Hoàn tác khôi phục lần xử lý',   // LUAT-5
  'discipline.edit_lan': 'Sửa lần xử lý', 'discipline.edit_lan_undo': 'Hoàn tác sửa lần xử lý', 'discipline.propose_replace': 'Đề xuất đổi bậc lần xử lý',   // N159
  'discipline.huy_het_vi_pham': 'Hệ thống huỷ lần xử lý (hết vi phạm)', 'discipline.vao_thung_rac': 'Lần xử lý đã huỷ vào Thùng rác',
  'tinh_hinh.tu_chot': 'Hệ thống chốt Hỏi tình hình (không có trả lời)', 'nhan_tin.tu_chot': 'Hệ thống chốt Nhận thông tin (HV đã vào lớp)',   // PR-B   // N125 ②
  'discipline.measure_undo': 'Hoàn tác Xác nhận xử lý',   // [XM 5] rà 11/11
  'case.owner_assign': 'Gán người phụ trách Case',   // SUA-NO-RA (migrate prCvLoi)
  'signal.owner_assign': 'Chuyển Case chờ xác nhận nguyên nhân (người cũ nghỉ)',   // N69
  'measure.owner_assign': 'Chuyển lần xử lý vi phạm (người cũ nghỉ)',   // N69
  'case.owner_change': 'Đổi người phụ trách Case',   // R1-NO-CU (D17)
  'tinh_hinh.gui': 'Gửi tình hình học tập', 'tinh_hinh.sua': 'Sửa tình hình học tập', 'tinh_hinh.rut': 'Rút tình hình học tập',
  'tinh_hinh.hoan_tac': 'Hoàn tác gửi tình hình học tập', 'tinh_hinh.tra_loi': 'Ghi kết quả tình hình học tập', 'tinh_hinh.hoan_tac_tra_loi': 'Hoàn tác kết quả tình hình học tập',   // TINH-HINH
  'tinh_hinh.bo_rut': 'Hoàn tác rút tình hình học tập',   // S4-LUAT đề xuất 10
  /* TL-1 (N61): trả lại vi phạm. */
  'tra_lai.tao': 'Trả lại vi phạm', 'tra_lai.hoan_tac': 'Hoàn tác trả lại vi phạm', 'tra_lai.rut': 'Rút yêu cầu trả lại', 'tra_lai.da_sua': 'Sửa vi phạm bị trả lại', 'tra_lai.khong_sua': 'Gửi lại vi phạm, không sửa',
  'tra_lai.giu_nguyen': 'Giữ nguyên vi phạm bị trả lại', 'tra_lai.da_xoa': 'Xoá vi phạm bị trả lại', 'tra_lai.thu_hoi': 'Thu hồi lần xử lý bị trả lại', 'tra_lai.tvv_da_bao': 'TVV đã báo PH — đóng yêu cầu trả lại',
  'tra_lai.hoan_tac_gv': 'Hoàn tác GV gửi lại / giữ nguyên vi phạm bị trả lại',   // AUDIT-2111 B1-11
  /* GV-1 (N58): giao việc liên phòng ban + phần Meeting CX / GĐCN. */
  'giao_viec.giao': 'Giao việc cho người khác', 'giao_viec.mac_dinh': 'Trả việc về người theo luật', 'giao_viec.hoan_tac': 'Hoàn tác đổi người phụ trách',
  'xep_lich_lop.nhan': 'Nhận xếp lịch lớp', 'xep_lich_lop.bo': 'Bỏ nhận xếp lịch lớp', 'xep_lich_lop.hoan_tac': 'Hoàn tác nhận xếp lịch lớp',   // VAI-0 (N77)
  'nhan_tin.xac_nhan': 'Xác nhận đã nhận thông tin (CVXL)', 'nhan_tin.mo_lai': 'Mở lại việc Nhận thông tin',   // LPB-0 (N73)
  'giao_viec.han': 'Sửa hạn việc', 'giao_viec.hoan_tac_mo_lai': 'Hoàn tác mở lại việc', 'giao_viec.mo_ta': 'Sửa mô tả việc', 'giao_viec.ten': 'Đổi tên việc', 'giao_viec.ket_qua': 'Sửa kết quả việc', 'discipline.bao_ph_mo_lai': 'Mở lại Trao đổi với PH', 'tinh_hinh.mo_lai': 'Mở lại tình hình học tập', 'giao_viec.khan': 'Đổi Khẩn cấp', 'meeting_phan.xong': 'Hoàn thành phần Meeting', 'meeting_phan.sua': 'Sửa phần Meeting', 'meeting_phan.mo_lai': 'Hoàn tác phần Meeting', 'meeting_phan.huy_hop': 'Huỷ meeting', 'meeting_phan.khoi_phuc_hop': 'Khôi phục meeting', 'sos_cha.mo_ta': 'Sửa mô tả việc chính SOS', 'sos_cha.han': 'Gia hạn việc chính SOS', 'sos_cha.xong': 'Hoàn thành việc chính SOS', 'sos_cha.mo_lai': 'Hoàn tác việc chính SOS', 'sos_cha.tu_xong': 'Xong việc con cuối, việc chính SOS tự xong', 'sos_cha.de_mo': 'Để mở việc chính SOS', 'sos_cha.hoan_tac_tu_xong': 'Hoàn tác việc chính SOS tự xong', 'sos_cha.theo_doi': 'Đổi người theo dõi việc chính SOS', 'sos_cha.phu_trach': 'Đổi người phụ trách việc chính SOS', 'theo_doi_viec.theo_doi': 'Đổi người theo dõi việc',
  'discipline.bao_ph': 'Ghi kết quả báo phụ huynh', 'discipline.bao_ph_bo': 'Bỏ việc báo phụ huynh', 'discipline.bao_ph_khoi_phuc': 'Khôi phục việc báo phụ huynh', 'discipline.bao_ph_bao_lai': 'Báo lại phụ huynh (lịch meeting đổi)', 'discipline.bao_ph_bao_lai_hoan_tac': 'Hoàn tác báo lại phụ huynh',   // SV-YT-TVV
  'discipline.bao_ph_han': 'Sửa hạn báo phụ huynh', 'sos_coordination.han': 'Sửa hạn việc phối hợp SOS',   // HAN-BAO-PH
  'ke_hoach.hang_loat': 'Xếp lịch Test hàng loạt',
  'ke_hoach.hoan_tac': 'Hoàn tác xếp lịch Test',
  'ke_hoach.cp_tu_dong': 'Tự xếp Checkpoint của lớp',
  'measure.add_violations': 'Gom thêm vi phạm vào lần xử lý', 'measure.confirm': 'Xác nhận đã xử lý vi phạm', 'measure.create': 'Tạo lần xử lý vi phạm',
  'measure.delete': 'Xoá lần xử lý vi phạm', 'measure.edit': 'Sửa lần xử lý vi phạm', 'measure.note': 'Ghi chú lần xử lý vi phạm',
  'measure.remove_violation': 'Bỏ vi phạm khỏi PA',
  'mgmt_task.tu_xong': 'Xong việc con cuối, việc chính tự xong', 'mgmt_task.de_mo': 'Để mở việc chính', 'mgmt_task.hoan_tac_tu_xong': 'Hoàn tác việc chính tự xong',   // N295 ㉑
  'mgmt_task.dung_huy_chuyen': 'Dừng việc chính, huỷ luôn việc chuyển lớp', 'mgmt_task.mo_lai_chuyen': 'Mở lại việc chính, trả lại việc chuyển lớp',   // Đợt 65b
  'mgmt_task.create': 'Tạo công việc quản lý', 'mgmt_task.edit': 'Sửa công việc quản lý', 'mgmt_task.hoan_tac_giao': 'Hoàn tác đổi người phụ trách công việc', 'mgmt_task.xoa': 'Xoá công việc (Thùng rác)', 'mgmt_task.lap': 'Tạo việc lặp lại theo kỳ',
  'viec_lap.tao': 'Tạo việc lặp', 'viec_lap.sua': 'Sửa việc lặp', 'viec_lap.dung': 'Tạm dừng việc lặp', 'viec_lap.tiep': 'Tiếp tục việc lặp', 'viec_lap.xoa': 'Xoá việc lặp',   // Đợt 98
  'mgmt_task.dung_lap': 'Dừng lặp công việc', 'mgmt_task.tiep_lap': 'Hoàn tác Dừng lặp', 'task_group.create': 'Thêm hạng mục', 'task_group.rename': 'Đổi tên hạng mục',
  'task_group.hide': 'Ẩn hạng mục', 'task_group.show': 'Hiện hạng mục',   // VH-1, N427
  'mt.xuat_excel': 'Xuất Excel kết quả Test', 'ke_hoach.xuat_excel': 'Xuất Excel Kế hoạch Test', 'lich_thi.luu': 'Lưu kết luận lịch thi', 'hoc_vien.xuat_excel': 'Xuất Excel danh sách học viên', 'ke_hoach.xuat_diem': 'Xuất điểm Test',
  'regular.no_show': 'Báo vắng', 'regular.no_show_cleared': 'Bỏ báo vắng', 'regular.plan': 'Xếp lịch bài lớp thường',
  'request.approve': 'Duyệt yêu cầu', 'request.decline': 'Từ chối yêu cầu', 'request.approve_part': 'Đồng ý một phần yêu cầu', 'request.decline_part': 'Từ chối một phần yêu cầu', 'request.undo_part': 'Hoàn tác một phần đã duyệt', 'request.answer': 'Trả lời Xin ý kiến', 'request.undo': 'Huỷ quyết định duyệt',
  'request.create': 'Gửi yêu cầu duyệt', 'request.edit': 'Người gửi sửa yêu cầu', 'request.withdraw': 'Người gửi rút yêu cầu', 'request.undo_undo': 'Hoàn tác huỷ quyết định', 'request.withdraw_undo': 'Hoàn tác rút yêu cầu', 'request.answer_edit': 'Sửa câu trả lời Xin ý kiến',
  'cuoi_khoa.quyet': 'Head quyết hướng Final Test', 'cuoi_khoa.bo_tro_tao': 'Tạo bổ trợ miễn phí sau Final Test', 'cuoi_khoa.bo_tro_huy': 'Huỷ bổ trợ miễn phí (đổi quyết định)', 'cuoi_khoa.mini_test_dong': 'Đóng Mini Test (HV chuyển Fast Track)',
  'cuoi_khoa.mini_test': 'Ghi Mini Test', 'cuoi_khoa.ket_luan_ft': 'Chốt Kết quả đầu ra lên FT', 'cuoi_khoa.ky_vong_lop': 'Kết quả đầu ra cả lớp', 'cuoi_khoa.ky_vong_hoan_tac': 'Hoàn tác Kết quả đầu ra', 'cuoi_khoa.mini_test_hoan_tac': 'Hoàn tác Mini Test', 'cuoi_khoa.de_xuat_kq': 'GVCN đề xuất Kết quả đầu ra', 'lo_trinh.nhap': 'Lưu nháp lộ trình', 'ban_giao.lam_lai': 'Bàn giao cần làm lại',
  'regular.tong_cau': 'Đặt tổng số câu của lớp', 'regular.score': 'Nhập điểm lớp thường', 'regular.score.override': 'Sửa điểm lớp thường',
  'score.lich_su': 'Nhập điểm MT cũ',
  'score.huy_vuot': 'Huỷ điểm do dời vượt',
  'ket_qua_huy.bo': 'Bỏ kết quả đã huỷ khi xếp lại lượt',
  'score.khoi_phuc': 'Khôi phục',   // GD-11c: một tên với ⋯ "Khôi phục" (NHAP-DIEM-a)
  'report.unlock': 'Mở khoá báo cáo', 'report.relock': 'Khoá lại báo cáo',
  'role.permission.grant': 'Cấp quyền cho vai', 'role.permission.revoke': 'Bỏ quyền của vai', 'role.retired': 'Bỏ vai cũ', 'rule.changed': 'Đổi luật',
  'schedule.autoplan': 'Tự xếp lịch Test',
  'gop_y_tuan.ghi': 'Ghi góp ý hàng tuần', 'gop_y_tuan.xoa': 'Xoá góp ý hàng tuần',
  'bai_tren_lop.them': 'Ghi tiến độ trên lớp', 'bai_tren_lop.sua': 'Sửa tiến độ trên lớp', 'bai_tren_lop.xoa': 'Xoá tiến độ trên lớp',
  'tien_do_lop.luot': 'Ghi tiến độ trên lớp', 'tien_do_lop.hoan_tac': 'Hoàn tác tiến độ trên lớp',
  's_expert.them': 'Thêm S Expert', 's_expert.sua': 'Sửa S Expert', 's_expert.cham': 'Chấm S Expert', 's_expert.xoa': 'Xoá S Expert',
  'dau_ra.ghi': 'Ghi đánh giá đầu ra',   // UI-HO-SO-LOP (C17)
  'score.edit': 'Nhập điểm', 'score.override': 'Sửa điểm', 'score.no_show': 'Báo vắng', 'score.no_show_cleared': 'Bỏ báo vắng',
  'score.nhan_xet': 'Sửa nhận xét',
  'score.nhan_xet_phu_trach': 'Nhận xét GV phụ trách',   // OV-13k
  'score.dan_excel': 'Dán điểm từ Excel',   // OV-15b
  'score.dan_excel_hoan_tac': 'Hoàn tác dán điểm từ Excel',   // OV-15b
  'signal.assign': 'Giao xác nhận nguyên nhân', 'signal.dismissed': 'Bỏ qua, không lập Case', 'signal.linked': 'Nối vào Case',
  'signal.raised': 'Có Case chờ xác nhận nguyên nhân', 'signal.withdrawn': 'Rút Case chờ xác nhận nguyên nhân', 'signal.withdrawn_batch': 'Rút Case chờ xác nhận nguyên nhân hàng loạt',
  'sos_coordination.add': 'Thêm việc phối hợp SOS', 'sos_coordination.confirm': 'Xác nhận việc phối hợp SOS',
  'sos_coordination.remove': 'Bỏ việc phối hợp SOS', 'sos_coordination.reopen': 'Đưa lại / khôi phục việc phối hợp', 'sos_coordination.sync': 'Cập nhật việc phối hợp SOS',
  'sos_coordination.mo_tuyen': 'Chọn bước SOS, mở tuyến', 'sos_coordination.may_mo': 'Hệ thống mở đủ bước phối hợp SOS', 'sos_coordination.mo_tuyen_hoan_tac': 'Hoàn tác mở tuyến SOS',
  'sos_coordination.doi_buoc_hoan_tac': 'Hoàn tác đổi bước SOS',   // Đợt 42a
  'sos_coordination.huy_quyet_dinh_bo': 'Huỷ quyết định bỏ bước phối hợp SOS',   // PR-10 B1-10
  'sos_coordination.hoan_tac_mo_lai': 'Hoàn tác mở lại việc phối hợp SOS', 'sos_cha.hoan_tac_mo_lai': 'Hoàn tác mở lại việc chính SOS',   // PR-68: về "theo việc chính"
  'student.archive': 'Lưu trữ học viên', 'student.create': 'Thêm học viên', 'student.bulk_add': 'Thêm học viên hàng loạt', 'student.delete': 'Xoá học viên',
  'student.hang_loat': 'Làm nhiều học viên một lần', 'student.next_step': 'Ghi lộ trình tiếp theo', 'student.rejoin': 'Học lại', 'student.luu_tru_dong': 'Hệ thống đóng việc của HV đang Lưu trữ', 'student.luu_tru_dong_khoi_phuc': 'Khôi phục việc đã đóng khi HV vào Lưu trữ', 'student.rejoin_undo': 'Hoàn tác Học lại', 'student.finish_undo': 'Hoàn tác Kết thúc học', 'student.finish_undo_td': 'Hoàn tác Kết thúc học', 'student.ket_thuc_sang_td_undo': 'Hoàn tác Tạm dừng', 'student.quay_lai_lich': 'Quay lại học: dự kiến thi + kỹ năng học', 'student.hen_quay_lai': 'Hẹn quay lại học', 'student.pause_undo': 'Hoàn tác Tạm dừng', 'student.resume_undo': 'Hoàn tác Quay lại học', 'student.resume_undo_td': 'Hoàn tác Quay lại học', 'student.status_hoan_tac': 'Đổi trạng thái học (đã hoàn tác)', 'student.rejoin_hoan_tac': 'Học lại (đã hoàn tác)', 'student.rejoin_undo_hoan_tac': 'Hoàn tác Học lại', 'student.transfer_hoan_tac': 'Chuyển lớp (đã hoàn tác)', 'student.resume_undo_hoan_tac': 'Hoàn tác Quay lại học', 'student.status': 'Đổi trạng thái học', 'student.transfer': 'Chuyển lớp',
  'student.unarchive': 'Bỏ lưu trữ học viên', 'student.update': 'Sửa thông tin học viên',
  'task.create': 'Tạo công việc', 'task.update': 'Cập nhật công việc',
  'unit_report.link_task': 'Nối công việc vào báo cáo', 'unit_report.save': 'Lưu họp đơn vị', 'unit_report.unlink_task': 'Bỏ công việc khỏi báo cáo',
  'user.delete': 'Xoá tài khoản', 'user.restore': 'Khôi phục tài khoản', 'user_approved': 'Duyệt tài khoản', 'user_declined': 'Từ chối tài khoản', 'user_created': 'Tạo tài khoản', 'user_registered': 'Tự đăng ký tài khoản',
  'user_info_set': 'Sửa thông tin tài khoản', 'programme_created': 'Thêm chương trình', 'programme_updated': 'Sửa chương trình', 'programme_undone': 'Hoàn tác sửa chương trình', 'route_updated': 'Sửa lộ trình FT', 'chi_nhanh.sua': 'Sửa thông tin chi nhánh',
  'mo_sua_lich_test.bat': 'Mở sửa lịch Test', 'mo_sua_lich_test.tat': 'Tắt mở sửa lịch Test',
  'bang_quy_doi.sua': 'Sửa bảng quy đổi band', 'bang_quy_doi.khoi_phuc': 'Khôi phục bảng quy đổi band',
  /* QTV2-HAN */ 'cau_hinh.han_mac_dinh.sua': 'Sửa hạn mặc định', 'cau_hinh.han_mac_dinh.khoi_phuc': 'Khôi phục hạn mặc định',
  /* CAU-HINH-CASE-SOS */ 'cau_hinh_case_sos.sua': 'Sửa cấu hình Case & SOS', 'cau_hinh_case_sos.khoi_phuc': 'Khôi phục cấu hình Case & SOS',
  /* QTV2-BAND */ 'cau_hinh.ky_vong_ft.sua': 'Sửa kỳ vọng MT FT', 'cau_hinh.ky_vong_ft.khoi_phuc': 'Khôi phục kỳ vọng MT FT',
  'cau_hinh.nguong_thuong.sua': 'Sửa ngưỡng lớp thường', 'cau_hinh.nguong_thuong.khoi_phuc': 'Khôi phục ngưỡng lớp thường',
  'user_roles_set': 'Đổi vai tài khoản', 'user_roles_hoan_tac': 'Hoàn tác đổi vai tài khoản', 'user_permissions_set': 'Đổi quyền tài khoản', 'user_skills_set': 'Sửa kỹ năng tài khoản', 'password_reset': 'Đặt lại mật khẩu',
  'violation.delete': 'Xoá vi phạm', 'violation.edit': 'Sửa vi phạm', 'violation.record': 'Ghi vi phạm',
  'violation.khong_xu_ly': 'Không xử lý vi phạm', 'violation.khong_xu_ly.hoan_tac': 'Hoàn tác Không xử lý',   // LG-12
  'violation.khoi_phuc': 'Khôi phục vi phạm (về Chờ xử lý)', 'violation.khoi_phuc.hoan_tac': 'Hoàn tác Khôi phục vi phạm',
  'violation.khoi_phuc_rut': 'Khôi phục vi phạm hệ thống rút', 'violation.khoi_phuc_rut.hoan_tac': 'Hoàn tác Khôi phục vi phạm hệ thống rút',   // N158
  'violation.ghi_nhan': 'Chỉ ghi nhận vi phạm', 'violation.ghi_nhan.hoan_tac': 'Hoàn tác Chỉ ghi nhận',   // N246
  'work.remind': 'Nhắc việc',
  /* TU-b: trang Tutor. */
  'tutor.them': 'Thêm tutor', 'tutor.sua': 'Sửa tutor', 'tutor.xoa': 'Xoá tutor', 'tutor.tai_len': 'Tải danh sách tutor',
  'tutor.nhan_xet': 'Ghi nhận xét về tutor', 'tutor.nhan_xet_sua': 'Sửa nhận xét về tutor', 'tutor.nhan_xet_xoa': 'Xoá nhận xét về tutor',
  'tutor.gop_ten': 'Gộp tên tutor gõ tay', 'tutor.gop_hoan_tac': 'Hoàn tác gộp tên tutor', 'tutor.tai_len_hoan_tac': 'Hoàn tác tải danh sách tutor', 'tutor.xuat_so_buoi': 'Xuất số buổi của người dạy',
};

export function nhanHanhDongNhatKy(ma: string): string {
  return NHAN_NHAT_KY[ma] ?? 'Thao tác hệ thống';
}

/** OV-11b (QT-5): đối tượng "PET · reading_writing" (mã môn thô, ghi ở đường điểm lớp thường) → "PET · R+W"; nhãn khác giữ nguyên. */
export function nhanDoiTuongNhatKy(nhan: string): string {
  const m = /^(\S+) · ([a-z][a-z0-9_]*|m:.+)$/.exec(nhan);
  return m ? `${m[1]} · ${tenMonNgan(m[1], m[2])}` : nhan;
}
