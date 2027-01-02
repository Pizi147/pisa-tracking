PRAGMA foreign_keys = ON;

-- ===================== TỔ CHỨC =====================
CREATE TABLE branches (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,          -- MB, BC, CP, HD, UB
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  dia_chi TEXT,                       -- CHI-NHANH-LIEN-HE: đầu tệp Báo cáo PH; Quản trị › Chi nhánh sửa
  so_dien_thoai TEXT
);

-- Đơn vị báo cáo cho họp tuần. Tutor part-time là đơn vị riêng, KHÔNG phải chi nhánh thứ sáu.
CREATE TABLE reporting_units (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  branch_id INTEGER REFERENCES branches(id),   -- NULL với đơn vị độc lập
  kind TEXT NOT NULL,                          -- branch | department
  seq INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active'
);

-- ===================== CHƯƠNG TRÌNH HỌC =====================
-- FT dùng Mock Test và band IELTS. Lớp thường (FOU/BE/ELE) dùng bài kiểm tra chấm theo
-- điểm đạt trên tổng điểm, KHÔNG đi qua bảng quy đổi IELTS.
--
-- Để bảng riêng thay vì viết cứng trong code: sau này chương trình đổi, hoặc trung tâm mở
-- một chương trình mới, thì thêm dữ liệu chứ không phải sửa mã nguồn. Nhưng CHỈ đến thế —
-- không dựng một công cụ thiết kế chương trình kéo thả.
CREATE TABLE programmes (
  code TEXT PRIMARY KEY,              -- FT | FOU | BE | ELE | mã tự đặt
  name TEXT NOT NULL,
  weeks INTEGER,                      -- số tuần của khoá; NULL với FT vì không cố định
  scoring_mode TEXT NOT NULL,         -- ielts_band | ratio
  nguong_dat REAL,                    -- OV-6b1: đạt từ (0.7 = 70 %), chỉ chương trình đúng/tổng; chép vào lớp lúc tạo
  lap_moi_tuan INTEGER,               -- OV-6b2: chương trình LIÊN TỤC — Checkpoint mỗi n tuần (weeks NULL); chép vào lớp lúc tạo (classes.moc_lap)
  bao_cao_ph_tu TEXT,                 -- Đợt 50a: ngày bật Báo cáo PH mỗi tháng (chương trình không có Test); trống = tắt
  bai_test TEXT,                      -- Đợt 50b: tên và bài Test tự đặt (JSON `docBaiTest`); trống = tên như trước; chép vào lớp lúc tạo
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);

-- Kỹ năng chương trình có đánh giá, theo đúng thứ tự hiển thị.
CREATE TABLE programme_skills (
  programme_code TEXT NOT NULL REFERENCES programmes(code),
  skill TEXT NOT NULL,
  seq INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (programme_code, skill)
);

-- Mốc kiểm tra tính theo TUẦN HỌC của lớp, không phải tuần thứ mấy của tháng.
-- FOU: giữa khoá tuần 4, cuối khoá tuần 8. BE/ELE: tuần 5 và tuần 10.
CREATE TABLE programme_checkpoints (
  programme_code TEXT NOT NULL REFERENCES programmes(code),
  kind TEXT NOT NULL,                 -- progress | final
  study_week INTEGER NOT NULL,
  PRIMARY KEY (programme_code, kind)
);

CREATE TABLE classes (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,          -- "CP FT 110" — máy ghép {CN} {ký hiệu} {số} (T1)
  branch_id INTEGER NOT NULL REFERENCES branches(id),
  kind TEXT NOT NULL,                 -- nhãn gốc do quản lý đặt: FT, FOUND, BE, ELE...
  -- Mã chương trình đã CHUẨN HOÁ. `kind` giữ nguyên chữ người dùng gõ (kể cả "FOUND" cũ),
  -- còn mọi tính toán đọc cột này. Không đổi mã lớp lịch sử chỉ vì đổi mã chương trình.
  programme_code TEXT REFERENCES programmes(code),
  route TEXT,                         -- LT1 | LT2, chỉ áp dụng lớp FT
  is_fast_track INTEGER NOT NULL DEFAULT 0,
  start_date TEXT,

  /*
   * TUẦN BẮT ĐẦU CỦA LỚP — mốc gốc để tính "lớp đang ở tuần thứ mấy".
   *
   * Với lớp Normal, tuần bắt đầu của TỪNG học viên không quan trọng bằng tuần bắt đầu của
   * LỚP: cả lớp làm Progress Test và Final Test cùng một tuần theo chương trình. Với lớp FT
   * thì ngược lại — mỗi em một lịch MT riêng theo tuần em vào học, nên cột này chỉ để tham
   * khảo.
   *
   * Dùng TUẦN chứ không dùng ngày: khai ngày cụ thể thì người nhập phải nhớ lớp khai giảng
   * đúng hôm nào, mà thông tin đó không ai giữ và cũng không đổi được kết quả tính toán nào.
   */
  start_period_id INTEGER REFERENCES report_periods(id),

  /*
   * MỐC KIỂM TRA DO NGƯỜI XẾP LẠI — ghi đè mốc mặc định của chương trình.
   *
   * FOU: tuần 4 và 8 · BE/ELE: tuần 5 và 10. Nhưng lớp nghỉ lễ, lớp học bù, lớp mở muộn là
   * chuyện có thật, nên Admin CN và Quản lý CN phải xê dịch được. NULL = dùng mốc mặc định
   * của chương trình; có số = người đã xếp lại và HỆ THỐNG KHÔNG ĐƯỢC GHI ĐÈ.
   */
  progress_week_override INTEGER,
  final_week_override INTEGER,

  -- Chụp lúc tạo lớp — PF1; NULL với FT. Cột *_override ở trên vẫn đè lên.
  so_tuan INTEGER,
  tuan_giua_khoa INTEGER,
  tuan_cuoi_khoa INTEGER,
  -- OV-6b1: chụp lúc tạo / đổi chương trình — FT: tuần học của từng MT ("[6,12,16]"), lớp thường: ngưỡng đạt. Quản trị sửa sau chỉ áp lớp mở sau.
  lich_mt TEXT,
  nguong_dat REAL,
  moc_lap INTEGER,                    -- OV-6b2: lớp liên tục — Checkpoint mỗi n tuần (bản chụp `programmes.lap_moi_tuan`); NULL = lớp có số tuần
  bai_test TEXT,                      -- Đợt 50b: bản chụp `programmes.bai_test`; trống = tên như trước
  cp_tu_dong INTEGER NOT NULL DEFAULT 0,   -- N557: lớp liên tục tự xếp Checkpoint kế (1 = bật)

  /*
   * LỚP NÀY HỌC TIẾP TỪ LỚP NÀO — chuỗi chuyển tiếp FOU → BE → FT.
   *
   * Hết khoá thì KHÔNG đổi loại ngay trên lớp cũ: làm thế là xoá mất dấu giai đoạn trước,
   * và ba tháng sau không ai trả lời được "hồi đó em học Foundation ở lớp nào". Thay vào
   * đó mở một LỚP MỚI rồi chuyển học viên sang, và cột này giữ sợi dây giữa hai lớp.
   */
  previous_class_id INTEGER REFERENCES classes(id),

  status TEXT NOT NULL DEFAULT 'active',   -- active | finished (PR-LT, Q16 — lớp thường đã hết khoá và không còn em active)
  note TEXT,
  created_at TEXT NOT NULL,
  finished_at TEXT   -- Ngày lớp thành 'finished' (PR-LT) — badge "Đã kết thúc {dd/mm/yyyy}" ở khu Lưu trữ.
);
CREATE INDEX idx_class_branch ON classes(branch_id);
CREATE INDEX idx_class_status ON classes(status);
-- Mã lớp trùng so bằng chuẩn hoá (bỏ "-", khoảng trắng, hoa/thường) — K5-68, = chuanHoaMaLop.
CREATE UNIQUE INDEX ux_classes_ma_chuan ON classes (lower(replace(replace(code, '-', ''), ' ', '')));

-- Kỹ năng lớp có học và số buổi chính mỗi tuần. Quản lý cấu hình, không suy từ tên lớp.
CREATE TABLE class_skills (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  sessions_per_week INTEGER NOT NULL DEFAULT 1,
  UNIQUE (class_id, skill)
);

-- ===================== NGƯỜI DÙNG & QUYỀN =====================
/*
 * TÀI KHOẢN NGƯỜI DÙNG.
 *
 * `email` là email ĐĂNG NHẬP, duy nhất, và phải có đuôi `.pisa@gmail.com` (owner chốt 7.1).
 * Email phụ nằm ở `user_emails` — mục 7.2 nói rõ "email(s)", số nhiều.
 *
 * `password_hash` lưu dạng băm scrypt kèm muối riêng từng người. Bản demo KHÔNG gửi email
 * thật và KHÔNG có luồng quên mật khẩu; quên thì Quản trị hệ thống đặt lại.
 *
 * `approval_state` tách khỏi `status` vì hai thứ khác nhau: `pending` là người mới tự đăng
 * ký và CHƯA ai duyệt, `status='inactive'` là tài khoản đã từng dùng rồi bị khoá. Gộp làm
 * một thì không phân biệt được "chưa được vào" với "đã bị cho ra".
 */
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  title TEXT,
  phone TEXT,
  password_hash TEXT,
  password_salt TEXT,
  approval_state TEXT NOT NULL DEFAULT 'approved',   -- approved | pending | declined
  /* Chi nhánh người đăng ký tự khai; người duyệt sửa được trước khi bấm duyệt. */
  requested_role TEXT,                                -- OV-13e: vai đề nghị (VAI_DANG_KY); cấp thật khi duyệt
  requested_branches TEXT,                            -- JSON mảng mã chi nhánh
  requested_note TEXT,
  approved_by INTEGER REFERENCES users(id),
  approved_at TEXT,
  decline_reason TEXT,
  status TEXT NOT NULL DEFAULT 'active',              -- active | deleted (PR-XOA: xoá mềm, còn dấu vết)
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  ngon_ngu TEXT,                                      -- PR-EN: 'vi' | 'en'; NULL = chưa chọn (web theo máy)
  da_xem_huong_dan INTEGER,                           -- HD-a: 1 = đã mở Hướng dẫn / bấm Ẩn dải "Mới dùng PISA?"; NULL = chưa
  chuong_dong_bo_luc TEXT,                            -- CHUONG-NHE: mốc đồng bộ thông báo tự động gần nhất; NULL = lần mở chuông kế đồng bộ ngay
  chuong_xem_luc TEXT,                                -- N235: lần mở chuông gần nhất — số "(n)" = tin chưa đọc tạo sau mốc này; NULL = chưa mở
  anh TEXT,                                           -- N369: khoá tệp ảnh đại diện đang dùng; NULL = chữ đầu
  anh_truoc TEXT                                      -- N369: ảnh trước đó, cho Hoàn tác
);

/* Email phụ. Email đăng nhập vẫn nằm ở `users.email` và không lặp lại ở đây. */
CREATE TABLE user_emails (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  email TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (user_id, email)
);

/*
 * KỸ NĂNG NGƯỜI NÀY PHỤ TRÁCH ĐƯỢC (mục 7.2) — khác hẳn phân công dạy ở một lớp cụ thể.
 *
 * Đây là "biết dạy được gì", dùng để gợi ý khi phân công. `teacher_assignments` mới là
 * "đang dạy gì ở lớp nào", và mới là thứ quyết định quyền nhập điểm.
 */
CREATE TABLE user_skills (
  user_id INTEGER NOT NULL REFERENCES users(id),
  skill TEXT NOT NULL,
  PRIMARY KEY (user_id, skill)
);

/*
 * QUYỀN CẤP RIÊNG CHO MỘT CÁ NHÂN, ngoài quyền đến từ vai trò (mục 7.3).
 *
 * Ví dụ owner đưa ra: cấp cho một Quản lý CN Monbay quyền QUAN SÁT toàn hệ thống. Không thể
 * làm điều đó bằng vai trò — sửa vai "Quản lý" là sửa cho tất cả Quản lý. `branch_id` để
 * trống nghĩa là phạm vi toàn hệ thống, đúng quy ước của `user_roles`.
 */
CREATE TABLE user_permissions (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  permission_id INTEGER NOT NULL REFERENCES permissions(id),
  branch_id INTEGER REFERENCES branches(id),
  note TEXT,
  granted_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE (user_id, permission_id, branch_id)
);

/*
 * LỘ TRÌNH (LT1, LT2, …) nay là DỮ LIỆU chứ không phải hằng số trong mã.
 *
 * Mục 7.3: Quản trị hệ thống tạo và sửa lộ trình. Trung tâm mở một lộ trình mới thì thêm
 * một dòng, không phải sửa mã nguồn rồi chờ cài lại.
 */
CREATE TABLE routes (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  note TEXT,
  seq INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  lich_mt TEXT                        -- OV-6b1: tuần học của từng MT ("[6,12,16]"), chép vào lớp FT lúc tạo
);

CREATE TABLE roles (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name_vi TEXT NOT NULL,
  -- 'active' = giao mới được. 'retired' = vai trò đã bỏ, chỉ còn để ĐỌC lịch sử.
  -- Vai đã bỏ không bị xoá dòng vì user_roles và nhật ký cũ còn trỏ vào nó.
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE permissions (
  id INTEGER PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  name_vi TEXT NOT NULL
);

CREATE TABLE role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id),
  permission_id INTEGER NOT NULL REFERENCES permissions(id),
  PRIMARY KEY (role_id, permission_id)
);

-- Mỗi grant giữ phạm vi riêng: quyền của role này không dùng được ở phạm vi của role khác.
CREATE TABLE user_roles (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  role_id INTEGER NOT NULL REFERENCES roles(id),
  branch_id INTEGER REFERENCES branches(id),   -- NULL = toàn hệ thống
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);
CREATE INDEX idx_user_roles_user ON user_roles(user_id);

-- GVCN: is_core = 1. GVBM: skill != NULL. Một người có thể có cả hai dòng ở cùng lớp.
CREATE TABLE teacher_assignments (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT,
  is_core INTEGER NOT NULL DEFAULT 0,
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL
);
CREATE INDEX idx_ta_user ON teacher_assignments(user_id);
CREATE INDEX idx_ta_class ON teacher_assignments(class_id);

-- ===================== HỌC VIÊN =====================
CREATE TABLE student_code_seq (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  next_value INTEGER NOT NULL
);

CREATE TABLE students (
  id INTEGER PRIMARY KEY,
  student_code TEXT NOT NULL UNIQUE,  -- ID ổn định, giữ nguyên khi chuyển lớp hoặc học lại
  full_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  dob TEXT,
  branch_id INTEGER REFERENCES branches(id),
  -- Chỉ ba trạng thái: active đang học | inactive tạm dừng | finished dừng hẳn.
  -- LT1/LT2 là lộ trình, KHÔNG phải trạng thái học viên.
  status TEXT NOT NULL DEFAULT 'active',
  finished_at TEXT,                   -- mốc tính thời điểm đưa vào lưu trữ
  archived_at TEXT,                   -- lưu trữ là cách ẩn khỏi danh sách, không phải trạng thái thứ tư
  consultant_name TEXT,               -- metadata hồ sơ, KHÔNG phải một vai trò tài khoản
  note TEXT,
  email TEXT,                         -- T8: bắt buộc khi thêm mới, HS cũ có thể trống — không vào badge Thiếu thông tin
  created_at TEXT NOT NULL,
  consultant_user_id INTEGER REFERENCES users(id),  -- PR-OV2a: TVV là NGƯỜI (vai consultant); consultant_name giữ để đọc
  -- OV-10b: liên hệ, không bắt buộc (không tính Thiếu thông tin); chỉ nhập ở hồ sơ HV + Sửa cả lớp
  phone TEXT, parent_name TEXT, parent_relation TEXT, parent_phone TEXT,
  -- N224 ⑩: hẹn Quay lại học tới tuần (Thứ Hai; NULL = không hẹn) + JSON đầu vào đã kiểm; khớp migrate/prN224.ts
  hen_quay_lai_tuan TEXT, hen_quay_lai TEXT
);
CREATE INDEX idx_student_name ON students(normalized_name);
CREATE INDEX idx_student_hen_quay_lai ON students(hen_quay_lai_tuan) WHERE hen_quay_lai_tuan IS NOT NULL;
CREATE TRIGGER trg_hen_quay_lai_het AFTER UPDATE OF status ON students WHEN NEW.status = 'active' AND NEW.hen_quay_lai IS NOT NULL
BEGIN
  UPDATE students SET hen_quay_lai_tuan = NULL, hen_quay_lai = NULL WHERE id = NEW.id;
END;
CREATE INDEX idx_student_consultant ON students(consultant_user_id);
-- GIAM-DOC-0611h: Case theo chi nhánh của em (listCases quyền chi nhánh) — không quét cả bảng.
CREATE INDEX idx_student_branch ON students(branch_id);
-- DOC-IT-5: danh sách Lưu trữ (`danhSachLuuTru`, Học viên & Lớp) — không quét cả bảng học viên.
CREATE INDEX idx_student_luu_tru ON students(archived_at) WHERE archived_at IS NOT NULL;

-- Lộ trình học. Mỗi lộ trình có TARGET và ngày thi IELTS riêng.
-- Học tiếp/học lại trong cùng lộ trình: số MT tăng tiếp, target giữ nguyên.
-- Sang lộ trình mới (LT1 -> LT2): đánh số MT lại từ 1 vì đã có target mới.
CREATE TABLE learning_cycles (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  seq INTEGER NOT NULL,               -- thứ tự lộ trình của học viên: 1, 2, ...
  route TEXT,                         -- LT1 | LT2 với FT; NULL với lớp thường
  route_ten TEXT,                     -- P7: tên lộ trình "Khác" (route = 'KHAC') do người dùng ghi
  mon_dang_ky TEXT,                   -- P8 (N13): JSON môn đã học ⊂ L R W1 W2 S (chỉ FT); NULL = đủ môn
  programme_code TEXT REFERENCES programmes(code),
  target_score REAL,                  -- điểm cam kết của CHÍNH lộ trình này
  reset_bac_y_thuc INTEGER NOT NULL DEFAULT 0,  -- N36: 1 = chuỗi đếm thang Ý thức bắt đầu lại ở lộ trình này (GVCN chọn khi đề xuất hoặc Quản lý khi ra lệnh / duyệt: "Reset bậc vi phạm" lúc chuyển)
  so_mt INTEGER,                      -- N239: Số lượng MT HV mua (máy xếp đủ số này); NULL = mặc định lộ trình (LT 3, RF 2); 0 = nhập HV FT để trống (thiếu thông tin)
  khong_cam_ket INTEGER NOT NULL DEFAULT 0,  -- Q29-1 (PR-KCK) + OV-9: 1 = dấu KCK — Target giữ (có thể trống); dưới kỳ vọng không SOS, chỉ Case nhẹ

  /*
   * TUẦN BẮT ĐẦU HỌC của học viên — TUẦN HỌC THỨ 1 của em.
   *
   * Đây là mốc gốc sinh ra lịch MT mặc định của lớp FT: MT1 tuần 6 · MT2 tuần 12 ·
   * MT3 tuần 16 · MT4 tuần 20 · MT5 tuần 24. Gắn vào LỘ TRÌNH chứ không gắn vào hồ sơ học
   * viên, vì sang LT2 là bắt đầu lại từ tuần 1 với một target mới.
   *
   * Bắt buộc với MỌI học viên (owner chốt 13/09/2026). Thiếu thì badge "Thiếu thông tin".
   */
  start_period_id INTEGER REFERENCES report_periods(id),

  /*
   * THÁNG/NĂM DỰ KIẾN THI, dạng 'YYYY-MM'. CHỈ áp dụng lớp FT.
   *
   * Tách khỏi `exam_period_id` vì hai thứ khác nhau về độ chắc chắn: tháng thi là thứ biết
   * ngay lúc tư vấn và dùng để xếp lịch cả khoá; tuần thi thì gần ngày đăng ký mới chốt
   * được. Ép khai tuần ngay từ đầu thì người ta chọn bừa một tuần rồi không ai sửa lại.
   *
   * Lớp Normal để TRỐNG và KHÔNG bị badge nhắc — các em đó chưa thi IELTS.
   */
  exam_month TEXT,

  /*
   * TUẦN DỰ KIẾN THI, khi đã biết chắc hơn tháng. Không lưu ngày cụ thể.
   *
   * Ba mức chắc chắn, hiển thị đúng như vậy:
   *   có tuần    → "W2 FEB 2027"
   *   chỉ tháng  → "FEB 2027 · chưa xác định tuần"
   *   chưa gì cả → "Chưa xác định"
   * Chỉ đếm ngược khi đã có tuần; biết mỗi tháng thì không đếm ngược.
   */
  exam_period_id INTEGER REFERENCES report_periods(id),
  exam_date TEXT,                     -- T9: ngày cụ thể; có ngày thì `exam_month` + `exam_period_id` suy từ ngày

  -- ĐIỂM XUẤT PHÁT. Phải ghi rõ NGUỒN, vì "em vào học ở mức nào" là câu hỏi khác hẳn
  -- "bài Mock đầu tiên được mấy điểm". Không có căn cứ thì để trống và hiển thị "chưa rõ",
  -- KHÔNG lấy MT1 làm điểm đầu vào.
  baseline_attempt_id INTEGER REFERENCES assessment_attempts(id),
  baseline_score REAL,                -- khi điểm đầu vào đến từ ngoài hệ thống
  baseline_source TEXT,               -- 'entrance' | 'previous_cycle' | 'external' | 'manual'
  baseline_note TEXT,

  /*
   * ĐIỂM ĐẦU VÀO TỪNG KỸ NĂNG (mục 12.1) — chỉ lớp Fast Track có.
   *
   * OVR nhập ĐỘC LẬP với bốn môn: nó là con số trên phiếu điểm chính thức, không phải trung
   * bình bốn cột này. Thiếu vài môn KHÔNG được lấy OVR lấp vào, và có đủ bốn môn cũng không
   * được ghi đè OVR bằng một phép tính — hai thứ đến từ hai nguồn khác nhau.
   *
   * WRITING LÀ MỘT CON SỐ, không tự chia W1/W2: phiếu điểm IELTS chỉ có một band Writing,
   * còn W1/W2 là cách chấm nội bộ của đợt MT. Chia đôi một con số không tồn tại là bịa.
   */
  baseline_listening REAL,
  baseline_reading REAL,
  baseline_writing REAL,
  baseline_speaking REAL,
  /* F09 / N144 (chủ SP 06/12): W1 / W2 đầu vào (có cả hai thì baseline_writing = writingBand 1:2); W gộp cũ chỉ có baseline_writing — không chia.
     Grammar: chữ tự do ("35/50", "70%"), không quy band, không vào Overall. Lớp thường: L · R · Grammar · S. */
  baseline_writing1 REAL,
  baseline_writing2 REAL,
  baseline_grammar TEXT,

  started_at TEXT NOT NULL,
  ended_at TEXT,
  status TEXT NOT NULL DEFAULT 'active',   -- active | completed | abandoned

  -- KẾT THÚC HÀNH CHÍNH KHÁC ĐẠT MỤC TIÊU. Đóng lộ trình không chứng minh em đã đạt target.
  outcome TEXT,                       -- 'reached' | 'not_reached' | 'unknown'
  outcome_attempt_id INTEGER REFERENCES assessment_attempts(id),
  outcome_score REAL,
  outcome_note TEXT,

  note TEXT,
  created_at TEXT NOT NULL,
  -- PR-TK (TK-K): KẾT QUẢ THI THẬT do GVCN nhập (FT). OVR ở `outcome_score`, `outcome` do máy ghi.
  thi_that_ngay TEXT, thi_that_l REAL, thi_that_r REAL, thi_that_w REAL, thi_that_s REAL,
  thi_that_khong_thi INTEGER NOT NULL DEFAULT 0, thi_that_nhap_boi INTEGER, thi_that_nhap_luc TEXT,
  thi_that_target REAL,   -- P12: Target lúc nhập / sửa KQ thi thật (NULL = dữ liệu trước migrate → đọc Target hiện tại)
  thi_that_lay_lai TEXT,  -- THI-LAI-1-KN: JSON { kn: ['l','r','s'], ngay } — kỹ năng lấy điểm KQ thi thật lần trước (em chỉ thi lại kỹ năng còn lại); NULL = thi đủ
  -- OV-8a: BƯỚC TIẾP SAU THI do QL chọn (ket_thuc | hoc_tiep | hoc_lai), ngày nghiệp vụ, người chọn, dữ liệu hoàn tác (JSON).
  buoc_tiep TEXT, buoc_tiep_luc TEXT, buoc_tiep_boi INTEGER, buoc_tiep_json TEXT,
  -- OV-13m: lựa chọn thêm tam_dung | lo_trinh_moi (ket_thuc = Thôi học); Thứ Hai "Hẹn bắt đầu" lộ trình mới (NULL = không hẹn / đã bắt đầu).
  buoc_tiep_hen TEXT,
  -- OV-13q: hạn sau thi đã gia hạn (NULL = ngày thi + 7), người / lúc / lý do, số lần gia hạn (0 = hệ thống lúc chuyển luật).
  han_sau_thi TEXT, han_sau_thi_boi INTEGER, han_sau_thi_luc TEXT, han_sau_thi_ly_do TEXT, han_sau_thi_so_lan INTEGER NOT NULL DEFAULT 0,
  -- OV-15f: Lịch thi — kết luận họp (giu-thang · chot-ngay · chuyen-thang · can-xac-nhan), tháng lúc kết luận, ghi chú họp + người / lúc ghi chú (NULL = chưa rà).
  lich_thi_ket_luan TEXT, lich_thi_thang TEXT, lich_thi_ghi_chu TEXT, lich_thi_ghi_chu_boi INTEGER, lich_thi_ghi_chu_luc TEXT,
  -- LICH-THI-NOI-THI: nơi thi thật (chữ ngắn, vd IDP · BC; NULL = chưa ghi).
  noi_thi TEXT,
  -- MT-QUA-THI: Head bỏ qua việc "MT sau ngày thi" — dấu (ngày thi + các MT; đổi thì việc hiện lại), người / lúc bỏ qua.
  mt_thi_bo_qua TEXT, mt_thi_bo_qua_boi INTEGER, mt_thi_bo_qua_luc TEXT,
  UNIQUE (student_id, seq)
);

-- Lịch sử đổi target. Sửa target KHÔNG được chấm lại quá khứ: mỗi lượt đánh giá đã chốt
-- target của chính nó tại `assessment_attempts.target_at_attempt`.
CREATE TABLE cycle_target_revisions (
  id INTEGER PRIMARY KEY,
  cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id),
  old_target REAL,
  new_target REAL,
  old_khong_cam_ket INTEGER NOT NULL DEFAULT 0,   -- PR-KCK: hai đầu của lần đổi có thể là "KCK" (target NULL)
  new_khong_cam_ket INTEGER NOT NULL DEFAULT 0,
  effective_from TEXT NOT NULL,       -- từ ngày này target mới có hiệu lực
  reason TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_target_rev_cycle ON cycle_target_revisions(cycle_id);
CREATE INDEX idx_cycle_student ON learning_cycles(student_id);
/* TD7: lộ trình FT chưa có kết quả thi thật (một phần) — trước SCAN cả learning_cycles. */
CREATE INDEX idx_cycle_cho_kq ON learning_cycles(student_id) WHERE route IS NOT NULL AND thi_that_khong_thi = 0 AND outcome_score IS NULL;
/* TURSO-1211: `SQL_CHO_KET_QUA_THI` — khoảng ngày thi `< hôm nay` thay đọc mọi lộ trình chờ kết quả. */
CREATE INDEX idx_cycle_cho_kq_ngay ON learning_cycles(COALESCE(thi_that_ngay, exam_date, ended_at)) WHERE route IS NOT NULL AND thi_that_khong_thi = 0 AND outcome_score IS NULL;
/* TD7: lộ trình FT có kết quả, chưa chọn bước tiếp (một phần, điều kiện = CO_KET_QUA của buocTiep.ts). */
CREATE INDEX idx_cycle_cho_buoc_tiep ON learning_cycles(student_id) WHERE route IS NOT NULL AND buoc_tiep IS NULL AND (thi_that_khong_thi = 1 OR (thi_that_l IS NOT NULL AND thi_that_r IS NOT NULL AND thi_that_w IS NOT NULL AND thi_that_s IS NOT NULL) OR outcome_score IS NOT NULL OR COALESCE(outcome, 'unknown') != 'unknown');
-- OV-15e: Kết quả thi › Thi thật lọc theo ngày thi thật trong khoảng.
CREATE INDEX idx_cycle_thi_that_ngay ON learning_cycles(thi_that_ngay) WHERE thi_that_ngay IS NOT NULL;
CREATE INDEX idx_cycle_khong_thi ON learning_cycles(exam_date) WHERE thi_that_khong_thi = 1;
-- DOC-IT-2: hẹn Lộ trình mới tới tuần (`batDauHenDenHan`, lượt quét nền) — không quét cả bảng.
CREATE INDEX idx_cycle_hen_lo_trinh ON learning_cycles(buoc_tiep_hen) WHERE buoc_tiep = 'lo_trinh_moi';
CREATE INDEX idx_cycle_hen_hoc_tiep ON learning_cycles(buoc_tiep_hen) WHERE buoc_tiep = 'hoc_tiep';

-- Lịch sử lớp. Chuyển lớp mở dòng mới, không ghi đè.
CREATE TABLE enrollments (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  status TEXT NOT NULL DEFAULT 'active',   -- active | paused | transferred | completed | withdrawn
  started_at TEXT NOT NULL,
  ended_at TEXT,
  end_reason TEXT,
  created_at TEXT NOT NULL,
  end_kind TEXT   -- "Kết thúc vì" (PR-LT, Q18, `lenLop.ts` → EndKind). Dòng cũ không có cột này thì suy từ `status`.
);
CREATE INDEX idx_enr_student ON enrollments(student_id);
CREATE INDEX idx_enr_class ON enrollments(class_id);

