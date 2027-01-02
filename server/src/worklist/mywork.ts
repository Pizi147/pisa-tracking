import { tuanKnSql } from '../fasttrack/mt0.ts';
import { boLeadTvv, cnLuatChon, coBoChonNguoi, doiBpxl, nguoiChonDuoc, nhinNhuQl, phamViXemViec } from './xemViec.ts';
import { t } from '../../../shared/i18n/index.ts';
import { laMtFt, ENTRY_SKILLS, HAN_HANG, chenHan, daQuaHan, kemKy, kyKqPaHieuLuc, paKyCua, toiKyGhi, type PaKy, hanTai, quaHan30, anQuaHan30, HAN_KHAI_BAC_NGAY, KHOA_QUA_HAN_CHUNG, hanTheoNgay, type LoaiBaoPh, chuMotDong, ngayNgan, tenDotBcPh } from '../../../shared/domain/index.ts';
import { coKhoa, coNho, datGoiY, nho } from '../platform/nguCanhRequest.ts';
import { CHU_CON_LAM, COT_THIEU_GVCN, COT_THIEU_GV_MON, KHONG_CHU_SQL, caseChuaCoNguoi } from '../cases/owner.ts';
import { DS_JSON, db, docNho, docTruoc, motLanTinh, tx } from '../db.ts';
import { CASE_SAU_THI_SQL, CO_KET_QUA_THI_SQL, HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { tenLoaiBai, CHAM_CHEO, KHOA_CHAM_SPEAKING, VIEC_CHAM_CHEO, chuViecChotLoTrinh, laChamCheo, vaoChamTest, laViecChamCheo, dongCuaToi, mondayOfDate, INTERVENTION_KIND_LABEL, tenKhac, PERMISSIONS, SOS_LABEL, URGENCY_LABEL, URGENCY_TONE, caseHeadline, caseTopicLabel, duongCaseRieng, duongHoSoHocVien, duongLichTest, nhanDotNgan, hanThemPa, khungCua, laLanGhiCuoi, ghiNhanhDuoc, loTutorDuoc, tenMon, nhanLoaiXuLy, soSanhLop, type Khung, type InterventionKind, nhanBaiThuong, gopViecTheoLop, tuanLich, demDongViec, laViecHocThuat, kyHieuCham, kyHieuKyNang, tenNganViec, type ConGop, longViecConSos, LUOT_HUY_HET_SQL, LUOT_MT_DA_CO_SQL, thieuMt, shortDate } from '../../../shared/domain/index.ts';
import { lichMtCua } from '../classes/schedule.ts';
import { lichDangCo, type LichDangCo } from '../classes/lichThi.ts';
import { gioNay, demoToday, getConfig } from '../demoConfig.ts';
import { addDays, badRequest, forbidden, notFound, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { COT_PRINCIPAL, activeAt, classScopeSql, bangLop, lopDayDu, lopCnHet30, giuOCu, boVaiBpxl, boVaiCx, can, coQuyenBuocTiepCtx, coVaiPhu, coVaiCx, laHeadGdcnCua, editableSkills, isCoreTeacherOf, qlDiem, loadPrincipal, lopFtChoGvSpeaking, lopMt0ChoGvSpeaking, napTruocPhamVi, phanCongDaNap, phanCongDangHoatDong, principalTuDong, scopeFor, teachesClass, type Principal } from '../permissions.ts';
import { apDungGhiDe, ghiDeHieuLuc, nguCanh, nguoiXemGoc, nhomCua } from './ghiDe.ts';
import { gioHanLo } from './hanGio.ts';
import { phamViHoSoGv } from '../giaoVien/phamVi.ts';
import { allProgrammes, kemTenBai, tenBaiLop } from '../normal/regular.ts';
import { attemptHref, docLuotCongViec, listAttempts, type AttemptFilters } from '../fasttrack/attempts.ts';
import { demChamTest, laChungCua, lopChamChung, lopNhapDiemDuoc } from '../cham/demChamTest.ts';
import { viecBanGiao } from '../classes/banGiao.ts';
import { viecBanGiaoGv } from '../classes/banGiaoGv.ts';
import { coTheRaLenh } from '../classes/quyenChuyenLop.ts';
import { viecBaoCaoPhGv } from '../classes/xuatBaoCaoPh.ts';
import { cnTheoDoiBc, dongTheoDoiBcPh, truongDongBc } from '../classes/theoDoiBcPh.ts';
import { quyenBc } from '../classes/baoCaoPh.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { lopChoChotLoTrinh, lopChotLoTrinhMo } from '../classes/lenhChuyen.ts';
import { CASE_CUNG_KY_NANG, CASE_THAT, CHO_DOI_PA, CO_THE_KHONG_THEO_DOI, HET_PA_SQL, LA_CASE_SOS, PA_DE_CHON, PA_NO_KET_QUA, conNoCuoi, UNCONFIRMED_PRESET, sosCaseStateMany } from '../cases/sosState.ts';
import { quyenBoTro } from '../cases/boTro.ts';
import { MINI_TEST_CHO_SQL, MINI_TEST_TOI_LUOT_SQL, boKetQuaChoMiniTest, henTyLe, nguoiGiuMiniTest, tyLeTongLo } from '../normal/cuoiKhoa.ts';
import { dongPhoiHopTheoViec, nguoiGiuPhoiHop } from '../yThuc/phoiHop.ts';
import { lopKyVong } from '../normal/kyVong.ts';
import { luaChonCham, monNhomCham, nguoiGiuO, phanCongDangHieuLuc, type LuaChonCham } from './scoreDebt.ts';
import { nguoiGiuNhom, quanLyDoiCham } from './doiNguoiCham.ts';
import { CASE_GIU_MINI_TEST, NGUOI_DAY_NHOM, PA_GIU_MINI_TEST, nguoiDayPa, nguoiGiuKetQua, nguoiLucHan } from '../cases/giuKetQua.ts';
import { caseDangGiu, giuMatVai } from '../cases/hanChuyenLop.ts';
import { keHoachMocQuyChe } from '../cases/sosAuto.ts';
import { SQL_DOI_KHOP_CASE, SQL_GV_CU_GHI_PA, ctxSuaCaseNhieu, docNhapKetQua, hanGvCuTuNgayChuyen, suaDuocCase } from '../cases/cases.ts';
import { indexOfPending, sweepExpiredMoves } from '../fasttrack/absence.ts';
import { quetYeuCau, viecQuetYeuCau } from '../duyet/yeuCau.ts';
import { bangChiNhanhNho, nhoThamChieu, quetGop, type ViecQuet } from '../platform/mocHeThong.ts';
import { nguoiGiuYThuc, trangThaiYThuc, ungVienVaThe } from '../yThuc/trangThai.ts';
import { viecThiThat } from '../loTrinh/thiThat.ts';
import { viecBuocTiep } from '../loTrinh/buocTiep.ts';
import { giuViecQl, laLeadTvv, vaiTvvConHieuLuc, viecHoSoTvv } from './viecTvv.ts';
import { khaiDuoc } from '../yThuc/xuLy.ts';
import { CHO_GV_SUA, viecBaoPhCuaToi } from '../yThuc/baoPhTvv.ts';
import { viecHoiTinhHinhCuaToi } from '../yThuc/tinhHinh.ts';
import { soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { boConCoChinh, dongViecGiao, dongXuLyHetDot, ganGio, ganKhan, laLeadBpxl, nguoiGiuVai, tenGhiDeMap, vaiQuanLyLam, viecGiaoChoToi } from './giaoViec.ts';
import { chuKhung, giaoChoNguoi, giaoKhung, LOAI_KHUNG, sosGiaoCho, type LoaiKhung } from './khungViec.ts';
import { SQL_MOC, viecMoc } from './mocQuyChe.ts';
import { docThieuMt, locViecThieuMt, viecThieuMt } from './thieuMt.ts';
import { coVai, headCua, nguoiQuanLy } from './nguoiNhan.ts';
import { dongChaCongViec, nguoiGiuCha } from '../yThuc/sosCha.ts';
import { demBuocSos, nguoiVai } from '../yThuc/tuyen.ts';
import { quanLyVanHanh } from './mgmttasks.ts';
import { TUAN_BAN_KN_SQL, TUAN_BAN_LUOT_SQL } from '../fasttrack/skillSchedule.ts';

/**
 * VIỆC CỦA CHÍNH NGƯỜI ĐANG XEM.
 *
 * Màn chính cũ là một bảng số theo tuần, và giáo viên với quản lý mở ra thấy Y HỆT NHAU —
 * cùng bốn ô số, cùng một danh sách. Tệ hơn, danh sách đó liệt kê cả những việc người xem
 * KHÔNG CÓ QUYỀN LÀM: giáo viên được bảo "cập nhật ngày MT thực tế", trong khi quyền đó
 * thuộc về Admin chi nhánh.
 *
 * Ở đây đảo lại: mỗi dòng là MỘT HỌC VIÊN, một câu lý do, và một nút mà chính người đang
 * xem bấm được. Việc nào người xem không làm được thì không xuất hiện — không phải ẩn nút
 * đi mà là không đưa vào danh sách ngay từ đầu.
 *
 * Ba quy tắc:
 *   1. Chỉ đưa vào việc mà người xem THỰC SỰ làm được, kiểm bằng đúng quyền đó.
 *   2. Nhóm theo LOẠI VIỆC, nhưng việc quá hạn hoặc tới hạn hôm nay TÁCH RA lên đầu —
 *      gấp thì phải thấy trước, không để lẫn giữa nhóm.
 *   3. Mỗi dòng chỉ một hành động. Không có dòng nào bắt người đọc tự đoán phải làm gì.
 */

export type WorkUrgency = 'overdue' | 'today' | 'normal';

export type WorkItem = {
  key: string;
  group: WorkGroupKey;
  urgency: WorkUrgency;
  studentId: number | null;
  studentName: string;
  classId: number | null;
  classCode: string | null;
  attemptId: number | null;
  attemptNo: number | null;
  caseId: number | null;
  /** Nhãn MỨC ĐỘ của học viên — chỉ có ở việc liên quan tới một vấn đề đang mở. */
  level: { tone: 'ok' | 'info' | 'warn' | 'danger' | 'neutral'; text: string } | null;
  reason: string;
  /** Nút động từ ngắn: "Nhập điểm", "Thêm PA", "Ghi kết quả". */
  actionLabel: string;
  /**
   * TIÊU ĐỀ DÒNG (PR-UX0, B-2): động từ + đối tượng — "Nhập điểm L, R", "Ghi kết quả PA Reading". Việc cần làm là
   * tiêu đề, không nằm trong badge. Quá hạn KHÔNG có nhãn riêng: `urgency` + `due` đủ để giao diện nối "⚠ quá hạn n ngày" sau hạn.
   */
  tieuDe: string;
  /** PR-DON: phần riêng của việc trong dòng gộp (`ViecGopDuoc.phu`) — dòng phụ của em, không cắt từ tiêu đề. */
  phu?: string | null;
  href: string;
  /*
   * NĂM Ô CỦA MỘT DÒNG VIỆC (mục 5.3): học viên/lớp · việc cần làm · người phụ trách · hạn ·
   * trạng thái. Trước vòng 5 ba ô sau nằm lẫn trong câu lý do, nên muốn biết "ai đang giữ
   * việc này" hay "hạn hôm nào" thì phải đọc cả câu — và không lọc theo chúng được.
   */
  ownerId: number | null;
  owner: string | null;
  /** Người đang xem CHÍNH LÀ người phụ trách việc này. */
  mine: boolean;
  /** MH4, K1-30: khung của lớp (Fast Track / Lớp thường). `null` = việc không gắn lớp → hiện ở mọi khung. */
  khung?: Khung | null;
  /** CV-TAB b: chi nhánh của lớp (bảng lớp đã nhớ, 0 câu) — GV dạy nhiều chi nhánh lọc / gắn thẻ ở web. `null` = việc không gắn lớp. */
  cn?: number | null;
  due: string | null;
  /** N469: kỳ của PA 4 tuần (Kết quả PA) — chữ kỳ ở hạn. */ ky?: PaKy;
  /** N326: giờ của hạn `HH:MM` (không có = hết ngày) — `ganGio`. */ gio?: string;
  statusLabel: string;
  /**
   * BÀI/CASE LIÊN QUAN — ô thứ hai của một dòng việc (mục 3.3).
   *
   * "Nói rõ MT/Test nào" là yêu cầu nguyên văn: một dòng chỉ ghi "nhập điểm Reading" mà
   * không nói của bài nào thì người nhận phải mở ra mới biết mình đang được nhắc chuyện gì.
   */
  contextLabel: string | null;
  /** Nhập điểm: lượt của dòng ("MT1, MT4") — dòng, đầu panel và tin cùng đọc (`luotViec`, ý 77 Đợt 61). */ luotNhan?: string;
  /**
   * SỐ HỌC VIÊN trong một dòng việc gom (mục 2.2 · 3.3).
   *
   * Một dòng nhập điểm cho sáu em là MỘT nhóm việc và SÁU học viên cần nhập — hai đơn vị
   * khác nhau, nên số em đi kèm dòng chứ không biến thành sáu dòng riêng.
   */
  count: number | null;
  /** PR-GOP: Case sinh từ SOS — ở lớp FT giữ từng dòng; Case GV/QL tự tạo thì gộp theo lớp (chủ sản phẩm 08/10). */
  caseSos?: boolean;
  /** SOS-TAM-PA: dòng Xác nhận PA là "Chọn PA" (PA của GV khác PA quy chế) — không gộp vào Xác nhận PA cùng lúc. */
  chonPa?: boolean;
  /** N520: quy chế cùng loại PA đang chạy — việc tên "Xác nhận PA" như panel. */ paCungLoai?: boolean;
  /** N332: lượt Test của Case + loại PA — khoá gộp dòng "n HV" (`khoaGopCua`). */
  mt?: string | null; loaiPa?: string | null;
  /** CV-LOI (A13): Case chưa có người phụ trách vì lớp thiếu GV môn (`mon` = kỹ năng) hoặc thiếu GVCN (`mon` null) — panel Phân công đúng ô đó. */
  thieuNguoi?: { mon: string | null };
  /** PR-GOP (§5): dòng gộp "Loại việc · lớp · n em" — các việc thật của dòng (khoá, nút, hạn riêng). Chỉ có ở `dong`. */
  con?: ConGop<WorkItem>[];
  /** OV-5a (panel Công việc): PA của việc — Kết quả PA, Xác nhận PA, Ghi Mini Test mở đúng PA trong Ngăn Case. */
  paId?: number | null;
  /** OV-13b: Kết quả PA ghi nhanh được ngay dưới dòng (`ghiNhanhDuoc`). */
  ghiNhanh?: boolean;
  /** NHAP-KQ-PA: Kết quả PA có nháp lưu trên máy chủ (chưa chốt). */
  coNhap?: boolean;
  /** PTA 30/11 — dòng "Viết Báo cáo PH": trong số em còn thiếu, số em đã có NHÁP (nháp / đủ phần GV / đủ cả lớp là ba trạng thái). Vắng = không em nào nháp. */
  nhap?: number;
  /** N234 PR-C: dòng theo dõi Báo cáo PH của lớp có hạn sửa riêng (đợt QL thêm) — tách khỏi dòng hạn chung. */
  hanRieng?: true;
  /** OV-5a: Nhập điểm mở panel một lớp · một lượt (`mt:2`, `thuong:progress`) · kỹ năng đầu tiên của dòng. */
  luot?: string;
  kn?: string;
  /** OV-15b: mọi kỹ năng của việc Nhập điểm (`kn` là kỹ năng đầu) — panel việc chỉ hiện các cột này. */
  kns?: string[];
  /** Nhập điểm: kỹ năng có ô quá hạn (≤ `kns`) — `viecQuaHan` đếm theo đây, không theo cả dòng (nợ #528). */
  knsQuaHan?: string[];
  /** OV-5a: số bài của dòng Nhập điểm (một kỹ năng của một em) — dòng phạm vi "m bài cần chấm". */
  soBai?: number;
  /** GD-1: việc chung Chấm Speaking — số bài quá hạn của nhóm (đầu tab). */
  baiQuaHan?: number;
  /** OV-11c (CV-1): id các em của việc cả lớp (`studentId` null) — dòng phạm vi đếm em KHÁC NHAU, không cộng dồn `count`. */
  emIds?: number[];
  /** Tên các HV của `emIds` — ô tìm ở Công việc (`khopTimViec`); tên dòng là tên lớp. */
  tenHv?: string[];
  /** N578: Báo cáo PH — HV đã viết đủ / tổng. */
  hvBc?: { du: number; tong: number };
  /** N475: chữ tìm thêm cho ô tìm ở Công việc (`khopTimViec`), không hiện trên dòng — lớp HV đang học, "MT0". */
  chuTim?: string[];
  /** N475: việc Chấm Speaking — lớp của bài + lớp HV đang học, cho ô tìm và ô "Mọi lớp" (`viecCuaLop`). */
  lopTim?: { id: number; ma: string }[];
  /** CV-5 (N107): việc Xét kỳ vọng — lớp BE/ELE nguồn (panel tại chỗ `GET /classes/:nguồn/ky-vong`). */
  lopNguon?: number[];
  /** [XM7] #2070 (SUA-GOP-2511): Bổ sung hồ sơ — lớp · tên · thiếu gì của TỪNG em (chỉ để hiển thị; KHÔNG phải việc con — `con` là việc thật). */
  emBoSung?: { id: number; ten: string; lop: string | null; thieu: string }[];
  /** OV-13c (Q4): thứ Hai tuần thi của lượt (Case SOS FT · Nhập điểm) · mức SOS 1/2/3 của Case — khoá dòng gộp (`gopViec.ts`). */
  /** Đợt 50b: tên riêng của bài. */ tenBai?: string;
  tuanThi?: string | null; sos?: number | null; /** Đợt 74: mấy chữ nội dung, khi một HV có nhiều việc Trao đổi với PH cùng nguồn. */ phanBiet?: string;
  /** Tình hình học tập: TVV hỏi · GVCN đã trả lời (việc báo PH của TVV). */ nguoiHoi?: string; nguoiTraLoi?: string;
  /** OV-13c: Nhập điểm — tuần thi (lưới Lịch Test `LuoiNhung`) + loại bài. */
  periodId?: number | null; kind?: string | null;
  /** OV-13c: Xác nhận PA — loại PA, nội dung máy gán, người dạy đã có (người chung không đè). */
  pa?: { kind: string; moTa: string | null; nguoiId: number | null; nguoi: string | null; soBuoi: number | null };
  /** SV-YT-TVV: id việc Trao đổi với PH (`viec_bao_ph`) — form ghi kết quả gửi đúng việc. */
  viecId?: number;
  /** N280 ② (chủ SP 19/12): loại việc Trao đổi với PH (`loaiBaoPh`) — dòng nhóm nhiều HV ở web chỉ gộp cùng loại. */
  loaiBaoPh?: LoaiBaoPh;
  /** N524 ②: Trao đổi với PH của lần không nâng bậc — dòng dưới ghi "Không nâng bậc VP" (Đợt 80a câu 14). */ chiNhac?: true;
  /** TL-1 (N61): việc Trao đổi với PH có yêu cầu trả lại đang mở — "Chờ GV sửa", hạn tạm dừng (urgency luôn normal). Chỉ có khi đúng. */
  choGvSua?: true;
  /** TL-2 (mockup v22 T4a): việc "Vi phạm bị trả lại" — tên người trả (thẻ "{tên} trả"). */
  nguoiTra?: string | null;
  /** N64: id người trả (cờ làm thay — người trả không tự làm việc trả lại của mình). */
  nguoiTraId?: number | null;
  /** V5 SV-SO1: việc của người khác mà người xem làm thay được (`lamThayDuoc`) — chỉ có khi xem người khác ("Của GV", "Tất cả"). */
  lamThay?: boolean;
  /** Người phụ trách giữ vai Head / GĐCN / Quản trị — không phải "GV" (Tổng quan "GV quá hạn", Công việc "Của GV"). Chỉ có khi đúng. */
  ownerQl?: true;
  /** PR-15 K1-02: mã vai còn hiệu lực của người phụ trách — chỉ khi nơi gọi xin (`kemVai`, Tổng quan "Người quá hạn" ghi nhãn vai). */
  ownerVai?: string[];
  /** BO-QUA-XEP-MT: việc QL bỏ qua được ngay trên dòng (`moc:` — Xếp lịch MT / Nhập dự kiến thi). */
  boQuaDuoc?: boolean;
  /** Đợt 71a: việc Nhập dự kiến thi — lịch đang lưu lúc đọc danh sách, khung Chốt ngày thi gửi lại để không đè người khác. */ lichNay?: LichDangCo;
  /** PHOI-HOP-V2 (mockup #1368): dòng Phối hợp SOS (lớp × việc) — loại việc + khoá (việc "Khác" theo tên) để panel lọc đúng việc; `emIds` + `emTen` (tên ≤ 3 em đầu, chip ở ô việc). */
  phoiHop?: { kind: string; khoa: string };
  emTen?: string[];
  /** GV-1 (N58): việc người khác giao cho người xem — tên người giao (dòng "{tên} giao"). Không có = việc theo luật. */
  giaoBoi?: string | null;
  /** Sửa N287 (Đợt 3): việc dữ liệu MT giao cho người không xem được HV — panel của việc (Lịch MT), không panel Sửa thông tin HV. */
  ngoaiHv?: true;
  /** N287: việc chính SOS giao cho người xem (không có tên người giao) — lớp của việc không phải "Lớp cũ" của họ. */
  giaoToi?: true;
  /** N226 L-VT3: việc tay tự giao cho mình — chỉ người đó thấy (người khác xem việc của họ bỏ dòng). */
  tuGiao?: boolean;
  /** N154 PR2: người xem đổi được người phụ trách việc tính lúc đọc (`worklist/ghiDe.ts`) — web vẽ tên bấm được, mở hộp Đổi người. */
  doiNguoi?: { loai: string; khoa: string };
  /** N225: việc chấm — nhóm bài (môn × tuần thi) người xem đổi được người chấm GV lúc thi ↔ GV đang dạy (`worklist/doiNguoiCham.ts`). Không có = tên là chữ trơn. */
  doiCham?: DoiChamMon[];
  /** LPB-1 (N73 ⑤): việc có khung (Phụ trách · Hạn · Theo dõi · Việc con) — `/giao-viec/{loai}/{id}`; Bàn giao môn chưa có dòng → id null (`POST /giao-viec/ban_giao_mon/mo`). */
  khungViec?: { loai: LoaiKhung; id: number | null };
  /** N623: câu Mô tả tự điền của việc không có dòng riêng (`ganMoTaMay`); người đã gõ Mô tả thì chữ người gõ thắng. */
  moTaMay?: string;
  /** VAI-1 XM-2 (mockup v29 V4): việc TVV về Lead TVV / Head vì em chưa có TVV / TVV đã nghỉ — web ghi "· chưa có TVV" / "· TVV đã nghỉ" + "Gán TVV cho em ›". */
  khongTvv?: 'chua_co' | 'da_nghi';
  /** N219 A2: Kết quả PA kỳ cuối của Case đang giữ mà người giữ đã mất vai — Head làm thay; tên người giữ (web "· làm thay {tên}"). */
  thayCho?: string;
  /** GV-2: dòng Meeting CX / GĐCN (Xếp lịch họp · Kết quả meeting) — id hành động Meeting, panel đọc `/phoi-hop-sos/:id/meeting`. */
  phoiHopId?: number;
  /** N282: dòng Meeting của lần xử lý vi phạm — panel đọc `/y-thuc/xu-ly/:id/meeting`. */
  xuLyId?: number;
  /** VH-1 (N59): việc Vận hành — nhóm tự đặt (null = Không phân loại) để web chia "Việc được giao" theo nhóm. */
  nhomViec?: { id: number; ten: string; thuTu: number } | null;
  /** VH-1b (N62): việc tay có hạng mục chính thống (`HANG_MUC_CV`) — web xếp vào đúng mục / tab đó thay vì "Việc được giao". */
  /** B3-12: việc Vận hành — tiến độ hiện tại (`TASK_PROGRESS`), cho nút "Hoàn thành" trên dòng + Hoàn tác về đúng tiến độ trước. */
  tienDo?: string;
  /** KHAN (N84): việc đang Khẩn cấp (`ganKhan`, một câu) · việc con của việc tay đang khẩn (chữ nhỏ "việc chính khẩn", không vào lọc Khẩn cấp) · id việc cha (Vận hành). */
  khan?: boolean; chaKhan?: boolean; chaId?: number;
  /** YT-3 (N91): việc con Phối hợp SOS của người giữ việc chính — id lượt; `dong` lồng vào `sos_cha:{lượt}` (không gộp lớp × việc). */ chaSos?: number;
  /** N434: việc chính SOS chưa mở tuyến, người xem giữ việc chọn bước. */ chonBuoc?: true;
  /** YT-3: việc chính SOS — tổng / đã xong việc con của lượt (mọi bộ phận). */ conTong?: number; conXong?: number;
  /** B2-06: việc Vận hành có HV liên quan — tên các em (dòng phụ). */
  hocVienLienQuan?: string;
  hangMuc?: string | null;
  /** LPB-0 (N73 ①): việc Trao đổi với PH · Chuyển lớp — lớp NGUỒN của lệnh; web gom một dòng "Chuyển lớp · {lớp cũ} · n em". */
  /** CV-M1 (N109 ③ ⑦, N110, N112): tên NGẮN trên dòng danh sách, không vai — chỉ khi mục có nhiều loại việc hoặc Case tạo tay (tên Case). Vắng = tên mục đủ. */
  ten?: string;
  /** Đợt 39a-3 (N167): tên người dùng đặt lại — `tenViecDu` ghi đúng tên đó. */
  tenRieng?: string;
  /** Đợt 39a-3: việc Nhận thông tin · Chuyển lớp — mã các lớp cũ của HV. */
  lopCu?: string[];
  /** CV-M1 (N109 ①): ô kỹ năng (`kyHieuKyNang`; việc Nhập điểm tách W1, W2: `kyHieuCham`). */
  kyNang?: string[];
  /** CV-M1 (N109 ②): bậc xử lý vi phạm (Report 2 · WL 1…) — nhãn cạnh tên HV. */
  bac?: string;
  nhomChuyenLop?: { lopId: number; ma: string; /** LPB-2b: mã tuần vào lớp mới ("W3 SEP") — dòng "Chuyển lớp · vào …". */ vao?: string | null; /** Dòng em: "Lên MB ELE 02" · "Lên FT · MB FT 112". */ chiTiet?: string | null; /** Đợt 16: khoá gộp (`khoaGopCua`). */ tuan?: string | null; huy?: boolean } | null;
};

/**
 * CHÍN LOẠI VIỆC, BA LOẠI ĐẦU LÀ HỌC THUẬT (mục 3.2).
 *
 * Ba nhóm học thuật chính — nhập điểm, thiếu phương án, cập nhật kết quả — là phần lớn việc
 * hằng ngày của giáo viên. Quản lý có thêm "Chờ tôi xử lý". Những nhóm còn lại ít gặp hơn
 * nhưng KHÔNG được bỏ: giấu một nghĩa vụ đi chỉ vì nó không thuộc ba nhóm chính là cách chắc
 * chắn nhất để nó không bao giờ được làm.
 */
export type WorkGroupKey =
  /* OV-12c: `cause` = "Xác nhận Case" Progress lớp thường; `ghi_nhan_xet` = "Mô tả Case": Case MT chưa có mô tả (MO-TA-CASE, N8 — khoá giữ tên cũ). */
  | 'cause' | 'ghi_nhan_xet' | 'xac_nhan_pa' | 'phoi_hop' | 'mini_test' | 'score' | 'no_plan' | 'ghi_ket_qua_pa'
  | 'no_owner' | 'missing_data' | 'mgmt'
  /* PR-VAI-a: Phối hợp SOS là việc thật (K5-10); khai bậc Ý thức HS cũ (K1-15); kỳ vọng đầu ra (K5-11). */
  | 'phoi_hop_sos' | 'khai_bac' | 'ky_vong_dau_ra'
  /* PHOI-HOP-V2: TVV báo gia đình / sắp họp / ghi kết quả sau khi GVCN xác nhận Meeting CX/GĐCN (bảng `viec_bao_ph`, như Trao đổi với PH về ý thức). */
  | 'phoi_hop_tvv'
  /* PR-TK (TK-K): GVCN cập nhật kết quả thi thật (L R W S) của em FT đã qua mốc thi. */
  | 'thi_that'
  /* OV-8a: Quản lý chọn bước tiếp sau khi lộ trình FT có kết quả thi thật (Kết thúc · Học tiếp lộ trình mới · Học lại). */
  | 'buoc_tiep'
  /* PR-YT4 (K5 §3 dòng 6–8): việc Ý thức THẬT có hạn — thay nhắc mềm W01–W06. */
  | 'yt_xu_ly' | 'yt_thuc_hien'   /* LG-11 (lời 47): bỏ `yt_xem` — vi phạm người khác ghi chỉ là tin Cập nhật */
  /* PR-CT (Q30-2): bàn giao khi có quyết định chuyển lớp — một việc mỗi lớp (GVCN), mỗi (lớp, môn) (GVBM). */
  | 'ban_giao'
  /* PR-MT0 (T5b) → PR-LCb: "Chốt lộ trình" — Quản lý xác nhận hướng + lớp chuyển đến cho mọi em lớp thường (khoá giữ tên cũ `chot_len_ft`). */
  | 'chot_len_ft'
  /* OV-13k: GV phụ trách Speaking xem nhận xét của người chấm chéo (ghi thêm nhận xét / sửa nhóm / Xác nhận PA). */
  | 'xem_nx_s'
  /* SV-TVV-VIEC (Q-D4 ①): TVV bổ sung 4 trường hồ sơ còn thiếu — một dòng tổng, không hạn. */
  | 'bo_sung_ho_so'
  /* SV-YT-TVV (luật 1–2): TVV của em (không có → QL chi nhánh) báo PH sau mỗi lần lưu xử lý vi phạm — hạn ngày lưu + 4. */
  | 'bao_ph_yt'
  /* TINH-HINH (chủ SP 12/11): TVV hỏi tình hình học tập — GVCN lớp em ghi kết quả, hạn 3 ngày. */
  | 'yt_hoi_tinh_hinh'
  /* TL-1 (N61, chủ SP 20/11): TVV trả lại vi phạm / lần xử lý — người ghi (hết vai → GVCN → Head) / GVCN sửa, giữ nguyên + trả lời, xoá (hoặc Thu hồi); hạn 3 ngày. */
  | 'yt_tra_lai'
  /* LG-3 (chủ SP 13–14/11): GV viết Báo cáo PH — mỗi lớp × đợt một việc, hạn theo đợt (tab Vận hành, mục "Báo cáo PH"). */
  | 'bao_cao_ph'
  /* N234 PR-C (chủ SP 16/12): Admin THEO DÕI Báo cáo PH — một dòng mỗi (chi nhánh, đợt, hạn), không tick, không quá hạn (`theoDoiBcPh.ts`). */
  | 'bc_ph_dot'
  /* GV-1 (N58, B2): Meeting CX / GĐCN — Xếp lịch họp (BPXL; không có → TVV của em) · Kết quả meeting (CX; không có → Head). Bảng `meeting_phan`. */
  | 'meeting_xep_lich' | 'meeting_ket_qua'
  /* LPB-0 (N73 ⑥): BPXL "Nhận thông tin · Chuyển lớp / Đổi GV" — một việc mỗi lớp đích còn mở / mỗi lần lưu × lớp; một nút Xác nhận. Bảng `viec_nhan_tin`. */
  | 'nhan_tin'
  /* N140 PR-A2: người nhận chọn Tiếp tục / Dừng hẳn Case bàn giao sau kỳ cuối của GV cũ (`viec_han_lan` `cho_nhan`). */
  | 'nhan_case';

/* Kết quả PA: hạn đã sang kỳ kế (`hanKqPaHieuLuc`) — PA bổ trợ miễn phí hạn cố định cũng không ẩn (việc biến thì không ai ghi Kết quả cuối). */
/* N203 (chủ SP 10/12, THAY phần "không ẩn" của N90 + PR-B): mọi việc quá hạn > 30 ngày rời Công việc — việc có dòng / Case thì hàm đêm ĐÓNG
   (`worklist/dongQuaHan30.ts`), việc tính khi đọc thì ẩn ở đây. Không ẩn: `KHONG_AN_30` (shared — Kết quả PA, Chọn bước tiếp, KQ thi thật: N237 ②; Trao đổi với PH: N295 ③). */

/**
 * Mỗi nhóm có MỘT DÒNG nói rõ nhóm đó nghĩa là gì.
 *
 * Nhãn cộc lốc kiểu "Ghi kết quả" bắt người đọc tự đoán chuyện gì đã xảy ra và mình phải
 * làm gì. Một dòng giải thích ở đầu nhóm rẻ hơn nhiều so với việc mỗi người tự hiểu một kiểu.
 */
/**
 * PTA 30/11 (kiểm kê 2 L9 / Q6): việc "Xác nhận cấp bậc vi phạm HV cũ" giữ tới khi khai (không hạn, không tự mất sau 14 ngày im lặng). Em hồ sơ tạo TỪ mốc phát hành
 * giữ việc mãi tới khi khai; em trước mốc giữ cửa sổ 14 ngày cũ (`HAN_HANG.khai_bac`) — không dội việc cho em cũ đã quá cửa sổ khi lên bản.
 * ponytail: mốc cố định — muốn hiện lại cả em cũ chưa khai thì lùi mốc (một hằng).
 */
export const MOC_KHAI_BAC = '2026-11-17';
export const tuNgayKhaiBac = (today: string): string => { const cu = addDays(today, -(HAN_HANG.khai_bac - 1)); return cu < MOC_KHAI_BAC ? cu : MOC_KHAI_BAC; };
/**
 * N401 ③: HV mới tinh không sinh việc trên — chỉ HV có lớp, lộ trình hoặc vi phạm bắt đầu TRƯỚC tuần được thêm vào web (giờ VN). Lớp / lộ trình tạo sau khi thêm
 * (đổi lớp, lộ trình mới) không tính: phần đó web đã ghi. Dùng chung cho dòng mở và việc đã khai (`viecDaXong`); hộp thêm HV xét cùng mốc (`xemTruocNhap`).
 */
export const HV_TUNG_HOC_SQL = (s: string): string => {
  const tuan = `date(${s}.created_at, '+7 hours', 'weekday 0', '-6 days')`;
  return `(EXISTS (SELECT 1 FROM enrollments th WHERE th.student_id = ${s}.id AND th.started_at < ${tuan})
    OR EXISTS (SELECT 1 FROM learning_cycles th WHERE th.student_id = ${s}.id AND th.started_at < ${tuan})
    OR EXISTS (SELECT 1 FROM violations th WHERE th.student_id = ${s}.id AND th.occurred_on < ${tuan}))`;
};
export const GROUP_META: Record<WorkGroupKey, { label: string; hint: string }> = {
  /*
   * XÁC ĐỊNH NGUYÊN NHÂN (rulebook v3, S04) — Case tự tạo từ Mock Test FT và từ Giữa khoá lớp thường (PR-LT2a).
   *
   * Mock FT nay TỰ TẠO Case cho kỹ năng trượt kèm phương án điền sẵn, nên không còn tín hiệu nào để "xác minh". Việc còn lại của GVBM đúng kỹ năng có
   * hạn hết Chủ nhật tuần mở tuyến, tối thiểu 4 ngày (N480 ①): xác định nguyên nhân, hoặc đóng `Không cần theo dõi`. PA theo quy chế đã tự chạy từ lúc tạo (PR-N1, S4-1) — không còn vế
   * "xác nhận PA gợi ý". Không có dòng này thì hạn vô hình.
   */
  cause: {
    label: 'Xác nhận Case',
    /* HD3-1 (15 mục 8.2): số ngày / thứ lấy từ Hạn mặc định (`chenHan`) — Quản trị đổi hạn thì câu tự đúng. */
    get hint() {
      return chenHan('Progress Test đã tự tạo Case cho môn này. Chọn nhóm nguyên nhân, ghi mô tả ngắn, xem PA Bổ trợ rồi Xác nhận Case — '
        + 'hoặc Không cần theo dõi (gửi Head duyệt). Hạn hết Chủ nhật của tuần mở tuyến, tối thiểu 4 ngày.');
    },
  },
  /* MO-TA-CASE (N8, chủ SP 27/10): nhận xét bài không bắt buộc — Case MT chưa có mô tả thì GV phụ trách kỹ năng ghi Mô tả + nhóm ở Case, Case sang Xác nhận PA. */
  ghi_nhan_xet: {
    label: 'Mô tả Case',
    hint: 'Bài không có nhận xét nên Case chưa có mô tả. Ghi mô tả và nhóm nguyên nhân — lưu xong Case sang Xác nhận PA.',
  },
  /* PR-SOS (§3.1d) → OV-12c: Case MT có nguyên nhân từ nhận xét — PA theo quy chế chờ xác nhận, chưa chạy tới khi bấm Xác nhận PA. */
  xac_nhan_pa: {
    label: 'Xác nhận PA',
    hint: 'Nguyên nhân đã có từ nhận xét Mock Test — xác nhận PA theo quy chế để PA bắt đầu, hoặc Không cần theo dõi (gửi Head duyệt).',
  },
  nhan_case: {
    label: 'Nhận Case',
    hint: 'GV cũ đã xong kỳ cuối của Case khi HV chuyển sang bạn. Mở Case, chọn Tiếp tục (bạn phụ trách, hạn tính từ hôm nay) hoặc Dừng hẳn.',
  },
  /* OV-13k (chủ SP 15/10): người chấm chéo đã lưu bài Speaking có nhận xét — GV phụ trách S của lớp xem; không hạn, không đỏ. */
  xem_nx_s: {
    label: 'Xác nhận Case Speaking',
    hint: 'Người chấm chéo đã ghi nhận xét bài Speaking của HV có Case. Dùng nhận xét đó làm mô tả Case, giữ mô tả đang có hoặc viết mô tả khác — hạn = hạn SOS.',
  },
  /* BAOPH-0 (N72 ⑤): Trao đổi với PH về kết quả Test là việc TVV (nhóm Trao đổi với PH) — nhóm GVCN cũ không còn dòng. */
  phoi_hop: {
    label: 'Trao đổi với PH về kết quả Test',
    hint: 'Việc này TVV báo phụ huynh.',
  },

  /* PR-VAI-a (K5-10, Q14): Phối hợp SOS của GVCN là VIỆC THẬT. PHOI-HOP-V2: một dòng mỗi (lớp × việc); chỉ Meeting CX có hạn. */
  phoi_hop_sos: {
    label: 'Phối hợp SOS',
    hint: 'Việc phối hợp sau lượt Mock Test có SOS của lớp bạn chủ nhiệm. Xác nhận đã làm và ghi Nội dung; xong từng HV thì HV đó rời dòng.',
  },
  /* B5-04 (N237 ⑤): việc sinh khi GĐCN/CX ghi kết quả họp (lượt không có Trao đổi với PH riêng) — TVV báo PH kết quả buổi họp. */
  phoi_hop_tvv: {
    label: 'Trao đổi với PH · Meeting CX/GĐCN với HV',
    hint: 'Meeting CX/GĐCN với HV (sau Mock) đã có kết quả — báo PH kết quả meeting và ghi lại. HV chưa có TVV thì Lead TVV chi nhánh báo; không có Lead TVV thì Head gán TVV.',   // N164: GVCN không báo PH (N72 ⑤, N76b)
  },
  meeting_xep_lich: {
    label: 'Xếp lịch meeting',
    hint: 'Xếp lịch để GĐCN/CX meeting với HV (SOS) hoặc CX/GĐCN meeting với PH (vi phạm), ghi kết quả rồi bấm Hoàn thành. Chi nhánh chưa có CVXL thì TVV của HV xếp.',
  },
  meeting_ket_qua: {
    label: 'Kết quả meeting',
    hint: 'Ghi kết quả meeting rồi bấm Hoàn thành. Meeting SOS với HV: mặc định GĐCN, rồi CX. Meeting vi phạm với PH: mặc định CX toàn hệ thống, rồi CX chi nhánh, rồi GĐCN. GĐCN / Head / Quản trị đổi được sang GĐCN hoặc CX. TVV cũng ghi được. Chi nhánh chưa có GĐCN / CX thì Head ghi.',   // N164 ③
  },
  nhan_tin: {
    label: 'Nhận thông tin',
    hint: 'Học viên chuyển lớp / đổi GV — xem thông tin để xếp lịch rồi bấm Xác nhận đã nhận.',
  },
  /* PR-VAI-a (K1-15, Q15): em cũ mới vào web mà chưa khai bậc Ý thức trước khi dùng web — giữ tới khi khai (PTA 30/11, `tuNgayKhaiBac`). */
  khai_bac: {
    label: 'Xác nhận cấp bậc vi phạm HV cũ',
    get hint() { return chenHan('HV đã học ở trung tâm trước khi có web — xác nhận cấp bậc vi phạm đã có để thang tính tiếp đúng. Hạn 7 ngày, tính cả ngày có việc; quá hạn việc vẫn giữ tới khi xác nhận.'); },
  },
  /* PR-VAI-a (K5-11): em BE/ELE lên Fast Track — Quản lý đánh dấu Đạt / Không đạt kỳ vọng đầu ra. */
  /* N22 ② (P9b): tên "Kỳ vọng" (Kết quả đầu ra lớp thường là cột máy ghi ở trang Cuối khoá). Tiêu đề Case "Kỳ vọng đầu ra…" giữ (chống trùng `LIKE`). */
  ky_vong_dau_ra: {
    label: 'Xét kỳ vọng sau lên FT',   // N107
    hint: 'Lớp FOU/BE/ELE có HV lên FT có MT0 đủ 3 kỹ năng có điểm — Đạt khi Overall MT0 > 3.5 (FOU) / ≥ 4.0 (BE) / ≥ 4.5 (ELE). Một lần lưu cho cả lớp.',
  },

  /* PR-TK → SV-TVV-VIEC (21/10-TVV): TVV của em (không có → QL chi nhánh) nhập kết quả thi thật — KHÔNG hạn. */
  thi_that: {
    label: 'Cập nhật kết quả thi thật',
    hint: 'HV Fast Track đã qua kỳ thi — nhập điểm L, R, W, S HV báo về hoặc chọn Không thi. Hạn 14 ngày, tính cả ngày thi.',
  },
  /* OV-8a → SV-TVV-VIEC: TVV của em giữ; hạn = muộn hơn của (ngày thi + 7, ngày có kết quả + 7), đỏ không chặn. */
  buoc_tiep: {
    label: 'Chọn bước tiếp',
    /* L2 (PTA 13/11): web còn HAI hướng (N12). Hạn đọc từ Hạn mặc định (getter: đổi cấu hình → chữ đổi). */
    get hint() { return t('HV Fast Track đã có kết quả thi thật — chọn Tạm dừng / Kết thúc học, Học tiếp hoặc Lộ trình mới. Hạn {ngay} ngày kể từ ngày có kết quả.', { ngay: hanTai('buoc_tiep_sau_thi').ngay }); },
  },
  bo_sung_ho_so: {
    label: 'Bổ sung hồ sơ thiếu',
    hint: 'Học viên của bạn còn thiếu Ngày sinh, Email, Tuần bắt đầu LT hoặc Target (FT). Không tính thời gian.',
  },
  /* PR-LT2b (M-05, T47): Mini Test sau bổ trợ miễn phí — hạn = ngày buổi cuối + 2. */
  mini_test: {
    label: 'Ghi Mini Test',
    hint: 'HV đã học bổ trợ miễn phí xong — ghi % và ngày làm Mini Test. Đạt thì Case tự hoàn thành, chưa đạt thì Case vẫn mở.',
  },

  /* ---------------------------------------------------- ba nhóm học thuật chính (mục 3.2) */
  score: {
    label: 'Nhập điểm',
    hint: 'Học viên đã làm bài rồi mà kỹ năng này chưa có điểm. Các HV cùng lớp, cùng bài, cùng kỹ năng gom thành một dòng để nhập một lượt.',
  },
  no_plan: {
    label: 'Thiếu PA học thuật',
    hint: 'Vấn đề đã mở nhưng chưa ai ghi sẽ làm gì cho HV.',
  },
  ghi_ket_qua_pa: {
    label: 'Kết quả PA',
    /* HD3-1: kỳ chèn từ Hạn mặc định; bản gốc (2) giữ đúng chữ cũ "hai tuần" (ảnh chụp JSON TD4). */
    get hint() { const k = hanTai('ghi_kq_pa').kyTuan; return chenHan(`Kết quả PA ghi ${k === 2 ? 'hai tuần một lần' : `${k} tuần một lần`}, xong trước hết {han:ghi_kq_pa.thu} sau kỳ (kỳ tính từ ngày bắt đầu PA). Kỳ chạm mốc PA là Kết quả cuối: kết luận PA.`); },
  },

  /* --------------------------------------------- những nghĩa vụ khác, vẫn phải thấy được */
  no_owner: {
    label: 'Chưa có người phụ trách',
    hint: 'Lớp chưa có GV dạy môn của Case (hoặc chưa có GVCN). Phân công xong thì Case tự về người đó.',
  },
  /* PR-LCb: khoá `chot_len_ft` = "Chốt lộ trình" (giữ tên để không chạm drilldown, nhắc việc, phép kiểm cũ). */
  chot_len_ft: {
    label: 'Chốt lộ trình',
    get hint() { return chenHan('Head chốt hướng và lớp chuyển đến cho mọi HV, hạn {han:chot_lo_trinh} tuần Final Test. Quá hạn vẫn làm được.'); },
  },
  missing_data: {
    label: 'Thiếu dữ liệu đánh giá',
    hint: 'Thiếu những thông tin mà không có thì không đánh giá hay lên kế hoạch được: bài chưa xếp vào tuần nào, lịch MT hoặc ngày thi chưa có. Target còn thiếu: việc "Bổ sung hồ sơ" của TVV.',
  },
  /* ---------------------------------------------------- Ý thức (PR-YT4, V4-2…V4-5, K3-37) — người nhận = GVCN lớp đang học */
  yt_xu_ly: {
    label: 'Xử lý vi phạm',
    /* N246: nhóm gồm cả vi phạm chờ GVCN quyết (Chỉ ghi nhận / Xử lý) — câu nói cả hai đường, luật 3 thì phải xử lý. */
    get hint() { return chenHan('Vi phạm mới: GVCN Chỉ ghi nhận hoặc Xử lý trong {han:xu_ly_vi_pham} (tính cả ngày ghi). HV có 3 vi phạm trong tuần này + tuần trước — phải Xác nhận xử lý. Quá hạn thì Head được báo.'); },
  },
  /* PTA 30/11 (kiểm kê 2 L5, N72 ⑤): MỘT loại việc "TVV báo PH" cho mọi nguồn — tên loại không gắn "vi phạm"; nguồn ở tên từng việc ("Trao đổi với PH · {nguồn} · {HV}"). */
  bao_ph_yt: {
    label: 'Trao đổi với PH',
    get hint() { return chenHan('Báo phụ huynh theo nguồn của việc (xử lý vi phạm, tình hình học tập, Trao đổi gia đình sau SOS, kết quả Progress / Final, chuyển lớp) rồi ghi kết quả. Hạn {hang:cn_4}; vi phạm {han:bao_ph_vi_pham}, tính cả ngày việc sinh; chuyển lớp: {hang:chu_nhat}.'); },
  },
  yt_tra_lai: {
    label: 'Sửa vi phạm',   // N112
    get hint() { return chenHan('TVV hoặc GVCN trả lại vi phạm bạn ghi (TVV trả lại cả lần xử lý của lớp bạn chủ nhiệm): sửa rồi gửi lại, giữ nguyên + trả lời, hoặc xoá. Hạn {han:tra_lai_vi_pham}, tính cả ngày trả.'); },
  },
  yt_hoi_tinh_hinh: {
    label: 'Tình hình học tập',
    hint: 'TVV hỏi tình hình học tập của HV — hỏi GV bộ môn rồi ghi kết quả cho TVV. Hạn 3 ngày, tính cả ngày hỏi.',
  },
  yt_thuc_hien: {
    label: 'Thực hiện xử lý',   // N112
    get hint() { return chenHan('Head đã duyệt đề xuất — ghi ngày đã thực hiện trong {han:xu_ly_vi_pham} kể từ ngày duyệt.'); },
  },
  ban_giao: {
    label: 'Bàn giao',
    /* L1 (PTA 13/11): GVBM = GVCN, một hạn. S3 XM-1: hạn L33 (hanBanGiao = hanChuNhat). */
    hint: 'Lớp có quyết định chuyển lớp: GVBM ghi một câu mỗi HV cho môn mình, GVCN gom lại, viết nhận xét chung rồi xác nhận bàn giao. Hạn: Chủ nhật trước tuần HV vào lớp, tối thiểu 3 ngày, GVBM và GVCN cùng hạn. Quá hạn Head thấy ở Tổng quan — HV vẫn chuyển đúng tuần.',
  },
  bao_cao_ph: {
    label: 'Viết Báo cáo PH',
    hint: 'Đợt báo cáo phụ huynh đang mở — viết phần của bạn cho mọi HV của lớp. Xong khi mọi HV đủ phần của bạn (nháp chưa tính). Quá hạn vẫn giữ tới khi xong.',
  },
  mgmt: {
    label: 'Việc được giao',
    hint: 'Công việc quản lý hoặc việc con được giao cho bạn ở bảng Tiến độ công việc.',
  },
  bc_ph_dot: {
    label: 'Theo dõi Báo cáo PH',
    hint: 'Một dòng mỗi đợt báo cáo phụ huynh của chi nhánh: các lớp còn thiếu và phần thiếu của ai. Chỉ để theo dõi — tự xong khi mọi lớp đủ, không tính quá hạn.',
  },
};
/** HD3-6 (phép HD-DU): mọi loại dòng việc máy chủ dựng — mỗi loại phải có thẻ Hướng dẫn (`viecWeb`). */
export const NHOM_VIEC_MAY = Object.keys(GROUP_META) as WorkGroupKey[];


/**
 * Hạn xử lý một vấn đề suy thẳng từ mức độ ưu tiên: 7 · 5 · 3 ngày (owner chốt 10/09/2026).
 * Dùng chung một bảng với hạn Quản lý trả lời đề xuất — hai con số nói cùng một chuyện.
 */

function sosTone(level: number | null): 'ok' | 'info' | 'warn' | 'danger' {
  if (level === null) return 'info';
  return level === 0 ? 'ok' : level === 1 ? 'info' : level === 2 ? 'warn' : 'danger';
}

/**
 * Nhãn MỨC ĐỘ của em, lấy từ case: SOS 1/2/3 nếu vấn đề sinh ra từ một bài đánh giá,
 * còn giáo viên tự báo thì chưa có bài nên chỉ có mức độ gấp.
 */
export function levelOf(c: { sos_level: number | null; urgency: string | null }): WorkItem['level'] {
  if (c.sos_level !== null) return { tone: sosTone(c.sos_level), text: SOS_LABEL[c.sos_level as 0 | 1 | 2 | 3] };
  if (c.urgency && c.urgency !== 'normal') {
    return {
      tone: URGENCY_TONE[c.urgency] === 'danger' ? 'danger' : 'neutral',   // UX-G G2: "Bình thường" không tô vàng
      text: URGENCY_LABEL[c.urgency as keyof typeof URGENCY_LABEL],
    };
  }
  return null;
}

function urgencyOf(date: string | null, today: string): WorkUrgency {
  if (!date) return 'normal';
  if (date < today) return 'overdue';
  if (date === today) return 'today';
  return 'normal';
}

/** Đuôi tiêu đề: " Reading" hay "" khi Case không có kỹ năng. `ct` = chương trình lớp (FOU "Grammar + Vocabulary"). */
const duoiKyNang = (topic: string | null | undefined, ct: string | null) => (topic ? ` ${caseTopicLabel(topic, ct)}` : '');
/** UI-CONG-VIEC (audit 03/11, U01 #15): tên việc "{thao tác} · {kỹ năng}" — kỹ năng tách bằng "·" như mọi trường khác của dòng. */
export const sauCham = (topic: string | null | undefined, ct: string | null) => (topic ? ` · ${caseTopicLabel(topic, ct)}` : '');

/**
 * Nhãn đợt (mockup 17 #13): bài không phải Mock thì gọi đúng tên ("Giữa khoá", "Cuối khoá"), Mock thì "MT{n}" —
 * lớp thường không còn hiện "MT1".
 */
function nhanDot(c: { attempt_kind?: string | null; attempt_no?: number | null; lop_bai?: number | null }): string {
  return tenBaiLop(c.lop_bai, c.attempt_kind, c.attempt_no) ?? nhanDotNgan(c.attempt_kind, c.attempt_no) ?? 'Case';
}

/** N332: lượt Test của Case trong khoá gộp (loại + số lượt: Progress 1 khác MT1). */
const luotGop = (c: { attempt_kind?: string | null; attempt_no?: number | null }): string | null => (c.attempt_kind ? `${c.attempt_kind}${c.attempt_no ?? ''}` : null);

const NOI_CASE = `LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
         LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
         LEFT JOIN classes ac ON ac.id = a.class_id
         LEFT JOIN classes cc ON cc.id = cur.class_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id`;
/** Rà soát 03/12 (N83): `lop_quyen` = lớp đang học trước (như `loadCase` / panel Case) — dùng cho QUYỀN; `eff_class_id` (lớp của lượt trước) để hiển thị. */
const COT_CASE = `COALESCE(sc.student_id, a.student_id) AS eff_student_id,
              COALESCE(a.class_id, cur.class_id) AS eff_class_id, cur.class_id AS lop_dang_hoc,
              COALESCE(cur.class_id, a.class_id) AS lop_quyen,
              EXISTS (SELECT 1 FROM viec_han_lan hl WHERE hl.loai IN ('cho_chuyen', 'cho_khep') AND hl.viec_id = sc.id) AS cho_chuyen,
              COALESCE(ac.branch_id, cc.branch_id) AS eff_branch_id,
              COALESCE(ac.code, cc.code) AS class_code,
              s.full_name, a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai, sc.han_xac_nhan AS due, ${tuanKnSql('a.id', 'sc.topic', 'rp.week_start')} AS tuan_thi`;
/** TL-VIEC: Case chưa có người — cùng WHERE với `caseChuaCoNguoi` (L1: chủ đã nghỉ cũng là chưa có người). Hàm: đọc `KHONG_CHU_SQL` lúc chạy (vòng nạp module). */
const chuaCoNguoi = () => `(${KHONG_CHU_SQL} AND sc.tam = 0 AND ${HV_DANG_HOC_SQL('s')})`;
/* OV-9: Case nhẹ (KCK) không bắt Thêm PA, không hạn · OV-13a: Case tạm chờ chốt · K3-41: em Tạm dừng dừng hạn. */
const LA_NO_PLAN = `(COALESCE(sc.sos_level, 1) > 0 AND sc.kck = 0 AND sc.tam = 0 AND sc.disposition IS NULL AND COALESCE(s.status, 'active') = 'active')`;
const LA_CAUSE = `(${HV_DANG_HOC_SQL('s')} AND ${LA_CASE_SOS('sc')} AND ${CASE_THAT('sc')}
              AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary'))`;

/**
 * TL-VIEC: MỌI Case mở, MỘT câu mỗi request — trước năm câu `sos_cases` ở năm khối. Cờ tính bằng ĐÚNG luật SQL cũ của từng khối (không dịch sang JS):
 * `la_no_plan` (Thêm PA) · `la_cause` (Xác nhận / Mô tả Case) · `chua_co_nguoi` (`caseChuaCoNguoi`, kèm `cn_du` + hai cột thiếu người). `current_class_id` + `attempt_class_id` cho `ctxSuaCaseNhieu`.
 * Một dòng mỗi (Case, ghi danh `active`) như các câu cũ — `la_no_plan` tự gom theo Case (cũ `GROUP BY sc.id`).
 */
/*
 * RA-DOC-0611b: `lop` (≠ null) = người xem CHỈ có quyền theo lớp (`locCaseMo`) — trước đọc MỌI Case mở cả hệ thống (SCAN `sos_cases`) rồi các khối
 * dưới bỏ gần hết. Dòng của người đó chỉ lọt qua `can(SOS_EDIT, { classId: lớp lượt ?? lớp đang học, studentId })` / `laGvcnLopDangHoc` — tức lớp của lượt
 * hoặc một lớp em từng ghi danh có phân công của họ — nên lọc trước TẬP CHA đó trong SQL (như DOC-IT-3 `caseTrongPhamVi`); mọi kiểm quyền dưới giữ nguyên.
 */
/*
 * GIAM-DOC-0711a: `cn` (≠ null) = người xem có quyền THEO CHI NHÁNH (QL / Quản trị một chi nhánh, "QL chi nhánh" của Phân tích GV / hồ sơ GV — DEM-QUA-HAN)
 * hoặc Công việc lọc một chi nhánh — trước cũng đọc MỌI Case mở cả hệ thống. Dòng chỉ lọt khi: `can(...)` có ngữ cảnh lớp lượt → chi nhánh lớp lượt ∈ `cn`;
 * không có lớp lượt → lớp đang học (∈ `cn`) hoặc chi nhánh em (`students.branch_id` ∈ `cn` / chưa có); `laGvcnLopDangHoc` → em đang học một lớp ở `lopGv`;
 * lọc Công việc theo chi nhánh: `eff_branch_id` / `cn_du` = cùng các cột đó. Điều kiện KHÔNG phụ thuộc dòng ghi danh `cur` (em hai ghi danh giữ đủ hai dòng
 * như cũ). Case ngoài chi nhánh không còn đọc câu con của cột + các bước sau (trạng thái chờ, phạm vi em, quyền chủ Case).
 */
type LocCaseMo = { lop: readonly number[]; /** Đợt 71f: người xem — thêm Case người đó đang giữ. */ giu?: number } | { cn: readonly number[]; lopGv: readonly number[] } | null;
/* Danh sách ngắn (vài chi nhánh / lớp GVCN) → `IN (?,…)`: `json_each` hiện thành SCAN trong kế hoạch (S5-b, TV). */
const dsCho = (n: number) => Array(n).fill('?').join(',');
/**
 * TD-VIEC: `toi` (≠ null) = QL / Quản trị "Của tôi" (`xemNguoiKhac && !tatCa`) — cuối `myWork` chỉ giữ việc chưa ai giữ hoặc của người xem, nên chỉ cần Case
 * chưa có người, Case người xem phụ trách, và Case còn có thể thành "Thêm PA" (QL làm thay khi chủ Case không đủ quyền — `nguoiLamThemPa`); trước đọc mọi
 * Case mở trong phạm vi (Quản trị: cả hệ thống).
 */
function napCaseMo(loc: LocCaseMo = null, toi: number | null = null, chiViec = false): any[] {
  if (coKhoa('case-mo')) { loc = null; toi = null; chiViec = false; }   // đã đọc đủ trong request → tập cha nào cũng là tập con của nó, khỏi đọc lại
  const lop = loc && 'lop' in loc ? loc.lop : null;
  const cn = loc && 'cn' in loc ? loc.cn : null;
  const lopGv = loc && 'lopGv' in loc ? loc.lopGv : [];
  const giu = loc && 'lop' in loc ? loc.giu ?? null : null;
  if ((lop && !lop.length && giu === null) || (cn && !cn.length)) return [];
  const { sql: locSql, thamSo } = sqlLocCaseMo(loc);
  const khoaToi = (toi === null ? '' : `:toi:${toi}`) + (chiViec ? ':viec' : '');
  const sqlToi = toi === null ? '' : `
        AND (${KHONG_CHU_SQL} OR sc.owner_user_id = ?
             OR (COALESCE(sc.sos_level, 1) > 0 AND sc.kck = 0 AND sc.tam = 0 AND sc.disposition IS NULL
                 AND NOT EXISTS (SELECT 1 FROM case_interventions iv0 WHERE iv0.case_id = sc.id AND iv0.status IN ('planned', 'started'))))`;   /* ⊇ `la_no_plan` + `thieuPa` */
  const kq = nho((lop ? `case-mo:${lop.join(',')}${giu === null ? '' : `:giu:${giu}`}` : cn ? `case-mo:cn:${cn.join(',')}:${lopGv.join(',')}` : 'case-mo') + khoaToi, () => lopHienTai(db().prepare(
    `SELECT sc.*, ${COT_CASE}, a.class_id AS attempt_class_id,
            COALESCE(ac.branch_id, cc.branch_id, s.branch_id) AS cn_du,
            (SELECT COUNT(*) FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status != 'cancelled') AS iv_count, ${HET_PA_SQL()} AS het_pa,
            NULL AS current_class_id, cur.id AS cur_eid,
            ${LA_NO_PLAN} AS la_no_plan,
            ${LA_CAUSE} AS la_cause,
            ${chuaCoNguoi()} AS chua_co_nguoi,
            CASE WHEN ${chuaCoNguoi()} THEN ${COT_THIEU_GV_MON} END AS thieu_gv_mon,
            CASE WHEN ${chuaCoNguoi()} THEN ${COT_THIEU_GVCN} END AS thieu_gvcn,
            ${CASE_SAU_THI_SQL('sc', 's.id')} AS sau_thi
       FROM sos_cases sc ${NOI_CASE} WHERE sc.status != 'done'${locSql}${sqlToi}${!chiViec ? '' : `
        AND (${chuaCoNguoi()} OR (${LA_NO_PLAN} AND NOT EXISTS (SELECT 1 FROM case_interventions iv1 WHERE iv1.case_id = sc.id AND iv1.status IN ('planned', 'started')))
             OR ${LA_CAUSE})`} ORDER BY sc.id`,
  ).all(...thamSo, ...(toi === null ? [] : [toi])) as any[]));
  /* GIAM-DOC-0711a: `lamThayCua` dùng lại dòng đã nạp ở request (bất kỳ tập cha nào — id thiếu `ctxSuaCaseNhieu` tự đọc). */
  if (!coKhoa(CASE_MO_DA_NAP)) nho(CASE_MO_DA_NAP, () => kq);
  return kq;
}
/** Điều kiện tập cha của `locCaseMo` (bí danh `NOI_CASE`: `sc`, `a`, `s`, `ac`) — `napCaseMo` và câu Xác nhận PA (TD-VIEC) dùng chung. */
function sqlLocCaseMo(loc: LocCaseMo): { sql: string; thamSo: number[] } {
  if (!loc) return { sql: '', thamSo: [] };
  if ('lop' in loc) {
    const ph = dsCho(loc.lop.length);
    return { thamSo: [...loc.lop, ...loc.lop, ...(loc.giu == null ? [] : [loc.giu])], sql: `
        AND sc.id IN (SELECT x.id FROM enrollments e JOIN sos_cases x ON x.student_id = e.student_id WHERE e.class_id IN (${ph})
                      UNION SELECT x.id FROM assessment_attempts a2 JOIN sos_cases x ON x.attempt_id = a2.id WHERE a2.class_id IN (${ph})
                      UNION SELECT x.id FROM sos_cases x WHERE x.student_id IS NULL${loc.giu == null ? '' : `
                      UNION SELECT x.id FROM sos_cases x WHERE x.owner_user_id = ?`})` };
  }
  const { cn, lopGv } = loc;
  return { thamSo: [...cn, ...cn, ...cn, ...lopGv], sql: `
        AND (ac.branch_id IN (${dsCho(cn.length)})
             OR (ac.branch_id IS NULL AND (s.id IS NULL OR s.branch_id IS NULL OR s.branch_id IN (${dsCho(cn.length)})
                 OR EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id
                             WHERE e2.student_id = s.id AND e2.status = 'active' AND c2.branch_id IN (${dsCho(cn.length)}))))${!lopGv.length ? '' : `
             OR EXISTS (SELECT 1 FROM enrollments e3 WHERE e3.student_id = s.id AND e3.status = 'active' AND e3.class_id IN (${dsCho(lopGv.length)}))`})` };
}
const CASE_MO_DA_NAP = 'case-mo:da-nap';
/*
 * TURSO-LOG-1311 (Turso Top Queries 12/11: câu này 641 lần · 2,94 M dòng / ngày): `current_class_id` = lớp của ghi danh `active` mới nhất của em — trước một câu con
 * MỖI dòng đọc lại `enrollments`; nay lấy từ chính các dòng `cur` (LEFT JOIN mọi ghi danh `active` của em, WHERE không phụ thuộc `cur` → đủ mọi ghi danh của Case).
 * Giữ vị trí cột (`NULL AS current_class_id` trong câu), bỏ cột phụ `cur_eid`.
 */
function lopHienTai(ds: any[]): any[] {
  const moiNhat = new Map<number, { eid: number; lop: number }>();
  for (const x of ds) if (x.cur_eid != null && (moiNhat.get(x.id)?.eid ?? -1) < x.cur_eid) moiNhat.set(x.id, { eid: x.cur_eid, lop: x.lop_dang_hoc });
  /* N46: Case của lộ trình đã có KQ thi thật — không sinh việc nào (Thêm PA · Mô tả / Xác nhận Case · Chưa có người), như em Tạm dừng; cột tính một lần. */
  /* L1: Case chủ đã nghỉ (`chua_co_nguoi`) → `owner_user_id` null cho mọi khối dưới — như Case chưa ai nhận (chỉ dòng "chưa có người", không việc của người nghỉ). */
  return ds.map(({ cur_eid: _, sau_thi: st, ...r }) => ({ ...r, current_class_id: moiNhat.get(r.id)?.lop ?? null, ...(r.chua_co_nguoi ? { owner_user_id: null } : {}),
    ...(st ? { la_no_plan: 0, la_cause: 0, chua_co_nguoi: 0 } : {}) }));
}

/**
 * RA-DOC-0611b: lớp có phân công (mọi ngày — tập cha của `activeAt`) khi các dòng Case mở của người xem CHỈ có thể đến qua quyền theo lớp: không grant nào
 * có `case.approve` / `class.assign` (Thêm PA của QL, việc Case chưa có người), và `sos.edit` chỉ qua vai Giáo viên (`teacherAllows` → `hasAssignment`).
 * GIAM-DOC-0711a: còn lại theo chi nhánh của grant (hoặc chi nhánh Công việc đang lọc); grant toàn hệ thống → null (đọc như cũ). Theo quyền thật của grant, không theo tên vai.
 */
/** RA-DOC-0611b: phép kiểm bật → đọc như trước (không tập cha) để so JSON. TD-VIEC: tắt cả tập cha Xác nhận PA, "Của tôi" của QL (`napCaseMo`), em Ý thức.
 *  TD-VIEC-2: + Case mở chỉ dòng thành việc (`chiViec`), MT cũ "Của tôi" của QL. */
export const caseMoTapChaKhiKiem = { tat: false };
function locCaseMo(p: Principal, branchId: number | null | undefined, tatCa: boolean): LocCaseMo {
  if (caseMoTapChaKhiKiem.tat) return null;
  const lopGv = [...new Set(p.assignments.map((a) => a.classId))].sort((a, b) => a - b);
  /* `laGvcnLopDangHoc` chỉ xét phân công GVCN (`isCoreTeacherOf`) — QL không chủ nhiệm lớp nào: không có vế này. */
  const lopCn = [...new Set(p.assignments.filter((a) => a.isCore).map((a) => a.classId))].sort((a, b) => a - b);
  const rong = p.grants.some((g) => g.permissions.has(PERMISSIONS.CASE_APPROVE) || g.permissions.has(PERMISSIONS.CLASS_ASSIGN)
    || (g.permissions.has(PERMISSIONS.SOS_EDIT) && g.roleKey !== 'teacher'));
  /* Đợt 71f (N140): + Case mình giữ ở lớp đã thôi dạy. Không có quyền sửa Case (TVV, Admin) thì không giữ Case nào: 0 câu. */
  if (!rong && !tatCa) return { lop: lopGv, ...(p.grants.some((g) => g.permissions.has(PERMISSIONS.SOS_EDIT)) ? { giu: p.userId } : {}) };
  /* GIAM-DOC-0711a: Công việc lọc một chi nhánh — mọi khối dùng `caseMo` bỏ dòng có `eff_branch_id` / `cn_du` khác chi nhánh đó. */
  if (branchId) return { cn: [branchId], lopGv: [] };
  if (!rong) return null;   // RA-DOC-0611b: "Tất cả" giữ đọc như cũ
  /* GIAM-DOC-0711a: grant có một trong ba quyền mà khoá dòng (sos.edit · class.assign · case.approve) đều theo chi nhánh → tập cha theo các chi nhánh đó. */
  const g3 = p.grants.filter((g) => g.permissions.has(PERMISSIONS.SOS_EDIT) || g.permissions.has(PERMISSIONS.CLASS_ASSIGN) || g.permissions.has(PERMISSIONS.CASE_APPROVE));
  if (g3.some((g) => g.branchId === null)) return null;
  return { cn: [...new Set(g3.map((g) => g.branchId!))].sort((a, b) => a - b), lopGv: lopCn };
}

/**
 * PR-SOS (K3-14, Q8): PA theo quy chế đang chạy mà CHƯA CÓ MỐC — nguồn việc `moc:` (một câu cho cả phạm vi). BO-QUA-XEP-MT: kèm cột bỏ qua + tên
 * người bỏ qua (JOIN, không thêm câu). `boQuaViec` đọc lại đúng một PA bằng câu này + `AND iv.id = ?`.
 */
/**
 * MT-QUA-THI (chủ SP 26/11): lộ trình có NGÀY THI cụ thể (thi thật đã nhập ngày, không thì ngày dự kiến — như `ngayThiSauThi`; chỉ tuần / tháng = chưa có ngày)
 * mà còn MT chưa thi xếp ở tuần bắt đầu SAU ngày thi → việc của Head CN để tự chỉnh. Không tính: em không đang học (Lưu trữ / Tạm dừng), lộ trình đã có KQ thi
 * thật, MT đã huỷ / xoá hết môn, MT lịch sử. Tính lúc đọc (một câu cho cả phạm vi, đi từ chỉ mục lộ trình chờ KQ) — dời MT / huỷ / đổi ngày thi là tự hết.
 * `boQuaViec` đọc lại một lộ trình bằng `sqlMtThi('AND lc.id = ?')` — theo khoá, không ghim chỉ mục (rà PTA P2-3).
 * Lớp / chi nhánh của việc = lớp của MT SỚM NHẤT sau ngày thi (`MIN(a.attempt_no)`: SQLite lấy cột trần từ đúng dòng đó — rà PTA P2-2).
 */
const sqlMtThi = (them = '') => `SELECT lc.id, lc.student_id AS sid, s.full_name, MIN(a.attempt_no) AS mt_dau, a.class_id, cc.code AS class_code, cc.branch_id,
              substr(COALESCE(lc.thi_that_ngay, lc.exam_date), 1, 10) AS ngay_thi, GROUP_CONCAT(a.attempt_no || '@' || rp.week_start) AS mts,
              lc.mt_thi_bo_qua, lc.mt_thi_bo_qua_luc, ub.full_name AS bo_qua_ten
         FROM learning_cycles lc ${them ? '' : 'INDEXED BY idx_cycle_cho_kq_ngay'}
        CROSS JOIN assessment_attempts a ON a.cycle_id = lc.id AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0
         JOIN report_periods rp ON rp.id = a.planned_period_id
         JOIN students s ON s.id = lc.student_id
         LEFT JOIN classes cc ON cc.id = a.class_id
         LEFT JOIN users ub ON ub.id = lc.mt_thi_bo_qua_boi
        WHERE lc.route IS NOT NULL AND lc.thi_that_khong_thi = 0 AND lc.outcome_score IS NULL AND COALESCE(lc.thi_that_ngay, lc.exam_date, lc.ended_at) > ''
          AND lc.status = 'active' AND COALESCE(lc.thi_that_ngay, lc.exam_date) IS NOT NULL AND NOT ${CO_KET_QUA_THI_SQL('lc')} AND ${HV_DANG_HOC_SQL('s')}
          AND rp.week_start > substr(COALESCE(lc.thi_that_ngay, lc.exam_date), 1, 10) AND NOT ${LUOT_HUY_HET_SQL('a')} ${them}
        GROUP BY lc.id`;

const hvLop = (ma: string | null | undefined): string => (ma ? `HV lớp **${ma}**` : 'HV');
/** N623: việc đã giao cho người khác thì chủ ngữ câu Mô tả theo người giữ: còn vai Head ở chi nhánh việc thì ghi Head, không thì ghi tên (như `chuNgu`). Không dòng nào được giao → 0 câu. */
function ganMoTaMay(items: WorkItem[], cnLop: (classId: number) => number | null): void {
  for (const it of items) if (it.moTaMay && it.giaoBoi && it.ownerId && it.owner) {
    const head = !it.moTaMay.startsWith('GVCN ') && coVai(it.ownerId, 'manager', it.classId ? cnLop(it.classId) : undefined);
    if (!head) it.moTaMay = it.moTaMay.replace(/^(GVCN|Head)(?= )/, () => it.owner!);
  }
}
/** Chữ của việc `mt-thi:` + `dau` = ngày thi + số các MT (`2026-10-02|2,3`) — bỏ qua ghi dấu này (`daBoQuaMtThi`). */
function viecMtThi(r: { full_name: string | null; ngay_thi: string; mts: string }) {
  const mts = r.mts.split(',').map((x) => { const [n, w] = x.split('@'); return { n: Number(n), w }; }).sort((a, b) => a.n - b.n);
  const ds = mts.map((m) => `MT${m.n} ${tuanLich(m.w)}`).join(', ');   // không "·": biến của mẫu dịch EN
  const ten = r.full_name ?? 'Học viên';
  return {
    dau: `${r.ngay_thi}|${mts.map((m) => m.n).join(',')}`, soBai: mts.length,
    /* Tên không mã tuần (khuôn dòng Công việc bỏ phần có mã tuần, tách tuần lên đầu) — tuần từng MT ở lý do + panel Lịch MT; không `phu` (dòng gộp lớp chép `phu` của em đầu). */
    /* PTA 26/11: một dòng cả khi panel mở (ô chi tiết ~167 px ở 1440) — "MT2, 3 sau ngày thi"; ngày thi (`statusLabel` "Thi dd/mm/yyyy") ở cột ngày của dòng. */
    tieuDe: `MT${mts.map((m) => m.n).join(', ')} sau ngày thi · ${ten}`,
    reason: `${ds} xếp sau ngày thi ${shortDate(r.ngay_thi)} — dời về trước ngày thi hoặc xoá MT`,
    thi: `Thi ${shortDate(r.ngay_thi)}`, mt: `MT${mts.map((m) => m.n).join(', ')}`,
  };
}

/** MT-QUA-THI (rà PTA P2-1): còn ẩn khi CÙNG ngày thi và các MT đang sau ngày thi ⊆ các MT lúc bỏ qua (dời bớt / dời trong khoảng sau thi vẫn ẩn);
 *  đổi ngày thi hoặc có MT MỚI sau ngày thi → hiện lại. */
export function daBoQuaMtThi(luu: string | null | undefined, dau: string): boolean {
  if (!luu) return false;
  const [ngayLuu, dsLuu = ''] = luu.split('|');
  const [ngayMoi, dsMoi = ''] = dau.split('|');
  const co = new Set(dsLuu.split(','));
  return ngayLuu === ngayMoi && dsMoi.split(',').every((n) => co.has(n));
}

/** BO-QUA-XEP-MT: việc QL đã bỏ qua (danh sách "Đã bỏ qua" ở Công việc — khôi phục được). */
export type ViecDaBoQua = { key: string; tieuDe: string; studentId: number; studentName: string; classCode: string | null; boi: string | null; luc: string };

/**
 * BO-QUA-XEP-MT (chủ SP 03/11): QL bỏ qua / khôi phục việc `moc:{PA}`. Chỉ ẩn VIỆC — không đổi lịch, PA, Case, số "HV chưa đủ MT".
 * Một người bỏ qua là cả phạm vi QL không thấy (cờ trên PA). Quyền = người thấy việc đó (QL / Quản trị có `case.approve` với em). Nhật ký `audit_logs`.
 */
export function boQuaViec(p: Principal, key: unknown, boQua: boolean) {
  const mt = /^mt-thi:([1-9]\d*)$/.exec(typeof key === 'string' ? key : '');
  const m = mt ? null : /^moc:([1-9]\d*)$/.exec(typeof key === 'string' ? key : '');
  if (!m && !mt) throw badRequest('Việc này không bỏ qua được.');
  if (phamViXemViec(p) !== 'het') throw forbidden('Chỉ Head trong phạm vi bỏ qua được việc này.');
  const conn = db();
  if (mt) {
    /* MT-QUA-THI: cùng luật bỏ qua — cờ trên lộ trình, dấu = ngày thi + các MT đang sau ngày thi. */
    const r = conn.prepare(sqlMtThi('AND lc.id = ?')).get(Number(mt[1])) as any;
    if (!r?.id) throw notFound('Việc này không còn — có thể lịch MT đã được dời.');
    if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id, studentId: r.sid })) throw forbidden('Học viên này ngoài phạm vi của bạn.');
    const v = viecMtThi(r);
    const moi = boQua ? v.dau : null;
    if ((r.mt_thi_bo_qua ?? null) === moi) return { ok: true };
    tx(() => {
      conn.prepare('UPDATE learning_cycles SET mt_thi_bo_qua = ?, mt_thi_bo_qua_boi = ?, mt_thi_bo_qua_luc = ? WHERE id = ?')
        .run(moi, boQua ? p.userId : null, boQua ? nowIso() : null, r.id);
      writeAudit({ actorUserId: p.userId, action: boQua ? 'viec.bo_qua' : 'viec.khoi_phuc', entityType: 'learning_cycle', entityId: r.id,
        entityLabel: v.tieuDe, before: { mtThiBoQua: r.mt_thi_bo_qua ?? null }, after: { mtThiBoQua: moi } });
    });
    return { ok: true };
  }
  const r = conn.prepare(`${SQL_MOC} AND iv.id = ?`).get(Number(m![1])) as any;
  if (!r) throw notFound('Việc này không còn — có thể đã xếp lịch.');
  if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id, studentId: r.sid })) throw forbidden('Học viên này ngoài phạm vi của bạn.');
  const v = viecMoc(r);
  const moi = boQua ? v.dau : null;
  if ((r.bo_qua_moc ?? null) === moi) return { ok: true };   // bấm lại / hai người cùng bấm: không ghi lần hai
  tx(() => {
    conn.prepare('UPDATE case_interventions SET bo_qua_moc = ?, bo_qua_boi = ?, bo_qua_luc = ? WHERE id = ?')
      .run(moi, boQua ? p.userId : null, boQua ? nowIso() : null, r.id);
    writeAudit({ actorUserId: p.userId, action: boQua ? 'viec.bo_qua' : 'viec.khoi_phuc', entityType: 'case_intervention', entityId: r.id,
      entityLabel: v.tieuDe, before: { boQuaMoc: r.bo_qua_moc ?? null }, after: { boQuaMoc: moi } });
  });
  return { ok: true };
}

