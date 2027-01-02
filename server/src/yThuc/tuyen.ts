/**
 * TUYEN-0 (N72 ①–④, chủ SP duyệt 26/11 — đặc tả `docs/superpowers/specs/2026-11-26-tuyen-cong-viec-yt-phoi-hop/thiet-ke.md` mục 2 C1–C4, 4.5):
 * TUYẾN việc Ý thức & Phối hợp, máy chủ DỰNG từ bảng sẵn có (C4 — không bảng bước, không ghi đôi). Một tuyến:
 *   · `vi_pham`  khoá = id lần xử lý (`discipline_measures`) · `em{id}` = tuyến "đang chờ xử lý" của em (chưa có lần xử lý)
 *   · `phoi_hop` khoá = id lượt (`assessment_attempts`) — một em × một lượt SOS (cả Trao đổi với PH về kết quả Test lớp thường)
 *   · `tinh_hinh` khoá = `tinh_hinh_hoc_tap.id` (hai chiều) · `cap_bac` khoá = thẻ `sua_khai_bac` (`yeu_cau_duyet.id`)
 * Bước tương lai (○ `cho`) tính bằng luật đang dùng (người giữ mặc định, `buocTvvViec`, `hanPhanMeeting`) — KHÔNG thành việc / số / chuông (N72 ③).
 * Quyền (C3): khung bước cho ai có mặt trong tuyến (giữ / đã làm / theo dõi một việc) hoặc xem được Ý thức em; `noiDung` chỉ khi quyền đọc SẴN CÓ cho phép.
 * Theo dõi theo tuyến (C1): SUY RA khi đọc — người đã làm một bước (không phải bước cuối) theo dõi cả tuyến; "Bỏ theo dõi" ghi `tuyen_bo_theo_doi`,
 * làm thêm bước sau đó thì theo dõi lại. Không là quyền đọc, không tin "Cập nhật" mới, không chuông (N72 ①).
 * Dựng theo LÔ: mỗi loại tuyến MỘT câu (bước con đọc bằng câu con json) + vài câu chung (vai, theo dõi tay) — không N+1.
 */