-- LỘ TRÌNH TIẾP THEO (PR-LT, Q1) — dự định của một em SAU lớp đang học, ghi trước khi thật sự chuyển.
CREATE TABLE lo_trinh_tiep_theo (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),   -- lớp (khoá) mà dự định nói "sau lớp này"
  huong TEXT NOT NULL,                                -- len_lop|fast_track|hoc_lai|bao_luu|dung_hoc|chua_quyet (PR-K26 gộp chua_ro, xep_sau)
  lop_du_kien_id INTEGER REFERENCES classes(id),
  muc_tieu REAL,
  thang_thi TEXT,                                     -- 'YYYY-MM'
  ghi_chu TEXT,
  ly_do TEXT,
  ngay_xem_lai TEXT,
  da_ap_dung_luc TEXT,                                -- ngày Chuyển tiếp lớp đã thực hiện dự định này
  updated_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  quyet_boi INTEGER REFERENCES users(id),             -- PR-LT2b: Quản lý đã quyết hướng (ghi khi thi hành lệnh chuyển 50–59%)
  quyet_luc TEXT,
  ky_vong_dat INTEGER,                                -- PR-LT2b, T49: 1 đạt · 0 không đạt · NULL chưa đánh dấu (BE/ELE lên FT)
  ky_vong_nguyen_nhan TEXT,                           -- 'trung_tam' | 'hoc_sinh'
  ky_vong_mon TEXT,                                   -- JSON ô chuẩn lớp cũ Quản lý chọn
  ky_vong_ghi_chu TEXT,                               -- Học sinh: phương án case-by-case
  huong_gvcn TEXT,                                    -- PR-LCb: Hướng GVCN đề xuất (OV-3b: chỉ đọc lịch sử, không ghi nữa)
  kq_de_xuat_dat INTEGER,                             -- OV-3b: GVCN đề xuất Kết quả đầu ra (1 đạt · 0 không đạt) — không chạy gì; QL chốt ở ky_vong_*
  kq_de_xuat_nguyen_nhan TEXT, kq_de_xuat_mon TEXT, kq_de_xuat_ghi_chu TEXT,
  kq_de_xuat_boi INTEGER REFERENCES users(id), kq_de_xuat_luc TEXT,
  ky_vong_tutor INTEGER,                              -- N163: Không đạt · Học viên: số buổi Tutor / kỹ năng (NULL / 0 = không Case)
  UNIQUE (student_id, class_id)
);
CREATE INDEX idx_ltt_class ON lo_trinh_tiep_theo(class_id);

/* OV-3b: NHÁP lộ trình tiếp theo của Quản lý — chỉ QL / Quản trị đọc; không lệnh, không MT0, không việc. Chốt (= ra lệnh) xoá nháp cùng giao dịch. */
CREATE TABLE lo_trinh_nhap (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  huong TEXT NOT NULL,
  lop_dich_id INTEGER REFERENCES classes(id),
  tuan TEXT, muc_tieu REAL, khong_cam_ket INTEGER NOT NULL DEFAULT 0, ngay_xem_lai TEXT, ghi_chu TEXT,
  sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  UNIQUE (student_id, class_id)
);
CREATE INDEX idx_ltn_class ON lo_trinh_nhap(class_id);

