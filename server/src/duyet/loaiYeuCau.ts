/**
 * GIAO KÈO LOẠI THẺ CỦA HỘP CHỜ DUYỆT (PR-DUYET) — ĐÂY LÀ THỨ PR-SOS / YT4 / LT2 / MT ĐỌC.
 *
 * Một loại thẻ = một khoá ở cuối `LOAI_YEU_CAU` + một dòng `LOAI_YC_META` (shared/domain/yeuCauDuyet.ts) + MỘT phần tử ở cuối
 * `DINH_NGHIA_LOAI` dưới đây. Luồng nguồn tạo thẻ bằng `taoYeuCau` trong giao dịch của mình; quyết định đi qua hộp
 * (`duyetYeuCau` / `tuChoiYeuCau` / `traLoiYeuCau` ở yeuCau.ts) gọi `khiDuyet`/`khiTuChoi`/`khiTraLoi` TRONG giao dịch của hộp.
 * Hàm nguồn tự gọi `chotYeuCau` (idempotent) — đường cũ không qua hộp vẫn chốt đúng thẻ.
 */
import { chinhKyNangCho, xetXongPa } from '../cases/chonKyNang.ts';
import { HV_DANG_HOC_SQL } from '../students/tamDung.ts';
import { sqlNguongMiniTest } from '../platform/cauHinh.ts';
import type { Principal } from '../permissions.ts';
import { chuPhanTram, laMtFt,
  BAC_0_NHAN, PERMISSIONS, ROUTE_KHAC, chuMotDong, chuTron, moTaPa, tenKhac, tenRoute, BAC_CO_MEETING, bacNgan, CO_DIEM_SQL, INTERVENTION_KIND_LABEL, LY_DO_HET_HAN_BO, LY_DO_SUA_KHAI_LECH, CO_PHIEU_SQL, hienONgay, nguongMiniTest, REGULAR_SKILLS, bacKeTiep, bacTheoThang, laLoaiThang, CASE_OUTCOME_LABEL, MAU_MO_TA_CASE, caseTopicLabel, chuThat, laWl, hanKyGhiKetQua, soNgayKyKqPa, duongHoSoHocVien, kindCuaBac, moTaBoTro, nhanDotNgan, nhanLoaiXuLy, outcomeLabelFor, shortDate, tenMonNgan, tuanLich,
  type CaseOutcome, type InterventionKind, type LoaiYeuCau, type TrangThaiYc,
  type TruongDeXuat, type TruongYeuCau,
} from '../../../shared/domain/index.ts';
import { apDungKetThucCase, apDungKetThucPa, apDungXinXoa, caseCuaPa, dongKhepCase, dongKhepPa, huyQuyetDinhPa, moiHanTheCuaCase, moiHanTheCuaPa, moLaiCase, napTenCase, parseMetrics, respondToPlan, tenNganCaseSv } from '../cases/cases.ts';
import { khoiPhucRac } from '../platform/khoiPhucRac.ts';
import { apDungDoiPa, doiPaHuyDuoc, duLieuDoiPa, rutDoiPa, tenLoaiPa } from '../cases/doiPa.ts';
import { apDungGiuPaGv, apDungKhongTheoDoi, quetGiuPaGv, rutKhongTheoDoi, suaKhongTheoDoi, tuChoiKhongTheoDoi } from '../cases/sosAuto.ts';
import { chuTheDoiLan2, decideAbsenceMove, huyQuyetDinhDoi, sweepExpiredMoves } from '../fasttrack/absence.ts';
import { attemptHref } from '../fasttrack/attempts.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import { addJourney, writeAudit } from '../platform/audit.ts';
import { db, tx } from '../db.ts';
import { chotHanXuLy } from '../yThuc/trangThai.ts';
import { demoToday } from '../demoConfig.ts';
import { gvcnCuaEm } from '../yThuc/access.ts';
import { conLam } from '../worklist/hieuLuc.ts';
import { badRequest, chuTuDo, conflict, forbidden } from '../util.ts';
import { reviseTarget, updateCycle } from '../fasttrack/cycles.ts';
import { dongDaoDoiLoTrinh } from '../fasttrack/doiLoTrinh.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { huyLuotChuaDiem } from '../fasttrack/mt0.ts';
import { duocDoiLoTrinh } from '../fasttrack/monDangKy.ts';
import { chuyenCaseSangLoTrinh } from '../cases/systemClose.ts';
import { dongDaoChuyenNgay } from '../classes/hoanTacChuyenNgay.ts';
import { NHAN_TRUONG_DE_XUAT, TRUONG_TU_AP, hienTaiCua, kiemGiaTriDeXuat, lyDoDeXuat } from './deXuatSua.ts';
import { CO_THE_KHONG_THEO_DOI, LY_DO_DU_PA, LA_CASE_MT, LY_DO_KHI_MO_LAI, NOT_UNCONFIRMED_PRESET, PA_DANG_CHAY, PA_DE_CHON, TOI_DA_PA_CHAY, dongBoTrangThaiCase, soPaDangChay } from '../cases/sosState.ts';
import { phanHien } from './phanThe.ts';
import { chotYeuCau } from './yeuCau.ts';
import type { BanGhiDao, DongChup } from '../platform/ghiDao.ts';
import { BAC_DANG_CO_SQL, BAC_RF_SQL, trangThaiYThuc, type EmYThuc } from '../yThuc/trangThai.ts';
import { dongBoNhacNho } from '../yThuc/nhacNho.ts';
import { apDungDeXuatChuyenLop, kiemDeXuatChuyenLop } from '../classes/lenhChuyen.ts';
import { apDungSuaKhai, chotDeXuatYThuc, duyetThuHoiYThuc, giuTenLucQuyet, quetYThucHetHan, huyThuHoiYThuc, kiemNguoiGuiYThuc, kiemRutSuaKhai, rutDeXuatYThuc, soLieuThuHoi, suaDeXuatYThuc } from '../yThuc/xuLy.ts';
import { dongMeetingHuyDuyet, dongViecTheoXuLy } from '../yThuc/baoPhTvv.ts';
import { apDungDeNghiHan, donChuongDeNghiHan, huyDuocDoiHan, huyDuyetHan } from '../worklist/deNghiHan.ts';
import { THE_CHET_SQL, chanDuaVeCho, chanPhanVeCho, chayBuocBiBo, dongCuaPhan, dongCuaThe, dongTheoThe, duyetBoBuoc, goTinKyNang, quyetPhanBo } from '../yThuc/chonBuocSos.ts';
import { apDungDeNghiBo, chayLaiSauDung, huyQuyetDinhBo, phuDungCua } from '../yThuc/deNghiBo.ts';
import { VIEC_DA_DONG_SQL } from '../worklist/giaoViec.ts';
import { fmtBand } from '../../../shared/domain/display.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { type DongDiem, docDiemChot } from '../../../shared/domain/diemChot.ts';
import { nhanDot } from '../../../shared/domain/phanTich.ts';

/**
 * PR-YT4 — vì sao em cần Báo QL (null = không): bắt buộc quá hạn · đã duyệt chưa thực hiện quá 5 ngày. Chủ SP 06/11: vi phạm Mới quá 5 ngày chưa xem
 * KHÔNG Báo QL nữa — vẫn "Quá hạn n ngày" + việc "Xem" đỏ ở Công việc GVCN (`trangThaiViPham`, V4-5 giữ hạn), chỉ bỏ thẻ Báo QL.
 * (K3-37). Em Tạm dừng không Báo QL (T65). `viec` = tiền tố khoá việc trong Công việc của GVCN (Nhắc trỏ đúng dòng).
 */
export function lyDoBaoLenYThuc(em: EmYThuc | undefined): { viec: 'yt_xu_ly' | 'yt_thuc_hien'; ngan: string; cau: string; viecId: number } | null {
  /* PR-S3F #12: lớp CHƯA có GVCN vẫn Báo QL (thẻ không có `ownerId`) — đúng là lúc QL cần biết nhất. */
  if (!em || em.tamDung) return null;
  const tt = [...em.viPham.values()];
  const xuLy = tt.filter((x) => x.lyDoQuaHan === 'xu-ly').length;
  if (xuLy) return { viec: 'yt_xu_ly', viecId: em.studentId, ngan: `${em.soBatBuoc} vi phạm chưa xử lý`, cau: `${em.soBatBuoc} vi phạm bắt buộc xử lý đã quá hạn` };
  /* PR-S3F #7: quá hạn tính trên MỌI đề xuất đã duyệt — nêu lần xử lý quá hạn sớm nhất; khoá việc theo id lần xử lý (`yt_thuc_hien:{id}`). */
  const qua = em.daDuyet.find((x) => x.quaHan);
  if (qua) {
    const nhan = nhanLoaiXuLy(qua.kind, qua.customName);
    return { viec: 'yt_thuc_hien', viecId: qua.id, ngan: `${nhan} đã duyệt chưa thực hiện`, cau: `${nhan} Head đã duyệt, quá hạn chưa thực hiện` };
  }
  return null;
}

/**
 * Đợt 76a, sau Hoàn tác Rút đề xuất xử lý vi phạm: số tệp vừa trống đã cấp cho tệp khác thì `daoLai` chèn lại tệp với số mới → `bang_chung` của thẻ trỏ theo. Số không đổi thì không ghi.
 * Tệp cũ, mới khớp theo khoá kho, tên và giờ tải.
 */
function traBangChung(yc: YeuCauRow, g: BanGhiDao): void {
  type Tep = { id: number; url: string; display_name: string; created_at: string };
  const cu = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: Tep[] }[]).filter((m) => m.k === 'xoa' && m.bang === 'attachments').flatMap((m) => m.truoc);
  if (!cu.length) return;
  const khoa = (t: Tep) => JSON.stringify([t.url, t.display_name, t.created_at]);
  const nay = new Map((db().prepare(`SELECT id, url, display_name, created_at FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?`).all(yc.doi_tuong_id) as Tep[]).map((t) => [khoa(t), t.id]));
  const moi = new Map(cu.map((t) => [t.id, nay.get(khoa(t)) ?? t.id])), the = db().prepare('SELECT bang_chung AS b FROM yeu_cau_duyet WHERE id = ?').get(yc.id) as { b: string | null };
  if (the.b && cu.some((t) => moi.get(t.id) !== t.id)) db().prepare('UPDATE yeu_cau_duyet SET bang_chung = ? WHERE id = ?').run(JSON.stringify((JSON.parse(the.b) as number[]).map((id) => moi.get(id) ?? id)), yc.id);
}

export type YeuCauRow = {
  id: number; loai: LoaiYeuCau; doi_tuong_loai: string; doi_tuong_id: number; hoc_vien_id: number | null;
  lop_id: number | null; chi_nhanh_id: number | null; nguoi_xin: number | null; ly_do: string | null; du_lieu: string | null;
  han_duyet: string | null; trang_thai: TrangThaiYc; tao_luc: string;
};

/** Dữ liệu nạp TRƯỚC cho cả danh sách (một câu mỗi bảng) — `moTa` chỉ đọc từ đây. `them`: phần riêng của loại (từ `nap`). */
export type NguCanhThe = {
  homNay: string;
  /** N334: thẻ đang chờ mà hết hạn thì web làm theo người gửi (loại có `tuDuyetKhiHet`, gửi từ ngày áp dụng). */
  tuDuyetHet?: ReadonlySet<number>;
  hocVien: Map<number, string>;
  lop: Map<number, string>;
  nguoi: Map<number, string>;
  /** [XM] #939: vai người gửi với em / lớp của thẻ (theo id yêu cầu). */
  vaiXin?: Map<number, string>;
  them: Map<number, any>;
};

export type DinhNghiaLoai = {
  loai: LoaiYeuCau;
  /** PTA rà #2190 (5d): thẻ là VIỆC CỦA LỚP lúc tạo (GVCN / GV lớp đó giữ) — phạm vi duyệt + hộp theo lớp + chi nhánh LÚC TẠO kể cả khi em đã đổi chi nhánh
   *  (Rulebook: việc theo lớp nguồn). Không đặt → thẻ của em theo chi nhánh HIỆN TẠI của em (`yeuCau.ts` `cnCuaThe`). */
  theoLopTao?: true;
  /** Áp quyết định vào bảng nguồn — chạy TRONG tx của hộp. Hàm nguồn tự gọi `chotYeuCau`; không gọi cũng được, hộp chốt sau. */
  khiDuyet?: (p: Principal, yc: YeuCauRow, vao: { ghiChu: string | null; duLieu?: unknown }) => void;
  khiTuChoi?: (p: Principal, yc: YeuCauRow, lyDo: string) => void;
  khiTraLoi?: (p: Principal, yc: YeuCauRow, traLoi: string) => void;
  /**
   * PR-LUI-a2: HUỶ QUYẾT ĐỊNH bấm nhầm — đảo quyết định ở bảng nguồn (TRONG tx của hộp); ném khi không đảo sạch được. Loại không có = không huỷ.
   * `huyDuoc`: thẻ nào trong lô (đã quyết, trong ngày) bảng nguồn còn cho huỷ — MỘT câu, cho cờ `coTheHuy` ở tab Đã xử lý.
   */
  khiHuy?: (p: Principal, yc: YeuCauRow) => void;
  /** PR-05 (B1-07): khoá chuông KẾT QUẢ mà bảng nguồn gửi khi áp quyết định (ngoài `duyet_ket_qua:<id>` của hộp) — Huỷ quyết định đổi đuôi các khoá này
   *  để lần quyết lại tạo chuông MỚI (không thì upsert giữ tin cũ đã đọc → người nhận không biết). */
  khoaTinKetQua?: (yc: YeuCauRow) => string[];
  /** Có `khiHuy`: huỷ quyết định xong thì thẻ ĐÓNG (`tu_dong` + lý do này) thay vì về "chờ" — loại không còn bước duyệt (N125: thu hồi áp ngay). */
  huyThanhDong?: string;
  /**
   * RKC-3c (PTA 07/11): loại có `dao` mà dữ liệu ĐÃ ĐỔI sau quyết định (bản ghi đảo không đảo được / `chan`) hoặc quyết định ghi trước khi có Hoàn tác →
   * thay vì 409, hộp HỎI `cau` rồi gọi `lam` áp lại trạng thái trước quyết định TỪ HIỆN TẠI (đi thẳng). `g` = bản ghi đảo nếu có.
   */
  huyThang?: { cau: string; lam: (p: Principal, yc: YeuCauRow, g: BanGhiDao | null) => void; giuChan?: boolean };
  huyDuoc?: (conn: any, ds: YeuCauRow[]) => Set<number>;
  /**
   * Q-RL2c (N24 ②): loại KHÔNG có `khiHuy` — các dòng nguồn quyết định này đổi; hộp chụp chúng (cùng thẻ) bằng `GhiDao` lúc quyết, Huỷ quyết định
   * = `daoLai` (409 nếu dòng nào đã đổi sau). `k`: 'sua' chụp dòng sẽ sửa · 'them' theo dõi dòng mới · 'ca' cả hai. Không khai = quyết định đó không huỷ.
   */
  dao?: {
    duyet?: (yc: YeuCauRow) => DongDao[]; tuChoi?: (yc: YeuCauRow) => DongDao[];
    /**
     * Việc làm SAU quyết định ở DÒNG KHÁC (không có trong ảnh chụp) khiến đảo sai → câu chặn (409); null = không chặn. Gọi lúc Huỷ và lúc tính cờ
     * Hoàn tác của một thẻ. `yc` là thẻ hiện tại (đã quyết, có `xu_ly_luc`), `g` là bản ghi đảo.
     */
    chan?: (conn: any, yc: YeuCauRow & { xu_ly_luc?: string | null }, g: BanGhiDao) => string | null;
    /** N282: ngay sau khi Huỷ quyết định đảo xong (cùng giao dịch; `yc` là thẻ TRƯỚC khi huỷ) — phần nguồn không chụp. */
    sau?: (p: Principal, yc: YeuCauRow) => void;
  };
  /** Đợt 62b (N539 ②): thẻ nhiều phần — quyết MỘT phần (`yeuCau.ts` `quyetPhan`), các dòng nó đụng, câu chặn và việc làm sau khi Hoàn tác phần đó. */
  phan?: { lam: (p: Principal, yc: YeuCauRow, ma: string, dongY: boolean) => void; dao: (yc: YeuCauRow, ma: string, chay: boolean) => DongDao[]; chan: (ma: string, luc: string) => string | null; sau: (yc: YeuCauRow) => void };
  /**
   * OV-7a: NGƯỜI GỬI sửa / rút thẻ còn chờ (loại trong `LOAI_NGUOI_XIN_SUA`) — chạy TRONG tx của hộp. `khiSua` kiểm như lúc gửi và trả phần thẻ mới;
   * `khiRut` đảo bảng nguồn (thẻ đã đóng trước), đẩy khoá tệp cần xoá sau giao dịch vào `khoaTep`.
   */
  khiSua?: (p: Principal, yc: YeuCauRow, vao: Record<string, unknown>) => { lyDo: string; duLieu: Record<string, unknown>; bangChung?: number[] };
  khiRut?: (p: Principal, yc: YeuCauRow, khoaTep: string[]) => void;
  /**
   * Rà Hoàn tác 25/11 (chủ SP "không khoá cứng"): có trường này thì Rút có Hoàn tác ngắn (`boRutYeuCau`) — hộp chụp thẻ + các dòng `khiRut` XOÁ (`xoa`);
   * `kiem` = kiểm quyền lại lúc hoàn tác (như `khiRut`); `chan` = câu chặn của loại (việc làm SAU lúc rút `luc` ở dòng ngoài ảnh chụp) — null = không chặn.
   * Loại không có → không Hoàn tác.
   */
  hoanTacRut?: { xoa?: (yc: YeuCauRow) => { bang: string; dk: string; args: unknown[] }[]; /** N179 ①: dòng `khiRut` SỬA — chụp để hoàn tác trả lại. */ sua?: (yc: YeuCauRow) => { bang: string; dk: string; args: unknown[] }[];
    kiem?: (p: Principal, yc: YeuCauRow) => void;
    chan?: (conn: any, yc: YeuCauRow, luc: string, g: BanGhiDao) => string | null;
    /** Đợt 76a: `khiRut` đụng nhiều bảng của HV (Ý thức) → chụp như Huỷ quyết định (`dongHuy`), thêm các dòng này. Tệp của dòng bị xoá giữ trong kho tới khi dọn bản ghi đảo (`donGhiDao`). */
    rong?: (yc: YeuCauRow) => DongChup[];
    /** N434: `khiRut` còn THÊM dòng (bước chạy lại sinh việc con) — khai như `dao`. */
    dao?: (yc: YeuCauRow) => DongDao[];
    /** Chính `khiRut` làm đối tượng hết nghĩa (PA bị huỷ): xét `chet` SAU khi đảo xong thay vì trước. */ chetSau?: true;
    /** Đợt 41b: ngay sau khi Hoàn tác Rút đảo xong — phần nguồn không chụp; quyền chỉ hỏi được khi đối tượng đã trở lại. */ sau?: (yc: YeuCauRow, p: Principal, g: BanGhiDao) => void };
  /** Điều kiện SQL "đối tượng không còn ý nghĩa" trên bí danh `y` (một biểu thức, không tham số) + lý do hiện trên thẻ. */
  chet?: { sql: string; lyDo: string;
    /** OV-13b: sau khi thẻ tự đóng — đảo bảng nguồn (thẻ đổi PA trả PA gốc). Trong giao dịch của `quetYeuCau`. */
    sau?: (yc: YeuCauRow) => void };
  /**
   * N334 (chủ SP 22/12): quá hạn mà Head chưa trả lời → làm theo người gửi bằng ĐÚNG `khiDuyet` ở trên, chạy bằng vai hệ thống (`yeuCau.ts` `vaiHeThong`,
   * `p.userId` null) chỉ có các quyền này. Không đặt = loại không tự duyệt.
   */
  tuDuyetKhiHet?: readonly string[];
  /** N170: quá hạn duyệt → thẻ tự đóng (`tu_dong`, lý do này) thay vì báo "Quá hạn duyệt" — trong câu quá hạn sẵn có của `quetYeuCau`, 0 câu thêm. */
  hetHan?: string;
  /** N179 ①: sau khi thẻ tự đóng vì quá hạn duyệt (`hetHan`) — đảo bảng nguồn, trong giao dịch của `quetYeuCau`. */
  khiHetHan?: (yc: { id: number }) => void;
  /** Báo QL: tạo thẻ mới (ON CONFLICT DO NOTHING) + trả số thẻ tạo. Gọi trong `quetYeuCau`; không có gì để tạo thì không mở tx. */
  quet?: (conn: any, homNay: string) => number;
  /** Nạp phần riêng của loại cho MỘT lô thẻ (một câu) → `ngu.them.get(yc.id)`. */
  nap?: (conn: any, ds: YeuCauRow[]) => Map<number, any>;
  /** Chữ riêng của thẻ: dòng tiêu đề sau nhãn phân loại, các dòng phụ, câu "Nếu duyệt: …", đường "Mở". Chỉ đọc. */
  moTa: (yc: YeuCauRow, ngu: NguCanhThe) => {
    tieuDe: string; phu?: string | null; dong: string[]; neuDuyet?: string; mo?: string;
    /** Trộn vào `duLieu` của thẻ cho giao diện (ví dụ tuần đề nghị để ô chọn tuần mặc định). */
    duLieu?: Record<string, unknown>;
    /** 42c: thẻ theo trường (khung của trang Duyệt). Không khai = suy từ `tieuDe`, `dong`, `neuDuyet`. */
    truong?: TruongKhai;
  };
};
/** `duyetThi` không khai = `neuDuyet`; `lyDo` không khai = `ly_do` của thẻ. `quaHan`: web làm gì khi hết hạn mà chưa ai trả lời; không có = thẻ vẫn chờ. */
export type TruongKhai = Partial<Omit<TruongYeuCau, 'khongTraLoi'>> & { quaHan?: string | null };