import { KHOA_TU_DUYET } from '../migrate/prDot10Han.ts';
import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { db, docTruoc, docTruocSauCong } from '../db.ts';
import { BUOC_CL, tenBuocTuyen } from '../../../shared/domain/tenBuoc.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { daQuaHan, soHanGio } from '../../../shared/domain/hienThiNgay.ts';
import { gioHanLo } from '../worklist/hanGio.ts';
import {
  chuHeThong, COORDINATION_KINDS, COORDINATION_REMOVE_REASON_LABEL, COORDINATION_USER_REMOVE_REASONS, PERMISSIONS, addDaysIso, tuanLich, laViecTvvBaoPh, hanBaoPhHieuLuc, hanPhanMeeting, hanPhoiHop, laMeetingCx, ngay, ngayTheoGioVN, nhanLoaiXuLy, nhanLyDoBo, tenViec,
  buocNgan, coPhieu, cungLoaiPa, tenMonNgan, tenViecCase, viecChoSos, LENH_BI_THAY_SQL, LENH_TRUOC_QUAY_LAI_SQL,
  BAC_CO_MEETING, noteTheoTen, CAU_PH_SQL, KHONG_NANG_SQL, tenLanXuLy, cauBaoPh, LOAI_BP_SQL, veGiBaoPh, fmtBand, VAI_GDCN, KIND_CHON_BUOC, LY_DO_CHO_DUYET_BO, LY_DO_VE_TAM, laChonBuoc,
} from '../../../shared/domain/index.ts';
import { boVaiBpxl, can, chiQuaBpxl, chiXemLopDen, lopDenXem, laTvvCuaEm, laVaiThat, lopDayDu, napTruocPhamVi, phanCongDangHoatDong, teachesClass, type Principal } from '../permissions.ts';
import { badRequest, forbidden, notFound, nowIso } from '../util.ts';
import { nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { SU_KIEN_TAM_DUNG_SQL, khoangTuSuKien } from '../students/tamDung.ts';
import { VP_CHUA_XU_LY, docTrangThai, nguoiGiuYThuc, trangThaiYThuc } from './trangThai.ts';
import { LENH_TU_DUYET_SQL, khoaViecSinh, laChoXuLy, tenHop, type ViecSinh } from '../../../shared/domain/index.ts';
import type { BangYThucLop } from './board.ts';
import { quanYThucNho, studentCtx, xemYThucHv } from './access.ts';
import { CHI_NHANH_EM, LY_DO_HE_THONG, SUA_LA_GVCN_SQL, coTheGhi, nhanChoSua, nhanKetQuaBai } from './baoPhTvv.ts';
import { NHAN_KET_QUA, NHAN_MAY_THU_HOI } from './traLai.ts';
import { TEN_VAI_PHAN, laLeadBpxl, nguoiMeeting, tenGhiDeMap, vaiMeetingXemTruoc, vaiQuanLy, vaiQuanLyLam, xemGiaoViecChiDoc } from '../worklist/giaoViec.ts';
import { khongTvvCua, tvvConVai, vaiTvvConHieuLuc } from '../worklist/viecTvv.ts';
import { GV_CHINH_SQL, chinhTuGv } from '../classes/lienPhongBan.ts';
import { conVaiO as giuVaiO, coTvvO, headCua } from '../worklist/nguoiNhan.ts';
import { gvcnCuaLop, theoDoiMacDinh } from '../worklist/theoDoiMacDinh.ts';
import { CON_LAM, LENH_BAO_PH_SQL, LO_LENH_SQL } from '../worklist/hieuLuc.ts';
import { HT_TAY_SQL, HT_VIEC_SQL, ganHtTuyen, type DongHt, type HtBuoc } from '../worklist/htBuoc.ts';
import { DAU_ADMIN, DAU_GVCN } from '../worklist/tuyenLe.ts';
import { HAN_TAY_BG_SQL } from '../worklist/khungViec.ts';
import { caseCuaLuot, caseMoLo, caseTrongDong, chaChoKhung, chaCuaLuot, docChaCuaLuot, sosLuotSql, xemCaseHv, type ChaSos } from './sosCha.ts';
import { CHU_VE_TAM } from './sosVeTam.ts';
import { DOI_TUONG_BO, boThang, daChonBuoc, diemSosLuot, duocLamChon, type BuocXinBo } from './phoiHop.ts';
import { listCases } from '../cases/cases.ts';
import { khoiPhucDuocCase } from '../platform/khoiPhucRac.ts';
import { mocRac } from '../platform/thungRac.ts';
import { chiTietCaseMo, docChiTietCase, viecTiepNguoi } from '../cases/caseLop.ts';
import { viecBanGiao, type ViecBanGiao } from '../classes/banGiao.ts';

/* LPB-0 (N73 ④, 4.7): + `chuyen_lop` khoá = id lệnh chuyển lớp (một em) · `doi_gv` khoá = id việc Nhận thông tin · Đổi GV (một lần lưu × lớp — không em). */
/* N204 H1 (chủ SP 11/12): + `chuyen_lop_lo` khoá = lệnh neo của một LẦN chuyển (lô lớp nguồn × ngày ra lệnh) — tuyến của khung việc chính Chuyển lớp. */
export const KHONG_XEM_TUYEN = 'Bạn không xem được việc này.';
export const LOAI_TUYEN = ['vi_pham', 'phoi_hop', 'tinh_hinh', 'cap_bac', 'chuyen_lop', 'doi_gv', 'chuyen_lop_lo'] as const;
export type LoaiTuyen = (typeof LOAI_TUYEN)[number];
export type TrangThaiBuoc = 'xong' | 'dang' | 'cho' | 'bo' | 'tam_dung';
/** Việc lưu sẵn của bước (khối giao việc N58 / panel) — loại như `LoaiGiao`. */
/* L06 (T4): + Bàn giao — Chuyển lớp `ban_giao` id = lớp nguồn (khung `ban_giao:{lớp}`), `lenh` = lệnh của tuyến (panel mở đúng phiếu, cả đợt đã xong) · Đổi GV `ban_giao_gv`. */
/* N204 H3: + Bàn giao môn GVBM `ban_giao_mon` id = lớp nguồn, `mon` = môn (như dòng /my-work `ban_giao_mon:{lớp}:{môn}`). */
/* N278 ④ (4.1c): + `xu_ly_xong` id = lần xử lý — bước "Xử lý vi phạm" của một lần (việc chính đã gửi / đã xong) mở khung `XuLyDaXong` của lần đó. */
type ViecBuoc = { loai: 'bao_ph' | 'phoi_hop' | 'tinh_hinh' | 'meeting' | 'tra_lai' | 'xu_ly' | 'xu_ly_xong' | 'da_thuc_hien' | 'nhan_tin' | 'ban_giao' | 'ban_giao_gv' | 'ban_giao_mon'
  /* PR-79: việc con giao tay (`tasks.cha_loai`) — `themViecCon`. */ | 'mgmt'; id: number; lenh?: number; mon?: string;
  /** N212: bước gộp nhiều việc (Trao đổi với PH một bước mỗi người giữ, khung Chuyển lớp) — id mọi việc của bước (panel việc con nhấn đúng bước). */ cung?: number[];
  /** N152: người xem chỉ XEM việc này qua tuyến `loai:khoa` (không đọc được việc theo quyền việc) — panel chỉ đọc `GET /tuyen/:loai/:khoa/viec/:vloai/:vid`. */ xem?: string };
export type BuocTuyen = {
  khoa: string; ten: string; trangThai: TrangThaiBuoc; chiTiet: string | null;
  /** Người giữ (đang / chưa tới lượt) hoặc người đã làm; null = máy (tự chốt / tự xong). `laToi`: chính người xem (web: "Bạn"). */
  nguoi: string | null; laToi: boolean; /** N487 ⑥: HV chưa có TVV, người xem chỉ gán TVV. */ ganTvv?: true;
  /** Ngày đã làm (YYYY-MM-DD) · hạn của bước đang ở. */
  ngay: string | null; han: string | null; /** N326: giờ của hạn. */ gio?: string | null;
  /** Bước con (Meeting: Xếp lịch họp → Kết quả meeting; Trao đổi với PH của một việc Phối hợp) — khoá bước cha. `cungLuc`: các việc song song của một lượt. */
  cha: string | null; cungLuc: boolean;
  /** C3: `coNoiDung` = có nội dung VÀ người xem đọc được; `khongQuyen` = có nội dung nhưng ngoài quyền xem (web: "Không xem được nội dung"). */
  coNoiDung: boolean; khongQuyen: boolean; noiDung?: string;
  /** L14 (mockup c1): nhãn của `noiDung` theo loại bước (Kết quả · Ghi chú · Lý do · Trả lời · Vi phạm) — chỉ gửi cùng `noiDung`; không có = "Nội dung". */
  nhanNd?: NhanNd;
  viec: ViecBuoc | null;
  /** N434: không tính vào "Xong x/y" (bước Chọn bước SOS đã xong, bước bỏ chờ duyệt) · `may`: máy mở tuyến hộ (web ghi "Máy"). */ khongDem?: true; may?: true;
  /** S11 (mockup v35 c1, L14): trường riêng theo loại bước — web hiện ở phần ˅ (chỉ điều dòng chưa ghi). Cùng quyền đọc nội dung của bước; không có thì không gửi. */
  them?: TruongBuoc;
  /** Đợt 74 (N574): người xem bấm Hoàn thành / Mở lại ngay ở ô tròn của bước. Chỉ đường đọc MỘT tuyến. */ ht?: HtBuoc;
};
export type NhanNd = 'ket_qua' | 'ghi_chu' | 'ly_do' | 'tra_loi' | 'vi_pham';
/** "Máy báo SOS": Điểm (`diem`) · Thiếu (`thieu`, kỹ năng −x) · Xếp lịch họp / GĐCN ghi kết quả / TVV trao đổi với PH của lượt: Lịch họp (`lichHop`, `doi` = lần dời gần nhất). */
export type TruongBuoc = {
  diem?: { overall: number | null; kyVong: number | null; mt: number; target: number | null; tam: boolean };
  thieu?: { kn: string; x: number }[];
  /** N314: kỹ năng phải học bị huỷ, không điểm ("L" + mã `huy_vang`). */
  huy?: { kn: string; ma: number }[];
  lichHop?: { ngayGio: string; doi: { tu: string | null; luc: string } | null };
  /** N434: bước GVCN bỏ, đang chờ duyệt — thẻ Chờ duyệt · hạn duyệt · lý do · người gửi (web: Rút lại). */
  choBo?: { yc: number; han: string | null; lyDo: string; xin: number };
};
export type BuocDoi = { id: number; ten: string; trangThai: 'mo' | 'xong' | 'bo' | 'cho'; lyDo: string | null; /** hạn Head duyệt (thẻ "Đề nghị bỏ") */ han: string | null; /** người xem tích / bỏ tích được */ sua: boolean; /** bỏ thẳng, không qua Head */ thang: boolean };
export type Tuyen = {
  /** Đợt 42a: bước cho khung "Đổi bước" — chỉ `GET /tuyen/phoi_hop/:lượt`, người sửa được việc chính. */ doiBuoc?: BuocDoi[];
  loai: LoaiTuyen; khoa: string; tieuDe: string;
  /** null = tuyến của lớp (`doi_gv`) — xem `lop`. */ em: { id: number; ten: string; lop: string | null } | null;
  lop: { id: number; code: string } | null;
  /** N73 ④: người phụ trách CHÍNH của tuyến (Chuyển lớp: GVCN lớp cũ · Đổi GV: GVCN lớp; không có → Head) — chỉ đứng tên + theo dõi. */
  phuTrachChinh: string | null;
  /** Em đang Lưu trữ: chỉ xem, không bước nào sinh việc. */
  chiXem: boolean;
  buoc: BuocTuyen[];
  xong: number; tong: number; soDang: number;
  /** "Đang ở {bước} · {người}" — bước của người xem trước; nhiều bước cùng lúc không phải của người xem → "{n} bước cùng lúc". */
  /** ĐB-1 (mockup v31): `viec` = việc lưu sẵn của bước (tên bước mở panel việc ở hồ sơ) · `laToi` = bước của người xem ("Bạn"). */
  /** `khan` (chỉ ở `tomTat` — dòng hồ sơ): việc của bước đang bật Khẩn cấp (N84 / N102), web hiện nhãn "Khẩn" cạnh hạn. */
  dangO: { ten: string; nguoi: string | null; han: string | null; viec?: ViecBuoc | null; laToi?: boolean; khan?: boolean;
    /** XM KC-3 (P3-2): bước đang ở có nội dung ngoài quyền xem của người xem (cùng phép `khongQuyen` của bước Tuyến) — web không làm link. */ khongQuyen?: boolean;
    /** N487 ⑥: HV không có TVV, người xem (phía Head) chỉ gán TVV. */ ganTvv?: true } | null;
  ketThuc: boolean; ketThucLuc: string | null;
  /** TUYEN-1 (N74): tên MỘT Head của chi nhánh em (`headCua`) — chỉ tuyến "đang chờ xử lý": web xem trước bước ○ Head duyệt khi GVCN chọn cách khác mặc định. */
  head?: string | null;
  /** TUYEN-3 (mockup v27 T9): dòng "Lần trước…" đầu khối — tuyến Vi phạm, người xem được Ý thức em. */
  lanTruoc?: string;
  /** N91 (chủ SP 30/11): việc chính "SOS · {HV}" của tuyến Phối hợp SOS — chỉ đường đọc MỘT tuyến (panel việc con, `GET /tuyen`), không ở danh sách Đang theo dõi. */
  cha?: ChaSos | null;
  /** PR-20b (N242): việc chính (khung Vận hành) của tuyến một LẦN chuyển lớp — panel Bàn giao đã xong có "Quay lại việc chính". Chỉ đường đọc MỘT tuyến. */
  khung?: { id: number; ten: string } | null;
  /** Đợt 41b: kỹ năng GVCN bỏ lúc chọn (`cho` = chờ Head duyệt, kèm thẻ và hạn duyệt). Chỉ đường đọc MỘT tuyến, chỉ người xem được Case (BPXL không nhận trường này). */
  kyNangBo?: { caseId: number; chonId: number; ten: string; trangThai: 'cho' | 'bo'; lyDo: string; han: string | null; yc: number | null; xin: number | null; khoiPhuc: boolean }[];
  /** PR-47 (b): id người có bước trong tuyến — chỉ đường đọc MỘT tuyến (`dungTuyen`). */
  nguoiIds?: number[];
  /** Khung Chuyển lớp còn HV: việc Admin đã đóng mà mọi HV của nó có quyết định đã huỷ — Tuyến không vẽ (việc còn nguyên trong việc chính). */
  conBo?: number[];
};

/* ---------------------------------------------------------------- phần dùng chung */

type BuocNoi = Omit<BuocTuyen, 'laToi' | 'coNoiDung' | 'khongQuyen' | 'noiDung' | 'ganTvv'> & {
  /** HV chưa có TVV: việc đang do ai giữ theo luật. */ ganTvv?: 'head' | 'lead';
  /** Người có mặt ở bước (giữ / làm / nhận) — quyền khung + "Bạn". */ ids: number[];
  /** Người ĐÃ LÀM bước (theo dõi theo tuyến, C1). */ lam: number[];
  /** N287 (PTA 20/12): người được CHỌN TAY phụ trách việc của bước, cả khi bước đã xong — đọc được dù không có vai ở chi nhánh của tuyến (`giuBuoc`). */ pt: number[];
  nd: string | null;
  /** Đọc nội dung bằng quyền riêng của bước (ngoài quyền xem Ý thức em): người có mặt, người theo dõi tay việc đó, TVV của em… */ docRieng?: (p: Principal) => boolean;
  /** Người giữ theo VAI cả chi nhánh (mọi BPXL / CX / Head) — bước ○ của họ KHÔNG tính là có mặt (PTA rà #2231 P2-6). */ vai?: boolean;
  /** Rà 03/12 (N88): bước đã xong ghi NGƯỜI PHỤ TRÁCH — "Bạn" chỉ khi người xem là người đó (người bấm hộ chỉ ở Nhật ký). Có thì thay luật `ids`/`lam` của "Bạn". */ toi?: number[];
  /** RA-2711 (PTA rà #2290): THỜI ĐIỂM thật của bước khi nguồn có (giờ ghi) — "làm khi tuyến còn mở" so theo đây; nguồn chỉ có ngày thì không có. */ luc?: string | null;
};
type TuyenNoi = Omit<Tuyen, 'buoc' | 'xong' | 'tong' | 'soDang' | 'dangO' | 'ketThuc' | 'ketThucLuc' | 'head' | 'lop' | 'phuTrachChinh'> & { buoc: BuocNoi[]; luc: string | null; tvv: number | null; cn: number | null;
  /** Đợt 41b: dòng chọn của lượt SOS (`dungPhoiHop`): số bước chạy / tổng lúc mở tuyến, thẻ `bo_buoc_sos` đang chờ. */ chonSos?: { row: any; dem: [number, number] | null; the: [number, string | null, number] | null };
  /** N541: SOS về tạm, ngày rút việc. */ veTam?: string | null;
  /** Đợt 74: dữ liệu quyền Hoàn thành của mọi việc trong tuyến (`themViecCon` cho một người xem). */ ht?: DongHt[];
  /** Đợt 42a: các dòng việc của lượt SOS mà tuyến đang hiện (khung "Đổi bước", `buocDoi`). */ hangSos?: any[]; /** Số MT, mức SOS của lượt (dòng Đang theo dõi). */ luotSos?: { mt: number; sos: number | null }; /** Bậc vi phạm của tuyến; `neu` = bậc nếu xử lý, GVCN chưa quyết (dòng Đang theo dõi). */ bac?: { ten: string; neu?: true };
  lop?: Tuyen['lop']; /** N204: mã lớp đích (Chuyển lớp — gộp khung lô). */ dich?: string | null;
  /** N204 H1: dựng theo lô (`dungChuyenLop` `theoLo`) — lệnh neo của khung + hạn bàn giao môn của lệnh. */ neo?: number; hanGvbm?: string | null; /** LPB-0: phụ trách chính (có mặt cả tuyến). */ chinh?: { id: number; ten: string } | null; /** LPB-0: khoá lô chuyển lớp (lớp nguồn × ngày ra lệnh) — Đang theo dõi một dòng mỗi lô. */ lo?: string;
  /** TUYEN-3 (đặc tả 4.5, mockup v27 T9): "Lần trước: {bậc} · {ngày} · đã báo PH {ngày}" — lần xử lý trước của em (tuyến Vi phạm). */ lanTruoc?: string | null };

const ngay10 = (s: string | null | undefined): string | null => (s ? (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ngayTheoGioVN(s) ?? s.slice(0, 10)) : null);
/** `ngay` + `luc` từ một mốc giờ của nguồn (RA-2711). */
const moc = (s: string | null | undefined): { ngay: string | null; luc: string | null } => ({ ngay: ngay10(s), luc: s && s.length > 10 ? s : null });
const ds = (j: string | null | undefined): any[] => (j ? (JSON.parse(j) as any[]).filter((x) => x && x.id != null) : []);
const tenGop = (ten: readonly (string | null | undefined)[]): string | null => {
  const t = [...new Set(ten.filter((x): x is string => !!x))];
  return t.length ? `${t[0]}${t.length > 1 ? ` +${t.length - 1}` : ''}` : null;
};
/**
 * CV-M1 (N109 ⑦, PTA 02/12): bước trong khối Tuyến ghi VAI ở đầu = vai của người ĐANG giữ bước (`vaiTen` của đối tượng người giữ: GVCN / TVV / Lead TVV /
 * BPXL / GĐCN / CX / Head); người được giao tay → vai mặc định theo luật. Việc phối hợp tên do Quản trị đặt (`themVai`): thêm vai khi tên chưa bắt đầu bằng vai.
 * Tên đã có vai (Head duyệt, GV ghi…) giữ. Dòng danh sách Công việc giữ tên ngắn (`tenNganViec`). Phần sau " · " giữ.
 */
const coVai = tenBuocTuyen;
/** PR-20b "tuyến đếm theo bước" + PTA 16/12: "Xong x/y" đếm bước người dùng THẤY — bước con trong dải cùng lúc (Bàn giao chung, từng môn: `cha` + `cungLuc`, gập dưới bước cha) không tính (cùng luật "n bước" ở KhoiTuyen). */
const demBuoc = (ds: readonly Pick<BuocNoi, 'cha' | 'cungLuc' | 'trangThai' | 'khongDem'>[]) => { const h = ds.filter((b) => !(b.cha && b.cungLuc) && !b.khongDem); return { xong: h.filter((b) => b.trangThai === 'xong').length, tong: h.filter((b) => b.trangThai !== 'bo').length }; };   // PR-28 RC08: một hàm tên bước, chung với tiêu đề panel (shared/domain/tenBuoc.ts)
type VaoBuoc = Partial<BuocNoi> & Pick<BuocNoi, 'khoa' | 'ten' | 'trangThai'> & { vaiTen?: string; themVai?: boolean };
const buoc = ({ vaiTen, themVai, ...b }: VaoBuoc): BuocNoi =>
  ({ chiTiet: null, nguoi: null, ngay: null, han: null, cha: null, cungLuc: false, viec: null, ids: [], lam: [], pt: [], nd: null, ...b, ten: coVai(b.ten, vaiTen, themVai) });

/** Câu con: GVCN đang hiệu lực của lớp em đang học → `[id, tên]` (như `gvcnCuaEm`). `?2` = hôm nay. */
const GVCN_SQL = `(SELECT json_array(ta.user_id, gu.full_name) FROM enrollments e_ JOIN teacher_assignments ta ON ta.class_id = e_.class_id AND ta.is_core = 1 AND ta.status = 'active'
    AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2) JOIN users gu ON gu.id = ta.user_id WHERE e_.student_id = s.id AND e_.status = 'active' ORDER BY e_.id DESC, ta.id LIMIT 1)`;
const LOP_SQL = `(SELECT c_.code FROM enrollments e_ JOIN classes c_ ON c_.id = e_.class_id WHERE e_.student_id = s.id AND e_.status = 'active' ORDER BY e_.id DESC LIMIT 1)`;
/** Cột chung của em (bí danh `s`). */
/** Hàm (không hằng): `CHI_NHANH_EM` của baoPhTvv chưa khởi tạo khi tệp này nạp trong vòng baoPhTvv → tuyenChinh → tuyen (S3 D1). */
const emCot = () => `s.id AS sid, s.full_name AS em_ten, s.consultant_user_id AS tvv, tv.full_name AS tvv_ten, s.archived_at, ${CHI_NHANH_EM} AS cn, ${GVCN_SQL} AS gvcn, ${LOP_SQL} AS lop`;
/** N434: bước bị bỏ ghi luôn lý do (chữ gõ tay, hoặc nhãn của mã cũ). */
const daBoVi = (code: string | null, chu: string | null) => !code || code.startsWith('system') ? 'Đã bỏ' : `Đã bỏ · ${nhanLyDoBo(code, chu)}`;
/** Câu con json: việc Trao đổi với PH (bí danh `b`) + mọi lần ghi — điều kiện `dk` trên `b`. */
const BAO_PH_JSON = (dk: string) => `json((SELECT json_group_array(json_object('id', b.id, 'loai', ${LOAI_BP_SQL('b')}, 'tt', b.trang_thai, 'han', b.han, 'hanChon', b.han_chon, 'pt', b.phu_trach_id, 'ptTen', bu.full_name,
    'cho', CASE WHEN b.tra_lai_id IS NOT NULL THEN CASE WHEN ${SUA_LA_GVCN_SQL('b.tra_lai_id', 'b.student_id')} THEN 'gvcn' ELSE 'gv' END END, 'bo', b.bo_ly_do, 'boChu', b.bo_ly_do_chu, 'boLuc', b.bo_luc, 'taoLuc', b.tao_luc, 'measure', b.measure_id, 'baoLai', b.bao_lai_cua, 'them', b.vi_pham_them, 'cau', ${CAU_PH_SQL('b')}, 'phoiHop', b.phoi_hop_id, 'nl', b.nguoi_luat,
    'dung', CASE WHEN b.trang_thai = 'mo' AND b.han_chon IS NULL THEN ${SU_KIEN_TAM_DUNG_SQL('b.student_id')} END,
    'lan', json((SELECT json_group_array(json_object('id', l.id, 'kq', l.ket_qua, 'ngay', l.ngay, 'ghiChu', l.ghi_chu, 'boi', l.ghi_boi, 'boiTen', lu.full_name, 'luc', l.ghi_luc))
      FROM viec_bao_ph_lan l LEFT JOIN users lu ON lu.id = l.ghi_boi WHERE l.viec_id = b.id))))
  FROM viec_bao_ph b LEFT JOIN users bu ON bu.id = b.phu_trach_id WHERE ${dk}))`;

/** Người giữ vai ở chi nhánh — MỘT câu mỗi request. Head: vai `manager` ở chi nhánh / toàn hệ thống; không có → Quản trị (như `ql`). */
type NguoiVai = { key: string; u: number; b: number | null; ten: string };
const docVai = () => db().prepare(`SELECT r.key, ur.user_id AS u, ur.branch_id AS b, u.full_name AS ten FROM user_roles ur JOIN roles r ON r.id = ur.role_id
    JOIN users u ON u.id = ur.user_id WHERE r.key IN ('manager', 'system_admin', 'cx', 'scheduler', 'lead_consultant') AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL
    ORDER BY ur.created_at, ur.id`).all() as NguoiVai[];
/** S3 D1: trong MỘT lần `dungLo` — tập vai + Head theo chi nhánh đọc một lần, cả ở request ghi / ngoài request (hook việc chính, hàm đêm) nơi `nho` không nhớ. */
let lo: { vai?: NguoiVai[]; head: Map<number | null, number | null>; tvv: Map<string, boolean> } | null = null;
export const nguoiVai = (): NguoiVai[] => (lo ? (lo.vai ??= nho('tuyen:vai', docVai)) : nho('tuyen:vai', docVai));
const vaiO = (key: string, cn: number | null): NguoiVai[] =>
  [...new Map(nguoiVai().filter((x) => x.key === key && (x.b === null || x.b === cn)).map((x) => [x.u, x])).values()];
/* VAI-0 (N74): Head lùi MỘT người (`headCua`) — cùng nguồn với Công việc / panel. */
const headId = (cn: number | null): number | null => {
  if (!lo) return headCua(cn);
  if (!lo.head.has(cn)) lo.head.set(cn, headCua(cn));
  return lo.head.get(cn)!;
};
/** `tvvConVai` nhớ trong một lần dựng: cả lô chung TVV thì hỏi một lần, không theo số HV. */
const tvvCon = (u: number, cn: number | null): boolean => {
  const k = `${u}:${cn}`;
  if (!lo) return tvvConVai(u, cn);
  if (!lo.tvv.has(k)) lo.tvv.set(k, tvvConVai(u, cn));
  return lo.tvv.get(k)!;
};
const head = (cn: number | null): NguoiVai[] => { const h = headId(cn); const x = h ? nguoiVai().find((y) => y.u === h) : undefined; return x ? [x] : []; };
const theoVai = (ng: NguoiVai[], nhan: string) => ({ ids: ng.map((x) => x.u), nguoi: tenGop(ng.map((x) => x.ten)) ?? nhan, vai: true, vaiTen: nhan === 'Head chi nhánh' ? 'Head' : nhan });
/**
 * PR-05 (B1-14): bước "Head duyệt" đang chờ = MỌI Head / GĐCN của chi nhánh (cùng tập "Chờ bạn duyệt" — `cnLamHead`), không một Head lùi (`headCua`): Head nào xem
 * cũng thấy "Bạn"; nhiều Head → ghi vai "Head chi nhánh", không tên một người. Chi nhánh không có Head → người lùi như cũ.
 */
const headDuyet = (cn: number | null) => {
  const ng = vaiO('manager', cn);
  if (!ng.length) return theoVai(head(cn), 'Head chi nhánh');
  return { ...theoVai(ng, 'Head chi nhánh'), ...(ng.length > 1 ? { nguoi: 'Head chi nhánh' } : {}) };
};
/** Em vào Lưu trữ (`students/dongLuuTru.ts`): mã / lý do đóng hệ thống. */
const LUU_TRU = 'system_luu_tru';
/** N170: bước còn mở có "Đề nghị bỏ" chờ Head (còn hạn — như `deNghiBoCua`) → chữ cột giữa; cột con của câu đọc tuyến sẵn có (chỉ mục `idx_ycd_loai_doi_tuong_cho`), 0 câu thêm. */
const DN_BO = 'Chờ Head duyệt bỏ';
const THI_GAN = 'system_thi_gan';   // = LY_DO_THI_GAN (N165): Meeting sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" là bước ✕, GVCN Khôi phục (rà #2779 P3-4)
const LY_DO_LUU_TRU = 'Học viên vào Lưu trữ';
const DONG_LUU_TRU = 'Đóng — HV vào Lưu trữ';

/** Người giữ Trao đổi với PH theo luật (N2, N72 ⑤): người được giao → TVV của em → Head chi nhánh. */
function giuBaoPh(t: TuyenNoi, pt: number | null, ptTen: string | null, tvvTen: string | null, nl: number | null = null, xemTruoc = false) {
  if (pt) return { ids: [pt], nguoi: ptTen, vai: false };
  /* RA-2711: TVV hết vai ở chi nhánh em = chưa có TVV — cùng luật `nguoiGiuBaoPh` / Công việc (trước: Tuyến ghi TVV cũ, Phụ trách ghi Lead TVV / Head). */
  if (t.tvv && tvvCon(t.tvv, t.cn)) return { ids: [t.tvv], nguoi: tvvTen, vai: false, vaiTen: 'TVV' };
  /* VAI-0 (N76b): Lead TVV chốt lúc sinh (`nguoi_luat` đã lưu), còn vai ở CN em. RA-2711 (rà #2290): bước ○ (việc CHƯA sinh) — chưa biết Lead TVV nào
     (`chotLeadBaoPh` chọn người ít việc lúc sinh) → ghi VAI "Lead TVV" (mọi Lead TVV gán CN em), không đoán tên. */
  if (giuVaiO(nl, 'lead_consultant', t.cn)) return { ids: [nl!], nguoi: nguoiVai().find((y) => y.u === nl)?.ten ?? null, vai: false, vaiTen: 'Lead TVV' };
  const leads = xemTruoc && t.cn != null ? nguoiVai().filter((y) => y.key === 'lead_consultant' && y.b === t.cn) : [];
  if (leads.length) return { ids: [...new Set(leads.map((y) => y.u))], nguoi: 'Lead TVV', vai: true, vaiTen: 'Lead TVV' };
  return theoVai(head(t.cn), 'Head chi nhánh');
}

/**
 * Đợt 46 (N487 ⑥): HV không có TVV, việc Trao đổi với PH còn mở nằm ở Head theo luật chỉ để gán TVV → bước vẫn của TVV, người "Chưa có TVV" / "TVV đã nghỉ", không "Bạn".
 * `ids` giữ Head: quyền đọc, mở việc, Đang theo dõi không đổi. N539 ⑱: Lead TVV giữ thì bước như cũ, thêm cờ gán.
 */
const cuaTvv = (t: TuyenNoi, g: ReturnType<typeof giuBaoPh>) => (g.vaiTen === 'Head' ? { ...g, vaiTen: 'TVV', nguoi: khongTvvCua(t.tvv) === 'da_nghi' ? 'TVV đã nghỉ' : 'Chưa có TVV', toi: [], ganTvv: 'head' as const } : g.vaiTen === 'Lead TVV' ? { ...g, ganTvv: 'lead' as const } : g);

/**
 * Rà 03/12 (chủ SP, N88): bước ĐÃ XONG ghi người phụ trách (như ô Phụ trách của panel) — người bấm hộ (Admin, Head…) chỉ ở Nhật ký. Người giữ theo VAI nhiều người
 * (cả chi nhánh) không có một tên → giữ người làm. `toiXong`: "Bạn" khi người xem là người phụ trách đó (giữ theo vai nhiều người → người làm).
 */
const motNguoi = (g: { ids: number[]; vai?: boolean }) => !(g.vai && g.ids.length > 1) && g.ids.length > 0;
const phuTrachXong = (g: { ids: number[]; nguoi: string | null; vai?: boolean }, lam: string | null | undefined): string | null => (motNguoi(g) ? g.nguoi ?? lam ?? null : lam ?? null);
const toiXong = (g: { ids: number[]; vai?: boolean }, lam: number | null | undefined): number[] => (motNguoi(g) ? g.ids : lam ? [lam] : []);

/** Các bước của MỘT việc Trao đổi với PH: mỗi lần "Chưa liên hệ được" một dòng (vòng lặp, không ghi đè) + dòng trạng thái hiện tại. */
function buocBaoPh(t: TuyenNoi, b: any, homNay: string, o: { khoa: string; ten: string; cha?: string | null; tvvTen: string | null; /** N237 ④: Đề nghị bỏ chờ Head (nguồn SOS) */ dn?: boolean }): BuocNoi[] {
  const lan = ((b.lan ?? []) as any[]).filter((l) => l?.id != null).sort((x, y) => x.id - y.id);
  const viec: ViecBuoc = { loai: 'bao_ph', id: b.id };
  const giu = giuBaoPh(t, b.pt ?? null, b.ptTen ?? null, o.tvvTen, b.nl ?? null);
  const ra: BuocNoi[] = [];
  const dau = lan.filter((l) => l.kq !== 'da_bao');
  dau.forEach((l, i) => ra.push(buoc({ khoa: `${o.khoa}:l${l.id}`, ten: o.ten, trangThai: 'xong', chiTiet: `Chưa liên hệ được · lần ${i + 1}`, nguoi: l.boiTen ?? null,
    ngay: l.ngay, luc: l.luc ?? null, cha: o.cha ?? null, viec, ids: l.boi ? [l.boi] : [], lam: l.boi ? [l.boi] : [], nd: l.ghiChu ?? null, nhanNd: 'ghi_chu' })));   // PTA rà #2290 P1: người ghi thay "Chưa liên hệ được" đã làm bước
  const xong = lan.filter((l) => l.kq === 'da_bao').at(-1);
  if (b.tt === 'xong' && xong) {
    ra.push(buoc({ khoa: o.khoa, ten: o.ten, trangThai: 'xong', chiTiet: 'Đã báo PH', nguoi: phuTrachXong(giu, xong.boiTen), ngay: xong.ngay, luc: xong.luc ?? null, cha: o.cha ?? null, viec,
      ids: xong.boi ? [xong.boi] : [], lam: xong.boi ? [xong.boi] : [], toi: toiXong(giu, xong.boi), nd: xong.ghiChu ?? null, nhanNd: 'ket_qua' }));
  } else if (b.tt === 'bo') {
    ra.push(buoc({ khoa: o.khoa, ten: o.ten, trangThai: 'bo', chiTiet: b.bo === LUU_TRU ? DONG_LUU_TRU : (LY_DO_HE_THONG as Record<string, string>)[b.bo] ?? daBoVi(b.bo, b.boChu),
      ...moc(b.boLuc), cha: o.cha ?? null, viec, ids: giu.ids, vai: giu.vai }));
  } else {
    /* `dung` qua json lồng là mảng (kiểu json giữ qua câu con) — `khoangTuSuKien` nhận chuỗi. */
    const han = hanBaoPhHieuLuc(b.han, b.loai, khoangTuSuKien(b.dung == null ? null : typeof b.dung === 'string' ? b.dung : JSON.stringify(b.dung)), b.hanChon ?? null, b.taoLuc);
    const dung = b.cho || o.dn;   // N179 ①: tạm dừng — không hiện hạn tạm
    ra.push(buoc({ khoa: o.khoa, ten: o.ten, trangThai: dung ? 'tam_dung' : 'dang', chiTiet: b.cho ? nhanChoSua(b.cho === 'gvcn') : o.dn ? DN_BO : dau.length ? `Chưa liên hệ được · lần ${dau.length + 1}` : null,
      ...cuaTvv(t, giu), han: dung ? null : han, cha: o.cha ?? null, viec, nd: cauBaoPh(typeof b.cau === 'string' ? JSON.parse(b.cau) : b.cau, homNay, giu.vaiTen === 'Lead TVV' ? giu.vaiTen : 'TVV') }));   // N524 ②
  }
  /* Quyền đọc sẵn có của việc Trao đổi với PH (`xemViecBaoPh`): TVV của em, người có mặt, người theo dõi việc (`theoDoiTay`). */
  for (const x of ra) { x.pt = b.pt ? [b.pt] : []; x.docRieng = (p) => giuBuoc(p, t, x) || laTvvCuaEm(p, { consultant_user_id: t.tvv, student_id: t.em!.id, em_branch: t.cn }) || theoDoiCon(p, t.cn, `bao_ph:${b.id}`); }
  return ra;
}
/** Trao đổi với PH chưa có việc (chưa tới lượt) — người giữ theo luật, chữ "sau khi …". */
const baoPhCho = (t: TuyenNoi, o: { khoa: string; ten: string; sau: string; cha?: string | null; tvvTen: string | null }): BuocNoi =>
  buoc({ khoa: o.khoa, ten: o.ten, trangThai: 'cho', chiTiet: o.sau, cha: o.cha ?? null, ...cuaTvv(t, giuBaoPh(t, null, null, o.tvvTen, null, true)) });

/* ---------------------------------------------------------------- tuyến Vi phạm (một lần xử lý) */

function dungViPham(ids: number[], homNay: string): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT m.id, m.kind, m.custom_name, m.status, m.note, m.performed_on, m.created_at, m.created_by, m.quyet_luc, m.updated_at, m.confirmed_by,
            cu.full_name AS tao_ten, ${emCot()},
            json((SELECT json_group_array(json_object('id', v.id, 'ten', COALESCE(NULLIF(v.ten, ''), v.description), 'ngay', v.occurred_on, 'boi', v.reported_by, 'boiTen', ru.full_name))
              FROM measure_violations mv JOIN violations v ON v.id = mv.violation_id LEFT JOIN users ru ON ru.id = v.reported_by WHERE mv.measure_id = m.id)) AS vp,
            json((SELECT json_group_array(json_object('id', y.id, 'loai', y.loai, 'tt', y.trang_thai, 'xin', y.nguoi_xin, 'xinTen', xu.full_name, 'duyet', y.nguoi_duyet, 'duyetTen', du.full_name,
                'han', y.han_duyet, 'tao', y.tao_luc, 'xuLy', y.xu_ly_luc, 'lyDo', y.ly_do, 'tuChoi', y.ly_do_tu_choi, 'dong', y.ly_do_dong))
              FROM yeu_cau_duyet y LEFT JOIN users xu ON xu.id = y.nguoi_xin LEFT JOIN users du ON du.id = y.nguoi_duyet
              WHERE y.doi_tuong_loai = 'discipline_measure' AND y.doi_tuong_id = m.id AND y.loai IN ('y_thuc', 'thu_hoi_y_thuc'))) AS the,
            ${BAO_PH_JSON('b.measure_id = m.id OR b.bao_lai_cua = m.id')} AS bp,
            ${MP_JSON('mp.xu_ly_id = m.id')} AS mp, ${KHONG_NANG_SQL('m')} AS khong_nang,
            json((SELECT json_group_array(json_object('id', t.id, 'tt', t.trang_thai, 'lyDo', t.ly_do, 'tra', t.nguoi_tra, 'traTen', tu.full_name, 'luc', t.tra_luc, 'han', COALESCE(t.han_chon, t.han),
                'pt', t.phu_trach_id, 'nhan', COALESCE(t.phu_trach_id, t.nguoi_nhan), 'nhanTen', nu.full_name, 'kq', t.ket_qua, 'traLoi', t.tra_loi, 'xongBoi', t.xong_boi, 'xongTen', xb.full_name, 'xongLuc', t.xong_luc,
                'vp', t.violation_id, 'gvcn', ${SUA_LA_GVCN_SQL('t.id', 't.student_id')}, 'cuaLan', CASE WHEN t.trang_thai = 'mo' AND t.violation_id IS NOT NULL THEN ${XL_CUA_VI_PHAM('t.violation_id', 't.tra_luc')} = m.id END))
              FROM vi_pham_tra_lai t LEFT JOIN users tu ON tu.id = t.nguoi_tra LEFT JOIN users nu ON nu.id = COALESCE(t.phu_trach_id, t.nguoi_nhan) LEFT JOIN users xb ON xb.id = t.xong_boi
              WHERE t.measure_id = m.id OR t.rut_khoi_id = m.id
                OR (t.violation_id IN (SELECT mv2.violation_id FROM measure_violations mv2 WHERE mv2.measure_id = m.id) AND t.tra_luc >= m.created_at))) AS tl,
            /* TUYEN-3: lần xử lý TRƯỚC (đã duyệt / đã thực hiện) của HV + ngày báo PH đầu — dòng "Lần trước" đầu khối (đặc tả 4.5). */
            (SELECT json_object('kind', p.kind, 'ten', p.custom_name, 'kn', ${KHONG_NANG_SQL('p')}, 'ngay', COALESCE(p.performed_on, substr(p.created_at, 1, 10)),
                'bao', (SELECT MIN(l.ngay) FROM viec_bao_ph b2 JOIN viec_bao_ph_lan l ON l.viec_id = b2.id WHERE b2.measure_id = p.id AND l.ket_qua = 'da_bao'))
              FROM discipline_measures p WHERE p.student_id = m.student_id AND p.id != m.id AND p.created_at < m.created_at AND p.status IN ('da_duyet', 'done')
              ORDER BY p.created_at DESC LIMIT 1) AS truoc
       FROM discipline_measures m JOIN students s ON s.id = m.student_id LEFT JOIN users tv ON tv.id = s.consultant_user_id
       LEFT JOIN users cu ON cu.id = m.created_by
      WHERE m.id IN (SELECT value FROM json_each(?1)) AND m.status NOT IN ('nhap', 'rut')`,
  ).all(JSON.stringify(ids), homNay) as any[];
  return rows.map((m) => {
    const nhan = tenLanXuLy(m.kind, m.custom_name, m.khong_nang);
    const t: TuyenNoi = { loai: 'vi_pham', khoa: String(m.id), tieuDe: `Vi phạm · ${nhan}`, em: { id: m.sid, ten: m.em_ten, lop: m.lop ?? null },
      chiXem: !!m.archived_at, buoc: [], luc: m.created_at, tvv: m.tvv ?? null, cn: m.cn ?? null, bac: { ten: nhan } };
    if (m.truoc) {
      const p = JSON.parse(m.truoc);
      t.lanTruoc = `Lần trước: ${tenLanXuLy(p.kind, p.ten, p.kn)} · ${ngayNgan(p.ngay)}${p.bao ? ` · đã báo PH ${ngayNgan(p.bao)}` : ''}`;
    }
    const vp = ds(m.vp).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id);
    const nguoiGhi = [...new Set(vp.map((v) => v.boi as number))];
    t.buoc.push(buoc({ khoa: 'ghi', ten: `GV ghi ${vp.length} vi phạm`, trangThai: 'xong', nguoi: tenGop(vp.map((v) => v.boiTen)), ngay: vp.at(-1)?.ngay ?? null, ids: nguoiGhi,
      nd: vp.map((v) => `- ${ngay(v.ngay)} · **${v.ten}**${v.boiTen ? ` · ${v.boiTen}` : ''}`).join('\n') || null, nhanNd: 'vi_pham' }));   // N156: danh sách, tên vi phạm đậm
    const the = ds(m.the).sort((a, b) => a.id - b.id);
    const de = the.filter((y) => y.loai === 'y_thuc').at(-1);
    const tao = { ids: [m.created_by], lam: [m.created_by], nguoi: m.tao_ten ?? null };
    /* Em vào Lưu trữ khi lần xử lý chờ Head: thẻ tự đóng + lần xử lý về `thu_hoi` (`dongLuuTru`) — không phải thu hồi của người. */
    const luuTru = de?.tt === 'tu_dong' && de.dong === LY_DO_LUU_TRU;
    const xlCon = m.status !== 'thu_hoi' && m.status !== 'tu_choi' && m.status !== 'huy';
    const xlXong: ViecBuoc = { loai: 'xu_ly_xong', id: m.id };
    if (de) {
      /* Khác mặc định (N1): GVCN gửi → Head duyệt (5 ngày, quá hạn tự chốt) = đã xử lý → TVV (N278 ②: bỏ bước Đã thực hiện + Cùng lúc). */
      t.buoc.push(buoc({ khoa: 'xu_ly', ten: 'Xử lý vi phạm', trangThai: 'xong', chiTiet: `đề xuất ${nhan}`, ...tao, ...moc(de.tao), nd: noteTheoTen(m.note, nhanLoaiXuLy(m.kind, m.custom_name)), nhanNd: 'ghi_chu', viec: xlXong }));
      if (de.tt === 'cho') t.buoc.push(buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'dang', ...headDuyet(t.cn), han: de.han ?? null }));
      else if (de.tt === 'tu_choi') t.buoc.push(buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'bo', chiTiet: 'Từ chối', nguoi: de.duyetTen ?? null, ...moc(de.xuLy),
        ids: de.duyet ? [de.duyet] : [], lam: de.duyet ? [de.duyet] : [], nd: de.tuChoi ?? null, nhanNd: 'ly_do' }));
      else if (luuTru) t.buoc.push(buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'bo', chiTiet: DONG_LUU_TRU, ...moc(de.xuLy) }));
      else t.buoc.push(buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'xong', chiTiet: de.tt === 'tu_dong' ? 'Tự chốt theo GVCN' : 'Đã duyệt', nguoi: de.duyetTen ?? null,
        ...moc(de.xuLy), ids: de.duyet ? [de.duyet] : [], lam: de.duyet ? [de.duyet] : [] }));
    } else {
      t.buoc.push(buoc({ khoa: 'xu_ly', ten: 'Xử lý vi phạm', trangThai: 'xong', chiTiet: nhan, ...tao, ngay: m.performed_on ?? ngay10(m.created_at), nd: noteTheoTen(m.note, nhanLoaiXuLy(m.kind, m.custom_name)), nhanNd: 'ghi_chu', viec: xlXong }));
    }
    /* Trả lại (N61): một dòng mỗi lần trả, theo thời gian. Tuyến quá hạn (spec 02/12 4.2): là VIỆC CON của Trao đổi với PH — đặt sau bước Trao đổi với PH
       (`cha` = 'bao_ph') khi lần đã có việc đó; chưa có (trả lại trước khi sinh việc) thì đứng riêng như cũ. */
    const tlBuoc: BuocNoi[] = [];
    for (const r of ds(m.tl).sort((a, b) => String(a.luc).localeCompare(String(b.luc)))) {
      const ten = r.vp ? 'Vi phạm bị trả lại' : 'Lần xử lý bị trả lại', vaiTen = r.vp && r.gvcn ? 'GVCN' : undefined;   // K3-L18: cùng vai với dòng "Chờ GVCN sửa" của TVV
      const ids2 = [r.tra, r.nhan, r.xongBoi].filter(Boolean) as number[];
      const nd = [`**${r.traTen ?? 'TVV'} trả lại:** ${r.lyDo}`, r.traLoi ? `**Trả lời:** ${r.traLoi}` : null].filter(Boolean).join('\n');   // N156: nhãn đậm
      const viec: ViecBuoc = { loai: 'tra_lai', id: r.id };
      /* PTA rà #2231 P2-4: lần xử lý đã thu hồi / bị từ chối → yêu cầu còn mở không phải bước đang ở (đóng theo đường sẵn có).
         Đợt 60a: trừ trả lại MỘT vi phạm mà Tuyến của nó là lần này: việc của GV ghi còn mở thật, lần xử lý đóng không đóng nó. */
      const heThongRut = r.tt === 'rut' && !r.xongBoi;
      const may = r.tt === 'xong' && !r.xongBoi && (r.kq === 'tu_rut' || r.kq === 'thu_hoi');   // máy rút / máy thu hồi vì GV không phản hồi
      tlBuoc.push(r.tt === 'mo' && (xlCon || r.cuaLan)
        ? buoc({ khoa: `tl${r.id}`, ten, vaiTen, trangThai: 'dang', chiTiet: `${r.traTen ?? 'TVV'} trả`, nguoi: r.nhanTen ?? null, han: r.han ?? null,
            ids: r.nhan ? [r.nhan] : [], nd, viec })   // #2607 lệch 1: người GIỮ bước = người nhận (GV ghi); người trả chỉ đọc (`docRieng`) — không "Bạn"
        : buoc({ khoa: `tl${r.id}`, ten, vaiTen, trangThai: r.tt === 'xong' && !may ? 'xong' : 'bo',
          chiTiet: may ? (r.kq === 'tu_rut' ? NHAN_KET_QUA.tu_rut : NHAN_MAY_THU_HOI) : r.tt === 'xong' ? (r.kq === 'giu_nguyen' ? 'Giữ nguyên' : r.kq === 'khong_sua' ? NHAN_KET_QUA.khong_sua : r.kq === 'da_xoa' ? 'Đã xoá vi phạm' : r.kq === 'thu_hoi' ? 'Đã thu hồi' : r.kq === 'tvv_da_bao' ? NHAN_KET_QUA.tvv_da_bao : 'Đã gửi lại')
            : r.tt === 'mo' ? 'Lần xử lý đã đóng' : heThongRut ? 'Hệ thống rút (Lưu trữ)' : 'Đã rút',
          nguoi: r.tt === 'xong' ? r.xongTen ?? null : heThongRut ? null : r.traTen ?? null, ...moc(r.xongLuc ?? r.luc), ids: ids2, lam: r.xongBoi ? [r.xongBoi] : [], nd, viec }));
      const bTl = tlBuoc.at(-1)!;
      bTl.pt = r.pt ? [r.pt] : [];
      bTl.docRieng = (p) => giuBuoc(p, t, { pt: bTl.pt, ids: ids2 }) || theoDoiCon(p, t.cn, `tra_lai:${r.id}`);
    }
    const bp = ds(m.bp);
    const tvvTen = m.tvv_ten ?? null;
    const viecPh = bp.find((b) => b.measure === m.id);
    const truoc = t.buoc.at(-1)!.ten;
    if (viecPh) t.buoc.push(...buocBaoPh(t, viecPh, homNay, { khoa: 'bao_ph', ten: 'Trao đổi với PH', tvvTen }), ...tlBuoc.map((b) => ({ ...b, cha: 'bao_ph' })));
    else {
      t.buoc.push(...tlBuoc);
      /* TUYEN-1: khác mặc định — Trao đổi với PH chạy cùng lúc với Đã thực hiện, cùng chờ Head duyệt. */
      if (['cho_duyet', 'da_duyet'].includes(m.status)) t.buoc.push(baoPhCho(t, { khoa: 'bao_ph', ten: 'Trao đổi với PH', sau: de && m.status === 'cho_duyet' ? 'sau khi Head duyệt' : `sau khi ${truoc}`, tvvTen }));
    }
    /* N282: lần có Meeting — Xếp lịch họp → Kết quả meeting sau Trao đổi với PH (sinh cùng lúc khi chốt / Head duyệt). Đóng theo lần xử lý → ✕ kèm lý do. */
    const boMt = m.status === 'thu_hoi' ? 'Đã thu hồi' : m.status === 'huy' ? 'Đã huỷ' : 'Đã bỏ';
    for (const ph of ['xep_lich', 'ket_qua'] as const) {
      const r = ds(m.mp).find((y) => y.phan === ph);
      if (r) t.buoc.push(buocMeeting(t, r, `meeting:${ph}`, { tvvTen, homNay, cungLuc: false, dn: false, boChu: boMt }));
      else if (m.status === 'cho_duyet' && BAC_CO_MEETING.includes(m.kind) && !m.khong_nang) t.buoc.push(buocMeeting(t, { phan: ph }, `meeting:${ph}`, { tvvTen, homNay, cungLuc: false, dn: false, boChu: 'sau khi Head duyệt' }));
    }
    /* N125 ②: lần máy huỷ vì hết vi phạm — tuyến kết thúc ✕ (Trao đổi với PH đóng băng, chỉ xem). */
    if (m.status === 'huy') t.buoc.push(buoc({ khoa: 'da_huy', ten: 'Đã huỷ', trangThai: 'bo', chiTiet: LY_DO_HE_THONG.system_huy, ...moc(m.updated_at) }));
    /* Thu hồi (N5): thẻ chờ Head → bước đang ở; đã áp → tuyến kết thúc ✕; Trao đổi với PH đã xong → "Báo lại PH". */
    const th = the.filter((y) => y.loai === 'thu_hoi_y_thuc').at(-1);
    if (th?.tt === 'cho') {
      t.buoc.push(buoc({ khoa: 'thu_hoi', ten: 'Thu hồi · Head duyệt', trangThai: 'dang', chiTiet: `${th.xinTen ?? 'GVCN'} xin thu hồi`, ...headDuyet(t.cn),
        han: th.han ?? null, lam: th.xin ? [th.xin] : [], nd: th.lyDo ?? null, nhanNd: 'ly_do' }));
      t.buoc.at(-1)!.ids.push(...(th.xin ? [th.xin] : []));
    } else if (th?.tt === 'tu_choi') {
      t.buoc.push(buoc({ khoa: 'thu_hoi', ten: 'Thu hồi · Head duyệt', trangThai: 'bo', chiTiet: 'Từ chối thu hồi', nguoi: th.duyetTen ?? null, ...moc(th.xuLy),
        ids: [th.xin, th.duyet].filter(Boolean), nd: th.tuChoi ?? null, nhanNd: 'ly_do' }));
    }
    if (m.status === 'thu_hoi') {
      if (luuTru && !th) t.buoc.push(buoc({ khoa: 'da_thu_hoi', ten: 'Đã đóng', trangThai: 'bo', chiTiet: DONG_LUU_TRU, ...moc(de.xuLy ?? m.updated_at) }));
      else t.buoc.push(buoc({ khoa: 'da_thu_hoi', ten: 'Đã thu hồi', trangThai: 'bo', nguoi: th?.duyetTen ?? th?.xinTen ?? null, ...moc(th?.xuLy ?? m.updated_at),
        ids: [th?.xin, th?.duyet].filter(Boolean) as number[], lam: [th?.xin, th?.duyet].filter(Boolean) as number[], nd: th?.lyDo ?? null, nhanNd: 'ly_do' }));
      /* Đợt 6: dòng "Đã thu hồi" đã nói lý do — bước bị bỏ vì thu hồi (Trao đổi với PH, họp) chỉ còn ✕, không lặp chữ. */
      if (!(luuTru && !th)) for (const b of t.buoc) if (b.trangThai === 'bo' && b.khoa !== 'da_thu_hoi' && (b.chiTiet === LY_DO_HE_THONG.system_thu_hoi || b.chiTiet === boMt)) b.chiTiet = null;
      const lai = bp.find((b) => b.baoLai === m.id && b.them == null);
      if (lai) t.buoc.push(...buocBaoPh(t, lai, homNay, { khoa: 'bao_lai', ten: 'Báo lại PH', tvvTen }));
    }
    /* N159: mỗi việc Báo PH bổ sung (GVCN thêm vi phạm sau khi đã báo PH) một bước sau Trao đổi với PH — chữ tóm tắt = số vi phạm thêm (L14). */
    for (const bs of bp.filter((b) => b.baoLai === m.id && b.them != null)) {
      const so = (() => { try { return (JSON.parse(bs.them) as unknown[]).length; } catch { return 0; } })();
      const ds = buocBaoPh(t, bs, homNay, { khoa: `bao_ph_bs:${bs.id}`, ten: 'Trao đổi với PH bổ sung', tvvTen });
      for (const x of ds) if (x.trangThai !== 'xong' && !x.chiTiet) x.chiTiet = `${so} vi phạm`;
      t.buoc.push(...ds);
    }
    /* Nội dung lần xử lý / thẻ: quyền xem Ý thức em hoặc người có mặt ở bước (`docRieng` mặc định). */
    return t;
  });
}

/** Tuyến "đang chờ xử lý" của em (chưa có lần xử lý): bắt buộc xử lý (luật 3 vi phạm / 2 tuần · yêu cầu xử lý) hoặc N246 chờ GVCN quyết (có việc) → GVCN · rồi Trao đổi với PH. */
const emChoXuLy = (sids: number[], homNay: string) => {
  const tt = trangThaiYThuc(sids, homNay);
  return { tt, can: sids.filter((sid) => { const em = tt.get(sid); return !!em && (em.soBatBuoc > 0 || (em.soMoi > 0 && em.conViecXuLy)); }) };
};
const viPhamCho = ({ tt, can }: ReturnType<typeof emChoXuLy>): any[] => {
  const vIds = can.flatMap((sid) => { const em = tt.get(sid)!; return em.dsViPham.filter((v) => { const k = em.viPham.get(v.id); return !!k && laChoXuLy(k); }).map((v) => v.id); });   // K6-01: cùng cụm "Chờ xử lý" của panel
  return db().prepare(`SELECT v.id, v.student_id AS sid, COALESCE(NULLIF(v.ten, ''), v.description) AS ten, v.occurred_on AS ngay, v.reported_by AS boi, u.full_name AS boi_ten
      FROM violations v LEFT JOIN users u ON u.id = v.reported_by WHERE v.id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(vIds)) as any[];
};
function dungChoXuLy(sids: number[], homNay: string): TuyenNoi[] {
  if (!sids.length) return [];
  const cho = emChoXuLy(sids, homNay), { tt, can } = cho;
  if (!can.length) return [];
  const emR = db().prepare(`SELECT ${emCot()}, xl.phu_trach_id AS xl_pt, xpu.full_name AS xl_pt_ten, xl.han_chon AS xl_han FROM students s LEFT JOIN users tv ON tv.id = s.consultant_user_id
      LEFT JOIN viec_xu_ly xl ON xl.id = s.id AND xl.trang_thai = 'mo' LEFT JOIN users xpu ON xpu.id = xl.phu_trach_id WHERE s.id IN (SELECT value FROM json_each(?1))`)
    .all(JSON.stringify(can), homNay) as any[];
  const vR = viPhamCho(cho);
  /* PR-35 RC05 (N83 · N219 A3): quá hạn → GVCN lúc hạn; em rời lớp gốc trước hạn → GVCN lớp gốc — bước "Xử lý vi phạm" cùng nguồn với danh sách + panel (`nguoiGiuYThuc`).
     Tên: lấy từ GVCN đã đọc; một câu chỉ cho người giữ khác GVCN hiện tại (hiếm). */
  const giuA3 = nguoiGiuYThuc(new Map(can.map((sid) => [sid, tt.get(sid)!])), homNay);
  const tenA3 = new Map(emR.flatMap((r) => (r.gvcn ? [JSON.parse(r.gvcn) as [number, string]] : [])));
  const thieu = [...new Set(giuA3.values())].filter((id) => !tenA3.has(id));
  if (thieu.length) for (const r of db().prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(thieu)) as any[]) tenA3.set(r.id, r.full_name);
  return can.flatMap((sid) => {
    const e = emR.find((r) => r.sid === sid);
    if (!e) return [];
    const em = tt.get(sid)!;
    const vp = vR.filter((r) => r.sid === sid).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id - b.id);
    const a3 = giuA3.get(`x:${sid}`);
    const gv = a3 != null ? [a3, tenA3.get(a3) ?? ''] as [number, string] : e.gvcn ? JSON.parse(e.gvcn) as [number, string] : null;
    const bb = em.soBatBuoc > 0;   // N246: chỉ chờ GVCN quyết → bước "Ghi nhận / Xử lý"
    const t: TuyenNoi = { loai: 'vi_pham', khoa: `em${sid}`, tieuDe: 'Vi phạm · chờ xử lý', em: { id: sid, ten: e.em_ten, lop: e.lop ?? null }, chiXem: !!e.archived_at,
      buoc: [], luc: null, tvv: e.tvv ?? null, cn: e.cn ?? null, bac: { ten: nhanLoaiXuLy(em.keTiep.kind), ...(bb ? {} : { neu: true as const }) } };
    t.buoc.push(buoc({ khoa: 'ghi', ten: `GV ghi ${vp.length} vi phạm`, trangThai: 'xong', nguoi: tenGop(vp.map((v) => v.boi_ten)), ngay: vp.at(-1)?.ngay ?? null,
      ids: [...new Set(vp.map((v) => v.boi as number))], nd: vp.map((v) => `${ngay(v.ngay)} · ${v.ten}${v.boi_ten ? ` · ${v.boi_ten}` : ''}`).join('\n') || null, nhanNd: 'vi_pham' }));
    /* BAOPH-0 (N72 ⑥): "Xử lý vi phạm" giao được (`viec_xu_ly`, id = em) — người được giao thắng GVCN. */
    const giu = e.xl_pt ? { ids: [e.xl_pt], nguoi: e.xl_pt_ten ?? null, vai: false } : gv ? { ids: [gv[0]], nguoi: gv[1], vai: false, vaiTen: 'GVCN' } : theoVai(head(t.cn), 'Head chi nhánh');
    /* PTA rà #2231 P2-5: em Lưu trữ — không bước "đang" kèm hạn, không bước sau (tuyến chỉ để xem). */
    const tenXl = bb ? 'Xử lý vi phạm' : 'Ghi nhận / Xử lý';
    if (t.chiXem) { t.buoc.push(buoc({ khoa: 'xu_ly', ten: tenXl, trangThai: 'bo', chiTiet: DONG_LUU_TRU, ...giu })); return [t]; }
    t.buoc.push(buoc({ khoa: 'xu_ly', ten: tenXl, trangThai: 'dang', chiTiet: nhanLoaiXuLy(em.keTiep.kind), ...giu, pt: e.xl_pt ? [e.xl_pt] : [], han: em.choGvSua ? null : e.xl_han ?? em.hanXl ?? null,
      viec: { loai: 'xu_ly', id: sid } }));
    t.buoc.push(baoPhCho(t, { khoa: 'bao_ph', ten: 'Trao đổi với PH', sau: 'sau khi xử lý', tvvTen: e.tvv_ten ?? null }));
    if (BAC_CO_MEETING.includes(em.keTiep.kind)) for (const ph of ['xep_lich', 'ket_qua']) {   // N282: GVCN thấy trước phần của BPXL, GĐCN / CX
      t.buoc.push(buocMeeting(t, { phan: ph }, `meeting:${ph}`, { tvvTen: e.tvv_ten ?? null, homNay, cungLuc: false, dn: false, boChu: 'sau khi xử lý' }));
    }
    return [t];
  });
}

