import { DS_JSON, db, docKhiMo, docTruoc, docTruocGhi, docTruocSauCong, ghiGop, laTrungKhoa, theoKhoaGui, tx } from '../db.ts';
import { CHA_TUYEN_COT, coTuyenDung, docTuyenCha, dongBoViecChinh, goTin, theoDoiViecChinh, tuyenCua, type NguoiViecChinh } from './tuyenChinh.ts';
import { lucTuXong } from './tuXong.ts';
import { daBoTheoLichSu, gvcnCuaLop, theoDoiMacDinh, type NguoiMacDinh } from './theoDoiMacDinh.ts';
import { ngayNgan,
  PERMISSIONS, TRAN_CHU_DAI, TASK_PROGRESS, TASK_PROGRESS_CLOSED, TASK_PROGRESS_LABEL,
  TASK_PROGRESS_NEEDS_REASON, chuHeThong, chuanHangMuc, chuanKhoaGui, facetVanHanh, laHangMucCv, locVanHanh, lonCuaHangMuc, mucNhoCua, ngayTheoGioVN, nhanMucCv,
  tenTin, tinRutViec, type DongVanHanh, type HangSo, type TaskGroup, type TaskProgress, type TrangThaiLoc,
} from '../../../shared/domain/index.ts';
import { addDays, badRequest, canXacNhan, chuTuDo, conflict, diffDays, forbidden, isIsoDate, notFound, nowIso, padCode, loi } from '../util.ts';
import { chaCuaLuot, goTinTuXongSos } from '../yThuc/sosCha.ts';
import { kiemXemTuyen, nguoiBoSos, viecChinhQuaTuyen, viecMoCuaTuyen } from '../yThuc/tuyen.ts';
import { dungTuyen, huyChuyenCung, lenhDaHuyCung, lenhDaTraCung, lenhHuyDuoc, moLaiTuyen, traChuyenCung } from '../classes/dungTuyen.ts';
import { xemYThucHv } from '../yThuc/access.ts';
import { boLopCu, can, napTruocPhamVi, scopeFor, type Principal, type Scope } from '../permissions.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { datGioHan, docGio, gioHan, gioHanLo, gioMoiCua, hanKemGio, hanTin } from './hanGio.ts';
import { docTinDoi, mucDoi, mucHan, mucMoTa } from './tinDoi.ts';
import type { MucDoi } from '../../../shared/domain/tinChuong.ts';
import { daQuaHan } from '../../../shared/domain/hienThiNgay.ts';
import { ensurePeriod } from '../platform/week.ts';
import { ghiNhatKy, notify, writeAudit } from '../platform/audit.ts';
import { laNguoiHopLe } from '../platform/timNguoi.ts';
import { caseAccess } from '../cases/cases.ts';
import { CHI_DE_NGHI_HAN_VH, laLeadBpxl, DE_NGHI_HAN_SQL, docDeNghiHan, CAY_VH, CN_VH, GOC_VH, HOAT_DONG_O, THEO_DOI_CON, baoDoi, baoTheoDoi, ghiKhan, giaoViecOwnerAccess, mucDaSua, quanKhanCn, coKhan, damBaoDong, tuTheoDoiVh, docDuoc, docLoai, docViec, ghiLan, hanCua, khoaTuyenCha, tenKin, LOAI_GIAO, chenTheoDoi, docTheoDoiLo, laNguoiTheoDoi, nguoiCuaCha, nguoiCuaChinh, nguoiVaTheoDoi, themConDuoc, themTheoDoiChinh, themTuChinh, goTheoDoiChinh, themTheoDoiDong, thuSuaXong, duongTinViec, type Chinh, type SuKien } from './giaoViec.ts';
import { TEP_MO_TA_VH, moTaChinhCua, type MoTaChinh } from './moTaChinh.ts';
import { TEP_SQL, shape, type AttachmentRow } from '../platform/attachments.ts';
import { chaKhoa, khoaCuaId, quyenKhoaCha, trangThaiNhac, type LoaiNhac } from './theoDoiViec.ts';
import { laKhung, type LoaiKhung } from './khungViec.ts';
import { nguoiO } from './nguoiNhan.ts';
import { HT_TAY_SQL, ganHtCha, ganTuDong, type HtBuoc } from './htBuoc.ts';
import { ADMIN_ROI, CN_EM, CON_LAM, KHUNG_SQL, LO_LENH_SQL, O_VIEC_CHINH, TU_GIAO_SQL, conLam, laTuGiao } from './hieuLuc.ts';
import { GhiDao, cauDaoLai, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { BoChup, ghiThungRac, soCvLonNhat } from '../platform/thungRac.ts';
import { DUNG_GOM, nho } from '../platform/nguCanhRequest.ts';
import { doiBpxl } from './xemViec.ts';
import { dongDaXong } from '../phanTich/viecDaXong.ts';

/**
 * TIẾN ĐỘ CÔNG VIỆC — công việc quản lý vận hành (mục 8).
 *
 * KHÔNG phải Case của học viên, và cố ý không có tầng "phương án xử lý": Quản lý tạo việc,
 * giao việc, cập nhật tiến độ. Thêm một quy trình xin duyệt vào đây là biến một cuốn sổ tay
 * thành một thủ tục hành chính.
 *
 * BỐN QUYẾT ĐỊNH VỀ MÔ HÌNH:
 *
 * 1. MỘT CÔNG VIỆC = MỘT ĐỊNH DANH, XUYÊN NHIỀU TUẦN (mục 8.4). Không nhân bản mỗi tuần
 *    một bản sao. Tuần chỉ dùng để LỌC các lần cập nhật — và mỗi lần cập nhật là một dòng
 *    riêng có người, có thời điểm, có ghi chú. (VH-1: việc LẶP LẠI là ngoại lệ có chủ ý —
 *    mỗi kỳ một bản mới, trỏ việc gốc.)
 * 2. CÔNG VIỆC CON (mục 8.6; CHA-CON chủ SP 30/11): bảng chỉ hiện việc gốc. Người phụ trách một việc đang mở chia tiếp việc con BÊN DƯỚI việc của
 *    mình (nhiều tầng, mỗi tầng một người — panel đi lại cha ↔ con). Hoàn thành cha / con độc lập: cha xong không đụng con còn mở.
 * 3. TẠM NGƯNG KHÁC DỪNG HẲN (mục 8.5). Tạm ngưng là còn sống, tiếp tục được bất kỳ lúc
 *    nào; dừng hẳn là đã quyết định không làm. Cả hai bắt buộc ghi lý do (PR-Ra: Tạm ngưng
 *    còn bắt buộc thêm người cần hỗ trợ + ngày xem lại — Q10).
 * 4. LIÊN KẾT CASE LÀ CĂN CỨ, KHÔNG PHẢI ĐIỀU KHIỂN (mục 8.7). Hoàn thành việc quản lý
 *    KHÔNG đóng Case nào, và cũng không tự tạo phương án cho em nào.
 *
 * VH-1 (N59, chủ SP 20/11): Head · Quản trị · CX (theo chi nhánh) tạo / giao · nhóm tự đặt (`task_groups`) · nhiều người theo dõi qua khung chung
 * (`viec_theo_doi` loai 'van_hanh', `giaoViec.ts`) · chuông "Cập nhật" (giao / đổi người · đổi hạn · tiến độ · xong / dừng) · người phụ trách sửa hạn,
 * lý do tuỳ chọn · lặp lại hằng tuần / tháng (bản mới tạo trong hàm đêm `doi-chieu-so`) · tệp đính kèm (`attachments` owner 'task').
 */

export type TaskFilter = {
  branchId?: number | null;
  group?: string | null;
  /** VH-1: lọc nhóm tự đặt — id nhóm, hoặc `'none'` = Không phân loại. */
  groupId?: number | 'none' | null;
  /**
   * PR-Ra: `undefined` = TẤT CẢ (giữ nghĩa cũ — `listMgmtTasks(p, {})` của các phép kiểm trước
   * PR-Ra không được đổi ý). `'mo'` = chưa khép (mặc định GIAO DIỆN, route tự điền khi thiếu).
   * `'tat-ca'` = tường minh tất cả. Ngoài ra nhận đúng một trong năm trạng thái cụ thể.
   */
  progress?: string | null;
  /** PR-Ra: một trong bốn hàng số (Q8), hoặc `'tat-ca'`. */
  hang?: string | null;
  assigneeUserId?: number | null;
  /** Tuần cập nhật — lọc theo các lần cập nhật, không lọc theo ngày tạo công việc. */
  periodId?: number | null;
  /** VH-1: chỉ đếm (Tổng quan QL) — bỏ hai câu người theo dõi + hàng nhóm. */
  chiDem?: boolean;
};

/**
 * PR-UXF-a Q16 (G-10): hạn gốc + số lần DỜI từ lịch sử `due_date` (sắp theo id tăng). Dòng `old` null = lần ĐẶT hạn đầu — không phải dời.
 * `hanGoc` = hạn đặt đầu tiên (`old` của dòng dời đầu, hoặc `new` của dòng đặt); chỉ có khi đã dời ít nhất một lần.
 */
export function hanGocCua(hist: readonly { old: string | null; new: string | null; reason: string | null }[]):
  { hanGoc: string | null; lyDoDoiHan: string | null; soLanDoiHan: number } {
  const ngay = (h: string | null) => h?.slice(0, 10) ?? null;   // N326: lịch sử có thể mang giờ — chỉ đổi giờ không phải dời hạn
  const doi = hist.filter((h) => h.old !== null && ngay(h.old) !== ngay(h.new));
  if (!doi.length) return { hanGoc: null, lyDoDoiHan: null, soLanDoiHan: 0 };
  return { hanGoc: ngay(hist[0].old ?? hist[0].new), lyDoDoiHan: doi[doi.length - 1].reason, soLanDoiHan: doi.length };
}

/** VH-1: principal chỉ còn grant CX — CX quản lý việc Vận hành theo `work.view` của grant CX (N59), không mở `meeting.edit` cho CX ở chỗ khác. */
const chiCx = (p: Principal): Principal => ({ ...p, grants: p.grants.filter((g) => g.roleKey === 'cx') });
/** VH-1 (N59): Head (`meeting.edit`) · Quản trị (`admin.config`) · CX trong phạm vi grant. */
export function quanLyVanHanh(p: Principal, ctx: { branchId: number | null; anyScope?: boolean }): boolean {
  return can(p, PERMISSIONS.MEETING_EDIT, ctx) || can(p, PERMISSIONS.ADMIN_CONFIG, ctx) || can(chiCx(p), PERMISSIONS.WORK_VIEW, ctx);
}

/** Toàn bộ tab chỉ dành cho Quản trị hệ thống, Quản lý chi nhánh (mục 8.3) và CX (VH-1, N59). */
export function canSeeBoard(p: Principal): boolean {
  return quanLyVanHanh(p, { branchId: null, anyScope: true });
}

/** Chi nhánh của bảng Vận hành: `meeting.edit` ∪ `work.view` của grant CX. */
export function phamVi(p: Principal): Scope {
  const a = scopeFor(p, PERMISSIONS.MEETING_EDIT);
  const b = scopeFor(chiCx(p), PERMISSIONS.WORK_VIEW);
  const all = a.all || b.all || scopeFor(p, PERMISSIONS.ADMIN_CONFIG).all;
  const branchIds = [...new Set([...a.branchIds, ...b.branchIds])];
  return { all, branchIds, classIds: [], none: !all && !branchIds.length };
}

/**
 * `canSeeBoard` chỉ hỏi "có vai trò Quản lý/Quản trị KHÔNG, bất kỳ chi nhánh nào" — đúng cho
 * việc mở TAB (mục 8.3), nhưng dùng làm cửa chặn một VIỆC CỤ THỂ thì rò: Quản lý chi nhánh A
 * qua được cửa này rồi xem/sửa được việc của chi nhánh B (lỗ đã có trên `main`, không phải PR
 * này sinh ra, nhưng PR đang chạm đúng những đường này nên sửa luôn). Ràng đúng theo CHI NHÁNH
 * CỦA VIỆC — như `createMgmtTask`/`editMgmtTask` (PATCH) đã làm: việc "Toàn hệ thống"
 * (`branch_id IS NULL`) thì `anyScope`, việc có chi nhánh thì phải đúng chi nhánh đó.
 */
function coQuyenViec(p: Principal, t: { id: number; branch_id: number | null } & Parameters<typeof laTuGiao>[0], td?: boolean): boolean {
  /* Luật main: việc Toàn hệ thống — Head (và CX, N59) mọi chi nhánh sửa được (`anyScope`). PTA rà lần 2 rút quyết định "chỉ grant toàn hệ thống". */
  const o = { branchId: t.branch_id ?? null, anyScope: !t.branch_id };
  if (!quanLyVanHanh(p, o)) return false;
  /* N226 L-VT3 + N637: việc tự giao của người khác: Quản trị như mọi việc tay; Head, GĐCN, CX chỉ khi đang theo dõi (`td` = nơi gọi đã đọc). Danh sách, số đếm vẫn lọc bằng `TU_GIAO_SQL`. */
  return !laTuGiao(t) || t.created_by === p.userId || can(p, PERMISSIONS.ADMIN_CONFIG, o)
    || (td ?? nho(`tu-giao:td:${p.userId}:${t.id}`, () => laNguoiTheoDoi('van_hanh', t.id, p.userId, t.branch_id ?? null)));
}
/**
 * TUYEN-1 (PTA chốt theo mockup v27, N72 ⑥): việc con của một việc Ý thức / Phối hợp / Trao đổi với PH (`cha_loai`, `cha_id`) — NGƯỜI ĐANG GIỮ việc cha (người phụ trách
 * theo luật hoặc người được giao, `docViec().phuTrach`) tạo / tick / sửa việc con của việc mình trong DANH SÁCH TRẮNG (`TRUONG_GIU_CHA`). Chỉ khi việc cha CHƯA KẾT
 * THÚC (`docViec().mo` — đã xong / bỏ / em tạm dừng hay Lưu trữ → không); Xử lý vi phạm (cha_id = id em) chỉ ĐỢT đang mở (`viec_xu_ly.trang_thai = 'mo'` — việc con
 * đợt trước không dính sang người giữ đợt sau; đợt mới làm dòng mới thì `donViec` tách việc con cũ, `cha_id` 0). Cha kết thúc: người PHỤ TRÁCH việc con vẫn tick / sửa
 * việc của chính mình (đường người được giao sẵn có). Người theo dõi việc cha chỉ xem. Nhớ theo request (cha × người) — một lần đọc việc cha.
 */
function giuViecCha(p: Principal, t: { cha_loai?: string | null; cha_id?: number | null; parent_task_id?: number | null }): boolean {
  /* CHA-CON (chủ SP 30/11): việc con Vận hành — người PHỤ TRÁCH việc cha (còn hiệu lực, cha chưa Dừng hẳn) quản việc con như người giữ việc Ý thức. N203: cha đã xong vẫn sửa
     được việc con cũ; TẠO việc con mới dưới việc đã khép chặn ở `createMgmtTask` (`closed(parent.progress)`). */
  if (t.parent_task_id) return vaiViecCha(p, t.parent_task_id).giu;
  if (!t.cha_loai || !t.cha_id) return false;
  const loai = t.cha_loai, id = t.cha_id;
  return nho(`giu-cha:${loai}:${id}:${p.userId}`, () => {
    if (loai === 'khoa') return !!quyenKhoaCha(p, id)?.sua;   // Đợt 3 · Việc 9: dòng nhắc — người sửa được dòng (phụ trách sau ghi đè · Head / GĐCN / Quản trị)
    /* PR SOS-chính: việc con của việc chính "SOS · {HV}" — GVCN / Head của HV (quyền sửa việc chính); N283: cả khi việc chính đã xong. */
    if (loai === 'sos') return !!chaCuaLuot([id], p).get(id)?.quanViecCon;
    try {
      const v = docViec(docLoai(loai), id);
      /* LPB-1: việc khung — như Xử lý vi phạm, việc đang mở thì chỉ đợt này (dòng bảng phụ 'mo'). N283: việc đã xong vẫn quản việc con của mình. */
      return v.phuTrach.includes(p.userId) && (!v.mo || (v.loai !== 'xu_ly' && !laKhung(v.loai)) || v.row.trang_thai === 'mo');
    } catch (e) { if (e === DUNG_GOM) throw e; return false; }
  });
}
/** Người gọi ở việc chính `cha` (một câu, nhớ theo request): `giu` = phụ trách, việc chính chưa Dừng hẳn · `sua` (N637) = phụ trách ở mọi tiến độ, hoặc người đã tạo việc chính máy dựng. */
const vaiViecCha = (p: Principal, cha: number): { giu: boolean; sua: boolean } => nho(`giu-cha:vh:${cha}:${p.userId}`, () => {
  const c = db().prepare('SELECT assignee_user_id, created_by, tuyen_loai, progress FROM tasks WHERE id = ?').get(cha) as any;
  const pt = !!c && c.assignee_user_id === p.userId;
  const sua = (pt || (!!c?.tuyen_loai && c.created_by === p.userId)) && laHieuLuc(p.userId);
  return { giu: sua && pt && c.progress !== 'stopped', sua };
});
/** N637: ai SỬA được việc con nhờ việc chính (tên, mô tả, hạn, người, theo dõi, Khẩn). Hoàn thành hộ vẫn theo `giuViecCha`. */
const suaViecCha = (p: Principal, t: Parameters<typeof giuViecCha>[1]): boolean => (t.parent_task_id ? vaiViecCha(p, t.parent_task_id).sua : giuViecCha(p, t));
/**
 * N119 (chủ SP 02/12, cùng luật `chiDeNghiHan` của giaoViec): người ĐƯỢC GIAO việc Vận hành / việc con (không phải người tạo — người giao, không quản lý Vận hành,
 * không giữ việc cha, không Head / Quản trị / CX / GĐCN của chi nhánh) không tự đổi hạn — gửi "Đề nghị hạn mới" cho Head duyệt (`deNghiHan.ts`). Lead BPXL với việc của đội đổi thẳng (N133).
 */
export function chiDeNghiHanVh(p: Principal, t: any): boolean {
  return !closed(t.progress) && t.created_by !== p.userId && t.assignee_user_id === p.userId && laHieuLuc(p.userId, t.branch_id ?? null)
    && !coQuyenViec(p, t) && !quanKhanCn(p, t.branch_id ?? null, [t.assignee_user_id]) && !suaViecCha(p, t);
}
/** Việc con "… nhận thông tin" của tuyến: máy tìm lại việc theo đầu tên này (`DAU_GVCN`, `DAU_ADMIN`…), đổi tên là tuyến mất dấu và giao thêm việc trùng → khung việc không mời bấm vào tên. */
const tenMayGiu = (t: { source_type?: string | null; title: string }): boolean => t.source_type === 'tuyen' && / nhận thông tin(?: · |$)/.test(t.title);
/** Trường người giữ việc cha (không quản lý Vận hành) được sửa ở việc con — trường khác 403 (P1 PTA: không đường vòng lặp / nhóm / hạng mục / chi nhánh). */
const TRUONG_GIU_CHA = ['title', 'note', 'due', 'gio', 'gioCu', 'lyDoDoiHan', 'assigneeUserId', 'assigneeName', 'theoDoiIds', 'watcherUserId', 'phienBan', 'hoanTacGiao'];
/**
 * Đợt 43a: việc giao tay GỐC gắn với HV, ở tab Hành trình. Chỉ người quản lý được việc đó (việc tự giao thì không, N226) hoặc người tạo, người làm, người theo dõi còn vai;
 * người khác không nhận gì, kể cả số đếm. Một câu.
 */
export function viecTayCuaHv(p: Principal, studentId: number): { id: number; ten: string; nguoi: string | null; ngay: string; xong: boolean }[] {
  return (db().prepare(`SELECT t.id, t.title, t.branch_id, t.created_by, t.assignee_user_id, t.parent_task_id, t.cha_loai, t.tuyen_loai, t.progress, t.created_at, COALESCE(u.full_name, t.assignee_name) AS nguoi, ${CON_LAM('?2')} AS con,
      EXISTS (SELECT 1 FROM viec_theo_doi v WHERE v.loai = 'van_hanh' AND v.ref_id = t.id AND v.user_id = ?2 AND ${THEO_DOI_CON('van_hanh', 'v', 't.branch_id', 'v.ref_id')}) AS theo
      FROM task_students x JOIN tasks t ON t.id = x.task_id LEFT JOIN users u ON u.id = t.assignee_user_id
     WHERE x.student_id = ?1 AND t.kind = 'branch_ops' AND t.parent_task_id IS NULL AND t.cha_loai IS NULL AND NOT ${KHUNG_SQL('t')}`).all(studentId, p.userId) as any[])
    .filter((t) => t.theo || (!laTuGiao(t) && coQuyenViec(p, t)) || (t.con && (t.created_by === p.userId || t.assignee_user_id === p.userId)))
    .map((t) => ({ id: t.id, ten: t.title, nguoi: t.nguoi ?? null, ngay: ngayTheoGioVN(t.created_at) ?? String(t.created_at).slice(0, 10), xong: closed(t.progress) }));
}

/** N326: việc tay quá hạn — hạn có giờ thì tính tới phút. */
const quaHanVh = (t: { id: number; due_date?: string | null }, today: string, tra = gioHan) => daQuaHan(t.due_date, tra('van_hanh', t.id, t.due_date), today, gioNay());
const closed = (pr: string) => (TASK_PROGRESS_CLOSED as readonly string[]).includes(pr);

/** Tối đa hai tên, phần còn lại gộp "và n việc khác" (Q11) — dòng phụ ở giao diện không được dài vô hạn. */
function tenViecConMo(titles: string[]): string {
  const shown = titles.slice(0, 2).map((t) => `"${t}"`);
  const rest = titles.length - shown.length;
  return shown.join(', ') + (rest > 0 ? ` và ${rest} việc khác` : '');
}

// ---------------------------------------------------------------- hạng mục tự thêm (VH-1, N427)

/** N226, N427: mục nhỏ tự thêm; `hangMuc` = `hang_muc` lưu ở việc thuộc mục này (khoá Khác của hạng mục lớn, dòng cũ: khoá mục nhỏ); null = Vận hành. */
export type NhomViec = { id: number; ten: string; thuTu: number; an: boolean; branchId: number | null; khoa: string | null; hangMuc: string | null; coTheSua: boolean; /** N427: tên chi nhánh (mục dùng chung: null). */ tenCn: string | null };
const NHOM_COT = 'id, ten, thu_tu, an, branch_id, khoa, hang_muc, (SELECT b.name FROM branches b WHERE b.id = task_groups.branch_id) AS ten_cn';
/** C-5 (N63 ⑧): 4 nhóm Vận hành khởi đầu (có `khoa`) chỉ Quản trị sửa; nhóm khác theo quản lý Vận hành của chi nhánh. */
const suaDuocNhom = (p: Principal, g: { khoa?: string | null; branch_id?: number | null }) =>
  g.khoa ? can(p, PERMISSIONS.ADMIN_CONFIG, { branchId: null }) : quanLyVanHanh(p, { branchId: g.branch_id ?? null });
/** `hang_muc` của một dòng `task_groups`, khoá cũ → khoá đang dùng. */
const hmCua = (g: { hang_muc?: string | null } | undefined): string | null => (g?.hang_muc ? chuanHangMuc(g.hang_muc) : null);
const nhomRa = (p: Principal) => (g: any): NhomViec => ({
  id: g.id, ten: g.ten, thuTu: g.thu_tu, an: !!g.an, branchId: g.branch_id ?? null, khoa: g.khoa ?? null, hangMuc: hmCua(g),
  coTheSua: suaDuocNhom(p, g), tenCn: g.ten_cn ?? null,
});

/**
 * Nhóm của bảng / ô chọn: dùng chung + của các chi nhánh trong phạm vi (`branchId` có → chỉ dùng chung + chi nhánh đó). MỘT câu.
 * Ẩn vẫn trả (`an`) — hộp Nhóm công việc hiện "Hiện"; ô chọn tạo việc tự bỏ nhóm ẩn.
 * `kemDem` (N427, Quản trị › Hạng mục): + số việc giao tay ĐANG MỞ theo khoá của `mucNhoCua` — thêm một câu, chỉ cho người xem được bảng Vận hành.
 */
export function listNhom(p: Principal, branchId?: number | null, kemDem = false): { rows: NhomViec[]; dem?: Record<string, number> } {
  /* N226 (L-VT1): mọi vai tạo việc tay → mọi vai đọc Loại việc: dùng chung + chi nhánh mình còn vai (`HOAT_DONG_O`). MỘT câu. */
  if (!canSeeBoard(p)) {
    return { rows: (db().prepare(`SELECT ${NHOM_COT} FROM task_groups WHERE (branch_id IS NULL OR ${HOAT_DONG_O('?1', 'task_groups.branch_id')})
        AND (?2 IS NULL OR branch_id IS NULL OR branch_id = ?2) ORDER BY thu_tu, id`).all(p.userId, branchId ?? null) as any[]).map(nhomRa(p)) };
  }
  const sc = phamVi(p);
  const cn = branchId ? [branchId] : sc.all ? null : sc.branchIds;
  if (branchId && !sc.all && !sc.branchIds.includes(branchId)) return { rows: [] };   // ngoài phạm vi: rỗng (như danh sách việc)
  return { rows: docNhom(p, cn), ...(kemDem ? { dem: demTheoMuc(p, sc, branchId) } : {}) };
}
function demTheoMuc(p: Principal, sc: Scope, branchId?: number | null): Record<string, number> {
  const { dk, ts } = dieuKienBang(p, sc, branchId);
  const dem: Record<string, number> = {};
  for (const r of db().prepare(`SELECT t.group_id, t.hang_muc, COUNT(*) AS n FROM tasks t WHERE ${dk.join(' AND ')} AND t.progress NOT IN ('done','stopped') GROUP BY t.group_id, t.hang_muc`).all(...ts) as any[]) {
    const khoa = r.group_id ? `nhom:${r.group_id}` : r.hang_muc ? chuanHangMuc(r.hang_muc) : 'khac';
    dem[khoa] = (dem[khoa] ?? 0) + r.n;
  }
  return dem;
}
/** Việc giao tay gốc trong phạm vi quản lý của `p` — MỘT điều kiện cho bảng Vận hành và số việc của từng hạng mục (bảng `tasks` đặt tên `t`). */
function dieuKienBang(p: Principal, sc: Scope, branchId?: number | null): { dk: string[]; ts: unknown[] } {
  /* PTA rà #1929: lọc chi nhánh ngoài phạm vi → danh sách RỖNG (như main: người có vai khác ở chi nhánh đó, chỉ số Tổng quan không vỡ) — không đọc việc / nhóm chi nhánh đó. */
  const ngoai = !!branchId && !sc.all && !sc.branchIds.includes(branchId);
  const dk = ['t.parent_task_id IS NULL', 't.cha_loai IS NULL', "t.kind = 'branch_ops'", ...(ngoai ? ['0'] : [])];   // 4.6: việc con của việc Ý thức không lên bảng Vận hành
  /* N226 L-VT3: việc tự giao của người khác không lên bảng / chỉ số (người đó + người theo dõi thấy ở Công việc / Đang theo dõi). */
  dk.push(`(NOT ${TU_GIAO_SQL('t')} OR t.created_by = ?)`);
  const ts: unknown[] = [p.userId];
  if (branchId) { dk.push('t.branch_id = ?'); ts.push(branchId); }
  else if (!sc.all && sc.branchIds.length) {
    dk.push(`(t.branch_id IS NULL OR t.branch_id IN (${sc.branchIds.map(() => '?').join(',')}))`);
    ts.push(...sc.branchIds);
  }
  return { dk, ts };
}
/** Nhóm dùng chung + của các chi nhánh `cn` (null = mọi chi nhánh) — MỘT câu, sắp theo thứ tự. */
const docNhom = (p: Principal, cn: number[] | null): NhomViec[] =>
  (db().prepare(`SELECT ${NHOM_COT} FROM task_groups WHERE branch_id IS NULL${cn ? ` OR branch_id IN (${DS_JSON})` : ' OR 1'} ORDER BY thu_tu, id`)
    .all(...(cn ? [JSON.stringify(cn)] : [])) as any[]).map(nhomRa(p));

const tenNhom = (v: unknown) => {
  const s = chuTuDo(v, 'Tên hạng mục', 60);
  if (!s) throw badRequest('Hạng mục phải có tên.');
  return s;
};
/**
 * Trùng tên trong cùng hạng mục LỚN (N427), kể cả mục có sẵn và "Khác": mục của chi nhánh so với mục cùng chi nhánh + dùng chung; mục dùng chung so với mọi mục.
 * So bằng JS: `lower()` của SQLite không đổi chữ có dấu.
 */
const thuong = (s: string) => s.toLocaleLowerCase('vi');
const trungTen = (ten: string, branchId: number | null, boId: number | null, hangMuc: string | null) =>
  mucNhoCua(lonCuaHangMuc(hangMuc), db().prepare(`SELECT id, ten, hang_muc AS hangMuc FROM task_groups WHERE (branch_id IS ? OR branch_id IS NULL OR ? IS NULL) AND id IS NOT ?`)
    .all(branchId, branchId, boId) as { id: number; ten: string; hangMuc: string | null }[]).some((m) => thuong(m.ten) === thuong(ten));

export function taoNhom(p: Principal, input: { ten?: unknown; branchId?: number | null; hangMuc?: unknown }): { rows: NhomViec[] } {
  const branchId = input.branchId ?? null;
  const hangMuc = docHangMuc(input.hangMuc) ?? null;   // N226: ô quản lý loại việc chọn hạng mục trước
  if (!quanLyVanHanh(p, { branchId })) throw forbidden(branchId ? 'Chỉ Head, Quản trị hoặc CX của chi nhánh thêm được hạng mục.' : 'Hạng mục dùng chung chỉ người có quyền toàn hệ thống thêm được — chọn chi nhánh.');
  if (branchId !== null && !db().prepare('SELECT 1 FROM branches WHERE id = ?').get(branchId)) throw badRequest('Chi nhánh không hợp lệ.');
  const ten = tenNhom(input.ten);
  if (trungTen(ten, branchId, null, hangMuc)) throw badRequest('Đã có hạng mục cùng tên.');
  tx(() => {
    const id = Number(db().prepare(`INSERT INTO task_groups (ten, thu_tu, an, branch_id, tao_boi, tao_luc, hang_muc)
        VALUES (?, (SELECT COALESCE(MAX(thu_tu), 0) + 1 FROM task_groups), 0, ?, ?, ?, ?)`).run(ten, branchId, p.userId, nowIso(), hangMuc).lastInsertRowid);
    writeAudit({ actorUserId: p.userId, action: 'task_group.create', entityType: 'task_group', entityId: id, entityLabel: ten, after: { branchId, hangMuc } });
  });
  return listNhom(p, branchId);
}

/**
 * Đổi tên · ẩn / hiện · sắp ▲▼ (`doi` −1 / +1): đổi chỗ với mục kề CÙNG hạng mục lớn, CÙNG phạm vi (chi nhánh hoặc dùng chung), bỏ qua mục đã ẩn.
 * N427: mục tự thêm luôn sau bốn mục khởi đầu (`khoa`) — hai lớp không đổi chỗ cho nhau.
 */
export function suaNhom(p: Principal, id: number, input: { ten?: unknown; /** Tên lúc mở ô sửa — khác tên đang lưu → 409. */ tenCu?: unknown; an?: unknown; doi?: unknown; branchId?: number | null }): { rows: NhomViec[] } {
  const g = db().prepare(`SELECT ${NHOM_COT} FROM task_groups WHERE id = ?`).get(id) as any;
  if (!g) throw notFound('Không tìm thấy hạng mục.');
  if (!suaDuocNhom(p, g)) throw forbidden(g.khoa ? 'Hạng mục khởi đầu chỉ Quản trị sửa được.' : g.branch_id ? 'Chỉ Head, Quản trị hoặc CX của chi nhánh sửa được hạng mục này.' : 'Hạng mục dùng chung chỉ người có quyền toàn hệ thống sửa được.');
  tx(() => {
    const CHAM = 'Hạng mục vừa được người khác sửa — mở lại để xem.';
    if (input.ten !== undefined) {
      const ten = tenNhom(input.ten);
      if (input.tenCu != null && input.tenCu !== g.ten) throw conflict(CHAM);
      if (ten !== g.ten) {
        if (trungTen(ten, g.branch_id ?? null, id, g.hang_muc ?? null)) throw badRequest('Đã có hạng mục cùng tên.');
        if (!db().prepare('UPDATE task_groups SET ten = ? WHERE id = ? AND ten = ?').run(ten, id, g.ten).changes) throw conflict(CHAM);
        writeAudit({ actorUserId: p.userId, action: 'task_group.rename', entityType: 'task_group', entityId: id, entityLabel: ten, before: { ten: g.ten }, after: { ten } });
      }
    }
    if (input.an !== undefined) {
      const an = input.an ? 1 : 0;
      if (an !== g.an) {
        db().prepare('UPDATE task_groups SET an = ? WHERE id = ?').run(an, id);
        writeAudit({ actorUserId: p.userId, action: an ? 'task_group.hide' : 'task_group.show', entityType: 'task_group', entityId: id, entityLabel: g.ten });
      }
    }
    if (input.doi !== undefined) {
      const huong = Number(input.doi);
      if (huong !== -1 && huong !== 1) throw badRequest('Hướng sắp không hợp lệ.');
      const xep = (x: any): number => (x.thu_tu - g.thu_tu || x.id - id) * huong;   // > 0: đứng về phía `huong`
      const ke = (db().prepare('SELECT id, thu_tu, hang_muc FROM task_groups WHERE branch_id IS ? AND (khoa IS NULL) = ? AND an = ? AND id != ?').all(g.branch_id ?? null, g.khoa ? 0 : 1, g.an, id) as any[])
        .filter((x) => lonCuaHangMuc(x.hang_muc) === lonCuaHangMuc(g.hang_muc) && xep(x) > 0).sort((a, b) => xep(a) - xep(b))[0];
      if (ke) {
        /* Cùng thứ tự (dữ liệu cũ) → tách ra trước khi đổi chỗ. */
        const [a, b] = ke.thu_tu === g.thu_tu ? (huong < 0 ? [g.thu_tu - 1, g.thu_tu] : [g.thu_tu + 1, g.thu_tu]) : [ke.thu_tu, g.thu_tu];
        if (!db().prepare('UPDATE task_groups SET thu_tu = ? WHERE id = ? AND thu_tu = ?').run(a, id, g.thu_tu).changes) throw conflict(CHAM);
        db().prepare('UPDATE task_groups SET thu_tu = ? WHERE id = ?').run(b, ke.id);
      }
    }
  });
  return listNhom(p, input.branchId ?? g.branch_id ?? null);
}

/**
 * Nhóm cho một việc: `groupId` (mới) hoặc `group` (khoá nhóm khởi đầu — web cũ trước VH-2). Không chọn = "Không phân loại" (null).
 * Nhóm phải dùng chung hoặc cùng chi nhánh của việc; nhóm ẨN không chọn được cho việc mới / đổi nhóm (việc cũ giữ — chỉ kiểm khi đổi).
 */
function nhomChoViec(input: { groupId?: unknown; group?: unknown }, branchId: number | null, cu: number | null = null,
  /** N226: `hang_muc` của việc (null = Vận hành) — mục phải cùng `hang_muc`. */ hangMuc: string | null = null): number | null | undefined {
  let id: number | null;
  if (input.groupId !== undefined) id = input.groupId === null || input.groupId === '' ? null : Number(input.groupId);
  else if (input.group !== undefined) {
    if (input.group === null || input.group === '') id = null;
    else {
      const r = db().prepare('SELECT id FROM task_groups WHERE khoa = ?').get(String(input.group)) as any;
      if (!r) throw badRequest('Hạng mục không hợp lệ.');
      id = r.id;
    }
  } else return undefined;
  if (id === null || id === cu) return id;
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Hạng mục không hợp lệ.');
  const g = db().prepare('SELECT branch_id, an, hang_muc FROM task_groups WHERE id = ?').get(id) as any;
  if (!g) throw badRequest('Không tìm thấy hạng mục.');
  if (hmCua(g) !== hangMuc) throw badRequest('Mục này không thuộc hạng mục đã chọn — chọn lại.');
  if (g.an) throw badRequest('Hạng mục này đã ẩn — chọn hạng mục khác hoặc hiện lại.');
  if (g.branch_id != null && g.branch_id !== branchId) throw badRequest('Hạng mục thuộc chi nhánh khác — chọn hạng mục của chi nhánh việc hoặc hạng mục dùng chung.');
  return id;
}

// ---------------------------------------------------------------- lặp lại (VH-1)

export type LapLai = { kieu: 'tuan' | 'thang'; ngay: number[] };
/** `{ kieu: 'tuan', ngay: [1,3] }` (thứ ISO, T2 = 1 … CN = 7) | `{ kieu: 'thang', ngay: [15] }` (ngày 1–31) | null = không lặp. */
export function docLap(v: unknown): LapLai | null {
  if (v == null || v === '') return null;
  const o = v as { kieu?: unknown; ngay?: unknown };
  const ngay = [...new Set((Array.isArray(o.ngay) ? o.ngay : [o.ngay]).map(Number))].sort((a, b) => a - b);
  if (o.kieu === 'tuan') {
    if (!ngay.length || ngay.some((n) => !Number.isInteger(n) || n < 1 || n > 7)) throw badRequest('Lặp hằng tuần: chọn ít nhất một thứ (T2 … CN).');
    return { kieu: 'tuan', ngay };
  }
  if (o.kieu === 'thang') {
    if (ngay.length !== 1 || !Number.isInteger(ngay[0]) || ngay[0] < 1 || ngay[0] > 31) throw badRequest('Lặp hằng tháng: gõ một ngày từ 1 đến 31.');
    return { kieu: 'thang', ngay };
  }
  throw badRequest('Kiểu lặp không hợp lệ (hằng tuần / hằng tháng).');
}
const lapCua = (r: { lap_kieu: string | null; lap_ngay: string | null }): LapLai | null =>
  r.lap_kieu ? { kieu: r.lap_kieu as LapLai['kieu'], ngay: String(r.lap_ngay ?? '').split(',').filter(Boolean).map(Number) } : null;

/** Thứ ISO của một ngày YYYY-MM-DD (T2 = 1 … CN = 7). */
const thuIso = (d: string) => ((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7) + 1;
const cuoiThang = (d: string) => new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)), 0)).getUTCDate();
/**
 * Kỳ GẦN NHẤT ≤ `homNay` của một lịch lặp (hằng tháng ngày 31 → ngày cuối tháng ngắn). null khi 31 ngày gần nhất không có kỳ nào (không xảy ra với lịch hợp lệ).
 * ponytail: đêm hàm định kỳ lỗi bỏ lỡ HAI kỳ liền thì chỉ tạo kỳ gần nhất — đủ cho việc vận hành; muốn bù từng kỳ thì lặp từ `lap_ky` cũ.
 */