-- HÀNH TRÌNH HỌC. Đây là câu chuyện đọc được của một em, KHÔNG phải nhật ký kỹ thuật
-- (nhật ký kỹ thuật nằm ở `audit_logs`). Chỉ ghi sự kiện có ý nghĩa với người đọc.
CREATE TABLE journey_events (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  -- Sự kiện thuộc lộ trình nào. Thiếu thì để trống chứ không gán bừa vào lộ trình hiện tại.
  cycle_id INTEGER REFERENCES learning_cycles(id),
  event_type TEXT NOT NULL,
  -- NGÀY SỰ VIỆC XẢY RA, khác `created_at` là lúc ghi vào hệ thống. Ghi bù một buổi tuần
  -- trước thì event_date là tuần trước, created_at là hôm nay.
  event_date TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT,
  ref_table TEXT,
  ref_id INTEGER,
  -- Khoá chống trùng: lưu/thử lại nhiều lần chỉ để lại MỘT sự kiện.
  dedup_key TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_journey_student ON journey_events(student_id, event_date);
/* TD6: ngày có kết quả của một lộ trình (`j.cycle_id = c.id AND j.event_type = …`) — trước đây quét cả nhật ký cho từng lộ trình. */
CREATE INDEX idx_journey_cycle ON journey_events(cycle_id, event_type);
CREATE UNIQUE INDEX idx_journey_dedup ON journey_events(dedup_key) WHERE dedup_key IS NOT NULL;

-- ===================== KỲ / TUẦN =====================
-- Tuần thứ Hai–Chủ nhật. Tháng của tuần là tháng chứa thứ Năm. Mã dạng "W1 SEP".
CREATE TABLE report_periods (
  id INTEGER PRIMARY KEY,
  week_start TEXT NOT NULL UNIQUE,    -- khoá thật, kèm năm
  week_end TEXT NOT NULL,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL,
  week_no INTEGER NOT NULL,
  code TEXT NOT NULL,                 -- "W1 SEP 2026" — nhãn hiển thị, luôn kèm năm
  created_at TEXT NOT NULL
);
CREATE INDEX idx_period_code ON report_periods(year, month, week_no);

-- ===================== LƯỢT ĐÁNH GIÁ (MOCK TEST) =====================
-- Định danh = học viên + LỘ TRÌNH + lần thứ mấy trong lộ trình đó.
-- Không dùng từ "thi" cho Mock; "thi" chỉ dành cho kỳ IELTS chính thức.
CREATE TABLE assessment_attempts (
  id INTEGER PRIMARY KEY,
  cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  attempt_no INTEGER NOT NULL,        -- MT1, MT2, ... trong CHÍNH lộ trình này
  kind TEXT NOT NULL DEFAULT 'mock',  -- mock (FT); progress | final dành cho lớp thường
  class_id INTEGER REFERENCES classes(id),        -- lớp tại thời điểm đánh giá

  -- TUẦN KẾ HOẠCH do Quản lý chốt. Đây là tuần kết quả dùng cho mọi báo cáo và
  -- tổng hợp, nên một lượt chỉ thuộc đúng một tuần dù các kỹ năng mock lệch tuần.
  -- Có thể đã có tuần mà chưa có ngày; KHÔNG tự điền thứ Hai làm ngày mock giả.
  planned_period_id INTEGER REFERENCES report_periods(id),

  /*
   * AI XẾP TUẦN NÀY — và đây là cột giữ lời hứa "hệ thống không ghi đè cái Quản lý đã xếp".
   *
   *   'auto'   hệ thống đề xuất theo mốc tuần 6/12/16/20/24 tính từ tuần bắt đầu học
   *   'manual' một người đã chốt, hoặc đã sửa lại đề xuất của hệ thống
   *
   * Đổi tuần bắt đầu học thì chỉ những lượt còn 'auto' được tính lại. Lượt nào người đã
   * đụng vào thì đứng yên — đó là lý do cột này tồn tại, chứ không phải để thống kê.
   */
  plan_source TEXT NOT NULL DEFAULT 'manual',

  /*
   * KHÔNG có cột ngày thi cụ thể. Một lượt MT được xác định bằng ĐÚNG MỘT TUẦN.
   *
   * Trước đây có `lrw_scheduled_at` và `speaking_scheduled_at`; bỏ hẳn từ vòng 5 vì hai
   * cột đó tạo ra một đầu việc "cập nhật ngày MT" mà không ai dùng tới: mọi báo cáo, hạn
   * nhập điểm và bộ đếm đều đã đếm theo tuần. Cần biết buổi nào ngày nào thì xem lịch dạy
   * của lớp, không phải bắt khai lại ở đây.
   */

  status TEXT NOT NULL DEFAULT 'planned',         -- planned | done | cancelled
  cancel_reason TEXT,
  cancelled_at TEXT,
  target_at_attempt REAL,             -- target chốt tại lượt này, đổi hồ sơ không viết lại lịch sử
  kck_at_attempt INTEGER,             -- OV-11e (Q8): dấu KCK lúc lượt CHỐT (NULL = chưa chốt → đọc cờ hiện tại của lộ trình)
  route_at_attempt TEXT,              -- LO-TRINH-THEO-HV: lộ trình lúc thi, ghi khi em ĐỔI lộ trình mà lượt đã có điểm (NULL = theo `learning_cycles.route` của `cycle_id`)

  -- Hạn nhập điểm riêng, ghi đè hạn mặc định (thứ Tư tuần kế tiếp).
  deadline_override TEXT,
  deadline_override_by INTEGER REFERENCES users(id),
  deadline_override_at TEXT,
  deadline_override_reason TEXT,

  note TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT,
  lich_su INTEGER NOT NULL DEFAULT 0, -- MT lịch sử: tuần thi đã qua trước ngày tạo lượt, lưu lúc tạo (T34)
  o_cho_tu TEXT DEFAULT '',           -- TD7b: week_start sớm nhất của ô đang chờ điểm; NULL = hết ô chờ; '' = chưa tính (luôn được đọc). Tính ở fasttrack/conOCho.ts
  bo_mon TEXT,                        -- MON-CT-1311: bộ môn lượt đã ghi giữ khi Quản trị đổi môn chương trình (mảng JSON); NULL = theo chương trình
  tuan_goc_id INTEGER REFERENCES report_periods(id), -- N204 ①: tuần gốc (chỉ để HIỆN gốc + tuần bù); khác planned_period_id chỉ khi dời vì vắng / nghỉ. Đổi ở recomputeCompletionWeek + doiBaiTheoMoc
  luot_lop INTEGER,                   -- N564: Checkpoint thứ mấy CỦA LỚP `class_id`; NULL = bằng attempt_no (số của HV, không đi lùi khi chuyển lớp). Đọc bằng `luotLop` / `LUOT_LOP_SQL`
  UNIQUE (cycle_id, attempt_no)
);
CREATE INDEX idx_attempt_student ON assessment_attempts(student_id);
CREATE INDEX idx_attempt_period ON assessment_attempts(planned_period_id);
CREATE INDEX idx_attempt_class ON assessment_attempts(class_id);
/* TL-NAPBAI: vế lượt KHÔNG lịch kỹ năng của `napBai` cả chi nhánh — lớp chi nhánh + khung, tuần trong kỳ (idx_attempt_period đọc mọi chi nhánh). */
CREATE INDEX idx_attempt_lop_tuan ON assessment_attempts(class_id, planned_period_id);
/* TD6: lượt của một em ở một lớp — trước đây duyệt mọi lượt của lớp cho từng em. */
CREATE INDEX idx_attempt_student_class ON assessment_attempts(student_id, class_id);
/* TD7: lượt MT lịch sử chưa nhập (một phần) — trước đọc mọi lượt của mọi lớp đang chạy. */
CREATE INDEX idx_attempt_lich_su_cho ON assessment_attempts(class_id) WHERE lich_su = 1 AND status = 'planned';
/* TD7b: lượt còn ô chờ điểm (một phần) — Nợ điểm / Cần chấm / badge lớp chỉ đọc lượt có ô chờ, không quét mọi lượt đã chấm xong. */
CREATE INDEX idx_attempt_o_cho ON assessment_attempts(o_cho_tu) WHERE o_cho_tu IS NOT NULL AND status != 'cancelled';
/* TD7b: cùng cờ, theo lớp — câu giới hạn lớp / chi nhánh / giáo viên (Công việc, Lịch Test, badge lớp, Nợ điểm theo chi nhánh) chỉ đọc lượt ĐẾN HẠN của các lớp đó. */
CREATE INDEX idx_attempt_o_cho_lop ON assessment_attempts(class_id, o_cho_tu) WHERE o_cho_tu IS NOT NULL AND status != 'cancelled';
/* MT0-THEO-EM (chủ SP 06/11): MT0 của em — lớp FT hiện MT0 em mang theo (`MT0_THEO_EM_SQL`), đọc một dòng / em. */
CREATE INDEX idx_attempt_mt0 ON assessment_attempts(student_id) WHERE kind = 'mt0';

CREATE TABLE attempt_schedule_history (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  action TEXT NOT NULL,               -- created | week_set | lrw_set | speaking_set | cancelled | reopened | skill_skipped | skill_restored | deadline_set | deadline_cleared
  field TEXT,
  old_value TEXT,
  new_value TEXT,
  reason TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_ash_attempt ON attempt_schedule_history(attempt_id);

-- Mặc định MỌI kỹ năng đánh giá đều bắt buộc. Bảng này chỉ ghi NGOẠI LỆ:
-- khi thực tế học viên không mock một kỹ năng, Quản lý/Admin CN đánh dấu ở đây và
-- SOS được tính trên các kỹ năng còn lại. Không có dòng nào = phải chờ đủ bốn kỹ năng.
-- Skill ở đây là kỹ năng ĐÁNH GIÁ (writing là một môn, không tách W1/W2).
CREATE TABLE attempt_skill_skips (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  skill TEXT NOT NULL,                -- listening | reading | writing | speaking
  reason TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE (attempt_id, skill)
);

/*
 * LỊCH THI RIÊNG TỪNG KỸ NĂNG trong một đợt (mục 10.1).
 *
 * Một đợt MT vẫn là MỘT đợt, có một định danh, một bảng điểm và một kết luận. Nhưng ngoài
 * đời các kỹ năng của nó KHÔNG thi cùng lúc: FT hay thi R/L/W một buổi rồi Speaking tuần
 * sau; lớp Normal có thể trải bốn môn ra hai ba tuần. Trước vòng 7 cả đợt dùng chung một
 * tuần, nên dời Speaking là kéo theo hạn chấm của cả ba môn đã thi xong từ tuần trước.
 *
 * Bảng này là NƠI SỞ HỮU DUY NHẤT của bốn câu hỏi, hỏi riêng cho từng kỹ năng:
 *
 *   1. có nằm trong phạm vi yêu cầu của đợt này không   → `required`
 *   2. thi tuần nào                                     → `planned_period_id`
 *   3. đã thi, đã vắng hay đã huỷ phần thi              → `sit_status`
 *   4. hạn chấm là ngày nào                             → suy từ (2) + `deadline_override`
 *
 * `assessment_attempts.planned_period_id` KHÔNG biến mất: nó trở thành TUẦN KẾ HOẠCH HOÀN
 * TẤT của cả đợt — tuần muộn nhất trong các kỹ năng bắt buộc (mục 10.7) — và được tính lại
 * mỗi khi một kỹ năng đổi tuần. Nhờ đó bảng kết quả theo tuần vẫn đếm mỗi đợt đúng một lần.
 *
 * Kỹ năng ở đây là kỹ năng ĐÁNH GIÁ: Writing là MỘT môn thi, không tách W1/W2. Hai task
 * Writing chấm riêng nhưng luôn làm trong cùng một buổi, nên chúng dùng chung một lịch.
 */
CREATE TABLE attempt_skills (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  skill TEXT NOT NULL,                -- listening | reading | writing | speaking

  /*
   * PHẠM VI YÊU CẦU. Mặc định 1. Đặt 0 nghĩa là ngay từ đầu đợt này không yêu cầu kỹ năng
   * đó — KHÁC hẳn "có yêu cầu nhưng chưa có điểm", và cũng khác "đã xếp lịch mà vắng".
   * Lớp Normal luôn phải đủ bốn môn nên không bao giờ có dòng `required = 0`.
   */
  required INTEGER NOT NULL DEFAULT 1,
  scope_reason TEXT,
  scope_by INTEGER REFERENCES users(id),
  scope_at TEXT,

  -- Tuần thi CỦA CHÍNH KỸ NĂNG NÀY. Trống = chưa xếp; không suy ra từ tuần của đợt.
  planned_period_id INTEGER REFERENCES report_periods(id),
  /*
   * 'auto'   tuần này thừa hưởng từ tuần chung của đợt, chưa ai chốt riêng cho kỹ năng
   * 'manual' một người đã xếp riêng tuần cho kỹ năng này
   * Cơ chế tự tính lịch theo tuần bắt đầu học chỉ được đụng vào dòng 'auto' (mục 10.4).
   */
  plan_source TEXT NOT NULL DEFAULT 'auto',

  -- scheduled (chưa xác nhận gì) | sat (đã thi) | absent (đã xác nhận vắng) | cancelled
  sit_status TEXT NOT NULL DEFAULT 'scheduled',
  sit_by INTEGER REFERENCES users(id),
  sit_at TEXT,
  sit_note TEXT,

  -- Hạn chấm riêng cho ĐÚNG kỹ năng này, đè lên hạn riêng của cả đợt và hạn mặc định.
  deadline_override TEXT,
  deadline_override_by INTEGER REFERENCES users(id),
  deadline_override_at TEXT,
  deadline_override_reason TEXT,

  /*
   * Số lần đã dời vì VẮNG, đếm riêng cho KỸ NĂNG NÀY TRONG ĐỢT NÀY (mục 10.6).
   * Không dùng chung một lượt miễn phí cho cả R/L/W và Speaking. Dời chủ động của Quản lý
   * không làm tăng con số này.
   */
  absence_move_count INTEGER NOT NULL DEFAULT 0,
  /*
   * VẮNG NÀY SINH RA TỪ VIỆC CHỐT DẤU "-" (S11). Trước đây nhận biết bằng `sit_note` bắt đầu "Không dự thi" — một chuỗi chữ
   * làm cờ, lượt biên tập chữ sau sẽ vô tình gỡ nó. 1 khi `settleGroup` chốt; mọi đường đổi `sit_status` khác đặt lại 0.
   */
  absent_from_no_show INTEGER NOT NULL DEFAULT 0,
  -- PR-MTa (T3): 1 = phần thi huỷ vì VẮNG LẦN 2 (sit_status = 'cancelled'). GVCN "Xin dời" / Quản lý "Không mock lại".
  huy_vang INTEGER NOT NULL DEFAULT 0,
  -- Rà 11/11 G1-02: `plan_source` ngay trước lần "-" dời kỹ năng — Bỏ vắng / Hoàn tác trả lại đúng nguồn. NULL = chưa nhớ (giữ nguồn hiện tại).
  plan_source_truoc_vang TEXT,
  -- P8 (N13): Writing chỉ học một task → task bỏ ('writing1' | 'writing2'); Writing = task đã học. NULL = đủ hai task.
  bo_task TEXT,

  created_at TEXT NOT NULL,
  updated_at TEXT,
  -- TL-NAPBAI: chi nhánh lớp của lượt — chỉ trigger ghi (thêm lịch / lượt, lượt đổi lớp, ô đổi lượt, lớp đổi chi nhánh); lượt không lớp → NULL.
  branch_id INTEGER,
  UNIQUE (attempt_id, skill)
);
CREATE INDEX idx_attempt_skills_attempt ON attempt_skills(attempt_id);
CREATE INDEX idx_attempt_skills_period ON attempt_skills(planned_period_id);
/* TL-NAPBAI: `napBai` cả chi nhánh đi từ ô kỹ năng của chi nhánh trong kỳ (không đọc ô mọi chi nhánh — #724). */
CREATE INDEX idx_attempt_skills_cn_tuan ON attempt_skills(branch_id, planned_period_id, attempt_id);
CREATE TRIGGER trg_attempt_skills_cn AFTER INSERT ON attempt_skills
BEGIN
  UPDATE attempt_skills SET branch_id = (SELECT c.branch_id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.id = NEW.attempt_id)
  WHERE id = NEW.id;
END;
CREATE TRIGGER trg_attempt_doi_lop_cn AFTER UPDATE OF class_id ON assessment_attempts WHEN NEW.class_id IS NOT OLD.class_id
BEGIN
  UPDATE attempt_skills SET branch_id = (SELECT c.branch_id FROM classes c WHERE c.id = NEW.class_id) WHERE attempt_id = NEW.id;
END;
CREATE TRIGGER trg_attempt_moi_cn AFTER INSERT ON assessment_attempts
BEGIN
  UPDATE attempt_skills SET branch_id = (SELECT c.branch_id FROM classes c WHERE c.id = NEW.class_id) WHERE attempt_id = NEW.id;
END;
/* N204 ①: tuần gốc = tuần lúc tạo, mọi đường INSERT (prN204TuanGoc.ts). */
CREATE TRIGGER trg_attempt_tuan_goc AFTER INSERT ON assessment_attempts WHEN NEW.tuan_goc_id IS NULL AND NEW.planned_period_id IS NOT NULL
BEGIN
  UPDATE assessment_attempts SET tuan_goc_id = NEW.planned_period_id WHERE id = NEW.id;
END;
CREATE TRIGGER trg_attempt_skills_doi_luot_cn AFTER UPDATE OF attempt_id ON attempt_skills WHEN NEW.attempt_id IS NOT OLD.attempt_id
BEGIN
  UPDATE attempt_skills SET branch_id = (SELECT c.branch_id FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.id = NEW.attempt_id)
  WHERE id = NEW.id;
END;
CREATE TRIGGER trg_lop_doi_cn AFTER UPDATE OF branch_id ON classes WHEN NEW.branch_id IS NOT OLD.branch_id
BEGIN
  UPDATE attempt_skills SET branch_id = NEW.branch_id WHERE attempt_id IN (SELECT a.id FROM assessment_attempts a WHERE a.class_id = NEW.id);
END;

/*
 * ĐỀ NGHỊ DỜI LỊCH DO VẮNG — mục 10.6.
 *
 * Lần đầu vắng một kỹ năng, GVCN tự dời được, và dời đúng TUẦN KẾ TIẾP của lịch đang có —
 * không chọn tuỳ ý, không lấy tuần hiện tại để nhảy nhiều tuần khi xử lý muộn. Từ lần thứ
 * hai trở đi thì phải có Quản lý duyệt, và bảng này là chỗ lời đề nghị đó nằm chờ.
 *
 * HẠN DUYỆT LÀ TRƯỚC KHI TUẦN MỚI BẮT ĐẦU. Quá hạn mà chưa ai trả lời thì phần thi/lịch hẹn
 * bị huỷ — vì để nguyên thì em có một lịch thi mà không ai xác nhận, và cả đợt treo theo nó.
 * Huỷ KHÔNG xoá điểm hay lịch sử: nó chỉ dừng đúng hàng công việc của phần đã huỷ.
 *
 * `idempotency_key` chặn hai lần gửi cùng một đề nghị (bấm hai lần, mạng chập) biến thành
 * hai lần dời.
 */
CREATE TABLE skill_move_requests (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  skill TEXT NOT NULL,
  /* Lần dời do vắng thứ mấy của CHÍNH kỹ năng này trong CHÍNH đợt này. */
  move_no INTEGER NOT NULL,
  from_period_id INTEGER REFERENCES report_periods(id),
  to_period_id INTEGER NOT NULL REFERENCES report_periods(id),
  reason TEXT,
  requested_by INTEGER REFERENCES users(id),
  requested_on TEXT NOT NULL,
  /* Hạn Quản lý phải trả lời: ngày TRƯỚC khi tuần mới được đề nghị bắt đầu. */
  decide_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | declined | expired | withdrawn
  decided_by INTEGER REFERENCES users(id),
  decided_at TEXT,
  decision_note TEXT,
  /* Phần thi/lịch hẹn đã bị huỷ vì từ chối hoặc hết hạn — chờ Quản lý khôi phục. */
  cancelled_part INTEGER NOT NULL DEFAULT 0,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  UNIQUE (attempt_id, skill, move_no)
);
CREATE INDEX idx_move_req_attempt ON skill_move_requests(attempt_id);
CREATE INDEX idx_move_req_open ON skill_move_requests(status, decide_by) WHERE status = 'pending';

-- Mỗi kỹ năng NHẬP ĐIỂM một dòng.
-- Không có dòng, hoặc có dòng mà `band` còn trống = CHƯA NHẬP ĐIỂM.
CREATE TABLE assessment_scores (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  skill TEXT NOT NULL,                -- listening | reading | writing1 | writing2 | speaking
  -- Không lưu ngày làm bài của riêng kỹ năng: lượt MT thuộc về một TUẦN, và thời điểm cần
  -- biết duy nhất là lúc điểm được nhập (`entered_at`).
  raw_score INTEGER,                  -- FT: số câu đúng 0..40 với L/R. Normal: ĐIỂM ĐẠT.
  -- TỔNG ĐIỂM của chính đề đó. Lớp Normal bắt buộc có, vì thang điểm KHÔNG cố định giữa các
  -- môn và các đề; không có tổng thì không tính được tỷ lệ đạt.
  raw_total INTEGER,
  c1 REAL, c2 REAL, c3 REAL, c4 REAL, -- bốn tiêu chí, chỉ với writing1/writing2/speaking
  band REAL,                          -- band IELTS, hoặc NULL khi chưa nhập điểm
  result_date TEXT,                   -- ngày có kết quả, để đo thời gian chấm
  entered_by INTEGER REFERENCES users(id),
  entered_at TEXT,
  note TEXT,
  /*
   * DẤU '-' = "KHÔNG CÓ BÀI" (rule book §17.1, PR-G). KHÔNG phải điểm 0 và KHÔNG xoá điểm: nó là một
   * lời khai của người được phân công nhập điểm rằng em có lịch tuần đó nhưng không làm bài.
   *
   *   no_show_period_id   tuần lịch của bài LÚC báo. Lịch dời sang tuần khác thì dấu này hết nghĩa —
   *                       nó nói về một tuần cụ thể, không phải về học viên.
   *   no_show_late        1 = nhập khi tuần đó ĐÃ kết thúc → chờ Quản lý hiệu chỉnh, không tự chốt (C10).
   *   no_show_settled_at  lúc đã chốt "không dự thi". Có giá trị thì việc chốt KHÔNG lặp lại — mỗi
   *                       lần lịch/kỹ năng chỉ chốt một lần dù tác vụ chạy bao nhiêu lần.
   *   no_show_cu          1 = dấu ghi ở MT cũ (PR-MTa T23): chốt cuối "Không dự thi" ngay lúc ghi, không bao giờ vào luồng vắng.
   */
  no_show_period_id INTEGER REFERENCES report_periods(id),
  no_show_by INTEGER REFERENCES users(id),
  no_show_at TEXT,
  no_show_late INTEGER NOT NULL DEFAULT 0,
  no_show_settled_at TEXT,
  no_show_cu INTEGER NOT NULL DEFAULT 0,
  -- PR-HSM (YC-13.5, T39), OV-4b: nhận xét của MỘT BÀI NHẬP (L/R/W1/W2/S Mock; lớp thường: từng môn), 1–1000 ký tự.
  -- GV chấm chỉ dòng speaking: tài khoản HOẶC tên người ngoài (tối đa một trong hai khác NULL).
  -- Ô mất hết điểm (Huỷ điểm, Thi lại) thì cả ba về NULL; bản cũ nằm trong nhật ký `score.nhan_xet`.
  comment TEXT,
  examiner_user_id INTEGER REFERENCES users(id),
  examiner_name TEXT,
  -- PR-Pb2-b (Q13): NGÀY NGHIỆP VỤ lần đầu ô có điểm. Sửa sau không đổi; ô mất hết điểm → NULL; dấu "-" không đặt. Bảng GV "Chấm điểm đúng hạn".
  nhap_dau_ngay TEXT,
  -- OV-12b (chủ SP 14/10): nhóm nguyên nhân của ô MT DƯỚI kỳ vọng — JSON mảng mã `ISSUE_TAXONOMY` theo thứ tự chọn (phần tử đầu = chính).
  -- NULL = không cần (đạt / chưa điểm / không phải MT) hoặc dữ liệu trước luật. Xoá điểm hay sửa thành đạt → NULL.
  nhom_nguyen_nhan TEXT,
  -- OV-13k (chủ SP 15/10): Speaking chấm chéo — nhận xét RIÊNG của GV phụ trách Speaking lớp (không đè `comment` của người chấm) + người / lúc lưu;
  -- `cho_phu_trach_xem` = 1 khi người chấm chéo vừa lưu nhận xét mà GV phụ trách chưa lưu (việc "Xem nhận xét Speaking"). Ô mất hết điểm → NULL / 0.
  nhan_xet_phu_trach TEXT,
  nhan_xet_phu_trach_by INTEGER REFERENCES users(id),
  nhan_xet_phu_trach_at TEXT,
  cho_phu_trach_xem INTEGER NOT NULL DEFAULT 0,
  UNIQUE (attempt_id, skill)
);
CREATE INDEX idx_score_attempt ON assessment_scores(attempt_id);
/* TD7a: ô S Mock chờ GV phụ trách xem ("Xem nhận xét Speaking") — chỉ mục một phần, câu xem_nx_s khỏi quét cả bảng. */
CREATE INDEX idx_score_cho_phu_trach ON assessment_scores(attempt_id) WHERE skill = 'speaking' AND cho_phu_trach_xem = 1;
/* S1: lượt GV đã chấm Speaking (chỉ số MỘT GV — `napBai`) — chỉ mục một phần, không quét cả bảng điểm. */
CREATE INDEX idx_score_examiner ON assessment_scores(examiner_user_id) WHERE examiner_user_id IS NOT NULL;

-- Ước lượng của giáo viên. Tách hoàn toàn khỏi điểm chính thức, chỉ ghi thêm dòng mới
-- nên có sẵn lịch sử. Không bao giờ ghi đè điểm Mock.
CREATE TABLE teacher_estimates (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  cycle_id INTEGER REFERENCES learning_cycles(id),
  skill TEXT NOT NULL,                -- entry skill: listening | reading | writing1 | writing2 | speaking
  -- Nhập GIỐNG HỆT Mock để hai con số so được với nhau: L/R nhập số câu đúng trên 40,
  -- W/S nhập bốn tiêu chí IELTS. Band là kết quả TÍNH RA, không phải con số gõ tay.
  raw_score INTEGER,                  -- 0..40, chỉ với listening/reading
  c1 REAL, c2 REAL, c3 REAL, c4 REAL, -- bốn tiêu chí, chỉ với writing1/writing2/speaking
  band REAL NOT NULL,
  assessed_on TEXT NOT NULL,          -- NGÀY đánh giá, khác ngày nhập vào hệ thống
  assessed_by INTEGER REFERENCES users(id),
  class_id INTEGER REFERENCES classes(id),
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_estimate_student ON teacher_estimates(student_id, skill);

-- ===================== CASE SOS =====================
/*
 * CASE HỌC VỤ.
 *
 * Giữ tên bảng `sos_cases` để mọi liên kết cũ (công việc, thông báo, đường dẫn đã lưu)
 * không gãy, nhưng ý nghĩa đã rộng hơn tên: một case KHÔNG còn bắt buộc sinh từ Mock.
 *
 * Hai nguồn:
 *   - `mock`          — hệ thống tự mở khi kết quả có kỹ năng dưới kỳ vọng.
 *   - `teacher_report`— giáo viên chủ động báo, không cần chờ Mock, không tạo bài giả.
 *
 * `sos_level` chỉ có nghĩa với case sinh từ bài đánh giá: nó là SỐ KỸ NĂNG DƯỚI KỲ VỌNG.
 * Case do giáo viên báo để NULL — không phải SOS 0, cũng không mặc định SOS 1 — và dùng
 * `urgency` riêng. Trộn hai thang vào một cột thì con số SOS trên báo cáo mất nghĩa.
 */
/*
 * MỘT VẤN ĐỀ CỦA MỘT HỌC VIÊN.
 *
 * Tên bảng giữ nguyên `sos_cases` để không phải đổi khoá ngoại ở sáu bảng khác, nhưng nó
 * KHÔNG còn là "một case SOS cho mỗi lượt MT". Từ 10/09/2026:
 *
 *   một hàng = MỘT LƯỢT × MỘT KỸ NĂNG   (hoặc một nhóm Ý thức, khi giáo viên tự báo)
 *
 * Vì sao không gom cả lượt vào một hàng: một kỹ năng có nhiều vấn đề khác nhau theo thời
 * gian — MT2 vướng Listening vì dính bẫy distractors, MT4 vẫn Listening nhưng vì từ vựng.
 * Hai chuyện khác nhau, hai phương án khác nhau, nên phải có hai vòng đời.
 *
 * "MẠCH" theo kỹ năng KHÔNG phải một bảng: nó là cách gom khi hiển thị (cùng học viên,
 * cùng lộ trình, cùng `topic`, xếp theo lượt). Nhờ vậy vẫn đọc được "Listening trượt lần
 * thứ ba" mà không thêm một tầng dữ liệu phải giữ đồng bộ.
 *
 * `sos_level` vẫn là mức của CẢ LƯỢT (số kỹ năng dưới kỳ vọng), không phải của riêng hàng
 * này — SOS là chỉ báo mức độ của em ở lượt đó, không phải một hệ thống công việc song song.
 */
CREATE TABLE sos_cases (
  id INTEGER PRIMARY KEY,
  -- NULL khi giáo viên tự báo, hoặc khi Quản lý giao việc mà chưa có bài nào.
  attempt_id INTEGER REFERENCES assessment_attempts(id),
  student_id INTEGER REFERENCES students(id),
  cycle_id INTEGER REFERENCES learning_cycles(id),

  /*
   * BẢNG NÀY LÀ BẢNG CASE HỌC THUẬT (chốt 21/09/2026). Trước đó nó còn chứa case Ý thức và có cột `track`
   * (academic | Ý thức) để phân biệt; mô hình Case Ý thức đã bỏ hẳn — Ý thức nay là `violations` và
   * `discipline_measures` ở cuối file này, hai vòng đời khác hẳn nên KHÔNG gộp vào đây. Tên bảng giữ nguyên
   * (`sos_cases`) vì nó chạm hàng trăm câu truy vấn và đổi tên không mang lại gì cho người dùng.
   *
   * Vấn đề về giáo viên và giáo trình cũng KHÔNG ở đây — đó không phải vấn đề của học viên, và nay nằm ở Báo cáo
   * tuần chi nhánh.
   */
  -- Kỹ năng của case: listening | reading | writing1 | writing2 | speaking (NĂM ô, W1/W2 tách).
  topic TEXT,

  /*
   * HẠNG MỤC — ĐƠN VỊ GỘP CỦA MỘT CASE TỪ VÒNG 4.
   *
   * Các giá trị: listening · reading · writing1 · writing2 · writing · speaking.
   * Một case = MỘT HỌC VIÊN × MỘT HẠNG MỤC, sống suốt khoá học. Kỹ năng của lớp Normal quy về các ô này
   * (Pronunciation → speaking) để mọi bảng tổng hợp dùng chung một bộ cột.
   */
  category TEXT,

  /*
   * KHOÁ CHỐNG TRÙNG — MỘT chỉ mục duy nhất thay cho bốn chỉ mục một phần.
   *
   *   a:{học viên}:{lộ trình}:{hạng mục}   case học thuật, sống suốt khoá
   *   NULL                                 case mở SONG SONG có chủ ý
   *
   * Để NULL thì không vướng chỉ mục duy nhất (SQLite coi mỗi NULL là một giá trị khác) —
   * đúng thứ cần cho case song song ở mục 7.13: hợp lệ, nhưng phải do người mở quyết định.
   * Gói các quy tắc vào một chuỗi để tránh cái bẫy `ON CONFLICT` phải chép lại mệnh đề
   * `WHERE` của chỉ mục một phần.
   */
  dedup_key TEXT,
  /* 1 = case mở song song có chủ ý, sau khi người dùng đã thấy cảnh báo case trùng. */
  parallel INTEGER NOT NULL DEFAULT 0,

  /*
   * HẠN BÁO KẾT QUẢ CỦA CẢ CASE — hết tuần có MT KẾ TIẾP của học viên đó, sửa được.
   *
   * Khác hẳn hạn làm từng phương án (3/5/7 ngày theo mức SOS, nằm ở `case_interventions`).
   * Owner xác nhận 13/09/2026 giữ CẢ HAI mốc: một mốc thúc LÀM, một mốc thúc BÁO KẾT QUẢ.
   */
  follow_until TEXT,

  /*
   * KẾT QUẢ CHUNG CỦA CẢ CASE. Chỉ chốt được khi MỌI phương án đã có kết quả.
   *   outcome          much_better | improved | unchanged | worse
   *   outcome_decision end (kết thúc hẳn) | extend (kéo dài theo dõi + thêm phương án)
   */
  outcome TEXT,
  outcome_note TEXT,
  outcome_decision TEXT,
  /*
   * ĐÓNG VÌ `KHÔNG CẦN THEO DÕI` (S05, rulebook v3): GVBM đóng ngay một case tự tạo từ SOS kèm lý do chọn nhanh
   * (special_circumstance | single_incident | other; chỉ `other` có chữ). Case đóng, giữ lịch sử, KHÔNG có `outcome`.
   */
  dismiss_reason_code TEXT,
  dismiss_reason_text TEXT,
  outcome_by INTEGER REFERENCES users(id),
  outcome_at TEXT,

  /*
   * TÊN CASE DO NGƯỜI TẠO ĐẶT. Chỉ case tạo tay mới có.
   *
   * Case sinh từ điểm KHÔNG lưu tên: tên của nó suy ra lúc hiển thị từ lượt và hạng mục
   * ("MT2 - Reading dưới kỳ vọng"), nên sửa điểm thì tên đổi theo thay vì để lại một cái
   * tên cũ nói sai sự thật. Case tạo tay thì ngược lại — không có gì để suy ra, và người
   * tạo biết rõ nhất nên gọi nó là gì.
   */
  /*
   * NGƯỜI PHỤ TRÁCH CHÍNH của case — MỘT người, chịu trách nhiệm điều phối (mục 2.3).
   *
   * Tách hẳn khỏi hai vai khác vẫn thường bị lẫn với nó:
   *   · `reported_by`            — người GHI NHẬN vấn đề, có thể là người nhập hộ
   *   · `case_interventions.performer_user_id` — người THỰC HIỆN một phương án cụ thể
   *
   * Không suy người phụ trách từ "mọi giáo viên dạy lớp đó": một lớp có năm giáo viên thì
   * suy như thế là năm người cùng nợ một việc, và cuối cùng không ai làm. Chưa xác định được
   * thì để TRỐNG và nói thẳng "chưa có người phụ trách" — đó là một tin cần biết.
   */
  owner_user_id INTEGER REFERENCES users(id),
  title TEXT,

  /*
   * CASE NÀY TÁI DIỄN TỪ CASE NÀO — mục 7.5.
   *
   * Cùng một kỹ năng trượt lại sau khi case cũ ĐÃ ĐÓNG thì mở case MỚI chứ không mở lại
   * case cũ: case cũ đã có kết luận của người phụ trách, và đè lên kết luận đó là xoá mất
   * một quyết định có thật. Cột này giữ sợi dây để hồ sơ đọc được thành một mạch.
   *
   * Case cũ CÒN MỞ thì không sinh case mới — chỉ thêm một mốc và một chu kỳ xử lý tiếp.
   */
  previous_case_id INTEGER REFERENCES sos_cases(id),

  origin_kind TEXT NOT NULL DEFAULT 'mock',  -- mock | teacher_report | manager_task
  detected_at TEXT,                   -- ngày phát hiện vấn đề, khác ngày ghi vào hệ thống
  reported_by INTEGER REFERENCES users(id),
  summary TEXT,                       -- một câu mô tả vấn đề, do người báo viết
  -- Mức độ gấp do NGƯỜI BÁO nhận định. Case sinh từ điểm để trống: mức của nó suy ra từ
  -- `sos_level` lúc hiển thị, không ghi đè vào đây (hai thang cố tình tách nhau).
  urgency TEXT,                       -- normal | attention | urgent

  -- Mức SOS của CẢ LƯỢT, 1..3. NULL khi không tính được từ điểm.
  sos_level INTEGER,

  status TEXT NOT NULL DEFAULT 'open',    -- open | in_progress | done

  /*
   * HƯỚNG XỬ LÝ — khác với trạng thái.
   * Trạng thái nói vấn đề đang mở hay đã xong; hướng xử lý nói định làm gì với nó.
   * "Chỉ theo dõi" là một hướng xử lý hợp lệ mà vấn đề vẫn đang mở.
   */
  disposition TEXT,                   -- monitor | offline | no_action | action | other
  disposition_note TEXT,
  closed_by INTEGER REFERENCES users(id),
  closed_at TEXT,

  acknowledged_by INTEGER REFERENCES users(id),
  acknowledged_at TEXT,
  -- Dấu xác nhận cũ. Bước "Head xác nhận" ĐÃ BỎ khỏi quy trình; hai cột này chỉ để tra lại.
  head_confirmed_by INTEGER REFERENCES users(id),
  head_confirmed_at TEXT,
  -- GHI CHÚ, thay cho "Hoàn cảnh kèm theo" đã bỏ. Không bắt buộc.
  note TEXT,
  -- Chống trùng khi bấm hai lần hoặc thử lại sau lỗi mạng.
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  /*
   * ĐÓNG BỞI HỆ THỐNG (PR-S1 · S16/S17 chốt 21/09 đêm). NULL = người đóng hoặc chưa đóng. Có giá trị = máy tự đóng vì em
   * kết thúc khoá (`course_ended`) hoặc đổi chương trình (`moved_to_normal` · `moved_to_ft`). Case đóng kiểu này KHÔNG có
   * `outcome` vì việc đóng không phải kết quả hỗ trợ; PA đã xong trước đó vẫn tính hiệu quả. Nhãn: `SYSTEM_CLOSE_REASON_LABEL`.
   * Chú thích này cố ý KHÔNG có dấu phẩy: SQLite `DROP COLUMN` cột cuối bảng cắt ngược tới dấu phẩy gần nhất.
   */
  system_close_reason TEXT,
  /* PR-SOS (K5-06 · Q28-3): hạn Xác nhận nguyên nhân + Xác nhận PA — hanXacNhan (5 ngày; Gấp / SOS 3: 3; PR-HAN 08/10). Case tay NULL. Không dấu phẩy (DROP COLUMN) */
  han_xac_nhan TEXT,
  /*
   * PR-DEPLOY (0b-3 · R5-5): LỚP và CHƯƠNG TRÌNH GỐC lúc Case mở — không đổi khi em chuyển lớp hay lên chương trình khác. Trigger `trg_sos_cases_goc` ghi
   * khi INSERT nên mọi đường mở Case đều có. Không REFERENCES có chủ ý: xoá lớp không được vướng Case. Không dấu phẩy ở chú thích này (DROP COLUMN)
   */
  goc_class_id INTEGER,
  goc_programme_code TEXT,
  /* PR-OV9: 1 = Case nhẹ của em KCK dưới kỳ vọng — không PA quy chế, không hạn, không Phối hợp / chuông. Không dấu phẩy (DROP COLUMN) */
  kck INTEGER NOT NULL DEFAULT 0,
  /* PR-OV13a (Q2): 1 = Case TẠM của lượt Mock FT chưa chốt ("Chờ chốt SOS") — chưa hạn / PA / việc / chuông; lượt chốt thì thành Case thật hoặc xoá. Không dấu phẩy (DROP COLUMN) */
  tam INTEGER NOT NULL DEFAULT 0,
  /* Đợt 41b (N479): kỹ năng chờ GVCN chọn lúc mở tuyến — cho | xin_bo (trong thẻ chờ Head) | bo (đã bỏ) | NULL (ngoài luật này hoặc đã chạy). Chỉ `cases/chonKyNang.ts` ghi */
  chon_sos TEXT,
  /* SV-NX-CASE (N8 ②): NGUỒN MÔ TẢ Case MT — lượt có nhận xét (ô lượt này × topic) mà mô tả đang đi theo. NULL = chưa có mô tả từ nhận xét. Mô tả do người sửa riêng (case_issues.created_by có người) thì tách hẳn và cột này chỉ còn để tra. Không dấu phẩy (DROP COLUMN) */
  mo_ta_attempt_id INTEGER,
  /* RESET-HAN-CASE (06/11): hạn Thêm PA đã đặt lại — thắng công thức `hanThemPa`; NULL = công thức. Không dấu phẩy (DROP COLUMN) */
  han_them_pa TEXT,
  /* XM-VIEC-DUNG-HAN b (07/11): ngày nghiệp vụ Case lần đầu có nguyên nhân chính (hết việc Xác nhận / Mô tả Case) — ngày xong của "Việc đúng hạn"; NULL = chưa / dữ liệu cũ */
  mo_ta_luc TEXT
);
/*
 * MỘT HỌC VIÊN × MỘT HẠNG MỤC = MỘT CASE.
 *
 * Chỉ mục cũ `(attempt_id, topic)` đã bỏ: nó chính là thứ ép mỗi lượt MT đẻ ra một case
 * mới. Nay khoá chống trùng gói cả bốn quy tắc gộp vào một chuỗi, nên chỉ cần MỘT chỉ mục
 * duy nhất và mọi câu ON CONFLICT đều viết được không cần mệnh đề WHERE.
 */
/*
 * KHÔNG dùng chỉ mục duy nhất MỘT PHẦN (`... WHERE dedup_key IS NOT NULL`) ở đây, dù ý định
 * là "chỉ ràng buộc khi có khoá".
 *
 * SQLite bắt mọi câu `ON CONFLICT` phải chép lại y nguyên mệnh đề `WHERE` của chỉ mục một
 * phần, nếu không thì báo "ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE
 * constraint" — và chỉ báo LÚC CHẠY, không phải lúc biên dịch. Đó là cái bẫy đã mất thời
 * gian ở vòng trước.
 *
 * May là không cần: SQLite coi mỗi NULL là một giá trị KHÁC NHAU trong chỉ mục duy nhất,
 * nên chỉ mục đầy đủ vẫn cho nhiều case song song cùng để khoá trống. Cùng tác dụng, không
 * mệnh đề nào phải nhớ chép lại.
 */
CREATE UNIQUE INDEX idx_case_dedup ON sos_cases(dedup_key);
CREATE INDEX idx_case_student_category ON sos_cases(student_id, cycle_id, category);
CREATE INDEX idx_case_student_topic ON sos_cases(student_id, cycle_id, topic);
CREATE INDEX idx_case_follow_until ON sos_cases(follow_until) WHERE follow_until IS NOT NULL;

/* PR-DEPLOY (0b-3): lớp gốc = lớp của lượt sinh Case, không có lượt thì lớp em ĐANG HỌC lúc mở; chương trình gốc = chương trình của lớp đó. Có sẵn giá trị (khôi phục sao lưu) thì giữ. */
CREATE TRIGGER trg_sos_cases_goc AFTER INSERT ON sos_cases WHEN NEW.goc_class_id IS NULL
BEGIN
  UPDATE sos_cases SET goc_class_id = COALESCE(
    (SELECT a.class_id FROM assessment_attempts a WHERE a.id = NEW.attempt_id),
    (SELECT e.class_id FROM enrollments e
      WHERE e.student_id = COALESCE(NEW.student_id, (SELECT a.student_id FROM assessment_attempts a WHERE a.id = NEW.attempt_id)) AND e.status = 'active'
      ORDER BY e.id DESC LIMIT 1))
  WHERE id = NEW.id;
  UPDATE sos_cases SET goc_programme_code = (SELECT c.programme_code FROM classes c WHERE c.id = sos_cases.goc_class_id)
  WHERE id = NEW.id AND goc_class_id IS NOT NULL;
END;

/*
 * BẢNG `student_contacts` ĐÃ BỎ Ở VÒNG 4.
 *
 * Vòng 3a để hai việc trao đổi (với học viên, với phụ huynh) ở một bảng riêng, tách khỏi
 * việc học. Vòng 4 đảo lại: chúng là HAI PHƯƠNG ÁN của case "Ý thức/Khác", nằm chung
 * `case_interventions` với mọi phương án khác.
 *
 * Lý do owner đổi ý: tách ra thì mỗi màn hình phải hỏi hai nơi rồi cộng lại, và sẽ có chỗ
 * cộng thiếu — đúng thứ đang làm các con số đá nhau. Dữ liệu cũ được bước di trú chuyển
 * nguyên sang phương án, giữ đủ người thực hiện, ngày thực hiện và ghi chú.
 */
CREATE INDEX idx_case_student ON sos_cases(student_id, status);
CREATE INDEX idx_case_cycle ON sos_cases(cycle_id);
/* TD5: Case của một lượt (huy hiệu Case mở, `EXISTS … x.attempt_id = a.id`) — trước đây quét cả bảng cho mỗi lượt. */
CREATE INDEX idx_case_attempt ON sos_cases(attempt_id, status, sos_level);
-- SV-NX-CASE: Case MT có mô tả đi theo nhận xét của lượt nào (đồng bộ khi ô lượt đó đổi nhận xét).
CREATE INDEX idx_case_mo_ta_attempt ON sos_cases(mo_ta_attempt_id) WHERE mo_ta_attempt_id IS NOT NULL;
/* OV-15d: Case theo người phụ trách — thông báo tự động "Case chưa chốt PA quá hạn" đọc Case đang mở của MỘT người khi mở chuông. */
CREATE INDEX idx_case_owner ON sos_cases(owner_user_id, status);
CREATE INDEX idx_case_tao ON sos_cases(created_at);   -- TURSO-1211: Case mới 7 ngày (chipHocVien)

/*
 * VẤN ĐỀ của một case, theo bộ phân loại ba nhóm Học sinh / Giáo viên / Giáo trình.
 *
 * Một case có thể có nhiều yếu tố nhưng CHỈ MỘT yếu tố chính. Yếu tố hoàn cảnh (phụ huynh,
 * sức khoẻ, đi lại…) là ngữ cảnh kèm theo, không phải nhóm thứ tư.
 *
 * Đây là NHẬN ĐỊNH của người ghi, sửa được và có lịch sử — không phải kết luận nhân quả
 * do hệ thống tự suy ra từ điểm số.
 */
CREATE TABLE case_issues (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  role TEXT NOT NULL DEFAULT 'primary',   -- primary | secondary (vai trò 'context' đã bỏ)
  taxonomy_code TEXT NOT NULL,            -- mã ổn định, ví dụ 'student.academic.listening.detail'
  taxonomy_version INTEGER NOT NULL DEFAULT 1,
  skill TEXT,                             -- kỹ năng liên quan, nếu có
  observation TEXT,                       -- quan sát cụ thể, không phải nhãn quy kết
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_case_issue_case ON case_issues(case_id);

/*
 * TÁC ĐỘNG đã làm cho một case. Một case có NHIỀU tác động — đây là điểm mà các cột cố định
 * cũ (trao đổi HS / trao đổi PH / hỗ trợ học thuật) không tả được.
 *
 * Tách NGƯỜI THỰC HIỆN với NGƯỜI GHI NHẬN: CS trao đổi với phụ huynh nhưng Admin ghi vào
 * hệ thống thì phải giữ được cả hai. Người thực hiện có thể không có tài khoản (ghi tên).
 *
 * "Đã bắt đầu" KHÁC "đã xong": ngày bắt đầu học tutor không chứng minh đã học xong.
 */
CREATE TABLE case_interventions (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  kind TEXT NOT NULL,                 -- tutor | self_study | teaching_adjust | extra_homework |
                                      -- extra_support | other_proposal | other (mã cũ: meeting_cx, reschedule_mt...)
  description TEXT,

  /*
   * LÙI LỊCH THI THÌ LÙI CÁI GÌ (mục 8.1).
   *
   * 'real_exam'  = kế hoạch thi IELTS thật của em.
   * 'mock_skill' = một phần thi trong một đợt MT.
   *
   * Hai thứ này có người quyết khác nhau và hệ quả khác nhau, nên một đề xuất lùi lịch
   * không nói rõ đối tượng là một đề xuất không duyệt được. NULL với mọi loại khác.
   */
  reschedule_target TEXT,
  -- Người thực hiện: ưu tiên tài khoản, không có thì ghi tên (CS, phụ huynh, người ngoài).
  performer_user_id INTEGER REFERENCES users(id),
  performer_name TEXT,
  recorded_by INTEGER REFERENCES users(id),

  status TEXT NOT NULL DEFAULT 'planned',   -- planned | started | completed | cancelled
  planned_date TEXT,
  started_date TEXT,
  completed_date TEXT,
  /*
   * NGÀY DỰ KIẾN KẾT THÚC PHƯƠNG ÁN (mục 8.2, trước đây là "hẹn xem lại").
   *
   * Đây là HẠN HOÀN THÀNH, không phải một cái nhắc suông. Học thuật không chọn ngày thì
   * mặc định là Chủ nhật của tuần TIẾP THEO tính từ lúc bắt đầu thực hiện.
   */
  followup_due TEXT,

  /*
   * HẠN LÀM XONG PHƯƠNG ÁN — mốc thứ nhất trong hai mốc owner giữ (xác nhận 13/09/2026).
   *
   * HỌC THUẬT: hạn CẬP NHẬT gần nhất — trước hết Chủ nhật hằng tuần kể từ lúc phương án
   * bắt đầu chạy (mục 8.3). Mỗi chu kỳ mới đặt lại sang Chủ nhật kế tiếp.
   * Ý THỨC/KHÁC: hạn phải LÀM XONG phương án, tính từ lúc nhận case — Gấp 3 ngày, Cần chú
   * ý 5 ngày.
   *
   * Khác với `followup_due` (ngày dự kiến KẾT THÚC phương án) và `approval_due` (hạn Quản
   * lý trả lời). Ba mốc, ba câu hỏi khác nhau, nên không gộp cột.
   *
   * Quá hạn KHÔNG chặn gì — chỉ nổi lên màn việc để không ai bị bỏ quên.
   */
  action_due TEXT,

  /*
   * CÓ CẦN QUẢN LÝ DUYỆT KHÔNG — do chính giáo viên đề xuất quyết định.
   *
   * Trao đổi với em sau buổi học thì giáo viên tự làm; xếp tutor hay lùi lịch thi thì phải
   * có người quyết. Bắt duyệt hết là biến phần mềm thành cửa xin phép, không duyệt gì thì
   * việc tốn tiền lại không ai chịu trách nhiệm.
   *
   * NULL ở `approval_state` nghĩa là KHÔNG cần duyệt — khác hẳn 'pending' là đang chờ.
   */
  needs_approval INTEGER NOT NULL DEFAULT 0,
  approval_state TEXT,                -- NULL (không cần) | pending | approved | declined
  approval_due TEXT,                  -- hạn Quản lý phải trả lời, tính lúc đề xuất
  approval_by INTEGER REFERENCES users(id),
  approval_at TEXT,
  approval_note TEXT,

  -- Khoá migration: mỗi cột cũ chỉ chuyển thành một tác động, chạy lại không nhân đôi.
  /*
   * CHU KỲ THỨ MẤY của phương án này, và chu kỳ hiện tại bắt đầu ngày nào.
   *
   * Một phương án chạy nhiều chu kỳ hai tuần: hết chu kỳ thì giáo viên cập nhật kết quả,
   * chọn "theo dõi thêm" hoặc "tiếp tục", và một chu kỳ MỚI mở ra với hạn mới. Giữ số chu
   * kỳ để lịch sử đọc được là "đã ba vòng mà vẫn chưa chuyển", chứ không phải một cái hạn
   * bị đẩy lùi ba lần mà không ai biết.
   *
   * Hạn cũ KHÔNG bị xoá — nó nằm trong `case_followups` của chính chu kỳ đó.
   */
  cycle_no INTEGER NOT NULL DEFAULT 1,
  cycle_started_on TEXT,

  /*
   * PHƯƠNG ÁN NÀY BỊ THAY BẰNG PHƯƠNG ÁN NÀO — mục 7.7 [4].
   *
   * Khi giáo viên đề xuất một phương án mới thay cho phương án cũ, phương án cũ được khép
   * lại với lý do "Được thay thế". KHÔNG đánh dấu nó là "đã hoàn thành thành công" — nó
   * không thành công, đó là cả lý do phải thay. Nhưng cũng không để nó treo vô hạn, vì
   * case sẽ không bao giờ đủ điều kiện đóng.
   */
  closed_reason TEXT,                 -- NULL | 'superseded' | 'done' | 'score_fixed' | 'dismissed' | 'system_closed' (PR-S1)
  superseded_by INTEGER REFERENCES case_interventions(id),

  /*
   * PHƯƠNG ÁN ĐIỀN SẴN TỪ SOS (rulebook v3, PR-T — thiet-ke/SOS_VA_PHOI_HOP_V3.md §3.3).
   *
   * `preset = 1` là phương án hệ thống điền theo bảng MT × mức SOS khi Mock Test FT tự tạo case. Nó chỉ là GỢI Ý cho tới khi
   * GVBM xác nhận (`confirmed_at` khác NULL). Phương án `preset = 1` mà `confirmed_at IS NULL`:
   *   · KHÔNG vào thống kê hiệu quả (`cases/effectiveness.ts`),
   *   · KHÔNG sinh nghĩa vụ cập nhật tuần (nên `action_due` để NULL cho tới khi xác nhận).
   * Phương án tự tay ghi (đường thường) luôn `preset = 0` và không cần xác nhận.
   */
  preset INTEGER NOT NULL DEFAULT 0,
  confirmed_by INTEGER REFERENCES users(id),
  confirmed_at TEXT,

  migration_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT,
  /* PR-SOS (Q2): loại mốc của PA theo quy chế — one_month | until_next_mt | until_exam | den_cuoi_khoa (PR-LT2a) · NULL với PA thường */
  moc_quy_che TEXT,
  /* PR-LT2a (M-03, M-05): nhóm PA bổ trợ Giữa khoá (`gk:{lượt}` FOU · `gk:{lượt}:{môn}` BE/ELE) + hạn nộp kế hoạch. NULL với PA khác. */
  nhom_bo_tro TEXT,
  han_ke_hoach TEXT,
  idempotency_key TEXT,               -- PR-GVa: một mã cho mỗi lần mở form (gửi lại cùng mã → trả dòng đã có)
  so_buoi INTEGER,                    -- PR-PA (§8): Số buổi (1–60) — chỉ Tutor, Tự học, Bổ trợ, Bổ trợ miễn phí; NULL = không đếm
  /* BO-QUA-XEP-MT: QL bỏ qua việc "Xếp lịch MTn" / "Nhập dự kiến thi" của PA này — mốc đã bỏ qua (`mt{n}` | `thi`), người, lúc. Chỉ ẩn việc. */
  bo_qua_moc TEXT, bo_qua_boi INTEGER, bo_qua_luc TEXT,
  pb_loai INTEGER,                       -- CAU-HINH-CASE-SOS: phiên bản danh sách PA lúc tạo (NULL = bản gốc)
  nhap_ket_qua TEXT,                     -- NHAP-KQ-PA: nháp Ghi kết quả PA kỳ đang chạy (JSON outcome · note · luc · boiId · boi); chốt thì NULL
  moc_tu_luot INTEGER REFERENCES assessment_attempts(id),  -- N331: lượt MT mà mốc quy chế tính theo (PA hỏi / kéo mốc ở MT mới); NULL = theo mốc opened / repeat
  ky_4_tuan_tu TEXT                      -- Đợt 35a: hạn của lần Kết quả đang nợ lúc PA cũ sang kỳ 4 tuần (hạn sau ngày này 4 tuần một lần); NULL = không đổi kỳ giữa chừng
);
CREATE UNIQUE INDEX ux_case_interventions_khoa_gui ON case_interventions(recorded_by, idempotency_key) WHERE idempotency_key IS NOT NULL;
-- Việc đang chờ duyệt là thứ Quản lý phải tìm nhanh, nên có chỉ số riêng.
CREATE INDEX idx_intervention_approval ON case_interventions(approval_state)
  WHERE approval_state = 'pending';
CREATE INDEX idx_intervention_case ON case_interventions(case_id);
/* TURSO-1211: Công việc · Ghi kết quả PA / Xác nhận PA / Mốc PA quy chế — điều kiện = điều kiện câu; khoá `id` / xếp lại theo `id` giữ thứ tự cũ (migrate/prTurso1211.ts). */
CREATE INDEX idx_iv_ghi_kq ON case_interventions(action_due) WHERE status IN ('planned', 'started') AND action_due IS NOT NULL;
CREATE INDEX idx_iv_ghi_moc ON case_interventions(followup_due) WHERE status IN ('planned', 'started') AND action_due IS NOT NULL;
CREATE INDEX idx_iv_cho_xac_nhan ON case_interventions(id) WHERE preset = 1 AND confirmed_at IS NULL AND status = 'planned';
CREATE INDEX idx_iv_moc_cho ON case_interventions(id) WHERE preset = 1 AND status = 'started' AND followup_due IS NULL;
CREATE INDEX idx_intervention_due ON case_interventions(followup_due) WHERE followup_due IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ci_nhom_bo_tro ON case_interventions(nhom_bo_tro);
-- GV-CU-BO-TRO: câu phiên (quyền tạm Người dạy bổ trợ, MỖI request) — PA Bổ trợ miễn phí đang chạy của một người.
CREATE INDEX IF NOT EXISTS idx_iv_nguoi_day_bo_tro ON case_interventions(performer_user_id) WHERE kind = 'bo_tro_mien_phi' AND status IN ('planned', 'started');

/*
 * XEM LẠI SAU TÁC ĐỘNG. Một tác động có thể xem lại nhiều lần; cũng có thể xem lại ở mức
 * case khi chỉ đang theo dõi mà chưa làm gì.
 *
 * `outcome` là QUAN SÁT, không phải khẳng định nhân quả: điểm tăng sau khi học tutor không
 * chứng minh tutor làm điểm tăng.
 */
CREATE TABLE case_followups (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  intervention_id INTEGER REFERENCES case_interventions(id),
  observed_on TEXT NOT NULL,
  observer_user_id INTEGER REFERENCES users(id),
  outcome TEXT,                       -- improved | partial | unchanged | worse | insufficient
  note TEXT,
  -- Bằng chứng kèm theo, ví dụ một lượt đánh giá sau đó.
  evidence_attempt_id INTEGER REFERENCES assessment_attempts(id),

  /*
   * BƯỚC TIẾP THEO người cập nhật đã chọn — complete | monitor | continue | adjust | propose | ask_manager.
   * PR-S2: `continue` = Giữ nguyên · `adjust` = Điều chỉnh (xem `case_intervention_revisions`) · `propose` = Thay phương án.
   *
   * Ghi lại vì đây là QUYẾT ĐỊNH, không phải trạng thái suy được. Ba tháng sau, "lần đó em
   * chưa tiến bộ và cô chọn tiếp tục phương án cũ" là một câu khác hẳn "lần đó em chưa tiến
   * bộ và cô đổi sang tutor".
   */
  next_step TEXT,
  /** Chu kỳ thứ mấy, và hạn của CHÍNH chu kỳ đó — không bị ghi đè khi mở chu kỳ mới. */
  cycle_no INTEGER,
  cycle_due TEXT,
  /** Cập nhật sau hạn: giữ nguyên trong lịch sử, không reset để che quá hạn. */
  late INTEGER NOT NULL DEFAULT 0,

  /*
   * ĐIỂM GIÁO VIÊN TỰ ĐÁNH GIÁ khi cập nhật kết quả (mục 7.7 [5] Option 2).
   *
   * JSON: [{ "skill": "reading", "score": 24, "total": 40 }] hoặc band cho lớp Fast Track.
   *
   * ĐÂY KHÔNG PHẢI ĐIỂM CHÍNH THỨC. Nó không ghi đè điểm entrance/mock/test, không đổi mức
   * SOS, và trên biểu đồ tiến bộ nó dùng KÝ HIỆU KHÁC, không nối chung một đường với điểm
   * chính thức. Cô đọc một bài viết rồi ước lượng 5.5 là một thông tin có ích, nhưng nó
   * không cùng loại với 5.5 chấm trong phòng thi.
   */
  metrics TEXT,

  created_at TEXT NOT NULL,
  /*
   * CẬP NHẬT TUẦN RÚT GỌN (PR-S2 · S4 · nguồn §8). Cột note ở trên là phần Tiến triển.
   * remaining_issue là vấn đề còn tồn (tuỳ chọn). decision_note là lý do khi Điều chỉnh hoặc Thay (bắt buộc)
   * hoặc ghi chú khi Giữ nguyên hoặc Kết thúc (tuỳ chọn).
   */
  remaining_issue TEXT,
  decision_note TEXT,
  idempotency_key TEXT,               -- PR-GVa: một mã cho mỗi lần mở form (gửi lại cùng mã → trả dòng đã có)
  /* PR-LUI-a2: Người phụ trách của lần ghi kết quả — tài khoản HOẶC tên ngoài hệ thống (không cả hai). Dòng cũ NULL. */
  phu_trach_user_id INTEGER REFERENCES users(id),
  phu_trach_ten TEXT,
  so_buoi INTEGER,                    -- PR-PA (§8): Số buổi tuần này (0–60) của PA có Số buổi; Đã dạy = tổng cột này. Dòng cũ NULL. TU2: "a" (đã học).
  buoi_du_kien INTEGER,               -- TU2-1 (TU2, TU11): "b" = số buổi dự kiến của kỳ (1–60, trống được); kỳ sau điền sẵn. Dòng cũ NULL.
  mini_test_id INTEGER                -- Đợt 11 · Việc 7: lần ghi này ghi Mini Test nào (kể cả "Không làm") — Sửa / Hoàn tác / Xoá chỉ đảo Mini Test ở lần đó.
);
CREATE UNIQUE INDEX ux_case_followups_khoa_gui ON case_followups(observer_user_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_followup_case ON case_followups(case_id);
CREATE INDEX idx_followup_iv ON case_followups(intervention_id);   -- TURSO-1211: kết quả PA cuối (câu con theo PA)

/*
 * OV-12h (chủ SP 14/10): KẾT QUẢ PA TUTOR THEO BUỔI — lần ghi Kết quả PA Tutor có "Số buổi kỳ này" n thì có đúng n dòng (buổi 1…n): tên tutor (gõ tự do,
 * danh sách tutor làm sau) + nhận xét buổi, cả hai bắt buộc. Chỉ lần ghi từ OV-12h; Kết quả cũ không có dòng. Xoá lần ghi → xoá theo (CASCADE).
 */
CREATE TABLE case_followup_buoi (
  id INTEGER PRIMARY KEY,
  followup_id INTEGER NOT NULL REFERENCES case_followups(id) ON DELETE CASCADE,
  buoi_so INTEGER NOT NULL,
  tutor_ten TEXT NOT NULL,
  nhan_xet TEXT NOT NULL,
  /* TU-a (đặc tả Tutor mục 3.2) — chỉ thêm, dòng cũ NULL. Chọn tutor danh sách: `tutor_id` + tên chụp lúc ghi; "Tutor khác": chỉ `tutor_ten`.
     3 ô Có (1) / Không (0) bắt buộc từ TU-a; dòng cũ NULL không vào mẫu số. `lop_id` = lớp em lúc ghi (phạm vi QL); `ghi_luc` = lúc ghi 3 ô / đánh giá
     (sửa không đổi 3 ô + đánh giá thì giữ). */
  tutor_id INTEGER REFERENCES tutors(id),
  hinh_thuc TEXT CHECK (hinh_thuc IN ('offline','online')),
  chuan_bi INTEGER,
  tai_lieu INTEGER,
  feedback_gv INTEGER,
  danh_gia INTEGER CHECK (danh_gia BETWEEN 1 AND 5),
  nhan_xet_tutor TEXT,
  lop_id INTEGER REFERENCES classes(id),
  ghi_luc TEXT,
  /* TU2-1 (TU3, chủ SP 19/11): một dòng gộp cả kỳ — số buổi của dòng (Σ các dòng = số buổi đã học của lần ghi). Dòng cũ = 1 (mỗi buổi một dòng). */
  so_buoi INTEGER NOT NULL DEFAULT 1,
  UNIQUE (followup_id, buoi_so)
);
CREATE INDEX idx_followup_buoi_tutor ON case_followup_buoi(tutor_id);
/* TU-b: buổi "xấu" (ô Không / đánh giá ≤ 2) — nhóm chú ý trang Tutor đọc qua đây, không quét cả bảng (migrate prTub). */
CREATE INDEX idx_followup_buoi_chu_y ON case_followup_buoi(tutor_id) WHERE chuan_bi = 0 OR tai_lieu = 0 OR feedback_gv = 0 OR danh_gia <= 2;

/*
 * TU-a: DANH SÁCH TUTOR (không phải tài khoản — tutor không đăng nhập). Bắt buộc chỉ Tên + Kỹ năng (chủ SP 20/10); SĐT chuẩn hoá chữ số, duy nhất khi có;
 * Nơi dạy ba trạng thái: chi nhánh · Chỉ online (`chi_online = 1`) · chưa có (cả hai trống). Kỹ năng: tập con `L,R,W1,W2,S`, thứ tự cố định.
 */
CREATE TABLE tutors (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  sdt TEXT,
  noi_day_branch_id INTEGER REFERENCES branches(id),
  chi_online INTEGER NOT NULL DEFAULT 0,
  ky_nang TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id),
  updated_at TEXT,
  updated_by INTEGER REFERENCES users(id),
  /* TU2-1 (TU4): dòng danh bạ của một GV — tạo khi GV đó được chọn ở ô Tutor lần đầu (tên = họ tên tài khoản). NULL = tutor ngoài. */
  user_id INTEGER REFERENCES users(id)
);
CREATE UNIQUE INDEX idx_tutors_sdt ON tutors(sdt) WHERE sdt IS NOT NULL;
CREATE UNIQUE INDEX idx_tutors_user ON tutors(user_id) WHERE user_id IS NOT NULL;
/* TU-a: nhận xét + kết luận của Head tutor / Quản trị về một tutor (TU-b ghi). Kết luận mới nhất "ngung" → bỏ khỏi ô chọn tutor. */
CREATE TABLE tutor_nhan_xet (
  id INTEGER PRIMARY KEY,
  tutor_id INTEGER NOT NULL REFERENCES tutors(id),
  ket_luan TEXT NOT NULL CHECK (ket_luan IN ('on','can_cai_thien','ngung')),
  noi_dung TEXT NOT NULL,
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  luc TEXT NOT NULL,
  sua_luc TEXT
);
CREATE INDEX idx_tutor_nhan_xet ON tutor_nhan_xet(tutor_id, luc);

/*
 * LỊCH SỬ ĐIỀU CHỈNH PHƯƠNG ÁN HỌC THUẬT (PR-S2 · S2 · rulebook §18.2 điểm 2 · nguồn §7).
 *
 * Mỗi dòng là MỘT lần sửa nội dung một PA: bản cũ, bản mới, ngày, ai, vì sao. Sửa nội dung không còn ghi đè mất dấu.
 * "Thay" KHÔNG ghi ở đây: thay là khép PA cũ (`closed_reason = 'superseded'`, `superseded_by`) rồi tạo PA mới;
 * lý do thay nằm ở `case_followups.decision_note` của lần cập nhật đã thay.
 *
 *   source  adjust        Điều chỉnh trong một lần Ghi kết quả (có `followup_id`)
 *           confirm_edit  Sửa gợi ý tự động từ SOS ngay lúc xác nhận (không có `followup_id`)
 *           sua_pa        Sửa PA (PR-PA §8) — cũ → mới gồm Số buổi, Ngày bắt đầu (không có `followup_id`)
 *
 * Loại PA (`kind`) không đổi qua điều chỉnh. Đổi loại là Thay.
 */
CREATE TABLE case_intervention_revisions (
  id INTEGER PRIMARY KEY,
  intervention_id INTEGER NOT NULL REFERENCES case_interventions(id),
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  followup_id INTEGER REFERENCES case_followups(id),
  source TEXT NOT NULL,
  old_description TEXT,
  new_description TEXT,
  old_performer_user_id INTEGER REFERENCES users(id),
  old_performer_name TEXT,
  new_performer_user_id INTEGER REFERENCES users(id),
  new_performer_name TEXT,
  old_followup_due TEXT,
  new_followup_due TEXT,
  reason TEXT NOT NULL,
  effective_on TEXT NOT NULL,
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  /* PR-PA (§8): Sửa PA (`source = 'sua_pa'`) ghi cả Số buổi và Ngày bắt đầu cũ → mới. Dòng cũ NULL. */
  old_so_buoi INTEGER,
  new_so_buoi INTEGER,
  old_started_date TEXT,
  new_started_date TEXT
);
CREATE INDEX idx_iv_revision_iv ON case_intervention_revisions(intervention_id, id);
CREATE INDEX idx_iv_revision_case ON case_intervention_revisions(case_id);

/*
 * BẰNG CHỨNG gắn với case. Một case có thể liên kết nhiều bài đánh giá và nhiều ghi nhận.
 * `role` phân biệt bằng chứng GỐC (thứ mở ra case) với bằng chứng bổ sung và bằng chứng
 * kiểm chứng sau hỗ trợ.
 */
CREATE TABLE case_sources (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  role TEXT NOT NULL DEFAULT 'support',   -- origin | support | validation
  source_type TEXT NOT NULL,              -- assessment | checkin | report
  source_id INTEGER NOT NULL,
  note TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE (case_id, source_type, source_id, role)
);
CREATE INDEX idx_case_source_case ON case_sources(case_id);

/*
 * BẢNG `skill_checkins` ĐÃ BỎ Ở VÒNG 4 — cùng với khu "Điểm chính thức" và "Ghi nhận của
 * giáo viên" trên giao diện.
 *
 * Owner chốt 13/09/2026: giữ thêm một đường chấm điểm chạy song song với điểm MT tạo ra hai
 * nguồn số liệu đá nhau, và đó chính là thứ đang làm mọi bảng biểu lộn xộn. Giáo viên muốn
 * ghi nhận gì về một em thì đã có nút "+ Case" — ghi vào đó thì việc có người chịu trách
 * nhiệm, có phương án và có kết quả, thay vì một dòng nhận xét không dẫn tới đâu.
 */
/*
 * MỐC TRONG VÒNG ĐỜI MỘT CASE.
 *
 * Bảng này là thứ làm cho "case sống suốt khoá" đọc được. Trước vòng 4, mỗi lượt MT đẻ một
 * case mới nên lịch sử nằm ở việc có nhiều case; nay chỉ còn MỘT case cho mỗi (học viên,
 * hạng mục), nên chuyện đã xảy ra phải được ghi lại ở đây:
 *
 *   opened      mở case lần đầu
 *   repeat      MT sau vẫn trượt hạng mục này, case đang mở       → "chưa ăn thua"
 *   recurrence  MT sau trượt lại sau khi case ĐÃ chốt kết thúc    → "tưởng xong mà hỏng lại"
 *   passed      MT sau đã đạt kỳ vọng
 *   closed      chốt kết quả case
 *   extended    chốt nhưng kéo dài theo dõi, thêm phương án mới
 *
 * Mốc KHÔNG thay thế `case_interventions`: mốc nói ĐIỀU GÌ ĐÃ XẢY RA VỚI EM, phương án nói
 * MÌNH ĐÃ LÀM GÌ CHO EM. Màn case xếp xen kẽ hai thứ theo thời gian.
 *
 * `dedup_key` để chấm lại hay sửa điểm không nhân đôi mốc.
 */
/*
 * TÍN HIỆU — điểm dưới kỳ vọng sinh ra cái này, KHÔNG sinh ra case (mục 6.2).
 *
 * Một tín hiệu nói đúng một câu: "môn này của em này dưới kỳ vọng ở đợt đó, ai đó phải xem".
 * Nó KHÔNG nói vì sao, KHÔNG nói phải làm gì, và KHÔNG được đếm như một case đã xác định.
 *
 * Người phải xác minh: GVBM của chính môn đó; riêng tín hiệu Ý thức/Khác về GVCN để xem
 * tình hình chung. Hạn xác minh là BA NGÀY tính cả ngày đầu, đếm từ `raised_on` — ngày tín
 * hiệu được ghi nhận, không phải thứ Hai của tuần thi đã qua. Điểm nhập muộn vì thế không
 * làm giáo viên quá hạn ngay lúc điểm vừa được công bố.
 *
 * `dedup_key` khoá theo (đợt, kỹ năng) nên nhập bổ sung, chấm lại hay lưu lại nhiều lần
 * KHÔNG nhân tín hiệu và KHÔNG đặt lại hạn.
 */
CREATE TABLE case_signals (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  cycle_id INTEGER REFERENCES learning_cycles(id),
  attempt_id INTEGER REFERENCES assessment_attempts(id),
  class_id INTEGER REFERENCES classes(id),

  /* Ô nhập điểm sinh ra tín hiệu: listening | reading | writing1 | writing2 | speaking. Từ 21/09/2026 không còn
     tín hiệu Ý thức/Khác — SOS chỉ sinh từ Mock Test và chỉ thuộc Học thuật. */
  skill TEXT,
  category TEXT,                      -- hạng mục GỢI Ý, người xác minh vẫn đổi được

  band REAL,                          -- band thực tế lúc sinh tín hiệu
  expectation REAL,                   -- kỳ vọng của đợt đó
  sos_level INTEGER,

  /* Ngày nghiệp vụ của kết quả (thứ Hai tuần thi) — KHÁC với ngày ghi nhận tín hiệu. */
  detected_on TEXT NOT NULL,
  raised_on TEXT NOT NULL,            -- ngày hệ thống ghi nhận và giao trách nhiệm
  verify_due TEXT NOT NULL,           -- raised_on + 2 ngày
  owner_user_id INTEGER REFERENCES users(id),

  -- pending (chờ xác minh) | linked (đã thành case) | noted (đã xem, không thành case) | withdrawn
  status TEXT NOT NULL DEFAULT 'pending',
  case_id INTEGER REFERENCES sos_cases(id),
  resolved_by INTEGER REFERENCES users(id),
  resolved_at TEXT,
  resolution_note TEXT,
  withdrawn_reason TEXT,

  dedup_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX idx_signal_student ON case_signals(student_id);
CREATE INDEX idx_signal_status ON case_signals(status);
CREATE INDEX idx_signal_owner ON case_signals(owner_user_id);
CREATE INDEX idx_signal_attempt ON case_signals(attempt_id);
CREATE INDEX IF NOT EXISTS idx_signal_class ON case_signals(class_id);   -- TD-QUET

CREATE TABLE case_milestones (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  kind TEXT NOT NULL,
  attempt_id INTEGER REFERENCES assessment_attempts(id),
  attempt_no INTEGER,
  -- Ảnh chụp con số lúc đó, để đọc lại không phải truy ngược mà vẫn đúng bối cảnh cũ.
  band REAL,
  expectation REAL,
  sos_level INTEGER,
  occurred_on TEXT NOT NULL,
  note TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  dedup_key TEXT
);
CREATE UNIQUE INDEX idx_milestone_dedup ON case_milestones(dedup_key);
CREATE INDEX idx_milestone_case ON case_milestones(case_id, occurred_on);
/* TD7a: mốc của một lượt (`m.attempt_id = a.id`) — trước đây quét cả bảng cho từng lượt. */
CREATE INDEX idx_milestone_attempt ON case_milestones(attempt_id, kind);

CREATE TABLE sos_case_history (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  field TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_case_history_case ON sos_case_history(case_id);   -- TD-QUET

-- ===================== HỌP TUẦN =====================
CREATE TABLE unit_reports (
  id INTEGER PRIMARY KEY,
  reporting_unit_id INTEGER NOT NULL REFERENCES reporting_units(id),
  period_id INTEGER NOT NULL REFERENCES report_periods(id),
  category_key TEXT NOT NULL,
  category_label TEXT NOT NULL,       -- snapshot nhãn tại thời điểm ghi
  status TEXT,                        -- NULL = chưa báo cáo, KHÁC với "Ổn"
  note TEXT,
  reporter_user_id INTEGER REFERENCES users(id),
  updated_at TEXT,
  submitted_at TEXT,                  -- NULL = nháp (PR-Ra)
  submitted_by INTEGER REFERENCES users(id),
  UNIQUE (reporting_unit_id, period_id, category_key)
);
CREATE INDEX idx_ur_period ON unit_reports(period_id);

/*
 * LỊCH SỬ CHỈNH SỬA BÁO CÁO (mục 14.2).
 *
 * `unit_reports` giữ NỘI DUNG HIỆN TẠI của một ô; bảng này giữ mọi lần ô đó được sửa. Không
 * có nó thì một ô đổi từ "Có vấn đề" sang "Ổn" trước giờ họp là chuyện không ai truy lại
 * được — và đó đúng là lúc người ta cần truy nhất.
 */
CREATE TABLE unit_report_history (
  id INTEGER PRIMARY KEY,
  reporting_unit_id INTEGER NOT NULL REFERENCES reporting_units(id),
  period_id INTEGER NOT NULL REFERENCES report_periods(id),
  category_key TEXT NOT NULL,
  status TEXT,
  note TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  at TEXT NOT NULL,
  kind TEXT                           -- 'nhap' | 'nop', NULL với dòng cũ (PR-Ra)
);
CREATE INDEX idx_urh_cell ON unit_report_history(reporting_unit_id, period_id, category_key);

-- LIÊN KẾT BÁO CÁO ĐƠN VỊ ↔ VIỆC VẬN HÀNH (PR-Ra, R6).
CREATE TABLE unit_report_task_links (
  unit_report_id INTEGER NOT NULL REFERENCES unit_reports(id),
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (unit_report_id, task_id)
);
CREATE INDEX idx_urtl_task ON unit_report_task_links(task_id);

CREATE TABLE tasks (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  period_id INTEGER REFERENCES report_periods(id),      -- kỳ tạo ra việc
  task_type TEXT NOT NULL DEFAULT 'in_period',          -- in_period | long_term
  title TEXT NOT NULL,
  reporting_unit_id INTEGER REFERENCES reporting_units(id),
  branch_id INTEGER REFERENCES branches(id),
  assignee_user_id INTEGER REFERENCES users(id),
  due_date TEXT,
  progress TEXT NOT NULL DEFAULT 'not_started',
  note TEXT,

  /*
   * TIẾN ĐỘ CÔNG VIỆC (mục 8) — bốn cột thêm ở vòng này.
   *
   * `group_key`   một trong bốn nhóm quản lý; NULL với việc cũ chưa phân nhóm
   * `parent_task_id` công việc con (CHA-CON, chủ SP 30/11): người phụ trách một việc đang mở chia tiếp việc con
   *               bên dưới việc của mình — nhiều tầng; bảng chỉ hiện việc gốc, panel đi lại cha ↔ con.
   * `watcher_user_id` người THEO DÕI — nhìn thấy nhưng KHÔNG tự có quyền sửa (mục 8.3)
   * `stop_reason` lý do tạm ngưng hoặc dừng hẳn, bắt buộc với hai trạng thái đó
   * `review_on`   ngày hẹn xem lại của việc đang tạm ngưng
   */
  group_key TEXT,
  parent_task_id INTEGER REFERENCES tasks(id),
  watcher_user_id INTEGER REFERENCES users(id),
  stop_reason TEXT,
  review_on TEXT,
  /*
   * HAI LOẠI VIỆC KHÁC HẲN NHAU:
   *   branch_ops   — giáo trình, vận hành chi nhánh. KHÔNG gắn học viên nào.
   *   teacher_task — giao giáo viên, gắn lớp/kỹ năng/học viên và TOẢ RA thành phương án.
   */
  kind TEXT NOT NULL DEFAULT 'branch_ops',
  class_id INTEGER REFERENCES classes(id),
  topic TEXT,                         -- kỹ năng (chỉ có ở teacher_task)
  source_type TEXT,                   -- manual | unit_report | sos_case
  source_unit_report_id INTEGER REFERENCES unit_reports(id),
  source_sos_case_id INTEGER REFERENCES sos_cases(id),
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT,
  completed_at TEXT,
  -- Người cần hỗ trợ khi Tạm ngưng (PR-Ra, Q10) — một trong hai; rời Tạm ngưng thì cả hai về NULL.
  -- help_user_id một tài khoản, help_name người ngoài gõ tay (ví dụ "Tổ chuyên môn").
  help_user_id INTEGER REFERENCES users(id),
  help_name TEXT,
  -- PR-DUYET (NEN Q12): người phụ trách NGOÀI hệ thống, gõ tay (ví dụ "Tổ chuyên môn") — chỉ khi assignee_user_id NULL; không nhận thông báo.
  assignee_name TEXT,
  idempotency_key TEXT,               -- PR-GVa: một mã cho mỗi lần mở form (gửi lại cùng mã → trả dòng đã có)
  /*
   * VH-1 (N59, chủ SP 20/11): nhóm tự đặt `group_id` (`task_groups`; NULL = "Không phân loại" — `group_key` cũ giữ, thôi đọc).
   * LẶP LẠI: việc gốc có `lap_kieu` 'tuan' (`lap_ngay` = thứ ISO "1,3" — T2 = 1 … CN = 7) | 'thang' (`lap_ngay` = ngày "15"; tháng ngắn → ngày cuối tháng);
   * bản tạo theo kỳ trỏ `lap_goc_id` (việc gốc), `lap_ky` = ngày của kỳ (việc gốc: ngày tạo — mốc tính hạn bản mới). `lap_dung_luc` trên việc gốc = đã Dừng lặp.
   * `lap_tu` (việc gốc) = chỉ tạo kỳ SAU ngày này — đổi lịch / bật lại / Hoàn tác Dừng lặp không sinh bản cho kỳ đã qua.
   * Người theo dõi: khung giao việc chung (loai 'van_hanh', GV-1) — `watcher_user_id` + `task_followers` giữ, thôi đọc.
   */
  group_id INTEGER REFERENCES task_groups(id),
  lap_kieu TEXT,
  lap_ngay TEXT,
  lap_goc_id INTEGER REFERENCES tasks(id),
  lap_ky TEXT,
  lap_dung_luc TEXT,
  lap_tu TEXT,
  /* VH-1b (N62): hạng mục chính thống của Công việc (`HANG_MUC_CV`, shared/domain/tongQuan.ts) — việc tay nằm trong mục đó; NULL = tab Vận hành theo nhóm.
     Lớp liên quan dùng `class_id`, học viên liên quan dùng `task_students` (case_id NULL). */
  hang_muc TEXT,
  /* BAOPH-0 (N72 ⑥, 4.6): VIỆC CON của một việc Ý thức / Phối hợp / Báo PH (khoá giao việc `LOAI_GIAO` × id) — người phụ trách việc con chia tiếp được (`parent_task_id`), không chặn việc cha, không vào bảng
     Vận hành (người được giao thấy ở "Việc được giao"). NULL = việc Vận hành thường. Migrate `prBaoPh0` chép y. */
  cha_loai TEXT, cha_id INTEGER,
  /* S3 D1 (PTA 09/12): VIỆC CHÍNH của tuyến máy tạo (`worklist/tuyenChinh.ts`) — chuyen_lop (lệnh) · doi_gv (việc Nhận thông tin) · hv_moi / lo_trinh_moi /
     quay_lai / tam_dung (HV) · lop_moi (lớp). NULL = việc thường. Migrate `prTuyenChinh` (chỉ thêm cột). */
  tuyen_loai TEXT, tuyen_khoa INTEGER,
  /* Đợt 98 (N640): việc do khung lặp nào sinh ra (`khung_lap`, id không dùng lại nên không khoá ngoại; khung xoá rồi khôi phục thì việc vẫn nhận ra). `lap_ky` = ngày của lần đó.
     Lịch lặp đọc ở khung; `lap_kieu`, `lap_ngay`, `lap_goc_id`, `lap_dung_luc`, `lap_tu` giữ cho dữ liệu cũ, thôi đọc. */
  khung_id INTEGER
);
CREATE INDEX idx_task_cha ON tasks(cha_loai, cha_id) WHERE cha_loai IS NOT NULL;
CREATE INDEX idx_task_tuyen ON tasks(tuyen_loai, tuyen_khoa) WHERE tuyen_loai IS NOT NULL;
CREATE UNIQUE INDEX ux_tasks_khoa_gui ON tasks(created_by, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_task_period ON tasks(period_id);
CREATE INDEX idx_task_parent ON tasks(parent_task_id);   -- PR-DEPLOY (DEP-2c): migrate (`migrateMgmtTasks`) đã có, schema.sql thiếu
CREATE INDEX idx_task_assignee ON tasks(assignee_user_id);
CREATE UNIQUE INDEX ux_tasks_lap_ky ON tasks(lap_goc_id, lap_ky) WHERE lap_goc_id IS NOT NULL;   -- VH-1: một bản mỗi kỳ (chạy lại không trùng)
CREATE INDEX idx_tasks_lap_mo ON tasks(id) WHERE lap_kieu IS NOT NULL AND lap_dung_luc IS NULL;   -- VH-1: hàm đêm đọc việc gốc còn lặp
CREATE UNIQUE INDEX ux_tasks_khung ON tasks(khung_id, lap_ky) WHERE khung_id IS NOT NULL;   -- Đợt 98: một khung, một ngày, một việc
CREATE INDEX idx_task_giao_mo ON tasks(assignee_user_id) WHERE progress NOT IN ('done','stopped');   -- VH-1: việc Vận hành còn mở giao cho tôi (/my-work)

/*
 * VH-1 (N59): NHÓM VIỆC VẬN HÀNH tự đặt — Head / Quản trị / CX tạo, đổi tên, sắp ▲▼, ẩn (ẩn: việc giữ nhóm, nhóm rời ô chọn). `branch_id` NULL = dùng chung mọi
 * chi nhánh. `khoa` chỉ ở 4 nhóm khởi đầu (nhóm cố định cũ student_parent · curriculum · teacher · tutor) — migrate chuyển `tasks.group_key` theo khoá này.
 */
CREATE TABLE task_groups (
  id INTEGER PRIMARY KEY,
  ten TEXT NOT NULL,
  thu_tu INTEGER NOT NULL DEFAULT 0,
  an INTEGER NOT NULL DEFAULT 0,
  branch_id INTEGER REFERENCES branches(id),
  khoa TEXT UNIQUE,
  tao_boi INTEGER REFERENCES users(id),
  tao_luc TEXT NOT NULL,
  hang_muc TEXT                       -- N226: Loại việc thuộc Hạng mục chính thống (`HANG_MUC_CV`); NULL = Vận hành
);

/*
 * VIỆC QUẢN LÝ GIAO CHO GIÁO VIÊN, TOẢ RA THÀNH PHƯƠNG ÁN CỦA TỪNG EM.
 *
 * Một task cho cả lớp 13 em phải là MỘT task cập nhật MỘT LẦN, không phải 13 bản sao —
 * nếu bắt giáo viên cập nhật 13 lần thì họ bỏ qua, và dữ liệu tiến độ thành rác.
 *
 * Bảng này nối task với những em nó chạm tới, và với vấn đề đã mở cho từng em. Owner chốt:
 * Quản lý giao việc cho một em TỨC LÀ em đó đang có vấn đề — kể cả khi chưa ai ghi gì.
 * Vấn đề mở kiểu này vào thẳng trạng thái "đang xử lý" (nó đã có phương án rồi, chính là
 * task này), không rơi vào danh sách "chưa có phương án hỗ trợ".
 */
CREATE TABLE task_students (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  case_id INTEGER REFERENCES sos_cases(id),
  intervention_id INTEGER REFERENCES case_interventions(id),
  created_at TEXT NOT NULL,
  UNIQUE (task_id, student_id)
);
CREATE INDEX idx_task_students_task ON task_students(task_id);
CREATE INDEX idx_task_students_student ON task_students(student_id);

/*
 * LỰA CHỌN RIÊNG CỦA TỪNG TÀI KHOẢN — bộ cột đang xem, lần cuối chọn chi nhánh nào…
 *
 * Cố tình là một bảng khoá–giá trị chứ không phải một cột cho mỗi thứ: đây là sở thích hiển
 * thị, không phải dữ liệu nghiệp vụ. Mất hết cũng không ai sai việc gì, nên không đáng để
 * thêm một cột và một bước nâng cấp mỗi lần có một tuỳ chọn mới.
 */
CREATE TABLE user_prefs (
  user_id INTEGER NOT NULL REFERENCES users(id),
  key TEXT NOT NULL,
  value TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, key)
);

-- Người THEO DÕI một công việc: không phải người làm, không chịu trách nhiệm hoàn thành,
-- nhưng được cập nhật khi tiến độ đổi. Nhiều người một việc nên phải là bảng riêng,
-- không nhét vào một cột trên tasks.
CREATE TABLE task_followers (
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  -- auto = hệ thống tự thêm (Quản lý của chi nhánh), manual = người tạo chọn thêm.
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TEXT NOT NULL,
  PRIMARY KEY (task_id, user_id)
);
CREATE INDEX idx_task_follower_user ON task_followers(user_id);

/*
 * MỖI LẦN CẬP NHẬT MỘT CÔNG VIỆC — ai, lúc nào, trạng thái nào, ghi chú gì (mục 8.4).
 *
 * MỘT công việc có MỘT định danh xuyên nhiều tuần; tuần chỉ là cách LỌC các lần cập nhật,
 * không phải lý do để nhân bản công việc mỗi tuần. Bản trước không có bảng này nên "tiến độ
 * tuần" phải suy từ trường `progress` hiện tại — tức là mất sạch những gì đã xảy ra trước đó.
 */
CREATE TABLE task_updates (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  /* Tuần của lần cập nhật — để bộ lọc "tuần cập nhật" chạy mà không phải đoán từ ngày. */
  period_id INTEGER REFERENCES report_periods(id),
  progress TEXT NOT NULL,
  note TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  updated_on TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_task_update_task ON task_updates(task_id);
CREATE INDEX idx_task_update_period ON task_updates(period_id);

/*
 * CASE LÀM CĂN CỨ cho một công việc quản lý (mục 8.7).
 *
 * Liên kết là để nói "việc này sinh ra từ mấy case này", KHÔNG phải để tự tạo phương án cho
 * từng học viên và cũng không phải để hoàn thành việc là đóng case. Hai thứ có nhịp khác
 * nhau: tổ chức một lớp tutor xong không có nghĩa là em nào cũng đã tiến bộ.
 */
CREATE TABLE task_case_links (
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  case_id INTEGER NOT NULL REFERENCES sos_cases(id),
  created_at TEXT NOT NULL,
  PRIMARY KEY (task_id, case_id)
);

CREATE TABLE task_history (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id),
  field TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL,
  reason TEXT                         -- lý do (bắt buộc khi field='due_date' đổi hạn đang có, PR-Ra)
);
CREATE INDEX idx_task_history_task ON task_history(task_id);   -- S3 D1: lý do đổi tiến độ gần nhất (việc chính tự xong) + lịch sử panel

-- ===================== HỖ TRỢ =====================
CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  entity_type TEXT,
  entity_id INTEGER,
  dedup_key TEXT NOT NULL,
  read_at TEXT,
  created_at TEXT NOT NULL,
  duong TEXT,                         -- PR-DUYET: đường mở riêng (Nhắc trỏ đúng dòng việc); NULL = suy từ entity
  han TEXT,                           -- SL1: hạn của việc mà thông báo trỏ tới (Cần làm sắp theo hạn); NULL = suy từ thẻ / Case hoặc không hạn
  danh_dau INTEGER NOT NULL DEFAULT 0, -- N235: 1 = người nhận đánh dấu (tab "Đã đánh dấu" đọc riêng, không bị cắt 50 dòng)
  boi INTEGER,                        -- Đợt 23 (N397): người làm ra tin; NULL = máy tự làm (không ràng buộc khoá ngoại: xoá người không vướng tin)
  loai TEXT,                          -- loại tin (`xepTin`, shared/domain/tinChuong.ts); NULL = tin cũ, máy chủ xếp lúc đọc
  cua_ban INTEGER,                    -- 1 = gửi đích danh người nhận (hộp góc màn, tab Của bạn); 0 = để biết
  gop TEXT,                           -- tin cùng khoá, cùng ngày là một dòng; NULL = đứng riêng
  hv TEXT,                            -- JSON id HV của tin nói về nhiều HV
  UNIQUE (user_id, dedup_key)
);

CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY,
  actor_user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id INTEGER,
  entity_label TEXT,
  before_json TEXT,
  after_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_viec ON audit_logs(entity_type, action, entity_id);   -- OV-15i1: Lịch sử góp ý tuần đọc đúng việc của em

CREATE TABLE demo_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT
);

CREATE TABLE demo_sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  last_seen_at TEXT,
  goc_nhin TEXT                       -- PR-OV2a: vai đang chọn khi đổi góc nhìn (NULL = mọi vai)
);

/*
 * GIỚI HẠN SỐ LẦN THỬ (PR-AN, AN-1, 22/09/2026): đăng nhập sai và gửi đăng ký. Bộ nhớ trong hàm Netlify không bền giữa các lần
 * gọi (và mỗi bản hàm chạy song song có bộ nhớ riêng) nên đếm ở database. `kind`: dang_nhap_email | dang_nhap_ip | dang_ky_ip.
 * `key_hash` = sha256 của email đã chuẩn hoá hoặc địa chỉ IP — KHÔNG lưu email/IP thô. Dòng quá 24 giờ bị xoá mỗi khi ghi lần
 * thử mới (`platform/gioiHanThu.ts`).
 */
CREATE TABLE auth_attempts (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX idx_auth_attempts_key ON auth_attempts(kind, key_hash, at);

/*
 * KHO TỆP VÀ LIÊN KẾT DÙNG CHUNG (PR-N N5, thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md §4.5).
 *
 * Một bảng cho bốn chỗ cần bằng chứng — case học thuật, phương án, vi phạm, biện pháp xử lý — vì làm riêng bốn lần là
 * bốn lần sai khác nhau. `kind = 'link'`: `url` là địa chỉ đầy đủ (chỉ http/https). `kind = 'file'`: `url` là đường dẫn
 * TƯƠNG ĐỐI trong `data/uploads/` do máy chủ sinh (tên ngẫu nhiên, không phải tên người dùng) và KHÔNG BAO GIỜ được đưa ra
 * ngoài — tệp chỉ tải qua đường có kiểm quyền của bản ghi chủ. Xoá là hành động có audit.
 */
CREATE TABLE attachments (
  id INTEGER PRIMARY KEY,
  -- sos_case | case_intervention | violation | discipline_measure | sos_coordination_action
  owner_type TEXT NOT NULL,
  owner_id INTEGER NOT NULL,
  -- file | link
  kind TEXT NOT NULL,
  url TEXT NOT NULL,
  display_name TEXT NOT NULL,
  mime_type TEXT,
  size_bytes INTEGER,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  -- N244: ô chữ có hàng ảnh (mo_ta | ket_qua | noi_dung); NULL = dòng tệp như cũ
  khoi TEXT
);
CREATE INDEX idx_attachment_owner ON attachments(owner_type, owner_id);


/*
 * Ý THỨC — VI PHẠM VÀ BIỆN PHÁP XỬ LÝ (PR-J J1, chốt 21/09/2026).
 *
 * Bốn bảng thay HẲN mô hình "Case Ý thức". Chép NGUYÊN VĂN từ thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md §4.1–§4.4, kể cả
 * chú thích: chú thích giải thích vì sao KHÔNG có cột nào (không mức độ, không trạng thái xử lý, không hạn, không đợt,
 * không mức ưu tiên). Đừng "thêm cho chắc" — mỗi cột thừa là một cách để vòng đời Case chui lại.
 *
 * Hai vòng đời khác nhau nên KHÔNG gộp vào `sos_cases`: vi phạm là một sự việc, biện pháp là một việc đã làm, quan hệ
 * giữa chúng là nhiều–nhiều (`measure_violations`).
 */
CREATE TABLE violations (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  -- Lộ trình lúc ghi. Dùng cho phạm vi chuỗi Thư cảnh cáo (Y02) và thống kê theo khoá.
  cycle_id INTEGER REFERENCES learning_cycles(id),
  -- Lớp em đang học lúc ghi. Giữ để chuyển lớp không mang lịch sử cũ sang lớp mới.
  class_id INTEGER REFERENCES classes(id),

  -- attendance | homework | conduct | classroom | other   (Y04 — NĂM nhóm)
  category TEXT NOT NULL,
  -- Môn GV đang dạy khi thấy. TÙY CHỌN: tự điền theo phân công, GV sửa được, bỏ trống được.
  -- Cần để đọc ra được câu "thiếu BTVN Writing" trong ví dụ mục 22 của nguồn.
  skill TEXT,

  occurred_on TEXT NOT NULL,          -- ngày XẢY RA, do GV khai; mặc định hôm nay
  reported_on TEXT NOT NULL,          -- ngày hệ thống ghi nhận; KHÁC occurred_on
  reported_by INTEGER NOT NULL REFERENCES users(id),
  ten TEXT,                           -- PR-LUI-a: "Vi phạm" ngắn 3–60 ký tự; NULL ở dòng cũ (tachTenMoTa)
  description TEXT NOT NULL,          -- "Mô tả", không bắt buộc ('' khi không có)

  -- NGỪNG DÙNG từ PR-T (rulebook v3, 21/09/2026 tối): ghi sai thì SỬA hoặc XOÁ thẳng, không còn "đánh dấu không chính xác".
  -- Bốn cột `valid` / `invalid_*` giữ lại để `migrate` an toàn (nâng cấp xoá mọi dòng `valid = 0` cũ, kèm audit); mã KHÔNG đọc, KHÔNG ghi.
  -- Ba trạng thái người dùng thấy (Chưa xử lý / Đang chuẩn bị xử lý / Đã xử lý) là SUY RA từ bảng nối, không lưu.
  valid INTEGER NOT NULL DEFAULT 1,   -- 1 = còn hiệu lực | 0 = đã đánh dấu không chính xác
  invalid_reason TEXT,                -- bắt buộc khi valid = 0
  invalidated_by INTEGER REFERENCES users(id),
  invalidated_at TEXT,

  idempotency_key TEXT UNIQUE,        -- bấm hai lần hoặc thử lại sau lỗi mạng không tạo hai dòng
  created_at TEXT NOT NULL,
  updated_at TEXT,
  -- PR-YT4 (§5.4, V4-1): GVCN bấm "Ghi nhận" = đã xem, không cần xử lý. Vi phạm do chính GVCN lớp đang học ghi → tự Ghi nhận (Q5).
  -- Trạng thái (Mới · Đã ghi nhận · Cần xử lý · Quá hạn · Chờ QL duyệt · Đã xử lý) vẫn SUY RA — trangThaiViPham(), không lưu.
  ghi_nhan_luc TEXT,
  ghi_nhan_boi INTEGER REFERENCES users(id),
  -- PR-Pb2-b (Q14): hạn lúc vi phạm thành "Cần xử lý" lần đầu (chotHanXuLy); không ghi đè, trừ chuyển lớp / Quay lại học khi chưa phản hồi.
  -- Lưu trữ (26/11): vi phạm chưa xử lý ghi trước lần quay lại học thật thì Dừng — hết bắt buộc, hạn chốt bỏ.
  han_xu_ly TEXT,
  -- PR-Pb2-b (Q14): ngày nghiệp vụ lần đầu GVCN xác nhận xử lý hoặc gửi đề xuất có vi phạm này. Đúng hạn ⇔ phan_hoi_ngay ≤ han_xu_ly.
  phan_hoi_ngay TEXT,
  -- TINH-HINH (chủ SP 12/11): 1 = "Chỉ nhắc nhở" — không vào luật 3 vi phạm / 2 tuần, bậc, việc GVCN / TVV, số vi phạm Phân tích / Excel.
  chi_nhac INTEGER NOT NULL DEFAULT 0,
  -- LG-12 (chủ SP lời 47, 48): 1 = người ghi (không phải GVCN) yêu cầu GVCN xử lý → bắt buộc xử lý ngay (hạn như luật 3 vi phạm). Không áp "Chỉ nhắc nhở".
  yeu_cau_xu_ly INTEGER NOT NULL DEFAULT 0,
  -- LG-12: GVCN "Không xử lý" + lý do (≥ 8 ký tự) → hết bắt buộc DO yêu cầu; vi phạm vẫn đếm luật 3 / 2 tuần. NULL = chưa / đã Hoàn tác (lịch sử: violation_history).
  khong_xu_ly_luc TEXT,
  khong_xu_ly_boi INTEGER REFERENCES users(id),
  khong_xu_ly_ly_do TEXT,
  -- DUONG-LUI-2 (N50 câu 5): 1 = Quản lý "Không xử lý" vượt luật 3 vi phạm / 2 tuần → vi phạm ra khỏi luật (việc xử lý hết). Hoàn tác về 0.
  khong_xu_ly_vuot INTEGER NOT NULL DEFAULT 0,
  -- VI-PHAM-NHIEU (N82, chủ SP 30/11): một lần ghi nhiều nhóm / kỹ năng = MỘT vi phạm. `category` / `skill` = giá trị đầu; hai cột này = mọi giá trị
  -- (dấu phẩy) khi > 1, NULL khi ≤ 1. Đọc qua `nhomViPham` / `kyNangViPham` (shared/domain/yThuc.ts).
  nhom_ds TEXT,
  ky_nang_ds TEXT,
  -- TUYẾN QUÁ HẠN (N125, spec 02/12 4.2): máy tự rút vì GV không phản hồi trả lại — lúc rút. Vi phạm đồng thời `chi_nhac = 1` (ngoài luật, bậc, việc, Phân tích);
  -- lịch sử hiện "Đã rút · GV không phản hồi". Sửa lại thành vi phạm thường → NULL (coi như ghi lại).
  rut_luc TEXT,
  -- N158 (PTA chốt 09/12): lúc vi phạm VỀ cụm chờ — Khôi phục từ Lịch sử, hoặc bị bỏ khỏi lần xử lý khi Sửa (`suaViPhamXuLy`) — chỉ lần xử lý ghi SAU mốc
  -- này mới tính "bị bỏ ra + 14 ngày" lại. NULL = chưa / đã Hoàn tác (lịch sử Khôi phục: violation_history field 'khoi_phuc').
  khoi_phuc_luc TEXT,
  -- Đợt 40b (N479): 1 = người ghi (không phải người xử lý) đề xuất nâng bậc. GVCN thấy ở khung Xử lý rồi tự quyết: không việc, không tin, không vào luật 3 / 2 tuần, bậc, hạn.
  de_xuat_nang_bac INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_violation_student ON violations(student_id, occurred_on);
CREATE INDEX idx_violation_class ON violations(class_id, occurred_on);
CREATE INDEX idx_violation_ngay ON violations(occurred_on);   -- TURSO-1211: vi phạm 7 ngày (chipHocVien)
CREATE INDEX idx_violation_valid ON violations(valid) WHERE valid = 1;

CREATE TABLE discipline_measures (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  cycle_id INTEGER REFERENCES learning_cycles(id),
  class_id INTEGER REFERENCES classes(id),

  -- PR-YT4 (V4-8, V4-9): THANG report_1 | report_2 | wl_1 | report_4_meeting | wl_2 | wl_3 (bậc = vị trí + 1, không lưu cột bậc)
  --   · NGOÀI THANG (cần QL, không đẩy bậc) meeting_cx | suspension | other. Loại lạ của dữ liệu cũ hiện "Xử lý (loại cũ)".
  kind TEXT NOT NULL,
  -- Chỉ dùng khi kind = 'other': tên biện pháp do GVCN tự đặt. Bắt buộc lúc đó.
  custom_name TEXT,

  -- PR-YT4 (V4-7, V4-10) — một lần xử lý:
  --   done      : đã xong (GVCN Xác nhận xử lý một bước, hoặc QL duyệt rồi GVCN bấm "Đã thực hiện")
  --   nhap      : đề xuất đang soạn để tải bằng chứng (nội bộ, không bao giờ hiện, không vào trạng thái)
  --   cho_duyet : đang chờ QL (thẻ `y_thuc` trong yeu_cau_duyet) · da_duyet : QL đã duyệt, chờ "Đã thực hiện" · tu_choi
  -- Mặc định cũ 'preparing' giữ để không dựng lại bảng; mã v4 luôn ghi trạng thái tường minh.
  status TEXT NOT NULL DEFAULT 'preparing',

  owner_user_id INTEGER REFERENCES users(id),   -- người phụ trách, mặc định GVCN của lớp
  note TEXT,                                    -- nội dung hoặc ghi chú, dùng cả hai trạng thái

  -- Chỉ có khi status = 'done'. Bắt buộc lúc xác nhận.
  performed_on TEXT,                            -- ngày THỰC HIỆN THỰC TẾ, có thể khác hôm nay
  performed_by INTEGER REFERENCES users(id),    -- người thực hiện, khi có tài khoản
  performer_name TEXT,                          -- hoặc ghi tên khi không có tài khoản
  participants TEXT,                            -- người tham gia, dùng cho meeting_cx
  confirmed_by INTEGER REFERENCES users(id),    -- ai bấm Xác nhận
  confirmed_at TEXT,

  -- SỐ VI PHẠM LÚC XÁC NHẬN — ảnh chụp, không đếm lại.
  -- Nguồn mục 26: "giữ snapshot lịch sử". Nếu sau này một vi phạm trong nhóm bị đánh dấu không
  -- chính xác thì số này KHÔNG đổi (biện pháp đó đã thực sự được làm với n vi phạm), nhưng
  -- thống kê vi phạm thì loại nó ra. Hai câu hỏi khác nhau, hai con số khác nhau.
  violation_count_at_confirm INTEGER,

  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  created_by INTEGER NOT NULL REFERENCES users(id),
  updated_at TEXT,
  -- PR-YT4: ngày QL duyệt / từ chối (ngày nghiệp vụ). Hạn "Đã thực hiện" = ngày này + 4; từ chối → vi phạm Cần xử lý từ ngày này.
  quyet_luc TEXT,
  -- BAOPH-0 (N72 ⑥, 4.6): giao việc "Đã thực hiện" (status da_duyet) — người được giao (NULL = GVCN theo luật) · hạn đặt tay (NULL = quyết + 4). Migrate `prBaoPh0` chép y.
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, han_chon TEXT,
  -- TEP-XU-LY (N116 ③): id tệp của vi phạm trong đợt bị bỏ khỏi khối Tệp của lần xử lý (JSON mảng; NULL = gộp đủ). Migrate `prTepXuLy` chép y.
  tep_bo TEXT,
  -- N159: lúc GVCN MỞ panel xử lý (web gửi) — vi phạm ghi sau mốc này không tính là bị lần này bỏ ra (`boRaTu`); NULL = theo created_at. Migrate `prN159` chép y.
  mo_luc TEXT,
  -- N159 x4: đề xuất THAY THẾ (sửa lần đã xử lý mà đổi bậc → Head duyệt) — id lần cũ; Head duyệt thì lần cũ thành `thay_the`. Migrate `prN159` chép y.
  thay_cho INTEGER REFERENCES discipline_measures(id),
  -- Đợt 69 (N568): mã trước khi đổi sang thang RF (rp_1, rp_2_meeting); NULL = chưa đổi. Migrate `prDot69` + trigger dưới ghi.
  kind_goc TEXT
);
CREATE TRIGGER trg_lo_trinh_rf_bac AFTER UPDATE OF route ON learning_cycles WHEN (NEW.route IS 'RF') <> (OLD.route IS 'RF')
BEGIN
  UPDATE discipline_measures SET kind_goc = kind, kind = CASE WHEN kind IN ('report_1', 'report_2') THEN 'rp_1' ELSE 'rp_2_meeting' END
    WHERE NEW.route IS 'RF' AND cycle_id = NEW.id AND kind IN ('report_1', 'report_2', 'report_4_meeting', 'report_5');
  UPDATE discipline_measures SET kind = COALESCE(kind_goc, CASE kind WHEN 'rp_1' THEN 'report_1' ELSE 'report_4_meeting' END), kind_goc = NULL
    WHERE NEW.route IS NOT 'RF' AND cycle_id = NEW.id AND kind IN ('rp_1', 'rp_2_meeting');
END;
CREATE INDEX idx_measure_student ON discipline_measures(student_id, status);
CREATE INDEX idx_dm_cycle ON discipline_measures(cycle_id);   -- TURSO-1211: cột WL2 của SQL_THI_THAT
CREATE INDEX idx_measure_class ON discipline_measures(class_id, status);
CREATE INDEX idx_measure_preparing ON discipline_measures(status) WHERE status = 'preparing';
CREATE INDEX idx_measure_thay_cho ON discipline_measures(thay_cho) WHERE thay_cho IS NOT NULL;   -- N159 x4: đề xuất đổi bậc của một lần

-- MỘT vi phạm gắn NHIỀU biện pháp; MỘT biện pháp chứa NHIỀU vi phạm.
-- Không cài one-to-one, không cài one-to-many, không nhét foreign key vào bảng nào cả.
--
-- Ví dụ thật phải chạy được: một nhóm 6 vi phạm cùng lúc đi vào 3 biện pháp
-- (GV meeting + Report gia đình + Thư cảnh cáo lần 1), và một trong 6 vi phạm đó
-- còn nằm trong một Report của tháng trước.
CREATE TABLE measure_violations (
  measure_id INTEGER NOT NULL REFERENCES discipline_measures(id),
  violation_id INTEGER NOT NULL REFERENCES violations(id),
  added_by INTEGER REFERENCES users(id),
  added_at TEXT NOT NULL,
  PRIMARY KEY (measure_id, violation_id)
);
CREATE INDEX idx_mv_violation ON measure_violations(violation_id);

-- Nguồn mục 15: "giữ lịch sử thay đổi nếu phù hợp". Sửa mô tả, đổi nhóm, đổi ngày, hủy ghi nhận.
CREATE TABLE violation_history (
  id INTEGER PRIMARY KEY,
  violation_id INTEGER NOT NULL REFERENCES violations(id),
  field TEXT NOT NULL,           -- description | category | skill | occurred_on | valid
  old_value TEXT,
  new_value TEXT,
  reason TEXT,                   -- bắt buộc khi field = 'valid'
  actor_user_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX idx_vh_violation ON violation_history(violation_id);

/*
 * PHỐI HỢP SOS — MỘT VIỆC của GVCN sau một lượt Mock Test có SOS (rulebook v3, PR-T; thiet-ke/SOS_VA_PHOI_HOP_V3.md §5).
 *
 * KHÔNG phải vi phạm, KHÔNG phải biện pháp xử lý, KHÔNG phải phương án học thuật — ba luồng tách riêng, không chung bảng. Dùng chung
 * component giao diện với Biện pháp (ghi chú, ngày, tệp, xác nhận) nhưng không chung dữ liệu.
 *
 * SOS Event KHÔNG có bảng: nó là chính lượt Mock Test (`assessment_attempts`) có `sos_level ≥ 1`; `attempt_id` là mỏ neo.
 * Trạng thái "Hoàn thành" của một lượt là SUY RA (mọi việc `done` hoặc `removed`), không lưu.
 *
 * KHOÁ CHỐNG TRÙNG là chỉ mục duy nhất trên (lượt, loại, tên) — viết bằng COALESCE vì `UNIQUE (attempt_id, kind, custom_name)`
 * của đặc tả KHÔNG chặn gì khi `custom_name` NULL (SQLite coi mỗi NULL là một giá trị riêng), tức là chạy lặp sẽ nhân đôi việc.
 */
CREATE TABLE sos_coordination_actions (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),   -- SOS Event
  student_id INTEGER NOT NULL REFERENCES students(id),
  -- talk_student | talk_family | gvcn_meeting | cx_meeting_student | cx_meeting_family | other
  kind TEXT NOT NULL,
  custom_name TEXT,                     -- bắt buộc khi kind = 'other'
  preset INTEGER NOT NULL DEFAULT 0,    -- 1 = điền sẵn theo bảng §5.3
  -- pending (cần xử lý) | done (đã xong) | removed (đã bỏ, có lý do)
  status TEXT NOT NULL DEFAULT 'pending',
  performed_on TEXT, performed_by INTEGER REFERENCES users(id), performer_name TEXT,
  note TEXT,
  -- not_needed | handled_otherwise | duplicate_measure | other | system_sos_changed
  remove_reason_code TEXT, remove_reason_text TEXT,
  removed_by INTEGER REFERENCES users(id), removed_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT,
  noi_dung_luc_bao TEXT,                -- PR-PHH: JSON mảng 4 chuỗi Báo PH lúc xác nhận (chỉ bao_ph_tvv); NULL = việc cũ/loại khác
  han_chon TEXT,                        -- HAN-BAO-PH: hạn người dùng chọn của meeting CX (YYYY-MM-DD), NULL = mặc định
  pb_moc INTEGER,                       -- CAU-HINH-CASE-SOS: phiên bản mốc SOS lúc sinh việc (NULL = bản gốc)
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT   -- GV-1 (N58): người được giao; NULL = theo luật
);
CREATE UNIQUE INDEX uq_sca_attempt_kind ON sos_coordination_actions(attempt_id, kind, COALESCE(custom_name, ''));
CREATE INDEX idx_sca_attempt ON sos_coordination_actions(attempt_id);
CREATE INDEX idx_sca_student ON sos_coordination_actions(student_id, status);
-- GIAM-DOC-0611: việc đang chờ theo loại (Báo PH qua TVV ở Công việc / chuông) — không quét cả bảng (bảng chỉ tăng).
CREATE INDEX idx_sca_cho ON sos_coordination_actions(kind) WHERE status = 'pending';

/*
 * HỘP CHỜ DUYỆT (PR-DUYET, §5.5, §7.6) — mọi thứ "ai đó xin Quản lý quyết" là MỘT thẻ ở đây. Bảng nguồn (case_interventions,
 * skill_move_requests…) vẫn là sự thật của từng luồng; thẻ là hộp thư, chốt cùng giao dịch với nguồn. Loại/phân loại: yeuCauDuyet.ts.
 * doi_tuong_loai: 'intervention' | 'skill_move' | 'student:<trường>' | 'sos_case' | … · bang_chung/du_lieu: JSON · nguoi_xin NULL = hệ thống.
 * trang_thai: cho | duyet | tu_choi | tu_dong | da_tra_loi. Một thẻ đang chờ cho mỗi (loại, đối tượng) — ux_ycd_dang_cho.
 */
CREATE TABLE yeu_cau_duyet (
  id INTEGER PRIMARY KEY,
  loai TEXT NOT NULL, phan_loai TEXT NOT NULL,
  doi_tuong_loai TEXT NOT NULL, doi_tuong_id INTEGER NOT NULL,
  hoc_vien_id INTEGER REFERENCES students(id), lop_id INTEGER REFERENCES classes(id), chi_nhanh_id INTEGER REFERENCES branches(id),
  nguoi_xin INTEGER REFERENCES users(id),
  ly_do TEXT, bang_chung TEXT, du_lieu TEXT,
  han_duyet TEXT, trang_thai TEXT NOT NULL DEFAULT 'cho',
  nguoi_duyet INTEGER REFERENCES users(id), ly_do_tu_choi TEXT, tra_loi TEXT, ly_do_dong TEXT,
  tu_duyet INTEGER NOT NULL DEFAULT 0, tao_luc TEXT NOT NULL, xu_ly_luc TEXT,
  loi_tu_duyet TEXT   -- N334: quá hạn mà chưa làm theo người gửi được — lý do; có chữ = không tự thử lại
);
CREATE INDEX ix_ycd_trang_thai ON yeu_cau_duyet (trang_thai, phan_loai);
CREATE INDEX ix_ycd_doi_tuong ON yeu_cau_duyet (doi_tuong_loai, doi_tuong_id);
CREATE UNIQUE INDEX ux_ycd_dang_cho ON yeu_cau_duyet (loai, doi_tuong_loai, doi_tuong_id) WHERE trang_thai = 'cho';
/* TD6: thẻ đang chờ theo (loại, đối tượng) khi câu không nêu `doi_tuong_loai` — chỉ mục trên chỉ dùng được cột `loai`. */
CREATE INDEX idx_ycd_loai_doi_tuong_cho ON yeu_cau_duyet (loai, doi_tuong_id) WHERE trang_thai = 'cho';
-- quét quá hạn duyệt tra "đã báo chưa" theo dedup_key (không theo người nhận)
CREATE INDEX ix_notifications_dedup ON notifications (dedup_key);
-- Đợt 85: gỡ tin, chụp tin lúc Hoàn tác tìm theo đối tượng (Case, PA, việc, HV, lớp), không quét cả bảng
CREATE INDEX idx_notifications_doi_tuong ON notifications (entity_type, entity_id);

/*
 * KHAI / SỬA CẤP BẬC VI PHẠM (PR-YT4, H5, T27 · N66 · N70): "bậc em đã tới" — một dòng mỗi (em, chuỗi thang). Bậc hiện tại theo MỐC (N66):
 * lần khai / sửa mới hơn lần xử lý xong gần nhất = bậc đã tới (nâng hoặc hạ); lần xử lý xong sau mốc đẩy tiếp. `chuoi_cycle_id` = lộ trình ĐẦU của
 * chuỗi lúc khai (chuoiThang). `thang`: 'YYYY-MM' hoặc 'YYYY-MM-DD' (N70 — ngày hoặc tháng, đúng dạng đã nhập). Khai LẦN ĐẦU: GVCN / Head / Quản trị
 * áp ngay, kể cả khi chuỗi đã có lần xử lý trên web. SỬA: Head / Quản trị / CX áp ngay; GVCN → thẻ `sua_khai_bac` chờ duyệt (yeu_cau_duyet), duyệt mới ghi vào đây.
 */
CREATE TABLE y_thuc_khai_bac (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  chuoi_cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id),
  bac INTEGER NOT NULL, thang TEXT, ghi_chu TEXT NOT NULL,
  khai_boi INTEGER REFERENCES users(id), khai_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id), sua_luc TEXT,
  UNIQUE (student_id, chuoi_cycle_id)
);

/*
 * LỆNH CHUYỂN LỚP + BÀN GIAO (PR-CT, §3.1f Q30-1…Q30-4): Quản lý ra lệnh (em · lớp nguồn → đích · tuần bắt đầu là Thứ Hai); tới Thứ Hai đó
 * web thi hành bằng luật lộ trình đang có. Một lệnh = một phiếu bàn giao (hạn, nhận xét chung, bản chụp tự điền, xác nhận). `xac_nhan_thay`
 * = 1: Quản lý xác nhận thay GVCN (planning chốt 30/09). Chỉ mục duy nhất một phần: một em có tối đa MỘT lệnh đang chờ.
 */
CREATE TABLE lenh_chuyen_lop (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  lop_nguon_id INTEGER NOT NULL REFERENCES classes(id),
  lop_dich_id INTEGER REFERENCES classes(id),
  huong TEXT NOT NULL,
  boi_canh TEXT NOT NULL,
  tuan_bat_dau TEXT NOT NULL,
  muc_tieu REAL, khong_cam_ket INTEGER NOT NULL DEFAULT 0, ngay_thi TEXT, ngay_xem_lai TEXT,
  ly_do TEXT, khac_goi_y INTEGER NOT NULL DEFAULT 0,
  nguoi_ra_lenh INTEGER NOT NULL REFERENCES users(id), ngay_ra_lenh TEXT NOT NULL,
  tu_yeu_cau_id INTEGER REFERENCES yeu_cau_duyet(id),
  trang_thai TEXT NOT NULL DEFAULT 'cho',
  thi_hanh_luc TEXT, loi TEXT,
  huy_boi INTEGER REFERENCES users(id), huy_luc TEXT, ly_do_huy TEXT,
  han_gvbm TEXT, han_gvcn TEXT,
  nhan_xet_chung TEXT, tu_dien TEXT,
  xac_nhan_boi INTEGER REFERENCES users(id), xac_nhan_luc TEXT, xac_nhan_thay INTEGER NOT NULL DEFAULT 0,
  tao_luc TEXT NOT NULL, sua_luc TEXT,
  thu_ngay TEXT,   -- PR-S5F-a: ngày thử thi hành gần nhất bị lỗi — lượt quét cùng ngày bỏ qua; Quản lý sửa lệnh thì xoá
  reset_bac INTEGER NOT NULL DEFAULT 0,   -- N36: 1 = lộ trình mới bắt đầu lại bậc vi phạm (chép sang learning_cycles.reset_bac_y_thuc khi thi hành)
  mon_bo TEXT   -- L05 c7: mảng JSON mã môn GVCN / QL đã bỏ khỏi bàn giao (NULL = không bỏ môn nào)
);
CREATE UNIQUE INDEX ux_lenh_cho_hv ON lenh_chuyen_lop (student_id) WHERE trang_thai = 'cho';
CREATE INDEX ix_lenh_den_han ON lenh_chuyen_lop (trang_thai, tuan_bat_dau);
CREATE INDEX ix_lenh_nguon ON lenh_chuyen_lop (lop_nguon_id, trang_thai);
CREATE INDEX ix_lenh_dich ON lenh_chuyen_lop (lop_dich_id, trang_thai);
CREATE INDEX ix_lenh_hv ON lenh_chuyen_lop (student_id);   -- TURSO-LOG-1311: Xét lại — lệnh sau của cùng em (migrate/prCt.ts)
-- P9a XET-LAI (N21): quyết định Xét lại lộ trình (QL; tu_dong = 1 khi hết hạn tự ghi "Tiếp tục") + nhận xét GVCN lớp mới (quyet_dinh NULL).
-- lenh_id = lệnh Cuối khoá gây ra dòng; lenh_moi_id = lệnh Học lại (mới, hoặc chính lệnh đó đã sửa khi chưa thi hành — lenh_cu giữ bản trước để Hoàn tác).
-- moc = lúc gây ra dòng (Final đủ điểm / ghi Mini Test). Migrate `prXetLai` chép y câu này.
CREATE TABLE xet_lai_lo_trinh (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  lenh_id INTEGER NOT NULL REFERENCES lenh_chuyen_lop(id),
  lop_id INTEGER REFERENCES classes(id),       -- lớp em đang học LÚC QUYẾT (quyền Hoàn tác / Sửa)
  ly_do_ma TEXT,
  moc TEXT,
  quyet_dinh TEXT,                             -- tiep_tuc | hoc_lai | len | dung · NULL = dòng nhận xét GVCN lớp mới
  chu TEXT,                                    -- chữ quyết định ("Tiếp tục BE", "Học lại FOU → MB FOU 14") — dòng "Đã xét lại"
  lenh_moi_id INTEGER REFERENCES lenh_chuyen_lop(id),
  lenh_cu TEXT,                                -- ảnh lệnh chưa thi hành trước khi sửa + dòng sau sửa (Hoàn tác chỉ khi lệnh chưa đổi tiếp)
  quyet_cu TEXT,                               -- Sửa: quyết định trước đó (Hoàn tác lần Sửa trả lại nó)
  ly_do_text TEXT,
  tu_dong INTEGER NOT NULL DEFAULT 0,
  nhan_xet_gvcn_moi TEXT,
  nguoi_id INTEGER REFERENCES users(id),
  luc TEXT NOT NULL
);
CREATE INDEX ix_xet_lai_hv ON xet_lai_lo_trinh (student_id, lenh_id);
CREATE UNIQUE INDEX ux_xet_lai_tu_dong ON xet_lai_lo_trinh (student_id, lenh_id, moc) WHERE tu_dong = 1;
CREATE TABLE ban_giao_mon (
  id INTEGER PRIMARY KEY,
  lenh_id INTEGER NOT NULL REFERENCES lenh_chuyen_lop(id),
  mon TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  nguoi_ghi INTEGER NOT NULL REFERENCES users(id), dien_thay INTEGER NOT NULL DEFAULT 0, ghi_luc TEXT NOT NULL,
  lam_lai INTEGER NOT NULL DEFAULT 0,   -- OV-3b: QL đổi hướng / lớp chuyển đến sau khi chốt → chữ cũ giữ để điền sẵn, GVBM ghi lại
  UNIQUE (lenh_id, mon)
);

/*
 * MINI TEST sau bổ trợ miễn phí (PR-LT2b, §6.3, M-05) — MỘT dòng cho một em × một bài Cuối khoá (Q3), ở lộ trình MỚI.
 * ty_le NULL = chưa ghi. Các PA bổ trợ của lần chuyển cùng nhom_bo_tro = 'mt:{tu_attempt_id}'.
 */
CREATE TABLE mini_test (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id), cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id),
  tu_attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  nhom_bo_tro TEXT NOT NULL, so_buoi INTEGER NOT NULL, ngay_du_kien TEXT NOT NULL, han TEXT NOT NULL,
  ty_le REAL, ngay_lam TEXT, ghi_boi INTEGER REFERENCES users(id), ghi_luc TEXT,
  -- N126 ㉓: số câu GV gõ (đúng / tổng) — ty_le tính từ đây; dữ liệu cũ chỉ có ty_le (NULL ở hai cột).
  so_cau_dung INTEGER, so_cau_tong INTEGER,
  -- N131 / N128 ③: PA kết thúc sớm (vắng không bù / Head kết thúc) — "Không làm Mini Test" + lý do (không còn chờ, Case để Head quyết).
  khong_lam TEXT,
  -- N335: 1 = bộ bổ trợ trong tuần sau Final của HV lên FT (mỗi PA mang số buổi của chính môn đó).
  len_ft INTEGER NOT NULL DEFAULT 0,
  UNIQUE (student_id, tu_attempt_id)
);
-- DOC-IT-2: mini test chưa có tỉ lệ (Công việc) — lối vào riêng, không đi ngược từ mọi ghi danh active.
CREATE INDEX idx_mini_test_cho ON mini_test(han) WHERE ty_le IS NULL;

/*
 * KẾT QUẢ MT ĐÃ HUỶ DO DỜI VƯỢT (PR-MTa T2): điểm của lượt bị vượt CHUYỂN sang đây (nguyên dòng), không xoá — nên mọi chỗ đọc
 * `assessment_scores` (SOS, báo cáo, Phân tích, Xuất Excel, Điểm theo lớp) tự không tính; Quản lý khôi phục = chép ngược.
 */
CREATE TABLE ket_qua_huy (
  id INTEGER PRIMARY KEY,
  attempt_id INTEGER NOT NULL REFERENCES assessment_attempts(id),
  vuot_boi_attempt_id INTEGER REFERENCES assessment_attempts(id),
  diem_json TEXT NOT NULL,          -- mảng NGUYÊN dòng assessment_scores (mọi cột: điểm, nhận xét, GV chấm, ngày nhập đầu)
  lich_json TEXT NOT NULL,          -- [{ skill, planned_period_id, sit_status, plan_source }] kỹ năng bắt buộc trước khi bỏ lịch
  so_diem INTEGER NOT NULL,         -- số KỸ NĂNG có điểm (W1/W2 tính một)
  ly_do TEXT NOT NULL,
  huy_boi INTEGER REFERENCES users(id), huy_luc TEXT NOT NULL,
  khoi_phuc_boi INTEGER REFERENCES users(id), khoi_phuc_luc TEXT, ly_do_khoi_phuc TEXT,
  loai TEXT NOT NULL DEFAULT 'doi_vuot',   -- PR-OV4a: 'doi_vuot' (dời vượt, PR-MTa) | 'huy_luot' (Huỷ cả lượt giữ điểm ẩn; lich_json = NGUYÊN dòng attempt_skills, so_diem = số ô có điểm)
  dong_json TEXT                    -- PR-OV4a (huy_luot): { luot: dòng lượt trước huỷ, case: bản chụp Case đóng, pa: [{id,status}], phoiHop: [id], tinHieu: [id] }
);
CREATE INDEX idx_ket_qua_huy_attempt ON ket_qua_huy(attempt_id);

-- PR-TK: BẢN CHỤP LỘ TRÌNH lúc đóng (một dòng mỗi lần đóng; mỗi lượt × kỹ năng). Nguồn dữ liệu cho PR-NC.
CREATE TABLE ban_chup_lo_trinh (
  id INTEGER PRIMARY KEY, cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id), student_id INTEGER NOT NULL REFERENCES students(id),
  lan INTEGER NOT NULL,                       -- 1, 2… (lần đóng thứ mấy; Học lại rồi đóng lại = lan 2)
  ly_do TEXT NOT NULL, dong_ngay TEXT NOT NULL, nguon TEXT NOT NULL,   -- nguon: 'luc_dong' | 'dien_nguoc'
  programme_code TEXT, programme_name TEXT, scoring_mode TEXT, route TEXT, mon_json TEXT,  -- môn của chương trình lúc đóng
  class_id INTEGER, class_code TEXT, branch_id INTEGER, gvcn_user_id INTEGER, gvcn_ten TEXT,   -- lớp cuối của lộ trình; không FK (lớp có thể bị xoá)
  bat_dau_ngay TEXT, target REAL, khong_cam_ket INTEGER,
  dau_vao REAL, dau_vao_nguon TEXT, dau_vao_l REAL, dau_vao_r REAL, dau_vao_w REAL, dau_vao_s REAL,
  dau_vao_w1 REAL, dau_vao_w2 REAL, dau_vao_grammar TEXT,   -- F09 / N144
  thi_du_kien_thang TEXT, thi_du_kien_tuan INTEGER, thi_du_kien_ngay TEXT, thi_du_kien_nhan TEXT,   -- ĐÍCH: Target (cột target) + dự kiến thi lúc đóng
  thi_that_ngay TEXT, thi_that_l REAL, thi_that_r REAL, thi_that_w REAL, thi_that_s REAL, thi_that_ovr REAL,  -- KẾT QUẢ thi thật (FT)
  thi_that_khong_thi INTEGER NOT NULL DEFAULT 0, thi_that_nhap_boi INTEGER, thi_that_nhap_luc TEXT,
  ket_luan TEXT,                              -- reached | not_reached | unknown (máy so thi_that_ovr với target; chưa có / không thi = unknown)
  huong_tiep TEXT,                            -- hoc_lai | len_lt2 | ket_thuc | len_ft | len_lop | chuyen_lop | lo_trinh_moi | khong_ro
  ky_vong_dat INTEGER, ty_le_cuoi_khoa REAL, dai_cuoi_khoa TEXT,                       -- lớp thường
  so_luot INTEGER NOT NULL, lam_moi_luc TEXT, created_at TEXT NOT NULL,
  UNIQUE (cycle_id, lan));