/** JSON các phần Meeting (đầu vào `buocMeeting`) — một câu con, 0 câu thêm. */
const MP_JSON = (where: string) => `json((SELECT json_group_array(json_object('id', mp.id, 'phan', mp.phan, 'xl', mp.xu_ly_id, 'tt', mp.trang_thai, 'pt', mp.phu_trach_id, 'ptTen', mpu.full_name, 'hanChon', mp.han_chon, 'tao', mp.tao_luc,
                'xongBoi', mp.xong_boi, 'xongTen', xu.full_name, 'xongLuc', mp.xong_luc, 'ngayGio', mp.ngay_gio, 'kq', mp.ket_qua, 'cn', mp.branch_id, 'nl', mp.nguoi_luat,
                -- S11 (mockup v35 c1): lần dời lịch họp gần nhất (sửa ĐỔI ngày giờ) — cùng câu, 0 câu thêm
                'doi', CASE WHEN mp.phan = 'xep_lich' THEN (SELECT json_object('tu', json_extract(l.cu, '$.ngayGio'), 'luc', l.luc) FROM viec_giao_lan l
                  WHERE l.loai = 'meeting' AND l.ref_id = mp.id AND l.truong = 'sua' AND json_extract(l.cu, '$.ngayGio') IS NOT json_extract(l.moi, '$.ngayGio') ORDER BY l.id DESC LIMIT 1) END))
              FROM meeting_phan mp LEFT JOIN users mpu ON mpu.id = mp.phu_trach_id LEFT JOIN users xu ON xu.id = mp.xong_boi WHERE ${where}))`;

/** "**Họp 23/12/26 · 19:00**" từ `YYYY-MM-DD[ HH:MM]` (K7). */
const chuHop = (s: string) => `**Meeting ${ngayNgan(s.slice(0, 10))}${s.length > 10 ? ` · ${s.slice(11, 16)}` : ''}**`;
/** Bước một phần Meeting (Xếp lịch họp · Kết quả meeting) — tuyến Phối hợp SOS và (N282) tuyến Vi phạm có Meeting. `r` = dòng JSON `MP_JSON`;
 *  chưa sinh (chờ GVCN xử lý / Head duyệt) → `{ phan }`, bước ○ ghi `boChu` ("sau khi …"). */
function buocMeeting(t: TuyenNoi, r: any, kp: string, o: { tvvTen: string | null; homNay: string; cungLuc: boolean; dn: boolean; boChu: string }): BuocNoi {
  const ph = r.phan as 'xep_lich' | 'ket_qua', viPham = t.loai === 'vi_pham';
  const tenP = tenHop(ph, viPham);   // Đợt 3 · Việc 11 (#3228), N509: một tên, không vai trên tên bước — người giữ hiện bên cạnh
  /* VAI-0 (N74): một người — cùng nguồn với Công việc / panel. RA-2711 (rà #2290): bước ○ (phần CHƯA sinh) — ghi VAI giữ phần ở chi nhánh em (`BAC_PHAN`;
     người cụ thể chọn lúc sinh theo ít việc — `chonNguoiLuat`), không TVV / Head. */
  /* QUYỀN-DÒNG: phần đã sinh — CÙNG hàm với Công việc / panel (`nguoiMeeting`: TVV hết vai ở CN em không giữ). */
  const nm = r.id != null ? nguoiMeeting(ph, t.cn ?? r.cn ?? null, r.nl ?? null, t.tvv, viPham) : null;
  const luat = nm ? nm.luat : vaiMeetingXemTruoc(ph, t.cn, viPham);
  const laTvv = nm ? nm.laTvv : ph === 'xep_lich' && !!t.tvv && tvvConVai(t.tvv, t.cn);
  const giu0 = r?.pt ? { ids: [r.pt], nguoi: r.ptTen ?? null, vai: false } : luat ? { ids: 'ids' in luat ? luat.ids : [luat.u], nguoi: luat.ten, vai: true }
    : laTvv ? { ids: [t.tvv!], nguoi: o.tvvTen, vai: false } : theoVai(head(t.cn), 'Head chi nhánh');
  /* CV-M1 (PTA 02/12): vai trên tên bước = vai người giữ theo luật phần (Xếp lịch BPXL → TVV → Head · Kết quả: SOS GĐCN → CX → Head, vi phạm CX toàn hệ thống → CX chi nhánh → GĐCN → Head — N524). */
  /* N164 ③ → Đợt 3 · Việc 11: tên bước Kết quả = "Kết quả họp" ở mọi nơi (cả khi Head giữ vì chi nhánh không có GĐCN / CX — tên người hiện bên cạnh). */
  const vaiLuat = luat ? ('vai' in luat ? TEN_VAI_PHAN[luat.vai] ?? luat.vai : luat.ten) : laTvv ? 'TVV' : 'Head';
  const giu = { ...giu0, vaiTen: ph === 'ket_qua' ? (viPham ? 'CX/GĐCN' : 'GĐCN/CX') : vaiLuat };
          const nhanNd: NhanNd = ph === 'ket_qua' ? 'ket_qua' : 'ghi_chu';
  const nd = r ? [r.ngayGio ? chuHop(r.ngayGio) : null, r.kq].filter(Boolean).join('\n') || null : null;   // N156: mốc họp đậm
  if (r.id == null) return buoc({ khoa: kp, ten: tenP, trangThai: 'cho', chiTiet: o.boChu, ...giu });
  const vm: ViecBuoc = { loai: 'meeting', id: r.id };
  const b = (r.tt === 'mo'
    ? buoc({ khoa: kp, ten: tenP, trangThai: o.dn ? 'tam_dung' : 'dang', chiTiet: o.dn ? DN_BO : null, ...giu, han: o.dn ? null : r.hanChon ?? hanPhanMeeting(ph, ngay10(r.tao) ?? o.homNay, r.xl != null), cungLuc: o.cungLuc, nd, nhanNd, viec: vm })   // K10-08: Meeting chờ Head duyệt bỏ → phần tạm dừng
    : r.tt === 'xong'
      ? buoc({ khoa: kp, ten: tenP, trangThai: 'xong', chiTiet: r.xongBoi ? null : 'tự xong', nguoi: r.xongBoi ? phuTrachXong(giu, r.xongTen) : r.xongTen ?? null, ...moc(r.xongLuc), cungLuc: o.cungLuc, nd, nhanNd,
        ids: [...new Set([...(giu.vai && !motNguoi(giu) ? [] : giu.ids), ...(r.xongBoi ? [r.xongBoi] : [])])], lam: r.xongBoi ? [r.xongBoi] : [], toi: r.xongBoi ? toiXong(giu, r.xongBoi) : [], viec: vm })
      : buoc({ khoa: kp, ten: tenP, trangThai: 'bo', chiTiet: o.boChu, ...giu, cungLuc: o.cungLuc, viec: vm }));
  /* Đọc phần Meeting (`requireDoc` của khối giao việc): người giữ / làm phần · Head / Quản trị / CX của chi nhánh · người theo dõi phần. */
  b.pt = r.pt ? [r.pt] : [];
  b.docRieng = (p) => giuBuoc(p, t, b) || theoDoiCon(p, t.cn, `meeting:${r.id}`)
    || p.grants.some((g) => ['manager', 'system_admin', 'cx'].includes(g.roleKey) && (g.branchId === null || g.branchId === (r.cn ?? t.cn)));
  return b;
}

/* ---------------------------------------------------------------- tuyến Phối hợp SOS (em × lượt) */

const THU_TU_VIEC = (kind: string) => (laMeetingCx(kind) ? 100 : Math.max(0, (COORDINATION_KINDS as readonly string[]).indexOf(kind)));
/** Bước TVV của Meeting CHƯA xác nhận (bước tương lai) — cùng luật `phoiHop.ts dongBoViecTvv` (BAOPH-0 C8): cấu hình mốc có bước TVV và lượt không có Trao đổi gia đình. */

function dungPhoiHop(ids: number[], homNay: string): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT x.id, x.attempt_id, x.kind, x.custom_name, x.status, x.performed_on, x.performed_by, x.note, x.created_at, x.updated_at, x.han_chon, x.pb_moc, x.phu_trach_id, x.preset,
            x.remove_reason_code, x.remove_reason_text, x.removed_at, x.removed_by, COALESCE(x.performer_name, pu.full_name) AS thuc_ten, ptu.full_name AS pt_ten,
            a.attempt_no, a.class_id AS a_lop, COALESCE(a.kind, 'mock') AS a_kind, ${sosLuotSql('a')} AS sos, ${emCot()},
            (SELECT json_array(vc.xong_luc, vc.xong_boi, vu.full_name) FROM viec_sos_cha vc LEFT JOIN users vu ON vu.id = vc.xong_boi WHERE vc.attempt_id = x.attempt_id AND vc.xong_luc IS NOT NULL) AS cha_xong,
            ${MP_JSON('mp.phoi_hop_id = x.id')} AS mp,
            ${BAO_PH_JSON('b.phoi_hop_id = x.id')} AS bp,
            CASE WHEN x.status = 'pending' THEN (SELECT json_array(y.nguoi_xin, y.ly_do, y.han_duyet) FROM yeu_cau_duyet y WHERE y.loai = 'bo_phoi_hop' AND y.trang_thai = 'cho' AND y.doi_tuong_id = x.id
              AND (y.han_duyet IS NULL OR y.han_duyet >= ?2 OR date(y.tao_luc, '+7 hours') >= (SELECT value FROM demo_config WHERE key = '${KHOA_TU_DUYET}'))) END AS dn_bo,
            CASE WHEN x.kind = '${KIND_CHON_BUOC}' THEN (SELECT json_array(l.boi, lu.full_name, l.luc) FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi
              WHERE l.loai = 'sos' AND l.ref_id = x.attempt_id AND l.truong = 'chon_buoc' ORDER BY l.id DESC LIMIT 1) END AS lan_chon,
            CASE WHEN x.kind = '${KIND_CHON_BUOC}' AND x.status = 'pending' THEN (SELECT json_array(y.id, y.han_duyet, y.nguoi_xin, y.du_lieu) FROM yeu_cau_duyet y WHERE y.loai = 'bo_buoc_sos' AND y.trang_thai = 'cho' AND y.doi_tuong_loai = '${DOI_TUONG_BO}' AND y.doi_tuong_id = x.id) END AS the
       FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id JOIN students s ON s.id = x.student_id LEFT JOIN users tv ON tv.id = s.consultant_user_id
       LEFT JOIN users pu ON pu.id = x.performed_by LEFT JOIN users ptu ON ptu.id = x.phu_trach_id
      WHERE x.attempt_id IN (SELECT value FROM json_each(?1))`,
  ).all(JSON.stringify(ids), homNay) as any[];
  const theoLuot = new Map<number, any[]>();
  for (const r of rows) theoLuot.set(r.attempt_id, [...(theoLuot.get(r.attempt_id) ?? []), r]);
  return [...theoLuot.values()].map((luot) => {
    const r0 = luot[0];
    const gv = r0.gvcn ? JSON.parse(r0.gvcn) as [number, string] : null;
    const thuong = r0.a_kind !== 'mock';
    const t: TuyenNoi = { loai: 'phoi_hop', khoa: String(r0.attempt_id), em: { id: r0.sid, ten: r0.em_ten, lop: r0.lop ?? null }, chiXem: !!r0.archived_at,
      tieuDe: thuong ? `Trao đổi với PH · ${nhanKetQuaBai(r0.a_lop, r0.a_kind, r0.attempt_no)}` : `Phối hợp SOS · MT${r0.attempt_no}${r0.sos ? ` · SOS ${r0.sos}` : ''}`, buoc: [], luc: r0.created_at, tvv: r0.tvv ?? null, cn: r0.cn ?? null,
      ...(thuong ? {} : { luotSos: { mt: r0.attempt_no, sos: r0.sos ?? null } }) };
    const giuGvcn = (x: any) => (x.phu_trach_id ? { ids: [x.phu_trach_id], nguoi: x.pt_ten ?? null, vai: false } : gv ? { ids: [gv[0]], nguoi: gv[1], vai: false, vaiTen: 'GVCN' }
      : theoVai(head(t.cn), 'Head chi nhánh'));
    /* Việc hệ thống bỏ (mức SOS đổi, lượt huỷ) không phải bước; việc người dùng bỏ / em vào Lưu trữ hiện ✕ (PTA rà #2231 P2-5). */
    const luuTru = (x: any) => x.status === 'removed' && x.remove_reason_code === LUU_TRU;
    const thiGan = (x: any) => x.status === 'removed' && x.remove_reason_code === THI_GAN;
    const huyHop = (x: any) => x.status === 'removed' && x.remove_reason_code === 'system_huy_hop';   // PR-C (bấm thử H3): họp đã huỷ vẫn là bước ✕ — BPXL mở lại được, Khôi phục ở panel
    const thayMt = (x: any) => x.status === 'removed' && x.remove_reason_code === 'system_thay_mt';   // N331: việc MT cũ vẫn là bước ✕ "Thay bởi MTn" (K8)
    const theoCha = (x: any) => x.status === 'removed' && x.remove_reason_code === 'system_theo_cha';   // N269 ①: khép theo việc chính — bước ✓
    const cx = r0.cha_xong ? JSON.parse(r0.cha_xong) as [string, number | null, string | null] : null;
    /* N434: dòng chọn = bước ĐẦU của tuyến — đang chờ GVCN chọn, hoặc đã xong (ai chọn · mấy bước · ngày). Lượt cũ không có. */
    const chon = luot.find((x) => laChonBuoc(x.kind)), daMo = !!chon && daChonBuoc(luot);
    const the = chon?.the ? JSON.parse(chon.the) as [number, string | null, number, string] : null;
    const boCho = new Map((the ? JSON.parse(the[3]).buoc as BuocXinBo[] : []).map((b) => [b.id, b]));
    const choBo = (x: any) => x.status === 'removed' && x.remove_reason_code === LY_DO_CHO_DUYET_BO;
    const viec = luot.filter((x) => !laChonBuoc(x.kind) || (x.status === 'removed' && !daMo)).filter((x) => x.status !== 'removed' || luuTru(x) || thiGan(x) || huyHop(x) || thayMt(x) || theoCha(x) || !String(x.remove_reason_code ?? '').startsWith('system'))
      .sort((a, b) => THU_TU_VIEC(a.kind) - THU_TU_VIEC(b.kind) || a.id - b.id);
    if (chon && chon.status !== 'removed') {
      const g = giuGvcn(chon), k = { khoa: `x${chon.id}`, ten: tenViec(KIND_CHON_BUOC) };
      t.chonSos = { row: { ...chon, student_id: r0.sid }, dem: null, the: the && [the[0], the[1], the[2]] };
      if (!daMo) t.buoc.push({ ...buoc({ ...k, trangThai: 'dang', chiTiet: 'GV đang chọn', nguoi: g.nguoi, ids: g.ids, vai: g.vai, han: hanPhoiHop(chon.kind, chon.created_at, chon.han_chon, null), viec: { loai: 'phoi_hop', id: chon.id } }), pt: chon.phu_trach_id ? [chon.phu_trach_id] : [] });
      else {
        const [boi, ten, luc] = chon.lan_chon ? JSON.parse(chon.lan_chon) as [number | null, string | null, string] : [null, null, chon.updated_at];
        /* K9-L10: đếm bước ĐANG CÓ (cùng `ttBuocDoi` với "Chọn a/b" ở Đổi bước), không theo lần chọn: Head từ chối bỏ, Đổi bước thì số đổi theo. Lưu trữ, MT mới thay: giữ số đã chọn. */
        const dem = chon.lan_chon && viec.length ? [viec.filter((x) => luuTru(x) || thayMt(x) || ['mo', 'xong'].includes(ttBuocDoi(x))).length, viec.length] as [number, number] : null;
        t.chonSos.dem = dem;
        t.buoc.push(buoc({ ...k, trangThai: 'xong', chiTiet: dem ? `${dem[0]}/${dem[1]} bước` : null, nguoi: ten, ...(boi ? { ids: [boi], lam: [boi] } : { may: true }), ...moc(luc), khongDem: true }));
      }
    }
    t.hangSos = viec;
    t.veTam = luot.filter((x) => x.status === 'removed' && x.remove_reason_code === LY_DO_VE_TAM).map((x) => x.removed_at as string).sort().at(-1) ?? null;
    const song = viec.length > 1;
    for (const x of viec) {
      const khoa = `x${x.id}`;
      const ten = x.kind === 'other' && x.custom_name ? x.custom_name : tenViec(x.kind, x.pb_moc ?? null);
      /* BAOPH-0 (N72 ⑤): Trao đổi gia đình / Trao đổi với PH về kết quả Test là việc TVV (`viec_bao_ph.phoi_hop_id`) — MỘT bước Trao đổi với PH, GVCN không giữ bước nào.
         Chưa có việc TVV (lượt huỷ / sau thi thật / dữ liệu trước BAOPH-0) → như dòng nguồn. */
      const bpNguon = laViecTvvBaoPh(x.kind) ? ds(x.bp)[0] : null;
      const tenBp = x.kind === 'bao_ph_tvv' ? `Trao đổi với PH · ${nhanKetQuaBai(r0.a_lop, r0.a_kind, r0.attempt_no)}` : `Trao đổi với PH · ${x.kind === 'talk_family' ? veGiBaoPh({ phKind: x.kind, phLuot: r0.attempt_no, nhan: ten }) : ten}`;   // N126 ⑰: nguồn như dòng Công việc
      /* N91 (chủ SP 30/11): việc con hiện ngay khi lên SOS — Trao đổi gia đình không còn bước ○ "chờ GVCN xác nhận" (N78 giữ cho tuyến khác). */
      if (bpNguon) {
        for (const b of buocBaoPh(t, bpNguon, homNay, { khoa, ten: tenBp, tvvTen: r0.tvv_ten ?? null, dn: !!x.dn_bo })) t.buoc.push({ ...b, cungLuc: song });
        continue;
      }
      if (choBo(x)) {   // N434: chờ Head / GĐCN duyệt bỏ — chưa chạy, không đếm
        const b = boCho.get(x.id);
        t.buoc.push(buoc({ khoa, ten: laViecTvvBaoPh(x.kind) ? tenBp : tenViec(x.kind, x.pb_moc ?? null), trangThai: 'tam_dung', chiTiet: DN_BO, cungLuc: song, khongDem: true, viec: { loai: 'phoi_hop', id: x.id },
          ...(the && b ? { nguoi: b.nguoi?.ten ?? null, ids: b.nguoi ? [b.nguoi.id] : [], them: { choBo: { yc: the[0], han: the[1], lyDo: b.lyDo, xin: the[2] } } } : {}) }));
        continue;
      }
      const lam = x.status === 'done' ? (x.performed_by ? [x.performed_by] : giuGvcn(x).ids) : [];
      const vx: ViecBuoc = { loai: 'phoi_hop', id: x.id };
      const ptX: number[] = x.phu_trach_id ? [x.phu_trach_id] : [];
      const tenB = coVai(ten, (giuGvcn(x) as { vaiTen?: string }).vaiTen, true);   // CV-M1 (PTA 02/12): tên do Quản trị đặt — thêm vai người giữ
      /* N164 ① (chủ SP 08/12): dòng Meeting CX/GĐCN là KHUNG (tự xong theo Kết quả họp) — KHÔNG là bước (bấm mở nhầm panel việc con); chỉ hai bước thật Xếp lịch họp ·
         GĐCN/CX ghi kết quả họp (dưới), cùng lúc với các việc con khác. PH của em: panel Xếp lịch họp (`xemLienHePh`). */
      /* Rà #2779 P3-4 (N165 c): Meeting sinh sẵn "Đã bỏ" vì thi thật gần (không phần) → MỘT bước ✕ của dòng Meeting — mở panel để GVCN Khôi phục. */
      /* N434: Meeting bị bỏ ngay lúc chọn bước cũng chưa có phần nào → cùng một bước ✕. */
      const boTruocHop = laMeetingCx(x.kind) && x.status === 'removed' && !String(x.remove_reason_code ?? '').startsWith('system') && !ds(x.mp).length;
      if (thiGan(x) || boTruocHop) {
        t.buoc.push(buoc({ khoa, ten: boTruocHop ? ten : tenB, trangThai: 'bo', chiTiet: boTruocHop ? daBoVi(x.remove_reason_code, x.remove_reason_text) : `Đã bỏ · ${COORDINATION_REMOVE_REASON_LABEL.system_thi_gan}`, ...moc(x.removed_at), ...giuGvcn(x), cungLuc: song, viec: vx }));
        t.buoc.at(-1)!.pt = ptX;
        t.buoc.at(-1)!.docRieng = (p) => giuBuoc(p, t, t.buoc.find((b) => b.khoa === khoa)!) || theoDoiCon(p, t.cn, `phoi_hop:${x.id}`);
        continue;
      }
      if (!laMeetingCx(x.kind)) t.buoc.push(x.status === 'pending'
        /* N179 ①: đề nghị bỏ chờ Head = bước TẠM DỪNG (dấu ‖, cột hạn "Chờ Head duyệt bỏ"), không hiện hạn tạm (`deNghiBo.ts` `dungHan`). */
        ? buoc({ khoa, ten: tenB, trangThai: x.dn_bo ? 'tam_dung' : 'dang', chiTiet: x.dn_bo ? DN_BO : null, ...giuGvcn(x), han: x.dn_bo ? null : hanPhoiHop(x.kind, x.created_at, x.han_chon, x.pb_moc ?? null), cungLuc: song, viec: vx })
        : theoCha(x)
          ? buoc({ khoa, ten: tenB, trangThai: 'xong', chiTiet: 'theo việc chính', nguoi: cx?.[2] ?? null, ...moc(x.removed_at), ids: [x.removed_by], lam: [x.removed_by], cungLuc: song, viec: vx })
        : x.status === 'done'
          ? buoc({ khoa, ten: tenB, trangThai: 'xong', chiTiet: x.performed_by ? null : x.thuc_ten ?? null, nguoi: x.thuc_ten ?? null, ngay: x.performed_on, ids: lam, lam, cungLuc: song, nd: x.note ?? null, nhanNd: 'ghi_chu', viec: vx })
          : buoc({ khoa, ten: tenB, trangThai: 'bo', chiTiet: luuTru(x) ? DONG_LUU_TRU : thayMt(x) ? x.remove_reason_text : daBoVi(x.remove_reason_code, x.remove_reason_text), ...moc(x.removed_at), ...giuGvcn(x), cungLuc: song, viec: vx }));
      if (!laMeetingCx(x.kind)) Object.assign(t.buoc.at(-1)!, { pt: ptX, docRieng: (p: Principal) => giuBuoc(p, t, t.buoc.find((b) => b.khoa === khoa)!) || theoDoiCon(p, t.cn, `phoi_hop:${x.id}`) });
      const bp = ds(x.bp)[0];
      const tvvTen = r0.tvv_ten ?? null;
      const baoPh = () => {
        /* C8: việc "Trao đổi với PH sau Meeting" đã gộp vào Trao đổi gia đình (`system_gop_trao_doi`) chưa ai ghi → không còn là bước; đã có lần ghi (vd "Chưa liên hệ được" —
           LOI-4, PTA rà #2300 P2-3) → giữ bước kèm lần ghi, dòng cuối "Gộp vào Trao đổi gia đình". */
        if (bp && bp.bo === 'system_gop_trao_doi' && !((bp.lan ?? []) as any[]).some((l) => l?.id != null)) return;
        /* N164 ①: Meeting không còn bước khung → bước của nó không thụt dưới khung (`cha`), cùng lúc với việc con khác. */
        const chaB = laMeetingCx(x.kind) ? null : khoa, cl = laMeetingCx(x.kind) && song;
        /* N273 c4: việc TVV sinh cùng dòng phối hợp — không còn bước ○ "sau kết quả họp / chờ GVCN xác nhận". */
        if (bp) t.buoc.push(...buocBaoPh(t, bp, homNay, { khoa: `${khoa}:bp`, ten: 'Trao đổi với PH', cha: chaB, tvvTen }).map((b) => ({ ...b, cungLuc: cl })));
      };
      if (!laMeetingCx(x.kind)) { baoPh(); continue; }
      /* Meeting CX / GĐCN (N58 sửa C8): Xếp lịch họp → (Trao đổi với PH cũ nếu có) → Kết quả meeting — bước cuối, dưới cùng. */
      const phan = ds(x.mp);
      for (const ph of ['xep_lich', 'ket_qua'] as const) {
        if (ph === 'ket_qua') baoPh();
        const r = phan.find((y) => y.phan === ph);
        if (!r) continue;   // N273 c4: hai phần sinh cùng lúc với dòng Meeting — không còn bước ○
        t.buoc.push(buocMeeting(t, r, `${khoa}:${ph}`, { tvvTen: r0.tvv_ten ?? null, homNay, cungLuc: song, dn: !!x.dn_bo, boChu: luuTru(x) ? DONG_LUU_TRU : thayMt(x) ? x.remove_reason_text : huyHop(x) || x.status === 'done' ? COORDINATION_REMOVE_REASON_LABEL.system_huy_hop : x.status === 'removed' ? daBoVi(x.remove_reason_code, x.remove_reason_text) : 'GVCN đưa Meeting về Cần xử lý' }));
      }
    }
    /* S11 (mockup v35 c1): Lịch họp của lượt ở bước Xếp lịch họp · GĐCN/CX ghi kết quả họp · TVV trao đổi với PH (bước còn hiệu lực). */
    const xl = luot.flatMap((x) => (laMeetingCx(x.kind) && x.status !== 'removed' ? ds(x.mp) : [])).find((y) => y.phan === 'xep_lich' && y.tt !== 'bo' && y.ngayGio);
    if (xl) {
      const doi = typeof xl.doi === 'string' ? JSON.parse(xl.doi) : xl.doi ?? null;
      const lichHop = { ngayGio: xl.ngayGio as string, doi: doi?.luc ? { tu: doi.tu ?? null, luc: doi.luc as string } : null };
      const hop = chuHop(xl.ngayGio);   // S11 web: Lịch họp đã là trường riêng → bỏ dòng mốc họp CÙNG ngày giờ khỏi nội dung (khác ngày giờ thì giữ)
      for (const b of t.buoc) if (b.trangThai !== 'bo' && (/:(xep_lich|ket_qua)$/.test(b.khoa) || b.viec?.loai === 'bao_ph')) {
        b.them = { lichHop };
        if (b.nd?.startsWith(hop)) b.nd = b.nd.slice(hop.length).replace(/^\n/, '') || null;
      }
    }
    return t;
  });
}

/* ---------------------------------------------------------------- tuyến Tình hình học tập (hai chiều) */

function dungTinhHinh(ids: number[], homNay: string): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT t.id, t.chieu, t.noi_dung, t.nguoi_gui, gu.full_name AS gui_ten, t.tao_luc, t.han, t.tra_loi, t.tra_loi_boi, tu.full_name AS tra_ten, t.tra_loi_luc, t.trang_thai,
            t.rut_luc, t.rut_boi, t.phu_trach_id, ptu.full_name AS pt_ten, ${emCot()}, ${BAO_PH_JSON('b.tinh_hinh_id = t.id')} AS bp
       FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id LEFT JOIN users tv ON tv.id = s.consultant_user_id LEFT JOIN users gu ON gu.id = t.nguoi_gui
       LEFT JOIN users tu ON tu.id = t.tra_loi_boi LEFT JOIN users ptu ON ptu.id = t.phu_trach_id
      WHERE t.id IN (SELECT value FROM json_each(?1))`,
  ).all(JSON.stringify(ids), homNay) as any[];
  return rows.map((r) => {
    const gv = r.gvcn ? JSON.parse(r.gvcn) as [number, string] : null;
    const tt: TuyenNoi = { loai: 'tinh_hinh', khoa: String(r.id), tieuDe: 'Tình hình học tập', em: { id: r.sid, ten: r.em_ten, lop: r.lop ?? null }, chiXem: !!r.archived_at,
      buoc: [], luc: r.tao_luc, tvv: r.tvv ?? null, cn: r.cn ?? null };
    const gvTvv = r.chieu === 'gv_tvv';
    const rut = r.trang_thai === 'rut';
    tt.buoc.push(buoc({ khoa: 'gui', ten: gvTvv ? 'GV gửi tình hình' : 'TVV hỏi tình hình', trangThai: rut ? 'bo' : 'xong', chiTiet: rut ? (r.rut_boi ? 'Đã rút' : 'Hệ thống rút (Lưu trữ)') : null, nguoi: r.gui_ten ?? null,
      ...moc(r.tao_luc), ids: [r.nguoi_gui], lam: [r.nguoi_gui], nd: r.noi_dung ?? null }));
    if (rut) return tt;
    if (gvTvv) {
      const bp = ds(r.bp)[0];
      if (bp) tt.buoc.push(...buocBaoPh(tt, bp, homNay, { khoa: 'bao_ph', ten: 'Trao đổi với PH', tvvTen: r.tvv_ten ?? null }));
      else tt.buoc.push(baoPhCho(tt, { khoa: 'bao_ph', ten: 'Trao đổi với PH', sau: 'sau khi GV gửi', tvvTen: r.tvv_ten ?? null }));
      return tt;
    }
    const giu = r.phu_trach_id ? { ids: [r.phu_trach_id], nguoi: r.pt_ten ?? null, vai: false } : gv ? { ids: [gv[0]], nguoi: gv[1], vai: false, vaiTen: 'GVCN' } : theoVai(head(tt.cn), 'Head chi nhánh');
    const vt: ViecBuoc = { loai: 'tinh_hinh', id: r.id };
    tt.buoc.push(r.trang_thai === 'xong'
      ? buoc({ khoa: 'tra_loi', ten: 'Tình hình học tập', trangThai: 'xong', chiTiet: 'GVCN trả lời', nguoi: r.tra_ten ?? null, ...moc(r.tra_loi_luc),
        ids: [...new Set([...giu.ids, ...(r.tra_loi_boi ? [r.tra_loi_boi] : [])])], lam: r.tra_loi_boi ? [r.tra_loi_boi] : [], nd: r.tra_loi ?? null, nhanNd: 'tra_loi', viec: vt })
      : buoc({ khoa: 'tra_loi', ten: 'Tình hình học tập', trangThai: 'dang', chiTiet: 'GVCN trả lời', ...giu, han: r.han ?? null, viec: vt }));
    tt.buoc.at(-1)!.pt = r.phu_trach_id ? [r.phu_trach_id] : [];
    const tl = tt.buoc.at(-1)!;   // bước ba thêm dưới đây không đổi quyền đọc câu trả lời
    tl.docRieng = (p) => giuBuoc(p, tt, tl) || theoDoiCon(p, tt.cn, `tinh_hinh:${r.id}`);
    /* N494 mục 6 ⑩: bước ba. Câu đã xong mà không có việc = trả lời trước ngày lên bản, hoặc máy tự chốt: tuyến dừng ở hai bước. */
    const bp = ds(r.bp)[0], ba = { khoa: 'bao_ph', ten: 'TVV báo lại PH', tvvTen: r.tvv_ten ?? null };
    if (bp) tt.buoc.push(...buocBaoPh(tt, bp, homNay, ba));
    else if (r.trang_thai === 'mo') tt.buoc.push(baoPhCho(tt, { ...ba, sau: 'sau khi GVCN trả lời' }));
    return tt;
  });
}