export function kyGanNhat(lap: LapLai, homNay: string): string | null {
  for (let i = 0; i <= 31; i++) {
    const d = addDays(homNay, -i);
    if (lap.kieu === 'tuan' ? lap.ngay.includes(thuIso(d)) : Number(d.slice(8, 10)) === Math.min(lap.ngay[0], cuoiThang(d))) return d;
  }
  return null;
}

/** N226 L-VT5: chuỗi DÀY = hằng tuần ≥ 2 thứ (Hằng ngày = đủ 7 thứ) — chỉ giữ MỘT bản mở, hạn cắt trước kỳ kế. */
export const laLapDay = (lap: LapLai | null): boolean => !!lap && lap.kieu === 'tuan' && lap.ngay.length >= 2;
/** Kỳ KẾ (> `ky`) của lịch lặp — trong 31 ngày. */
export function kyKe(lap: LapLai, ky: string): string | null {
  for (let i = 1; i <= 31; i++) {
    const d = addDays(ky, i);
    if (lap.kieu === 'tuan' ? lap.ngay.includes(thuIso(d)) : Number(d.slice(8, 10)) === Math.min(lap.ngay[0], cuoiThang(d))) return d;
  }
  return null;
}
/** N226: hạn chuỗi dày ≤ ngày trước kỳ kế (`ky` = kỳ của bản). Chuỗi thưa / không hạn: giữ. */
export function catHanDay(lap: LapLai | null, ky: string, han: string | null): string | null {
  if (!han || !laLapDay(lap)) return han;
  const ke = kyKe(lap!, ky);
  const tran = ke ? addDays(ke, -1) : null;
  return tran && han.slice(0, 10) > tran ? tran : han;
}
/** Id việc gốc của chuỗi lặp chứa `t` (gốc = dòng có `lap_kieu`; bản kỳ trỏ `lap_goc_id`). */
export const gocLapId = (t: { id: number; lap_kieu?: string | null; lap_goc_id?: number | null }): number => (t.lap_kieu ? t.id : t.lap_goc_id ?? t.id);

/**
 * HÀM ĐÊM (`ops/doiChieuSo.ts`, MỘT lần mỗi đêm — lượt đầu 02:20 giờ VN; chạy lại không đổi): mỗi việc GỐC còn lặp (chưa Dừng lặp, chưa Dừng hẳn) tới kỳ mới
 * (> kỳ của việc gốc và > `lap_tu`, chưa có bản kỳ đó) → bản mới (trạng thái mới, hạn = kỳ + khoảng hạn của bản gốc, người theo dõi chép theo).
 * N226 (L-VT5, 01-thiet-ke 6.4 · 8):
 *   - Gốc = việc chính có lặp HOẶC việc con có lặp (`parent_task_id` / `cha_loai` + `lap_kieu`, `lap_goc_id` NULL). Bản của việc con: cùng việc chính, `lap_goc_id` = việc con gốc;
 *     ngừng khi việc chính xong / dừng (việc con của việc chính SOS · Ý thức…: việc chính đã khép) hoặc kỳ > hạn việc chính.
 *   - Chuỗi dày (hằng tuần ≥ 2 thứ): chỉ sinh khi kỳ = hôm nay và chuỗi không còn bản mở; hạn ≤ ngày trước kỳ kế.
 *   - Bản sao việc chính chép việc con mẫu (`lap_goc_id` NULL); việc con mẫu có lặp → gốc chuỗi mới dưới bản sao.
 *   - Người nhận = người của mẫu còn hiệu lực; mất vai → người giao (người tạo) + chuông; cả hai mất vai → tự Dừng lặp (lịch sử `lap_dung`, nhật ký).
 *   - Mọi bản đều chuông người nhận; việc con của bản sao cùng người nhận việc chính thì bỏ chuông.
 * Không tạo trùng: khoá duy nhất (`lap_goc_id`, `lap_ky`) + `ON CONFLICT DO NOTHING`. Một việc gốc lỗi không chặn việc khác.
 * Đọc mỗi đêm: 1 câu việc gốc (chỉ mục một phần `idx_tasks_lap_mo`) + 1 câu bản đã có (chỉ khi có việc tới kỳ); ghi khi tới kỳ.
 */
export function taoViecLap(homNay = demoToday()): { goc: number; tao: number; loi: number } {
  const conn = db();
  const goc = (conn.prepare(`SELECT * FROM tasks INDEXED BY idx_tasks_lap_mo WHERE lap_kieu IS NOT NULL AND lap_dung_luc IS NULL`).all() as any[])
    .filter((g) => !g.lap_goc_id && g.progress !== 'stopped');
  const moc = (g: any) => [g.lap_ky ?? g.created_at.slice(0, 10), g.lap_tu ?? ''].sort().pop()!;
  const toiKy = goc.map((g) => ({ g, ky: kyGanNhat(lapCua(g)!, homNay) }))
    .filter((x) => x.ky && x.ky > moc(x.g) && (!laLapDay(lapCua(x.g)) || x.ky === homNay));   // N226: chuỗi dày không sinh bù kỳ đã qua
  if (!toiKy.length) return { goc: goc.length, tao: 0, loi: 0 };
  const co = new Set((conn.prepare(`SELECT t.lap_goc_id || ':' || t.lap_ky AS k FROM json_each(?) j
      JOIN tasks t ON t.lap_goc_id = json_extract(j.value, '$[0]') AND t.lap_ky = json_extract(j.value, '$[1]')`)
    .all(JSON.stringify(toiKy.map((x) => [x.g.id, x.ky]))) as any[]).map((r) => r.k as string));
  let tao = 0, loi = 0;
  /** Lớp liên quan của bản mới: lớp mẫu nếu còn hoạt động (và cùng chi nhánh), không thì bỏ. */
  const lopCon = (m: any): number | null => (m.class_id && (conn.prepare("SELECT 1 FROM classes WHERE id = ? AND status = 'active' AND (? IS NULL OR branch_id = ?)").get(m.class_id, m.branch_id ?? null, m.branch_id ?? null)) ? m.class_id : null);
  /**
   * Người nhận bản mới theo mẫu `m`: người của mẫu còn hiệu lực → (mẫu CÓ người nhận đã mất vai, N226) người giao còn hiệu lực → không ai (`mat`, dừng chuỗi).
   * Mẫu không người nhận trong hệ thống: người ngoài hệ thống / "Chưa giao" như trước N226 (rà #2947 C3 — không giao cho người tạo, không dừng chuỗi).
   */
  const nguoiCua = (m: any): { uid: number | null; ten: string | null; mat: boolean } => {
    if (m.assignee_user_id && laHieuLuc(m.assignee_user_id, m.branch_id ?? null)) return { uid: m.assignee_user_id, ten: null, mat: false };
    if (!m.assignee_user_id) return { uid: null, ten: m.assignee_name ?? null, mat: false };
    if (m.created_by && laHieuLuc(m.created_by, m.branch_id ?? null)) return { uid: m.created_by, ten: null, mat: false };
    return { uid: null, ten: null, mat: true };
  };
  /** Việc con gốc: việc chính còn mở và kỳ ≤ hạn việc chính. */
  const chaConMo = (g: any, ky: string): boolean => {
    if (g.parent_task_id) {
      const c = conn.prepare('SELECT progress, due_date FROM tasks WHERE id = ?').get(g.parent_task_id) as any;
      return !!c && !closed(c.progress) && (!c.due_date || ky <= String(c.due_date).slice(0, 10));
    }
    if (!g.cha_loai) return true;
    /* ponytail: việc chính SOS khép = bấm Hoàn thành tay (`viec_sos_cha.xong_luc`); hạn việc chính khác loại không xét — đọc qua `chaCuaLuot` / `docViec` nếu cần. */
    if (g.cha_loai === 'sos') return !(conn.prepare('SELECT xong_luc FROM viec_sos_cha WHERE attempt_id = ?').get(g.cha_id) as any)?.xong_luc;
    if (g.cha_loai === 'khoa') { const k = khoaCuaId(g.cha_id); return !!k && k.loai !== 'no_owner' && !!trangThaiNhac(k.loai as Exclude<LoaiNhac, 'no_owner'>, k.khoa, ky); }   // Việc 9: dòng nhắc còn sinh
    try { return docViec(docLoai(g.cha_loai), g.cha_id).mo; } catch { return false; }
  };
  const dungTuDong = (g: any) => {
    conn.prepare('UPDATE tasks SET lap_dung_luc = ? WHERE id = ? AND lap_dung_luc IS NULL').run(nowIso(), g.id);
    conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'lap_dung', NULL, '1', ?, NULL, ?)`)
      .run(g.id, 'Người nhận và người giao đều không còn vai ở chi nhánh', nowIso());
    writeAudit({ actorUserId: null, action: 'mgmt_task.dung_lap', entityType: 'task', entityId: g.id, entityLabel: g.title, after: { tuDong: 'mat_vai' } });
  };
  for (const { g, ky } of toiKy) {
    if (co.has(`${g.id}:${ky}`)) continue;
    try {
      tx(() => {
        const lapG = lapCua(g);
        if (laLapDay(lapG) && conn.prepare(`SELECT 1 FROM tasks WHERE (id = ?1 OR lap_goc_id = ?1) AND progress NOT IN ('done','stopped') LIMIT 1`).get(g.id)) return;
        const laCon = !!(g.parent_task_id || g.cha_loai);
        if (laCon && !chaConMo(g, ky!)) return;
        if (nguoiCua(g).mat) { dungTuDong(g); return; }
        const banGoc = g.lap_ky ?? g.created_at.slice(0, 10);
        /** `m` mẫu · `parent` việc chính của bản (null = bản việc chính) · `gocMoi` = mẫu là việc con có lặp của bản sao → gốc chuỗi mới · `boChuong` = id người không cần chuông. */
        const chep = (m: any, parent: number | null, o: { lapGoc: number | null; gocMoi?: boolean; boChuong?: number | null }): { id: number; uid: number | null } | null => {
          const han0 = m.due_date ? addDays(ky!, Math.max(0, diffDays(m.due_date, banGoc))) : null;   // N639: việc nhân bản giữ hạn đã qua, bản kỳ sau không sinh ra đã quá hạn
          const han = o.gocMoi ? catHanDay(lapCua(m), ky!, han0) : catHanDay(lapG, ky!, han0);
          const ng = nguoiCua(m);
          const r = conn.prepare(`INSERT INTO tasks (code, title, kind, task_type, group_id, parent_task_id, branch_id, assignee_user_id, assignee_name, due_date,
                progress, note, source_type, created_by, created_at, lap_goc_id, lap_ky, hang_muc, class_id, cha_loai, cha_id, lap_kieu, lap_ngay)
              VALUES (?,?, 'branch_ops', ?,?,?,?,?,?,?, 'not_started', ?, 'lap', ?,?,?,?,?,?,?,?,?,?)
              ON CONFLICT(lap_goc_id, lap_ky) WHERE lap_goc_id IS NOT NULL DO NOTHING`)
            .run(nextCode(conn), m.title, m.task_type, parent && !laCon ? g.group_id ?? null : m.group_id ?? null, parent, m.branch_id, ng.uid, ng.ten, han,
              m.note, m.created_by, nowIso(), o.lapGoc, ky, m.hang_muc ?? null, lopCon(m), m.cha_loai ?? null, m.cha_id ?? null,
              o.gocMoi ? m.lap_kieu : null, o.gocMoi ? m.lap_ngay : null);
          if (!r.changes) return null;
          const id = Number(r.lastInsertRowid);
          const gio = gioHan('van_hanh', m.id, m.due_date);
          if (gio) datGioHan('van_hanh', id, han, gio, m.created_by);   // N326: việc lặp giữ giờ của mẫu
          /* VH-1b: học viên liên quan chép theo — chỉ em còn hợp lệ (chi nhánh / lớp của bản mới). */
          const hv = (conn.prepare('SELECT student_id FROM task_students WHERE task_id = ? AND case_id IS NULL').all(m.id) as any[]).map((x) => x.student_id as number);
          if (hv.length) { const giu = hvHopLe(hv, lopCon(m), m.branch_id ?? null); ghiHocVien(id, hv.filter((x) => giu.has(x))); }
          conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'van_hanh', ?, t.user_id, t.nguon, t.them_boi, ? FROM viec_theo_doi t
              WHERE t.loai = 'van_hanh' AND t.ref_id = ? AND ${THEO_DOI_CON('van_hanh', 't', '?')} ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(id, nowIso(), m.id, m.branch_id);
          if (ng.uid && ng.uid !== o.boChuong) {
            notify({ nhom: 'viec', userId: ng.uid, kind: 'giao_viec', title: `Việc lặp lại · ${m.title}`, body: han ? `Hạn ${hanTin(han, gio)}` : null,
              dedupKey: `vh:lap:${id}`, duong: `/cong-viec?viec=mgmt:${id}`, han });
          }
          tao += 1;
          return { id, uid: ng.uid };
        };
        /* Việc con gốc: bản kỳ dưới cùng việc chính. Việc chính gốc: bản sao + việc con mẫu (bỏ bản kỳ của việc con lặp). */
        const moi = chep(g, laCon ? g.parent_task_id ?? null : null, { lapGoc: g.id });
        if (moi === null) return;
        if (!laCon) {
          for (const c of conn.prepare('SELECT * FROM tasks WHERE parent_task_id = ? AND lap_goc_id IS NULL ORDER BY id').all(g.id) as any[]) {
            chep(c, moi.id, c.lap_kieu ? { lapGoc: null, gocMoi: true, boChuong: moi.uid } : { lapGoc: c.id, boChuong: moi.uid });
          }
        }
        writeAudit({ actorUserId: null, action: 'mgmt_task.lap', entityType: 'task', entityId: moi.id, entityLabel: g.title, after: { goc: g.id, ky } });
      });
    } catch (e) {
      loi += 1;
      console.error('[viec-lap] không tạo được bản lặp', g.id, ky, e);
    }
  }
  return { goc: goc.length, tao, loi };
}

/** Dừng lặp (`dung` true) / Hoàn tác Dừng lặp (false) — trên việc gốc (gọi từ bản nào cũng được). Bản đang mở giữ nguyên. */
export function dungLap(p: Principal, taskId: number, dung: boolean) {
  const t = docTask(taskId);
  const gocId = gocLapId(t);
  const g = gocId === t.id ? t : docTask(gocId);
  if (!coQuyenViec(p, g) && !laNguoiGiaoVh(p, g)) throw forbidden('Chỉ người giao, Head, Quản trị hoặc CX của chi nhánh dừng lặp được.');   // N226: + người giao  · PR-27 A8: phạm vi trước
  if (!g.lap_kieu) throw badRequest('Việc này không lặp lại.');
  if (!!g.lap_dung_luc === dung) return mgmtTaskDetail(p, taskId);
  tx(() => {
    /* PTA mục 8: Hoàn tác Dừng lặp → kỳ kế tính từ hôm nay (`lap_tu` = hôm qua), không sinh bản cho kỳ đã qua lúc đang dừng. */
    if (!db().prepare(`UPDATE tasks SET lap_dung_luc = ?, lap_tu = CASE WHEN ? THEN lap_tu ELSE ? END WHERE id = ? AND lap_dung_luc IS ?`)
      .run(dung ? nowIso() : null, dung ? 1 : 0, addDays(demoToday(), -1), gocId, g.lap_dung_luc ?? null).changes) {
      throw conflict('Việc vừa được người khác sửa — mở lại để xem.');
    }
    db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'lap_dung', ?, ?, ?, ?)`)
      .run(gocId, dung ? null : '1', dung ? '1' : null, p.userId, nowIso());
    const aid = writeAudit({ actorUserId: p.userId, action: dung ? 'mgmt_task.dung_lap' : 'mgmt_task.tiep_lap', entityType: 'task', entityId: gocId, entityLabel: g.title }), lap = `${g.lap_kieu}:${g.lap_ngay}`;
    baoDoiVh(g, p, aid, [mucDoi('lap', dung ? lap : null, dung ? null : lap)]);
  });
  return mgmtTaskDetail(p, taskId);
}

// ---------------------------------------------------------------- đọc

/**
 * Bảng công việc quản lý (PR-Ra: viết lại theo "tải một lần, lọc bằng JS" — bốn câu SQL cố
 * định thay vì một câu chính + N câu đếm facet riêng từng cột):
 *   (1) dòng gốc trong phạm vi (chi nhánh + người phụ trách), kèm tên người, help_*, nhóm, lặp lại (của việc gốc), số tệp.
 *   (2) việc con của các dòng đó.
 *   (3) lần cập nhật mới nhất của các dòng đó.
 *   (4) lịch sử dời hạn (`task_history.field = 'due_date'`) của các dòng đó.
 *   (5) VH-1: người theo dõi của các dòng đó · (6) nhóm của phạm vi (hàng nhóm, kể cả nhóm chưa có việc).
 * Lọc nhóm/trạng thái/hàng số và tính facet đều chạy trong JS qua `shared/domain/congViec.ts`,
 * để LUẬT chỉ có một chỗ (dùng lại y hệt Task 2, đã kiểm riêng ở đó).
 */
export function listMgmtTasks(p: Principal, f: TaskFilter = {}) {
  if (!canSeeBoard(p)) return { rows: [], canEdit: false, scopeEmpty: true };
  const conn = db();
  const scope = phamVi(p);
  const today = demoToday();
  const ngoai = !!f.branchId && !scope.all && !scope.branchIds.includes(f.branchId);
  const { dk: base, ts: baseParams } = dieuKienBang(p, scope, f.branchId);
  if (f.assigneeUserId) { base.push('t.assignee_user_id = ?'); baseParams.push(f.assigneeUserId); }
  if (f.groupId === 'none') base.push('t.group_id IS NULL');
  else if (f.groupId) { base.push('t.group_id = ?'); baseParams.push(f.groupId); }
  /*
   * LỌC THEO TUẦN CẬP NHẬT: giữ những việc CÓ cập nhật trong tuần đó. Việc chưa xong mà tuần
   * đó không ai động vào thì VẪN HIỆN — đó chính là việc cần hỏi "tuần rồi sao không ai làm".
   */
  if (f.periodId) {
    base.push(`(EXISTS (SELECT 1 FROM task_updates u WHERE u.task_id = t.id AND u.period_id = ?)
                 OR t.progress NOT IN ('done','stopped'))`);
    baseParams.push(f.periodId);
  }

  // (1) dòng gốc
  const rows = conn
    .prepare(
      `SELECT t.*, b.name AS branch_name,
              COALESCE(a.full_name, t.assignee_name) AS assignee_name, t.assignee_name AS ten_ngoai,
              h.full_name AS help_user_name, g.khoa AS nhom_khoa, g.ten AS nhom_ten, g.thu_tu AS nhom_thu_tu, vc.code AS lop_code,
              COALESCE(t.lap_kieu, lg.lap_kieu) AS lap_kieu_hl, COALESCE(t.lap_ngay, lg.lap_ngay) AS lap_ngay_hl, COALESCE(t.lap_dung_luc, lg.lap_dung_luc) AS lap_dung_hl,
              (SELECT COUNT(*) FROM task_case_links l WHERE l.task_id = t.id) AS case_links,
              (SELECT 1 FROM viec_khan k WHERE k.loai = 'van_hanh' AND k.ref_id = t.id) AS khan,
              ${f.chiDem ? '0' : "(SELECT COUNT(*) FROM attachments f WHERE f.owner_type = 'task' AND f.owner_id = t.id)"} AS so_tep
         FROM tasks t
         LEFT JOIN branches b ON b.id = t.branch_id
         LEFT JOIN users a ON a.id = t.assignee_user_id
         LEFT JOIN users h ON h.id = t.help_user_id
         LEFT JOIN task_groups g ON g.id = t.group_id
         LEFT JOIN classes vc ON vc.id = t.class_id
         LEFT JOIN tasks lg ON lg.id = t.lap_goc_id
        WHERE ${base.join(' AND ')}
        ORDER BY (t.progress IN ('done','stopped')), khan IS NULL, t.due_date IS NULL, t.due_date, t.id DESC`,   // KHAN (N84): việc khẩn lên đầu (việc mở)
    )
    .all(...baseParams) as any[];

  const ids = rows.map((r) => r.id);
  const ph = ids.length ? ids.map(() => '?').join(',') : null;

  // (2) việc con
  const childrenOf = new Map<number, any[]>();
  if (ph) {
    for (const c of conn
      .prepare(`SELECT c0.parent_task_id, c0.id, c0.title, c0.progress, c0.due_date, c0.completed_at,
          (${CAY_VH('c0.id')} SELECT COUNT(*) FROM cay_ JOIN tasks d ON d.id = cay_.id WHERE d.progress NOT IN ('done','stopped')) AS chau_mo
          FROM tasks c0 WHERE c0.parent_task_id IN (${ph})`)   // rà #2366 (3): đếm cả cháu còn mở
      .all(...ids) as any[]) {
      (childrenOf.get(c.parent_task_id) ?? childrenOf.set(c.parent_task_id, []).get(c.parent_task_id)!).push(c);
    }
  }

  // (3) lần cập nhật mới nhất
  const lastOf = new Map<number, any>();
  if (ph) {
    for (const u of conn
      .prepare(
        `SELECT u.*, us.full_name AS actor_name FROM task_updates u
           LEFT JOIN users us ON us.id = u.actor_user_id
          WHERE u.task_id IN (${ph}) ORDER BY u.updated_on DESC, u.id DESC`,
      )
      .all(...ids) as any[]) {
      if (!lastOf.has(u.task_id)) lastOf.set(u.task_id, u);
    }
  }

  // (4) lịch sử hạn (đặt hạn + dời hạn)
  const dueHistOf = new Map<number, { old_value: string; new_value: string; reason: string | null; created_at: string }[]>();
  if (ph) {
    for (const h of conn
      .prepare(
        `SELECT task_id, old_value, new_value, reason, created_at FROM task_history
          WHERE field = 'due_date' AND task_id IN (${ph}) ORDER BY task_id, id ASC`,
      )
      .all(...ids) as any[]) {
      (dueHistOf.get(h.task_id) ?? dueHistOf.set(h.task_id, []).get(h.task_id)!).push(h);
    }
  }

  // (5) người theo dõi (VH-1) — một câu cho cả bảng
  const theoDoiOf = new Map<number, { id: number; ten: string | null }[]>();
  if (ids.length && !f.chiDem) {
    for (const r of conn.prepare(`SELECT t.ref_id, t.user_id, u.full_name FROM viec_theo_doi t LEFT JOIN users u ON u.id = t.user_id
        WHERE t.loai = 'van_hanh' AND t.ref_id IN (${DS_JSON}) AND t.nguon != 'qua_han' ORDER BY t.id`).all(JSON.stringify(ids)) as any[]) {
      (theoDoiOf.get(r.ref_id) ?? theoDoiOf.set(r.ref_id, []).get(r.ref_id)!).push({ id: r.user_id, ten: r.full_name ?? null });
    }
  }

  const gioHan = gioHanLo();
  const withDomain = rows.map((r) => {
    const children = childrenOf.get(r.id) ?? [];
    return {
      raw: r,
      progress: r.progress as TaskProgress,
      due: r.due_date as string | null, quaGio: quaHanVh(r, today, gioHan),
      reviewOn: r.review_on as string | null,
      /* CHA-CON: cha có con → lúc xong = việc khép sau cùng (cha hoặc con cuối) — "Vừa hoàn thành" tính từ khi con cuối xong. */
      completedAt: [r.completed_at as string | null, ...children.map((c) => c.completed_at as string | null)].reduce((a, b) => (b && (!a || b > a) ? b : a), null),
      subOpen: children.filter((c) => !closed(c.progress)).length + children.reduce((n, c) => n + (c.chau_mo ?? 0), 0),
      subTotal: children.length,
      group: r.nhom_khoa as TaskGroup,
      assigneeUserId: r.assignee_user_id as number | null,
    };
  });

  /* `undefined` (không truyền progress) = TẤT CẢ — giữ nghĩa cũ của `listMgmtTasks(p, {})`. */
  const filterOpts = {
    group: (f.group as TaskGroup) || undefined,
    progress: (f.progress as TrangThaiLoc) || 'tat-ca',
    hang: (f.hang as HangSo) || undefined,
  };
  const filtered = locVanHanh(withDomain as unknown as DongVanHanh[], filterOpts, today) as unknown as typeof withDomain;
  const facets = facetVanHanh(withDomain as unknown as DongVanHanh[], filterOpts, today);

  const rowsOut = filtered.map((w) => {
    const r = w.raw;
    const children = childrenOf.get(r.id) ?? [];
    const subDone = children.filter((c) => c.progress === 'done').length;
    const overdueChildren = children.filter((c) => !closed(c.progress) && quaHanVh(c, today, gioHan));
    const hist = dueHistOf.get(r.id) ?? [];
    const lu = lastOf.get(r.id);
    const td = theoDoiOf.get(r.id) ?? [];
    return {
      id: r.id, code: r.code, title: r.title,
      group: (r.nhom_khoa ?? null) as TaskGroup | null,
      /** VH-1: nhóm tự đặt (null = Không phân loại). */
      groupId: r.group_id ?? null, groupName: r.nhom_ten ?? null, groupOrder: r.nhom_thu_tu ?? null,
      /** VH-1b (N62): hạng mục chính thống (null = tab Vận hành) + lớp liên quan. */
      hangMuc: r.hang_muc ? chuanHangMuc(r.hang_muc) : null, classId: r.class_id ?? null, classCode: r.lop_code ?? null,   // A2-03: việc cũ `bao-ph-test` hiện như `bao-ph`
      taskType: r.task_type as string,
      /** Quyền sửa THẬT của dòng (PTA rà lần 2) — việc chi nhánh khác trong phạm vi đọc mà không sửa được thì false. */
      canEdit: coQuyenViec(p, r),
      branchId: r.branch_id, branchName: r.branch_name ?? 'Toàn hệ thống',
      assigneeUserId: r.assignee_user_id, assigneeName: r.assignee_name ?? null,
      /** PR-DUYET: người phụ trách là tên gõ tay, không phải tài khoản — hiện nhãn "ngoài hệ thống". */
      assigneeNgoai: !r.assignee_user_id && !!r.ten_ngoai,
      ...watcherCu(td, r.created_by),
      theoDoi: td,
      lap: r.lap_kieu_hl ? { ...lapCua({ lap_kieu: r.lap_kieu_hl, lap_ngay: r.lap_ngay_hl })!, dung: !!r.lap_dung_hl, gocId: r.lap_goc_id ?? r.id } : null,
      soTep: r.so_tep as number,
      due: r.due_date as string | null, gio: gioHan('van_hanh', r.id, r.due_date),
      progress: r.progress as TaskProgress,
      progressLabel: TASK_PROGRESS_LABEL[r.progress as TaskProgress] ?? r.progress,
      stopReason: r.stop_reason ?? null,
      reviewOn: r.review_on ?? null,
      helpUserId: r.help_user_id ?? null,
      helpName: r.help_user_name ?? r.help_name ?? null,
      /* QUÁ HẠN là THUỘC TÍNH của việc, không phải một bản ghi riêng (mục 2.2). */
      overdue: !closed(r.progress) && quaHanVh(r, today, gioHan),
      /* "2/4 việc con hoàn thành" — KHÔNG quy thành 50% khối lượng (mục 8.6). */
      subTotal: children.length,
      subDone,
      subOpen: w.subOpen,
      subOverdue: overdueChildren.length > 0,
      subOverdueCount: overdueChildren.length,
      subOverdueTitles: overdueChildren.slice(0, 2).map((c: any) => c.title as string),
      caseLinks: r.case_links as number,
      /** KHAN (N84): cờ Khẩn cấp (không lan sang việc con). */
      khan: !!r.khan && !closed(r.progress),
      /* Q9: hạn ĐẦU TIÊN trước mọi lần dời, và lý do của lần dời GẦN NHẤT. PR-UXF-a Q16: lần ĐẶT hạn đầu không phải "dời". */
      ...hanGocCua(hist.map((h) => ({ old: h.old_value ?? null, new: h.new_value ?? null, reason: h.reason ?? null }))),
      lastUpdate: lu
        ? {
          on: lu.updated_on, progress: lu.progress,
          progressLabel: TASK_PROGRESS_LABEL[lu.progress as TaskProgress] ?? lu.progress,
          note: lu.note ?? null, by: lu.actor_name ?? null,
        }
        : null,
    };
  });

  // (6) nhóm của phạm vi — hàng nhóm của bảng (kể cả nhóm chưa có việc / đã ẩn còn việc), sắp theo thứ tự
  const cnNhom = f.branchId ? [f.branchId] : scope.all ? null : scope.branchIds;
  const nhom = f.chiDem || ngoai ? [] : docNhom(p, cnNhom);
  const demNhom = new Map<number | null, number>();
  for (const r of rowsOut) demNhom.set(r.groupId, (demNhom.get(r.groupId) ?? 0) + 1);

  return {
    canEdit: true,
    scopeEmpty: false,
    facets,
    /* Bốn câu hỏi chồng nhau có chủ ý (Q8) — KHÔNG phải một phép chia cộng bằng tổng. */
    hangSo: facets.hang,
    /** VH-1: hàng nhóm — `n` = số việc (sau lọc) trong nhóm; `khongPhanLoai` = số việc không nhóm (hàng cuối). */
    nhom: nhom.map((g) => ({ ...g, n: demNhom.get(g.id) ?? 0 })),
    khongPhanLoai: demNhom.get(null) ?? 0,
    rows: rowsOut,
  };
}