CREATE TABLE ban_chup_luot (
  id INTEGER PRIMARY KEY, ban_chup_id INTEGER NOT NULL REFERENCES ban_chup_lo_trinh(id) ON DELETE CASCADE,
  attempt_id INTEGER, attempt_no INTEGER, kind TEXT, trang_thai TEXT,    -- done | planned | cancelled | khong_dung (MT0)
  huy_ly_do TEXT, lich_su INTEGER, class_id INTEGER, class_code TEXT, tuan_bat_dau TEXT,
  target_luc_thi REAL, ky_vong REAL, overall REAL, ty_le_tong REAL, sos INTEGER, ket_qua TEXT,   -- cấp lượt (lặp ở mỗi dòng kỹ năng)
  ky_nang TEXT NOT NULL, bat_buoc INTEGER, bo_qua INTEGER, diem REAL, diem_tho REAL, diem_tong REAL, dat INTEGER,
  vang INTEGER, han_cham TEXT, nhap_luc TEXT, nguoi_nhap_id INTEGER, gv_id INTEGER, gv_ten TEXT, case_id INTEGER,
  UNIQUE (ban_chup_id, attempt_id, ky_nang));
CREATE INDEX idx_bcl_student ON ban_chup_lo_trinh(student_id);
CREATE INDEX idx_bcl_class ON ban_chup_lo_trinh(class_id);
CREATE INDEX idx_bcluot_class ON ban_chup_luot(class_id);

