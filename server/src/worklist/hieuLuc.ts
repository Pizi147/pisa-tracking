/**
 * Tệp LÁ (chỉ import db): tài khoản còn hoạt động + còn vai ở chi nhánh — tách khỏi `giaoViec.ts` (rà #2233 P1-6) để `yThuc/access.ts` dùng được mà không tạo vòng
 * import (access → giaoViec → phoiHop → metrics đọc hằng của phoiHop trước khi khởi tạo). `giaoViec.ts` xuất lại.
 */
import { db } from '../db.ts';
import { nho } from '../platform/nguCanhRequest.ts';

/** Câu SQL: tài khoản `uid` đang hoạt động + có vai đang hiệu lực ở chi nhánh `cn` (hoặc vai toàn hệ thống). */
export const HOAT_DONG_O = (uid: string, cn: string) => `EXISTS (SELECT 1 FROM users u_ JOIN user_roles ur_ ON ur_.user_id = u_.id WHERE u_.id = ${uid}
  AND u_.status = 'active' AND u_.deleted_at IS NULL AND ur_.status = 'active' AND (ur_.branch_id IS NULL OR ur_.branch_id = ${cn}))`;
/** N287 (chủ SP 20/12): câu SQL — tài khoản `uid` còn làm việc ở trường (hoạt động, chưa xoá, còn ít nhất một vai), KHÔNG xét chi nhánh. Cho người được chọn TAY
    (phụ trách, người giao, theo dõi thêm tay); người MẶC ĐỊNH theo luật vẫn `HOAT_DONG_O`. (`ur_` = bí danh vai trong `HOAT_DONG_O`: so với chính nó → vai nào cũng đạt.) */
export const CON_LAM = (uid: string) => HOAT_DONG_O(uid, 'ur_.branch_id');
/** Câu con: chi nhánh liên quan của việc chính tuyến `v` (id): chi nhánh việc, chi nhánh việc con còn sống, chi nhánh lớp cũ và lớp đến của các HV còn trong lần chuyển (đã huỷ hết: của mọi HV). */
const CN_VIEC_CHINH = (v: string) => `SELECT v_.branch_id AS cn FROM tasks v_ WHERE v_.id = ${v} UNION ALL SELECT v_.branch_id FROM tasks v_ WHERE v_.parent_task_id = ${v} AND v_.progress != 'stopped'
  UNION ALL SELECT c_.branch_id FROM tasks v_ JOIN lenh_chuyen_lop l_ ON l_.id IN ${LO_LENH_SQL('v_.tuyen_khoa')} JOIN classes c_ ON c_.id = l_.lop_dich_id WHERE v_.id = ${v} AND v_.tuyen_loai = 'chuyen_lop'
    AND (l_.trang_thai != 'huy' OR NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop k_ WHERE k_.id IN ${LO_LENH_SQL('v_.tuyen_khoa')} AND k_.trang_thai != 'huy'))
  UNION ALL SELECT c_.branch_id FROM tasks v_ CROSS JOIN task_students s_ ON s_.task_id = v_.id CROSS JOIN lenh_chuyen_lop l_ ON l_.student_id = s_.student_id AND l_.trang_thai = 'da_chuyen' AND l_.tao_luc <= v_.created_at
    JOIN classes c_ ON c_.id IN (l_.lop_nguon_id, l_.lop_dich_id) WHERE v_.id = ${v} AND v_.tuyen_loai = 'lo_trinh_moi'`;
/** Đầu tên việc "Admin nhận thông tin" (N569). */
export const DAU_ADMIN = 'Admin nhận thông tin';
/** Câu SQL: việc con `c` là việc Admin đã dừng ở chi nhánh không còn liên quan tới việc chính (HV đổi sang chi nhánh khác): người từng giữ thôi xem việc chính. */
export const ADMIN_ROI = (c: string) => `(${c}.title LIKE '${DAU_ADMIN}%' AND ${c}.progress = 'stopped' AND ${c}.branch_id NOT IN (${CN_VIEC_CHINH(`${c}.parent_task_id`)}))`;
/** Câu SQL (N570 ③): `uid` còn làm việc và có vai ở một chi nhánh liên quan của việc chính tuyến `v`. */
export const O_VIEC_CHINH = (uid: string, v: string) => `EXISTS (SELECT 1 FROM users u_ JOIN user_roles ur_ ON ur_.user_id = u_.id WHERE u_.id = ${uid} AND u_.status = 'active' AND u_.deleted_at IS NULL AND ur_.status = 'active'
  AND (ur_.branch_id IS NULL OR ur_.branch_id IN (${CN_VIEC_CHINH(v)})))`;