/** Web trước VH-2 đọc MỘT người theo dõi — người đầu tiên khác người tạo (người tạo tự theo dõi). ponytail: bỏ khi VH-2 đọc `theoDoi`. */
const watcherCu = (td: { id: number; ten: string | null }[], tao: number | null) => {
  const w = td.find((x) => x.id !== tao) ?? null;
  return { watcherUserId: w?.id ?? null, watcherName: w?.ten ?? null };
};

export function docTask(taskId: number): any {
  /* KHAN (N84): cờ Khẩn cấp đọc cùng câu (`khan` 1 / null). */
  /* CV-M2b (PTA 02/12): khối Kết quả / ghi chú (`viec_ket_qua` loai 'van_hanh') đọc cùng câu — 0 câu thêm. */
  const t = db().prepare(`SELECT t.*, (SELECT 1 FROM viec_khan k WHERE k.loai = 'van_hanh' AND k.ref_id = t.id) AS khan, ${DE_NGHI_HAN_SQL("'van_hanh'", 't.id')} AS de_nghi, kq.noi_dung AS kq_noi_dung, kq.sua_luc AS kq_sua_luc, ku.full_name AS kq_ten
      FROM tasks t LEFT JOIN viec_ket_qua kq ON kq.loai = 'van_hanh' AND kq.ref_id = t.id LEFT JOIN users ku ON ku.id = kq.sua_boi WHERE t.id = ?`).get(taskId) as any;
  if (!t) {
    /* PR-03 (K3-22): việc đã xoá (còn trong Đã xoá) nói rõ chỗ khôi phục — câu thêm chỉ ở nhánh không thấy (hiếm). */
    const daXoa = db().prepare(`SELECT 1 FROM thung_rac WHERE loai = 'viec' AND doi_tuong_id = ? AND khoi_phuc_luc IS NULL AND het_han_luc IS NULL LIMIT 1`).get(taskId);
    throw notFound(daXoa ? 'Việc đã xoá — xem ở Đã xoá.' : 'Không tìm thấy công việc.');
  }
  return t;
}

/** N287 (chủ SP 20/12): tài khoản còn làm việc (còn ít nhất một vai) — không xét chi nhánh của việc. `_branchId` giữ để nơi gọi không đổi. */
export const laHieuLuc = (uid: number, _branchId?: number | null) => conLam(uid);

/**
 * RC12 (N152 · N267, chủ SP 17/12 "Đọc và trả lời được hết"): việc con là bước trong Tuyến của việc chính — ai thấy Tuyến đó thì mở việc con CHỈ ĐỌC, đủ nội dung
 * (mô tả, kết quả, lý do, lịch sử, tệp xem / tải) + đọc / trả lời bình luận. Quyền ghi vẫn theo `coTheCapNhat` / cờ `can…` (người phụ trách…).
 * Tốc độ: chỉ chạy khi các cửa khác đã đóng — việc chính tay: 1 câu; việc chính máy: cổng tuyến, rồi 1 câu anh em khi cổng trượt; không chạy cho từng bước.
 */
function xemQuaTuyen(p: Principal, t: any): boolean {
  if (t.parent_task_id) {
    const cha = db().prepare('SELECT * FROM tasks WHERE id = ?').get(t.parent_task_id);
    return !!cha && quyenXem(p, cha, false).xem;
  }
  /* Đợt 66a (K8): dừng việc chính thì việc Nhận thông tin đóng, BPXL từng giữ hết là "người có bước" mà vừa nhận tin "đã dừng" → vẫn đọc được việc đó. */
  if (t.progress === 'stopped' && (t.tuyen_loai === 'chuyen_lop' || t.tuyen_loai === 'doi_gv')) return (db().prepare(`SELECT DISTINCT v.branch_id AS cn FROM viec_nhan_tin v WHERE COALESCE(v.phu_trach_id, v.nguoi_luat) = ?1
    AND CASE WHEN ?2 = 'doi_gv' THEN v.id = ?3 AND v.loai = 'doi_gv' ELSE v.id IN (SELECT d.viec_id FROM viec_nhan_tin_dong d WHERE d.lenh_id IN ${LO_LENH_SQL('?3')}) END`).all(p.userId, t.tuyen_loai, t.tuyen_khoa) as { cn: number | null }[]).some((r) => laHieuLuc(p.userId, r.cn));
  if (!t.cha_loai || t.cha_id == null) return false;
  if (t.cha_loai === 'khoa') return !!quyenKhoaCha(p, t.cha_id)?.xem;   // Đợt 3 · Việc 9: người xem được dòng nhắc (kể cả người theo dõi) đọc việc con
  try {
    const k = khoaTuyenCha(t.cha_loai, t.cha_id);
    if (k) { kiemXemTuyen(p, k); return true; }
  } catch (e: any) { if (e?.status !== 403 && e?.status !== 404) throw e; }   // tuyến ngoài quyền / việc chính không còn
  return !!db().prepare(`SELECT 1 FROM tasks WHERE cha_loai = ?1 AND cha_id = ?2 AND id != ?3 AND (assignee_user_id = ?4 OR created_by = ?4) LIMIT 1`).get(t.cha_loai, t.cha_id, t.id, p.userId)
    && laHieuLuc(p.userId, t.branch_id ?? null);
}
/** N118, N141, N554: Lead BPXL làm thay việc của người trong đội, cả việc máy sinh, đúng những gì người phụ trách làm được; không việc tự giao, không việc khung. Hạn đổi thẳng (N133);
 *  quyền của người giao (Khẩn, lặp, Xoá) không đi theo. Một câu đọc đội, nhớ theo request; người khác 0 câu. */
const lamThayVh = (p: Principal, t: any): boolean => laLeadBpxl(p) && t.kind === 'branch_ops' && !!t.assignee_user_id && t.assignee_user_id !== p.userId && !laTuGiao(t)
  && (!t.tuyen_loai || t.tuyen_loai === 'ket_luan_ft') && doiBpxl(p).has(t.assignee_user_id);
/** Người phụ trách còn hiệu lực, hoặc Lead làm thay người đó. */
const nhuPhuTrach = (p: Principal, t: any): boolean => (t.assignee_user_id === p.userId && laHieuLuc(p.userId, t.branch_id ?? null)) || lamThayVh(p, t);
/** N554: TRONG tx của lần ghi: Lead làm thay ai (một dòng mỗi cặp Lead, người phụ trách); Lịch sử đọc dòng này để ghi "Lead X làm thay Y". */
function ghiLamThay(p: Principal, t: any): void {
  if (coQuyenViec(p, t) || !lamThayVh(p, t)) return;
  db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'van_hanh', ?1, 'lam_thay', NULL, ?2, ?3, ?4
    WHERE NOT EXISTS (SELECT 1 FROM viec_giao_lan WHERE loai = 'van_hanh' AND ref_id = ?1 AND truong = 'lam_thay' AND moi = ?2 AND boi = ?3)`).run(t.id, String(t.assignee_user_id), p.userId, nowIso());
}
/** Việc đã xong chỉ xem được vì có ở Đã xong "Tất cả" của người xem (hỏi thẳng danh sách). */
const trongDanhSach = (p: Principal, t: any): boolean => t.progress === 'done' && !!dongDaXong(p, `mgmt:${t.id}`);
/** Người xem một việc: quản lý · người phụ trách · người tạo · người theo dõi (còn hiệu lực) · người phụ trách việc con / cháu (CHA-CON: đi ngược lên tới việc gốc). */
function quyenXem(p: Principal, t: any, coDanhSach = true) {
  const quanLy = coQuyenViec(p, t) || giuViecCha(p, t), suaCha = quanLy || suaViecCha(p, t);
  /* PTA mục 7: người phụ trách / người tạo chỉ còn quyền theo việc khi còn hoạt động + còn vai ở chi nhánh của việc. */
  const conVai = (t.assignee_user_id === p.userId || t.created_by === p.userId) && laHieuLuc(p.userId, t.branch_id ?? null);
  const phuTrach = (conVai && t.assignee_user_id === p.userId) || (!quanLy && lamThayVh(p, t));
  const nguoiTao = conVai && t.created_by === p.userId;
  const thuong = suaCha || phuTrach || nguoiTao || laNguoiTheoDoi('van_hanh', t.id, p.userId, t.branch_id ?? null)
    || (!!db().prepare(`${CAY_VH('?1')} SELECT 1 FROM cay_ JOIN tasks c ON c.id = cay_.id WHERE c.assignee_user_id = ?2 AND (c.id = ?1 OR NOT ${ADMIN_ROI('c')}) LIMIT 1`).get(t.id, p.userId) && laHieuLuc(p.userId, t.branch_id ?? null))
    /* PR ① (N167): người theo dõi mặc định của việc chính (không dòng) — kể cả người đã tự bỏ theo dõi: vẫn là người liên quan tới tuyến, chỉ thôi nhận tin. */
    || (!!t.tuyen_loai && macDinhVh(t, []).tat.some((x) => x.u === p.userId) && laHieuLuc(p.userId, t.branch_id ?? null))
    || (t.progress === 'done' && nguoiLucXongVh(t.id) === p.userId && laHieuLuc(p.userId, t.branch_id ?? null))   // N203 #4 (N142): người phụ trách lúc xong
    /* N570 ③: người có tin của việc chính (`tinMoViecChinh`) đã TỰ bỏ theo dõi: bấm tin cũ vẫn mở được, như người mặc định. Chỉ khi lần đổi theo dõi CUỐI của họ là tự bỏ và còn vai ở chi nhánh liên quan. */
    || (!!t.tuyen_loai && !!db().prepare(`SELECT 1 WHERE (SELECT cu = ?3 AND boi = ?2 FROM viec_giao_lan WHERE loai = 'van_hanh' AND ref_id = ?1 AND truong = 'theo_doi' AND ?3 IN (cu, moi) ORDER BY id DESC LIMIT 1) = 1
      AND ${O_VIEC_CHINH('?2', '?1')}`).get(t.id, p.userId, String(p.userId)));
  /* RC12 (N152 · N267): cửa cuối — chỉ chạy khi mọi cửa trên đã đóng. Người chỉ thấy bước trong Tuyến: đọc đủ, không ghi. */
  const quaTuyen = !thuong && xemQuaTuyen(p, t);
  /* N539 ⑯: việc đã xong có ở danh sách của người xem (Admin) thì đọc được — không ghi, không bình luận, không mở việc con. */
  const chiDoc = coDanhSach && !thuong && !quaTuyen && nho(`viec-tay:trong-ds:${p.userId}:${t.id}`, () => trongDanhSach(p, t));
  const xem = thuong || quaTuyen || chiDoc;
  let nc: boolean | undefined;
  /* N226: người giao = người tạo (cố định, `nguoiTao`); người chuyển gần nhất (N167) — một câu, nhớ trong lượt. */
  return { quanLy, suaCha, phuTrach, nguoiTao, xem, quaTuyen, chiDoc, nguoiChuyen: () => (nc ??= !nguoiTao && laNguoiChuyenVh(p, t)) };
}

/**
 * AU-2111 P1-01 (cổng khu Công việc, `routes/index.ts`): người gọi có quyền theo MỘT việc Vận hành — cùng `quyenXem` của chi tiết (người phụ trách / phụ trách
 * việc con / người theo dõi / người tạo, còn hoạt động + còn vai). Không có việc → false (cổng trả 403, không lộ id). Quyền ghi vẫn do hàm dịch vụ kiểm.
 */
/** PR-03 (K3-22): việc không còn mà chính người gọi đã xoá (còn trong Đã xoá) — cổng khu Công việc cho GET qua để `docTask` trả 404 "Việc đã xoá" thay vì 403 vai. */
export const toiDaXoaViec = (p: Principal, taskId: number): boolean =>
  !db().prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId)
  && !!db().prepare(`SELECT 1 FROM thung_rac WHERE loai = 'viec' AND doi_tuong_id = ? AND xoa_boi = ? AND khoi_phuc_luc IS NULL AND het_han_luc IS NULL LIMIT 1`).get(taskId, p.userId);
export function coQuyenTheoViec(p: Principal, taskId: number): boolean {
  const t = db().prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as any;
  return !!t && quyenXem(p, t).xem;
}
/** Đợt 43c: như `mucXemViec(…) !== false` cho dòng `tasks` nơi gọi đã đọc; quyền quản lý đủ thì thôi, không hỏi thêm câu nào. Gọi cho từng việc của một tuyến nên không hỏi danh sách (`trongDanhSach`). */
export const xemDuocDongViec = (p: Principal, t: any): boolean => coQuyenViec(p, t) || quyenXem(p, t, false).xem;
/** PR-35b (N152 · N267): mức xem — 'tuyen' = chỉ nhờ thấy bước trong Tuyến: đọc đủ, không ghi, "@" không mở quyền xem cho ai (như người chỉ-bình-luận N220). 'doc': chỉ nhờ danh sách (`trongDanhSach`), chỉ đọc, không bình luận. */
export function mucXemViec(p: Principal, taskId: number): 'du' | 'tuyen' | 'doc' | false {
  const t = db().prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) as any;
  const q = t ? quyenXem(p, t) : null;
  return !q?.xem ? false : q.quaTuyen ? 'tuyen' : q.chiDoc ? 'doc' : 'du';
}

/** Đợt 74: điều nơi gọi đã đọc cùng câu cho cả tập việc — `td` đang theo dõi · `nlx` người lúc xong · `chaGiu` người phụ trách việc chính (`parent_task_id`, chưa Dừng hẳn). */
type SanXongVh = { td: boolean; nlx: number | null; chaGiu: number | null };
const giuCha = (p: Principal, t: any, san?: SanXongVh): boolean => (san && t.parent_task_id ? san.chaGiu === p.userId && laHieuLuc(p.userId) : giuViecCha(p, t));
/** Người cập nhật được việc (tiến độ, Kết quả): Head / Quản trị / CX · người được giao (còn vai — PTA mục 7) · người giữ việc cha. Người theo dõi không có vai nào ở trên thì không (mục 8.3).
 *  N637 (chủ SP 02/01/2027): sửa được là Hoàn thành được, Head / GĐCN / CX có tên ở ô Theo dõi cũng vậy. Cũng là cổng nút Hoàn thành (`viewer.canXong`, ô tròn ở Tuyến `HT_TAY_SQL`). */
export const coTheCapNhat = (p: Principal, t: any, san?: SanXongVh): boolean =>
  coQuyenViec(p, t, san?.td) || nhuPhuTrach(p, t) || giuCha(p, t, san)
  /* N203 #4 (N142): người giao (người tạo) + người phụ trách LÚC XONG (việc đang xong, nay người khác giữ) — còn hoạt động + còn vai ở chi nhánh việc.
     Việc con: quyền theo người ĐANG giữ việc cha (`giuViecCha`), người tạo đã giao cha đi thì thôi (TUYEN-1). */
  || (((t.created_by === p.userId && !t.parent_task_id && !t.cha_loai) || (t.progress === 'done' && (san ? san.nlx : nguoiLucXongVh(t.id)) === p.userId)) && laHieuLuc(p.userId, t.branch_id ?? null));
/** Người phụ trách lúc việc Vận hành xong (lần xong gần nhất): đổi người SAU đó → người cũ của lần đổi đầu tiên, không đổi → người hiện tại. Một câu, chỉ khi việc đang xong. */
const nguoiLucXongVh = (taskId: number): number | null => {
  return (db().prepare(`SELECT ${NGUOI_LUC_XONG_VH_SQL('?1')} AS u`).get(taskId) as { u: number | null }).u;
};
export const NGUOI_LUC_XONG_VH_SQL = (id: string) => `(SELECT COALESCE((SELECT CAST(h.old_value AS INTEGER) FROM task_history h WHERE h.task_id = ${id} AND h.field = 'assignee_user_id' AND h.id > d.id ORDER BY h.id LIMIT 1),
      (SELECT assignee_user_id FROM tasks WHERE id = ${id}))
    FROM (SELECT MAX(id) AS id FROM task_history WHERE task_id = ${id} AND field = 'progress' AND new_value = 'done') d WHERE d.id IS NOT NULL)`;

/** CV-M2b (PTA 02/12): khối Kết quả / ghi chú của việc tay — chữ đang lưu + quyền ghi (`PUT /giao-viec/van_hanh/:id/chu`). */
export function ketQuaVh(p: Principal, taskId: number): { ten: string; ghiThay: () => void; ketQua: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null; coThe: boolean } {
  const t = docTask(taskId);
  if (!quyenXem(p, t).xem) throw forbidden('Việc này ngoài phạm vi của bạn.');
  return { ten: t.title, ghiThay: () => ghiLamThay(p, t), ketQua: t.kq_noi_dung != null ? { noiDung: t.kq_noi_dung, suaBoi: t.kq_ten ?? null, suaLuc: t.kq_sua_luc ?? null } : null, coThe: coTheCapNhat(p, t) };
}

/**
 * N222 ② (B2): việc chính khác loại của việc con tay — tên, HV, khoá tuyến (SOS: tuyến Phối hợp của lượt; khác: `khoaCuaViec`, null = loại không có tuyến dựng sẵn)
 * + việc con giao tay của việc chính (bước trong tuyến). Việc chính không còn / không đọc được → null (panel giữ tuyến riêng). SOS 1 câu (`chaCuaLuot`), khác 2–3 câu — chỉ khi mở panel.
 */
function chaViecCua(p: Principal, loai: string, id: number) {
  if (loai === 'khoa') {
    /* Đợt 3 · Việc 9: dòng nhắc — "‹ Quay lại việc chính" mở panel dòng nhắc theo khoá (`k:{loại}` + khoá); người không xem được dòng → chỉ chữ. */
    const q = quyenKhoaCha(p, id);
    return q ? { doc: () => q.xem, mo: true, loai: `k:${q.loai}`, id, moDuoc: q.xem, xem: null, ten: q.ten, tuyen: null, khoa: q.khoa, em: null, con: [] } : null;
  }
  try {
    const c = loai === 'sos' ? chaCuaLuot([id], p, { boMoTa: true }).get(id) : null;
    if (loai === 'sos' && !c) return null;
    const v = c ? null : docViec(docLoai(loai), id);
    const con = c ? c.viecCon : db().prepare(`SELECT t.id, t.title AS ten, t.due_date AS han, t.progress AS tienDo, u.full_name AS nguoi FROM tasks t LEFT JOIN users u ON u.id = t.assignee_user_id
        WHERE t.cha_loai = ? AND t.cha_id = ? ORDER BY t.due_date IS NULL, t.due_date, t.id`).all(loai, id) as { id: number; ten: string; han: string | null; tienDo: string; nguoi: string | null }[];
    const kt = khoaTuyenCha(loai, id, v ?? undefined);
    /* PR-79 (N152): người nhận ngoài lớp không đọc được việc chính → `xem` (chỉ đọc qua tuyến); tuyến cũng không có việc đó → nút chỉ là chữ. Người đọc được: 0 câu thêm. */
    const doc = !v || (docDuoc(p, v) && docThan(p, v));
    const qt = doc ? null : kt ? viecChinhQuaTuyen(p, kt, loai, id) : { mo: false, kin: true };
    const xem = qt?.mo ? `${kt!.loai}:${kt!.khoa}` : null;
    /* Rà PTA #3225: tên máy của Đã thực hiện · Trao đổi với PH · Meeting mang mức xử lý → người chỉ nhận việc con thấy tên loại việc · HV. */
    const ten = c ? `SOS · ${c.ten}` : qt?.kin ? tenKin(v!) : v!.tieuDe;
    return { doc: () => (c ? c.coTheSua || docSos(p, id) : doc), mo: !v || v.mo, loai: c ? 'sos_cha' : loai, id, moDuoc: doc || !!xem, xem, ten, tuyen: kt, ...(v && laKhung(loai) ? { khoa: khoaKhung(loai, id, v.row), ...(kt ? {} : { don: donKhung(v) }) } : {}),
      em: c ? { id: c.studentId, ten: c.ten } : v!.studentId ? { id: v!.studentId, ten: v!.tenEm } : null, con, nguoi: c ? ((bo) => nguoiCuaCha(c).filter((x) => !bo.has(x.id)))(nguoiBoSos(id)) : nguoiVaTheoDoi(v!) };
  } catch { return null; }
}
/** Người đọc được việc chính SOS — cùng cửa với tệp của nó (`gv_sos`). */
const docSos = (p: Principal, id: number): boolean => { try { giaoViecOwnerAccess('sos', id).requireView(p); return true; } catch { return false; } };
const VIEC_Y_THUC = new Set(['xu_ly', 'da_thuc_hien', 'tra_lai']);
/** Thân panel việc chính đọc theo quyền Ý thức của HV / quyền xem HV, lớp — hẹp hơn `requireDoc` (người chỉ theo dõi, ngoài lớp: thân 403 hoặc bảng rỗng). */
const docThan = (p: Principal, v: ReturnType<typeof docViec>): boolean => {
  if (VIEC_Y_THUC.has(v.loai)) return xemYThucHv(p, v.studentId!);
  if (v.loai !== 'phoi_hop' && v.loai !== 'nhan_tin' && !laKhung(v.loai)) return true;
  if (v.loai !== 'phoi_hop' && v.phuTrach.includes(p.userId)) return true;
  if (v.loai === 'nhan_tin' && p.roleKeys.includes('scheduler')) return true;   // N77: BPXL đọc cả bảng
  return can(p, PERMISSIONS.STUDENT_VIEW, v.studentId != null ? { studentId: v.studentId } : { classId: v.row.class_id });
};
/** Khoá mở panel việc khung (`GET /my-work/mo`). Bổ sung hồ sơ gộp theo người × lớp, không mở riêng một HV → null (tên việc chính chỉ là chữ). */
const khoaKhung = (loai: LoaiKhung, id: number, r: any): string | null => (loai === 'bo_sung_ho_so' ? null : loai === 'ban_giao_mon' ? `ban_giao_mon:${r.lop_id}:${r.mon}`
  : `${loai === 'xep_lich_mt' ? 'moc' : loai === 'chot_lo_trinh' ? 'chotft' : loai}:${id}`);
/** Việc khung không có tuyến dựng sẵn (Thi thật, Bước tiếp…): đủ để web vẽ "Giao việc · Thực hiện" như panel việc đó (`tuyenViecDon`). */
const donKhung = (v: ReturnType<typeof docViec>) => {
  const ten = new Map((db().prepare(`SELECT id, full_name AS ten FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify([...v.phuTrach, v.row.giao_boi ?? 0])) as { id: number; ten: string }[]).map((x) => [x.id, x.ten]));
  return { giaoBoi: v.pt ? ten.get(v.row.giao_boi) ?? null : null, giaoLuc: v.pt ? (v.row.giao_luc ?? null) as string | null : null,
    lam: v.phuTrach.map((u) => ten.get(u)).filter(Boolean).join(', ') || null, han: hanCua(v).han, xong: !v.mo };
};