-- HOC-TIEP (N51, chủ SP 18/11): KQ thi thật lần trước của lộ trình chọn "Học tiếp" (cùng lộ trình chạy tiếp; cột thi_that_* của lộ trình xoá để ghi lần thi sau).
-- Cùng câu ở `migrate/prHocTiep.ts` (DDL_HOC_TIEP). Phân tích Kết quả thi đọc thêm bảng này; Hoàn tác Học tiếp trả nguyên từ cot_json.
CREATE TABLE IF NOT EXISTS thi_that_lich_su (
  id INTEGER PRIMARY KEY,
  cycle_id INTEGER NOT NULL REFERENCES learning_cycles(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER,                    -- lớp lúc thi (lớp đang học lúc chọn Học tiếp); không FK như bản chụp
  ngay_thi TEXT,                       -- ngày Phân tích đọc: ngày thi thật, "Không thi" → ngày thi dự kiến
  thi_that_l REAL, thi_that_r REAL, thi_that_w REAL, thi_that_s REAL, thi_that_khong_thi INTEGER NOT NULL DEFAULT 0, thi_that_lay_lai TEXT,
  outcome TEXT, outcome_score REAL, target REAL, khong_cam_ket INTEGER NOT NULL DEFAULT 0,
  cot_json TEXT NOT NULL,              -- mọi cột lộ trình đã xoá lúc Học tiếp (Hoàn tác trả nguyên)
  chon_luc TEXT NOT NULL, chon_boi INTEGER REFERENCES users(id), created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_ttls_cycle ON thi_that_lich_su(cycle_id);
CREATE INDEX IF NOT EXISTS idx_ttls_ngay ON thi_that_lich_su(ngay_thi);

-- PR-OV12g: GÓP Ý HÀNG TUẦN ở hồ sơ lớp — một ô chữ mỗi em × lớp × tuần × kỹ năng (cột của lớp: FT L R W S, lớp thường theo môn chương trình).
-- Không bắt buộc, không việc, không thông báo. Em chuyển lớp: dòng giữ class_id lớp cũ. Xoá học viên xoá dòng (`CAU_XOA_HOC_VIEN`).
CREATE TABLE gop_y_tuan (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  period_id INTEGER NOT NULL REFERENCES report_periods(id),
  skill TEXT NOT NULL,
  noi_dung TEXT NOT NULL,              -- ≤ 500 ký tự; xoá hết chữ = xoá dòng
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  UNIQUE (student_id, class_id, period_id, skill)
);
CREATE INDEX idx_gop_y_tuan_lop ON gop_y_tuan(class_id, period_id);

-- SV-BAI-LOP (V5 C11, T18): BÀI TRÊN LỚP ở hồ sơ HV (Tiến độ trên lớp) — tuỳ chọn; KHÔNG vào MT, Overall, KPI, không sinh việc. `tuan` = thứ Hai.
-- SV-BAI-LOP-2 (M5): nhận xét bắt buộc (kiểm ở máy chủ; dòng cũ có thể trống); kết quả tuỳ chọn: diem / thang của bài (không quy đổi) HOẶC band (0–9, bước 0.5);
-- tên bài tuỳ chọn. Lịch sử sửa / xoá ở `audit_logs` (bai_tren_lop.*, entity HV).
CREATE TABLE bai_tren_lop (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  ten_bai TEXT,
  diem REAL,
  thang REAL,
  band REAL,
  tuan TEXT NOT NULL,
  nhan_xet TEXT,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT,
  bai_chung_id INTEGER REFERENCES bai_chung(id),   -- Đợt 42d-1: bài của cả lớp; NULL = bài riêng, hoặc dòng chỉ có nhận xét
  khong_lam INTEGER NOT NULL DEFAULT 0   -- Đợt 42d-1: 1 = HV không làm bài ("–")
);
CREATE INDEX idx_bai_tren_lop_hv ON bai_tren_lop(student_id, tuan);
CREATE INDEX idx_bai_tren_lop_lop ON bai_tren_lop(class_id, tuan);
CREATE UNIQUE INDEX idx_bai_tren_lop_chung ON bai_tren_lop(bai_chung_id, student_id) WHERE bai_chung_id IS NOT NULL;

-- Đợt 42d-1 (N496 ⑤): bài của cả lớp mỗi kỹ năng × tuần — cột bài còn đó khi chưa HV nào có điểm. Điểm từng HV ở `bai_tren_lop` (`ten_bai`, `thang` chép theo bài
-- để Hồ sơ HV không nối bảng). `thang` chỉ có khi kiểu 'diem'.
CREATE TABLE bai_chung (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  tuan TEXT NOT NULL,
  ten TEXT NOT NULL,
  kieu TEXT NOT NULL CHECK (kieu IN ('diem', 'band', 'khong')),
  thang REAL,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT
);
CREATE INDEX idx_bai_chung_lop ON bai_chung(class_id, tuan);

-- S12 TIEN-DO-LOP (mockup v37, chủ SP 09/12): ô chữ của LỚP mỗi kỹ năng × tuần (tuần này học gì, lớp thế nào) — tuỳ chọn, không sinh việc.
-- `tuan` = thứ Hai. Chữ rỗng = xoá dòng. Quyền = `cotCua`. Lịch sử ở `audit_logs` (tien_do_lop.ghi / .xoa, entity lớp).
CREATE TABLE tien_do_lop (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  skill TEXT NOT NULL,
  tuan TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT,
  UNIQUE (class_id, skill, tuan)
);

-- SV-S-EXPERT (V5 `10` mục 2): LƯỢT SPEAKING VỚI CHUYÊN GIA (S Ex) — bổ sung riêng từng HV, chỉ QL / Admin thêm; KHÔNG phải lượt MT (không thay S MT,
-- không vào S chấm chéo), điểm KHÔNG vào Overall / SOS / Case / KPI / Phân tích tới khi chủ SP chốt (XM-1). `tuan` = thứ Hai; `ngay` tuỳ chọn.
-- `cham_boi` = GV chấm (người lưu điểm / nhận xét gần nhất). Lịch sử ở `audit_logs` (s_expert.*, entity HV).
CREATE TABLE s_expert (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  tuan TEXT NOT NULL,
  ngay TEXT,
  diem REAL,
  nhan_xet TEXT,
  cham_boi INTEGER REFERENCES users(id),
  cham_luc TEXT,
  them_boi INTEGER REFERENCES users(id),
  them_luc TEXT NOT NULL,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT,
  -- SV-LOP: xoá MỀM — dòng có `xoa_luc` không hiện ở đâu; QL / Admin khôi phục được (POST /s-expert/:id/khoi-phuc).
  xoa_luc TEXT,
  xoa_boi INTEGER REFERENCES users(id)
);
CREATE INDEX idx_s_expert_tuan ON s_expert(tuan, student_id);
CREATE INDEX idx_s_expert_hv ON s_expert(student_id);

-- UI-HO-SO-LOP (V5 `08` 6c, C17): NHẬN XÉT + ĐỀ XUẤT BƯỚC TIẾP của GVCN khi đánh giá đầu ra lớp thường — một dòng mỗi (em, lớp), ghi đè;
-- lịch sử ở `audit_logs` (dau_ra.ghi, entity HV, nhãn `lop:{id}`). Chỉ đề xuất: QL chốt ở Lộ trình tiếp theo. `de_xuat` = mã hướng
-- (len_lop|fast_track|hoc_lai|bao_luu|dung_hoc). Kết quả Đạt / Chưa đạt không lưu ở đây (máy tính từ Final).
CREATE TABLE danh_gia_dau_ra (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  nhan_xet TEXT,
  de_xuat TEXT,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT NOT NULL,
  UNIQUE (student_id, class_id)
);
CREATE INDEX idx_danh_gia_dau_ra_lop ON danh_gia_dau_ra(class_id);

-- OV-15c (C21): GHI CHÚ LỊCH THI ở Kế hoạch Test — CHỈ ghi chú, không dời lịch. Mỗi lần lưu THÊM một dòng (lịch sử: tác giả, lúc);
-- dòng mới nhất của một khoá là ghi chú hiện tại, `noi_dung = ''` = đã xoá. Khoá: FT (student_id, cycle_id, dot 'mt4') — MT đánh số theo lộ trình;
-- lớp thường (student_id, class_id, dot 'progress' | 'final' | 'cp2'); ghi chú lớp (class_id, student_id NULL, dot NULL). Migrate `prOv15c` chép y câu này.
CREATE TABLE IF NOT EXISTS ghi_chu_lich_thi (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  student_id INTEGER REFERENCES students(id),
  cycle_id INTEGER REFERENCES learning_cycles(id),
  dot TEXT,
  noi_dung TEXT NOT NULL,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gcl_hoc_vien ON ghi_chu_lich_thi(student_id, dot);
CREATE INDEX IF NOT EXISTS idx_gcl_lop ON ghi_chu_lich_thi(class_id, student_id);

-- SV-YT-TVV (luật 1–2): VIỆC "Báo PH · {bậc} · {em}" — một việc mỗi lần LƯU xử lý vi phạm (GVCN / QL, kể cả lần chờ QL duyệt). Người giữ suy khi đọc
-- (không lưu): TVV của em (`students.consultant_user_id`), không có → QL chi nhánh — đổi TVV thì việc theo người mới, hạn giữ. Migrate `prSvYtTvv` chép y câu này.
-- trang_thai: mo | xong (lần ghi mới nhất "Đã báo PH") | bo (Kết thúc ngoại lệ — lý do bỏ sẵn có — hoặc hệ thống: xử lý thu hồi / QL từ chối / đề xuất rút).
-- measure_id NULL = lần xử lý đã bị xoá (GVCN rút đề xuất) — `nhan` giữ tên bậc lúc sinh việc.
CREATE TABLE IF NOT EXISTS viec_bao_ph (
  id INTEGER PRIMARY KEY,
  measure_id INTEGER UNIQUE REFERENCES discipline_measures(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  nhan TEXT NOT NULL,
  han TEXT NOT NULL,                     -- YYYY-MM-DD: hết 23:59 giờ VN ngày (lưu + 4)
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  bo_ly_do TEXT, bo_ly_do_chu TEXT, bo_boi INTEGER REFERENCES users(id), bo_luc TEXT,
  tao_luc TEXT NOT NULL,
  han_chon TEXT,                         -- HAN-BAO-PH: hạn người dùng chọn (YYYY-MM-DD), NULL = mặc định; thắng Tạm dừng
  bao_lai_cua INTEGER REFERENCES discipline_measures(id),  -- YT-BAO-PH: lần xử lý đã thu hồi cần báo lại PH (measure_id NULL); NULL = việc thường
  phoi_hop_id INTEGER,                   -- PHOI-HOP-V2: việc Meeting CX/GĐCN (sos_coordination_actions.id) TVV báo gia đình; NULL = Báo PH ý thức
  tinh_hinh_id INTEGER,                  -- TINH-HINH: việc "Báo PH · Tình hình học tập" (tinh_hinh_hoc_tap.id, chiều gv_tvv)
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT,   -- GV-1 (N58): người được giao; NULL = theo luật
  tra_lai_id INTEGER,                    -- TL-1 (N61): yêu cầu trả lại đang mở làm việc "Chờ GV sửa" (hạn tạm dừng); NULL = không chờ
  nguoi_luat INTEGER REFERENCES users(id),  -- VAI-0 (N76b): em chưa có TVV lúc sinh → Lead TVV chốt (ít việc mở nhất); NULL = Head giữ. Em có TVV → TVV (đọc)
  lenh_chuyen_id INTEGER,                -- LPB-0 (N73 ①): việc "Báo PH · Chuyển lớp" (lenh_chuyen_lop.id, liên kết mềm) — gộp được với Kết quả Final (cùng dòng có phoi_hop_id)
  lenh_mau TEXT,                         -- LPB-0: "lớp đích|tuần" PH đã / sẽ được báo (đã báo mà lệnh đổi → Báo lại PH) · 'huy' = Báo lại PH · Huỷ chuyển lớp
  vi_pham_them TEXT,                     -- N159: việc "Báo PH bổ sung" (bao_lai_cua = lần xử lý) — JSON id vi phạm thêm sau khi đã báo PH; NULL = việc thường / Báo lại PH. Migrate `prN159` chép y
  nhac_nho_id INTEGER                    -- N301: nhắc nhở (violations.id, chi_nhac = 1) TVV trao đổi với PH — một nhắc nhở nhiều nhất một hàng, mỗi hàng một việc (N572)
);
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_lenh ON viec_bao_ph(lenh_chuyen_id) WHERE lenh_chuyen_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_luat ON viec_bao_ph(nguoi_luat) WHERE trang_thai = 'mo' AND nguoi_luat IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_hv ON viec_bao_ph(student_id, trang_thai);
CREATE UNIQUE INDEX IF NOT EXISTS idx_viec_bao_ph_phoi_hop ON viec_bao_ph(phoi_hop_id) WHERE phoi_hop_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_bao_lai ON viec_bao_ph(bao_lai_cua);   -- YT-BAO-PH / G3-14
CREATE UNIQUE INDEX IF NOT EXISTS idx_viec_bao_ph_tinh_hinh ON viec_bao_ph(tinh_hinh_id) WHERE tinh_hinh_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_viec_bao_ph_nhac_nho ON viec_bao_ph(nhac_nho_id) WHERE nhac_nho_id IS NOT NULL;
-- N572: việc Trao đổi với PH mới sinh / đổi loại về người đang giữ việc mở cùng loại của HV; mỗi việc một người giữ. Chép từ prN223.ts (phép kiểm so hai nơi).
CREATE TRIGGER trg_bao_ph_em_moi AFTER INSERT ON viec_bao_ph WHEN NEW.trang_thai = 'mo' AND (SELECT o.id FROM viec_bao_ph o WHERE o.student_id = NEW.student_id AND o.trang_thai = 'mo' AND (CASE WHEN o.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = o.phoi_hop_id), 'meeting') WHEN o.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN o.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN o.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) = (CASE WHEN NEW.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = NEW.phoi_hop_id), 'meeting') WHEN NEW.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN NEW.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN NEW.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) AND o.id != NEW.id ORDER BY o.id LIMIT 1) IS NOT NULL
BEGIN
  UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT o.phu_trach_id, o.giao_boi, o.giao_luc, o.nguoi_luat FROM viec_bao_ph o WHERE o.id = (SELECT o.id FROM viec_bao_ph o WHERE o.student_id = NEW.student_id AND o.trang_thai = 'mo' AND (CASE WHEN o.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = o.phoi_hop_id), 'meeting') WHEN o.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN o.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN o.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) = (CASE WHEN NEW.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = NEW.phoi_hop_id), 'meeting') WHEN NEW.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN NEW.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN NEW.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) AND o.id != NEW.id ORDER BY o.id LIMIT 1))
  WHERE id = NEW.id;