/*
 * GOM THEO LỚP · BÀI · KỸ NĂNG (mục 3.3).
 *
 * Trước đây mỗi học viên còn thiếu điểm là một dòng, nên một lớp mười hai em chưa nhập
 * Reading sinh ra mười hai dòng giống hệt nhau, đẩy mọi việc khác xuống dưới — trong khi
 * người nhập chỉ mở MỘT bảng điểm và gõ một lượt.
 *
 * Nay một dòng là một NHÓM VIỆC: "CP FT 110 · MT2 · Nhập điểm R cho 6 học viên". Số em là
 * thông tin của dòng, không phải số dòng (mục 2.2).
 *
 * Hạn của nhóm lấy hạn SỚM NHẤT trong nhóm — nhóm quá hạn khi có bất kỳ em nào quá hạn.
 */
type ScoreBucket = {
  classId: number | null; classCode: string | null; attemptNo: number | null;
  kind: string | null; testLabel: string; skill: string; skillLabel: string;
  /** N564: số của HV và tên bài theo số đó (HV gặp đầu tiên) — dùng khi dòng chỉ có một HV. */ soHv: number | null; tenHv: string;
  students: Map<number, string>; lopNay: Set<string>; due: string | null; href: string; attemptId: number; ownerId: number | null; chuaPc?: boolean;
  /** PR-S6F-a Q6: có ô quá hạn theo cờ ô (`quaHanNhapDiem`) — không so hạn trơn. */
  quaHan: boolean;
  /** OV-13c: tuần thi của môn (lưới Lịch Test). */
  periodId: number | null; weekStart: string | null;
};
export type BaiChuaCham = {
  classId: number | null; classCode: string | null; attemptNo: number | null; kind: string | null;
  /** N564: lượt của lớp — dòng gom theo lượt này; dòng của đúng một HV ghi tên bài theo số của HV (`attemptNo`). */ luotLop?: number | null;
  attemptId: number; studentId: number; studentName: string;
  skill: string; deadline: string | null; ownerId: number | null; overdue: boolean; periodId: number | null; weekStart: string | null;
  /** Rà soát 03/12 Q2: lớp chưa có GV môn — `ownerId` là Head chi nhánh (`headCua`), nhãn vẫn "Chưa phân công giáo viên". */
  chuaPc?: boolean;
  /** N475: mã lớp HV đang học khi khác lớp của bài → `chuTim`. */
  lopNay?: string | null;
};
/*
 * PR-Ra Q1: tách phần gom thành một hàm dùng chung cho "việc của mình" (ownerId luôn là
 * chính người xem) và "việc của người khác trong phạm vi" (ownerId theo `teacher_assignments`).
 * KHOÁ mỗi dòng kèm hậu tố người phụ trách (`|u…`) — để cùng một khoá dù nhìn từ Quản lý hay
 * từ chính giáo viên (nút Nhắc dựa vào khoá này để tìm lại đúng dòng).
 */
