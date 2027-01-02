import type { LichNay } from '../students/luuLich.ts';
import type { LoaiKhung } from '../congViec/KhoiGiaoViec.tsx';
import type { XemCon } from '../yThuc/viecCuaBuoc.ts';
import type { DemSos, PaKy } from '../../../../shared/domain/index.ts';

export type WorkItem = {
  /** Đợt 74: mấy chữ nội dung, khi một HV có nhiều việc Trao đổi với PH cùng nguồn. */ phanBiet?: string;
  key: string; group: string; urgency: 'overdue' | 'today' | 'normal';
  /** N623: câu Mô tả tự điền của việc không có dòng riêng (máy chủ). */ moTaMay?: string;
  studentId: number | null; studentName: string;
  /** N167: tên người dùng đặt lại. */ tenRieng?: string;
  classId: number | null; classCode: string | null;
  /** MH4: khung của lớp; `null` = việc không gắn lớp (hiện ở mọi khung). */
  khung?: 'ft' | 'thuong' | null;
  /** CV-TAB b: chi nhánh của lớp (máy chủ `ganKhung`); `null` = việc không gắn lớp → hiện ở mọi chi nhánh. */
  cn?: number | null;
  attemptId: number | null; attemptNo: number | null; caseId: number | null;
  /** PR-79: mở từ bước việc con của Tuyến. */ xemCon?: XemCon | null;
  level: { tone: 'ok' | 'info' | 'warn' | 'danger'; text: string } | null;
  reason: string; actionLabel: string; href: string;
  /** Tiêu đề dòng: động từ + đối tượng (B-2). */
  tieuDe: string;
  ownerId: number | null; owner: string | null; mine: boolean;
  /** PR-15 K1-02: khoá vai của người phụ trách (chỉ `/tong-quan/v5?kemViec=1`). */
  ownerVai?: string[];
  due: string | null; /** N469: kỳ của PA 4 tuần (Kết quả PA). */ ky?: PaKy; /** N326: giờ của hạn (trống = hết ngày). */ gio?: string | null; statusLabel: string;
  /** N234 PR-C: dòng đợt theo dõi Báo cáo PH có hạn sửa riêng (tách khỏi hạn chung). */
  hanRieng?: boolean;
  /** VX-WEB: ngày xong (mục "Vừa xong 7 ngày", máy chủ `/my-work/vua-xong`). */
  xong?: string;
  /** XM-2 (v34 .ht-tin): người phụ trách lúc xong · người nay giữ việc khi khác (Đã hoàn thành, máy chủ `viecXongCua`). */
  nguoiXong?: string; phuTrachNay?: string | null;
  /** Đợt 8 · Việc 2: người cũ mở việc đã giao đi (máy chủ `moViecTheoKhoa`) — dòng "Đã giao cho …"; `chiXem` = chỉ có quyền nhờ việc, panel chỉ xem. */
  daGiaoCho?: string; chiXem?: boolean;
  /** Bài/Case liên quan — ô thứ hai của dòng việc: "MT2", "Giữa khoá", "Case". */
  contextLabel: string | null; /** Đợt 50b: tên riêng của bài. */ tenBai?: string;
  /** Số học viên trong một dòng việc gom. NULL khi dòng chỉ nói về một em. */
  count: number | null;
  /** PR-Ra Q5: chỉ dòng có người phụ trách là TÀI KHOẢN KHÁC người xem, và người xem là QL/QT. */
  /** PR-GOP (§5): dòng gộp "Loại việc · lớp · n em" — các việc thật bên trong (mỗi việc giữ nút, hạn riêng). */
  con?: (WorkItem & { conTen: string; conPhu: string })[];
  /** Đợt 25d (N409): dòng "n HV" web tự xếp để nhìn (`gopDeHien`) — máy chủ không trả. */
  gopHien?: true;
  /** OV-5a: PA của việc (Kết quả PA, Xác nhận PA, Mini Test) · Nhập điểm: mã lượt (`mt:2`) + kỹ năng — panel Công việc mở đúng chỗ. */
  paId?: number | null; luot?: string; kn?: string; soBai?: number;
  /** GD-1: việc chung Chấm Speaking — số bài quá hạn của nhóm (đầu tab). */
  baiQuaHan?: number;
  /** OV-15b: mọi kỹ năng của việc Nhập điểm — panel chỉ hiện các cột này. */
  kns?: string[];
  /** PTA rà #2001: dòng Điểm Admin gộp một lớp · đợt (web, `gopDiemAdmin`). */
  gopLop?: boolean;
  /** CV-4: dòng gộp Admin — tên người giữ từng phần (`gopDiemAdmin`). */
  nguoiGop?: string[];
  /** OV-13b: Kết quả PA ghi nhanh được (máy chủ `ghiNhanhDuoc`) — CV-LOI: form gọn trong khung phải. */
  ghiNhanh?: boolean;
  /** NHAP-KQ-PA: Kết quả PA có nháp lưu trên máy chủ (chưa chốt) — chip "Có nháp". */
  coNhap?: boolean;
  /** PHOI-HOP-V2 (mockup #1368): dòng Phối hợp SOS (lớp × việc) — loại + khoá việc (panel lọc đúng việc); `emTen` = tên ≤ 3 em đầu (chip ở ô việc). */
  phoiHop?: { kind: string; khoa: string };
  emTen?: string[];
  /** CV-LOI (A13): Case chưa có người phụ trách vì lớp thiếu GV môn (`mon`) / GVCN (`mon` null) — panel Phân công đúng ô đó. */
  thieuNguoi?: { mon: string | null };
  /** OV-11c: id em của việc cả lớp (Nhập điểm theo bài…) — panel Nhập điểm đưa em của việc lên đầu. */
  emIds?: number[];
  /** Tên các HV của `emIds` — cho ô tìm (`khopTimViec`). */
  tenHv?: string[];
  /** N578: Báo cáo PH — HV đã viết đủ / tổng. */
  hvBc?: { du: number; tong: number };
  /** N475: chữ tìm thêm, không hiện trên dòng (`khopTimViec`). */
  chuTim?: string[];
  /** N475: việc Chấm Speaking — các lớp để tìm / lọc (`viecCuaLop`). */
  lopTim?: { id: number; ma: string }[];
  /** L06 (T4): dòng Bàn giao dựng từ bước Tuyến Chuyển lớp — panel mở đúng phiếu em đó (cả đợt đã xác nhận). */
  lenhId?: number;
  /** N238: việc Xử lý vi phạm ĐÃ XONG — lần xử lý của đợt (null = "Không xử lý"); có trường này = mở chế độ xem lại. */
  lanXuLy?: number | null; vpIds?: number[];
  /** N238: Bàn giao GVCN / GVBM đã xong — lệnh neo của lần chuyển: panel vẽ tuyến `chuyen_lop_lo:{neo}` cố định. */
  neoLo?: number | null;
  /** CV-5 (N107): Xét kỳ vọng — lớp BE/ELE nguồn. */
  lopNguon?: number[];
  /** [XM7] SUA-GOP-2511: Bổ sung hồ sơ — lớp · tên · thiếu gì từng em (hiển thị; không phải việc con). */
  emBoSung?: { id: number; ten: string; lop: string | null; thieu: string }[];
  /** OV-13c: tuần thi (thứ Hai) · mức SOS · Nhập điểm: tuần + loại bài (lưới Lịch Test) · Xác nhận PA: PA đang chờ. */
  tuanThi?: string | null; sos?: number | null; /** N585: dòng nhiều HV khác mức — số HV từng mức SOS. */ demSos?: DemSos; /** YT-3: việc chính SOS — tổng / đã xong việc con của lượt. */ conTong?: number; conXong?: number; /** N434: lượt chưa chọn bước phối hợp. */ chonBuoc?: true; periodId?: number | null; kind?: string | null; phu?: string | null;
  /** CV-M1 (N109 ① ② ③): tên ngắn của loại việc trên dòng · ô kỹ năng L R W S G · bậc xử lý vi phạm. */
  ten?: string; kyNang?: string[]; bac?: string;
  pa?: { kind: string; moTa: string | null; nguoiId: number | null; nguoi: string | null; soBuoi?: number | null };
  /** OV-13q: Cập nhật kết quả thi thật · Chọn bước tiếp — lộ trình (nút Gia hạn) + hạn đã gia hạn. */
  cycleId?: number; daGiaHan?: boolean;
  /** UI-CV-TVV: Trao đổi với PH — id việc (`viec_bao_ph`) · số lần "Chưa liên hệ được". */
  viecId?: number; soLanThu?: number; /** Đợt 71g: HV của việc con SOS đã xong (chỉ cho đầu panel; `studentId` trống). */ hvXem?: number;
  /** LPB-1 (N73 ⑤): việc có khung (Phụ trách · Hạn · Theo dõi · Việc con) — panel bọc `KhungViecChung` (LPB-3). */
  khungViec?: { loai: LoaiKhung; id: number | null };
  /** LPB-0 / LPB-2b: Trao đổi với PH · Chuyển lớp — lớp NGUỒN của lệnh + mã tuần vào lớp mới (dòng "Chuyển lớp · vào W3 SEP"). */
  nhomChuyenLop?: { lopId: number; ma: string; vao?: string | null; chiTiet?: string | null; /** Thứ Hai của tuần vào (ISO). */ tuan?: string | null; /** Báo lại vì huỷ lệnh — đứng riêng. */ huy?: boolean } | null;
  /** VAI-1 XM-2: việc TVV về Lead TVV / Head vì em chưa có TVV (`chua_co`) / TVV đã nghỉ (`da_nghi`). */
  khongTvv?: 'chua_co' | 'da_nghi';
  /** N219 A2: Kết quả PA kỳ cuối Head làm thay người giữ đã mất vai — tên người giữ. */
  thayCho?: string;
  /** SOS-TAM-PA: dòng Xác nhận PA là "Chọn PA" (HD3-2: thẻ Hướng dẫn riêng). */
  chonPa?: boolean; paCungLoai?: boolean;
  /** N332: MT của dòng Case ("mock2"). */
  mt?: string | null;
  /** BO-QUA-XEP-MT: QL bỏ qua được ngay trên dòng (việc `moc:` Xếp lịch MT / Nhập dự kiến thi). */
  boQuaDuoc?: boolean;
  /** Đợt 71a: việc Nhập dự kiến thi — lịch đang lưu lúc đọc danh sách. */ lichNay?: LichNay;
  /** TL-1: Trao đổi với PH "Chờ GV sửa" — hạn tạm dừng (máy chủ đã để `urgency` normal); cột hạn không tô quá hạn. */
  choGvSua?: boolean;
  /** GV-2 (N58): việc người khác giao cho tôi — tên người giao (thẻ "{tên} giao"). */
  giaoBoi?: string | null;
  ngoaiHv?: true;
  /** N287: việc chính SOS giao cho tôi. */
  giaoToi?: true;
  /** N154 PR2: người xem (Head / GĐCN / QT) đổi được người phụ trách việc tính lúc đọc — cột Phụ trách bấm được (`OPtGhiDe`). */
  doiNguoi?: { loai: string; khoa: string };
  /** N225: việc chấm — nhóm bài (môn × tuần thi) người xem đổi được người chấm GV lúc thi ↔ GV đang dạy (`ODoiCham`). Không có = tên chữ trơn. */
  doiCham?: { kn: string; ten: string; tuan: string; lucThi: { id: number; ten: string }; dangDay: { id: number; ten: string }; theoDangDay: boolean }[];
  /** KHAN (N84): việc Khẩn cấp · việc con của việc tay đang khẩn (chữ nhỏ "việc chính khẩn", không vào lọc Khẩn cấp). */
  khan?: boolean; chaKhan?: boolean; /** KC-1b (N127): người xem bật / tắt được Khẩn việc theo luật (máy chủ `ganKhanDuoc`). */ khanDuoc?: boolean;
  /** VH-1 / VH-1b: việc Vận hành được giao — nhóm tự đặt (vạch trong mục "Việc được giao", V5) · hạng mục chính thống (N62, mục chứa dòng). */
  nhomViec?: { id: number; ten: string; thuTu: number } | null;
  /** B3-12: việc Vận hành — tiến độ hiện tại (`TASK_PROGRESS`), cho nút "Hoàn thành" trên dòng + Hoàn tác về đúng tiến độ trước. */
  tienDo?: string;
  /** B2-06: việc Vận hành có HV liên quan — tên các em (dòng phụ). */
  hocVienLienQuan?: string;
  hangMuc?: string | null;
  /** TL-2 (mockup v22 T4a): việc "Vi phạm bị trả lại" — người trả (thẻ "{tên} trả"). */
  nguoiTra?: string | null;
  /** GV-2: dòng Xếp lịch họp · Kết quả meeting — id hành động Meeting (panel `/phoi-hop-sos/:id/meeting`). */
  phoiHopId?: number;
  /** N282: dòng Meeting của lần xử lý vi phạm — panel `/y-thuc/xu-ly/:id/meeting`. */
  xuLyId?: number;
};