END;
CREATE TRIGGER trg_bao_ph_em_doi_loai AFTER UPDATE OF phoi_hop_id, lenh_chuyen_id ON viec_bao_ph
  WHEN NEW.trang_thai = 'mo' AND (CASE WHEN NEW.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = NEW.phoi_hop_id), 'meeting') WHEN NEW.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN NEW.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN NEW.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) != (CASE WHEN OLD.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = OLD.phoi_hop_id), 'meeting') WHEN OLD.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN OLD.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN OLD.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) AND (SELECT o.id FROM viec_bao_ph o WHERE o.student_id = NEW.student_id AND o.trang_thai = 'mo' AND (CASE WHEN o.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = o.phoi_hop_id), 'meeting') WHEN o.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN o.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN o.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) = (CASE WHEN NEW.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = NEW.phoi_hop_id), 'meeting') WHEN NEW.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN NEW.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN NEW.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) AND o.id != NEW.id ORDER BY o.id LIMIT 1) IS NOT NULL
BEGIN
  UPDATE viec_bao_ph SET (phu_trach_id, giao_boi, giao_luc, nguoi_luat) =
    (SELECT o.phu_trach_id, o.giao_boi, o.giao_luc, o.nguoi_luat FROM viec_bao_ph o WHERE o.id = (SELECT o.id FROM viec_bao_ph o WHERE o.student_id = NEW.student_id AND o.trang_thai = 'mo' AND (CASE WHEN o.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = o.phoi_hop_id), 'meeting') WHEN o.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN o.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN o.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) = (CASE WHEN NEW.phoi_hop_id IS NOT NULL THEN COALESCE((SELECT CASE k.kind WHEN 'talk_family' THEN 'sos' WHEN 'bao_ph_tvv' THEN 'test' END
  FROM sos_coordination_actions k WHERE k.id = NEW.phoi_hop_id), 'meeting') WHEN NEW.lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' WHEN NEW.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' WHEN NEW.nhac_nho_id IS NOT NULL THEN 'nhac_nho' ELSE 'vi_pham' END) AND o.id != NEW.id ORDER BY o.id LIMIT 1))
  WHERE id = NEW.id;