/* ---------------------------------------------------------------- tuyến Sửa cấp bậc (N70) */

function dungCapBac(ids: number[], homNay: string): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT y.id, y.trang_thai, y.nguoi_xin, xu.full_name AS xin_ten, y.nguoi_duyet, du.full_name AS duyet_ten, y.han_duyet, y.tao_luc, y.xu_ly_luc, y.ly_do, y.ly_do_tu_choi, y.du_lieu, ${emCot()}
       FROM yeu_cau_duyet y JOIN students s ON s.id = y.doi_tuong_id LEFT JOIN users tv ON tv.id = s.consultant_user_id
       LEFT JOIN users xu ON xu.id = y.nguoi_xin LEFT JOIN users du ON du.id = y.nguoi_duyet
      WHERE y.id IN (SELECT value FROM json_each(?1)) AND y.loai = 'sua_khai_bac'`,
  ).all(JSON.stringify(ids), homNay) as any[];
  return rows.map((y) => {
    const d = JSON.parse(y.du_lieu ?? '{}') as { bacCu?: number; bacDangCo?: number; bac?: number };
    const t: TuyenNoi = { loai: 'cap_bac', khoa: String(y.id), tieuDe: 'Sửa cấp bậc', em: { id: y.sid, ten: y.em_ten, lop: y.lop ?? null }, chiXem: !!y.archived_at,
      buoc: [], luc: y.tao_luc, tvv: y.tvv ?? null, cn: y.cn ?? null };
    const xin = y.nguoi_xin ? [y.nguoi_xin] : [];
    t.buoc.push(buoc({ khoa: 'sua', ten: 'Sửa cấp bậc', trangThai: 'xong', chiTiet: d.bac != null ? `bậc ${d.bacDangCo ?? d.bacCu ?? '?'} → ${d.bac}` : null, nguoi: y.xin_ten ?? null,
      ...moc(y.tao_luc), ids: xin, lam: xin, nd: y.ly_do ?? null, nhanNd: 'ly_do' }));
    const duyet = y.nguoi_duyet ? [y.nguoi_duyet] : [];
    t.buoc.push(y.trang_thai === 'cho'
      ? buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'dang', ...headDuyet(t.cn), han: y.han_duyet ?? null })
      : y.trang_thai === 'tu_choi'
        ? buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'bo', chiTiet: 'Từ chối', nguoi: y.duyet_ten ?? null, ...moc(y.xu_ly_luc), ids: duyet, lam: duyet, nd: y.ly_do_tu_choi ?? null, nhanNd: 'ly_do' })
        : ['duyet', 'tu_dong'].includes(y.trang_thai)
          ? buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'xong', chiTiet: y.trang_thai === 'tu_dong' ? 'Tự chốt theo GVCN' : 'Đã duyệt', nguoi: y.duyet_ten ?? null,
            ...moc(y.xu_ly_luc), ids: duyet, lam: duyet })
          : buoc({ khoa: 'duyet', ten: 'Head duyệt', trangThai: 'bo', chiTiet: 'Đã rút', ...moc(y.xu_ly_luc) }));
    return t;
  });
}

/* ---------------------------------------------------------------- LPB-0 (N73, 4.7): tuyến Chuyển lớp · Đổi GV */

/** Phụ trách chính (quy tắc chung `chinhTuGv`) — tên Head lùi lấy từ danh sách người giữ vai đã đọc (0 câu). */
const chinhTuyen = (gv: string | null, cn: number | null): { id: number; ten: string } | null => {
  const c = chinhTuGv(gv, cn, headId);
  return c ? { id: c.id, ten: c.ten ?? nguoiVai().find((y) => y.u === c.id)?.ten ?? '' } : null;
};
/** Câu con json: việc Nhận thông tin (BPXL) theo điều kiện trên dòng `d` (viec_nhan_tin_dong). Bí danh `vn_`:
    `dk` trỏ câu ngoài (`v` của Đổi GV) — trùng tên thì câu con tự so với chính nó, kéo mọi việc Nhận thông tin (T4). */
const NHAN_TIN_JSON = (dk: string) => `json((SELECT json_group_array(json_object('id', vn_.id, 'tt', vn_.trang_thai, 'pt', vn_.phu_trach_id, 'ptTen', pu.full_name, 'nl', vn_.nguoi_luat,
    'nlTen', nu_.full_name, 'han', COALESCE(vn_.han_chon, vn_.han), 'xongBoi', vn_.xong_boi, 'xongTen', xu_.full_name, 'xongLuc', vn_.xong_luc, 'boLuc', vn_.bo_luc))
  FROM viec_nhan_tin vn_ LEFT JOIN users pu ON pu.id = vn_.phu_trach_id LEFT JOIN users nu_ ON nu_.id = vn_.nguoi_luat LEFT JOIN users xu_ ON xu_.id = vn_.xong_boi
  WHERE vn_.id IN (SELECT d.viec_id FROM viec_nhan_tin_dong d WHERE ${dk} AND COALESCE(d.mau, '') != 'x')))`;
/** Bước "Nhận thông tin (BPXL)" của một việc — một người giữ (N74). */
const buocNhanTin = (n: any, khoa: string): BuocNoi => {
  const viec: ViecBuoc = { loai: 'nhan_tin', id: n.id };
  const pt: number[] = n.pt ? [n.pt] : [];
  const giu = n.pt ?? n.nl ?? null;
  if (n.tt === 'xong') return buoc({ khoa, ten: BUOC_CL.bpxl, trangThai: 'xong', chiTiet: 'Đã xác nhận', nguoi: n.xongTen ?? null, ...moc(n.xongLuc), viec, pt, cungLuc: true,
    ids: n.xongBoi ? [n.xongBoi] : [], lam: n.xongBoi ? [n.xongBoi] : [] });
  if (n.tt === 'bo') return buoc({ khoa, ten: BUOC_CL.bpxl, trangThai: 'bo', chiTiet: 'Tự đóng', ...moc(n.boLuc), viec, pt, cungLuc: true });
  return buoc({ khoa, ten: BUOC_CL.bpxl, trangThai: 'dang', nguoi: n.ptTen ?? n.nlTen ?? null, ids: giu ? [giu] : [], han: n.han ?? null, viec, pt, cungLuc: true });
};

/** Việc Bàn giao môn (GVBM) còn mở của các lớp nguồn — `viecBanGiao` (cùng hàm /my-work) MỘT lần cho mọi tuyến đang dựng + tên GVBM (một câu khi có). */
function docMon(lopNguon: readonly number[]): { gvbm: Extract<ViecBanGiao, { loai: 'gvbm' }>[]; tenGv: Map<number, string> } {
  const gvbm = lopNguon.length ? viecBanGiao(null, null, [...new Set(lopNguon)]).filter((v): v is Extract<ViecBanGiao, { loai: 'gvbm' }> => v.loai === 'gvbm') : [];
  const tenGv = new Map(gvbm.length ? (db().prepare(`SELECT id, full_name AS ten FROM users WHERE id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify([...new Set(gvbm.map((v) => v.userId))])) as { id: number; ten: string }[]).map((u) => [u.id, u.ten]) : []);
  return { gvbm, tenGv };
}
/** Bước Bàn giao môn của các lệnh `lenh` (lớp nguồn `lopId`): một bước mỗi (GV, môn) còn em chưa ghi; hết mà cần bàn giao môn (`canMon`) → một bước xong.
 *  N269 ⑪ (chủ SP 18/12): lọc theo LỆNH của khung (không theo id HV) — việc môn của cùng em ở lệnh khác (lần chuyển khác) không thành bước "đang" của khung này. */
function buocMon(m: ReturnType<typeof docMon>, lopId: number, lenh: ReadonlySet<number>, canMon: boolean): BuocNoi[] {
  const cua = m.gvbm.filter((v) => v.lopId === lopId && v.lenhEm.some(([l]) => lenh.has(l)));
  const ra = cua.map((v) => buoc({ khoa: `ban_giao_mon:${v.userId}:${v.mon}`, ten: BUOC_CL.mon(v.monNgan), vaiTen: 'GVBM', themVai: true, trangThai: 'dang', nguoi: m.tenGv.get(v.userId) ?? null,
    ids: [v.userId], pt: v.giaoTay ? [v.userId] : [], han: v.lenhEm.filter(([l, , h]) => lenh.has(l) && h).map(([, , h]) => h).sort()[0] ?? null, cungLuc: true, chiTiet: lenh.size > 1 ? `${new Set(v.lenhEm.filter(([l]) => lenh.has(l)).map(([, e]) => e)).size} HV chưa ghi` : 'Chưa ghi', viec: { loai: 'ban_giao_mon', id: v.lopId, mon: v.mon } }));
  if (!cua.length && canMon) ra.push(buoc({ khoa: 'ban_giao_mon', ten: 'Bàn giao môn', vaiTen: 'GVBM', themVai: true, trangThai: 'xong', cungLuc: true }));
  return ra;
}

/**
 * A17 (03-nang-cap #17): tuyến MỘT em có bước con Bàn giao môn như tuyến lô — bước cha "GVCN bàn giao" (x/y việc con xong), con "GVCN bàn giao chung" + từng môn
 * của em (lọc theo em). `m` = `docMon` dùng chung với tuyến lô trong cùng lần dựng (`dungLoTho`) — không câu mới mỗi em.
 */
function themMon(t: TuyenNoi, m: ReturnType<typeof docMon>): void {
  const i = t.buoc.findIndex((b) => b.khoa === 'ban_giao');
  if (i < 0 || !t.hanGvbm || !t.em || !t.lop || t.buoc[i].trangThai === 'bo') return;   // N255: lệnh bị thay — việc môn của em là của lệnh sau
  const bg = t.buoc[i];
  const monB = buocMon(m, t.lop.id, new Set([Number(t.khoa)]), true);
  const con = [{ ...bg, ten: 'GVCN bàn giao chung', cha: 'ban_giao_nhom' }, ...monB.map((b) => ({ ...b, cha: 'ban_giao_nhom' }))];
  const xong = con.filter((b) => b.trangThai === 'xong' || b.trangThai === 'bo').length;
  t.buoc.splice(i, 1, { ...bg, khoa: 'ban_giao_nhom', ten: BUOC_CL.gvcn, trangThai: xong === con.length ? 'xong' : 'dang', chiTiet: `${xong}/${con.length} việc con xong`,
    han: con.filter((b) => b.trangThai === 'dang').map((b) => b.han).filter((h): h is string => !!h).sort()[0] ?? null, ngay: xong === con.length ? bg.ngay : null }, ...con);
}

/** N286: vai người ra quyết định ở chi nhánh lớp nguồn (bí danh `l`, `cn`) — Head / GĐCN trước, rồi CX, Lead TVV, Admin, TVV; không còn vai → mặc định "Head" của `tenBuocTuyen`. */
const VAI_RA_LENH_SQL = `(SELECT CASE vr.key WHEN 'branch_director' THEN 'GĐCN' WHEN 'cx' THEN 'CX' WHEN 'lead_consultant' THEN 'Lead TVV' WHEN 'office_admin' THEN 'Admin' WHEN 'consultant' THEN 'TVV' ELSE 'Head' END
    FROM user_roles vu JOIN roles vr ON vr.id = vu.role_id WHERE vu.user_id = l.nguoi_ra_lenh AND vu.status = 'active' AND (vu.branch_id IS NULL OR vu.branch_id = cn.branch_id)
     AND vr.key IN ('system_admin', 'manager', 'branch_director', 'cx', 'lead_consultant', 'office_admin', 'consultant')
    ORDER BY INSTR('system_admin manager branch_director cx lead_consultant office_admin consultant', vr.key) LIMIT 1)`;