export type DoiChamMon = { kn: string; ten: string; tuan: string; lucThi: { id: number; ten: string }; dangDay: { id: number; ten: string }; theoDangDay: boolean };
/** N225: nhóm bài của một dòng chấm mà người xem đổi được người chấm (người đang giữ nhóm, hoặc quản lý chi nhánh lớp). Chấm chéo / chưa thi / cùng người: không. */
function doiChamCua(p: Principal, lcCua: (classId: number, skill: string, tuan: string) => LuaChonCham | null, classId: number, ct: string | null, list: readonly ScoreBucket[]): DoiChamMon[] | undefined {
  const ql = quanLyDoiCham(p, bangLop().get(classId)?.branchId ?? null);
  const mon = new Map<string, DoiChamMon>();
  for (const b of list) {
    if (!b.weekStart || laChamCheo(b.kind, b.skill)) continue;
    const kn = monNhomCham(classId, b.skill), tuan = b.weekStart.slice(0, 10);
    if (mon.has(`${kn}|${tuan}`)) continue;
    const lc = lcCua(classId, b.skill, tuan);
    if (!lc || !(ql || nguoiGiuNhom(lc).userId === p.userId)) continue;
    mon.set(`${kn}|${tuan}`, { kn, ten: tenMon(ct, kn), tuan, lucThi: { id: lc.lucThi.userId, ten: lc.lucThi.ten }, dangDay: { id: lc.dangDay.userId, ten: lc.dangDay.ten }, theoDangDay: lc.theoDangDay });
  }
  return mon.size ? [...mon.values()] : undefined;
}
/** `kemDoiCham` (N225): gắn `doiCham` — Công việc + việc theo em; sổ việc đã xong / Theo dõi việc không cần (không đọc thêm). */
export function gomBaiNhapDiem(p: Principal, today: string, ctCua: (classId: number | null | undefined) => string | null, dongs: BaiChuaCham[], kemDoiCham = false): WorkItem[] {
  const buckets = new Map<string, ScoreBucket>();
  const lcCua = kemDoiCham ? luaChonCham([...new Set(dongs.map((d) => d.classId).filter((x): x is number => !!x))], today) : null;
  for (const d of dongs) {
    const ten = (so: number | null) => (d.kind && !laMtFt(d) ? (tenBaiLop(d.classId, d.kind, so) ?? tenLoaiBai(d.kind, so) ?? 'Bài kiểm tra') : `MT${so}`);
    const so = d.luotLop ?? d.attemptNo, testLabel = ten(so);
    const skillLabel = tenMon(ctCua(d.classId), d.skill);
    /* OV-11c (TQ-1, TE-4): khoá có hạn + cờ quá hạn — bài quá hạn và bài chưa quá hạn (em thi bù tuần này) không chung một việc. */
    const k = `${d.classId ?? 0}|${d.kind ?? 'mock'}|${so ?? 0}|${d.skill}|u${d.ownerId ?? 0}|${d.deadline ?? ''}|${d.overdue ? 'q' : ''}`;
    let b = buckets.get(k);
    if (!b) {
      b = {
        classId: d.classId, classCode: d.classCode, attemptNo: so, soHv: d.attemptNo, tenHv: so === d.attemptNo ? testLabel : ten(d.attemptNo),
        kind: d.kind, testLabel, skill: d.skill, skillLabel,
        /* PR-UX1 Q13: bấm Chấm mở Lịch Test đúng lớp, con trỏ vào môn này; bài không có lớp giữ hồ sơ lượt. */
        students: new Map(), lopNay: new Set(), due: null,
        /* PR-LT3: không kèm tuần — Lịch Test ở tuần hiện tại có đủ ba khối (bài tuần trước ở khối 2, quá hạn ở khối 1); kèm tuần thi
           thì màn mở chế độ "tuần khác" (không có khối 2). */
        href: d.classId ? duongLichTest({ classId: d.classId, kn: d.skill }) : attemptHref({ id: d.attemptId, kind: d.kind, classId: d.classId }),
        attemptId: d.attemptId, ownerId: d.ownerId, chuaPc: d.chuaPc, quaHan: false, periodId: d.periodId, weekStart: d.weekStart,
      };
      buckets.set(k, b);
    }
    b.students.set(d.studentId, d.studentName);
    if (d.lopNay) b.lopNay.add(d.lopNay);
    if (d.overdue) b.quaHan = true;
    if (d.deadline && (!b.due || d.deadline < b.due)) b.due = d.deadline;
  }
  /*
   * MỘT LỚP · MỘT TUẦN THI · CÙNG NGƯỜI PHỤ TRÁCH = MỘT dòng (OV-13c, Q4: gom theo tuần thi như lưới Lịch Test, không theo lượt) —
   * người nhập mở lưới điểm của tuần đó và gõ mọi cột, mọi lượt. Khác người phụ trách thì KHÔNG gộp. Môn chưa có tuần giữ khoá lượt + hạn cũ.
   */
  const byTest = new Map<string, ScoreBucket[]>();
  const THU_TU_MON = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking', 'listening_speaking', 'reading_writing'];
  const thuMon = (s: string) => { const i = THU_TU_MON.indexOf(s); return i < 0 ? THU_TU_MON.length : i; };
  for (const b of buckets.values()) {
    const lich = b.periodId ? `p${b.periodId}` : `${b.attemptNo ?? 0}|${b.due ?? ''}${b.quaHan ? '|q' : ''}`;
    const k = `${b.classId ?? 0}|${b.kind ?? 'mock'}|${lich}|u${b.ownerId ?? 0}${laChamCheo(b.kind, b.skill) ? '|cc' : ''}`;
    (byTest.get(k) ?? byTest.set(k, []).get(k)!).push(b);
  }
  const out: WorkItem[] = [];
  for (const [k, list] of byTest) {
    const first = list[0];
    /* AUDIT-1611 B3-18: nối kỹ năng theo thứ tự L · R · W · S (không theo thứ tự gặp trong dữ liệu) — cùng lớp cùng hai kỹ năng một tên. */
    const skills = [...new Map(list.map((b) => [b.skillLabel, b.skill]))].sort((a, b) => thuMon(a[1]) - thuMon(b[1])).map(([nhan]) => nhan).join(', ');
    const due = list.map((b) => b.due).filter((x): x is string => !!x).sort()[0] ?? null;
    const students = new Map<number, string>();
    for (const b of list) for (const [sid, name] of b.students) students.set(sid, name);
    const motHv = students.size === 1;   // N564: một HV → số của HV; cả lớp → lượt của lớp
    const luotCua = [...new Set(list.map((b) => (motHv ? b.tenHv : b.testLabel)))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })).join(', ');
    /* PR-S6F-a Q6: nhập điểm quá hạn ⇔ có ô `overdue` (tuần thi đã hết và qua hạn) — cùng cờ với Nợ điểm, Lịch Test, bảng GV. */
    const u: WorkUrgency = list.some((b) => b.quaHan) ? 'overdue' : due === today ? 'today' : 'normal';
    /*
     * ĐÚNG MỘT EM thì gọi tên em, không nói "Lớp X" — người đọc đi tìm một cái tên, và
     * "cả lớp" cho một học viên là một câu nói vòng vo.
     */
    const only = students.size === 1 ? [...students.entries()][0] : null;
    const where = only ? only[1] : (first.classCode ? `Lớp ${first.classCode}` : 'Bài kiểm tra');
    const doiCham = lcCua && first.classId ? doiChamCua(p, lcCua, first.classId, ctCua(first.classId), list) : undefined;
    const chuTim = [...new Set(list.flatMap((b) => [...b.lopNay])), ...(first.kind === 'mt0' ? ['MT0'] : [])];   // Đợt 46: dòng không ghi "MT0" — gõ "MT0" phải ra cả L R W, như mục Speaking
    out.push({
      ...(doiCham ? { doiCham } : {}), ...(chuTim.length ? { chuTim } : {}),
      key: `score:${k}`,
      group: 'score', urgency: u,
      /*
       * Ô ĐẦU là LỚP, không phải một em đại diện: việc này làm cho cả nhóm cùng lúc. Chỉ khi
       * đúng một em còn thiếu thì mới nói tên em — lúc đó "lớp" là cách nói vòng vo.
       */
      studentId: only ? only[0] : null,
      studentName: where, emIds: only ? undefined : [...students.keys()], ...(only ? {} : { tenHv: [...students.values()] }),
      classId: first.classId, classCode: first.classCode,
      attemptId: first.attemptId, attemptNo: motHv ? first.soHv : first.attemptNo, caseId: null, level: null,
      /* N39 (chủ SP 05/11): Mock theo tuần + lớp — dòng con chỉ ghi tuần ("Speaking · W3 OCT · 2 bài"), bỏ danh sách "MT1, MT4". */
      luotNhan: luotCua, ...(tenBaiLop(first.classId, first.kind, first.attemptNo) ? { tenBai: luotCua } : {}),
      contextLabel: !first.weekStart ? luotCua : (first.kind ?? 'mock') === 'mock' ? tuanLich(first.weekStart) : `${luotCua} ${tuanLich(first.weekStart)}`,
      count: students.size,
      reason: skills,
      tieuDe: `Nhập điểm ${skills}`, phu: skills,
      actionLabel: 'Nhập điểm',
      href: first.href,
      /* Mã lượt của Điểm theo lớp (`docMaLuot`): MT `mt:n`, Checkpoint lớp liên tục `cp:n` (OV-6b2), lớp thường `thuong:{bài}`. */
      luot: first.kind === 'checkpoint' ? `cp:${first.attemptNo}` : first.kind && !laMtFt(first) ? `thuong:${first.kind}` : `mt:${first.attemptNo}`, kn: first.skill,
      kns: [...new Set(list.map((b) => b.skill))],
      knsQuaHan: [...new Set(list.filter((b) => b.quaHan).map((b) => b.skill))],
      soBai: list.reduce((n, b) => n + b.students.size, 0),   // OV-5a: "bài cần chấm" = kỹ năng × em
      ownerId: first.ownerId, owner: null, mine: first.ownerId === p.userId,
      due, tuanThi: first.weekStart, periodId: first.periodId, kind: first.kind ?? 'mock',
      statusLabel: laChamCheo(first.kind, first.skill) ? CHAM_CHEO : first.ownerId === null || first.chuaPc ? 'Chưa phân công giáo viên' : 'Chưa nhập điểm',
    });
  }
  return out;
}

/**
 * GD-7a: việc Nhập điểm của NGƯỜI XEM với MỘT em — cùng nguồn (`listAttempts` → `myPendingDetail`) và cùng hàm gom (`gomBaiNhapDiem`) với `myWork`,
 * nên cùng khoá `score:…`; chỉ đọc lượt của em này (một lần `listAttempts` theo `studentId`), không quét phạm vi.
 */
export function viecNhapDiemCuaEm(p: Principal, studentId: number, today: string, lopId: number | null, tatCa = false): WorkItem[] {
  /* Cùng cổng `nhapDiemTheoEm`: người xem không có phân công ở lớp em đang học (và không có SCORE_EDIT ở đó) thì không có việc Nhập điểm — khỏi đọc lượt. */
  if (!lopId || !(tatCa || p.assignments.some((a) => a.classId === lopId && activeAt(a, today)) || giuOCu(p, lopId) || can(p, PERMISSIONS.SCORE_EDIT, { classId: lopId }))) return [];
  const dongs: BaiChuaCham[] = [];
  const luot = (listAttempts(p, { studentId, chiDangHoc: true, chiConO: true, ...(tatCa ? { scope: 'managed' as const } : {}) }).rows as any[]).filter((a) => a.status !== 'cancelled');
  /* 41c `tatCa`: + bài của GV khác, người chấm như khối "Của GV" của `myWork` (chưa phân công → Head chi nhánh). Speaking chấm chéo không là việc của ai. */
  const giu = tatCa ? nguoiGiuO([...new Set(luot.map((a) => a.classId).filter((x): x is number => x != null))], today) : null;
  for (const a of luot) {
    const them = (c: any, ownerId: number | null, chuaPc = false) => vaoChamTest(c, mondayOfDate(today)) && dongs.push({ classId: a.classId ?? null, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, luotLop: a.luotLop,
      kind: a.kind ?? null, attemptId: a.id, studentId: a.studentId, studentName: a.studentName, skill: c.skill, deadline: c.deadline, ownerId, overdue: !!c.overdue, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null, chuaPc });
    for (const c of (a.myPendingDetail ?? []) as any[]) them(c, p.userId);
    if (giu) for (const c of (a.pendingDetail ?? []) as any[]) {
      if (laChamCheo(a.kind, c.skill)) continue;
      const u = a.classId ? giu(a.classId, c.skill, c.weekStart)?.userId ?? null : null;
      if (u !== p.userId) them(c, u ?? (a.classId ? headCua(a.branchId ?? null) : null), !!a.classId && u === null);
    }
  }
  return dongs.length ? gomBaiNhapDiem(p, today, (id) => (id ? bangLop().get(id)?.ct ?? null : null), dongs, true) : [];
}

/**
 * `chiNhom` (PR-NV, NV-2): chỉ dựng các nhóm trong tập — Admin (`cham-diem`) chỉ nhóm Chấm điểm.
 * Kết quả = đúng các dòng của `myWork(p)` thuộc nhóm đó (phép kiểm NV-2). Không truyền thì y hệt trước.
 */
/**
 * Câu đọc PA "Ghi kết quả PA" (mục 2b) — `them`: điều kiện thêm sau `action_due <= ?` (TU2-2 "PA đang chạy": chưa tới hạn + phạm vi GV); `cot`: cột thêm. Một câu
 * cho cả hai nơi để "PA đang chạy" cùng luật với việc sinh ra khi tới hạn. `quaMoc` (N469): kèm PA đã qua mốc — PA 4 tuần mở ghi từ mốc, sớm hơn hạn − 2;
 * thêm MỘT tham số (hôm nay) sau tham số hạn, nơi gọi lọc lại bằng `toiKyGhi`. Hai nhánh OR lặp điều kiện trạng thái để đi `idx_iv_ghi_kq` / `idx_iv_ghi_moc`.
 */
export const cauPaGhiKetQua = (them = '', cot = '', quaMoc = false) =>
  `SELECT iv.id, iv.case_id, iv.kind, iv.status, iv.closed_reason, iv.description, iv.action_due, iv.started_date, iv.cycle_started_on, iv.followup_due, iv.moc_quy_che, iv.preset, iv.nhom_bo_tro, iv.so_buoi, iv.ky_4_tuan_tu, iv.nhap_ket_qua IS NOT NULL AS co_nhap, CASE WHEN iv.kind = 'tutor' THEN iv.nhap_ket_qua END AS nhap_tutor,${cot}
              iv.performer_user_id, iv.performer_name, sc.owner_user_id,
              CASE WHEN sc.owner_user_id IS NOT NULL THEN NOT ${CHU_CON_LAM('sc.owner_user_id')} END AS chu_nghi,   -- rà A2 (1): nguoiGiuKetQua khỏi câu riêng
              sc.topic, sc.sos_level, sc.urgency, sc.summary, sc.origin_kind, sc.attempt_id,
              COALESCE(sc.student_id, a.student_id) AS eff_student_id,
              COALESCE(cur.class_id, a.class_id) AS eff_class_id,   -- PR-PA (§8): lớp HIỆN TẠI trước, như LOP_CUA_CASE
              COALESCE(cc.branch_id, ac.branch_id) AS eff_branch_id,
              COALESCE(cc.code, ac.code) AS class_code,
              s.full_name, a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai, ${tuanKnSql('a.id', 'sc.topic', 'rp.week_start')} AS tuan_thi   -- tuần thi của bài sinh Case (Công việc ghi "W3 AUG - MT2 · …", như Mô tả Case); 0 câu thêm
         FROM case_interventions iv
         JOIN sos_cases sc ON sc.id = iv.case_id
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
         LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
         LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active'
         LEFT JOIN classes ac ON ac.id = a.class_id
         LEFT JOIN classes cc ON cc.id = cur.class_id
        WHERE ${quaMoc ? `((iv.action_due IS NOT NULL AND iv.action_due <= ? AND iv.status IN ('planned', 'started'))
            OR (iv.followup_due <= ? AND (iv.preset = 1 OR iv.closed_reason = 'superseded') AND iv.action_due IS NOT NULL AND iv.status IN ('planned', 'started')))`
    : 'iv.action_due IS NOT NULL AND iv.action_due <= ?'}${them}
          AND ${PA_NO_KET_QUA('iv', 'sc', 's')}`;   /* L-1: CÙNG điều kiện sổ nghĩa vụ (`obligations`) — N46 lộ trình đã có KQ thi thật như Tạm dừng */

/** Tên PA trên dòng việc / "PA đang chạy": PA "Khác" = tên GV đặt; PA khác = mô tả, không có thì tên loại. */
export const tenPaCua = (iv: { description?: string | null; kind: string }): string =>
  tenKhac(iv) ?? ((iv.description ?? '').trim() || INTERVENTION_KIND_LABEL[iv.kind as InterventionKind] || 'PA học thuật');

/** "Ghi kết quả PA" thành việc từ hạn − 2: PA có `action_due` ≤ ngày này (cận cho câu đọc; luật đủ kèm mốc PA: `toiKyGhi`). */
export const hanGhiKetQuaToi = (today: string): string => addDays(today, 2);

/**
 * GV-KIEM-ADMIN (PTA 15/11): tài khoản vừa Admin (`cham-diem`) vừa GV — phần Admin chỉ nhóm Chấm điểm (`phamViXemViec`), phần GV phải ĐỦ như GV thuần. Principal chỉ còn vai GV (bỏ grant Admin;
 * quyền cấp riêng giữ) để mọi `scopeFor` / `can` phía sau ra đúng phạm vi của GV, không rộng theo Admin.
 */
const boVaiAdmin = (p: Principal): Principal => ({ ...p, roleKeys: p.roleKeys.filter((k) => k !== 'office_admin'), grants: p.grants.filter((g) => g.roleKey !== 'office_admin') });

/** VAI-0 (N76b): việc TVV Lead TVV đang giữ (em chưa có TVV, chi nhánh mình) — cùng các hàm nhóm TVV, chỉ dòng của tôi. */
function viecLeadTvv(p: Principal, branchId: number | null): WorkItem[] {
  const o = { today: demoToday(), tatCa: false, branchId };
  return ([...viecHoSoTvv(p, o), ...viecThiThat(p, o), ...viecBuocTiep(p, o), ...viecBaoPhCuaToi(p, o)] as WorkItem[]).filter((it) => it.mine);
}

/** N287: nhóm việc của từng loại việc khung — người được giao thấy việc ở Công việc dù vai của họ không có nhóm đó. */
const NHOM_KHUNG: Record<LoaiKhung, WorkGroupKey> = {
  buoc_tiep: 'buoc_tiep', thi_that: 'thi_that', bo_sung_ho_so: 'bo_sung_ho_so', ban_giao: 'ban_giao', ban_giao_mon: 'ban_giao', ban_giao_gv: 'ban_giao',
  chot_lo_trinh: 'chot_len_ft', xep_lich_mt: 'missing_data',
};
/** Việc khung người khác giao cho `uid` (`giaoBoi` chỉ có khi đã giao) · việc chính SOS giao cho `uid`. */
const laKhungGiao = (it: WorkItem, uid: number) => it.ownerId === uid && (((!!it.khungViec || it.group === 'bo_sung_ho_so') && !!it.giaoBoi) || it.key.startsWith('sos_cha:'));

/** RA-2711: thẻ dời lịch hết hạn duyệt + đợt Xử lý vi phạm đã hết. TL-NEN: theo mốc DB toàn hệ thống (60 s, sau ghi, sang ngày). */
const viecQuetDoiQuaHan = (homNay: string): ViecQuet => ({ khoa: 'quet:doi-qua-han', doc: [() => dongXuLyHetDot(homNay)], chay: () => { sweepExpiredMoves(); dongXuLyHetDot(homNay); } });
/**
 * Đợt 28b (N437): các lượt quét mà `myWork(p, f)` sẽ làm — nơi gọi quét TRƯỚC khi đọc gì, chung một lượt mạng (`quetGop`). Cùng các nhánh trả sớm của `myWork`; sót
 * một trường hợp thì `myWork` vẫn tự quét ở chỗ cũ, không mất lượt nào.
 */
export function viecQuetCua(p: Principal, f: { nguoi?: 'toi' | 'tat-ca'; chiNhom?: ReadonlySet<WorkGroupKey> } = {}): ViecQuet[] {
  if (p.roleKeys.includes('scheduler')) p = boVaiBpxl(p);
  if (coVaiCx(p)) p = f.nguoi === 'tat-ca' && phamViXemViec(p) ? nhinNhuQl(p) : boVaiCx(p);
  if (!p.grants.length || (scopeFor(p, PERMISSIONS.ATTEMPT_VIEW).none && !p.roleKeys.includes('teacher'))) return [];
  const homNay = demoToday();
  return [viecQuetYeuCau(homNay), ...(f.chiNhom || phamViXemViec(p) === 'cham-diem' ? [] : [viecQuetDoiQuaHan(homNay)])];
}