/** Một công việc, kèm việc con, lịch sử cập nhật, lịch sử dời hạn, các Case làm căn cứ, người theo dõi, nhóm, lặp lại, tệp. */
export function mgmtTaskDetail(p: Principal, taskId: number) {
  const conn = db();
  /* Đợt 28a (N437): câu đọc không chờ nhau, để gửi trước (`docTruoc`, db.ts) — thân hàm gọi đúng các hàm này. */
  /* Đợt 74: việc con, cùng câu có việc chính và các việc cùng việc chính (bước của Tuyến) với dữ liệu quyền Hoàn thành từng việc (`r`). */
  const docTuyenVc = () => conn.prepare(`WITH c AS (SELECT parent_task_id AS pt, cha_loai AS l, cha_id AS i FROM tasks WHERE id = ?1),
        x AS (SELECT id FROM tasks WHERE parent_task_id = ?1 UNION SELECT pt FROM c UNION SELECT s.id FROM c JOIN tasks s ON s.parent_task_id = c.pt UNION SELECT s.id FROM c JOIN tasks s ON s.cha_loai = c.l AND s.cha_id = c.i)
      SELECT t.*, ${HT_TAY_SQL('t', '?2')} AS r FROM x JOIN tasks t ON t.id = x.id ORDER BY t.due_date IS NULL, t.due_date, t.id`).all(taskId, p.userId) as any[];
  const docSubs = () => docTuyenVc().filter((x) => x.parent_task_id === taskId);
  const docHt = (ds: any[]) => ganTuDong(p, ds.map((x) => ({ loai: 'mgmt', id: x.id, r: x.r })));
  const docTd = () => conn.prepare(`SELECT t.user_id, t.nguon, u.full_name FROM viec_theo_doi t LEFT JOIN users u ON u.id = t.user_id
      WHERE t.loai = 'van_hanh' AND t.ref_id = ? AND t.nguon != 'qua_han' ORDER BY t.id`).all(taskId) as any[];   // PR-B: báo quá hạn không hiện ở ô Theo dõi
  /* VH-2 (V3): lịch sử đổi người · nhóm · hạng mục · lặp (`task_history`, cùng câu với lịch sử hạn) + theo dõi (`viec_giao_lan`) — +1 câu. */
  const docHist = () => conn.prepare(`SELECT h.*, us.full_name AS actor_name FROM task_history h LEFT JOIN users us ON us.id = h.actor_user_id
      WHERE h.task_id = ? ORDER BY h.id ASC`).all(taskId) as any[];
  const docLanTd = () => conn.prepare(`SELECT l.truong, l.cu, l.moi, l.luc, l.boi, u.full_name AS nguoi FROM viec_giao_lan l LEFT JOIN users u ON u.id = l.boi
      WHERE l.loai = 'van_hanh' AND l.ref_id = ? ORDER BY l.id`).all(taskId) as any[];
  const docCha = (id: number) => conn.prepare(`SELECT c.id, c.title, g.hang_muc, COALESCE(c.class_id, g.class_id) AS class_id, ${CHA_TUYEN_COT('c')}
          FROM tasks c LEFT JOIN tasks g ON g.id = ${GOC_VH('c.id')} WHERE c.id = ?`).get(id) as any;
  /* Việc con máy sinh ("GVCN nhận thông tin"…) là việc của MỘT lớp: ghi lớp của việc, HV có thể còn học lớp cũ. Việc khác: lớp HV đang học. */
  const docHv = () => conn.prepare(`SELECT s.id, s.full_name AS ten, COALESCE((SELECT c.code FROM tasks t JOIN classes c ON c.id = t.class_id WHERE t.id = x.task_id AND t.source_type = 'tuyen' AND t.parent_task_id IS NOT NULL),
          (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)) AS lop
        FROM task_students x JOIN students s ON s.id = x.student_id WHERE x.task_id = ? ORDER BY s.full_name`).all(taskId) as { id: number; ten: string; lop: string | null }[];
  const docTep = () => conn.prepare(`SELECT a.id, a.kind, a.display_name, a.url, a.mime_type, a.size_bytes, a.uploaded_by, u.full_name AS uploader_name, a.created_at, a.khoi
        FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by WHERE a.owner_type = 'task' AND a.owner_id = ? ORDER BY a.id`).all(taskId) as any[];
  const docCapNhat = () => conn.prepare(`SELECT u.*, us.full_name AS actor_name FROM task_updates u
           LEFT JOIN users us ON us.id = u.actor_user_id
          WHERE u.task_id = ? ORDER BY u.updated_on DESC, u.id DESC`).all(taskId) as any[];
  const docCase = () => conn.prepare(`SELECT sc.id, sc.title, s.full_name AS student_name
           FROM task_case_links l JOIN sos_cases sc ON sc.id = l.case_id
          LEFT JOIN students s ON s.id = sc.student_id
          WHERE l.task_id = ? ORDER BY sc.id`).all(taskId) as any[];
  /*
   * NGƯỜI ĐƯỢC GIAO XEM ĐƯỢC VIỆC CỦA MÌNH, kể cả khi không thấy toàn bộ tab (mục 8.3).
   * Giao việc cho giáo viên rồi không cho họ mở ra xem là giao việc bằng miệng.
   */
  const cua = () => {
    const t = docTask(taskId), q = quyenXem(p, t);
    if (!q.xem) throw forbidden('Việc này ngoài phạm vi của bạn.');
    return { t, q };
  };
  const soNguoi = (v: unknown) => (v != null && /^\d+$/.test(String(v)) ? Number(v) : null);
  /* N494 ①: người của việc chính (việc tay, SOS, việc có khối giao, dòng nhắc). Việc chính tự giao không lộ người (N226 ④). Việc chính khác loại: `chaViecCua` đã đọc sẵn. */
  const docNguoiChinh = (t: any, cha: ReturnType<typeof chaViecCua>): NguoiViecChinh[] => {
    if (cha && 'nguoi' in cha) return cha.nguoi ?? [];
    const c = chinhCuaVh(t.parent_task_id, t.cha_loai, t.cha_id)[0], n = c && nguoiCuaChinh([c]).get(`${c.loai}:${c.id}`);
    return !n || n.rieng ? [] : n.ds;
  };
  const mdCua = (t: any, td: any[], lanTd: any[]) => macDinhVh(t, lanTd).con.filter((x) => !td.some((r) => r.user_id === x.u));   // PR ① (N167): việc chính — người theo dõi mặc định tính khi đọc
  const docTen = (t: any, subs: any[], hist: any[], lanTd: any[], md: NguoiMacDinh[], chinh: NguoiViecChinh[]) => {
    const ids = [...new Set([t.assignee_user_id, t.help_user_id, t.created_by, ...subs.map((x) => x.assignee_user_id), ...md.map((x) => x.u), ...chinh.filter((x) => !x.ten).map((x) => x.id),
      ...hist.filter((h) => h.field === 'assignee_user_id').flatMap((h) => [soNguoi(h.old_value), soNguoi(h.new_value)]),
      ...lanTd.flatMap((l) => [soNguoi(l.cu), soNguoi(l.moi)])].filter((x): x is number => !!x))];
    return new Map<number, string>((conn.prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as any[]).map((r) => [r.id, r.full_name]));
  };
  /* N573: Mô tả + tệp của việc chính ngay trên việc con giao tay — cho người đang giữ việc con (kể cả ngoài phạm vi HV) và người đọc được chính việc chính. Việc con máy sinh đã mang sẵn chữ. */
  const docMoTaChinh = (t: any, giu: boolean, cha: ReturnType<typeof chaViecCua>): MoTaChinh | null => {
    if (!viecTayVh(t)) return null;
    if (t.parent_task_id) return giu || quyenXem(p, docTask(t.parent_task_id)).xem ? moTaChinhCua('van_hanh', t.parent_task_id) : null;
    if (!t.cha_id || (!cha && t.cha_loai !== 'khoa')) return null;
    return giu || cha?.doc() ? moTaChinhCua(t.cha_loai, t.cha_id, cha?.mo) : null;
  };
  /* Mô tả và quyền ở việc chính không chờ nhau: đọc cùng lượt với phần còn lại của khung, có trả ra hay không vẫn do `docMoTaChinh`. */
  const docMoTaSom = () => {
    const t = docTask(taskId);
    if (!viecTayVh(t)) return;
    if (t.parent_task_id) moTaChinhCua('van_hanh', t.parent_task_id);
    else if (t.cha_id) moTaChinhCua(t.cha_loai, t.cha_id, t.cha_loai !== 'xu_ly' || docViec(docLoai('xu_ly'), t.cha_id).mo);
  };
  const docQuyenChinh = () => { const t = docTask(taskId); if (viecTayVh(t) && t.parent_task_id && t.assignee_user_id !== p.userId) quyenXem(p, docTask(t.parent_task_id)); };
  const docConXoa = () => (conn.prepare(`${CAY_VH('?1')} SELECT COUNT(*) AS n FROM cay_`).get(taskId) as { n: number }).n;
  const xoaDuoc = (t: any) => quyenXoaViec(p, t) && chanXoaViec(t) === null;
  const docHuyChuyen = (t: any) => (closed(t.progress) ? [] : lenhHuyDuoc(p, t));
  const viecDoc = [gioHanLo, cua, () => docHt(docTuyenVc()), () => { const c = docTask(taskId).parent_task_id; return c && docCha(c); },
    docSubs, docTd, docHist, docLanTd, docHv, docTep, docCapNhat, docCase, demoToday, docMoTaSom, docQuyenChinh,
    () => { const t = docTask(taskId), lan = docLanTd(); docTen(t, docSubs(), docHist(), lan, mdCua(t, docTd(), lan), docNguoiChinh(t, t.cha_loai && t.cha_id ? chaViecCua(p, t.cha_loai, t.cha_id) : null)); }, () => { const { t, q } = cua(); docMoTaChinh(t, q.phuTrach && t.assignee_user_id === p.userId, t.cha_loai && t.cha_id ? chaViecCua(p, t.cha_loai, t.cha_id) : null); }, () => docSubs().length && docConXoa(), () => xoaDuoc(docTask(taskId)), () => docHuyChuyen(docTask(taskId))];
  docTruocSauCong(cua, () => viecDoc);
  const gioHan = gioHanLo();
  const { t, q } = cua();
  if (q.chiDoc) docTruoc(viecDoc);   // xem nhờ danh sách: cổng dài hơn mức `docTruocSauCong` chạy thử, phần dữ liệu vẫn đi chung lượt
  const coQuyen = q.quanLy, capNhat = coTheCapNhat(p, t);
  const canThemCon = !(t.cha_loai && !t.cha_id) && (coQuyenViec(p, t) || q.phuTrach || q.nguoiTao);   // `cha_id` 0: việc con của đợt trước đã tách — không còn việc chính

  const vc = docTuyenVc(), subs = vc.filter((x) => x.parent_task_id === taskId), td = docTd(), hist = docHist(), lanTd = docLanTd();
  const chaViec = t.cha_loai && t.cha_id ? chaViecCua(p, t.cha_loai, t.cha_id) : null;
  const ht = docHt(vc);   // Đợt 74
  const nguoiChinh = docNguoiChinh(t, chaViec);
  const md = mdCua(t, td, lanTd), names = docTen(t, subs, hist, lanTd, md, nguoiChinh);
  const today = demoToday();
  const openSubs = subs.filter((x) => !closed(x.progress));
  const nhom = t.group_id ? conn.prepare(`SELECT id, ten, khoa FROM task_groups WHERE id = ?`).get(t.group_id) as any : null;
  const goc = gocLapId(t) !== t.id ? conn.prepare('SELECT * FROM tasks WHERE id = ?').get(t.lap_goc_id) as any : t;

  /* N554: lần ghi của Lead khi đang làm thay người phụ trách LÚC ĐÓ → `thay` = tên người đó. Người giao sửa việc mình giao (`viecCuaMinh`) thì không phải làm thay. */
  const capThay = new Set(lanTd.filter((l) => l.truong === 'lam_thay').map((l) => `${l.boi}:${l.moi}`));
  const thay = (boi: number | null, luc: string, viecCuaMinh = boi === t.created_by): { thay?: string } => {
    if (!capThay.size || viecCuaMinh) return {};
    const doi = hist.find((h) => h.field === 'assignee_user_id' && h.created_at >= luc), giu = doi ? doi.old_value : t.assignee_user_id;
    return capThay.has(`${boi}:${giu}`) ? { thay: names.get(Number(giu)) ?? '' } : {};
  };
  const dueHistory = hist.filter((h) => h.field === 'due_date').map((h) => ({
      old: h.old_value ?? null, new: h.new_value ?? null, reason: h.reason ?? null,
      by: names.get(h.actor_user_id) ?? h.actor_name ?? null, at: h.created_at, ...thay(h.actor_user_id, h.created_at),
    }));
  const theoDoi = [...td.map((x) => ({ id: x.user_id as number, ten: x.full_name ?? null, nguon: x.nguon as string, vai: null as string | null })),
    ...md.map((x) => ({ id: x.u, ten: names.get(x.u) ?? null, nguon: 'mac_dinh', vai: x.k as string | null }))];
  const theoDoiDu = [...theoDoi, ...themTuChinh(nguoiChinh, [...theoDoi.map((x) => x.id), t.assignee_user_id], daBoTheoLichSu(lanTd), (u) => names.get(u) ?? null)];
  const tenNg = (v: unknown) => { const n = soNguoi(v); return n ? names.get(n) ?? null : null; };
  /* Tên mục tự thêm trước mỗi lần đổi (một câu, chỉ khi có lần đổi). */
  const nhomIds = [...new Set(hist.filter((h) => h.field === 'group_id').map((h) => soNguoi(h.old_value)).filter((x): x is number => !!x))];
  const tenNhomLs = new Map<number, string>(nhomIds.length ? (conn.prepare(`SELECT id, ten FROM task_groups WHERE id IN (${DS_JSON})`).all(JSON.stringify(nhomIds)) as any[]).map((r) => [r.id, r.ten]) : []);
  /* N427: chỗ của việc = hang_muc + group_id, một lần lưu có thể ghi hai dòng cùng `created_at` → MỘT dòng `noi: [trước, sau]`; đi ngược từ chỗ hiện tại để dòng nào cũng đủ hai phần. */
  type NoiLs = { hangMuc: string | null; nhom: string | null };
  const lsNoi: { luc: string; truong: string; cu: null; moi: null; nguoi: string | null; noi: [NoiLs, NoiLs] }[] = [];
  let sau: NoiLs = { hangMuc: t.hang_muc ?? null, nhom: nhom?.ten ?? null };
  const dongNoi = hist.filter((h) => h.field === 'group_id' || h.field === 'hang_muc').reverse();
  for (let i = 0; i < dongNoi.length; i++) {
    const h = dongNoi[i], truoc = { ...sau };
    for (;; i++) {
      const x = dongNoi[i];
      if (x.field === 'hang_muc') truoc.hangMuc = x.old_value ?? null; else truoc.nhom = tenNhomLs.get(soNguoi(x.old_value) ?? 0) ?? null;
      const ke = dongNoi[i + 1];
      if (!ke || ke.created_at !== x.created_at || ke.field === x.field) break;
    }
    lsNoi.unshift({ luc: h.created_at, truong: 'noi', cu: null, moi: null, nguoi: names.get(h.actor_user_id) ?? h.actor_name ?? null, noi: [truoc, sau] });
    sau = truoc;
  }
  const lichSu: { luc: string; truong: string; cu: string | null; moi: string | null; nguoi: string | null; thay?: string; noi?: [NoiLs, NoiLs] }[] = [
    { luc: t.created_at, truong: t.lap_goc_id ? 'tao_ban_lap' : 'giao', cu: null, moi: t.lap_goc_id ? t.lap_ky ?? null : names.get(t.assignee_user_id) ?? null,
      nguoi: t.lap_goc_id ? null : names.get(t.created_by) ?? null },
    ...hist.filter((h) => ['assignee_user_id', 'lap', 'lap_dung', 'title', 'note'].includes(h.field)).map((h) => ({
      luc: h.created_at, truong: h.field, nguoi: names.get(h.actor_user_id) ?? h.actor_name ?? null, ...thay(h.actor_user_id, h.created_at),
      cu: h.field === 'assignee_user_id' ? tenNg(h.old_value) : h.old_value ?? null,
      moi: h.field === 'assignee_user_id' ? tenNg(h.new_value) : h.new_value ?? null,
    })),
    ...lsNoi,
    ...lanTd.filter((l) => l.truong === 'theo_doi').map((l) => ({ luc: l.luc, truong: 'theo_doi', cu: tenNg(l.cu), moi: tenNg(l.moi), nguoi: l.nguoi ?? null, ...thay(l.boi, l.luc) })),
    ...lanTd.filter((l) => l.truong === 'khan' || l.truong === 'ket_qua').map((l) => ({ luc: l.luc, truong: l.truong as string, cu: l.cu ?? null, moi: l.moi ?? null, nguoi: l.nguoi ?? null, ...(l.truong === 'ket_qua' ? thay(l.boi, l.luc, false) : {}) })),   // KHAN (N84) · CV-M2b: Kết quả
  ];

  return {
    id: t.id, code: t.code, title: chuHeThong(t.title as string), note: t.note ?? null,
    /** CV-M2b (PTA 02/12): khối Kết quả / ghi chú — `PUT /giao-viec/van_hanh/:id/chu {khoi: 'ket_qua'}`. */
    ketQua: t.kq_noi_dung != null ? { noiDung: t.kq_noi_dung as string, suaBoi: (t.kq_ten ?? null) as string | null, suaLuc: (t.kq_sua_luc ?? null) as string | null } : null,
    coTheSuaKetQua: capNhat,
    /** KHAN (N84): cờ Khẩn cấp. */
    khan: !!t.khan && !closed(t.progress),
    /** VH-1 (PTA mục 9): gửi lại làm `phienBan` khi sửa / cập nhật — người khác đã sửa trước → 409. */
    updatedAt: t.updated_at ?? null,
    group: (nhom?.khoa ?? null) as TaskGroup | null,
    groupId: t.group_id ?? null, groupName: nhom?.ten ?? null,
    /** VH-1b (N62): hạng mục, lớp + học viên liên quan (`note` = Mô tả của việc tay). */
    /* Việc con theo hạng mục / lớp của việc cha → việc GỐC (CHA-CON, nhiều tầng) — cùng luật `/my-work` (COALESCE). Cùng câu: việc cha (link "Việc chính" ở panel). */
    ...(() => {
      const cha = t.parent_task_id ? docCha(t.parent_task_id) : null;
      const lopId = t.class_id ?? cha?.class_id ?? null;
      const hm = (cha ? cha.hang_muc : t.hang_muc) ?? null;
      return { hangMuc: hm ? chuanHangMuc(hm) : null, classId: lopId,
        classCode: lopId ? (conn.prepare('SELECT code FROM classes WHERE id = ?').get(lopId) as any)?.code ?? null : null,
        /** CHA-CON: việc cha trực tiếp — panel con một bấm về cha. */
        /* N212: + tuyến của việc chính (cùng câu) — panel việc con vẽ khối Tuyến của việc chính, nút "Quay lại việc chính". */
        cha: cha ? { id: cha.id as number, title: chuHeThong(cha.title as string), tuyen: ganHtCha(docTuyenCha(cha.id, cha.title, cha), ht) } : null };
    })(),
    /** N222 ② (B2): việc con tay gắn việc chính KHÁC loại (`cha_loai`) — "‹ Quay lại việc chính" + khối Tuyến của việc chính (cùng khoá tuyến panel việc chính đọc). */
    /** N573: việc con giao tay — chữ người gõ + tệp của việc chính (web: dòng gập sẵn trước Mô tả việc con). */
    moTaChinh: docMoTaChinh(t, q.phuTrach && t.assignee_user_id === p.userId, chaViec),
    chaViec: chaViec && { ...chaViec, con: chaViec.con.map(ht), nguoi: undefined, doc: undefined, mo: undefined },   // người của việc chính đã ở `theoDoi`
    /** PR-C: + lớp đang học — đầu panel việc một HV ghi "HV · lớp" như việc máy. */
    hocVien: docHv(),
    taskType: t.task_type,
    branchId: t.branch_id,
    parentTaskId: t.parent_task_id ?? null,
    /** S3 D1: việc chính của tuyến máy tạo — web hiện khối Tuyến (`GET /tuyen/:loai/:khoa`); L32 / L34 không có tuyến dựng sẵn (việc con giao tay). */
    /* N204 H1: Chuyển lớp = tuyến KHUNG một lần chuyển (`chuyen_lop_lo`), không tuyến một em. */
    tuyen: t.tuyen_loai && coTuyenDung(t.tuyen_loai) ? tuyenCua(t.tuyen_loai, t.tuyen_khoa) : null,
    assigneeUserId: t.assignee_user_id, assigneeName: names.get(t.assignee_user_id) ?? t.assignee_name ?? null,
    assigneeNgoai: !t.assignee_user_id && !!t.assignee_name,
    ...watcherCu(theoDoi, t.created_by),
    theoDoi: theoDoiDu,
    createdBy: t.created_by ?? null, createdByName: names.get(t.created_by) ?? null, createdAt: t.created_at ?? null,   // N137: ngày bước "Giao việc" của Tuyến
    due: t.due_date ?? null, gio: gioHan('van_hanh', t.id, t.due_date), progress: t.progress,
    /** N269 ② (chủ SP 18/12): việc tay đã xong — "Hoàn thành · ngày · người" + ngày bước Thực hiện như việc máy (lần đổi tiến độ sang Xong cuối, cùng câu lịch sử). */
    xong: t.progress === 'done' ? (() => { const h = hist.filter((x) => x.field === 'progress' && x.new_value === 'done').pop();
      return { ngay: (t.completed_at ?? h?.created_at ?? null) as string | null, nguoi: (h ? names.get(h.actor_user_id) ?? h.actor_name ?? null : null) as string | null }; })() : null,
    progressLabel: TASK_PROGRESS_LABEL[t.progress as TaskProgress] ?? t.progress,
    stopReason: t.stop_reason ?? null, reviewOn: t.review_on ?? null,
    helpUserId: t.help_user_id ?? null,
    helpName: (t.help_user_id ? names.get(t.help_user_id) : null) ?? t.help_name ?? null,
    overdue: !closed(t.progress) && quaHanVh(t, today, gioHan),
    /* PR-UXF-a Q16 (G-10): chi tiết trả CÙNG `hanGoc` với danh sách (web đang đọc `data.hanGoc` mà trước đây không có). */
    ...hanGocCua(dueHistory),
    dueHistory,
    /** VH-2 (V3): giao / bản lặp · đổi người · nhóm · hạng mục · lặp · dừng lặp · theo dõi (tên đã đọc sẵn). */
    lichSu,
    /** VH-1: lặp lại của việc gốc (bản theo kỳ đọc việc gốc) — `ky` = kỳ của bản này. */
    lap: goc?.lap_kieu ? { ...lapCua(goc)!, dung: !!goc.lap_dung_luc, gocId: goc.id, ky: t.lap_ky ?? null } : null,
    tep: docTep()
      .map((a) => ({ id: a.id, kind: a.kind, displayName: a.display_name, href: a.kind === 'link' ? a.url : `/api/attachments/${a.id}/download`,
        mimeType: a.mime_type ?? null, sizeBytes: a.size_bytes ?? null, uploadedBy: a.uploaded_by, uploadedByName: a.uploader_name ?? null, createdAt: a.created_at, khoi: a.khoi ?? null })),
    openSubTitles: openSubs.map((x) => chuHeThong(x.title as string)),
    subtasks: subs.map((x) => ({
      id: x.id, ht: ht(x).ht as HtBuoc | undefined, title: chuHeThong(x.title as string), due: x.due_date ?? null, gio: gioHan('van_hanh', x.id, x.due_date), progress: x.progress,
      progressLabel: TASK_PROGRESS_LABEL[x.progress as TaskProgress] ?? x.progress,
      assigneeUserId: x.assignee_user_id, assigneeName: names.get(x.assignee_user_id) ?? null,
      stopReason: x.stop_reason ?? null,
      overdue: !closed(x.progress) && quaHanVh(x, today, gioHan),
    })),
    updates: docCapNhat().map((u) => ({
        id: u.id, on: u.updated_on, progress: u.progress,
        progressLabel: TASK_PROGRESS_LABEL[u.progress as TaskProgress] ?? u.progress,
        note: u.note ?? null, by: u.actor_name ?? null, ...thay(u.actor_user_id, u.created_at, false),
      })),
    /* Case làm CĂN CỨ — chỉ để tra, không điều khiển gì (mục 8.7). */
    cases: docCase(),
    viewer: {
      canEdit: coQuyen,
      /** N637: ⋯ "Sửa nội dung" (Hạng mục, lớp, HV, lặp): quản lý · người giao việc tay (`nguoiGiao` của `editMgmtTask`). */
      canSuaHet: coQuyenViec(p, t) || (viecTayVh(t) && q.nguoiTao),
      /** N167: sửa tên + mô tả tại chỗ — Head / QT / CX / GĐCN · người phụ trách, người khởi đầu việc chính (N637) · người giao · người phụ trách (cùng điều kiện `editMgmtTask`). */
      canSuaTen: q.suaCha || q.phuTrach || q.nguoiTao || q.nguoiChuyen(),
      /** N637: bấm vào tên là sửa — như `canSuaTen`, trừ tên máy giữ (`tenMayGiu`). */
      canDoiTen: !tenMayGiu(t) && (q.suaCha || q.phuTrach || q.nguoiTao || q.nguoiChuyen()),
      /** N119 ①: đổi Phụ trách — Head / QT / CX · người giữ việc cha · người được giao (chuyển việc) · N167: người giao. Cùng điều kiện `editMgmtTask`. */
      canDoiNguoi: q.suaCha || q.phuTrach || q.nguoiTao || q.nguoiChuyen(),   // chủ SP 09/12 chiều: việc đã xong vẫn đổi người · N273 c15: việc đã dừng từ trước cũng vậy
      canUpdate: coQuyen || q.phuTrach,
      /** PR-64 (chủ SP 17/12): nút Hoàn thành — CÙNG cổng `updateMgmtTask` (người phụ trách, người giao, người giữ việc chính, quản lý). */
      canXong: coQuyen || q.phuTrach || capNhat,
      /** PR-03 (K3-11): "Dừng việc…" ở ⋯ — CÙNG điều kiện `updateMgmtTask` (`coTheCapNhat`: + người giao việc gốc, N203 #4); `canUpdate` hẹp hơn nên người giao mất nút. */
      /** N273 c15: việc tay không còn Dừng hẳn (cần thêm thời gian → sửa hạn, không cần nữa → Xoá); việc tuyến giữ. */
      canDung: !closed(t.progress) && !viecTayVh(t) && (coQuyen || q.phuTrach || capNhat),
      /** N560 ⑩: số HV ở lựa chọn "Huỷ luôn việc chuyển" của hộp Dừng việc. */
      ...(t.tuyen_loai === 'chuyen_lop' && !closed(t.progress) && (coQuyen || q.phuTrach || capNhat) ? { huyChuyen: docHuyChuyen(t).length } : {}),
      /** N272 a4 (K5): việc Dừng hẳn mở lại được (⋯ "Mở lại") — CÙNG cổng `updateMgmtTask` (`coTheCapNhat`), máy chủ đã nhận dừng → đang làm. */
      canMoLai: t.progress === 'stopped' && capNhat,
      /** PR-64: việc tay — đã dừng từ trước N273 c15 thì panel một dòng "Đã dừng (cũ) · Mở lại" (không mục ⋯). */
      viecTay: viecTayVh(t),
      /** VH-1 (N59): người phụ trách + người giao sửa hạn (lý do tuỳ chọn) và người theo dõi; Head / QT / CX sửa mọi thứ. */
      canSuaHan: (q.suaCha || q.phuTrach || q.nguoiTao) && !chiDeNghiHanVh(p, t),   // N226: người chuyển không đổi hạn · N273 c15: việc đã dừng từ trước vẫn sửa hạn
      /** N119: người được giao (không phải người giao / quản lý) bấm Hạn = "Đề nghị hạn mới"; thẻ đang chờ (mọi người xem thấy). */
      deNghiHan: chiDeNghiHanVh(p, t), hanDeNghi: docDeNghiHan(t.de_nghi, p.userId),
      /** N226 (L-VT2): Duyệt / Từ chối đề nghị hạn tại khối Hạn (`/yeu-cau/:id/duyet|tu-choi`) — người giao còn vai · Head / GĐCN / QT chi nhánh. Cùng điều kiện `duyetDeNghiHanVh`. */
      canDuyetHan: !!t.de_nghi && ((t.created_by === p.userId && laHieuLuc(p.userId, t.branch_id ?? null)) || can(p, PERMISSIONS.REQUEST_APPROVE, { branchId: t.branch_id ?? null })),
      canSuaTheoDoi: q.suaCha || q.phuTrach || q.nguoiTao || q.nguoiChuyen(),
      canTep: coQuyen || q.phuTrach || q.nguoiTao,
      canDungLap: !!goc?.lap_kieu && (coQuyenViec(p, goc) || laNguoiGiaoVh(p, goc)),
      /** KHAN (N84): bật / tắt Khẩn cấp — người giao · Head / Quản trị / CX / GĐCN của chi nhánh (cùng hàm `datKhanVh`). */
      canKhan: !closed(t.progress) && (coQuyenViec(p, t) || quanKhanCn(p, t.branch_id ?? null, [t.assignee_user_id]) || q.nguoiTao || q.suaCha || (!viecTayVh(t) && (coQuyen || (q.phuTrach && t.assignee_user_id === p.userId) || q.nguoiChuyen()))),   // = `coTheKhanVh`, dùng lại `q` (0 câu)
      /** CHA-CON (chủ SP 30/11): "+ Việc con" — Head / Quản trị / CX của chi nhánh, người phụ trách, người giao; cùng điều kiện `createMgmtTask`. N283: mọi trạng thái, cả ở việc con
       *  (việc mới gắn vào việc chính — tuyến vẫn hai tầng, N137 · N212). */
      canThemCon,
      /** N639: ⋯ › Nhân bản — ai xem được nội dung việc giao tay; việc con thì phải thêm được việc con ở việc chính. */
      canNhanBan: nhanBanDuoc(t) && (!(t.parent_task_id || t.cha_loai) || canThemCon),
      /** R2 C8: Xoá (Thùng rác) — chưa có cập nhật; cùng hàm với `xoaViec`. */
      canXoa: xoaDuoc(t),
      /* N295 ㉒: số việc con bị xoá theo (cả cây, như `xoaViec`). */
      conXoa: subs.length ? docConXoa() : 0,
    },
  };
}

/**
 * KHAN (N84): người giao · Head / Quản trị / CX của việc (`coQuyenViec`) · GĐCN của chi nhánh. N167: + người phụ trách (còn hiệu lực) · người giữ việc cha.
 * N273 c15: việc tay — chỉ người giao / quản lý (người nhận, người chuyển không tự bật); việc tuyến giữ như cũ.
 * PR-64 (đề xuất PTA): + người giữ việc chính bật / tắt Khẩn ở việc con (người nhận việc con vẫn không).
 */
function coTheKhanVh(p: Principal, t: any): boolean {
  return coQuyenViec(p, t) || quanKhanCn(p, t.branch_id ?? null, [t.assignee_user_id]) || laNguoiGiaoVh(p, t) || suaViecCha(p, t)   // PR-64: người giữ việc chính = người giao của việc con
    || (!viecTayVh(t) && (laNguoiChuyenVh(p, t) || (t.assignee_user_id === p.userId && laHieuLuc(p.userId, t.branch_id ?? null))));
}
/** N226 (01-thiet-ke mục 8): người giao = NGƯỜI TẠO việc, cố định — còn hoạt động + còn vai ở chi nhánh việc (PTA mục 7). Đổi hạn, duyệt đề nghị hạn, đổi Hạng mục · Loại việc. */
export const laNguoiGiaoVh = (p: Principal, t: any): boolean => t.created_by === p.userId && laHieuLuc(p.userId, t.branch_id ?? null);
/** Rà #2947 S3: việc tay (không phải việc máy sinh theo tuyến / khung — `source_type` 'tuyen', `tuyen_loai`). Quyền người giao đủ (lặp, Liên quan, người nhận) chỉ ở việc tay. */
const viecTayVh = (t: any): boolean => t.source_type !== 'tuyen' && !t.tuyen_loai;
/**
 * Người CHUYỂN việc gần nhất (N167 / N119 ①: người đổi người phụ trách gần nhất — dòng máy gỡ người hết hiệu lực `new_value` NULL không tính), còn hiệu lực. Giữ quyền N167
 * (Khẩn, theo dõi, tên / mô tả / người, Hoàn tác lần chuyển) nhưng KHÔNG là người giao (N226): không đổi hạn, không duyệt hạn, không đổi chip. Một câu (chỉ mục task_history(task_id)).
 */
const laNguoiChuyenVh = (p: Principal, t: any): boolean => {
  const doi = db().prepare(`SELECT actor_user_id AS u FROM task_history WHERE task_id = ? AND field = 'assignee_user_id' AND new_value IS NOT NULL ORDER BY id DESC LIMIT 1`).get(t.id) as { u: number | null } | undefined;
  return !!doi && doi.u === p.userId && laHieuLuc(p.userId, t.branch_id ?? null);
};
/** KHAN (N84): bật / tắt Khẩn cấp việc giao tay (`POST /giao-viec/van_hanh/:id/khan`) — việc đang mở; ghi chung `ghiKhan` (lịch sử, tin, 409). */
export function datKhanVh(p: Principal, taskId: number, khan: boolean, khanCu: boolean) {
  const t = docTask(taskId);
  if (!coTheKhanVh(p, t)) throw forbidden(viecTayVh(t) ? 'Chỉ người giao, người giữ việc chính, Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.' : 'Chỉ người giao, người phụ trách, người giữ việc chính, Head, Quản trị, CX hoặc GĐCN của chi nhánh bật / tắt được Khẩn cấp.');
  if (closed(t.progress)) throw badRequest('Việc đã kết thúc — mở lại việc trước khi đổi Khẩn cấp.');
  ghiKhan('van_hanh', taskId, khan, khanCu, p.userId, { tieuDe: t.title, studentId: null, nguoiNhan: t.assignee_user_id ? [t.assignee_user_id] : [], bang: 'tasks' });
  return mgmtTaskDetail(p, taskId);
}

/**
 * Mã việc kế tiếp (PTA mục 3): số lớn nhất của mã `CV…` (MỘT câu theo chỉ mục UNIQUE `code`, thứ tự chữ) + 1, rồi dò tới mã chưa có — `COUNT(*) + 1` cũ trùng mã
 * ngay khi từng có dòng bị xoá. Thứ tự chữ sai khi vượt 9 999 (`CV10000` < `CV9999`) → vòng dò bù (mỗi bước một câu theo chỉ mục).
 */
export function nextCode(conn: any, sau?: string): string {
  /* Rà #2947 C6: `sau` = mã vừa cấp trong CÙNG giao dịch (tạo gộp) — bắt đầu dò từ mã kế, bỏ câu tìm mã lớn nhất. */
  /* PR-03 (PTA rà #2982): số lớn nhất tính cả mã trong Đã xoá (`soCvLonNhat`, theo SỐ — hết lỗi thứ tự chữ từ CV-10000); vòng dò giữ phòng mã lạ. */
  let n = (sau ? Number(sau.slice(3)) || 0 : soCvLonNhat(conn, true)) + 1;
  while (conn.prepare('SELECT 1 FROM tasks WHERE code = ? /* mot */').get(padCode('CV', n, 4))) n += 1;
  return padCode('CV', n, 4);
}

/** ID gửi lên phải là một tài khoản nhân_vien (giáo viên/quản lý) đang hoạt động, nếu có gửi — người cần hỗ trợ (Tạm ngưng). */
function kiemNguoi(label: string, userId: number | null | undefined) {
  if (userId && !laNguoiHopLe(userId, 'nhan_vien')) throw loi(400, '{label} không hợp lệ.', { label });
}
/**
 * N287 (chủ SP 20/12, thay VH-1 / GIAO-VIEC-CN): người phụ trách / người theo dõi việc Vận hành = MỌI tài khoản còn làm việc, không xét chi nhánh, vai.
 */
function kiemNguoiVh(label: string, userId: number | null | undefined, branchId: number | null, hieuLuc?: boolean) {
  if (!userId) return;
  if (!Number.isInteger(userId) || userId <= 0 || !(hieuLuc ?? laHieuLuc(userId, branchId))) {   // `hieuLuc`: đã đọc theo lô (tạo gộp)
    throw loi(400, '{label} phải là tài khoản đang hoạt động — chọn lại người.', { label });
  }
}
/**
 * L04 (PTA chốt 09/12): GĐCN của chi nhánh người phụ trách — chi nhánh của việc; việc Toàn hệ thống: các chi nhánh người phụ trách có vai (một câu, chỉ khi đó).
 * ponytail: ghi dòng lúc tạo (không tính khi đọc như việc chính) — đổi GĐCN sau thì việc cũ giữ người cũ; tính khi đọc nếu chủ SP cần.
 */
function gdcnTheoDoi(pt: number | null | undefined, cn: number | null): number[] {
  const cns = cn != null ? [cn] : pt ? (db().prepare(`SELECT DISTINCT branch_id AS b FROM user_roles WHERE user_id = ? AND branch_id IS NOT NULL AND status = 'active'`)
    .all(pt) as { b: number }[]).map((r) => r.b) : [];
  return cns.flatMap((c) => nguoiO('branch_director', c));
}
const TRAN_THEO_DOI = 20;
/** Người theo dõi gửi lên: người MỚI phải hợp lệ (400); người đã theo dõi (`cu`) mà nay hết hiệu lực thì lọc bỏ, không từ chối cả danh sách. */
function docTheoDoi(v: unknown, branchId: number | null, cu: readonly number[] = []): number[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) throw badRequest('Danh sách người theo dõi không hợp lệ.');
  const ds = [...new Set(v.map(Number))];
  if (ds.length > TRAN_THEO_DOI) throw loi(400, 'Tối đa {n} người theo dõi.', { n: TRAN_THEO_DOI });
  return ds.filter((u) => {
    if (cu.includes(u)) return laHieuLuc(u, branchId);
    kiemNguoiVh('Người theo dõi', u, branchId);
    return true;
  });
}

/**
 * PR-DUYET (PR-NEN Q12, YC-10): người phụ trách NGOÀI hệ thống — tên gõ tay (ví dụ "Tổ chuyên môn"), CHỈ khi không chọn tài khoản.
 * Không nhận thông báo, không sinh dòng việc cho ai. Người theo dõi vẫn chỉ là tài khoản (NEN Q13).
 */
function tenNgoai(userId: number | null | undefined, ten: unknown): string | null {
  if (userId) return null;
  const s = typeof ten === 'string' ? ten.trim() : '';
  if (!s) return null;
  if (s.length < 2) throw badRequest('Tên người phụ trách ngoài hệ thống cần ít nhất 2 ký tự.');
  if (s.length > 80) throw badRequest('Tên người phụ trách ngoài hệ thống tối đa 80 ký tự.');
  return s;
}

/** VH-1 (PTA mục 9): `phienBan` = `updatedAt` client đang thấy; có gửi mà lệch → 409. */
/** Phiên bản mới của việc: luôn LỚN HƠN bản cũ — hai lần ghi trong cùng một ms (vd Hoàn tác ngay sau khi người khác sửa) vẫn ra hai phiên bản khác nhau. */
const lucMoi = (cu: string | null | undefined): string => {
  const ms = Date.parse(cu ?? '');
  return Number.isFinite(ms) && Date.now() <= ms ? new Date(ms + 1).toISOString() : nowIso();
};
function kiemPhienBan(t: any, phienBan: unknown) {
  if (phienBan !== undefined && (phienBan === '' ? null : phienBan ?? null) !== (t.updated_at ?? null)) throw conflict('Công việc vừa được người khác sửa — mở lại để xem.');
}