END;
-- TINH-HINH (chủ SP 12/11): GV báo tình hình học tập cho TVV (`gv_tvv` — việc TVV ở viec_bao_ph.tinh_hinh_id) · TVV hỏi GVCN (`tvv_gvcn`, hạn 3 ngày tính cả ngày hỏi).
-- trang_thai: mo | xong (gv_tvv: TVV đã báo PH — đọc từ viec_bao_ph; tvv_gvcn: GVCN đã trả lời) | rut (người gửi rút khi chưa có kết quả).
CREATE TABLE IF NOT EXISTS tinh_hinh_hoc_tap (
  id INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  class_id INTEGER REFERENCES classes(id),
  chieu TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  nguoi_gui INTEGER NOT NULL REFERENCES users(id),
  tao_luc TEXT NOT NULL,
  sua_luc TEXT,
  han TEXT,
  tra_loi TEXT, tra_loi_boi INTEGER REFERENCES users(id), tra_loi_luc TEXT,
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  rut_boi INTEGER REFERENCES users(id), rut_luc TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT   -- GV-1 (N58): người được giao; NULL = theo luật
);
CREATE INDEX IF NOT EXISTS idx_tinh_hinh_hv ON tinh_hinh_hoc_tap(student_id, trang_thai);
CREATE INDEX IF NOT EXISTS idx_tinh_hinh_cho ON tinh_hinh_hoc_tap(chieu, trang_thai);
-- Mỗi lần TVV ghi (kể cả "Chưa liên hệ được" — việc vẫn mở, hạn giữ) là MỘT dòng; không sửa, không xoá.
CREATE TABLE IF NOT EXISTS viec_bao_ph_lan (
  id INTEGER PRIMARY KEY,
  viec_id INTEGER NOT NULL REFERENCES viec_bao_ph(id),
  ket_qua TEXT NOT NULL,                 -- da_bao | chua_lien_he
  ngay TEXT NOT NULL,
  ghi_chu TEXT,
  ghi_boi INTEGER REFERENCES users(id),
  ghi_luc TEXT NOT NULL,
  khoa TEXT                              -- X04: khoá gửi của web ("{khoá}:{việc}") — gửi lại sau mất phản hồi không ghi đôi
);
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_lan ON viec_bao_ph_lan(viec_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_bao_ph_lan_khoa ON viec_bao_ph_lan(khoa);
-- HAN-BAO-PH (chủ SP 03/11): mỗi lần đổi hạn một dòng — `loai` bao_ph (viec_bao_ph) | phoi_hop (sos_coordination_actions, meeting CX); hạn hiệu lực cũ → mới.
CREATE TABLE IF NOT EXISTS viec_han_lan (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, viec_id INTEGER NOT NULL, han_cu TEXT, han_moi TEXT NOT NULL,
  mac_dinh INTEGER NOT NULL DEFAULT 0,   -- 1 = về hạn mặc định
  boi INTEGER REFERENCES users(id), luc TEXT NOT NULL,
  nguoi_cu INTEGER, ngay TEXT,           -- SỔ NGHĨA VỤ (chủ SP 10/11): dòng `chuyen_lop:*` — người giữ việc lớp cũ + ngày chuyển (cases/hanChuyenLop.ts)
  nguoi_moi INTEGER,                     -- N83 (PTA 01/12): dòng `cho_chuyen` — người nhận đã chọn tay lúc chuyển lớp (NULL = chọn theo lớp lúc bàn giao)
  gio_cu TEXT, gio_moi TEXT              -- N326 (Đợt 10): giờ của hạn trước / sau (HH:MM), NULL = hết ngày
);
CREATE INDEX IF NOT EXISTS idx_viec_han_lan ON viec_han_lan(loai, viec_id);
-- Đợt 98 (N640): VIỆC LẶP có khung riêng. `khung_lap` = lịch + trạng thái; `khung_lap_viec` = nội dung mẫu: một dòng `chinh` = 1 và các việc con (`bo_luc` = đã bỏ khỏi khung, trả lại được).
-- Tới giờ máy chép khung thành việc thật (`worklist/khungLap.ts`); sửa khung không đụng việc đã sinh. Migrate `prDot98` chép y.
-- kieu 'tuan' (ngay = thứ ISO "1,3") | 'thang' (ngay = "15") · lan_toi = ngày giờ Việt Nam "YYYY-MM-DD HH:MM" của lần kế, NULL = đang tạm dừng · lan_cuoi = lần đã sinh gần nhất.
-- dung_luot = dấu của một lần "Tạm dừng tất cả" · dung_lan = lần tới lúc bấm dừng (Hoàn tác trả lại) · parent_task_id / cha_loai + cha_id = việc con tự lặp dưới một việc không lặp.
-- ban = số lần sửa (so phiên bản, lệch → 409) · han_so + han_dv ('gio' | 'ngay') = hạn sau khi việc bắt đầu, han_gio = giờ trong ngày (NULL = hết ngày), han_so NULL = không hạn.
-- khung_lap_nguoi = người theo dõi: nguon 'tay' | 'head' (GĐCN theo vai). Tệp: attachments owner_type 'khung_viec'. Lịch sử: audit_logs entity_type 'khung_lap'.
CREATE TABLE khung_lap (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kieu TEXT NOT NULL, ngay TEXT NOT NULL,
  bat_dau TEXT NOT NULL, gio TEXT NOT NULL,
  lan_toi TEXT, lan_cuoi TEXT,
  dung_luc TEXT, dung_boi INTEGER REFERENCES users(id), dung_luot TEXT, dung_lan TEXT,
  branch_id INTEGER REFERENCES branches(id), hang_muc TEXT, group_id INTEGER REFERENCES task_groups(id),
  parent_task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE, cha_loai TEXT, cha_id INTEGER,
  tao_boi INTEGER NOT NULL REFERENCES users(id), tao_luc TEXT NOT NULL,
  ban INTEGER NOT NULL DEFAULT 1,
  idempotency_key TEXT
);
CREATE INDEX idx_khung_lap_toi ON khung_lap(lan_toi) WHERE lan_toi IS NOT NULL;
CREATE INDEX idx_khung_lap_tao ON khung_lap(tao_boi);
CREATE INDEX idx_khung_lap_cha ON khung_lap(parent_task_id) WHERE parent_task_id IS NOT NULL;
CREATE UNIQUE INDEX ux_khung_lap_khoa_gui ON khung_lap(tao_boi, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE TABLE khung_lap_viec (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  khung_id INTEGER NOT NULL REFERENCES khung_lap(id) ON DELETE CASCADE,
  chinh INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL, note TEXT,
  assignee_user_id INTEGER REFERENCES users(id), assignee_name TEXT,
  han_so REAL, han_dv TEXT, han_gio TEXT,
  khan INTEGER NOT NULL DEFAULT 0,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  bo_luc TEXT
);
CREATE INDEX idx_khung_lap_viec ON khung_lap_viec(khung_id);
CREATE INDEX idx_khung_lap_viec_lop ON khung_lap_viec(class_id) WHERE class_id IS NOT NULL;
CREATE TABLE khung_lap_nguoi (
  viec_id INTEGER NOT NULL REFERENCES khung_lap_viec(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  nguon TEXT NOT NULL DEFAULT 'tay',
  PRIMARY KEY (viec_id, user_id)
);
CREATE TABLE khung_lap_hv (
  viec_id INTEGER NOT NULL REFERENCES khung_lap_viec(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (viec_id, student_id)
);
CREATE INDEX idx_khung_lap_hv ON khung_lap_hv(student_id);
-- GV-1 (N58, chủ SP 20/11): GIAO VIỆC LIÊN PHÒNG BAN. Khoá việc = (loai, ref_id): loai bao_ph (viec_bao_ph) · phoi_hop (sos_coordination_actions) ·
-- tinh_hinh (tinh_hinh_hoc_tap, chiều tvv_gvcn) · meeting (meeting_phan). PR sau thêm loai (van_hanh, tra_lai) dùng lại hai bảng dưới. Migrate `prGiaoViec` chép y.
-- Người theo dõi: chỉ xem + nhận tin "Cập nhật". nguon auto (máy thêm lúc tạo việc — đổi GVCN / TVV thì chuyển theo) | tay (người dùng thêm, người giao tự vào).
CREATE TABLE IF NOT EXISTS viec_theo_doi (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, ref_id INTEGER NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id),
  nguon TEXT NOT NULL DEFAULT 'tay', them_boi INTEGER REFERENCES users(id), luc TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_theo_doi ON viec_theo_doi(loai, ref_id, user_id);
CREATE INDEX IF NOT EXISTS idx_viec_theo_doi_nguoi ON viec_theo_doi(user_id);
-- Lịch sử giao việc: truong phu_trach (cu / moi = id người, NULL = theo luật) · theo_doi (moi = thêm, cu = bớt) · xong / mo_lai / sua (phần Meeting). Hạn ghi ở viec_han_lan.
CREATE TABLE IF NOT EXISTS viec_giao_lan (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, ref_id INTEGER NOT NULL, truong TEXT NOT NULL, cu TEXT, moi TEXT,
  boi INTEGER REFERENCES users(id), luc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_viec_giao_lan ON viec_giao_lan(loai, ref_id);
-- BAOPH-0 (N72 ⑥, 4.6): KHỐI GIAO VIỆC của "Xử lý vi phạm" — việc TÍNH theo em (≥ 3 vi phạm / 2 tuần hoặc có yêu cầu), không có dòng việc; dòng này chỉ có khi
-- người dùng giao / đặt hạn / theo dõi. id = student_id (khoá việc = em). trang_thai mo | bo (em vào Lưu trữ — `dongViecLuuTru`). Lưu xử lý / gửi đề xuất → xoá dòng
-- (tuyến sang lần xử lý mới, `donViec`). Migrate `prBaoPh0` chép y.
CREATE TABLE IF NOT EXISTS viec_xu_ly (
  id INTEGER PRIMARY KEY REFERENCES students(id), student_id INTEGER NOT NULL REFERENCES students(id), trang_thai TEXT NOT NULL DEFAULT 'mo',
  han_chon TEXT, phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_viec_xu_ly_giao ON viec_xu_ly(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dm_giao ON discipline_measures(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
-- VH-1b (N62): MÔ TẢ tuỳ chọn của việc có khối giao việc N58 (bao_ph · phoi_hop · tinh_hinh · meeting · tra_lai) — MỘT chỗ chung theo (loai, ref_id), ≤ 500 ký tự;
-- lịch sử ở viec_giao_lan (truong mo_ta); dọn trong donViec. Việc Vận hành dùng tasks.note (không lưu hai nơi).
CREATE TABLE IF NOT EXISTS viec_mo_ta (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, noi_dung TEXT NOT NULL, sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
);
-- KHAN (N84, chủ SP 30/11): cờ KHẨN CẤP của việc giao — một dòng mỗi việc đang khẩn (tắt = xoá dòng; lịch sử viec_giao_lan truong 'khan').
-- loai ∈ LOAI_GIAO ∪ 'van_hanh' (việc giao tay `tasks`). Dọn cùng các chỗ dọn mô tả việc. Không lan từ cha sang con.
CREATE TABLE IF NOT EXISTS viec_khan (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
);
-- KC-1b (N127): cờ KHẨN CẤP của việc theo luật (chấm, Case, Báo cáo PH…) — khoá = khoá dòng /my-work (việc tính khi đọc, không id). Tắt = xoá dòng.
CREATE TABLE IF NOT EXISTS viec_khan_dong (
  khoa TEXT PRIMARY KEY, han TEXT, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL   -- khoa = khoaCoKhan(khoá dòng) · han = hạn việc lúc bật (khác hạn hiện tại → cờ cũ, bỏ qua)
);
-- Meeting CX / GĐCN (N58, thiết kế B2): hai phần độc lập của MỘT hành động Phối hợp (sos_coordination_actions), sinh cùng lúc với việc Báo PH Meeting của TVV.
-- phan: xep_lich (BPXL chi nhánh; không có → TVV của em) | ket_qua (CX chi nhánh; không có → Head; TVV nhập hộ — nhap_ho_boi).
-- trang_thai: mo | xong | bo (hệ thống: GVCN đưa Meeting về Cần xử lý). branch_id = chi nhánh của em lúc tạo (lọc /my-work theo chỉ mục).
CREATE TABLE IF NOT EXISTS meeting_phan (
  id INTEGER PRIMARY KEY,
  phoi_hop_id INTEGER REFERENCES sos_coordination_actions(id),   -- N282: NULL = phần Meeting của lần xử lý vi phạm (xu_ly_id)
  phan TEXT NOT NULL,
  branch_id INTEGER,
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  ngay_gio TEXT,                         -- xep_lich: ngày giờ họp TUỲ CHỌN ('YYYY-MM-DD' hoặc 'YYYY-MM-DD HH:MM')
  ket_qua TEXT,                          -- ghi chú / kết quả tuỳ chọn
  xong_boi INTEGER REFERENCES users(id), xong_luc TEXT, nhap_ho_boi INTEGER REFERENCES users(id),
  han_chon TEXT,                         -- hạn đặt tay (YYYY-MM-DD), NULL = không hạn
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT,
  tao_luc TEXT NOT NULL,
  nguoi_luat INTEGER REFERENCES users(id)   -- VAI-0 (N74): người nhận theo luật, chốt MỘT người lúc sinh (`nguoiNhanTuDong`); hết hiệu lực → người gán sớm nhất khi đọc
  , xu_ly_id INTEGER                     -- N282 (chủ SP 19/12): lần xử lý vi phạm có Meeting (discipline_measures.id; liên kết mềm). Migrate `prN282` chép y.
  , student_id INTEGER                   -- N282: HV (SOS: = sos_coordination_actions.student_id)
);
CREATE INDEX IF NOT EXISTS idx_meeting_phan_luat ON meeting_phan(nguoi_luat) WHERE trang_thai = 'mo' AND nguoi_luat IS NOT NULL;
-- VAI-0 (N77, chủ SP 26/11): CVXL tự nhận lớp để xếp lịch — mọi việc BPXL tự sinh của lớp về người này. Một lớp một người. Migrate `prVaiMoi` chép y.
CREATE TABLE IF NOT EXISTS lop_xep_lich (
  class_id INTEGER PRIMARY KEY REFERENCES classes(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  gan_boi INTEGER REFERENCES users(id),
  gan_luc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lop_xep_lich_nguoi ON lop_xep_lich(user_id);
-- LPB-0 (N73 ① ②, N77): việc BPXL "Nhận thông tin" — chuyen_lop: một việc mỗi LỚP ĐÍCH còn mở (lệnh mới dồn vào) · doi_gv: một việc mỗi lần lưu × lớp
-- (cặp có tích "Tạo việc bàn giao"). Một nút Xác nhận. trang_thai mo | xong | bo (hệ thống: hết em / lịch đổi đã huỷ). Migrate `prLpb0` chép y.
CREATE TABLE IF NOT EXISTS viec_nhan_tin (
  id INTEGER PRIMARY KEY,
  loai TEXT NOT NULL,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  branch_id INTEGER,
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  han TEXT NOT NULL, han_chon TEXT,
  nguoi_luat INTEGER REFERENCES users(id),   -- N74: MỘT người chốt lúc sinh (CVXL lớp → BPXL chi nhánh ít việc nhất → Head)
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT,
  tao_boi INTEGER REFERENCES users(id), tao_luc TEXT NOT NULL,
  xong_boi INTEGER REFERENCES users(id), xong_luc TEXT, bo_ly_do TEXT, bo_luc TEXT
);
CREATE INDEX IF NOT EXISTS idx_viec_nhan_tin_lop ON viec_nhan_tin(class_id, loai, trang_thai);
CREATE INDEX IF NOT EXISTS idx_viec_nhan_tin_luat ON viec_nhan_tin(nguoi_luat) WHERE trang_thai = 'mo';
CREATE INDEX IF NOT EXISTS idx_viec_nhan_tin_giao ON viec_nhan_tin(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_nhan_tin_xong ON viec_nhan_tin(xong_boi) WHERE xong_boi IS NOT NULL;
-- Dòng của việc: lenh_id (lệnh chuyển lớp) | doi_id (doi_phan_cong) — liên kết mềm. `mau` = thứ BPXL đã thấy (đổi sau khi xác nhận → tin "Cập nhật").
CREATE TABLE IF NOT EXISTS viec_nhan_tin_dong (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  viec_id INTEGER NOT NULL REFERENCES viec_nhan_tin(id),
  lenh_id INTEGER, doi_id INTEGER, mau TEXT,
  lop_dich_id INTEGER REFERENCES classes(id)   -- N240: lớp đích của dòng (NULL = class_id của việc); một việc gộp các lớp đích cùng BPXL của một lô
);
CREATE INDEX IF NOT EXISTS idx_vnt_dong_viec ON viec_nhan_tin_dong(viec_id);
CREATE INDEX IF NOT EXISTS idx_vnt_dong_lenh ON viec_nhan_tin_dong(lenh_id) WHERE lenh_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vnt_dong_doi ON viec_nhan_tin_dong(doi_id) WHERE doi_id IS NOT NULL;
-- LPB-1 (N73 ⑤): KHUNG việc chung (Phụ trách · Hạn · Theo dõi · Việc con) cho việc TVV, Bàn giao, việc Head — như khối Xử lý vi phạm: việc vẫn TÍNH khi đọc,
-- bảng phụ chỉ có dòng khi có người giao / đặt hạn / mô tả / theo dõi. id = đơn vị việc ở Công việc: lộ trình (chot_ngay_thi · buoc_tiep · thi_that) ·
-- em (bo_sung_ho_so) · lớp nguồn (ban_giao — GVCN xác nhận) · lớp (chot_lo_trinh · xet_lai) · mốc PA (xep_lich_mt = case_interventions.id).
-- trang_thai: mo | xong (việc hết — quét ngày / Lưu trữ) | bo; dòng không 'mo' = đợt trước, đọc như chưa giao. Bàn giao đổi GV: cột trên ban_giao_gv.
CREATE TABLE IF NOT EXISTS viec_chot_ngay_thi (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_buoc_tiep (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_thi_that (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_bo_sung_ho_so (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_ban_giao (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_chot_lo_trinh (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_xet_lai (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE TABLE IF NOT EXISTS viec_xep_lich_mt (
  id INTEGER PRIMARY KEY,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
-- Bàn giao môn (GVBM, chuyển lớp): đơn vị = (lớp nguồn, môn) → id riêng (AUTOINCREMENT — không dùng lại).
CREATE TABLE IF NOT EXISTS viec_ban_giao_mon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lop_id INTEGER NOT NULL REFERENCES classes(id), mon TEXT NOT NULL,
  trang_thai TEXT NOT NULL DEFAULT 'mo', han_chon TEXT,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, tao_luc TEXT NOT NULL, xong_luc TEXT, lam_boi INTEGER, lam_truong TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_ban_giao_mon ON viec_ban_giao_mon(lop_id, mon);
CREATE INDEX IF NOT EXISTS idx_viec_chot_ngay_thi_giao ON viec_chot_ngay_thi(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_buoc_tiep_giao ON viec_buoc_tiep(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_thi_that_giao ON viec_thi_that(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_bo_sung_ho_so_giao ON viec_bo_sung_ho_so(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_ban_giao_giao ON viec_ban_giao(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_chot_lo_trinh_giao ON viec_chot_lo_trinh(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_xet_lai_giao ON viec_xet_lai(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_xep_lich_mt_giao ON viec_xep_lich_mt(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_viec_ban_giao_mon_giao ON viec_ban_giao_mon(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_meeting_phan ON meeting_phan(phoi_hop_id, phan);
CREATE UNIQUE INDEX IF NOT EXISTS uq_meeting_xu_ly ON meeting_phan(xu_ly_id, phan) WHERE xu_ly_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_meeting_phan_hv ON meeting_phan(student_id);
CREATE INDEX IF NOT EXISTS idx_meeting_phan_mo ON meeting_phan(branch_id) WHERE trang_thai = 'mo';
-- Việc giao cho tôi (/my-work, một câu UNION ALL): chỉ mục một phần — dòng theo luật (NULL) không vào chỉ mục, câu cũ không đổi kế hoạch.
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_giao ON viec_bao_ph(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sca_giao ON sos_coordination_actions(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tinh_hinh_giao ON tinh_hinh_hoc_tap(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_meeting_phan_giao ON meeting_phan(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
-- N167 tên ghi đè (PTA 08/12): TÊN người dùng đặt lại cho việc có khối giao việc — chỉ dòng đã đổi (về tên máy = xoá dòng); `ten` không gồm " · HV". Đặt SAU khối GV-1 (phép kiểm GV1-9 cắt khối đó).
-- Đọc qua nhoThamChieu (trigger tg_tc_viec_ten_* ở cuối tệp); lịch sử viec_giao_lan truong 'ten'; dọn cùng các chỗ dọn mô tả việc (VH1b-5 cắt khối có chữ bảng mô tả). migrate/prTenGhiDe.ts.
CREATE TABLE IF NOT EXISTS viec_ten (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, ten TEXT NOT NULL, sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
);
-- N326 (Đợt 10): GIỜ của hạn — chỉ có tác dụng khi `ngay` = hạn hiện tại của việc; loai = LOAI_GIAO · van_hanh · sos. Đọc qua nhoThamChieu (trigger ở cuối tệp). worklist/hanGio.ts
CREATE TABLE IF NOT EXISTS viec_han_gio (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, ngay TEXT NOT NULL, gio TEXT NOT NULL, boi INTEGER REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
);
-- N194 (chủ SP 10/12): BÌNH LUẬN + TRẢ LỜI trong việc — khoá việc (loai, ref_id) như viec_ten (loai = LOAI_GIAO · van_hanh · case).
-- cha_id = bình luận gốc của luồng (một tầng) · tra_loi_id = dòng được trả lời ("↳ tên") · xoá mềm xoa_luc (Hoàn tác = khôi phục). migrate/prBinhLuan.ts.
CREATE TABLE IF NOT EXISTS viec_binh_luan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL,
  cha_id INTEGER REFERENCES viec_binh_luan(id), tra_loi_id INTEGER REFERENCES viec_binh_luan(id),
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  noi_dung TEXT NOT NULL, tao_luc TEXT NOT NULL, sua_luc TEXT, xoa_luc TEXT,
  nhac TEXT,  -- N197: JSON id người được nhắc ("@")
  ban_cu TEXT  -- N635: JSON [{chu, luc}] các chữ cũ, cũ trước (luc = lúc chữ đó bị thay)
);
CREATE INDEX IF NOT EXISTS idx_viec_binh_luan ON viec_binh_luan(loai, ref_id, id);
-- Đợt 14 (N360, chủ SP 23/12): cảm xúc của bình luận (loai = shared/domain/camXuc.ts; bo_luc = đã bỏ, N393) — xoá cứng bình luận thì đi theo. migrate/prDot14.ts.
CREATE TABLE IF NOT EXISTS viec_binh_luan_cam_xuc (
  binh_luan_id INTEGER NOT NULL REFERENCES viec_binh_luan(id) ON DELETE CASCADE,
  nguoi_id INTEGER NOT NULL REFERENCES users(id),
  loai TEXT NOT NULL, luc TEXT NOT NULL, bo_luc TEXT,
  PRIMARY KEY (binh_luan_id, nguoi_id, loai)
);
-- TL-1 (N61, chủ SP 20/11): TRẢ LẠI VI PHẠM — TVV của em / TVV cùng chi nhánh / CX / Head trả MỘT vi phạm (về người ghi; người ghi hết vai → GVCN → Head)
-- hoặc cả lần xử lý (về GVCN). Đúng một trong violation_id / measure_id. nguoi_nhan = người nhận theo luật lúc trả (người phụ trách mặc định).
-- trang_thai: mo | xong | rut (TVV rút trước khi GV trả lời). ket_qua (xong): da_sua | giu_nguyen (tra_loi ≥ 8) | da_xoa | thu_hoi | tvv_da_bao.
-- han = ngày trả + 2 (Hạn mặc định `tra_lai_vi_pham`), han_chon = hạn sửa tay. AUTOINCREMENT: dòng xoá (Hoàn tác, xoá vi phạm) không trao id cho dòng mới.
-- Migrate `prTraLai` chép y.
CREATE TABLE IF NOT EXISTS vi_pham_tra_lai (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id),
  violation_id INTEGER REFERENCES violations(id),
  measure_id INTEGER REFERENCES discipline_measures(id),
  ly_do TEXT NOT NULL,
  nguoi_tra INTEGER NOT NULL REFERENCES users(id),
  tra_luc TEXT NOT NULL,
  han TEXT NOT NULL,
  han_chon TEXT,
  nguoi_nhan INTEGER REFERENCES users(id),
  trang_thai TEXT NOT NULL DEFAULT 'mo',
  ket_qua TEXT,
  tra_loi TEXT,
  xong_luc TEXT,
  xong_boi INTEGER REFERENCES users(id),
  phu_trach_id INTEGER REFERENCES users(id),
  giao_boi INTEGER REFERENCES users(id),
  giao_luc TEXT,
  rut_khoi_id INTEGER,
  CHECK ((violation_id IS NULL) <> (measure_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tra_lai_vp_mo ON vi_pham_tra_lai(violation_id) WHERE trang_thai = 'mo' AND violation_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_tra_lai_xl_mo ON vi_pham_tra_lai(measure_id) WHERE trang_thai = 'mo' AND measure_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tra_lai_nhan ON vi_pham_tra_lai(nguoi_nhan) WHERE trang_thai = 'mo';
CREATE INDEX IF NOT EXISTS idx_tra_lai_giao ON vi_pham_tra_lai(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tra_lai_hv ON vi_pham_tra_lai(student_id);
CREATE INDEX IF NOT EXISTS idx_tra_lai_vp ON vi_pham_tra_lai(violation_id);
CREATE INDEX IF NOT EXISTS idx_viec_bao_ph_tra_lai ON viec_bao_ph(tra_lai_id) WHERE tra_lai_id IS NOT NULL;   -- Báo PH đang dừng vì một yêu cầu
-- TUYẾN QUÁ HẠN (spec 02/12 4.2): `rut_khoi_id` = lần xử lý vi phạm vừa rời khi máy tự rút (`ket_qua = 'tu_rut'`) — Tuyến của lần đó vẫn hiện bước. Không khoá ngoại (lần có thể vào Thùng rác).
CREATE INDEX IF NOT EXISTS idx_tra_lai_rut_khoi ON vi_pham_tra_lai(rut_khoi_id) WHERE rut_khoi_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tra_lai_xl ON vi_pham_tra_lai(measure_id);
-- TUYEN-0 (N72 ①): "Bỏ theo dõi" cả tuyến (loai vi_pham | phoi_hop | tinh_hinh | cap_bac · khoa như GET /tuyen/:loai/:khoa). Theo dõi theo tuyến SUY RA khi đọc
-- (người đã làm một bước + người theo dõi việc N58) — bảng chỉ giữ lần bỏ; làm thêm bước / theo dõi tay sau `luc` thì hiện lại. Chỉ mục người làm bước: tab
-- Đang theo dõi tìm tuyến của người xem không quét cả bảng. Khớp migrate/prTuyen0.ts.
-- N91 (chủ SP 30/11): việc chính "SOS · {HV}" của một lần lên SOS (khoá = id lượt) — dòng khi GVCN gia hạn / Hoàn thành (`yThuc/sosCha.ts`). N273: ly_do 'tu_xong' (trigger cuối tệp) / 'thay:n' (lượt mới); phu_trach_id = Head đổi người phụ trách.
CREATE TABLE IF NOT EXISTS viec_sos_cha (
  attempt_id INTEGER PRIMARY KEY REFERENCES assessment_attempts(id), han_chon TEXT, xong_luc TEXT, xong_boi INTEGER REFERENCES users(id), ly_do TEXT, phu_trach_id INTEGER REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS tuyen_bo_theo_doi (
  loai TEXT NOT NULL, khoa TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (user_id, loai, khoa)
);
CREATE INDEX IF NOT EXISTS idx_dm_tao_boi ON discipline_measures(created_by);
CREATE INDEX IF NOT EXISTS idx_sca_lam_boi ON sos_coordination_actions(performed_by);
CREATE INDEX IF NOT EXISTS idx_meeting_phan_xong_boi ON meeting_phan(xong_boi);
CREATE INDEX IF NOT EXISTS idx_tinh_hinh_gui ON tinh_hinh_hoc_tap(nguoi_gui);
-- Hai nhánh thẻ (Head duyệt · GVCN xin thu hồi / sửa bậc) — chỉ mục MỘT PHẦN theo loai: câu `nguoi_xin = ?` không ORDER BY của Yêu cầu của tôi không đổi kế hoạch.
CREATE INDEX IF NOT EXISTS idx_ycd_nguoi_duyet ON yeu_cau_duyet(nguoi_duyet) WHERE nguoi_duyet IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ycd_xin_thu_hoi ON yeu_cau_duyet(nguoi_xin) WHERE loai = 'thu_hoi_y_thuc';
CREATE INDEX IF NOT EXISTS idx_ycd_xin_khai ON yeu_cau_duyet(nguoi_xin) WHERE loai = 'sua_khai_bac';
CREATE INDEX IF NOT EXISTS idx_tra_lai_xong_boi ON vi_pham_tra_lai(xong_boi);
-- RA-2711: người ghi Báo PH · người xác nhận Đã thực hiện (hai vế "đã làm" của Đang theo dõi). Khớp migrate/prTuyen0.ts.
CREATE INDEX IF NOT EXISTS idx_bao_ph_lan_ghi_boi ON viec_bao_ph_lan(ghi_boi) WHERE ghi_boi IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dm_xac_nhan_boi ON discipline_measures(confirmed_by) WHERE confirmed_by IS NOT NULL;

-- P14 DICH (N19): bộ nhớ bản dịch — khoá sha256(ngôn ngữ đích + chữ ĐÃ CHE tên / email / SĐT); `ban_dich` cũng là bản đã che (không lưu tên thật).
-- Sửa chữ gốc → khoá khác → bản cũ tự hết dùng. `dich_luot`: mỗi lần gọi OpenAI thật một dòng (trần DICH_TRAN_NGAY / DICH_TRAN_NGUOI). Migrate `prDich` chép y.
CREATE TABLE IF NOT EXISTS ban_dich (
  khoa TEXT PRIMARY KEY,
  den TEXT NOT NULL,
  ban_dich TEXT NOT NULL,
  tao_luc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS dich_luot (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,   -- bộ đếm lượt, cố ý KHÔNG khoá ngoại (không là dấu vết khi xoá tài khoản)
  ngay TEXT NOT NULL,
  luc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dich_luot_ngay ON dich_luot(ngay, user_id);

-- BAND-QUY-DOI (chủ SP 28/10): bảng quy đổi số câu đúng → band (L / R), mỗi lần lưu một phiên bản (sửa / Hoàn tác / khôi phục), không sửa / xoá
-- dòng cũ. Bảng đang dùng = id lớn nhất; rỗng = bảng gốc `BANG_QUY_DOI_GOC`. `listening` / `reading` = JSON 41 số (index = số câu). Migrate `prBandQuyDoi` chép y.
CREATE TABLE IF NOT EXISTS bang_quy_doi (
  id INTEGER PRIMARY KEY,
  listening TEXT NOT NULL,
  reading TEXT NOT NULL,
  ly_do TEXT,
  khoi_phuc_tu INTEGER,
  nguoi_id INTEGER REFERENCES users(id),
  tao_luc TEXT NOT NULL
);

-- CAU-HINH-CASE-SOS (rà PTA): đếm "Đang dùng" / xoá mục Quản trị thêm — đọc đúng dòng của mã, không quét cả bảng. Chỉ mục MỘT PHẦN (dòng sinh từ
-- bản ≥ 2 — mã Quản trị thêm chỉ có ở đó): nhỏ, và không giành kế hoạch của câu khác (vd idx_sca_cho của việc Báo PH đang chờ).
CREATE INDEX IF NOT EXISTS idx_case_issue_ma ON case_issues(taxonomy_code) WHERE taxonomy_version > 1;
CREATE INDEX IF NOT EXISTS idx_iv_kind ON case_interventions(kind) WHERE pb_loai IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sca_kind ON sos_coordination_actions(kind) WHERE pb_moc IS NOT NULL;

-- Q-RL2a THÙNG RÁC (N24 ②): bản chụp mục đã xoá (Case, PA, vi phạm, tệp…) — Hoàn tác / Khôi phục ở Quản trị › Đã xoá trong 30 ngày (`platform/thungRac.ts`).
CREATE TABLE thung_rac (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL,               -- 'case' | 'pa' | 'vi_pham' | 'tep'
  doi_tuong_id INTEGER NOT NULL,    -- id gốc của mục đã xoá
  nhan TEXT NOT NULL,               -- tên hiện ra ở Đã xoá
  hoc_vien_id INTEGER,
  class_id INTEGER,
  branch_id INTEGER,
  du_lieu TEXT NOT NULL,            -- JSON { ban: [{k:'xoa'|'null'|'sua', bang, dong[]}], tep: [khoá kho] }
  xoa_boi INTEGER,
  xoa_luc TEXT NOT NULL,
  khoi_phuc_boi INTEGER,
  khoi_phuc_luc TEXT,
  het_han_luc TEXT                  -- quá 30 ngày: đã bỏ bản chụp + xoá tệp kho
);
CREATE INDEX ix_thung_rac_luc ON thung_rac (xoa_luc);
CREATE INDEX ix_thung_rac_doi_tuong ON thung_rac (loai, doi_tuong_id);

-- Q-RL2c GHI-ĐẢO (N24 ②): nhật ký để Hoàn tác thao tác ĐỔI TRẠNG THÁI (Kết thúc PA, Bỏ việc Báo PH / Phối hợp SOS, Duyệt / Từ chối) — `platform/ghiDao.ts`.
CREATE TABLE ghi_dao (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loai TEXT NOT NULL,               -- 'ket_thuc_pa' | 'bo_bao_ph' | 'bo_phoi_hop' | 'quyet_dinh' …
  bang TEXT NOT NULL,               -- bảng của đối tượng chính
  doi_tuong_id INTEGER NOT NULL,
  du_lieu TEXT NOT NULL,            -- JSON [{k:'sua'|'tao', bang, truoc[], sau[]}] — dòng có rowid (__r)
  nguoi INTEGER,
  luc TEXT NOT NULL,
  dao_boi INTEGER,
  dao_luc TEXT                      -- đã hoàn tác
);
CREATE INDEX ix_ghi_dao_doi_tuong ON ghi_dao (bang, doi_tuong_id, loai);

-- PC-GV-A: đổi phân công có hiệu lực — mỗi dòng một ô đổi (`khoa` = 'gvcn' | kỹ năng); trang_thai cho | da_ap | huy (`classes/phanCongGv.ts`).
CREATE TABLE doi_phan_cong (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lo INTEGER,                       -- id dòng đầu của lần lưu (khoá Hoàn tác)
  class_id INTEGER NOT NULL REFERENCES classes(id),
  khoa TEXT NOT NULL,
  nguoi_cu INTEGER REFERENCES users(id),
  nguoi_moi INTEGER REFERENCES users(id),
  hieu_luc TEXT NOT NULL,
  trang_thai TEXT NOT NULL,
  tao_ban_giao INTEGER NOT NULL DEFAULT 0,
  xem_den TEXT,                     -- GV cũ chỉ xem lớp tới ngày này
  tao_boi INTEGER NOT NULL REFERENCES users(id),
  tao_luc TEXT NOT NULL,
  ap_luc TEXT,
  huy_luc TEXT,
  huy_boi INTEGER,
  ly_do_huy TEXT,
  loi TEXT,                         -- lịch đổi tới hạn mà sai luật: giữ 'cho' + câu lỗi
  thu_ngay TEXT                     -- đã thử áp hôm nay (không thử lại trong ngày)
);
CREATE INDEX ix_doi_pc_lop ON doi_phan_cong (class_id, trang_thai);
CREATE INDEX ix_doi_pc_cu ON doi_phan_cong (nguoi_cu, trang_thai);
CREATE INDEX ix_doi_pc_cho ON doi_phan_cong (trang_thai, hieu_luc);

-- DON-LUONG K6: em vắng dời hết vẫn có hàng ở lưới tuần gốc (`classScoreSheet`, vế UNION theo chỉ mục).
CREATE INDEX IF NOT EXISTS idx_scores_no_show ON assessment_scores (no_show_period_id) WHERE no_show_period_id IS NOT NULL;
-- PR-B BAN-GIAO-GV: việc bàn giao khi đổi GV (`classes/banGiaoGv.ts`) — một việc (lớp, GV cũ, hiệu lực), mỗi cột một người nhận, góp ý mỗi em mỗi cột.
CREATE TABLE ban_giao_gv (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  nguoi_cu INTEGER NOT NULL REFERENCES users(id),
  nguoi_lam INTEGER REFERENCES users(id),   -- NULL = QL chi nhánh
  hieu_luc TEXT NOT NULL,
  han TEXT NOT NULL,
  trang_thai TEXT NOT NULL,                 -- mo | xong | huy
  nhan_xet_chung TEXT,
  tu_dien TEXT,                             -- bản chụp tự điền lúc xác nhận
  tao_luc TEXT NOT NULL,
  tao_boi INTEGER NOT NULL REFERENCES users(id),
  xong_luc TEXT,
  xong_boi INTEGER,
  xong_thay INTEGER NOT NULL DEFAULT 0,
  phu_trach_id INTEGER REFERENCES users(id), giao_boi INTEGER REFERENCES users(id), giao_luc TEXT, han_chon TEXT   -- LPB-1 (N73 ⑤): khung việc chung
);
CREATE INDEX IF NOT EXISTS idx_ban_giao_gv_giao ON ban_giao_gv(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
CREATE INDEX ix_bg_gv_lop ON ban_giao_gv (class_id, trang_thai);
CREATE INDEX ix_bg_gv_cu ON ban_giao_gv (nguoi_cu, trang_thai);
CREATE INDEX ix_bg_gv_mo ON ban_giao_gv (trang_thai, nguoi_lam);   -- Công việc: việc đang mở của một người
CREATE TABLE ban_giao_gv_mon (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ban_giao_id INTEGER NOT NULL REFERENCES ban_giao_gv(id),
  mon TEXT NOT NULL,                        -- kỹ năng | 'gvcn'
  nguoi_moi INTEGER NOT NULL REFERENCES users(id),
  doi_id INTEGER NOT NULL REFERENCES doi_phan_cong(id),
  trang_thai TEXT NOT NULL                  -- mo | huy
);
CREATE INDEX ix_bg_gv_mon_doi ON ban_giao_gv_mon (doi_id);
CREATE INDEX ix_bg_gv_mon_bg ON ban_giao_gv_mon (ban_giao_id);
CREATE TABLE ban_giao_gv_em (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ban_giao_id INTEGER NOT NULL REFERENCES ban_giao_gv(id),
  student_id INTEGER NOT NULL REFERENCES students(id),
  mon TEXT NOT NULL,
  noi_dung TEXT NOT NULL,
  nguoi_ghi INTEGER NOT NULL REFERENCES users(id),
  dien_thay INTEGER NOT NULL DEFAULT 0,
  ghi_luc TEXT NOT NULL,
  UNIQUE (ban_giao_id, student_id, mon)
);

/* TL-NEN (TRANG-LON S3): mốc chung toàn hệ thống, đọc kèm câu phiên (auth.ts). 'tham-chieu' = phiên bản bảng tham chiếu (trigger tg_tc_*, khởi đầu ngẫu nhiên
 * để reset DB không lặp số cũ); 'quet:*' = lượt quét đường đọc cuối (luc, ngay nghiệp vụ; NULL = GET kế quét). migrate/prTlNen.ts. */
CREATE TABLE moc_he_thong (khoa TEXT PRIMARY KEY, so INTEGER, luc TEXT, ngay TEXT);
INSERT INTO moc_he_thong (khoa, so) VALUES ('tham-chieu', abs(random() % 1000000000000) + 1),
  ('quet:yeu-cau', NULL), ('quet:lenh', NULL), ('quet:doi-qua-han', NULL), ('so-viec', 0);
CREATE TRIGGER tg_tc_classes_ins AFTER INSERT ON classes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_classes_upd AFTER UPDATE ON classes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_classes_del AFTER DELETE ON classes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programmes_ins AFTER INSERT ON programmes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programmes_upd AFTER UPDATE ON programmes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programmes_del AFTER DELETE ON programmes BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_skills_ins AFTER INSERT ON programme_skills BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_skills_upd AFTER UPDATE ON programme_skills BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_skills_del AFTER DELETE ON programme_skills BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_checkpoints_ins AFTER INSERT ON programme_checkpoints BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_checkpoints_upd AFTER UPDATE ON programme_checkpoints BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_programme_checkpoints_del AFTER DELETE ON programme_checkpoints BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_demo_config_ins AFTER INSERT ON demo_config BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_demo_config_upd AFTER UPDATE ON demo_config BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_demo_config_del AFTER DELETE ON demo_config BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_teacher_assignments_ins AFTER INSERT ON teacher_assignments BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_teacher_assignments_upd AFTER UPDATE ON teacher_assignments BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_teacher_assignments_del AFTER DELETE ON teacher_assignments BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_branches_ins AFTER INSERT ON branches BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_branches_upd AFTER UPDATE ON branches BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_branches_del AFTER DELETE ON branches BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_users_ten AFTER UPDATE OF full_name ON users BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_users_del AFTER DELETE ON users BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_ten_ins AFTER INSERT ON viec_ten BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_ten_upd AFTER UPDATE ON viec_ten BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_ten_del AFTER DELETE ON viec_ten BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_han_gio_ins AFTER INSERT ON viec_han_gio BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_han_gio_upd AFTER UPDATE ON viec_han_gio BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_viec_han_gio_del AFTER DELETE ON viec_han_gio BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;

/* BAO-CAO-PH (chủ SP 05–06/11): báo cáo gửi phụ huynh — MỘT dòng mỗi (đợt, em, phần). Đợt tính từ lịch lớp ('thang:2026-11' · 'progress:2026-11-16' · 'final:…'),
 * phần = kỹ năng phân công ('chung' = GVCN). `muc` JSON {tiêu chí: mức}, `dat_san` JSON [tiêu chí còn mức đặt sẵn theo đợt trước], `diem_sua` = điểm GV sửa tay
 * (NULL = điểm sống theo điểm gốc), `du` = em đủ phần này (tính khi lưu). `class_id` = lớp lúc viết. Lịch sử ở audit_logs ('bao_cao_ph.luu'). migrate/prBaoCaoPh.ts. */
CREATE TABLE bao_cao_ph (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  student_id INTEGER NOT NULL REFERENCES students(id),
  phan TEXT NOT NULL,
  muc TEXT, dat_san TEXT, chu TEXT, diem_sua REAL,
  du INTEGER NOT NULL DEFAULT 0,
  sua_boi INTEGER REFERENCES users(id),
  sua_luc TEXT NOT NULL,
  bo_diem INTEGER NOT NULL DEFAULT 0,   -- BC-PH-KY-NANG (chủ SP 28/11): 1 = "Không ghi điểm" vào tệp. migrate/prBaoCaoPhKyNang.ts
  UNIQUE (dot, student_id, phan)
);
CREATE INDEX idx_bcph_lop_dot ON bao_cao_ph(class_id, dot);

/* BC-DOT-QL (chủ SP 06/11): QL / Admin quyết đợt Báo cáo PH của TỪNG LỚP — `loai='bo'`: bỏ đợt đã tính (`ma` = mã đợt, vd 'thang:2026-11'; xoá dòng = khôi phục);
 * `loai='them'`: đợt bất chợt (`ma` NULL, mã đợt = 'them:' || id; `ten` tuỳ chọn, `mo` / `han` ngày ISO; `xoa_luc` = xoá mềm, bài đã viết ở bao_cao_ph giữ nguyên).
 * `dsDotLop` gộp đợt tính + đợt thêm − đợt bỏ. Lịch sử ở audit_logs ('bao_cao_ph.dot_*'). migrate/prBaoCaoPhDot.ts. */
CREATE TABLE bao_cao_ph_dot (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  ma TEXT,
  loai TEXT NOT NULL CHECK (loai IN ('bo', 'them')),
  ten TEXT, mo TEXT, han TEXT,
  nguoi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL,
  xoa_luc TEXT,
  UNIQUE (class_id, ma)
);
CREATE INDEX idx_bcph_dot_lop ON bao_cao_ph_dot(class_id);
/* N281 (chủ SP 19/12): hạn đã sửa của một đợt TÍNH (`ma` 'thang:…' · 'progress:…' · 'final:…') ở một lớp — Head / GĐCN / Admin / QT, bấm chữ hạn đầu tab Báo cáo PH.
 * Xoá dòng = về hạn tính. `dsDotLop` thay hạn (ngày mở giữ). Lịch sử ở audit_logs ('bao_cao_ph.dot_han'). migrate/prBaoCaoPhDot.ts. */
CREATE TABLE bao_cao_ph_han (
  class_id INTEGER NOT NULL REFERENCES classes(id),
  ma TEXT NOT NULL,
  han TEXT NOT NULL,
  luc TEXT NOT NULL,
  PRIMARY KEY (class_id, ma)
);
/* BO-BAO-CAO-PH (chủ SP 26/11): Head / Quản trị / Admin bỏ Báo cáo PH của TỪNG EM trong một đợt — em không cần báo cáo đợt đó (không chờ / quá hạn ở đâu, không vào tệp xuất);
 * xoá dòng = khôi phục. `dot` = mã đợt (như bao_cao_ph.dot); bỏ theo LỚP (`class_id` — PTA 26/11: lớp A bỏ không làm em rời lớp B; đổi tuần thi dời mã theo lớp). Bài đã viết giữ nguyên. Lịch sử ở audit_logs
 * ('bao_cao_ph.bo_em*'). migrate/prBaoCaoPhBoEm.ts. */
CREATE TABLE bao_cao_ph_bo_em (
  student_id INTEGER NOT NULL REFERENCES students(id),
  dot TEXT NOT NULL,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  nguoi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL,
  phan TEXT,   -- BC-PH-KY-NANG (chủ SP 28/11): JSON {"bo":[kỹ năng không cần],"can":[kỹ năng không học mà vẫn cần]}; NULL = bỏ cả em. migrate/prBaoCaoPhKyNang.ts
  PRIMARY KEY (student_id, class_id, dot)
);
CREATE INDEX idx_bcph_bo_em_lop ON bao_cao_ph_bo_em(class_id, dot);
/* N172 (chủ SP 08/12): LỊCH SỬ Báo cáo PH — mỗi lần lưu một (đợt, em, phần) một dòng: ai · lúc · `kieu` ('luu' · 'dat_nhanh' · 'hoan_dat_nhanh') · `truoc` / `sau` =
 * JSON {muc, chu, diemSua, boDiem, du} (NULL = chưa có / đã xoá dòng). Lưu tự động liên tiếp của CÙNG người trong 10 phút gộp vào một dòng. migrate/prN172.ts. */
CREATE TABLE bao_cao_ph_ls (
  id INTEGER PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  student_id INTEGER NOT NULL REFERENCES students(id),
  phan TEXT NOT NULL,
  nguoi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL,
  kieu TEXT NOT NULL,
  truoc TEXT, sau TEXT
);
CREATE INDEX idx_bcph_ls ON bao_cao_ph_ls(dot, student_id, phan);
/* Đợt 32b (N459): NGƯỜI VIẾT Báo cáo PH đã đổi — một dòng mỗi cột (`student_id` NULL) hoặc mỗi HV của cột. Không dòng = theo luật (N359 / N368 / N388); một hàm đọc:
 * `nguoiVietO`. `dot`, `phan` như bao_cao_ph. Người nghỉ việc / HV đã rời lớp: dòng giữ, thôi tác dụng lúc đọc. migrate/prDot32b.ts. */
CREATE TABLE bao_cao_ph_nguoi (
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  phan TEXT NOT NULL,
  student_id INTEGER REFERENCES students(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  giao_boi INTEGER REFERENCES users(id),
  luc TEXT NOT NULL
);
CREATE UNIQUE INDEX uq_bcph_nguoi ON bao_cao_ph_nguoi(class_id, dot, phan, COALESCE(student_id, 0));
CREATE INDEX idx_bcph_nguoi_user ON bao_cao_ph_nguoi(user_id, dot);
-- SỔ NGHĨA VỤ (chủ SP 09/11, spec 2026-11-09-so-nghia-vu-design mục 2.1): mỗi bài phải chấm / việc có hạn một dòng — ghiSo (phanTich/soNghiaVu.ts). migrate/prNghiaVu.ts chép y.
CREATE TABLE IF NOT EXISTS nghia_vu (
  id INTEGER PRIMARY KEY,
  loai TEXT NOT NULL CHECK (loai IN ('bai', 'viec', 'bcph')),
  kieu TEXT NOT NULL,
  khoa TEXT NOT NULL UNIQUE,
  chi_nhanh INTEGER, lop INTEGER, hoc_vien INTEGER,
  nguoi INTEGER,
  s_cheo INTEGER NOT NULL DEFAULT 0,
  han_goc TEXT, han TEXT, tuan TEXT,
  pc_nhap_sau INTEGER NOT NULL DEFAULT 0,
  xong_luc TEXT, nguoi_lam INTEGER,
  khong_tinh TEXT,
  cap_nhat TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_nghia_vu_cn_han ON nghia_vu(chi_nhanh, han);
CREATE INDEX IF NOT EXISTS idx_nghia_vu_nguoi_han ON nghia_vu(nguoi, han);
-- Đợt 55b (N522 ①): xoá MT ở bất kỳ đường nào thì dòng sổ của nó đi theo; số MT được cấp lại không nhận hạn của bài cũ. migrate/prDot55b.ts chép y.
CREATE TRIGGER trg_attempt_xoa_so AFTER DELETE ON assessment_attempts
BEGIN
  DELETE FROM nghia_vu WHERE khoa >= 'bai:' || OLD.id || ':' AND khoa < 'bai:' || OLD.id || ';';
END;
-- SỔ NGHĨA VỤ (spec 1.2 c, chủ SP 10/11): lịch sử kỹ năng hồ sơ GV — S chéo chưa ai nhận tính cho GV có S TẠI NGÀY HẠN. Một dòng một lần có (tu) → bỏ (den).
-- accounts.setSkills ghi (Hồ sơ cá nhân, Quản trị); migrate nạp hiện trạng làm mốc (tu = 2000-01-01).
CREATE TABLE IF NOT EXISTS user_skill_lich_su (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, skill TEXT NOT NULL, tu TEXT NOT NULL, den TEXT);
CREATE INDEX IF NOT EXISTS idx_user_skill_lich_su ON user_skill_lich_su(skill, user_id);
-- SỔ NGHĨA VỤ (spec 2.3): nhật ký dòng BÀI lệch khi đối chiếu đêm (trước / sau dạng JSON) — thao tác nào quên gọi ghiSo.
CREATE TABLE IF NOT EXISTS nghia_vu_lech (id INTEGER PRIMARY KEY, khoa TEXT NOT NULL, truoc TEXT, sau TEXT, luc TEXT NOT NULL);

-- QTV2-HAN (chủ SP 11/11): cấu hình có phiên bản (hạn mặc định; Case & SOS cùng bảng, `loai` khác). Rỗng = bản gốc trong mã. Cùng câu ở
-- `platform/cauHinh.ts` (`DDL_CAU_HINH_PHIEN_BAN`, migrate `prCauHinhPhienBan`).
CREATE TABLE IF NOT EXISTS cau_hinh_phien_ban (
    id INTEGER PRIMARY KEY,
    loai TEXT NOT NULL,
    du_lieu TEXT NOT NULL,
    thay_doi TEXT,
    khoi_phuc_tu INTEGER,
    nguoi_id INTEGER REFERENCES users(id),
    tao_luc TEXT NOT NULL
  );
CREATE INDEX IF NOT EXISTS idx_chpb_loai ON cau_hinh_phien_ban(loai, id);
CREATE TRIGGER tg_tc_cau_hinh_phien_ban_ins AFTER INSERT ON cau_hinh_phien_ban
    BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_cau_hinh_phien_ban_upd AFTER UPDATE ON cau_hinh_phien_ban
    BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;
CREATE TRIGGER tg_tc_cau_hinh_phien_ban_del AFTER DELETE ON cau_hinh_phien_ban
    BEGIN UPDATE moc_he_thong SET so = so + 1 WHERE khoa = 'tham-chieu'; END;

-- LG-5c (13/11): "GV chấm S" đầu cột lưới FT — người chọn × lớp × đợt (id tuần / mt{n}), thay localStorage.
CREATE TABLE gv_cham_cot (
  user_id INTEGER NOT NULL REFERENCES users(id),
  class_id INTEGER NOT NULL REFERENCES classes(id),
  dot TEXT NOT NULL,
  examiner_user_id INTEGER REFERENCES users(id),
  examiner_name TEXT,
  cap_nhat TEXT NOT NULL,
  PRIMARY KEY (user_id, class_id, dot)
);
-- Đợt 81a (N598): tổng số câu GV gõ cho cả lớp ở lưới lớp thường, theo bài của lớp (`khoaBai`: progress, final, checkpoint:2) và môn. Giống migrate `prDot81a`.
CREATE TABLE tong_cau_lop (
  class_id INTEGER NOT NULL REFERENCES classes(id),
  bai TEXT NOT NULL,
  skill TEXT NOT NULL,
  tong INTEGER NOT NULL,
  PRIMARY KEY (class_id, bai, skill)
);
-- CV-M2 (N100): khối chữ KẾT QUẢ / ghi chú của việc có khối giao việc — ghi dở khi việc còn mở; Hoàn thành dùng làm nội dung luồng việc. Lịch sử viec_giao_lan
-- (truong ket_qua); dọn cùng chỗ dọn mô tả việc.
CREATE TABLE IF NOT EXISTS viec_ket_qua (
  loai TEXT NOT NULL, ref_id INTEGER NOT NULL, noi_dung TEXT NOT NULL, sua_boi INTEGER REFERENCES users(id), sua_luc TEXT NOT NULL,
  PRIMARY KEY (loai, ref_id)
);
-- PR Theo dõi việc (PTA 02/12): id cho việc TÍNH KHI ĐỌC (chấm `score:…`, Báo cáo PH `bc-ph:…`) — dòng chỉ có khi có người theo dõi; khớp migrate/prTheoDoiViec.ts.
CREATE TABLE IF NOT EXISTS viec_khoa (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, khoa TEXT NOT NULL, tao_luc TEXT NOT NULL,
  -- N154 PR2 (chủ SP 08/12): người được giao việc tính khi đọc (NULL = theo luật); branch_id = chi nhánh việc (hiệu lực: người còn vai ở đó). Khớp migrate/prGhiDe.ts.
  phu_trach_id INTEGER REFERENCES users(id), branch_id INTEGER REFERENCES branches(id),
  giao_boi INTEGER REFERENCES users(id), giao_luc TEXT,
  -- Đợt 3 · Việc 7 (N294 ③): tên việc, lớp, HV lúc gắn — dòng nhắc đã hết vẫn mở được đủ tên (K8). Khớp migrate/prDot3ViecKhoa.ts.
  nhan TEXT, lop_id INTEGER REFERENCES classes(id), hv_id INTEGER REFERENCES students(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_khoa ON viec_khoa(loai, khoa);
CREATE INDEX IF NOT EXISTS idx_viec_khoa_pt ON viec_khoa(phu_trach_id) WHERE phu_trach_id IS NOT NULL;
-- XM-2 N142 (chủ SP 07/12): NGƯỜI PHỤ TRÁCH LÚC XONG của việc đã xong (khoá = khoá việc đã xong của `viecXongCn`; `xong` = ngày xong của lần chốt). Ghi kèm lượt ghi
-- sổ nghĩa vụ (việc xong 7 ngày gần nhất) — đổi phụ trách sau đó, người lúc xong vẫn thấy / mở lại được ở Đã hoàn thành. Khớp migrate/prNguoiXong.ts.
CREATE TABLE IF NOT EXISTS viec_xong_nguoi (khoa TEXT PRIMARY KEY, nguoi INTEGER NOT NULL REFERENCES users(id), xong TEXT NOT NULL, cn INTEGER);
CREATE INDEX IF NOT EXISTS idx_viec_xong_nguoi ON viec_xong_nguoi(nguoi, xong);
-- S5 PR 2 (L44): đăng ký thông báo đẩy (Web Push) — mỗi trình duyệt một dòng; khớp migrate/prDayTin.ts.
CREATE TABLE IF NOT EXISTS push_dang_ky (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_dang_ky_user ON push_dang_ky(user_id);
-- Đợt 15 (N361, N368): mã 6 số gửi qua thư, loai = 'dang_ky' | 'quen_mk'; chỉ bản băm của email và mã. Khớp migrate/prDot15.ts.
CREATE TABLE IF NOT EXISTS ma_xac_nhan (
  email_bam TEXT NOT NULL, loai TEXT NOT NULL,
  ma_hash TEXT NOT NULL, ma_salt TEXT NOT NULL,
  het_han TEXT NOT NULL, gui_luc TEXT NOT NULL, sai INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (email_bam, loai)
);
-- Đợt 15 (N368 ③): thư nhắc sáng thứ Hai — mỗi người một dòng mỗi tuần (tuan = thứ Hai); so_viec 0 = không có việc nên không gửi. Khớp migrate/prDot15.ts.
CREATE TABLE IF NOT EXISTS thu_nhac (
  user_id INTEGER NOT NULL REFERENCES users(id), tuan TEXT NOT NULL, luc TEXT NOT NULL,
  so_viec INTEGER NOT NULL, PRIMARY KEY (user_id, tuan)
);
-- N225 (chủ SP 17/12): nhóm bài đã thi chưa chấm (lớp, môn, tuần thi) chấm theo GV ĐANG DẠY (không dòng = người lúc thi, N71 Q2). W1 / W2 → `writing`.
-- Khớp migrate/prDoiNguoiCham.ts.
CREATE TABLE IF NOT EXISTS doi_nguoi_cham (
  class_id INTEGER NOT NULL REFERENCES classes(id), mon TEXT NOT NULL, tuan TEXT NOT NULL, tao_boi INTEGER REFERENCES users(id), tao_luc TEXT NOT NULL,
  PRIMARY KEY (class_id, mon, tuan)
);
-- N273 c2 (chủ SP 18/12): việc chính SOS tự xong theo việc con ở MỌI đường ghi (N284: không tự mở lại) — view đếm + trigger bốn bảng việc con. Sinh từ `yThuc/sosCha.ts`
-- (`VIEW_SOS_CHA_DEM`, `TRIGGER_SOS_CHA`); khớp migrate/prN273Tuyen.ts, prN283.ts; phép kiểm prN273e so khớp.
CREATE VIEW v_sos_cha_dem AS SELECT a.id AS attempt_id, (SELECT COUNT(*) FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each('["talk_family","bao_ph_tvv","cx_meeting_student","cx_meeting_family"]')))
  + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id AND v.trang_thai = 'mo')
  + (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = a.id AND x.status != 'removed' AND mp.trang_thai = 'mo')
  + (SELECT COUNT(*) FROM tasks t WHERE t.cha_loai = 'sos' AND t.cha_id = a.id AND t.progress NOT IN ('done', 'stopped')) AS con_mo,
  (EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND (x.status != 'removed' OR COALESCE(x.remove_reason_code, '') NOT LIKE 'system%' OR x.remove_reason_code = 'system_theo_cha')) AND COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled') AS song
  FROM assessment_attempts a;
CREATE TRIGGER trg_sos_cha_ph_doi AFTER UPDATE OF status ON sos_coordination_actions WHEN NEW.status IS NOT OLD.status
BEGIN
  INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM v_sos_cha_dem d WHERE d.attempt_id = NEW.attempt_id AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = NEW.attempt_id AND c.xong_luc IS NOT NULL);
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'tu_xong'
    FROM v_sos_cha_dem d WHERE d.attempt_id = NEW.attempt_id AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = NEW.attempt_id AND c.xong_luc IS NOT NULL)
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;
END;
CREATE TRIGGER trg_sos_cha_tvv_doi AFTER UPDATE OF trang_thai ON viec_bao_ph WHEN NEW.phoi_hop_id IS NOT NULL AND NEW.trang_thai IS NOT OLD.trang_thai
BEGIN
  INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND c.xong_luc IS NOT NULL);
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'tu_xong'
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND c.xong_luc IS NOT NULL)
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;
END;
CREATE TRIGGER trg_sos_cha_tvv_tach AFTER UPDATE OF phoi_hop_id ON viec_bao_ph WHEN OLD.phoi_hop_id IS NOT NULL AND NEW.phoi_hop_id IS NOT OLD.phoi_hop_id
BEGIN
  INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = OLD.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = OLD.phoi_hop_id) AND c.xong_luc IS NOT NULL);
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'tu_xong'
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = OLD.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = OLD.phoi_hop_id) AND c.xong_luc IS NOT NULL)
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;
END;
CREATE TRIGGER trg_sos_cha_mp_doi AFTER UPDATE OF trang_thai ON meeting_phan WHEN NEW.trang_thai IS NOT OLD.trang_thai
BEGIN
  INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND c.xong_luc IS NOT NULL);
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'tu_xong'
    FROM v_sos_cha_dem d WHERE d.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = NEW.phoi_hop_id) AND c.xong_luc IS NOT NULL)
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;
END;
CREATE TRIGGER trg_sos_cha_task_doi AFTER UPDATE OF progress ON tasks WHEN NEW.cha_loai = 'sos' AND NEW.progress IS NOT OLD.progress
BEGIN
  INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'sos', d.attempt_id, 'tu_xong_con', NULL, NULL, NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM v_sos_cha_dem d WHERE d.attempt_id = NEW.cha_id AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = NEW.cha_id AND c.xong_luc IS NOT NULL);
  INSERT INTO viec_sos_cha (attempt_id, xong_luc, ly_do) SELECT d.attempt_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'tu_xong'
    FROM v_sos_cha_dem d WHERE d.attempt_id = NEW.cha_id AND d.con_mo = 0 AND d.song AND NOT EXISTS (SELECT 1 FROM viec_sos_cha c WHERE c.attempt_id = NEW.cha_id AND c.xong_luc IS NOT NULL)
    ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = excluded.xong_luc, xong_boi = NULL, ly_do = excluded.ly_do;
END;
-- Đợt 76a (N582): mỗi (HV, TVV đã từng đứng tên HV) một dòng, trigger ghi ở mọi đường gán, đổi, gỡ → quyền xem hồ sơ của TVV cũ (`permissions.ts` `tvvCuCo`). `user_id` không khai khoá ngoại: tài khoản chỉ xoá mềm,
-- khôi phục thì vẫn nhớ. Giống migrate `prDot76a`.
CREATE TABLE hv_tvv_da_giu (
  student_id INTEGER NOT NULL REFERENCES students(id),
  user_id INTEGER NOT NULL,
  tu_luc TEXT NOT NULL,
  PRIMARY KEY (student_id, user_id)
);
CREATE INDEX idx_hv_tvv_da_giu_user ON hv_tvv_da_giu(user_id, student_id);
CREATE TRIGGER trg_hv_tvv_them AFTER INSERT ON students WHEN NEW.consultant_user_id IS NOT NULL
BEGIN
  INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) VALUES (NEW.id, NEW.consultant_user_id, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) ON CONFLICT DO NOTHING;
END;
CREATE TRIGGER trg_hv_tvv_doi AFTER UPDATE OF consultant_user_id ON students WHEN NEW.consultant_user_id IS NOT OLD.consultant_user_id
BEGIN
  INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) SELECT NEW.id, u, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    FROM (SELECT OLD.consultant_user_id AS u UNION SELECT NEW.consultant_user_id) WHERE u IS NOT NULL ON CONFLICT DO NOTHING;
END;
CREATE TRIGGER trg_hv_tvv_xoa BEFORE DELETE ON students
BEGIN
  DELETE FROM hv_tvv_da_giu WHERE student_id = OLD.id;
END;