export function myWork(p: Principal, f: { branchId?: number | null; nguoi?: 'toi' | 'tat-ca'; chiNhom?: ReadonlySet<WorkGroupKey>;
  /** CHUONG-NHE: chỉ đọc lượt của các lớp này (+ lớp FT chấm S chéo `lopCheo`; [] → không đọc lượt). Không truyền = như cũ. */ classIds?: readonly number[];
  /** SUA-LOI-CV: việc Chấm Speaking chỉ tính lớp FT ở các chi nhánh này (QL xem việc GV — phạm vi người xem); null / không truyền = mọi chi nhánh. */ cnCheo?: readonly number[] | null;
  /** SUA-LOI-CV: "Tất cả" của trang Công việc — web tách Của tôi / Của GV tại máy, nên dựng cả việc Chấm Speaking của người xem. Nơi khác giữ như cũ. */ tachCuaToi?: boolean;
  /**
   * TD-VIEC (hồ sơ lớp `viecTheoEmCuaLop`): nơi gọi CHỈ dùng việc gắn lớp này (`classId` = lớp) hoặc việc không lớp của em ghi danh lớp này — các khối Case mở,
   * Xác nhận PA, Ý thức, hồ sơ TVV, MT cũ, Bàn giao chỉ đọc tập cha theo lớp đó (trước đọc cả chi nhánh). Việc của lớp trả về y hệt; việc lớp khác có thể thiếu.
   */ chiLop?: number;
  /** N287: lượt gọi lồng — CHỈ việc khung được giao cho tôi, bỏ qua mọi cổng theo vai. */ chiKhung?: boolean;
  /** GV-1: lượt gọi lồng (phần GV của Admin, vai khác của CX) — việc giao cho tôi đã đọc ở lượt ngoài, khỏi câu thứ hai. */ boGiao?: boolean;
  /** PR-49 ②: tìm một dòng cho link (`/my-work/mo`) — CX không ẩn Chấm bài / Case & PA (ẩn là bộ lọc hiển thị của "Tất cả", không phải quyền). */ timLink?: boolean;
  /** N81: giữ việc quá hạn > 30 ngày (`quaHan30`) — chỉ Phân tích (sổ nghĩa vụ) vẫn đếm thiếu; mọi nơi khác bỏ. */ kemQuaHan30?: boolean;
  /** Đợt 28b (N437): câu đọc nơi gọi cần ngay sau `myWork` — đi chung lượt mạng. */ doc?: readonly (() => unknown)[];
  /** Đợt 71f: "Tất cả" gồm mọi việc con đang mở, chỉ để đếm (hộp Chọn người); danh sách không bật. */ moiCon?: boolean;
  /** Đợt 71f: mở việc của một Head: kèm bài của môn chưa phân công GV Head đang giữ. "Của tôi" của chính Head không bật (đọc cả chi nhánh); web tách từ "Tất cả". */ monChuaGv?: boolean;
  /** PR-15 K1-02: kèm `ownerVai` (vai người phụ trách) — cùng câu tên người, 0 câu thêm. Chỉ Tổng quan. */ kemVai?: boolean } = {}) {
  /*
   * GV-1 (N58): việc người khác giao cho tôi + phần Meeting CX (BPXL / CX / TVV / Head) — MỘT câu, đọc trước mọi nhánh sớm (CX thuần, ngoài phạm vi lượt cũng có).
   * Ghép vào danh sách sau lọc nhóm (Admin: việc giao không bị cắt về nhóm Chấm điểm); việc trùng khoá với việc theo luật giữ một. TVV (`NHOM_VIEC_TVV`): mọi việc giao.
   */
  /*
   * VH-1 (8, N59): việc Vận hành giao cho tôi ("Việc được giao", kèm nhóm) — MỌI vai được giao (TVV, BPXL / CX thuần, Admin) trừ người thấy bảng Vận hành trên web
   * (Head / Quản trị / CX — OV-11c CV-16, không lặp; VH-2 bật bảng cho CX). Cùng câu việc giao cho tôi, không câu thêm.
   */
  /* N63 ③ (AUDIT-2111 B2-02, thay VH-1b "chỉ việc có hạng mục"): Head / Quản trị / CX nhận MỌI việc Vận hành giao cho chính mình ("Việc quản lý › Việc được giao",
     badge, chuông) như GV — câu chỉ đọc `assignee = tôi`, nên việc mình giao người khác vẫn chỉ ở bảng. Cùng câu. */
  const coVanHanh = !f.chiNhom || f.chiNhom === NHOM_VIEC_TVV || f.chiNhom.has('mgmt');
  /** Đợt 86: danh sách của MỘT lớp dựng trong lô của Hồ sơ Lớp thì không góp câu vào lô ấy: hồ sơ đã khai lịch, điểm, phân công của lớp đó. */
  const truoc = (viec: readonly (() => unknown)[]) => docTruoc(viec, !f.classIds);
  const docGiaoToi = () => viecGiaoChoToi(p, { today: demoToday(), branchId: f.branchId ?? null, tatCa: f.nguoi === 'tat-ca', vanHanh: coVanHanh, moiCon: f.moiCon });
  /* Đợt 19 (N385): dựng cả danh sách → câu không chờ nhau đi chung lượt mạng (`docTruoc`; Turso + GET mới chạy). Lô 1: việc giao + bảng dùng chung; lô 2 ở pha đọc bên dưới. */
  const caTrang = !f.boGiao && !f.chiNhom && !!f.chiLop === !!f.classIds
    && (p.roleKeys.some((k) => k === 'teacher' || k === 'manager' || k === 'system_admin') || (coVaiCx(p) && f.nguoi === 'tat-ca' && !!phamViXemViec(p)));
  if (caTrang) truoc([docGiaoToi, phanCongDangHoatDong, allProgrammes, lopDayDu, () => caseDangGiu().theoCase.size && p.roleKeys.some((k) => k === 'manager' || k === 'system_admin') && giuMatVai(), giaoKhung, ghiDeHieuLuc, gioHanLo, tenGhiDeMap, nguoiQuanLy,
    () => hanTai('xu_ly_vi_pham', demoToday()), () => getConfig(KHOA_MOC_BC_PH_VIEC_GV)]);
  /* Đợt 28b (N437): TVV, Admin và vai chỉ có việc được giao — bảng dùng chung + câu của nơi gọi. */
  else if (!f.boGiao && (!f.chiNhom || f.chiNhom === NHOM_VIEC_TVV)) truoc([docGiaoToi, giaoKhung, ...(p.roleKeys.some((k) => k === 'consultant' || k === 'office_admin') ? [caseDangGiu, ghiDeHieuLuc, nguoiQuanLy] : []), ...(f.doc ?? [])]);
  /* Đợt 41c: cột Công việc của lớp với CX — mọi người, vài nhóm việc, một lớp (`viecTheoEmCuaLop`): cùng ba lô, chỉ câu của nhóm đó. */
  const nhomLop = !f.boGiao && !!f.chiLop && !!f.chiNhom && f.chiNhom !== NHOM_VIEC_TVV && f.nguoi === 'tat-ca';
  if (nhomLop) truoc([docGiaoToi, phanCongDangHoatDong, lopDayDu, caseDangGiu, giaoKhung, ghiDeHieuLuc, gioHanLo, nguoiQuanLy, () => hanTai('xu_ly_vi_pham', demoToday())]);
  /* Trước câu đọc thật đầu tiên. `/my-work` đã quét chung với `quetLenhDenHan` nên ở đây 0 câu; `viec-theo-em` quét tại đây. */
  if (!f.boGiao && !f.chiKhung) quetGop(viecQuetCua(p, f), demoToday());
  const giao = f.boGiao ? [] : docGiaoToi()
    .filter((it) => !f.chiNhom || f.chiNhom === NHOM_VIEC_TVV || f.chiNhom.has(it.group));
  /* VAI-0 (N76b): Lead TVV giữ việc TVV của em chưa có TVV ở chi nhánh mình — grant "như CX" bị bỏ khỏi lượt chính (N52), nên đọc riêng bằng principal gốc và
     ghép như việc giao (trùng khoá giữ một; "Tất cả" của CX tính là của tôi qua `giao`). Chỉ khi có grant Lead TVV gán chi nhánh — vai khác: 0 câu. */
  if (!f.boGiao && laLeadTvv(p)) giao.push(...viecLeadTvv(p, f.branchId ?? null).filter((it) => !f.chiNhom || f.chiNhom === NHOM_VIEC_TVV || f.chiNhom.has(it.group)));
  /* N81: việc quá hạn > 30 ngày thôi hiện (hạn tạm dừng — Chờ GV sửa — không quá hạn nên giữ) — MỘT chỗ lọc cho mọi nơi đọc `myWork` (tab, nhóm, chuông, badge, Tổng quan, hồ sơ).
     Việc CHẤM (`score`: dòng gộp nhiều bài, hạn = bài sớm nhất) không lọc ở đây: `listAttempts` bỏ TỪNG BÀI quá 30 ngày từ tuần thi (`baiQuaHan30`, N480 ⑥), bài còn lại giữ dòng.
     N203 (thay N90 "không ẩn"): mọi loại ẩn, việc có dòng / Case hàm đêm đóng; Kết quả PA không ẩn mà sang kỳ kế (`hanKqPaHieuLuc` ở nhánh dựng việc). */
  const boQua30 = (ds: WorkItem[]) => {
    if (f.kemQuaHan30) return;
    const h = demoToday();
    for (let i = ds.length - 1; i >= 0; i--) {
      const it = ds[i];
      if (it.choGvSua) { ds.splice(i, 1); continue; }   // N279 ⑥: đang ở GVCN sửa → Đang theo dõi của người giữ (`viecTheoDoi`), GV gửi lại thì tự về
      if (it.group === 'score' || it.urgency !== 'overdue' || !anQuaHan30(it.group, it.due, h)) continue;   // chấm: lọc từng bài (`listAttempts`)
      ds.splice(i, 1);
    }
  };
  boQua30(giao);
  /* N287: việc khung giao cho tôi mà lượt chính không dựng (vai không có nhóm đó) — dựng riêng đúng các nhóm đó, chỉ khi có việc giao. */
  const pGoc = p;
  const themKhungGiao = (daDung: (g: WorkGroupKey) => boolean) => {
    if (f.boGiao) return;
    const can = (g: WorkGroupKey) => !daDung(g) && (!f.chiNhom || f.chiNhom === NHOM_VIEC_TVV || f.chiNhom.has(g));
    const nhom = new Set(giaoChoNguoi(pGoc.userId, ...LOAI_KHUNG).map((g) => NHOM_KHUNG[g.loai]).filter(can));
    if (can('phoi_hop_sos') && sosGiaoCho(pGoc.userId).length) nhom.add('phoi_hop_sos');
    if (!nhom.size) return;
    const ds = ((myWork(pGoc, { branchId: f.branchId, chiLop: f.chiLop, kemQuaHan30: f.kemQuaHan30, chiNhom: nhom, boGiao: true, chiKhung: true }) as any).items as WorkItem[]);
    giao.push(...ds);
  };
  const chiGiao = () => {
    themKhungGiao(() => false);
    boConCoChinh(giao);
    ganGio(giao, demoToday());
    ganTenNguoi(giao, p.userId, f.kemVai);
    ganKhan(giao);   // KHAN (N84)
    if (f.nguoi === 'tat-ca') { const nguoiKhac = giao.filter((it) => !it.mine), lt = lamThayCua(pGoc, nguoiKhac); for (const it of nguoiKhac) it.lamThay = lt(it); }   // N560 ⑤: Lead BPXL
    for (const it of giao) { const ten = tenNganViec(it); if (ten) it.ten ??= ten; }   // N493: người chỉ có việc được giao (BPXL) đọc cùng tên với CX, GĐCN
    const dong = dungDong(giao);
    const groups = [...new Set(giao.map((i) => i.group))].map((g) => {
      const list = giao.filter((i) => i.group === g);
      return { key: g, label: GROUP_META[g].label, hint: GROUP_META[g].hint, items: list,
        overdue: list.filter((i) => i.urgency === 'overdue').length, today: list.filter((i) => i.urgency === 'today').length };
    });
    return { summary: demSo(dong), groups, items: giao, dong, scopeEmpty: false, xemNguoiKhac: false };
  };
  /*
   * N52: CX không là chủ việc. "Của tôi" (mọi nơi không `tat-ca`: badge, chuông, hồ sơ GV…) = việc của các vai KHÁC của tài khoản; CX thuần → rỗng, 0 câu.
   * "Tất cả" = danh sách của Quản lý trong phạm vi grant CX (`nhinNhuQl`) — cuối hàm bỏ hết "của tôi", làm thay theo quyền thật (`nguoiXem`).
   */
  /* BPXL-1 (N57): BPXL không bị giao việc theo luật — bỏ grant BPXL; BPXL thuần → rỗng, 0 câu. */
  if (p.roleKeys.includes('scheduler') && !f.chiKhung) {
    p = boVaiBpxl(p);
    if (!p.grants.length) return chiGiao();   // GV-1 (N58): BPXL thuần — chỉ việc được giao + Xếp lịch họp (câu `giao` đọc ở trên, theo grant gốc)
  }
  const nguoiXem = p;
  if (coVaiCx(p) && !f.chiKhung) {
    if (f.nguoi === 'tat-ca' && phamViXemViec(p)) p = nhinNhuQl(p);
    else {
      p = boVaiCx(p);
      if (!p.grants.length) return chiGiao();   // CX thuần: chỉ việc được giao + Kết quả meeting (N52 ngoại lệ, N58)
    }
  }
  const today = demoToday();
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  /* PR-13: GV chưa / không còn lớp nào vẫn đi hết hàm — việc theo NGƯỜI (Case đang giữ N140, bàn giao, ô nợ chấm, chấm S chéo OV-14c) không theo lớp đang dạy. */
  if (scope.none && !p.roleKeys.includes('teacher') && !f.chiKhung) return p.grants.length ? chiGiao() : { summary: demSo([]), groups: [], scopeEmpty: true, xemNguoiKhac: false };
  /* PR-OV2a: Admin chỉ có nhóm Chấm điểm (của mình và của GV trong phạm vi, để Nhắc). */
  const xemViec = f.chiKhung ? null : phamViXemViec(p);
  if (f.chiNhom === NHOM_VIEC_TVV || xemViec === 'cham-diem') themKhungGiao((g) => xemViec !== 'cham-diem' && NHOM_VIEC_TVV.has(g));
  const chiNhomGoc = f.chiNhom;   // GV-KIEM-ADMIN: nơi gọi muốn tập nhóm nào thì phần GV cũng chỉ tập đó (chuông nhẹ, tab, Admin xem một GV)
  /* N234 PR-C: + theo dõi Báo cáo PH (dòng đợt của chi nhánh Admin). */
  if (xemViec === 'cham-diem') f = { ...f, chiNhom: new Set<WorkGroupKey>([...(f.chiNhom ?? ['score', 'bc_ph_dot'])].filter((g) => g === 'score' || g === 'bc_ph_dot')) };

  const conn = db();
  quetYeuCau(today);   // PR-DUYET (K5-17): thẻ chết tự đóng, Báo QL tự tạo — một lần mỗi request
  if (coNho() && !f.chiNhom) phanCongDangHoatDong();   // TL-VIEC: năm nơi đọc phân công lọc từ một câu; dựng một phần (`chiNhom`: chuông, TVV) giữ câu riêng, ít dòng hơn
  const items: WorkItem[] = [];
  const daBoQua: ViecDaBoQua[] = [];
  const chuPa = new Map<string, string | null>();   // Đợt 71f: mô tả PA của việc Kết quả PA, Xác nhận PA (`phanBietPa`)
  const co = (...g: WorkGroupKey[]) => !f.chiNhom || g.some((x) => f.chiNhom!.has(x));
  /*
   * Chương trình + cách chấm của MỌI lớp, nạp lười (MH2 tên môn, MH4 khung) — dùng lại bảng lớp và bảng chương trình
   * đã nhớ trong request (`bangLop`, `allProgrammes`), không thêm câu SQL. ponytail: cả bảng lớp (vài trăm dòng).
   */
  let lopMap: Map<number, { ct: string | null; mode: string | null }> | null = null;
  const lopCua = (classId: number | null | undefined) => {
    if (!lopMap) {
      const programmes = allProgrammes();   // đọc xong mới gán: `docTruoc` có thể dừng giữa chừng
      lopMap = new Map([...bangLop()].map(([id, l]) => [id, { ct: l.ct, mode: l.ct ? programmes.get(l.ct)?.scoringMode ?? null : null }]));
    }
    return classId ? lopMap.get(classId) ?? null : null;
  };
  const ctCua = (classId: number | null | undefined) => lopCua(classId)?.ct ?? null;
  /** CV-M1: trường riêng của dòng Case — kỹ năng (N109 ①), mức SOS S1–S3 (N106), Case GV / Head tạo tay → "Case tự tạo" (N110, L55 — mô tả dài ở `reason`, rê chuột / panel). 0 câu (cột đã đọc). */
  const truongCase = (c: { topic?: string | null; sos_level?: number | null; origin_kind?: string | null; summary?: string | null; eff_class_id?: number | null;
    attempt_kind?: string | null; attempt_no?: number | null; lop_bai?: number | null }) => ({
    kyNang: kyHieuKyNang(ctCua(c.eff_class_id), c.topic ?? ''), mt: luotGop(c), ...kemTenBai(c.lop_bai, c.attempt_kind, c.attempt_no),
    /* PR-49 ⑤ (N263: W tách W1 · W2): ô kỹ năng gộp W1 / W2 thành "W" → HV có hai Case Writing ra hai tab "Writing" ở khung lô; môn riêng như Mô tả Case (`kn`) → "Writing Task 1 / 2". */
    ...(c.topic === 'writing1' || c.topic === 'writing2' ? { kn: c.topic } : {}),
    ...(c.sos_level ? { sos: c.sos_level } : {}),
    ...((c.origin_kind === 'teacher_report' || c.origin_kind === 'manager_task') ? { ten: 'Case tự tạo' } : {}),
  });
  /*
   * PR-Ra: "Tất cả trong phạm vi" (Q1) — chỉ người xem được người khác (Quản lý/Quản trị) mới
   * có chế độ này; GV luôn chỉ thấy việc của mình dù có gửi `nguoi=tat-ca` lên (chặn ở route).
   */
  const xemNguoiKhac = xemViec !== null;
  const tatCa = f.nguoi === 'tat-ca' && xemNguoiKhac;
  /* DEM-VIEC: việc của QL chi nhánh — Quản trị chỉ giữ ở chi nhánh không có QL (`giuViecQl`). Không giữ: "Của tôi" bỏ, "Tất cả" còn dòng (chưa ai giữ, làm thay được). */
  const giuQl = giuViecQl(p);
  const cnLop = (classId: number | null | undefined) => (classId ? bangLop().get(classId)?.branchId ?? null : null);
  /* PR-UXF-a T65: em Tạm dừng không sinh việc nhập điểm. */
  /*
   * TD4: Công việc chỉ đọc lượt CÓ THỂ còn ô cần chấm (`chiConO`) — trước đọc mọi lượt trong phạm vi. XEP-MT-NHAC: bỏ lượt chưa tuần (hết việc "Chốt tuần MT").
   * "Tất cả" đọc MỘT lần ở phạm vi quản lý: `myPendingDetail` (việc của mình) không phụ thuộc `scope`, `pendingDetail` (việc GV khác) theo nó.
   */
  /*
   * OV-13g (Q7): GV Speaking chấm S Mock chéo lớp FT cùng chi nhánh (`lopFtChoGvSpeaking`) — đọc các lớp đó trong CÙNG lần `listAttempts`
   * (`phamViCham`, như Lịch Test), không thêm lô. `managed` để `pendingDetail` có ô S Mock (không là việc của ai — T18).
   * SUA-LOI-CV (chủ SP 05/11): "Tất cả" của trang Công việc (`tachCuaToi`) — web của QL đọc `nguoi=tat-ca` rồi lọc "Của tôi" tại máy, nên QL kiêm
   * GV Speaking cần việc Chấm Speaking ở đây. "Tất cả" ở nơi khác (hồ sơ lớp, Tổng quan Admin) giữ dòng chấm chéo theo lớp như cũ.
   */
  /* LOP-THUONG-QUYEN (chủ SP 08/11): + lớp thường — chỉ ô S của lượt MT0 (`listAttempts` `phamViCham` đọc lượt `mt0` ở các lớp này, `vaoChamS` lọc `laChamCheo`). */
  const lopCheo = new Set<number>(co('score') && (!tatCa || f.tachCuaToi)
    ? [...lopChamChung(p, today)].filter((id) => !f.cnCheo || f.cnCheo.includes(bangLop().get(id)?.branchId ?? -1)) : []);
  /*
   * CV-SUA-1011 (chủ SP 10/11, thay T18 06/11 phần GVCN): GVCN không là GV Speaking KHÔNG còn dòng "Chấm Speaking" theo dõi bài S chéo quá hạn của lớp
   * mình ("lỗi này rất ngớ ngẩn cần phải bỏ ngay") — S chéo chưa chấm tính cho nhóm GV có S (sổ nghĩa vụ). Việc chỉ của người chấm được (`lopCheo`).
   */
  const tuanHomNay = mondayOfDate(today);
  /** Ô S Mock vào việc Chấm Speaking của người xem: lớp `lopCheo`, từ thứ Hai tuần thi (`canChamCheo`). */
  const vaoChamS = laChungCua(lopCheo, today);
  /*
   * AUDIT-1611 PR 5 (Turso, QL nhiều chi nhánh): không "Tất cả" thì `attempts` chỉ phục vụ ô CỦA MÌNH (`myPendingDetail` — `mySkills` = SCORE_EDIT theo lớp ×
   * kỹ năng) + lớp chấm chéo (`lopCheo`) → đọc lượt đúng các lớp đó, không cả phạm vi xem (QL 5 chi nhánh: ~6 000 dòng / lần → vài trăm). Lớp không có
   * kỹ năng nào của mình không sinh ô "mine" nên kết quả không đổi (TD4-a băm giữ nguyên).
   */
  const monChuaGv = !!f.monChuaGv && !tatCa && p.roleKeys.some((k) => k === 'manager' || k === 'system_admin');
  const lopCuaMinh = !tatCa && !monChuaGv && !f.classIds && co('score') ? lopNhapDiemDuoc(p) : null;
  /* TD-VIEC: lượt chỉ sinh việc nhóm `score` (`gomBaiNhapDiem`) — dựng một phần không có `score` (TVV) không đọc lượt (dòng ngoài tập bị bỏ ở cuối). */
  const locLuot: AttemptFilters = {
    branchId: f.branchId ?? undefined, chiDangHoc: true, chiConO: true, kemLopNay: true, kemQuaHan30: f.kemQuaHan30,
    ...(((tatCa || monChuaGv) && co('score')) || lopCheo.size ? { scope: 'managed' as const } : {}), ...(lopCheo.size ? { phamViCham: true, chiSCheoNgoai: true } : {}),
    ...(f.classIds ? { classIds: [...new Set([...f.classIds, ...lopCheo])] } : lopCuaMinh ? { classIds: [...new Set([...lopCuaMinh, ...lopCheo])] } : {}),
  };
  const docLuot = motLanTinh(() => !co('score') ? [] : listAttempts(p, locLuot).rows.filter((a: any) => a.status !== 'cancelled'));
  /*
   * OV-11c (CV-8, Q6): "Của GV" có cả việc của GVCN (Phối hợp SOS, Điền Target) — như "Của một GV" (`viecCuaNguoi`). GVCN đang hiệu lực
   * của mỗi lớp trong phạm vi Quản lý, MỘT câu (nạp lười, chỉ khi cần).
   */
  let gvcnMap: Map<number, number> | null = null;
  const gvcnLop = (): Map<number, number> => {
    if (gvcnMap) return gvcnMap;
    const m = new Map<number, number>();   // đủ mới gán: `can` có thể đọc bảng lớp, `docTruoc` dừng giữa vòng lặp
    const da = phanCongDaNap();
    const ds = da
      ? da.filter((r) => r.isCore && activeAt(r, today) && r.lopStatus === 'active' && (!f.branchId || r.branchId === f.branchId))
        .map((r) => ({ class_id: r.classId, user_id: r.userId }))
      : conn.prepare(
        `SELECT ta.class_id, ta.user_id FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
          WHERE ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)
            AND c.status = 'active' AND (? IS NULL OR c.branch_id = ?) ORDER BY ta.id`,
      ).all(today, today, f.branchId ?? null, f.branchId ?? null) as any[];
    for (const r of ds) if (!m.has(r.class_id) && can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id })) m.set(r.class_id, r.user_id);
    return gvcnMap = m;
  };
  /* Đợt 19: lô 2 — đứng trước lần đọc đầu (`docLuot`), sau khi các hàm bảng lớp / GVCN ở trên đã có. */
  const locCm = locCaseMo(p, f.branchId, tatCa);
  const toi = xemNguoiKhac && !tatCa && !caseMoTapChaKhiKiem.tat ? p.userId : null;   // TD-VIEC: "Của tôi" của QL / Quản trị — xem `napCaseMo`
  const locLop: LocCaseMo = f.chiLop ? { lop: [f.chiLop] } : locCm;   // TD-VIEC `chiLop`: tập cha theo lớp (Case của em ghi danh lớp / lượt của lớp) thay tập cha quyền
  const docCaseMo = () => (co('no_plan', 'cause', 'ghi_nhan_xet', 'no_owner') ? napCaseMo(locLop, toi, !caseMoTapChaKhiKiem.tat) : []);
  const docBcPh1 = motLanTinh(docBcPh), docHoSoTvv = motLanTinh(() => viecHoSoTvv(p, { today, tatCa, branchId: f.branchId ?? null }));
  /*
   * GIAM-COMPUTE-2: SQL bỏ trước đúng dòng `duocThay` (dưới) chắc chắn bỏ — trước mọi người xem đọc PA tới hạn của CẢ hệ thống. Ngoài "Tất cả" người xem chỉ giữ / làm
   * dòng khi: dạy lớp hiện tại của em (GVCN / GVBM của `nguoiGiuKetQua`, `teachesClass` — mọi phân công, tập cha), là chủ Case, là Người dạy.
   */
  /* N219 A2 (đảo rà #2683 (1), N140): Case đang giữ mà người giữ mất vai — Head chi nhánh em làm thay kỳ cuối: dòng "của tôi" của Head, người giữ (sổ nghĩa vụ,
     cột Phụ trách) vẫn là người giữ (`giuMatVai`; 0 câu khi không Case nào đang giữ). */
  const matVai = co('ghi_ket_qua_pa') && p.roleKeys.some((k) => k === 'manager' || k === 'system_admin') && caseDangGiu().theoCase.size ? giuMatVai() : new Map() as ReturnType<typeof giuMatVai>;
  const thayToi = [...matVai].filter(([, m]) => headCua(m.cn) === p.userId).map(([c]) => c);
  const laThay = new Set(thayToi);
  const locGhiKq = `${f.branchId ? ' AND COALESCE(cc.branch_id, ac.branch_id) = ?' : ''}${tatCa ? '' : ` AND (COALESCE(cur.class_id, a.class_id) IN
          (SELECT ta.class_id FROM teacher_assignments ta WHERE ta.user_id = ?) OR sc.owner_user_id = ? OR iv.performer_user_id = ?${!tatCa && thayToi.length ? `
          OR sc.id IN (SELECT value FROM json_each(?))` : ''}
          OR s.id IN (SELECT e9.student_id FROM teacher_assignments t9 JOIN enrollments e9 ON e9.class_id = t9.class_id
                       WHERE t9.user_id = ? AND e9.status IN ('transferred', 'completed')))`}`;   /* N83: em đã rời lớp người xem dạy — kỳ quá hạn lúc còn ở lớp vẫn của họ (`nguoiGiuKetQua`) */
  /*
   * N71 (chủ SP 25/11): nhánh thứ hai CÙNG CÂU (UNION ALL, 0 câu thêm) — PA GV TỰ TẠO đang chạy mà em vừa rời lớp người xem dạy (14 ngày, chỉ mục ghi danh theo lớp):
   * Người dạy (GV cũ) ghi nốt kết quả tới thứ Ba tuần sau ngày chuyển (`gv_cu_ngay` = ngày chuyển, cùng điều kiện quyền `hanGvCuGhiPa`). "Của tôi": lớp người xem
   * dạy, Người dạy = người xem; "Tất cả": lớp trong phạm vi xem, mọi Người dạy (dòng của GV — "Của GV" = "Của một GV").
   */
  /* N79: GV đã rời lớp (đổi GV, `xemTam`) không còn phân công vẫn có nhánh — ứng viên thứ hai theo `doi_phan_cong` bên dưới. */
  const coDoiGv = !tatCa && !!p.xemTam?.length;
  const lopGvCu = !co('ghi_ket_qua_pa') ? [] : !tatCa ? [...new Set(p.assignments.map((a) => a.classId))]
    : [...bangLop()].filter(([id, l]) => scope.all || scope.classIds.includes(id) || (l.branchId != null && scope.branchIds.includes(l.branchId))).map(([id]) => id);
  const nguoiDay = tatCa ? '' : ' AND iv.performer_user_id = ?', nguoiDay3 = tatCa ? '' : ' AND iv3.performer_user_id = ?';
  const nhanhGvCu = !lopGvCu.length && !coDoiGv ? '' : ` UNION ALL ${cauPaGhiKetQua(`${nguoiDay} AND iv.performer_user_id IS NOT NULL AND COALESCE(iv.preset, 0) != 1 AND iv.kind NOT IN ('bo_tro', 'bo_tro_mien_phi')
          AND iv.id IN (SELECT iv3.id FROM enrollments e3 JOIN sos_cases sc3 ON sc3.student_id = e3.student_id AND sc3.status != 'done'
                          JOIN case_interventions iv3 ON iv3.case_id = sc3.id${nguoiDay3} AND iv3.status IN ('planned', 'started')
                         WHERE e3.class_id IN (SELECT value FROM json_each(?)) AND e3.status IN ('transferred', 'completed') AND substr(e3.ended_at, 1, 10) >= ?
                        UNION SELECT iv4.id FROM doi_phan_cong d4 JOIN enrollments e4 ON e4.class_id = d4.class_id AND e4.status = 'active'
                          JOIN sos_cases sc4 ON sc4.student_id = e4.student_id AND sc4.status != 'done'
                          JOIN case_interventions iv4 ON iv4.case_id = sc4.id AND iv4.performer_user_id = d4.nguoi_cu AND iv4.status IN ('planned', 'started')
                            AND ${SQL_DOI_KHOP_CASE('d4', 'sc4.category')}
                         WHERE d4.trang_thai = 'da_ap' AND d4.hieu_luc >= ?${tatCa ? ' AND d4.class_id IN (SELECT value FROM json_each(?))' : ' AND d4.nguoi_cu = ?'})`,
    ` 1 AS gv_cu, (${SQL_GV_CU_GHI_PA('iv', 's.id')}) AS gv_cu_ngay,`)}`;
  const docGhiKq = motLanTinh((): any[] => !co('ghi_ket_qua_pa', 'no_plan') ? [] : conn   // `reviewedCases` của 2b loại Case khỏi `no_plan`
    .prepare(
      cauPaGhiKetQua(locGhiKq, nhanhGvCu ? ' 0 AS gv_cu, NULL AS gv_cu_ngay,' : '', true) + nhanhGvCu,   /* K3-41: em Tạm dừng dừng hạn */
    )
    .all(hanGhiKetQuaToi(today), today, ...(f.branchId ? [f.branchId] : []), ...(tatCa ? [] : [p.userId, p.userId, p.userId, ...(thayToi.length ? [JSON.stringify(thayToi)] : []), p.userId]),
      ...(nhanhGvCu ? ['9999-12-31', ...(tatCa ? [] : [p.userId, p.userId]), JSON.stringify(lopGvCu), addDays(today, -14),
        addDays(today, -14), tatCa ? JSON.stringify(lopGvCu) : p.userId] : [])) as any[]);   // N79: nhánh đổi GV (14 ngày, `ix_doi_pc_cu`)
  /* Phối hợp SOS: dòng việc con (`giao` = việc đã giao người khác, chỉ "Tất cả") · dòng việc chính. */
  const docPhoiHop = motLanTinh(() => { const giao: any[] = []; return { giao, dong: dongPhoiHopTheoViec(!co('phoi_hop_sos') ? [] : tapPhoiHop(), undefined, tatCa ? giao : undefined, tatCa ? {} : { cuTu: '0000-01-01' }) }; });   // N219 A3: em rời lớp tôi (mọi lúc) mà việc vẫn của tôi (`nguoiGiuGoc`) — không mất sau 30 ngày
  const docChaSos = motLanTinh(() => {
    const lopPhoiHop = !co('phoi_hop_sos') ? [] : tapPhoiHop();
    /* N273 c19: lượt Head giao tôi phụ trách việc chính (lớp không thuộc tôi) — một câu trên bảng nhỏ. */
    const lopGiaoCha = !co('phoi_hop_sos') ? [] : [...new Set(sosGiaoCho(p.userId).flatMap((s) => (s.lop !== null && !lopPhoiHop.includes(s.lop) ? [s.lop] : [])))];
    const dsCha = dongChaCongViec(lopPhoiHop, true);   // N219 A3: + lớp cũ của tôi (30 ngày) — chỉ lượt tôi còn giữ (`nguoiGiuCha`)
    /* N287: lớp ngoài phạm vi — CHỈ lượt giao cho tôi, cả ở "Tất cả". */
    if (lopGiaoCha.length) { const da = new Set(dsCha.map((c) => c.attemptId)); dsCha.push(...dongChaCongViec(lopGiaoCha, true).filter((c) => c.phuTrachId === p.userId && !da.has(c.attemptId))); }
    return dsCha;
  });
  if (caTrang && !f.chiNhom) {   // Admin kiêm GV vừa bị thu về Chấm điểm: các câu này không ai dùng
    goiYLopBc();
    truoc([docLuot, ...(co('score') && !f.classIds ? docLuotCongViec(p, locLuot) : []) /* Đợt 86; hồ sơ lớp tự khai lịch, điểm của lớp */, indexOfPending, docGhiKq, docCaseMo, docXacNhanPa, docNxS, docMiniTest, docUngVien,
      () => lopChoChotLoTrinh(p, f.branchId ?? null, today), docBanGiao, docBanGiaoGv,
      docPhoiHop, docChaSos,
      docBcPh1, docHoSoTvv, docMtTrung, docXepLaiVang,
      () => xemNguoiKhac && docNho(SQL_MOC), () => xemNguoiKhac && docNho(sqlMtThi()), docThieuMtQl, docEmMoi, () => trangThaiYThuc([...docUngVien(), ...docEmMoi()].map((r) => r.id as number), today),
      () => lopKyVong(p, f.branchId ?? null), () => viecThiThat(p, { today, tatCa, branchId: f.branchId ?? null }), () => viecBuocTiep(p, { today, tatCa, branchId: f.branchId ?? null }),
      () => viecBaoPhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null }), () => viecHoiTinhHinhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null })]);
  }
  /* Đợt 28b (N437): TVV không đọc lượt — chỉ các nhóm việc TVV đi chung lượt. */
  if (!f.boGiao && f.chiNhom === NHOM_VIEC_TVV) truoc([docHoSoTvv, () => viecThiThat(p, { today, tatCa, branchId: f.branchId ?? null }), () => viecBuocTiep(p, { today, tatCa, branchId: f.branchId ?? null }),
    () => viecBaoPhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null })]);
  if (nhomLop) truoc([docPhoiHop, docChaSos, docEmMoi, () => trangThaiYThuc([...docUngVien(), ...docEmMoi()].map((r) => r.id as number), today),
    () => viecBaoPhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null }), () => viecHoiTinhHinhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null })]);
  const attempts = docLuot();

  // ---------------------------------------------------------------- 1. nhập điểm
  /* 39a-2: chỉ bài đã là việc Chấm Test (`vaoChamTest`), nên số Head thấy của một GV = số GV đó thấy. */
  const gomBaiChuaCham = (dongs: BaiChuaCham[]): WorkItem[] => gomBaiNhapDiem(p, today, ctCua,
    dongs.filter((d) => vaoChamTest(d, tuanHomNay)), true);

  const minhDongs: BaiChuaCham[] = [];
  for (const a of attempts as any[]) {
    for (const c of (a.myPendingDetail ?? []) as any[]) {
      minhDongs.push({
        classId: a.classId ?? null, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, luotLop: a.luotLop,
        kind: a.kind ?? null, attemptId: a.id, studentId: a.studentId, studentName: a.studentName, lopNay: a.lopNay,
        skill: c.skill, deadline: c.deadline, ownerId: p.userId, overdue: !!c.overdue, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null,
      });
    }
  }
  items.push(...gomBaiChuaCham(minhDongs));

  /*
   * OV-14c (chủ SP 18/10; thay dòng gộp theo tuần của OV-13g): GV Speaking có MỘT việc "Chấm Speaking · n bài" — bài S Mock ở lớp FT
   * `lopFtChoGvSpeaking` từ thứ Hai tuần thi tới khi chấm (`canChamCheo`). Có số, KHÔNG hạn / quá hạn (T18: không là nợ của ai). Panel của việc
   * (`/my-work/cham-speaking`, `baiChamSpeaking` — cùng tập bài) liệt kê từng em. Không đổi luật ai chấm.
   */
  if (lopCheo.size) {
    const ccDongs: BaiChuaCham[] = [];
    /*
     * T18 (chủ SP 06/11): bài S quá hạn (cờ ô, như Lịch Test khối 1) → việc ghi "quá hạn", hạn = hạn sớm nhất — cho GV Speaking (GV phụ trách S của lớp là GV Speaking).
     * CHỈ GHI, không tính: `demDongViec` / `demSo` / chuông / badge tab (`badgeTab`, rà 11/11 #2) bỏ chấm chéo. Chữ "quá hạn" cùng ở GV S, QL, Admin (rà 11/11 #2).
     */
    const hanQua: (string | null)[] = [];
    for (const a of attempts as any[]) {
      if (!lopCheo.has(a.classId)) continue;
      for (const c of (a.pendingDetail ?? []) as any[]) {
        if (!vaoChamS(a, c)) continue;
        if (c.overdue && xemViec !== 'cham-diem') hanQua.push(c.deadline ?? null);
        ccDongs.push({
          classId: a.classId, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, luotLop: a.luotLop,
          kind: a.kind ?? null, attemptId: a.id, studentId: a.studentId, studentName: a.studentName, lopNay: a.lopNay,
          skill: c.skill, deadline: null, ownerId: p.userId, overdue: false, periodId: null, weekStart: c.weekStart,
        });
      }
    }
    const mau = gomBaiChuaCham(ccDongs)[0];
    if (mau) {
      const soBai = ccDongs.length, maLop = new Set(ccDongs.flatMap((x) => [x.classCode, x.lopNay]));
      items.push({
        ...mau, key: KHOA_CHAM_SPEAKING,
        ...(hanQua.length ? { urgency: 'overdue' as const, due: hanQua.filter((x): x is string => !!x).sort()[0] ?? null } : {}),
        studentId: null, studentName: '', emIds: undefined, tenHv: [...new Map(ccDongs.map((x) => [x.studentId, x.studentName])).values()], classId: null, classCode: null,
        /* N475: dòng này không ghi lớp nào — tìm / lọc theo lớp của bài, lớp HV đang học, hoặc gõ "MT0" vẫn phải ra mục Speaking. */
        lopTim: [...lopDayDu().values()].filter((l) => maLop.has(l.code)).map((l) => ({ id: l.id, ma: l.code })),
        ...(ccDongs.some((x) => x.kind === 'mt0') ? { chuTim: ['MT0'] } : {}),
        /* Dòng phụ: số lớp (tiêu đề đã có số bài). */
        attemptId: null, attemptNo: null, contextLabel: `${new Set(ccDongs.map((x) => x.classId)).size} lớp`, phu: null, luot: undefined, periodId: null, tuanThi: null,
        /* G1-04: ô "n HV" đọc `count` — số em khác nhau (một em có thể nhiều bài S). */
        tieuDe: `${VIEC_CHAM_CHEO} · ${soBai} bài`, reason: `${soBai} bài`, count: new Set(ccDongs.map((x) => x.studentId)).size, soBai,
        /* GD-1 (mockup v21 K3): đầu tab "Việc chung của nhóm GV Speaking · n bài · ⚠ m quá hạn" — số bài quá hạn đã có (`hanQua`), 0 câu thêm. */
        baiQuaHan: hanQua.length, href: `/cong-viec?viec=${encodeURIComponent(KHOA_CHAM_SPEAKING)}`,
      });
    }
  }

  /* PR-Ra Q1: "Tất cả trong phạm vi" cộng thêm bài chưa chấm của GIÁO VIÊN KHÁC trong phạm vi. */
  /* PR-Ra Q1: "Tất cả trong phạm vi" cộng thêm bài chưa chấm của GIÁO VIÊN KHÁC trong phạm vi. Rà soát 03/12 Q2 (PTA, như N74 lớp không GVCN): bài của môn
     CHƯA phân công GV → việc của MỘT Head chi nhánh (`headCua`, `mine` của Head — web tách "Của tôi" từ "Tất cả"); nhãn vẫn "Chưa phân công giáo viên". */
  if ((tatCa || monChuaGv) && co('score')) {
    const classIds = [...new Set(attempts.map((a: any) => a.classId).filter((x: any): x is number => x !== null))];
    /* Người phụ trách môn — PR-Dọn (Q13) → N71 · Q2: CÙNG luật với Nợ điểm và Lịch Test — người lúc thi (`nguoiGiuO`). */
    const giu = nguoiGiuO(classIds, today);
    /* Head chi nhánh một lần mỗi chi nhánh (`headCua` đọc vai — request ghi không có bộ nhớ `nho`: KC1B). */
    const headMoiCn = new Map<number | null, number | null>();
    const headCn = (cn: number | null) => (headMoiCn.has(cn) ? headMoiCn.get(cn)! : headMoiCn.set(cn, headCua(cn)).get(cn)!);
    const khacDongs: BaiChuaCham[] = [];
    /*
     * Rà 11/11 #2 (G5-02 / G5-03; thay P12 Q12 25/10 bằng luật chủ SP 09/11): S chấm chéo quá hạn là "quá hạn" ở mọi vai (cả Admin), nhóm "Speaking chấm
     * chéo" (không "Chưa có GV"). L5 (13/11): bài còn chờ = CHƯA AI NHẬP → của cả nhóm GV S (sổ nghĩa vụ 1.2c, chủ SP 09–10/11) — kể cả ô đã chọn
     * "Người chấm" mà chưa có điểm; chỉ khi nhập điểm mới tính cho người chấm (lúc đó bài không còn chờ).
     */
    for (const a of attempts as any[]) {
      /* SUA-LOI-CV: lớp chỉ vào nhờ chấm S chéo (`phamViCham`, ngoài phạm vi quản lý) — không thành việc của GV khác. */
      if (!scope.all && !scope.classIds.includes(a.classId) && !scope.branchIds.includes(a.branchId)) continue;
      for (const c of (a.pendingDetail ?? []) as any[]) {
        /* SUA-LOI-CV: bài đã ở việc Chấm Speaking của người xem ("Của tôi") — không lặp ở "Của GV" (Tất cả = Của tôi + Của GV). */
        if (vaoChamS(a, c)) continue;
        /* T18: Speaking Mock không có người phụ trách — không bị bỏ vì "đã có ở phần của mình" (GVBM S không có nó ở đó). */
        const cheo = laChamCheo(a.kind, c.skill);
        const ownerGoc = !a.classId || cheo ? null : (giu(a.classId, c.skill, c.weekStart)?.userId ?? null);
        if (ownerGoc === p.userId) continue;   // đã có ở phần "của mình"
        const chuaPc = !cheo && !!a.classId && ownerGoc === null;
        const ownerId = chuaPc ? headCn(a.branchId ?? null) : ownerGoc;
        if (!tatCa && ownerId !== p.userId) continue;
        khacDongs.push({
          classId: a.classId ?? null, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, luotLop: a.luotLop,
          kind: a.kind ?? null, attemptId: a.id, studentId: a.studentId, studentName: a.studentName, lopNay: a.lopNay,
          skill: c.skill, deadline: c.deadline, ownerId, overdue: !!c.overdue, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null, chuaPc,
        });
      }
    }
    items.push(...gomBaiChuaCham(khacDongs));
  }

  /*
   * PR-DUYET: đề xuất PA và đề nghị dời lịch lần 2 KHÔNG còn là dòng việc — chúng là thẻ ở hộp Chờ duyệt (một nơi, K1-01/K1-32).
   * Hai lời quét ở đường đọc giữ nguyên: hết hạn duyệt → huỷ phần thi (mục 10.6); chốt "không dự thi" cuối Chủ nhật (PR-G).
   */
  /* ponytail: dựng một phần (`chiNhom`) bỏ hai lời quét ghi này — GET đầy đủ kế tiếp quét. */
  if (!f.chiNhom) {
    quetGop([viecQuetDoiQuaHan(today)], today);
  }

  // ------------------------------------------- 2b. GHI KẾT QUẢ PA (K5-02, T75, §5.6; OV-12a: kỳ hai tuần) — một PA một dòng
  /*
   * Một nghĩa vụ: kết quả của kỳ hai tuần ghi xong trước HẾT THỨ BA sau kỳ (`action_due`, OV-12a). Hiện từ Chủ nhật (kỳ sắp hết, hạn − 2) tới khi
   * ghi. Mốc PA quy chế (`followup_due`) KHÔNG sinh việc riêng — tuần chạm mốc thành "Ghi kết quả cuối" (PR-SOS). Khoá dòng giữ
   * `action:{id}` để "đã nhắc hôm nay" của nút Nhắc khớp qua các PR (K5-12). QL chỉ thấy dòng của người khác khi đã quá hạn.
   */
  const reviewedCases = new Set<number>();
  const hangGhiKq = docGhiKq();
  /* Lọc "Người dạy ≠ người giữ việc" sau khi tính người giữ (cùng lần `nguoiGiuKetQua` của 2b, bên dưới). */
  let paGvCu = [...new Map(hangGhiKq.filter((r) => r.gv_cu && r.gv_cu_ngay && today <= hanGvCuTuNgayChuyen(r.gv_cu_ngay)).map((r) => [r.id as number, r])).values()];
  let ghiKetQua = hangGhiKq.filter((r) => !r.gv_cu && toiKyGhi(r.action_due, today, paKyCua(r)));
  /* TURSO-1211: câu đi chỉ mục hạn (`idx_iv_ghi_kq`) — xếp lại theo PA (sort ổn định) như thứ tự cũ (SCAN theo rowid), JSON không đổi. */
  ghiKetQua.sort((a, b) => a.id - b.id);
  /*
   * TL-VIEC · PHA ĐỌC: mọi nguồn dòng việc đọc TRƯỚC (đoạn này không có ghi; Mốc PA quy chế ở mục riêng — chỉ đọc, `keHoachMocQuyChe`), rồi MỘT lần nạp phạm vi em / chủ Case /
   * tỷ lệ cho cả tập; pha DỰNG phía dưới giữ nguyên thứ tự `items.push`.
   */
  /* TD-VIEC-2: chỉ dòng thành việc (Chưa có người · Thêm PA khi chưa PA nào · Xác nhận / Mô tả Case) — các khối dưới chỉ đọc ba cờ đó; QL 5 chi nhánh
     "Tất cả" 882 → 133 dòng. */
  const caseMo = docCaseMo();
  /* Một dòng mỗi Case (em hai ghi danh `active` có hai dòng ở `caseMo`). */
  const caseRows = !co('no_plan') ? [] : [...new Map(caseMo.filter((c) => c.la_no_plan).map((c) => [c.id, c])).values()];
  /* RA-LUONG-8 (N8 ④): Case tạm (em KCK, lượt chưa chốt) không sinh việc "Mô tả Case" — cùng `CASE_THAT` như mọi câu đếm. */
  const causeCandidates = !co('cause', 'ghi_nhan_xet') ? [] : caseMo.filter((c) => c.la_cause);
  /*
   * TD-VIEC (Turso 16/11: câu này 492 lần · 3,8 K dòng / lần): Xác nhận PA lọc ĐÚNG tập cha của `napCaseMo` (`locCaseMo`) — dòng chỉ thành việc qua
   * `dongCase` (`can` SOS_EDIT / CASE_APPROVE, cùng luật khối Xác nhận Case), trước đọc PA chờ xác nhận cả hệ thống cho mọi người xem.
   */
  function docXacNhanPa(): any[] {
    const locPa = sqlLocCaseMo(locLop);
    return !co('xac_nhan_pa') || (locLop && ('lop' in locLop ? !locLop.lop.length && locLop.giu == null : !locLop.cn.length)) ? [] : conn
      .prepare(
        `SELECT sc.id, sc.topic, sc.summary, sc.origin_kind, sc.sos_level, sc.urgency, sc.owner_user_id, sc.attempt_id, sc.kck,
                ${COT_CASE}, iv.id AS iv_id, iv.kind AS iv_kind, iv.description AS iv_mo_ta, iv.performer_user_id AS iv_nguoi_id, iv.so_buoi AS iv_so_buoi,
                COALESCE(pu.full_name, iv.performer_name) AS iv_nguoi,
                (SELECT MAX(1 + (g.kind = iv.kind)) FROM case_interventions g WHERE g.case_id IN ${CASE_CUNG_KY_NANG('sc')} AND ${PA_DE_CHON('g')}) AS chon_pa   /* N331: còn PA đang chạy → 1 "Chọn PA"; N520: có PA cùng loại quy chế → 2 "Xác nhận PA" */
           FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id ${NOI_CASE} LEFT JOIN users pu ON pu.id = iv.performer_user_id
          WHERE ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND iv.kind != 'bo_tro' AND NOT ${CHO_DOI_PA('iv')} AND sc.status != 'done' AND ${HV_DANG_HOC_SQL('s')} AND NOT ${CASE_SAU_THI_SQL('sc', 's.id')}   /* N46 · PA bổ trợ chờ kế hoạch, không chờ "Xác nhận PA" (M8) */
            AND EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
            AND NOT ${CO_THE_KHONG_THEO_DOI('sc')}   /* OV-12c: Không cần theo dõi mở ở bước này — thẻ đang chờ thì việc ở Head */${locPa.sql}${toi === null ? '' : `
            AND sc.owner_user_id = ?   /* TD-VIEC: "Của tôi" của Head — dongCase chỉ giữ dòng người xem phụ trách */`}`,
      )
      .all(...locPa.thamSo, ...(toi === null ? [] : [toi])) as any[];
  }
  const xacNhanPa = docXacNhanPa();
  /* Chỉ người có phân công Speaking (của mình) hoặc "Tất cả" mới có dòng — vai khác không tốn câu SQL nào. */
  function docNxS(): any[] {
    const lopS = [...new Set(p.assignments.filter((x) => x.skill === 'speaking' && activeAt(x, today)).map((x) => x.classId))];
    /* "Của tôi": chỉ lớp mình có phân công Speaking (người giữ việc vẫn xét `phanCongDangHieuLuc` dưới); chi nhánh lọc trong SQL. */
    const locNxS = [
      ...(tatCa ? [] : [`a.class_id IN (${lopS.map(() => '?').join(',')})`]),
      ...(f.branchId ? ['c.branch_id = ?'] : []),
    ];
    return !(co('xem_nx_s') && (tatCa || lopS.length)) ? [] : conn.prepare(
      `SELECT a.id AS attempt_id, a.attempt_no, a.kind, a.class_id, c.code AS class_code, c.branch_id, a.student_id, st.full_name,
              sc.id AS case_id, sc.han_xac_nhan AS due, sc.sos_level
         /* TD7a: CROSS JOIN giữ assessment_scores làm bảng ngoài → đi chỉ mục một phần idx_score_cho_phu_trach (vài ô), không duyệt mọi lượt của lớp / chi nhánh. */
         FROM assessment_scores s CROSS JOIN assessment_attempts a ON a.id = s.attempt_id AND a.kind = 'mock' AND a.status != 'cancelled'
         JOIN students st ON st.id = a.student_id AND ${HV_DANG_HOC_SQL('st')}
         JOIN classes c ON c.id = a.class_id
         JOIN sos_cases sc ON sc.attempt_id = a.id AND sc.topic = 'speaking' AND sc.status != 'done' AND ${CASE_THAT('sc')} AND NOT ${CASE_SAU_THI_SQL('sc', 'st.id')}   /* N46 */
        WHERE s.skill = 'speaking' AND s.cho_phu_trach_xem = 1${locNxS.map((x) => ` AND ${x}`).join('')}`,
    ).all(...(tatCa ? [] : lopS), ...(f.branchId ? [f.branchId] : [])) as any[];
  }
  const nxS = docNxS();
  function docMiniTest(): any[] { return !co('mini_test') ? [] : docNho(   // TOC-DO-2511: Tổng quan kèm Tất cả + Của tôi đọc một lần
      `SELECT m.id, m.student_id, m.han, m.nhom_bo_tro, s.full_name, cur.class_id AS cur_class_id, c.code AS class_code, c.branch_id,
              (SELECT MIN(sc.owner_user_id) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS owner,
              (SELECT NOT ${CHU_CON_LAM('o.u')} FROM (SELECT MIN(sc.owner_user_id) AS u FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
                  WHERE iv.nhom_bo_tro = m.nhom_bo_tro) o WHERE o.u IS NOT NULL) AS chu_nghi,   -- rà A2 (1): nguoiGiuKetQua khỏi câu riêng
              ${CASE_GIU_MINI_TEST('m.nhom_bo_tro')} AS case_id, ${PA_GIU_MINI_TEST('m.nhom_bo_tro')} AS pa_id, ${NGUOI_DAY_NHOM('m.nhom_bo_tro')} AS nguoi_day,
              (SELECT group_concat(DISTINCT sc.topic) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS mon,
              (SELECT MIN(a.kind || COALESCE(a.attempt_no, '')) FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
                WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS luot   -- N332: kỹ năng + lượt của bộ (khoá gộp)
         FROM mini_test m JOIN students s ON s.id = m.student_id AND ${HV_DANG_HOC_SQL('s')}
         JOIN enrollments cur ON cur.student_id = s.id AND cur.status = 'active' JOIN classes c ON c.id = cur.class_id
        WHERE ${MINI_TEST_CHO_SQL()} AND ${MINI_TEST_TOI_LUOT_SQL()}   -- N131 (PTA chốt): việc = lần ghi cuối Kết quả PA, hiện từ ngày buổi cuối (ngày Mini Test dự kiến)
          AND NOT EXISTS (SELECT 1 FROM case_interventions ivs JOIN sos_cases sc ON sc.id = ivs.case_id WHERE ivs.nhom_bo_tro = m.nhom_bo_tro AND ${CASE_SAU_THI_SQL('sc', 's.id')})   -- N46
          /* Lưu trữ (chủ SP 26/11, rà #2219), N355 ② "tới khi ghi xong hoặc Head đóng": mọi Case của nhóm bổ trợ đã đóng (không còn Case mở) → hết việc Mini Test, không hiện lại khi Quay lại / Học lại. */
          AND NOT (EXISTS (SELECT 1 FROM case_interventions ivl JOIN sos_cases scl ON scl.id = ivl.case_id WHERE ivl.nhom_bo_tro = m.nhom_bo_tro AND scl.status = 'done')
            AND NOT EXISTS (SELECT 1 FROM case_interventions ivo JOIN sos_cases sco ON sco.id = ivo.case_id WHERE ivo.nhom_bo_tro = m.nhom_bo_tro AND sco.status != 'done'))
        ORDER BY m.han, m.id`,
    today).map((r) => ({ ...r })); }   // chép dòng — dưới gán `m.gv`
  const miniTest = docMiniTest();
  /*
   * TD-VIEC: việc Ý thức (5b) của em chỉ đến người xem khi họ là GVCN lớp em đang học (`gvcnId`) hoặc có `case.approve` (QL, Quản trị) — người không có
   * `case.approve` chỉ đọc em ở lớp mình chủ nhiệm (mọi phân công GVCN `active`, tập cha của GVCN hiệu lực hôm nay); trước đọc mọi em có vi phạm cả hệ thống.
   * Góc nhìn khác Giáo viên bỏ phân công khỏi Principal (`apGocNhin`) nhưng `gvcnId` vẫn theo DB → đọc như cũ.
   */
  function docUngVien() {
    const lopYtQuyen = caseMoTapChaKhiKiem.tat || p.grants.some((g) => g.permissions.has(PERMISSIONS.CASE_APPROVE)) || (p.gocNhin && p.gocNhin !== 'teacher') ? null
      : [...new Set([...p.assignments.filter((x) => x.isCore).map((x) => x.classId), ...lopCnHet30(p, today)])];   // N83: + lớp thôi GVCN trong 30 ngày (việc quá hạn lúc còn giữ)
    /* `chiLop`: việc Ý thức mang `classId` = lớp đang học của em → em ghi danh (đang học / tạm dừng) lớp đó; giao với tập cha quyền. */
    const lopYt = !f.chiLop ? lopYtQuyen : lopYtQuyen ? lopYtQuyen.filter((x) => x === f.chiLop) : [f.chiLop];
    /* TD-VIEC-2: QL / Quản trị "Của tôi" — việc Ý thức chỉ thành của người xem khi họ là GVCN lớp em hoặc lớp chưa có GVCN (`mine` ở 5b) → chỉ đọc em đó. */
    const gvcnLa = xemNguoiKhac && !tatCa && !caseMoTapChaKhiKiem.tat ? { nguoi: p.userId, homNay: today } : undefined;
    return co('khai_bac', 'yt_xu_ly', 'yt_thuc_hien') ? ungVienVaThe({ branchId: f.branchId ?? null, lopIds: lopYt, gvcnLa, ...(lopYt ? { daRoiTu: addDays(today, -30) } : {}) }) : [];   // N83 · N81
  }
  const uv = docUngVien();
  const napPhamVi = () => napTruocPhamVi([...ghiKetQua, ...caseMo, ...xacNhanPa].map((r) => r.eff_student_id)
    .concat(miniTest.map((r) => r.student_id), tatCa ? nxS.map((r) => r.student_id) : [], tatCa ? uv.map((r) => r.id) : []));
  /*
   * Đợt 28b (N437) · lô 3: câu hỏi tiếp theo kết quả pha đọc (người giữ lúc hạn, trạng thái Case, bước của tuyến…) — trước mỗi câu một lượt mạng. Mỗi hàm là CHÍNH hàm
   * các mục dưới gọi; `luc` = tập khoá quá hạn mà hàm người giữ trả kèm.
   */
  const dongGiuKq = [...ghiKetQua, ...paGvCu], dongMiniTestCho = ghiKetQua;
  const { dong: dongPh, giao: phoiHopGiao } = docPhoiHop(), dsCha = docChaSos();   // `phoiHopGiao` (GV-1) = việc Phối hợp SOS đã giao (rời dòng GVCN) — "Tất cả" dựng việc đứng tên người được giao
  const docGiuKq = motLanTinh(() => { const luc = new Set<number>(); return { luc, giu: nguoiGiuKetQua(dongGiuKq.map((r) => ({ id: r.id, topic: r.topic ?? null, nhomBoTro: r.nhom_bo_tro ?? null, classId: r.eff_class_id ?? null, ownerUserId: r.owner_user_id ?? null,
    chuNghi: r.chu_nghi == null ? undefined : !!r.chu_nghi, nguoiDay: nguoiDayPa(r), pa: r, studentId: r.eff_student_id ?? null })), today, luc) }; });   // N83: kỳ quá hạn → người giữ lúc hạn
  const docBoVi = motLanTinh(() => boKetQuaChoMiniTest(dongMiniTestCho, today));   // tính theo từng nhóm bổ trợ: hỏi cả tập trước khi lọc quyền cho cùng kết quả
  const docStCho = motLanTinh(() => sosCaseStateMany(causeCandidates.map((c) => c.id as number)));
  const docGiuPh = motLanTinh(() => nguoiGiuPhoiHop<number | null>(dongPh, today));
  const docGiuCha = motLanTinh(() => nguoiGiuCha(dsCha.map((c) => ({ id: c.attemptId, sid: c.studentId, han: c.han, roi: c.roi, cnGoc: c.cnGoc })), today));   // N219 A3: em rời lớp của lượt
  /* K2-08: "xong / tổng" của dòng SOS = bước của tuyến (cùng `demBuocSos` với khối Tuyến) — một lô, mọi việc chính có thể thành dòng. */
  const docDemSos = motLanTinh(() => demBuocSos(dsCha.filter((c) => (c.conMo || c.phuTrachId != null || c.moTay) && (!f.branchId || bangLop().get(c.classId)?.branchId === f.branchId)).map((c) => c.attemptId)));
  const docGiuMt = motLanTinh(() => { const luc = new Set<number>(); return { luc, giu: nguoiGiuMiniTest(miniTest.map((m) => ({ id: m.id, nhom: m.nhom_bo_tro, lop: m.cur_class_id, owner: m.owner ?? null, nguoiDay: m.nguoi_day ?? null,
    chuNghi: m.chu_nghi == null ? undefined : !!m.chu_nghi, han: m.han, sid: m.student_id })), luc) }; });
  const tinhYtLuc = (trang: ReturnType<typeof trangThaiYThuc>) => nguoiGiuYThuc(new Map(uv.flatMap((r) => { const em = trang.get(r.id); return em ? [[r.id, em] as const] : []; })), today);
  if (caTrang && !f.chiNhom) truoc([docBcPh1 /* Đợt 86: lô 2 còn dở mỗi chuỗi này thì đi tiếp cùng lô 3 */, napPhamVi, docGiuKq, docBoVi, docStCho, docGiuPh, docGiuCha, docDemSos, docGiuMt, docGiaoYt, () => tinhYtLuc(trangThaiYThuc([...new Set([...uv, ...docEmMoi()].map((r) => r.id as number))], today)), docNhanCase,
    ...(dsCha.length ? [nguoiGiuVai, nguoiVai, vaiTvvConHieuLuc] : []), ...(f.doc ?? [])]);   // bước của tuyến Phối hợp cần ba bảng vai
  if (nhomLop) truoc([napPhamVi, docGiuPh, docGiuCha, docDemSos, docGiaoYt, () => tinhYtLuc(trangThaiYThuc([...new Set([...uv, ...docEmMoi()].map((r) => r.id as number))], today)), ...(dsCha.length ? [nguoiGiuVai, nguoiVai, vaiTvvConHieuLuc] : [])]);
  napPhamVi();
  /* PR-PA (§8): người giữ việc — cùng hàm với chỉ số `pa-can-cap-nhat` và quyền ghi; tính một lần cho mọi dòng. */
  const { giu, luc: giuLucHan } = docGiuKq();   // N85: `luc` = kỳ quá hạn người giữ lúc hạn ≠ người hôm nay
  /* N71 2b': trong hạn GV cũ (Người dạy ≠ người giữ việc — cùng `gvCu` của bảng kỹ năng) → dòng thuộc GV cũ, không thành việc của chủ Case mới cùng lúc. */
  paGvCu = paGvCu.filter((r) => giu.get(r.id) !== r.performer_user_id);
  const giaHanGvCu = new Set(paGvCu.map((r) => r.id as number));
  ghiKetQua = ghiKetQua.filter((r) => !giaHanGvCu.has(r.id));
  for (const r of ghiKetQua) r.owner_id = giu.get(r.id) ?? null;
  const duocThay = ghiKetQua.filter((iv) => {
    if (f.branchId && iv.eff_branch_id !== f.branchId) return false;
    /* PR-S5F-b: lọc rẻ trước (việc của mình · lớp mình dạy · QL quá hạn), quyền sau — tính từ cột đã JOIN, không đọc lại từng Case. */
    const mine = iv.owner_id === p.userId || (laThay.has(iv.case_id) && iv.owner_id === matVai.get(iv.case_id)?.nguoiCu);   // N219 A2: Head làm thay
    if (mine) return true;   // PR-PA (§8): người giữ việc luôn thấy dòng của mình (không mồ côi)
    if (!tatCa && giuLucHan.has(iv.id)) return false;   // N85 (PTA 01/12): kỳ quá hạn của GV cũ (N83) không vào "Của tôi" GV lớp mới
    if (iv.kind === 'bo_tro_mien_phi' && iv.performer_user_id === p.userId) return true;   // GV-CU-BO-TRO: Người dạy môn kia của nhóm — theo dõi + làm thay
    /* OV-11c (CV-8, Q6): "Của GV" có MỌI việc Kết quả PA của GV (cả chưa quá hạn) — cùng tập với "Của một GV" (`viecCuaNguoi`). */
    const qlCuaGv = tatCa && can(p, PERMISSIONS.CASE_APPROVE, { classId: iv.eff_class_id, studentId: iv.eff_student_id });
    if (!teachesClass(p, iv.eff_class_id) && !qlCuaGv) return false;
    return iv.kind === 'bo_tro' || iv.kind === 'bo_tro_mien_phi'   // GV-CU-BO-TRO: miễn phí cũng theo `quyenBoTro` (GVCN lớp mới theo dõi + làm thay)
      ? quyenBoTro(p, { ...iv, ctx: { classId: iv.eff_class_id ?? null, studentId: iv.eff_student_id ?? null, topic: iv.topic ?? null } })
      : can(p, PERMISSIONS.SOS_EDIT, { classId: iv.eff_class_id, studentId: iv.eff_student_id, skill: iv.topic ?? undefined });
  });
  /* Đợt 11 · Việc 7: mỗi PA một dòng (không gộp nhóm bổ trợ) — cùng tập với chỉ số `pa-can-cap-nhat`. */
  const boVi = docBoVi();
  for (const iv of duocThay.filter((r) => !boVi(r))) {   // OV-11c (CV-4): lần ghi cuối + Mini Test chờ → chỉ dòng Ghi Mini Test
    const { han, ky } = kyKqPaHieuLuc(iv, today);   // N90: kỳ quá 30 ngày → kỳ kế theo lịch kỳ PA (việc không biến)
    const u = urgencyOf(han, today);
    const thay = laThay.has(iv.case_id) && iv.owner_id === matVai.get(iv.case_id)?.nguoiCu && iv.owner_id !== p.userId;
    const mine = iv.owner_id === p.userId || thay;
    reviewedCases.add(iv.case_id);
    /* PR-SOS (T22, M-17): PA theo quy chế chạm mốc → "Ghi kết quả cuối" (PA thường không có mốc — Q28-4). */
    const tuanCuoi = laLanGhiCuoi({ preset: iv.preset === 1, followupDue: iv.followup_due ?? null, actionDue: han, duocThay: conNoCuoi(iv), mienPhi: iv.kind === 'bo_tro_mien_phi' }, today);
    const tenPa = tenPaCua(iv);
    chuPa.set(`action:${iv.id}`, iv.description);
    items.push({
      key: `action:${iv.id}`, group: 'ghi_ket_qua_pa', urgency: u, paId: iv.id, ...(thay ? { thayCho: matVai.get(iv.case_id)!.ten } : {}),
      studentId: iv.eff_student_id, studentName: iv.full_name ?? 'Học viên',
      classId: iv.eff_class_id ?? null, classCode: iv.class_code ?? null,
      attemptId: iv.attempt_id ?? null, attemptNo: iv.attempt_no ?? null, tuanThi: iv.tuan_thi ?? null,
      caseId: iv.case_id as number, level: levelOf(iv), ...truongCase(iv),
      contextLabel: nhanDot(iv), count: null,
      loaiPa: iv.kind,
      reason: [tenPa, mine ? null : 'chưa ghi'].filter(Boolean).join(' — '),
      tieuDe: tuanCuoi ? `Kết quả cuối · ${tenPa}` : `Ghi kết quả PA${sauCham(iv.topic, ctCua(iv.eff_class_id))}`,
      phu: tuanCuoi ? `Kết quả cuối · ${tenPa}` : duoiKyNang(iv.topic, ctCua(iv.eff_class_id)).trim(),
      actionLabel: tuanCuoi ? 'Kết quả cuối' : 'Ghi kết quả PA',   // EN-e: một việc một tên · UI-CONG-VIEC: động từ "Ghi" (tên thao tác đúng nghĩa)
      /* PR-PA (§8): người giữ việc không xem được hồ sơ HV (vd. chủ Case, lớp mới chưa phân công môn) → Ngăn Case đứng riêng. */
      href: mine && !can(p, PERMISSIONS.STUDENT_VIEW, { studentId: iv.eff_student_id })
        ? duongCaseRieng(iv.case_id, { paId: iv.id, viec: 'ghi-ket-qua' })
        : duongHoSoHocVien(iv.eff_student_id, { caseId: iv.case_id, paId: iv.id, viec: 'ghi-ket-qua' }),
      ownerId: iv.owner_id ?? null,
      owner: iv.owner_id ? null : ((iv.performer_name ?? '').trim() || null),
      mine, due: han, ...kemKy(ky), statusLabel: 'Chờ kết quả',
      /* OV-13b: Công việc mở ghi nhanh ngay dưới dòng (cùng luật với Case / panel một em). */
      /* Góp ý GV 03/12 B: PA Tutor tick được ở lô Kết quả PA (Số buổi đã học + Nội dung chung) khi nháp gọn một dòng (`loTutorDuoc`). */
      ghiNhanh: ghiNhanhDuoc({ kind: iv.kind, soBuoi: iv.so_buoi ?? null, lanCuoi: tuanCuoi }) || loTutorDuoc({ kind: iv.kind, lanCuoi: tuanCuoi }, docNhapKetQua(iv.nhap_tutor)?.buoi),
      /* NHAP-KQ-PA: GV đã lưu nháp kỳ này — chip "Có nháp"; việc vẫn chờ, hạn không đổi. */
      ...(iv.co_nhap ? { coNhap: true } : {}),
      /* GV-CU-BO-TRO: PA bổ trợ miễn phí của Người dạy (GV cũ) — người khác thấy dòng (GVCN lớp mới) đã qua `quyenBoTro` → làm thay được. */
      ...(!mine && iv.kind === 'bo_tro_mien_phi' ? { lamThay: true } : {}),
    });
  }

  /* 2b'. N71: việc "Ghi kết quả PA" của GV cũ (nhánh `paGvCu` của câu 2b) — hạn = thứ Ba tuần sau ngày chuyển; ghi xong hoặc quá hạn → về chủ Case mới như cũ. */
  {
    const daCo = new Set(items.map((x) => x.key));
    for (const iv of paGvCu) {
      const han = hanGvCuTuNgayChuyen(iv.gv_cu_ngay);
      if (today > han || daCo.has(`action:${iv.id}`) || (f.branchId && iv.eff_branch_id !== f.branchId)) continue;
      const mine = iv.performer_user_id === p.userId;
      /* "Tất cả": việc của GV khác chỉ khi người xem quản lý em (như "Của GV" của Ghi kết quả PA ở 2b). */
      if (!mine && !can(p, PERMISSIONS.CASE_APPROVE, { classId: iv.eff_class_id, studentId: iv.eff_student_id })) continue;
      daCo.add(`action:${iv.id}`);
      const tenPa = tenPaCua(iv);
      chuPa.set(`action:${iv.id}`, iv.description);
      items.push({
        key: `action:${iv.id}`, group: 'ghi_ket_qua_pa', urgency: urgencyOf(han, today), paId: iv.id,
        studentId: iv.eff_student_id, studentName: iv.full_name ?? 'Học viên', classId: iv.eff_class_id ?? null, classCode: iv.class_code ?? null,
        attemptId: iv.attempt_id ?? null, attemptNo: iv.attempt_no ?? null, tuanThi: iv.tuan_thi ?? null, caseId: iv.case_id as number, level: levelOf(iv), ...truongCase(iv),
        contextLabel: nhanDot(iv), count: null,
        reason: tenPa, loaiPa: iv.kind,
        tieuDe: `Ghi kết quả PA${sauCham(iv.topic, ctCua(iv.eff_class_id))}`, phu: duoiKyNang(iv.topic, ctCua(iv.eff_class_id)).trim(), actionLabel: 'Ghi kết quả PA',
        href: can(p, PERMISSIONS.STUDENT_VIEW, { studentId: iv.eff_student_id })
          ? duongHoSoHocVien(iv.eff_student_id, { caseId: iv.case_id, paId: iv.id, viec: 'ghi-ket-qua' })
          : duongCaseRieng(iv.case_id, { paId: iv.id, viec: 'ghi-ket-qua' }),
        ownerId: iv.performer_user_id, owner: null, mine, due: han, statusLabel: 'Chờ kết quả',
      });
    }
  }

  // ------------------------------------------------- 2d. PR-LCb: Chốt lộ trình (một việc mỗi lớp thường, Quản lý) — cùng hàm với chỉ số `lop-chua-chot-len-ft`
  /*
   * Thay hai việc "Chốt lên FT" (trước tuần Final) và "Chuyển tiếp lớp" (từ tuần Final): MỘT việc từ thứ Hai tuần trước Final (N20) tới khi mọi em đang học
   * có quyết định chuyển lớp; qua hạn vẫn còn, đỏ. Việc của cả lớp, không gán người phụ trách — nhưng là việc CỦA người xem (`mine`), vì `lopChoChotLoTrinh`
   * chỉ trả lớp người xem chốt được (`class.edit` = quyền ra lệnh): badge, "Của tôi · Quá hạn" đếm như Xét lại lộ trình (P1 G5-01, rà 11/11).
   */
  /* PR-21b: gợi ý tập lớp cho tiến độ lớp + đợt Báo cáo PH — Chốt lộ trình (lớp thường đang mở), Báo cáo PH của người xem (lớp phân công, cả lớp đã rời):
     nơi đọc đầu tiên đọc cả tập một câu, nơi sau đọc bộ nhớ (trước: mỗi nơi một câu, tập lớp chồng nhau); không nơi nào cần thì 0 câu. */
  function goiYLopBc() {
    datGoiY('lop-bc', [...[...lopDayDu().values()].filter((c) => c.status === 'active' && c.is_fast_track === 0 && (!f.branchId || c.branch_id === f.branchId)).map((c) => c.id as number),
      ...p.assignments.map((a) => a.classId), ...(p.lopPcHet ?? [])]);
  }
  if (co('chot_len_ft') && co('bao_cao_ph')) goiYLopBc();
  const lopChot = co('chot_len_ft') ? [...lopChoChotLoTrinh(p, f.branchId ?? null, today)] : [];
  /* N287: được giao mà không có quyền chốt ở lớp đó → vẫn thấy việc của mình (quyền chốt giữ nguyên ở đường ghi). */
  if (co('chot_len_ft')) for (const g of giaoChoNguoi(p.userId, 'chot_lo_trinh')) {
    if (lopChot.some((x) => x.classId === g.id) || (f.branchId && g.cn !== f.branchId)) continue;
    const x = lopChotLoTrinhMo(g.id, today);
    if (x) lopChot.push(x);
  }
  for (const x of lopChot) {
    const minh = giuQl(cnLop(x.classId));
    /* LPB-1 (N73 ⑤): việc đã giao (người có quyền chốt) rời dòng Head; hạn đặt tay thắng hạn N20. */
    const giao = chuKhung(p, tatCa, 'chot_lo_trinh', x.classId, minh || tatCa ? { ownerId: minh ? p.userId : headCua(cnLop(x.classId)), mine: minh } : null);   // N74: người khác thấy tên Head (`headCua`)
    if (!giao) continue;
    const chu = chuViecChotLoTrinh(x);
    const hanCl = giao.han ?? x.han;
    items.push({
      key: `chotft:${x.classId}`, group: 'chot_len_ft', urgency: urgencyOf(hanCl, today),
      studentId: null, studentName: `Lớp ${x.code}`, classId: x.classId, classCode: x.code,
      /* N126 ⑭ (mockup b6): chi tiết trống — chỉ nêu ngoại lệ "chờ duyệt đề xuất"; số HV ở cột HV, tiến độ ở dòng phụ panel. */
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: chu.split(' · ').filter((c) => c.includes('chờ duyệt')).join(' · '), count: x.chuaLenh, emIds: x.emIds, tenHv: x.tenHv,
      reason: chu,
      tieuDe: `Chốt lộ trình · ${x.code}`, actionLabel: 'Cuối khoá ›',
      href: `/hoc-vien/lop/${x.classId}?xem=cuoi-khoa`,
      ownerId: giao.ownerId, owner: null, mine: giao.mine, due: hanCl, statusLabel: 'Chưa chốt',
      ...(giao.giaoBoi ? { giaoBoi: giao.giaoBoi } : {}), khungViec: { loai: 'chot_lo_trinh', id: x.classId },
    });
  }

  // ------------------------------------------------- 2e. bàn giao (PR-CT, Q30-2): GVCN một việc mỗi lớp nguồn, GVBM một việc mỗi (lớp, môn)
  /* OV-11c (CV-8, Q6): "Của GV" có Bàn giao của MỌI GV trong phạm vi — cùng hàm với "Của một GV" (`viecBanGiao` một lần cho mọi người). */
  /* LPB-1 (N73 ⑤): việc đã giao (GVCN theo lớp · GVBM theo lớp × môn) đứng tên người được giao — `viecBanGiao` tính sẵn (`userId`, `giaoBoi`, `han`). */
  function docBanGiao() { return tatCa
    ? viecBanGiao(null, f.branchId, f.chiLop).filter((v) => v.userId === p.userId || can(p, PERMISSIONS.CASE_APPROVE, { classId: v.lopId }))
    : viecBanGiao(p.userId, f.branchId, f.chiLop); }
  for (const v of !co('ban_giao') ? [] : docBanGiao()) {
    const han = v.han || null;
    const chung = {
      group: 'ban_giao' as const, urgency: urgencyOf(han, today), studentId: null, studentName: `Lớp ${v.code}`, classId: v.lopId, classCode: v.code,
      attemptId: null, attemptNo: null, caseId: null, level: null, ownerId: v.userId, owner: null, mine: v.userId === p.userId, due: han, emIds: v.emIds, tenHv: v.tenHv,
      ...(v.giaoBoi ? { giaoBoi: v.giaoBoi } : {}),
      khungViec: v.loai === 'gvcn' ? { loai: 'ban_giao' as const, id: v.lopId } : { loai: 'ban_giao_mon' as const, id: v.khungId ?? null },
    };
    if (v.loai === 'gvcn') {
      items.push({
        ...chung, key: `ban_giao:${v.lopId}`, count: v.n,
        /* N126 ⑩ (mockup b6): chi tiết "→ {lớp đích}" — tiến độ "a/b HV đã xác nhận" chỉ ở dòng phụ đầu panel. */
        contextLabel: v.dich ? `→ ${v.dich}` : `${v.n} HV`,
        reason: `${v.n - v.daXacNhan} HV chưa xác nhận bàn giao`,
        tieuDe: v.motEm ? `Bàn giao ${v.motEm.ten}${v.motEm.lopDich ? ` → ${v.motEm.lopDich}` : ''}` : `Bàn giao ${v.n} HV · ${v.code}`,
        actionLabel: 'Bàn giao', href: `/hoc-vien/lop/${v.lopId}?viec=ban-giao`, statusLabel: 'Chờ bàn giao',
      });
    } else {
      items.push({
        ...chung, key: `ban_giao_mon:${v.lopId}:${v.mon}`, count: v.tung ? v.emIds.length : v.n - v.daGhi,   // #8: việc gộp nhiều môn — số EM khác nhau
        /* N126 ⑩ (mockup b6): "→ {lớp đích}" + ô kỹ năng [R] [W] — không chữ "môn", không số từng môn (ở dòng phụ panel). */
        contextLabel: v.dich ? `→ ${v.dich}` : `${v.n - v.daGhi} HV`, kyNang: kyHieuKyNang(ctCua(v.lopId), ...v.mon.split(',')),   // rà #2545 ①: một bộ ô L · R · W · G · S (CV-M1)
        /* #8: việc gộp nhiều môn — số EM còn thiếu ít nhất một môn (số từng môn ở contextLabel), cùng mẫu câu một môn. */
        reason: `${v.tung ? v.emIds.length : v.n - v.daGhi} HV chưa có câu bàn giao môn ${v.monNgan}`,
        /* B3-08: môn ghép ", " trong tên (dòng tách tên theo " · " — "W1 · W2" bị tách thành mẩu rời). */
        tieuDe: v.motEm ? `Bàn giao môn ${v.monNgan.replaceAll(' · ', ', ')} · ${v.motEm.ten}${v.motEm.lopDich ? ` → ${v.motEm.lopDich}` : ''}` : `Bàn giao môn ${v.monNgan.replaceAll(' · ', ', ')} · ${v.code}`, actionLabel: `Bàn giao môn ${v.monNgan}`,
        href: `/hoc-vien/lop/${v.lopId}?viec=ban-giao&mon=${v.mon.split(',').map(encodeURIComponent).join(',')}`, statusLabel: 'Chờ bàn giao',
      });
    }
  }
  /* PR-B: bàn giao khi đổi GV — một việc mỗi (lớp, GV cũ, hiệu lực); việc không người viết (GV cũ và GVCN đều nghỉ) → QL chi nhánh. */
  function docBanGiaoGv() { return viecBanGiaoGv(tatCa ? null : p.userId, f.branchId); }
  for (const v of !co('ban_giao') ? [] : docBanGiaoGv()
    .filter((v) => v.userId === p.userId || ((tatCa || v.userId === null) && can(p, PERMISSIONS.CASE_APPROVE, { classId: v.lopId })))) {
    items.push({
      group: 'ban_giao' as const, urgency: urgencyOf(v.han, today), studentId: null, studentName: `Lớp ${v.code}`, classId: v.lopId, classCode: v.code,
      attemptId: null, attemptNo: null, caseId: null, level: null, ownerId: v.userId, owner: null, mine: v.userId === p.userId, due: v.han, emIds: v.emIds, tenHv: v.tenHv,
      key: `ban_giao_gv:${v.id}`, count: v.tong - v.du, ...(v.giaoBoi ? { giaoBoi: v.giaoBoi } : {}), khungViec: { loai: 'ban_giao_gv' as const, id: v.id },
      contextLabel: `cho ${v.nguoiMoi} · ${v.du}/${v.tong} HV`, kyNang: v.kyNang, reason: `${v.tong - v.du} HV chưa đủ góp ý bàn giao`,
      tieuDe: `Bàn giao ${v.code} · ${v.monNgan.join(', ')}`, actionLabel: 'Bàn giao',
      href: `/hoc-vien/lop/${v.lopId}?viec=ban-giao-gv&id=${v.id}`, statusLabel: 'Chờ bàn giao',
    });
  }

  // ------------------------------------------------- 4. vấn đề mở mà chưa có phương án nào
  /*
   * ĐỀ XUẤT PHƯƠNG ÁN là việc của người DẠY em, hoặc của Quản lý. Admin chi nhánh ghi hộ
   * được việc CS gọi phụ huynh nên vẫn có `sos.edit`, nhưng giao cho văn phòng năm dòng
   * "đề xuất phương án hỗ trợ" là giao một việc họ không có căn cứ chuyên môn để làm —
   * đúng kiểu danh sách việc mà người nhận chỉ biết bỏ qua.
   */
  /* Rà soát 03/12 (N83): quyền theo lớp ĐANG HỌC (`lop_quyen` — như panel / `loadCase`); lớp của lượt chỉ để hiển thị. */
  const themPaO = (u: Principal, c: any, lop: number | null) => can(u, PERMISSIONS.SOS_EDIT, { classId: lop, studentId: c.eff_student_id, skill: c.topic ?? undefined })
    && (teachesClass(u, lop) || can(u, PERMISSIONS.CASE_APPROVE, { classId: lop, studentId: c.eff_student_id }));
  /* N219 A2 (quyền đi cùng việc, thay N140 chỉ Case đang giữ): chủ Case thêm PA khi còn vai ở chi nhánh (cùng `suaDuocCase` của máy chủ). */
  /* rà A2 (4): lớp em đang học KHÔNG có GV đúng kỹ năng (GVCN dự phòng là chủ Case kỹ năng) → việc vẫn ở chủ Case, như máy chủ (`giuViec` SOS_EDIT). Đọc lười, 0 câu (phân công đã nạp). */
  let pcKn: Map<string, unknown> | undefined;
  const coGvKn = (c: any) => { if (!c.topic || c.topic === 'tong_hop' || c.lop_quyen == null) return true;
    pcKn ??= phanCongDangHieuLuc([...new Set(caseRows.map((x: any) => x.lop_quyen).filter((x: any) => x != null))], today);
    return pcKn.has(`${c.lop_quyen}|${c.topic}`) || ((c.topic === 'writing1' || c.topic === 'writing2') && pcKn.has(`${c.lop_quyen}|writing`)); };
  const coTheThemPa = (u: Principal, c: any) => themPaO(u, c, c.lop_quyen)
    || (u.userId === c.owner_user_id && coVaiPhu(u, PERMISSIONS.SOS_EDIT, { classId: c.lop_quyen, studentId: c.eff_student_id })
      /* đang giữ Case hoặc đã dạy đúng kỹ năng cho em (C02 của `giuViec`) — GVCN dự phòng giữ Case kỹ năng khác không nhận việc (VN3-2) */
      && (!!c.cho_chuyen || !coGvKn(c) || can(u, PERMISSIONS.CASE_CLOSE, { classId: c.lop_quyen, studentId: c.eff_student_id,
        skill: c.topic === 'tong_hop' ? undefined : c.topic ?? undefined, nguoiGiu: c.owner_user_id })));
  /* PR-VN3 (KV): người làm = chủ Case nếu chính họ thêm được PA (cùng `coTheThemPa`); không thì Quản lý của chi nhánh — chủ Case là GVCN dự phòng (lớp FT chưa
     phân công GVBM kỹ năng) không thấy dòng "Thêm PA" nên Nhắc 404. */
  const nguoiCoQuyen = new Map<number, Principal | null>(), qlChiNhanh = new Map<number, number | null>();
  /* OV-11c: nạp quyền các chủ Case MỘT câu cho cả lô (trước: một câu mỗi người) — dùng cho Thêm PA và "Của GV" (Xác nhận nguyên nhân / PA). */
  /** Chưa có PA, hoặc mọi PA đã xong mà Case còn phải có PA (Đợt 62b, `HET_PA_SQL`). */
  const thieuPa = (c: any): boolean => !c.iv_count || !!c.het_pa;
  const napChu = (ids: readonly (number | null | undefined)[]) => {
    if (!nguoiCoQuyen.has(p.userId)) nguoiCoQuyen.set(p.userId, p);   // chính người xem: không hỏi lại
    const thieu = [...new Set(ids.filter((x): x is number => typeof x === 'number' && !nguoiCoQuyen.has(x)))];
    for (let i = 0; i < thieu.length; i += 400) {
      const lo = thieu.slice(i, i + 400);
      const co = new Map((conn.prepare(`SELECT ${COT_PRINCIPAL} FROM users u WHERE u.id IN (${lo.map(() => '?').join(',')})`).all(...lo) as any[])
        .map((r) => [r.u_id as number, principalTuDong(r)]));
      for (const id of lo) nguoiCoQuyen.set(id, co.get(id) ?? null);
    }
  };
  napChu([...caseRows.filter((c) => thieuPa(c) && !reviewedCases.has(c.id) && (!f.branchId || c.eff_branch_id === f.branchId) && coTheThemPa(p, c)),
    ...(tatCa ? [...causeCandidates, ...xacNhanPa] : [])].map((c) => c.owner_user_id));
  const nguoiLamThemPa = (c: any): number | null => {
    const o = (c.owner_user_id ?? null) as number | null;
    if (o === null || o === p.userId) return o;
    if (!nguoiCoQuyen.has(o)) napChu([o]);
    if (nguoiCoQuyen.get(o) && coTheThemPa(nguoiCoQuyen.get(o)!, c)) return o;
    const b = c.eff_branch_id as number | null;
    if (b === null) return o;
    if (!qlChiNhanh.has(b)) {
      qlChiNhanh.set(b, (conn.prepare(
        `SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
          WHERE r.key = 'manager' AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 1`,
      ).get(b) as any)?.user_id ?? null);
    }
    const ql = qlChiNhanh.get(b) ?? null;
    if (ql !== null) napChu([ql]);
    return ql !== null && nguoiCoQuyen.get(ql) && coTheThemPa(nguoiCoQuyen.get(ql)!, c) ? ql : o;   // QL không đủ quyền ở lớp này thì giữ chủ Case, không giao vào ngõ cụt
  };
  for (const c of caseRows) {
    if (f.branchId && c.eff_branch_id !== f.branchId) continue;
    if (!thieuPa(c) || reviewedCases.has(c.id)) continue;
    if (c.owner_user_id == null) continue;   // CV-LOI (CV-08, 9.2-10): Case chưa có người — một dòng "Phân công GV …" cho QL (mục 5), GV không thấy
    // Quyền GHI NHẬN xử lý, không phải quyền xem — việc chỉ hiện với người làm được. ĐỀ XUẤT PHƯƠNG ÁN: xem `coTheThemPa`.
    if (!coTheThemPa(p, c)) continue;

    /*
     * HẠN PHẢI CÓ PHƯƠNG ÁN: Chủ nhật, tối thiểu 4 ngày từ ngày tạo Case (N479). Case tạo trước ngày lên bản theo mức độ
     * (`soNgayHanXacNhan`: Gấp / SOS 3 3 ngày, còn lại 5 ngày, tính cả ngày đầu). Chỉ áp cho Case học thuật.
     */
    const deadline = hanThemPa(c);   // OV-11c (HV-14, Q10): một hàm với hồ sơ HV
    const u = urgencyOf(deadline, today);   // B2: hạn hôm nay = "hôm nay" (badge cần làm ngay) như mọi việc
    const head = caseHeadline({
      summary: c.summary, originKind: c.origin_kind, sosLevel: c.sos_level, attemptNo: c.attempt_no,
      attemptKind: c.attempt_kind ?? null, ...kemTenBai(c.lop_bai, c.attempt_kind, c.attempt_no),
    });
    items.push({
      key: `support:${c.id}`, group: 'no_plan', urgency: u,
      studentId: c.eff_student_id, studentName: c.full_name ?? 'Học viên',
      classId: c.eff_class_id ?? null, classCode: c.class_code ?? null,
      attemptId: c.attempt_id ?? null, attemptNo: c.attempt_no ?? null, tuanThi: c.tuan_thi ?? null,
      caseId: c.id as number, level: levelOf(c), ...truongCase(c),
      reason: head,
      contextLabel: nhanDot(c),
      count: null,
      tieuDe: `Thêm PA học thuật${sauCham(c.topic, ctCua(c.eff_class_id))}`, phu: duoiKyNang(c.topic, ctCua(c.eff_class_id)).trim(),
      actionLabel: 'Thêm PA',
      href: duongHoSoHocVien(c.eff_student_id, { caseId: c.id, viec: 'them-pa' }),   // OV-11c (TQ-5): mở thẳng Case, chế độ Thêm PA
      /* PR-Dọn (Q10): người làm = người phụ trách Case (cùng `support:{caseId}` ở hồ sơ em); Case chưa ai phụ trách thì để trống. */
      ownerId: nguoiLamThemPa(c), owner: null, mine: c.owner_user_id != null && c.owner_user_id === p.userId,
      due: deadline, statusLabel: c.iv_count ? 'Hết PA' : 'Chưa có PA học thuật',
      caseSos: c.origin_kind === 'mock',   // Case từ kết quả Test (cùng luật `cases.ts`); GV/QL tạo tay, chuyển cấp, khai bù → gộp
    });
  }

  // ------------------------------------- 3b. Case TỰ TẠO TỪ SOS: Xác nhận Case (Progress) · Mô tả Case (MT) · Xác nhận PA (S4-2, §3.1d, OV-12c)
  /*
   * MỘT DÒNG MỖI CASE (Xác nhận Case / Mô tả Case) / MỖI PA (xác nhận PA). Hạn = `sos_cases.han_xac_nhan` (`hanXacNhan`: 5 ngày; MT Gấp / SOS 3: 3;
   * Progress cố định 5), hết ngày hạn mới tính quá hạn. Case chờ = `sosCaseStateMany` (đã loại thẻ Không cần theo dõi đang chờ). Case MT mới
   * có nguyên nhân từ nhận xét ngay khi ra đời → chỉ còn Xác nhận PA.
   *
   * AI THẤY: người phụ trách Case (GVBM đúng kỹ năng); "Của GV (nhắc)" liệt kê dòng của GV cho Quản lý. Em Tạm dừng không sinh dòng (K3-41).
   * Mọi trường hợp đều kiểm đúng quyền sửa Case theo kỹ năng (C02).
   */
  /* OV-12c: MỘT định nghĩa (`sosCaseStateMany`) — Progress chờ "Xác nhận Case", MT chờ "Mô tả Case"; thẻ Không cần theo dõi đang chờ thì không. */
  const stCho = docStCho();
  const dongCase = (c: any, loai: 'cause' | 'ghi_nhan_xet' | 'xac_nhan_pa') => {
    if (f.branchId && c.eff_branch_id !== f.branchId) return;
    /* PR-64 (a8, chủ SP 17/12): "Xác nhận Case" Progress — chỉ người sửa được Case (GVCN không dạy kỹ năng đó thì không; cùng luật `coTheXacNhanCase`). */
    /* Rà soát 03/12 (N83): CÙNG hàm panel / máy chủ (`suaDuocCase` theo lớp đang học, `coTheXacNhanCase`) — trước tính theo lớp của LƯỢT: Case từ lượt lớp cũ
       sau khi em chuyển hiện ở "Của tôi" GV cũ mà panel không cho làm, hoặc mất người giữ. */
    /* N219 A2: chủ Case làm được Case mình giữ (`suaDuocCase` — quyền đi cùng việc, cùng panel / máy chủ); Case sinh sau ngày chuyển thuộc người giữ phần đó ở
       lớp của lượt (`phanCongCuaLuot`). */
    const lamDuoc = (x: Principal) => suaDuocCase(x, { id: c.id, class_id: c.lop_quyen, eff_student_id: c.eff_student_id, topic: c.topic, owner_user_id: c.owner_user_id });
    if (!lamDuoc(p)) return;
    if (c.owner_user_id == null) return;   // CV-LOI (CV-08): Case chưa có người — chỉ dòng "Phân công GV …" (mục 5)
    const u = urgencyOf(c.due ?? null, today);
    const mine = c.owner_user_id === p.userId;
    /*
     * PR-DUYET (K1-57) + PR-SOS (K5-05): QL không có dòng này ở "Của tôi" — quá hạn thì nó là thẻ Báo QL ở hộp Chờ duyệt. "Của GV (nhắc)"
     * (`nguoi=tat-ca`) liệt kê dòng của GV kèm tên như mọi nhóm khác.
     */
    const cuaGv = tatCa && can(p, PERMISSIONS.CASE_APPROVE, { classId: c.lop_quyen, studentId: c.eff_student_id });
    if (!mine && !cuaGv) return;
    /* OV-11c (CV-8): chủ Case không còn quyền làm (C02: GVCN không dạy môn đó) — việc không của họ (họ không thấy, Nhắc 404): "Của GV" để trống người giữ. */
    const chu_ = c.owner_user_id ?? null;
    const chuLamDuoc = mine || chu_ === null || (() => { const x = nguoiCoQuyen.get(chu_); return !!x && lamDuoc(x); })();
    const laThuong = lopCua(c.eff_class_id)?.mode === 'ratio';
    /* T58/MH2: lớp thường nói tên môn ngắn (G+V, P) và "chưa đạt" — không "dưới kỳ vọng". */
    /* OV-11c (CV-17a): tên môn ĐỦ ở mọi khung ("Listening", "Grammar + Vocabulary") — cùng tên với "Thêm PA học thuật …". */
    const skillLabel = c.topic ? caseTopicLabel(c.topic, ctCua(c.eff_class_id)) : 'Kỹ năng';
    const hv = c.full_name ?? 'Học viên';
    const kck = c.kck ? ' · KCK' : '';   // OV-9: Case nhẹ — không hạn (`due` null), không đỏ
    const mt = `MT${c.attempt_no ?? ''}`;
    const chu = {
      cause: { key: `cause:${c.id}`, ly: `${skillLabel} ${laThuong ? 'chưa đạt' : 'dưới kỳ vọng'}${kck} — chưa xác nhận Case${kck ? ', không hạn' : ''}`,
        tieuDe: `Xác nhận Case · ${skillLabel}${kck} · ${hv}`, nut: 'Xác nhận Case', tt: 'Chờ xác nhận Case' },
      ghi_nhan_xet: { key: `ghi_nhan_xet:${c.id}`, ly: `${skillLabel} dưới kỳ vọng${kck} — Case chưa có mô tả`,
        tieuDe: `Mô tả Case · ${skillLabel}${kck} · ${mt} · ${hv}`, nut: 'Mô tả Case', tt: 'Chờ mô tả Case' },
      xac_nhan_pa: c.chon_pa === 1
        /* N331: MT mới còn SOS mà HV còn PA đang chạy — GV chọn Chạy thêm · Thay · Giữ (cùng dòng việc, cùng hạn). */
        ? { key: `xnpa:${c.iv_id}`, ly: `${skillLabel} — MT mới còn SOS, chọn PA`, tieuDe: `Chọn PA · ${skillLabel} · ${hv}`, nut: 'Chọn PA', tt: 'Chờ chọn PA' }
        : { key: `xnpa:${c.iv_id}`, ly: `${skillLabel} — PA theo quy chế chưa bắt đầu`,
        tieuDe: `Xác nhận PA · ${skillLabel} · ${hv}`, nut: 'Xác nhận PA', tt: 'Chờ xác nhận PA' },
    }[loai];
    items.push({
      key: chu.key, group: loai, urgency: u, paId: loai === 'xac_nhan_pa' ? c.iv_id : null,
      studentId: c.eff_student_id, studentName: hv,
      classId: c.eff_class_id ?? null, classCode: c.class_code ?? null,
      attemptId: c.attempt_id ?? null, attemptNo: c.attempt_no ?? null,
      caseId: c.id as number, level: levelOf(c), kyNang: kyHieuKyNang(ctCua(c.eff_class_id), c.topic ?? ''), mt: luotGop(c), ...kemTenBai(c.lop_bai, c.attempt_kind, c.attempt_no), loaiPa: loai === 'xac_nhan_pa' ? c.iv_kind : null,
      ...(c.topic === 'writing1' || c.topic === 'writing2' ? { kn: c.topic } : {}),   // PR-49 ⑤: như `truongCase`
      contextLabel: nhanDot(c),
      count: null,
      reason: [chu.ly, mine ? null : 'người phụ trách chưa làm'].filter(Boolean).join(' — '),
      tieuDe: chu.tieuDe, phu: skillLabel,
      actionLabel: chu.nut,
      /* PR-DUYET (K5-12): mở thẳng Ngăn Case — Nhắc lưu đường này vào thông báo, chuông về đúng chỗ. B6: đúng form (+ đúng PA) như Công việc. */
      href: duongHoSoHocVien(c.eff_student_id, loai === 'xac_nhan_pa' ? { caseId: c.id, paId: c.iv_id, viec: 'xac-nhan-pa' }
        : { caseId: c.id, viec: loai === 'cause' ? 'xac-nhan' : 'ghi-nhan-xet' }),
      ownerId: chuLamDuoc ? chu_ : null, owner: null, mine,
      due: c.due ?? null, statusLabel: chu.tt,
      caseSos: true,   // LA_CASE_SOS / PA quy chế — luôn là Case sinh từ SOS
      /* OV-13c (Q4): dòng gộp theo tuần thi + mức SOS; Xác nhận PA cùng lúc cần loại PA, nội dung máy gán, người dạy đã có. */
      tuanThi: c.tuan_thi ?? null, sos: c.sos_level ?? null,
      ...(loai === 'xac_nhan_pa' && c.chon_pa ? { chonPa: true, ...(c.chon_pa === 2 && { paCungLoai: true }) } : {}),
      ...(loai === 'xac_nhan_pa' ? { pa: { kind: c.iv_kind, moTa: c.iv_mo_ta ?? null, nguoiId: c.iv_nguoi_id ?? null, nguoi: c.iv_nguoi ?? null, soBuoi: c.iv_so_buoi ?? null } } : {}),
      /* OV-12c: lượt + kỹ năng của bài Case (Công việc mở Ngăn Case "Mô tả Case"; nơi khác dùng để tới đúng bài). */
      ...(loai === 'ghi_nhan_xet' ? { luot: `mt:${c.attempt_no}`, kn: c.topic ?? undefined } : {}),
    });
  };
  for (const c of causeCandidates) {
    const st = stCho.get(c.id);
    if (st?.awaitingCause) dongCase(c, 'cause');
    else if (st?.choNhanXet) dongCase(c, 'ghi_nhan_xet');
  }
  for (const c of xacNhanPa) dongCase(c, 'xac_nhan_pa');

  /*
   * OV-13k → SV-NX-CASE (plan.md 1.6 N8 ③, chủ SP 23/10): XÁC NHẬN CASE SPEAKING CHẤM CHÉO — người chấm chéo (không phải GV phụ trách S của em) lưu ô S Mock
   * có nhận xét (`cho_phu_trach_xem`) mà em có Case S thật đang mở theo lượt đó → việc của GV phụ trách S lớp (`phanCongDangHieuLuc`), hạn = hạn SOS của Case
   * (`han_xac_nhan`). GV chọn dùng nhận xét chấm chéo làm mô tả, giữ mô tả đang có, hoặc viết mô tả khác (`xacNhanCaseS`) → việc hết. Không có Case → không việc.
   * Thay việc "Xem nhận xét Speaking" (khoá nhóm `xem_nx_s` giữ để bộ lọc / Tổng quan không đổi). Quản lý ở "Tất cả" thấy dòng của GV trong phạm vi.
   */
  if (nxS.length) {
    const gvS = phanCongDangHieuLuc([...new Set(nxS.map((r) => r.class_id as number))], today);
    const caseXnS = new Set<number>();
    for (const r of nxS) {
      caseXnS.add(r.case_id as number);
      const chu_ = gvS.get(`${r.class_id}|speaking`)?.userId ?? null;
      const mine = chu_ === p.userId;
      if (!mine && !(tatCa && can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id, studentId: r.student_id }))) continue;
      const mt = `MT${r.attempt_no}`;
      items.push({
        key: `xem_nx_s:${r.attempt_id}`, group: 'xem_nx_s', urgency: urgencyOf(r.due ?? null, today),
        studentId: r.student_id, studentName: r.full_name, classId: r.class_id, classCode: r.class_code,
        attemptId: r.attempt_id, attemptNo: r.attempt_no, caseId: r.case_id, level: r.sos_level ?? null,
        contextLabel: mt, count: null, kyNang: ['S'], mt: luotGop({ attempt_kind: r.kind, attempt_no: r.attempt_no }), ...(r.sos_level ? { sos: r.sos_level } : {}),
        reason: 'Người chấm chéo đã ghi nhận xét Speaking — chọn mô tả Case',
        tieuDe: `Xác nhận Case · Speaking · ${r.full_name} · ${mt}`, phu: 'Speaking',
        actionLabel: 'Xác nhận Case', href: duongHoSoHocVien(r.student_id, { caseId: r.case_id, viec: 'ghi-nhan-xet' }),
        ownerId: chu_, owner: null, mine, due: r.due ?? null, statusLabel: 'Chờ xác nhận Case',
        caseSos: true,
      });
    }
    /* Một Case một việc: Case S chưa có mô tả mà đang chờ xác nhận nhận xét chấm chéo — bỏ dòng "Mô tả Case" trùng. */
    for (let i = items.length - 1; i >= 0; i -= 1) if (items[i].group === 'ghi_nhan_xet' && caseXnS.has(items[i].caseId as number)) items.splice(i, 1);
  }

  /* 3c. Trao đổi với PH về kết quả Test lớp thường: BAOPH-0 (N72 ⑤) — việc TVV (`viecBaoPhCuaToi`), GVCN / Head thôi giữ. */
  /*
   * PR-VAI-a (K5-10, Q14): PHỐI HỢP SOS là việc thật. Không hạn (P10) — trừ OV-12h: meeting CX / GĐCN hạn 5 ngày từ lúc tạo (`hanPhoiHop`),
   * dòng mang hạn sớm nhất, quá hạn tô như việc khác.
   */
  /* PHOI-HOP-V2 (mockup #1368 K1): một dòng mỗi (lớp × việc) — QL "Tất cả" dựng cho mọi GVCN trong phạm vi, cùng hàm. QL bấm thẳng như GVCN. */
  function lopCnPhoiHop() { return [...new Set(p.assignments
    .filter((a) => a.isCore && a.effectiveFrom <= today && (!a.effectiveTo || a.effectiveTo >= today)).map((a) => a.classId))]; }
  /* PTA 30/11 (N74): lớp đang chạy CHƯA có GVCN → dòng Phối hợp SOS của MỘT Head (`headCua`); "Tất cả" mọi lớp như vậy trong phạm vi. Mọi loại lớp (không chỉ FT):
     việc Phối hợp đi theo lớp em ĐANG học — em rời FT sang lớp thường vẫn còn việc của lượt Mock cũ. Chỉ người có `case.approve` (Head / Quản trị) — GV: 0 câu thêm;
     Head: GVCN các lớp đọc một lần (`gvcnLop`, nhớ trong request). */
  function lopKhongGvcn(): number[] {
    if (!p.grants.some((g) => g.permissions.has(PERMISSIONS.CASE_APPROVE))) return [];
    const coGv = gvcnLop();
    return [...lopDayDu().values()].filter((l) => l.status === 'active' && !coGv.has(l.id) && (!f.branchId || l.branch_id === f.branchId)
      && (tatCa ? can(p, PERMISSIONS.CASE_APPROVE, { classId: l.id }) : giuQl(l.branch_id ?? null))).map((l) => l.id as number);
  }
  /* N83 (PR-B, rà #2505 (3)): "Của tôi" + lớp thôi GVCN trong 30 ngày (việc quá hạn lúc còn giữ) — như việc Ý thức. */
  function tapPhoiHop() { return [...new Set([...(tatCa ? gvcnLop().keys() : [...lopCnPhoiHop(), ...lopCnHet30(p, today)]), ...lopKhongGvcn()])]; }
  const lopToiNay = new Set(tatCa ? [] : [...lopCnPhoiHop(), ...lopKhongGvcn()]);
  /* N83 (PTA 03/12): "Của tôi" thêm em đã CHUYỂN khỏi lớp tôi trong 30 ngày (N81) — việc quá hạn lúc em còn ở lớp tôi vẫn của tôi. "Tất cả" đã thấy em ở lớp đang học. */
  /* N83: em có việc QUÁ HẠN → người giữ = GVCN lớp em học LÚC HẠN (`nguoiGiuPhoiHop` — CÙNG hàm hồ sơ HV); dòng lớp × việc TÁCH theo người giữ: GVCN mới không nhận
     phần quá hạn của GVCN cũ, GVCN cũ thấy và làm được (quyền `lucHanCuaToi`). Bất biến: dòng hiện ⇒ mở + làm được. */
  const giuPh = docGiuPh();
  /*
   * YT-3 (N91 MỘT mô hình, PTA 02/12 — thay PHOI-HOP-V2 "một dòng mỗi lớp × việc"): mỗi việc của GVCN là MỘT việc con `phoi_hop_viec:{id}` (CÙNG dòng / panel khung chung
   * với việc đã giao — `dongViecGiao`), LỒNG dưới việc chính "SOS · {HV}" (`con`) của người giữ việc chính; đếm theo việc con (`donViDem`), không nhân đôi.
   * N83: việc con quá hạn của GVCN cũ (`nguoiLucHan`) đứng riêng ở người cũ (không lồng). Mất "Xác nhận n HV" một lần (N91 bỏ lô — khop-khac).
   */
  const conTheoLuot = new Map<number, WorkItem[]>();
  for (const l of dongPh) {
    if (f.branchId && bangLop().get(l.classId)?.branchId !== f.branchId) continue;
    const chuNay = tatCa ? gvcnLop().get(l.classId) ?? headCua(cnLop(l.classId)) ?? p.userId : lopToiNay.has(l.classId) ? p.userId : null;
    for (const e of l.em) {
      const u = giuPh(l, e, chuNay);
      if (u == null || (!tatCa && u !== p.userId)) continue;
      for (const r of e.viec) {
        const it = { ...dongViecGiao(r, today, u, u === p.userId), count: 1 };   // một HV
        /* N219 A3: việc con lồng dưới việc chính của CÙNG người giữ nếu có (em rời lớp: việc chính cũng ở người đó — `nguoiGiuCha`); không có thì đứng riêng (cuối).
           Đợt 76c: "Tất cả" cũng vậy, kể cả phần của GVCN cũ (N83) — số của từng người bằng số khi mở người đó. */
        (conTheoLuot.get(r.ph_id) ?? conTheoLuot.set(r.ph_id, []).get(r.ph_id)!).push({ ...it, ten: l.ten });
      }
    }
  }
  for (const r of phoiHopGiao) {
    if (r.phu_trach_id === p.userId || (f.branchId && bangLop().get(r.class_id)?.branchId !== f.branchId)) continue;   // của tôi: đã có từ `viecGiaoChoToi`
    items.push(dongViecGiao(r, today, r.phu_trach_id, false));
  }
  /* N91: việc chính "SOS · {HV}" của người giữ (GVCN; lớp không GVCN: MỘT Head); việc con của người giữ lồng trong `con`.
     N206 Q3 (chủ SP 11/12): người giữ hết việc con → việc chính RỜI danh sách đang làm, chỉ ở Đang theo dõi (như khung Chuyển lớp N204 H1) — badge không +1. */
  const giuCha = docGiuCha();
  for (const c of dsCha) {
    if (f.branchId && bangLop().get(c.classId)?.branchId !== f.branchId) continue;
    const goc = giuCha.get(c.attemptId);
    if (goc == null && !c.dang && c.phuTrachId == null) continue;   // lượt lớp cũ không ai giữ (thả) → việc chính ở lớp em đang học
    const chu = c.phuTrachId ?? goc ?? (tatCa ? gvcnLop().get(c.classId) ?? headCua(cnLop(c.classId)) ?? p.userId : lopToiNay.has(c.classId) ? p.userId : null);   // rà PTA (8): CÙNG người giữ với việc con (`chuNay`)
    if (!chu || (!tatCa && chu !== p.userId)) continue;
    const moiCon = conTheoLuot.get(c.attemptId) ?? [], con = moiCon.filter((x) => x.ownerId === chu);
    if (!con.length && c.phuTrachId == null && !c.moTay) continue;   // N206 Q3 (gồm rà PTA (5), N83: việc con còn mở đều của GVCN cũ → GVCN mới không có dòng) · N273 c19: Head đã giao → vẫn là việc của người đó · N295 ⑳: tự mở lại → về danh sách
    conTheoLuot.set(c.attemptId, moiCon.filter((x) => x.ownerId !== chu));
    /* `items` giữ PHẲNG (bất biến GOP-2: dòng phủ đúng mọi việc) — việc con mang `chaSos` = lượt (không gộp lớp × việc), `dungDong` lồng vào việc chính. */
    for (const x of con) items.push({ ...x, chaSos: c.attemptId });
    /* N583 (thay PR-B 5.2): việc chính trễ theo hạn của CHÍNH nó; việc con trễ tính riêng cho người giữ việc con. */
    const quaGio = daQuaHan(c.han, c.gio, today, gioNay());
    const chonBuoc = c.viecChon != null && con.some((x) => x.key === `phoi_hop_viec:${c.viecChon}`);   // N434: chỉ người giữ việc chọn thấy "Chọn bước SOS"
    const urgency = quaGio ? 'overdue' : urgencyOf(c.han, today);
    items.push({
      key: `sos_cha:${c.attemptId}`, group: 'phoi_hop_sos', urgency,
      studentId: c.studentId, studentName: c.ten, classId: c.classId, classCode: lopDayDu().get(c.classId)?.code ?? null,
      attemptId: c.attemptId, attemptNo: c.attemptNo, caseId: null, level: null, contextLabel: [`MT${c.attemptNo}`, c.tuanThi ? tuanLich(c.tuanThi, today) : null].filter(Boolean).join(' · '), count: 1,
      /* YT-3 (mockup v30 b4): nhãn S{n} cạnh tên + "xong / tổng việc con" (web dịch). */ ...(c.sos ? { sos: c.sos } : {}), conTong: c.conTong, conXong: c.conTong - c.conMo, emIds: [c.studentId], emTen: [c.ten],
      reason: c.conMo ? 'Việc con đang chạy' : 'Mọi việc con đã xong',
      tieuDe: `${chonBuoc ? 'Chọn bước SOS' : 'SOS'} · ${c.ten}`, ...(chonBuoc ? { chonBuoc: true as const } : {}), actionLabel: 'Mở',
      href: duongHoSoHocVien(c.studentId, { tab: 'y-thuc', sub: 'phoi-hop' }),
      ...(c.phuTrachId === p.userId ? { giaoToi: true as const } : {}),
      ownerId: chu ?? null, owner: null, mine: chu === p.userId, due: c.han, ...(c.gio ? { gio: c.gio } : {}),   // rà PTA (6): hạn của CHÍNH việc chính — cờ Khẩn (`viec_khan_dong` lưu kèm hạn) không mất khi một việc con xong
      statusLabel: c.conMo ? 'Việc con đang chạy' : 'Mọi việc con đã xong',
    });
  }
  const dongSos = items.filter((i) => i.key.startsWith('sos_cha:'));
  if (dongSos.length) {
    const dem = docDemSos();
    for (const i of dongSos) { const d = dem.get(i.attemptId!); if (d) { i.conTong = d.tong; i.conXong = d.xong; } }
  }
  /* Việc con mà việc chính đã Hoàn thành tay (N86: việc con còn mở giữ nguyên) — đứng riêng. */
  for (const ds of conTheoLuot.values()) items.push(...ds);
  /* N585: việc con mang mức SOS của lượt (đứng riêng ở danh sách của người giữ khác việc chính) — bản đã đọc cho việc chính. */
  const mucLuot = new Map(dsCha.map((c) => [c.attemptId, c.sos]));
  for (const i of items) if (!i.sos && i.key.startsWith('phoi_hop_viec:')) i.sos = mucLuot.get(i.attemptId!) || undefined;
  /*
   * PR-LT2b (K5 §3 #10): Ghi Mini Test — hết khi đã ghi; em Tạm dừng ẩn (T65). PR-CT2 (§8): người làm = người giữ việc của nhóm (`nguoiGiuMiniTest` — GVCN lớp em
   * ĐANG học; không có → chủ Case), không còn là Người dạy (GV cũ ở lớp của bài Final). Không ai giữ → GVCN lớp đang học.
   */
  const { giu: giuMt, luc: mtLucHan } = docGiuMt();   // N85: `luc` = Mini Test quá hạn của GVCN cũ — không vào "Của tôi" GVCN mới
  for (const m of miniTest) {
    m.gv = giuMt.get(m.id) ?? null;
    if (f.branchId && m.branch_id !== f.branchId) continue;
    const mine = m.gv ? m.gv === p.userId : isCoreTeacherOf(p, m.cur_class_id, today);
    const cuaGv = tatCa && can(p, PERMISSIONS.CASE_APPROVE, { classId: m.cur_class_id, studentId: m.student_id });
    /* GV-CU-BO-TRO: MỘT bài, một người giữ (PA giữ Mini Test); GVCN lớp mới theo dõi + làm thay. Người dạy PA khác của bộ có dòng Kết quả PA của mình (Việc 7). */
    const theoDoi = !mine && isCoreTeacherOf(p, m.cur_class_id, today) && !mtLucHan.has(m.id);
    if (!mine && !cuaGv && !theoDoi) continue;
    items.push({
      key: `minitest:${m.id}`, group: 'mini_test', urgency: urgencyOf(m.han, today), paId: m.pa_id ?? null,
      studentId: m.student_id, studentName: m.full_name ?? 'Học viên',
      classId: m.cur_class_id, classCode: m.class_code ?? null,
      attemptId: null, attemptNo: null, caseId: m.case_id ?? null, level: null,
      contextLabel: 'Bổ trợ miễn phí', count: null, kyNang: kyHieuKyNang(ctCua(m.cur_class_id), ...String(m.mon ?? '').split(',')), mt: m.luot ?? null, loaiPa: 'bo_tro_mien_phi',
      reason: 'HV đã học bổ trợ miễn phí — ghi Kết quả PA lần cuối kèm Mini Test (số câu đúng / tổng). Đạt thì Case tự hoàn thành.',
      tieuDe: `Kết quả PA · ${m.full_name ?? 'Học viên'}`,   // N131: một tên việc Kết quả PA (không "Ghi Mini Test")
      actionLabel: 'Kết quả PA',
      href: duongHoSoHocVien(m.student_id, { caseId: m.case_id ?? undefined, paId: m.pa_id ?? undefined, viec: 'ghi-ket-qua' }),
      ownerId: m.gv ?? null, owner: null, mine,
      due: m.han, statusLabel: 'Chờ kết quả cuối',
      ...(theoDoi ? { lamThay: true } : {}),
    });
  }
  /* 4. XEP-MT-NHAC (chủ SP 07/11): bỏ việc "Chốt tuần MT" (lượt chưa tuần) — máy đã tự xếp; lộ trình thiếu MT nhắc qua việc
     "Xếp lịch MTn" (`moc:`) và chip "Chưa đủ MT" (`thieuMt`). */

  /* L6 / 2.3 (chủ SP 13/11): việc "Điền Target" BỎ khỏi GVCN (GVCN không sửa được Target, chỉ đề xuất) — Target thiếu nằm trong việc TVV "Bổ sung hồ sơ
     thiếu" (`viecHoSoTvv`, em chưa có TVV → QL); GVCN thấy nhắc "Em chưa có Target" + "Đề xuất sửa" ở hồ sơ em (không vào số việc). */

  /* SV-TVV-VIEC: hai việc không hạn của TVV (em chưa có TVV → QL chi nhánh) — Chốt ngày thi · Bổ sung hồ sơ thiếu (một dòng tổng). */
  /*
   * LG-3: việc GV "Báo cáo PH" — người có phân công phần phải viết (QL / Admin / TVV không phân công thì không có việc). "Tất cả" của QL / QT: việc của mọi GV
   * ở lớp trong phạm vi (như Bàn giao GVBM) — "Của GV" = "Của một GV" (OV11c-3). Phân công đọc một câu (`phanCongDangHoatDong`, nhớ theo request).
   * Mốc bật (`demo_config`, migrate ghi một lần = ngày deploy; đọc qua bộ nhớ cấu hình): đợt có hạn trước mốc không sinh việc; thiếu mốc = hôm nay.
   */
  function docBcPh() {
    /* N83: + lớp GV đã rời (`lopPcHet`) — việc phần mình của đợt mình nhập (`nguoiPhanDot`). "Tất cả": mọi người nhập ở lớp trong phạm vi (cả GV cũ). */
    const nguoi = new Map<number, { userId: number; assignments: Principal['assignments']; lopCu?: readonly number[] }>([[p.userId, { userId: p.userId, assignments: p.assignments, lopCu: p.lopPcHet }]]);
    const lopTatCa = new Set<number>();
    if (tatCa) {
      for (const a of phanCongDangHoatDong()) {
        if (a.userId === p.userId || (f.branchId != null && a.branchId !== f.branchId) || !can(p, PERMISSIONS.CASE_APPROVE, { classId: a.classId })) continue;
        lopTatCa.add(a.classId);
        const n = nguoi.get(a.userId) ?? { userId: a.userId, assignments: [] };
        n.assignments.push({ id: a.id, classId: a.classId, skill: a.skill, isCore: a.isCore, effectiveFrom: a.effectiveFrom, effectiveTo: a.effectiveTo });
        nguoi.set(a.userId, n);
      }
    }
    return viecBaoCaoPhGv([...nguoi.values()], today, getConfig(KHOA_MOC_BC_PH_VIEC_GV) || today, { tatCa: lopTatCa });
  }
  if (co('bao_cao_ph')) {
    for (const v of docBcPh1()) {
      if (f.branchId != null && bangLop().get(v.classId)?.branchId !== f.branchId) continue;
      items.push({
        /* người trong khoá: hai GV cùng lớp × đợt ở "Tất cả" không trùng; cùng khoá ở mọi góc nhìn */
        key: `bc-ph:${v.userId}:${v.classId}:${v.dot}`, group: 'bao_cao_ph', urgency: urgencyOf(v.han, today),
        studentId: null, studentName: `Lớp ${v.code}`, classId: v.classId, classCode: v.code, attemptId: null, attemptNo: null, caseId: null, level: null,
        reason: v.nhap ? `Còn ${v.thieu}/${v.soEm} HV chưa đủ phần của bạn (${v.nhap} đang nháp)` : `Còn ${v.thieu}/${v.soEm} HV chưa đủ phần của bạn`,   // EN: 'Còn {n}/{tong} em chưa đủ phần của bạn ({nhap} đang nháp)'
        actionLabel: 'Viết ›', tieuDe: 'Viết Báo cáo PH',
        href: `/hoc-vien/lop/${v.classId}?tab=bao-cao-ph&dot=${encodeURIComponent(v.dot)}`,
        ownerId: v.userId, owner: v.ten, mine: v.userId === p.userId, due: v.han,
        statusLabel: v.nhap ? `còn ${v.thieu}/${v.soEm} HV, ${v.nhap} nháp` : `còn ${v.thieu}/${v.soEm} HV`, contextLabel: v.nhanDot, count: v.thieu, hvBc: { du: v.soEm - v.thieu, tong: v.soEm },
        /* Đợt 14, 32b: ghi phần (Chung · R…) chỉ khi có ô được đổi sang người này — GV giữ theo luật thì dòng gọn như cũ. */
        ...(v.giaoBoi ? { kyNang: v.nganPhan, giaoBoi: v.giaoBoi } : {}),
        ...(v.nhap ? { nhap: v.nhap } : {}), ...(v.tenHv ? { tenHv: v.tenHv } : {}),
      });
    }
  }
  /*
   * N234 PR-C (chủ SP 16/12, mockup v40-b): Admin theo dõi Báo cáo PH — dòng đợt còn lớp thiếu của chi nhánh Admin (`office_admin`); Head / GĐCN / Quản trị xem ở
   * "Tất cả" (chủ = Admin, `ownerQl`: không vào "Của GV"). Không nút Hoàn thành, `urgency` luôn normal (hạn đỏ ở web theo `due`, không cộng quá hạn / gần hạn).
   * Dòng đã đủ → "Đã hoàn thành" (`viecDaXong.ts`). Turso: `dongTheoDoiBcPh` (nhớ tới lần ghi kế tiếp).
   */
  if (co('bc_ph_dot')) {
    const cns = cnTheoDoiBc(p, tatCa ? ['office_admin', 'manager', 'branch_director', 'system_admin'] : ['office_admin']);
    const adminCn = new Set(cnTheoDoiBc(p, ['office_admin']));
    for (const d of dongTheoDoiBcPh(cns.filter((cn) => f.branchId == null || cn === f.branchId), today)) {
      if (!d.thieu) continue;
      const minh = adminCn.has(d.chiNhanh);
      items.push({
        ...truongDongBc(d), attemptId: null, attemptNo: null, caseId: null, level: null, reason: `${d.thieu}/${d.lop.length} lớp chưa đủ Báo cáo PH`,
        moTaMay: `Admin nhắc GV viết đủ ${tenDotBcPh(d.ten).replace(' · ', ' ')} của ${d.thieu} lớp.`,
        ownerId: minh ? p.userId : null, owner: minh ? null : 'Admin', mine: minh, ...(minh ? {} : { ownerQl: true as const }),
      });
    }
  }
  /* d26 (VH3): Bổ sung hồ sơ gộp theo (người × lớp) → mang `classId`; `chiLop` giữ đúng dòng của lớp đó (như đường đủ lọc theo lớp). N108: bỏ việc Chốt ngày thi. */
  if (co('bo_sung_ho_so')) items.push(...docHoSoTvv().filter((v) => !f.chiLop || v.classId === f.chiLop));

  /*
   * PR-SOS (K3-14, Q8): PA theo quy chế đang chạy mà CHƯA CÓ MỐC (chưa có lịch MT kế / ngày thi) → việc của Quản lý: Nhập ngày thi dự
   * kiến / Xếp lịch MT. PA đã có lịch để điền mốc (`keHoachMocQuyChe`, CHỈ ĐỌC) thì không là việc. logic-cham-case PR2 (B8): lượt đọc KHÔNG ghi mốc
   * nữa (trước: đọc → `dienMocQuyChe` ghi → đọc lại) — mốc ghi ở hàm đêm `doi-chieu-so`, mở Case / bảng Case (`dienMocQuyChe` sẵn có).
   */
  /* LPB-1 (N73 ⑤): "Xếp lịch MT" giao cho tôi (người xếp lịch được — BPXL / Head) — vào nhánh này dù tôi không xem người khác. */
  const mocToi = co('missing_data') && !xemNguoiKhac ? giaoChoNguoi(p.userId, 'xep_lich_mt').map((g) => g.id) : [];
  /* Rà PTA #2280 (tốc độ): người chỉ có việc được giao (BPXL) — đọc đúng các mốc được giao, không điền mốc cả phạm vi. */
  const docMoc = () => (xemNguoiKhac ? docNho(SQL_MOC) : conn.prepare(`${SQL_MOC} AND iv.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(mocToi)) as any[]);
  /* N130 (chủ SP 02/12 khuya): dữ liệu CŨ có hai lượt MT của cùng HV cùng một tuần — KHÔNG tự sửa; QL (người duyệt Case trong phạm vi) có việc
     "Xếp lại MT trùng tuần" (mở Lịch MT của lộ trình như Xếp lịch MT). MỘT câu (chỉ khi xem người khác — QL / QT). */
  function pvMtQl() {
    const pv = xemNguoiKhac && co('missing_data') ? scopeFor(p, PERMISSIONS.CASE_APPROVE) : null;
    return pv && !pv.none ? classScopeSql(pv, 'c') : null;
  }
  /** Đợt 36a: HV FT thiếu MT trong phạm vi Duyệt Case của người xem. */
  function docThieuMtQl() {
    const pv = pvMtQl();
    /* "Của tôi" của người không giữ việc Head ở chi nhánh nào (GĐCN, QT khi mọi chi nhánh có Head): không có dòng nào, khỏi đọc. */
    if (!pv || !(tatCa || [...new Set([...bangLop().values()].map((l) => l.branchId))].some((cn) => giuQl(cn)))) return [];
    return docThieuMt(f.chiLop ? { sql: `(${pv.sql}) AND c.id = ?`, params: [...pv.params, f.chiLop] } : pv);
  }
  function docMtTrung(): any[] {
    const pv = pvMtQl();
    /* Gom HV × tuần có hơn một lượt TRƯỚC (hầu như luôn rỗng), rồi mới tra HV / lớp — trước tra từng ô kỹ năng của mọi tuần tới.
       Đợt 48 lượt 2: `chiLop` (hồ sơ Lớp) — đi từ HV đang học lớp đó, không quét ô của mọi tuần tới. */
    const o = f.chiLop
      ? `enrollments el CROSS JOIN assessment_attempts al ON al.student_id = el.student_id CROSS JOIN attempt_skills ask ON ask.attempt_id = al.id AND ${TUAN_BAN_KN_SQL('ask')} CROSS JOIN report_periods pr ON pr.id = ask.planned_period_id`
      : `report_periods pr CROSS JOIN attempt_skills ask ON ask.planned_period_id = pr.id AND ${TUAN_BAN_KN_SQL('ask')}`;
    return !pv ? [] : docNho(`SELECT t.*, s.full_name, c.code ma_lop, c.branch_id cn FROM (
        SELECT g.*, (SELECT e.class_id FROM enrollments e WHERE e.student_id = g.sid AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) lop FROM (
          SELECT a.student_id sid, k.w, MIN(a.cycle_id) cy, GROUP_CONCAT(DISTINCT a.attempt_no) mt
            FROM (SELECT DISTINCT ask.attempt_id, pr.week_start w FROM ${o}
                   WHERE pr.week_start >= ?${f.chiLop ? " AND el.class_id = ? AND el.status = 'active'" : ''}) k
            JOIN assessment_attempts a ON a.id = k.attempt_id
           WHERE ${TUAN_BAN_LUOT_SQL('a')}
           GROUP BY a.student_id, k.w HAVING COUNT(DISTINCT a.id) > 1) g) t
       JOIN students s ON s.id = t.sid AND ${HV_DANG_HOC_SQL('s')} JOIN classes c ON c.id = t.lop
      WHERE ${pv.sql}${f.branchId ? ' AND c.branch_id = ?' : ''} ORDER BY t.w, t.sid`, mondayOfDate(today), ...(f.chiLop ? [f.chiLop] : []), ...pv.params, ...(f.branchId ? [f.branchId] : [])) as any[];
  }
  function docXepLaiVang(): any[] {
    const pv = pvMtQl();
    return !pv ? [] : docNho(`SELECT a.id aid, a.attempt_no n, a.cycle_id cy, a.student_id sid, s.full_name, ask.skill, e.class_id lop, c.code ma_lop, c.branch_id cn
        FROM attempt_skills ask JOIN assessment_attempts a ON a.id = ask.attempt_id AND ${TUAN_BAN_LUOT_SQL('a')}
        JOIN students s ON s.id = a.student_id AND ${HV_DANG_HOC_SQL('s')}
        JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
       WHERE ask.planned_period_id IS NULL AND ask.required = 1 AND ask.sit_status = 'scheduled' AND ask.absence_move_count > 0
         AND ${pv.sql}${f.branchId ? ' AND c.branch_id = ?' : ''}`, ...pv.params, ...(f.branchId ? [f.branchId] : [])) as any[];
  }
  if (pvMtQl()) {
    /* Rà #2573 ⑤⑥: cùng bộ lọc tuần bận với chặn xếp lịch (`TUAN_BAN_*`); quét theo phạm vi QL (lớp hiện tại của HV) + chi nhánh đang lọc trong CÂU;
       `can()` từng dòng đọc phạm vi đã nạp một lần (`napTruocPhamVi`). */
    /* N201: CROSS JOIN giữ thứ tự — đi từ tuần ≥ tuần này (chỉ mục `planned_period_id`), không quét cả `attempt_skills`. */
    const trung = docMtTrung();
    napTruocPhamVi(trung.map((r) => r.sid));
    for (const r of trung) {
      if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: r.lop ?? undefined, studentId: r.sid })) continue;
      const mts = String(r.mt).split(',').map(Number).sort((x, y) => x - y).map((x) => `MT${x}`).join(' · ');
      const minh = giuQl(r.cn ?? null);
      if (!minh && !tatCa) continue;
      items.push({
        key: `mt-trung:${r.sid}:${r.w}`, group: 'missing_data', urgency: 'normal',
        studentId: r.sid, studentName: r.full_name ?? 'Học viên', classId: r.lop ?? null, classCode: r.ma_lop ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: null, count: null,
        reason: `${mts} cùng tuần ${tuanLich(r.w)} — mỗi tuần một lượt MT, xếp lại một lượt`, tieuDe: `Xếp lại MT trùng tuần · ${r.full_name ?? 'Học viên'}`,
        phu: `${mts} · ${tuanLich(r.w)}`, ...({ cycleId: r.cy as number } as any),
        actionLabel: 'Xếp lịch', href: duongHoSoHocVien(r.sid, { loTrinh: r.cy, mo: 'lo-trinh' }),
        ownerId: minh ? p.userId : headCua(r.cn ?? null), owner: null, mine: minh, due: null, statusLabel: 'Trùng tuần',   // Đợt 8: người khác thấy Head CN (N74 `headCua`, như `moc:`)
      });
    }
    /* Rà #2573 ④: dời do vắng mà 12 tuần kế đều bận (mỗi tuần một lượt MT) → kỹ năng "Chưa xếp lịch" chờ Head — việc "Xếp lại lịch". Một câu, cùng phạm vi. */
    for (const r of docXepLaiVang()) {
      if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: r.lop, studentId: r.sid })) continue;
      const minh = giuQl(r.cn ?? null);
      if (!minh && !tatCa) continue;
      items.push({
        key: `xep-lai-vang:${r.aid}:${r.skill}`, group: 'missing_data', urgency: 'normal',
        studentId: r.sid, studentName: r.full_name ?? 'Học viên', classId: r.lop, classCode: r.ma_lop ?? null,
        attemptId: r.aid, attemptNo: r.n, caseId: null, level: null, contextLabel: `MT${r.n}`, count: null,
        reason: `MT${r.n} · ${tenMon(ctCua(r.lop), r.skill)} — dời do vắng không còn tuần trống, xếp lại tuần`, tieuDe: `Xếp lại lịch ${tenMon(ctCua(r.lop), r.skill)} · ${r.full_name ?? 'Học viên'}`,
        phu: `MT${r.n} · ${tenMon(ctCua(r.lop), r.skill)}`, kyNang: kyHieuKyNang(ctCua(r.lop), r.skill), ...({ cycleId: r.cy as number } as any),
        actionLabel: 'Xếp lịch', href: duongHoSoHocVien(r.sid, { loTrinh: r.cy, mo: 'lo-trinh' }),
        ownerId: minh ? p.userId : headCua(r.cn ?? null), owner: null, mine: minh, due: null, statusLabel: 'Chưa xếp lịch',
      });
    }
  }
  /** Đợt 36a: lộ trình đã có việc xếp / sửa lịch MT (`moc:` đến MT kế · `mt-thi:`), kể cả Head đã Bỏ qua — không thêm `thieu-mt:`. */
  const coViecMt = new Set<number>();
  if ((xemNguoiKhac || mocToi.length) && co('missing_data')) {
    const truoc = docMoc();
    if (truoc.length) {
      const coMoc = new Set(keHoachMocQuyChe({ caseIds: [...new Set(truoc.map((r) => r.case_id as number))] }).map((r) => r.id));
      const sau = truoc.filter((r) => !coMoc.has(r.id));
      napTruocPhamVi(sau.map((r) => r.sid));   // PR-S3F #4: `can()` từng dòng đọc bộ nhớ, không N+1
      for (const r of sau) {
        if (f.branchId && r.branch_id !== f.branchId) continue;
        if (r.sau_thi) continue;   // N46: lộ trình đã có KQ thi thật
        const v = viecMoc(r);
        /* LPB-1: chỉ "Xếp lịch MT" có khung (không "Nhập dự kiến thi"); việc đã giao rời dòng Head. */
        const quyen = xemNguoiKhac && can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id, studentId: r.sid });
        const minhQl = quyen && giuQl(r.branch_id ?? null);
        const goc = quyen && (minhQl || tatCa) ? { ownerId: minhQl ? p.userId : headCua(r.branch_id ?? null), mine: minhQl } : null;   // N74: `headCua`
        const giao: ReturnType<typeof chuKhung> = v.thi ? goc : chuKhung(p, tatCa, 'xep_lich_mt', r.id, goc);
        if (!giao && !goc) continue;
        /* XEP-MT-NHAC (chủ SP 07/11): "Xếp lịch MTn" chỉ khi lộ trình thiếu MT — đủ 3 (RF 2) MT đã có thì không nhắc. */
        const duMt = r.moc_quy_che !== 'until_exam' && !thieuMt(r.so_mt_co, lichMtCua({ lich_mt: r.lop_lich_mt, route: r.lop_route }, r.route).length, r.so_mt);
        if (r.moc_quy_che !== 'until_exam' && !duMt && r.cycle_id) coViecMt.add(r.cycle_id);
        if (!giao || duMt) continue;
        const minh = giao.mine;
        /* BO-QUA-XEP-MT: QL đã bỏ qua đúng mốc này → không là việc, chỉ ở "Đã bỏ qua" (khôi phục được). Mốc khác (MT kế khác) → hiện lại. */
        if (r.bo_qua_moc === v.dau) {
          if (quyen) daBoQua.push({ key: `moc:${r.id}`, tieuDe: v.tieuDe, studentId: r.sid, studentName: r.full_name ?? 'Học viên', classCode: r.class_code ?? null,
            boi: r.bo_qua_ten ?? null, luc: r.bo_qua_luc });
          continue;
        }
        items.push({
          key: `moc:${r.id}`, group: 'missing_data', urgency: 'normal',
          studentId: r.sid, studentName: r.full_name ?? 'Học viên', classId: r.class_id ?? null, classCode: r.class_code ?? null,
          attemptId: null, attemptNo: r.attempt_no ?? null, caseId: r.case_id, level: null, contextLabel: null, count: null,
          reason: v.reason, tieuDe: v.tieuDe, phu: v.phu,
          /* R3-W2 (rà 24/11): lộ trình của mốc — Công việc mở tại chỗ panel Chốt ngày thi / Lịch MT (trước sang hồ sơ trơn, tự tìm chỗ). */
          ...(r.cycle_id ? { cycleId: r.cycle_id as number } : {}), ...(v.thi ? { kind: 'thi', lichNay: lichDangCo(r) } : {}),
          /* B7: link ngoài mở Lịch MT đúng lộ trình (như panel tại chỗ), không hồ sơ trơn. */
          actionLabel: v.thi ? 'Nhập ngày thi' : 'Xếp lịch', href: !r.sid ? '/hoc-vien' : duongHoSoHocVien(r.sid, r.cycle_id ? { loTrinh: r.cycle_id, mo: 'lo-trinh' } : {}),
          ownerId: giao.ownerId, owner: null, mine: minh, due: giao.han ?? null, statusLabel: 'Chưa có lịch', boQuaDuoc: quyen,
          ...(giao.han ? { urgency: urgencyOf(giao.han, today) } : {}), ...(giao.giaoBoi ? { giaoBoi: giao.giaoBoi } : {}),
          ...(v.thi ? {} : { khungViec: { loai: 'xep_lich_mt' as const, id: r.id as number } }),
        });
      }
    }
  }
  /* MT-QUA-THI (chủ SP 26/11): MT chưa thi xếp sau ngày thi — việc Head CN của em (cùng quyền / người giữ như `moc:`), mỗi em một dòng, mở Lịch MT tại chỗ. */
  if (xemNguoiKhac && co('missing_data')) {
    const ds = docNho(sqlMtThi());
    napTruocPhamVi(ds.map((r) => r.sid));
    for (const r of ds) {
      coViecMt.add(r.id);
      if (f.branchId && r.branch_id !== f.branchId) continue;
      if (!can(p, PERMISSIONS.CASE_APPROVE, { classId: r.class_id, studentId: r.sid })) continue;
      const minh = giuQl(r.branch_id ?? null);
      if (!minh && !tatCa) continue;
      const v = viecMtThi(r);
      if (daBoQuaMtThi(r.mt_thi_bo_qua, v.dau)) {
        daBoQua.push({ key: `mt-thi:${r.id}`, tieuDe: v.tieuDe, studentId: r.sid, studentName: r.full_name ?? 'Học viên', classCode: r.class_code ?? null,
          boi: r.bo_qua_ten ?? null, luc: r.mt_thi_bo_qua_luc });
        continue;
      }
      items.push({
        key: `mt-thi:${r.id}`, group: 'missing_data', urgency: 'normal',
        studentId: r.sid, studentName: r.full_name ?? 'Học viên', classId: r.class_id ?? null, classCode: r.class_code ?? null,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: null, count: null,
        reason: v.reason, tieuDe: v.tieuDe, moTaMay: `Head dời ${v.mt} của ${hvLop(r.class_code)} về trước ngày thi, hoặc xoá ${v.mt}.`, ...{ cycleId: r.id as number },   // như `moc:` (R3-W2) — web đọc `cycleId`
        actionLabel: 'Sửa lịch MT', href: duongHoSoHocVien(r.sid, { loTrinh: r.id, mo: 'lo-trinh' }),   // B7: mở Lịch MT đúng lộ trình
        ownerId: minh ? p.userId : headCua(r.branch_id ?? null), owner: null, mine: minh, due: null, statusLabel: v.thi, boQuaDuoc: true,
      });
    }
  }
  /* Đợt 36a: HV FT thiếu MT, không PA nào chờ MT kế — "Xếp lịch MTn" của Head (người giữ như `mt-thi:`), mở Lịch MT tại chỗ. Quyền Duyệt Case lọc sẵn trong câu (phạm vi lớp), vai khác không đọc. */
  for (const r of locViecThieuMt(docThieuMtQl().filter((x) => !coViecMt.has(x.id) && !(f.branchId && x.branch_id !== f.branchId)))) {
    const minh = giuQl(r.branch_id);
    if (!minh && !tatCa) continue;
    const v = viecThieuMt(r);
    items.push({
      key: `thieu-mt:${r.id}`, group: 'missing_data', urgency: 'normal',
      studentId: r.sid, studentName: r.full_name ?? 'Học viên', classId: r.class_id, classCode: r.class_code,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: null, count: null,
      reason: v.reason, tieuDe: v.tieuDe, phu: v.phu, moTaMay: `Head xếp MT${v.mtKe} cho ${hvLop(r.class_code)}.`, ...{ cycleId: r.id },
      actionLabel: 'Xếp lịch', href: duongHoSoHocVien(r.sid, { loTrinh: r.id, mo: 'lo-trinh' }),
      ownerId: minh ? p.userId : headCua(r.branch_id), owner: null, mine: minh, due: null, statusLabel: 'Chưa có lịch', boQuaDuoc: false,
    });
  }

  // ------------------------------------------------- 5. Case chưa có người phụ trách
  /*
   * "CHƯA CÓ NGƯỜI PHỤ TRÁCH" LÀ MỘT VIỆC, KHÔNG PHẢI MỘT Ô TRỐNG (mục 2.3 · 3.2).
   *
   * Case không có người điều phối thì mọi việc sau đó — đề xuất phương án, làm, xem lại —
   * đều không có ai để nhắc. Nên nó phải nổi lên thành một dòng việc riêng, và người làm
   * được là người có quyền phân công.
   */
  /* CV-LOI: cùng nguồn với số Tổng quan `case-chua-co-nguoi-phu-trach` (`caseChuaCoNguoi`) — số trên Tổng quan = số dòng ở đây. */
  for (const c of !co('no_owner') ? [] : caseChuaCoNguoi(p, f.branchId ?? null, caseMo.filter((x) => x.chua_co_nguoi).map((x) => ({ ...x, eff_branch_id: x.cn_du })))) {
    const minh = giuQl(cnLop(c.eff_class_id) ?? c.eff_branch_id ?? null);
    if (!minh && !tatCa) continue;
    const head = caseHeadline({
      summary: c.summary, originKind: c.origin_kind, sosLevel: c.sos_level, attemptNo: c.attempt_no,
      attemptKind: c.attempt_kind ?? null, ...kemTenBai(c.lop_bai, c.attempt_kind, c.attempt_no),
    });
    const tenMon = c.mon ? caseTopicLabel(c.topic ?? c.mon, ctCua(c.eff_class_id)) : null;
    /* `chon` (dự phòng): lớp đủ người mà Case vẫn trống (dữ liệu cũ) hoặc em không có lớp — mở hồ sơ em, chọn người ở Case. */
    const chon = c.thieu === 'chon';
    items.push({
      key: `owner:${c.id}`, group: 'no_owner', urgency: 'normal',
      studentId: c.eff_student_id, studentName: c.full_name ?? 'Học viên',
      classId: c.eff_class_id ?? null, classCode: c.class_code ?? null,
      attemptId: c.attempt_id ?? null, attemptNo: c.attempt_no ?? null,
      caseId: c.id as number, level: levelOf(c),
      contextLabel: nhanDot(c),
      count: null,
      reason: chon ? `${head} — chưa ai nhận điều phối` : `${head} — lớp chưa có ${tenMon ? `GV ${tenMon}` : 'GVCN'}`,
      tieuDe: chon ? 'Chọn người phụ trách' : tenMon ? `Phân công GV ${tenMon}` : 'Phân công GVCN',
      actionLabel: chon ? 'Chọn người phụ trách' : 'Phân công',
      href: chon ? duongHoSoHocVien(c.eff_student_id, { caseId: c.id }) : `/hoc-vien/lop/${c.eff_class_id}?viec=phan-cong`,
      /* MA-QL-VIEC (PTA 16/11): việc CỦA người xem như Chốt lộ trình — `caseChuaCoNguoi` chỉ trả Case người xem phân công được (`class.assign` /
         `case.approve`), nên vào "Của tôi", chuông, badge (cùng hàm đếm). */
      ownerId: null, owner: null, mine: minh,
      due: null, statusLabel: 'Chưa có người phụ trách', ...(chon ? {} : { thieuNguoi: { mon: c.mon } }),
    });
  }

  // ------------------------------------------------- 5b. Ý thức (PR-YT4) — việc thật có hạn, người nhận = GVCN lớp ĐANG học
  /*
   * Một cửa trạng thái (`trangThaiYThuc`): quét Báo QL ở đầu request đã nạp các em này, nên ở đây không tốn thêm câu nào ngoài câu
   * ứng viên. Em Tạm dừng không sinh việc (T65). Dòng hết khi làm xong ở bất cứ đâu (Ghi nhận / Xác nhận xử lý / Đề xuất / Đã thực hiện).
   */
  function docNhanCase(): any[] {
    const ids = [...caseDangGiu().choNhan].filter(([, x]) => x.nguoiMoi === p.userId || tatCa).map(([id]) => id);
    return !co('nhan_case') || !ids.length ? [] : db().prepare(`SELECT sc.id, sc.topic, COALESCE(sc.student_id, a.student_id) AS sid, s.full_name,
        u.full_name AS ten_cu, a.kind AS attempt_kind, a.attempt_no, cl.id AS lop, cl.code, cl.branch_id FROM viec_han_lan h JOIN sos_cases sc ON sc.id = h.viec_id
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id)
        LEFT JOIN users u ON u.id = h.nguoi_cu LEFT JOIN enrollments cur ON cur.student_id = s.id AND cur.status IN ('active', 'paused') LEFT JOIN classes cl ON cl.id = cur.class_id
       WHERE h.loai = 'cho_nhan' AND sc.status != 'done' AND h.viec_id IN (SELECT value FROM json_each(?)) ORDER BY sc.id, cur.id DESC`).all(JSON.stringify(ids)) as any[];
  }
  function docGiaoYt(): any[] {
    /* N278 ② (PR-70): bỏ nguồn "Đã thực hiện" (`da_duyet`) — Head duyệt là xong, không còn việc Thực hiện xử lý. */
    return !uv.length ? [] : conn.prepare(`SELECT 'xu_ly' AS l, id AS id, phu_trach_id AS pt, han_chon AS han FROM viec_xu_ly WHERE trang_thai = 'mo' AND id IN (SELECT value FROM json_each(?1))`)
      .all(JSON.stringify(uv.map((r) => r.id))) as any[];
  }
  function docEmMoi(): any[] {
    const lopCn = [...new Set([...(tatCa ? gvcnLop().keys() : p.assignments.filter((x) => x.isCore && activeAt(x, today)).map((x) => x.classId)), ...lopKhongGvcn()])];
    return lopCn.length ? conn.prepare(
      `SELECT s.id, s.full_name, e.class_id, c.code, c.branch_id, substr(s.created_at, 1, 10) AS tao, (SELECT value FROM demo_config WHERE key = ?) AS len FROM enrollments e
         JOIN students s ON s.id = e.student_id AND ${HV_DANG_HOC_SQL('s')}
         JOIN classes c ON c.id = e.class_id
        WHERE e.status = 'active' AND e.class_id IN (${DS_JSON}) AND substr(s.created_at, 1, 10) BETWEEN ? AND ? AND ${HV_TUNG_HOC_SQL('s')}
        ORDER BY s.full_name`,
    ).all(KHOA_QUA_HAN_CHUNG, JSON.stringify(lopCn), tuNgayKhaiBac(today), today) as any[] : [];
  }
  if (co('khai_bac', 'yt_xu_ly', 'yt_thuc_hien')) {
    /*
     * PR-VAI-a (K1-15, Q15): KHAI BẬC Ý THỨC HS CŨ — em lớp mình chủ nhiệm có hồ sơ tạo trong 14 ngày gần nhất mà còn khai được
     * (`coTheKhai`: có chuỗi, chưa lần xử lý nào, chưa khai). Một câu ứng viên; trạng thái đọc CÙNG lượt `trangThaiYThuc` với việc Ý thức.
     */
    /* Tuyến quá hạn PR-B (spec 5.2): lớp không GVCN → MỘT Head (`lopKhongGvcn`, như Phối hợp SOS); "Tất cả" dựng cho mọi GVCN trong phạm vi (sổ nghĩa vụ). */
    const emMoi = docEmMoi();
    const trang = trangThaiYThuc([...new Set([...uv.map((r) => r.id), ...emMoi.map((r) => r.id as number)])], today);
    const khaiTheoLop = new Map<number, any[]>();
    for (const r of emMoi) {
      const em = trang.get(r.id);
      if (f.branchId && r.branch_id !== f.branchId) continue;
      /* PR-B: người giữ = GVCN lớp em; không GVCN → MỘT Head chi nhánh lớp. */
      const chu = em ? em.gvcnId ?? headCua(cnLop(r.class_id)) : null;
      if (!em || !chu || (!tatCa && chu !== p.userId) || !khaiDuoc(em)) continue;   // PR-Dọn (6f): cùng luật với hồ sơ em
      r.chu = chu;
      /* PR-B: hạn 7 ngày tính cả ngày sinh việc (= ngày hồ sơ em); em có trước lúc lên bản → hạn không sớm hơn 7 ngày từ ngày lên bản (không đỏ đồng loạt). */
      const len = r.len ? String(r.len).slice(0, 10) : null;
      r.han = [hanTheoNgay(r.tao, HAN_KHAI_BAC_NGAY), len && r.tao < len ? hanTheoNgay(len, HAN_KHAI_BAC_NGAY) : ''].sort().pop();
      khaiTheoLop.set(r.class_id, [...(khaiTheoLop.get(r.class_id) ?? []), r]);
    }
    for (const [lopId, ds] of khaiTheoLop) {
      const han = ds.map((e) => e.han as string).sort()[0] ?? null;
      items.push({
        key: `khai_bac:${lopId}`, group: 'khai_bac', urgency: urgencyOf(han, today),
        studentId: ds.length === 1 ? ds[0].id : null, studentName: ds.length === 1 ? ds[0].full_name : `Lớp ${ds[0].code}`,
        classId: lopId, classCode: ds[0].code, attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: 'Ý thức', count: ds.length, emIds: ds.map((e) => e.id as number), ...(ds.length === 1 ? {} : { tenHv: ds.map((e) => e.full_name as string) }),
        reason: `${ds.length} HV mới vào web chưa xác nhận cấp bậc vi phạm đã có trước đó`,
        moTaMay: `${trang.get(ds[0].id)?.gvcnId ? 'GVCN' : 'Head'} chọn bậc vi phạm của HV trước khi có trên web, để lần tiếp theo xử lý vi phạm được nâng đúng bậc.`,
        tieuDe: `Xác nhận cấp bậc vi phạm HV cũ · ${ds[0].code} · ${ds.length} HV`, actionLabel: 'Xác nhận cấp bậc',
        /* Một em: tab Ý thức của lớp, chọn sẵn em, mở panel Khai bậc (`mo=khai`). OV-13d: nhiều em → panel Xác nhận cấp bậc theo lô (`mo=cap-bac`). */
        href: ds.length === 1 ? `/hoc-vien/lop/${lopId}?tab=y-thuc&hv=${ds[0].id}&mo=khai` : `/hoc-vien/lop/${lopId}?tab=y-thuc&mo=cap-bac&em=${ds.map((e) => e.id).join(',')}`,
        ownerId: ds[0].chu, owner: null, mine: ds[0].chu === p.userId, due: han, statusLabel: 'Chưa xác nhận cấp bậc',
        /* PR-B (rà #2505 (5)): hạn TỪNG em — sổ nghĩa vụ ghi theo em (khoá `khai_bac_em:{id}`), không gộp lớp làm hạn nhảy. */
        ...({ hanEm: Object.fromEntries(ds.map((e) => [e.id as number, e.han as string])) } as object),
      });
    }
    const duongLop = (lopId: number | null, sid: number, them: string) =>
      lopId ? `/hoc-vien/lop/${lopId}?tab=y-thuc&hv=${sid}${them}` : duongHoSoHocVien(sid, { tab: 'y-thuc' });
    /* BAOPH-0 (N72 ⑥, 4.6): Xử lý vi phạm / Đã thực hiện ĐÃ GIAO rời dòng GVCN (người được giao thấy qua `viecGiaoChoToi`; "Tất cả" đứng tên người đó) · hạn đặt tay
       thắng hạn luật. MỘT câu, chỉ khi có em ứng viên (chỉ mục khoá chính / `idx_measure_student`). */
    const giaoYt = new Map<string, { pt: number | null; han: string | null }>();
    for (const g of docGiaoYt()) giaoYt.set(`${g.l}:${g.id}`, { pt: g.pt ?? null, han: g.han ?? null });
    /* Việc đã giao cho người khác: bỏ (thường) / đứng tên người đó ("Tất cả"); giao cho tôi: `viecGiaoChoToi` dựng. */
    const theoGiao = (k: string, it: WorkItem, dung = false): WorkItem | null => {
      const g = giaoYt.get(k);
      if (!g) return it;
      const due = dung ? null : g.han ?? it.due;   // N504: chờ GV sửa thì hạn đặt tay cũng dừng
      if (!g.pt) return { ...it, due, urgency: urgencyOf(due, today) };
      if (!tatCa || g.pt === p.userId) return null;
      return { ...it, due, urgency: urgencyOf(due, today), ownerId: g.pt, mine: false };
    };
    /* N83 (PTA 01/12): việc Ý thức quá hạn thuộc GVCN lớp em học LÚC HẠN (`nguoiLucHan`) — đổi GVCN / em chuyển lớp sau hạn: GVCN cũ giữ, GVCN mới không nhận. */
    /* N219 A3: + em rời lớp gốc trước hạn → GVCN lớp gốc / Head làm thay (`nguoiGiuYThuc` — cùng hàm với quyền). */
    const ytLuc = tinhYtLuc(trang);
    for (const r of uv) {
      const em = trang.get(r.id);
      if (!em || em.tamDung) continue;
      /* PTA 30/11 (N74, thay LG-12 "mọi QL" + "luật 3 không GVCN → không ai"): lớp KHÔNG có GVCN → việc của MỘT Head chi nhánh lớp (`headCua`) — có dòng,
         chuông, hạn như GVCN; cùng người với Tuyến / khối giao việc (`ql(branchId)`). */
      const chuNay = em.gvcnId ?? headCua(cnLop(em.lopId));
      const quanLy = tatCa && can(p, PERMISSIONS.CASE_APPROVE, { classId: em.lopId, studentId: r.id });
      /* Người giữ từng việc (lúc hạn nếu quá hạn, không thì GVCN hôm nay) — người xem không giữ và không xem "Tất cả" → bỏ dòng. */
      const cuaAi = (k: string) => {
        const chu = ytLuc.get(k) ?? chuNay;
        return !chu || (chu !== p.userId && !quanLy) ? null : { ownerId: chu, owner: null, mine: chu === p.userId };
      };
      const chung = {
        studentId: r.id, studentName: r.ten, classId: em.lopId, classCode: r.lop,
        attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: 'Ý thức', count: null,
      };
      const ngXl = cuaAi(`x:${r.id}`);
      if (em.conViecXuLy && ngXl) {   // K2-06: có lần đang đi → chỉ việc của lần đó (N184)
        const ke = nhanLoaiXuLy(em.keTiep.kind);
        const quaHan = !!em.hanXl && today > em.hanXl;
        /* N246: MỘT việc mỗi em, hạn = min(bắt buộc, chờ quyết). Chỉ có vi phạm chờ GVCN quyết → "Vi phạm · {em}" (Chỉ ghi nhận hoặc Xử lý trong panel);
           có bắt buộc (luật 3 / yêu cầu / Head từ chối) → chữ cũ "Xử lý vi phạm". */
        const bb = em.soBatBuoc > 0;
        const xl = theoGiao(`xu_ly:${r.id}`, { ...chung, ...ngXl, key: `yt_xu_ly:${r.id}`, group: 'yt_xu_ly', urgency: urgencyOf(em.hanXl, today),
          /* LG-12: bắt buộc chỉ vì được yêu cầu → nói rõ "được yêu cầu" (luật 3 thì giữ chữ cũ). */
          reason: !bb ? `${em.soMoi} vi phạm chờ xử lý`
            : em.theoLuat ? `${em.soBatBuoc} vi phạm trong 2 tuần — bắt buộc xử lý` : `${em.soBatBuoc} vi phạm được yêu cầu xử lý`,   // một số với tiêu đề (rà #1735 P2)
          tieuDe: bb ? `Xử lý vi phạm · ${r.ten} (${em.soBatBuoc}) · bậc kế tiếp: ${ke}` : `Vi phạm · ${r.ten} (${em.soMoi})`,
          phu: `GV ghi ${bb ? em.soBatBuoc : em.soMoi} vi phạm`, bac: ke,   // L62 (mockup v35 v1): chữ dưới dòng việc chính theo mẫu bước Tuyến
          actionLabel: bb ? 'Xác nhận xử lý' : 'Ghi nhận / Xử lý',
          href: duongLop(em.lopId, r.id, '&mo=xu-ly'), due: em.hanXl,
          statusLabel: em.choGvSua ? CHO_GV_SUA : quaHan ? 'Quá hạn' : bb ? 'Bắt buộc xử lý' : 'Chờ xử lý' }, em.choGvSua);
        if (xl) items.push(xl);   // RC03 (b) · N230: bỏ thẻ phụ "{người ghi} yêu cầu" (GD-19) — tên người ghi chỉ hiện một lần trong panel
      }
    }
  }

  // ------------------------------------------------- 5c. kỳ vọng đầu ra (PR-KV, §3) — việc của Quản lý, MỘT dòng mỗi lớp BE/ELE nguồn
  /* CÙNG hàm `lopKyVong` với chỉ số `hv-len-ft-chua-ky-vong` (tập em chưa kết luận) — Σ `count` = số của chỉ số. KY-VONG-MT0 (chủ SP 14/11): em đã sang FT →
     bảng Kết quả đầu ra của lớp FT em đang học; em chưa chuyển → Cuối khoá lớp nguồn. */
  for (const x of co('ky_vong_dau_ra') ? lopKyVong(p, f.branchId ?? null) : []) {
    const minh = giuQl(cnLop(x.classId));
    if (!minh && !tatCa) continue;
    const n = x.chua.length;
    /* CV-5 (PTA rà #2448, mockup v30 d27a): dòng CÙNG nguồn với panel — lớp nguồn · số HV của việc (panel) · chi tiết "lên {lớp FT}"; chỉ số vẫn = HV chưa kết luận (`chua`). */
    const chu = [x.ftCode ? `lên ${x.ftCode}` : null, x.choMt0 ? `Chờ MT0 ${x.choMt0} HV` : null].filter(Boolean).join(' · ') || `MT0 đủ ${n - x.choMt0}/${n}`;
    items.push({
      key: `kyvong:${x.classId}`, group: 'ky_vong_dau_ra', urgency: 'normal',
      studentId: null, studentName: `Lớp ${x.nguonCode}`, classId: x.classId, classCode: x.nguonCode,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: chu, count: x.tong, emIds: x.chua, tenHv: x.tenChua, lopNguon: x.nguon,
      reason: chu, moTaMay: `Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho ${x.tong} HV ${x.ftCode ? `đã lên **${x.ftCode}**` : `lớp **${x.nguonCode}** sắp lên FT`}, theo điểm MT0.${x.choMt0 ? ` ${x.choMt0} HV chờ điểm MT0.` : ''}`,
      tieuDe: `Xét kỳ vọng sau lên FT · ${x.nguonCode} · ${x.tong} HV`, actionLabel: x.ftDangHoc ? 'Kết quả đầu ra ›' : 'Cuối khoá ›',
      href: `/hoc-vien/lop/${x.classId}?${x.ftDangHoc ? 'che-do=ket-qua' : 'xem=cuoi-khoa'}`, ownerId: minh ? p.userId : headCua(cnLop(x.classId)), owner: null, mine: minh, due: null, statusLabel: 'Chưa có hạn',   // MA-QL-VIEC: việc của người xem (phạm vi `request.approve`) — vào Của tôi, chuông
    });
  }

  // ------------------------------------------------- 5d. cập nhật kết quả thi thật (PR-TK, TK-K)
  if (co('thi_that')) items.push(...viecThiThat(p, { today, tatCa, branchId: f.branchId ?? null }));
  // ------------------------------------------------- 5e. chọn bước tiếp sau thi (OV-8a) — việc của Quản lý
  if (co('buoc_tiep')) items.push(...viecBuocTiep(p, { today, tatCa, branchId: f.branchId ?? null }));
  // ------------------------------------------------- 5f. Trao đổi với PH sau lưu xử lý vi phạm (SV-YT-TVV) — TVV của em / QL khi em chưa có TVV
  if (co('bao_ph_yt', 'phoi_hop_tvv')) items.push(...viecBaoPhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null }));
  // ------------------------------------------------- 5g. TVV hỏi tình hình học tập (TINH-HINH) — GVCN lớp em / QL khi lớp chưa có GVCN
  if (co('yt_hoi_tinh_hinh')) items.push(...viecHoiTinhHinhCuaToi(p, { today, tatCa, branchId: f.branchId ?? null }));

  // ------------------------------------------------- 5h. Nhận Case (N140 PR-A2) — người nhận chọn Tiếp tục / Dừng hẳn Case bàn giao sau kỳ cuối của GV cũ
  /* 0 câu khi không Case nào chờ nhận (`caseDangGiu` nhớ trong request). Trong lúc chờ: không ai có việc của Case (GV cũ đã xong, người nhận chưa nhận) — chỉ dòng
     "Nhận Case", hạn = hạn chọn (`hanXacNhan` lúc thả, cùng hạn Xác nhận Case). "Của GV": Quản lý duyệt Case thấy dòng của người nhận. */
  const { choNhan, paChoNhan } = caseDangGiu();
  if (choNhan.size) {
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      /* việc của PA theo PA (PA Bổ trợ — Người dạy giữ — không trong `paChoNhan`); bước của cả Case theo Case, trừ Ghi Mini Test (Người dạy giữ) */
      if (it.paId != null ? paChoNhan.has(it.paId) : it.caseId != null && choNhan.has(it.caseId) && it.group !== 'mini_test') items.splice(i, 1);
    }
    const da = new Set<number>();
    for (const c of docNhanCase()) {
      if (da.has(c.id)) continue;
      da.add(c.id);
      const x = choNhan.get(c.id)!;
      const mine = x.nguoiMoi === p.userId;
      /* lớp em đang học (active / paused mới nhất — cùng `ctxLopNhan` của `nhanCase`, rà #2689 (3)) đã đọc sẵn — không tra theo em (một câu mỗi Case) */
      if (!mine && !can(p, PERMISSIONS.CASE_APPROVE, c.lop != null ? { classId: c.lop } : { studentId: c.sid })) continue;
      if (f.branchId && c.branch_id !== f.branchId) continue;
      const kn = c.topic ? caseTopicLabel(c.topic, ctCua(c.lop)) : null;
      items.push({
        key: `nhan_case:${c.id}`, group: 'nhan_case', urgency: urgencyOf(x.han, today), studentId: c.sid, studentName: c.full_name ?? 'Học viên',
        classId: c.lop ?? null, classCode: c.code ?? null, attemptId: null, attemptNo: null, caseId: c.id, level: null, contextLabel: null, count: null,
        kyNang: kyHieuKyNang(ctCua(c.lop), c.topic ?? ''), ...(c.topic === 'writing1' || c.topic === 'writing2' ? { kn: c.topic } : {}), mt: luotGop(c),
        reason: `${c.ten_cu ?? 'GV cũ'} đã xong kỳ cuối — chọn Tiếp tục hoặc Dừng hẳn`, tieuDe: `Nhận Case${kn ? ` · ${kn}` : ''} · ${c.full_name ?? 'Học viên'} · từ ${c.ten_cu ?? 'GV cũ'}`,
        phu: kn, actionLabel: 'Nhận Case', href: duongHoSoHocVien(c.sid, { caseId: c.id }), ownerId: x.nguoiMoi, owner: null, mine, due: x.han, statusLabel: 'Chờ nhận Case',
      });
    }
  }

  // ------------------------------------------------- 6. công việc quản lý được giao — VH-1: đọc cùng việc được giao (`giao`, đầu hàm)

  /*
   * XẾP NHÓM.
   *
   * Bản trước gom hết việc gấp vào một nhóm "Cần làm ngay" — nhưng "quá hạn nhập điểm" và
   * "chưa ai bắt tay vào" là hai chuyện khác hẳn nhau, gộp lại thì nhìn vào không biết cái
   * nào là cái nào. Nay GIỮ ĐÚNG LOẠI VIỆC, chỉ xếp việc gấp lên đầu TRONG nhóm của nó, và
   * xếp nhóm nào có việc gấp lên trước.
   */
  /*
   * Ba nhóm học thuật đứng trước, rồi tới việc chỉ Quản lý làm được, rồi những nghĩa vụ
   * còn lại. "Cần xếp lớp tiếp" đứng ngay sau ba nhóm chính vì nó treo cả một lớp.
   */
  /* Nhóm dựng kèm vì phụ thuộc (2b cho `no_plan`, bài cho `score`/`missing_data`) → bỏ dòng ngoài tập. */
  if (f.chiNhom) for (let i = items.length - 1; i >= 0; i--) if (!f.chiNhom.has(items[i].group)) items.splice(i, 1);
  /* N154 PR2: ghi đè người phụ trách việc tính lúc đọc — đứng tên người được giao (người theo luật mất việc, trừ "Tất cả"); việc giao cho tôi mà lượt này không
     sinh → tính lại từ góc Head chi nhánh, chỉ nhóm + lớp của việc (chỉ khi có dòng giao cho tôi). Một câu mỗi request. */
  apDungGhiDe(p, items, { tatCa, sinhLai: f.boGiao ? null : (loai, g) => {
    const nhom = nhomCua(loai);
    const head = nguoiXemGoc(g.branchId);
    if (!head || (f.chiNhom && !f.chiNhom.has(nhom))) return null;
    const lop = nguCanh(loai, g.khoa).classId;
    const r = myWork(loadPrincipal(head), { nguoi: 'tat-ca', chiNhom: new Set([nhom]), boGiao: true, branchId: g.branchId, ...(lop ? { chiLop: lop } : {}) }) as any;
    return ((r.items ?? []) as WorkItem[]).find((it) => it.key === g.khoa) ?? null;
  } });
  ganMoTaMay(items, cnLop);
  /* OV-11c (CV-11): QL / Quản trị "Của tôi" = việc mình giữ (hoặc chưa ai giữ mà mình làm được); việc GV giữ chỉ ở "Của GV". */
  if (xemNguoiKhac && !tatCa) for (let i = items.length - 1; i >= 0; i--) if (items[i].ownerId !== null && items[i].ownerId !== p.userId && !items[i].thayCho) items.splice(i, 1);   // N219 A2: làm thay người giữ mất vai
  /* GV-1 (N58): việc giao cho tôi — sau lọc nhóm (Admin không bị cắt về Chấm điểm); trùng khoá (tôi cũng là người theo luật) → bản giao (có "{tên} giao"). */
  if (giao.length) {
    const khoaGiao = new Set(giao.map((it) => it.key));
    for (let i = items.length - 1; i >= 0; i--) if (khoaGiao.has(items[i].key)) items.splice(i, 1);
    items.push(...giao);
  }
  /* GV-KIEM-ADMIN: phần GV = ĐÚNG như GV thuần (một lượt myWork với vai GV thuần; thay dòng trùng khoá bằng bản của GV, thêm dòng GV thấy mà Admin lens không có). Đặt SAU lọc "Của tôi" của Admin
     để không mất việc người khác giữ mà GV vẫn thấy (làm thay / chưa giữ). Admin thuần không có vai GV nên không tốn gì. Chuông / badge / Tổng quan / trang Công việc cùng thấy. */
  /* Đợt 71f: vai TVV cũng vậy (đúng nhóm việc của TVV thuần, `NHOM_VIEC_TVV`; kiêm cả GV thì lượt GV đã dựng đủ mọi nhóm). */
  const laGvKiem = p.roleKeys.includes('teacher'), nhomTvv = laGvKiem || !p.roleKeys.includes('consultant') ? null
    : !chiNhomGoc || chiNhomGoc === NHOM_VIEC_TVV ? NHOM_VIEC_TVV : new Set([...chiNhomGoc].filter((g) => NHOM_VIEC_TVV.has(g)));
  if (xemViec === 'cham-diem' && (laGvKiem || nhomTvv?.size)) {
    /* Truyền đủ phạm vi của nơi gọi (`chiNhom` gốc, `classIds`, `tachCuaToi`); lọc lại theo `chiNhomGoc` sau khi gộp (nhóm dựng kèm vì phụ thuộc có thể lọt). */
    const phanGv = myWork(boVaiAdmin(p), { branchId: f.branchId, cnCheo: f.cnCheo, classIds: f.classIds, chiLop: f.chiLop, tachCuaToi: f.tachCuaToi, boGiao: true, kemQuaHan30: f.kemQuaHan30, ...(nhomTvv ? { chiNhom: nhomTvv } : chiNhomGoc ? { chiNhom: chiNhomGoc } : {}) }) as any;
    const theoKhoa = new Map<string, WorkItem>((phanGv.items ?? []).map((it: WorkItem) => [it.key, it]));
    for (let i = 0; i < items.length; i++) { const g = theoKhoa.get(items[i].key); if (g) { items[i] = g; theoKhoa.delete(items[i].key); } }
    items.push(...[...theoKhoa.values()].filter((it) => !chiNhomGoc || chiNhomGoc.has(it.group)));
  }
  const order: WorkGroupKey[] = [
    'cause', 'ghi_nhan_xet', 'xac_nhan_pa', 'xem_nx_s', 'nhan_case', 'phoi_hop', 'phoi_hop_sos', 'mini_test', 'score', 'no_plan', 'ghi_ket_qua_pa', 'yt_xu_ly', 'yt_tra_lai', 'yt_thuc_hien', 'bao_ph_yt', 'phoi_hop_tvv',
    'meeting_xep_lich', 'meeting_ket_qua', 'khai_bac',
    'chot_len_ft', 'ky_vong_dau_ra', 'thi_that', 'buoc_tiep', 'ban_giao', 'no_owner', 'mgmt', 'missing_data', 'bo_sung_ho_so',
  ];
  const weight = (u: WorkUrgency) => (u === 'overdue' ? 0 : u === 'today' ? 1 : 2);

  /*
   * TÊN NGƯỜI PHỤ TRÁCH, LẤY MỘT LẦN CHO CẢ DANH SÁCH.
   *
   * Hỏi từng dòng một thì một màn ba trăm việc sinh ba trăm câu truy vấn — chậm mà không
   * màn nào báo lỗi, đúng kiểu khó tìm nhất.
   */
  /* N52: "Tất cả" của CX — việc chỉ là của người xem khi vai KHÁC của tài khoản giữ nó (một lượt nữa chỉ khi có vai khác); còn lại là làm thay (`lamThayCua`). */
  if (coVaiCx(nguoiXem) && tatCa) {
    const chu = boVaiCx(nguoiXem);
    const that = new Set<string>(chu.grants.length ? ((myWork(chu, { ...f, nguoi: undefined, boGiao: true }) as any).items as WorkItem[]).filter((it) => it.mine).map((it) => it.key) : []);
    for (const it of giao) if (it.mine) that.add(it.key);   // GV-1: việc giao cho CX / Kết quả meeting của CX
    for (const it of items) {
      it.mine = that.has(it.key) || laKhungGiao(it, p.userId);   // N287: việc khung giao cho CX
      if (!it.mine && it.ownerId === p.userId) it.ownerId = null;
    }
    /* Rà soát 03/12 Q3 (PTA, "thông tin vừa đủ, đúng vai"): CX không làm Chấm bài / Case & PA / Mini Test — ẩn các việc đó (`laViecHocThuat`; SOS, tình hình vẫn hiện) ở "Tất cả" của CX (trừ việc của
       chính tài khoản ở vai khác). CX vẫn xem qua hồ sơ HV / lớp theo quyền; quyền máy chủ không đổi. N522 ⑪, N527: kiêm Head, GĐCN thì việc trong chi nhánh mình làm Head, GĐCN vẫn hiện. N581 câu 13: kiêm Quản trị thì thấy đủ như Quản trị. */
    if (!f.timLink && !nguoiXem.roleKeys.includes('system_admin')) for (let i = items.length - 1; i >= 0; i -= 1) {
      if (!items[i].mine && laViecHocThuat(items[i]) && !laHeadGdcnCua(nguoiXem, cnLop(items[i].classId) ?? items[i].cn ?? null)) items.splice(i, 1);
    }
  }
  if (f.chiKhung) { const giu = items.filter((it) => laKhungGiao(it, p.userId)); items.splice(0, items.length, ...giu); }
  boQua30(items);
  boConCoChinh(items);
  ganGio(items, today);   // N326
  /* Đợt 28b (N437): tên người · cờ Khẩn đi chung lượt; `lamThayCua` cần `mine` nên theo sau tên người. Chạy thử trên bản sao dòng: `ganKhan` ghép tên riêng vào tiêu đề, chạy hai lần trên cùng dòng thì tên HV có thể lặp. */
  const nhap = items.map((it) => ({ ...it }));
  truoc([() => { ganTenNguoi(nhap, p.userId, f.kemVai); if (tatCa) lamThayCua(nguoiXem, nhap.filter((it) => !it.mine)); }, () => ganKhan(nhap)]);
  ganTenNguoi(items, p.userId, f.kemVai);

  ganKhung(items, lopCua);
  ganKhan(items);   // KHAN (N84): một câu, sau khi đủ dòng (giao + theo luật)
  for (const it of items) {   // CV-M1: trường riêng của dòng (0 câu — dữ liệu đã có)
    it.ten ??= tenNganViec(it) ?? undefined;
    if (!it.kyNang && it.kns?.length) it.kyNang = (it.group === 'score' ? kyHieuCham : kyHieuKyNang)(ctCua(it.classId), ...it.kns);
    if (!it.ten) delete it.ten;
    if (!it.kyNang?.length) delete it.kyNang;   // Tổng hợp (Pre FOU) không có ô kỹ năng
  }
  if (tatCa) {
    const lt = lamThayCua(nguoiXem, items.filter((it) => !it.mine));   // N52: CX làm thay theo quyền thật, không theo lăng kính QL
    for (const it of items) if (!it.mine) it.lamThay = it.lamThay || lt(it);
  }

  const groups = order
    .map((g) => {
      const list = items.filter((i) => i.group === g)
        .sort((a, b) => weight(a.urgency) - weight(b.urgency));
      return {
        key: g,
        label: GROUP_META[g].label,
        hint: GROUP_META[g].hint,
        items: list,
        overdue: list.filter((i) => i.urgency === 'overdue').length,
        today: list.filter((i) => i.urgency === 'today').length,
      };
    })
    .filter((g) => g.items.length > 0)
    .sort((a, b) => (b.overdue > 0 ? 1 : 0) - (a.overdue > 0 ? 1 : 0));

  /*
   * TRẢ VỀ CẢ DANH SÁCH PHẲNG.
   *
   * Màn Tổng quan bày MỘT khu "Việc cần làm" có bộ lọc, chứ không phải bảy danh sách mở
   * đồng thời (mục 5.3). Nhóm vẫn còn, nhưng chỉ dùng để đếm cho dải ô trên đầu và làm một
   * chiều lọc — không còn là bảy cái hộp xếp chồng nhau.
   *
   * Thứ tự: quá hạn trước, rồi tới hạn hôm nay, rồi hạn gần nhất. Việc không có hạn xuống
   * cuối — nó không cấp bằng việc có hạn đã trôi qua.
   */
  const flat = [...items].sort((a, b) => {
    const w = weight(a.urgency) - weight(b.urgency);
    if (w !== 0) return w;
    return soHanGio(a.due, a.gio, b.due, b.gio);
  });

  phanBietBaoPh(flat);
  phanBietPa(flat, chuPa);
  /* PR-GOP (§5): dòng hiển thị — một lớp × một loại việc; `items` giữ từng việc (hồ sơ GV). S11: số việc đếm DÒNG (`demSo`). */
  const dong = dungDong(flat);
  return {
    summary: demSo(dong),
    items: flat,
    dong,
    groups,
    scopeEmpty: false,
    xemNguoiKhac,
    /* BO-QUA-XEP-MT: chỉ QL / Quản trị có (việc `moc:`); rỗng thì không gửi. */
    daBoQua: daBoQua.length ? daBoQua : undefined,
    /* CV-TAB b: việc ở > 1 chi nhánh (GV dạy liên chi nhánh) — mã + tên các chi nhánh đó cho dải chọn / thẻ CN ở web; một chi nhánh thì không gửi. */
    chiNhanh: chiNhanhCuaViec(flat),
    /* 39a-2: số bài Chấm Test của người xem, gập từ `attempts` đã đọc. */
    chamTest: co('score') ? demChamTest(attempts, { homNay: today, laChung: vaoChamS }) : undefined,
  };
}

const chiNhanhCuaViec = (ds: readonly WorkItem[]) => {
  const ids = new Set(ds.map((it) => it.cn).filter((x): x is number => x != null));
  return ids.size > 1 ? bangChiNhanhNho().filter((b) => ids.has(b.id)) : undefined;
};

/** SV-YT-TVV + SV-TVV-VIEC: nhóm việc của TVV — đọc ở Tổng quan TVV (`/tong-quan/viec-cua-toi`), TVV không có khu Công việc. N108: TVV không còn `missing_data` (bỏ Chốt ngày thi). */
/** N118: việc BPXL theo luật (Xếp lịch họp · Nhận thông tin). Việc khác của đội: `viecDoiBpxl`. */
export const NHOM_VIEC_BPXL: ReadonlySet<WorkGroupKey> = new Set<WorkGroupKey>(['meeting_xep_lich', 'nhan_tin']);
export const NHOM_VIEC_TVV: ReadonlySet<WorkGroupKey> = new Set<WorkGroupKey>(['bao_ph_yt', 'phoi_hop_tvv', 'thi_that', 'buoc_tiep', 'bo_sung_ho_so']);
export const nhanNhomViec = (g: string) => GROUP_META[g as WorkGroupKey]?.label ?? g;
/** Câu giải thích nhóm — ban_giao / buoc_tiep đọc Hạn mặc định lúc gọi (phép kiểm QTV2-H-8). */
export const huongDanNhomViec = (g: string) => GROUP_META[g as WorkGroupKey]?.hint ?? '';

/**
 * Tên người phụ trách (một câu) + cờ `ownerQl` (việc KHÔNG học thuật của Head / GĐCN / Quản trị — "GV quá hạn", "Của GV" không đếm; N74 lỗi cẩm nang 03/12). Dùng chung đường
 * đầy đủ và đường chỉ việc được giao (BPXL / CX thuần — Lead BPXL "Tất cả" trước đây trống cột Phụ trách).
 */
/** Việc quản lý (không học thuật) của người giữ vai QL — `ownerQl`; N274: "Của GV" ở Đã hoàn thành bỏ cùng tập này. */
export const viecQuanLy = (it: { group: string; key?: string; hangMuc?: string | null; ownerId?: number | null }, ql: ReadonlySet<number>): boolean => it.ownerId != null && ql.has(it.ownerId) && !laViecHocThuat({ ...it, key: it.key ?? '' });
function ganTenNguoi(items: WorkItem[], toi: number, kemVai?: boolean): void {
  const ownerIds = [...new Set(items.map((i) => i.ownerId).filter((x): x is number => x !== null))];
  if (!ownerIds.length) return;
  const names = new Map<number, string>();
  const vai = new Map<number, string[]>();
  for (const r of db()
    .prepare(`SELECT u.id, u.full_name${kemVai ? `, (SELECT group_concat(DISTINCT r.key) FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id AND ur.status = 'active') AS vai` : ''} FROM users u WHERE u.id IN (${DS_JSON})`)
    .all(JSON.stringify(ownerIds)) as any[]) { names.set(r.id, r.full_name); if (r.vai) vai.set(r.id, String(r.vai).split(',')); }
  const ql = nguoiQuanLy();
  for (const it of items) {
    if (it.ownerId === null) continue;   // đã có tên chữ, hoặc thật sự chưa có ai
    if (vai.has(it.ownerId)) it.ownerVai = vai.get(it.ownerId);
    it.owner = it.ownerId === toi ? null : (names.get(it.ownerId) ?? null);   // việc của chính người xem: không ghi tên (J7)
    it.mine = it.ownerId === toi || !!it.thayCho;   // N219 A2: `thayCho` chỉ có khi người xem là Head làm thay
    /* PTA rà #2619: bài chấm / Case & PA luôn tính vai GV (Head kiêm dạy lớp vẫn ở "GV quá hạn") — chỉ việc quản lý của người giữ vai QL mới `ownerQl`. */
    if (viecQuanLy(it, ql)) it.ownerQl = true;
  }
}

const nhomTrung = (ds: WorkItem[], khoa: (x: WorkItem) => string) => { const m = new Map<string, WorkItem[]>(); for (const x of ds) { const k = khoa(x); (m.get(k) ?? m.set(k, []).get(k)!).push(x); } return [...m.values()].filter((v) => v.length > 1); };
/** Vài chữ của mỗi câu, lấy từ chỗ các câu bắt đầu khác nhau; câu trống → ''. */
function chuKhacNhau(cau: string[]): string[] {
  let n = 0; while (cau[0][n] && cau.every((c) => c[n] === cau[0][n])) n++;
  const muc = cau[0].lastIndexOf(' · ', n), tu = n < 20 || cau.some((c) => c.length === n) ? 0 : muc >= 0 && n - muc < 20 ? muc + 3 : cau[0].lastIndexOf(' ', n) + 1;
  return cau.map((x) => { const c = x.slice(tu); return c && `${tu ? '…' : ''}${c.length > 40 ? `${c.slice(0, 40).trimEnd()}…` : c}`; });
}
/** Đợt 71f: hai PA cùng tên, cùng kỹ năng, cùng lượt của một HV → mỗi dòng kèm vài chữ mô tả PA; mô tả trống hoặc giống nhau thì "PA 1", "PA 2" theo thứ tự tạo. 0 câu. */
function phanBietPa(items: WorkItem[], chuPa: ReadonlyMap<string, string | null>): void {
  const coChu = items.filter((x) => (x.group === 'ghi_ket_qua_pa' && chuPa.has(x.key)) || (x.group === 'xac_nhan_pa' && x.pa));
  for (const ds of nhomTrung(coChu, (x) => `${x.group}|${x.studentId}|${x.kyNang ?? ''}|${x.contextLabel}|${x.ten ?? ''}`)) {
    ds.sort((a, b) => a.key.localeCompare(b.key, 'vi', { numeric: true }));
    const chu = chuKhacNhau(ds.map((x) => chuMotDong(chuPa.get(x.key) ?? x.pa?.moTa)));
    ds.forEach((x, i) => { x.phanBiet = chu[i] && chu.indexOf(chu[i]) === chu.lastIndexOf(chu[i]) ? chu[i] : `PA ${i + 1}`; });
  }
}
/** PR-GOP: gộp dòng (hàm chung `gopViecTheoLop`). OV-12h: bỏ Nhắc trên dòng. */
/**
 * Đợt 74 (N572, N409): hai việc Trao đổi với PH của một HV cùng nguồn thì hai dòng đọc giống hệt nhau → mỗi dòng thêm mấy chữ của nội dung GV gửi / tên vi phạm,
 * lấy từ chỗ các nội dung bắt đầu khác nhau (GV hay viết theo mẫu "L: … R: …"); vẫn trùng thì kèm ngày.
 * Một câu, chỉ khi có dòng trùng.
 */
function phanBietBaoPh(items: WorkItem[]): void {
  const nhom = nhomTrung;
  const nguon = (x: WorkItem) => `${x.studentId}|${x.contextLabel}|${x.nguoiTraLoi ?? ''}|${x.chiNhac ?? ''}`;
  const trung = nhom(items.filter((x) => x.group === 'bao_ph_yt' && x.studentId !== null && x.viecId), nguon);
  if (!trung.length) return;
  const viec = trung.flat();
  const chu = new Map((db().prepare(`SELECT v.id, COALESCE(th.noi_dung, (SELECT group_concat(COALESCE(vp.ten, vp.description), ', ') FROM violations vp WHERE vp.id = v.nhac_nho_id
        OR vp.id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = COALESCE(v.measure_id, v.bao_lai_cua)))) AS chu,
      COALESCE(th.tao_luc, (SELECT MAX(vp.occurred_on) FROM violations vp WHERE vp.id = v.nhac_nho_id
        OR vp.id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = COALESCE(v.measure_id, v.bao_lai_cua))), v.tao_luc) AS ngay
    FROM viec_bao_ph v LEFT JOIN tinh_hinh_hoc_tap th ON th.id = v.tinh_hinh_id WHERE v.id IN (${DS_JSON})`).all(JSON.stringify(viec.map((x) => x.viecId))) as { id: number; chu: string | null; ngay: string }[]).map((r) => [r.id, r]));
  for (const ds of trung) {
    const cau = ds.map((x) => chuMotDong(chu.get(x.viecId!)?.chu));
    chuKhacNhau(cau).forEach((c, i) => { if (c) ds[i].phanBiet = c; });
  }
  for (const x of nhom(viec, (y) => `${nguon(y)}|${y.phanBiet ?? ''}`).flat()) x.phanBiet = [x.phanBiet, ngayNgan(chu.get(x.viecId!)?.ngay ?? '')].filter(Boolean).join(' · ') || undefined;
}
const dungDong = (items: WorkItem[]): WorkItem[] => longViecConSos(gopViecTheoLop(items, nhanNhomViec) as WorkItem[]);   // YT-3: lồng việc con SOS (shared)

/**
 * `total` / `overdue` / `today` / `mine` = DÒNG hiển thị (sau gộp). S11 (chủ SP 05/11, thay SV-SO1): `viec` = số DÒNG việc của người đó (`demDongViec`,
 * dòng gộp "Cả lớp" = 1) · `viecQuaHan` = dòng quá hạn · `canLamNgay` = quá hạn + gần hạn (N148, `laGanHan` theo ngày nghiệp vụ) = BADGE Công việc và ô "Của tôi" (web `soCuaToi` = cùng `demDongViec`).
 */
export const demSo = (dong: WorkItem[], cuaToi: (i: WorkItem) => boolean = (i) => i.mine) => {
  /* Nợ #528: số việc = việc CỦA người đó — không đếm việc người khác giữ / chưa ai giữ (vd "Thêm PA" Case người khác). Dòng gộp cùng một người giữ việc. */
  const minh = demDongViec(dongCuaToi(dong, cuaToi), demoToday());   // N148: vàng theo ngày nghiệp vụ
  return {
    total: dong.length,
    overdue: dong.filter((i) => i.urgency === 'overdue').length,
    today: dong.filter((i) => i.urgency === 'today').length,
    mine: dong.filter((i) => i.mine).length,
    viec: minh.n,
    viecQuaHan: minh.quaHan,
    canLamNgay: minh.canLamNgay,
  };
};

/** MH4: gán khung cho mọi dòng việc từ bảng tra lớp đã nạp (không thêm câu SQL). Dòng không gắn lớp → `null`. */
function ganKhung(items: WorkItem[], lopCua: (classId: number | null | undefined) => { mode: string | null } | null) {
  for (const it of items) {
    const l = it.classId ? lopCua(it.classId) : null;
    it.khung = l ? khungCua(l.mode) : null;
    it.cn = it.classId ? bangLop().get(it.classId)?.branchId ?? null : it.cn ?? null;   // việc không gắn lớp: giữ chi nhánh đã gắn (Giao việc)
  }
}

/**
 * N141, Đợt 71f: hộp "Chọn người" — số việc / quá hạn của từng người, bằng số khi mở người đó (`viecCuaNguoi`). Một lần dựng "Tất cả" của người xem, thêm việc con mà
 * danh sách không ghi dòng riêng (`moiCon`).
 */
export function soViecNguoiChon(p: Principal, branchId?: number | null) {
  const ds = nguoiChonDuoc(p);
  if (!ds.length) return [];
  /* Đợt 63b: số từng người của Lead BPXL lấy đúng nơi mở ra khi chọn người đó.
     ponytail: một lần dựng việc mỗi người (đội BPXL vài người); đội lớn thì gom một lượt. */
  if (!phamViXemViec(p) && laLeadBpxl(p)) return ds.map((n) => { const s = viecCuaNguoi(p, n.id, branchId).summary; return { ...n, viec: s.viec, quaHan: s.viecQuaHan }; });
  const theoNguoi = new Map<number, WorkItem[]>(), thay = thayKhiChon(p), q = boCxCuaQt(p);
  for (const it of phamViXemViec(p) ? (myWork(q, { branchId, nguoi: 'tat-ca', moiCon: true }) as any).items as WorkItem[] ?? [] : []) if (it.ownerId !== null && thay(it)) (theoNguoi.get(it.ownerId) ?? theoNguoi.set(it.ownerId, []).get(it.ownerId)!).push(it);
  /* Dựng dòng riêng cho từng người như khi mở họ: việc họp, việc con SOS không nằm lẫn trong dòng SOS của người khác. */
  return ds.map((n) => { const s = demSo(dungDong(theoNguoi.get(n.id) ?? []), (i) => i.ownerId === n.id); return { ...n, viec: s.viec, quaHan: s.viecQuaHan }; });
}

/**
 * VIỆC CỦA MỘT GIÁO VIÊN KHÁC, người xem là Quản lý/Quản trị (`/my-work?nguoi={id}` và hồ sơ GV — PR-GV Q4).
 * Chuyển nguyên từ route; phép kiểm chi nhánh dùng `phamViHoSoGv` (vai hoặc phân công đang hiệu lực) để Công việc
 * không 403 khi hồ sơ GV trả 200.
 */
/** `chi`: chỉ đọc các nhóm này (panel việc tay hỏi danh sách có việc đó không). */
export function viecCuaNguoi(p: Principal, nguoi: number, branchId?: number | null, chi?: readonly WorkGroupKey[]) {
  const { xemViec, pv, x, tuChon } = gvDangXem(p, nguoi);
  /* PR-OV2a: Admin chỉ thấy nhóm Chấm điểm của GV. SUA-LOI-CV: việc Chấm Speaking của GV chỉ tính lớp FT chi nhánh người xem quản lý. */
  /* N141: TVV (không `work.view`) — đúng "Của tôi" của người đó (`GET /my-work`: chỉ nhóm việc TVV). */
  const duoc = xemViec === 'cham-diem' ? new Set<WorkGroupKey>(['score']) : !can(x, PERMISSIONS.WORK_VIEW, { anyScope: true }) ? NHOM_VIEC_TVV : undefined;
  const chiNhom = chi ? new Set(chi.filter((g) => !duoc || duoc.has(g))) : duoc;
  const w = myWork(x, { branchId, cnCheo: pv.branchIds, monChuaGv: true, ...(chiNhom ? { chiNhom } : {}) }) as any;
  w.items ??= [];   // GV chưa phân công lớp nào: `myWork` trả không có `items` (trước đây 500)
  napTruocPhamVi(w.items.map((it: any) => it.studentId));   // `can()` từng dòng bên dưới đọc bộ nhớ, không N+1
  /*
   * OV-11c (PT-7): việc Vận hành giao cho GV (không gắn lớp) được tính — người xem đã qua `phamViHoSoGv` (GV thuộc chi nhánh mình); hồ sơ GV và
   * "Của một GV" cùng số. Dòng khác: theo phạm vi lớp / em của người xem.
   */
  /*
   * SUA-LOI-CV (chủ SP 05/11, thay "không vào Của một GV" của OV-13g): xem việc GV = theo dõi đúng cái GV đó thấy — có việc "Chấm Speaking · n bài"
   * (không hạn, không đếm vào số việc — `demDongViec` bỏ chấm chéo, T18). Dòng chấm chéo theo lớp chỉ có ở "Tất cả" của QL, không ở đây.
   */
  /* N226 L-VT3: việc tay tự giao chỉ người đó (+ theo dõi) thấy — không vào việc / số của người khác xem. */
  const loc = (w.items as WorkItem[]).filter((it) => !it.tuGiao && (!laViecChamCheo(it) || it.key === KHOA_CHAM_SPEAKING));
  const lt = lamThayCua(p, loc);
  const cuaGv = new Set(loc.filter((it) => it.mine).map((it) => it.key));   // `mine` gốc (của GV đó) — bị ghi đè `false` bên dưới
  /* RA-LOI-0711f (chủ SP 06/11 "QL chỉ thấy việc chi nhánh mình" — mới hơn PT-7 ở trên): việc Giao việc của chi nhánh người xem không quản lý thì ẩn
     (`cn` = `tasks.branch_id`, đã đọc sẵn — 0 câu thêm); việc không gắn chi nhánh vẫn hiện. */
  const trongCn = tuChon ? thayKhiChon(p) : (it: WorkItem) => it.group !== 'mgmt' || pv.branchIds == null || it.cn == null || pv.branchIds.includes(it.cn);
  const xemDuoc = (it: WorkItem) => (it.group === 'mgmt' && it.classId === null && it.studentId === null
      && trongCn(it)) || it.key === KHOA_CHAM_SPEAKING
    || ((it.classId !== null || it.studentId !== null) && trongCn(it) && can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: it.classId, studentId: it.studentId }));
  /*
   * CV-TAB b (chủ SP 06/11): QL một chi nhánh chỉ thấy việc ở chi nhánh mình (lọc quyền xem lớp / em ở trên — đã đúng từ trước); việc của GV ở chi nhánh
   * khác không hiện, chỉ ghi TÊN chi nhánh đó cho dòng "… dạy cả {CN} — việc ở đó do QL {CN} theo dõi". Chi nhánh GV dạy = lớp của phân công đang hiệu lực
   * (`x.assignments`, đã nạp) mà người xem không xem được; tên: bảng nhỏ nhớ theo tiến trình (0 câu khi DB chưa đổi).
   */
  const homNay = demoToday();
  const cnAnIds = new Set(x.assignments.filter((a) => activeAt(a, homNay) && !can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: a.classId }))
    .map((a) => bangLop().get(a.classId)?.branchId).filter((b): b is number => b != null));
  const cnAn = cnAnIds.size ? bangChiNhanhNho().filter((b) => cnAnIds.has(b.id)).map((b) => b.name) : [];
  const items = loc
    .filter(xemDuoc)
    .map((it: any) => ({
      ...it,
      owner: it.ownerId === x.userId ? x.fullName : it.owner,
      mine: false,
      lamThay: lt(it),
      /* N225: việc dựng theo góc nhìn GV `x` — ô đổi người chấm theo NGƯỜI XEM (quản lý chi nhánh lớp; CX chỉ thấy tên, N52). 0 câu (`bangLop`). */
      doiCham: it.doiCham && quanLyDoiCham(p, bangLop().get(it.classId)?.branchId ?? null) ? it.doiCham : undefined,
    }));
  const groupsByKey = new Map<string, any[]>();
  for (const it of items) (groupsByKey.get(it.group) ?? groupsByKey.set(it.group, []).get(it.group)!).push(it);
  const groups = w.groups
    .map((g: any) => ({ ...g, items: groupsByKey.get(g.key) ?? [] }))
    .filter((g: any) => g.items.length > 0)
    .map((g: any) => ({
      ...g,
      overdue: g.items.filter((i: any) => i.urgency === 'overdue').length,
      today: g.items.filter((i: any) => i.urgency === 'today').length,
    }));
  const dong = dungDong(items);
  /* V5 SV-SO1 (brief 7): xem việc người khác = chế độ theo dõi (`chiXem`); dòng nào người xem làm thay được thì `lamThay` (quyền máy chủ thật). */
  /* AUDIT-1611 P1-03: `cuaGv` (khoá việc CỦA GV đó, không gồm làm thay) — hồ sơ GV đếm như badge; route bỏ trước khi trả (`nheMyWork`). */
  return { summary: { ...demSo(dong, (i) => cuaGv.has(i.key)), mine: 0 }, items, dong, groups, scopeEmpty: false, xemNguoiKhac: true, chiXem: true, cnAn, cuaGv };
}

/**
 * N560 ⑤ (chủ SP 30/12): "Tất cả" của Lead BPXL = mọi việc của Lead + mọi việc của từng người trong đội, việc máy giao hay giao tay, đúng tập thấy khi chọn người đó
 * (`viecCuaNguoi`: việc tự giao vẫn riêng, N226) + việc BPXL chưa ai giữ hoặc người ngoài đội giữ (N118).
 * ponytail: một lần dựng việc mỗi người (đội vài người, BPXL thuần 2–4 câu nhờ bộ nhớ request), như `/my-work/nguoi-chon`; đội lớn thì gom một lượt.
 */
export function viecDoiBpxl(p: Principal, branchId?: number | null) {
  const khung = myWork(p, { branchId, nguoi: 'tat-ca', tachCuaToi: true, chiNhom: NHOM_VIEC_BPXL }) as any;
  const doi = nguoiChonDuoc(p), trongDoi = new Set(doi.map((n) => n.id));
  const da = new Set<string>(), items: WorkItem[] = [], dong: WorkItem[] = [];
  /* Gộp dòng trong việc của MỘT người, không gộp chéo người: số của đội = tổng từng người. */
  const them = (ds: readonly WorkItem[]) => { const moi = ds.filter((it) => !da.has(it.key)); for (const it of moi) da.add(it.key); items.push(...moi); dong.push(...dungDong(moi)); };
  them(((myWork(p, { branchId }) as any).items ?? []).filter((it: WorkItem) => it.mine));
  for (const n of doi) { const v = viecCuaNguoi(p, n.id, branchId); them(v.items.filter((it: WorkItem) => v.cuaGv.has(it.key) && it.key !== KHOA_CHAM_SPEAKING).map((it: WorkItem) => (it.ownerId == null ? { ...it, ownerId: n.id, owner: n.ten } : it))); }
  them((khung.items ?? []).filter((it: WorkItem) => !it.mine && !(it.ownerId != null && trongDoi.has(it.ownerId))));
  return { ...khung, summary: demSo(dong), items, dong, groups: [] };
}

/** Người xem (QL / QT / Admin) theo dõi việc của GV `nguoi` — quyền như hồ sơ GV (`phamViHoSoGv`). Dùng chung `viecCuaNguoi` và hàng đợi Chấm Speaking của GV đó (CV-SUA-1011). */
export function gvDangXem(p: Principal, nguoi: number) {
  /* N141: người trong bộ chọn (Head → GV · GĐCN → GV + Head · QT → mọi nhân sự · Lead TVV → TVV đội · Lead BPXL → BPXL) — phạm vi số liệu = chi nhánh của luật chọn. */
  const chon = nguoiChonDuoc(p, nguoi)[0];
  if (chon) return { tuChon: true, xemViec: 'het' as const, pv: { branchIds: cnLuatChon(p), laChinhMinh: false, ten: chon.ten }, x: loadPrincipal(nguoi) };
  /* Đường cũ (CX, Admin xem GV qua hồ sơ GV) — trừ grant Lead TVV: Lead chỉ xem đội (N141, ID ngoài đội → 403). */
  const q = boLeadTvv(p);
  const xemViec = phamViXemViec(q);
  if (!xemViec) throw forbidden(q.grants.length < p.grants.length || coBoChonNguoi(p) ? 'Người này không thuộc đội / phạm vi bạn được xem.' : 'Bạn chỉ xem được việc của mình.');
  return { tuChon: false, xemViec, pv: phamViHoSoGv(q, nguoi), x: loadPrincipal(nguoi) };
}
/* N141: Quản trị xem việc của một người thì thấy đủ, kiêm CX cũng vậy (phần lọc CX chỉ áp cho trang "Tất cả"). */
const boCxCuaQt = (p: Principal): Principal => (p.roleKeys.includes('system_admin') ? boVaiCx(p) : p);
/**
 * Đợt 71f: việc nào của người đã chọn được thấy — một luật cho số ở hộp Chọn người và danh sách khi mở: chi nhánh của luật chọn (N549: lớp ở chi nhánh người xem chỉ dạy
 * thì ẩn) · người xem có vai CX, Lead TVV: thêm chi nhánh của vai đó, và không thấy việc học thuật ngoài chi nhánh mình làm Head, GĐCN (như "Tất cả", N522 ⑪).
 */
function thayKhiChon(nguoiXem: Principal): (it: WorkItem) => boolean {
  const p = boCxCuaQt(nguoiXem);
  const cn = cnLuatChon(p), cx = coVaiCx(p) ? p.grants.filter((g) => g.roleKey === 'cx').map((g) => g.branchId) : null;
  return (it) => (cn == null || it.cn == null || cn.includes(it.cn) || !!cx?.some((b) => b === null || b === it.cn))
    && (!cx || !laViecHocThuat(it) || laHeadGdcnCua(p, it.cn ?? null));
}


/**
 * V5 SV-SO1: người xem LÀM THAY được việc này không — cùng quyền máy chủ kiểm khi lưu: Nhập điểm = `editableSkills` (QL / Admin / QT nhập hộ qua
 * `score.override` / `plan.week` — `06` điểm 1) đủ mọi kỹ năng của việc; Case học thuật = `SOS_EDIT` theo ngữ cảnh Case (`ctxSuaCaseNhieu` — như `cases.ts`);
 * Phối hợp SOS · Xử lý vi phạm · Đã thực hiện = `DISCIPLINE_MANAGE` (N64) · Bàn giao = `coTheRaLenh` lớp nguồn (N64). Việc chưa phân công / việc khác: chỉ theo dõi.
 */
export function lamThayCua(p: Principal, items: readonly WorkItem[]): (it: WorkItem) => boolean {
  const ctx = ctxSuaCaseNhieu(items.filter((it) => it.caseId && laViecHocThuat(it)).map((it) => it.caseId!), coKhoa(CASE_MO_DA_NAP) ? nho(CASE_MO_DA_NAP, () => []) : undefined);
  const doi = doiBpxl(p);   // N118, N141, N554: Lead BPXL làm thay mọi việc của đội, cùng luật `lamThayVh` (danh sách không có việc khung). Người khác 0 câu
  return (it) => {
    if (it.ownerId === null) return false;   // việc chưa có người giữ (chưa phân công): không "làm thay" ai
    if (it.group === 'score') return !!it.classId && !!it.kns?.length && editableSkills(p, it.classId, it.kns).length === it.kns.length;
    /* SUA-QL-PHOIHOP (luật Phối hợp SOS, chủ SP 11/11): GVCN làm, QL / Quản trị theo dõi + làm thay — cùng quyền máy chủ kiểm khi lưu (`requireLam` → DISCIPLINE_MANAGE). */
    if (it.group === 'phoi_hop_sos') return !!it.classId && can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId: it.classId });
    /* N64 (chủ SP 22/11, thay SV-SO1 "QL chỉ theo dõi"): Xử lý vi phạm · Đã thực hiện — QL / Quản trị làm thay GVCN, cùng quyền máy chủ kiểm khi lưu
       (`requireManageDiscipline` → DISCIPLINE_MANAGE theo em + lớp đang học = `it.classId`). Không câu thêm. */
    if (it.group === 'yt_xu_ly' || it.group === 'yt_thuc_hien') return !!it.classId && can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId: it.classId, studentId: it.studentId ?? undefined });
    /* N64 (PTA 22/11): Bàn giao (chuyển lớp · môn · đổi GV) — Head lớp (nguồn) điền / xác nhận thay, không hỏi; cùng quyền máy chủ (`quyenBanGiao` / `quyenViec` → `coTheRaLenh`). */
    if (it.group === 'ban_giao') return !!it.classId && coTheRaLenh(boVaiCx(p), it.classId);
    /* N128 ④: việc Vận hành của người khác ("Tất cả") — người quản lý Vận hành của chi nhánh việc sửa / đổi người / hạn (cùng hàm máy chủ `coQuyenViec`). */
    if (it.group === 'mgmt') return (!it.tuGiao && doi.has(it.ownerId)) || quanLyVanHanh(p, { branchId: it.cn ?? null, anyScope: it.cn == null });
    /* bcph 30/11: Báo cáo PH của GV khác — Head / Quản trị chi nhánh lớp viết hộ, cùng quyền máy chủ khi lưu (`quyenBc().vietHo`, không câu thêm). */
    if (it.group === 'bao_cao_ph') { const c = it.classId ? bangLop().get(it.classId) : undefined; return !!c && c.branchId != null && quyenBc(p, { id: it.classId!, branch_id: c.branchId }).vietHo; }
    /* N64 (PTA rà #1983 — "mọi loại việc"): cờ = phép kiểm máy chủ khi lưu, theo lớp của dòng (đã có, không câu thêm; em khác chi nhánh lớp hiếm — máy chủ vẫn kiểm lại).
       · Khai bậc · Phối hợp (baoph:) · Hỏi tình hình: `requireManageDiscipline` / `canManageDiscipline` → DISCIPLINE_MANAGE.
       · Trả lại: `coTheLam` = DISCIPLINE_MANAGE trừ chính người trả. · Bước tiếp / Thi thật: `coQuyenBuocTiep` (+ GVCN lớp cuối cho thi thật).
       · Xem NX S: `quyenPhuTrachS` (không SOS_EDIT). · Mini Test: `quyenGhiMiniTest` (REQUEST_APPROVE · GVCN; không SOS_EDIT). · Chốt ngày thi: `luuLichThi` → STUDENT_EDIT / STUDENT_EDIT_INFO. */
    const lop = it.classId ? { classId: it.classId } : null;
    if (it.group === 'khai_bac' || it.group === 'phoi_hop' || it.group === 'yt_hoi_tinh_hinh') return !!lop && can(p, PERMISSIONS.DISCIPLINE_MANAGE, lop);
    if (it.group === 'yt_tra_lai') return !!lop && can(p, PERMISSIONS.DISCIPLINE_MANAGE, lop) && it.nguoiTraId !== p.userId;
    if (it.group === 'buoc_tiep') return !!lop && coQuyenBuocTiepCtx(p, lop);
    if (it.group === 'thi_that') return !!lop && (coQuyenBuocTiepCtx(p, lop) || isCoreTeacherOf(p, lop.classId));
    if (it.group === 'xem_nx_s') return !!lop && (isCoreTeacherOf(p, lop.classId) || can(p, PERMISSIONS.SCORE_OVERRIDE, lop) || qlDiem(p, lop));
    /* PTA rà #1989 P1: KHÔNG tin cờ đặt sẵn trên dòng — ở "Của một GV" cờ đó là của GV đang được xem (CX thấy form, lưu 403). "Tất cả" vẫn OR cờ sẵn ở nơi gọi. */
    if (it.group === 'mini_test') return !!lop && (can(p, PERMISSIONS.REQUEST_APPROVE, lop) || isCoreTeacherOf(p, lop.classId));
    /* KC-2 (N88, N118, N126 ⑬ — chủ SP 02/12 "hiện thì làm được"): cùng quyền máy chủ khi lưu, 0 câu (vai nạp sẵn).
       · Nhận thông tin: người giữ · Head / Quản trị / CX chi nhánh · lead BPXL (= `coTheHoanThanh` / `coTheDoiNguoi` nhan_tin).
       · Trao đổi với PH · Meeting phía TVV (cả dòng gộp n HV): Head / Quản trị / CX chi nhánh (N203: Lead TVV chỉ khi người giữ là TVV cùng chi nhánh — `vaiQuanLyLam`).
       · Bổ sung hồ sơ thiếu: STUDENT_EDIT / STUDENT_EDIT_INFO theo lớp (như `chot-ngay-thi`). */
    if (it.group === 'nhan_tin') return vaiQuanLyLam(p, it.cn ?? null, [it.ownerId]) || laLeadBpxl(p);   // N203: Lead TVV chỉ việc TVV cùng chi nhánh
    /* N141 XM-1: Xếp lịch họp của BPXL — lead BPXL / người quản lý chi nhánh làm thay (= `coTheHoanThanh` giaoViec: meeting → vaiQuanLy, xếp lịch → laLeadBpxl). */
    if (it.group === 'meeting_xep_lich') return vaiQuanLyLam(p, it.cn ?? null, [it.ownerId]) || laLeadBpxl(p);
    if (it.group === 'bao_ph_yt' || it.group === 'phoi_hop_tvv') return vaiQuanLyLam(p, it.cn ?? null, [it.ownerId]);
    if (it.group === 'bo_sung_ho_so') return !!lop && (can(p, PERMISSIONS.STUDENT_EDIT, lop) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, lop));
    if (it.key.startsWith('chot-ngay-thi:')) return !!lop && (can(p, PERMISSIONS.STUDENT_EDIT, lop) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, lop));
    /* Lỗi cẩm nang 03/12 (N74): việc Head tính lúc đọc nay đứng tên `headCua` — người khác làm thay theo cùng quyền khi lưu (Chốt lộ trình: class.edit · Xếp lịch MT: case.approve). */
    if (it.group === 'chot_len_ft') return !!lop && can(p, PERMISSIONS.CLASS_EDIT, lop);
    /* N140 PR-A2: Nhận Case — Quản lý duyệt Case chọn thay người nhận (`nhanCase` → CASE_APPROVE); theo lớp, không tra chi nhánh theo em. */
    /* Đợt 36a: Xếp lịch MT của HV thiếu MT cũng theo lớp — hỏi kèm HV thì GĐCN tốn một câu mỗi HV. */
    if (it.group === 'nhan_case' || it.key.startsWith('thieu-mt:')) return !!lop && can(p, PERMISSIONS.CASE_APPROVE, lop);
    if (it.group === 'missing_data' && it.key.startsWith('moc:')) return !!lop && can(p, PERMISSIONS.CASE_APPROVE, { ...lop, studentId: it.studentId ?? undefined });
    const c = it.caseId ? ctx.get(it.caseId) : undefined;
    return !!c && laViecHocThuat(it) && can(p, PERMISSIONS.SOS_EDIT, c);
  };
}