/* Đợt 74: nhớ một request GET (hỏi cho từng bước của Tuyến), request ghi hỏi thẳng. */
export const conLam = (uid: number): boolean => nho(`gv:con-lam:${uid}`, () => (db().prepare(`SELECT ${CON_LAM('?')} AS ok`).get(uid) as any).ok === 1);
/** Câu SQL: chi nhánh HIỆN TẠI của em `sid` (lớp đang học, không có → hồ sơ) — như `CHI_NHANH_EM`, theo biểu thức id em. */
export const CN_EM = (sid: string) => `COALESCE((SELECT c_.branch_id FROM enrollments e_ JOIN classes c_ ON c_.id = e_.class_id WHERE e_.student_id = ${sid} AND e_.status = 'active'
  ORDER BY e_.id DESC LIMIT 1), (SELECT s_.branch_id FROM students s_ WHERE s_.id = ${sid}))`;
/** N204 H1 (chủ SP 11/12): câu con — id mọi lệnh chuyển lớp CÙNG LÔ (lớp nguồn × ngày ra lệnh) với lệnh `l`. Việc chính Chuyển lớp = MỘT khung mỗi lô,
    `tuyen_khoa` = một lệnh của lô (neo) → so `tuyen_khoa IN (lô)` thay `= l`. Chỉ mục `ix_lenh_nguon`. Ở tệp lá: `giaoViec.ts` dùng lúc nạp. */
export const LO_LENH_SQL = (l: string) => `(SELECT l2_.id FROM lenh_chuyen_lop l1_ JOIN lenh_chuyen_lop l2_ ON l2_.lop_nguon_id = l1_.lop_nguon_id
  AND l2_.ngay_ra_lenh = l1_.ngay_ra_lenh WHERE l1_.id = ${l})`;
/** Câu SQL: quyết định chuyển lớp mà việc báo PH `v` đang nói tới. Việc đã xong của quyết định đã huỷ, rồi HV có quyết định mới y như PH đã nghe (cùng lớp đi, lớp đến, tuần): quyết định mới.
    Từ đó HV có việc báo PH khác (còn mở, đã xong) thì điều PH nghe đã khác → giữ quyết định cũ. Chỉ để ĐỌC; tính việc, Hoàn tác vẫn theo cột `lenh_chuyen_id`. */
export const LENH_BAO_PH_SQL = (v: string) => `COALESCE(CASE WHEN ${v}.trang_thai = 'xong' THEN (SELECT MAX(n_.id) FROM lenh_chuyen_lop o_ JOIN lenh_chuyen_lop n_ ON n_.student_id = o_.student_id AND n_.id > o_.id
    AND n_.lop_nguon_id = o_.lop_nguon_id AND n_.trang_thai != 'huy' AND n_.lop_dich_id || '|' || n_.tuan_bat_dau = ${v}.lenh_mau
  WHERE o_.id = ${v}.lenh_chuyen_id AND o_.trang_thai = 'huy' AND NOT EXISTS (SELECT 1 FROM viec_bao_ph w_ WHERE w_.student_id = ${v}.student_id AND w_.id > ${v}.id AND w_.lenh_chuyen_id IS NOT NULL AND w_.trang_thai != 'bo')) END, ${v}.lenh_chuyen_id)`;
/** N204 H1: việc `t` là KHUNG tuyến (việc chính máy tạo: Chuyển lớp, Đổi GV, tuyến lẻ) — không là việc cần làm của ai: không ở danh sách đang làm / Vừa xong / badge,
    người phụ trách thấy ở Đang theo dõi. Kết luận FT (`ket_luan_ft`) là việc thật của GVCN — không là khung. */