/** Chuyển lớp (khoá = lệnh): Lệnh → [Bàn giao · Trao đổi với PH · Nhận thông tin, cùng lúc] → Vào lớp mới (máy, không chờ ba việc kia). */
/** `theoLo`: `ids` = lệnh neo của khung — dựng MỌI lệnh cùng lô trong CÙNG câu (`neo` của từng tuyến em), không câu đọc lô riêng. */
function dungChuyenLop(ids: number[], homNay: string, theoLo = false): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT l.id, l.lop_nguon_id, l.lop_dich_id, l.tuan_bat_dau, l.trang_thai, l.huong, l.nguoi_ra_lenh, l.ngay_ra_lenh, l.tao_luc, l.han_gvcn, l.xac_nhan_boi, l.xac_nhan_luc,
            nu.full_name AS ra_ten, ${VAI_RA_LENH_SQL} AS ra_vai, ${LENH_TU_DUYET_SQL('l')} AS tu_duyet, xu.full_name AS xn_ten, cn.code AS nguon, cn.branch_id AS nguon_cn, cd.code AS dich, ${GV_CHINH_SQL('l.lop_nguon_id')} AS gv_nguon,
            ${emCot()}, ${BAO_PH_JSON(`b.lenh_chuyen_id = l.id OR (l.trang_thai != 'huy' AND b.student_id = l.student_id AND b.trang_thai = 'xong' AND ${LENH_BAO_PH_SQL('b')} = l.id)`)} AS bp, ${NHAN_TIN_JSON('d.lenh_id = l.id')} AS nt,
            /* LPB-1 (N73 ⑤): khung Bàn giao (GVCN, lớp nguồn) đã giao — người được giao (còn hiệu lực) + hạn đặt tay; cùng câu.
               N287: ô 4 = người được giao của đợt đã xong phiếu này (dòng khung theo LỚP, đợt mới đặt lại tao_luc, đợt sau không tính cho phiếu cũ). */
            (SELECT json_array(CASE WHEN k.trang_thai = 'mo' AND ${CON_LAM('k.phu_trach_id')} THEN k.phu_trach_id END, ku.full_name, CASE WHEN k.trang_thai = 'mo' THEN ${HAN_TAY_BG_SQL('ban_giao', 'k', 'l')} END,
                CASE WHEN k.tao_luc <= l.xac_nhan_luc THEN k.phu_trach_id END) FROM viec_ban_giao k
              LEFT JOIN users ku ON ku.id = k.phu_trach_id WHERE k.id = l.lop_nguon_id AND k.trang_thai != 'bo') AS kbg, l.han_gvbm, ${LENH_BI_THAY_SQL('l')} AS bi_thay, ${LENH_TRUOC_QUAY_LAI_SQL('l')} AS truoc_ql,
            /* Đợt 63d: người dừng cả tuyến → phiếu chưa xác nhận về "không bàn giao" (dungTuyen.ts); tuyến vẫn còn bước, "Đã bỏ" (N251). */
            CASE WHEN l.han_gvcn IS NULL AND l.han_gvbm IS NOT NULL THEN EXISTS (SELECT 1 FROM tasks k WHERE k.tuyen_loai = 'chuyen_lop' AND k.progress = 'stopped' AND k.tuyen_khoa IN ${LO_LENH_SQL('l.id')}) END AS dung,
            ${theoLo ? `CASE WHEN l.trang_thai = 'huy' THEN (SELECT json_group_array(c_.id) FROM tasks k JOIN tasks c_ ON c_.parent_task_id = k.id JOIN task_students e_ ON e_.task_id = c_.id AND e_.student_id = l.student_id
                WHERE k.tuyen_loai = 'chuyen_lop' AND k.tuyen_khoa IN ${LO_LENH_SQL('l.id')} AND c_.title LIKE '${DAU_ADMIN}%' AND c_.progress IN ('done', 'stopped') AND NOT EXISTS (SELECT 1 FROM task_students z_
                  JOIN lenh_chuyen_lop o_ ON o_.student_id = z_.student_id AND o_.lop_nguon_id = l.lop_nguon_id AND o_.ngay_ra_lenh = l.ngay_ra_lenh AND o_.trang_thai != 'huy' WHERE z_.task_id = c_.id)) END` : 'NULL'} AS con_bo,
            ${theoLo ? `(SELECT MIN(x.id) FROM lenh_chuyen_lop x WHERE x.id IN (SELECT value FROM json_each(?1)) AND x.lop_nguon_id = l.lop_nguon_id AND x.ngay_ra_lenh = l.ngay_ra_lenh)` : 'NULL'} AS neo
       FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id LEFT JOIN users tv ON tv.id = s.consultant_user_id LEFT JOIN users nu ON nu.id = l.nguoi_ra_lenh
       LEFT JOIN users xu ON xu.id = l.xac_nhan_boi JOIN classes cn ON cn.id = l.lop_nguon_id LEFT JOIN classes cd ON cd.id = l.lop_dich_id
      WHERE l.id IN ${theoLo ? `(SELECT y.id FROM lenh_chuyen_lop x JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh
        WHERE x.id IN (SELECT value FROM json_each(?1))) ORDER BY l.id` : '(SELECT value FROM json_each(?1))'}`,
  ).all(JSON.stringify(ids), homNay) as any[];
  return rows.map((r) => {
    const chinh = chinhTuyen(r.gv_nguon, r.nguon_cn ?? null);   // N73 ④: cùng quy tắc với nơi ghi người theo dõi (lienPhongBan), đọc trong câu dựng tuyến
    const t: TuyenNoi = { loai: 'chuyen_lop', khoa: String(r.id), tieuDe: `Chuyển lớp · ${r.nguon}${r.dich ? ` → ${r.dich}` : ''}`, em: { id: r.sid, ten: r.em_ten, lop: r.lop ?? null },
      chiXem: !!r.archived_at, buoc: [], luc: r.tao_luc, tvv: r.tvv ?? null, cn: r.cn ?? null, lop: { id: r.lop_nguon_id, code: r.nguon }, chinh, lo: `${r.lop_nguon_id}:${r.ngay_ra_lenh}`, dich: r.dich ?? null, neo: r.neo ?? undefined, conBo: JSON.parse(r.con_bo ?? '[]'), hanGvbm: r.han_gvbm ?? null };
    const huy = r.trang_thai === 'huy';
    t.buoc.push(buoc({ khoa: 'lenh', ten: 'Quyết định chuyển lớp', trangThai: huy ? 'bo' : 'xong', chiTiet: huy ? 'Đã huỷ' : r.tu_duyet ? 'Tự duyệt · quá hạn' : null, nguoi: r.tu_duyet ? null : r.ra_ten ?? null,
      vaiTen: (!r.tu_duyet && r.ra_vai) || undefined, ngay: r.ngay_ra_lenh, ids: [r.nguoi_ra_lenh], lam: r.tu_duyet ? [] : [r.nguoi_ra_lenh] }));
    if (r.han_gvcn && !huy && coPhieu(r.huong)) {   // N128 ①: bảo lưu không bàn giao
      const kb = r.kbg ? (JSON.parse(r.kbg) as [number | null, string | null, string | null, number | null]) : null;
      const gv = kb?.[0] ? [kb[0]] : chinh ? [chinh.id] : [];
      const viec: ViecBuoc = { loai: 'ban_giao', id: r.lop_nguon_id, lenh: r.id };
      t.buoc.push(r.xac_nhan_boi
        ? buoc({ khoa: 'ban_giao', ten: 'Bàn giao', trangThai: 'xong', nguoi: r.xn_ten ?? null, ...moc(r.xac_nhan_luc), ids: [r.xac_nhan_boi], lam: [r.xac_nhan_boi], pt: kb?.[3] ? [kb[3]] : [], cungLuc: true, viec })
        /* N255: lệnh sau cùng lớp nguồn đã thay → không còn việc Bàn giao ở lệnh này (bàn giao theo lệnh sau). */
        : r.bi_thay ? buoc({ khoa: 'ban_giao', ten: t.hanGvbm ? BUOC_CL.gvcn : 'Bàn giao', trangThai: 'bo', chiTiet: 'Theo quyết định sau', cungLuc: true })
        : r.truoc_ql ? buoc({ khoa: 'ban_giao', ten: 'Bàn giao', trangThai: 'bo', chiTiet: 'HV nghỉ rồi quay lại', cungLuc: true })
        : buoc({ khoa: 'ban_giao', ten: 'Bàn giao', trangThai: 'dang', nguoi: kb?.[0] ? kb[1] ?? null : chinh?.ten ?? null, ids: gv, pt: kb?.[0] ? gv : [], han: kb?.[2] ?? r.han_gvcn, cungLuc: true, viec }));
    }
    if (r.dung && !huy && coPhieu(r.huong)) t.buoc.push(buoc({ khoa: 'ban_giao', ten: BUOC_CL.gvcn, trangThai: 'bo', chiTiet: 'Việc chính đã dừng', nguoi: chinh?.ten ?? null, cungLuc: true }));
    ds(r.bp).forEach((b, i) => t.buoc.push(...buocBaoPh(t, b, homNay, { khoa: `bao_ph:${b.id}`, ten: i ? 'Báo lại PH' : BUOC_CL.tvv, tvvTen: r.tvv_ten ?? null }).map((x) => Object.assign(x, { cungLuc: true }))));
    for (const n of ds(r.nt)) t.buoc.push(buocNhanTin(n, `nhan_tin:${n.id}`));
    if (r.lop_dich_id && !huy) {
      t.buoc.push(r.trang_thai === 'da_chuyen'
        ? buoc({ khoa: 'vao_lop', ten: 'Vào lớp mới', trangThai: 'xong', chiTiet: 'Hệ thống tự chuyển', ngay: r.tuan_bat_dau })
        : buoc({ khoa: 'vao_lop', ten: 'Vào lớp mới', trangThai: 'cho', chiTiet: `${tuanLich(r.tuan_bat_dau, homNay)} · hệ thống tự chuyển` }));
    }
    return t;
  });
}

/**
 * N204 H1 + H3 (chủ SP 11/12): tuyến KHUNG một lần chuyển (khoá = lệnh neo; lô = mọi lệnh cùng lớp nguồn × ngày ra lệnh): Quyết định → [GVCN Bàn giao ·
 * GVBM Bàn giao môn · TVV Trao đổi với PH · BPXL Nhận thông tin, cùng lúc] → Vào lớp mới. Dựng từ tuyến từng em (`dungChuyenLop`, MỘT câu cho mọi lô) rồi gộp bước:
 * Bàn giao GVCN một bước (lớp nguồn) · Trao đổi với PH một bước mỗi người giữ · Nhận thông tin một bước mỗi việc (lớp đích) · Bàn giao môn một bước mỗi (GV, môn)
 * (`viecBanGiao` của lớp nguồn — cùng hàm /my-work, lọc em của lô). Câu: lô (1) + tuyến em (1) + việc bàn giao (của hàm đó) + tên GVBM (khi có).
 */
function dungChuyenLopLo(ids: number[], emLo: TuyenNoi[], mon_: ReturnType<typeof docMon> | null): TuyenNoi[] {
  if (!ids.length) return [];
  return ids.flatMap((neo) => {
    const ts = emLo.filter((t) => t.neo === neo);
    if (!ts.length) return [];
    const con = ts.filter((t) => t.buoc[0]?.trangThai !== 'bo');   // lệnh chưa huỷ
    const g = con[0] ?? ts[0];
    /* N219 A3 (mục 6): số HV, lớp đến cùng tập với tên khung (`lenhDemHv`: lệnh chưa huỷ có Bàn giao = tuyến có bước Bàn giao). Lô không còn ai (khung đã dừng) → lệnh chưa huỷ. */
    const coBg = con.filter((x) => x.buoc.some((b) => b.khoa === 'ban_giao')), dem = coBg.length ? coBg : con, soHv = dem.length;
    const dich = [...new Set(dem.map((t) => t.dich).filter((d): d is string => !!d))];
    const t: TuyenNoi = { ...g, loai: 'chuyen_lop_lo', khoa: String(neo), em: null, chiXem: false, buoc: [], lo: undefined, dich: null, tvv: null, conBo: coBg.length ? [...new Set(ts.flatMap((x) => x.conBo ?? []))] : [],
      tieuDe: `Chuyển lớp · ${g.lop!.code}${dich.length ? ` → ${dich.length > 2 ? `${dich.length} lớp` : dich.join(', ')}` : ''} · ${soHv} HV` };
    const tat = con.flatMap((x) => x.buoc);
    const gop = (bs: BuocNoi[], o: Partial<BuocNoi> & { khoa: string }): BuocNoi => {
      const mo = bs.filter((b) => b.trangThai === 'dang' || b.trangThai === 'tam_dung');
      const xong = bs.filter((b) => b.trangThai === 'xong');
      const dau = mo[0] ?? xong.at(-1) ?? bs[0];
      return { ...dau, trangThai: mo.length ? (mo.every((b) => b.trangThai === 'tam_dung') ? 'tam_dung' : 'dang') : xong.length ? 'xong' : 'bo',
        chiTiet: bs.length > 1 ? `${xong.length}/${bs.length} HV xong` : dau.chiTiet, nguoi: tenGop(mo.length ? mo.map((b) => b.nguoi) : [dau.nguoi]),
        ngay: mo.length ? null : xong.map((b) => b.ngay ?? '').sort().at(-1) || dau.ngay, han: mo.map((b) => b.han).filter((h): h is string => !!h).sort()[0] ?? null,
        ids: [...new Set(bs.flatMap((b) => b.ids))], lam: [...new Set(bs.flatMap((b) => b.lam))], pt: [...new Set(bs.flatMap((b) => b.pt))], nd: null, docRieng: undefined, toi: undefined, nhanNd: undefined, cha: null, ...o };
    };
    const theo = (loc: (b: BuocNoi) => boolean, khoa: (b: BuocNoi) => string) => {
      const m = new Map<string, BuocNoi[]>();
      for (const b of tat.filter(loc)) (m.get(khoa(b)) ?? m.set(khoa(b), []).get(khoa(b))!).push(b);
      return m;
    };
    const lenh = ts.flatMap((x) => x.buoc.filter((b) => b.khoa === 'lenh'));
    t.buoc.push(gop(lenh, { khoa: 'lenh', trangThai: con.length ? 'xong' : 'bo', chiTiet: con.length ? `${soHv} HV` : 'Đã huỷ', han: null }));
    const bg = tat.filter((b) => b.khoa === 'ban_giao');
    /* H3: Bàn giao môn — việc GVBM còn mở có em của lô; hết việc mở mà lô cần bàn giao môn (`han_gvbm`) → một bước xong. */
    /* N255: em có lệnh đã bị lệnh sau thay (bước Bàn giao 'bo') không tính — việc GVBM của em là của lệnh sau, không thuộc khung này. */
    const conBg = con.filter((x) => !x.buoc.some((b) => b.khoa === 'ban_giao' && b.trangThai === 'bo'));
    const lenhBg = new Set(conBg.map((x) => Number(x.khoa)));
    const monB = mon_ && lenhBg.size ? buocMon(mon_, g.lop!.id, lenhBg, bg.length > 0 && conBg.some((x) => x.hanGvbm)) : [];
    /* Chủ SP 17/12: Bàn giao là MỘT bước (GVCN phụ trách); bàn giao chung (GVCN) + bàn giao từng môn (GVBM) là bước con của nó (`cha`, vẫn trong dải cùng lúc). */
    if (bg.length) {
      const chung = gop(bg, { khoa: 'ban_giao', cungLuc: true });
      if (!monB.length) t.buoc.push(chung);
      else {
        const conB = [{ ...chung, ten: 'GVCN bàn giao chung', cha: 'ban_giao_nhom' }, ...monB.map((b) => ({ ...b, cha: 'ban_giao_nhom' }))];
        const xongC = conB.filter((b) => b.trangThai === 'xong' || b.trangThai === 'bo');
        t.buoc.push({ ...gop(conB, { khoa: 'ban_giao_nhom', cungLuc: true, ten: BUOC_CL.gvcn, nguoi: chung.nguoi, ids: chung.ids, lam: chung.lam, pt: chung.pt, viec: chung.viec }),
          chiTiet: `${xongC.length}/${conB.length} việc con xong` }, ...conB);
      }
    }
    /* Trao đổi với PH: một bước mỗi người giữ (dòng /my-work gộp theo người); chỉ bước chính của việc (không dòng "Chưa liên hệ được" lần trước). */
    for (const [, bs] of theo((b) => /^bao_ph:\d+$/.test(b.khoa), (b) => `${b.ten}|${b.toi?.length === 0 ? b.nguoi : b.ids[0] ?? b.nguoi}`)) t.buoc.push(gop(bs, { khoa: `bao_ph:${bs[0].viec!.id}`, cungLuc: true, ...(bs[0].toi?.length === 0 ? { toi: [] } : {}), viec: { ...bs[0].viec!, cung: bs.map((b) => b.viec!.id) } }));
    /* K2-10 (rà 16/12): nhiều bước Nhận thông tin (mỗi lớp đích một việc) → chi tiết "→ {lớp đích}" để phân biệt (tên giữ nguyên — bảng vai / tên bước). */
    const nt = [...theo((b) => b.khoa.startsWith('nhan_tin:'), (b) => b.khoa).values()];
    /* N240: việc gộp nhiều lớp đích → mọi lớp đích của em có bước đó. */
    const dichNt = (khoa: string) => [...new Set(con.filter((x) => x.buoc.some((b) => b.khoa === khoa)).map((x) => x.dich).filter((d): d is string => !!d))];
    /* Chủ SP 17/12: các lớp đích cùng MỘT BPXL → một bước (chi tiết "→ lớp A, lớp B"); mở bước = việc đầu (mỗi lớp đích vẫn một việc ở Công việc — [XM] PR-20b). */
    const theoNguoi = new Map<string, BuocNoi[][]>();
    for (const bs of nt) { const k = String(bs[0].ids[0] ?? bs[0].nguoi ?? bs[0].khoa); (theoNguoi.get(k) ?? theoNguoi.set(k, []).get(k)!).push(bs); }
    for (const nhom of theoNguoi.values()) {
      const dau = nhom[0][0];
      const dsDich = [...new Set(nhom.flatMap((bs) => dichNt(bs[0].khoa)))];
      const d = theoNguoi.size > 1 || dsDich.length > 1 ? dsDich.join(', ') : '';
      t.buoc.push(nhom.length > 1 ? { ...gop(nhom.map((bs) => bs[0]), { khoa: dau.khoa, viec: { ...dau.viec!, cung: nhom.map((bs) => bs[0].viec!.id) } }), ...(d ? { chiTiet: `→ ${d}` } : {}) }
        : { ...dau, ...(d && !dau.chiTiet ? { chiTiet: `→ ${d}` } : {}) });
    }
    const vao = dem.flatMap((x) => x.buoc.filter((b) => b.khoa === 'vao_lop'));
    if (vao.length) t.buoc.push(gop(vao, { khoa: 'vao_lop', trangThai: vao.every((b) => b.trangThai === 'xong') ? 'xong' : 'cho',
      chiTiet: vao.every((b) => b.trangThai === 'xong') ? 'Hệ thống tự chuyển' : vao.find((b) => b.trangThai === 'cho')!.chiTiet, han: null }));
    return [t];
  });
}

/** Đổi GV (khoá = việc Nhận thông tin · Đổi GV, một lần lưu × lớp): Lưu phân công → [Bàn giao (GV cũ) · Nhận thông tin, cùng lúc]. */
function dungDoiGv(ids: number[], homNay: string): TuyenNoi[] {
  if (!ids.length) return [];
  const rows = db().prepare(
    `SELECT v.id, v.class_id, c.code, c.branch_id AS cn, v.tao_boi, tu.full_name AS tao_ten, v.tao_luc, ${GV_CHINH_SQL('v.class_id')} AS gv, ${NHAN_TIN_JSON('d.viec_id = v.id')} AS nt,
            json((SELECT json_group_array(json_object('id', bg.id, 'tt', bg.trang_thai, 'pt', bg.phu_trach_id, 'lam', COALESCE(CASE WHEN ${CON_LAM('bg.phu_trach_id')} THEN bg.phu_trach_id END, bg.nguoi_lam),
              'lamTen', lu.full_name, 'han', COALESCE(bg.han_chon, bg.han), 'xongBoi', bg.xong_boi, 'xongTen', bx.full_name,
              'xongLuc', bg.xong_luc)) FROM ban_giao_gv bg   -- LPB-1 (N73 ⑤): người được giao (còn hiệu lực) thắng người viết theo luật; hạn đặt tay
              LEFT JOIN users lu ON lu.id = COALESCE(CASE WHEN ${CON_LAM('bg.phu_trach_id')} THEN bg.phu_trach_id END, bg.nguoi_lam) LEFT JOIN users bx ON bx.id = bg.xong_boi
              WHERE bg.id IN (SELECT m.ban_giao_id FROM ban_giao_gv_mon m JOIN viec_nhan_tin_dong d ON d.doi_id = m.doi_id WHERE d.viec_id = v.id))) AS bg
       FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id LEFT JOIN users tu ON tu.id = v.tao_boi
      WHERE v.id IN (SELECT value FROM json_each(?1)) AND v.loai = 'doi_gv'`,
  ).all(JSON.stringify(ids), homNay) as any[];
  return rows.map((r) => {
    const chinh = chinhTuyen(r.gv, r.cn ?? null);
    const t: TuyenNoi = { loai: 'doi_gv', khoa: String(r.id), tieuDe: `Đổi GV · ${r.code}`, em: null, chiXem: false, buoc: [], luc: r.tao_luc, tvv: null, cn: r.cn ?? null,
      lop: { id: r.class_id, code: r.code }, chinh };
    t.buoc.push(buoc({ khoa: 'luu', ten: 'Lưu phân công', trangThai: 'xong', nguoi: r.tao_ten ?? null, ...moc(r.tao_luc), ids: r.tao_boi ? [r.tao_boi] : [], lam: r.tao_boi ? [r.tao_boi] : [] }));
    for (const b of ds(r.bg)) {
      const giu = b.lam ? { ids: [b.lam], nguoi: b.lamTen ?? null, vai: false } : theoVai(head(t.cn), 'Head chi nhánh');
      const viec: ViecBuoc = { loai: 'ban_giao_gv', id: b.id };
      const pt: number[] = b.pt ? [b.pt] : [];
      t.buoc.push(b.tt === 'xong'
        ? buoc({ khoa: `ban_giao:${b.id}`, ten: 'Bàn giao', trangThai: 'xong', nguoi: b.xongTen ?? null, ...moc(b.xongLuc), ids: b.xongBoi ? [b.xongBoi] : [], lam: b.xongBoi ? [b.xongBoi] : [], pt, cungLuc: true, viec })
        : b.tt === 'huy' ? buoc({ khoa: `ban_giao:${b.id}`, ten: 'Bàn giao', trangThai: 'bo', chiTiet: 'Đã huỷ', cungLuc: true })
          : buoc({ khoa: `ban_giao:${b.id}`, ten: 'Bàn giao', trangThai: 'dang', ...giu, pt, han: b.han ?? null, cungLuc: true, viec }));
    }
    for (const n of ds(r.nt)) t.buoc.push(buocNhanTin(n, `nhan_tin:${n.id}`));
    return t;
  });
}

/* ---------------------------------------------------------------- quyền (C3) + xuất */

/**
 * PTA rà #2231 P1-1, N287 (chủ SP 20/12): quyền THEO TUYẾN (có mặt ở bước, theo dõi việc N58, đọc nội dung riêng của bước) chỉ khi người xem CÒN vai đang hiệu lực.
 * Người được CHỌN TAY (phụ trách bước / việc chính, thêm tay, "@"): vai ở BẤT KÌ chi nhánh nào. Người từng làm bước, theo dõi theo vai: còn vai ở chi nhánh của tuyến (`oCn`). `p.grants` chỉ chứa vai `active` (đọc lại mỗi request) →
 * 0 câu SQL; tài khoản khoá / xoá không có phiên. Quyền xem Ý thức em (`xemYThucHv`) đi đường quyền sẵn có, không qua cổng này.
 */
const conVaiO = (p: Principal) => p.grants.length > 0;
const oCn = (p: Principal, cn: number | null) => p.grants.some((g) => g.branchId === null || g.branchId === cn);
/** Giữ / làm / nhận một bước: được giao tay → chi nhánh nào cũng được; còn lại → còn vai ở chi nhánh của tuyến. */
const giuBuoc = (p: Principal, t: TuyenNoi, b: Pick<BuocNoi, 'pt' | 'ids'>) => b.pt.includes(p.userId) || (b.ids.includes(p.userId) && oCn(p, t.cn));

/** Dòng theo dõi do máy thêm vì được giao việc con (N287 ④): `luc` trùng giờ tạo / giờ đổi người của một việc con. Thêm tay / "@" sau đó đổi `luc` (`LEN_TAY_SQL`). `d` = bí danh `viec_theo_doi`. */
export function VE_CON_SQL(d: string): string {
  return `(${d}.nguon = 'tay' AND EXISTS (SELECT 1 FROM tasks c WHERE c.cha_loai = ${d}.loai AND c.cha_id = ${d}.ref_id
      AND (c.created_at = ${d}.luc OR EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = c.id AND h.field = 'assignee_user_id' AND h.created_at = ${d}.luc))))`;
}
/** Đuôi câu thêm người theo dõi TAY: đang theo dõi chỉ vì việc con → thành thêm tay; dòng khác giữ nguyên. */
export function LEN_TAY_SQL(): string {
  return `ON CONFLICT(loai, ref_id, user_id) DO UPDATE SET nguon = excluded.nguon, them_boi = excluded.them_boi, luc = excluded.luc WHERE excluded.nguon IN ('tay', 'tag') AND ${VE_CON_SQL('viec_theo_doi')}`;
}
/** Việc người xem theo dõi (N58, `viec_theo_doi`) — MỘT câu mỗi request; khoá `loai:ref_id` → 1 = thêm tay / được nhắc, 0 = theo vai,
 *  2 = máy thêm vì được giao việc con (N287 ④ `themTheoDoiChinh`: `luc` = giờ tạo / giờ đổi người của việc con, như `goTheoDoiChinh`). */
const THEO_DOI_CUA = `SELECT d.loai || ':' || d.ref_id AS k, CASE WHEN d.nguon NOT IN ('tay', 'tag') THEN 0 WHEN ${VE_CON_SQL('d')} THEN 2 ELSE 1 END AS tay
    FROM viec_theo_doi d WHERE d.user_id = ?1 AND d.loai != 'van_hanh'
  UNION ALL SELECT 'giu:' || attempt_id, 1 FROM viec_sos_cha WHERE phu_trach_id = ?1`;   // `giu:` (N287) = việc chính SOS giao cho người xem, cả đã xong
const theoDoiCua = (p: Principal, doc = () => db().prepare(THEO_DOI_CUA).all(p.userId) as { k: string; tay: number }[]): Map<string, number> =>
  nho(`tuyen:td:${p.userId}`, () => new Map(doc().map((r) => [r.k, r.tay])));
/** N287: như `THEO_DOI_CON` (giaoViec.ts) — thêm tay / được nhắc: theo dõi ở đâu cũng được; nguồn theo vai: còn vai ở chi nhánh `cn` của tuyến. Chỉ dùng sau cổng `conVaiO`. `boCon`: không tính theo dõi chỉ vì được giao việc con. */
const theoDoiCon = (p: Principal, cn: number | null, khoa: string, boCon = false): boolean => {
  const tay = theoDoiCua(p).get(khoa);
  return tay !== undefined && !(boCon && tay === 2) && (!!tay || oCn(p, cn));
};

/** Người xem theo dõi việc này chỉ vì được giao việc con của nó (N287 ④). */
export const theoDoiVeCon = (p: Principal, loai: string, id: number): boolean => theoDoiCua(p).get(`${loai}:${id}`) === 2;

/** Có mặt trong tuyến: giữ / làm / nhận một bước (bước ○ giữ theo VAI cả chi nhánh không tính — P2-6) hoặc theo dõi việc N58 của tuyến; còn vai. */
const coMat = (p: Principal, t: TuyenNoi, boCon = false) => conVaiO(p)
  && (t.chinh?.id === p.userId || t.buoc.some((b) => (giuBuoc(p, t, b) && !(b.vai && b.trangThai === 'cho'))
    /* Rà PTA #2266 P2-1: theo dõi việc Nhận thông tin (cả lớp đích, nhiều em) KHÔNG cho thấy tuyến từng em — chỉ người giữ / làm bước / phụ trách chính của chính em đó. */
    || (b.viec && b.viec.loai !== 'nhan_tin' && theoDoiCon(p, t.cn, `${b.viec.loai}:${b.viec.id}`, boCon))))
    /* PR SOS-chính: theo dõi việc chính "SOS · {HV}" = có mặt trong tuyến Phối hợp của lượt đó. */
    || (conVaiO(p) && t.loai === 'phoi_hop' && (theoDoiCon(p, t.cn, `sos:${t.khoa}`, boCon) || theoDoiCua(p).has(`giu:${t.khoa}`)));
/** C3: khung tuyến — xem được Ý thức em (quyền sẵn có) hoặc có mặt trong tuyến (BPXL chỉ khi có mặt). */
/* LPB-0: tuyến của lớp (Đổi GV) — người xem được lớp (Head / GV lớp / BPXL) thấy khung. */
/* Rà chặn 03/12 (Playwright theo vai): Lead BPXL / BPXL mở việc "Nhận thông tin · Chuyển lớp" của mình → tuyến 404 (không xem Ý thức em, không đứng
   trong bước). Tuyến Chuyển lớp: BPXL thấy khung như tuyến của lớp (N57 / N118: việc BPXL ở Công việc; nội dung Ý thức trong bước vẫn theo `xemYThucHv`). */
const xemKhung = (p: Principal, t: TuyenNoi, boCon = false) => (t.em ? xemYThucHv(p, t.em.id) || (t.loai === 'chuyen_lop' && p.roleKeys.includes('scheduler'))
  : !!t.lop && (can(p, PERMISSIONS.STUDENT_VIEW, { classId: t.lop.id }) || p.roleKeys.includes('scheduler')))
  || coMat(p, t, boCon)
  /* Lỗi cẩm nang 03/12 (#2606 lệch 3, N118): Lead BPXL làm Xếp lịch họp của BPXL khác trên CÙNG form (N88) — thấy khung tuyến có bước Xếp lịch họp như BPXL giữ bước. */
  || (laLeadBpxl(p) && t.buoc.some((b) => b.viec?.loai === 'meeting' && b.khoa.endsWith(':xep_lich')));

/** Rà PTA #3225: thấy khung CHỈ nhờ được giao việc con (N137; kể cả dòng theo dõi máy thêm theo việc con, N287 ④) — GV ngoài lớp, BPXL… — không đọc mức xử lý, số vi phạm, chi tiết bước, chữ của việc chính. Có bước thật / xem được HV → không dính (N267). */
const chiNhoCon = (p: Principal, t: TuyenNoi): boolean => !xemKhung(p, { ...t, buoc: t.buoc.filter(khongPhaiCon) }, true);
/** PR-C (N293): người ngoài phạm vi HV chỉ giữ phần Xếp lịch họp (BPXL, Lead BPXL) — khung tuyến không mang tên / số vi phạm, bậc, chữ GVCN, Case. */
const chiXepLich = (p: Principal, t: TuyenNoi): boolean => {
  if (!t.em || xemYThucHv(p, t.em.id)) return false;
  const lich = (b: BuocNoi) => b.viec?.loai === 'meeting' && b.khoa.endsWith(':xep_lich');
  const cuaToi = t.buoc.filter((b) => b.ids.includes(p.userId) || b.pt.includes(p.userId));
  return cuaToi.every((b) => lich(b) || !khongPhaiCon(b)) && (cuaToi.some(lich) || (laLeadBpxl(p) && t.buoc.some(lich)));
};
const VIEC_Y_THUC: ReadonlySet<string> = new Set(['xu_ly', 'da_thuc_hien', 'tra_lai']);
function xuat(p: Principal, t: TuyenNoi): Tuyen {
  const kin = chiNhoCon(p, t);
  const kinVp = t.loai === 'vi_pham' && (kin || chiXepLich(p, t));
  const xemEm = t.em ? xemYThucHv(p, t.em.id) : false;
  const hd = conVaiO(p);
  /* Đợt 42a: BPXL, Lead BPXL thấy bước "Đã bỏ" / chờ duyệt bỏ, không nhận lý do, ở mọi đường đọc tuyến. */
  const kinLyDo = t.loai === 'phoi_hop' && !!t.em && chiQuaBpxl(p, t.em.id);
  /* T4 (TB-5): bước mở thẳng panel việc khi người xem qua cổng đọc của panel (`requireDoc`, Bàn giao). N152 (chủ SP 07/12): người xem được tuyến mà không đọc
     được việc người khác (BPXL — N57 / N63 ⑤) vẫn bấm được bước → panel CHỈ ĐỌC qua tuyến (`xem`, `xemViecQuaTuyen`) — không còn bước người khác là chữ thường.
     0 câu với người đọc hết; BPXL thêm tối đa một câu theo dõi (nhớ theo request). */
  const docHet = xemEm || vaiQuanLy(p, t.cn) || (!t.em && !!t.lop && can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId: t.lop.id }));
  /* N269 ③ (chủ SP 18/12): việc Ý thức (Xử lý · Đã thực hiện · Trả lại) — người chỉ XEM được HV (TVV, GV bộ môn) mở panel chỉ đọc (N152), không panel có nút làm.
     Ai làm được (GVCN / Head — `canManageDiscipline`; người giữ / đã làm bước — `ids` / `lam`) giữ panel thường. Quyền ghi máy chủ không đổi. */
  let chiXemYt: boolean | undefined;   // tính khi gặp bước Ý thức đầu tiên (tuyến không có bước Ý thức: 0 lần hỏi quyền)
  const chiXem = () => (chiXemYt ??= !!t.em && xemEm && !vaiQuanLyLam(p, t.cn) && !quanYThucNho(p, t.em.id));
  /* N295 ㉖: GVCN lớp sắp vào xem được hồ sơ HV nhưng chưa đọc được phiếu Bàn giao của lớp nguồn → bước đó mở panel chỉ đọc như trước. */
  const kinPhieu = (b: BuocNoi) => b.viec!.loai === 'ban_giao' && xemEm && !teachesClass(p, b.viec!.id)
    && !!lopDenXem(p, t.em!.id) && !!chiXemLopDen(p, t.em!.id, studentCtx(t.em!.id).classId);   // người đang dạy lớp nguồn: 0 câu; `lopDenXem` trước: một câu cả request
  const viecMo = (b: BuocNoi): ViecBuoc | null => !b.viec ? null : b.viec.loai === 'mgmt' || (docHet && !(VIEC_Y_THUC.has(b.viec.loai) && chiXem()) && !kinPhieu(b)) || b.ids.includes(p.userId) || b.lam.includes(p.userId)
    || (b.viec.loai === 'nhan_tin' && p.roleKeys.includes('scheduler')) || (b.viec.loai === 'meeting' && b.khoa.endsWith(':xep_lich') && laLeadBpxl(p))
    || (hd && !kin && theoDoiCon(p, t.cn, `${b.viec.loai}:${b.viec.id}`)) ? b.viec
    : b.viec.loai === 'ban_giao_mon' ? null   // N204 H3: id = lớp nguồn, không phải việc lưu sẵn — không đường chỉ xem; người ngoài lớp thấy chữ
    : b.viec.loai === 'xu_ly_xong' ? null   // N278 ④: khung lần xử lý đọc theo quyền xem HV (`/y-thuc/xu-ly/:id`, như "Quay lại việc chính") — không đường chỉ xem
    : { ...b.viec, xem: `${t.loai}:${t.khoa}` };
  const tenRieng = tenGhiDeMap();   // N167: tên ghi đè của việc trong bước — 0 câu
  const tenB = (b: BuocNoi) => (kinVp && b.khoa === 'ghi' ? 'GV ghi vi phạm' : kin && khongPhaiCon(b) ? b.ten : (b.viec && tenRieng.get(`${b.viec.loai}:${b.viec.id}`)) || b.ten);
  const gioCua = gioBuocLo();   // N326
  const buocRa: BuocTuyen[] = t.buoc.map((b) => {
    const nd = b.nd?.trim() ? b.nd : '';
    const co = !!nd;
    const doc = xemEm || (hd && !(kin && khongPhaiCon(b)) && (b.docRieng ? b.docRieng(p) : giuBuoc(p, t, b)));
    const duoc = co && doc;
    const { ids: _i, lam: _l, pt: _p, nd: _n, docRieng: _d, vai: _v, luc: _c, them, nhanNd, ganTvv, ...goc } = b;
    const { toi: _t, ...goc2 } = goc as typeof goc & { toi?: number[] };
    return { ...goc2, ...(ganTvv && t.em && coTvvO(t.cn) && ((ganTvv === 'head' && can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: t.em.id })) || p.grants.some((g) => laVaiThat(g, 'lead_consultant') && g.branchId === t.cn)) ? { ganTvv: true as const } : {}), ten: tenB(b), ...(kin || (kinVp && b.viec?.loai !== 'meeting') ? { chiTiet: null } : kinLyDo && b.trangThai === 'bo' && b.chiTiet?.startsWith('Đã bỏ · ') ? { chiTiet: 'Đã bỏ' } : {}), viec: viecMo(b), ...gioCua(b), laToi: b.toi ? b.toi.includes(p.userId) : b.ids.includes(p.userId) && (b.trangThai === 'dang' || b.trangThai === 'tam_dung' || b.trangThai === 'cho' || b.lam.includes(p.userId)),
      coNoiDung: duoc, khongQuyen: co && !duoc, ...(duoc ? { noiDung: nd!, ...(nhanNd ? { nhanNd } : {}) } : {}), ...(them && doc && !(kinLyDo && them.choBo) ? { them } : {}) };   // S11: trường riêng cùng quyền đọc nội dung
  });
  const chinh = t.buoc.filter(khongPhaiCon);
  const moHet = chinh.filter((b) => b.trangThai === 'dang' || b.trangThai === 'tam_dung'), dangChay = moHet.filter((b) => !b.khongDem);
  const dang = dangChay.length ? dangChay : moHet;   // N434: bước chờ duyệt bỏ không tính là bước đang chạy, trừ khi chỉ còn nó
  const laCua = (b: BuocNoi) => (b.toi ?? b.ids).includes(p.userId);
  const cuaToi = dang.find(laCua);
  const dau = cuaToi ?? (dang.length === 1 ? dang[0] : null);
  const ketThuc = !chinh.some((b) => b.trangThai === 'dang' || b.trangThai === 'tam_dung' || b.trangThai === 'cho');
  return {
    loai: t.loai, khoa: t.khoa, tieuDe: kinVp ? 'Vi phạm' : t.tieuDe, em: t.em, lop: t.lop ?? null, phuTrachChinh: t.chinh?.ten ?? null, chiXem: t.chiXem, buoc: buocRa,
    ...(t.lanTruoc && xemEm ? { lanTruoc: t.lanTruoc } : {}),   // TUYEN-3: lần xử lý trước — người xem được Ý thức em (Head, GVCN…)
    ...demBuoc(t.buoc), soDang: dang.length,
    dangO: dau ? { ten: tenB(dau), nguoi: dau.nguoi, han: dau.han, ...gioCua(dau), viec: viecMo(dau), laToi: laCua(dau),
      ...(({ khongQuyen, ganTvv }) => ({ ...(khongQuyen ? { khongQuyen } : {}), ...(ganTvv ? { ganTvv } : {}) }))(buocRa[t.buoc.indexOf(dau)]) } : dang.length ? { ten: `${dang.length} bước cùng lúc`, nguoi: null, han: null } : null,
    ...(t.conBo?.length ? { conBo: t.conBo } : {}),
    ketThuc, ketThucLuc: ketThuc ? t.buoc.map((b) => b.ngay).filter((x): x is string => !!x).sort().at(-1) ?? null : null,
    ...(t.loai === 'vi_pham' && t.khoa.startsWith('em') ? { head: head(t.cn)[0]?.ten ?? null } : {}),
  };
}

/** Khoá tuyến `loai:khoa`. */
export type KhoaTuyen = { loai: LoaiTuyen; khoa: string };
export function docKhoaTuyen(loai: unknown, khoa: unknown): KhoaTuyen {
  const l = String(loai ?? '');
  const k = String(khoa ?? '');
  if (!(LOAI_TUYEN as readonly string[]).includes(l)) throw badRequest('Loại tuyến không hợp lệ.');
  if (!(/^[1-9]\d{0,9}$/.test(k) || (l === 'vi_pham' && /^em[1-9]\d{0,9}$/.test(k)))) throw badRequest('Tuyến không hợp lệ.');
  return { loai: l as LoaiTuyen, khoa: k };
}

/**
 * Tuyến Chuyển lớp từng em + tuyến lô: việc Bàn giao môn (`docMon`, ~5 câu) MỘT lần cho cả hai. A17 (bước môn trên tuyến MỘT em) chỉ khi mở một tuyến (`monEm`).
 * ponytail: Đang theo dõi / hồ sơ (nhiều tuyến) dựng tuyến em không bước môn — +5 câu · +200 dòng mỗi lần đọc danh sách; thêm khi chuỗi chấm ở đó cần đếm bước môn.
 */
function dungChuyenLopVaLo(em: number[], loIds: number[], homNay: string, mon: boolean, monEm: boolean): TuyenNoi[] {
  const emCl = dungChuyenLop(em, homNay);
  const emLo = loIds.length ? dungChuyenLop(loIds, homNay, true) : [];
  const canEm = monEm ? emCl.filter((t) => t.hanGvbm && t.buoc.some((b) => b.khoa === 'ban_giao')) : [];
  const m = mon && (canEm.length || emLo.length) ? docMon([...canEm, ...emLo].map((t) => t.lop!.id)) : null;
  if (m) for (const t of canEm) themMon(t, m);
  return [...emCl, ...dungChuyenLopLo(loIds, emLo, m)];
}
/** Dựng theo LÔ (thứ tự kết quả theo `keys`, khoá không có dữ liệu bị bỏ) — số câu không theo số tuyến. Chưa lọc quyền. */
function dungLo(keys: readonly KhoaTuyen[], mon = true, nap = true): TuyenNoi[] {
  if (!keys.length) return [];
  const ngoai = lo;
  lo ??= { head: new Map(), tvv: new Map() };
  try { return dungLoTho(keys, mon, nap); } finally { lo = ngoai; }
}
function dungLoTho(keys: readonly KhoaTuyen[], mon: boolean, nap: boolean): TuyenNoi[] {
  const homNay = demoToday();
  const so = (l: LoaiTuyen) => [...new Set(keys.filter((k) => k.loai === l && !k.khoa.startsWith('em')).map((k) => Number(k.khoa)))];
  const em = [...new Set(keys.filter((k) => k.khoa.startsWith('em')).map((k) => Number(k.khoa.slice(2))))];
  const tat = [...dungViPham(so('vi_pham'), homNay), ...dungChoXuLy(em, homNay), ...dungPhoiHop(so('phoi_hop'), homNay), ...dungTinhHinh(so('tinh_hinh'), homNay), ...dungCapBac(so('cap_bac'), homNay),
    ...dungChuyenLopVaLo(so('chuyen_lop'), so('chuyen_lop_lo'), homNay, mon, mon && keys.length === 1), ...dungDoiGv(so('doi_gv'), homNay)];   // LPB-0 · N204
  if (nap) napTruocPhamVi(tat.flatMap((t) => (t.em ? [t.em.id] : [])));   // `xemYThucHv` từng em đọc bộ nhớ — không N+1
  const theo = new Map(tat.map((t) => [`${t.loai}:${t.khoa}`, t]));
  return keys.map((k) => theo.get(`${k.loai}:${k.khoa}`)).filter((t): t is TuyenNoi => !!t);
}

/** Bước dựng sẵn của tuyến (không phải việc con giao tay): N283 / N284 — việc con không giữ tuyến mở, không là "đang ở". */
const khongPhaiCon = (b: Pick<BuocNoi, 'viec'>) => b.viec?.loai !== 'mgmt';
/**
 * PR-79 (N137, N212): việc con giao tay (`tasks.cha_loai` × `cha_id`) là bước dưới bước của việc chính — mọi panel của tuyến cùng các hàng, cùng số; người nhận ngoài lớp
 * có mặt trong tuyến (thấy HV, việc chính). MỘT câu cả lô (`idx_task_cha`). Không bọc `viecMoCuaTuyen` / `nguoiCuaTuyen`: tự xong + quyền bình luận giữ nguyên.
 * Bỏ qua `ban_giao_mon` (id bước = lớp nguồn, `cha_id` = dòng `viec_ban_giao_mon`); việc con của khung Vận hành (`parent_task_id`) web ghép từ `cha.con`.
 * Đợt 74: `nguoi` (đọc MỘT tuyến) → cùng câu mang dữ liệu quyền Hoàn thành của mọi việc trong tuyến với người đó (`ht`); `chiTay` = chỉ của việc con giao tay.
 */
function themViecCon(ts: TuyenNoi[], nguoi?: number, chiTay = false): TuyenNoi[] {
  const noi = new Map<string, { t: TuyenNoi; khoa: string | null }[]>();
  const ghi = (t: TuyenNoi, loai: string, id: number, khoa: string | null) => {
    const k = `${loai}:${id}`, ds1 = noi.get(k) ?? noi.set(k, []).get(k)!;
    if (!ds1.some((x) => x.t === t)) ds1.push({ t, khoa });   // bước đầu tiên thắng
  };
  for (const t of ts) {
    for (const b of t.buoc) if (b.viec && b.viec.loai !== 'ban_giao_mon') for (const id of b.viec.cung ?? [b.viec.id]) ghi(t, b.viec.loai, id, b.khoa);
    const xl = t.buoc.find((b) => b.viec?.loai === 'xu_ly_xong');
    if (xl) ghi(t, 'da_thuc_hien', xl.viec!.id, xl.khoa);   // lần xử lý không có bước Đã thực hiện riêng
    if (t.loai === 'phoi_hop') ghi(t, 'sos', Number(t.khoa), null);
  }
  if (!noi.size) return ts;
  /* `xu_ly` × HV (id dùng lại mỗi đợt): đợt còn mở → tuyến chờ xử lý; đã khép → lần xử lý mới nhất (`chaViecCua`). */
  const rows = db().prepare(`WITH k(l, i, kl, ki) AS (
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?1) WHERE json_extract(value, '$[0]') != 'xu_ly_xong'
      UNION ALL SELECT 'xu_ly', m.student_id, 'xu_ly_xong', m.id FROM json_each(?1) j JOIN discipline_measures m ON m.id = json_extract(j.value, '$[1]')
        WHERE json_extract(j.value, '$[0]') = 'xu_ly_xong' AND m.id = (SELECT MAX(x.id) FROM discipline_measures x WHERE x.student_id = m.student_id AND x.status != 'nhap')
          AND NOT EXISTS (SELECT 1 FROM viec_xu_ly v WHERE v.id = m.student_id AND v.trang_thai = 'mo'))
    SELECT k.kl || ':' || k.ki AS k, t.id, t.title AS ten, t.progress AS tt, t.due_date AS han, t.assignee_user_id AS u, u.full_name AS nguoi, 'mgmt' AS loai, ${nguoi ? HT_TAY_SQL('t', '?2') : 'NULL'} AS r
      FROM k CROSS JOIN tasks t ON t.cha_loai = k.l AND t.cha_id = k.i LEFT JOIN users u ON u.id = t.assignee_user_id
     WHERE k.l != 'xu_ly' OR k.kl = 'xu_ly_xong' OR EXISTS (SELECT 1 FROM viec_xu_ly v WHERE v.id = k.i AND v.trang_thai = 'mo')${nguoi && !chiTay ? `
    UNION ALL SELECT NULL, h_.id, NULL, NULL, NULL, NULL, NULL, h_.loai, h_.r FROM (${HT_VIEC_SQL()}) h_` : ''} ORDER BY 2`)
    .all(JSON.stringify([...noi.keys()].map((k) => [k.split(':')[0], Number(k.split(':')[1])])), ...(nguoi ? [nguoi] : [])) as { k: string | null; id: number; ten: string; tt: string; han: string | null; u: number | null; nguoi: string | null; loai: string; r: string }[];
  if (nguoi) for (const t of ts) t.ht = rows;
  for (const r of rows) if (r.k) for (const { t, khoa } of noi.get(r.k)!) {
    const cua = r.u ? [r.u] : [];
    const moi = buoc({ khoa: `vc:${r.id}`, ten: chuHeThong(r.ten), trangThai: r.tt === 'done' ? 'xong' : r.tt === 'stopped' ? 'bo' : 'dang', nguoi: r.nguoi ?? 'chưa giao', han: r.han, cha: khoa,
      viec: { loai: 'mgmt', id: r.id }, ids: cua, pt: cua, toi: cua });
    let i = khoa ? t.buoc.findIndex((b) => b.khoa === khoa) : t.buoc.length - 1;
    if (khoa) while (t.buoc[i + 1]?.cha === khoa) i++;
    t.buoc.splice(i + 1, 0, moi);
  }
  return ts;
}

/**
 * S3 D1 (L03): việc CÒN MỞ của mỗi tuyến (bước có việc, chưa xong / bỏ) — việc chính của tuyến tự xong theo CÙNG cách dựng tuyến, không SQL riêng.
 * `han` = hạn muộn nhất, `giu` = người giữ các bước đó. `nguoi` (PR ①, L04a) = người có bước trong tuyến — đã làm, đang làm hoặc chờ tới lượt (trừ bước bỏ).
 * Khoá `loai:khoa`; tuyến không dựng được → không có trong Map.
 */
/** `mon` false: khung Chuyển lớp bỏ bước Bàn giao môn (`viecBanGiao` ~8 câu) — nơi gọi chỉ cần biết còn bước khác mở / người trong tuyến ngoài GV lớp. */
export function viecMoCuaTuyen(keys: readonly KhoaTuyen[], mon = true): Map<string, { mo: number; han: string | null; giu: number[]; nguoi: number[]; /** Tên các bước mở (bước nhóm Bàn giao kể theo bước con). */ ten: string[] }> {
  const ra: ReturnType<typeof viecMoCuaTuyen> = new Map();
  for (const t of dungLo(keys, mon)) {
    const mo = t.buoc.filter((b) => b.viec && b.trangThai !== 'xong' && b.trangThai !== 'bo');
    ra.set(`${t.loai}:${t.khoa}`, { mo: mo.length, han: mo.map((b) => b.han ?? '').sort().at(-1) || null, giu: [...new Set(mo.flatMap((b) => b.ids))],
      nguoi: [...new Set(t.buoc.filter((b) => b.trangThai !== 'bo').flatMap((b) => b.ids))], ten: mo.filter((b) => b.khoa !== 'ban_giao_nhom').map((b) => b.ten) });
  }
  return ra;
}

/** N220: người giữ / làm một bước + phụ trách chính (`qua` = trong đó ai không xét chi nhánh: phụ trách chính, người được giao tay), và khoá việc của các bước — hệ việc để mở bình luận. Bước ○ giữ theo VAI cả chi nhánh không tính (như `coMat`). */
const idsCuaTuyen = (t: TuyenNoi): number[] => [...(t.chinh?.id ? [t.chinh.id] : []), ...t.buoc.flatMap((b) => (b.vai && b.trangThai === 'cho' ? [] : [...b.ids, ...b.lam]))];
export function nguoiCuaTuyen(keys: readonly KhoaTuyen[]): { ids: number[]; qua: number[]; viec: [string, number][] } {
  const ts = dungLo(keys);
  return {
    ids: ts.flatMap(idsCuaTuyen),
    qua: ts.flatMap((t) => [...(t.chinh ? [t.chinh.id] : []), ...t.buoc.flatMap((b) => b.pt)]),
    viec: ts.flatMap((t) => t.buoc.flatMap((b) => (b.viec ? (b.viec.cung ?? [b.viec.id]).map((id): [string, number] => [b.viec!.loai, id]) : []))),
  };
}

/** Tuyến người xem được (C3) — lô; tuyến ngoài quyền bị bỏ (đường panel: trường `tuyen` null). */
export function dungTuyenLo(p: Principal, keys: readonly KhoaTuyen[]): Tuyen[] {
  return themViecCon(dungLo(keys)).filter((t) => xemKhung(p, t)).map((t) => xuat(p, t));
}

/**
 * Đợt 42e: việc đang chạy của các tuyến một lần lưu vừa đụng, theo đúng quyền xem của người bấm (`dungTuyenLo`) — đường ghi trả để web mở khung việc vừa sinh. Gọi SAU giao dịch:
 * lần lưu đã xong nên đọc lỗi thì ghi log và trả [], không báo hỏng (người dùng bấm lại là ghi trùng). Việc con giao tay (`mgmt`) không phải việc máy vừa giao.
 */
export function viecSinhCua(p: Principal, keys: readonly (KhoaTuyen & { /** Vi phạm vừa ghi: không cái nào chờ xử lý (lộ trình cũ, GVCN tự ghi nhận) thì việc đang chờ của HV là việc cũ → bỏ. */ vp?: readonly number[] })[]): ViecSinh[] {
  if (!keys.length) return [];
  try {
    const ds = trongBoNho(() => {
      const em = keys.filter((k) => k.khoa.startsWith('em')).map((k) => Number(k.khoa.slice(2)));
      docTruoc([...docTuyenLo(p, () => keys), ...docTrangThai(em), () => napTruocPhamVi(em), tenGhiDeMap, gioBuocLo, lopDayDu]);   // một lần lưu chỉ thêm vài lượt mạng
      const tt = trangThaiYThuc(em);
      return dungTuyenLo(p, keys.filter((k) => !k.vp || k.vp.some((id) => { const v = tt.get(Number(k.khoa.slice(2)))?.viPham.get(id); return !!v && laChoXuLy(v); })));
    }).flatMap((x) => x.buoc.flatMap((b): ViecSinh[] => (b.trangThai !== 'dang' || !b.viec || b.viec.loai === 'mgmt' ? []
      : [{ loai: b.viec.loai, id: b.viec.id, ten: b.ten, nguoi: b.nguoi, laToi: b.laToi, han: b.han, ...(b.gio ? { gio: b.gio } : {}), ...(b.viec.xem ? { xem: b.viec.xem } : {}), em: x.em }])));
    return [...new Map(ds.map((v) => [khoaViecSinh(v), v])).values()];
  } catch (e) {
    console.error('[viec-sinh] đọc việc vừa sinh', keys.map((k) => `${k.loai}:${k.khoa}`).join(), e);
    return [];
  }
}

/**
 * `GET /tuyen/:loai/:khoa` — Đang theo dõi, Chờ duyệt mở dòng. PTA rà #2231 P2-10: không có tuyến và ngoài quyền cùng MỘT mã 404, cùng chữ
 * (không đoán được em có đang bị xử lý vi phạm / có lượt SOS hay không).
 */
/** N194: cổng ĐỌC của `dungTuyen` (cùng 404), không dựng phần xuất — bình luận việc chính SOS (panel mở qua tuyến). */
/** N326: giờ của hạn một bước (theo việc của bước; việc con giao tay = `van_hanh`) — đọc bảng giờ MỘT lần cho cả danh sách. */
const gioBuocLo = () => {
  const gioHan = gioHanLo();
  return (b: Pick<BuocNoi, 'han' | 'viec'>): { gio?: string } => {
    const gio = b.han && b.viec ? gioHan(b.viec.loai === 'mgmt' ? 'van_hanh' : b.viec.loai, b.viec.id, b.han) : null;
    return gio ? { gio } : {};
  };
};
/** Dựng tuyến + cổng xem. Không có / ngoài quyền cùng 404 (không lộ có hay không); PR-38c (agent PR-40): lời "Bạn không xem được việc này." thay
 *  "Không tìm thấy tuyến việc." — người mở link chuông ngoài quyền đọc được lý do. */
function tuyenXem(p: Principal, k: KhoaTuyen) {
  const t = themViecCon(dungLo([k]), p.userId)[0];
  if (!t || !xemKhung(p, t)) throw notFound(KHONG_XEM_TUYEN);
  return t;
}

/** Trả HV của tuyến (đầu panel việc chính mở bằng link, N251 ①). */
export function kiemXemTuyen(p: Principal, k: KhoaTuyen): Tuyen['em'] {
  return tuyenXem(p, k).em;
}

export const dungTuyen = (p: Principal, k: KhoaTuyen): Tuyen => motTuyen(p, tuyenXem(p, k));
/**
 * `GET /tuyen/:loai/:khoa`: như `dungTuyen`, thêm N566, N569 (chủ SP 30/12): người đang giữ việc "GVCN nhận thông tin", "Admin nhận thông tin" của ĐÚNG lần chuyển lớp này mà không xem được tuyến → tiến trình rút gọn.
 * N596 ⑰, N600: GVCN, GV bộ môn ĐANG dạy một lớp đến của lần chuyển đó cũng vậy.
 * CHỈ đường đọc này: mở việc của bước (`tuyenXem`), theo dõi, bình luận, tệp vẫn theo cổng cũ.
 */
export function xemTuyen(p: Principal, k: KhoaTuyen): Tuyen {
  const doc = () => themViecCon(dungLo([k]), p.userId)[0];
  /* Đợt 86: qua cổng rồi thì các câu của việc chính, Case đi chung lượt (như panel Trao đổi với PH); tuyến đã dựng ở cổng dùng luôn. */
  let t: TuyenNoi | undefined;
  if (k.loai === 'phoi_hop') docTruocSauCong(() => { const x = doc(); if (!x || !xemKhung(p, x)) throw notFound(KHONG_XEM_TUYEN); t = x; },
    () => (t?.em ? [() => kemCha(p, t!), ...docTuyen(p, k, t.em.id).slice(1)] : []));
  t ??= doc();
  if (t && xemKhung(p, t)) return motTuyen(p, t);
  if (t && (giuNhanThongTin(p, k) || dangDayLopDen(p, k))) return tienTrinh(p, t);
  throw notFound(KHONG_XEM_TUYEN);
}
/** Quyền theo việc đang giao: giao cho người khác, hết vai là hết. */
const giuNhanThongTin = (p: Principal, k: KhoaTuyen): boolean => k.loai === 'chuyen_lop_lo' && conVaiO(p) && !!db().prepare(`SELECT 1 FROM tasks c JOIN tasks t ON t.id = c.parent_task_id
    WHERE c.assignee_user_id = ? AND c.source_type = 'tuyen' AND (c.title LIKE '${DAU_GVCN}%' OR c.title LIKE '${DAU_ADMIN}%' AND c.progress != 'stopped') AND t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN ${LO_LENH_SQL('?')} LIMIT 1`).get(p.userId, Number(k.khoa));
/** N596 ⑰, N600: đang là GVCN hay GV bộ môn (phân công còn hiệu lực hôm nay, còn vai) của lớp đến ở một lệnh chưa huỷ trong lần chuyển; thôi dạy là hết. */
const dangDayLopDen = (p: Principal, k: KhoaTuyen): boolean => k.loai === 'chuyen_lop_lo' && conVaiO(p) && !!db().prepare(`SELECT 1 FROM lenh_chuyen_lop l JOIN teacher_assignments t ON t.class_id = l.lop_dich_id
    WHERE l.id IN ${LO_LENH_SQL('?')} AND l.trang_thai != 'huy' AND t.user_id = ? AND t.status = 'active' AND t.effective_from <= ? AND (t.effective_to IS NULL OR t.effective_to >= ?) LIMIT 1`).get(Number(k.khoa), p.userId, demoToday(), demoToday());
/** Tên bước, người, hạn, trạng thái; không nội dung, không link vào việc của người khác, không việc giao tay. Kể từng trường: `xuat` thêm trường mới thì ở đây không tự lộ. */
function tienTrinh(p: Principal, tn: TuyenNoi): Tuyen {
  const t = xuat(p, { ...tn, buoc: tn.buoc.filter(khongPhaiCon) });
  return { loai: t.loai, khoa: t.khoa, tieuDe: t.tieuDe, em: t.em, lop: t.lop, phuTrachChinh: t.phuTrachChinh, chiXem: t.chiXem, xong: t.xong, tong: t.tong, soDang: t.soDang, dangO: null, ketThuc: t.ketThuc, ketThucLuc: null, ...(t.conBo ? { conBo: t.conBo } : {}),
    buoc: t.buoc.map((b) => ({ khoa: b.khoa, ten: b.ten, trangThai: b.trangThai, nguoi: b.nguoi, laToi: b.laToi, han: b.han, gio: b.gio, cha: b.cha, cungLuc: b.cungLuc, khongDem: b.khongDem,
      chiTiet: null, ngay: null, coNoiDung: false, khongQuyen: false, viec: null })) };
}
function motTuyen(p: Principal, t: TuyenNoi): Tuyen {
  /* PR-47 (b): người có bước trong tuyến (cùng tập `nguoiCuaTuyen`) — ô người phụ trách của "+ Việc con" đưa họ lên đầu. Chỉ đường đọc MỘT tuyến. */
  return { ...kemCha(p, t), nguoiIds: [...new Set(idsCuaTuyen(t))] };
}

/**
 * Cổng của đường chỉ xem (N152): người xem được khung tuyến + việc là việc của một bước trong chính tuyến đó. `docNd` = được đọc chữ tự do của CHÍNH việc đó
 * (rà bảo mật N152) — khối chỉ đọc và bình luận qua tuyến (N218) cùng một luật.
 */
/* Đã thực hiện và Xử lý vi phạm của đợt đã khép (id = HV) không có bước riêng (nằm trong khung lần xử lý, N278 ④ không mở chỉ đọc): chỉ người có mặt nhờ việc con mở được khối chỉ đọc của nó, không nội dung. */
const buocXem = (p: Principal, t: TuyenNoi, loai: unknown, id: number) => t.buoc.find((x) => x.viec?.loai === loai && x.viec?.id === id && x.viec.loai !== 'xu_ly_xong' && x.viec.loai !== 'mgmt')
  ?? ((loai === 'da_thuc_hien' || (loai === 'xu_ly' && t.em?.id === id)) && chiNhoCon(p, t)
    ? t.buoc.find((x) => x.viec?.loai === 'xu_ly_xong' && x.viec.id === (loai === 'xu_ly' ? Number(t.khoa) : id)) : undefined);
/** Việc chính của việc con, với người không đọc được việc đó: `mo` = mở chỉ đọc qua tuyến được · `kin` = tên việc không kèm mức xử lý (`chiNhoCon`). Không xem được tuyến → kín. */
export function viecChinhQuaTuyen(p: Principal, k: KhoaTuyen, loai: string, id: number): { mo: boolean; kin: boolean } {
  return nho(`tuyen:qt:${p.userId}:${k.loai}:${k.khoa}:${loai}:${id}`, () => {
    const t = themViecCon(dungLo([k]))[0];
    return t && xemKhung(p, t) ? { mo: !!buocXem(p, t, loai, id), kin: chiNhoCon(p, t) } : { mo: false, kin: true };
  });
}
/** Tệp của việc chính SOS: xem được tuyến, trừ người có mặt chỉ nhờ việc con (chỉ đọc khung, không nội dung) và BPXL (không nhận chữ Mô tả, Kết quả việc chính: `kemCha`). */
export function kiemDocTuyen(p: Principal, k: KhoaTuyen): void {
  const t = tuyenXem(p, k);
  if (chiNhoCon(p, t) || chiXepLich(p, t)) throw forbidden('Việc này ngoài phạm vi của bạn.');
}
export function kiemViecQuaTuyen(p: Principal, k: KhoaTuyen, loai: unknown, id: number) {
  const t = tuyenXem(p, k);
  const b = buocXem(p, t, loai, id);
  if (!b) throw notFound('Việc này không thuộc tuyến.');   // N278 ④: khung lần xử lý không có đường chỉ xem (`xuat`)
  const docNd = (t.em ? xemYThucHv(p, t.em.id) : false) || (conVaiO(p) && !chiNhoCon(p, t) && (b.docRieng ? b.docRieng(p) : giuBuoc(p, t, b)));
  return { t, b, docNd };
}
/**
 * N152 (chủ SP 07/12): `GET /tuyen/:loai/:khoa/viec/:vloai/:vid` — người xem được tuyến (CÙNG cổng `xemKhung` của `/tuyen`) mở việc của một bước: khối CHỈ ĐỌC.
 * Việc phải là việc của một bước trong chính tuyến đó (dựng lại tuyến, không tin web). Chữ tự do theo `coNoiDung` của bước. Không đổi quyền ghi (`requireDoc`).
 */
export function xemViecQuaTuyen(p: Principal, k: KhoaTuyen, loai: unknown, id: number) {
  const { t, b, docNd } = kiemViecQuaTuyen(p, k, loai, id);
  /* PTA soi #2719: panel chỉ đọc dựng CÙNG nội dung panel thường — tuyến đi kèm (như GET /tuyen, nội dung bước theo quyền `xuat`), không GET thứ hai. */
  return { ...xemGiaoViecChiDoc(p, (b.viec!.loai === 'xu_ly_xong' ? loai : b.viec!.loai) as Exclude<ViecBuoc['loai'], 'xu_ly_xong' | 'mgmt'>, id, { ten: b.ten, docNd, kin: chiNhoCon(p, t) || chiXepLich(p, t) }), tuyen: kemCha(p, t) };
}
/** N91: tuyến Phối hợp SOS (Mock) một tuyến → kèm việc chính (một câu + lô điểm cho mô tả lập sẵn); tuyến khác / Trao đổi với PH về kết quả Test lớp thường: không có. */
/* K2-08 (rà 16/12, thay chủ SP 03/12): đầu Tuyến SOS "Xong n/m" đếm theo BƯỚC của tuyến đủ (`xuat`: mọi bước kể cả bước chờ) — khớp nhãn "Cùng lúc · m bước",
   mẫu số không đổi khi bước sau mới sinh. Bước máy "Máy báo SOS" không tính. */
/** Trạng thái một bước SOS ở "Đổi bước" — cũng là cách đếm số bước ở dòng "Chọn bước SOS". */
const ttBuocDoi = (x: any): BuocDoi['trangThai'] => (x.status === 'done' || x.remove_reason_code === 'system_theo_cha' ? 'xong'
  : x.dn_bo || (x.status === 'removed' && x.remove_reason_code === LY_DO_CHO_DUYET_BO) ? 'cho' : x.status === 'removed' ? 'bo' : 'mo');
/**
 * Đợt 42a: các bước của lượt SOS ở khung "Đổi bước" (đúng các bước tuyến đang hiện). `sua` = người xem tích / bỏ tích được, cùng quyền với đường ghi từng bước
 * (`doiBuocSos.ts` kiểm lại): bước đã xong thì không; Trao đổi với PH của TVV thì chỉ người ghi được việc đó; phần chờ duyệt bằng "Đề nghị bỏ" thì chỉ người gửi rút.
 */
function buocDoi(p: Principal, t: TuyenNoi): BuocDoi[] {
  return (t.hangSos ?? []).map((x) => {
    const cho = x.dn_bo ? JSON.parse(x.dn_bo) as [number, string | null, string | null] : null, choMo = x.status === 'removed' && x.remove_reason_code === LY_DO_CHO_DUYET_BO;
    const trangThai = ttBuocDoi(x);
    const bp = laViecTvvBaoPh(x.kind) && x.preset ? (JSON.parse(x.bp ?? '[]') as any[]).find((b) => b?.id != null) ?? null : null;
    const lam = () => (bp ? coTheGhi(p, { consultant_user_id: t.tvv, student_id: t.em!.id, em_branch: t.cn, phu_trach_id: bp.pt ?? null }) : duocLamChon(p, { ...x, student_id: t.em!.id }));
    const moLaiDuoc = trangThai !== 'bo' || (COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(x.remove_reason_code) || x.remove_reason_code === THI_GAN;
    return { id: x.id, ten: x.kind === 'other' && x.custom_name ? x.custom_name : tenViec(x.kind, x.pb_moc ?? null), trangThai, lyDo: cho ? cho[1] : trangThai === 'bo' || choMo ? x.remove_reason_text ?? null : null, han: cho ? cho[2] : null,
      sua: trangThai !== 'xong' && moLaiDuoc && (cho ? cho[0] === p.userId : lam()), thang: boThang(p, { preset: x.preset, student_id: t.em!.id }) };
  });
}
/** Các bước của lượt đọc lại từ DB (trong giao dịch của `doiBuoc`). */
export const docBuocDoi = (p: Principal, attemptId: number): BuocDoi[] => { const t = dungPhoiHop([attemptId], demoToday())[0]; return t ? buocDoi(p, t) : []; };
const caseCuaCha = (p: Principal, sid: number, cua: readonly { id: number }[]) => { const ids = new Set(cua.map((c) => c.id)); return listCases(p, { studentId: sid }).rows.filter((c) => ids.has(c.id)); };
const kemCha = (p: Principal, tn: TuyenNoi): Tuyen => ganHtTuyen(p, kemChaTho(p, tn), tn.ht ?? []);
const kemChaTho = (p: Principal, tn: TuyenNoi): Tuyen => {
  const t = xuat(p, tn);
  /* PR-20b (N242): khung việc chính của lần chuyển (cùng câu `TU_CHINH.ban_giao` của giaoViec: lệnh trong lô của neo) — một câu, chỉ khi mở một tuyến. */
  if (t.loai === 'chuyen_lop_lo') {
    const k = db().prepare(`SELECT t.id, t.title AS ten FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN ${LO_LENH_SQL('?')} ORDER BY t.id DESC LIMIT 1`).get(Number(t.khoa)) as { id: number; ten: string } | undefined;
    return { ...t, khung: k ?? null };
  }
  if (t.loai !== 'phoi_hop') return t;
  /* E1 (mockup v33 e1): khối Case & phương án — CÙNG câu việc chính; chỉ người xem được Case của HV (cùng quyền `kiemXemCase`). */
  const kemCase = !!t.em && can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId: t.em.id });
  const cha = chaChoKhung(p, Number(t.khoa), { kemCase }) ?? null;
  /* XM #2660 (e1b, XM-5): "Việc tiếp · người · hạn" của từng Case — CÙNG lần gọi panel (không gọi theo dòng); lô `chiTietCaseMo` (số câu cố định, cùng luật việc tiếp
     với HV & Lớp / hồ sơ lớp) trên Case trong phạm vi người xem (`listCases`, bộ nhớ phạm vi của request). */
  if (cha?.cases?.length && t.em) {
    const ds = caseCuaCha(p, t.em.id, cha.cases);
    const ct = chiTietCaseMo(ds); const giu = new Map(ds.map((c) => [c.id, c.ownerName ?? null])); const hn = demoToday();
    cha.cases = cha.cases.map((c) => { const x = ct.get(c.id); return { ...c, viecTiep: x ? viecTiepNguoi(x, giu.get(c.id) ?? null, hn) : null }; });
  }
  /* N636: kỹ năng chưa đạt mà Case đã xoá (cùng câu việc chính); đã có Case mới cùng kỹ năng thì thôi. Quyền khôi phục như Thùng rác, bản chụp không gửi web. */
  if (cha) {
    const tho = (cha.caseXoaTho ?? []).filter((x) => !cha.cases?.some((c) => c.kyNang === x.kyNang));
    delete cha.caseXoaTho;
    if (tho.length) cha.caseXoa = tho.map(({ lop, sc, pa, ...x }) => ({ ...x, khoiPhuc: !!sc && x.luc >= mocRac() && khoiPhucDuocCase(p, sc, pa ?? [], lop, t.em!.id) }));
  }
  /* S11 (mockup v35 c1): bước đầu "Máy báo SOS n" — Điểm · Thiếu cho người xem được điểm lượt (cùng quyền Case); lô điểm dùng chung mô tả lập sẵn (nhớ request). */
  const d = diemSosLuot(Number(t.khoa));
  const len: BuocTuyen[] = d ? [{ khoa: 'len_sos', ten: `Hệ thống báo SOS ${d.sos}`, trangThai: 'xong', chiTiet: kemCase && d.overall != null ? `Overall ${fmtBand(d.overall)}` : null,   // L14 (mockup c1): tuần · MT đã ở tiêu đề → chỉ Overall; BPXL không thấy điểm
    nguoi: null, laToi: false, ngay: ngay10(cha?.lichSu.filter((l) => l.truong === 'chot_lai').at(-1)?.luc ?? tn.chonSos?.row.created_at ?? cha?.sosLuc) /* Đợt 61: lúc SOS chốt = dòng chọn; `sosLuc` là lúc mở tuyến · N541 ③: lần chốt mới nhất */, han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false, viec: null,
    ...(kemCase ? { them: { diem: { overall: d.overall, kyVong: d.kyVong, mt: d.mt, target: d.target, tam: d.tam }, ...(d.thieu.length ? { thieu: d.thieu } : {}), ...(d.huy.length ? { huy: d.huy } : {}) } } : {}) }] : [];
  /* PTA 09/12: bước máy KHÔNG tính vào "Xong a/b" — cùng số với danh sách / chuỗi chấm (`xuat`) và dòng "SOS · HV" (`demBuocSos`). */
  /* N541: việc rút vì SOS về tạm không phải bước ✕ từng dòng, chỉ một dòng nói vì sao. */
  const ve: BuocTuyen[] = tn.veTam ? [{ khoa: 've_tam', ten: CHU_VE_TAM, trangThai: 'bo', chiTiet: null, nguoi: null, laToi: false, ngay: ngay10(tn.veTam), han: null, cha: null, cungLuc: false, coNoiDung: false, khongQuyen: false, viec: null }] : [];
  const t2: Tuyen = { ...t, buoc: [...len, ...t.buoc, ...ve] };
  if (cha && chiXepLich(p, tn)) return { ...t2, cha: { ...cha, moTa: null, ketQua: null, lichSu: [], cases: undefined, caseXoa: undefined, conCase: undefined, truoc: undefined } };
  const cs = tn.chonSos;
  if (kemCase && cha && cs) {   // Đợt 41b: kỹ năng đã bỏ, và "n/m" của bước chọn tính cả kỹ năng
    const lam = !!cha.kyNangBo?.length && !tn.chiXem && duocLamChon(p, cs.row);
    if (cha.kyNangBo?.length) t2.kyNangBo = cha.kyNangBo.map(({ cho, ...k }) => ({ ...k, chonId: cs.row.id, trangThai: cho ? 'cho' : 'bo', han: cho ? cs.the?.[1] ?? null : null, yc: cho ? cs.the?.[0] ?? null : null, xin: cho ? cs.the?.[2] ?? null : null, khoiPhuc: lam }));
    const chay = cha.cases?.length ?? 0, tong = chay + (cha.kyNangBo?.length ?? 0);
    if (cs.dem && tong) t2.buoc = t2.buoc.map((b) => (b.khoa === `x${cs.row.id}` ? { ...b, chiTiet: `${cs.dem![0] + chay}/${cs.dem![1] + tong}` } : b));
  }
  if (cha) delete cha.kyNangBo;
  if (kemCase && cha?.coTheSua && !cha.viecChon && !cha.thay && !tn.chiXem) {   // Đợt 42a: không gì đổi được thì không gửi (⋯ không có "Đổi bước")
    const doi = buocDoi(p, tn);
    if (doi.some((b) => b.sua) || t2.kyNangBo?.some((k) => k.khoiPhuc)) t2.doiBuoc = doi;
  }
  return { ...t2, cha: cha && chiNhoCon(p, tn) ? { ...cha, moTa: cha.moTaTuDong ? cha.moTa : null, ketQua: null, lichSu: [] } : cha };
};

/** K2-08 (rà 16/12): "xong / tổng" BƯỚC của tuyến Phối hợp SOS theo lô (`dungLo`, cùng cách đếm `xuat`) — dòng "SOS · HV" ở Công việc và dòng SOS ở Case
 *  cùng số với đầu khối Tuyến. Số câu cố định theo lô (không theo dòng). */
export function demBuocSos(ids: readonly number[]): Map<number, { xong: number; tong: number }> {
  if (!ids.length) return new Map();   // người không có dòng SOS: 0 câu
  /* Chỉ đếm bước, không hỏi quyền theo em → không nạp phạm vi (`nap` false): /my-work nạp phạm vi mọi dòng sau đó một lần (TV2). */
  return new Map(themViecCon(dungLo([...new Set(ids)].map((id) => ({ loai: 'phoi_hop' as const, khoa: String(id) })), true, false))
    .map((t) => [Number(t.khoa), demBuoc(t.buoc)]));
}

/* ---------------------------------------------------------------- tìm tuyến của một việc (đường panel thêm trường `tuyen`) */

/* Bàn giao (L06) chỉ để mở panel từ bước — panel Bàn giao tự đọc tuyến của nó, không tìm khoá ở đây. */
type LoaiViecTuyen = Exclude<ViecBuoc['loai'], 'ban_giao' | 'ban_giao_gv' | 'ban_giao_mon' | 'xu_ly_xong' | 'mgmt'>;
/** Câu tìm khoá tuyến của việc `?` (hàm bên dưới). */
const KHOA_VIEC_SQL: Record<Exclude<LoaiViecTuyen, 'xu_ly' | 'da_thuc_hien'>, string> = {
    /* LPB-0: Trao đổi với PH · Chuyển lớp → tuyến của lệnh (việc gộp Kết quả Final giữ tuyến Phối hợp). */
    bao_ph: `SELECT CASE WHEN measure_id IS NOT NULL OR bao_lai_cua IS NOT NULL THEN 'vi_pham' WHEN phoi_hop_id IS NOT NULL THEN 'phoi_hop' WHEN tinh_hinh_id IS NOT NULL THEN 'tinh_hinh'
          WHEN lenh_chuyen_id IS NOT NULL THEN 'chuyen_lop' END AS l,
        COALESCE(measure_id, bao_lai_cua, (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = viec_bao_ph.phoi_hop_id), tinh_hinh_id, ${LENH_BAO_PH_SQL('viec_bao_ph')}) AS k FROM viec_bao_ph WHERE id = ?`,
    /* LPB-0: Nhận thông tin · Đổi GV = một tuyến (khoá = id việc). PR-28 (RC01): · Chuyển lớp = tuyến LÔ (neo = lệnh nhỏ nhất cùng lớp nguồn × ngày ra lệnh của dòng đầu). */
    nhan_tin: `SELECT CASE WHEN v.loai = 'doi_gv' THEN 'doi_gv' ELSE 'chuyen_lop_lo' END AS l, CASE WHEN v.loai = 'doi_gv' THEN v.id ELSE
          (SELECT MIN(y.id) FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop x ON x.id = d.lenh_id JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh
            WHERE d.viec_id = v.id AND d.id = (SELECT MIN(d2.id) FROM viec_nhan_tin_dong d2 WHERE d2.viec_id = v.id AND d2.lenh_id IS NOT NULL)) END AS k FROM viec_nhan_tin v WHERE v.id = ?`,
    phoi_hop: `SELECT 'phoi_hop' AS l, attempt_id AS k FROM sos_coordination_actions WHERE id = ?`,
    /* N282: phần Meeting của lần xử lý vi phạm → tuyến Vi phạm. */
    meeting: `SELECT CASE WHEN mp.xu_ly_id IS NOT NULL THEN 'vi_pham' ELSE 'phoi_hop' END AS l, COALESCE(mp.xu_ly_id, x.attempt_id) AS k
        FROM meeting_phan mp LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.id = ?`,
    tinh_hinh: `SELECT 'tinh_hinh' AS l, id AS k FROM tinh_hinh_hoc_tap WHERE id = ?`,
    /* Trả lại một vi phạm → lần xử lý MỚI NHẤT chứa vi phạm đó (Trao đổi với PH đang mở — chỉ khi đó mới trả được). */
    get tra_lai() { return `SELECT 'vi_pham' AS l, COALESCE(t.measure_id, ${XL_CUA_VI_PHAM('t.violation_id', 't.tra_luc')}) AS k FROM vi_pham_tra_lai t WHERE t.id = ?`; },
};
/** Khoá tuyến của một việc có dòng lưu (khối giao việc / panel) — MỘT câu; không thuộc tuyến nào → null. */
export function khoaCuaViec(loai: LoaiViecTuyen, id: number): KhoaTuyen | null {
  if (loai === 'xu_ly') return { loai: 'vi_pham', khoa: `em${id}` };   // BAOPH-0: id việc = id em
  if (loai === 'da_thuc_hien') return { loai: 'vi_pham', khoa: String(id) };
  const r = db().prepare(KHOA_VIEC_SQL[loai]).get(id) as { l: LoaiTuyen | null; k: number | null } | undefined;
  return r?.l && r.k ? { loai: r.l, khoa: String(r.k) } : null;
}
/**
 * Câu con: lần xử lý (không nháp) chứa vi phạm `v` — tuyến của yêu cầu trả lại một vi phạm. N238 (K6 ⑤): lần MỚI NHẤT TẠI LÚC TRẢ (`luc`) — lần làm lại sau đó
 * (thu hồi → xử lý lại) không kéo tuyến của yêu cầu cũ sang lần mới; không có lần trước lúc trả → lần mới nhất như cũ.
 */
export const XL_CUA_VI_PHAM = (v: string, luc: string) => `COALESCE((SELECT MAX(mv.measure_id) FROM measure_violations mv JOIN discipline_measures m_ ON m_.id = mv.measure_id
  WHERE mv.violation_id = ${v} AND m_.status != 'nhap' AND m_.created_at <= ${luc}), (SELECT MAX(mv.measure_id) FROM measure_violations mv JOIN discipline_measures m_ ON m_.id = mv.measure_id
  WHERE mv.violation_id = ${v} AND m_.status != 'nhap'))`;

/** Trường `tuyen` của đường panel — tuyến ngoài quyền → null (không lộ khung). `k` đã biết (panel đọc sẵn) thì 0 câu tìm khoá (P2-9). */
export const tuyenTheoKhoa = (p: Principal, k: KhoaTuyen | null): Tuyen | null => { const t = k ? themViecCon(dungLo([k]), p.userId)[0] : null; return t && xemKhung(p, t) ? kemCha(p, t) : null; };
/** Đợt 28b (`docTruoc`): câu đọc của `tuyenTheoKhoa` không chờ nhau, khi đã biết khoá và HV. */
export function docTuyen(p: Principal, k: KhoaTuyen, sid: number): (() => unknown)[] {
  const ra: (() => unknown)[] = [() => tuyenTheoKhoa(p, k), () => napTruocPhamVi([sid])];
  if (k.loai !== 'phoi_hop') return ra;
  const luot = Number(k.khoa), kemCase = () => { napTruocPhamVi([sid]); return can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId: sid }); };
  /* Case của lượt đọc thẳng từ dòng việc chính, khỏi chờ dựng xong việc chính. */
  const dsCase = () => { const c = kemCase() ? caseTrongDong(luot) : []; return c.length ? caseCuaCha(p, sid, c) : []; };
  const chiTiet = (i: number) => () => { const ids = dsCase().filter((c) => c.studentId !== null).map((c) => c.id); if (ids.length) docChiTietCase(ids)[i](); };
  return [...ra, ...docChaCuaLuot(() => luot, p, kemCase), () => diemSosLuot(luot), ...docChiTietCase([]).map((_, i) => chiTiet(i))];
}
export const tuyenCuaViec = (p: Principal, loai: LoaiViecTuyen, id: number): Tuyen | null => tuyenTheoKhoa(p, khoaCuaViec(loai, id));
/** Khoá tuyến từ panel Trao đổi với PH đã đọc (`xemViecBaoPh`): lần xử lý / báo lại / tình hình đọc thẳng; việc sau Phối hợp cần lượt → một câu. */
export function khoaBaoPh(v: { id: number; measureId: number | null; tinhHinhId: number | null; phoiHopId: number | null; boiCanh?: { xuLyId?: number | null }; chuyenLop?: { lenhId: number; neo?: number } | null }): KhoaTuyen | null {
  const xl = v.measureId ?? v.boiCanh?.xuLyId ?? null;
  if (xl) return { loai: 'vi_pham', khoa: String(xl) };
  if (v.tinhHinhId) return { loai: 'tinh_hinh', khoa: String(v.tinhHinhId) };
  /* LPB-0 · N219 A3 (mục 6, [XM] #2883): tuyến KHUNG của lần chuyển (khoá = lệnh nhỏ nhất của lô, như `viecChinhLenh`) — cùng tuyến panel vẽ, không dựng tuyến riêng một em. */
  if (!v.phoiHopId && v.chuyenLop) return { loai: 'chuyen_lop_lo', khoa: String(v.chuyenLop.neo ?? (db().prepare(`SELECT MIN(y.id) AS neo FROM lenh_chuyen_lop x
      JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh WHERE x.id = ?`).get(v.chuyenLop.lenhId) as any)?.neo ?? v.chuyenLop.lenhId) };
  return v.phoiHopId ? khoaCuaViec('phoi_hop', v.phoiHopId) : null;
}

/** Chuỗi chấm (bảng nhiều em, hồ sơ): tóm tắt một tuyến — cùng hàm dựng, không câu riêng. */
export type TomTuyen = Pick<Tuyen, 'loai' | 'khoa' | 'tieuDe' | 'xong' | 'tong' | 'soDang' | 'dangO' | 'ketThuc' | 'ketThucLuc'> & { em: number | null; chuoi: TrangThaiBuoc[]; /** Đợt 81b: số "+n" ở tab hồ sơ HV (`chuoiPhoiHopHv`). */ conCho?: number };
/** KHAN (N84): cờ Khẩn cấp các việc liên phòng ban — CHỈ đường hồ sơ (`tomTat`, không ở Đang theo dõi) · MỘT câu mỗi request (bảng chỉ chứa việc đang khẩn, nhỏ); khoá `loai:ref_id`. */
const khanCua = (): Set<string> => nho('tuyen:khan', () => new Set((db().prepare(
  `SELECT loai || ':' || ref_id AS k FROM viec_khan WHERE loai != 'van_hanh'`).all() as { k: string }[]).map((r) => r.k)));

/** PR-D (mockup v44): nhiều bước cùng lúc, không bước nào của người xem → BƯỚC ĐẦU đang chạy (dòng hồ sơ ghi thêm "+n bước" theo `soDang`), không "n bước cùng lúc" mất người + hạn. */
const buocDau = (t: Tuyen): Tuyen['dangO'] => {
  if (t.soDang < 2 || t.dangO?.laToi) return t.dangO;
  const b = t.buoc.find((x) => x.trangThai === 'dang' || x.trangThai === 'tam_dung');
  return b ? { ten: b.ten, nguoi: b.nguoi, han: b.han, ...(b.gio ? { gio: b.gio } : {}), viec: b.viec, laToi: false, ...(b.khongQuyen ? { khongQuyen: true } : {}), ...(b.ganTvv ? { ganTvv: true } : {}) } : t.dangO;
};
export const tomTat = (t: Tuyen): TomTuyen => {
  const o = buocDau(t);
  return { loai: t.loai, khoa: t.khoa, tieuDe: t.tieuDe, em: t.em?.id ?? null, xong: t.xong, tong: t.tong, soDang: t.soDang,
    dangO: o?.viec && khanCua().has(`${o.viec.loai}:${o.viec.id}`) ? { ...o, khan: true } : o,
    ketThuc: t.ketThuc, ketThucLuc: t.ketThucLuc, chuoi: t.buoc.map((b) => b.trangThai) };   // TUYEN-4: "Xong {ngày}" ở hồ sơ
};

/**
 * Hồ sơ HV › Ý thức & Phối hợp (+ panel Xử lý vi phạm): tuyến "đang chờ xử lý" đầy đủ + chuỗi chấm mọi tuyến của em (lần xử lý, lượt Phối hợp, tình hình,
 * sửa cấp bậc). MỘT câu tìm khoá + câu dựng theo loại.
 */
const khoaCuaEm = (p: Principal, sid: number): KhoaTuyen[] =>
  (db().prepare(`SELECT 'vi_pham' AS l, id AS k FROM discipline_measures WHERE student_id = ?1 AND status NOT IN ('nhap', 'rut')
      UNION ALL SELECT DISTINCT 'phoi_hop', attempt_id FROM sos_coordination_actions WHERE student_id = ?1
      UNION ALL SELECT 'tinh_hinh', id FROM tinh_hinh_hoc_tap WHERE student_id = ?1
      UNION ALL SELECT 'cap_bac', id FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac' AND doi_tuong_id = ?1`).all(sid) as { l: LoaiTuyen; k: number }[])
    .filter((r) => r.l === 'vi_pham' || xemYThucHv(p, sid))   // N287: người được giao việc Vi phạm mà không xem được HV → chỉ tuyến Vi phạm
    .map((r) => ({ loai: r.l, khoa: String(r.k) }));