/** TINH-HINH: tên cách xử lý khác mặc định (thẻ `y_thuc`). */
const CACH_NHAN = { khong_nang: 'Không nâng bậc VP', vuot: 'Vượt bậc', ngoai: 'Ngoài thang' } as const;

/** Đợt 54: thẻ xin Chốt Case của một Case. */
const THE_KET_THUC_CASE = `loai = 'ket_thuc_case' AND doi_tuong_loai = 'sos_case' AND doi_tuong_id = ?`;
export type DongDao = { bang: string; dk: string; args: unknown[]; k: 'sua' | 'them' | 'ca' };
/** Q-RL2c: Hành trình của em (thêm) — mọi loại đụng hồ sơ em dùng chung. */
const hanhTrinh = (yc: YeuCauRow): DongDao[] => (yc.hoc_vien_id ? [{ bang: 'journey_events', dk: 'student_id = ?', args: [yc.hoc_vien_id], k: 'them' }] : []);

/**
 * Đợt 22a: "Vẫn huỷ quyết định" của đề xuất đổi TỪ lộ trình "Khác" — `updateCycle` không nhận "Khác" (cần tên, 0 MT mặc định) nên trả cả mã và tên ở đây. Tên lấy ở bản
 * chụp lúc duyệt, không có thì `cuTen` của thẻ. MT do quyết định (hoặc sau đó) tự tạo / mở lại, chưa thi thì huỷ; MT có sẵn trước quyết định và MT đã có điểm giữ
 * (quyết định cũ không có bản chụp: không biết MT nào do nó tạo → giữ hết).
 */
function veLoTrinhKhac(p: Principal, yc: YeuCauRow, cyc: { id: number; route: string | null; route_ten: string | null }, g: BanGhiDao | null): void {
  const conn = db(), sid = yc.hoc_vien_id!;
  if (!duocDoiLoTrinh(p, { studentId: sid })) throw forbidden('Chỉ Head, Admin, GVCN hoặc TVV của HV đổi được lộ trình.');
  if (!cyc.route || cyc.route === ROUTE_KHAC) throw badRequest('Lộ trình đang học của HV đã đổi — sửa ở hồ sơ học viên.');
  const muc = g ? JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: Record<string, any>[] }[] : [];
  const chup = muc.flatMap((m) => (m.k === 'sua' && m.bang === 'learning_cycles' ? m.truoc : [])).find((x) => x.route === ROUTE_KHAC);
  const ten: string | null | undefined = chup ? chup.route_ten : (JSON.parse(yc.du_lieu ?? '{}') as { cuTen?: string }).cuTen;
  if (ten === undefined) throw badRequest('Đề xuất này không ghi tên lộ trình cũ nên không tự trả về được. Mở hồ sơ học viên › Bước tiếp › Lộ trình mới, chọn "Khác" và ghi tên.');
  const homNay = demoToday(), tuanNay = mondayOf(homNay);
  const cu = tenRoute(cyc)!, moi = tenRoute({ route: ROUTE_KHAC, route_ten: ten })!, lyDo = `Đổi lộ trình ${cu} → ${moi}`;
  /* Như `apDoiLoTrinh`: MT đã thi / đã tới tuần test giữ kỳ vọng của lộ trình lúc thi. */
  conn.prepare(`UPDATE assessment_attempts AS a SET route_at_attempt = ? WHERE a.cycle_id = ? AND a.route_at_attempt IS NULL AND a.status != 'cancelled'
                  AND (a.status = 'done' OR ${CO_DIEM_SQL('a')} OR (a.o_cho_tu > '' AND a.o_cho_tu < ?))`).run(cyc.route, cyc.id, tuanNay);
  conn.prepare('UPDATE learning_cycles SET route = ?, route_ten = ? WHERE id = ?').run(ROUTE_KHAC, ten, cyc.id);
  const luot = muc.filter((m) => m.bang === 'assessment_attempts').flatMap((m) => m.truoc.filter((x) => m.k === 'tao' || x.status === 'cancelled').map((x) => x.__r as number));
  huyLuotChuaDiem(p.userId, (conn.prepare(`SELECT a.id FROM assessment_attempts a LEFT JOIN report_periods r ON r.id = a.planned_period_id
      WHERE a.cycle_id = ?1 AND a.kind = 'mock' AND a.status = 'planned' AND a.plan_source = 'auto' AND (a.id IN (SELECT value FROM json_each(?2)) OR a.created_at >= ?3)
        AND (r.week_start IS NULL OR r.week_start >= ?4) AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id)
        AND NOT EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.plan_source != 'auto')`)
    .all(cyc.id, JSON.stringify(luot), g?.luc ?? '9999', tuanNay) as { id: number }[]).map((x) => x.id), lyDo);
  chuyenCaseSangLoTrinh(p.userId, sid, cyc.id, cyc.id, moi, homNay);
  addJourney({ studentId: sid, cycleId: cyc.id, eventType: 'cycle_start', eventDate: homNay, title: lyDo, detail: 'Huỷ quyết định đề xuất sửa lộ trình',
    refTable: 'learning_cycles', refId: cyc.id, createdBy: p.userId });
  writeAudit({ actorUserId: p.userId, action: 'cycle.update', entityType: 'learning_cycle', entityId: cyc.id,
    before: { route: cyc.route, route_ten: cyc.route_ten }, after: { route: ROUTE_KHAC, route_ten: ten } });
}

/** Nạp dòng nguồn của một lô thẻ bằng MỘT câu (`sql` có `IN (?)` trên id đối tượng) → Map id thẻ → dòng nguồn. */
export function napTheoDoiTuong(conn: any, ds: YeuCauRow[], sql: string): Map<number, any> {
  const ids = [...new Set(ds.map((y) => y.doi_tuong_id))];
  const theoId = new Map((conn.prepare(sql.replace('IN (?)', `IN (${ids.map(() => '?').join(',')})`)).all(...ids) as any[])
    .map((r) => [r.id as number, r]));
  return new Map(ds.map((y) => [y.id, theoId.get(y.doi_tuong_id)]));
}
/** Tên Case trên thẻ: tên người đặt, không thì "Case Writing Task 2 · MT3" như Ngăn Case (Đợt 63c: không hiện "[MT3] … [SOS 2]"). */
const tenCaseThe = (x: any): string => { const ten = (x.title ?? '').trim(); return ten && !ten.endsWith(' không đạt') ? ten : tenNganCaseSv(x); };
/** N547 ③, dòng "Đánh giá sau Case" của thẻ Chốt Case: "MT1 5.5 → 6.0 · 26/40 câu"; bài đã sinh Case chưa có band → "Band 6.0". Không ghi điểm → null. */
function chuDiemThe(x: any, ds: DongDiem[] | null): string | null {
  const m = docDiemChot(ds);
  if (!m) return null;
  const dau = x?.dot_loai && x.diem_cu != null ? `${nhanDot(x.dot_loai, x.dot_so)} ${fmtBand(x.diem_cu)} → ${m.band}` : `Band ${m.band}`;
  return [dau, m.goc].filter(Boolean).join(' · ');
}
/** PR-NV (rà #205): tên người nhận cho thẻ Báo QL nạp theo đối tượng (Mini Test, Cuối khoá). OV-12h: bỏ giờ "đã nhắc". */
/** N539 ⑭: thẻ Xin ý kiến đã trả lời mà người hỏi chưa đọc tin nào của câu trả lời (tự hỏi tự trả lời: không có tin), PA còn chạy. Một câu. */
const traLoiChuaDoc = (conn: any, ds: readonly { id: number }[]): Set<number> => new Set((conn.prepare(`SELECT y.id FROM yeu_cau_duyet y
    WHERE y.id IN (SELECT value FROM json_each(?)) AND y.trang_thai = 'da_tra_loi'
      AND EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = y.doi_tuong_id AND iv.status != 'cancelled' AND sc.status != 'done')
      AND (y.nguoi_xin = y.nguoi_duyet OR (SELECT COUNT(*) > 0 AND COUNT(n.read_at) = 0 FROM notifications n WHERE n.user_id = y.nguoi_xin
        AND (n.dedup_key = 'duyet_ket_qua:' || y.id OR (n.dedup_key >= 'sua_tra_loi:' || y.id || ':' AND n.dedup_key < 'sua_tra_loi:' || y.id || ';'))))`)
  .all(JSON.stringify(ds.map((y) => y.id))) as { id: number }[]).map((r) => r.id));