export const KHUNG_SQL = (t: string) => `(${t}.tuyen_loai IS NOT NULL AND ${t}.tuyen_loai != 'ket_luan_ft')`;
/** N226 L-VT3: việc tay GỐC tự giao cho mình (người tạo = người nhận; không việc con, không việc máy) — chỉ người đó + người theo dõi thấy; không vào số người khác xem. */
export const TU_GIAO_SQL = (t: string) => `(${t}.assignee_user_id IS NOT NULL AND ${t}.created_by IS ${t}.assignee_user_id AND ${t}.parent_task_id IS NULL AND ${t}.cha_loai IS NULL AND ${t}.tuyen_loai IS NULL)`;
/** Đợt 71f: việc chính (`cha_loai`) của việc con `t` đã xong hoặc bỏ, hoặc không còn dòng. Xử lý vi phạm, SOS, việc khung, dòng nhắc tính lúc đọc: ở đây coi như đã xong,
 *  `CHA_O_SQL` (giaoViec) mang khoá việc chính, `myWork` bỏ việc con khi việc chính còn ở danh sách (Đợt 83b). */
export const CHA_XONG_SQL = (t: string) => `COALESCE(CASE ${t}.cha_loai WHEN 'bao_ph' THEN (SELECT x_.trang_thai != 'mo' FROM viec_bao_ph x_ WHERE x_.id = ${t}.cha_id)
    WHEN 'meeting' THEN (SELECT x_.trang_thai != 'mo' FROM meeting_phan x_ WHERE x_.id = ${t}.cha_id) WHEN 'nhan_tin' THEN (SELECT x_.trang_thai != 'mo' FROM viec_nhan_tin x_ WHERE x_.id = ${t}.cha_id)
    WHEN 'tinh_hinh' THEN (SELECT x_.trang_thai != 'mo' FROM tinh_hinh_hoc_tap x_ WHERE x_.id = ${t}.cha_id) WHEN 'phoi_hop' THEN (SELECT x_.status != 'pending' FROM sos_coordination_actions x_ WHERE x_.id = ${t}.cha_id)
    WHEN 'da_thuc_hien' THEN (SELECT x_.status != 'da_duyet' FROM discipline_measures x_ WHERE x_.id = ${t}.cha_id) WHEN 'tra_lai' THEN (SELECT x_.trang_thai != 'mo' FROM vi_pham_tra_lai x_ WHERE x_.id = ${t}.cha_id) END, 1)`;
export const laTuGiao = (t: { created_by?: number | null; assignee_user_id?: number | null; parent_task_id?: number | null; cha_loai?: string | null; tuyen_loai?: string | null }) =>
  !!t.created_by && t.created_by === t.assignee_user_id && !t.parent_task_id && !t.cha_loai && !t.tuyen_loai;
/** Người `uid` còn hoạt động + còn vai ở chi nhánh hiện tại của em — quyền KHÔNG đến từ việc được giao (người trả vi phạm, người lập nháp, người nhận theo luật). Người được giao / người giao: `conLam` (N287). */
export const conHieuLuc = (uid: number, studentId: number) => (db().prepare(`SELECT ${HOAT_DONG_O('?', CN_EM('?'))} AS ok`).get(uid, studentId, studentId) as any).ok === 1;

/** N295 ⑭: người phải sửa yêu cầu trả lại `tl` (= `COALESCE(phu_trach_id, nguoi_nhan)`) là GVCN hiện tại của HV `sid` — câu con trong câu sẵn có, 0 câu thêm. Ngày VN (N394). */
export const SUA_LA_GVCN_SQL = (tl: string, sid: string) => `EXISTS (SELECT 1 FROM vi_pham_tra_lai t_ JOIN enrollments e_ ON e_.student_id = ${sid} AND e_.status = 'active'
    JOIN teacher_assignments ta_ ON ta_.class_id = e_.class_id AND ta_.is_core = 1 AND ta_.status = 'active' AND ta_.user_id = COALESCE(t_.phu_trach_id, t_.nguoi_nhan)
     AND ta_.effective_from <= date('now', '+7 hours') AND (ta_.effective_to IS NULL OR ta_.effective_to >= date('now', '+7 hours')) WHERE t_.id = ${tl})`;