/** Tin "Cập nhật" của việc Vận hành (người phụ trách + người theo dõi còn hiệu lực, trừ người làm). */
/* PR ① (N167): việc chính — người theo dõi mặc định (trừ người đã bỏ) nhận tin như dòng lưu trước đây; +2 câu chỉ ở việc chính. */
/* N273 c15: `them` — người nhận thêm (người giao khi người nhận tự chuyển việc), nơi gọi đã kiểm còn hiệu lực. */
/* N273 c3: `rieng` — người nhận theo luật của sự kiện (người giao ở trên, người vừa mất việc, người giữ việc chính khi việc con xong): nhận dù sự kiện không báo người theo dõi. */
const bao = (t: any, boi: number, suKien: SuKien, chiTiet: string | null, khoa: number | string, nhan?: string, rieng: readonly (number | null)[] = [], boQua: readonly (number | null)[] = []) =>
  baoTheoDoi('van_hanh', t.id, boi, { suKien, tay: suKien === 'giao', tieuDe: t.title, chiTiet, khoa, nhan, rieng, boQua, them: themMacDinhVh(t) });
const themMacDinhVh = (t: any): number[] => (t.tuyen_loai ? macDinhVh(t, db().prepare(`SELECT truong, cu, moi FROM viec_giao_lan
    WHERE loai = 'van_hanh' AND ref_id = ? AND truong = 'theo_doi' ORDER BY id`).all(t.id) as any[]).con.map((x) => x.u) : []);
/** Đợt 96 (N637): tin "ai đổi gì" của việc Vận hành; `rieng` = người vừa mất việc, người giao. */
const baoDoiVh = (t: any, p: Principal, khoa: number | string, muc: readonly MucDoi[], rieng: readonly (number | null)[] = [], boQua: readonly (number | null)[] = []) =>
  baoDoi('van_hanh', t.id, p, khoa, muc, { tieuDe: t.title, rieng, boQua, them: themMacDinhVh(t) });
/** Việc chính = việc của tuyến hoặc có việc con. */
const laViecChinh = (t: any): boolean => !!t.tuyen_loai || !!db().prepare('SELECT 1 FROM tasks WHERE parent_task_id = ? LIMIT 1').get(t.id);
/** Chủ SP 09/12 trưa: sửa việc tay ĐÃ XONG / bỏ hoàn thành → chuông "A đã sửa … · việc", gộp 30 phút như `baoSuaXong` (giaoViec). */
/* N273 (agent bấm thử): chuông gộp GIỮ đủ việc đã làm trong khung ("A đã đổi phụ trách: B, mở lại") như `baoSuaXong` — trước: chữ mới đè, người mới mất tin được giao. */
export const baoSuaVh = (t: any, p: Principal, muc: string, /** Người nhận thêm. */ rieng: readonly number[] = []) => {
  const khoa = `${p.userId}:${Math.floor(Date.now() / 1_800_000)}`, dau = `${p.fullName ?? 'Ai đó'} đã `;
  const cu = (db().prepare(`SELECT title FROM notifications WHERE dedup_key = ? ORDER BY id DESC LIMIT 1`).get(`gv:van_hanh:${t.id}:sua:${khoa}`) as { title: string } | undefined)?.title;
  const ds = mucDaSua(cu, dau, 'van_hanh', t.title);
  for (const m of muc.split(', ')) if (!ds.includes(m)) ds.push(m);
  return bao(t, p.userId, 'sua', null, khoa, `${dau}${ds.join(', ')}`, rieng);
};
export const vhDaXong = (taskId: number): any | null => { const t = docTask(taskId); return closed(t.progress) ? t : null; };
const ngayHan = (d: string | null) => (d ? ngayNgan(d) : 'không hạn');

/** A2-10 (AUDIT-2111): Mô tả việc Vận hành cùng trần với Mô tả việc của khối N58 (`TRAN_MO_TA` giaoViec). */
const TRAN_MO_TA_VH = TRAN_CHU_DAI;   // N138
/** VH-1b (N62): hạng mục chính thống (`HANG_MUC_CV`) | null (tab Vận hành) | undefined (không gửi — giữ nguyên). */
function docHangMuc(v: unknown): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  if (!laHangMucCv(v)) throw badRequest('Hạng mục không hợp lệ — chọn một mục của Công việc hoặc để trống.');
  return chuanHangMuc(v);
}
const TRAN_HV_LIEN_QUAN = 50;
/** Học viên hợp lệ cho việc: ở chi nhánh của việc (lớp đang học, không có → hồ sơ; việc Toàn hệ thống: mọi chi nhánh) và nếu có lớp thì đang học lớp đó. MỘT câu. */
function hvHopLe(ds: readonly number[], lop: number | null, branchId: number | null): Set<number> {
  if (!ds.length) return new Set();
  const co = db().prepare(`SELECT s.id, COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status = 'active'
      ORDER BY e.id DESC LIMIT 1), s.branch_id) AS b,
      ${lop !== null ? `EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.class_id = ? AND e.status = 'active')` : '1'} AS trong_lop
    FROM students s WHERE s.id IN (${DS_JSON})`).all(...(lop !== null ? [lop] : []), JSON.stringify(ds)) as any[];
  return new Set(co.filter((r) => (branchId === null || r.b === branchId) && r.trong_lop).map((r) => r.id as number));
}
/**
 * VH-1b (N62): lớp + học viên liên quan (tuỳ chọn) — lớp cùng chi nhánh của việc; học viên hợp lệ (`hvHopLe`); ≤ 50. PTA rà #1936 (2): lớp / học viên phải
 * nằm trong phạm vi XEM của người gọi ở MỌI trường hợp (kể cả việc Toàn hệ thống) — không lộ tên lớp / em chi nhánh khác. Không gửi cả hai → undefined.
 */