export function tuyenCuaEm(p: Principal, sid: number): { tuyen: Tuyen | null; chuoiTuyen: TomTuyen[] } {
  /* Tuyến chờ xử lý chỉ có việc con giao tay là có ô bấm (Đợt 74). */
  const ts = themViecCon(dungLo([{ loai: 'vi_pham', khoa: `em${sid}` }, ...khoaCuaEm(p, sid)]), p.userId, true).filter((t) => xemKhung(p, t)), ra = ts.map((t) => xuat(p, t));
  const i = ra.findIndex((t) => t.khoa === `em${sid}`);
  return { tuyen: i < 0 ? null : ganHtTuyen(p, ra[i], ts[i].ht ?? []), chuoiTuyen: ra.map(tomTat) };
}

/** Đợt 28b (`docTruoc`): câu đọc của `dungTuyenLo` không chờ nhau — mỗi loại tuyến một câu dựng, bảng vai · theo dõi · khẩn đọc một lần. `keys` là hàm (khoá đọc từ câu trước). */
export function docTuyenLo(p: Principal, keys: () => readonly KhoaTuyen[]): (() => unknown)[] {
  const LOAI: LoaiTuyen[] = ['vi_pham', 'phoi_hop', 'tinh_hinh', 'cap_bac'], homNay = demoToday();
  const cho = () => keys().filter((k) => k.khoa.startsWith('em')).map((k) => Number(k.khoa.slice(2)));
  return [() => dungTuyenLo(p, keys()).map(tomTat), ...LOAI.map((l) => () => dungLo(keys().filter((k) => k.loai === l && !k.khoa.startsWith('em')))),
    () => dungChoXuLy(cho(), homNay), () => { const c = emChoXuLy(cho(), homNay); if (c.can.length) { viPhamCho(c); vaiTvvConHieuLuc(); } },
    ...[() => theoDoiCua(p), nguoiVai, () => headCua(null), khanCua].map((f) => () => { if (keys().some((k) => !k.khoa.startsWith('em')) || emChoXuLy(cho(), homNay).can.length) f(); })];
}
export const docTuyenEm = (p: Principal, sid: number): (() => unknown)[] => [() => tuyenCuaEm(p, sid),
  ...docTuyenLo(p, () => { napTruocPhamVi([sid]); return [{ loai: 'vi_pham', khoa: `em${sid}` }, ...khoaCuaEm(p, sid)]; }).slice(1)];   // câu dựng cả lô đã nằm trong `tuyenCuaEm`