function napNguoiNhac(conn: any, ds: YeuCauRow[], them: Map<number, any>): Map<number, any> {
  const ids = ds.map((y) => y.id);
  const nhac = new Map<number, any>();
  if (ids.length) {
    for (const r of conn.prepare(
      `SELECT y.id, u.full_name AS ten_gv
         FROM yeu_cau_duyet y LEFT JOIN users u ON u.id = json_extract(y.du_lieu, '$.ownerId')
        WHERE y.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]) nhac.set(r.id, r);
  }
  return new Map(ds.map((y) => [y.id, { ...them.get(y.id), ...nhac.get(y.id) }]));
}
const ngay = (iso: string | null | undefined, ngu: NguCanhThe) => shortDate(iso ?? null, ngu.homNay);
const nguoiXin = (yc: YeuCauRow, ngu: NguCanhThe) => (yc.nguoi_xin == null ? 'Hệ thống' : ngu.nguoi.get(yc.nguoi_xin) ?? 'Giáo viên');
/** Dòng Chờ duyệt (mockup v24 H1): chip LOẠI PA "Tutor" / "Kèm 1-1" / "Bổ trợ" trước chip đợt — chỉ loại có người dạy / buổi riêng, loại khác chỉ chip đợt. */
const nhanPaDong = (kind: string | null | undefined) => (kind === 'tutor' ? 'Tutor' : kind === 'kem_gv' ? 'Kèm 1-1' : kind === 'bo_tro' || kind === 'bo_tro_mien_phi' ? 'Bổ trợ' : null);
const phuPa = (kind: string | null | undefined, x: { attempt_kind: string | null; attempt_no: number | null; lop_bai?: number | null } | undefined) =>
  [nhanPaDong(kind), x ? tenBaiLop(x.lop_bai, x.attempt_kind, x.attempt_no) ?? nhanDotNgan(x.attempt_kind, x.attempt_no) : null].filter(Boolean).join(' · ') || null;

/** 42c · ô của khung: tên PA (dòng đậm), nội dung, người dạy. */
const oPa = (x: { kind: string; description?: string | null }, nguoiDay?: string | null): string[] =>
  [tenKhac(x) ?? tenLoaiPa(x.kind), chuTron(moTaPa(x)), nguoiDay ? `Người dạy: ${nguoiDay}` : ''].filter(Boolean);
const canCuKq = (nhan: string, x: { outcome?: string | null; note?: string | null } | null | undefined): [string, string][] =>
  (x?.outcome ? [[nhan, [outcomeLabelFor(x.outcome), chuTron(x.note)].filter(Boolean).join(' · ')]] : []);
const canCuMoTa = (chu: string | null | undefined): [string, string][] => (chuThat(chu, MAU_MO_TA_CASE) ? [['Mô tả Case', chuTron(chu)]] : []);
/** Mô tả Case trên bí danh `sc`, một luật với `loiCaseVuaDoi` (cases.ts): Case máy tạo từ Test chỉ có mô tả của GV ở `case_issues` (`summary` là chữ máy viết). */
const MO_TA_CASE_SQL = `COALESCE(CASE WHEN NOT ${LA_CASE_MT('sc')} THEN NULLIF(TRIM(sc.summary), '') END,
  (SELECT ci.observation FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary' LIMIT 1)) AS mo_ta_case`;

/** Lộ trình đang tính của HV ở thẻ `y` (đối tượng = HV) là RF, như `EmYThuc.rf`. */
const DANG_RF = `((SELECT lt_.route FROM learning_cycles lt_ WHERE lt_.student_id = y.doi_tuong_id ORDER BY lt_.status = 'active' DESC, lt_.seq DESC LIMIT 1) IS 'RF')`;
const tenBac = (b: number | undefined, rf: boolean | undefined): string => (b ? nhanLoaiXuLy(kindCuaBac(b, !!rf)) : BAC_0_NHAN);

/** N469: kỳ Kết quả của PA bắt đầu hôm nay; 2 tuần giữ chữ cũ. */
const chuSoTuan = (n: number) => (n === 2 ? 'hai' : n);

/** MỖI PR THÊM MỘT PHẦN TỬ VÀO CUỐI MẢNG — không sửa phần tử của PR khác. */
/** Thẻ "Giữ PA của tôi": PA của Case, PA giữ ở Case kia (mốc kéo lúc duyệt), Case, dòng lịch sử, Hành trình. Chụp lúc quyết và lúc rút (Đợt 83b). */
const dongGiuPa = (yc: YeuCauRow): DongDao[] => [
  { bang: 'case_interventions', dk: `case_id = (SELECT case_id FROM case_interventions WHERE id = ?) OR id IN (SELECT value FROM json_each(?, '$.paGv'))`, args: [yc.doi_tuong_id, yc.du_lieu ?? '{}'], k: 'sua' },
  { bang: 'sos_cases', dk: 'id = (SELECT case_id FROM case_interventions WHERE id = ?)', args: [yc.doi_tuong_id], k: 'sua' },
  { bang: 'sos_case_history', dk: 'case_id = (SELECT case_id FROM case_interventions WHERE id = ?)', args: [yc.doi_tuong_id], k: 'them' },
  ...hanhTrinh(yc),
];
export const DINH_NGHIA_LOAI: DinhNghiaLoai[] = [
  /* ------------------------------------------------------------ PR-DUYET · Đề xuất PA (T43) */
  {
    loai: 'de_xuat_pa',
    /* OV-13b: thẻ "Đề xuất PA khác" (`du_lieu.thayPaId`) — cùng đường duyệt, rồi hệ quả lên PA gốc (`apDungDoiPa`). */
    khiDuyet: (p, yc, v) => {
      /* N334 + N157: tự duyệt không được vượt trần 3 PA (Head bấm thì Head quyết). Đổi PA ĐANG CHẠY thay chỗ PA gốc — không tính; PA gốc còn chờ thì PA mới là PA thêm. */
      if (p.userId == null && !duLieuDoiPa(yc)?.goc.chay) {
        const caseId = (db().prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(yc.doi_tuong_id) as { case_id: number } | undefined)?.case_id;
        if (caseId && soPaDangChay(caseId, yc.doi_tuong_id) >= TOI_DA_PA_CHAY) throw badRequest(LY_DO_DU_PA);
      }
      respondToPlan(p, yc.doi_tuong_id, { decision: 'approved', note: v.ghiChu }, { khongTraCase: true }); apDungDoiPa(yc, 'duyet', p.userId);
      xetXongPa({ caseId: caseCuaPa(yc.doi_tuong_id)! });
    },
    tuDuyetKhiHet: [PERMISSIONS.CASE_APPROVE],
    khiTuChoi: (p, yc, lyDo) => { respondToPlan(p, yc.doi_tuong_id, { decision: 'declined', note: lyDo }, { khongTraCase: true }); apDungDoiPa(yc, 'tra'); },
    khiHuy: (p, yc) => {
      if (duLieuDoiPa(yc) && !doiPaHuyDuoc(db(), [yc.id]).has(yc.id)) throw badRequest('PA gốc đã thay đổi sau quyết định (đã xác nhận, đã ghi kết quả hoặc đã có đề xuất mới) — không huỷ quyết định được.');
      huyQuyetDinhPa(p, yc.doi_tuong_id); apDungDoiPa(yc, 'huy');
      xetXongPa({ caseId: caseCuaPa(yc.doi_tuong_id)! });
    },
    khiRut: (_p, yc) => { rutDoiPa(yc); },
    /* Đợt 71c: Rút huỷ PA mới, trả PA gốc (và có khi dọn PA chờ cũ) của Case: chụp cả ba để Hoàn tác trả lại. */
    hoanTacRut: {
      dao: (yc) => { const c = caseCuaPa(yc.doi_tuong_id) ?? 0; return [{ bang: 'case_interventions', dk: 'case_id = ?', args: [c], k: 'sua' }, { bang: 'sos_cases', dk: 'id = ?', args: [c], k: 'sua' }]; },
      chan: (conn, yc, luc) => (conn.prepare(`SELECT 1 FROM case_interventions WHERE created_at > ? AND case_id = (SELECT case_id FROM case_interventions WHERE id = ?) LIMIT 1`).get(luc, yc.doi_tuong_id)
        ? 'Case đã có PA mới sau lúc rút, không hoàn tác được; gửi lại đề xuất nếu vẫn cần.' : null),
      chetSau: true,
    },
    huyDuoc: (conn, ds) => {
      const ids = ds.map((y) => y.doi_tuong_id);
      if (!ids.length) return new Set();
      const duoc = new Set((conn.prepare(`SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
          WHERE iv.id IN (${ids.map(() => '?').join(',')}) AND iv.approval_state IN ('approved', 'declined')`).all(...ids) as any[]).map((r) => r.id as number));   // RKC-3b: Case đóng / PA có kết quả → máy chủ hỏi
      const doi = doiPaHuyDuoc(conn, ds.map((y) => y.id));   // OV-13b: thẻ đổi PA mà PA gốc đã đổi sau quyết định → không huỷ
      return new Set(ds.filter((y) => duoc.has(y.doi_tuong_id) && doi.has(y.id)).map((y) => y.id));
    },
    /* K5-58, Q2: MỘT câu cho mọi đường huỷ PA / đóng Case — kể cả đường của PR sau. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
             WHERE iv.id = y.doi_tuong_id AND iv.status != 'cancelled' AND sc.status != 'done' AND iv.approval_state = 'pending')`,
      lyDo: 'Case đã đóng hoặc PA không còn chờ duyệt',
      sau: (yc) => apDungDoiPa(yc, 'tra'),
    },
    nap: (conn, ds) => napTheoDoiTuong(conn, ds,
      `SELECT iv.id, iv.kind, iv.case_id, iv.description, iv.so_buoi, sc.topic, sc.category, a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai, COALESCE(u.full_name, iv.performer_name) AS nguoi_day, ${MO_TA_CASE_SQL},
              (SELECT json_group_array(json_object('kind', c.kind, 'description', c.description, 'goc', c.superseded_by IS iv.id,
                       'tran', ${PA_DANG_CHAY('c')}, 'cho', c.approval_state IS 'pending')) FROM case_interventions c
                WHERE c.case_id = iv.case_id AND c.id != iv.id AND (c.superseded_by = iv.id OR (c.status IN ('planned', 'started') AND c.closed_reason IS NULL AND ${NOT_UNCONFIRMED_PRESET('c')}))) AS pa_khac,
              (SELECT json_object('outcome', f.outcome, 'note', f.note) FROM case_followups f LEFT JOIN case_interventions g ON g.id = f.intervention_id AND g.superseded_by = iv.id
                WHERE f.case_id = iv.case_id ORDER BY g.id IS NULL, f.id DESC LIMIT 1) AS kq
         FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         LEFT JOIN users u ON u.id = iv.performer_user_id
        WHERE iv.id IN (?)`),
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const doi = duLieuDoiPa(yc);
      /* 42c: PA đang chạy, kết quả gần nhất là số sống, chỉ đúng lúc thẻ còn chờ. */
      const cho = yc.trang_thai === 'cho' && !!x, paKhac = cho ? JSON.parse(x.pa_khac) as { kind: string; description: string | null; goc: number; tran: number; cho: number }[] : [];
      /* Đề xuất còn chờ Head duyệt chiếm chỗ trong trần 3 PA (`tran`) nhưng chưa chạy; PA gốc đang chờ Head đổi thì vẫn chạy. */
      const dangChay = paKhac.filter((c) => !c.goc && !c.cho), kq = canCuKq('Kết quả gần nhất', cho && x.kq ? JSON.parse(x.kq) : null);
      const hetCho = !doi?.goc.chay && paKhac.filter((c) => !c.goc && c.tran).length >= TOI_DA_PA_CHAY;   // `khiDuyet`: tự duyệt không vượt trần PA
      const oMoi = x ? oPa(x, x.nguoi_day) : ['PA đã xoá'];
      if (doi) {
        /* OV-13b (mockup §8–§9): "Đổi PA · Writing Task 1" — PA gốc → PA mới · người dạy, nội dung, lý do, "Nếu duyệt: …". */
        const goc = tenLoaiPa(doi.goc.kind);
        const moi = x ? tenKhac(x) ?? tenLoaiPa(x.kind) : 'PA mới';
        return {
          tieuDe: `${doi.goc.chay ? 'Đổi PA' : 'PA khác'}${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
          phu: phuPa(x?.kind, x), duLieu: { kyNang: x?.category ?? null },
          dong: [
            `${goc}${doi.goc.chay ? '' : ' (quy chế, chưa chạy)'} → ${[moi, x?.nguoi_day].filter(Boolean).join(' · ')}`,
            ...(x?.description ? [`“${chuTron(moTaPa(x))}”`] : []),
            `${nguoiXin(yc, ngu)} · Lý do: “${doi.lyDo}”`,
            ...(x ? [] : ['PA đã xoá']),
          ],
          neuDuyet: doi.goc.chay ? `${goc} kết thúc (Đổi PA) · ${moi} chạy từ ngày duyệt` : `${moi} chạy từ ngày duyệt · ${goc} bỏ (Đổi PA)`,
          mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id }) : x ? undefined : '',
          truong: {
            ht: [goc, doi.goc.chay ? '' : 'PA quy chế, chưa chạy', chuTron(moTaPa(paKhac.find((c) => c.goc) ?? { kind: doi.goc.kind }))].filter(Boolean),
            dn: oMoi, lyDo: doi.lyDo, canCu: doi.goc.chay ? kq : [], tuChoiThi: doi.goc.chay ? 'PA cũ chạy tiếp.' : 'PA quy chế vẫn chờ chọn.',
            quaHan: hetCho || !x ? null : doi.goc.chay ? `đổi sang ${moi}` : `${moi} chạy, bỏ ${goc}`,
          },
        };
      }
      const moTa = yc.ly_do || (x ? tenKhac(x) ?? INTERVENTION_KIND_LABEL[x.kind as InterventionKind] ?? 'PA học thuật' : 'PA học thuật');
      return {
        tieuDe: `Đề xuất PA${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        phu: phuPa(x?.kind, x), duLieu: { kyNang: x?.category ?? null },
        dong: [`${nguoiXin(yc, ngu)} đề xuất ${ngay(yc.tao_luc, ngu)}: “${moTa}”`, ...(x ? [] : ['PA đã xoá'])],
        /* KHUNG-LOI (A1-09): hạn ghi NGÀY (chốt 19/10) — hạn kết quả đầu tiên của PA bắt đầu hôm nay, cùng hàm hạn kỳ PA (OV-12a). */
        neuDuyet: `PA bắt đầu hôm nay · ghi kết quả ${chuSoTuan(soNgayKyKqPa(ngu.homNay, x?.so_buoi) / 7)} tuần một lần · hạn đầu ${ngay(hanKyGhiKetQua(ngu.homNay, null, x?.so_buoi), ngu)}.`,
        /* Rà #229: PA / Case đã xoá (PR-LUI-a2) — không có nút Mở trỏ vào chỗ không còn. */
        mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id }) : x ? undefined : '',
        /* `ly_do` của thẻ này chính là nội dung PA, đã ở ô Đề nghị. Đợt 61: thêm PA, không đổi PA → PA đang có ghi "Vẫn chạy", danh sách không vẽ mũi tên. */
        truong: {
          ...(dangChay.length ? { nhanHt: 'Vẫn chạy' } : {}),
          ht: !cho ? [] : !dangChay.length ? ['Chưa có PA'] : dangChay.length === 1 ? oPa(dangChay[0]) : [`${dangChay.length} PA đang chạy`, dangChay.map((c) => oPa(c)[0]).join(' · ')],
          dn: oMoi, lyDo: null, canCu: [...canCuMoTa(cho ? x.mo_ta_case : null), ...kq], tuChoiThi: 'Case giữ như nay.', quaHan: hetCho || !x ? null : 'PA bắt đầu chạy',
        },
      };
    },
  },
  /* ------------------------------------------------------------ PR-DUYET · Dời lịch thi lần 2 (K4-04 phần thẻ). Hạn = decide_by (PR-MT). */
  {
    loai: 'lich_thi',
    khiDuyet: (p, yc, v) => {
      const d = (v.duLieu ?? {}) as { periodId?: unknown; tuan?: unknown };
      const periodId = Number.isInteger(d.periodId) ? (d.periodId as number)
        : typeof d.tuan === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.tuan) ? ensurePeriod(d.tuan).id : null;
      decideAbsenceMove(p, yc.doi_tuong_id, { approve: true, note: v.ghiChu, periodId });
    },
    khiTuChoi: (p, yc, lyDo) => { decideAbsenceMove(p, yc.doi_tuong_id, { approve: false, note: lyDo }); },
    /* RKC-3c (PTA 07/11): Huỷ quyết định dời lịch — đường đảo riêng (`huyQuyetDinhDoi`): kỹ năng về vắng chờ dời ở tuần cũ. */
    khiHuy: (p, yc) => huyQuyetDinhDoi(p, yc.doi_tuong_id),
    /* C-8: hết hạn chưa duyệt = tự huỷ (cùng đường `sweepExpiredMoves` của Công việc) — Tổng quan / badge / chuông không đếm thẻ "quá hạn" sắp tự huỷ. */
    quet: (_conn, homNay) => sweepExpiredMoves(homNay),
    /* Đề nghị đã được trả lời ở trang lượt thi (modal cũ) hoặc hết hạn qua đường khác → thẻ tự đóng.
     * PR-MT: lượt đã huỷ hoặc MT lịch sử (không vào luồng vắng) cũng không còn thẻ chờ. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM skill_move_requests r JOIN assessment_attempts a ON a.id = r.attempt_id
                          WHERE r.id = y.doi_tuong_id AND r.status = 'pending' AND a.status != 'cancelled' AND a.lich_su = 0)
              OR EXISTS (SELECT 1 FROM skill_move_requests r JOIN assessment_attempts a ON a.id = r.attempt_id JOIN students s ON s.id = a.student_id
                          WHERE r.id = y.doi_tuong_id AND s.archived_at IS NOT NULL)`,   // Lưu trữ (chủ SP 26/11, rà #2219)
      lyDo: 'Đề nghị dời không còn chờ / HV vào Lưu trữ',
    },
    nap: (conn, ds) => napTheoDoiTuong(conn, ds,
      `SELECT r.id, r.skill, r.move_no % 100 AS move_no, r.attempt_id, a.attempt_no, a.kind, a.class_id, pr.week_start,
              c.programme_code AS ct
         FROM skill_move_requests r JOIN assessment_attempts a ON a.id = r.attempt_id
         LEFT JOIN classes c ON c.id = a.class_id
         LEFT JOIN report_periods pr ON pr.id = r.to_period_id
        WHERE r.id IN (?)`),
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const kn = x ? tenMonNgan(x.ct ?? null, x.skill) : 'kỹ năng';   // MH2: G+V / P / Tổng hợp theo chương trình lớp
      const dot = x ? tenBaiLop(x.class_id, x.kind, x.attempt_no) ?? nhanDotNgan(x.kind, x.attempt_no) : null;
      return {
        /* PR-MT (K4-04): thẻ Mock nói đủ trong một dòng — `Dời L · MT1 · lần 2 · Duyệt = L thi W1 OCT` (chuTheDoiLan2). */
        tieuDe: x && laMtFt(x)
          ? chuTheDoiLan2({ skill: x.skill, attemptNo: x.attempt_no, moveNo: x.move_no, tuanDich: x.week_start ?? null, homNay: ngu.homNay, ct: x.ct ?? null })
          : `Dời ${kn}${dot ? ` ${dot}` : ''} lần ${x?.move_no ?? 2}`,
        dong: [
          `${nguoiXin(yc, ngu)}: ${yc.ly_do || 'HV vắng buổi Test'}${x?.week_start ? ` · đề nghị ${tuanLich(x.week_start, ngu.homNay)}` : ''}`,
          /* Chỉ nói "tự huỷ" khi thẻ còn chờ — thẻ đã quyết thì câu này sai. */
          ...(yc.trang_thai === 'cho' ? [`Hết ${ngay(yc.han_duyet, ngu)} chưa duyệt thì yêu cầu tự huỷ và kỹ năng bị huỷ.`] : []),
        ],
        neuDuyet: x?.week_start ? `${kn} làm bài tuần ${tuanLich(x.week_start, ngu.homNay)}.` : undefined,
        mo: x ? attemptHref({ id: x.attempt_id, kind: x.kind, classId: x.class_id }) : undefined,
        duLieu: x?.week_start ? { tuanDeNghi: x.week_start } : undefined,
        truong: { dn: [x?.week_start ? tuanLich(x.week_start, ngu.homNay) : 'Chưa chọn tuần'], quaHan: kn },
      };
    },
  },
  /* ------------------------------------------------------------ PR-DUYET · Xin ý kiến (T64) — PA KHÔNG dừng, QL chỉ Trả lời */
  {
    loai: 'xin_y_kien',
    khiTraLoi: (p, yc, traLoi) => {
      const iv = db().prepare(
        `SELECT iv.case_id, iv.description, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id FROM case_interventions iv
           JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = ?`,
      ).get(yc.doi_tuong_id) as any;
      if (!yc.hoc_vien_id || !iv) return;
      addJourney({
        studentId: yc.hoc_vien_id, cycleId: iv.cycle_id ?? null, eventType: 'note', eventDate: demoToday(),
        title: `Head trả lời: ${traLoi.slice(0, 80)}`, detail: yc.ly_do ? `Giáo viên hỏi: ${yc.ly_do}` : null,
        refTable: 'case_interventions', refId: yc.doi_tuong_id, createdBy: p.userId, dedupKey: `xin-y-kien:${yc.id}`,
      });
    },
    /* N539 ⑭: Hoàn tác câu trả lời khi người hỏi CHƯA đọc tin nào của nó (tin trả lời, tin sửa); đã đọc thì chỉ còn Sửa trả lời.
       ponytail: đọc câu trả lời ở Case mà chưa mở tin thì chưa tính là đã đọc; ghi mốc xem ở Case khi thật sự cần. */
    huyDuoc: traLoiChuaDoc,
    khiHuy: (_p, yc) => {
      if (!traLoiChuaDoc(db(), [yc]).has(yc.id)) throw conflict('Người hỏi đã đọc câu trả lời hoặc PA đã đóng. Bấm Sửa trả lời nếu cần đổi.');
      const [hanhTrinh, tin] = [`xin-y-kien:${yc.id}`, `sua_tra_loi:${yc.id}`];
      db().prepare('DELETE FROM journey_events WHERE dedup_key = ?1 OR (dedup_key >= ?1 || \':\' AND dedup_key < ?1 || \';\')').run(hanhTrinh);
      db().prepare('DELETE FROM notifications WHERE dedup_key >= ?1 || \':\' AND dedup_key < ?1 || \';\'').run(tin);
    },
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
             WHERE iv.id = y.doi_tuong_id AND iv.status != 'cancelled' AND sc.status != 'done')`,
      lyDo: 'PA đã huỷ hoặc Case đã đóng',
    },
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, iv.kind, iv.description, iv.case_id, fu.outcome, fu.note, fu.observed_on
           FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.id = y.doi_tuong_id
           LEFT JOIN case_followups fu ON fu.id = json_extract(y.du_lieu, '$.followupId')
          WHERE y.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const tenPa = x ? (tenKhac(x) || chuMotDong(x.description) || INTERVENTION_KIND_LABEL[x.kind as InterventionKind] || 'PA học thuật') : 'PA học thuật';
      return {
        tieuDe: `Xin ý kiến · PA ${tenPa.length > 60 ? `${tenPa.slice(0, 57)}…` : tenPa}`,
        dong: [
          `${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)}): “${yc.ly_do ?? ''}”`,
          ...(x?.outcome ? [`Kết quả PA: ${outcomeLabelFor(x.outcome)}${x.note ? ` — ${chuTron(x.note)}` : ''}`] : []),
        ],
        mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id }) : x ? undefined : '',   // rà #229: PA đã xoá
        duLieu: x ? { caseId: x.case_id } : undefined,
        truong: { nhanHt: 'PA đang chạy', nhanDn: 'Câu hỏi', ht: x ? oPa(x) : ['PA đã xoá'], dn: [yc.ly_do ?? ''], lyDo: null, canCu: canCuKq('Kết quả PA', x), duyetThi: null, tuChoiThi: null },
      };
    },
  },
  /* ------------------------------------------------------------ PR-DUYET · Đề xuất sửa thông tin HV (T44, Q6) */
  {
    loai: 'sua_thong_tin',
    khiDuyet: (p, yc, v) => {
      const d = JSON.parse(yc.du_lieu ?? '{}') as { truong: TruongDeXuat; moi: string | number };
      if (!TRUONG_TU_AP.includes(d.truong)) {
        if (p.userId == null) throw badRequest('Head phải tự làm ở màn gốc.');   // N334: không có gì để web tự áp
        /* Q6: lớp / lịch MT / khác cần chọn chi tiết ở màn gốc — Duyệt chỉ ghi nhận Quản lý đã làm gì. */
        if ((v.ghiChu ?? '').length < 3) throw badRequest('Làm ở màn gốc trước, rồi ghi đã làm gì (ví dụ "Đã chuyển sang lớp MB FT 102") và bấm Duyệt.');
        return;
      }
      const cyc = hienTaiCua(db(), yc.hoc_vien_id!).cycle;
      if (!cyc) throw badRequest('HV không còn lộ trình đang chạy — không áp được đề xuất.');
      if (d.truong === 'target') reviseTarget(p, cyc.id, { newTarget: d.moi, reason: yc.ly_do });   // số hoặc KCK (Q29-1)
      else updateCycle(p, cyc.id, { route: String(d.moi) });
    },
    tuDuyetKhiHet: [PERMISSIONS.CYCLE_EDIT, PERMISSIONS.STUDENT_EDIT, PERMISSIONS.STUDENT_EDIT_INFO],
    /* Q-RL2c: Target / lộ trình của lộ trình đang chạy + Target lượt Mock + bản ghi đổi Target + Hành trình. Trường "màn gốc" / Từ chối: chỉ thẻ. */
    dao: {
      duyet: (yc) => {
        const d = JSON.parse(yc.du_lieu ?? '{}') as { truong: TruongDeXuat };
        if (!TRUONG_TU_AP.includes(d.truong) || yc.hoc_vien_id == null) return [];
        const sid = yc.hoc_vien_id;
        /* LO-TRINH-THEO-HV: Duyệt lộ trình = `apDoiLoTrinh` (lịch MT theo lộ trình mới) — chụp đúng bảng nó chạm, Huỷ quyết định trả về y như trước. */
        const cyLt = d.truong === 'lo-trinh' ? hienTaiCua(db(), sid).cycle : null;
        if (cyLt) return [...dongDaoDoiLoTrinh(cyLt.id, sid), { bang: 'learning_cycles', dk: `student_id = ? AND status = 'active'`, args: [sid], k: 'sua' }];
        return [
          { bang: 'learning_cycles', dk: `student_id = ? AND status = 'active'`, args: [sid], k: 'sua' },
          { bang: 'assessment_attempts', dk: `kind = 'mock' AND cycle_id IN (SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active')
              AND NOT ${CO_DIEM_SQL('assessment_attempts')}`, args: [sid], k: 'sua' },
          { bang: 'cycle_target_revisions', dk: 'cycle_id IN (SELECT id FROM learning_cycles WHERE student_id = ?)', args: [sid], k: 'them' },
          ...hanhTrinh(yc),
        ];
      },
      tuChoi: () => [],
      sau: (_p, yc) => { if (yc.doi_tuong_loai === 'student:lo-trinh') ghiSoHocVien([yc.hoc_vien_id!]); },   // Đợt 53c: hạn chấm theo lịch MT vừa trả về
      /* Lượt Mock (chưa có điểm lúc duyệt, đã nhận Target mới) nay có điểm: lượt có điểm giữ Target lúc làm bài, tín hiệu / Case đã tính theo Target mới
         → không đảo (chủ ý chặn cả lô, không đảo từng phần). */
      chan: (conn, yc, g) => {
        if (yc.trang_thai !== 'duyet' || yc.doi_tuong_loai === 'student:lo-trinh') return null;   // lộ trình: lượt có điểm vốn giữ lộ trình lúc thi
        const ids = (JSON.parse(g.du_lieu) as { bang: string; truoc: { id: number }[] }[]).filter((m) => m.bang === 'assessment_attempts').flatMap((m) => m.truoc.map((x) => x.id));
        if (!ids.length) return null;
        return conn.prepare(`SELECT 1 FROM assessment_attempts a WHERE a.id IN (${ids.map(() => '?').join(',')}) AND ${CO_DIEM_SQL('a')} LIMIT 1`).get(...ids)
          ? 'Đã nhập điểm Mock sau khi đổi Target — lượt có điểm giữ Target lúc làm bài, không huỷ quyết định được. Đổi Target lại bằng Đề xuất sửa.' : null;
      },
    },
    /* RKC-3c: Target / lộ trình đã đổi tiếp sau quyết định (hoặc lượt Mock đã có điểm) → đi thẳng: trả trường về giá trị TRƯỚC đề xuất (`du_lieu.cu`) từ
       hiện tại, qua đúng đường sửa (bản ghi đổi Target / nhật ký lộ trình). Lượt đã có điểm giữ Target lúc làm bài. */
    huyThang: {
      cau: 'Dữ liệu đã đổi sau quyết định — trả về giá trị trước đề xuất (từ hiện tại)?',
      lam: (p, yc, g) => {
        if (yc.trang_thai !== 'duyet') return;
        const d = JSON.parse(yc.du_lieu ?? '{}') as { truong: TruongDeXuat; cu?: string | number | null };
        if (!TRUONG_TU_AP.includes(d.truong)) return;   // trường "khác": Duyệt không đổi dữ liệu
        /* Target cũ `null` = chưa có Target (trả được, `reviseTarget` nhận null / "KCK"); thẻ không ghi `cu` hoặc lộ trình cũ trống → chỉ đường. */
        if (!('cu' in d) || (d.truong !== 'target' && d.cu == null)) throw badRequest('Không có giá trị trước đề xuất để trả lại — sửa Target / lộ trình ở hồ sơ học viên.');
        const cyc = hienTaiCua(db(), yc.hoc_vien_id!).cycle;
        if (!cyc) throw badRequest('HV không còn lộ trình đang chạy — sửa ở hồ sơ học viên.');
        if (d.truong === 'target') reviseTarget(p, cyc.id, { newTarget: d.cu ?? null, reason: 'Huỷ quyết định đề xuất sửa Target' });
        else if (d.cu === ROUTE_KHAC) veLoTrinhKhac(p, yc, cyc, g);
        else updateCycle(p, cyc.id, { route: String(d.cu) });
      },
    },
    /* OV-7a: người gửi sửa giá trị mới + lý do (trường giữ — đổi trường thì Rút rồi gửi lại). */
    khiSua: (_p, yc, v) => {
      const d = JSON.parse(yc.du_lieu ?? '{}') as { truong: TruongDeXuat };
      const lyDo = lyDoDeXuat(v.lyDo);
      return { lyDo, duLieu: { truong: d.truong, ...kiemGiaTriDeXuat(db(), yc.hoc_vien_id!, d.truong, v.moi) } };
    },
    khiRut: () => {},
    hoanTacRut: {},
    /* Em thôi học / lưu trữ, hoặc giá trị hiện tại đã bằng giá trị đề xuất (ai đó đã sửa rồi). */
    chet: {
      /* OV-11c (HV-16): Tạm dừng (`inactive`) giữ lớp và lộ trình — đề xuất vẫn chờ; chỉ Thôi học (`finished`) / Lưu trữ mới đóng. */
      sql: `EXISTS (SELECT 1 FROM students s WHERE s.id = y.hoc_vien_id AND (s.status = 'finished' OR s.archived_at IS NOT NULL))
         OR (y.doi_tuong_loai = 'student:target' AND EXISTS (SELECT 1 FROM learning_cycles lc WHERE lc.student_id = y.hoc_vien_id
               AND lc.status = 'active' AND (CASE WHEN json_extract(y.du_lieu, '$.moi') LIKE '%KCK'   /* OV-9: "6.5 KCK" / "KCK" = Target + dấu */
                 THEN lc.khong_cam_ket = 1 AND COALESCE(lc.target_score, -1)
                   = COALESCE(CAST(NULLIF(TRIM(REPLACE(json_extract(y.du_lieu, '$.moi'), 'KCK', '')), '') AS REAL), -1)
                 ELSE lc.khong_cam_ket = 0 AND lc.target_score = CAST(json_extract(y.du_lieu, '$.moi') AS REAL) END)))
         OR (y.doi_tuong_loai = 'student:lo-trinh' AND EXISTS (SELECT 1 FROM learning_cycles lc WHERE lc.student_id = y.hoc_vien_id
               AND lc.status = 'active' AND lc.route = json_extract(y.du_lieu, '$.moi')))`,
      lyDo: 'Học viên không còn học hoặc thông tin đã được sửa',
    },
    moTa: (yc, ngu) => {
      const d = JSON.parse(yc.du_lieu ?? '{}') as { truong: TruongDeXuat; cu: unknown; cuTen?: string; moi: unknown };
      const nhan = NHAN_TRUONG_DE_XUAT[d.truong] ?? 'thông tin';
      const tuAp = TRUONG_TU_AP.includes(d.truong);
      const hien = (x: unknown) => (x === null || x === undefined || x === '' ? 'chưa có' : typeof x === 'number' ? fmtBand(x) : String(x));
      return {
        /* Không có giá trị cũ (lịch MT, khác) thì không ghi "chưa có →" — nói thẳng nội dung đề xuất. */
        tieuDe: d.truong === 'khac' ? `Đề xuất sửa: ${hien(d.moi)}`
          : d.cu == null && !tuAp ? `Đề xuất sửa ${nhan}: ${hien(d.moi)}` : `Đề xuất sửa ${nhan} ${hien(d.cuTen ?? d.cu)} → ${hien(d.moi)}`,
        dong: [`${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)}): “${yc.ly_do ?? ''}”`],
        neuDuyet: tuAp
          ? (d.truong === 'target' ? 'Target đổi từ hôm nay; kỳ vọng của các lượt đã làm bài giữ nguyên.' : 'Lộ trình đổi ngay.')
          : 'hệ thống không tự đổi — sửa ở màn gốc trước, rồi Duyệt và ghi đã làm gì.',
        duLieu: { canGhiChu: !tuAp },
        truong: (() => {
          const ten = d.truong === 'target' ? 'Target' : d.truong === 'lo-trinh' ? 'Lộ trình' : d.truong === 'lich-mt' ? 'Lịch MT' : '';
          const cu = d.cuTen ?? d.cu, gia = (x: unknown) => (x == null || x === '' ? `Chưa có ${ten}` : `${ten} ${hien(x)}`);
          return tuAp ? { ht: [gia(cu)], dn: [gia(d.moi)], tuChoiThi: 'Giữ như cũ.', quaHan: `${ten} thành ${hien(d.moi)}` }
            : { ht: ten && cu != null ? [gia(cu)] : [], dn: [ten ? gia(d.moi) : hien(d.moi)], duyetThi: 'Web không tự đổi: sửa ở màn gốc trước, rồi Duyệt và ghi đã làm gì.', tuChoiThi: 'Giữ như cũ.' };
        })(),
      };
    },
  },
  /* ------------------------------------------------------------ PR-DUYET · Báo QL: Case chờ Xác nhận Case quá hạn (K1-57, T77) — N206 Q1 (chủ SP 11/12): BỎ thẻ Báo Head, không còn đường tạo; định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý (thẻ đang chờ: migrate prN206BaoHead đóng) */
  {
    loai: 'bao_len_nguyen_nhan',
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.id = y.doi_tuong_id AND sc.status != 'done'
             AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id AND ci.role = 'primary')
             AND NOT ${CO_THE_KHONG_THEO_DOI('sc')})`,
      lyDo: 'Việc gốc đã xong',
    },
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, sc.topic, sc.owner_user_id, u.full_name AS ten_gv
           FROM yeu_cau_duyet y JOIN sos_cases sc ON sc.id = y.doi_tuong_id LEFT JOIN users u ON u.id = sc.owner_user_id
          WHERE y.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      return {
        tieuDe: `Case quá hạn xác nhận${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        phu: x?.ten_gv ? `GVBM ${x.ten_gv}` : null,
        dong: [],
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: yc.doi_tuong_id }) : undefined,
        duLieu: { tenGv: x?.ten_gv ?? null, ownerId: x?.owner_user_id ?? null },
      };
    },
  },
  /* ------------------------------------------------------------ PR-SOS · Không cần theo dõi (S4-5…S4-7, T23, YC-12.4) */
  {
    loai: 'khong_theo_doi',
    /* Đợt 54: thẻ xin Chốt Case đang chờ đóng ngay cùng lần duyệt để Huỷ quyết định trả lại được. */
    khiDuyet: (p, yc) => { apDungKhongTheoDoi(db(), yc, p.userId); chotYeuCau(db(), { loai: 'ket_thuc_case', doiTuongLoai: 'sos_case', doiTuongId: yc.doi_tuong_id }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Case đã đóng' }); xetXongPa({ caseId: yc.doi_tuong_id }); },
    tuDuyetKhiHet: [],
    khiTuChoi: (p, yc, lyDo) => tuChoiKhongTheoDoi(db(), yc, p.userId, lyDo),
    khiSua: (_p, yc, v) => suaKhongTheoDoi(db(), yc, v),
    khiRut: (_p, yc) => rutKhongTheoDoi(db(), yc),
    hoanTacRut: {
      xoa: (yc) => [{ bang: 'case_milestones', dk: `id = (SELECT MAX(id) FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi')`, args: [yc.doi_tuong_id] }],
      /* PTA rà #2166: Case đã có PA mới / PA đổi trạng thái (`updated_at`) / mốc mới sau lúc rút → không đưa thẻ về chờ (Head duyệt sẽ huỷ PA người khác vừa thêm — đi vòng RKC-2b). */
      chan: (conn, yc, luc) => (conn.prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND (created_at > ? OR updated_at > ?) UNION ALL
          SELECT 1 FROM case_milestones WHERE case_id = ? AND created_at > ? LIMIT 1`).get(yc.doi_tuong_id, luc, luc, yc.doi_tuong_id, luc)
        ? 'Case đã có PA hoặc mốc mới sau lúc rút — không hoàn tác được; gửi lại "Không cần theo dõi" nếu vẫn cần.' : null),
    },
    /* RKC-3c: Case đã đổi sau quyết định → đi thẳng: Mở lại Case (nếu đang đóng) + trả các PA đã dừng vì "Không cần theo dõi" về trạng thái lúc duyệt
       (bản ghi đảo nếu có, không thì "Chưa bắt đầu"). Từ chối: chỉ thẻ về chờ (hạn xác nhận giữ như hiện tại). */
    huyThang: {
      giuChan: true,   // `dao.chan`: thẻ Đề xuất PA / Xin ý kiến đã tự đóng khi Case đóng — không mở lại đúng được (D, câu chỉ đường tạo Case mới)
      cau: 'Case đã đổi sau quyết định — mở lại Case và các PA đã dừng vì "Không cần theo dõi"?',
      lam: (p, yc, g) => {
        if (yc.trang_thai !== 'duyet') return;
        const conn = db();
        if ((conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(yc.doi_tuong_id) as any)?.status === 'done') moLaiCase(p, yc.doi_tuong_id);
        const truoc = new Map<number, any>();
        if (g) for (const m of JSON.parse(g.du_lieu) as { bang: string; truoc: any[] }[]) if (m.bang === 'case_interventions') for (const r of m.truoc) truoc.set(r.id, r);
        for (const iv of conn.prepare(`SELECT id FROM case_interventions WHERE case_id = ? AND status = 'cancelled' AND closed_reason = 'khong_theo_doi'`).all(yc.doi_tuong_id) as any[]) {
          const r = truoc.get(iv.id);
          conn.prepare(`UPDATE case_interventions SET status = ?, closed_reason = ${LY_DO_KHI_MO_LAI}, updated_at = ? WHERE id = ?`).run(r?.status ?? 'planned', new Date().toISOString(), iv.id);
        }
        xetXongPa({ caseId: yc.doi_tuong_id });
      },
    },
    /* Q-RL2c: Duyệt đóng Case + huỷ PA còn sống + mốc, lịch sử, Hành trình, việc Trao đổi với PH của các bài nối với Case; Từ chối đổi hạn xác nhận + mốc. */
    dao: {
      duyet: (yc) => [
        { bang: 'sos_cases', dk: 'id = ?', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'case_interventions', dk: `case_id = ? AND status IN ('planned', 'started')`, args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'sos_case_history', dk: 'case_id = ?', args: [yc.doi_tuong_id], k: 'them' },
        { bang: 'case_milestones', dk: 'case_id = ?', args: [yc.doi_tuong_id], k: 'them' },
        { bang: 'sos_coordination_actions', dk: `kind = 'bao_ph_tvv' AND attempt_id IN (SELECT attempt_id FROM case_signals WHERE case_id = ?)`, args: [yc.doi_tuong_id], k: 'ca' },
        /* BAOPH-0: việc TVV của nguồn Trao đổi với PH về kết quả Test đóng / mở theo nguồn — chụp cùng để Hoàn tác trả cả hai. */
        { bang: 'viec_bao_ph', dk: `phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE kind = 'bao_ph_tvv' AND attempt_id IN (SELECT attempt_id FROM case_signals WHERE case_id = ?))`, args: [yc.doi_tuong_id], k: 'ca' },
        { bang: 'yeu_cau_duyet', dk: `${THE_KET_THUC_CASE} AND trang_thai = 'cho'`, args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'notifications', dk: `dedup_key IN (SELECT 'duyet_ket_qua:' || id FROM yeu_cau_duyet WHERE ${THE_KET_THUC_CASE})`, args: [yc.doi_tuong_id], k: 'ca' },
        ...hanhTrinh(yc),
      ],
      tuChoi: (yc) => [
        { bang: 'sos_cases', dk: 'id = ?', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'case_milestones', dk: 'case_id = ?', args: [yc.doi_tuong_id], k: 'them' },
      ],
      sau: (p, yc) => { moiHanTheCuaCase(yc.doi_tuong_id); if (yc.hoc_vien_id != null) chinhKyNangCho(p.userId, yc.hoc_vien_id); xetXongPa({ caseId: yc.doi_tuong_id }); },   // Đợt 41b: tuyến mở trong lúc Case đóng
      /* Duyệt đóng Case → quét-khi-đọc tự đóng thẻ Đề xuất PA / Xin ý kiến của các PA (không trong ảnh chụp; Đổi PA còn trả PA gốc). Đảo sẽ để PA chờ duyệt
         không thẻ → chặn: thẻ còn chờ (sắp tự đóng) hoặc đã tự đóng từ lúc quyết. Cùng mốc `mocNghiepVu` với `xu_ly_luc` của thẻ. */
      chan: (conn, yc) => (yc.trang_thai === 'duyet' && conn.prepare(
        `SELECT 1 FROM yeu_cau_duyet k WHERE k.loai IN ('de_xuat_pa', 'xin_y_kien', 'ket_thuc_pa') AND k.doi_tuong_id IN (SELECT id FROM case_interventions WHERE case_id = ?)
            AND (k.trang_thai = 'cho' OR (k.trang_thai = 'tu_dong' AND k.xu_ly_luc >= ?)) LIMIT 1`).get(yc.doi_tuong_id, yc.xu_ly_luc ?? '')
        ? 'Case có Đề xuất PA / Xin ý kiến / Kết thúc PA đã tự đóng khi Case đóng — không huỷ quyết định được. Cần theo dõi tiếp thì tạo Case mới.' : null),
    },
    /* S4-7: Case đóng vì lý do khác (điểm sửa thành đạt, lượt huỷ, đổi chương trình) → thẻ tự đóng. */
    chet: { sql: `NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.id = y.doi_tuong_id AND sc.status != 'done')`, lyDo: 'Case đã đóng' },
    nap: (conn, ds) => {
      const m = napTheoDoiTuong(conn, ds,
        `SELECT sc.id, sc.topic, sc.category, sc.title, sc.origin_kind, sc.sos_level, sc.student_id, sc.cycle_id, ${MO_TA_CASE_SQL} FROM sos_cases sc WHERE sc.id IN (?)`);
      napTenCase(m.values());   // TD-QUET: tên Case của mọi thẻ một câu (trước: một câu mỗi thẻ ở `caseTitleOf`)
      return m;
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      return {
        tieuDe: `Không cần theo dõi${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        dong: [...(x ? [tenCaseThe(x)] : []), `${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)}) · Lý do: ${yc.ly_do ?? ''}`],
        neuDuyet: 'Case và PA theo quy chế huỷ — không tính thất bại.',
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: yc.doi_tuong_id }) : undefined,
        truong: { ht: [x ? tenCaseThe(x) : 'Case đã xoá'], dn: ['Bỏ Case'], canCu: canCuMoTa(x?.mo_ta_case), tuChoiThi: 'Case giữ nguyên.', quaHan: 'bỏ Case' },
      };
    },
  },
  /* ------------------------------------------------------------ PR-YT4 · Xử lý Ý thức cần duyệt (V4-9, V4-10, M-11, T29, T30) */
  {
    loai: 'y_thuc',
    /* TINH-HINH: chốt = da_duyet + việc Trao đổi với PH TVV (N1 sửa 12/11) + tin GVCN "Cần làm" (#6 G3-7) + CX khi Meeting (G3-8). */
    khiDuyet: (p, yc) => { chotDeXuatYThuc(yc.doi_tuong_id, demoToday(), p.userId); },
    /* PR-05 (B1-07): tin GVCN "ghi Đã thực hiện" · CX Meeting · đổi bậc — `baoSauDuyetDeXuat` / `chotDeXuatYThuc` (xuLy.ts). */
    khoaTinKetQua: (yc) => [`yt-da-duyet:${yc.doi_tuong_id}`, `yt-meeting-cx:${yc.doi_tuong_id}`, `yt-thay-the:${yc.doi_tuong_id}`],
    /* TINH-HINH: QL có 5 ngày — hết hạn tự chốt theo GVCN. */
    quet: (conn, homNay) => quetYThucHetHan(conn, homNay),
    /* Từ chối → vi phạm về Cần xử lý từ ngày quyết (batBuocTu), bậc giữ; lý do nằm ở thẻ (Q13). */
    khiTuChoi: (p, yc, lyDo) => {
      const doi = db().prepare(`UPDATE discipline_measures SET status = 'tu_choi', quyet_luc = ?, updated_at = ? WHERE id = ? AND status = 'cho_duyet'`)
        .run(demoToday(), new Date().toISOString(), yc.doi_tuong_id).changes;
      if (doi) dongViecTheoXuLy(yc.doi_tuong_id, 'system_tu_choi', lyDo, p.userId);   // SV-YT-TVV (Q-D1 ①): chỉ khi lần xử lý thật sự vừa bị từ chối
      /* N159 x4 (PTA rà #2783 P2-2): từ chối đổi bậc — vi phạm vẫn ở lần cũ / vi phạm thêm về như trước (không thành Cần xử lý); tệp thêm lúc chờ về lần cũ. */
      const thayCho = (db().prepare('SELECT thay_cho FROM discipline_measures WHERE id = ?').get(yc.doi_tuong_id) as { thay_cho: number | null } | undefined)?.thay_cho;
      if (doi && thayCho != null) {
        db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(yc.doi_tuong_id);
        db().prepare(`UPDATE attachments SET owner_id = ? WHERE owner_type = 'discipline_measure' AND owner_id = ?`).run(thayCho, yc.doi_tuong_id);
      }
      /* LOI-4 (chủ SP 28/11): việc Xử lý vi phạm làm lại về NGƯỜI ĐÃ GỬI. Người gửi không phải GVCN = người được giao đợt đó (Head áp thẳng, không qua thẻ) →
         dòng của đợt mở lại cho họ: dòng 'xong' của chính họ · hoặc dòng 'mo' chưa giao ai (em có vi phạm mới sau khi gửi — PTA rà #2300 P2-4); hạn chọn đã quá
         → bỏ (hạn luật tính lại). GVCN tự gửi → không đổi, việc về người theo luật (GVCN). Người được giao hết hiệu lực → `docViec` tự về GVCN. */
      /* LOI-4b: "người gửi là người được giao" đọc ở `du_lieu.giao` lưu lúc gửi — GVCN tự gửi rồi lớp đổi GVCN → không gán GVCN cũ, việc về GVCN hiện tại.
         Thẻ gửi trước LOI-4b (không có `giao`) → so GVCN hiện tại như cũ. Người được giao hết vai ở chi nhánh em → không gán (về GVCN). Gán = hệ thống: giao_luc now, giao_boi NULL. */
      const hom = demoToday();
      const d = JSON.parse(yc.du_lieu ?? '{}') as { giao?: number | null; thayCho?: number };
      const laNguoiGiao = !!yc.nguoi_xin && !!yc.hoc_vien_id && ('giao' in d ? d.giao === yc.nguoi_xin : yc.nguoi_xin !== gvcnCuaEm(yc.hoc_vien_id, hom).gvcn);
      /* N159 x4: từ chối đề xuất đổi bậc — lần cũ còn nguyên, không có việc Xử lý vi phạm nào để mở lại. */
      if (doi && d.thayCho == null && laNguoiGiao && conLam(yc.nguoi_xin!)) db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'mo', phu_trach_id = ?2, giao_boi = NULL, giao_luc = ?4,
          han_chon = CASE WHEN han_chon < ?3 THEN NULL ELSE han_chon END WHERE id = ?1 AND ((trang_thai = 'xong' AND phu_trach_id = ?2) OR (trang_thai = 'mo' AND phu_trach_id IS NULL))`)
        .run(yc.hoc_vien_id, yc.nguoi_xin, hom, new Date().toISOString());
      /* PR-Pb2-b (Q14): vi phạm chưa từng bắt buộc nay thành Cần xử lý → chốt hạn; đã chốt thì giữ. */
      if (yc.hoc_vien_id) chotHanXuLy([yc.hoc_vien_id]);
    },
    /* Q-RL2c: lần xử lý (cả hai) · Từ chối thêm việc Trao đổi với PH của lần đó + hạn chốt các vi phạm của em. */
    dao: {
      /* TINH-HINH: duyệt sinh việc Trao đổi với PH TVV — Hoàn tác bỏ cả việc đó. */
      duyet: (yc) => [{ bang: 'discipline_measures', dk: 'id = ?1 OR id = (SELECT thay_cho FROM discipline_measures WHERE id = ?1)', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'viec_bao_ph', dk: 'measure_id = ?', args: [yc.doi_tuong_id], k: 'them' },
        /* N159 x4 (đề xuất đổi bậc): lần cũ về như trước — việc Trao đổi với PH của lần cũ, tệp đã chuyển sang lần mới, mốc vi phạm rời ra. Đề xuất thường: không dòng nào. */
        { bang: 'viec_bao_ph', dk: 'measure_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?1) OR bao_lai_cua = (SELECT thay_cho FROM discipline_measures WHERE id = ?1)', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'violation_history', dk: 'violation_id IN (SELECT violation_id FROM measure_violations WHERE measure_id = ?1 OR measure_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?1))', args: [yc.doi_tuong_id], k: 'them' },
        { bang: 'attachments', dk: `owner_type = 'discipline_measure' AND owner_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?)`, args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'violations', dk: 'id IN (SELECT violation_id FROM measure_violations WHERE measure_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?))', args: [yc.doi_tuong_id], k: 'sua' },
        /* GV-1: người theo dõi mặc định của việc Trao đổi với PH vừa sinh — Hoàn tác gỡ cùng. */
        { bang: 'viec_theo_doi', dk: `loai = 'bao_ph' AND ref_id IN (SELECT id FROM viec_bao_ph WHERE measure_id = ?)`, args: [yc.doi_tuong_id], k: 'them' },
        /* N282: phần Meeting của chính lần này không chụp (người khác ghi tiếp được mà vẫn huỷ quyết định được) — `sau` gỡ / đóng; đổi bậc: phần của lần cũ về như trước. */
        { bang: 'meeting_phan', dk: 'xu_ly_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?)', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'viec_giao_lan', dk: `loai = 'meeting' AND ref_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = (SELECT thay_cho FROM discipline_measures WHERE id = ?))`, args: [yc.doi_tuong_id], k: 'them' }],
      tuChoi: (yc) => [
        { bang: 'discipline_measures', dk: 'id = ?', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'viec_bao_ph', dk: 'measure_id = ?', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'violations', dk: 'id IN (SELECT violation_id FROM measure_violations WHERE measure_id = ?)', args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'measure_violations', dk: 'measure_id = ?', args: [yc.doi_tuong_id], k: 'ca' },   // N159 x4: từ chối đổi bậc gỡ vi phạm của đề xuất
        { bang: 'attachments', dk: `owner_type = 'discipline_measure' AND owner_id = ?`, args: [yc.doi_tuong_id], k: 'sua' },
        { bang: 'viec_xu_ly', dk: 'id = (SELECT student_id FROM discipline_measures WHERE id = ?)', args: [yc.doi_tuong_id], k: 'sua' },   // LOI-4: khối giao việc mở lại cho người gửi
      ],
      /* Sau Từ chối, GVCN xác nhận / gửi lần xử lý MỚI cho chính các vi phạm đó (dòng violations không đổi) → đảo sẽ để hai lần xử lý sống, thang bậc
         tính hai lần → chặn khi vi phạm của lần này đã nằm trong lần xử lý khác tạo sau (id lớn hơn), còn hiệu lực. */
      sau: (p, yc) => {
        if (yc.trang_thai === 'duyet') dongMeetingHuyDuyet(yc.doi_tuong_id, p.userId);
        else if (yc.hoc_vien_id) dongBoNhacNho([yc.hoc_vien_id]);   // N301: đề xuất chờ duyệt trở lại → nhắc nhở trong đó rời việc của TVV
      },
      chan: (conn, yc) => (yc.trang_thai === 'duyet' && conn.prepare(
        `SELECT 1 FROM viec_bao_ph_lan l JOIN viec_bao_ph v ON v.id = l.viec_id WHERE v.measure_id = ?1
         UNION ALL SELECT 1 FROM meeting_phan WHERE xu_ly_id = ?1 AND phan = 'ket_qua' AND trang_thai = 'xong' LIMIT 1`).get(yc.doi_tuong_id)   // N282: Meeting đã có kết quả
        ? 'Đã có kết quả báo PH hoặc kết quả Meeting của lần xử lý này — không huỷ quyết định được. Muốn đổi: Thu hồi ở tab Ý thức của HV.'
        : yc.trang_thai === 'tu_choi' && conn.prepare(
        `SELECT 1 FROM measure_violations mv JOIN measure_violations k ON k.violation_id = mv.violation_id AND k.measure_id > mv.measure_id
           JOIN discipline_measures m ON m.id = k.measure_id WHERE mv.measure_id = ? AND m.status NOT IN ('tu_choi', 'thu_hoi') LIMIT 1`).get(yc.doi_tuong_id)
        ? 'Vi phạm của đề xuất này đã nằm trong lần xử lý khác — không huỷ quyết định được. Sửa ở tab Ý thức của HV.' : null),
    },
    /* OV-7a: GVCN sửa ghi chú (bằng chứng thêm / bỏ ở panel lần xử lý — thẻ đếm lại) hoặc Rút (lần xử lý chờ duyệt xoá như Xoá lần xử lý). */
    khiSua: (p, yc, v) => {
      kiemNguoiGuiYThuc(p, yc.doi_tuong_id);   // SUA-NO-RA: người gửi đã rời lớp → 403
      const m = suaDeXuatYThuc(yc.doi_tuong_id, v.note);
      return { lyDo: m.lyDo, duLieu: { ...JSON.parse(yc.du_lieu ?? '{}'), soTep: m.soTep }, bangChung: m.bangChung };
    },
    khiRut: (p, yc, khoaTep) => { kiemNguoiGuiYThuc(p, yc.doi_tuong_id); rutDeXuatYThuc(p, yc.doi_tuong_id, khoaTep); },
    /* Đợt 76a (K5): lần xử lý, vi phạm, tệp, việc theo nó về đúng như trước khi rút. Lần xử lý tạo sau đó không nhận lại số cũ (`SO_LAN_MOI`, Đợt 83b). */
    hoanTacRut: {
      rong: (yc) => [{ bang: 'attachments', dk: `owner_type = 'discipline_measure' AND owner_id IN (?1, (SELECT thay_cho FROM discipline_measures WHERE id = ?1))`, args: [yc.doi_tuong_id], k: 'ca' }],
      chetSau: true,
      chan: (conn, yc, luc, g) => {
        const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: Record<string, unknown>[] }[], dong = (bang: string) => muc.filter((m) => m.bang === bang).flatMap((m) => m.truoc);
        const cu = dong('discipline_measures').find((d) => d.id === yc.doi_tuong_id)?.thay_cho ?? null, vp = JSON.stringify(dong('measure_violations').filter((d) => d.measure_id === yc.doi_tuong_id).map((d) => d.violation_id));
        const SONG = `status IN ('done', 'cho_duyet', 'da_duyet')`;
        return conn.prepare(`SELECT 1 WHERE EXISTS (SELECT 1 FROM discipline_measures d WHERE d.student_id = ?1 AND d.${SONG} AND d.id IS NOT ?2
              AND (d.thay_cho = ?2 OR EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.measure_id = d.id AND mv.violation_id IN (SELECT value FROM json_each(?3)))))
            OR (?2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM discipline_measures d WHERE d.id = ?2 AND d.${SONG}))
            OR EXISTS (SELECT 1 FROM json_each(?3) j LEFT JOIN violations v ON v.id = j.value WHERE v.id IS NULL OR v.rut_luc >= ?4 OR v.khong_xu_ly_luc >= ?4 OR v.ghi_nhan_luc >= ?4)`).get(yc.hoc_vien_id, cu, vp, luc)
          ? 'Vi phạm của đề xuất này đã được xử lý cách khác, không hoàn tác lần rút được. Gửi đề xuất mới nếu vẫn cần.' : null;
      },
      sau: (yc, p, g) => { kiemNguoiGuiYThuc(p, yc.doi_tuong_id); traBangChung(yc, g); if (yc.hoc_vien_id) dongBoNhacNho([yc.hoc_vien_id]); },
    },
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM discipline_measures m WHERE m.id = y.doi_tuong_id AND m.status = 'cho_duyet')
         OR EXISTS (SELECT 1 FROM students s WHERE s.id = y.hoc_vien_id AND s.archived_at IS NOT NULL)`,
      lyDo: 'Không còn chờ duyệt',
    },
    /* Loại, tên, số vi phạm, bậc kế lưu ở `du_lieu` lúc gửi (guiDeXuat) — thẻ nói đúng điều QL được xin duyệt. OV-7a: số bằng chứng + số vi phạm đếm SỐNG (GVCN thêm / bỏ
       tệp, gộp vi phạm mới khi thẻ còn chờ) — một câu cho cả lô; lần xử lý đã xoá thì giữ số lúc gửi. */
    nap: (conn, ds) => napTheoDoiTuong(conn, ds,
      `SELECT m.id, (SELECT COUNT(*) FROM attachments a WHERE a.owner_type = 'discipline_measure' AND a.owner_id = m.id) AS so_tep,
         EXISTS (SELECT 1 FROM attachments a WHERE a.owner_type = 'discipline_measure' AND a.owner_id IN (m.id, m.thay_cho) AND TRIM(a.url) <> '') AS co_thu,
         m.kind, (SELECT c.route FROM learning_cycles c WHERE c.id = m.cycle_id) = 'RF' AS rf, (SELECT json_array(cu.kind, cu.custom_name) FROM discipline_measures cu WHERE cu.id = m.thay_cho) AS lan_cu,
         (SELECT COUNT(*) FROM measure_violations v WHERE v.measure_id = m.id) AS so_vp FROM discipline_measures m WHERE m.id IN (?)`),
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as
        { kind?: string; customName?: string | null; bacKe?: string | null; soViPham?: number; soTep?: number; cach?: 'ngoai' | 'khong_nang' | 'vuot'; nhanCu?: string; bac?: number; rf?: boolean };
      d.soTep = ngu.them.get(yc.id)?.so_tep ?? d.soTep;
      d.soViPham = ngu.them.get(yc.id)?.so_vp || d.soViPham;   // từ chối / rút gỡ hết vi phạm khỏi lần → giữ số lúc gửi
      /* N568: tên bậc theo mã BÂY GIỜ của lần xử lý và lộ trình của nó (thẻ gửi trước Đợt 69 lưu mã, tên thang thường). */
      const nay = ngu.them.get(yc.id) as { kind?: string; rf?: number; lan_cu?: string | null } | undefined;
      d.kind = nay?.kind ?? d.kind; d.rf = nay ? !!nay.rf : d.rf;
      const lanCu = d.nhanCu && nay?.lan_cu ? JSON.parse(nay.lan_cu) as [string, string | null] : null, nhan = nhanLoaiXuLy(d.kind ?? '', d.customName ?? null), nhanCu = lanCu ? nhanLoaiXuLy(...lanCu) : bacNgan(d.nhanCu);   // N346: thẻ cũ lưu tên bậc cũ ở `nhanCu`, `bacKe`
      if (d.bacKe) d.bacKe = d.rf && d.bac != null ? nhanLoaiXuLy(bacKeTiep(bacTheoThang(d.bac, true), true).kind) : bacNgan(d.bacKe);
      /* TINH-HINH: cách lưu lúc gửi (`cachDeXuat`); thẻ cũ không có → LUAT-5: loại trên thang = không tăng bậc. */
      const cach = d.cach ?? (laLoaiThang(d.kind ?? '') ? 'khong_nang' : 'ngoai');
      return {
        tieuDe: nhanCu ? `Đổi bậc · ${nhanCu} → ${nhan}` : `${CACH_NHAN[cach]} · ${nhan}`,   // N159 x4: sửa lần đã xử lý mà đổi bậc
        /* #6 (G3-5): vi phạm + bằng chứng xem NGAY trong panel duyệt (web đọc khi mở panel) — dòng thẻ chỉ còn số. */
        phu: [d.soViPham ? `${d.soViPham} vi phạm` : null, d.soTep ? `${d.soTep} bằng chứng` : null].filter(Boolean).join(' · ') || null,
        dong: [
          `${nguoiXin(yc, ngu)} đề xuất ${ngay(yc.tao_luc, ngu)}: “${yc.ly_do ?? ''}”`,
          ...(d.bacKe ? [`Bậc thang kế tiếp: ${d.bacKe}`] : []),
        ],
        neuDuyet: `${nhanCu ? `${nhanCu} được thay bằng ${nhan} · TVV nhận việc báo PH bậc mới` : 'Xử lý xong ngay · TVV nhận việc báo PH'}${BAC_CO_MEETING.includes(d.kind ?? '') && cach !== 'khong_nang' ? ' · CVXL xếp lịch meeting với PH · CX/GĐCN ghi kết quả meeting' : ''}.`,   // N282
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { tab: 'y-thuc' }) : undefined,
        duLieu: { cach, soTep: d.soTep ?? 0 },   // rà 25/11 (7b): hộp Rút nêu đúng số tệp sẽ mất (số đếm sống ở `nap`)
        truong: (() => {
          /* 42c: bậc lúc gửi (`bac`); thẻ gửi trước 42c không lưu thì bỏ dòng, không đoán. */
          const bac = d.bac == null ? null : bacNgan(tenBac(d.bac, d.rf)), giu = cach === 'khong_nang' && !nhanCu ? `Giữ ${bac ?? 'bậc hiện tại'}` : null;
          const soVp = [d.soViPham ? `${d.soViPham} vi phạm` : null, d.bacKe ? `bậc kế tiếp ${d.bacKe}` : null].filter(Boolean).join(', ');
          /* N146: đề xuất nâng bậc WL chưa có thư thì web không tự chốt (`deXuatThieuBangChung`). */
          const thieuThu = laWl(d.kind ?? '') && cach !== 'khong_nang' && !ngu.them.get(yc.id)?.co_thu;
          return { ht: [nhanCu || bac, soVp ? soVp[0].toUpperCase() + soVp.slice(1) : null].filter((v): v is string => !!v), dn: giu ? [giu, ...(bac !== nhan ? [`Xử lý ở mức ${nhan}`] : [])] : [nhan],
            tuChoiThi: nhanCu ? 'Lần cũ giữ nguyên.' : 'GVCN xử lý lại.', quaHan: thieuThu ? null : giu ? giu[0].toLowerCase() + giu.slice(1) : nhan };
        })(),
      };
    },
  },
  /* ------------------------------------------------------------ PR-YT4 · Báo QL: Ý thức quá hạn — một thẻ mỗi em (V4-4, V4-5, K3-37, Q9) — N206 Q1 (chủ SP 11/12): BỎ thẻ Báo Head, không còn đường tạo; định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý (thẻ đang chờ: migrate prN206BaoHead đóng) */
  {
    loai: 'bao_len_y_thuc',
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      const hom = demoToday();
      /* Chỉ thẻ đang chờ cần trạng thái sống (thẻ đã đóng đọc lý do đã lưu) — trong request GET, quét vừa nạp nên không tốn thêm câu. */
      const trang = trangThaiYThuc(ds.filter((y) => y.trang_thai === 'cho').map((y) => y.doi_tuong_id), hom);
      const rows = conn.prepare(
        `SELECT y.id, y.doi_tuong_id AS sid, json_extract(y.du_lieu, '$.ownerId') AS owner, u.full_name AS ten_gv
           FROM yeu_cau_duyet y LEFT JOIN users u ON u.id = json_extract(y.du_lieu, '$.ownerId')
          WHERE y.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[];
      return new Map(rows.map((r) => [r.id as number, { ...r, em: trang.get(r.sid) }]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const l = lyDoBaoLenYThuc(x?.em);
      return {
        tieuDe: `Ý thức quá hạn · ${l?.ngan ?? (yc.ly_do || 'đã hết quá hạn')}`,
        phu: x?.ten_gv ? `GVCN ${x.ten_gv}` : null,
        dong: [],
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { tab: 'y-thuc' }) : undefined,
        duLieu: { tenGv: x?.ten_gv ?? null, ownerId: x?.owner ?? null },
      };
    },
  },
  /* ------------------------------------------------------------ PR-CT · Đề xuất chuyển lớp (Q30-1, Q14) — Duyệt = ra lệnh, Quản lý sửa được lớp và tuần */
  {
    loai: 'de_xuat_chuyen_lop',
    khiDuyet: (p, yc, v) => { apDungDeXuatChuyenLop(p, yc, v.duLieu); },
    tuDuyetKhiHet: [PERMISSIONS.CLASS_EDIT],
    khiSua: (p, yc, v) => {
      const k = kiemDeXuatChuyenLop(p, yc.hoc_vien_id!, v);
      return { lyDo: k.lyDo, duLieu: { lopDichId: k.toClassId, tuan: k.tuan, resetBac: k.resetBac } };
    },
    khiRut: () => {},
    hoanTacRut: {},
    /* Q-RL2c: Từ chối chỉ đổi thẻ. #8 (G4-14, bản rà 11/11): Duyệt = ra lệnh (kể cả "Ngay hôm nay" — thi hành luôn) → chụp mọi dòng của em như
       chuyển ngay một em (`dongDaoChuyenNgay`) — "Huỷ quyết định" / Hoàn tác ở panel trả em + thẻ về y như trước. */
    dao: {
      tuChoi: () => [],
      duyet: (yc) => {
        if (!yc.hoc_vien_id) return [];
        const nguon = (db().prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(yc.hoc_vien_id) as any)?.class_id as number | undefined;
        const deXuat = (() => { try { return Number(JSON.parse(yc.du_lieu ?? '{}').lopDichId) || null; } catch { return null; } })();
        return dongDaoChuyenNgay(yc.hoc_vien_id, [...new Set([nguon, deXuat].filter((x): x is number => !!x))]);
      },
    },
    /* Em không còn học ở lớp của thẻ (PR-84: kể cả đã sang lớp khác), hoặc đã có quyết định chuyển lớp từ đường khác → thẻ không còn ý nghĩa. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = y.hoc_vien_id AND e.status = 'active' AND e.class_id = COALESCE(y.lop_id, e.class_id))
         OR EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = y.hoc_vien_id AND l.trang_thai = 'cho' AND l.loi IS NULL AND l.tu_yeu_cau_id IS NOT y.id)`,
      lyDo: 'Học viên không còn học hoặc đã có quyết định chuyển lớp',
    },
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, c.code AS lop FROM yeu_cau_duyet y LEFT JOIN classes c ON c.id = json_extract(y.du_lieu, '$.lopDichId') WHERE y.id IN (${ids.map(() => '?').join(',')})`,
      ).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { lopDichId?: number | null; tuan?: string | null; resetBac?: boolean };
      const lop = ngu.them.get(yc.id)?.lop as string | undefined;
      return {
        tieuDe: `Đề xuất chuyển lớp · ${lop ?? 'chưa chọn lớp'}${d.tuan ? ` · từ ${tuanLich(d.tuan, ngu.homNay)}` : ''}`,
        /* N56 ②: Lý do tuỳ chọn — không có thì không in “”. */
        dong: [`${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)})${yc.ly_do ? `: “${yc.ly_do}”` : ''}`],
        neuDuyet: 'Mở panel quyết định chuyển lớp — sửa được lớp, tuần.',
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id) : undefined,
        duLieu: { moPanelChuyenLop: true, lopDichId: d.lopDichId ?? null, tuan: d.tuan ?? null, resetBac: d.resetBac === true },
        truong: {
          ht: [ngu.lop.get(yc.lop_id!) ?? 'Chưa có lớp'], dn: [lop ?? 'Chưa chọn lớp', ...(d.tuan ? [`Từ ${tuanLich(d.tuan, ngu.homNay)}`] : [])],
          duyetThi: 'Mở phiếu chuyển lớp, sửa được lớp và tuần.', tuChoiThi: 'HV ở lại lớp.',
          quaHan: lop && !(d.tuan && yc.han_duyet && d.tuan <= yc.han_duyet) ? `HV chuyển sang ${lop}` : null,   // chưa chọn lớp, tuần vào đã qua: `apDungDeXuatChuyenLop` không tự làm
        },
      };
    },
  },
  /* ------------------------------------------------------------ PR-CT · Báo QL: Bàn giao quá hạn 3 ngày — MỘT thẻ mỗi lớp nguồn (Q12) — N206 Q1 (chủ SP 11/12): BỎ thẻ Báo Head, không còn đường tạo; định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý (thẻ đang chờ: migrate prN206BaoHead đóng) */
  {
    loai: 'bao_len_ban_giao',
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = y.doi_tuong_id AND l.trang_thai != 'huy' AND ${CO_PHIEU_SQL('l')} AND l.xac_nhan_luc IS NULL)`,
      lyDo: 'Việc gốc đã xong',
    },
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, c.code AS lop, json_extract(y.du_lieu, '$.ownerId') AS owner, u.full_name AS ten_gv,
                (SELECT COUNT(*) FROM lenh_chuyen_lop l WHERE l.lop_nguon_id = y.doi_tuong_id AND l.trang_thai != 'huy' AND ${CO_PHIEU_SQL('l')} AND l.xac_nhan_luc IS NULL) AS n
           FROM yeu_cau_duyet y JOIN classes c ON c.id = y.doi_tuong_id LEFT JOIN users u ON u.id = json_extract(y.du_lieu, '$.ownerId')
          WHERE y.id IN (${ids.map(() => '?').join(',')})`,
      ).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      return {
        tieuDe: 'Bàn giao quá hạn',   // OV-11c (CV-10): lớp đã ở dòng phụ của thẻ (`yc.lop`) — không lặp
        phu: x?.ten_gv ? `GVCN ${x.ten_gv}` : 'Lớp chưa có GVCN',
        dong: [`${x?.n ?? 0} HV chưa được xác nhận bàn giao (hạn hết ${ngay(yc.han_duyet, ngu)}).`],
        mo: `/hoc-vien/lop/${yc.doi_tuong_id}?viec=ban-giao`,
        duLieu: { tenGv: x?.ten_gv ?? null, ownerId: x?.owner ?? null },
      };
    },
  },
  /* ------------------------------------------------------------ PR-CT · Báo QL: lớp thường HẾT tuần kết thúc còn em chưa có lệnh (Q30-4, Q13) */
  {
    loai: 'bao_len_chua_lenh',
    /*
     * OV-11c (CV-9, Q7): KHÔNG còn quét tạo thẻ — lớp thường đã có việc "Chốt lộ trình" của chính Quản lý (một việc một chỗ; quét cũ chỉ chạy cho lớp thường).
     * Định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý; thẻ lớp thường đang chờ tự đóng (`chet`).
     */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM classes c WHERE c.id = y.doi_tuong_id AND c.status = 'active' AND c.is_fast_track = 1)
         OR NOT EXISTS (SELECT 1 FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = y.doi_tuong_id AND e.status = 'active'
              AND ${HV_DANG_HOC_SQL('s')} AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho'))`,
      lyDo: 'Việc gốc đã xong',
    },
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, c.code AS lop, (SELECT COUNT(*) FROM enrollments e JOIN students s ON s.id = e.student_id
            WHERE e.class_id = y.doi_tuong_id AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}
              AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho')) AS n
           FROM yeu_cau_duyet y JOIN classes c ON c.id = y.doi_tuong_id WHERE y.id IN (${ids.map(() => '?').join(',')})`,
      ).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      return {
        tieuDe: 'Lớp hết khoá · chưa có quyết định chuyển lớp',   // OV-11c (CV-10): lớp ở dòng phụ của thẻ
        dong: [`${x?.n ?? 0} HV chưa có quyết định chuyển lớp.`],
        mo: `/hoc-vien/lop/${yc.doi_tuong_id}?viec=chuyen-tiep`,
      };
    },
  },
  /* ------------------------------------------------------------ PR-LT2a · Kế hoạch bổ trợ lớp thường Giữa khoá — PR-CT2: CHỈ ĐỌC LỊCH SỬ (bỏ nộp / duyệt) */
  {
    loai: 'ke_hoach_bo_tro',
    theoLopTao: true,
    /* PR-CT2 (§8): PA bổ trợ chạy ngay khi Xác nhận Case — thẻ cũ không còn duyệt / từ chối (migrate B đóng `tu_dong`). */
    khiDuyet: () => { throw conflict('Đã bỏ bước duyệt kế hoạch bổ trợ.'); },
    khiTuChoi: () => { throw conflict('Đã bỏ bước duyệt kế hoạch bổ trợ.'); },
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
             WHERE iv.nhom_bo_tro = (SELECT nhom_bo_tro FROM case_interventions WHERE id = y.doi_tuong_id)
               AND iv.status = 'planned' AND sc.status != 'done')`,
      lyDo: 'Các Case của nhóm đã đóng hoặc PA đã huỷ',
    },
    /* MỘT câu cho cả lô thẻ: môn các Case của nhóm, người dạy, chương trình, Case đầu (để mở Ngăn Case). */
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, GROUP_CONCAT(sc.topic) AS mon, MIN(sc.id) AS case_id, MIN(COALESCE(u.full_name, iv.performer_name)) AS nguoi_day, MIN(cy.programme_code) AS ct, MIN((SELECT a.class_id FROM assessment_attempts a WHERE a.id = sc.attempt_id)) AS lop_bai
           FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.nhom_bo_tro = json_extract(y.du_lieu, '$.nhom') AND iv.kind = 'bo_tro' AND iv.status != 'cancelled'
           JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN users u ON u.id = iv.performer_user_id LEFT JOIN learning_cycles cy ON cy.id = sc.cycle_id
          WHERE y.id IN (${ids.map(() => '?').join(',')}) GROUP BY y.id`).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { noiDungYeu?: string; keHoach?: string };
      const mon = ((x?.mon ?? '') as string).split(',').filter(Boolean).sort((a, b) => REGULAR_SKILLS.indexOf(a as any) - REGULAR_SKILLS.indexOf(b as any));
      const ten = mon.map((m) => tenMonNgan(x?.ct ?? null, m)).join(', ');
      return {
        tieuDe: `Kế hoạch bổ trợ${ten ? ` · ${ten}` : ''}`,
        phu: tenBaiLop(x?.lop_bai, 'progress', null) ?? 'Progress Test',
        dong: [
          `Người dạy bổ trợ: ${x?.nguoi_day ?? 'chưa chọn'}${mon[0] ? ` · ${moTaBoTro(x?.ct ?? null, mon[0])}` : ''}`,
          `Nội dung yếu: ${d.noiDungYeu ?? ''}`,
          `Kế hoạch: ${d.keHoach ?? ''}`,
        ],
        neuDuyet: 'Đã bỏ bước duyệt kế hoạch (PR-CT2) — PA bổ trợ chạy từ lúc Xác nhận Case. Thẻ chỉ để xem lại.',
        mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id }) : undefined,
      };
    },
  },
  /* ------------------------------------------------------------ PR-LT2b · Báo QL: Mini Test dưới 70% (M-05, T76, K1-41) — N206 Q1 (chủ SP 11/12): BỎ thẻ Báo Head, không còn đường tạo; định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý (thẻ đang chờ: migrate prN206BaoHead đóng) */
  {
    loai: 'bao_len_mini_test',
    theoLopTao: true,
    /* Hết ý nghĩa khi Mini Test đã đạt (sửa điểm) hoặc mọi Case của nhóm đã Hoàn thành (QL xử lý xong).
       N131 PR-2: "Không làm Mini Test" (ty_le NULL, khong_lam có) sống như dưới ngưỡng — Head quyết. */
    chet: {
      /* QTV2-BAND: ngưỡng theo bản tại ngày làm — getter: tính lúc chạy (bản có thể đổi), không lúc nạp mô-đun. */
      get sql() {
        return `NOT EXISTS (SELECT 1 FROM mini_test m WHERE m.id = y.doi_tuong_id AND (m.ty_le < ${sqlNguongMiniTest('m.ghi_luc')} OR (m.ty_le IS NULL AND m.khong_lam IS NOT NULL))
             AND EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = m.nhom_bo_tro AND sc.status != 'done'))`;
      },
      lyDo: 'Case đã hoàn thành hoặc Mini Test đã đạt',
    },
    nap: (conn, ds) => napNguoiNhac(conn, ds, napTheoDoiTuong(conn, ds,
      `SELECT m.id, m.ty_le, m.khong_lam, m.ngay_lam, m.han, s.full_name, (SELECT MIN(iv.case_id) FROM case_interventions iv WHERE iv.nhom_bo_tro = m.nhom_bo_tro) AS case_id
         FROM mini_test m JOIN students s ON s.id = m.student_id WHERE m.id IN (?)`)),
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const pt = x?.ty_le != null ? chuPhanTram(x.ty_le * 100) : '';
      const khong = x?.ty_le == null && x?.khong_lam ? String(x.khong_lam) : null;
      if (khong) return {
        tieuDe: 'Không làm Mini Test',
        phu: x?.ten_gv ?? null,
        dong: [`Không làm Mini Test: ${khong} — Case để mở, Head xử lý từng trường hợp.`],
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, x?.case_id ? { caseId: x.case_id } : undefined) : undefined,
        duLieu: { tenGv: x?.ten_gv ?? null },
      };
      return {
        tieuDe: `Mini Test chưa đạt${pt ? ` · ${pt}` : ''}`,
        phu: x?.ten_gv ?? null,   // OV-11c (CV-10): người giữ việc — tên em đã ở dòng phụ của thẻ
        dong: [`Mini Test ${pt} ngày ${ngay(x?.ngay_lam, ngu)} (cần từ ${chuPhanTram(nguongMiniTest(x?.ghi_luc ?? x?.ngay_lam) * 100)}) — Case để mở, Head xử lý từng trường hợp.`],
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, x?.case_id ? { caseId: x.case_id } : undefined) : undefined,
        duLieu: { tenGv: x?.ten_gv ?? null },
      };
    },
  },
  /* ------------------------------------------------------------ PR-LT2b · Báo QL: Cuối khoá dời quá tuần cuối khoá (K4-23 vế 2) — N206 Q1 (chủ SP 11/12): BỎ thẻ Báo Head, không còn đường tạo; định nghĩa giữ để thẻ cũ đọc được ở Đã xử lý (thẻ đang chờ: migrate prN206BaoHead đóng) */
  {
    loai: 'bao_len_cuoi_khoa',
    theoLopTao: true,
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.id = y.doi_tuong_id AND a.status = 'planned')
              OR EXISTS (SELECT 1 FROM assessment_attempts a JOIN students s ON s.id = a.student_id WHERE a.id = y.doi_tuong_id AND s.archived_at IS NOT NULL)`,   // Lưu trữ (26/11)
      lyDo: 'Bài đã có điểm đủ, đã huỷ hoặc HV vào Lưu trữ',
    },
    nap: (conn, ds) => napNguoiNhac(conn, ds, napTheoDoiTuong(conn, ds,
      `SELECT a.id, a.class_id, s.full_name, rp.week_start FROM assessment_attempts a JOIN students s ON s.id = a.student_id LEFT JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.id IN (?)`)),
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id), ten = tenBaiLop(x?.class_id, 'final', null) ?? 'Final Test';
      return {
        tieuDe: `${ten} dời quá tuần ${ten}`,
        phu: x?.full_name ?? null,
        dong: [`Bài ${ten} bị dời tới ${x?.week_start ? tuanLich(x.week_start, ngu.homNay) : 'tuần sau'} — sau tuần ${ten} của lớp.`],
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id) : undefined,
        duLieu: { tenGv: x?.ten_gv ?? null },
      };
    },
  },
  /* ------------------------------------------------------------ LUAT-5 · Thu hồi lần xử lý Ý thức (luật 5, 21/10 — thay Xoá lần xử lý) */
  {
    loai: 'thu_hoi_y_thuc',
    khiDuyet: (p, yc, v) => {
      /* SUA-NO-RA (LUAT-5-b): thẻ lưu lại đúng số QL vừa duyệt (bậc về / số vi phạm lúc duyệt), không phải số lúc gửi. */
      const sl = yc.hoc_vien_id ? soLieuThuHoi([{ measureId: yc.doi_tuong_id, studentId: yc.hoc_vien_id }]).get(yc.doi_tuong_id) : undefined;
      if (sl) db().prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(yc.du_lieu ?? '{}'), ...sl }), yc.id);
      duyetThuHoiYThuc(p, yc.doi_tuong_id, yc.ly_do ?? '', (v.duLieu as { baoLai?: unknown } | undefined)?.baoLai !== false);   // YT-BAO-PH: ô "Nhờ TVV báo lại PH"
    },
    /* Từ chối: lần xử lý giữ nguyên — lý do nằm ở thẻ, GVCN đọc ở panel lần xử lý. Rút: chưa đổi gì ở bảng nguồn. */
    khiSua: (p, yc, v) => {
      kiemNguoiGuiYThuc(p, yc.doi_tuong_id);   // SUA-NO-RA: người gửi đã rời lớp → 403
      const lyDo = chuTuDo(v.lyDo ?? v.note, 'Lý do', 2000);
      if (!lyDo) throw badRequest('Ghi lý do thu hồi.');
      return { lyDo, duLieu: JSON.parse(yc.du_lieu ?? '{}') };
    },
    khiRut: (p, yc) => kiemNguoiGuiYThuc(p, yc.doi_tuong_id),
    hoanTacRut: { kiem: (p, yc) => kiemNguoiGuiYThuc(p, yc.doi_tuong_id) },
    khiHuy: (p, yc) => { if (yc.trang_thai === 'duyet') huyThuHoiYThuc(p, yc.doi_tuong_id); },
    /* N125 ① (rà #2503 (4)): thu hồi không còn bước duyệt — Head huỷ quyết định = lần xử lý về như cũ, thẻ đóng (về "chờ" thì lượt quét sẽ áp lại). */
    huyThanhDong: 'Head huỷ quyết định — lần xử lý về như cũ',
    huyDuoc: (conn, ds) => {
      const st = napTheoDoiTuong(conn, ds, `SELECT m.id, m.status FROM discipline_measures m WHERE m.id IN (?)`);
      return new Set(ds.filter((y) => {
        const s = st.get(y.id)?.status;
        return y.trang_thai === 'duyet' ? s === 'thu_hoi' : s === 'done' || s === 'da_duyet';
      }).map((y) => y.id));
    },
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM discipline_measures m WHERE m.id = y.doi_tuong_id AND m.status IN ('done', 'da_duyet'))
         OR EXISTS (SELECT 1 FROM students s WHERE s.id = y.hoc_vien_id AND s.archived_at IS NOT NULL)`,
      lyDo: 'Lần xử lý không còn để thu hồi',
    },
    /* UI-CON-LAI k3 (T22): bối cảnh đủ để quyết — ngày thực hiện lần xử lý + việc Trao đổi với PH của TVV (lần "Đã báo PH" mới nhất). Một câu cho cả lô.
       SUA-NO-RA (LUAT-5-b): thẻ còn chờ → thêm `song` = bậc về / số vi phạm tính sống (GVCN có thể sửa vi phạm của lần xử lý sau khi gửi). */
    nap: (conn, ds) => {
      const nen = napTheoDoiTuong(conn, ds,
        `SELECT m.id, m.kind AS kind_nay, m.performed_on, v.trang_thai AS bao_tt,
                (SELECT l.ngay || '|' || COALESCE(u.full_name, '') FROM viec_bao_ph_lan l LEFT JOIN users u ON u.id = l.ghi_boi
                  WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao' ORDER BY l.ghi_luc DESC LIMIT 1) AS da_bao
           FROM discipline_measures m LEFT JOIN viec_bao_ph v ON v.measure_id = m.id WHERE m.id IN (?)`);
      const cho = ds.filter((y) => y.trang_thai === 'cho' && y.hoc_vien_id != null);
      const sl = soLieuThuHoi(cho.map((y) => ({ measureId: y.doi_tuong_id, studentId: y.hoc_vien_id! })));
      for (const y of cho) nen.set(y.id, { ...nen.get(y.id), song: sl.get(y.doi_tuong_id) });
      return nen;
    },
    /* Loại lưu ở `du_lieu` lúc gửi (thuHoiXuLy); bậc về, số vi phạm: thẻ chờ lấy số sống (`nap`), thẻ đã quyết giữ số lúc duyệt. */
    moTa: (yc, ngu) => {
      const d = { ...(() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })(), ...(ngu.them.get(yc.id)?.song ?? {}) } as
        { kind?: string; customName?: string | null; bacVe?: number; soViPham?: number; rf?: boolean };
      const bacVe = d.bacVe ? nhanLoaiXuLy(kindCuaBac(d.bacVe, !!d.rf)) : 'chưa có bậc';
      const x = ngu.them.get(yc.id) as { kind_nay?: string; performed_on?: string | null; bao_tt?: string | null; da_bao?: string | null } | undefined;
      const [baoNgay, baoAi] = (x?.da_bao ?? '').split('|');
      /* Luật giữ nguyên (`apDungThuHoi` → `dongViecTheoXuLy`): lần báo PH đã ghi giữ trong lịch sử; việc chưa xong thành "Đã bỏ". */
      const tvv = x?.bao_tt === 'xong' && baoNgay ? `TVV đã báo PH ${ngay(baoNgay, ngu)}${baoAi ? ` · ${baoAi}` : ''} — giữ trong lịch sử`
        : x?.bao_tt === 'mo' ? 'TVV chưa báo PH — duyệt thì việc Trao đổi với PH thành "Đã bỏ"' : null;
      return {
        tieuDe: `Thu hồi ${nhanLoaiXuLy(x?.kind_nay ?? d.kind ?? '', d.customName ?? null)}`,
        phu: d.soViPham ? `${d.soViPham} vi phạm` : null,
        dong: [`${nguoiXin(yc, ngu)} xin ${ngay(yc.tao_luc, ngu)}: “${yc.ly_do ?? ''}”`,
          ...(x?.performed_on ? [`Đã thực hiện ${ngay(x.performed_on, ngu)}`] : []), ...(tvv ? [tvv] : [])],
        neuDuyet: `Lần xử lý thành "Đã thu hồi" — bậc về ${bacVe}, ${d.soViPham ?? 0} vi phạm về chưa xử lý.${x?.bao_tt === 'xong' ? ' TVV đã báo PH.' : ''}`,
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { tab: 'y-thuc' }) : undefined,
        duLieu: { bacVe: d.bacVe ?? 0, soViPham: d.soViPham ?? 0, daBaoPh: x?.bao_tt === 'xong' },   // YT-BAO-PH: web hiện ô "Nhờ TVV báo lại PH"
      };
    },
  },
  /* ------------------------------------------------------------ N37 · Xin xoá Case SOS / PA theo quy chế (chủ SP 05/11; PTA: MỘT loại) — đối tượng `sos_case` | `intervention` */
  {
    loai: 'xin_xoa',
    /* Duyệt = xoá vào Thùng rác (`apDungXinXoa` chốt thẻ trước, ghi id Thùng rác vào thẻ). Từ chối / Rút: chưa đổi gì ở bảng nguồn. */
    khiDuyet: (p, yc) => apDungXinXoa(p, yc),
    tuDuyetKhiHet: [PERMISSIONS.CASE_APPROVE],
    khiRut: () => {},
    hoanTacRut: {},
    /* Huỷ quyết định Duyệt = Khôi phục mục Thùng rác (cùng quyền / chặn của Khôi phục); Từ chối: thẻ về chờ, không gì để đảo. */
    khiHuy: (p, yc) => { if (yc.trang_thai === 'duyet') khoiPhucRac(p, Number(JSON.parse(yc.du_lieu ?? '{}').thungRacId)); },
    huyDuoc: (conn, ds) => {
      const rac = new Map(ds.map((y) => [y.id, Number(JSON.parse(y.du_lieu ?? '{}').thungRacId) || 0]));
      const ids = [...rac.values()].filter(Boolean);
      const con = new Set(ids.length ? (conn.prepare(`SELECT id FROM thung_rac WHERE id IN (${ids.map(() => '?').join(',')})
          AND khoi_phuc_luc IS NULL AND het_han_luc IS NULL`).all(...ids) as any[]).map((r) => r.id as number) : []);
      return new Set(ds.filter((y) => y.trang_thai !== 'duyet' || con.has(rac.get(y.id)!)).map((y) => y.id));
    },
    chet: {
      sql: `CASE y.doi_tuong_loai WHEN 'sos_case' THEN NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.id = y.doi_tuong_id)
             WHEN 'case_followup' THEN NOT EXISTS (SELECT 1 FROM case_followups cf WHERE cf.id = y.doi_tuong_id)
             ELSE NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.id = y.doi_tuong_id) END`,
      lyDo: 'Đã xoá',
    },
    /* Tên, số PA / kết quả lưu ở `du_lieu` lúc xin — thẻ đã duyệt (đối tượng đã xoá) vẫn đọc được. */
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as
        { ten?: string; tenCase?: string; caseId?: number; paId?: number; soPa?: number; soKetQua?: number };
      const laCase = yc.doi_tuong_loai === 'sos_case';
      const vaoRac = { dn: ['Vào Thùng rác', 'Khôi phục được trong 30 ngày'], tuChoiThi: 'Giữ nguyên.', quaHan: 'vào Thùng rác' };
      /* VIEC-SAU-LOGIC: xin xoá MỘT kết quả PA (PA theo quy chế) — mở đúng Case + PA. */
      if (yc.doi_tuong_loai === 'case_followup') {
        return {
          tieuDe: `Xoá kết quả PA · ${d.ten ?? ''}`, phu: d.tenCase ?? null,
          dong: [`${nguoiXin(yc, ngu)} xin ${ngay(yc.tao_luc, ngu)}`],
          neuDuyet: 'Kết quả PA vào Thùng rác — khôi phục được trong 30 ngày.',
          mo: yc.trang_thai === 'cho' && yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: d.caseId, paId: d.paId }) : undefined,
          duLieu: d.caseId ? { caseId: d.caseId } : undefined,
          truong: { ht: [d.ten ?? 'Kết quả PA'], ...vaoRac },
        };
      }
      const kq = d.soKetQua ? ` và ${d.soKetQua} kết quả PA` : '';
      return {
        tieuDe: `${laCase ? 'Xoá Case' : 'Xoá PA'} · ${d.ten ?? ''}`,
        phu: laCase ? null : d.tenCase ?? null,
        dong: [`${nguoiXin(yc, ngu)} xin ${ngay(yc.tao_luc, ngu)}${yc.ly_do ? `: “${yc.ly_do}”` : ''}`],
        neuDuyet: `${laCase ? `Case${d.soPa ? `, ${d.soPa} PA` : ''}` : 'PA'}${kq} vào Thùng rác — khôi phục được trong 30 ngày.`,
        mo: yc.trang_thai === 'cho' && yc.hoc_vien_id
          ? duongHoSoHocVien(yc.hoc_vien_id, laCase ? { caseId: yc.doi_tuong_id } : { caseId: d.caseId, paId: yc.doi_tuong_id }) : undefined,
        duLieu: !laCase && d.caseId ? { caseId: d.caseId } : undefined,
        truong: { ht: [d.ten || (laCase ? 'Case' : 'PA'), [laCase && d.soPa ? `${d.soPa} PA` : '', d.soKetQua ? `${d.soKetQua} kết quả` : ''].filter(Boolean).join(', ')].filter(Boolean), ...vaoRac },
      };
    },
  },
  /* ------------------------------------------------------------ SOS-TAM-PA (chủ SP 11/11), N331 · GV giữ PA đang chạy, khác PA quy chế — đối tượng = PA quy chế chờ */
  {
    loai: 'giu_pa_gv',
    khiDuyet: (p, yc) => apDungGiuPaGv(yc, 'duyet', p.userId),
    khiTuChoi: (p, yc) => apDungGiuPaGv(yc, 'tu_choi', p.userId),
    khiRut: (_p, yc) => apDungGiuPaGv(yc, 'tra', null),
    /* Đợt 83b: rút chỉ trả PA quy chế về chờ chọn → Hoàn tác đưa thẻ và PA về như trước; đã chọn PA khác thì `chet` / so bản ghi chặn. */
    hoanTacRut: { dao: dongGiuPa },
    /* Huỷ quyết định trong ngày: đảo trả y như trước. */
    dao: { duyet: dongGiuPa, tuChoi: dongGiuPa },
    /* PA quy chế đã thôi chờ (xác nhận / xoá / Case đóng) hoặc PA giữ không còn chạy → thẻ không còn ý nghĩa; PA quy chế (nếu còn chờ) về chờ chọn. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM case_interventions q JOIN sos_cases sc ON sc.id = q.case_id WHERE q.id = y.doi_tuong_id AND q.preset = 1
               AND q.confirmed_at IS NULL AND q.status = 'planned' AND sc.status != 'done')
         OR NOT EXISTS (SELECT 1 FROM case_interventions g, json_each(y.du_lieu, '$.paGv') j WHERE g.id = j.value AND ${PA_DE_CHON('g')})`,
      lyDo: 'PA quy chế hoặc PA đang giữ đã đổi',
      sau: (yc) => apDungGiuPaGv(yc, 'tra', null),
    },
    quet: (conn, homNay) => quetGiuPaGv(conn, homNay),
    nap: (conn, ds) => napTheoDoiTuong(conn, ds,
      `SELECT q.id, q.kind, q.description, q.case_id, sc.topic, a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai,
              (SELECT g.description FROM case_interventions g WHERE g.id = json_extract(y.du_lieu, '$.paGv[0]')) AS mo_ta_gv,
              (SELECT COALESCE(u.full_name, g.performer_name) FROM case_interventions g LEFT JOIN users u ON u.id = g.performer_user_id
                 WHERE g.id = json_extract(y.du_lieu, '$.paGv[0]')) AS nguoi_gv
         FROM case_interventions q JOIN sos_cases sc ON sc.id = q.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
         JOIN yeu_cau_duyet y ON y.doi_tuong_id = q.id AND y.loai = 'giu_pa_gv'
        WHERE q.id IN (?) GROUP BY q.id`),
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { kindQ?: string; kindG?: string };
      const gv = { kind: d.kindG ?? '', description: x?.mo_ta_gv as string | null | undefined };
      return {
        tieuDe: `PA khác quy chế${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        phu: phuPa(d.kindG, x),
        dong: [
          `${tenLoaiPa(d.kindQ ?? '')} (quy chế) → ${[tenKhac(gv) ?? tenLoaiPa(gv.kind), x?.nguoi_gv].filter(Boolean).join(' · ')} (đang chạy)`,
          ...(x?.mo_ta_gv ? [`“${chuTron(moTaPa(gv))}”`] : []),
          `${nguoiXin(yc, ngu)}${yc.ly_do ? ` · Lý do: “${yc.ly_do}”` : ''}`,
        ],
        neuDuyet: 'Giữ PA đang chạy, PA quy chế kết thúc. Từ chối: PA quy chế chạy từ hôm nay, cùng PA đang chạy.',
        mo: yc.trang_thai === 'cho' && yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id, paId: yc.doi_tuong_id }) : undefined,
        duLieu: x ? { caseId: x.case_id } : undefined,
        truong: {
          ht: [tenLoaiPa(d.kindQ ?? ''), 'PA quy chế'], dn: ((o) => [`Giữ ${o[0]}`, ...o.slice(1)])(oPa(gv, x?.nguoi_gv)),
          duyetThi: 'Giữ PA đang chạy, PA quy chế kết thúc.', tuChoiThi: 'PA quy chế chạy từ hôm nay, cùng PA đang chạy.', quaHan: 'giữ PA của GV',
        },
      };
    },
  },
  /* ------------------------------------------------------------ N70 (chủ SP 24/11) · GVCN sửa bậc đã khai — đối tượng `hoc_vien_khai_bac` = em (một thẻ chờ mỗi em) */
  {
    loai: 'sua_khai_bac',
    /* Duyệt = áp qua `luuSuaKhai` (so-và-đổi: bậc khai đã khác lúc gửi → 409). Từ chối: dòng khai giữ nguyên, lý do + chuông ở thẻ. Rút: chưa đổi gì ở nguồn. */
    khiDuyet: (p, yc) => apDungSuaKhai(p.userId, yc),
    khiTuChoi: (_p, yc) => giuTenLucQuyet(yc),
    khiRut: (p, yc) => kiemRutSuaKhai(p, yc.doi_tuong_id),
    hoanTacRut: { kiem: (p, yc) => kiemRutSuaKhai(p, yc.doi_tuong_id) },
    /* Hết hạn như thẻ Ý thức: `quetYThucHetHan` (ở loại `y_thuc`) chốt theo GVCN — không khai `quet` lần hai. */
    /* Hoàn tác / Huỷ quyết định trong ngày: chụp đúng dòng khai của thẻ — bậc đã đổi tiếp sau đó thì bản ghi đảo tự chặn (409). */
    dao: {
      duyet: (yc) => [{ bang: 'y_thuc_khai_bac', dk: `student_id = ? AND chuoi_cycle_id = json_extract(?, '$.cycleId')`, args: [yc.doi_tuong_id, yc.du_lieu ?? '{}'], k: 'sua' }],
      tuChoi: () => [],
      /* C-4 (RKC-3b): sau khi Head duyệt, GVCN đã lưu lần xử lý MỚI theo bậc mới → đảo dòng khai sẽ làm bậc và lịch sử lệch nhau → chặn, nói lý do + bước tiếp (như thẻ Ý thức). */
      chan: (conn, yc) => (yc.trang_thai === 'duyet' && yc.xu_ly_luc && conn.prepare(
        `SELECT 1 FROM discipline_measures WHERE student_id = ? AND status IN ('done', 'cho_duyet', 'da_duyet') AND created_at > ? LIMIT 1`).get(yc.doi_tuong_id, yc.xu_ly_luc)
        ? 'GVCN đã xử lý theo bậc mới — không huỷ quyết định được. Muốn đổi: sửa lại bậc ở tab Ý thức của HV.' : null),
    },
    /* Bậc khai đã khác lúc gửi (Head / Quản trị sửa thẳng, Hoàn tác lô xoá dòng khai) hoặc em đã lưu trữ → thẻ tự đóng, GVCN có chuông "Tự đóng: …".
       Đợt 69: bậc ĐANG CÓ khác lúc gửi cũng vậy (HV vừa có thêm lần xử lý, lần cũ bị thu hồi): áp thẻ vào là mất lần đó. Thẻ gửi trước Đợt 69 không ghi bậc đang có: tính lại bậc tới lúc gửi;
       xin đúng bậc khai cũ (panel cũ chọn sẵn) thì so với bậc khai. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM y_thuc_khai_bac k WHERE k.student_id = y.doi_tuong_id AND k.chuoi_cycle_id = json_extract(y.du_lieu, '$.cycleId')
               AND k.bac = json_extract(y.du_lieu, '$.bacCu')
               AND ${BAC_RF_SQL(BAC_DANG_CO_SQL('k'), DANG_RF)} = ${BAC_RF_SQL(`COALESCE(json_extract(y.du_lieu, '$.bacDangCo'), CASE WHEN json_extract(y.du_lieu, '$.bac') = k.bac THEN k.bac END, ${BAC_DANG_CO_SQL('k', 'y.tao_luc')})`, DANG_RF)})
         OR EXISTS (SELECT 1 FROM students s WHERE s.id = y.hoc_vien_id AND s.archived_at IS NOT NULL)`,
      lyDo: LY_DO_SUA_KHAI_LECH,
    },
    /* Bậc đang có → bậc mới · ngày / tháng · lý do đã lưu ở `du_lieu`. Thẻ đang chờ hỏi thêm lộ trình BÂY GIỜ (tên bậc) và bậc đang có (thẻ gửi trước Đợt 69 không ghi) — một câu cả lô;
       thẻ đã quyết giữ như lúc quyết (`giuTenLucQuyet`), chỉ thẻ quyết trước N568 (không ghi `rf`) mới hỏi lộ trình. */
    nap: (conn, ds) => {
      const can = ds.filter((y) => y.trang_thai === 'cho' || !/"rf":/.test(y.du_lieu ?? ''));
      return can.length ? napTheoDoiTuong(conn, can, `SELECT s.id, ${DANG_RF.replaceAll('y.doi_tuong_id', 's.id')} AS rf,
          (SELECT ${BAC_DANG_CO_SQL('k')} FROM y_thuc_khai_bac k WHERE k.student_id = s.id ORDER BY k.id DESC LIMIT 1) AS bac FROM students s WHERE s.id IN (?)`) : new Map();
    },
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { bacCu?: number; bacDangCo?: number; bac?: number; thang?: string | null; rf?: boolean };
      const x = ngu.them.get(yc.id) as { rf: number; bac: number | null } | undefined, cho = yc.trang_thai === 'cho';
      const rf = cho && x ? !!x.rf : d.rf ?? !!x?.rf, ten = (b: number | undefined) => tenBac(b, rf), cu = d.bacDangCo ?? (cho ? x?.bac : null) ?? d.bacCu;
      return {
        tieuDe: `Sửa cấp bậc · ${ten(cu)} → ${ten(d.bac)}`,
        phu: d.thang ? hienONgay(d.thang, 'ngay-hoac-thang') : null,
        dong: [
          `${nguoiXin(yc, ngu)} gửi ${ngay(yc.tao_luc, ngu)}: “${yc.ly_do ?? ''}”`,
          ...(d.thang ? [`${d.thang.length === 7 ? 'Tháng' : 'Ngày'} xử lý: ${hienONgay(d.thang, 'ngay-hoac-thang')}`] : []),
        ],
        neuDuyet: `Bậc HV đã tới thành ${ten(d.bac)} · lần xử lý kế tiếp: ${nhanLoaiXuLy(bacKeTiep(d.bac ?? 0, rf).kind)}.`,
        mo: yc.hoc_vien_id ? duongHoSoHocVien(yc.hoc_vien_id, { tab: 'y-thuc' }) : undefined,
        truong: { ht: [ten(cu)], dn: [ten(d.bac), ...(d.thang ? [`${d.thang.length === 7 ? 'Tháng' : 'Ngày'} xử lý: ${hienONgay(d.thang, 'ngay-hoac-thang')}`] : [])], tuChoiThi: 'Giữ bậc đang có.', quaHan: `bậc thành ${ten(d.bac)}` },
      };
    },
  },
  /* ------------------------------------------------------------ N119 (chủ SP 02/12) · người nhận việc giao tay đề nghị hạn mới — đối tượng `viec:{loai}` × id việc */
  {
    loai: 'doi_han',
    /* Duyệt = đổi hạn qua đường sửa hạn sẵn có (lịch sử + tin "Cập nhật"). Từ chối / Rút: chưa đổi gì ở việc (chuông kết quả của hộp). */
    khiDuyet: (p, yc) => apDungDeNghiHan(p, yc),
    tuDuyetKhiHet: [PERMISSIONS.MEETING_EDIT],
    /* N226: chuông "Đề nghị hạn mới" của người giao (việc tay) rời khi thẻ đã quyết / rút. */
    khiTuChoi: (_p, yc) => donChuongDeNghiHan(yc),
    khiRut: (_p, yc) => donChuongDeNghiHan(yc),
    hoanTacRut: {},
    /* PR-03 (E1): Hoàn tác Duyệt / Từ chối của người giao (việc tay) — thẻ về Chờ duyệt, Duyệt thì hạn về hạn cũ. */
    khiHuy: (p, yc) => huyDuyetHan(p, yc),
    huyDuoc: (_conn, ds) => huyDuocDoiHan(ds),
    /* Getter: SQL dựng từ bảng của giaoViec lúc quét (không đọc lúc nạp mô-đun — vòng import). */
    get chet() { return { sql: VIEC_DA_DONG_SQL(), lyDo: 'Việc đã kết thúc' }; },
    /* Mọi chữ thẻ đã lưu ở `du_lieu` lúc gửi (tên việc · hạn cũ → mới) — không câu nạp riêng. */
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { loaiViec?: string; han?: string; hanCu?: string | null; tieuDe?: string };
      /* Tên HV đã ở đầu dòng thẻ — bỏ đuôi " · {HV}" của tên việc. */
      const ten = d.tieuDe ?? '', duoi = ` · ${ngu.hocVien.get(yc.hoc_vien_id!) ?? ''}`, viec = yc.hoc_vien_id && ten.endsWith(duoi) ? ten.slice(0, -duoi.length) : ten;
      return {
        tieuDe: `Đổi hạn · ${viec}`,
        dong: [
          `Hạn ${d.hanCu ? ngay(d.hanCu, ngu) : 'chưa đặt'} → ${ngay(d.han, ngu)}`,
          `${nguoiXin(yc, ngu)} đề nghị ${ngay(yc.tao_luc, ngu)}: “${yc.ly_do ?? ''}”`,
        ],
        neuDuyet: `Hạn việc thành ${ngay(d.han, ngu)} — người phụ trách và người theo dõi nhận tin.`,
        mo: d.loaiViec === 'van_hanh' ? `/cong-viec?viec=mgmt:${yc.doi_tuong_id}` : `/cong-viec?theo-doi=${d.loaiViec}:${yc.doi_tuong_id}`,
        truong: {
          ht: [d.hanCu ? ngay(d.hanCu, ngu) : 'Chưa đặt hạn'], dn: [ngay(d.han, ngu)], canCu: viec ? [['Việc', viec]] : [], tuChoiThi: 'Hạn giữ nguyên.',
          quaHan: d.han && yc.han_duyet && d.han <= yc.han_duyet ? null : `hạn thành ${ngay(d.han, ngu)}`,   // `apDungDeNghiHan`: tự duyệt không đặt hạn đã qua
        },
      };
    },
  },
  /* ------------------------------------------------------------ N170 (chủ SP 08/12) · GVCN đề nghị bỏ một bước Phối hợp SOS — đối tượng `sos_coordination_action` */
  {
    loai: 'bo_phoi_hop',
    /* Duyệt = bỏ việc (lý do của đề nghị, Khôi phục như bỏ thường). N179 ①: Từ chối / Rút / thẻ chết → việc chạy lại, hạn dời theo số ngày dừng.
       N334: hết hạn → bỏ theo đề nghị; chỉ thẻ gửi TRƯỚC ngày áp dụng còn `hetHan` (tự đóng, việc chạy lại). */
    khiDuyet: (p, yc) => apDungDeNghiBo(p, yc),
    tuDuyetKhiHet: [],
    khiTuChoi: (_p, yc) => chayLaiSauDung(yc),
    khiRut: (_p, yc) => chayLaiSauDung(yc),
    khiHetHan: (yc) => chayLaiSauDung(yc),
    /* PR-10 (B1-10): Hoàn tác ngắn / Huỷ quyết định Duyệt · Từ chối — thẻ về Chờ duyệt, bước về tạm dừng như lúc chờ. */
    khiHuy: (p, yc) => huyQuyetDinhBo(p, yc),
    /* Hoàn tác Rút: chụp cả việc + việc phụ dừng cùng (phần Meeting, việc TVV — PR-25) → thẻ về chờ, các việc dừng lại như trước. */
    hoanTacRut: { sua: (yc) => [{ bang: 'sos_coordination_actions', dk: 'id = ?', args: [yc.doi_tuong_id] },
      ...phuDungCua(yc).map((x) => ({ bang: x.bang, dk: 'id = ?', args: [x.id] }))] },
    /* Việc đã bỏ / đã xong / lượt huỷ / việc đã xoá → thẻ không còn ý nghĩa. */
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
               WHERE x.id = y.doi_tuong_id AND x.status = 'pending' AND a.status != 'cancelled')`,   // rà #2779 P3-2: việc đã xong → thẻ hết
      lyDo: 'Việc đã đổi',
      sau: (yc) => chayLaiSauDung(yc),
    },
    /* Thẻ gửi trước ngày áp dụng N334: quá hạn chưa duyệt (lúc đọc, không hàm đêm) → đề nghị hết, bước vẫn làm. */
    hetHan: LY_DO_HET_HAN_BO,
    /* Mọi chữ thẻ đã lưu ở `du_lieu` / `ly_do` lúc gửi — không câu nạp riêng. */
    moTa: (yc, ngu) => {
      const d = (() => { try { return JSON.parse(yc.du_lieu ?? '{}'); } catch { return {}; } })() as { ten?: string };
      return {
        tieuDe: `Bỏ bước · ${d.ten ?? ''}`,
        dong: [`${nguoiXin(yc, ngu)} đề nghị ${ngay(yc.tao_luc, ngu)}: “${yc.ly_do ?? ''}”`],
        neuDuyet: 'Bước thành "Đã bỏ" — GVCN Khôi phục được.',
        mo: `/cong-viec?theo-doi=phoi_hop:${yc.doi_tuong_id}`,
        truong: { ht: [d.ten || 'Bước phối hợp', ...(yc.trang_thai === 'cho' ? ['Đang tạm dừng'] : [])], dn: ['Bỏ bước'], tuChoiThi: 'Bước chạy lại, hạn dời theo số ngày đã dừng.', quaHan: 'bỏ bước' },
      };
    },
  },
  /* ------------------------------------------------------------ N434 (chủ SP 24/12) · GVCN bỏ bước lúc mở tuyến SOS — đối tượng = dòng "Chọn bước SOS", cả lượt một thẻ */
  {
    loai: 'bo_buoc_sos',
    khiDuyet: (p, yc) => duyetBoBuoc(p, yc),
    tuDuyetKhiHet: [],
    khiTuChoi: (p, yc) => chayBuocBiBo(p, yc),
    khiRut: (p, yc) => chayBuocBiBo(p, yc),
    hoanTacRut: { dao: (yc) => dongCuaThe(yc, true), chan: (_conn, yc, luc) => chanDuaVeCho(yc, luc), sau: (yc) => goTinKyNang(yc) },
    dao: { duyet: (yc) => dongCuaThe(yc, false), tuChoi: (yc) => dongCuaThe(yc, true), chan: (_conn, yc, g) => (phanHien(yc).some((x) => x.kq === 'tu_choi') ? chanDuaVeCho(yc, g.luc) : null), sau: (_p, yc) => goTinKyNang(yc) },
    phan: { lam: quyetPhanBo, dao: dongCuaPhan, chan: chanPhanVeCho, sau: goTinKyNang },
    get chet() { return { sql: THE_CHET_SQL, lyDo: 'Việc đã đổi', sau: dongTheoThe }; },
    /* Mọi chữ thẻ đã lưu ở `du_lieu` lúc gửi — không câu nạp riêng. */
    moTa: (yc) => {
      const d = JSON.parse(yc.du_lieu ?? '{}') as { attemptId?: number; mt?: number }, phan = phanHien(yc);
      const buoc = yc.trang_thai === 'cho' ? phan.filter((b) => !b.kq) : phan;   // thẻ còn chờ: chỉ phần chưa quyết
      return { tieuDe: `Bỏ ${buoc.map((b) => b.ten).join(', ')}`, phu: d.mt ? `MT${d.mt}` : null, dong: buoc.map((b) => (buoc.length > 1 ? `${b.ten}: “${b.lyDo}”` : `“${b.lyDo}”`)),
        neuDuyet: 'Phần bỏ thành "Đã bỏ". GVCN Khôi phục được.', mo: `/cong-viec?viec=sos_cha:${d.attemptId}`,
        truong: { ht: [buoc.map((b) => b.ten).join(' · '), ...(d.mt ? [`Tuyến SOS của MT${d.mt}`] : [])], dn: [buoc.length > 1 ? `Bỏ ${buoc.length} phần` : 'Bỏ bước'], lyDo: buoc.map((b): [string, string] => [b.ten, b.lyDo]),
          tuChoiThi: 'Phần bị bỏ chạy lại, hạn tính từ hôm nay.', quaHan: 'bỏ các phần này' },
        ...(phan.length > 1 ? { duLieu: { phan } } : {}) };
    },
  },
  /* ------------------------------------------------------------ Đợt 39b (N494, N495) · GV, GVCN xin Kết thúc PA — PA chạy tới khi Head duyệt */
  {
    loai: 'ket_thuc_pa',
    khiDuyet: (p, yc) => apDungKetThucPa(p.userId, yc.doi_tuong_id, yc.ly_do ?? ''),
    tuDuyetKhiHet: [PERMISSIONS.CASE_APPROVE],
    khiRut: () => {},
    hoanTacRut: {},
    dao: {
      duyet: (yc) => dongKhepPa(yc.doi_tuong_id, caseCuaPa(yc.doi_tuong_id)!),
      tuChoi: () => [],
      chan: (conn, yc) => (yc.trang_thai === 'duyet' && conn.prepare(`SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ? AND sc.status = 'done'`).get(yc.doi_tuong_id)
        ? 'Case đã chốt. Mở lại Case rồi huỷ quyết định.' : null),
      sau: (_p, yc) => { dongBoTrangThaiCase(caseCuaPa(yc.doi_tuong_id)!); moiHanTheCuaPa(yc.doi_tuong_id); },
    },
    chet: {
      sql: `NOT EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = y.doi_tuong_id AND iv.status = 'started' AND sc.status != 'done')`,
      lyDo: 'PA đã kết thúc hoặc Case đã đóng',
    },
    /* Kết quả gần nhất: lần ghi gửi cùng thẻ; "Kết thúc sớm…" không kèm lần ghi thì lấy lần mới nhất của PA. */
    nap: (conn, ds) => {
      const ids = ds.map((y) => y.id);
      return new Map((conn.prepare(
        `SELECT y.id, iv.kind, iv.description, iv.case_id, sc.topic, a.attempt_no, a.kind AS attempt_kind, a.class_id AS lop_bai, fu.outcome, fu.note, fu.observed_on
           FROM yeu_cau_duyet y JOIN case_interventions iv ON iv.id = y.doi_tuong_id JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
           LEFT JOIN case_followups fu ON fu.id = COALESCE(json_extract(y.du_lieu, '$.followupId'), (SELECT MAX(f.id) FROM case_followups f WHERE f.intervention_id = iv.id))
          WHERE y.id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id as number, r]));
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id);
      return {
        tieuDe: `Kết thúc PA${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        phu: phuPa(x?.kind, x),
        dong: [
          ...(x ? [[tenKhac(x) ?? tenLoaiPa(x.kind), chuTron(moTaPa(x))].filter(Boolean).join(': ')] : ['PA đã xoá']),
          `${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)}) · Lý do: “${yc.ly_do ?? ''}”`,
          ...(x?.outcome ? [`Kết quả gần nhất: ${outcomeLabelFor(x.outcome)}${x.note ? ` — ${chuTron(x.note)}` : ''}`] : []),
        ],
        neuDuyet: 'PA dừng từ ngày duyệt, Case còn mở',
        mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: x.case_id }) : x ? undefined : '',
        duLieu: x ? { caseId: x.case_id } : undefined,
        truong: { ht: x ? oPa(x) : ['PA đã xoá'], dn: ['Kết thúc PA'], canCu: canCuKq('Kết quả gần nhất', x), tuChoiThi: 'PA chạy tiếp.', quaHan: 'PA dừng, Case còn mở' },
      };
    },
  },
  /* ------------------------------------------------------------ Đợt 54 (N517 ②) · GV, GVCN xin Chốt Case lúc còn PA đang chạy */
  {
    loai: 'ket_thuc_case',
    khiDuyet: (p, yc) => apDungKetThucCase(p, yc),
    tuDuyetKhiHet: [PERMISSIONS.CASE_APPROVE, PERMISSIONS.CASE_CLOSE],
    khiRut: () => {},
    hoanTacRut: {},
    dao: {
      duyet: (yc) => dongKhepCase(yc.doi_tuong_id),
      tuChoi: () => [],
      chan: (conn, yc) => (yc.trang_thai === 'duyet' && conn.prepare(`SELECT 1 FROM sos_cases WHERE id = ? AND status != 'done'`).get(yc.doi_tuong_id)
        ? 'Case đã được mở lại, không cần huỷ quyết định.' : null),
      sau: (p, yc) => { moiHanTheCuaCase(yc.doi_tuong_id); if (yc.hoc_vien_id != null) chinhKyNangCho(p.userId, yc.hoc_vien_id); },
    },
    chet: { sql: `NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.id = y.doi_tuong_id AND sc.status != 'done')`, lyDo: 'Case đã đóng' },
    nap: (conn, ds) => {
      const m = napTheoDoiTuong(conn, ds,
        `SELECT sc.id, sc.topic, sc.category, sc.title, sc.origin_kind, sc.sos_level, sc.student_id, sc.cycle_id,
                (SELECT COUNT(*) FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status = 'started') AS so_chay, ${MO_TA_CASE_SQL},
                a.kind AS dot_loai, a.attempt_no AS dot_so, s.band AS diem_cu,
                (SELECT json_group_object(y.id, f.metrics) FROM yeu_cau_duyet y JOIN case_followups f ON f.id = json_extract(y.du_lieu, '$.followupId')
                  WHERE y.loai = 'ket_thuc_case' AND y.doi_tuong_loai = 'sos_case' AND y.doi_tuong_id = sc.id) AS diem_lan_ghi
           FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
           LEFT JOIN assessment_scores s ON s.attempt_id = a.id AND s.skill = COALESCE(sc.category, sc.topic) WHERE sc.id IN (?)`);
      napTenCase(m.values());
      return m;
    },
    moTa: (yc, ngu) => {
      const x = ngu.them.get(yc.id), d = JSON.parse(yc.du_lieu ?? '{}') as { outcome?: CaseOutcome; closedOn?: string; metrics?: DongDiem[] };
      const diem = chuDiemThe(x, d.metrics ?? parseMetrics(JSON.parse(x?.diem_lan_ghi ?? '{}')[yc.id]));
      return {
        tieuDe: `Chốt Case${x?.topic ? ` · ${caseTopicLabel(x.topic)}` : ''}`,
        dong: [
          x ? tenCaseThe(x) : 'Case đã xoá',
          `${nguoiXin(yc, ngu)} (${ngay(yc.tao_luc, ngu)}) · Kết quả: ${d.outcome ? CASE_OUTCOME_LABEL[d.outcome] : ''}`,
          ...(yc.ly_do ? [`Kết luận: “${chuTron(yc.ly_do)}”`] : []),
        ],
        neuDuyet: x?.so_chay ? `${x.so_chay} PA đang chạy sẽ dừng, Case hoàn thành` : 'Case hoàn thành',
        mo: yc.hoc_vien_id && x ? duongHoSoHocVien(yc.hoc_vien_id, { caseId: yc.doi_tuong_id }) : x ? undefined : '',
        duLieu: x ? { caseId: yc.doi_tuong_id } : undefined,
        truong: { ht: [x ? tenCaseThe(x) : 'Case đã xoá', ...(yc.trang_thai === 'cho' && x?.so_chay ? [`${x.so_chay} PA đang chạy`] : [])],
          dn: ['Chốt Case', ...(d.outcome ? [`Kết quả: ${CASE_OUTCOME_LABEL[d.outcome]}`] : []), ...(diem ? [`Đánh giá sau Case: ${diem}`] : [])], canCu: canCuMoTa(x?.mo_ta_case), tuChoiThi: 'Case và PA chạy tiếp.', quaHan: 'Case hoàn thành, PA dừng' },
      };
    },
  },
];

export function dinhNghiaCua(loai: string): DinhNghiaLoai | undefined {
  return DINH_NGHIA_LOAI.find((d) => d.loai === loai);
}