function docLienQuan(p: Principal, classId: unknown, studentIds: unknown, branchId: number | null,
  /** PTA rà lần 2 #1936 (3): lớp / HV ĐANG CÓ của việc (chi nhánh + lớp không đổi) — gửi lại không kiểm lại (em đã chuyển lớp vẫn giữ tới khi người dùng bỏ). */
  daCo?: { classId: number | null; studentIds: readonly number[] }): { classId: number | null; studentIds: number[] } | undefined {
  if (classId === undefined && studentIds === undefined) return undefined;
  const lop = classId == null || classId === '' ? null : Number(classId);
  if (lop !== null && !(daCo && lop === daCo.classId)) {
    if (!Number.isInteger(lop) || lop <= 0) throw badRequest('Lớp không hợp lệ.');
    const c = db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(lop) as any;
    if (!c || !can(p, PERMISSIONS.STUDENT_VIEW, { classId: lop })) throw badRequest('Không tìm thấy lớp.');
    if (branchId !== null && c.branch_id !== branchId) throw badRequest('Lớp thuộc chi nhánh khác — chọn lớp của chi nhánh việc.');
  }
  if (studentIds !== undefined && studentIds !== null && !Array.isArray(studentIds)) throw badRequest('Danh sách học viên không hợp lệ.');
  const ds = [...new Set(((studentIds as unknown[] | null | undefined) ?? []).map(Number))];
  if (ds.length > TRAN_HV_LIEN_QUAN) throw loi(400, 'Tối đa {n} học viên liên quan.', { n: TRAN_HV_LIEN_QUAN });
  if (ds.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest('Danh sách học viên không hợp lệ.');
  const moi = daCo && lop === daCo.classId ? ds.filter((x) => !daCo.studentIds.includes(x)) : ds;
  const hopLe = hvHopLe(moi, lop, branchId);
  if (moi.some((x) => !hopLe.has(x) || !can(boLopCu(p), PERMISSIONS.STUDENT_VIEW, { studentId: x }))) throw badRequest('Có học viên không thuộc chi nhánh / lớp của việc — chọn lại.');
  return { classId: lop, studentIds: ds };
}
/** Đợt 28d: câu đọc của `docLienQuan` · id người trong thân gửi lên (câu kiểm còn làm việc), khai cho `docTruocGhi`. Dữ liệu sai thì không đọc trước, hàm thật tự báo. */
const docTruocLienQuan = (p: Principal, classId: unknown, studentIds: unknown, branchId: number | null, daCo?: Parameters<typeof docLienQuan>[4]): (() => unknown)[] => {
  const lop = Number(classId) || null, ds = Array.isArray(studentIds) ? [...new Set(studentIds.map(Number))].filter((x) => Number.isInteger(x) && !(daCo && lop === daCo.classId && daCo.studentIds.includes(x))) : [];
  return [() => docLienQuan(p, classId, undefined, branchId, daCo), ...(ds.length <= TRAN_HV_LIEN_QUAN ? [() => hvHopLe(ds, lop, branchId)] : [])];
};
const idNguoi = (...v: unknown[]): number[] => [...new Set(v.flat())].filter((u): u is number => Number.isInteger(u) && (u as number) > 0).slice(0, TRAN_THEO_DOI + 2);
/** Thay tập học viên liên quan của việc (`task_students`, case_id NULL — không sinh Case / PA nào). */
function ghiHocVien(taskId: number, ds: readonly number[]) {
  db().prepare(`DELETE FROM task_students WHERE task_id = ? AND case_id IS NULL AND student_id NOT IN (${DS_JSON})`).run(taskId, JSON.stringify(ds));
  for (const sid of ds) db().prepare('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)').run(taskId, sid, nowIso());
}

/** N226 tạo gộp (01-thiet-ke 6.2, 6.7): trần việc con nhanh · tệp chép từ việc nguồn (Nhân bản) mỗi lần gửi. */
const TRAN_VIEC_CON_GOP = 20, TRAN_TEP_TU = 20;
type ViecConGop = { title: string; assigneeUserId?: number | null; due?: string | null; /** N326: giờ của hạn `HH:MM`. */ gio?: unknown; note?: string | null; theoDoiIds?: number[]; lap?: unknown; khan?: unknown;
  classId?: unknown; studentIds?: unknown; /** N639: id tệp của việc nguồn để chép (Nhân bản). */ tepTu?: unknown };
/**
 * N226 (L-VT1): chi nhánh của việc tay gốc = chi nhánh CHUNG của người giao `a` và người nhận `b` (cả hai còn hoạt động + còn vai ở đó; vai toàn hệ thống = mọi chi nhánh),
 * chi nhánh đầu theo thứ tự chi nhánh (`id`). Chưa có người nhận → chi nhánh đầu của người giao. MỘT câu.
 */
export function cnChung(a: number, b: number | null): number | null {
  const r = db().prepare(`SELECT br.id FROM branches br WHERE br.status = 'active' AND ${HOAT_DONG_O('?1', 'br.id')} AND ${HOAT_DONG_O('?2', 'br.id')} ORDER BY br.id LIMIT 1`)
    .get(a, b ?? a) as { id: number } | undefined;
  return r?.id ?? null;
}

export const createMgmtTask = (p: Principal, input: Parameters<typeof taoViecVh>[1]): ReturnType<typeof mgmtTaskDetail> => ghiGop(() => mgmtTaskDetail(p, taoViecVh(p, input)));   // Đợt 28d (N456): giao dịch gộp (db.ts)

/**
 * Tạo một việc tay (+ việc con gộp `viecCon`) — trả id. `noi`: lượt lồng của việc con gộp (đã trong giao dịch; `daBao` = người đã nhận chuông giao của lần gửi này;
 * rà #2947 C6: `cha` = dòng việc chính vừa ghi (không đọc lại, người tạo đã qua kiểm quyền) · `ma` = mã vừa cấp · `nguoi` = tên + hiệu lực người nhận, một câu cho cả lô).
 */
type NoiGop = { daBao: Set<number>; cha?: any; ma?: string; /** Số việc con còn lại sau việc này: đọc trước mã kế. */ con?: number; nguoi?: Map<number, { ten: string; ok: boolean }>;
  /** N639: dòng tệp chép từ việc nguồn của cả lần gửi, đã kiểm quyền. */ tep?: Map<number, any> };
function taoViecVh(p: Principal, input: {
  title: string; group?: string | null; groupId?: number | null; branchId?: number | null;
  assigneeUserId?: number | null; watcherUserId?: number | null;
  /** VH-1: nhiều người theo dõi (người tạo tự vào). */
  theoDoiIds?: number[];
  /** Tên người phụ trách ngoài hệ thống — chỉ khi không có `assigneeUserId`. */
  assigneeName?: string | null;
  due?: string | null; /** N326: giờ của hạn `HH:MM`; không gửi = hết ngày. */ gio?: unknown; note?: string | null;
  parentTaskId?: number | null;
  caseIds?: number[];
  /** PR-Ra (R6): tạo từ ô báo cáo đơn vị — tự nối vào `unit_report_task_links`. */
  unitReportId?: number | null;
  /** PR-GVa (F01 = D13): mã của MỘT lần mở form — gửi lại cùng mã trả việc đã có. */
  idempotencyKey?: string | null;
  /** VH-1: lặp lại (chỉ việc gốc). */
  lap?: unknown;
  /** VH-1b (N62): hạng mục chính thống (`HANG_MUC_CV`) · lớp · học viên liên quan (tuỳ chọn). Web cũ không gửi → như trước. */
  hangMuc?: unknown; classId?: unknown; studentIds?: unknown;
  /** BAOPH-0 (N72 ⑥, 4.6): việc con của một việc Ý thức / Phối hợp / Trao đổi với PH (`LOAI_GIAO` × id) — thay `parentTaskId`; chi nhánh = chi nhánh của em. */
  chaLoai?: unknown; chaId?: unknown;
  /** Đợt 3 · Việc 9: việc chính là dòng nhắc — `{ loai, khoa }` (`chaLoai` 'khoa'; khuôn chưa có dòng `viec_khoa` thì chưa có id). */
  chaKhoa?: unknown;
  /** N226 tạo gộp: việc con nhanh (cùng giao dịch, một chuông mỗi người nhận) · Khẩn · id tệp của việc nguồn để chép (Nhân bản). */
  viecCon?: unknown; khan?: unknown; tepTu?: unknown;
  /** N226 (L-VT4): lượt tạo đi qua `POST /mgmt-tasks` — bắt người nhận + hạn. */
  cuaApi?: boolean;
}, noi?: NoiGop): number {
  /* N226 (L-VT1): mọi vai tạo + giao việc tay — quyền theo chi nhánh của việc (dưới). TUYEN-1 / CHA-CON: việc con — người giữ việc cha (kiểm sau khi đọc việc cha). */
  /* PR-Dọn (Q4, quét #24): chữ tự do có kiểu và trần. */
  const title = chuTuDo(input.title, 'Tên công việc', 200) ?? '';
  chuTuDo(input.note, 'Mô tả việc', TRAN_MO_TA_VH);
  if (!title) throw badRequest('Công việc phải có tên.');
  if (input.due && !isIsoDate(input.due)) throw badRequest('Hạn không hợp lệ.');
  const goc = !input.parentTaskId && (input.chaLoai == null || input.chaLoai === '');
  /* Rà #2947 S1: chi nhánh gửi lên phải là chi nhánh có thật — `Number('x')` = NaN đi xuống libsql thành NULL ("Toàn hệ thống") và lọt mọi kiểm quyền theo chi nhánh. */
  const docCn = () => db().prepare('SELECT 1 FROM branches WHERE id = ?').get(input.branchId);
  const docCon = (id: number) => db().prepare('SELECT assignee_user_id, created_by, branch_id, parent_task_id, cha_loai, cha_id FROM tasks WHERE id = ?').get(id) as any;
  const docCha = () => noi?.cha ?? db().prepare('SELECT * FROM tasks WHERE id = ?').get(input.parentTaskId) as any;
  if (!noi) docTruocGhi([demoToday, () => input.branchId != null && docCn(), () => input.parentTaskId && docCon(input.parentTaskId), () => input.parentTaskId && docCha()]);
  if (input.branchId != null && (!Number.isInteger(input.branchId) || input.branchId <= 0 || !docCn())) throw badRequest('Chi nhánh không hợp lệ.');
  if (input.viecCon !== undefined && !Array.isArray(input.viecCon)) throw badRequest('Danh sách việc con không hợp lệ.');   // rà #2947 C5
  if (Array.isArray(input.viecCon) && input.viecCon.length > TRAN_VIEC_CON_GOP) throw loi(400, 'Tối đa {n} việc con mỗi lần giao.', { n: TRAN_VIEC_CON_GOP });
  if (input.viecCon !== undefined && !goc) throw badRequest('Việc con gộp chỉ đi cùng việc chính.');
  /*
   * N226 (L-VT4): bắt buộc Tên · Người nhận · Hạn — việc CHÍNH qua API (`cuaApi`), kèm việc con gộp, hoặc của người không quản lý Vận hành.
   * N273 c16: việc con Vận hành không bắt người / hạn — thiếu thì theo việc chính (gán sau khi đọc việc chính, dưới). Việc con của việc Ý thức / SOS (`chaLoai`) giữ như trước.
   * ponytail: lời gọi nội bộ (phép kiểm cũ dựng việc chưa giao) không bắt — chuyển ~65 phép kiểm sang có người + hạn rồi bỏ `cuaApi`.
   */
  if (goc && (input.cuaApi || input.viecCon !== undefined || !canSeeBoard(p))) {
    if (!input.assigneeUserId) throw badRequest('Chọn người nhận việc.');
    if (!input.due) throw badRequest('Chọn hạn của việc.');
  }

  const conn = db();
  let parent: any = null;
  let phuTrachCha = false;
  /* N283 (PTA 20/12): thêm ở một VIỆC CON → việc mới gắn vào việc chính của nó (tuyến vẫn hai tầng). Quyền xét ở việc con đang đứng: người làm · người giao · người giữ việc chính · Vận hành. */
  let quaCon = false;
  if (input.parentTaskId && !noi?.cha) {
    let c = docCon(input.parentTaskId);
    if (c && (c.parent_task_id || c.cha_loai)) {
      quaCon = coQuyenViec(p, c) || laNguoiGiaoVh(p, c) || nhuPhuTrach(p, c) || giuViecCha(p, c);
      if (!quaCon) throw forbidden('Chỉ người giao, người phụ trách việc này, Head, Quản trị hoặc CX mới chia được việc con.');
      while (c?.parent_task_id) { input = { ...input, parentTaskId: c.parent_task_id }; c = docCon(c.parent_task_id); }   // việc cháu cũ: lên tới việc chính
      if (c?.cha_loai) input = { ...input, parentTaskId: null, chaLoai: c.cha_loai, chaId: c.cha_id };
    }
  }
  /* 4.6: việc cha là việc Ý thức (đọc + quyền xem theo khối giao việc) — một việc cha (không kèm việc cha Vận hành), không lặp. */
  const cha = input.chaLoai == null || input.chaLoai === '' ? null : (() => {
    if (input.parentTaskId) throw badRequest('Việc con chỉ gắn một việc chính.');
    if (input.unitReportId) throw badRequest('Việc con của việc Ý thức không gắn họp đơn vị.');   // PTA rà #2261 P2
    /* Đợt 3 · Việc 9 (N294 ③): việc con của dòng nhắc (Khai bậc · Kỳ vọng · Theo dõi BC đợt) — `cha_id` = dòng `viec_khoa`; việc chính KHÔNG tự xong theo việc con. */
    if (input.chaLoai === 'khoa') {
      const k = chaKhoa(p, input.chaKhoa, input.chaId, quaCon);
      return { loai: 'khoa' as const, id: k.id, branchId: k.branchId, giu: true, mo: false, pt: k.pt };
    }
    /* PR SOS-chính (PTA 02/12, N87): việc con tay của việc chính "SOS · {HV}" (khoá = lượt) — GVCN / Head của HV; chi nhánh = chi nhánh HV. */
    if (input.chaLoai === 'sos') {
      const sid = Number(input.chaId);
      const c = chaCuaLuot([sid], p, { boMoTa: true }).get(sid);
      if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
      if (!c.coTheSua && !quaCon) throw forbidden('Chỉ GVCN của học viên hoặc Head thêm được việc con của việc chính.');
      return { loai: 'sos' as const, id: sid, branchId: c.branchId, giu: true, mo: true, hv: c.studentId };
    }
    const loai = docLoai(input.chaLoai), id = Number(input.chaId);
    /* PTA rà #2261 P2: đọc việc cha một lần, kiểm quyền (người giữ · Head / QT / CX chi nhánh việc cha) TRƯỚC — không lộ trạng thái việc cha cho người ngoài. */
    const v = docViec(loai, id);
    if (!quaCon && !themConDuoc(p, v)) throw forbidden('Chỉ người đang giữ việc này, Head, Quản trị hoặc CX mới thêm được việc con.');
    return { loai, id, branchId: v.branchId, giu: true, mo: v.mo, hv: v.studentId };   // N283: việc đã xong vẫn thêm được việc con
  })();
  if (input.parentTaskId) {
    parent = docCha();
    if (!parent) throw notFound('Không tìm thấy việc chính.');
    /*
     * PR-Dọn (quét #5b): việc con chỉ gắn vào việc cha mình quản lý được — không tạo việc con ở chi nhánh khác. CHA-CON (chủ SP 30/11): người PHỤ TRÁCH việc cha
     * (còn hiệu lực ở chi nhánh) chia việc con bên dưới việc của mình; N283: việc đã xong vẫn chia được. Việc mới luôn là lá của cây (không đổi cha sau khi tạo) → không thành vòng.
     */
    if (noi?.cha || quaCon) phuTrachCha = true;   // lô gộp: người giao việc chính vừa qua kiểm quyền ở trên (cùng giao dịch)
    else if (!coQuyenViec(p, parent)) {
      /* N226: + người giao việc cha (người tạo) — giao việc chính kèm việc con trong một lần, chia thêm sau đó. */
      phuTrachCha = laNguoiGiaoVh(p, parent) || nhuPhuTrach(p, parent);
      if (!phuTrachCha) throw forbidden('Chỉ người giao, người phụ trách việc này, Head, Quản trị hoặc CX mới chia được việc con.');
    }
    /* N273 c16: việc con mặc định người nhận + hạn của việc chính (không bắt chọn) · PR-79: hạn đã qua thì để trống, như form. */
    if (!input.assigneeUserId && !input.assigneeName && parent.assignee_user_id) input = { ...input, assigneeUserId: parent.assignee_user_id };
    if (!input.due && parent.due_date && !quaHanVh(parent, demoToday())) input = { ...input, due: parent.due_date, gio: gioHan('van_hanh', parent.id, parent.due_date) };
  }
  const assigneeName = tenNgoai(input.assigneeUserId, input.assigneeName);

  /*
   * PTA rà lần 2 (1): ô Chi nhánh của web mặc định "Toàn hệ thống" (null) — người quản đúng MỘT chi nhánh gửi null → việc của chi nhánh đó (không thành Toàn hệ thống
   * do vô ý); người quản nhiều chi nhánh / toàn hệ thống gửi null → giữ Toàn hệ thống như main.
   */
  /*
   * N226 (L-VT1, 01-thiet-ke 6.2): việc gốc — chi nhánh máy lấy theo người nhận (`cnChung`; N287: không chung chi nhánh nào → chi nhánh người giao); bỏ "Toàn hệ thống" ở đường ghi (web cũ gửi null = không chọn).
   * Web cũ gửi chi nhánh cụ thể → giữ nếu người tạo quản lý / có vai ở đó. Họp đơn vị Tutor (không chi nhánh) giữ đường cũ của quản lý.
   */
  const pv = phamVi(p);
  const donViTutor = !!input.unitReportId && (conn.prepare(`SELECT ru.kind FROM unit_reports ur JOIN reporting_units ru ON ru.id = ur.reporting_unit_id WHERE ur.id = ?`)
    .get(input.unitReportId) as any)?.kind === 'department';
  const taskBranchId = cha ? cha.branchId : parent ? parent.branch_id ?? null
    : donViTutor ? input.branchId ?? (!pv.all && pv.branchIds.length === 1 ? pv.branchIds[0] : null)
    : input.branchId ?? cnChung(p.userId, input.assigneeUserId ?? null) ?? cnChung(p.userId, null);
  if (goc && !donViTutor && taskBranchId === null) throw badRequest('Bạn chưa có vai trò ở chi nhánh nào.');
  const taoDuoc = cha?.giu || phuTrachCha || quanLyVanHanh(p, { branchId: taskBranchId })
    || (goc && !donViTutor && Number.isInteger(taskBranchId) && p.grants.some((g) => g.branchId === null || g.branchId === taskBranchId));   // N226 giữ: NGƯỜI MỞ việc gốc phải có vai ở chi nhánh của việc
  if (!taoDuoc) throw forbidden(cha ? 'Chỉ người đang giữ việc này, Head, Quản trị hoặc CX mới thêm được việc con.' : 'Bạn không có vai ở chi nhánh của công việc.');
  /* Qua cửa quyền rồi mới đọc các câu kiểm bên dưới, một lượt. */
  docTruocGhi([...idNguoi(noi?.nguoi?.has(input.assigneeUserId ?? 0) ? null : input.assigneeUserId, input.watcherUserId, input.theoDoiIds).map((u) => () => laHieuLuc(u)), ...docTruocLienQuan(p, input.classId, input.studentIds, taskBranchId)]);
  const daKiem = input.assigneeUserId ? noi?.nguoi?.get(input.assigneeUserId) : undefined;
  kiemNguoiVh('Người phụ trách', input.assigneeUserId, taskBranchId, daKiem?.ok);
  const theoDoi = [...(docTheoDoi(input.theoDoiIds, taskBranchId) ?? []), ...(input.watcherUserId ? [input.watcherUserId] : [])];
  kiemNguoiVh('Người theo dõi', input.watcherUserId, taskBranchId);
  const hangMuc = parent ? null : docHangMuc(input.hangMuc) ?? null;
  const groupId = parent ? parent.group_id ?? null : nhomChoViec(input, taskBranchId, null, hangMuc) ?? null;
  const lienQuan = docLienQuan(p, input.classId, input.studentIds, taskBranchId);
  /* N226 (L-VT5): việc con lặp được (chuỗi riêng dưới việc chính — `taoViecLap`). Chuỗi dày: hạn ≤ ngày trước kỳ kế. */
  const lap = docLap(input.lap);
  const due = catHanDay(lap, demoToday(), input.due ?? null);
  const gio = docGio(input.gio);
  if (gio && !due) throw badRequest('Chọn ngày trước khi chọn giờ.');
  const khan = input.khan === true;
  /* N226 Nhân bản: chép dòng tệp của việc tay NGUỒN (cùng khoá kho — kho chỉ xoá khi dòng cuối đi, `xoaTepSauGiaoDich`) — người gọi phải xem được việc nguồn. N639: tệp của cả lô đọc + kiểm một lần. */
  const tepLo = noi?.tep ?? docTepTu(p, [input.tepTu, ...((input.viecCon as ViecConGop[] | undefined) ?? []).map((c) => c?.tepTu)]);
  const tepTu = [...new Set((input.tepTu as number[] | undefined) ?? [])].flatMap((tid) => tepLo.get(tid) ?? []);
  /*
   * PR-Dọn (quét #5a): Case làm căn cứ — tối đa 50, mỗi Case phải tồn tại và người tạo XEM được (chi tiết việc hiện tên Case + tên HV;
   * gắn Case chi nhánh khác là lộ tên HV chi nhánh đó cho mọi người xem việc).
   */
  if (input.caseIds !== undefined && !Array.isArray(input.caseIds)) throw badRequest('Danh sách Case không hợp lệ.');
  if ((input.caseIds?.length ?? 0) > 50) throw badRequest('Gắn tối đa 50 Case cho một công việc.');
  const caseIds = [...new Set(input.caseIds ?? [])];
  for (const caseId of caseIds) {
    if (!Number.isInteger(caseId) || caseId <= 0) throw badRequest('Mã Case không hợp lệ.');
    caseAccess(caseId).requireView(boLopCu(p), 'Có Case nằm ngoài phạm vi bạn được xem.');
  }
  let sourceType = 'manual';
  let sourceUnitReportId: number | null = null;
  if (input.unitReportId) {
    const ur = conn
      .prepare(
        `SELECT ur.id, ru.branch_id AS unit_branch_id, ru.kind AS unit_kind
           FROM unit_reports ur JOIN reporting_units ru ON ru.id = ur.reporting_unit_id
          WHERE ur.id = ?`,
      )
      .get(input.unitReportId) as any;
    /* Rà #2947 S2: gắn việc vào báo cáo đơn vị = sửa báo cáo — cần MEETING_EDIT của đơn vị (cùng ngữ cảnh `ownerAccess` unit_report); không có / không thấy → cùng một lỗi. */
    if (!ur || !can(p, PERMISSIONS.MEETING_EDIT, { branchId: ur.unit_branch_id ?? null, anyScope: ur.unit_branch_id == null })) {
      throw forbidden('Bạn không có quyền giao việc từ báo cáo đơn vị này.');
    }
    /* Đơn vị Tutor không có chi nhánh — việc nối vào phải là việc "Toàn hệ thống" (branch_id NULL). */
    const wantBranch = ur.unit_kind === 'department' ? null : ur.unit_branch_id;
    if (taskBranchId !== wantBranch) throw badRequest('Việc phải cùng chi nhánh với đơn vị báo cáo.');
    sourceType = 'unit_report';
    sourceUnitReportId = input.unitReportId;
  }

  /*
   * PR-GVa (F01 = D13): bấm đúp / thử lại sau lỗi mạng gửi lại CÙNG khoá của lần mở form → trả việc đã có. Mọi kiểm quyền và kiểm dữ liệu
   * ở trên chạy TRƯỚC khi tra khoá. Không khoá thì luôn là việc mới (không còn gộp theo tiêu đề trong 10 giây — từng nuốt group/note/watcher).
   */
  const khoa = chuanKhoaGui(input.idempotencyKey);
  /* Việc 9: người nhận là người phụ trách dòng nhắc (theo luật / ghi đè) → không vào Theo dõi của chính dòng mình. Đọc trước giao dịch (một lượt Công việc, chỉ khi gắn dòng nhắc + có người nhận). */
  const ptNhac = cha?.loai === 'khoa' && input.assigneeUserId ? cha.pt() : null;
  /* Rà #2947 C6: người nhận của cả lô việc con — tên + còn làm việc, MỘT câu (thay mỗi việc con hai câu). */
  const dsCon = (input.viecCon as ViecConGop[] | undefined) ?? [];
  const docNguoiLo = () => new Map((conn.prepare(`SELECT j.value AS id, u.full_name AS ten, ${CON_LAM('j.value')} AS ok
      FROM json_each(?) j JOIN users u ON u.id = j.value`).all(JSON.stringify([...new Set(dsCon.map((c) => c?.assigneeUserId).filter((u): u is number => Number.isInteger(u) && (u as number) > 0))])) as any[])
    .map((r) => [Number(r.id), { ten: String(r.ten ?? ''), ok: r.ok === 1 }]));
  const docTuXong = () => lucTuXong('van_hanh', parent.id), docGdcn = () => gdcnTheoDoi(input.assigneeUserId, taskBranchId), docTen = () => daKiem?.ten ?? tenCua(input.assigneeUserId ?? null);
  /* Đợt 28d: câu đọc sau khi giữ khoá ghi — gửi cùng `BEGIN`. */
  if (!noi) docKhiMo([() => theoKhoaGui('tasks', 'created_by', p.userId, khoa), () => nextCode(conn), docTen, ...(parent?.progress === 'done' ? [docTuXong] : []), ...(!cha && !parent ? [docGdcn] : []),
    ...(dsCon.length ? [demoToday, docNguoiLo, ...idNguoi(dsCon.flatMap((c) => c?.theoDoiIds ?? [])).map((u) => () => laHieuLuc(u))] : []),
    ...(cha?.loai === 'sos' && input.assigneeUserId ? [() => laHieuLuc(input.assigneeUserId!), () => chaCuaLuot([cha.id], undefined, { boMoTa: true })] : [])]);
  const taoMoi = () => tx(() => {
    const cu = theoKhoaGui('tasks', 'created_by', p.userId, khoa);
    if (cu) return cu;
    /* TUYEN-1: việc con của Xử lý vi phạm gắn ĐỢT đang mở — đợt chưa có dòng (hoặc dòng đợt trước) → làm dòng đợt này (tách việc con đợt trước). */
    if (cha?.mo && cha.loai !== 'sos' && cha.loai !== 'khoa') damBaoDong(cha.loai, cha.id);   // LPB-1: + việc khung (bảng phụ id = đơn vị việc) · N283: việc đã xong KHÔNG làm lại dòng (mở lại việc, tách việc con cũ)
    const ma = nextCode(conn, noi?.ma);
    if (noi) noi.ma = ma;   // việc con kế cấp mã sau mã này (không câu MAX)
    const lucTao = nowIso();
    const info = conn
      .prepare(
        `INSERT INTO tasks (code, title, kind, task_type, group_id, parent_task_id,
                            branch_id, assignee_user_id, assignee_name, due_date,
                            progress, note, source_type, source_unit_report_id, created_by, created_at, idempotency_key,
                            lap_kieu, lap_ngay, lap_ky, hang_muc, class_id, cha_loai, cha_id)
         VALUES (?,?, 'branch_ops', ?, ?,?,?,?,?,?, 'not_started', ?,?,?,?,?,?, ?,?,?,?,?,?,?)`,
      )
      .run(ma, title, parent?.task_type ?? 'long_term', groupId, input.parentTaskId ?? null,   // N226: bỏ ghi `task_type` từ API (Trong kỳ / Dài hạn không còn trên form)
           taskBranchId,
           input.assigneeUserId ?? null, assigneeName,
           due, (input.note ?? '').trim() || null, sourceType, sourceUnitReportId, p.userId, lucTao, khoa,
           lap?.kieu ?? null, lap ? lap.ngay.join(',') : null, lap ? demoToday() : null, hangMuc, lienQuan?.classId ?? null, cha?.loai ?? null, cha?.id ?? null);
    const id = Number(info.lastInsertRowid);
    if (gio) datGioHan('van_hanh', id, due, gio, p.userId);
    /* N298 ④: thêm việc con → tin "tự xong theo việc con" chưa đọc không còn đúng. Việc chính người bấm Hoàn thành: giữ tin. */
    if (parent && (parent.progress !== 'done' || docTuXong())) goTin([parent.id], 'xong', true);
    if (cha?.loai === 'sos') goTinTuXongSos({ luot: Number(cha.id) });

    for (const caseId of caseIds) {
      conn.prepare('INSERT OR IGNORE INTO task_case_links (task_id, case_id, created_at) VALUES (?,?,?)')
        .run(id, caseId, nowIso());
    }
    if (sourceUnitReportId) {
      conn.prepare(
        `INSERT OR IGNORE INTO unit_report_task_links (unit_report_id, task_id, created_by, created_at) VALUES (?,?,?,?)`,
      ).run(sourceUnitReportId, id, p.userId, nowIso());
    }
    /* VH-1 (N58/N59): người tạo tự theo dõi + người theo dõi đã chọn (người phụ trách không cần theo dõi chính việc mình). */
    if (lienQuan) ghiHocVien(id, lienQuan.studentIds);
    /* Đợt 71f: việc con của việc máy tạo mang HV của việc chính (dòng, đầu khung, tin tự có tên HV); người giao đã chọn HV thì giữ. Việc của lớp (Đổi GV, dòng nhắc): không HV. */
    if (cha && !lienQuan?.studentIds.length) {
      if (cha.loai === 'nhan_tin') conn.prepare(`INSERT OR IGNORE INTO task_students (task_id, student_id, created_at) SELECT DISTINCT ?1, l.student_id, ?3 FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id AND l.trang_thai != 'huy'
        WHERE d.viec_id = ?2 AND COALESCE(d.mau, '') != 'x'`).run(id, cha.id, lucTao);
      else if ('hv' in cha && cha.hv) conn.prepare('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)').run(id, cha.hv, lucTao);
    }
    chenTheoDoi('van_hanh', id, [p.userId, ...theoDoi].filter((u) => u !== input.assigneeUserId), 'tay', p.userId, taskBranchId);
    /* Lô: đang giữ việc chính (dòng vừa ghi trong giao dịch này) thì `themTheoDoiChinh` không thêm gì, khỏi hai câu mỗi việc con. */
    if (input.assigneeUserId && ptNhac !== input.assigneeUserId && noi?.cha?.assignee_user_id !== input.assigneeUserId) themTheoDoiChinh(chinhCuaVh(parent?.id, cha?.loai, cha?.id), input.assigneeUserId, p.userId, lucTao);
    const nk = ghiNhatKy({
      actorUserId: p.userId, action: 'mgmt_task.create', entityType: 'task', entityId: id,
      entityLabel: title,
    });
    /* Mọi câu ghi trên + câu đọc của tin, Khẩn, mã việc con kế: một lượt. */
    docTruocGhi([...(input.assigneeUserId ? docTheoDoiLo('van_hanh', [id], false) : []), ...(khan ? [() => coKhan('van_hanh', id)] : []), ...(noi?.con || dsCon.length ? [() => nextCode(conn, ma)] : [])]);
    /* N226 tạo gộp: một chuông "giao" mỗi người — người đã nhận ở lần gửi này (việc chính / việc con trước) thì bỏ qua (`daBao`). */
    if (input.assigneeUserId) {
      const nhan = baoTheoDoi('van_hanh', id, p.userId, { suKien: 'giao', tay: true, nhan: 'Việc mới', tieuDe: title, chiTiet: `Được giao cho ${docTen()} · hạn ${due ? hanTin(due, gio) : 'không hạn'}`, khoa: Number(nk.lastInsertRowid),
        boQua: noi ? [...noi.daBao] : [] });
      for (const u of nhan) noi?.daBao.add(u);
      if (!noi && input.viecCon) noi = { daBao: new Set(nhan) };
    }
    /* L04 (PTA chốt 09/12): GĐCN chi nhánh người phụ trách theo dõi mặc định — ghi SAU chuông giao (không chuông thêm); bỏ được như người khác. N287: nguồn 'head' (theo vai) — thôi GĐCN chi nhánh đó là thôi theo dõi. */
    /* PR-47 (c, N258 "bước con KHÔNG tự thêm ai"; PTA 17/12): chỉ việc CHÍNH — việc con (dưới việc tay, SOS…) không tự thêm GĐCN; GĐCN theo dõi việc chính, xem cả tuyến ở đó. */
    if (!cha && !parent) chenTheoDoi('van_hanh', id, docGdcn().filter((u) => u !== input.assigneeUserId), 'head', p.userId, taskBranchId);
    /* N226: Khẩn lúc giao (lịch sử + tin như bật sau, `ghiKhan`). */
    if (khan) ghiKhan('van_hanh', id, true, false, p.userId, { tieuDe: title, studentId: null, nguoiNhan: input.assigneeUserId ? [input.assigneeUserId] : [], bang: 'tasks' });
    for (const r of tepTu) {
      const tid = Number(conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi) VALUES ('task', ?,?,?,?,?,?,?,?,?)`)
        .run(id, r.kind, r.url, r.display_name, r.mime_type, r.size_bytes, p.userId, nowIso(), r.khoi ?? null).lastInsertRowid);
      ghiNhatKy({ actorUserId: p.userId, action: 'attachment.add', entityType: 'attachment', entityId: tid, entityLabel: r.display_name,
        after: { ownerType: 'task', ownerId: id, kind: r.kind, sizeBytes: r.size_bytes, chepTu: r.id } });
    }
    if (dsCon.some((c) => !c || typeof c !== 'object')) throw badRequest('Việc con không hợp lệ.');
    if (dsCon.length) {
      const lo: NoiGop = { daBao: noi?.daBao ?? new Set(), nguoi: docNguoiLo(), ma, con: dsCon.length, tep: tepLo,
        cha: { id, kind: 'branch_ops', task_type: parent?.task_type ?? 'long_term', group_id: groupId, parent_task_id: input.parentTaskId ?? null, branch_id: taskBranchId,
          assignee_user_id: input.assigneeUserId ?? null, due_date: due, created_by: p.userId, progress: 'not_started', cha_loai: cha?.loai ?? null, cha_id: cha?.id ?? null } };
      for (const c of dsCon) {
        lo.con! -= 1;
        taoViecVh(p, { title: c.title, assigneeUserId: c.assigneeUserId, due: c.due, gio: c.gio, note: c.note, theoDoiIds: c.theoDoiIds, lap: c.lap, khan: c.khan,
          classId: c.classId, studentIds: c.studentIds, tepTu: c.tepTu, parentTaskId: id }, lo);
      }
    }
    return id;
  });
  try { return taoMoi(); }
  catch (e) {
    /* Hai lần gửi đồng thời cùng khoá: lần thua vấp unique index → trả việc lần thắng đã ghi. */
    const cu = laTrungKhoa(e) ? theoKhoaGui('tasks', 'created_by', p.userId, khoa) : null;
    if (cu) return cu;
    throw e;
  }
}

// ---------------------------------------------------------------- Nhân bản (N639)

/** Việc giao tay (không phải việc máy sinh). */
const nhanBanDuoc = (t: any): boolean => viecTayVh(t) && t.kind === 'branch_ops';
/** Xem được việc nào trong một lô: xem được việc chính thì xem được mọi việc con của nó (`xemQuaTuyen`) nên việc chính chỉ hỏi một lần. */
function xemDuocLo(p: Principal): (t: any) => boolean {
  const cha = new Map<number, boolean>();
  return (t) => {
    const c = t.parent_task_id as number | null;
    if (c && !cha.has(c)) cha.set(c, quyenXem(p, docTask(c), false).xem);
    return (!!c && cha.get(c)!) || quyenXem(p, t).xem;
  };
}
/** Tệp chép từ việc nguồn cho cả lần giao (`tepTu` của việc chính + từng việc con): kiểm dạng, có thật, quyền xem từng việc nguồn. Tệp của ô Kết quả không chép. */
function docTepTu(p: Principal, lo: unknown[]): Map<number, any> {
  for (const ds of lo) {
    if (ds !== undefined && (!Array.isArray(ds) || ds.length > TRAN_TEP_TU || ds.some((x) => !Number.isInteger(x) || (x as number) <= 0))) throw loi(400, 'Danh sách tệp không hợp lệ (tối đa {n}).', { n: TRAN_TEP_TU });
  }
  const ids = [...new Set(lo.flatMap((ds) => (ds as number[] | undefined) ?? []))];
  if (!ids.length) return new Map();
  const rows = db().prepare(`SELECT * FROM attachments WHERE owner_type = 'task' AND id IN (${DS_JSON})`).all(JSON.stringify(ids)) as any[];
  if (rows.length < ids.length) throw badRequest('Không tìm thấy tệp để chép.');
  const xem = xemDuocLo(p);
  const viec = db().prepare(`SELECT * FROM tasks WHERE id IN (${DS_JSON})`).all(JSON.stringify([...new Set(rows.map((r) => r.owner_id))])) as any[];
  if (!viec.every(xem)) throw forbidden('Có tệp thuộc việc bạn không xem được.');
  return new Map(rows.filter((r) => r.khoi !== 'ket_qua').map((r) => [r.id, r]));
}

type NguoiNb = { id: number; ten: string };
export type BanNhap = { ten: string; moTa: string | null; nguoi: NguoiNb | null; han: string | null; gio: string | null; theo: NguoiNb[]; khan: boolean;
  lop: { id: number; ma: string } | null; hv: NguoiNb[]; lap: LapLai | null; tep: AttachmentRow[] };
/**
 * N639 (thiết kế 15/12 mục 6.5): bản nháp Nhân bản của một việc giao tay — đủ để điền `FormNhap`, giao lại bằng `createMgmtTask`. Chỉ đọc. Ai xem được việc thì gọi được.
 * Số câu không theo số việc con: việc chính + việc con, người theo dõi, HV, tệp mỗi thứ một câu. Thứ không gắn lại được thì bỏ và trả tên:
 * `daNghi` người đã nghỉ · `boKhac` lớp / HV / Loại việc / người ngoài hệ thống · `boQua` số việc con người gọi không xem được.
 */
export function nhanBanMgmt(p: Principal, taskId: number): BanNhap & { hangMuc: string | null; groupId: number | null; tenLoai: string | null; cha: { ten: string } | null;
  con: BanNhap[]; boQua: number; daNghi: string[]; boKhac: string[] } {
  const conn = db(), goc = docTask(taskId);
  if (!quyenXem(p, goc).xem) throw forbidden('Việc này ngoài phạm vi của bạn.');
  if (!nhanBanDuoc(goc)) throw badRequest('Việc hệ thống tự sinh không nhân bản được.');
  const laCon = !!(goc.parent_task_id || goc.cha_loai);
  const het = conn.prepare(`${CAY_VH('?1')} SELECT t.*, u.full_name AS ten_nguoi, ${CON_LAM('t.assignee_user_id')} AS con_lam, (SELECT 1 FROM viec_khan k WHERE k.loai = 'van_hanh' AND k.ref_id = t.id) AS khan,
        c.code AS lop_ma, c.branch_id AS lop_cn, g.ten AS nhom_ten, g.an AS nhom_an, g.branch_id AS nhom_cn, l.lap_kieu AS l_kieu, l.lap_ngay AS l_ngay, l.lap_dung_luc AS l_dung, ct.title AS cha_ten
      FROM tasks t LEFT JOIN users u ON u.id = t.assignee_user_id LEFT JOIN classes c ON c.id = t.class_id LEFT JOIN task_groups g ON g.id = t.group_id LEFT JOIN tasks ct ON ct.id = t.parent_task_id
        LEFT JOIN tasks l ON l.id = CASE WHEN t.lap_kieu IS NULL THEN COALESCE(t.lap_goc_id, t.id) ELSE t.id END
     WHERE t.id = ?1 OR (?2 AND t.id IN (SELECT id FROM cay_)) ORDER BY t.id`).all(taskId, laCon ? 0 : 1) as any[];
  const idCay = new Set(het.map((x) => x.id));
  /* Bản kỳ của việc con lặp: việc con mẫu đã mang lịch lặp, không chép thêm từng bản (cùng luật `taoViecLap`). */
  const dsCon = het.filter((x) => x.id !== taskId && !idCay.has(x.lap_goc_id));
  const xem = xemDuocLo(p), conXem = dsCon.filter(xem);
  const dong = [het.find((x) => x.id === taskId), ...conXem], ids = JSON.stringify(dong.map((x) => x.id));
  /* Chi nhánh bản mới (như `taoViecVh`) quyết định lớp / HV / Loại việc nào còn gắn được. */
  const cn = laCon ? goc.branch_id ?? null : cnChung(p.userId, dong[0].con_lam ? goc.assignee_user_id : null) ?? cnChung(p.userId, null);
  const docTheo = () => conn.prepare(`SELECT v.ref_id, v.user_id AS id, u.full_name AS ten, ${CON_LAM('v.user_id')} AS con_lam, ${THEO_DOI_CON('van_hanh', 'v', 't.branch_id', 'v.ref_id')} AS con_theo
      FROM viec_theo_doi v JOIN tasks t ON t.id = v.ref_id JOIN users u ON u.id = v.user_id
     WHERE v.loai = 'van_hanh' AND v.nguon != 'qua_han' AND v.ref_id IN (${DS_JSON}) ORDER BY v.id`).all(ids) as any[];
  const docHv = () => conn.prepare(`SELECT x.task_id, s.id, s.full_name AS ten, ${CN_EM('s.id')} AS cn,
        EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.class_id = t.class_id AND e.status = 'active') AS trong_lop
      FROM task_students x JOIN tasks t ON t.id = x.task_id JOIN students s ON s.id = x.student_id WHERE x.case_id IS NULL AND x.task_id IN (${DS_JSON}) ORDER BY s.full_name, s.id`).all(ids) as any[];
  const docTep = () => conn.prepare(`${TEP_SQL} WHERE a.owner_id IN (${DS_JSON}) AND ${TEP_MO_TA_VH('a.owner_id')} ORDER BY a.id`).all(ids) as any[];
  docTruoc([docTheo, docHv, docTep]);
  const theo = docTheo(), hv = docHv(), tep = docTep();
  napTruocPhamVi(hv.map((x) => x.id));
  const daNghi = new Set<string>(), boKhac = new Set<string>(), pCu = boLopCu(p), tra = gioHanLo();
  const ban = (x: any): BanNhap => {
    if (x.assignee_user_id && !x.con_lam) daNghi.add(x.ten_nguoi);
    else if (!x.assignee_user_id && x.assignee_name) boKhac.add(x.assignee_name);
    const lop = x.class_id && (cn === null || x.lop_cn === cn) && can(p, PERMISSIONS.STUDENT_VIEW, { classId: x.class_id }) ? { id: x.class_id as number, ma: x.lop_ma as string } : null;
    if (x.class_id && !lop) boKhac.add(x.lop_ma);
    return {
      ten: x.title, moTa: x.note ?? null, nguoi: x.assignee_user_id && x.con_lam ? { id: x.assignee_user_id, ten: x.ten_nguoi } : null,
      han: x.due_date ?? null, gio: tra('van_hanh', x.id, x.due_date), khan: !!x.khan, lop, lap: x.l_dung ? null : lapCua({ lap_kieu: x.l_kieu, lap_ngay: x.l_ngay }),
      theo: theo.filter((v) => v.ref_id === x.id && v.id !== p.userId && v.id !== x.assignee_user_id && (v.con_lam ? v.con_theo : void daNghi.add(v.ten))).map((v) => ({ id: v.id, ten: v.ten })),
      hv: hv.filter((v) => v.task_id === x.id && (((cn === null || v.cn === cn) && (!lop || v.trong_lop) && can(pCu, PERMISSIONS.STUDENT_VIEW, { studentId: v.id })) || void boKhac.add(v.ten))).map((v) => ({ id: v.id, ten: v.ten })),
      tep: tep.filter((a) => a.owner_id === x.id).map(shape),
    };
  };
  const g = dong[0], hangMuc = laCon ? null : hmCua(g);
  const giuNhom = !laCon && g.group_id && !g.nhom_an && (g.nhom_cn == null || g.nhom_cn === cn);
  if (!laCon && g.group_id && !giuNhom) boKhac.add(g.nhom_ten);
  const [chinh, ...con] = dong.map(ban);
  return { ...chinh, hangMuc, groupId: giuNhom ? g.group_id : null, tenLoai: giuNhom ? g.nhom_ten : null,
    cha: laCon ? { ten: g.cha_ten ?? chaViecCua(p, g.cha_loai, g.cha_id)?.ten ?? '' } : null, con, boQua: dsCon.length - conXem.length, daNghi: [...daNghi], boKhac: [...boKhac] };
}

const tenCua = (uid: number | null) => (uid ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(uid) as any)?.full_name ?? '' : 'chưa giao');

/**
 * GHI MỘT LẦN CẬP NHẬT — đây là cách DUY NHẤT trạng thái công việc đổi.
 *
 * Không có đường nào sửa thẳng `progress` mà không để lại dấu vết: một bảng tiến độ mà không
 * biết ai đổi lúc nào thì đến cuối quý không ai dựng lại được chuyện gì đã xảy ra.
 */
export const updateMgmtTask = (...a: Parameters<typeof updateMgmtTaskGoc>): ReturnType<typeof updateMgmtTaskGoc> => ghiGop(() => updateMgmtTaskGoc(...a));   // Đợt 28a (N437): giao dịch gộp (db.ts)
function updateMgmtTaskGoc(p: Principal, taskId: number, input: {
  progress: string; note?: string | null; reason?: string | null;
  on?: string | null; reviewOn?: string | null;
  /** PR-Ra Q10: người cần hỗ trợ khi Tạm ngưng — một tài khoản (nhóm nhân_vien) hoặc người ngoài. */
  helpUserId?: number | null; helpName?: string | null;
  /** VH-1 (PTA mục 9): `updatedAt` lúc mở panel — lệch → 409 (web cũ không gửi: như cũ). */
  phienBan?: string | null;
  /** PR-10 (K2-02): Hoàn tác ngay trên toast (xong → đang làm) — về nguyên trạng: không dời hạn, không chuông. */
  nhanh?: boolean;
  /** N560 ⑩: dừng việc chính Chuyển lớp thì huỷ luôn các quyết định chưa tới tuần. */
  huyChuyen?: boolean;
}) {
  const conn = db();
  docTruocGhi([() => docTask(taskId), () => coTheCapNhat(p, docTask(taskId))]);
  const t = docTask(taskId);
  kiemPhienBan(t, input.phienBan);

  /* Người được giao cập nhật được việc của mình; người THEO DÕI thì không (mục 8.3). */
  if (!coTheCapNhat(p, t)) {
    throw forbidden('Chỉ người được giao, Head, Quản trị hoặc CX mới cập nhật được công việc này.');
  }
  if (!(TASK_PROGRESS as readonly string[]).includes(input.progress)) {
    throw badRequest('Trạng thái không hợp lệ.');
  }
  /* CV-M2 (N100, chủ SP 01/12): bỏ "Tạm ngưng · xem lại" — chưa xong thì ghi vào Kết quả, việc vẫn mở; việc cũ đang Tạm ngưng giữ (đọc như ghi chú), không đặt mới. */
  if (input.progress === 'paused' && t.progress !== 'paused') throw badRequest('Tạm ngưng đã bỏ — ghi vào Kết quả, việc vẫn mở; xong bấm Hoàn thành.');
  /* N273 c15 (Q7): việc tay không còn Dừng hẳn — chỉ Hoàn tác (`nhanh`) lần "Mở lại" việc đã dừng từ trước (dòng tiến độ cuối từ 'stopped') được dừng lại. */
  if (input.progress === 'stopped' && t.progress !== 'stopped' && viecTayVh(t) && !(input.nhanh
    && (conn.prepare(`SELECT old_value FROM task_history WHERE task_id = ? AND field = 'progress' ORDER BY id DESC LIMIT 1`).get(taskId) as any)?.old_value === 'stopped')) {
    throw badRequest('Việc tay không còn Dừng hẳn — cần thêm thời gian thì sửa hạn, không cần nữa thì Xoá.');
  }
  const needReason = (TASK_PROGRESS_NEEDS_REASON as readonly string[]).includes(input.progress);
  const reason = chuTuDo(input.reason, 'Lý do', 2000) ?? '';   // PR-Dọn (Q4, quét #24)
  chuTuDo(input.note, 'Ghi chú', TRAN_CHU_DAI);
  if (needReason && !reason) {
    throw badRequest(
      `"${TASK_PROGRESS_LABEL[input.progress as TaskProgress]}" phải ghi lý do — `
      + 'một việc tự nhiên im lặng mà không ai biết vì sao là thứ vài tháng sau không ai giải thích được.',
    );
  }
  const on = input.on ?? demoToday();
  if (!isIsoDate(on)) throw badRequest('Ngày cập nhật không hợp lệ.');
  if (on > demoToday()) throw badRequest('Không ghi được ngày cập nhật ở tương lai.');

  /* PR-Ra Q10: TẠM NGƯNG bắt buộc BA Ý — lý do (đã kiểm ở trên), người cần hỗ trợ, ngày xem lại. */
  let helpUserId: number | null = null;
  let helpName: string | null = null;
  if (input.progress === 'paused') {
    helpUserId = input.helpUserId ?? null;
    helpName = chuTuDo(input.helpName, 'Cần ai hỗ trợ', 120);
    if (!helpUserId && !helpName) throw badRequest('Tạm ngưng phải ghi cần ai hỗ trợ.');
    if (helpUserId) {
      kiemNguoi('Người cần hỗ trợ', helpUserId);
      helpName = null;   // một trong hai — có tài khoản thì không lưu thêm tên gõ tay.
    }
    if (!input.reviewOn || !isIsoDate(input.reviewOn) || input.reviewOn < on) {
      throw badRequest('Tạm ngưng phải có ngày xem lại (từ ngày cập nhật trở đi).');
    }
  }

  /*
   * CHA-CON (chủ SP 30/11): HOÀN THÀNH cha và con ĐỘC LẬP — cha xong chỉ cập nhật cha; con còn mở giữ người nhận, hạn, trạng thái, lịch sử, chỗ ở "Của tôi"
   * (panel / bảng / Đang theo dõi hiện "Hoàn thành · còn n việc con", `nhanTienDoVh`). Không hỏi gì.
   * DỪNG HẲN (N86, chủ SP 30/11): hỏi MỘT câu, đồng ý = khép luôn mọi việc con / cháu còn mở (cả cây).
   */
  let khepCon = false;
  if (input.progress === 'stopped') {
    const openSubs = conn
      .prepare(`${CAY_VH('?1')} SELECT t.title FROM cay_ JOIN tasks t ON t.id = cay_.id WHERE t.progress NOT IN ('done','stopped') ORDER BY t.id`)
      .all(taskId) as any[];   // rà #2366 (1): cả cây con / cháu
    /* Đợt 63d (N167): bước chưa xong của tuyến Chuyển lớp / Đổi GV cũng là việc con. */
    const tenCon = [...openSubs.map((s) => s.title), ...(coTuyenDung(t.tuyen_loai) ? [...viecMoCuaTuyen([tuyenCua(t.tuyen_loai, t.tuyen_khoa)]).values()].flatMap((x) => x.ten) : [])];
    /* RKC-3b (chủ SP 07/11 "không chặn cứng"): hỏi MỘT câu nêu việc con; đồng ý = khép luôn việc con cùng tiến độ (nhật ký từng việc con). Hoàn tác "Mở lại" về như trước: không hỏi. */
    if (tenCon.length > 0) {
      if (!input.nhanh) canXacNhan('Còn {n} việc con chưa khép ({ds}) — khép luôn các việc con rồi lưu?', { n: tenCon.length, ds: tenViecConMo(tenCon) }, 'Khép cả việc con');
      khepCon = true;
    }
  }

  docKhiMo([() => ensurePeriod(on)]);
  return tx(() => {
    ghiLamThay(p, t);
    const before = t.progress;
    /* N560 ⑩: Hoàn tác "Mở lại" thì huỷ lại đúng các quyết định lần Mở lại vừa trả. */
    const chuyen = t.tuyen_loai !== 'chuyen_lop' ? [] : input.progress === 'stopped' ? (input.nhanh ? lenhDaTraCung(taskId) : input.huyChuyen ? lenhHuyDuoc(p, t) : [])
      : before === 'stopped' && !closed(input.progress) ? lenhDaHuyCung(taskId) : [];
    /* VH-1: so-và-đổi theo lần sửa đã đọc — hai người lưu cùng lúc: người sau 409. */
    if (!conn
      .prepare(
        `UPDATE tasks SET progress = ?, stop_reason = ?, review_on = ?,
                help_user_id = ?, help_name = ?, completed_at = ?, updated_at = ? WHERE id = ? AND updated_at IS ?`,
      )
      .run(input.progress, needReason ? reason : null,
           input.progress === 'paused' ? (input.reviewOn ?? null) : null,
           input.progress === 'paused' ? helpUserId : null,
           input.progress === 'paused' ? helpName : null,
           input.progress === 'done' ? on : null, lucMoi(t.updated_at), taskId, t.updated_at ?? null).changes) {
      throw conflict('Công việc vừa được người khác cập nhật — mở lại để xem.');
    }
    const note = [reason || null, (input.note ?? '').trim() || null].filter(Boolean).join(' — ') || null;
    const uid = Number(conn
      .prepare(
        `INSERT INTO task_updates (task_id, period_id, progress, note, actor_user_id, updated_on, created_at)
         VALUES (?,?,?,?,?,?,?)`,
      )
      .run(taskId, ensurePeriod(on).id, input.progress, note, p.userId, on, nowIso()).lastInsertRowid);
    conn
      .prepare(
        `INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at)
         VALUES (?, 'progress', ?, ?, ?, ?)`,
      )
      .run(taskId, before, input.progress, p.userId, nowIso());
    /* RKC-3b: khép luôn việc con còn mở cùng tiến độ của việc cha (đã hỏi) — mỗi việc con một dòng tiến độ + lịch sử. */
    if (khepCon) {
      for (const s of conn.prepare(`${CAY_VH('?1')} SELECT t.id, t.title, t.progress, t.updated_at FROM cay_ JOIN tasks t ON t.id = cay_.id WHERE t.progress NOT IN ('done','stopped')`).all(taskId) as any[]) {
        conn.prepare(`UPDATE tasks SET progress = ?, stop_reason = ?, completed_at = NULL, updated_at = ? WHERE id = ?`)
          .run(input.progress, reason || 'Việc chính dừng hẳn', lucMoi(s.updated_at), s.id);
        conn.prepare(`INSERT INTO task_updates (task_id, period_id, progress, note, actor_user_id, updated_on, created_at) VALUES (?,?,?,?,?,?,?)`)
          .run(s.id, ensurePeriod(on).id, input.progress, 'Khép cùng việc chính', p.userId, on, nowIso());
        conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', ?, ?, ?, ?)`)
          .run(s.id, s.progress, input.progress, p.userId, nowIso());
        bao(s, p.userId, 'dung', 'Khép cùng việc chính', uid);   // PTA (nhỏ): người phụ trách việc con biết
      }
    }
    /* VH-1 (N59): chuông "Cập nhật" — xong / dừng hẳn / tiến độ. */
    const suKien: SuKien = input.progress === 'done' ? 'xong' : input.progress === 'stopped' ? 'dung' : 'tien_do';
    /* Chủ SP 09/12 trưa: BỎ hoàn thành (đã xong / dừng → đang làm) — hạn đã qua → hôm nay + 3 (lịch sử hạn) · chuông "A đã bỏ hoàn thành". */
    /* PR-47 (e, K5): việc con / cháu vừa "Khép cùng việc chính" (dòng tiến độ cuối) → về tiến độ trước đó, cùng lịch sử. Một câu đọc cả cây. Đợt 63d (N167): cả Mở lại, và các bước của tuyến.
       ponytail: việc con đã đổi tiếp sau đó thì không mở lại. */
    const moLai = [taskId];
    if (before === 'stopped' && !closed(input.progress)) {
      for (const s of conn.prepare(`${CAY_VH('?1')} SELECT t.id, t.updated_at,
          (SELECT h.old_value FROM task_history h WHERE h.task_id = t.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1) AS cu,
          (SELECT u.note FROM task_updates u WHERE u.task_id = t.id ORDER BY u.id DESC LIMIT 1) AS ghi
        FROM cay_ JOIN tasks t ON t.id = cay_.id WHERE t.progress = ?2`).all(taskId, before) as any[]) {
        if (s.ghi !== 'Khép cùng việc chính' || !s.cu || closed(s.cu)) continue;
        moLai.push(s.id);
        conn.prepare(`UPDATE tasks SET progress = ?, stop_reason = NULL, updated_at = ? WHERE id = ?`).run(s.cu, lucMoi(s.updated_at), s.id);
        conn.prepare(`INSERT INTO task_updates (task_id, period_id, progress, note, actor_user_id, updated_on, created_at) VALUES (?,?,?,?,?,?,?)`)
          .run(s.id, ensurePeriod(on).id, s.cu, input.nhanh ? 'Hoàn tác cùng việc chính' : 'Mở lại cùng việc chính', p.userId, on, nowIso());
        conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'progress', ?, ?, ?, ?)`)
          .run(s.id, before, s.cu, p.userId, nowIso());
      }
      moLaiTuyen(p, t, chuyen);
      traChuyenCung(p, t, chuyen, input.nhanh === true);
    }
    /* Tin "Dừng hẳn" của lần dừng gần nhất (khoá `gv:van_hanh:{việc}:dung:{dòng tiến độ}` — việc con khép cùng dùng dòng của việc chính). */
    const lanDung = before === 'stopped' ? (conn.prepare(`SELECT MAX(id) AS k FROM task_updates WHERE task_id = ? AND progress = 'stopped'`).get(taskId) as { k: number | null }).k : null;
    const tinDung = JSON.stringify(lanDung ? moLai.map((x) => `gv:van_hanh:${x}:dung:${lanDung}`) : []);
    if (closed(before) && !closed(input.progress) && input.nhanh) {
      /* PR-10: Hoàn tác nhanh — lịch sử tiến độ đã ghi; không dời hạn, không chuông.
         Việc con vừa khép cùng đã mở lại ở trên. */
      /* K5: rút tin "Dừng hẳn" của lần dừng vừa Hoàn tác. */
      if (lanDung) conn.prepare(`DELETE FROM notifications WHERE dedup_key IN (${DS_JSON})`).run(tinDung);
      if (before === 'done') goTin([taskId], 'xong', true);   // Đợt 61 ý 60: cả việc giao tay
    }
    else if (closed(before) && !closed(input.progress)) {
      if (quaHanVh(t, demoToday())) {
        const hanMoi = addDays(demoToday(), 3);
        conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(hanMoi, taskId);
        conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'due_date', ?, ?, NULL, ?, ?)`)
          .run(taskId, hanKemGio(t.due_date, gioHan('van_hanh', taskId, t.due_date)), hanMoi, p.userId, nowIso());
      }
      if (before === 'done') goTin([taskId], 'xong', true);   // N298 ④: tin Xong chưa đọc không còn đúng
      /* Đợt 66a: việc chính Chuyển lớp, Đổi GV: tin "Dừng hẳn" chưa đọc không còn đúng → gỡ; ai đã đọc tin đó thì nhận tin "mở lại" như người phụ trách. Việc tay giữ như cũ (N272 a4). */
      const goDung = !!lanDung && coTuyenDung(t.tuyen_loai);
      const daDoc = !goDung ? [] : (conn.prepare(`SELECT DISTINCT user_id AS u FROM notifications WHERE read_at IS NOT NULL AND dedup_key IN (${DS_JSON})`).all(tinDung) as { u: number }[]).map((r) => r.u);
      if (goDung) conn.prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key IN (${DS_JSON})`).run(tinDung);
      baoSuaVh(t, p, 'mở lại', daDoc.filter((u) => laHieuLuc(u, t.branch_id ?? null)));   // N273 c16: "Bỏ hoàn thành" → "Mở lại" (cả việc Dừng hẳn, N272 a4)
    /* N272 a4 (K5): Hoàn tác "Mở lại" (`nhanh`, về xong / dừng) — không chuông "Xong" / "Dừng hẳn" lần hai.
       N273 c8 (agent bấm thử): về NGUYÊN TRẠNG — lần Mở lại vừa dời hạn (dòng lịch sử hạn ngay sau dòng mở) thì trả hạn cũ, ngày xong cũ; rút "mở lại" khỏi chuông. */
    } else if (input.nhanh && closed(input.progress) && !closed(before)) {
      const [, han, mo] = conn.prepare(`SELECT id, field, old_value, new_value FROM task_history WHERE task_id = ? AND field NOT IN ('title', 'note') ORDER BY id DESC LIMIT 3`).all(taskId) as any[];
      const lanMo = [han, mo].find((h) => h?.field === 'progress' && closed(h.old_value)) ?? null;
      if (han?.field === 'due_date' && mo === lanMo) {
        conn.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(han.old_value?.slice(0, 10) ?? null, taskId);   // lịch sử có thể mang giờ (N326); giờ cũ còn ở `viec_han_gio`, ngày về là giờ về
        conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'due_date', ?, ?, NULL, ?, ?)`)
          .run(taskId, han.new_value, han.old_value, p.userId, nowIso());
      }
      if (lanMo && input.progress === 'done') conn.prepare(`UPDATE tasks SET completed_at = COALESCE((SELECT updated_on FROM task_updates
          WHERE task_id = ?1 AND progress = 'done' AND id < ?2 ORDER BY id DESC LIMIT 1), completed_at) WHERE id = ?1`).run(taskId, uid);
      if (lanMo) thuSuaXong({ loai: 'van_hanh', id: taskId, tieuDe: t.title } as any, p, 'mở lại');
      /* N298 ④: "Mở lại" việc chính đã gỡ tin Xong (Đợt 66a: cả Dừng hẳn của Chuyển lớp, Đổi GV) chưa đọc → Hoàn tác báo lại đúng người vừa mất tin (trừ người đã Hoàn thành / dừng). */
      if (lanMo && (input.progress === 'done' || coTuyenDung(t.tuyen_loai))) {
        /* Đợt 61 ý 60: việc giao tay như việc chính; chữ và người nhận như lần xong đầu. Việc chính đã xong thì người giữ nó đã nhận tin của việc chính. */
        const lam = conn.prepare(`SELECT h.actor_user_id AS u, u.full_name AS ten, (SELECT assignee_user_id FROM tasks WHERE id = ?3 AND progress != 'done') AS cha FROM task_history h LEFT JOIN users u ON u.id = h.actor_user_id
          WHERE h.task_id = ?1 AND h.field = 'progress' AND h.new_value = ?4 AND h.id < ?2 ORDER BY h.id DESC LIMIT 1`).get(taskId, lanMo.id, t.parent_task_id ?? null, input.progress) as { u: number | null; ten: string | null; cha: number | null } | undefined;
        const con = conn.prepare('SELECT user_id AS u FROM notifications WHERE dedup_key >= ? AND dedup_key < ?').all(`gv:van_hanh:${taskId}:${suKien}:`, `gv:van_hanh:${taskId}:${suKien};`) as { u: number }[], xong = suKien === 'xong';
        bao(t, p.userId, suKien, xong ? null : [TASK_PROGRESS_LABEL.stopped, note].filter(Boolean).join(' · '), uid, xong && lam?.ten ? `${lam.ten} đã xong` : undefined, [xong ? lam?.cha ?? null : null], [lam?.u ?? null, ...con.map((r) => r.u)]);
      }
    /* N269 ② (chủ SP 18/12): chuông "Xong" ghi ai làm — "A đã xong · việc" (web tách nhãn Xong + người, `truongTin`). */
    } else bao(t, p.userId, suKien, [TASK_PROGRESS_LABEL[input.progress as TaskProgress], note].filter(Boolean).join(' · '), uid, suKien === 'xong' ? `${p.fullName ?? 'Ai đó'} đã xong` : undefined,
      /* N273 c3: việc con xong → người giữ việc chính */ suKien === 'xong' && t.parent_task_id ? [(conn.prepare('SELECT assignee_user_id AS u FROM tasks WHERE id = ?').get(t.parent_task_id) as any)?.u ?? null] : []);
    if (input.progress === 'stopped') dungTuyen(p, t);   // sau tin: người giữ bước vẫn là người theo dõi việc chính, mỗi người một tin
    /* N569: Chuyển lớp, Đổi GV có việc con giao tay (Admin, GVCN lớp mới): người giữ nó đã có tin "Dừng hẳn" của việc chính thì thôi tin của việc con. */
    if (khepCon && coTuyenDung(t.tuyen_loai)) conn.prepare(`DELETE FROM notifications WHERE dedup_key IN (SELECT 'gv:van_hanh:' || id || ':dung:' || ?1 FROM tasks WHERE parent_task_id = ?2) AND user_id IN (SELECT user_id FROM notifications WHERE dedup_key = 'gv:van_hanh:' || ?2 || ':dung:' || ?1)`).run(String(uid), String(taskId));
    if (input.progress === 'stopped') huyChuyenCung(p, t, chuyen, reason || null, `gv:van_hanh:${taskId}:dung:${uid}`);
    /* S3 D1: việc con giao tay cuối xong → việc chính tự xong (N284: không mở lại). N295 ㉑ · N298 ③: ai nhận tin Xong của việc chính (phụ trách, theo dõi) thì tin đó thay tin việc con — mỗi người MỘT tin. */
    if (dongBoViecChinh({ task: [taskId] , boi: p.userId }).includes(t.parent_task_id)) {
      const dau = `gv:van_hanh:${t.parent_task_id}:xong`;
      conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?1 AND EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = notifications.user_id AND n.id > notifications.id AND n.dedup_key >= ?2 AND n.dedup_key < ?3)`)
        .run(`gv:van_hanh:${taskId}:xong:${uid}`, `${dau}:`, `${dau};`);
    }
    if (t.cha_loai === 'sos' && closed(before) && !closed(input.progress)) goTinTuXongSos({ luot: t.cha_id });
    return mgmtTaskDetail(p, taskId);
  });
}

/**
 * Sửa phần mô tả của một công việc: tên, người, hạn, nhóm, người theo dõi, lặp lại. Không đụng vào tiến độ.
 * VH-1 (N59): Head / Quản trị / CX sửa mọi trường; người phụ trách + người giao (người tạo) chỉ HẠN (lý do tuỳ chọn) và NGƯỜI THEO DÕI.
 */
export const editMgmtTask = (...a: Parameters<typeof suaViecVh>): ReturnType<typeof suaViecVh> => ghiGop(() => suaViecVh(...a));   // Đợt 28d (N456): giao dịch gộp (db.ts)
function suaViecVh(p: Principal, taskId: number, patch: {
  title?: string; group?: string | null; groupId?: number | null; branchId?: number | null;
  assigneeUserId?: number | null; watcherUserId?: number | null;
  assigneeName?: string | null;
  due?: string | null; /** N326: giờ của hạn + giờ đang thấy (lệch → 409). */ gio?: unknown; gioCu?: unknown; note?: string | null;
  /** Lý do dời hạn — TUỲ CHỌN (VH-1: Head cũng không còn bắt), tối đa 200 ký tự, ghi vào lịch sử hạn. */
  lyDoDoiHan?: string | null;
  /** VH-1: thay cả danh sách người theo dõi. */
  theoDoiIds?: number[];
  /** VH-1: đặt / đổi / bỏ (null) lặp lại — chỉ việc gốc. */
  lap?: unknown;
  /** VH-1 (PTA mục 9): `updatedAt` lúc mở form — lệch → 409. */
  phienBan?: string | null;
  /** VH-1b (N62): hạng mục (null = tab Vận hành) · lớp · học viên liên quan (thay cả danh sách). */
  hangMuc?: unknown; classId?: unknown; studentIds?: unknown;
  /** VH-2: Trong kỳ │ Dài hạn (chỉ việc gốc; Head / Quản trị / CX). */
  taskType?: unknown;
  /** A2-04 / A2-09: `true` = Hoàn tác lần đổi người gần nhất (panel, 10 giây) — đảo bản ghi, không đổi lần nữa. Web cũ gửi lại người cũ: vẫn chạy như trước. */
  hoanTacGiao?: unknown;
}, o: { /** PR-03: lần đổi hạn đến từ đề nghị hạn (Duyệt / Hoàn tác duyệt) — thẻ do hộp tự chốt, không đóng ở đây. */ tuDeNghi?: number; /** Người đã có tin riêng cho lần đổi này. */ boQua?: readonly (number | null)[] } = {}) {
  const conn = db();
  const t = docTask(taskId);
  kiemPhienBan(t, patch.phienBan);
  if (patch.hoanTacGiao === true) return hoanTacGiaoVh(p, t);
  const quanLyVh = coQuyenViec(p, t);
  if (!quanLyVh) docTruocGhi([() => laNguoiGiaoVh(p, t), () => suaViecCha(p, t), () => !(viecTayVh(t) && laNguoiGiaoVh(p, t)) && laNguoiChuyenVh(p, t),
    () => (t.assignee_user_id === p.userId || t.created_by === p.userId) && laHieuLuc(p.userId)]);
  /* N226 (mục 8): người giao = người tạo (còn hiệu lực) sửa như quản lý (hạn, lặp, Liên quan, Hạng mục · Loại việc); đổi chi nhánh vẫn cần quản lý chi nhánh mới (dưới). */
  const nguoiGiao = !quanLyVh && viecTayVh(t) && laNguoiGiaoVh(p, t);
  /* TUYEN-1 (PTA rà #2261 P1): người giữ việc cha (không quản lý Vận hành) chỉ sửa trường trong danh sách trắng. N167 → N226: người CHUYỂN gần nhất — cùng danh sách trừ hạn. */
  /* Rà #2947 S3: người tạo việc MÁY (khung tuyến, việc con của khung, kết luận FT) giữ đường danh sách trắng như trước N226 — không lặp / Liên quan. */
  const giuChaThat = !quanLyVh && !nguoiGiao && (suaViecCha(p, t) || (!viecTayVh(t) && laNguoiGiaoVh(p, t)));
  const nguoiChuyen = !quanLyVh && !nguoiGiao && !giuChaThat && laNguoiChuyenVh(p, t);
  const giuCha = giuChaThat || nguoiChuyen;
  if (giuCha) {
    const duoc = nguoiChuyen ? TRUONG_GIU_CHA.filter((k) => !['due', 'gio', 'gioCu', 'lyDoDoiHan'].includes(k)) : TRUONG_GIU_CHA;
    const ngoai = Object.keys(patch).filter((k) => !duoc.includes(k) && (patch as any)[k] !== undefined);
    if (ngoai.length) throw forbidden(nguoiChuyen ? 'Người chuyển việc chỉ sửa tên, mô tả, người phụ trách, người theo dõi — hạn do người giao đổi.' : 'Người phụ trách việc chính chỉ sửa tên, mô tả, hạn, người phụ trách, người theo dõi.');
  }
  const quanLy = quanLyVh || nguoiGiao || giuCha;
  const docKhoaCu = () => (t.group_id ? conn.prepare('SELECT khoa, branch_id FROM task_groups WHERE id = ?').get(t.group_id) as any : null);
  const docHvCua = (id: number) => (conn.prepare('SELECT student_id FROM task_students WHERE task_id = ? AND case_id IS NULL').all(id) as any[]).map((r) => r.student_id as number);
  const docCuHv = () => docHvCua(taskId);
  const docTdLuu = () => (conn.prepare(`SELECT user_id FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? ORDER BY id`).all(taskId) as any[]).map((r) => r.user_id as number);
  const conViec = !!(t.parent_task_id || t.cha_loai);   // việc con (Vận hành hoặc của việc Ý thức): không loại / nhóm / hạng mục / chi nhánh / lặp riêng
  /* N119 ① (PTA chốt 02/12): người ĐƯỢC GIAO chuyển việc cho người nhận hợp lệ (`kiemNguoiVh`) — tự vào theo dõi (như người giao N58), lịch sử + Hoàn tác như đổi người. */
  const laPhuTrach = !quanLy && nhuPhuTrach(p, t);   // + Lead BPXL làm thay (N554)
  const chuyenViec = laPhuTrach && patch.assigneeUserId !== undefined;
  if (chuyenViec && !patch.assigneeUserId) throw badRequest('Chọn người nhận việc.');
  if (!quanLy) {
    const duoc = laPhuTrach || laNguoiGiaoVh(p, t);   // PTA mục 7
    /* N167: người phụ trách sửa tên, mô tả việc của mình (+ hạn, theo dõi, chuyển việc như cũ). */
    const ngoai = Object.keys(patch).filter((k) => !['title', 'note', 'due', 'gio', 'gioCu', 'lyDoDoiHan', 'theoDoiIds', 'phienBan', ...(chuyenViec ? ['assigneeUserId'] : [])].includes(k) && (patch as any)[k] !== undefined);
    if (!duoc || ngoai.length) throw forbidden(duoc ? 'Người phụ trách chỉ sửa được tên, mô tả, hạn, người theo dõi và chuyển việc cho người khác.' : 'Chỉ Head, Quản trị hoặc CX mới sửa được công việc vận hành.');
  }

  const sets: string[] = [];
  const params: unknown[] = [];
  const put = (col: string, v: unknown) => { sets.push(`${col} = ?`); params.push(v); };
  const historyRows: { field: string; oldValue: string | null; newValue: string | null; reason: string | null }[] = [];

  /* N226: bỏ ghi `task_type` từ API (Trong kỳ / Dài hạn không còn trên form) — web cũ gửi `taskType` thì bỏ qua. */
  if (patch.title !== undefined) {
    const v = chuTuDo(patch.title, 'Tên công việc', 200) ?? '';
    if (!v) throw badRequest('Công việc phải có tên.');
    if (v !== t.title && v !== chuHeThong(t.title as string)) {   // chữ người dùng đang thấy (`chuHeThong`) gửi lại = không đổi
      put('title', v);
      historyRows.push({ field: 'title', oldValue: t.title, newValue: v, reason: null });   // N637
    }
  }
  /* PTA mục 5: đổi chi nhánh — kiểu số / null, phải quản lý được ở chi nhánh MỚI; nhóm riêng của chi nhánh cũ → "Không phân loại"; việc con theo cha. */
  if (patch.branchId !== undefined && patch.branchId !== null && (!Number.isInteger(patch.branchId) || (patch.branchId as number) <= 0)) throw badRequest('Chi nhánh không hợp lệ.');
  const cnMoi: number | null = patch.branchId !== undefined ? patch.branchId ?? null : t.branch_id ?? null;
  const doiCn = cnMoi !== (t.branch_id ?? null);
  if (doiCn) {
    if (conViec) throw badRequest('Việc con theo chi nhánh của việc chính.');
    if (cnMoi !== null && !conn.prepare('SELECT 1 FROM branches WHERE id = ?').get(cnMoi)) throw badRequest('Chi nhánh không hợp lệ.');
    if (!quanLyVanHanh(p, { branchId: cnMoi, anyScope: cnMoi === null })) throw forbidden('Bạn không quản lý chi nhánh mới của công việc.');
    put('branch_id', cnMoi);
  }
  /*
   * Web cũ (trước VH-2) luôn gửi `group` = khoá nhóm đang thấy, mặc định 'curriculum' khi việc không có khoá (Không phân loại / nhóm tự đặt) — gửi đúng giá trị
   * mặc định đó = KHÔNG đổi nhóm. ponytail: web cũ không chuyển được việc không khoá sang "Giáo trình"; hết khi VH-2 gửi `groupId`.
   */
  docTruocGhi([docKhoaCu, ...(patch.due !== undefined || patch.gio !== undefined || patch.gioCu !== undefined ? [gioHanLo] : []), ...idNguoi(patch.assigneeUserId === t.assignee_user_id ? null : patch.assigneeUserId).map((u) => () => laHieuLuc(u))]);
  const khoaCu = docKhoaCu();
  const nhomVao = patch.groupId === undefined && patch.group !== undefined && patch.group === (khoaCu?.khoa ?? 'curriculum') ? { ...patch, group: undefined } : patch;
  /* N226 (6.6): Hạng mục · Loại việc — Loại việc phải thuộc hạng mục (mới); đổi hạng mục không gửi loại việc → "Khác" khi loại cũ không thuộc hạng mục mới. */
  if (t.kind !== 'branch_ops' && (patch.hangMuc !== undefined || patch.classId !== undefined || patch.studentIds !== undefined)) {
    throw badRequest('Chỉ việc Vận hành có hạng mục / lớp / học viên liên quan.');
  }
  const hangMuc = conViec ? undefined : docHangMuc(patch.hangMuc);
  const hmMoi = hangMuc !== undefined ? hangMuc : t.hang_muc ? chuanHangMuc(t.hang_muc) : null;
  let groupId = conViec ? undefined : nhomChoViec(nhomVao, cnMoi, t.group_id ?? null, hmMoi);
  if (doiCn && groupId === undefined && khoaCu?.branch_id != null && khoaCu.branch_id !== cnMoi) groupId = null;
  if (hangMuc !== undefined && groupId === undefined && t.group_id
    && hmCua(conn.prepare('SELECT hang_muc FROM task_groups WHERE id = ?').get(t.group_id) as any) !== hmMoi) groupId = null;
  /* N226 (L-VT6): việc máy tự sinh (khung tuyến) — chip chỉ đọc. */
  if (t.tuyen_loai && ((hangMuc !== undefined && hangMuc !== (t.hang_muc ?? null)) || (groupId !== undefined && groupId !== (t.group_id ?? null)))) {
    throw badRequest('Việc hệ thống tự sinh không đổi hạng mục.');
  }
  if (groupId !== undefined && groupId !== (t.group_id ?? null)) {
    historyRows.push({ field: 'group_id', oldValue: t.group_id ? String(t.group_id) : null, newValue: groupId ? String(groupId) : null, reason: null });
    put('group_id', groupId);
  }
  /* GIAO-VIEC-CN: chỉ kiểm chi nhánh khi người hoặc chi nhánh ĐỔI — việc cũ đã giao ngoài chi nhánh vẫn sửa tên / hạn được (form gửi lại người cũ). */
  let doiNguoi = false;
  if (patch.assigneeUserId !== undefined) {
    if (doiCn || (patch.assigneeUserId ?? null) !== (t.assignee_user_id ?? null)) kiemNguoiVh('Người phụ trách', patch.assigneeUserId, cnMoi);
    if ((patch.assigneeUserId ?? null) !== (t.assignee_user_id ?? null)) {
      doiNguoi = true;
      historyRows.push({
        field: 'assignee_user_id', oldValue: t.assignee_user_id ? String(t.assignee_user_id) : null,
        newValue: patch.assigneeUserId ? String(patch.assigneeUserId) : null, reason: null,
      });
    }
    put('assignee_user_id', patch.assigneeUserId ?? null);
  }
  if (patch.assigneeUserId !== undefined || patch.assigneeName !== undefined) {
    const uid = patch.assigneeUserId !== undefined ? patch.assigneeUserId : t.assignee_user_id;
    const ten = tenNgoai(uid, patch.assigneeName !== undefined ? patch.assigneeName : t.assignee_name);
    if ((ten ?? null) !== (t.assignee_name ?? null)) {
      historyRows.push({ field: 'assignee_name', oldValue: t.assignee_name ?? null, newValue: ten, reason: null });
    }
    put('assignee_name', ten);
  }
  let doiHan = false;
  const hanMoi = patch.due !== undefined ? patch.due ?? null : t.due_date ?? null;
  if (patch.due && !isIsoDate(patch.due)) throw badRequest('Hạn không hợp lệ.');
  const gioDoi = gioMoiCua('van_hanh', taskId, patch, t.due_date, hanMoi);
  if (patch.due !== undefined || patch.gio !== undefined) {
    /*
     * VH-1 (N59, chủ SP 20/11): lý do dời hạn TUỲ CHỌN cho mọi người (trước PR-Ra Q9: bắt buộc) — lịch sử hạn giữ như cũ (hạn gốc, số lần dời).
     * Quá hạn vẫn tính theo hạn HIỆN TẠI. ĐỔI HẠN CHA KHÔNG DỜI HẠN CON (mục 8.6).
     */
    const ly = chuTuDo(patch.lyDoDoiHan, 'Lý do dời hạn', 200);
    if (hanMoi !== (t.due_date ?? null) || gioDoi.gio !== gioDoi.gioCu) {
      doiHan = true;
      historyRows.push({ field: 'due_date', oldValue: hanKemGio(t.due_date, gioDoi.gioCu), newValue: hanKemGio(hanMoi, gioDoi.gio), reason: t.due_date ? ly : null });
    }
    put('due_date', hanMoi);
  }
  if (doiHan && chiDeNghiHanVh(p, t)) throw forbidden(CHI_DE_NGHI_HAN_VH);   // N119
  /* Qua cửa quyền rồi mới đọc các câu kiểm bên dưới, một lượt. */
  docTruocGhi([docTdLuu, ...(t.kind === 'branch_ops' ? [docCuHv] : []), ...idNguoi(patch.theoDoiIds, patch.watcherUserId).map((u) => () => laHieuLuc(u)),
    ...(patch.classId !== undefined || patch.studentIds !== undefined ? docTruocLienQuan(p, patch.classId ?? t.class_id, patch.studentIds, cnMoi) : [])]);
  /* A2-10: trần 500 chỉ khi chữ đổi — mô tả cũ dài (trần cũ 2000) gửi lại nguyên vẫn lưu được (N35). */
  if (patch.note !== undefined) {
    chuTuDo(patch.note, 'Mô tả việc', TRAN_MO_TA_VH, t.note);
    const moi = (patch.note ?? '').trim() || null, cu = (t.note ?? '').trim() || null;
    put('note', moi);
    if (moi !== cu) historyRows.push({ field: 'note', oldValue: cu, newValue: moi, reason: null });   // N637
  }
  /* VH-1b (N62): hạng mục (việc gốc; việc con theo cha — đọc ở trên, N226) · lớp / học viên liên quan. Chuyển chi nhánh: lớp chi nhánh cũ bỏ. */
  /* PTA rà #1936 (6): chỉ việc Vận hành — việc "Giao GV theo lớp + kỹ năng" (teacher_task) giữ lớp / em / Case của luồng đó. */
  if (hangMuc !== undefined && hangMuc !== (t.hang_muc ?? null)) {
    put('hang_muc', hangMuc);
    historyRows.push({ field: 'hang_muc', oldValue: t.hang_muc ?? null, newValue: hangMuc, reason: null });
  }
  /* PTA rà lần 2 #1936 (1): chỉ việc Vận hành có lớp / HV liên quan — việc "Giao GV theo lớp + kỹ năng" đổi chi nhánh giữ nguyên lớp + em như trước. */
  const laVh = t.kind === 'branch_ops';
  /* Lớp cũ còn hợp lệ ở chi nhánh mới? (việc Toàn hệ thống: giữ). */
  const lopCu: number | null = laVh && t.class_id && doiCn && cnMoi !== null && (conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(t.class_id) as any)?.branch_id !== cnMoi ? null : t.class_id ?? null;
  const cuHv = laVh ? docCuHv() : [];
  const lopGui = patch.classId !== undefined ? (patch.classId == null || patch.classId === '' ? null : Number(patch.classId)) : lopCu;
  const lienQuan = patch.classId !== undefined || patch.studentIds !== undefined
    ? docLienQuan(p, lopGui, patch.studentIds ?? [], cnMoi, !doiCn && lopGui === (t.class_id ?? null) ? { classId: t.class_id ?? null, studentIds: cuHv } : undefined) : undefined;
  const lopMoi = lienQuan ? lienQuan.classId : lopCu;
  /* PTA rà #1936 (5): học viên liên quan — gửi danh sách thì thay; đổi chi nhánh / lớp mà không gửi → bỏ em không còn hợp lệ (không lộ tên em chi nhánh cũ). */
  let hvMoi: number[] | undefined = patch.studentIds !== undefined ? lienQuan!.studentIds : undefined;
  if (laVh && hvMoi === undefined && (doiCn || lopMoi !== (t.class_id ?? null))) {
    const giu = hvHopLe(cuHv, lopMoi, cnMoi);
    if (cuHv.some((x) => !giu.has(x))) hvMoi = cuHv.filter((x) => giu.has(x));
  }
  if (lopMoi !== (t.class_id ?? null)) {
    put('class_id', lopMoi);
    historyRows.push({ field: 'class_id', oldValue: t.class_id ? String(t.class_id) : null, newValue: lopMoi ? String(lopMoi) : null, reason: null });
  }
  let lap: LapLai | null | undefined;
  if (patch.lap !== undefined) {
    /* N226 (L-VT5): việc con lặp được (chuỗi riêng); bản kỳ thì đặt ở gốc chuỗi. */
    if (t.lap_goc_id) throw badRequest('Đặt lặp lại ở việc gốc của chuỗi.');
    if (!viecTayVh(t)) throw badRequest('Việc hệ thống tự sinh không đặt lặp lại.');   // rà #2947 S3: không nhân bản việc máy mỗi kỳ
    lap = docLap(patch.lap);
  }
  /* PATCH mang `lap` y như đang có → không đổi gì (không bỏ Dừng lặp, không ghi lịch sử). */
  if (patch.lap !== undefined && (lap ? `${lap.kieu}:${lap.ngay.join(',')}` : null) !== (t.lap_kieu ? `${t.lap_kieu}:${t.lap_ngay}` : null)) {
    put('lap_kieu', lap?.kieu ?? null); put('lap_ngay', lap ? lap.ngay.join(',') : null);
    if (lap && !t.lap_ky) put('lap_ky', demoToday());
    /* PTA mục 8: đổi lịch / bật lại → kỳ kế tính từ hôm nay (không sinh bản cho kỳ đã qua). */
    if (lap) { put('lap_dung_luc', null); put('lap_tu', addDays(demoToday(), -1)); }
    historyRows.push({ field: 'lap', oldValue: t.lap_kieu ? `${t.lap_kieu}:${t.lap_ngay}` : null, newValue: lap ? `${lap.kieu}:${lap.ngay.join(',')}` : null, reason: null });
  }
  const tdLuu = docTdLuu();
  /* PR ① (N167, T1): việc chính — người mặc định (tính khi đọc) là người theo dõi hiện tại; bỏ = một dòng lịch sử "bỏ", thêm lại = lịch sử "thêm" (không dòng). */
  const mdVh = t.tuyen_loai ? macDinhVh(t, conn.prepare(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = 'van_hanh' AND ref_id = ? AND truong = 'theo_doi' ORDER BY id`).all(taskId) as any[])
    : { tat: [], con: [] };
  const tdCu = [...tdLuu, ...mdVh.con.map((x) => x.u).filter((u) => !tdLuu.includes(u))];
  let theoDoi = docTheoDoi(patch.theoDoiIds, cnMoi, tdCu);
  if (chuyenViec && doiNguoi && !(theoDoi ?? tdCu).includes(p.userId)) theoDoi = [...(theoDoi ?? tdCu), p.userId];   // N119 ①: người chuyển việc theo dõi tiếp
  /*
   * Web cũ (trước VH-2) luôn gửi MỘT `watcherUserId` (id | null) = người đang thấy (`watcherCu`) — không gửi `theoDoiIds` thì THAY đúng người đó
   * (null = bỏ), giữ những người theo dõi khác.
   */
  if (theoDoi === undefined && 'watcherUserId' in patch) {
    const cu = tdCu.find((u) => u !== t.created_by) ?? null;
    const moi = patch.watcherUserId ? Number(patch.watcherUserId) : null;
    if (moi !== cu) {
      if (moi && !tdCu.includes(moi)) kiemNguoiVh('Người theo dõi', moi, cnMoi);
      theoDoi = [...tdCu.filter((u) => u !== cu), ...(moi && !tdCu.includes(moi) ? [moi] : [])];
    }
  }
  const doiHv = hvMoi !== undefined;
  if (!sets.length && theoDoi === undefined && !doiHv) return mgmtTaskDetail(p, taskId);

  /* A2-04 / A2-09: đổi người ghi bản đảo — dòng việc (trước) + người theo dõi / tin "Cập nhật" vừa thêm; Hoàn tác trả đúng như trước, gỡ tin. */
  /* Chỉ lần đổi CHỈ người phụ trách (hộp Đổi người ở panel) — form Sửa đổi nhiều trường không có Hoàn tác này. */
  const chiDoiNguoi = doiNguoi && Object.entries(patch).every(([k, v]) => v === undefined || ['assigneeUserId', 'assigneeName', 'phienBan'].includes(k));
  const dao = chiDoiNguoi ? new GhiDao(conn) : null;
  const chinh = chinhCuaVh(t.parent_task_id, t.cha_loai, t.cha_id);
  /* Bảng theo dõi dòng mới, từ trong ra ngoài. Tin "Cập nhật" của việc: khoảng khoá `gv:van_hanh:{id}:…` theo chỉ mục `dedup_key` (không quét bảng). */
  const them = [...[...chinh, null].flatMap((c) => [
    ...(c ? [] : [{ bang: 'notifications', dk: 'dedup_key >= ? AND dedup_key < ?', args: [`gv:van_hanh:${taskId}:`, `gv:van_hanh:${taskId};`], k: 'them' as const }]),
    ...['viec_giao_lan', 'viec_theo_doi'].map((bang) => ({ bang, dk: 'loai = ? AND ref_id = ?', args: [c?.loai ?? 'van_hanh', c?.id ?? taskId], k: 'them' as const }))])];
  const uMoi = patch.assigneeUserId ?? null;
  /* Đợt 28d: câu đọc sau khi giữ khoá ghi — gửi cùng `BEGIN`. */
  docKhiMo([...(dao ? dao.cauCho([{ bang: 'tasks', dk: 'id = ?', args: [taskId], k: 'sua' }, ...them]) : []), ...(doiNguoi ? [() => tenCua(uMoi)] : []),
    ...(doiNguoi && uMoi && chinh.some((c) => c.loai === 'sos') ? [() => laHieuLuc(uMoi), () => chaCuaLuot([chinh[0].id], undefined, { boMoTa: true })] : [])]);
  return tx(() => {
    if (!dao) return ghiSua(null);
    const kq = them.reduce<() => ReturnType<typeof ghiSua>>((f, d) => () => dao.theoDoi(d.bang, d.dk, d.args, f), () => { const x = ghiSua(dao); dao.docChoSau(them); return x; })();
    luuGhiDao(conn, { loai: LOAI_DAO_GIAO, bang: 'tasks', id: taskId, nguoi: p.userId, ghi: dao });
    return kq;
  });
  function ghiSua(dao: GhiDao | null) {
    const luc = lucMoi(t.updated_at);
    ghiLamThay(p, t);
    dao?.sua('tasks', 'id = ?', taskId);
    if (sets.length) {
      sets.push('updated_at = ?'); params.push(luc, taskId, t.updated_at ?? null);
      /* VH-1: so-và-đổi theo lần sửa đã đọc — hai người sửa cùng lúc: người sau 409. */
      if (!conn.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ? AND updated_at IS ?`).run(...params).changes) {
        throw conflict('Công việc vừa được người khác sửa — mở lại để xem.');
      }
    }
    /* PR-03 (K3-02): sửa hạn trực tiếp khi đang có đề nghị hạn chờ → thẻ tự đóng (lý do rõ), chuông "Đề nghị hạn mới" chưa đọc rời — không còn gì để duyệt.
       SQL thẳng (không qua hộp: vòng import); `de_nghi` đã đọc cùng `docTask` (0 câu đọc thêm). */
    if (doiHan && t.de_nghi && o.tuDeNghi == null) {
      const yc = JSON.parse(t.de_nghi).id as number;
      conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = 'Hạn đã được sửa trực tiếp', nguoi_duyet = ?, xu_ly_luc = ? WHERE id = ? AND trang_thai = 'cho'`)
        .run(p.userId, nowIso(), yc);
      conn.prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(`de-nghi-han:${yc}`);
    }
    for (const h of historyRows) {
      conn.prepare(
        `INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at)
         VALUES (?,?,?,?,?,?,?)`,
      ).run(taskId, h.field, h.oldValue, h.newValue, h.reason, p.userId, luc);
    }
    if (doiHan) datGioHan('van_hanh', taskId, hanMoi, gioDoi.gio, p.userId);
    if (doiHv) ghiHocVien(taskId, hvMoi!);
    /* Nhóm / chi nhánh của việc con theo việc cha — CHA-CON: mọi tầng (cây con). */
    if (!t.parent_task_id && (doiCn || (groupId !== undefined && groupId !== (t.group_id ?? null)))) {
      conn.prepare(`UPDATE tasks SET group_id = ?1, branch_id = ?2 WHERE id IN (${CAY_VH('?3')} SELECT id FROM cay_)`).run(groupId !== undefined ? groupId : t.group_id ?? null, cnMoi, taskId);
      /* PTA rà lần 2 #1936 (2): việc con ở chi nhánh mới — lớp / HV riêng của việc con không còn hợp lệ thì bỏ (không lộ mã lớp / tên em chi nhánh cũ). */
      if (doiCn && laVh && cnMoi !== null) {
        const ds = conn.prepare(`${CAY_VH('?1')} SELECT t.id, t.class_id, c.branch_id AS lop_cn FROM cay_ JOIN tasks t ON t.id = cay_.id LEFT JOIN classes c ON c.id = t.class_id`).all(taskId) as any[];
        const lopCua = (c: any): number | null => (c.class_id && c.lop_cn === cnMoi ? c.class_id : null);
        docTruocGhi(ds.map((c) => () => hvHopLe(docHvCua(c.id), lopCua(c), cnMoi)));
        for (const c of ds) {
          const lop = lopCua(c);
          if (lop !== (c.class_id ?? null)) conn.prepare('UPDATE tasks SET class_id = NULL WHERE id = ?').run(c.id);
          const hv = docHvCua(c.id);
          const giu = hvHopLe(hv, lop, cnMoi);
          if (hv.some((x) => !giu.has(x))) ghiHocVien(c.id, hv.filter((x) => giu.has(x)));
        }
      }
    }
    /* Người theo dõi: thay cả danh sách (bớt / thêm có lịch sử `viec_giao_lan`). */
    if (theoDoi !== undefined) {
      const ds = theoDoi;
      for (const u of tdCu.filter((u) => !ds.includes(u))) {
        if (tdLuu.includes(u)) conn.prepare(`DELETE FROM viec_theo_doi WHERE loai = 'van_hanh' AND ref_id = ? AND user_id = ?`).run(taskId, u);
        ghiLan('van_hanh', taskId, 'theo_doi', u, null, p.userId);
      }
      const vao = ds.filter((u) => !tdCu.includes(u)).map((u) => ({ u, chen: mdVh.tat.some((x) => x.u === u) ? null : chenTheoDoi('van_hanh', taskId, [u], 'tay', p.userId, cnMoi) }));
      for (const { u, chen } of vao) if (!chen || chen.some((r) => r.changes)) ghiLan('van_hanh', taskId, 'theo_doi', null, u, p.userId);
    }
    const nk = ghiNhatKy({ actorUserId: p.userId, action: 'mgmt_task.edit', entityType: 'task', entityId: taskId, entityLabel: t.title,
      before: { assignee: t.assignee_user_id, due: t.due_date, group: t.group_id }, after: { assignee: patch.assigneeUserId, due: patch.due, group: groupId } });
    if (doiNguoi) {
      /* N58: người giao + người phụ trách trước theo dõi tiếp (người trước nhận tin "chuyển sang …" qua dòng theo dõi). */
      chenTheoDoi('van_hanh', taskId, [p.userId, t.assignee_user_id].filter((u) => u && u !== uMoi), 'tay', p.userId, cnMoi);
      if (uMoi) themTheoDoiChinh(chinh, uMoi, p.userId, luc);   // N287 ④
    }
    /* Mọi câu ghi trên + câu đọc của tin: một lượt. */
    if (historyRows.length || doiHv) docTruocGhi([docTinDoi(`gv:van_hanh:${taskId}`, p.userId), ...docTheoDoiLo('van_hanh', [taskId], false), ...idNguoi(doiNguoi ? t.created_by : null).map((u) => () => laHieuLuc(u)), ...idNguoi(doiNguoi ? t.assignee_user_id : null).map((u) => () => tenCua(u)),
      ...docTenDoi(historyRows, doiHv ? [cuHv, hvMoi!] : null)]);
    /* N637: các ô vừa đổi, MỘT tin. Việc còn mở có người mới thì người đó nhận tin giao việc; người giao và người vừa mất việc (N273 c3, c15) nhận tin báo đổi, kể cả đã bỏ theo dõi. */
    const khoa = Number(nk.lastInsertRowid), muc = mucDoiVh(t, historyRows, doiHv ? [cuHv, hvMoi!] : null), giaoMoi = doiNguoi && !closed(t.progress);
    const baoGiao = doiNguoi && viecTayVh(t) && !quanLyVh && !nguoiGiao && t.created_by && t.created_by !== p.userId && laHieuLuc(t.created_by, t.branch_id ?? null) ? [t.created_by as number] : [];
    const daBao = giaoMoi ? bao({ ...t, title: patch.title ?? t.title }, p.userId, 'giao', `Phụ trách: ${tenCua(uMoi)}`, khoa, t.assignee_user_id ? undefined : 'Việc mới') : null;   // PR-47 ②: chưa có người → lần giao đầu là việc mới
    baoDoiVh(t, p, khoa, muc, doiNguoi ? [...baoGiao, t.assignee_user_id] : [], [...(daBao ?? []), ...(o.boQua ?? [])]);
    return mgmtTaskDetail(p, taskId);
  }
}