/**
 * Hồ sơ lớp › Ý thức (v31 a1, dòng `DongYt31`): tóm tắt tuyến (chuỗi chấm · bước đang ở · việc của bước · hạn) của MỌI tuyến còn mở trong bảng — HV chờ xử lý
 * (`em{id}`), lần xử lý chờ Head / chờ thực hiện / xin thu hồi / chờ Trao đổi với PH, tình hình còn mở. MỘT lô `dungTuyenLo` cùng lời gọi bảng (không gọi
 * `/tuyen/:loai/:khoa` từng dòng — mockup v31 mục 7); khối Tuyến đầy đủ vẫn tải khi bung.
 */
type BangCoTuyen = Pick<BangYThucLop, 'nhom' | 'choBaoPh' | 'choThuHoi' | 'dongThoiGian' | 'tinhHinh' | 'sosMo'>;
export function chuoiYThucLop(p: Principal, b: BangCoTuyen): TomTuyen[] {
  const keys = khoaYThucLop(b);
  return keys.length ? dungTuyenLo(p, keys).map(tomTat) : [];
}
export function khoaYThucLop(b: BangCoTuyen): KhoaTuyen[] {
  const em = new Set<number>(), xl = new Set<number>();
  for (const x of [...Object.values(b.nhom).flat(), ...b.choBaoPh, ...b.choThuHoi]) {
    if (x.viPhamCho.some((v) => v.trangThai !== 'cho_duyet')) em.add(x.studentId);
    if (x.deXuat) xl.add(x.deXuat.id);
    if (x.thuHoi?.cho) xl.add(x.thuHoi.id);
  }
  for (const x of b.dongThoiGian) if (x.loai === 'xu-ly' && x.dangCho) xl.add(x.id);   // PR-D: cả lần TVV đã báo mà họp chưa xong
  return [...[...em].map((id) => ({ loai: 'vi_pham' as const, khoa: `em${id}` })), ...[...xl].map((id) => ({ loai: 'vi_pham' as const, khoa: String(id) })),
    ...b.tinhHinh.filter((x) => x.trangThai === 'mo').map((x) => ({ loai: 'tinh_hinh' as const, khoa: String(x.id) })),
    ...[...new Set(b.sosMo.map((x) => x.luot))].map((id) => ({ loai: 'phoi_hop' as const, khoa: String(id) }))];   // PR-D: hạn các lượt SOS → màu số trên tab (lượt chỉ tải khi mở tab)
}

/** Bảng nhiều em (Phối hợp SOS lớp / em): chuỗi chấm theo lượt — một lô cho cả bảng. */
export const chuoiPhoiHop = (p: Principal, attemptIds: readonly number[]): Record<number, TomTuyen> =>
  Object.fromEntries(dungTuyenLo(p, [...new Set(attemptIds)].map((id) => ({ loai: 'phoi_hop' as const, khoa: String(id) }))).map((t) => [Number(t.khoa), tomTat(t)]));
/** Đợt 81b: như trên cho tab hồ sơ HV, kèm `conCho` = số việc còn chờ ngoài việc đang ghi, đếm như thanh "Bạn cần làm" của khung SOS (`viecChoSos`, gồm cả Case).
 *  Người xem chỉ còn Case của mình thì dòng ghi Case gấp nhất của họ. Case đọc một câu cho các lượt còn chạy; hạn Case chỉ đọc khi phải ghi Case. */
export function chuoiPhoiHopHv(p: Principal, sid: number, attemptIds: readonly number[]): Record<number, TomTuyen> {
  const ts = dungTuyenLo(p, [...new Set(attemptIds)].map((id) => ({ loai: 'phoi_hop' as const, khoa: String(id) }))), sos = ts.filter((t) => !t.ketThuc && /^Phối hợp SOS/.test(t.tieuDe));
  const cases = sos.length && xemCaseHv(p, sid) ? caseCuaLuot(sos.map((t) => Number(t.khoa))) : null;
  return Object.fromEntries(ts.map((t) => {
    const tom = tomTat(t), id = Number(t.khoa);
    if (!sos.includes(t)) return [id, tom];
    const x = viecChoSos(t.buoc, cases?.get(id) ?? [], p.userId), conCho = Math.max(0, x.buoc.length + x.cases.length - 1);
    if (!x.cuaToi || x.buoc.length) return [id, { ...tom, conCho }];
    const ct = chiTietCaseMo(caseCuaCha(p, sid, x.cases)), han = (c: { id: number }) => ct.get(c.id)?.viecTiep?.han ?? null;
    const c = [...x.cases].sort((a, b) => (han(a) ?? '9999').localeCompare(han(b) ?? '9999'))[0];
    return [id, { ...tom, conCho, dangO: { ten: `${tenViecCase(c.trangThai, cungLoaiPa(c.cacPa))} ${tenMonNgan(c.ct, c.kyNang)}`, nguoi: p.fullName ?? null, han: han(c), viec: { loai: 'case', id: c.id }, laToi: true } }];
  }));
}

/**
 * LPB-2b (mockup v28 L2a): bảng Trao đổi với PH nhiều em nguồn Chuyển lớp — mỗi lệnh: lớp mới · tuần vào (mã tuần) · TVV của em + chuỗi chấm tuyến Chuyển lớp.
 * Hai câu cho cả lô (tên lệnh + tuyến theo lô), không N+1; lệnh ngoài quyền xem khung tuyến → chuỗi null.
 */
export function loChuyenLop(p: Principal, lenhIds: readonly number[]): Record<number, { lopCu: string | null; lopMoi: string | null; tuan: string | null; ngayVao: string | null; tvv: string | null; gvcnMoi: string | null; finalId: number | null; chuoi: TrangThaiBuoc[] | null }> {
  const ids = [...new Set(lenhIds)];
  if (!ids.length) return {};
  const homNay = demoToday();
  /* N171 (mockup v35 c2): + lớp cũ · GVCN lớp mới · lượt Final ở lớp cũ (Thực trạng) — cùng câu. */
  const dong = db().prepare(`SELECT l.id, c.code AS dich, cu.code AS nguon, l.tuan_bat_dau AS tuan, u.full_name AS tvv,
        (SELECT gu.full_name FROM teacher_assignments ta JOIN users gu ON gu.id = ta.user_id WHERE ta.class_id = l.lop_dich_id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn,
        (SELECT f.id FROM assessment_attempts f WHERE f.student_id = l.student_id AND f.class_id = l.lop_nguon_id AND f.kind = 'final' AND f.status != 'cancelled' ORDER BY f.id DESC LIMIT 1) AS final_id
      FROM lenh_chuyen_lop l LEFT JOIN classes c ON c.id = l.lop_dich_id LEFT JOIN classes cu ON cu.id = l.lop_nguon_id
      JOIN students s ON s.id = l.student_id LEFT JOIN users u ON u.id = s.consultant_user_id WHERE l.id IN (SELECT value FROM json_each(?1))`).all(JSON.stringify(ids)) as
    { id: number; dich: string | null; nguon: string | null; tuan: string | null; tvv: string | null; gvcn: string | null; final_id: number | null }[];
  const chuoi = new Map(dungTuyenLo(p, ids.map((id) => ({ loai: 'chuyen_lop' as const, khoa: String(id) }))).map((t) => [Number(t.khoa), t.buoc.map((b) => b.trangThai)]));
  return Object.fromEntries(dong.map((r) => [r.id, { lopCu: r.nguon, lopMoi: r.dich, tuan: r.tuan ? tuanLich(r.tuan, homNay) : null, ngayVao: r.tuan, tvv: r.tvv, gvcnMoi: r.gvcn, finalId: r.final_id, chuoi: chuoi.get(r.id) ?? null }]));
}

/* ---------------------------------------------------------------- theo dõi theo tuyến (C1) */

const NGAY_BUOC = 60;
/**
 * MỘT câu: (a) bước người xem đã làm — cột người làm của bảng nguồn (chỉ mục người làm; hai nhánh `yeu_cau_duyet` đi chỉ mục một phần theo `loai`), `luc` = mốc
 * hành động của CHÍNH người đó (PTA rà #2231 P1-2: không `updated_at` — người khác làm bước sau không làm tuyến đã bỏ hiện lại) · (b) việc N58 người xem theo
 * dõi — chỉ việc còn mở hoặc đóng trong 7 ngày (P2-8). `?1` người · `?2` mốc 60 ngày · `?3` mốc 7 ngày.
 * ponytail: bước làm quá 60 ngày mà tuyến còn mở thì rơi khỏi tab (người theo dõi việc N58 vẫn thấy) — nới cửa sổ nếu chủ SP cần.
 */
export const SQL_TUYEN_THEO_DOI = `SELECT 'vi_pham' AS l, m.id AS k, CASE WHEN m.created_by = ?1 THEN m.created_at ELSE m.confirmed_at END AS luc, 'lam' AS nguon, NULL AS viec
       FROM discipline_measures m   -- RA-2711: người lập · người xác nhận "Đã thực hiện" MỘT vế (OR hai chỉ mục)
       WHERE (m.created_by = ?1 AND m.status NOT IN ('nhap', 'rut') AND m.created_at >= ?2) OR (m.confirmed_by = ?1 AND m.confirmed_at >= ?2)
     UNION ALL SELECT 'vi_pham', y.doi_tuong_id, y.xu_ly_luc, 'lam', NULL FROM yeu_cau_duyet y
       WHERE y.nguoi_duyet = ?1 AND y.loai IN ('y_thuc', 'thu_hoi_y_thuc') AND y.doi_tuong_loai = 'discipline_measure' AND COALESCE(y.xu_ly_luc, y.tao_luc) >= ?2
     UNION ALL SELECT 'vi_pham', y.doi_tuong_id, y.tao_luc, 'lam', NULL FROM yeu_cau_duyet y
       WHERE y.loai = 'thu_hoi_y_thuc' AND y.nguoi_xin = ?1 AND COALESCE(y.xu_ly_luc, y.tao_luc) >= ?2
     UNION ALL SELECT 'vi_pham', COALESCE(t.measure_id, ${XL_CUA_VI_PHAM('t.violation_id', 't.tra_luc')}), t.xong_luc, 'lam', NULL
       FROM vi_pham_tra_lai t WHERE t.xong_boi = ?1 AND t.xong_luc >= ?2
     UNION ALL SELECT 'phoi_hop', x.attempt_id, x.performed_on, 'lam', NULL FROM sos_coordination_actions x WHERE x.performed_by = ?1 AND x.status = 'done' AND x.performed_on >= ?2
     UNION ALL SELECT CASE WHEN mp.xu_ly_id IS NOT NULL THEN 'vi_pham' ELSE 'phoi_hop' END, COALESCE(mp.xu_ly_id, x.attempt_id), mp.xong_luc, 'lam', NULL
       FROM meeting_phan mp LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE mp.xong_boi = ?1 AND mp.xong_luc >= ?2
     UNION ALL SELECT 'tinh_hinh', t.id, t.tao_luc, 'lam', NULL FROM tinh_hinh_hoc_tap t WHERE t.nguoi_gui = ?1 AND t.tao_luc >= ?2
     /* RA-2711 (N72 ①): người ghi Trao đổi với PH (mỗi lần ghi) là người đã làm một bước (18 / 20 vế — còn 2 chỗ). */
     UNION ALL SELECT CASE WHEN b.measure_id IS NOT NULL OR b.bao_lai_cua IS NOT NULL THEN 'vi_pham' WHEN b.phoi_hop_id IS NOT NULL THEN 'phoi_hop'
           WHEN b.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' ELSE 'chuyen_lop' END,
         COALESCE(b.measure_id, b.bao_lai_cua, (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = b.phoi_hop_id), b.tinh_hinh_id, b.lenh_chuyen_id), l.ghi_luc, 'lam', NULL
       FROM viec_bao_ph_lan l JOIN viec_bao_ph b ON b.id = l.viec_id WHERE l.ghi_boi = ?1 AND l.ghi_luc >= ?2 AND b.nhac_nho_id IS NULL   -- N301: nhắc nhở không có tuyến
     UNION ALL SELECT 'cap_bac', y.id, CASE WHEN y.nguoi_xin = ?1 THEN y.tao_luc ELSE y.xu_ly_luc END, 'lam', NULL FROM yeu_cau_duyet y   -- RA-2711: người xin · người duyệt MỘT vế (OR hai chỉ mục)
       WHERE ((y.nguoi_xin = ?1 AND y.loai = 'sua_khai_bac') OR (y.nguoi_duyet = ?1 AND y.loai = 'sua_khai_bac')) AND COALESCE(y.xu_ly_luc, y.tao_luc) >= ?2
     UNION ALL SELECT CASE WHEN b.measure_id IS NOT NULL OR b.bao_lai_cua IS NOT NULL THEN 'vi_pham' WHEN b.phoi_hop_id IS NOT NULL THEN 'phoi_hop'
           WHEN b.tinh_hinh_id IS NOT NULL THEN 'tinh_hinh' ELSE 'chuyen_lop' END,
         COALESCE(b.measure_id, b.bao_lai_cua, (SELECT x.attempt_id FROM sos_coordination_actions x WHERE x.id = b.phoi_hop_id), b.tinh_hinh_id, b.lenh_chuyen_id), t.luc, t.nguon, 'bao_ph:' || b.id
       FROM viec_theo_doi t JOIN viec_bao_ph b ON b.id = t.ref_id WHERE t.user_id = ?1 AND t.loai = 'bao_ph' AND b.nhac_nho_id IS NULL
         AND (b.trang_thai = 'mo' OR COALESCE(b.bo_luc, (SELECT MAX(l.ghi_luc) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id), b.tao_luc) >= ?3)
     UNION ALL SELECT 'phoi_hop', x.attempt_id, t.luc, t.nguon, 'phoi_hop:' || x.id FROM viec_theo_doi t JOIN sos_coordination_actions x ON x.id = t.ref_id
       WHERE t.user_id = ?1 AND t.loai = 'phoi_hop' AND (x.status = 'pending' OR x.updated_at >= ?3)
     UNION ALL SELECT CASE WHEN mp.xu_ly_id IS NOT NULL THEN 'vi_pham' ELSE 'phoi_hop' END, COALESCE(mp.xu_ly_id, x.attempt_id), t.luc, t.nguon, 'meeting:' || mp.id
       FROM viec_theo_doi t JOIN meeting_phan mp ON mp.id = t.ref_id LEFT JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE t.user_id = ?1 AND t.loai = 'meeting' AND (mp.trang_thai = 'mo' OR mp.xong_luc >= ?3)
     /* PR SOS-chính (PTA 02/12): người theo dõi việc chính "SOS · {HV}" (khoá = lượt) — 19 / 20 vế. Tuyến xong quá 7 ngày bị bỏ ở theoDoiTuyen. */
     UNION ALL SELECT 'phoi_hop', t.ref_id, t.luc, t.nguon, 'sos:' || t.ref_id FROM viec_theo_doi t WHERE t.user_id = ?1 AND t.loai = 'sos'
     UNION ALL SELECT 'tinh_hinh', th.id, t.luc, t.nguon, 'tinh_hinh:' || th.id FROM viec_theo_doi t JOIN tinh_hinh_hoc_tap th ON th.id = t.ref_id
       WHERE t.user_id = ?1 AND t.loai = 'tinh_hinh' AND (th.trang_thai = 'mo' OR COALESCE(th.tra_loi_luc, th.rut_luc) >= ?3)
     UNION ALL SELECT 'vi_pham', COALESCE(tl.measure_id, ${XL_CUA_VI_PHAM('tl.violation_id', 'tl.tra_luc')}), t.luc, t.nguon, 'tra_lai:' || tl.id
       FROM viec_theo_doi t JOIN vi_pham_tra_lai tl ON tl.id = t.ref_id WHERE t.user_id = ?1 AND t.loai = 'tra_lai' AND (tl.trang_thai = 'mo' OR tl.xong_luc >= ?3)
     UNION ALL SELECT 'vi_pham', 'em' || xl.id, t.luc, t.nguon, 'xu_ly:' || xl.id FROM viec_theo_doi t JOIN viec_xu_ly xl ON xl.id = t.ref_id
       WHERE t.user_id = ?1 AND t.loai = 'xu_ly' AND xl.trang_thai = 'mo'
     UNION ALL SELECT 'vi_pham', m.id, t.luc, t.nguon, 'da_thuc_hien:' || m.id FROM viec_theo_doi t JOIN discipline_measures m ON m.id = t.ref_id
       WHERE t.user_id = ?1 AND t.loai = 'da_thuc_hien' AND (m.status = 'da_duyet' OR COALESCE(m.updated_at, m.created_at) >= ?3)
     /* LPB-0 (N73 ④, 4.7): BPXL đã xác nhận · người theo dõi việc Nhận thông tin — người ra lệnh / người lưu phân công / phụ trách chính (GVCN lớp → Head) là người
        theo dõi mặc định của việc đó (đi vế viec_theo_doi, không thêm vế; tối đa 20 vế UNION — Turso). */
     UNION ALL SELECT CASE v.loai WHEN 'doi_gv' THEN 'doi_gv' ELSE 'chuyen_lop' END, CASE v.loai WHEN 'doi_gv' THEN v.id ELSE d.lenh_id END, v.xong_luc, 'lam', NULL
       FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id AND COALESCE(d.mau, '') != 'x' WHERE v.xong_boi = ?1 AND v.xong_luc >= ?2
     UNION ALL SELECT CASE v.loai WHEN 'doi_gv' THEN 'doi_gv' ELSE 'chuyen_lop' END, CASE v.loai WHEN 'doi_gv' THEN v.id ELSE d.lenh_id END, t.luc, t.nguon, 'nhan_tin:' || v.id
       FROM viec_theo_doi t JOIN viec_nhan_tin v ON v.id = t.ref_id JOIN viec_nhan_tin_dong d ON d.viec_id = v.id AND COALESCE(d.mau, '') != 'x'
       WHERE t.user_id = ?1 AND t.loai = 'nhan_tin' AND (v.trang_thai = 'mo' OR COALESCE(v.xong_luc, v.bo_luc) >= ?3)`;

type TheoDoiTho = { k: KhoaTuyen; lam: string | null; tay: string | null; viec: string[] };
type DongTheoDoiTho = { l: LoaiTuyen; k: number | string | null; luc: string | null; nguon: string; viec: string | null };
/* Cột thời gian nơi ghi giờ thật, nơi ghi ngày nghiệp vụ — lấy mốc sớm hơn của hai (bản chính hai mốc trùng). */
const gocTheoDoi = () => [demoToday(), new Date().toISOString().slice(0, 10)].sort()[0];
const dongTheoDoi = (uid: number, goc = gocTheoDoi()) => db().prepare(SQL_TUYEN_THEO_DOI).all(uid, addDaysIso(goc, -NGAY_BUOC), addDaysIso(goc, -7)) as DongTheoDoiTho[];
/** "Bỏ theo dõi" cả tuyến còn hiệu lực: chính người đó chưa làm thêm bước / theo dõi tay sau lần bỏ. */
const conBo = (boLuc: string, lam: string | null, tay: string | null) => !(lam && lam > boLuc) && !(tay && tay > boLuc);
/** Câu con: tuyến (l, k) của việc `?2` như tab Đang theo dõi gom. null: loại việc không thuộc tuyến nào. */
const TUYEN_TAB_SQL = (loai: string): string | null => (loai === 'xu_ly' ? `SELECT 'vi_pham' AS l, 'em' || CAST(?2 AS INTEGER) AS k` : loai === 'da_thuc_hien' ? `SELECT 'vi_pham' AS l, CAST(?2 AS INTEGER) AS k`
  : loai === 'sos' ? `SELECT 'phoi_hop' AS l, CAST(?2 AS INTEGER) AS k`
  : loai === 'nhan_tin' ? `SELECT CASE v.loai WHEN 'doi_gv' THEN 'doi_gv' ELSE 'chuyen_lop' END AS l, CASE v.loai WHEN 'doi_gv' THEN v.id ELSE d.lenh_id END AS k FROM viec_nhan_tin v JOIN viec_nhan_tin_dong d ON d.viec_id = v.id AND COALESCE(d.mau, '') != 'x' WHERE v.id = ?2`
  : loai in KHOA_VIEC_SQL ? KHOA_VIEC_SQL[loai as keyof typeof KHOA_VIEC_SQL].replace(/\?$/, '?2') : null);
const VIEC_TRONG_BO = (loai: string) => `(b_.loai, b_.khoa) IN (SELECT l, CAST(k AS TEXT) FROM (${TUYEN_TAB_SQL(loai)}))`;
/**
 * Đợt 60a: các lần "Bỏ theo dõi" cả tuyến chứa việc `?2` (JSON) — khung đọc CÙNG câu khác, `nguoiBoTuyen` lọc.
 * ponytail: quét cả bảng `tuyen_bo_theo_doi` (khoá chính theo người; bản chép thật 0 dòng) — thêm chỉ mục (loai, khoa) khi bảng quá vài nghìn dòng.
 */
export const BO_TUYEN_SQL = (loai: string): string => (TUYEN_TAB_SQL(loai) ? `(SELECT json_group_array(json_array(b_.loai, b_.khoa, b_.user_id, b_.luc${loai === 'nhan_tin' ? `, (SELECT COUNT(DISTINCT k) FROM (${TUYEN_TAB_SQL(loai)}))` : ''})) FROM tuyen_bo_theo_doi b_ WHERE ${VIEC_TRONG_BO(loai)})` : 'NULL');
/** Người đã bỏ theo dõi cả tuyến, CÙNG điều kiện với tab: khung thôi ghi tên. Riêng tuyến SOS (`nguoiBoSos`) còn dùng để thôi gửi tin (`nguoiBoTinSos`, N539 ㉒); tuyến khác người nhận tin không đổi. `md`: tab giấu cả việc theo dõi mặc định của tuyến đó. */
export function nguoiBoTuyen(boJson: string | null | undefined, loai: string): { dong: Set<number>; md: Set<number> } {
  const cua = new Map<number, DongTheoDoiTho[]>(), dongCua = (u: number) => cua.get(u) ?? cua.set(u, dongTheoDoi(u)).get(u)!;   // một câu mỗi người đã bỏ (hiếm)
  const con = (JSON.parse(boJson ?? '[]') as [loai: string, khoa: string, nguoi: number, luc: string, soTuyen?: number][]).filter(([l, k, u, luc]) =>
    dongCua(u).every((r) => r.l !== l || String(r.k) !== k || (r.nguon !== 'lam' && r.nguon !== 'tay') || conBo(luc, r.luc, null)));
  /* Nhận thông tin của nhiều HV nằm trong nhiều tuyến: còn theo dõi một tuyến thì việc vẫn ở tab. */
  return { dong: new Set(con.flatMap(([, , u, , n = 1]) => (con.filter((x) => x[2] === u).length >= n ? [u] : []))), md: new Set(con.flatMap(([l, , u]) => (l === 'vi_pham' || l === 'phoi_hop' || loai === 'tinh_hinh' ? [u] : []))) };
}
/** Người đã bỏ theo dõi tuyến Phối hợp SOS của lượt (một câu). */
export const nguoiBoSos = (luot: number): Set<number> => nguoiBoTuyen((db().prepare(`SELECT ${BO_TUYEN_SQL('sos')} AS b, ?1 AS l`).get('sos', luot) as { b: string }).b, 'sos').md;
/** TRONG tx: được thêm lại vào ô Theo dõi của việc → hết "Bỏ theo dõi" cả tuyến. */
export function hetBoTuyen(loai: string, id: number, uids: readonly number[]): void {
  if (TUYEN_TAB_SQL(loai)) db().prepare(`DELETE FROM tuyen_bo_theo_doi AS b_ WHERE b_.user_id IN (SELECT value FROM json_each(?1)) AND ${VIEC_TRONG_BO(loai)}`).run(JSON.stringify(uids), id);
}
function tuyenTheoDoi(p: Principal): TheoDoiTho[] {
  const goc = gocTheoDoi(), rows = dongTheoDoi(p.userId, goc);
  const gom = new Map<string, TheoDoiTho>();
  const moi = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);
  for (const r of rows) {
    if (r.k == null) continue;
    const key = `${r.l}:${r.k}`;
    const g = gom.get(key) ?? gom.set(key, { k: { loai: r.l, khoa: String(r.k) }, lam: null, tay: null, viec: [] }).get(key)!;
    /* Theo dõi tay (`tay`) thêm SAU lần bỏ theo dõi tuyến thì hiện lại; theo dõi mặc định (`gvcn`, `head`…) theo việc mới sinh thì không (đặc tả 4.5). */
    if (r.nguon === 'lam') g.lam = moi(g.lam, r.luc);
    else { if (r.nguon === 'tay') g.tay = moi(g.tay, r.luc); if (r.viec) g.viec.push(r.viec); }
  }
  /* N258 (chủ SP 16/12) · N470: mỗi SOS MỘT dòng — việc chính SOS có người theo dõi mặc định GVCN · GVBM · TVV · Head CN · GĐCN TÍNH KHI ĐỌC (không dòng `viec_theo_doi`).
     Ứng viên: lượt SOS của HV ở chi nhánh tôi giữ Head / GĐCN, lớp tôi dạy hoặc HV tôi là TVV, còn mở / mới đổi trong 7 ngày; giữ đúng người mặc định bằng `chaCuaLuot`
     (cùng luật panel: trừ người phụ trách, người đang giữ bước, người đã bỏ). 0 câu với vai khác. */
  const tu7 = addDaysIso(goc, -7);
  for (const [loai, khoa, viec] of [...sosMacDinh(p, tu7).map((id) => ['phoi_hop', String(id), `sos:${id}`] as const), ...viPhamMacDinh(p, tu7)]) {
    const key = `${loai}:${khoa}`;
    const g = gom.get(key) ?? gom.set(key, { k: { loai, khoa }, lam: null, tay: null, viec: [] }).get(key)!;
    if (!g.viec.includes(viec)) g.viec.push(viec);
  }
  return [...gom.values()];
}