/** Tên lớp, tên HV của một lần đổi: mỗi loại một câu. */
const tenTheoId = (sql: string, ids: readonly (string | number | null)[]) =>
  new Map((db().prepare(`${sql} WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids.filter(Boolean).map(Number).sort((a, b) => a - b))) as { id: number; x: string }[]).map((r) => [r.id, r.x]));
const tenLopDoi = (l: { oldValue: string | null; newValue: string | null }) => tenTheoId('SELECT id, code AS x FROM classes', [l.oldValue, l.newValue]);
const tenHvDoi = (hv: [number[], number[]]) => tenTheoId('SELECT id, full_name AS x FROM students', [...new Set(hv.flat())]);
const docTenDoi = (ds: readonly { field: string; oldValue: string | null; newValue: string | null }[], hv: [number[], number[]] | null) =>
  [...ds.filter((h) => h.field === 'class_id').map((l) => () => tenLopDoi(l)), ...(hv ? [() => tenHvDoi(hv)] : [])];
/** Đợt 96 (N637): dòng lịch sử của một lần sửa việc tay → các ô của tin báo. `hv` = HV liên quan trước, sau. Chỉ ô đổi mới tra tên. */
function mucDoiVh(t: any, ds: readonly { field: string; oldValue: string | null; newValue: string | null }[], hv: [number[], number[]] | null): MucDoi[] {
  const o = (f: string) => ds.find((h) => h.field === f), ten = (sql: string, id: string | number | null | undefined) => (id ? (db().prepare(sql).get(Number(id)) as { x: string } | undefined)?.x ?? null : null);
  const muc: MucDoi[] = [], title = o('title'), note = o('note'), han = o('due_date'), ng = o('assignee_user_id'), ngoai = o('assignee_name'), nhom = o('group_id'), hm = o('hang_muc'), lop = o('class_id'), lap = o('lap');
  if (title) muc.push(mucDoi('ten', title.oldValue, title.newValue));
  if (note) muc.push(mucMoTa(note.oldValue, note.newValue));
  if (han) muc.push(mucHan(han.oldValue, han.newValue));
  if (ng || ngoai) {
    const nguoi = (k: 'oldValue' | 'newValue'): [string | null, string | null] => { const id = ng ? ng[k] : t.assignee_user_id, tenNgoai = ngoai ? ngoai[k] : t.assignee_name; return [id ? String(id) : tenNgoai ?? null, id ? tenCua(Number(id)) : tenNgoai ?? null]; };
    const cu = nguoi('oldValue'), moi = nguoi('newValue');
    muc.push(mucDoi('nguoi', cu[0], moi[0], [cu[1], moi[1]]));
  }
  if (nhom || hm) {
    const noi = (k: 'oldValue' | 'newValue'): [string, string] => {
      const g = nhom ? nhom[k] : t.group_id, h = hm ? hm[k] : t.hang_muc ?? null, c = h ? chuanHangMuc(h) : null;
      return [`${c ?? ''}|${g ?? ''}`, g ? ten('SELECT ten AS x FROM task_groups WHERE id = ?', g) ?? '' : nhanMucCv(c ?? 'khac')];
    };
    const cu = noi('oldValue'), moi = noi('newValue');
    muc.push(mucDoi('hang_muc', cu[0], moi[0], [cu[1], moi[1]]));
  }
  if (lop) { const ma = tenLopDoi(lop); muc.push(mucDoi('lop', lop.oldValue, lop.newValue, [ma.get(Number(lop.oldValue)) ?? null, ma.get(Number(lop.newValue)) ?? null])); }
  if (hv) {
    const cu = [...hv[0]].sort((a, b) => a - b), moi = [...hv[1]].sort((a, b) => a - b);
    const tenHv = tenHvDoi(hv);
    const chu = (ids: number[]) => ids.map((i) => tenHv.get(i)).filter(Boolean).join(', ') || null;
    muc.push(mucDoi('hv', cu.join(), moi.join(), [chu(cu), chu(moi)]));
  }
  if (lap) muc.push(mucDoi('lap', lap.oldValue, lap.newValue));
  return muc;
}

/**
 * PR ① (N167): người theo dõi mặc định của việc chính tuyến (`theoDoiViecChinh`, tính khi đọc). `lan` = lịch sử theo dõi CŨ → MỚI; `con` = trừ người đã bỏ (T1).
 * Việc giao tay thường (T4): người giao tự chọn + GĐCN ghi dòng lúc tạo (`gdcnTheoDoi`, L04 PTA 09/12).
 */
function macDinhVh(t: any, lan: readonly { truong: string; cu: string | null; moi: string | null }[]): { tat: NguoiMacDinh[]; con: NguoiMacDinh[] } {
  if (!t.tuyen_loai) return { tat: [], con: [] };
  const tat = theoDoiViecChinh([t]).get(t.id) ?? [];
  const bo = daBoTheoLichSu(lan);
  return { tat, con: tat.filter((x) => !bo(x.u)) };
}

/** N499: chính mình bỏ theo dõi / Hoàn tác ở việc Vận hành — không đòi quyền sửa việc. Không còn quyền xem → `{ ok }`. */
export function tuTheoDoi(p: Principal, taskId: number, them: boolean): ReturnType<typeof mgmtTaskDetail> | { ok: true } {
  const t = docTask(taskId);
  const daDoi = tuTheoDoiVh(p.userId, taskId, them, () => macDinhVh(t, []).tat.some((x) => x.u === p.userId));
  try { return mgmtTaskDetail(p, taskId); } catch (e) { if (!daDoi) throw e; return { ok: true }; }   // người ngoài việc: 403 như khi xem
}
/** N478 câu 20: chọn HV ở ô Liên quan → người theo dõi điền sẵn của việc tay: Head, GĐCN, GVCN, GVBM, TVV của HV (nhiều HV: hợp), trừ người giao. HV người gọi không xem được thì bỏ qua. */
export function goiYTheoDoi(p: Principal, ids: readonly number[]): { id: number; ten: string }[] {
  const ds = [...new Set(ids)].filter((x) => Number.isInteger(x) && x > 0).slice(0, TRAN_HV_LIEN_QUAN).filter((x) => can(boLopCu(p), PERMISSIONS.STUDENT_VIEW, { studentId: x }));
  if (!ds.length) return [];
  const hv = db().prepare(`SELECT s.consultant_user_id AS tvv, ${CN_EM('s.id')} AS cn, (SELECT json_group_array(class_id) FROM (SELECT class_id FROM enrollments WHERE student_id = s.id AND status = 'active' ORDER BY id DESC)) AS lop
      FROM students s WHERE s.id IN (${DS_JSON}) ORDER BY s.id`).all(JSON.stringify(ds)) as { tvv: number | null; cn: number | null; lop: string }[];
  const u = [...new Set(hv.flatMap((h) => { const lop = JSON.parse(h.lop) as number[]; return theoDoiMacDinh({ nhom: 'vi_pham', cn: h.cn, lop, gvcn: gvcnCuaLop(lop[0]), tvv: [h.tvv], tru: [p.userId] }).map((x) => x.u); }))].slice(0, TRAN_THEO_DOI);
  const ten = new Map((db().prepare(`SELECT id, full_name AS ten FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(u)) as { id: number; ten: string }[]).map((r) => [r.id, r.ten]));
  return u.flatMap((id) => (ten.has(id) ? [{ id, ten: ten.get(id)! }] : []));
}

/** N287 ④: việc chính trực tiếp của một việc tay — chỉ loại có danh sách theo dõi riêng (việc tay, việc có khối giao, SOS); loại khác (Case…) → []. */
const chinhCuaVh = (parentId: number | null | undefined, chaLoai: string | null | undefined, chaId: number | null | undefined): Chinh[] => {
  if (chaLoai === 'khoa' && chaId) { const k = khoaCuaId(chaId); return k ? [{ loai: `k:${k.loai}`, id: chaId }] : []; }   // Việc 9: theo dõi dòng nhắc lưu loai `k:{loại}`
  return parentId ? [{ loai: 'van_hanh', id: parentId }] : chaLoai && chaId && (chaLoai === 'sos' || (LOAI_GIAO as readonly string[]).includes(chaLoai)) ? [{ loai: chaLoai as Chinh['loai'], id: chaId }] : [];
};

const LOAI_DAO_GIAO = 'van_hanh.giao';
const HOAN_TAC_GIAO_MS = 60_000;
/**
 * A2-04 / A2-09 (AUDIT-2111): Hoàn tác "Đổi người" (panel) = ĐẢO lần đổi gần nhất, không phải đổi lần nữa: người phụ trách + người theo dõi về đúng như trước
 * (người phụ trách cũ không bị thêm vào Theo dõi) · tin "Đổi người phụ trách" vừa gửi gỡ đi (kết quả không đổi → không tin). Sau đó đã có thay đổi → 409.
 */
function hoanTacGiaoVh(p: Principal, t: any) {
  /* Rà PTA #1954 (4): chỉ lần đổi GẦN NHẤT (đã hoàn tác thì thôi — không đảo tiếp chuỗi lần cũ hơn), của chính người đổi còn hiệu lực, trong 60 giây. */
  const g = db().prepare(`SELECT * FROM ghi_dao WHERE loai = ? AND bang = 'tasks' AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1`).get(LOAI_DAO_GIAO, t.id) as BanGhiDao | undefined;
  if (!g || g.dao_luc) throw conflict('Không có lần đổi người phụ trách nào để hoàn tác.');
  /* N119 ①: người được giao vừa chuyển việc (đã thành người theo dõi) cũng Hoàn tác được — `quyenXem` gồm người theo dõi. */
  if (g.nguoi !== p.userId || !(coQuyenViec(p, t) || quyenXem(p, t).xem) || !laHieuLuc(p.userId, t.branch_id ?? null)) throw forbidden('Chỉ người vừa đổi người phụ trách hoàn tác được.');
  if (Date.now() - Date.parse(g.luc) > HOAN_TAC_GIAO_MS) throw badRequest('Quá thời gian Hoàn tác — đổi lại người phụ trách bằng nút Đổi.');
  /* N405 ⑩: tin của lượt mà người nhận ĐÃ ĐỌC thì ở lại (bỏ khỏi bản đảo), họ nhận thêm tin báo hoàn tác; tin chưa đọc `daoLai` gỡ như cũ. */
  const muc = JSON.parse(g.du_lieu) as { bang: string; truoc: { __r: number }[]; sau: { __r: number }[] }[];
  const tinLuot = muc.find((m) => m.bang === 'notifications'), ds = (tinLuot?.truoc ?? []).map((d) => d.__r);
  const docDaDoc = () => db().prepare('SELECT id, user_id AS u FROM notifications WHERE id IN (SELECT value FROM json_each(?)) AND read_at IS NOT NULL /* mot */').all(JSON.stringify(ds)) as { id: number; u: number }[];
  docKhiMo([docDaDoc, ...cauDaoLai(db(), g)]);
  return tx(() => {
    const daDoc = docDaDoc();
    if (tinLuot && daDoc.length) for (const k of ['truoc', 'sau'] as const) tinLuot[k] = tinLuot[k].filter((d) => !daDoc.some((x) => x.id === d.__r));
    daoLai(db(), daDoc.length ? { ...g, du_lieu: JSON.stringify(muc) } : g, p.userId);
    const sau = docTask(t.id);
    ghiLamThay(p, sau);   // bản đảo vừa gỡ dòng của lần chuyển
    db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?,?,?,?,?,?,?)`)
      .run(t.id, 'assignee_user_id', t.assignee_user_id ? String(t.assignee_user_id) : null, sau.assignee_user_id ? String(sau.assignee_user_id) : null, null, p.userId, nowIso());
    const aid = writeAudit({ actorUserId: p.userId, action: 'mgmt_task.hoan_tac_giao', entityType: 'task', entityId: t.id, entityLabel: t.title,
      before: { assignee: t.assignee_user_id }, after: { assignee: sau.assignee_user_id } });
    const bao1 = (u: number | null, title: string, nhom: 'viec' | 'biet') => { if (u && u !== p.userId && daDoc.some((x) => x.u === u)) notify({ nhom, userId: u, kind: 'giao_viec', title,
      dedupKey: `gv:van_hanh:${t.id}:giao:${aid}:${u}`, duong: duongTinViec('van_hanh', t.id, nhom === 'viec', u), han: nhom === 'viec' ? sau.due_date : null }); };
    bao1(t.assignee_user_id, tinRutViec.hoanTac(tenTin('van_hanh', sau.title)), 'biet');
    bao1(sau.assignee_user_id, tinRutViec.veLai(tenTin('van_hanh', sau.title)), 'viec');
    return mgmtTaskDetail(p, t.id);
  });
}

/** VH-1 (7): quyền tệp đính kèm của việc — xem = người xem được việc; thêm / xoá = người phụ trách · người tạo · Head / Quản trị / CX của chi nhánh. */
export function taskOwnerAccess(taskId: number) {
  const t = docTask(taskId);
  return {
    requireView: (p: Principal) => { if (!quyenXem(p, t).xem) throw forbidden('Công việc này nằm ngoài phạm vi bạn được xem.'); },
    requireEdit: (p: Principal) => {
      const q = quyenXem(p, t);
      if (!q.quanLy && !q.phuTrach && !q.nguoiTao) throw forbidden('Chỉ người phụ trách, người giao, Head, Quản trị hoặc CX thêm / xoá được tệp của công việc.');
    },
  };
}


/**
 * R2 C8 (rà 24/11 — giao nhầm việc chỉ "Dừng hẳn" + lý do, nằm bảng mãi): XOÁ việc vận hành CHƯA CÓ CẬP NHẬT (không `task_updates`, chưa bắt đầu, không việc con,
 * không việc lặp sinh từ nó, không em có PA sinh từ việc) — xoá mềm vào Thùng rác (N28, Khôi phục 30 ngày); web: Hoàn tác ngay sau khi giao + nút Xoá ở panel.
 * Quyền: người tạo (còn hiệu lực ở chi nhánh) · Head / Quản trị / CX của chi nhánh — kiểm TRƯỚC khi ghi. Đã có cập nhật → 400 nói bước tiếp (Dừng hẳn).
 */
/**
 * N273 c16: việc tay quá hạn → MỘT tin "Quá hạn" ngày đầu cho người nhận (Cần làm) + người giao, người theo dõi (Để biết — N273 c3), người còn hiệu lực. Khoá việc + hạn: dời hạn rồi
 * lại quá hạn thì báo lần nữa; đêm lỡ chạy thì đêm sau (hạn hôm kia) vẫn báo. Đã có tin cùng khoá → bỏ qua (`notify` gặp trùng khoá sẽ làm mới tin). Hàm đêm gọi.
 * ponytail: quét việc tay còn mở theo `substr(due_date)` (không chỉ mục hạn) — thêm chỉ mục (progress, due_date) nếu bảng việc lên vài chục nghìn dòng.
 */
export function baoQuaHanViecTay(homNay = demoToday()): number {
  const conn = db();
  const ds = conn.prepare(`SELECT id, title, assignee_user_id AS nhan, created_by AS giao, branch_id AS cn, substr(due_date, 1, 10) AS han, parent_task_id AS cha,
        (SELECT full_name FROM users u_ WHERE u_.id = tasks.assignee_user_id) AS ten_nhan, (SELECT title FROM tasks c WHERE c.id = tasks.parent_task_id) AS ten_cha,
        (SELECT group_concat(t.user_id) FROM viec_theo_doi t WHERE t.loai = 'van_hanh' AND t.ref_id = tasks.id AND t.nguon != 'qua_han' AND ${THEO_DOI_CON('van_hanh', 't', 'tasks.branch_id')}) AS td FROM tasks
      WHERE due_date IS NOT NULL AND substr(due_date, 1, 10) BETWEEN ? AND ? AND progress NOT IN ('done', 'stopped') AND source_type IS NOT 'tuyen' AND tuyen_loai IS NULL`)
    .all(addDays(homNay, -2), addDays(homNay, -1)) as any[];
  type Tin = { u: number; nhom: 'viec' | 'biet'; k: string; ten: string; han: string; id: number; con: string[]; giu: Set<string | null> };
  const gop = new Map<string, Tin>();
  const tin: Tin[] = [];
  for (const t of ds) {
    for (const [u, nhom] of new Map([...[t.giao, ...String(t.td ?? '').split(',')].map((u) => [Number(u), 'biet'] as const), [t.nhan, 'viec'] as const])) {   // một người một tin, người nhận thắng
      if (!u || !laHieuLuc(u, t.cn ?? null)) continue;
      /* PR-64 (đề xuất PTA): việc con quá hạn — người giao / theo dõi nhận MỘT tin gộp vào việc chính (cùng hạn), người nhận việc con vẫn tin riêng. */
      if (nhom === 'biet' && t.cha) {
        const k = `qua-han-vh:${t.cha}:con:${t.han}`, x = gop.get(`${u} ${k}`);
        if (x) { x.con.push(t.title); x.giu.add(t.ten_nhan); }
        else { const y: Tin = { u, nhom, k, ten: t.ten_cha ?? t.title, han: t.han, id: t.cha, con: [t.title], giu: new Set([t.ten_nhan]) }; gop.set(`${u} ${k}`, y); tin.push(y); }
      } else tin.push({ u, nhom, k: `qua-han-vh:${t.id}:${t.han}`, ten: t.title, han: t.han, id: t.id, con: [], giu: new Set([t.ten_nhan]) });
    }
  }
  if (!tin.length) return 0;
  const co = new Set((conn.prepare(`SELECT n.user_id || ' ' || n.dedup_key AS k FROM json_each(?) j JOIN notifications n ON n.user_id = json_extract(j.value, '$.u') AND n.dedup_key = json_extract(j.value, '$.k')`)
    .all(JSON.stringify(tin.map((x) => ({ u: x.u, k: x.k })))) as any[]).map((r) => r.k as string));
  let n = 0;
  for (const x of tin) {
    if (co.has(`${x.u} ${x.k}`)) continue;
    n += 1;
    /* N631: người giao, người theo dõi đọc được ai giữ việc; việc con nhiều người giữ thì không ghi. */
    const [giu] = x.giu, phuTrach = x.nhom === 'biet' && x.giu.size === 1 && giu ? `Phụ trách: ${giu} · ` : '';
    notify({ nhom: x.nhom, userId: x.u, kind: 'qua_han', title: `Quá hạn · ${tenTin('van_hanh', x.ten)}`, body: phuTrach + (x.con.length ? `Việc con: ${x.con.map((c) => tenTin('van_hanh', c)).join(', ')} · hạn ${ngayHan(x.han)}` : `Hạn ${ngayHan(x.han)}`),
      entityType: 'task', entityId: x.id, dedupKey: x.k, duong: `/cong-viec?viec=mgmt:${x.id}`, han: x.han });
  }
  return n;
}

export function quyenXoaViec(p: Principal, t: any): boolean {
  return !!t && (coQuyenViec(p, t) || (t.created_by === p.userId && laHieuLuc(p.userId, t.branch_id ?? null)));
}
export const LY_DO_KHONG_XOA_VIEC = 'Việc đã có cập nhật — dùng Dừng hẳn.';   // việc tuyến (việc tay: N273 c15)
/**
 * Lý do không xoá được (null = xoá được) — panel ẩn nút Xoá theo cùng hàm.
 * N273 c15 (Q7): việc tay không còn Dừng hẳn — Xoá (Thùng rác + Hoàn tác, cả việc con) cho mọi trạng thái; chỉ chặn gốc lặp đã có bản sau và việc đã sinh PA.
 */
export function chanXoaViec(t: any): string | null {
  const conn = db();
  if (viecTayVh(t)) {
    const co = conn.prepare(`WITH RECURSIVE cay_(id) AS (SELECT ?1 UNION SELECT x_.id FROM tasks x_ JOIN cay_ ON x_.parent_task_id = cay_.id)
      SELECT (SELECT COUNT(*) FROM tasks WHERE lap_goc_id IN (SELECT id FROM cay_) AND id NOT IN (SELECT id FROM cay_)) AS lap,
        (SELECT COUNT(*) FROM task_students WHERE task_id IN (SELECT id FROM cay_) AND intervention_id IS NOT NULL) AS pa`).get(t.id) as any;
    if (co.lap) return 'Việc lặp đã có bản sau — Dừng lặp, rồi xoá từng bản.';
    if (co.pa) return 'Việc đã sinh PA cho học viên — không xoá được.';
    return null;
  }
  if (t.progress !== 'not_started') return LY_DO_KHONG_XOA_VIEC;
  /* S3: việc chính Chuyển lớp / Đổi GV đi theo lệnh / lịch — xoá thì lần đồng bộ sau máy tạo lại; Dừng hẳn thì giữ (máy chỉ mở lại việc máy dừng). */
  if (t.tuyen_loai && coTuyenDung(t.tuyen_loai)) return 'Việc chính của tuyến — dùng Dừng hẳn, hoặc huỷ quyết định chuyển lớp / lịch đổi GV.';
  const co = conn.prepare(`SELECT (SELECT COUNT(*) FROM task_updates WHERE task_id = ?1) AS cn, (SELECT COUNT(*) FROM tasks WHERE parent_task_id = ?1 OR lap_goc_id = ?1) AS con,
      (SELECT COUNT(*) FROM task_students WHERE task_id = ?1 AND intervention_id IS NOT NULL) AS pa`).get(t.id) as any;
  if (co.cn) return LY_DO_KHONG_XOA_VIEC;
  if (co.con) return 'Việc có việc con / việc lặp — xoá việc con trước, hoặc Dừng hẳn.';
  if (co.pa) return 'Việc đã sinh PA cho học viên — dùng Dừng hẳn.';
  return null;
}
/** `hoanTac` (Đợt 61 ý 61): Hoàn tác ngay sau + Task / + việc con — tin "Việc mới" chưa đọc thì chỉ thu; người đã đọc mới nhận "đã xoá việc" (N405 ⑩). */
export function xoaViec(p: Principal, taskId: number, hoanTac = false): { ok: true; thungRacId: number } {
  const t = docTask(taskId);
  if (!quyenXoaViec(p, t)) throw forbidden('Chỉ người giao hoặc Head của chi nhánh xoá được việc này.');
  const conn = db();
  const chup = new BoChup(conn);
  return tx(() => {
    const chan = chanXoaViec(docTask(taskId));   // đọc lại trong giao dịch: người phụ trách vừa cập nhật thì không xoá
    if (chan) throw badRequest(chan);
    /* N273 c15: việc tay xoá cả cây (việc + việc con, cháu) — gốc đứng đầu (khôi phục đọc dòng đầu làm việc chính). Việc tuyến chưa cập nhật, không con: cây = một việc. */
    const ids = [taskId, ...(conn.prepare(`${CAY_VH('?1')} SELECT id FROM cay_ ORDER BY id`).all(taskId) as any[]).map((r) => r.id as number)];
    const ds = JSON.stringify(ids);
    const IN = 'IN (SELECT value FROM json_each(?))';
    const nhan = (conn.prepare(`SELECT DISTINCT assignee_user_id AS u, branch_id AS cn FROM tasks WHERE id ${IN} AND assignee_user_id IS NOT NULL AND assignee_user_id != ?${hoanTac ? ` AND EXISTS (SELECT 1 FROM notifications n
        WHERE n.dedup_key >= 'gv:van_hanh:' || tasks.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || tasks.id || ':giao;' AND n.user_id = tasks.assignee_user_id AND n.read_at IS NOT NULL)` : ''}`)
      .all(ds, p.userId) as { u: number; cn: number | null }[]).filter((r) => laHieuLuc(r.u, r.cn ?? null));
    const v = `loai = 'van_hanh' AND ref_id ${IN}`;
    goTheoDoiChinh(chup, chinhCuaVh(t.parent_task_id, t.cha_loai, t.cha_id), ds);   // N287 ④: trước khi xoá lịch sử việc
    /* Người đó còn việc con khác của việc chính: dòng theo dõi nhận giờ của việc con còn lại — vẫn nhận ra là máy thêm (`THEO_DOI_CUA`, tuyen.ts), không mở mức xử lý / điểm. */
    if (t.cha_loai && !t.parent_task_id) conn.prepare(`UPDATE viec_theo_doi SET luc = x.luc FROM (SELECT assignee_user_id AS u, MAX(created_at) AS luc FROM tasks WHERE cha_loai = ?1 AND cha_id = ?2 AND id NOT IN (SELECT value FROM json_each(?3)) GROUP BY 1) x
      WHERE loai = ?1 AND ref_id = ?2 AND user_id = x.u AND nguon = 'tay' AND viec_theo_doi.luc IN (SELECT created_at FROM tasks WHERE id IN (SELECT value FROM json_each(?3))
        UNION SELECT created_at FROM task_history WHERE field = 'assignee_user_id' AND task_id IN (SELECT value FROM json_each(?3)))`).run(t.cha_loai, t.cha_id, ds);
    for (const sql of [
      `DELETE FROM task_followers WHERE task_id ${IN}`, `DELETE FROM task_history WHERE task_id ${IN}`, `DELETE FROM task_updates WHERE task_id ${IN}`, `DELETE FROM task_students WHERE task_id ${IN}`,
      `DELETE FROM task_case_links WHERE task_id ${IN}`, `DELETE FROM unit_report_task_links WHERE task_id ${IN}`,
      `DELETE FROM viec_theo_doi WHERE ${v}`, `DELETE FROM viec_giao_lan WHERE ${v}`, `DELETE FROM viec_mo_ta WHERE ${v}`, `DELETE FROM viec_ket_qua WHERE ${v}`, `DELETE FROM viec_khan WHERE ${v}`,
      `DELETE FROM viec_ten WHERE ${v}`, `DELETE FROM viec_han_gio WHERE ${v}`, `DELETE FROM viec_binh_luan WHERE ${v}`,
      `DELETE FROM viec_han_lan WHERE loai = 'van_hanh' AND viec_id ${IN}`, `DELETE FROM ghi_dao WHERE bang = 'tasks' AND doi_tuong_id ${IN}`,
      `DELETE FROM notifications WHERE entity_type = 'task' AND entity_id ${IN}`, `DELETE FROM attachments WHERE owner_type = 'task' AND owner_id ${IN}`,
    ]) chup.chay(sql, ds);
    /* PR-47 (e): tin giao việc (`gv:van_hanh:{id}:…`) — xoá / Hoàn tác thêm việc con không để tin cũ mở sang việc dùng lại id. Khoảng khoá → chỉ mục `ix_notifications_dedup`; CAST: số gắn vào có thể là REAL ("22.0"). */
    for (const id of ids) chup.chay(`DELETE FROM notifications WHERE dedup_key >= 'gv:van_hanh:' || CAST(?1 AS INTEGER) || ':' AND dedup_key < 'gv:van_hanh:' || CAST(?1 AS INTEGER) || ';'`, id);
    chup.chay(`DELETE FROM tasks WHERE id ${IN}`, ds);   // một câu: khoá ngoại cha ⇄ con kiểm cuối câu
    const thungRacId = ghiThungRac(conn, { loai: 'viec', doiTuongId: taskId, nhan: `Việc ${t.code} · ${t.title}`, branchId: t.branch_id ?? null, nguoi: p.userId, chup });
    /* PR-64 (đề xuất PTA): người nhận việc (và việc con) biết việc của mình đã bị xoá — Khôi phục gỡ tin (`khoiPhucRac`). Không link: việc không còn. */
    for (const r of nhan) notify({ nhom: 'biet', userId: r.u, kind: 'giao_viec', title: tinRutViec.xoa(p.fullName ?? 'Ai đó', tenTin('van_hanh', t.title)), dedupKey: `xoa-vh:${taskId}`, gop: 'dung_xoa' });
    writeAudit({ actorUserId: p.userId, action: 'mgmt_task.xoa', entityType: 'task', entityId: taskId, entityLabel: t.title, before: { code: t.code, title: t.title }, after: { thungRacId } });
    return { ok: true as const, thungRacId };
  });
}