/** Nơi tôi có thể là người theo dõi mặc định: chi nhánh tôi giữ Head / GĐCN, lớp tôi đang dạy, HV tôi là TVV. null = không vai nào trong đó (0 câu). */
function phamViMacDinh(p: Principal): [cn: string, lop: string] | null {
  const cn = [...new Set(p.grants.filter((g) => g.branchId != null && (laVaiThat(g, 'manager') || laVaiThat(g, VAI_GDCN))).map((g) => g.branchId))];
  const homNay = demoToday();
  const lop = [...new Set(phanCongDangHoatDong().filter((r) => r.userId === p.userId && r.effectiveFrom <= homNay && (r.effectiveTo == null || r.effectiveTo >= homNay)).map((r) => r.classId))];
  return cn.length || lop.length || p.roleKeys.includes('consultant') ? [JSON.stringify(cn), JSON.stringify(lop)] : null;
}
/** HV trong phạm vi đó: `hv(sid)`. ?1 chi nhánh · ?2 lớp (JSON) · ?4 người xem. */
const HV_MAC_DINH = `cn_(id) AS (SELECT value FROM json_each(?1)),
      lop_(id) AS (SELECT value FROM json_each(?2) UNION SELECT c.id FROM classes c WHERE c.branch_id IN (SELECT id FROM cn_)),
      hv(sid) AS (SELECT e.student_id FROM enrollments e WHERE e.class_id IN (SELECT id FROM lop_) AND e.status = 'active' UNION SELECT s.id FROM students s WHERE s.branch_id IN (SELECT id FROM cn_)
        UNION SELECT s.id FROM students s WHERE s.consultant_user_id = ?4   -- N470: HV tôi là TVV
        UNION SELECT a.student_id FROM viec_sos_cha c JOIN assessment_attempts a ON a.id = c.attempt_id WHERE c.phu_trach_id = ?4)   -- Đợt 42a: việc chính SOS giao tay cho tôi`;

/**
 * N470, Đợt 42a (A9): Xử lý vi phạm / Đã thực hiện mà tôi là người theo dõi mặc định — panel tính khi đọc (`macDinhCua`), tab dựng dòng tuyến tương ứng, CÙNG `theoDoiMacDinh`: còn mở
 * hoặc xong trong 7 ngày, trừ việc tôi đã bỏ (T1); người đang giữ một bước (kể cả người giữ Xử lý vi phạm) thì `theoDoiTuyen` bỏ. Không vai nào trong `phamViMacDinh`: 0 câu.
 */
function viPhamMacDinh(p: Principal, tu: string): (readonly ['vi_pham', khoa: string, viec: string])[] {
  const pv = phamViMacDinh(p);
  if (!pv) return [];
  const chuaBo = (loai: string, id: string) => `NOT COALESCE((SELECT x.moi IS NULL FROM viec_giao_lan x WHERE x.loai = '${loai}' AND x.ref_id = ${id} AND x.truong = 'theo_doi' AND (x.cu = ?5 OR x.moi = ?5) ORDER BY x.id DESC LIMIT 1), 0)`;
  const cot = `s.consultant_user_id AS tvv, ${CHI_NHANH_EM} AS cn, (SELECT json_group_array(l.class_id) FROM (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC) l) AS lop`;
  const ds = (db().prepare(`WITH ${HV_MAC_DINH}
     SELECT s.id AS sid, NULL AS xl, NULL AS pt, ${cot} FROM hv JOIN students s ON s.id = hv.sid
       WHERE EXISTS (SELECT 1 FROM violations v WHERE v.student_id = s.id AND ${VP_CHUA_XU_LY}) AND ${chuaBo('xu_ly', 's.id')}
     UNION ALL SELECT s.id, m.id, m.phu_trach_id, ${cot} FROM hv JOIN students s ON s.id = hv.sid JOIN discipline_measures m ON m.student_id = s.id
       WHERE (m.status = 'da_duyet' OR (m.status = 'done' AND COALESCE(m.updated_at, m.created_at) >= ?3)) AND ${chuaBo('da_thuc_hien', 'm.id')}`)
    .all(...pv, tu, p.userId, String(p.userId)) as { sid: number; xl: number | null; pt: number | null; tvv: number | null; cn: number | null; lop: string }[]).filter((r) => {
    const lop = JSON.parse(r.lop) as number[], gvcn = gvcnCuaLop(lop[0]);
    return theoDoiMacDinh({ nhom: 'vi_pham', cn: r.cn, lop, gvcn, tvv: [r.tvv], tru: r.xl == null ? [] : [r.pt ?? gvcn ?? headCua(r.cn)] }).some((x) => x.u === p.userId);
  });
  const cho = ds.filter((r) => r.xl == null).map((r) => r.sid);
  return [...(cho.length ? emChoXuLy(cho, demoToday()).can : []).map((sid) => ['vi_pham', `em${sid}`, `xu_ly:${sid}`] as const),
    ...ds.flatMap((r) => (r.xl == null ? [] : [['vi_pham', String(r.xl), `da_thuc_hien:${r.xl}`] as const]))];
}

/** Lượt SOS mà tôi là người theo dõi MẶC ĐỊNH việc chính (N258, N470), chưa có dòng theo dõi riêng. */
function sosMacDinh(p: Principal, tu: string): number[] {
  const pv = phamViMacDinh(p);
  if (!pv) return [];
  /* Ứng viên = tuyến còn hoạt động: dòng Phối hợp còn chờ / việc con (Trao đổi với PH · phần Meeting · việc tay) còn mở / đổi hoặc việc chính xong trong 7 ngày.
     KHÔNG cắt theo riêng việc chính đã Xong — `theoDoiTuyen` lọc theo cả tuyến (kết thúc > 7 ngày thì ẩn), CÙNG luật với dòng theo dõi tay (bấm thử PR-25: Head tay ↔ Head mặc định thấy khác). */
  /* Đợt 42a: thêm lượt còn Case mở, hoặc Case cuối đóng trong 7 ngày (`idx_case_attempt`). */
  const CASE_GAN = `EXISTS (SELECT 1 FROM sos_cases k WHERE k.attempt_id = x.attempt_id AND k.tam = 0 AND (k.status != 'done' OR k.closed_at >= ?3))`;
  const ds = (db().prepare(`WITH ${HV_MAC_DINH}
    SELECT DISTINCT x.attempt_id AS id, ${CASE_GAN} AS ca FROM hv JOIN sos_coordination_actions x ON x.student_id = hv.sid LEFT JOIN viec_sos_cha vc ON vc.attempt_id = x.attempt_id
     WHERE x.attempt_id IS NOT NULL AND (x.status = 'pending' OR COALESCE(x.removed_at, x.updated_at, x.created_at) >= ?3 OR vc.xong_luc >= ?3 OR ${CASE_GAN}
         OR EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.phoi_hop_id = x.id AND v.trang_thai = 'mo')
         OR (x.status != 'removed' AND EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.phoi_hop_id = x.id AND mp.trang_thai = 'mo'))
         OR EXISTS (SELECT 1 FROM tasks t_ WHERE t_.cha_loai = 'sos' AND t_.cha_id = x.attempt_id AND t_.progress NOT IN ('done', 'stopped')))
       AND NOT EXISTS (SELECT 1 FROM viec_theo_doi z WHERE z.loai = 'sos' AND z.ref_id = x.attempt_id AND z.user_id = ?4)`)
    .all(...pv, tu, p.userId) as { id: number; ca: number }[]);
  const ids = ds.map((r) => r.id), coCase = new Set(ds.flatMap((r) => (r.ca ? [r.id] : [])));
  if (!ids.length) return [];
  const cha = chaCuaLuot(ids, undefined, { boMoTa: true });   // chỉ đọc người theo dõi: không `p` (bỏ quyền sửa / ẩn điểm), không mô tả — 3 câu cho mọi lượt
  /* Đợt 42a: người phụ trách việc chính cũng có dòng khi tuyến hết bước mà còn Case — lúc đó Công việc của họ không còn dòng nào về tuyến này. */
  const laChinh = (id: number, c: ChaSos) => coCase.has(id) && c.phuTrach?.id === p.userId && c.trangThai !== 'mo' && !c.conMo;
  return ids.filter((id) => { const c = cha.get(id); return !!c && (laChinh(id, c) || c.theoDoi.some((t) => t.id === p.userId && t.nguon === 'mac_dinh' && !t.giu)); });
}

/** Bảng "đã bỏ theo dõi tuyến" (migrate `prTuyen0`, `schema.sql`). */
export const BANG_BO_THEO_DOI_TUYEN = `CREATE TABLE IF NOT EXISTS tuyen_bo_theo_doi (
  loai TEXT NOT NULL, khoa TEXT NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id), luc TEXT NOT NULL,
  PRIMARY KEY (user_id, loai, khoa)
)`;
/** Lần bỏ theo dõi của người xem. P2-7: DB chưa migrate (chưa có bảng) → như chưa bỏ, đường đọc không 500. */
function lanBo(p: Principal): { bo: Map<string, string>; giao: Set<string> } {
  try {
    /* N287: đọc CÙNG câu việc đang theo dõi (`theoDoiCua`) — Head theo dõi việc chi nhánh khác không thêm câu. */
    const ds = db().prepare(`SELECT loai || ':' || khoa AS k, luc AS luc, NULL AS tay FROM tuyen_bo_theo_doi WHERE user_id = ?1 UNION ALL SELECT k, NULL, tay FROM (${THEO_DOI_CUA})
      UNION ALL SELECT 'giao:' || vc.attempt_id, '', NULL FROM viec_sos_cha vc WHERE vc.phu_trach_id IS NOT NULL   -- N287 ①: việc chính SOS tôi là người giao gần nhất
        AND (SELECT l.boi FROM viec_giao_lan l WHERE l.loai = 'sos' AND l.ref_id = vc.attempt_id AND l.truong = 'phu_trach' ORDER BY l.id DESC LIMIT 1) = ?1
      UNION ALL SELECT 'giao:xu_ly:' || xl.id, '', NULL FROM viec_theo_doi t JOIN viec_xu_ly xl ON xl.id = t.ref_id   -- Xử lý vi phạm tôi giao: chỉ có ở dòng tuyến
       WHERE t.user_id = ?1 AND t.loai = 'xu_ly' AND xl.trang_thai = 'mo' AND xl.giao_boi = ?1`)
      .all(p.userId) as { k: string; luc: string | null; tay: number }[];
    theoDoiCua(p, () => ds.filter((r) => r.luc === null));
    return { bo: new Map(ds.flatMap((r) => (r.luc ? [[r.k, r.luc]] : []))), giao: new Set(ds.flatMap((r) => (r.luc === '' ? [r.k.slice(5)] : []))) };
  } catch (e) {
    if (/no such table/i.test(String((e as Error)?.message))) return { bo: new Map(), giao: new Set() };
    throw e;
  }
}

export type DongTheoDoiTuyen = {
  loai: LoaiTuyen; khoa: string; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  /** "Đang ở {bước} · {người}" hoặc "Xong {ngày}". */ nhan: string; /** Nhiều bước cùng lúc: bước có hạn gần nhất và người giữ. */ gan?: { ten: string; nguoi: string | null };
  han: string | null; gio?: string | null; quaHan: boolean; ketThuc: boolean; ketThucLuc: string | null;
  chuoi: TrangThaiBuoc[];
  /** Việc N58 của tuyến mà người xem đang theo dõi (`loai:refId`) — gom vào dòng tuyến; web bỏ các dòng này khỏi `nhom`. */ viec: string[];
  /** LPB-0 (4.7): Chuyển lớp — MỘT dòng mỗi lô (lớp nguồn × ngày ra lệnh): khoá các tuyến em (mở ra chuỗi chấm từng em). */ khoaLo?: string[];
  lo?: string; chuaBaoPh?: boolean;
  /** N287 ①: việc chính SOS / Xử lý vi phạm tôi giao. */ toiGiao?: true;
  /** Đợt 42a (N479), tuyến Phối hợp SOS: hết bước, còn Case mở → không hạn, không đỏ, chưa đóng; kỹ năng và người giữ các Case đó. Người không xem được Case của HV không nhận ba trường này. */
  chiConCase?: true; kns?: string[]; nguoiGiu?: string[];
  /** Mức SOS, số MT của lượt, "x/n" bước. */ sos?: number | null; mt?: number | null; tien?: { xong: number; tong: number };
  /** Tuyến Vi phạm: bậc, `neu` = bậc nếu xử lý. Người chỉ xếp lịch họp (N218) không nhận. */ bac?: { ten: string; neu?: true };
  /** GVCN chưa chọn bước · mọi bước còn lại đang chờ Head duyệt. */ choSos?: 'chon' | 'duyet';
  /** Công việc mới: chi nhánh của tuyến (như dòng việc) · tên HV của dòng gộp lô — ô tìm. */ cn: number | null; tenHv?: string[];
};

/** LPB-0 (4.7): gom tuyến Chuyển lớp cùng lô thành một dòng "Chuyển lớp · {lớp cũ} · n em · còn k em chưa báo PH" — danh sách không dài theo số em. */
function gopLo(ra: DongTheoDoiTuyen[]): DongTheoDoiTuyen[] {
  const lo = new Map<string, DongTheoDoiTuyen[]>();
  const out: DongTheoDoiTuyen[] = [];
  for (const d of ra) {
    if (d.loai !== 'chuyen_lop' || !d.lo) { out.push(d); continue; }
    (lo.get(d.lo) ?? lo.set(d.lo, []).get(d.lo)!).push(d);
  }
  for (const ds of lo.values()) {
    if (ds.length === 1) { out.push(ds[0]); continue; }
    const conBao = ds.filter((d) => d.chuaBaoPh).length;
    const ketThuc = ds.every((d) => d.ketThuc);
    const som = ds.reduce((a, d) => (soHanGio(d.han, d.gio, a.han, a.gio) < 0 ? d : a));   // N326
    const den = [...new Set(ds.flatMap((d) => d.tieuDe.split(' → ')[1] ?? []))];
    out.push({ ...ds[0], tieuDe: `${ds[0].tieuDe.split(' → ')[0]}${den.length ? ` → ${den.length > 2 ? `${den.length} lớp` : den.join(', ')}` : ''} · ${ds.length} HV`, studentId: null, studentName: null,
      nhan: ketThuc ? ds[0].nhan : conBao ? `còn ${conBao} HV chưa báo PH` : `${ds.filter((d) => !d.ketThuc).length} HV đang chuyển`,
      han: som.han, gio: som.gio, quaHan: ds.some((d) => d.quaHan), ketThuc, ketThucLuc: ketThuc ? ds.map((d) => d.ketThucLuc ?? '').sort().at(-1) || null : null,
      chuoi: ds.flatMap((d) => d.chuoi), tenHv: ds.flatMap((d) => d.studentName ?? []), viec: ds.flatMap((d) => d.viec), khoaLo: ds.map((d) => d.khoa) });
  }
  return out;
}

/** Tuyến SOS đang chờ gì trước khi chạy tiếp: GVCN chọn bước, hoặc mọi bước còn lại chờ Head duyệt bỏ. */
const choSos = (t: TuyenNoi): Pick<DongTheoDoiTuyen, 'choSos'> => {
  const mo = t.buoc.filter((b) => khongPhaiCon(b) && (b.trangThai === 'dang' || b.trangThai === 'tam_dung'));
  return mo.some((b) => b.trangThai === 'dang' && b.khoa === `x${t.chonSos?.row.id}`) ? { choSos: 'chon' } : mo.length && mo.every((b) => b.trangThai === 'tam_dung') ? { choSos: 'duyet' } : {};
};
/**
 * Tab Đang theo dõi (N72 ①): MỘT dòng một tuyến — tuyến còn mở hoặc xong trong 7 ngày; bỏ tuyến mà người xem đang giữ bước đang ở (đã ở "Của tôi").
 * Theo dõi khi đã làm một bước lúc tuyến CÒN MỞ (P2-3 — người làm bước kết thúc tuyến không theo dõi). Tuyến đã "Bỏ theo dõi" lọc TRƯỚC khi dựng (P2-8);
 * `an` = khoá việc N58 của các tuyến đó — đường lọc khỏi `nhom` (P1-3). Theo dõi suy ra không là quyền đọc: ngoài quyền (C3) thì bỏ.
 */
export function theoDoiTuyen(p: Principal, them: ReadonlyMap<string, string[]> = new Map()): { tuyen: DongTheoDoiTuyen[]; an: Set<string> } {
  const an = new Set<string>(), anSos: string[] = [], macDinh = new Map<string, string[]>();   // `macDinh`: việc trong `them` chỉ theo dõi mặc định (không dòng `viec_theo_doi`)
  const ds0 = tuyenTheoDoi(p);
  /* N298 ⑦: việc tôi theo dõi thuộc một lần xử lý (`them`: khoá tuyến → việc) → gom vào dòng tuyến đó; chưa có dòng thì dựng — một HV một lần xử lý MỘT dòng. */
  for (const [k, viec] of them) {
    const d = ds0.find((x) => `${x.k.loai}:${x.k.khoa}` === k), them0 = viec.filter((v) => !d?.viec.includes(v));
    macDinh.set(k, them0);
    if (d) d.viec.push(...them0);
    else { const i = k.indexOf(':'); ds0.push({ k: { loai: k.slice(0, i) as LoaiTuyen, khoa: k.slice(i + 1) }, lam: null, tay: null, viec: [...viec] }); }
  }
  if (!ds0.length) return { tuyen: [], an };
  const { bo, giao } = lanBo(p);
  const con = ds0.filter((d) => {
    const boLuc = bo.get(`${d.k.loai}:${d.k.khoa}`);
    /* "Bỏ theo dõi" thắng cho tới khi CHÍNH người đó làm thêm bước / theo dõi tay sau lần bỏ. */
    if (!boLuc || !conBo(boLuc, d.lam, d.tay)) return true;
    for (const v of d.viec) an.add(v);
    if (d.k.loai === 'phoi_hop') anSos.push(d.k.khoa);
    return false;
  });
  for (const d of con) for (const v of d.viec) an.delete(v);   // việc chung của nhiều tuyến (Nhận thông tin nhiều HV): còn theo dõi một tuyến thì còn việc
  if (anSos.length) for (const r of db().prepare(`SELECT v.id FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id IN (SELECT CAST(value AS INTEGER) FROM json_each(?))`)
    .all(JSON.stringify(anSos)) as { id: number }[]) an.add(`bao_ph:${r.id}`);   // theo dõi mặc định (không dòng) của Trao đổi với PH trong SOS đã bỏ theo dõi
  const theo = new Map(con.map((d) => [`${d.k.loai}:${d.k.khoa}`, d]));
  const homNay = demoToday(), luc = gioNay(), gioCua = gioBuocLo();   // N326
  const tu = addDaysIso(homNay, -7);   // ngày bước (ngày nghiệp vụ) — như "Vừa xong 7 ngày"
  const ra: DongTheoDoiTuyen[] = [];
  const xem = themViecCon(dungLo(con.map((d) => d.k))).filter((t) => xemKhung(p, t)).map((t) => ({ t, x: xuat(p, t) }));
  /* Đợt 42a: tuyến SOS hết bước mà còn Case thì chưa đóng; hết Case thì ngày kết thúc là ngày muộn hơn giữa bước cuối và Case cuối. Một câu cho cả lô, 0 câu khi không có tuyến nào hết bước. */
  const caseCua = caseMoLo(xem.flatMap(({ t, x }) => (t.luotSos && x.ketThuc && xemCaseHv(p, t.em!.id) ? [Number(t.khoa)] : [])));
  for (const { t, x: x0 } of xem) {
    const d = theo.get(`${t.loai}:${t.khoa}`)!, cs = t.luotSos && caseCua.get(Number(t.khoa)), chiConCase = !!cs?.kns.length;
    const x = chiConCase ? { ...x0, ketThuc: false, ketThucLuc: null } : cs?.dongLuc && cs.dongLuc > (x0.ketThucLuc ?? '') ? { ...x0, ketThucLuc: cs.dongLuc } : x0;
    if (t.veTam && x.ketThuc) continue;   // N541: SOS về tạm, việc đã rút: không phải tuyến đã xong
    const lam = t.buoc.filter((b) => b.lam.includes(p.userId));
    const lamKhiMo = !!d.lam && lam.length > 0 && (!x.ketThuc || lam.some((b) => lamTruocKetThuc(t.buoc, x.ketThucLuc, b)));
    if (!lamKhiMo && !d.viec.length) continue;
    if (chiConCase && cs!.giu.includes(p.userId) && !d.viec.includes(`sos:${t.khoa}`)) continue;   // N470: đang giữ Case (đã ở "Của tôi") thì không thêm dòng, như đang giữ một bước
    if (x.ketThuc ? (x.ketThucLuc ?? '') < tu : t.buoc.some((b) => khongPhaiCon(b) && (b.trangThai === 'dang' || b.trangThai === 'tam_dung') && b.ids.includes(p.userId))) {
      if (!x.ketThuc && t.tvv === p.userId) for (const v of macDinh.get(`${t.loai}:${t.khoa}`) ?? []) an.add(v);   // N470: TVV đang giữ một bước → việc khác của tuyến không thành dòng rời; việc có dòng theo dõi riêng (tự giao, thêm tay — N287) vẫn hiện
      continue;
    }
    const cho = t.luotSos ? choSos(t) : {}, choDuyet = cho.choSos === 'duyet';
    const dang = t.buoc.filter((b) => khongPhaiCon(b) && b.trangThai === 'dang');
    const som = (choDuyet ? t.buoc.flatMap((b) => (b.them?.choBo?.han ? [{ han: b.them.choBo.han, gio: null }] : [])) : dang.filter((b) => b.han).map((b) => ({ han: b.han, gio: gioCua(b).gio ?? null }))).sort((a, b) => soHanGio(a.han, a.gio, b.han, b.gio))[0], han = som?.han ?? null, gio = som?.gio ?? null;
    const ganB = !x.ketThuc && !choDuyet && dang.length > 1 ? [...dang].sort((a, b) => soHanGio(a.han, gioCua(a).gio, b.han, gioCua(b).gio))[0].khoa : null, gan = ganB && x.buoc.find((b) => b.khoa === ganB);
    ra.push({ ...(gan ? { gan: { ten: buocNgan(gan.ten), nguoi: gan.nguoi ?? null } } : {}), loai: t.loai, khoa: t.khoa, tieuDe: x.tieuDe, studentId: t.em?.id ?? null, studentName: t.em?.ten ?? null, classCode: t.em?.lop ?? t.lop?.code ?? null, cn: t.cn,
      nhan: x.ketThuc ? `Xong${x.ketThucLuc ? ` ${ngayNgan(x.ketThucLuc)}` : ''}`
                /* TUYEN-3 (rà PTA #2281, mockup v27 T8a): tên bước NGẮN ("Trao đổi với PH · Kết quả Progress" → "Trao đổi với PH" — nguồn đã ở tên mục) để dòng một tầng. */
        : chiConCase ? 'Chỉ còn Case' : choDuyet ? `Đang ở Chờ Head duyệt · ${headDuyet(t.cn).nguoi}` : x.dangO ? `Đang ở ${buocNgan(x.dangO.ten)}${x.dangO.nguoi ? ` · ${x.dangO.nguoi}` : ''}` : 'Đang ở —',
      han, gio, quaHan: daQuaHan(han, gio, homNay, luc), ketThuc: x.ketThuc, ketThucLuc: x.ketThucLuc, chuoi: x.buoc.map((b) => b.trangThai), viec: t.loai === 'phoi_hop' ? [...new Set([...d.viec, ...t.buoc.flatMap((b) => (b.viec?.loai === 'bao_ph' ? [`bao_ph:${b.viec.id}`] : []))])] : d.viec,   // N279 ③ + N258: Trao đổi với PH của SOS gộp vào dòng SOS
      ...(t.luotSos ? { ...t.luotSos, tien: { xong: x.xong, tong: x.tong }, ...cho } : {}), ...(chiConCase ? { chiConCase: true as const, kns: cs!.kns, nguoiGiu: cs!.nguoi } : {}),
      ...(t.bac && !chiNhoCon(p, t) && !chiXepLich(p, t) ? { bac: t.bac } : {}),
      ...((t.loai === 'phoi_hop' && giao.has(t.khoa)) || d.viec.some((v) => giao.has(v)) ? { toiGiao: true as const } : {}),
      ...(t.lo ? { lo: t.lo, chuaBaoPh: t.buoc.some((b) => b.khoa.startsWith('bao_ph:') && (b.trangThai === 'dang' || b.trangThai === 'tam_dung')) } : {}) });
  }
  return { an, tuyen: gopLo(ra).sort((a, b) => Number(a.ketThuc) - Number(b.ketThuc) || Number(b.quaHan) - Number(a.quaHan) || (a.han ?? '9999').localeCompare(b.han ?? '9999')) };
}

/**
 * RA-2711 (PTA chốt, rà #2290): bước `b` làm KHI tuyến đã kết thúc còn mở = không phải bước kết thúc — so THỜI ĐIỂM thật (`luc`, giờ ghi của nguồn): trước thời điểm
 * kết thúc. Cùng ngày mà một bên không có giờ (nguồn chỉ ghi ngày) → thứ tự bước. Trước: so NGÀY → Head duyệt sáng, GVCN xác nhận chiều → Head mất "Vừa xong".
 */
export function lamTruocKetThuc(buoc: readonly Pick<BuocNoi, 'ngay' | 'luc'>[], ketThucLuc: string | null, b: Pick<BuocNoi, 'ngay' | 'luc'>): boolean {
  if ((b.ngay ?? '') < (ketThucLuc ?? '')) return true;
  if (b.ngay !== ketThucLuc) return false;
  const cuoi = buoc.filter((x) => x.ngay && x.ngay === ketThucLuc)
    .reduce<Pick<BuocNoi, 'ngay' | 'luc'> | null>((m, x) => (!m || (x.luc && m.luc ? x.luc >= m.luc : buoc.indexOf(x) > buoc.indexOf(m)) ? x : m), null);
  if (!cuoi || b === cuoi) return false;
  return b.luc && cuoi.luc ? b.luc < cuoi.luc : buoc.indexOf(b) < buoc.indexOf(cuoi);
}

/** `GET /my-work/theo-doi` (P1-3): `nhom` (việc N58) bỏ việc thuộc tuyến đã "Bỏ theo dõi" + `tuyen` một dòng một tuyến. */
export function voiTuyen<D extends { loai: string; refId: number; xlTuyen?: string; khungTuyen?: string; classCode?: string | null }, N extends { mo: D[]; vuaXong: D[] }>(p: Principal, v: { nhom: N[] }): { nhom: N[]; tuyen: DongTheoDoiTuyen[]; lop: Record<string, number> } {
  const them = new Map<string, string[]>();
  for (const g of v.nhom) for (const d of [...g.mo, ...g.vuaXong]) if (d.xlTuyen) (them.get(d.xlTuyen) ?? them.set(d.xlTuyen, []).get(d.xlTuyen)!).push(`${d.loai}:${d.refId}`);
  const { tuyen, an } = theoDoiTuyen(p, them);
  /* Công việc mới: ô "Mọi lớp" (`lop=` theo id, chung với danh sách việc) — mã lớp có mặt trong tab → id; bảng lớp nhớ sẵn, 0 câu theo dòng. */
  const ma = new Set([...tuyen, ...v.nhom.flatMap((g) => [...g.mo, ...g.vuaXong])].map((d) => d.classCode));
  const lop = Object.fromEntries([...lopDayDu().values()].filter((c) => ma.has(c.code)).map((c) => [c.code, c.id]));
  /* N493: một lần Chuyển lớp / Đổi GV MỘT dòng — việc chính máy tạo gom vào dòng tuyến của nó (`viec`, như việc N58) khi tab có dòng đó; người không mở được tuyến vẫn còn dòng việc chính. */
  const theoTuyen = new Map<string, DongTheoDoiTuyen>(tuyen.flatMap((x) => [[`${x.loai}:${x.khoa}`, x] as const, ...(x.lo ? [[`lo:${x.lo}`, x] as const] : [])]));
  for (const g of v.nhom) for (const d of [...g.mo, ...g.vuaXong]) if (d.khungTuyen) theoTuyen.get(d.khungTuyen)?.viec.push(`${d.loai}:${d.refId}`);
  if (!an.size) return { nhom: v.nhom, tuyen, lop };
  const giu = (d: D) => !an.has(`${d.loai}:${d.refId}`);
  return { tuyen, lop, nhom: v.nhom.map((g) => ({ ...g, mo: g.mo.filter(giu), vuaXong: g.vuaXong.filter(giu) })).filter((g) => g.mo.length || g.vuaXong.length) };
}

/** "Bỏ theo dõi" cả tuyến (chính mình) — tuyến sinh việc mới sau đó không tự thêm lại; làm thêm bước / theo dõi tay thì hiện lại. Hoàn tác = `theoDoiLaiTuyen`. */
export function boTheoDoiTuyen(p: Principal, k: KhoaTuyen): { ok: true } {
  dungTuyen(p, k);   // 404 như xem
  db().prepare(`INSERT INTO tuyen_bo_theo_doi (loai, khoa, user_id, luc) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, loai, khoa) DO UPDATE SET luc = excluded.luc`)
    .run(k.loai, k.khoa, p.userId, nowIso());
  return { ok: true };
}
export function theoDoiLaiTuyen(p: Principal, k: KhoaTuyen): { ok: true } {
  dungTuyen(p, k);   // K11-04: 404 như xem / Bỏ theo dõi
  db().prepare('DELETE FROM tuyen_bo_theo_doi WHERE user_id = ? AND loai = ? AND khoa = ?').run(p.userId, k.loai, k.khoa);
  return { ok: true };
}
