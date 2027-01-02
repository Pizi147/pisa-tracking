/**
 * XỬ LÝ Ý THỨC v4 (PR-YT4, §5.4) — thay `measures.ts` của PR-J. N246 (chủ SP 17/12): vi phạm thường ghi xong "Chờ GVCN quyết" — việc "Vi phạm · {em}" hạn 5 ngày;
 * GVCN "Chỉ ghi nhận" (`chiGhiNhan`, Hoàn tác 60 s) hoặc xử lý cả cụm; vi phạm bị một lần xử lý bỏ ra → "Đã ghi nhận" ngay (Khôi phục về chờ quyết được). Xử lý bằng:
 *
 *   Xác nhận xử lý    MỘT bước (V4-7): vi phạm · bậc kế tiếp (máy chủ tự tính, client KHÔNG gửi loại) · ngày ≤ hôm nay · người thực hiện
 *                     · mô tả ≥ 8 ký tự (N56 ③: trống → máy tự ghi) · tệp tuỳ chọn (tải sau vào chủ `discipline_measure`). Lưu là `done`.
 *
 * Bậc kế cần QL (WL 3) hoặc hết thang → phải đi đường Đề xuất (thẻ `y_thuc`, `deXuat*` ở cuối file). Bậc không lùi (V4-12): bậc đọc từ
 * `kind` của lần xử lý, xoá vi phạm không xoá lần xử lý. Trạng thái mọi vi phạm đọc qua `trangThaiYThuc()` (một cửa).
 * TINH-HINH (chủ SP 12/11): GVCN chọn tại chỗ Nâng 1 bậc (mặc định, `luuXuLy`) · Không nâng (N524: chưa đủ 3 vi phạm / 2 tuần thì cũng `luuXuLy`, không qua Head) · Vượt bậc · Ngoài thang (ba cách sau = Đề xuất, QL có
 * 5 ngày — hết hạn TỰ CHỐT theo GVCN, `quetYThucHetHan`). N1 sửa 12/11: lần chờ QL KHÔNG sinh việc TVV — việc Trao đổi với PH sinh lúc chốt (`chotDeXuatYThuc`).
 * LUAT-5 (luật 5, 21/10): lần xử lý đã lưu KHÔNG xoá — "Thu hồi…" kèm lý do (GVCN gửi QL duyệt, QL làm thẳng) → `thu_hoi` giữ dòng; xử lý không
 * tăng bậc = Đề xuất với bậc ≤ bậc hiện tại. [XM 5] (PTA 11/11, thay B15): Hoàn tác 10 s ở toast (`hoanTacXuLy`); quá hạn thì Thu hồi.
 */
import { chuHeThong } from '../../../shared/domain/chuHeThong.ts';
import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { DS_JSON, db, docTruocGhi, tx } from '../db.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { ngayTheoGioVN,
  NGOAI_THANG, PERMISSIONS, THANG, VIOLATION_CATEGORY_LABEL, XU_LY_STATUS_LABEL,
  LY_DO_RUT, LY_DO_SUA_KHAI_LECH, LY_DO_TU_CHOT_Y_THUC, bacCuaLoai, bacHienTai, bacTheoThang, khongTangBac, tachTenMoTa, dongThang, duongHoSoHocVien, kindCuaBac, kiemGhiRoKhac, laLoaiThang, macDinhTick, thangCua, nhanLoaiXuLy, noteTheoTen, shortDate,
  CHU_TOI_THIEU, nhanNhomViPham, type MeasureKind, type TheYeuCauDto, type ViecSeGiao, type ViolationCategory,
  TRAN_CHU_DAI, CHU_WL_CAN_BANG_CHUNG, CHU_WL_DUYET_THIEU, laWl, laQuaCu, viPhamDangCho, VI_PHAM_TOI_DA_LAN, chuDuBa, TEN_KHONG_NANG, KHONG_NANG_SQL, TEN_LAN_SQL, tenLanXuLy, laKhongNang,
} from '../../../shared/domain/index.ts';
import { boVaiCx, can, duyetYThuc, napTruocPhamVi, type Principal } from '../permissions.ts';
import { badRequest, canXacNhan, chuTuDo, conflict, forbidden, isIsoDate, loi, notFound, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { notify, notifyLo, quanLyCua, writeAudit } from '../platform/audit.ts';
import { laNguoiHopLe } from '../platform/timNguoi.ts';
import { DUOC_GIAO_VP_SQL, KEY_TAKEN_MESSAGE, canManageDiscipline, LT_KHAC_SQL, chanLanLoTrinhCu, duocGiaoViPham, laLanLoTrinhCu, vaiKhaiBacEm, giuLanXuLy, giuQuanYThuc, lamXuLyDuocGiao, lanChiXemGvcnCu, measureOwner, quyenSuaXuLyGoc, suaDuocViPhamLoTrinhCu, requireManageDiscipline, requireViewStudent, xemYThucHv } from './access.ts';
import { mucMoTa } from '../worklist/tinDoi.ts';
import { DE_XUAT_CUA_DONG_SQL, baoDoiMay, conLam, damBaoDong, docViec, duongTinViec, ghiLan, laCxThuan, noiTheoDoiTuyen, quyenTuyen, xongViecXuLy } from '../worklist/giaoViec.ts';

/**
 * BAOPH-0 (N72 ⑥, 4.6): như `requireManageDiscipline` + người ĐƯỢC GIAO đúng việc này (còn hoạt động + còn vai ở chi nhánh em — như N58) — `pt` đọc người được giao
 * (chỉ khi cửa thường đóng: GVCN / Head không tốn câu). Việc Xử lý vi phạm: `ptXuLy(em)` · Đã thực hiện: `phu_trach_id` của lần xử lý.
 */
function requireLamViecYThuc(p: Principal, studentId: number, message: string, pt: () => number | null | undefined,
  /**
   * N83 (PTA 01/12): việc nào — 'xu_ly' (Xử lý vi phạm của em), `{ taoBoi }` (thao tác trên MỘT lần xử lý thuộc việc Xử lý vi phạm: người giữ lúc hạn chỉ đụng lần
   * do CHÍNH họ lập — PTA rà #2499) hay id lần xử lý (Đã thực hiện). GVCN LÚC HẠN của việc quá hạn đó làm được. Chỉ chạy khi hai cửa trên đã đóng (GVCN / Head hiện tại: 0 câu thêm).
   */ viec?: 'xu_ly' | number | { taoBoi: number | null }): void {
  if (canManageDiscipline(p, studentId)) return;
  const u = pt();
  if (u != null && u === p.userId && conLam(p.userId)) return;
  if (viec !== undefined && (typeof viec !== 'object' || viec.taoBoi === p.userId)) {
    /* N219 A3: người giữ theo lớp gốc (quá hạn / em rời lớp trước hạn / Head làm thay) — cùng hàm Công việc. */
    const em = trangThaiYThuc([studentId]).get(studentId);
    if (em && giuQuanYThuc(p, studentId, nguoiGiuYThuc(new Map([[studentId, em]]), demoToday()).get(typeof viec === 'number' ? `d:${viec}` : `x:${studentId}`))) return;
  }
  requireManageDiscipline(p, studentId, message);
}
const ptXuLy = (studentId: number) => () =>
  (db().prepare(`SELECT phu_trach_id AS pt FROM viec_xu_ly WHERE id = ? AND trang_thai = 'mo'`).get(studentId) as { pt: number | null } | undefined)?.pt;
import { MOC_GIU_CHO, bacTruocLan, chotHanXuLy, daVaoLan, docTrangThai, ghiPhanHoi, nguoiGiuYThuc, trangThaiLoTrinhCu, trangThaiYThuc, type EmYThuc } from './trangThai.ts';
import { addHistory, noteMeasureChange, violationsByIds, type ViolationView } from './violations.ts';
import { docDongThoiGian, dongThoiGian, hangCuaEm, type DongEm, type DongThoiGianYt } from './board.ts';
import { chotYeuCau, ghiLoiTuDuyet, taoYeuCau, theCuaDoiTuong } from '../duyet/yeuCau.ts';
import { purgeAttachmentsOf, tepCacViPham, tepLanXuLy, xoaTepSauGiaoDich, type AttachmentRow } from '../platform/attachments.ts';
import { tinhHinhCuaEm, type TinhHinhView } from './tinhHinh.ts';
import { dongBoNhacNho, duongXuLy } from './nhacNho.ts';
import { DA_KHOI_PHUC, hoanTacKhoiPhucRut, khoiPhucRut, lanKhoiPhucRut } from './khoiPhucRut.ts';
import { donViec } from '../worklist/giaoViec.ts';
import { dong as dongTraLai, dongBoTamDung, dongTheoDuongSanCo, ketQuaGuiLai, load as loadTraLai, moLaiTraLaiKhiHoanTacThuHoi, requireLam as requireLamTraLai, xoaTraLaiCuaXuLy } from './traLai.ts';
import { MO_TA_TAY_SQL, baoPhTheoBac, boSungBaoPh, coTheGhi, docBoSungBaoPh, dongViecTheoXuLy, ghiChuNguoiGo, laLanKhongNang, tenLan, meetingDaGhi, moLaiViecTheoXuLy, moTaViPham, seGiaoBaoLai, sinhViecBaoPh, viPhamXuLy } from './baoPhTvv.ts';
import { DA_DOI_SAU, GhiDao, coNguoiGhi, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';

/** PR-49 ⑦ (bấm thử PR-48): câu chặn chung nói đúng người làm được — trước kết bằng "giáo viên bộ môn chỉ đọc" cả khi người bị chặn là TVV / GVCN cũ; cổng có cả người được giao việc (`requireLamViecYThuc`). */
export const MANAGE_MESSAGE = 'Chỉ giáo viên chủ nhiệm lớp HV đang học, người được giao việc hoặc Head trong phạm vi xử lý được Ý thức của HV này.';
export const MO_TA_MIN = CHU_TOI_THIEU;   // N50 (6)
export const MO_TA_TOI_DA = TRAN_CHU_DAI;   // N138 (PTA 03/12): Mô tả xử lý không giới hạn chữ — chỉ trần kỹ thuật


export function hocVien(studentId: number): { id: number; full_name: string; student_code: string; branch_id: number | null; consultant_user_id: number | null; tvv: string | null;
  status: string; archived_at: string | null } {
  const s = db().prepare(`SELECT s.id, s.full_name, s.student_code, s.branch_id, s.consultant_user_id, u.full_name AS tvv, s.status, s.archived_at
    FROM students s LEFT JOIN users u ON u.id = s.consultant_user_id WHERE s.id = ?`).get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  return s;
}
const emCua = (studentId: number): EmYThuc => trangThaiYThuc([studentId], demoToday()).get(studentId)!;
/**
 * PR-05 (B1-17): chủ ngữ chuông "… đã duyệt" theo VAI THẬT của người duyệt ở chi nhánh em — Head (`manager` chi nhánh đó / toàn hệ thống) · QT (`system_admin`,
 * không làm Head ở đó) · khác: tên người. Tự chốt (`boi` null) → "Tự chốt". Một câu, chỉ chạy khi gửi chuông.
 */
function aiDaDuyet(boi: number | null, branchId: number | null, tuChot = false): string {
  if (tuChot || boi == null) return 'Tự chốt';
  const r = db().prepare(
    `SELECT MAX(r.key = 'manager' AND (ur.branch_id IS NULL OR ur.branch_id = ?2)) AS head, MAX(r.key = 'system_admin') AS qt, u.full_name AS ten
       FROM users u LEFT JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' LEFT JOIN roles r ON r.id = ur.role_id WHERE u.id = ?1`,
  ).get(boi, branchId) as { head: number | null; qt: number | null; ten: string | null } | undefined;
  return `${r?.head ? 'Head' : r?.qt ? 'QT' : (r?.ten ?? 'Head')} đã duyệt`;
}

/** PR-F: trong `ids` có vi phạm thật (không phải chỉ nhắc nhở) — lần xử lý nào cũng cần ít nhất một. */
const coViPhamThat = (ids: readonly number[]): boolean => !!db().prepare(`SELECT 1 FROM violations WHERE id IN (${DS_JSON}) AND chi_nhac = 0 LIMIT 1`).get(JSON.stringify(ids));
/**
 * PR-F (N289, N295): nhắc nhở kèm vào lần xử lý — đúng em, máy chưa rút, chưa nằm trong lần còn hiệu lực. Vẫn là nhắc nhở (`chi_nhac = 1`):
 * không vào cửa trạng thái `em.viPham` → không đổi bậc, không tính 3 vi phạm / 2 tuần.
 */
function nhacNhoChon(em: EmYThuc, ids: readonly number[]): Map<number, number | null> {
  const vao = daVaoLan(em);
  return new Map((db().prepare(`SELECT id, cycle_id AS cy FROM violations WHERE id IN (${DS_JSON}) AND student_id = ? AND chi_nhac = 1 AND rut_luc IS NULL`)
    .all(JSON.stringify(ids), em.studentId) as { id: number; cy: number | null }[]).filter((r) => !vao.has(r.id)).map((r) => [r.id, r.cy]));
}

/** N384 luật 13: đếm cả vi phạm lẫn nhắc nhở. */
export const CHU_QUA_NHIEU = `Mỗi lần xử lý tối đa ${VI_PHAM_TOI_DA_LAN} vi phạm.`;
/** Vi phạm chọn: khử trùng, 1–8 mục, ≥ 1 vi phạm thật, đúng em, chưa nằm trong lần xử lý xong / chờ QL / đã duyệt. Nhắc nhở chỉ đi kèm (`nhacNhoChon`). */
function viPhamChon(em: EmYThuc, ids: unknown): number[] {
  const list = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((x) => Number.isInteger(x) && x > 0))];
  if (!list.length) throw badRequest('Chọn ít nhất một vi phạm.');
  if (list.length > VI_PHAM_TOI_DA_LAN) throw badRequest(CHU_QUA_NHIEU);
  const la = list.filter((id) => !em.viPham.has(id));
  const nhac = la.length ? nhacNhoChon(em, la) : new Map<number, number | null>();
  for (const id of list) {
    const t = em.viPham.get(id);
    if (!t && !nhac.has(id)) throw badRequest('Một vi phạm đã chọn không thuộc học viên này (hoặc đã bị xoá) — xem lại danh sách rồi lưu.');
    if (t?.t === 'da_xu_ly' || t?.t === 'cho_duyet') throw badRequest('Một vi phạm đã chọn đã được xử lý hoặc đang chờ Head duyệt — mở lại panel.');
    const cy = t ? em.dsViPham.find((v) => v.id === id)?.cycleId : nhac.get(id);
    if (cy != null && em.chuoi.length && !em.chuoi.includes(cy)) throw badRequest('Một vi phạm đã chọn thuộc lộ trình đã kết thúc — chỉ xem, không xử lý ở lộ trình mới.');   // N203
  }
  if (nhac.size === list.length) throw badRequest('Chọn thêm ít nhất một vi phạm — nhắc nhở chỉ đi kèm.');
  return list;
}

/** N184: câu khi chặn tạo lần mới — web nhận `details.lanDangDi`. */
export const CHU_DANG_DI = 'Học viên đang có lần xử lý chưa xong — vi phạm mới gộp vào lần đó.';
/**
 * N184 sửa bằng N384 (chủ SP 23/12): em đã có lần đang đi (`EmYThuc.lanDangDi`) → chỉ tạo thêm lần khi người dùng CHỌN "Tạo lần mới" (`taoMoi: true`); không có thì 409 kèm id lần đó
 * (trang mở từ trước không tạo nhầm lần thứ hai). `tru`: chính lần đang gửi.
 */
function chanLanMoi(em: EmYThuc, taoMoi: unknown, tru?: number): void {
  const d = em.lanDangDi;
  if (d && d.id !== tru && taoMoi !== true) throw conflict(CHU_DANG_DI, { lanDangDi: d.id });
}

export function nguoiThucHien(p: Principal, v: { performerUserId?: unknown; performerName?: unknown }): { by: number | null; ten: string | null } {
  const ten = String(v.performerName ?? '').trim().slice(0, 120) || null;
  const id = v.performerUserId == null || v.performerUserId === '' ? null : Number(v.performerUserId);
  if (id) {
    if (!laNguoiHopLe(id, 'nhan_vien')) throw badRequest('Người thực hiện phải là nhân viên đang làm việc — người ngoài thì gõ tên.');
    return { by: id, ten: null };
  }
  return ten ? { by: null, ten } : { by: p.userId, ten: null };
}

export function ngayThucHien(v: unknown): string {
  if (!isIsoDate(v)) throw badRequest('Chọn ngày thực hiện.');
  if (v > demoToday()) throw badRequest('Ngày thực hiện không được ở tương lai.');
  return v;
}

export function moTa(v: unknown, cu?: string | null): string {
  const s = String(v ?? '').trim();
  if (s.length < MO_TA_MIN) throw badRequest(`Mô tả cần ít nhất ${MO_TA_MIN} ký tự — đã làm gì, với ai.`);
  /* N138 (thay TINH-HINH / N35 trần 500): trần kỹ thuật — quá thì không lưu, chữ giữ ở ô (trước: cắt lặng ở 2000); chữ cũ dài gửi lại nguyên văn thì giữ. */
  return chuTuDo(s, 'Mô tả', MO_TA_TOI_DA, cu) ?? s;
}
/** N56 ③ (chủ SP 20/11): Xác nhận xử lý ĐÚNG BẬC KẾ — Mô tả để trống được (`luuXuLy` tự ghi), ngắn mấy cũng nhận (K9-L11). Đề xuất (khác mặc định) vẫn `moTa`. */
const moTaTuyChon = (v: unknown, cu?: string | null): string => chuTuDo(v, 'Mô tả', MO_TA_TOI_DA, cu) ?? '';
/**
 * N56 ③: Mô tả máy tự ghi "{bậc} · {vi phạm}" — ĐÚNG câu nút "Chèn" ở web (`cauChen`); bậc viết ĐỦ ("Report 2") vì mô tả là văn bản TVV đọc cho PH (PTA LH6, N126 ③); tên vi phạm = `tachTenMoTa(...).ten` (như danh sách vi phạm web hiện),
 * theo thứ tự các vi phạm được chọn, bỏ trùng. Một câu theo khoá chính, chỉ khi Mô tả trống (`em.dsViPham` không mang tên — thêm cột vào câu chung
 * của `trangThaiYThuc` thì mọi trang Ý thức đọc nặng hơn).
 */
const tenViPham = (ids: readonly number[]) => new Map((db().prepare(`SELECT id, ten, description, category FROM violations WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids)) as any[])
  .map((r) => [r.id as number, tachTenMoTa(r.ten, r.description, r.category).ten]));
function moTaTuDong(ids: readonly number[], kind: string, theoId = tenViPham(ids), customName: string | null = null): string {
  const ten = [...new Set(ids.map((id) => theoId.get(id)).filter(Boolean))].join(', ');
  /* N156: bậc **đậm** (ký hiệu nhẹ `chuDinhDang`; web hiện đậm, chữ trơn bỏ dấu). */
  return [`**${nhanLoaiXuLy(kind, customName)}**`, ten].filter(Boolean).join(' · ').slice(0, MO_TA_TOI_DA);
}
/**
 * Đợt 45 (N313 ①): `note` là câu máy tự ghi thì đi theo vi phạm ĐANG gắn (chữ người gõ giữ) — không thì tên cũ ở lại, câu bị đọc thành chữ GVCN gõ. TRONG tx, gọi TRƯỚC khi đổi tên / xoá
 * vi phạm `id`, đổi xong gọi hàm trả về. `updated_at` của lần giữ: form Sửa cả lần đang mở không 409. Thêm / bớt vi phạm: `doiViPhamLan`.
 */
export function giuMoTaMay(id: number): () => void {
  const lan = (db().prepare(`SELECT m.id, m.kind, m.custom_name, m.note FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id WHERE mv.violation_id = ? AND m.note LIKE '**%'`)
    .all(id) as { id: number; kind: string; custom_name: string | null; note: string }[]).filter((m) => !ghiChuNguoiGo(m, [...tenViPham(viPhamCua(m.id)).values()]));
  return () => { for (const m of lan) db().prepare('UPDATE discipline_measures SET note = ? WHERE id = ?').run(moTaTuDong(viPhamCua(m.id), m.kind, undefined, m.custom_name), m.id); };
}

// ---------------------------------------------------------------- Khai bậc

/**
 * PR-Dọn (6f): việc NHẮC "Khai bậc" ở Công việc — có chuỗi, chưa lần xử lý nào trong chuỗi, chưa từng khai (em cũ trước khi có web).
 * N66 (chủ SP 24/11): NÚT khai / sửa ở hồ sơ và lô không còn theo hàm này — người quản lý Ý thức luôn khai / sửa được (`khaiMoDuoc`).
 */
/* RKC-3a: em Tạm dừng khai được (không ảnh hưởng đầu ra — bậc dùng khi em quay lại). */
export const khaiDuoc = (em: { chuoi: readonly unknown[]; soXuLyChuoi: number; tungKhai: unknown; tamDung?: unknown }): boolean =>
  em.chuoi.length > 0 && em.soXuLyChuoi === 0 && !em.tungKhai;
/** N66: khai MỚI (chuỗi chưa có dòng khai) — chỉ cần em có chuỗi; đã khai thì là Sửa. */
export const khaiMoDuoc = (em: { chuoi: readonly unknown[]; khai: unknown }): boolean => em.chuoi.length > 0 && !em.khai;

/* N246: "Chỉ ghi nhận" cả cụm chờ quyết của một em — `chiGhiNhan` / `hoanTacGhiNhan` (cuối mục Khôi phục). */

// ---------------------------------------------------------------- Xác nhận xử lý một bước (V4-7, V4-8, V4-12)

export type XuLyVao = {
  violationIds?: unknown; performedOn?: unknown; performerUserId?: unknown; performerName?: unknown; note?: unknown;
  idempotencyKey?: string | null;
  /** Bậc hiện tại người dùng đang thấy khi mở panel — lệch với máy chủ → 409 (hai GVCN bấm cùng lúc). */
  bacDaThay?: unknown;
  /** N116 ③: id tệp của vi phạm trong đợt người ghi BỎ khỏi khối Tệp (không gửi = gộp đủ). */
  tepBo?: unknown;
  /** N146: nháp tệp (`nhapXuLy`) đã chứa tệp / liên kết riêng tải TRƯỚC khi lưu — tệp sang lần xử lý, nháp xoá (WL cần bằng chứng lúc chốt). */
  nhapId?: unknown;
  /** N159: lúc mở panel (ISO) — `kiemMoLuc`. */
  moLuc?: unknown;
  /** N384: người dùng đã chọn "Tạo lần mới" dù HV có lần còn dở — `chanLanMoi`. */
  taoMoi?: unknown;
  /** N524 ⑤: true = "Báo PH, không nâng bậc" — chỉ nhận khi HV chưa đủ 3 vi phạm / 2 tuần lúc lưu (`luuXuLy`). */
  khongNang?: unknown;
};

/**
 * N159 (sửa [XM] "vi phạm ghi lúc panel mở"): lúc GVCN MỞ panel xử lý — web gửi; vi phạm ghi SAU mốc này không tính là bị lần đó bỏ ra (`boRaTu`).
 * Chỉ là mốc so, không phải quyền: sai dạng / thiếu → null (theo `created_at`); sau "bây giờ" → bây giờ.
 */
export function kiemMoLuc(v: unknown): string | null {
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(v) || Number.isNaN(Date.parse(v))) return null;
  const iso = new Date(Date.parse(v)).toISOString(), now = nowIso();
  return iso > now ? now : iso;
}

/** N406 ①: lần tạo từ hộp "Tạo lần mới" không bỏ vi phạm nào ra — mốc mở sớm hơn mọi vi phạm nên mục không tích ở lại hàng chờ (`boRaTu`). Đường khác giữ N246. */
const MO_LUC_GIU_CHO = '1970-01-01T00:00:00.000Z';

/** QL biết các bậc thư cảnh cáo / meeting (K5-16, Q18) — Report 1/2 không báo. */
const BAC_BAO_QL: ReadonlySet<string> = new Set(['wl_1', 'report_4_meeting', 'rp_2_meeting', 'wl_2']);

export function xacNhanXuLy(p: Principal, studentId: number, v: XuLyVao): XuLyView {
  const hv = hocVien(studentId);
  requireLamViecYThuc(p, studentId, MANAGE_MESSAGE, ptXuLy(studentId), 'xu_ly');   // BAOPH-0 (4.6): + người được giao việc Xử lý vi phạm
  const key = v.idempotencyKey?.trim() || null;
  if (key) {
    const seen = db().prepare('SELECT id, student_id, created_by FROM discipline_measures WHERE idempotency_key = ?').get(key) as any;
    if (seen) {
      if (seen.student_id !== studentId || seen.created_by !== p.userId) throw badRequest(KEY_TAKEN_MESSAGE);
      boNhapTep(p, studentId, v.nhapId);
      return xemXuLy(p, seen.id);
    }
  }
  const note = moTaTuyChon(v.note);
  const performedOn = v.performedOn == null ? demoToday() : ngayThucHien(v.performedOn);   // PR-F (F5): form không còn ô Ngày / Người → ngày lưu, người lưu
  const nguoi = nguoiThucHien(p, v);
  /* BAOPH-0 (4.6): khối giao việc của đợt chờ xử lý kết thúc (lô: `lo.ts` một câu cho cả lô). */
  const m = tx(() => { const r = luuXuLy(p, hv, studentId, { violationIds: v.violationIds, performedOn, nguoi, note, key, bacDaThay: v.bacDaThay, tepBo: v.tepBo, nhapId: v.nhapId, moLuc: v.moLuc, taoMoi: v.taoMoi, khongNang: v.khongNang === true }, demoToday()); dongBoSauQuyet(studentId); xongViecXuLy([studentId]); noiTheoDoiTuyen([[studentId, r.id]]); return r; });   // PTA 30/11: theo dõi tuyến đi theo lần xử lý
  return xemXuLy(p, m.id);
}

/** TRONG tx, sau khi ghi lần xử lý: nhắc nhở (N301) + tin "Vi phạm mới" theo trạng thái MỚI (N503: vi phạm bị lần này bỏ ra thành "Đã ghi nhận" thì tin cũng gỡ). */
const dongBoSauQuyet = (sid: number): void => { xoaNho(); dongBoNhacNho([sid], { trang: trangThaiYThuc([sid]) }); };

/**
 * Phần GHI của Xác nhận xử lý — nơi gọi đã kiểm quyền, khoá gửi lại, ngày, người, mô tả. OV-13d: lô gọi thẳng (kiểm quyền theo lớp một lần,
 * không đọc lại lần xử lý vừa ghi) để một em chỉ tốn ~12 câu SQL.
 */
export function luuXuLy(p: Principal, hv: { full_name: string; student_code: string }, studentId: number, v: {
  violationIds: unknown; performedOn: string; nguoi: { by: number | null; ten: string | null }; note: string; key: string | null; bacDaThay?: unknown; tepBo?: unknown;
  nhapId?: unknown; moLuc?: unknown; taoMoi?: unknown; khongNang?: boolean;
}, homNay: string): { id: number; kind: string } {
  const { performedOn, nguoi, key } = v;
  return tx(() => {
    /* Tính lại TRONG giao dịch (BEGIN IMMEDIATE): bậc là của máy chủ, không tin client. */
    const em = trangThaiYThuc([studentId], homNay).get(studentId)!;
    chanLanMoi(em, v.taoMoi);
    const ids = viPhamChon(em, v.violationIds);
    if (v.bacDaThay !== undefined && v.bacDaThay !== null && Number(v.bacDaThay) !== em.bac) {
      throw conflict('Bậc đã đổi, mở lại panel.', { bac: em.bac });
    }
    /* N524 ⑤: số vi phạm đọc trong CHÍNH giao dịch này — vi phạm thứ ba vừa được ghi thì 409, web nạp lại và chuyển sang gửi Head. */
    if (v.khongNang && em.duBa) throw conflict(chuDuBa(em.bac), { duBa: true });
    const ke = v.khongNang ? { kind: 'other', bac: em.bac } : em.keTiep, ten = v.khongNang ? TEN_KHONG_NANG : null;
    const note = v.note || moTaTuDong(ids, ke.kind, undefined, ten);   // N56 ③
    const tepBo = kiemTepBo(v.tepBo, ids);   // N116 ③
    const info = db().prepare(
      `INSERT INTO discipline_measures (id, student_id, cycle_id, class_id, kind, custom_name, status, owner_user_id, note, performed_on, performed_by,
                                        performer_name, confirmed_by, confirmed_at, idempotency_key, created_at, created_by, tep_bo, mo_luc)
       VALUES (${SO_LAN_MOI},?,?,?,?,?, 'done', ?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(studentId, em.cycleId, em.lopId, ke.kind, ten, p.userId, note, performedOn, nguoi.by, nguoi.ten, p.userId, nowIso(), key, nowIso(), p.userId, ghiTepBo(tepBo), v.taoMoi === true ? MO_LUC_GIU_CHO : kiemMoLuc(v.moLuc));
    const mId = Number(info.lastInsertRowid);
    const link = db().prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)');
    for (const vid of ids) { link.run(mId, vid, p.userId, nowIso()); noteMeasureChange(vid, null, mId, p.userId); }
    if (v.nhapId !== undefined && v.nhapId !== null) {
      /* N146: tệp riêng đã tải lên nháp của CHÍNH người này cho em này → chuyển sang lần xử lý, xoá nháp. Lỗi sau đó → cả giao dịch lùi, nháp + tệp còn. */
      const nId = Number(v.nhapId);
      const nh = db().prepare(`SELECT id FROM discipline_measures WHERE id = ? AND student_id = ? AND created_by = ? AND status = 'nhap'`).get(nId, studentId, p.userId);
      if (!nh) throw badRequest('Tệp đính kèm chưa lưu xong — mở lại panel.');
      db().prepare(`UPDATE attachments SET owner_id = ? WHERE owner_type = 'discipline_measure' AND owner_id = ?`).run(mId, nId);
      db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(nId);
      db().prepare(`DELETE FROM discipline_measures WHERE id = ? AND status = 'nhap'`).run(nId);
    }
    if (laWl(ke.kind)) canBangChungWl(mId);   // N146: sau khi chuyển tệp riêng từ nháp — thiếu → lùi cả lần lưu
    ghiPhanHoi(ids, homNay);
    sinhViecBaoPh({ id: mId, studentId, kind: ke.kind, customName: ten }, homNay);   // SV-YT-TVV (luật 1)
    writeAudit({ actorUserId: p.userId, action: 'discipline.handle', entityType: 'discipline_measure', entityId: mId,
      entityLabel: `${hv.student_code} · ${nhanLoaiXuLy(ke.kind, ten)}`, after: { kind: ke.kind, bac: ke.bac, violations: ids, performedOn } });
    if (BAC_BAO_QL.has(ke.kind)) {
      for (const uid of quanLyCua(studentId)) {
        if (uid === p.userId) continue;
        notify({ nhom: 'bo', userId: uid, kind: 'discipline_de_biet', title: `Đã xử lý ${nhanLoaiXuLy(ke.kind)} · ${hv.full_name} · để biết`,
          entityType: 'discipline_measure', entityId: mId, dedupKey: `yt-xu-ly:${mId}`, duong: duongHoSoHocVien(studentId, { tab: 'y-thuc' }) });
      }
    }
    return { id: mId, kind: ke.kind };
  });
}

// ---------------------------------------------------------------- Khai bậc trước khi dùng web (H5, T27, Q7, Q8)

export function khaiBac(p: Principal, studentId: number, v: { bac?: unknown; thang?: unknown; ghiChu?: unknown }) {
  const hv = hocVien(studentId);
  if (!canManageDiscipline(p, studentId) && vaiKhaiBacEm(p.userId, studentId) !== 'phu_trach') requireManageDiscipline(p, studentId, MANAGE_MESSAGE);   // Đợt 3 (N287 ③)
  /* N66 (chủ SP 24/11): khai được cả khi chuỗi đã có lần xử lý trên web — bậc khai là bậc đã tới (lần cũ giữ trong lịch sử). */
  return luuKhai(p, hv, studentId, kiemKhai(v, false, emCua(studentId)), demoToday(), duyetYThuc(p, { studentId }));
}

/**
 * Phần GHI của Xác nhận cấp bậc (đã kiểm quyền) — OV-13d lô gọi thẳng. Luật chuỗi tính lại TRONG giao dịch.
 * N66: `khai_luc` / `sua_luc` ghi giờ đầy đủ (`nowIso`, cùng đồng hồ với `confirmed_at` của lần xử lý) — `bacHienTai` so mốc này.
 * N580 (chủ SP 31/12): người khai không phải người duyệt (`ql`) mà bậc thấp hơn bậc đang có → gửi Head như Sửa cấp bậc (lý do bắt buộc), bậc giữ tới khi duyệt.
 */
export function luuKhai(p: Principal, hv: { student_code: string }, studentId: number, k: ReturnType<typeof kiemKhai>, homNay: string, ql: boolean): { ok: true; bac: number; guiDuyet?: true; yeuCauId?: number } {
  const { bac, thang, ghiChu } = k;
  return tx(() => {
    const em = trangThaiYThuc([studentId], homNay).get(studentId)!;
    if (!em.chuoi.length) throw badRequest('HV chưa có lộ trình — chưa xác nhận cấp bậc vi phạm được.');
    if (em.khai) throw conflict('Chuỗi này đã xác nhận cấp bậc vi phạm — mở lại panel để sửa bậc đã khai.');
    if (!ql && bac < em.bac) {
      ghiDongKhai(p, studentId, em.chuoi[0], { bac: 0, thang: null, ghiChu: '' }, MOC_GIU_CHO);   // chưa có thẻ thì dòng này chưa tính (`trangThaiYThuc`), nên đưa thẳng cho nơi gửi thẻ
      return guiSuaKhai(p, hv, studentId, k, homNay, { bacDangCo: em.bac,
        khaiDau: { ...em, khai: { bac: 0, bacGoc: 0, thang: null, ghiChu: '', boi: null, luc: nowIso(), moc: MOC_GIU_CHO, giuCho: true, coTheSua: true, cycleId: em.chuoi[0], cho: null } } });
    }
    khaiNgay(p, hv, studentId, em.chuoi[0], k);
    return { ok: true as const, bac };
  });
}

/** Ghi dòng khai; dòng giữ chỗ (N580) còn đó thì ghi đè. */
const ghiDongKhai = (p: Principal, studentId: number, cycleId: number, k: ReturnType<typeof kiemKhai>, moc: string | null) => db().prepare(`INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, thang, ghi_chu, khai_boi, khai_luc, sua_luc) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT (student_id, chuoi_cycle_id) DO UPDATE SET bac = excluded.bac, thang = excluded.thang, ghi_chu = excluded.ghi_chu, khai_boi = excluded.khai_boi, khai_luc = excluded.khai_luc, sua_boi = NULL, sua_luc = excluded.sua_luc`)
  .run(studentId, cycleId, k.bac, k.thang, k.ghiChu, p.userId, nowIso(), moc);
function khaiNgay(p: Principal, hv: { student_code: string }, studentId: number, cycleId: number, k: ReturnType<typeof kiemKhai>, theDong?: number): void {
  ghiDongKhai(p, studentId, cycleId, k, null);
  writeAudit({ actorUserId: p.userId, action: 'discipline.declare_level', entityType: 'student', entityId: studentId,
    entityLabel: `${hv.student_code} · cấp bậc ${k.bac}`, after: { bac: k.bac, thang: k.thang, ghiChu: k.ghiChu, chuoi: cycleId, ...(theDong ? { theDong } : {}) } });
}

/** N580 (PTA 31/12): thẻ khai lần đầu đang chờ Head mà người khai chọn bậc bằng hoặc cao hơn bậc đang có → đóng thẻ, lưu ngay. Chụp thẻ + dòng giữ chỗ để Hoàn tác trả về đang chờ. */
const GD_KHAI_NGAY = { loai: 'khai_ngay', bang: 'yeu_cau_duyet' } as const;
function dongTheKhaiNgay(p: Principal, hv: { student_code: string }, studentId: number, khai: NonNullable<EmYThuc['khai']>, k: ReturnType<typeof kiemKhai>): void {
  const the = khai.cho!, g = new GhiDao(db());
  g.sua('yeu_cau_duyet', 'id = ?', the.id);
  g.sua('y_thuc_khai_bac', 'student_id = ? AND chuoi_cycle_id = ?', studentId, khai.cycleId);
  chotYeuCau(db(), theSuaKhai(studentId), 'tu_dong', { nguoiDuyet: p.userId, lyDo: the.nguoiXin === p.userId ? LY_DO_RUT : LY_DO_SUA_KHAI_LECH });
  khaiNgay(p, hv, studentId, khai.cycleId, k, the.id);
  luuGhiDao(db(), { ...GD_KHAI_NGAY, id: the.id, nguoi: p.userId, ghi: g });
  xoaNho();
}
/** TRONG tx: Hoàn tác lần lưu ngay ở trên, `theId` đọc từ nhật ký máy chủ (`theDong`). */
export function traTheKhaiNgay(p: Principal, studentId: number, theId: number): void {
  const g = timGhiDao(db(), GD_KHAI_NGAY.loai, GD_KHAI_NGAY.bang, theId);
  if (!g || db().prepare(`SELECT 1 FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac' AND doi_tuong_loai = 'hoc_vien_khai_bac' AND doi_tuong_id = ? AND trang_thai = 'cho'`).get(studentId)) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
  daoLai(db(), g, p.userId);
  xoaNho();
}

/**
 * OV-7a + N50 (8) + N66 (chủ SP 16/11, 24/11): GVCN / Quản lý sửa bậc đã khai mọi lúc, kể cả sau khi đã có lần xử lý trên web — bậc mới là bậc đã tới
 * (nâng hoặc hạ; `bacHienTai` theo mốc). Lịch sử: nhật ký `discipline.declare_level_edit` (trước → sau). `bacCu` (bậc khai panel đã thấy), `bacDangCo` (bậc đang có) lệch → 409.
 */
/** Đợt 83b: số của lần xử lý mới. Lần đã rút bị xoá dòng nhưng thẻ duyệt còn giữ số: không cấp lại số đó, để Hoàn tác rút không đụng lần xử lý của người khác. */
const SO_LAN_MOI = `(SELECT MAX(n) + 1 FROM (SELECT MAX(id) AS n FROM discipline_measures UNION ALL SELECT MAX(doi_tuong_id) FROM yeu_cau_duyet WHERE doi_tuong_loai = 'discipline_measure'))`;
/** Đợt 83b: đổi riêng ngày / tháng giữ nguyên mốc khai (Đợt 69), nên so thêm tháng web đang thấy: người khác vừa đổi → 409, không đè. Web cũ không gửi → không so. */
export const docThangCu = (x: { thangCu?: unknown }): { thangCu?: string | null } => (x.thangCu === undefined ? {} : { thangCu: x.thangCu === null ? null : String(x.thangCu) });
const kiemThangCu = (khai: NonNullable<EmYThuc['khai']>, thangCu: string | null | undefined) => {
  if (thangCu !== undefined && (khai.thang ?? '') !== (thangCu ?? '')) throw conflict('Người khác vừa sửa, tải lại?');
};
export function suaKhaiBac(p: Principal, studentId: number, v: { bac?: unknown; thang?: unknown; ghiChu?: unknown; bacCu?: unknown; bacDangCo?: unknown; thangCu?: unknown }) {
  const hv = hocVien(studentId);
  const ql = duyetYThuc(p, { studentId });
  if (!ql && !canManageDiscipline(p, studentId) && vaiKhaiBacEm(p.userId, studentId) !== 'phu_trach') requireManageDiscipline(p, studentId, MANAGE_MESSAGE);   // Đợt 3 (N287 ③)
  const so = (x: unknown) => (x === undefined || x === null ? undefined : Number(x)), thay = { bacCu: so(v.bacCu), bacDangCo: so(v.bacDangCo), ...docThangCu(v) };
  /* N70 (chủ SP 24/11): người duyệt Ý thức (Head / Quản trị) sửa áp ngay; GVCN sửa bậc ĐÃ KHAI → yêu cầu chờ Head, bậc cũ giữ. */
  return tx(() => {   // kiểm + ghi chung một lần đọc trạng thái
    const k = kiemKhai(v, false, emCua(studentId));
    return ql ? luuSuaKhai(p, hv, studentId, k, demoToday(), thay) : guiSuaKhai(p, hv, studentId, k, demoToday(), thay);
  });
}

// ---------------------------------------------------------------- N70 · GVCN sửa bậc đã khai → thẻ `sua_khai_bac` chờ Head

const theSuaKhai = (studentId: number) => ({ loai: 'sua_khai_bac' as const, doiTuongLoai: 'hoc_vien_khai_bac', doiTuongId: studentId });
type DuLieuSuaKhai = { /** Bậc ở dòng khai (`bacGoc`). */ bacCu: number; /** Bậc HV đang có lúc gửi; thẻ gửi trước Đợt 69 không có. */ bacDangCo?: number; bac: number; thang: string | null; ghiChu: string; cycleId: number; /** N568: thẻ đọc tên bậc theo thang RF. */ rf?: boolean };

/**
 * Đợt 69: Sửa cấp bậc ghi `bac` làm bậc đã tới, lần xử lý trước đó không đẩy nữa (N66) → bậc gửi lên phải dựa trên bậc ĐANG CÓ. Panel gửi `bacDangCo` nó thấy: khác bậc thật thì 409.
 * Trang mở từ trước (không gửi) chọn sẵn bậc KHAI: gửi lại đúng bậc đó mà thấp hơn bậc đang có là chưa chọn gì, 409 để tải lại. Hạ bậc có chủ ý vẫn được.
 */
const BAC_DA_KHAC = 'Bậc của HV vừa được người khác sửa — mở lại panel.';
/** Panel đã thấy dòng khai (`bacCu`) mà nay không còn (Head từ chối, rút thẻ khai lần đầu) → 409 để panel tải lại. */
const chuaKhai = (em: EmYThuc, bacCu: number | undefined) => (bacCu === undefined ? badRequest('Chuỗi này chưa xác nhận cấp bậc vi phạm.') : conflict(BAC_DA_KHAC, { bac: em.bac }));
function kiemBacDangCo(em: EmYThuc, bac: number, bacDangCo: number | undefined): void {
  if (bacDangCo === undefined ? bac === em.khai?.bac && bac < em.bac : bacTheoThang(bacDangCo, em.rf) !== em.bac) throw conflict(BAC_DA_KHAC, { bac: em.bac });
}

/**
 * Phần GHI của "Gửi Head duyệt" (đã kiểm quyền) — lô gọi thẳng. MỘT thẻ đang chờ mỗi em: gửi lại = thay nội dung (hạn giữ). Ghi chú = lý do, bắt buộc.
 * Dòng khai KHÔNG đổi. `bacCu` (bậc panel đã thấy) lệch → 409 như sửa thẳng.
 */
export function guiSuaKhai(p: Principal, hv: { student_code: string }, studentId: number, k: ReturnType<typeof kiemKhai>, homNay: string,
  o: { bacCu?: number; bacDangCo?: number; thangCu?: string | null; /** N580: khai lần đầu, trạng thái có dòng giữ chỗ vừa ghi. */ khaiDau?: EmYThuc } = {}) {
  return tx(() => {
    const em = o.khaiDau ?? trangThaiYThuc([studentId], homNay).get(studentId)!;
    if (!em.khai) throw chuaKhai(em, o.bacCu);
    const luuNgay = em.khai.giuCho && !!em.khai.cho && k.bac >= em.bac;
    if (!luuNgay && k.ghiChu.length < CHU_TOI_THIEU) throw badRequest(`Ghi lý do sửa bậc ở ô Ghi chú (ít nhất ${CHU_TOI_THIEU} ký tự) — Head đọc để duyệt.`);   // B-2 (N50 ⑥): một ngưỡng cho mọi ô lý do
    if (o.bacCu !== undefined && em.khai.bac !== bacTheoThang(o.bacCu, em.rf)) throw conflict(BAC_DA_KHAC, { bac: em.khai.bac });
    kiemBacDangCo(em, k.bac, o.bacDangCo);
    kiemThangCu(em.khai, o.thangCu);
    if (luuNgay) { dongTheKhaiNgay(p, hv, studentId, em.khai, k); return { ok: true as const, bac: k.bac }; }
    /* PTA rà #2058: bậc như bậc đang có VÀ ngày / tháng như dòng khai thì không có gì để Head duyệt (ghi chú là lý do, không phải nội dung sửa). */
    if (k.bac === em.bac && (k.thang ?? null) === (em.khai.thang ?? null)) throw badRequest('Chưa đổi gì — chọn bậc hoặc ngày / tháng khác với hiện tại.');
    const duLieu: DuLieuSuaKhai = { bacCu: em.khai.bacGoc, bacDangCo: em.bac, bac: k.bac, thang: k.thang, ghiChu: k.ghiChu, cycleId: em.khai.cycleId, rf: em.rf };
    let id = taoYeuCau(db(), { ...theSuaKhai(studentId), hocVienId: studentId, lopId: em.lopId, nguoiXin: p.userId, lyDo: k.ghiChu, duLieu });
    let ghiDe = false;
    if (id === null) {
      /* Đã có thẻ chờ (kể cả thẻ lệch bậc chưa kịp tự đóng) → thay nội dung, người gửi = người vừa gửi. */
      const cu = db().prepare(`SELECT id, du_lieu, ly_do, nguoi_xin FROM yeu_cau_duyet WHERE loai = 'sua_khai_bac' AND doi_tuong_loai = 'hoc_vien_khai_bac' AND doi_tuong_id = ? AND trang_thai = 'cho'`)
        .get(studentId) as { id: number; du_lieu: string | null; ly_do: string | null; nguoi_xin: number | null };
      id = cu.id;
      /* PTA rà #2058: ghi đè thẻ CÒN HIỆU LỰC → giữ MỘT bản nội dung trước ở `du_lieu.truoc` (máy chủ giữ — không nhận từ client) để Hoàn tác lô khôi phục
         thay vì rút mất thẻ gửi từ trước; thẻ đã lệch bậc thì không giữ (Hoàn tác = rút). */
      const dCu = cu.du_lieu ? JSON.parse(cu.du_lieu) as Record<string, unknown> : null;
      const truoc = dCu && em.khai.cho?.id === cu.id ? { lyDo: cu.ly_do, nguoiXin: cu.nguoi_xin, duLieu: { ...dCu, truoc: undefined } } : undefined;
      ghiDe = !!truoc;
      db().prepare('UPDATE yeu_cau_duyet SET ly_do = ?, du_lieu = ?, nguoi_xin = ? WHERE id = ?').run(k.ghiChu, JSON.stringify({ ...duLieu, ...(truoc ? { truoc } : {}) }), p.userId, id);
      writeAudit({ actorUserId: p.userId, action: 'request.edit', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: 'Sửa cấp bậc vi phạm',
        before: { lyDo: cu.ly_do, nguoiXin: cu.nguoi_xin, duLieu: dCu ? { ...dCu, truoc: undefined } : null }, after: { lyDo: k.ghiChu, nguoiXin: p.userId, duLieu } });
    } else {
      writeAudit({ actorUserId: p.userId, action: 'discipline.declare_level_request', entityType: 'student', entityId: studentId,
        entityLabel: `${hv.student_code} · xin sửa cấp bậc`, before: { bac: em.bac }, after: { bac: k.bac, thang: k.thang, ghiChu: k.ghiChu, yeuCauId: id } });
    }
    xoaNho();   // trạng thái Ý thức nhớ theo request đã cũ (khai.cho)
    const han = (db().prepare('SELECT han_duyet FROM yeu_cau_duyet WHERE id = ?').get(id) as { han_duyet: string | null }).han_duyet;
    return { ok: true as const, guiDuyet: true as const, yeuCauId: id, han, bac: em.khai.bac, ghiDe };
  });
}

/**
 * Hoàn tác lô (PTA rà #2058): thẻ đang chờ của CHÍNH người bấm mà lần gửi gần nhất là GHI ĐÈ (`du_lieu.truoc`) → trả nội dung trước (lý do, bậc xin,
 * ngày / tháng, người gửi), thẻ vẫn chờ. Trả false khi không có bản trước — nơi gọi Rút thẻ như cũ.
 */
export function khoiPhucSuaKhai(p: Principal, studentId: number, yeuCauId: number): boolean {
  return tx(() => {
    const y = db().prepare(`SELECT id, du_lieu, ly_do, nguoi_xin FROM yeu_cau_duyet WHERE id = ? AND loai = 'sua_khai_bac' AND doi_tuong_id = ? AND trang_thai = 'cho'`)
      .get(yeuCauId, studentId) as { id: number; du_lieu: string | null; ly_do: string | null; nguoi_xin: number | null } | undefined;
    if (!y) throw badRequest('Yêu cầu sửa bậc của HV không còn chờ Head — không hoàn tác HV này.');
    if (y.nguoi_xin !== p.userId) throw forbidden('Chỉ người gửi mới sửa hoặc rút được yêu cầu này.');
    const d = JSON.parse(y.du_lieu ?? '{}') as { truoc?: { lyDo: string | null; nguoiXin: number | null; duLieu: Record<string, unknown> } };
    if (!d.truoc) return false;
    db().prepare('UPDATE yeu_cau_duyet SET ly_do = ?, du_lieu = ?, nguoi_xin = ? WHERE id = ?').run(d.truoc.lyDo, JSON.stringify(d.truoc.duLieu), d.truoc.nguoiXin, y.id);
    writeAudit({ actorUserId: p.userId, action: 'request.edit', entityType: 'yeu_cau_duyet', entityId: y.id, entityLabel: 'Sửa cấp bậc vi phạm · hoàn tác gửi lại',
      before: { lyDo: y.ly_do, duLieu: { ...d, truoc: undefined } }, after: { lyDo: d.truoc.lyDo, duLieu: d.truoc.duLieu } });
    xoaNho();
    return true;
  });
}

/** Người gửi (hoặc người đang phụ trách em) Rút thẻ sửa bậc — rời lớp thì 403 như thẻ Ý thức khác (SUA-NO-RA). Bảng nguồn chưa đổi gì. */
export function kiemRutSuaKhai(p: Principal, studentId: number): void {
  if (!duyetYThuc(p, { studentId }) && !canManageDiscipline(p, studentId)) {
    throw forbidden('Bạn không còn phụ trách lớp của HV — không sửa hoặc rút được yêu cầu này. Head chi nhánh xử lý yêu cầu trong Chờ duyệt.');
  }
}

/** Quyết thẻ sửa bậc: ghi vào thẻ lộ trình và bậc đang có LÚC QUYẾT, để Đã xử lý đọc đúng như Head vừa đọc (HV đổi lộ trình lúc chờ; thẻ gửi trước Đợt 69). Không khác thì không ghi. */
export function giuTenLucQuyet(yc: { id: number; doi_tuong_id: number; du_lieu: string | null }): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as Partial<DuLieuSuaKhai>, em = emCua(yc.doi_tuong_id);
  if (d.rf === em.rf && d.bacDangCo !== undefined) return;
  db().prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(JSON.stringify({ ...d, rf: em.rf, bacDangCo: d.bacDangCo ?? em.bac }), yc.id);
}

/**
 * ÁP thẻ sửa bậc (TRONG tx của nơi gọi): Head Duyệt (`boi` = Head) hoặc hết hạn máy chốt theo GVCN (`boi` = người gửi, `tuChot`). So-và-đổi: bậc
 * khai hoặc bậc đang có đã khác lúc gửi → 409 (`luuSuaKhai`), thẻ không áp.
 */
export function apDungSuaKhai(boi: number, yc: { id: number; doi_tuong_id: number; du_lieu: string | null; nguoi_xin?: number | null }, o: { tuChot?: boolean } = {}): void {
  const d = JSON.parse(yc.du_lieu ?? '{}') as Partial<DuLieuSuaKhai>;
  giuTenLucQuyet(yc);
  luuSuaKhai({ userId: boi }, hocVien(yc.doi_tuong_id), yc.doi_tuong_id, kiemKhai(d, true), demoToday(),
    { bacCu: d.bacCu, bacDangCo: d.bacDangCo, cycleId: d.cycleId, yeuCauId: yc.id, tuChot: o.tuChot, suaBoi: yc.nguoi_xin ?? null });
  xoaNho();
}

/** Phần GHI của Sửa cấp bậc (đã kiểm quyền) — OV-13d lô gọi thẳng. */
export function luuSuaKhai(p: { userId: number }, hv: { student_code: string }, studentId: number, k: ReturnType<typeof kiemKhai>, homNay: string,
  /** KHAI-BAC-LO Hoàn tác: `bacCu` = bậc phải còn nguyên (so TRONG giao dịch — lần sửa xen giữa không bị đè); `hoanTac` ghi nhật ký loại hoàn tác.
   *  N70: `yeuCauId` = áp từ thẻ sửa bậc (Head duyệt / `tuChot` hết hạn) — ghi vào nhật ký; `cycleId` = lộ trình của dòng khai LÚC GỬI thẻ — em sang chuỗi
   *  mới rồi khai lại đúng bậc cũ thì dòng khai hiện tại là dòng khác → 409, không ghi nhầm (PTA rà lần 2 #2058). */
  o: { bacCu?: number; bacDangCo?: number; thangCu?: string | null; cycleId?: number; hoanTac?: { suaBoi: number | null; suaLuc: string | null }; yeuCauId?: number; tuChot?: boolean; suaBoi?: number | null } = {}) {
  const { bac, thang, ghiChu } = k;
  return tx(() => {
    const em = trangThaiYThuc([studentId], homNay).get(studentId)!;
    if (!em.khai) throw chuaKhai(em, o.bacCu);
    if (o.cycleId !== undefined && em.khai.cycleId !== o.cycleId) throw conflict(BAC_DA_KHAC, { bac: em.khai.bac });
    if (o.bacCu !== undefined && em.khai.bac !== bacTheoThang(o.bacCu, em.rf)) {
      throw conflict(o.hoanTac ? 'Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.' : BAC_DA_KHAC, { bac: em.khai.bac });
    }
    /* Hoàn tác trả cả mốc sửa trước đó: lần xử lý nằm giữa hai mốc lại được tính, bậc về đúng như trước. */
    const lui = o.hoanTac;
    if (!lui) { kiemBacDangCo(em, bac, o.bacDangCo); kiemThangCu(em.khai, o.thangCu); }
    /* PTA 30/12: gửi đúng bậc đang có = chỉ đổi ngày / tháng, ghi chú, KHÔNG phải xác nhận lại bậc: bậc khai và mốc sửa giữ, để thu hồi lần xử lý sau đó thì bậc vẫn về đúng. */
    const cu = db().prepare('SELECT sua_boi AS suaBoi, sua_luc AS suaLuc FROM y_thuc_khai_bac WHERE student_id = ? AND chuoi_cycle_id = ?').get(studentId, em.khai.cycleId) as { suaBoi: number | null; suaLuc: string | null };
    const chiThang = !lui && bacTheoThang(bac, em.rf) === em.bac && cu.suaLuc !== MOC_GIU_CHO;   // N580: dòng giữ chỗ chưa phải một lần khai, Head lưu đúng bậc đang có là chốt bậc đó
    db().prepare(`UPDATE y_thuc_khai_bac SET bac = ?, thang = ?, ghi_chu = ?, sua_boi = ?, sua_luc = ? WHERE student_id = ? AND chuoi_cycle_id = ?`)
      .run(chiThang ? em.khai.bacGoc : bac, thang, ghiChu, ...(lui ? [lui.suaBoi, lui.suaLuc] : chiThang ? [cu.suaBoi, cu.suaLuc] : [o.suaBoi ?? p.userId, nowIso()]), studentId, em.khai.cycleId);   // PR-05 (B1-17): áp từ thẻ → người SỬA = người gửi; người duyệt ở thẻ + nhật ký
    const nhatKy = writeAudit({ actorUserId: o.tuChot ? null : p.userId, action: o.hoanTac ? 'discipline.declare_level_undo' : 'discipline.declare_level_edit', entityType: 'student', entityId: studentId,
      entityLabel: `${hv.student_code} · ${o.hoanTac ? 'hoàn tác cấp bậc' : o.tuChot ? 'tự chốt vì hết hạn duyệt · sửa cấp bậc' : 'sửa cấp bậc'}`,
      /* Rà Hoàn tác 25/11: `before` đủ bậc · tháng · ghi chú · lộ trình — Hoàn tác lô đọc lại bản máy chủ ghi này (`banTruocCuaMinh`), không tin `truoc` web gửi. */
      before: { bac: em.khai.bacGoc, thang: em.khai.thang, ghiChu: em.khai.ghiChu, cycleId: em.khai.cycleId, bacDangCo: em.bac, ...cu }, after: { ...(chiThang ? { bac: em.khai.bacGoc, bacDangCo: em.bac } : { bac }), thang, ghiChu, ...(o.yeuCauId ? { yeuCauId: o.yeuCauId } : {}) } });
    if (lui) xoaNho();
    const moi = lui ? trangThaiYThuc([studentId], homNay).get(studentId)!.bac : bacTheoThang(bac, em.rf);
    if (moi !== em.bac) baoPhTheoBac(studentId, moi ? nhanLoaiXuLy(kindCuaBac(moi, em.rf)) : null, o.tuChot ? null : p.userId, nhatKy, lui ? cu.suaLuc! : undefined);   // Đợt 76b (N581 câu 20)
    return { ok: true as const, bac };
  });
}

/**
 * N70 (chủ SP 24/11): ô thời điểm nhận NGÀY ('YYYY-MM-DD') hoặc THÁNG ('YYYY-MM') — lưu chung cột `thang`, đúng dạng đã nhập; không ở tương lai.
 * `daLuu`: giá trị đọc lại từ thẻ / dòng cũ (Hoàn tác, Head duyệt) — đã kiểm lúc gửi, không kiểm lại "tương lai" (đổi ngày demo không làm hỏng).
 * `em` (N568): bậc phải có trong thang của HV (RF không có RP 1.2, RP 2.2). HV đã quá WL2 thì giữ được đúng bậc đang có (chỉ sửa ngày / tháng).
 */
export function kiemKhai(v: { bac?: unknown; thang?: unknown; ghiChu?: unknown }, daLuu = false, em?: Pick<EmYThuc, 'rf' | 'bac'>) {
  const bac = Number(v.bac);
  /* Khai tối đa bậc 6 (WL 2) — hết mạch chính. ponytail: em đã qua Report 7+ trước khi dùng web thì khai WL 2, tăng dần trên web.
     OV-13d (Q5): bậc 0 = "Chưa có xử lý vi phạm" — xác nhận em chưa từng bị xử lý (thoát việc khai bậc, lần kế vẫn Report 1). */
  if (!Number.isInteger(bac) || bac < 0 || (bac > THANG.length && !daLuu && bac !== em?.bac)) throw badRequest('Chọn bậc đã xử lý: Chưa có xử lý vi phạm, RP 1.1 … WL2.');
  if (em && bacTheoThang(bac, em.rf) !== bac) throw badRequest(`Lộ trình RF không có bậc ${nhanLoaiXuLy(kindCuaBac(bac, false))} — chọn RP1, WL1, RP2 + M hoặc WL2.`);
  const thangStr = String(v.thang ?? '').trim();
  const laThang = /^\d{4}-(0[1-9]|1[0-2])$/.test(thangStr);
  if (thangStr && !laThang && !(isIsoDate(thangStr) && new Date(`${thangStr}T00:00:00Z`).toISOString().slice(0, 10) === thangStr)) {
    throw badRequest('Ngày / tháng xử lý không hợp lệ — gõ dd/mm/yyyy hoặc mm/yyyy.');
  }
  if (thangStr && !daLuu && thangStr > (laThang ? demoToday().slice(0, 7) : demoToday())) throw badRequest('Ngày / tháng xử lý không được ở tương lai.');
  /* KHAI-BAC-LO (chủ SP 28/10): ghi chú TUỲ CHỌN — khai từng em và theo lô; rỗng lưu chuỗi rỗng (cột NOT NULL). */
  const ghiChu = String(v.ghiChu ?? '').trim();
  return { bac, thang: thangStr || null, ghiChu: ghiChu.slice(0, 500) };
}

// ---------------------------------------------------------------- Ngày thực hiện (N278 ②: Head duyệt = xong ngay, ngày = ngày duyệt; GVCN sửa ngày ở Sửa)

/** RKC-3a (PTA 07/11 quyết 2): ngày thực hiện TRƯỚC ngày QL duyệt (ngoài đời làm trước khi QL bấm) → nhắc + xác nhận, không chặn. */
function hoiNgayTruocDuyet(m: { quyet_luc?: string | null }, performedOn: string): void {
  const duyet = ngayTheoGioVN(m.quyet_luc);
  if (duyet && performedOn < duyet) canXacNhan('Ngày thực hiện trước ngày Head duyệt ({x}) — vẫn lưu?', { x: ngayNgan(duyet) }, 'Vẫn lưu');
}

/**
 * OV-7a: sửa GHI CHÚ · NGÀY · NGƯỜI THỰC HIỆN của lần xử lý đã xong (cùng quyền Sửa vi phạm — GVCN em + QL). Chỉ trường có gửi mới đổi; kiểm như lúc
 * lưu (mô tả ≥ 8 — `MO_TA_MIN`, ngày ≤ hôm nay và từ ngày QL duyệt). Nhật ký trước → sau. Bậc không đổi (đọc từ loại) — hạn xử lý chốt lại như Sửa vi phạm.
 */
export function suaXuLy(p: Principal, measureId: number, v: { note?: unknown; performedOn?: unknown; performerSelf?: unknown; performerUserId?: unknown; performerName?: unknown }): XuLyView {
  const m = loadXuLy(measureId);
  const hv = hocVien(m.student_id);
  requireSuaXuLy(p, m);
  if (m.status !== 'done') throw badRequest('Chỉ sửa ngày / người / mô tả của lần xử lý đã thực hiện — đề xuất đang chờ thì sửa ở thẻ Chờ duyệt.');
  chanKhiChoDoiBac(m);
  /* PTA 03/12 (⑤): Mô tả lần xử lý — tạo KHÔNG bắt buộc (`moTaTuyChon`, máy tự ghi) thì sửa cũng không: để trống → câu máy tự ghi như lúc tạo. */
  const note = v.note === undefined ? m.note : moTaTuyChon(v.note, m.note)
    || moTaTuDong((db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(measureId) as any[]).map((x) => x.violation_id as number), m.kind, undefined, m.custom_name);
  const performedOn = v.performedOn !== undefined ? ngayThucHien(v.performedOn) : m.performed_on;
  hoiNgayTruocDuyet(m, performedOn);
  const nguoi = v.performerSelf || v.performerUserId !== undefined || v.performerName !== undefined ? nguoiThucHien(p, v) : { by: m.performed_by ?? null, ten: m.performer_name ?? null };
  tx(() => {
    db().prepare('UPDATE discipline_measures SET note = ?, performed_on = ?, performed_by = ?, performer_name = ?, updated_at = ? WHERE id = ?')
      .run(note, performedOn, nguoi.by, nguoi.ten, nowIso(), measureId);
    chotHanXuLy([m.student_id]);
    writeAudit({ actorUserId: p.userId, action: 'discipline.edit_info', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · sửa ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
      before: { note: m.note ?? null, performedOn: m.performed_on ?? null, performedBy: m.performed_by ?? null, performerName: m.performer_name ?? null },
      after: { note, performedOn, performedBy: nguoi.by, performerName: nguoi.ten } });
  });
  return xemXuLy(p, measureId);
}

/**
 * PR-C (N293): chữ GVCN của MỘT lần xử lý — "Mô tả việc chính" ở việc con vi phạm và Mô tả của việc Xử lý đã xong. Một chữ, một nơi: `discipline_measures.note`;
 * dòng `viec_mo_ta('xu_ly', HV)` gõ ở việc chính (một dòng cho cả HV) còn che `note` thì đọc trước (`MO_TA_TAY_SQL`) và được dọn khi sửa.
 */
export type LanMoTa = { id: number; student_id: number; kind: string; custom_name?: string | null; status: string; note: string | null; created_by: number | null; tay: string | null; /** `KHONG_NANG_SQL`. */ khongNang?: unknown };
const COT_LAN = () => `m.*, ${MO_TA_TAY_SQL} AS tay, ${KHONG_NANG_SQL('m')} AS khongNang`;
/** Lần xử lý mà việc "Xử lý vi phạm" đã xong của HV đang giữ chữ — null: chưa có lần nào, hoặc đợt sau khép mà không sinh lần ("Không xử lý", "Chỉ ghi nhận"; GVCN tự ghi có dấu = lúc tạo, không tính — cùng luật `dotDaXong`). */
export const LAN_VIEC_XONG_SQL = (hv: string) => `SELECT ${COT_LAN()}, EXISTS (SELECT 1 FROM violations w WHERE w.student_id = m.student_id
        AND COALESCE(w.khong_xu_ly_luc, NULLIF(w.ghi_nhan_luc, w.created_at)) > m.created_at) AS dot_sau
      FROM discipline_measures m WHERE m.student_id = ${hv} AND m.status IN ('done', 'cho_duyet', 'da_duyet') ORDER BY m.id DESC LIMIT 1`;
export function lanCuaViecXong(studentId: number): LanMoTa | null {
  const m = db().prepare(LAN_VIEC_XONG_SQL('?')).get(studentId) as any;
  return m && m.status === 'done' && !m.dot_sau ? m : null;
}
/** Chữ người gõ đang hiện của lần (không kèm dòng Bậc) — null = chưa ai gõ, dùng câu lập sẵn. `ten` = tên vi phạm của lần. */
export const chuCuaLan = (m: Pick<LanMoTa, 'kind' | 'custom_name' | 'note' | 'tay'>, ten: readonly string[]): string | null => m.tay?.trim() || ghiChuNguoiGo(m, ten) || null;
/** Đợt 83b: TRONG tx, trước khi đợt mới dọn chữ gõ ở việc chính (`damBaoDong`): chữ đó đang là chữ của lần xử lý cũ thì chuyển vào `note`. Đề xuất còn chờ Head có lý do người gõ thì giữ lý do. */
export function giuChuLanCu(studentId: number): void {
  const m = db().prepare(LAN_VIEC_XONG_SQL('?')).get(studentId) as LanMoTa | undefined;
  if (!m?.tay?.trim() || (m.status !== 'done' && ghiChuNguoiGo(m, viPhamXuLy(m.id).map((x) => x.ten)))) return;
  db().prepare('UPDATE discipline_measures SET note = ? WHERE id = ?').run(m.tay, m.id);   // không đụng `updated_at`: `DE_XUAT_CUA_DONG_SQL` so cột này
}
/** Có phải đọc việc chính để biết quyền sửa mô tả không: null = khỏi đọc (sửa được) · 'khong' = không sửa được. */
function xetMoTaLan(p: Principal, m: Pick<LanMoTa, 'id' | 'student_id' | 'status'>): { quan: boolean } | 'khong' | null {
  const quan = canManageDiscipline(p, m.student_id) || lamXuLyDuocGiao(p, m as any);
  const vai = (...k: string[]) => p.grants.some((g) => k.includes(g.roleKey));
  if (quan && !vai('cx')) return null;
  /* Đọc việc chính (~15 câu) chỉ khi người xem có thể là người của nó: Head / Quản trị, được giao / đã giao, hoặc từng là GVCN của HV. */
  if (!quan && !vai('manager', 'system_admin') && !db().prepare(`SELECT 1 WHERE EXISTS (SELECT 1 FROM viec_xu_ly WHERE id = ?1 AND ?2 IN (phu_trach_id, giao_boi))
        OR EXISTS (SELECT 1 FROM enrollments e JOIN teacher_assignments a ON a.class_id = e.class_id AND a.is_core = 1 WHERE e.student_id = ?1 AND a.user_id = ?2)`).get(m.student_id, p.userId)) return 'khong';
  if (!quan && lanChiXemGvcnCu(p.userId, [m.id]).has(m.id)) return 'khong';   // N401 ①: Phụ trách việc đã xong mà là GVCN lớp thường cũ
  return { quan };
}
/** Đợt 28b (`docTruoc`): câu đọc của `quyenMoTaLan` — trạng thái Ý thức của việc chính đi cùng dòng việc. */
export function docQuyenMoTaLan(p: Principal, lan: () => Pick<LanMoTa, 'id' | 'student_id' | 'status'> | null): (() => unknown)[] {
  const can = () => { const m = lan(); if (m?.status !== 'done') return null; const q = xetMoTaLan(p, m); return q && q !== 'khong' ? m : null; };
  return [() => { const m = lan(); if (m) quyenMoTaLan(p, m); }, ...[0, 1, 2].map((i) => () => { const m = can(); if (m) docTrangThai([m.student_id])[i](); })];
}
/** Quyền tính trên VIỆC CHÍNH: luật sửa lần xử lý (trừ CX thuần, như SOS) HOẶC người của việc Xử lý (chỉ lần mới nhất). Người chỉ giữ việc con → đọc. */
export function quyenMoTaLan(p: Principal, m: Pick<LanMoTa, 'id' | 'student_id' | 'status'>): { coTheSua: boolean; khoa?: string } {
  if (m.status !== 'done') return { coTheSua: false };
  const q = xetMoTaLan(p, m);
  if (q === 'khong') return { coTheSua: false };
  if (q) {
    const { quan } = q, vc = docViec('xu_ly', m.student_id);
    if (!(quan && !laCxThuan(p, vc.branchId)) && !(quyenTuyen(p, vc)
      && !db().prepare("SELECT 1 FROM discipline_measures WHERE student_id = ? AND id > ? AND status IN ('done', 'cho_duyet', 'da_duyet')").get(m.student_id, m.id))) return { coTheSua: false };
  }
  return thayTheCho(m.id) ? { coTheSua: false, khoa: 'Chờ Head duyệt đổi bậc' } : { coTheSua: true };
}
/** Sửa chữ đó (trống = về câu máy). So-và-đổi theo chữ ĐANG HIỆN, kể cả khi đang đọc từ dòng che → Hoàn tác = gửi lại chữ cũ. */
export function suaMoTaLan(p: Principal, measureId: number, body: { moTa?: unknown; moTaCu?: unknown }): void {
  const m = db().prepare(`SELECT ${COT_LAN()}, ${LT_KHAC_SQL} FROM discipline_measures m WHERE m.id = ?`).get(measureId) as LanMoTa | undefined;
  if (!m) throw notFound('Không tìm thấy lần xử lý');
  if (CHI_XEM.has(m.status)) throw badRequest('Lần xử lý không còn hiệu lực — chỉ xem.');
  chanLanLoTrinhCu(m as LanMoTa & { cycle_id: number | null });
  const q = quyenMoTaLan(p, m);
  if (q.khoa) chanKhiChoDoiBac(m);
  if (!q.coTheSua) throw forbidden('Chỉ GVCN của học viên, người giữ việc Xử lý vi phạm hoặc Head sửa được mô tả này.');
  const cu = chuCuaLan(m, viPhamXuLy(measureId).map((x) => x.ten));
  const cuGui = body.moTaCu == null || body.moTaCu === '' ? null : String(body.moTaCu);
  const CHAM = 'Mô tả vừa được người khác sửa — mở lại để xem.';
  if (cuGui !== cu) throw conflict(CHAM);
  const moi = !String(body.moTa ?? '').trim() ? null : m.status === 'done' ? moTaTuyChon(body.moTa, cu) : moTa(body.moTa, cu);
  if (moi === cu) return;
  const hv = hocVien(m.student_id);
  const vc = docViec('xu_ly', m.student_id);
  const note = moi ?? moTaTuDong((db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(measureId) as any[]).map((x) => x.violation_id as number), m.kind, undefined, m.custom_name);
  tx(() => {
    /* Việc Xử lý đang mở (đợt sau): dòng che là chữ của đợt đó — chỉ chốt dòng việc 'mo' để lần cũ đọc `note`. Đã khép: chữ che thuộc lần này (`MO_TA_TAY_SQL`) → dọn. */
    if (vc.mo) damBaoDong('xu_ly', m.student_id);
    /* `damBaoDong` có thể vừa chuyển chữ che vào `note` (`giuChuLanCu`). */
    if (!db().prepare('UPDATE discipline_measures SET note = ?, updated_at = ? WHERE id = ? AND (note IS ? OR note = ?)').run(note, nowIso(), measureId, m.note, vc.mo ? m.tay : null).changes) throw conflict(CHAM);
    if (!vc.mo) {
      if (m.tay != null && !db().prepare("DELETE FROM viec_mo_ta WHERE loai = 'xu_ly' AND ref_id = ? AND noi_dung = ?").run(m.student_id, m.tay).changes) throw conflict(CHAM);
      ghiLan('xu_ly', m.student_id, 'mo_ta', cu, moi, p.userId);
    }
    const aid = writeAudit({ actorUserId: p.userId, action: 'discipline.edit_info', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · sửa ${nhanLoaiXuLy(m.kind, m.custom_name)}`, before: { note: cu ?? m.note }, after: { note } });
    if (!vc.mo) baoDoiMay(vc, p, aid, [mucMoTa(cu, moi)]);
  });
}

// ---------------------------------------------------------------- đọc

export type LuotThuHoi = { viec: 'thu_hoi' | 'khoi_phuc'; luc: string; nguoi: string | null; lyDo: string | null };

export type XuLyView = {
  id: number; studentId: number; ten: string; kind: string; nhan: string; customName: string | null;
  status: string; statusLabel: string; bac: number; note: string | null;
  /** N313 ③: mã lớp của lần khi khác lớp đang học (chuyển lớp sau lần này); cùng lớp / không lớp → null. */ lopCu: string | null;
  /** N313 ①: `note` là câu máy tự ghi ("**bậc** · tên vi phạm") → câu "**bậc** · n vi phạm · ngày" + mỗi vai một dòng (N509) để hiện (danh sách ngay dưới); chữ người gõ → null. */ moTaMay: string | null;
  performedOn: string | null; nguoi: string | null; quyetLuc: string | null; createdAt: string; /** N289: người lưu / gửi (dòng Nhật ký). */ taoBoi: string | null;
  /** OV-7a: điền sẵn ô Người thực hiện khi Sửa — tài khoản (`nguoiId`) hoặc tên ngoài (`nguoiNgoai`). */
  nguoiId: number | null; nguoiNgoai: string | null;
  viPham: ViolationView[]; soTep: number; canManage: boolean;
  /** N116 ③: id tệp của vi phạm trong đợt đã bỏ khỏi khối Tệp (tệp gộp + tệp riêng đọc ở `?kemTep=1` — `tepCuaXuLy`). */
  tepBo: number[];
  /** PR-LUI-a1: Sửa vi phạm (quyền Q5) · LUAT-5: Thu hồi… (lần mới nhất, chưa có thẻ thu hồi chờ) và tên lần xử lý SAU (chặn Thu hồi khi còn). */
  coTheSua: boolean; /** N269 ⑧ */ coTheKhoiPhuc: boolean; coTheThuHoi: boolean; lanSau: string | null;
  /** LUAT-5: người xem thu hồi THẲNG được (quyền duyệt của em) — giao diện đọc cờ này, không tự đoán theo vai. */
  thuHoiThang: boolean;
  /** YT-BAO-PH: TVV đã báo PH lần này (chỉ khi QL thu hồi thẳng được) — hộp Thu hồi hiện ô "Nhờ TVV báo lại PH". */
  daBaoPh: boolean;
  /** Đợt 13 (N367): người nhận + hạn việc "Báo lại PH" nếu thu hồi (chỉ khi `daBaoPh`). */ viecBaoLai?: ViecSeGiao | null;
  /** Bậc của em SAU KHI thu hồi lần này (0 = chưa có bậc) — chỉ khi không còn lần sau; hộp hỏi nói "bậc về Report 1". */
  bacVe: number | null; bacVeNhan: string | null;
  /** Vi phạm của em CHƯA nằm trong lần xử lý nào — danh sách thêm của `Sửa vi phạm` (rỗng khi không sửa được). */
  chuaXuLy: (ViolationView & { /** N303: đang ở "Vi phạm đang chờ" (`viPhamDangCho`). */ dangCho?: true })[];
  /** Thẻ duyệt mới nhất (đề xuất cần QL) — lý do từ chối nằm ở đây (Q13). */
  the: TheYeuCauDto | null;
  /** LUAT-5: thẻ thu hồi mới nhất — chờ / từ chối (lý do) / đã duyệt (ai · lúc · lý do). */
  thuHoi: TheYeuCauDto | null;
  /** K5: mọi lần Đã thu hồi · Đã khôi phục (cũ trước) — dòng Nhật ký của panel. */
  nhatKyThuHoi: LuotThuHoi[];
  /** N159: mốc lần sửa gần nhất — gửi lại khi Sửa cả lần (`suaLanXuLy`); lệch → 409 "Lần xử lý vừa được sửa — mở lại". */
  capNhatLuc: string;
  /** N304: lần của lộ trình cũ (mở từ Lịch sử lộ trình cũ) — chỉ đọc, mọi cờ ghi tắt. */
  chiXem?: true;
  /** N159 x4: đề xuất đổi bậc đang chờ Head của lần này (lưu lần này lần nữa = rút đề xuất đó) · lần cũ mà đề xuất này thay (null = đề xuất / lần thường). */
  thayThe: { id: number; nhan: string } | null; thayCho: number | null;
};

export function xemXuLy(p: Principal, id: number): XuLyView {
  const m = db().prepare(
    `SELECT m.*, ${KHONG_NANG_SQL('m')} AS khong_nang, s.full_name AS ten, COALESCE(m.performer_name, pu.full_name) AS nguoi, cu.full_name AS tao_boi,
            (SELECT COUNT(*) FROM attachments a WHERE a.owner_type = 'discipline_measure' AND a.owner_id = m.id) AS so_tep,
            (SELECT c.code FROM classes c WHERE c.id = m.class_id) AS lop_lan,
            (SELECT e.class_id FROM enrollments e WHERE e.student_id = m.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop_hien,
            (SELECT json_group_array(json(x.d)) FROM (SELECT json_object('a', a.action, 'luc', a.created_at, 'nguoi', u.full_name, 'lyDo', json_extract(a.after_json, '$.lyDo'), 'nhanh', json_extract(a.after_json, '$.hoanTac')) AS d
               FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id WHERE a.entity_type = 'discipline_measure' AND a.entity_id = m.id
                AND a.action IN ('discipline.revoke', 'discipline.revoke_undo', 'discipline.revoke_undo_undo') ORDER BY a.id) x) AS nk_thu_hoi
       FROM discipline_measures m JOIN students s ON s.id = m.student_id LEFT JOIN users pu ON pu.id = m.performed_by LEFT JOIN users cu ON cu.id = m.created_by WHERE m.id = ?`,
  ).get(id) as any;
  if (!m) throw notFound('Không tìm thấy lần xử lý');
  const giu = giuLanXuLy(p, m);
  if (!giu) requireViewStudent(p, m.student_id);   // rà #2233 P1-6: người được giao xem lại lần xử lý của mình
  const vaoLan = new Map((db().prepare('SELECT x.violation_id AS id, (SELECT MIN(z.added_at) FROM measure_violations z WHERE z.violation_id = x.violation_id) AS luc FROM measure_violations x WHERE x.measure_id = ? ORDER BY x.violation_id')
    .all(id) as { id: number; luc: string }[]).map((r) => [r.id, r.luc]));
  const vIds = [...vaoLan.keys()];
  const cacThe = theCuaDoiTuong('discipline_measure', [id]);
  const the = cacThe.find((c) => c.loai === 'y_thuc') ?? null;
  const thuHoi = cacThe.find((c) => c.loai === 'thu_hoi_y_thuc') ?? null;
  const khoiPhuc = m.status === 'thu_hoi' && quyenSuaXuLyGoc(p, m), quanLy = ((giu && lamXuLyDuocGiao(p, m)) || canManageDiscipline(p, m.student_id)) && !CHI_XEM.has(m.status);
  let coTheSua = quyenSuaXuLy(p, m);
  /* N304: lần của lộ trình cũ chỉ đọc với mọi vai (web cũng bỏ khối việc / việc con của đợt đang học) — trạng thái em nhớ theo request. */
  const chiXem = laLanLoTrinhCu(m);
  if (chiXem) coTheSua = false;
  const em = coTheSua ? emCua(m.student_id) : null;
  const sau = em ? lanSauCua(m, em) : null;
  const bacVe = em ? bacSauThuHoi(em, id) : null;   // RKC-3a: cả khi có lần sau (thu hồi lần giữa)
  const tt = coTheSua && THU_HOI_DUOC.has(m.status) ? thayTheCho(id) : null;
  const vp = violationsByIds(vIds).map((v) => (v.ghiNhanLuc && laQuaCu(v.reportedOn, ngayTheoGioVN(vaoLan.get(v.id)!)!) ? { ...v, quaCu: true as const } : v));   // N451
  const daBaoPh = coTheSua && THU_HOI_DUOC.has(m.status) && !!db().prepare("SELECT 1 FROM viec_bao_ph WHERE measure_id = ? AND trang_thai = 'xong'").get(id);
  return {
    id, studentId: m.student_id, ten: m.ten, kind: m.kind, nhan: tenLanXuLy(m.kind, m.custom_name, m.khong_nang), customName: m.custom_name ?? null,
    status: m.status, statusLabel: (XU_LY_STATUS_LABEL as Record<string, string>)[m.status] ?? m.status, bac: bacCuaLoai(m.kind),
    lopCu: m.class_id != null && m.class_id !== m.lop_hien ? m.lop_lan ?? null : null,
    note: noteTheoTen(m.note, nhanLoaiXuLy(m.kind, m.custom_name)), moTaMay: m.note?.trim() && vp.length && !ghiChuNguoiGo(m, vp.map((x) => x.ten)) ? moTaViPham(vp.map((x) => ({ ngay: x.occurredOn })), tenLanXuLy(m.kind, m.custom_name, m.khong_nang), null, m.kind, m.khong_nang) : null, performedOn: m.performed_on ?? null, nguoi: m.status === 'done' || m.status === 'thu_hoi' ? m.nguoi ?? null : null,
    nguoiId: m.performed_by ?? null, nguoiNgoai: m.performer_name ?? null,
    quyetLuc: m.quyet_luc ?? null, createdAt: m.created_at, taoBoi: m.tao_boi ?? null, capNhatLuc: m.updated_at ?? m.created_at,
    thayThe: tt ? { id: tt.id, nhan: nhanLoaiXuLy(tt.kind, tt.custom_name) } : null, thayCho: m.thay_cho ?? null,
    viPham: vp, soTep: m.so_tep, tepBo: docTepBo(m.tep_bo), canManage: quanLy && !chiXem, the,   // PR-48 ①: người giữ việc (A3) — cùng cửa đính kèm `measureOwner`
    ...(chiXem ? { chiXem: true as const } : {}), coTheSua, coTheKhoiPhuc: khoiPhuc && !chiXem, coTheThuHoi: coTheSua && THU_HOI_DUOC.has(m.status) && thuHoi?.trangThai !== 'cho',   // RKC-3a: lần giữa thu hồi được (máy chủ hỏi nêu lần sau)
    lanSau: sau ? nhanLoaiXuLy(sau.kind, sau.custom_name) : null, bacVe, bacVeNhan: em && bacVe ? nhanLoaiXuLy(kindCuaBac(bacVe, em.rf)) : null, thuHoi, nhatKyThuHoi: docNkThuHoi(m.nk_thu_hoi, m.status),
    thuHoiThang: coTheSua && duyetYThuc(p, { studentId: m.student_id }),
    daBaoPh, ...(daBaoPh ? { viecBaoLai: seGiaoBaoLai(m.student_id) } : {}),
    chuaXuLy: em ? themDuoc(m, em) : [],
  };
}

/** Nhật ký máy → dòng Đã thu hồi · Đã khôi phục: Hoàn tác ngay sau khi bấm bỏ luôn dòng vừa thêm (không để dấu). */
function docNkThuHoi(json: string, status: string): LuotThuHoi[] {
  const out: LuotThuHoi[] = [];
  for (const r of JSON.parse(json) as { a: string; luc: string; nguoi: string | null; lyDo: string | null; nhanh: number | null }[]) {
    if (r.a === 'discipline.revoke') out.push({ viec: 'thu_hoi', luc: r.luc, nguoi: r.nguoi, lyDo: chuHeThong(r.lyDo) });
    else if (r.a === 'discipline.revoke_undo_undo' || r.nhanh) out.pop();
    else {
      if (out.at(-1)?.viec === 'khoi_phuc') out.pop();   // lượt trước đã bị Head hoàn tác "Huỷ quyết định" (nhật ký ghi ở thẻ duyệt, không ở lần xử lý)
      out.push({ viec: 'khoi_phuc', luc: r.luc, nguoi: r.nguoi, lyDo: null });
    }
  }
  if (status === 'thu_hoi' && out.at(-1)?.viec === 'khoi_phuc') out.pop();   // như trên, chưa khôi phục lại
  return out;
}

/** N303: mục còn thêm được vào lần `m` — vi phạm chưa vào lần nào + nhắc nhở còn chờ, cùng lộ trình (N203). `dangCho` = đang ở "Vi phạm đang chờ". */
function themDuoc(m: any, em: EmYThuc): (ViolationView & { dangCho?: true })[] {
  const vao = daVaoLan(em), homNay = demoToday();
  const nhac = db().prepare(`SELECT v.id, v.cycle_id AS cycleId, EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.nhac_nho_id = v.id AND b.trang_thai = 'mo') AS mo
      FROM violations v WHERE v.student_id = ? AND v.chi_nhac = 1 AND v.rut_luc IS NULL`).all(m.student_id) as { id: number; cycleId: number | null; mo: number }[];
  const phMo = new Set(nhac.filter((v) => v.mo).map((v) => v.id));
  return violationsByIds([...em.dsViPham, ...nhac].filter((v) => !vao.has(v.id) && !lechLoTrinh(m, em, v.cycleId)).map((v) => v.id))
    .map((v) => (v.trangThai === 'da_ghi_nhan' && laQuaCu(v.reportedOn, homNay) ? { ...v, quaCu: true as const } : v))
    .map((v) => (viPhamDangCho({ loai: 'vi-pham', ngay: v.occurredOn, ngayGhi: v.reportedOn, trangThai: v.trangThai, chiNhac: v.chiNhac, nhacPh: phMo.has(v.id) ? { trangThai: 'mo' } : null, rutLuc: v.rutLuc ?? undefined, dung: (v as any).dung, khongXuLy: v.khongXuLy }, homNay) ? { ...v, dangCho: true } : v));
}

// ---------------------------------------------------------------- Tệp đính kèm của lần xử lý (TEP-XU-LY, N116 ③)

const TEP_BO_TOI_DA = 200;
const docTepBo = (s: string | null | undefined): number[] => {
  try { const a = JSON.parse(s ?? '[]'); return Array.isArray(a) ? a.filter((x) => Number.isInteger(x)) : []; } catch { return []; }
};
const ghiTepBo = (ids: readonly number[]): string | null => (ids.length ? JSON.stringify(ids) : null);

/** Danh sách tệp BỎ: chỉ tệp của vi phạm `vIds` (vi phạm trong đợt) — bỏ trùng, sắp xếp; không gửi = gộp đủ. Sai một tệp → 400, không lưu gì. */
function kiemTepBo(v: unknown, vIds: readonly number[]): number[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) throw badRequest('Danh sách tệp bỏ không hợp lệ.');
  const ids = [...new Set(v.map(Number))].sort((a, b) => a - b);
  if (!ids.length) return [];
  if (ids.length > TEP_BO_TOI_DA || ids.some((x) => !Number.isInteger(x) || x <= 0) || !vIds.length) throw badRequest('Danh sách tệp bỏ không hợp lệ.');
  const n = (db().prepare(`SELECT COUNT(*) AS n FROM attachments WHERE owner_type = 'violation' AND id IN (${ids.map(() => '?').join(',')})
     AND owner_id IN (${vIds.map(() => '?').join(',')})`).get(...ids, ...vIds) as any).n as number;
  if (n !== ids.length) throw badRequest('Một tệp bỏ không thuộc vi phạm trong đợt — mở lại panel.');
  return ids;
}

/**
 * N146 (chủ SP 07/12 "Mỗi HV đều phải có thư cảnh cáo riêng"): lần xử lý WL có ≥ 1 tệp / liên kết RIÊNG của chính lần đó — tệp gộp từ vi phạm (N116) vẫn gộp
 * nhưng KHÔNG tính. Dòng tệp chỉ có khi tải xong; tệp đã gỡ không còn dòng; liên kết trắng (dữ liệu cũ) không tính. MỘT câu; thiếu → 400.
 */
function canBangChungWl(measureId: number): void {
  if (!coBangChungWl(measureId)) throw badRequest(CHU_WL_CAN_BANG_CHUNG);
}
function coBangChungWl(measureId: number): boolean {
  return !!db().prepare(`SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ? AND TRIM(url) <> '' LIMIT 1`).get(measureId);
}
/** N146: gửi lại cùng khoá (mất phản hồi) — nháp tệp của lần gửi lại không còn chỗ dùng: dọn đúng nháp đó + tệp, không để mồ côi. Lẻ + lô. */
export function boNhapTep(p: Principal, studentId: number, nhapId: unknown): void {
  if (nhapId === undefined || nhapId === null) return;
  const khoaTep: string[] = [];
  tx(() => donNhapCu(studentId, p.userId, khoaTep, Number(nhapId)));
  xoaTepSauGiaoDich(khoaTep);
}
/**
 * N146 (PTA 06/12): đề xuất chỉ cần bằng chứng khi có tác dụng NÂNG bậc có WL — Vượt bậc tới WL 1 / WL 2, hoặc WL 3. "Không nâng" (bậc ≤ bậc hiện tại) giữ N117.
 * Bậc em tính lúc gọi (gửi / duyệt / tự chốt) — em đã lên tới bậc đó thì đề xuất không còn nâng.
 */
const deXuatNangWl = (kind: string, studentId: number): boolean => laWl(kind) && !khongTangBac(kind, emCua(studentId).bac);
/** N146: đề xuất WL nâng bậc đang chờ mà không còn bằng chứng (tệp gỡ khi chờ / thẻ cũ) — Head duyệt báo lỗi, tự chốt bỏ qua thẻ (thẻ còn chờ). */
function deXuatThieuBangChung(measureId: number): boolean {
  const k = db().prepare(`SELECT kind, student_id, thay_cho FROM discipline_measures WHERE id = ? AND status = 'cho_duyet'`).get(measureId) as { kind: string; student_id: number; thay_cho: number | null } | undefined;
  /* N159 x4 (PTA rà #2783 P2-1): đề xuất đổi bậc — tệp riêng nằm ở lần cũ (sang lần mới khi duyệt). */
  return !!k && deXuatNangWl(k.kind, k.student_id) && !coBangChungWl(measureId) && !(k.thay_cho != null && coBangChungWl(k.thay_cho));
}

/**
 * N146: NHÁP TỆP của Xác nhận xử lý — chủ để tải tệp / liên kết riêng TRƯỚC khi lưu (WL kiểm bằng chứng lúc chốt). `nhap` nội bộ, không vào trạng thái
 * (như nháp đề xuất); nháp cũ của cùng người · cùng em dọn trước. Lưu kèm `nhapId` → tệp sang lần xử lý; đóng panel → `xoaNhap`.
 */
export function nhapXuLy(p: Principal, studentId: number): { id: number } {
  hocVien(studentId);
  requireLamViecYThuc(p, studentId, MANAGE_MESSAGE, ptXuLy(studentId), 'xu_ly');
  const khoaTep: string[] = [];
  const id = tx(() => {
    donNhapCu(studentId, p.userId, khoaTep);
    const em = emCua(studentId);
    return Number(db().prepare(`INSERT INTO discipline_measures (id, student_id, cycle_id, class_id, kind, status, owner_user_id, created_at, created_by)
      VALUES (${SO_LAN_MOI},?,?,?,?, 'nhap', ?,?,?)`).run(studentId, em.cycleId, em.lopId, em.keTiep.kind, p.userId, nowIso(), p.userId).lastInsertRowid);
  });
  xoaTepSauGiaoDich(khoaTep);
  return { id };
}

/** #6 (G3-4): nháp cũ của CHÍNH người này cho em này (đóng tab giữa lúc gửi) dọn trước khi tạo nháp mới — không còn nháp mồ côi. `chiId`: chỉ nháp đó. Gọi TRONG tx. */
function donNhapCu(studentId: number, userId: number, khoaTep: string[], chiId?: number): void {
  for (const cu of db().prepare(`SELECT id FROM discipline_measures WHERE student_id = ?1 AND created_by = ?2 AND status = 'nhap' AND (?3 IS NULL OR id = ?3)`).all(studentId, userId, chiId ?? null) as { id: number }[]) {
    purgeAttachmentsOf('discipline_measure', cu.id, userId, khoaTep);
    db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(cu.id);
    db().prepare(`DELETE FROM discipline_measures WHERE id = ? AND status = 'nhap'`).run(cu.id);
  }
}

export type TepGop = AttachmentRow & { bo: boolean };
/**
 * Khối Tệp của lần xử lý: `tep` = tệp riêng (kho `discipline_measure` — thêm / gỡ qua /api/attachments như cũ) · `tepGop` = tệp các vi phạm trong đợt, `bo` = người ghi đã bỏ.
 * Tham chiếu sống: vi phạm rời đợt / tệp vi phạm bị gỡ → rời khối; khôi phục → về. MỘT câu; nơi gọi đã kiểm quyền xem lần xử lý.
 */
export function tepCuaXuLy(measureId: number, tepBo: readonly number[]): { tep: AttachmentRow[]; tepGop: TepGop[] } {
  const bo = new Set(tepBo);
  const ds = tepLanXuLy(measureId);
  return {
    tep: ds.filter((f) => f.ownerType === 'discipline_measure'),
    tepGop: ds.filter((f) => f.ownerType === 'violation').map((f) => ({ ...f, bo: bo.has(f.id) })),
  };
}

/** Sửa danh sách tệp bỏ (bỏ / lấy lại tệp gộp; Hoàn tác = gửi lại danh sách cũ). Quyền = thêm / gỡ tệp của lần xử lý (`measureOwner`); lần đã thu hồi chỉ xem. */
export function suaTepBo(p: Principal, measureId: number, v: { tepBo?: unknown }): { tepBo: number[]; tep: AttachmentRow[]; tepGop: TepGop[] } {
  const m = loadXuLy(measureId);
  measureOwner(measureId).requireEdit(p);
  if (m.status === 'thu_hoi' || m.status === 'huy') throw badRequest(m.status === 'huy' ? DA_HUY : 'Lần xử lý đã thu hồi — chỉ xem.');
  if (m.status === 'thay_the') throw badRequest(DA_THAY);
  chanKhiChoDoiBac(m);
  if (!Array.isArray(v.tepBo)) throw badRequest('Danh sách tệp bỏ không hợp lệ.');
  const hv = hocVien(m.student_id);
  const cu = docTepBo(m.tep_bo);
  const tepBo = tx(() => {
    const ids = kiemTepBo(v.tepBo, viPhamCua(measureId));
    if (JSON.stringify(ids) === JSON.stringify(cu)) return ids;
    db().prepare('UPDATE discipline_measures SET tep_bo = ?, updated_at = ? WHERE id = ?').run(ghiTepBo(ids), nowIso(), measureId);
    writeAudit({ actorUserId: p.userId, action: 'discipline.edit_files', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · tệp của ${nhanLoaiXuLy(m.kind, m.custom_name)}`, before: { tepBo: cu }, after: { tepBo: ids } });
    return ids;
  });
  return { tepBo, ...tepCuaXuLy(measureId, tepBo) };
}

/** Panel tạo lần xử lý (chưa có id): tệp của các vi phạm đã chọn — để vẽ khối "Từ vi phạm" trước khi lưu. Quyền xem Ý thức em (BPXL không — N63 ⑤). */
export function tepViPham(p: Principal, studentId: number, violationIds: unknown): AttachmentRow[] {
  if (xemYThucHv(p, studentId) || !duocGiaoViPham(p, studentId)) requireViewStudent(p, studentId);
  const ids = [...new Set((Array.isArray(violationIds) ? violationIds : []).map(Number).filter((x) => Number.isInteger(x) && x > 0))];
  if (!ids.length || ids.length > TEP_BO_TOI_DA) throw badRequest('Chọn từ 1 vi phạm.');
  return tepCacViPham(studentId, ids);
}

export type YThucHocVien = {
  studentId: number; ten: string; maHv: string; homNay: string;
  canManage: boolean; canRecord: boolean; canSuaKhai: boolean;
  /** Liên kết "Khai bậc" (Q7, Q8): người xem xử lý được, chuỗi chưa có lần xử lý, em chưa từng khai. */
  coTheKhai: boolean;
  chuoi: { nhan: string; cycleIds: number[]; soXuLy: number };
  bac: number; bacNhan: string | null; keTiep: { kind: string; nhan: string; bac: number };
  /** N568: HV theo thang RF. */ rf: boolean;
  dongThang: ReturnType<typeof dongThang>;
  khai: EmYThuc['khai'];
  nhom: EmYThuc['nhom']; han: string | null; hanXem: string | null; soBatBuoc: number; /** N524 ⑤: đủ 3 vi phạm / 2 tuần — không nâng bậc phải qua Head. */ duBa: boolean; soMoi: number; quaHanNgay: number | null;
  deXuat: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet'; han: string | null; quaHan: boolean } | null;
  /** N184: lần xử lý đang đi (`EmYThuc.lanDangDi`) — có thì "Xử lý vi phạm" mở lần này, vi phạm chờ gộp vào (không tạo lần mới). */
  lanDangDi: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet' } | null;
  /** N384 luật 5: lần còn dở (`EmYThuc.lanDo`) — hộp hỏi "Đưa vào lần đang có" / "Tạo lần mới". */
  lanDo: EmYThuc['lanDo'];
  /** Đã có thẻ Báo QL đang chờ cho em (thanh cam "đã báo QL"). */
  daBaoQl: boolean;
  /** PTA rà #3047 (K8): em đang ở Lưu trữ (Kết thúc học / Tạm dừng) — dòng trạng thái "Đã dừng · HV kết thúc học · ngày" của việc đã đóng. Cùng câu đọc học viên. */
  luuTru: { luc: string; ketThuc: boolean } | null;
  gvcn: string | null;
  phamVi: 'chuoi' | 'tat-ca';
  /** N304: đang xem lộ trình cũ — chỉ đọc (mọi quyền ghi đã tắt). */
  chiXem?: true;
  /** N363: lộ trình cũ — GVCN và cấp cao hơn vẫn thêm / sửa / xoá vi phạm (lần xử lý thì không). */
  suaViPhamCu?: boolean;
  viPham: (ViolationView & { soTep: number })[];
  macDinh: { tick: number[]; cuHon: number[] };
  dongThoiGian: DongThoiGianYt[];
  /** Dòng chữ cuối (K3 §4f): số vi phạm trong phạm vi, theo nhóm. */
  demCuoi: { tong: number; theoNhom: { nhom: string; so: number }[] };
  /** UI-Y-THUC-HV: dòng trạng thái "Duyệt · thu hồi | Trao đổi với PH (TVV)" — cùng hàng em của bảng lớp (`hangCuaEm`). */
  hang: Pick<DongEm, 'xuLyGanNhat' | 'thuHoi' | 'baoPh'> & {
    /** N279 ⑤: Head từ chối mà chưa gửi lại — lý do hiện ngay trong panel Xử lý vi phạm. */
    tuChoi: { id: number; nhan: string; lyDo: string | null; nguoi: string | null; luc: string | null } | null };
  /** TINH-HINH: tình hình học tập hai chiều GV ↔ TVV của em (mới nhất trước). */
  tinhHinh: TinhHinhView[]; tvv: string | null;
  /** TINH-HINH: "Báo tình hình" (quyền ghi vi phạm) · "Hỏi tình hình" (TVV của em / cùng chi nhánh / QL — `coTheGhi`). */
  coTheBao: boolean; coTheHoi: boolean;
  /** MA-QL-VIEC (PTA 16/11): người xem xử lý được VÀ là người duyệt (QL / Quản trị) — cách khác Nâng 1 bậc lưu là chốt ngay ("Lưu xử lý"), không gửi rồi tự duyệt. */
  qlApThang: boolean;
  /** N70: người xem sửa bậc đã khai thì KHÔNG áp ngay — thành yêu cầu chờ Head (nút "Gửi Head duyệt"); Head / Quản trị = false (áp ngay). */
  suaKhaiCanDuyet: boolean;
  /** N70: người xem mở được hộp Chờ duyệt (Head / Quản trị) — liên kết "Mở Chờ duyệt ›" ở dải yêu cầu chờ; CX duyệt được thẻ nhưng không có hộp. */
  moHopDuyet: boolean;
};

/** N279 ⑤: lý do · người · lúc Head từ chối của một lần đề xuất — một câu theo chỉ mục `ix_ycd_doi_tuong`, chỉ chạy khi HV có lần bị từ chối chưa gửi lại. */
const lyDoTuChoi = (measureId: number) => (db().prepare(
  `SELECT y.ly_do_tu_choi AS lyDo, u.full_name AS nguoi, y.xu_ly_luc AS luc FROM yeu_cau_duyet y LEFT JOIN users u ON u.id = y.nguoi_duyet
    WHERE y.doi_tuong_loai = 'discipline_measure' AND y.doi_tuong_id = ? AND y.loai = 'y_thuc' AND y.trang_thai = 'tu_choi' ORDER BY y.id DESC LIMIT 1`)
  .get(measureId) as { lyDo: string | null; nguoi: string | null; luc: string | null } | undefined) ?? { lyDo: null, nguoi: null, luc: null };

/** N304: tab Ý thức của một lộ trình cũ — đủ vi phạm, nhắc nhở, lần xử lý và bậc của lộ trình đó; KHÔNG quyền ghi nào, không dòng "đang chờ". */
function yThucLoTrinhCu(p: Principal, hv: ReturnType<typeof hocVien>, em: EmYThuc, homNay: string, loTrinh: number): YThucHocVien {
  const studentId = em.studentId;
  const viPham = violationsByIds(em.dsViPham.filter((v) => v.cycleId != null && em.chuoi.includes(v.cycleId)).map((v) => v.id))
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.id - a.id);
  /* Vi phạm của đề xuất chờ Head / đã duyệt: chỉ hiện ở dòng của lần đó, như lần đã xử lý. */
  const trongDeXuat = new Set(em.xuLy.filter((m) => m.status === 'cho_duyet' || m.status === 'da_duyet').flatMap((m) => m.violationIds));
  return {
    studentId, ten: hv.full_name, maHv: hv.student_code, homNay, chiXem: true, suaViPhamCu: suaDuocViPhamLoTrinhCu(p, { student_id: studentId, cycle_id: loTrinh }),
    canManage: false, canRecord: false, canSuaKhai: false, coTheKhai: false, qlApThang: false, suaKhaiCanDuyet: false, coTheBao: false, coTheHoi: false, moHopDuyet: false,
    chuoi: { nhan: em.nhanChuoi, cycleIds: em.chuoi, soXuLy: em.soXuLyChuoi },
    bac: em.bac, bacNhan: em.bac > 0 ? nhanLoaiXuLy(kindCuaBac(em.bac, em.rf)) : null,
    keTiep: { kind: em.keTiep.kind, nhan: nhanLoaiXuLy(em.keTiep.kind), bac: em.keTiep.bac },
    rf: em.rf, dongThang: dongThang(em.bac, em.khai, em.rf), khai: em.khai && { ...em.khai, coTheSua: false, cho: null },
    nhom: null, han: null, hanXem: null, soBatBuoc: 0, duBa: false, soMoi: 0, quaHanNgay: null, deXuat: null, lanDangDi: null, lanDo: null, luuTru: null, daBaoQl: false, gvcn: null, tvv: hv.tvv ?? null,
    phamVi: 'tat-ca', viPham: viPham.map((v) => ({ ...v, soTep: 0 })), macDinh: { tick: [], cuHon: [] }, demCuoi: { tong: 0, theoNhom: [] },
    dongThoiGian: dongThoiGian([studentId], new Map([[studentId, em]]), { chiTrongChuoi: true, homNay })
      .map(({ dangCho: _, ...x }) => (x.loai === 'vi-pham' && trongDeXuat.has(x.id) ? { ...x, trangThai: 'cho_duyet' } : x) as DongThoiGianYt),
    hang: { xuLyGanNhat: null, tuChoi: null, thuHoi: null, baoPh: null },
    /* Tình hình học tập không chia theo lộ trình: vẫn đủ, chỉ đọc. */
    tinhHinh: tinhHinhCuaEm(p, [studentId], homNay).map((x) => ({ ...x, coTheSua: false, coTheTraLoi: false, hoanTacDuoc: false, baoPh: x.baoPh && { ...x.baoPh, coTheGhi: false } })),
  };
}

type TuyChonYThuc = { phamVi?: 'chuoi' | 'tat-ca'; /** N304: lộ trình hồ sơ đang mở (`?lo-trinh=`). */ loTrinh?: number };
const viPhamCuaEm = (em: EmYThuc) => violationsByIds(em.dsViPham.map((v) => v.id));
/** Một câu: thẻ Báo QL đang chờ + tên GVCN ("Người xử lý", UI-3 — câu con theo khoá chính) + người xem đang được giao việc này (N287). */
const dongMot = (p: Principal, studentId: number, em: EmYThuc, nguoiGiu: number | null) => db().prepare(
  `SELECT EXISTS (SELECT 1 FROM yeu_cau_duyet WHERE loai = 'bao_len_y_thuc' AND doi_tuong_loai = 'hoc_vien_y_thuc' AND doi_tuong_id = ? AND trang_thai = 'cho') AS bao,
            (SELECT full_name FROM users WHERE id = ?) AS gvcn, ${DUOC_GIAO_VP_SQL} AS giao`,
).get(studentId, nguoiGiu ?? em.gvcnId ?? 0, studentId, p.userId, p.userId) as { bao: number; gvcn: string | null; giao: number };
const giuViPham = (studentId: number, trang: Map<number, EmYThuc>, homNay: string) => (trang.get(studentId)!.conViecXuLy ? nguoiGiuYThuc(trang, homNay).get(`x:${studentId}`) ?? null : null);
/** Quyền mở panel Ý thức của HV: xem được HV, xử lý được Ý thức, người của việc Xác nhận cấp bậc, hoặc được giao việc Vi phạm; không thì 403. `vaiKhai` chỉ đọc khi hai quyền đầu không có. */
export function cuaYThucHv(p: Principal, studentId: number) {
  napTruocPhamVi([studentId]);
  const hv = hocVien(studentId);
  /* N287: người được giao việc Vi phạm mở được panel dù không xem được HV — chỉ đợt này, không Tình hình. */
  const quyenGoc = canManageDiscipline(p, studentId);
  const xemHv = xemYThucHv(p, studentId);
  const vaiKhai = xemHv || quyenGoc ? null : vaiKhaiBacEm(p.userId, studentId);
  if (!xemHv && !quyenGoc && !vaiKhai && !duocGiaoViPham(p, studentId)) requireViewStudent(p, studentId);
  return { hv, quyenGoc, xemHv, vaiKhai };
}
/** Đợt 28b (`docTruocSauCong`): câu đọc không chờ nhau của `yThucHocVien`, khai sau khi qua `cuaYThucHv`. Mở lộ trình khác (`lo-trinh`): chỉ khai phần chung. */
export function docYThucHocVien(p: Principal, sid: number, o: TuyChonYThuc): (() => unknown)[] {
  const homNay = demoToday(), trang = () => trangThaiYThuc([sid], homNay), xem = () => { napTruocPhamVi([sid]); return xemYThucHv(p, sid); };
  const chung = [() => yThucHocVien(p, sid, o), () => { napTruocPhamVi([sid]); if (!canManageDiscipline(p, sid)) vaiKhaiBacEm(p.userId, sid); }, ...docTrangThai([sid], homNay),
    () => { if (xem()) tinhHinhCuaEm(p, [sid], homNay); }];
  if (o.loTrinh != null) return chung;
  const tuyChon = () => ({ chiTrongChuoi: !(xem() && o.phamVi === 'tat-ca'), danhDauChuoi: xem() && o.phamVi === 'tat-ca', p, homNay, kqHop: xem() });
  return [...chung, () => viPhamCuaEm(trang().get(sid)!), () => dongMot(p, sid, trang().get(sid)!, giuViPham(sid, trang(), homNay)), ...docDongThoiGian([sid], trang, tuyChon)];
}

export function yThucHocVien(p: Principal, studentId: number, o: TuyChonYThuc = {}): YThucHocVien {
  const { hv, quyenGoc, xemHv, ...cua } = cuaYThucHv(p, studentId);
  /* Đợt 3 (N287 ③): người của việc Xác nhận cấp bậc lớp em đọc được panel; người phụ trách khai / sửa khai được (như quyền gốc), người theo dõi chỉ xem. */
  const vaiKhai = xemHv && !quyenGoc ? vaiKhaiBacEm(p.userId, studentId) : cua.vaiKhai;
  const khaiGoc = quyenGoc || vaiKhai === 'phu_trach';
  const homNay = demoToday();
  const trang = trangThaiYThuc([studentId], homNay);
  if (o.loTrinh != null && !trang.get(studentId)!.chuoi.includes(o.loTrinh)) {
    requireViewStudent(p, studentId);
    const cu = trangThaiLoTrinhCu(studentId, o.loTrinh, homNay);
    if (!cu) throw notFound('Không tìm thấy lộ trình của học viên này');
    return yThucLoTrinhCu(p, hv, cu, homNay, o.loTrinh);
  }
  const em = trang.get(studentId)!;
  const phamVi = xemHv && o.phamVi === 'tat-ca' ? 'tat-ca' : 'chuoi';
  const trongChuoi = (cycleId: number | null) => phamVi === 'tat-ca' || !em.chuoi.length || (cycleId != null && em.chuoi.includes(cycleId));
  const tatCa = viPhamCuaEm(em).sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.id - a.id);
  /* Vi phạm chưa đóng luôn hiện (kể cả ghi ở chuỗi trước) — việc còn dở không được giấu theo phạm vi. */
  const viPham = tatCa.filter((v) => trongChuoi(v.cycleId) || (v.trangThai !== 'da_xu_ly' && v.trangThai !== 'cho_duyet'));
  /* RC03 (a) + N219 A3: người GIỮ việc Vi phạm (em rời lớp gốc trước hạn / quá hạn / Head làm thay) — cùng hàm với Công việc (`nguoiGiuYThuc`) và quyền máy chủ
     (`requireLamViecYThuc`): panel cho họ nút Chỉ ghi nhận / Xác nhận xử lý, "Người xử lý" là họ. Khai bậc / sửa khai vẫn theo quyền gốc (máy chủ chỉ mở việc đó). */
  const nguoiGiu = giuViPham(studentId, trang, homNay);
  const demNhom = new Map<string, number>();
  for (const v of viPham) for (const c of v.categories) demNhom.set(c, (demNhom.get(c) ?? 0) + 1);   // N82: vi phạm nhiều nhóm đếm ở mỗi nhóm
  const mot = dongMot(p, studentId, em, nguoiGiu);
  const canManage = quyenGoc || !!mot.giao || giuQuanYThuc(p, studentId, nguoiGiu);
  const daBaoQl = !!mot.bao;
  /* UI-3 (mockup K3 "2 tệp ›"): số tệp bằng chứng của các vi phạm đang hiện — một câu theo lô (một em, vài dòng). */
  const soTep = new Map<number, number>();
  if (viPham.length) for (const r of db().prepare(`SELECT owner_id, COUNT(*) AS n FROM attachments WHERE owner_type = 'violation' AND owner_id IN (${DS_JSON}) GROUP BY owner_id`)
    .all(JSON.stringify(viPham.map((v) => v.id))) as { owner_id: number; n: number }[]) soTep.set(r.owner_id, r.n);
  const quaHan = Math.max(0, ...[...em.viPham.values()].map((t) => t.quaHanNgay ?? 0)) || null;
  return {
    studentId, ten: hv.full_name, maHv: hv.student_code, homNay,
    canManage, canRecord: can(p, PERMISSIONS.VIOLATION_RECORD, { studentId, classId: em.lopId }),
    canSuaKhai: !!em.khai && (duyetYThuc(p, { studentId }) || (khaiGoc && em.khai.coTheSua)),
    coTheKhai: khaiGoc && khaiMoDuoc(em),   // N66: cả khi chuỗi đã có lần xử lý trên web
    qlApThang: quyenGoc && duyetYThuc(p, { studentId }),
    suaKhaiCanDuyet: khaiGoc && !duyetYThuc(p, { studentId }),
    moHopDuyet: can(p, PERMISSIONS.REQUEST_APPROVE, { studentId }),
    chuoi: { nhan: em.nhanChuoi, cycleIds: em.chuoi, soXuLy: em.xuLy.filter((m) => m.status === 'done' && m.cycleId != null && em.chuoi.includes(m.cycleId)).length },
    bac: em.bac, bacNhan: em.bac > 0 ? nhanLoaiXuLy(kindCuaBac(em.bac, em.rf)) : null,
    keTiep: { kind: em.keTiep.kind, nhan: nhanLoaiXuLy(em.keTiep.kind), bac: em.keTiep.bac },
    rf: em.rf, dongThang: dongThang(em.bac, em.khai, em.rf),
    khai: em.khai,
    nhom: em.nhom, han: em.han, hanXem: em.hanXem, soBatBuoc: em.soBatBuoc, duBa: em.duBa, soMoi: em.soMoi, quaHanNgay: quaHan,
    deXuat: em.deXuat ? { id: em.deXuat.id, nhan: nhanLoaiXuLy(em.deXuat.kind, em.deXuat.customName), status: em.deXuat.status, han: em.deXuat.han, quaHan: em.deXuat.quaHan } : null,
    lanDangDi: em.lanDangDi ? { id: em.lanDangDi.id, nhan: nhanLoaiXuLy(em.lanDangDi.kind, em.lanDangDi.customName), status: em.lanDangDi.status } : null,
    lanDo: em.lanDo,
    luuTru: hv.archived_at && hv.status !== 'active' ? { luc: hv.archived_at.slice(0, 10), ketThuc: hv.status === 'finished' } : null,
    daBaoQl, phamVi, viPham: viPham.map((v) => ({ ...v, soTep: soTep.get(v.id) ?? 0, ...(v.trangThai === 'da_ghi_nhan' && laQuaCu(v.reportedOn, homNay) ? { quaCu: true as const } : {}) })),
    /* UI-3 (mockup U10 K3): "Người xử lý" — người giữ việc Vi phạm (N219 A3), không có thì GVCN lớp em đang học (một câu, chỉ khi có). */
    gvcn: mot.gvcn ?? null,
    macDinh: macDinhTick(viPham.map((v) => ({ id: v.id, t: v.trangThai, occurredOn: v.occurredOn })), homNay),
    /* N126 ㉖b: "Cả lịch sử" đánh dấu dòng ngoài chuỗi (`trongChuoi`) — hồ sơ HV xem HẾT, dòng cũ mờ + nhãn lớp. */
    dongThoiGian: dongThoiGian([studentId], trang, { chiTrongChuoi: phamVi === 'chuoi', danhDauChuoi: phamVi === 'tat-ca', p, homNay, kqHop: xemHv }),
    hang: (({ xuLyGanNhat, tuChoi, thuHoi, baoPh }) => ({ xuLyGanNhat, tuChoi: tuChoi && !em.deXuat ? { ...tuChoi, ...lyDoTuChoi(tuChoi.id) } : null, thuHoi, baoPh }))(hangCuaEm(p, em, hv.full_name, hv.student_code, homNay)),
    tinhHinh: xemHv ? tinhHinhCuaEm(p, [studentId], homNay) : [],
    /** Mockup v20 D1 "Lưu xong: TVV … nhận việc báo PH": TVV phụ trách em (cùng câu đọc học viên, không thêm câu). */
    tvv: hv.tvv ?? null,
    coTheBao: can(boVaiCx(p), PERMISSIONS.VIOLATION_RECORD, { studentId, classId: em.lopId }),   // A3-06: CX là phía TVV — mẫu "Hỏi tình hình", không "GV báo TVV"
    coTheHoi: coTheGhi(p, { consultant_user_id: hv.consultant_user_id ?? null, student_id: studentId }),
    demCuoi: {
      tong: viPham.length,
      theoNhom: [...demNhom.entries()].sort((a, b) => b[1] - a[1]).map(([k, so]) => ({ nhom: VIOLATION_CATEGORY_LABEL[k as ViolationCategory] ?? k, so })),
    },
  };
}

// ---------------------------------------------------------------- thông báo khi ghi vi phạm (V4-2, V4-5) — gọi từ violations.ts

/**
 * Sau khi ghi vi phạm (TRONG giao dịch ghi) của MỘT em — gọi một lần cho cả lần lưu. `giu`: người giữ việc Vi phạm — GVCN, lớp chưa có thì Head (`nguoiNhanTin`).
 *   · lần ghi làm em thành bắt buộc → "Cần xử lý · {HV} · 3 vi phạm trong 2 tuần · trước dd/mm" (V4-2, việc `yt_xu_ly`). Dedup em + ngày. Trả true: em này không cần tin "Vi phạm mới".
 *   · mục mới tự vào lần đang xử lý → "đã vào {lần}" (N384).
 * Vi phạm chờ quyết: tin "Vi phạm mới" gửi gộp cả lượt ở `tinViPhamMoi` (N503).
 */
export function baoKhiGhiViPham(p: Principal, em: EmYThuc, tenHv: string, giu: number | null, truocBatBuoc: boolean, o: { chiNhac?: boolean; vaoLan?: VaoLan } = {}): boolean {
  if (em.tamDung || !giu || giu === p.userId) return false;
  const homNay = demoToday(), sid = em.studentId;
  /* N230 (chủ SP 15/12): bỏ "Yêu cầu GVCN xử lý" — không còn tin `yt-yc:` mới; vi phạm cũ đã bật giữ việc (trạng thái đọc cột `yeu_cau_xu_ly`). */
  if (em.soBatBuoc > 0 && !truocBatBuoc) {
    notify({ nhom: 'viec', userId: giu, kind: 'discipline', title: `Cần xử lý · ${tenHv} · 3 vi phạm trong 2 tuần · trước ${shortDate(em.han, homNay)}`,
      entityType: 'student', entityId: sid, dedupKey: `yt-bat-buoc:${sid}:${homNay}`, duong: duongXuLy(sid) });
    return true;
  }
  if (o.vaoLan) tinDaVaoLan(giu, sid, tenHv, o.vaoLan, !!o.chiNhac);
  return false;
}

/** N384: GVCN biết mục mới đã tự vào lần xử lý nào — bấm mở lần đó. Một tin cho một lần ghi. */
function tinDaVaoLan(userId: number, studentId: number, ten: string, v: VaoLan, nhac: boolean): void {
  notify({ nhom: 'biet', userId, kind: 'discipline_de_biet', title: `${nhac ? 'Nhắc nhở mới' : 'Vi phạm mới'} · ${ten} · đã vào ${v.nhan}`,
    entityType: 'student', entityId: studentId, dedupKey: `yt-vao-lan:${v.ids.at(-1)}`, duong: duongLanXuLy(v.lanId, studentId) });
}

// ---------------------------------------------------------------- "Không xử lý" vi phạm được yêu cầu (LG-12, chủ SP lời 47, 48)

const DONG_KX = `SELECT id, student_id, reported_by, ten, category, yeu_cau_xu_ly, khong_xu_ly_luc, khong_xu_ly_ly_do FROM violations WHERE id = ?`;
function viPhamYeuCau(p: Principal, violationId: number): { r: any; em: EmYThuc } {
  const r = db().prepare(DONG_KX).get(violationId) as any;
  if (!r) throw notFound('Không tìm thấy vi phạm');
  requireManageDiscipline(p, r.student_id, MANAGE_MESSAGE);
  const em = emCua(r.student_id);
  const t = em.viPham.get(r.id);
  if (t?.t === 'da_xu_ly' || t?.t === 'cho_duyet') throw conflict('Vi phạm này đã được xử lý hoặc đang chờ Head duyệt — mở lại panel.');
  return { r, em };
}
/** LG-12 (rà #1735 P1): Hoàn tác "Không xử lý" chỉ trong 60 giây — sau đó đổi ý thì Xác nhận xử lý (lời 48). */
export const HOAN_TAC_KHONG_XU_LY_MS = 60_000;

/**
 * GVCN (hoặc QL) "Không xử lý" một vi phạm ĐƯỢC YÊU CẦU, lý do ≥ 8 ký tự → việc `yt_xu_ly` do yêu cầu xong; người ghi nhận MỘT tin (lời 48: báo lại là xong).
 * Vi phạm GIỮ, vẫn đếm luật 3 / 2 tuần; Xác nhận xử lý sau vẫn được. Em đang đủ 3 vi phạm / 2 tuần (bắt buộc theo luật): GVCN → 400, không đổi gì;
 * N50 (5) (chủ SP 16/11, B1-12): Quản lý vượt được sau một câu hỏi nêu luật — như Ghi nhận (RKC-3a), nhật ký ghi `vuotLuat`.
 * Tính là phản hồi (`phan_hoi_ngay`) cho Phân tích "Xử lý vi phạm đúng hạn". Lịch sử: `violation_history` + nhật ký.
 */
export function khongXuLy(p: Principal, violationId: number, v: { lyDo?: unknown }): { ok: true; violation: ViolationView } {
  const { r, em: em0 } = viPhamYeuCau(p, violationId);
  if (!r.yeu_cau_xu_ly) throw badRequest('Vi phạm này không có yêu cầu xử lý — dùng Xác nhận xử lý.');
  if (r.khong_xu_ly_luc) throw conflict('Vi phạm này đã ghi "Không xử lý" — mở lại panel.');
  const lyDo = String(v.lyDo ?? '').trim();
  if (lyDo.length < CHU_TOI_THIEU) throw badRequest(`Lý do không xử lý: ít nhất ${CHU_TOI_THIEU} ký tự (gửi cho người ghi vi phạm).`);
  const lyDoLuu = chuTuDo(lyDo, 'Lý do', 500)!;
  /* Rà #1735 P2: vi phạm đang bắt buộc THEO LUẬT 3 (không chỉ vì yêu cầu) → chặn trước khi ghi, trạng thái đã nạp. */
  const vuotLuat = em0.batBuocLuat.has(r.id);
  if (vuotLuat) {
    if (!duyetYThuc(p, { studentId: r.student_id })) {
      throw badRequest('HV đang có 3 vi phạm trong 2 tuần — phải Xác nhận xử lý theo luật, không ghi "Không xử lý" được (Head vượt được).');
    }
    canXacNhan('HV đang có 3 vi phạm trong 2 tuần — vẫn "Không xử lý" (bỏ qua luật xử lý)?', undefined, 'Vẫn không xử lý');
  }
  const hv = hocVien(r.student_id);
  const luc = nowIso();
  tx(() => {
    db().prepare('UPDATE violations SET khong_xu_ly_luc = ?, khong_xu_ly_boi = ?, khong_xu_ly_ly_do = ?, khong_xu_ly_vuot = ? WHERE id = ?').run(luc, p.userId, lyDoLuu, vuotLuat ? 1 : 0, r.id);
    ghiPhanHoi([r.id]);
    xoaNho();
    chotHanXuLy([r.student_id]);
    addHistory(r.id, 'khong_xu_ly', null, lyDoLuu, p.userId, lyDoLuu);
    writeAudit({ actorUserId: p.userId, action: 'violation.khong_xu_ly', entityType: 'violation', entityId: r.id,
      entityLabel: `${hv.student_code} · Không xử lý`, after: { lyDo: lyDoLuu, ...(vuotLuat ? { vuotLuat: true } : {}) } });
    if (r.reported_by !== p.userId) {
      const ten = r.ten || (VIOLATION_CATEGORY_LABEL[r.category as ViolationCategory] ?? r.category);
      notify({ nhom: 'biet', userId: r.reported_by, kind: 'discipline_de_biet', title: `Không xử lý vi phạm · ${hv.full_name} · ${ten} · ${p.fullName}`, body: lyDoLuu.slice(0, 120),
        entityType: 'student', entityId: r.student_id, dedupKey: `yt-khong:${r.id}:${luc}`, duong: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }) });
    }
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([r.id])[0] };
}

/** Hoàn tác "Không xử lý": vi phạm về được yêu cầu (việc `yt_xu_ly` lại có, hạn cũ); tin chưa đọc của người ghi bị gỡ; lịch sử + nhật ký. */
export function hoanTacKhongXuLy(p: Principal, violationId: number): { ok: true; violation: ViolationView } {
  const { r } = viPhamYeuCau(p, violationId);
  if (!r.khong_xu_ly_luc) throw conflict('Vi phạm này chưa ghi "Không xử lý" — mở lại panel.');
  if (Date.now() - Date.parse(r.khong_xu_ly_luc) > HOAN_TAC_KHONG_XU_LY_MS) {
    throw conflict('Quá thời gian Hoàn tác — muốn xử lý thì bấm Xác nhận xử lý.');
  }
  const hv = hocVien(r.student_id);
  tx(() => {
    db().prepare('UPDATE violations SET khong_xu_ly_luc = NULL, khong_xu_ly_boi = NULL, khong_xu_ly_ly_do = NULL, khong_xu_ly_vuot = 0 WHERE id = ?').run(r.id);
    /* Phản hồi do chính "Không xử lý" ghi (vi phạm chưa nằm trong lần xử lý nào) → bỏ, để Phân tích đo lại theo lần phản hồi thật. */
    db().prepare(`UPDATE violations SET phan_hoi_ngay = NULL WHERE id = ? AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = violations.id)`).run(r.id);
    xoaNho();
    chotHanXuLy([r.student_id], { trang: new Map([[r.student_id, emCua(r.student_id)]]), tinVe: [r.id] });
    addHistory(r.id, 'khong_xu_ly', r.khong_xu_ly_ly_do, null, p.userId, 'Hoàn tác');
    writeAudit({ actorUserId: p.userId, action: 'violation.khong_xu_ly.hoan_tac', entityType: 'violation', entityId: r.id,
      entityLabel: `${hv.student_code} · Hoàn tác Không xử lý`, before: { lyDo: r.khong_xu_ly_ly_do } });
    db().prepare('DELETE FROM notifications WHERE dedup_key = ? AND read_at IS NULL').run(`yt-khong:${r.id}:${r.khong_xu_ly_luc}`);
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([r.id])[0] };
}

// ---------------------------------------------------------------- Khôi phục từ Lịch sử (N158, PTA chốt 09/12 — mockup B #2752)

const DONG_KP = 'SELECT id, student_id, khoi_phuc_luc, rut_luc FROM violations WHERE id = ?';
function dongKhoiPhuc(violationId: number): any {
  const r = db().prepare(DONG_KP).get(violationId) as any;
  if (!r) throw notFound('Không tìm thấy vi phạm');
  return r;
}
function viPhamKhoiPhuc(p: Principal, r: any): any {
  requireLamViecYThuc(p, r.student_id, MANAGE_MESSAGE, ptXuLy(r.student_id), 'xu_ly');   // RC03 (a): người giữ việc (N219 A3) như nút trong panel
  return r;
}

/** Vi phạm "Đã ghi nhận" (Chỉ ghi nhận / bị bỏ ra) → về "Chờ GVCN quyết", việc sinh lại (N246); mốc bỏ ra tính lại từ lúc này. Lịch sử `khoi_phuc` (cũ → mới) + nhật ký. */
export function khoiPhucViPham(p: Principal, violationId: number): { ok: true; violation: ViolationView } {
  const r = dongKhoiPhuc(violationId);
  if (r.rut_luc) return khoiPhucRut(p, r.id);   // Đợt 40b: vi phạm máy tự rút, quyền riêng
  const em = emCua(r.student_id);
  const t = em.viPham.get(r.id);
  if (t?.t !== 'da_ghi_nhan' && lanKhoiPhucRut(r)) throw conflict(DA_KHOI_PHUC);
  viPhamKhoiPhuc(p, r);
  /* Chỉ "Đã ghi nhận" — không "Không xử lý", không "Dừng — HV vào Lưu trữ" (cùng `da_ghi_nhan`, Khôi phục không đổi gì). */
  if (t?.t !== 'da_ghi_nhan' || t.dung || em.dsViPham.find((v) => v.id === r.id)?.khongXuLy) throw conflict('Vi phạm này không ở trạng thái Đã ghi nhận — mở lại panel.');
  const luc = nowIso();
  tx(() => {
    db().prepare('UPDATE violations SET khoi_phuc_luc = ? WHERE id = ?').run(luc, r.id);
    xoaNho();
    chotHanXuLy([r.student_id]);
    addHistory(r.id, 'khoi_phuc', r.khoi_phuc_luc ?? null, luc, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'violation.khoi_phuc', entityType: 'violation', entityId: r.id, entityLabel: `${hocVien(r.student_id).student_code} · Khôi phục từ Lịch sử` });
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([r.id])[0] };
}

/** Hoàn tác Khôi phục (60 giây, như "Không xử lý"): mốc về giá trị trước (lịch sử `khoi_phuc` mới nhất) — vi phạm về Lịch sử. */
export function hoanTacKhoiPhuc(p: Principal, violationId: number): { ok: true; violation: ViolationView } {
  const r = dongKhoiPhuc(violationId);
  const rut = lanKhoiPhucRut(r);
  if (rut) return hoanTacKhoiPhucRut(p, r.id, rut);
  if (!r.rut_luc) viPhamKhoiPhuc(p, r);
  if (r.rut_luc || !r.khoi_phuc_luc) throw conflict('Vi phạm này chưa được Khôi phục — mở lại panel.');
  if (Date.now() - Date.parse(r.khoi_phuc_luc) > HOAN_TAC_KHONG_XU_LY_MS) throw conflict('Quá thời gian Hoàn tác — vi phạm đã ở cụm chờ.');
  const ls = db().prepare(`SELECT old_value FROM violation_history WHERE violation_id = ? AND field = 'khoi_phuc' AND new_value = ? ORDER BY id DESC LIMIT 1`).get(r.id, r.khoi_phuc_luc) as any;
  tx(() => {
    db().prepare('UPDATE violations SET khoi_phuc_luc = ? WHERE id = ?').run(ls?.old_value ?? null, r.id);
    xoaNho();
    chotHanXuLy([r.student_id]);
    addHistory(r.id, 'khoi_phuc', r.khoi_phuc_luc, null, p.userId, 'Hoàn tác');   // dòng Hoàn tác: mới = rỗng (nhãn "Hoàn tác Khôi phục")
    writeAudit({ actorUserId: p.userId, action: 'violation.khoi_phuc.hoan_tac', entityType: 'violation', entityId: r.id, entityLabel: `${hocVien(r.student_id).student_code} · Hoàn tác Khôi phục` });
  });
  xoaNho();
  return { ok: true, violation: violationsByIds([r.id])[0] };
}

// ---------------------------------------------------------------- "Chỉ ghi nhận" (N246 luật 2, chủ SP 17/12)

/** Câu lý do khi "Chỉ ghi nhận" bị chặn (luật 3 / yêu cầu xử lý) — web hiện cùng câu tại chỗ nút. */
export const CHU_PHAI_XU_LY = '3 vi phạm trong 2 tuần, phải xử lý';

/**
 * GVCN (hoặc Head / người giữ việc theo N219 A3) "Chỉ ghi nhận": MỌI vi phạm đang "Chờ GVCN quyết" của em → "Đã ghi nhận" (`ghi_nhan_luc` = bây giờ, `ghi_nhan_boi`),
 * việc "Vi phạm · {em}" xong. Em đang bắt buộc xử lý (luật 3 / yêu cầu / Head từ chối) → 400 kèm lý do, không đổi gì. Vi phạm vẫn đếm luật 3, vẫn đưa vào lần xử lý sau được.
 * Tính là phản hồi (`phan_hoi_ngay`) cho Phân tích (đúng hạn). Lịch sử `ghi_nhan` + nhật ký.
 */
export function chiGhiNhan(p: Principal, studentId: number): { ok: true; ids: number[]; luc: string } {
  requireLamViecYThuc(p, studentId, MANAGE_MESSAGE, ptXuLy(studentId), 'xu_ly');
  const em = emCua(studentId);
  if (!em) throw notFound('Không tìm thấy học viên');
  if (em.soBatBuoc > 0) throw badRequest(CHU_PHAI_XU_LY);
  const ids = em.dsViPham.filter((v) => { const k = em.viPham.get(v.id); return !!k && (k.t === 'moi' || k.lyDoQuaHan === 'xem'); }).map((v) => v.id);
  if (!ids.length) throw conflict('Không còn vi phạm chờ xử lý — mở lại panel.');
  const hv = hocVien(studentId);
  const luc = nowIso();
  tx(() => {
    db().prepare(`UPDATE violations SET ghi_nhan_luc = ?, ghi_nhan_boi = ? WHERE id IN (SELECT value FROM json_each(?))`).run(luc, p.userId, JSON.stringify(ids));
    ghiPhanHoi(ids);
    xoaNho();
    chotHanXuLy([studentId]);
    xongViecXuLy([studentId], { conDeXuat: true });   // BAOPH-0: dòng giao việc của đợt này kết thúc
    for (const id of ids) addHistory(id, 'ghi_nhan', null, luc, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'violation.ghi_nhan', entityType: 'student', entityId: studentId,
      entityLabel: `${hv.student_code} · Chỉ ghi nhận ${ids.length} vi phạm`, after: { ids } });
  });
  xoaNho();
  return { ok: true, ids, luc };
}

/** Hoàn tác "Chỉ ghi nhận" (60 giây, như "Không xử lý"): lần ghi nhận gần nhất của CHÍNH người này cho em → bỏ dấu, việc về như cũ (hạn cũ). */
export function hoanTacGhiNhan(p: Principal, studentId: number): { ok: true; ids: number[] } {
  requireLamViecYThuc(p, studentId, MANAGE_MESSAGE, () => (duocGiaoViPham(p, studentId) ? p.userId : null), 'xu_ly');   // N287: việc vừa xong vẫn là của người được giao
  const tu = new Date(Date.now() - HOAN_TAC_KHONG_XU_LY_MS).toISOString();
  const ds = db().prepare(`SELECT id, ghi_nhan_luc FROM violations WHERE student_id = ? AND ghi_nhan_boi = ? AND ghi_nhan_luc >= ? AND chi_nhac = 0
                                AND ghi_nhan_luc <> created_at`)   /* GVCN tự ghi (dấu = lúc tạo) không phải lần "Chỉ ghi nhận" */
    .all(studentId, p.userId, tu) as { id: number; ghi_nhan_luc: string }[];
  const luc = ds.map((r) => r.ghi_nhan_luc).sort().pop();
  if (!luc) throw conflict('Quá thời gian Hoàn tác — muốn đổi ý thì Khôi phục từng vi phạm.');
  const ids = ds.filter((r) => r.ghi_nhan_luc === luc).map((r) => r.id);
  const hv = hocVien(studentId);
  tx(() => {
    db().prepare(`UPDATE violations SET ghi_nhan_luc = NULL, ghi_nhan_boi = NULL WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
    /* Phản hồi do chính lần ghi nhận này ghi (vi phạm chưa nằm trong lần xử lý nào) → bỏ, như Hoàn tác "Không xử lý". */
    db().prepare(`UPDATE violations SET phan_hoi_ngay = NULL WHERE id IN (SELECT value FROM json_each(?))
                   AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = violations.id)`).run(JSON.stringify(ids));
    db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id = ? AND phu_trach_id = ? AND trang_thai = 'xong' AND NOT ${DE_XUAT_CUA_DONG_SQL}`).run(studentId, p.userId);   // N287: việc về lại người được giao, như Hoàn tác xử lý
    xoaNho();
    chotHanXuLy([studentId], { tinVe: ids });
    for (const id of ids) addHistory(id, 'ghi_nhan', luc, null, p.userId, 'Hoàn tác');
    writeAudit({ actorUserId: p.userId, action: 'violation.ghi_nhan.hoan_tac', entityType: 'student', entityId: studentId,
      entityLabel: `${hv.student_code} · Hoàn tác Chỉ ghi nhận`, before: { ids } });
  });
  xoaNho();
  return { ok: true, ids };
}

/** Em đang bắt buộc xử lý chưa (trước khi ghi thêm) — để chỉ báo "3 vi phạm trong 2 tuần" ở lần ghi làm em bắt buộc. */
export function dangBatBuoc(studentId: number, em: EmYThuc = emCua(studentId)): boolean {
  return em.soBatBuoc > 0;
}


// ---------------------------------------------------------------- Đề xuất QL duyệt (V4-9, V4-10, Q10, Q11, T30) — thẻ `y_thuc`

/**
 * Bước 1: tạo NHÁP (`nhap`, nội bộ, không vào trạng thái) để có chủ cho tệp/liên kết bằng chứng. Loại: WL 3 (bất kỳ lúc nào, không đẩy bậc) ·
 * Meeting CX/GĐCN · Đình chỉ học tạm thời · Khác (tên ≥ 3 ký tự — T30) · LUAT-5 "không tăng bậc": bậc thang ≤ bậc hiện tại (lặp hoặc nhẹ hơn —
 * bậc em không đổi vì `bacHienTai` = max). Mô tả (lý do) ≥ 8 ký tự, bắt buộc.
 */
export function deXuat(p: Principal, studentId: number, v: { kind?: unknown; customName?: unknown; violationIds?: unknown; note?: unknown; moLuc?: unknown; taoMoi?: unknown }) {
  const hv = hocVien(studentId);
  requireLamViecYThuc(p, studentId, MANAGE_MESSAGE, ptXuLy(studentId), 'xu_ly');   // BAOPH-0 (4.6)
  const kind = String(v.kind ?? '') as MeasureKind;
  const em = emCua(studentId);
  chanLanMoi(em, v.taoMoi);
  if (!deXuatHopLe(kind, em)) {
    throw badRequest('Chọn cách cần Head duyệt: Không nâng bậc VP (bậc hiện tại hoặc thấp hơn) · Vượt bậc (cao hơn bậc kế) · Ngoài thang (WL3 · Meeting CX/GĐCN · Đình chỉ học tạm thời · Khác).');
  }
  let customName: string | null = null;
  if (kind === 'other') {
    customName = String(v.customName ?? '').trim();
    const loi = kiemGhiRoKhac(customName);
    if (loi) throw badRequest(`Loại "Khác": ${loi}.`);
    customName = customName.slice(0, 120);
  }
  const note = moTa(v.note);
  const ids = viPhamChon(em, v.violationIds);
  const khoaTep: string[] = [];
  const kq = tx(() => {
    donNhapCu(studentId, p.userId, khoaTep);
    const info = db().prepare(
      `INSERT INTO discipline_measures (id, student_id, cycle_id, class_id, kind, custom_name, status, owner_user_id, note, created_at, created_by, mo_luc)
       VALUES (${SO_LAN_MOI},?,?,?,?,?, 'nhap', ?,?,?,?,?)`,
    ).run(studentId, em.cycleId, em.lopId, kind, customName, p.userId, note, nowIso(), p.userId, v.taoMoi === true ? MO_LUC_GIU_CHO : kiemMoLuc(v.moLuc));
    const id = Number(info.lastInsertRowid);
    const link = db().prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)');
    for (const vid of ids) link.run(id, vid, p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'discipline.propose', entityType: 'discipline_measure', entityId: id,
      entityLabel: `${hv.student_code} · nháp ${nhanLoaiXuLy(kind, customName)}`, after: { kind, violations: ids } });
    return { id, kind, nhan: tenLanXuLy(kind, customName, cachDeXuat(kind, em.bac) === 'khong_nang') };
  });
  xoaTepSauGiaoDich(khoaTep);
  return kq;
}

/** Mã chọn được cho HV: thang của lộ trình HV (N568) + ngoài thang. */
const kindChonDuoc = (kind: string, rf: boolean): boolean => (NGOAI_THANG as readonly string[]).includes(kind) || thangCua(rf).some((x) => x.kind === kind);
/** Cách khác mặc định cần QL: Không nâng · Vượt bậc (TINH-HINH: cao hơn bậc kế) · Ngoài thang — tức mọi mã chọn được trừ đúng bậc kế. */
const deXuatHopLe = (kind: string, em: Pick<EmYThuc, 'rf' | 'bac' | 'keTiep'>): boolean => kindChonDuoc(kind, em.rf) && kind !== em.keTiep.kind;
/** N568: dữ liệu thẻ duyệt của HV RF mang cờ để thẻ đọc đúng tên bậc; lộ trình khác không thêm gì. */
const coRf = (em: Pick<EmYThuc, 'rf'>): { rf?: true } => (em.rf ? { rf: true } : {});
/** Cách của đề xuất (thẻ QL, web) — tính lúc gửi. */
export const cachDeXuat = (kind: string, bac: number): 'ngoai' | 'khong_nang' | 'vuot' =>
  ((NGOAI_THANG as readonly string[]).includes(kind) ? 'ngoai' : khongTangBac(kind, bac) ? 'khong_nang' : 'vuot');

/**
 * Bước 2: GỬI — tệp / liên kết tuỳ chọn (N117: không chỗ nào bắt tệp). TRONG MỘT giao dịch: nháp → `cho_duyet` + thẻ `y_thuc` (bằng chứng = id tệp,
 * `duLieu` = loại + bậc kế lúc gửi để thẻ nói "bậc kế tiếp đang là …" — M-11). Hạn duyệt 5 ngày (mặc định của loại).
 */
export function guiDeXuat(p: Principal, measureId: number, v: { taoMoi?: unknown } = {}) {
  const m = db().prepare('SELECT * FROM discipline_measures WHERE id = ?').get(measureId) as any;
  if (!m) throw notFound('Không tìm thấy đề xuất');
  const hv = hocVien(m.student_id);
  requireLamViecYThuc(p, m.student_id, MANAGE_MESSAGE, ptXuLy(m.student_id), { taoBoi: m.created_by ?? null });   // BAOPH-0 (4.6) · N83: lần do chính người giữ lúc hạn lập
  if (m.status !== 'nhap') throw badRequest('Đề xuất này đã gửi rồi — muốn sửa thì Rút đề xuất rồi gửi lại.');
  /* N146: đề xuất NÂNG bậc có WL (gửi Head hoặc áp thẳng) cần bằng chứng = tệp / liên kết của đề xuất (thẻ Head thấy đúng các tệp này). Lỗi → nháp còn. */
  if (deXuatNangWl(m.kind, m.student_id)) canBangChungWl(measureId);
  const tep = (db().prepare(`SELECT id FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ? ORDER BY id`).all(measureId) as any[]).map((r) => r.id as number);
  /* MA-QL-VIEC (PTA 16/11): người gửi là người duyệt (QL / Quản trị trong phạm vi em) → ÁP THẲNG một bước: không thẻ Chờ duyệt, chốt ngay như Duyệt
     (`chotDeXuatYThuc`: da_duyet + việc Trao đổi với PH TVV + tin GVCN). GVCN vẫn gửi QL duyệt như cũ. Sai: Thu hồi ở lần xử lý (QL thu hồi ngay). */
  if (duyetYThuc(p, { studentId: m.student_id })) {
    tx(() => {
      const em = emCua(m.student_id);
      chanLanMoi(em, v.taoMoi, measureId);   // N184: nháp lập trước khi lần khác được gửi
      const vIds = (db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ?').all(measureId) as any[]).map((r) => r.violation_id);
      viPhamChon(em, vIds);
      if (!deXuatHopLe(m.kind, em)) throw badRequest('Bậc đã đổi — mở lại panel.');
      const doi = db().prepare(`UPDATE discipline_measures SET status = 'cho_duyet', confirmed_by = ?, confirmed_at = ?, updated_at = ? WHERE id = ? AND status = 'nhap'`)
        .run(p.userId, nowIso(), nowIso(), measureId).changes;
      if (!doi) throw conflict('Đề xuất này vừa được gửi — mở lại.');
      ghiPhanHoi(vIds);
      /* N525: ghi cách TRƯỚC khi chốt — việc TVV, việc họp đọc quyết định đã ghi (`KHONG_NANG_SQL`). */
      writeAudit({ actorUserId: p.userId, action: 'discipline.apply', entityType: 'discipline_measure', entityId: measureId,
        entityLabel: `${hv.student_code} · Head áp ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
        after: { kind: m.kind, cach: cachDeXuat(m.kind, em.bac), violations: vIds, bangChung: tep } });
      chotDeXuatYThuc(measureId, demoToday(), p.userId);
      xongViecXuLy([m.student_id]);   // BAOPH-0 (4.6)
      dongBoSauQuyet(m.student_id);   // N301
      noiTheoDoiTuyen([[m.student_id, measureId]]);
    });
    return xemXuLy(p, measureId);
  }
  tx(() => {
    const em = emCua(m.student_id);
    chanLanMoi(em, v.taoMoi, measureId);
    const vIds = (db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ?').all(measureId) as any[]).map((r) => r.violation_id);
    viPhamChon(em, vIds);
    const doi = db().prepare(`UPDATE discipline_measures SET status = 'cho_duyet', updated_at = ? WHERE id = ? AND status = 'nhap'`).run(nowIso(), measureId).changes;
    if (!doi) throw conflict('Đề xuất này vừa được gửi — mở lại.');
    ghiPhanHoi(vIds);
    if (!deXuatHopLe(m.kind, em)) throw badRequest('Bậc đã đổi — mở lại panel.');
    /* LOI-4b: người được giao lúc gửi (null = GVCN theo luật) — Head từ chối so với giá trị này, không so GVCN lúc quyết (lớp đổi GVCN giữa chừng). */
    const giao = ptXuLy(m.student_id)() ?? null;
    xongViecXuLy([m.student_id]);   // BAOPH-0 (4.6): Xử lý vi phạm rời việc cần làm khi chờ Head — khối giao việc của đợt này kết thúc
    dongBoSauQuyet(m.student_id);   // N301
    noiTheoDoiTuyen([[m.student_id, measureId]]);
    taoYeuCau(db(), {
      loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: measureId, hocVienId: m.student_id, lopId: em.lopId,
      nguoiXin: p.userId, lyDo: m.note, bangChung: tep,
      duLieu: { kind: m.kind, customName: m.custom_name ?? null, bacKe: nhanLoaiXuLy(em.keTiep.kind), soViPham: vIds.length, soTep: tep.length, cach: cachDeXuat(m.kind, em.bac), bac: em.bac, ...coRf(em), giao },
    });
    /* N1 (sửa 12/11): lần chờ QL KHÔNG sinh việc TVV — sinh khi QL duyệt hoặc tự chốt (`chotDeXuatYThuc`). */
    writeAudit({ actorUserId: p.userId, action: 'discipline.propose', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · gửi Head ${nhanLoaiXuLy(m.kind, m.custom_name)}`, after: { bangChung: tep } });
  });
  return xemXuLy(p, measureId);
}

// ---------------------------------------------------------------- Sửa / Xoá lần xử lý đã xác nhận (PR-LUI-a1)

/** OV-7a (chủ SP 13/10, thay Q5 06/10): ai lưu được thì sửa được — GVCN lớp em (cả lần đã thực hiện) + QL / Quản trị. Lần nháp đi `xoaNhap`. */
function quyenSuaXuLy(p: Principal, m: any): boolean {
  return !CHI_XEM.has(m.status) && quyenSuaXuLyGoc(p, m);
}

/** N125 ②: lần máy huỷ vì hết vi phạm — chỉ xem (khôi phục ở Thùng rác). */
const DA_HUY = 'Lần xử lý đã huỷ (hết vi phạm) — chỉ xem.';
const DA_THAY = 'Lần xử lý đã đổi bậc (Head duyệt) — chỉ xem, sửa ở lần mới.';
/** Lần không sửa / làm việc được nữa (N159 x4: + lần đã thay · đề xuất đổi bậc đã rút). */
const CHI_XEM: ReadonlySet<string> = new Set(['nhap', 'thu_hoi', 'huy', 'thay_the', 'rut']);

/**
 * Mọi lệnh ghi lên một lần xử lý nạp lần qua đây → lần của lộ trình cũ bị chặn 403 ở một chỗ (N304).
 * ponytail: `quyetHead` — Head duyệt / từ chối / huỷ quyết định và máy tự chốt KHÔNG chặn: đề xuất ở lộ trình cũ vẫn chờ thật, chặn thì treo mãi.
 */
function loadXuLy(id: number, quyetHead = false): any {
  const m = db().prepare(`SELECT m.*, ${LT_KHAC_SQL} FROM discipline_measures m WHERE m.id = ?`).get(id) as any;
  if (!m) throw notFound('Không tìm thấy lần xử lý');
  if (!quyetHead) chanLanLoTrinhCu(m);
  return m;
}

/** Lần xử lý MỚI HƠN trong cùng chuỗi (lần đã dựa trên lần này) — mới nhất trước; không có = lần này là lần mới nhất. */
function lanSauCua(m: any, em: EmYThuc): any | null {
  /* Lần bị từ chối / nháp không phải lần "đã dựa trên lần này" — không chặn xoá. */
  const chuoi = em.chuoi;
  const trongChuoi = m.cycle_id != null && chuoi.includes(m.cycle_id);
  const sau = db().prepare(
    `SELECT id, kind, ${TEN_LAN_SQL('discipline_measures')} AS custom_name, cycle_id FROM discipline_measures WHERE student_id = ?1 AND status IN ('done', 'cho_duyet', 'da_duyet') AND id > ?2
      AND (thay_cho IS NULL OR thay_cho != ?2) ORDER BY id DESC`,   // N159 x4: đề xuất đổi bậc của chính lần này không phải "lần sau"
  ).all(m.student_id, m.id) as any[];
  return sau.find((r) => (trongChuoi ? r.cycle_id != null && chuoi.includes(r.cycle_id) : r.cycle_id === m.cycle_id)) ?? null;
}

/** `quyenKhac`: quyền đã kiểm theo đường khác (N159: người nhận việc Sửa lần xử lý — `requireLamTraLai`), chỉ kiểm trạng thái. */
function requireSuaXuLy(p: Principal, m: any, quyenKhac = false) {
  if (m.status === 'nhap') throw badRequest('Đây là đề xuất chưa gửi — đóng panel để xoá nháp.');
  if (m.status === 'thu_hoi') throw badRequest('Lần xử lý đã thu hồi — chỉ xem.');
  if (m.status === 'huy') throw badRequest(DA_HUY);
  if (m.status === 'thay_the' || m.status === 'rut') throw badRequest(DA_THAY);
  if (!quyenKhac && !quyenSuaXuLy(p, m)) throw forbidden(MANAGE_MESSAGE);
}

const dsViPhamGui = (v: unknown): number[] => [...new Set((Array.isArray(v) ? v : []).map(Number).filter((x) => Number.isInteger(x) && x > 0))];
const CAN_MOT_VI_PHAM = 'Lần xử lý phải còn ít nhất 1 vi phạm — muốn bỏ hết thì Thu hồi lần xử lý.';

/** N203: mục thuộc lộ trình đã kết thúc — không vào lần xử lý của lộ trình khác. */
const lechLoTrinh = (m: any, em: EmYThuc, cy: number | null): boolean => cy != null && cy !== m.cycle_id && em.chuoi.length > 0 && !em.chuoi.includes(cy);

/** Vi phạm thêm vào lần `m`: cùng em, chưa nằm trong lần xử lý khác còn hiệu lực. N303: nhắc nhở cũng vào được — trừ nhắc nhở đã rút, mục lộ trình cũ. */
function kiemViPhamThem(m: any, them: readonly number[]): void {
  if (!them.length) return;
  const em = emCua(m.student_id);
  for (const id of them) {
    const vp = db().prepare('SELECT student_id, cycle_id, rut_luc FROM violations WHERE id = ?').get(id) as any;
    if (!vp || vp.student_id !== m.student_id) throw badRequest('Một vi phạm đã chọn không thuộc học viên này (hoặc đã bị xoá) — xem lại danh sách rồi lưu.');
    const giu = db().prepare(
      `SELECT 1 FROM measure_violations mv JOIN discipline_measures x ON x.id = mv.measure_id
        WHERE mv.violation_id = ? AND mv.measure_id != ? AND x.status IN ('done', 'cho_duyet', 'da_duyet')`,
    ).get(id, m.id);
    if (giu) throw badRequest('Một vi phạm đã chọn đã nằm trong lần xử lý khác — mở lại panel.');
    if (vp.rut_luc) throw badRequest('Một nhắc nhở đã chọn đã rút — mở lại panel.');
    if (lechLoTrinh(m, em, vp.cycle_id)) throw badRequest('Một vi phạm đã chọn thuộc lộ trình đã kết thúc — chỉ xem, không xử lý ở lộ trình mới.');
  }
}

/** N384 luật 14: mọi mục `them` đều do CHÍNH người này vừa bỏ khỏi lần (trong hạn Hoàn tác) — cờ `hoanTac` là web gửi, không tin riêng nó khi vượt 8. */
const vuaBoRa = (p: Principal, measureId: number, them: readonly number[]): boolean =>
  (db().prepare(`SELECT COUNT(DISTINCT violation_id) AS n FROM violation_history WHERE violation_id IN (${DS_JSON}) AND field = 'measure' AND old_value = ? AND new_value IS NULL AND actor_user_id = ? AND created_at > ?`)
    .get(JSON.stringify(them), String(measureId), p.userId, new Date(Date.now() - HOAN_TAC_SUA_LAN_MS).toISOString()) as { n: number }).n === them.length;

const docViecCuaLan = (lanId: number) => db().prepare('SELECT id FROM viec_bao_ph WHERE measure_id = ?').get(lanId) as { id: number } | undefined;
/**
 * TRONG tx (Sửa vi phạm · Sửa cả lần): vi phạm của lần `cu` → `moi`. Thêm: cùng em, chưa nằm trong lần xử lý khác. Mỗi thay đổi một dòng lịch sử vi phạm;
 * vi phạm rời lần về cụm chờ từ lúc này; Trao đổi với PH "Chờ GV sửa" tính lại. Hạn xử lý + nhật ký + `updated_at` ở nơi gọi. Trả `note` sau khi đổi (câu máy tự ghi thì ghi lại, Đợt 45).
 */
function doiViPhamLan(p: Principal, m: any, cu: readonly number[], moi: readonly number[], hoanTac = false): { them: number[]; bo: number[]; note: string | null } {
  const measureId = m.id as number;
  const them = moi.filter((x) => !cu.includes(x));
  const bo = cu.filter((x) => !moi.includes(x));
  if (them.length && moi.length > VI_PHAM_TOI_DA_LAN && !(hoanTac && vuaBoRa(p, measureId, them))) throw badRequest(CHU_QUA_NHIEU);   // N384 luật 13, 14
  kiemViPhamThem(m, them);
  /* N525, N526: HV còn đủ 3 vi phạm chờ xử lý → không gom vào lần "không nâng bậc" chưa qua Head. */
  if (them.length && laKhongNang(m.kind, m.custom_name) && !(hoanTac && vuaBoRa(p, measureId, them))) {
    const em = emCua(m.student_id);
    if (em.duBa) throw conflict(chuDuBa(em.bac), { duBa: true });
  }
  let note: string | null = m.note ?? null;
  if (!them.length && !bo.length) return { them, bo, note };
  const ten = note?.startsWith('**') ? tenViPham([...cu, ...them]) : null;
  if (ten && !ghiChuNguoiGo(m, [...ten.values()])) {
    note = moTaTuDong([...moi].sort((a, b) => a - b), m.kind, ten, m.custom_name);
    db().prepare('UPDATE discipline_measures SET note = ? WHERE id = ?').run(note, measureId);
  }
  /* N159: THÊM trước, BỎ sau — xoá trước thì SQLite dùng lại rowid vừa xoá cho dòng thêm (bảng không có cột id), Hoàn tác (`ghi_dao`) không phân biệt được. */
  const link = db().prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)');
  /* N303: Hoàn tác "thêm vào lần" (mục CHÍNH người này vừa thêm) → mục về đúng trạng thái trước khi thêm; bỏ ra thường thì về cụm chờ như mới (N158). */
  const vuaThem = new Set(!hoanTac ? [] : (db().prepare('SELECT violation_id AS id FROM measure_violations WHERE measure_id = ? AND added_by = ? AND added_at > ?')
    .all(measureId, p.userId, new Date(Date.now() - HOAN_TAC_SUA_LAN_MS).toISOString()) as { id: number }[]).map((r) => r.id));
  for (const id of them) { link.run(measureId, id, p.userId, nowIso()); noteMeasureChange(id, null, measureId, p.userId); }
  for (const id of bo) { db().prepare('DELETE FROM measure_violations WHERE measure_id = ? AND violation_id = ?').run(measureId, id); noteMeasureChange(id, measureId, null, p.userId); }
  /* N158 (rà code-review): vi phạm rời lần xử lý → VỀ cụm chờ từ lúc này (mốc `khoi_phuc_luc`) — lần cũ (có thể > 14 ngày) không tính là "bỏ ra". */
  const roi = bo.filter((id) => !vuaThem.has(id)), tra = bo.filter((id) => vuaThem.has(id));
  if (roi.length) db().prepare(`UPDATE violations SET khoi_phuc_luc = ? WHERE id IN (${DS_JSON})`).run(nowIso(), JSON.stringify(roi));
  if (tra.length) db().prepare(`UPDATE violations SET phan_hoi_ngay = NULL WHERE id IN (${DS_JSON}) AND phan_hoi_ngay = ? AND ghi_nhan_luc IS NULL
      AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = violations.id)`).run(JSON.stringify(tra), demoToday());   // như `hoanTacXuLy`
  ghiPhanHoi(them);
  /* TL-1 (rà #1927 (2)): vi phạm vào / ra lần xử lý → "Chờ GV sửa" của Trao đổi với PH theo yêu cầu còn mở của lần đó (hết dừng → tính lại hạn). */
  const bp = docViecCuaLan(measureId);
  if (bp) dongBoTamDung([bp.id], p.userId, true);
  if (bo.length) dongBoNhacNho([m.student_id], { ve: bo });   // N301: nhắc nhở bỏ ra → về việc cũ của TVV, hạn cũ (thêm vào thì `chotHanXuLy` ở nơi gọi đóng)
  return { them, bo, note };
}

/**
 * Thêm / bỏ vi phạm của lần xử lý. Thêm: cùng em, chưa nằm trong lần xử lý khác. Còn ≥ 1 vi phạm thật. Mỗi thay đổi một dòng lịch sử vi phạm.
 * N303: `them` / `bo` tính trên danh sách ĐANG CÓ lúc ghi — hai người cùng thêm không xoá mục của nhau; Hoàn tác = gửi ngược lại + `hoanTac`. `violationIds` (cả danh sách)
 * quy về them / bo. MỌI lối thêm / bớt đi qua đây.
 */
export function suaViPhamXuLy(p: Principal, measureId: number, v: { violationIds?: unknown; them?: unknown; bo?: unknown; hoanTac?: unknown }): XuLyView {
  const m = loadXuLy(measureId);
  const hv = hocVien(m.student_id);
  requireSuaXuLy(p, m);
  chanKhiChoDoiBac(m);
  const hoanTac = v.hoanTac === true;
  const vao = dsViPhamGui(v.them), ra = new Set(dsViPhamGui(v.bo));
  tx(() => {
    const cu = viPhamCua(measureId);
    const moi = v.violationIds !== undefined ? dsViPhamGui(v.violationIds) : [...cu.filter((x) => !ra.has(x)), ...vao.filter((x) => !cu.includes(x))];
    if (!coViPhamThat(moi)) throw badRequest(CAN_MOT_VI_PHAM);
    const { them, bo } = doiViPhamLan(p, m, cu, moi, hoanTac);
    if (!them.length && !bo.length) return;
    db().prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run(nowIso(), measureId);
    chotHanXuLy([m.student_id]);
    const aid = writeAudit({ actorUserId: p.userId, action: 'discipline.edit', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · sửa vi phạm của ${nhanLoaiXuLy(m.kind, m.custom_name)}`, before: { violations: cu }, after: { violations: moi } });
    boSungBaoPh(m, them, bo, aid);   // N159: TVV đã báo PH → vi phạm thêm thành việc Báo PH bổ sung
  });
  return xemXuLy(p, measureId);
}

/** Mục vừa ghi đã tự vào lần xử lý nào (`tuVaoLan`). */
export type VaoLan = { lanId: number; nhan: string; ids: number[] };
/**
 * N384 luật 6–9 — TRONG tx, ngay sau khi ghi vi phạm / nhắc nhở (`moi`: HV → id vừa ghi, theo thứ tự ghi): HV có lần còn dở KHÔNG chờ Head (`EmYThuc.lanDo`) → mục mới vào lần đó tới
 * khi đủ 8; bậc, hạn, trạng thái của lần giữ. `trang`: trạng thái đã đọc TRƯỚC khi ghi — HV không có lần như vậy thì không thêm câu nào; còn lại MỘT câu đọc lại lần + mục trong
 * giao dịch (hai người ghi cùng lúc không quá 8). Lần hay mục vừa đổi → mục ở hàng chờ, không ném lỗi. Không qua `requireSuaXuLy`: máy thêm, người ghi có thể là GV bộ môn.
 */
export function tuVaoLan(p: Principal, moi: ReadonlyMap<number, readonly number[]>, trang: ReadonlyMap<number, EmYThuc>): Map<number, VaoLan> {
  const ra = new Map<number, VaoLan>();
  const lan = [...moi.keys()].flatMap((sid) => { const l = trang.get(sid)?.lanDo; return l && !l.choHead ? [l.id] : []; });
  if (!lan.length) return ra;
  const ds = db().prepare(`SELECT /* tu-vao-lan */ m.*, s.student_code, (SELECT json_group_array(mv.violation_id) FROM measure_violations mv WHERE mv.measure_id = m.id) AS dang_co,
        (SELECT json_group_array(v.id) FROM json_each(?2) j JOIN violations v ON v.id = j.value WHERE v.student_id = m.student_id AND v.rut_luc IS NULL AND NOT EXISTS (SELECT 1 FROM measure_violations mv
            JOIN discipline_measures x ON x.id = mv.measure_id WHERE mv.violation_id = v.id AND x.status IN ('done', 'cho_duyet', 'da_duyet'))) AS vao_duoc
      FROM discipline_measures m JOIN students s ON s.id = m.student_id WHERE m.id IN (SELECT value FROM json_each(?1))
        AND (m.status = 'da_duyet' OR (m.status = 'done' AND (EXISTS (SELECT 1 FROM viec_bao_ph b WHERE b.measure_id = m.id AND b.trang_thai = 'mo')
          OR EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.xu_ly_id = m.id AND mp.trang_thai = 'mo'))))
        AND NOT EXISTS (SELECT 1 FROM discipline_measures d WHERE d.thay_cho = m.id AND d.status = 'cho_duyet')`).all(JSON.stringify(lan), JSON.stringify([...moi.values()].flat())) as any[];
  /* N525, N526: các vi phạm vừa ghi tự chúng đủ 3 / 2 tuần → không tự vào lần "không nâng bậc", chờ GVCN quyết. Chỉ đọc lại trạng thái khi có lần như vậy. */
  const kn = ds.filter((m) => laKhongNang(m.kind, m.custom_name)).map((m) => m.student_id as number);
  if (kn.length) xoaNho();
  const sau3 = kn.length ? trangThaiYThuc(kn) : null;
  const vao = ds.flatMap((m) => {
    if (sau3?.get(m.student_id)?.duBa) return [];
    const cu = JSON.parse(m.dang_co) as number[], duoc = new Set(JSON.parse(m.vao_duoc) as number[]);
    const them = moi.get(m.student_id)!.filter((x) => duoc.has(x)).slice(0, Math.max(0, VI_PHAM_TOI_DA_LAN - cu.length));
    return them.length ? [{ m, cu, them }] : [];
  });
  docTruocGhi(vao.flatMap(({ m, cu, them }) => [...docTrangThai([m.student_id]), () => kiemViPhamThem(m, them), () => tenViPham([...cu, ...them]), () => docViecCuaLan(m.id), ...docBoSungBaoPh(m.id, them)]));
  for (const { m, cu, them } of vao) {
    const sau = [...cu, ...them], nhan = nhanLoaiXuLy(m.kind, m.custom_name);
    doiViPhamLan(p, m, cu, sau);
    db().prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ?').run(nowIso(), m.id);
    const aid = writeAudit({ actorUserId: p.userId, action: 'discipline.edit', entityType: 'discipline_measure', entityId: m.id,
      entityLabel: `${m.student_code} · tự vào ${nhan}`, before: { violations: cu }, after: { violations: sau, tuVao: true } });
    boSungBaoPh(m, them, [], aid);
    ra.set(m.student_id, { lanId: m.id, nhan, ids: them });
  }
  return ra;
}

const LOAI_DAO_SUA_LAN = 'xu_ly.sua_lan';
const HOAN_TAC_SUA_LAN_MS = 60_000;
/** Tin "Nội dung mới" (N303, `tinNoiDungThem`) của các việc Trao đổi với PH — tham số: mảng id việc JSON. */
const TIN_THEM = `id IN (SELECT n.id FROM json_each(?) j JOIN notifications n ON n.dedup_key >= 'bao-ph-moi:' || CAST(j.value AS INTEGER) || ':them:' AND n.dedup_key < 'bao-ph-moi:' || CAST(j.value AS INTEGER) || ':them;')`;
const VUA_SUA = 'Lần xử lý vừa được sửa — mở lại.';

/**
 * N159 (Luồng D, x3–x10): SỬA CẢ LẦN xử lý trong MỘT lần lưu — vi phạm vào / ra (cả vi phạm mới đang chờ), ghi chú, ngày, người, tệp bỏ. `traLaiId` = việc
 * "Sửa lần xử lý" (TVV trả lại cả lần): người nhận việc sửa được, lưu = gửi lại (yêu cầu đóng "đã sửa", TVV có lại hạn); không có = nút Sửa của lần (quyền Sửa vi phạm).
 * Ghi chú / ngày / người chỉ của lần đã thực hiện (như `suaXuLy`). Bậc KHÔNG đổi ở đây. `capNhatLuc` lệch (người khác vừa lưu) → 409 (x9), không ghi gì.
 * Thêm vi phạm sau khi TVV đã báo PH → việc Báo PH bổ sung (`boSungBaoPh`). Hoàn tác 60 giây (`ghi_dao` — về đúng như trước, kể cả yêu cầu trả lại).
 */
export function suaLanXuLy(p: Principal, measureId: number, v: {
  violationIds?: unknown; note?: unknown; performedOn?: unknown; performerSelf?: unknown; performerUserId?: unknown; performerName?: unknown;
  tepBo?: unknown; traLaiId?: unknown; capNhatLuc?: unknown; kind?: unknown; customName?: unknown;
}): XuLyView {
  const m = loadXuLy(measureId);
  const hv = hocVien(m.student_id);
  const r = v.traLaiId == null || v.traLaiId === '' ? null : loadTraLai(Number(v.traLaiId));
  requireSuaXuLy(p, m, !!r);
  if (r) {
    requireLamTraLai(p, r);
    if (r.measure_id !== measureId) throw badRequest('Yêu cầu trả lại không thuộc lần xử lý này — mở lại.');
  }
  const luc = m.updated_at ?? m.created_at;
  if (v.capNhatLuc !== luc) throw conflict(VUA_SUA);
  const moi = dsViPhamGui(v.violationIds);
  if (!coViPhamThat(moi)) throw badRequest(CAN_MOT_VI_PHAM);
  const xong = m.status === 'done';
  let note = !xong || v.note === undefined ? m.note ?? null : moTaTuyChon(v.note, m.note) || moTaTuDong(moi, m.kind, undefined, m.custom_name);
  const performedOn = xong && v.performedOn !== undefined ? ngayThucHien(v.performedOn) : m.performed_on ?? null;
  if (performedOn !== (m.performed_on ?? null)) hoiNgayTruocDuyet(m, performedOn!);
  const nguoi = xong && (v.performerSelf || v.performerUserId !== undefined || v.performerName !== undefined) ? nguoiThucHien(p, v)
    : { by: m.performed_by ?? null, ten: m.performer_name ?? null };
  /* x4 (PTA 09/12): đổi bậc / cách → đề xuất THAY THẾ gửi Head; lần cũ giữ nguyên, vẫn tính bậc tới khi Head duyệt. */
  const kind = v.kind === undefined || v.kind === null || v.kind === '' ? m.kind : String(v.kind);
  const customName = kind !== 'other' ? null : kind === m.kind && v.customName === undefined ? m.custom_name ?? null : tenKhac(v.customName);
  if (kind !== m.kind || customName !== (m.custom_name ?? null)) {
    if (xong && String(v.note ?? '').trim()) moTa(v.note, m.note);   // chữ này Head đọc
    return guiThayThe(p, m, hv, r, { luc, kind, customName, moi, note, performedOn, nguoi, tepBo: v.tepBo });
  }
  tx(() => {
    const cu = viPhamCua(measureId);
    const tepCu = docTepBo(m.tep_bo);
    const tepBo = v.tepBo === undefined ? tepCu : kiemTepBo(v.tepBo, moi);
    const them = moi.filter((x) => !cu.includes(x)), bo = cu.filter((x) => !moi.includes(x));
    const doi = them.length || bo.length || note !== (m.note ?? null) || performedOn !== (m.performed_on ?? null) || nguoi.by !== (m.performed_by ?? null)
      || nguoi.ten !== (m.performer_name ?? null) || JSON.stringify(tepBo) !== JSON.stringify(tepCu);
    if (!doi && !r) return;
    const ketQua = r ? ketQuaGuiLai(r, !!doi) : null;   // N298 ⑬: chưa sửa gì → hỏi
    rutThayThe(measureId, 'GVCN lưu lần xử lý giữ bậc cũ');   // x4: lời mới hơn thắng — đề xuất đổi bậc còn chờ tự rút (Hoàn tác không đưa lại)
    const g = new GhiDao(db());
    g.sua('discipline_measures', 'id = ?', measureId);
    g.sua('violations', 'student_id = ?', m.student_id);
    g.sua('viec_bao_ph', 'measure_id = ?1 OR bao_lai_cua = ?1', measureId);
    if (r) g.sua('vi_pham_tra_lai', 'id = ?', r.id);
    if (bo.length) g.xoa('measure_violations', `measure_id = ? AND violation_id IN (${DS_JSON})`, measureId, JSON.stringify(bo));
    /* Tin của lần sửa: `sua-lan:{id}:{nhật ký}` (người giữ việc Báo PH) + của lần đóng yêu cầu trả lại (như `ghiDaoGv`) — khoảng khoá theo chỉ mục `dedup_key`. */
    const tin = [`sua-lan:${measureId}:`, `sua-lan:${measureId};`, r ? `tra-lai-kq:${r.id}` : null, r ? `gv:tra_lai:${r.id}:` : null, r ? `gv:tra_lai:${r.id};` : null,
      JSON.stringify((db().prepare('SELECT id FROM viec_bao_ph WHERE measure_id = ?1 OR bao_lai_cua = ?1').all(measureId) as { id: number }[]).map((x) => x.id))];
    if (bo.length) g.sua('notifications', TIN_THEM, tin.at(-1));   // tin "Nội dung mới" sắp gỡ → Hoàn tác đưa lại
    g.theoDoi('measure_violations', 'measure_id = ?', [measureId], () =>
      g.theoDoi('violation_history', 'violation_id IN (SELECT id FROM violations WHERE student_id = ?)', [m.student_id], () =>
        g.theoDoi('viec_bao_ph', 'bao_lai_cua = ?', [measureId], () =>
          g.theoDoi('viec_han_lan', `loai = 'bao_ph' AND viec_id IN (SELECT id FROM viec_bao_ph WHERE measure_id = ?1 OR bao_lai_cua = ?1)`, [measureId], () =>
            g.theoDoi('notifications', `(dedup_key >= ? AND dedup_key < ?) OR dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?) OR ${TIN_THEM}`, tin, () => {
              const { note: noteLan } = doiViPhamLan(p, m, cu, moi);
              if (note === (m.note ?? null)) note = noteLan;
              /* So-và-đổi theo mốc đã đọc: hai người cùng lưu → người sau 409, cả giao dịch lùi. */
              if (!db().prepare('UPDATE discipline_measures SET note = ?, performed_on = ?, performed_by = ?, performer_name = ?, tep_bo = ?, updated_at = ? WHERE id = ? AND COALESCE(updated_at, created_at) = ?')
                .run(note, performedOn, nguoi.by, nguoi.ten, ghiTepBo(tepBo), nowIso(), measureId, luc).changes) throw conflict(VUA_SUA);
              chotHanXuLy([m.student_id]);
              const aid = !doi ? 0 : writeAudit({ actorUserId: p.userId, action: 'discipline.edit_lan', entityType: 'discipline_measure', entityId: measureId,
                entityLabel: `${hv.student_code} · sửa ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
                before: { violations: cu, note: m.note ?? null, performedOn: m.performed_on ?? null, performedBy: m.performed_by ?? null, performerName: m.performer_name ?? null, tepBo: tepCu },
                after: { violations: moi, note, performedOn, performedBy: nguoi.by, performerName: nguoi.ten, tepBo, traLaiId: r?.id ?? null } });
              boSungBaoPh(m, them, bo, aid, r?.nguoi_tra ?? null);
              if (r) dongTraLai(r, p.userId, { trangThai: 'xong', ketQua: ketQua! });
            })))));
    g.xoaThat('notifications');
    for (const b of ['violations', 'viec_bao_ph', 'notifications']) g.boKhongDoi(b);
    luuGhiDao(db(), { loai: LOAI_DAO_SUA_LAN, bang: 'discipline_measures', id: measureId, nguoi: p.userId, ghi: g });
  });
  return xemXuLy(p, measureId);
}

/** Tên "Khác" (T30) — như `deXuat`. */
function tenKhac(v: unknown): string {
  const ten = String(v ?? '').trim();
  const loi = kiemGhiRoKhac(ten);
  if (loi) throw badRequest(`Loại "Khác": ${loi}.`);
  return ten.slice(0, 120);
}

/** N159 x4: đề xuất đổi bậc còn chờ của lần `cuId` (mỗi lần cũ tối đa một — chỉ mục `idx_measure_thay_cho`). */
function thayTheCho(cuId: number): { id: number; kind: string; custom_name: string | null } | null {
  return (db().prepare(`SELECT id, kind, ${TEN_LAN_SQL('discipline_measures')} AS custom_name FROM discipline_measures WHERE thay_cho = ? AND status = 'cho_duyet'`).get(cuId) as any) ?? null;
}

/** N159 x4 (PTA rà #2783 P1): đề xuất đổi bậc chụp lần cũ lúc gửi, Head duyệt áp bản chụp → lần cũ còn đề xuất chờ thì không đổi riêng lần cũ. */
function chanKhiChoDoiBac(m: any): void {
  if (THU_HOI_DUOC.has(m.status) && thayTheCho(m.id)) throw badRequest('Lần xử lý có đề xuất đổi bậc đang chờ Head — rút đề xuất ở thẻ Chờ duyệt rồi làm tiếp, hoặc Sửa lần xử lý.');
}

/**
 * TRONG tx — N159 x4: rút đề xuất đổi bậc còn chờ của lần `cuId` (có đề xuất mới · GVCN lưu giữ bậc cũ · thu hồi / huỷ lần cũ · người gửi rút). Lần cũ, vi phạm,
 * việc không đổi; tệp thêm vào đề xuất lúc chờ về lần cũ. Dòng đề xuất GIỮ (`rut`, PTA rà #2783 P2-3): id không AUTOINCREMENT — xoá thì dòng mới lấy lại id,
 * thẻ Head cũ trỏ nhầm.
 */
export function rutThayThe(cuId: number, lyDo: string): number | null {
  const t = thayTheCho(cuId);
  if (!t) return null;
  db().prepare(`UPDATE attachments SET owner_id = ? WHERE owner_type = 'discipline_measure' AND owner_id = ?`).run(cuId, t.id);
  db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(t.id);
  db().prepare(`UPDATE discipline_measures SET status = 'rut', thay_cho = NULL, updated_at = ? WHERE id = ?`).run(nowIso(), t.id);
  chotYeuCau(db(), { loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: t.id }, 'tu_dong', { lyDo });
  return t.id;
}

/**
 * N159 x4 (PTA 09/12, mockup x4 "đổi bậc → Gửi Head duyệt"): Sửa lần đã xử lý / đã duyệt mà ĐỔI BẬC → đề xuất thay thế (`thay_cho` = lần cũ) chờ Head,
 * mang đủ bản mới (bậc, vi phạm, ghi chú, ngày, người, tệp bỏ). Lần cũ KHÔNG đổi nội dung, vẫn tính bậc tới khi Head duyệt (`apThayThe`); Head từ chối
 * → không mất gì. Mỗi lần cũ một đề xuất chờ: đề xuất mới rút đề xuất cũ. Mốc lần cũ đổi (x9: TVV đang mở panel thấy "vừa sửa"). Việc Sửa lần xử lý
 * (`r`) đóng "đã sửa". Không Hoàn tác 60 giây — rút ở thẻ (như đề xuất thường).
 */
function guiThayThe(p: Principal, m: any, hv: { student_code: string }, r: any, d: {
  luc: string; kind: string; customName: string | null; moi: number[]; note: string | null; performedOn: string | null; nguoi: { by: number | null; ten: string | null }; tepBo: unknown;
}): XuLyView {
  if (!THU_HOI_DUOC.has(m.status)) throw badRequest('Đề xuất đang chờ Head — muốn đổi bậc thì Rút đề xuất rồi gửi lại.');
  if (!kindChonDuoc(d.kind, emCua(m.student_id).rf)) throw badRequest('Chọn bậc / cách xử lý.');
  /* N146: đổi sang WL có tác dụng nâng bậc cần bằng chứng — tệp / liên kết của lần (thêm ở form trước khi gửi; duyệt thì chuyển sang lần mới). */
  if (deXuatNangWl(d.kind, m.student_id) && !coBangChungWl(m.id)) throw badRequest(CHU_WL_CAN_BANG_CHUNG);
  tx(() => {
    rutThayThe(m.id, 'GVCN gửi đề xuất đổi bậc mới');
    const cu = viPhamCua(m.id);
    const them = d.moi.filter((x) => !cu.includes(x));
    if (them.length && d.moi.length > VI_PHAM_TOI_DA_LAN) throw badRequest(CHU_QUA_NHIEU);   // N384
    kiemViPhamThem(m, them);
    const tepCu = docTepBo(m.tep_bo);
    const tepBo = d.tepBo === undefined ? tepCu : kiemTepBo(d.tepBo, d.moi);
    if (!db().prepare('UPDATE discipline_measures SET updated_at = ? WHERE id = ? AND COALESCE(updated_at, created_at) = ?').run(nowIso(), m.id, d.luc).changes) throw conflict(VUA_SUA);
    const id = Number(db().prepare(
      `INSERT INTO discipline_measures (id, student_id, cycle_id, class_id, kind, custom_name, status, owner_user_id, note, performed_on, performed_by, performer_name, tep_bo,
         created_at, created_by, updated_at, thay_cho, mo_luc) VALUES (${SO_LAN_MOI},?,?,?,?,?, 'cho_duyet', ?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(m.student_id, m.cycle_id, m.class_id, d.kind, d.customName, m.owner_user_id, d.note, d.performedOn, d.nguoi.by, d.nguoi.ten, ghiTepBo(tepBo),
      nowIso(), p.userId, nowIso(), m.id, m.mo_luc === MO_LUC_GIU_CHO ? MO_LUC_GIU_CHO : null).lastInsertRowid);
    const link = db().prepare('INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)');
    for (const vid of d.moi) link.run(id, vid, p.userId, nowIso());
    const em = emCua(m.student_id);
    taoYeuCau(db(), {
      loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: id, hocVienId: m.student_id, lopId: em.lopId,
      nguoiXin: p.userId, lyDo: d.note ?? '', bangChung: [],
      duLieu: { kind: d.kind, customName: d.customName, bacKe: nhanLoaiXuLy(em.keTiep.kind), soViPham: d.moi.length, soTep: 0, cach: cachDeXuat(d.kind, bacTruocLan(em, m.id)), bac: bacTruocLan(em, m.id), ...coRf(em),
        giao: ptXuLy(m.student_id)() ?? null, thayCho: m.id, nhanCu: nhanLoaiXuLy(m.kind, m.custom_name) },
    });
    if (r) dongTraLai(r, p.userId, { trangThai: 'xong', ketQua: 'da_sua' });
    writeAudit({ actorUserId: p.userId, action: 'discipline.propose_replace', entityType: 'discipline_measure', entityId: id,
      entityLabel: `${hv.student_code} · đổi ${nhanLoaiXuLy(m.kind, m.custom_name)} → ${nhanLoaiXuLy(d.kind, d.customName)} (gửi Head)`,
      before: { measureId: m.id, kind: m.kind, violations: cu }, after: { kind: d.kind, violations: d.moi, traLaiId: r?.id ?? null } });
  });
  return xemXuLy(p, m.id);
}

/**
 * N159 x4: Head duyệt (hoặc quá 5 ngày tự chốt) đề xuất đổi bậc — đề xuất thành lần chính, đã xử lý ngay (N278 ②), lần cũ
 * `thay_the` (không tính bậc), tệp riêng của lần cũ sang lần mới, vi phạm rời ra về cụm chờ từ lúc này; việc Trao đổi với PH của lần cũ đóng, TVV nhận việc
 * báo PH bậc mới. TRONG giao dịch của nơi gọi. Không còn chờ → false.
 */
function apThayThe(n: { id: number; thay_cho: number }, homNay: string, boi: number | null, tuChot: boolean): boolean {
  const c = loadXuLy(n.thay_cho, true);
  if (!THU_HOI_DUOC.has(c.status)) throw conflict('Lần xử lý cũ không còn hiệu lực — đề xuất đổi bậc không áp được, từ chối đề xuất này.');
  if (!db().prepare(`UPDATE discipline_measures SET status = 'done', ${XONG_KHI_DUYET}, confirmed_by = ?, confirmed_at = ?, quyet_luc = ?, updated_at = ? WHERE id = ? AND status = 'cho_duyet'`)
    .run(homNay, c.confirmed_by ?? null, c.confirmed_at ?? null, homNay, nowIso(), n.id).changes) return false;
  db().prepare(`UPDATE discipline_measures SET status = 'thay_the', updated_at = ? WHERE id = ?`).run(nowIso(), c.id);
  db().prepare(`UPDATE attachments SET owner_id = ? WHERE owner_type = 'discipline_measure' AND owner_id = ?`).run(n.id, c.id);
  const cu = viPhamCua(c.id), moi = viPhamCua(n.id);
  /* N303: mục thêm vào đề xuất lúc chờ Head đã có dòng lịch sử của nó (`doiViPhamLan`) — không ghi lần hai. */
  const daGhi = new Set((db().prepare(`SELECT h.violation_id AS id FROM violation_history h WHERE h.violation_id IN (${DS_JSON}) AND h.field = 'measure' AND h.new_value = ?`)
    .all(JSON.stringify(moi), String(n.id)) as { id: number }[]).map((r) => r.id));
  for (const v of moi) if (cu.includes(v) || !daGhi.has(v)) noteMeasureChange(v, cu.includes(v) ? c.id : null, n.id, boi);
  const bo = cu.filter((v) => !moi.includes(v));
  for (const v of bo) noteMeasureChange(v, c.id, null, boi);
  if (bo.length) db().prepare(`UPDATE violations SET khoi_phuc_luc = ? WHERE id IN (${DS_JSON})`).run(nowIso(), JSON.stringify(bo));
  ghiPhanHoi(moi.filter((v) => !cu.includes(v)));
  xoaNho();
  dongViecTheoXuLy(c.id, 'system_thay_the', null, boi);
  const m = loadXuLy(n.id, true);
  sinhViecBaoPh({ id: m.id, studentId: m.student_id, kind: m.kind, customName: m.custom_name ?? null }, homNay);
  chotHanXuLy([m.student_id]);
  baoSauDuyetDeXuat(boi, m.id, tuChot, c);
  return true;
}

/** N159: Hoàn tác Sửa cả lần (người vừa lưu, ≤ 60 giây) — mọi dòng về như trước (`daoLai`); ai đã đổi tiếp → 409 nói rõ. */
export function hoanTacSuaLan(p: Principal, measureId: number): XuLyView {
  const m = loadXuLy(measureId);
  if (!giuLanXuLy(p, m)) requireViewStudent(p, m.student_id);   // PR-27 A8: phạm vi trước (cùng cổng `xemXuLy`)
  const hv = hocVien(m.student_id);
  const g = timGhiDao(db(), LOAI_DAO_SUA_LAN, 'discipline_measures', measureId);
  if (!g || g.nguoi !== p.userId || Date.now() - Date.parse(g.luc) > HOAN_TAC_SUA_LAN_MS) throw badRequest('Quá thời gian Hoàn tác — sửa lại lần xử lý.');
  /* Lần sửa đã đóng yêu cầu trả lại, TVV vừa trả lại lần nữa → không để hai yêu cầu cùng mở (như `hoanTacGv`). */
  if ((JSON.parse(g.du_lieu) as { bang: string }[]).some((x) => x.bang === 'vi_pham_tra_lai')
    && db().prepare(`SELECT 1 FROM vi_pham_tra_lai WHERE measure_id = ? AND trang_thai = 'mo'`).get(measureId)) {
    throw conflict('Vi phạm vừa bị trả lại lần nữa — xử lý yêu cầu mới ở Công việc thay vì Hoàn tác.');
  }
  tx(() => {
    const nhacVe = viPhamCua(measureId);
    daoLai(db(), g, p.userId);
    chotHanXuLy([m.student_id], { nhacVe });
    writeAudit({ actorUserId: p.userId, action: 'discipline.edit_lan_undo', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · hoàn tác sửa ${nhanLoaiXuLy(m.kind, m.custom_name)}` });
  });
  return xemXuLy(p, measureId);
}

// ---------------------------------------------------------------- Thu hồi lần xử lý đã lưu (LUAT-5 — thay Xoá lần xử lý của PR-LUI-a1)

/** Thu hồi được: đã xử lý (`da_duyet`: lần cũ trước N278 ②). Bị từ chối không tính bậc (không cần thu hồi); đề xuất còn chờ thì Rút. */
const THU_HOI_DUOC: ReadonlySet<string> = new Set(['done', 'da_duyet']);
/** N278 ② (chủ SP 18/12): Head duyệt = đã xử lý — ngày thực hiện = ngày duyệt (`?` đầu), người thực hiện = GVCN gửi đề xuất khi đề xuất chưa ghi ai. */
const XONG_KHI_DUYET = `performed_on = COALESCE(performed_on, ?), performed_by = CASE WHEN performed_by IS NULL AND performer_name IS NULL THEN created_by ELSE performed_by END`;
const theThuHoi = (measureId: number) => ({ loai: 'thu_hoi_y_thuc' as const, doiTuongLoai: 'discipline_measure', doiTuongId: measureId });
const viPhamCua = (measureId: number): number[] =>
  (db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(measureId) as any[]).map((r) => r.violation_id as number);

/** Bậc của em nếu bỏ lần `id` (0 = chưa có bậc) — câu "bậc về …" của hộp hỏi và thẻ. */
function bacSauThuHoi(em: EmYThuc, id: number): number {
  return bacTheoThang(bacHienTai(em.xuLy.filter((x) => x.id !== id && x.status === 'done' && (!em.chuoi.length || (x.cycleId != null && em.chuoi.includes(x.cycleId)))), em.khai?.bac ?? null, em.khai?.moc ?? null), em.rf);
}

/**
 * SUA-NO-RA (LUAT-5-b): số của thẻ thu hồi TÍNH SỐNG (bậc về · số vi phạm) — GVCN sửa vi phạm / bậc khai lúc thẻ còn chờ thì QL vẫn đọc và duyệt đúng số
 * hiện tại. Một lần đọc trạng thái Ý thức cho cả lô + một câu đếm vi phạm.
 */
export function soLieuThuHoi(ds: { measureId: number; studentId: number }[]): Map<number, { bacVe: number; soViPham: number; rf: boolean }> {
  if (!ds.length) return new Map();
  const em = trangThaiYThuc([...new Set(ds.map((d) => d.studentId))], demoToday());
  const ids = ds.map((d) => d.measureId);
  const dem = new Map((db().prepare(`SELECT measure_id AS id, COUNT(*) AS n FROM measure_violations WHERE measure_id IN (${ids.map(() => '?').join(',')}) GROUP BY measure_id`)
    .all(...ids) as any[]).map((r) => [r.id as number, r.n as number]));
  return new Map(ds.flatMap((d) => {
    const e = em.get(d.studentId);
    return e ? [[d.measureId, { bacVe: bacSauThuHoi(e, d.measureId), soViPham: dem.get(d.measureId) ?? 0, rf: e.rf }] as const] : [];
  }));
}

/**
 * SUA-NO-RA (LUAT-5-c): người gửi Sửa / Rút thẻ Ý thức của mình (Gửi QL, Thu hồi) — vẫn phải còn quyền với em theo phân công HIỆN TẠI. Rời lớp → 403;
 * QL vẫn duyệt / từ chối thẻ trong hộp (quyền duyệt theo phạm vi thẻ).
 */
export function kiemNguoiGuiYThuc(p: Principal, measureId: number): void {
  const m = db().prepare('SELECT * FROM discipline_measures WHERE id = ?').get(measureId) as any;
  if (!m) return;   // lần xử lý không còn — luật của loại báo lỗi riêng
  /* BAOPH-0 (rà #2233 vòng 2 P2 (2)): người được giao Xử lý vi phạm đợt này sửa / rút / Hoàn tác rút đề xuất mình gửi. */
  if (!duyetYThuc(p, { studentId: m.student_id }) && !canManageDiscipline(p, m.student_id) && !lamXuLyDuocGiao(p, m)) {
    throw forbidden('Bạn không còn phụ trách lớp của HV — không sửa hoặc rút được yêu cầu này. Head chi nhánh xử lý yêu cầu trong Chờ duyệt.');
  }
}

/**
 * Đã có lần xử lý SAU lần này trong chuỗi — kiểm lúc gửi, lúc QL duyệt và lúc huỷ quyết định. RKC-3a (chủ SP 07/11 "không chặn cứng"; trước: chặn "thu hồi
 * {lần sau} trước"): HỎI một câu nêu lần sau giữ nguyên + bậc tính lại (bậc = max các lần còn tính, nên không chồng sai).
 */
function hoiLanSau(m: any, thuHoi: boolean): void {
  const em = emCua(m.student_id);
  const sau = lanSauCua(m, em);
  if (!sau) return;
  const ten = nhanLoaiXuLy(sau.kind, sau.custom_name);
  if (thuHoi) canXacNhan('Đã có {ten} sau lần này — vẫn thu hồi? {ten} giữ nguyên, bậc tính lại.', { ten }, 'Vẫn thu hồi');
  else canXacNhan('Đã có {ten} sau lần này — vẫn khôi phục? Bậc tính lại.', { ten }, 'Vẫn khôi phục');
}

/** Đường DELETE cũ (PR-LUI-a1). Luật 5: lần xử lý đã lưu không xoá — GVCN 403 (gửi QL thu hồi), QL 400 (Thu hồi kèm lý do). Không xoá vật lý. */
export function xoaXuLy(p: Principal, measureId: number): never {
  const m = loadXuLy(measureId);
  requireSuaXuLy(p, m);
  if (!duyetYThuc(p, { studentId: m.student_id })) throw forbidden('Lần xử lý đã lưu không xoá được — bấm "Thu hồi…" (áp ngay).');
  throw badRequest('Lần xử lý đã lưu không xoá được — bấm "Thu hồi…" và ghi lý do.');
}

/**
 * THU HỒI (luật 5): lý do bắt buộc · lần mới nhất của chuỗi · đã thực hiện hoặc QL đã duyệt. GVCN → thẻ `thu_hoi_y_thuc` (lần xử lý VẪN tính tới khi QL
 * duyệt; đã có thẻ chờ → 400). QL trong phạm vi em (C26) → áp thẳng; thẻ đóng "tự duyệt" (Quản trị được báo — Q-D) làm lịch sử ai · lúc · lý do.
 */
/** YT-BAO-PH ([XM 1]): `baoLai` (mặc định bật) — TVV đã báo PH thì sinh việc "Báo lại PH" khi thu hồi được áp. */
export function thuHoiXuLy(p: Principal, measureId: number, v: { lyDo?: unknown; baoLai?: unknown }): XuLyView {
  const m = loadXuLy(measureId);
  const hv = hocVien(m.student_id);
  requireSuaXuLy(p, m);
  const lyDo = chuTuDo(v.lyDo, 'Lý do', 2000) ?? '';
  if (lyDo.length < CHU_TOI_THIEU) throw badRequest(`Ghi lý do thu hồi (ít nhất ${CHU_TOI_THIEU} ký tự).`);   // RA-2511 (N50 ⑥): một ngưỡng cho mọi ô lý do
  if (!THU_HOI_DUOC.has(m.status)) {
    throw badRequest(m.status === 'cho_duyet' ? 'Đề xuất đang chờ Head — dùng Rút đề xuất.' : 'Lần xử lý bị Head từ chối không tính bậc — không cần thu hồi.');
  }
  /* N125 ① (chủ SP 02/12, SỬA N5 phần thu hồi): thu hồi là sửa sơ suất — GVCN cũng áp NGAY như Head (không thẻ chờ duyệt). Thẻ vẫn ghi (đóng "duyệt")
     làm lịch sử ai · lúc · lý do; GVCN có Hoàn tác 60 giây (`hoanTacThuHoi`), Head còn "Huỷ quyết định" ở hộp như cũ. */
  tx(() => {
    hoiLanSau(m, true);
    const em = emCua(m.student_id);
    const id = taoYeuCau(db(), {
      ...theThuHoi(measureId), hocVienId: m.student_id, lopId: em.lopId, nguoiXin: p.userId, lyDo,
      duLieu: { kind: m.kind, customName: laLanKhongNang(m.id) ? TEN_KHONG_NANG : m.custom_name ?? null, bacVe: bacSauThuHoi(em, measureId), soViPham: viPhamCua(measureId).length, ...coRf(em) },
    });
    if (id === null) throw badRequest('Lần xử lý này đang có yêu cầu thu hồi — mở lại để xem.');
    apDungThuHoi(p.userId, m, hv, lyDo, v.baoLai !== false);
    chotYeuCau(db(), theThuHoi(measureId), 'duyet', { nguoiDuyet: p.userId });
    db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`yt-khoi-phuc:${measureId}`);   // N273 23: tin "đã khôi phục" của lần trước hết đúng
    /* N269 ⑦ (chủ SP 18/12): người khác thu hồi lần xử lý → chuông cho NGƯỜI GHI lần đó (GVCN cũ — không phải GVCN lớp em hôm nay). Hoàn tác xoá theo khoá. */
    if (m.created_by && m.created_by !== p.userId) {
      notify({ nhom: 'biet', userId: m.created_by, kind: 'discipline_de_biet', title: `${p.fullName ?? 'Ai đó'} đã thu hồi ${tenLan(m)} · ${hv.full_name}`,
        body: lyDo.slice(0, 120), entityType: 'discipline_measure', entityId: measureId, dedupKey: `yt-thu-hoi:${measureId}`, duong: duongLanXuLy(measureId, m.student_id) });
    }
  });
  return xemXuLy(p, measureId);
}

/** N125 ①: Hoàn tác thu hồi (người vừa thu hồi, ≤ 60 giây từ lúc áp) — lần xử lý về như trước (`huyThuHoiYThuc`), thẻ lịch sử của lần bấm nhầm gỡ hẳn. */
const HOAN_TAC_THU_HOI_MS = 60_000;
export function hoanTacThuHoi(p: Principal, measureId: number): XuLyView {
  const m = loadXuLy(measureId);
  if (!giuLanXuLy(p, m)) requireViewStudent(p, m.student_id);   // PR-27 A8: phạm vi trước (cùng cổng `xemXuLy`)
  const y = db().prepare(`SELECT id, nguoi_xin FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ?
      AND trang_thai = 'duyet' ORDER BY id DESC LIMIT 1`).get(measureId) as { id: number; nguoi_xin: number } | undefined;
  if (m.status !== 'thu_hoi' || !y || y.nguoi_xin !== p.userId || Date.now() - Date.parse(m.updated_at) > HOAN_TAC_THU_HOI_MS) {
    throw badRequest('Quá thời gian Hoàn tác — nhờ Head "Huỷ quyết định" ở Chờ duyệt › Đã xử lý · 30 ngày.');
  }
  tx(() => {
    huyThuHoiYThuc(p, measureId, true);
    moLaiTraLaiKhiHoanTacThuHoi(measureId, p.userId, m.updated_at);   // rà #2503 (3): trả lại cả lần vừa đóng "thu hồi" mở lại như trước
    db().prepare('DELETE FROM yeu_cau_duyet WHERE id = ?').run(y.id);
    db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`yt-thu-hoi:${measureId}`);
  });
  return xemXuLy(p, measureId);
}

/**
 * N269 ⑧ (chủ SP 18/12, K5): "Khôi phục" ở panel lần đã thu hồi, sau khi toast Hoàn tác tắt — cùng đường PR-48 (`huyThuHoiYThuc` như Head "Huỷ quyết định"):
 * người sửa được lần xử lý nếu nó chưa thu hồi (GVCN lớp em / người giữ / Head trong phạm vi); thẻ thu hồi đóng (giữ lịch sử), chuông thu hồi rút.
 */
/** Tin Thu hồi / Khôi phục lần xử lý mở panel việc Trao đổi với PH của lần đó (N295); lần không có việc → hồ sơ HV. */
function duongLanXuLy(measureId: number, studentId: number): string {
  const v = db().prepare('SELECT id FROM viec_bao_ph WHERE measure_id = ? ORDER BY id LIMIT 1').get(measureId) as { id: number } | undefined;
  return v ? duongTinViec('bao_ph', v.id, false) : duongHoSoHocVien(studentId, { tab: 'y-thuc' });
}

export function khoiPhucThuHoi(p: Principal, measureId: number): XuLyView {
  const m = loadXuLy(measureId);
  if (!giuLanXuLy(p, m)) requireViewStudent(p, m.student_id);   // PR-27 A8: phạm vi trước trạng thái (cùng cổng `hoanTacThuHoi`)
  if (!quyenSuaXuLyGoc(p, m)) throw forbidden(MANAGE_MESSAGE);
  if (m.status !== 'thu_hoi') throw conflict('Lần xử lý này không còn ở trạng thái Đã thu hồi — mở lại để xem.');
  tx(() => {
    /* N273 23 (K5): chụp mọi dòng Khôi phục sửa / xoá / thêm (`GhiDao`) — "✓ · Hoàn tác" ở toast đảo y nguyên (`hoanTacKhoiPhucThuHoi`). Chụp rộng theo lần xử lý
       + em; dòng không đổi bỏ khỏi bản chụp. */
    const g = new GhiDao(db());
    const bl = 'measure_id = ?1 OR bao_lai_cua = ?1';
    const vbp = `(SELECT id FROM viec_bao_ph WHERE ${bl})`;
    g.sua('discipline_measures', 'id = ?', measureId);
    g.sua('violations', 'student_id = ?', m.student_id);
    g.sua('viec_bao_ph', bl, measureId);
    g.sua('vi_pham_tra_lai', 'measure_id = ?', measureId);
    g.sua('yeu_cau_duyet', `loai = 'thu_hoi_y_thuc' AND doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ?`, measureId);
    g.xoa('viec_binh_luan_cam_xuc', `binh_luan_id IN (SELECT id FROM viec_binh_luan WHERE loai = 'bao_ph' AND ref_id IN ${vbp})`, measureId);   // N360: trước bình luận (đảo chèn ngược thứ tự)
    for (const b of ['viec_theo_doi', 'viec_giao_lan', 'viec_mo_ta', 'viec_ten', 'viec_han_gio', 'viec_ket_qua', 'viec_khan', 'viec_binh_luan']) g.xoa(b, `loai = 'bao_ph' AND ref_id IN ${vbp}`, measureId);
    g.xoa('viec_han_lan', `loai = 'bao_ph' AND viec_id IN ${vbp}`, measureId);
    g.xoa('violation_history', `violation_id IN (SELECT violation_id FROM measure_violations WHERE measure_id = ?1) AND field = 'tra_lai_thu_hoi'`, measureId);
    g.sua('meeting_phan', 'xu_ly_id = ?', measureId);   // N282: phần Meeting mở lại theo Khôi phục (+ dòng lịch sử `he_thong_mo` theo dõi dưới)
    const hop = `loai = 'meeting' AND ref_id IN (SELECT id FROM meeting_phan WHERE xu_ly_id = ?)`;
    g.xoa('viec_theo_doi', hop, measureId);   // N282: CX theo dõi đồng bộ lại theo chi nhánh hiện tại
    /* khoá ghép bằng chuỗi JS: `'…' || ?` với số từ JS ra "23.0" (libsql gắn số thực). */
    g.xoa('notifications', `dedup_key IN (?2, ?3) OR EXISTS (SELECT 1 FROM vi_pham_tra_lai t WHERE t.measure_id = ?1
        AND (notifications.dedup_key = 'tra-lai-kq:' || t.id OR notifications.dedup_key LIKE 'gv:tra_lai:' || t.id || ':%'))
        OR dedup_key IN (SELECT 'bao-ph-dong:' || id FROM viec_bao_ph WHERE measure_id = ?1)`, measureId, `yt-thu-hoi:${measureId}`, `hop-bo:yt:${measureId}`);
    const khoa = `yt-khoi-phuc:${measureId}`;
    /* PR-63: người thu hồi (thẻ thu hồi mới nhất) — đọc trước khi thẻ đóng. */
    const nguoiThuHoi = (db().prepare(`SELECT nguoi_xin FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_loai = 'discipline_measure' AND doi_tuong_id = ?
        AND trang_thai = 'duyet' ORDER BY id DESC LIMIT 1`).get(measureId) as { nguoi_xin: number } | undefined)?.nguoi_xin ?? null;
    g.sua('notifications', 'dedup_key = ?', khoa);   // `notify` gộp theo khoá: lần khôi phục trước còn tin → dòng bị sửa, không thêm
    g.theoDoi('violation_history', 'violation_id IN (SELECT violation_id FROM measure_violations WHERE measure_id = ?)', [measureId], () =>
      g.theoDoi('notifications', 'dedup_key = ?', [khoa], () => {
        g.theoDoi('viec_giao_lan', hop, [measureId], () => g.theoDoi('viec_theo_doi', hop, [measureId], () => huyThuHoiYThuc(p, measureId)));
        moLaiTraLaiKhiHoanTacThuHoi(measureId, p.userId, m.updated_at);
        db().prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'tu_dong', ly_do_dong = ?, xu_ly_luc = ? WHERE loai = 'thu_hoi_y_thuc' AND doi_tuong_loai = 'discipline_measure'
            AND doi_tuong_id = ? AND trang_thai = 'duyet'`).run(`${p.fullName ?? 'Ai đó'} khôi phục — lần xử lý về như cũ`, nowIso(), measureId);
        db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`yt-thu-hoi:${measureId}`);
        /* N273 23 + PR-63: báo CÙNG người nhận tin thu hồi (người lập lần xử lý) + người đã thu hồi (Head thu hồi, GVCN tự khôi phục), trừ người bấm — tin "biết",
           Hoàn tác gỡ theo khoá. Trước: GVCN lớp em hôm nay (lệch người nhận tin thu hồi), người thu hồi không biết. */
        for (const uid of new Set([m.created_by, nguoiThuHoi].filter((u): u is number => !!u && u !== p.userId))) {
          notify({ nhom: 'biet', userId: uid, kind: 'discipline_de_biet', title: `${p.fullName ?? 'Ai đó'} đã khôi phục ${tenLan(m)} · ${hocVien(m.student_id).full_name}`,
            body: null, entityType: 'discipline_measure', entityId: measureId, dedupKey: khoa, duong: duongLanXuLy(measureId, m.student_id) });
        }
      }));
    g.xoaThat();
    for (const b of ['violations', 'notifications', 'meeting_phan']) g.boKhongDoi(b);
    luuGhiDao(db(), { loai: LOAI_DAO_KHOI_PHUC, bang: 'discipline_measures', id: measureId, nguoi: p.userId, ghi: g });
  });
  return xemXuLy(p, measureId);
}

/** N273 23: Hoàn tác Khôi phục (người vừa khôi phục, ≤ 60 giây) — mọi dòng về như trước (`daoLai`): lần xử lý về Đã thu hồi, thẻ + tin thu hồi trả lại, tin GVCN gỡ. */
const LOAI_DAO_KHOI_PHUC = 'xu_ly.khoi_phuc_thu_hoi';
export function hoanTacKhoiPhucThuHoi(p: Principal, measureId: number): XuLyView {
  const m = loadXuLy(measureId);
  if (!giuLanXuLy(p, m)) requireViewStudent(p, m.student_id);   // phạm vi trước (cùng cổng `khoiPhucThuHoi`)
  const g = timGhiDao(db(), LOAI_DAO_KHOI_PHUC, 'discipline_measures', measureId);
  if (!g || g.nguoi !== p.userId || Date.now() - Date.parse(g.luc) > HOAN_TAC_THU_HOI_MS) throw badRequest('Quá thời gian Hoàn tác — thu hồi lại lần xử lý nếu cần.');
  tx(() => {
    daoLai(db(), g, p.userId);
    xoaNho();
    writeAudit({ actorUserId: p.userId, action: 'discipline.revoke_undo_undo', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hocVien(m.student_id).student_code} · hoàn tác khôi phục ${nhanLoaiXuLy(m.kind, m.custom_name)}` });
  });
  return xemXuLy(p, measureId);
}

/**
 * Áp thu hồi (TRONG tx): `thu_hoi` giữ dòng + liên kết + tệp; vi phạm về chưa xử lý (lịch sử vi phạm), hạn chốt lại; nhật ký đủ nội dung.
 * `tuChot`: true = thẻ máy chốt · 'may' = máy thu hồi vì GV không phản hồi trả lại cả lần (tuyến quá hạn, không thẻ).
 */
export function apDungThuHoi(boi: number | null, m: any, hv: { student_code: string }, lyDo: string, baoLai: boolean, tuChot: boolean | 'may' | 'n125' = false): void {
  const doi = db().prepare(`UPDATE discipline_measures SET status = 'thu_hoi', updated_at = ? WHERE id = ? AND status IN ('done', 'da_duyet')`)
    .run(nowIso(), m.id).changes;
  if (!doi) throw conflict('Lần xử lý này vừa được cập nhật — mở lại.');
  rutThayThe(m.id, 'Lần xử lý cũ đã thu hồi');   // N159 x4
  const vIds = viPhamCua(m.id);
  for (const vid of vIds) noteMeasureChange(vid, m.id, null, boi);
  chotHanXuLy([m.student_id]);
  /* TL-1 (N61, PTA chốt rà #1927): thu hồi CHỐT (Head làm thẳng / duyệt / tự chốt) → yêu cầu trả lại cả lần còn mở đóng "thu hồi" — trước khi Trao đổi với PH đóng.
     GVCN mới gửi chờ duyệt: yêu cầu còn mở, Trao đổi với PH vẫn "Chờ GV sửa". */
  const daBiet = dongTheoDuongSanCo({ measureId: m.id }, 'thu_hoi', boi);
  dongViecTheoXuLy(m.id, 'system_thu_hoi', lyDo, boi, { baoLai, daBiet });
  const daBaoPh = !!db().prepare("SELECT 1 FROM sos_coordination_actions WHERE student_id = ? AND kind = 'bao_ph_tvv' AND status = 'done' LIMIT 1").get(m.student_id);
  writeAudit({ actorUserId: boi, action: 'discipline.revoke', entityType: 'discipline_measure', entityId: m.id,
    entityLabel: `${hv.student_code} · ${tuChot === 'may' ? 'hệ thống ' : tuChot === 'n125' ? 'áp theo GVCN (N125) · ' : tuChot ? 'tự chốt vì hết hạn duyệt · ' : ''}thu hồi ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
    before: { status: m.status, kind: m.kind, violations: vIds, daBaoPhuHuynh: daBaoPh }, after: { status: 'thu_hoi', lyDo, baoLai, ...(tuChot ? { tuChot: true } : {}) } });
}

/** Hộp Chờ duyệt: QL Duyệt thẻ thu hồi (TRONG tx của hộp) — kiểm lại như lúc gửi rồi áp. */
export function duyetThuHoiYThuc(p: Principal, measureId: number, lyDo: string, baoLai = true): void {
  const m = loadXuLy(measureId, true);
  if (!THU_HOI_DUOC.has(m.status)) throw badRequest('Lần xử lý này không còn để thu hồi. Danh sách đã được làm mới.');
  hoiLanSau(m, true);
  apDungThuHoi(p.userId, m, hocVien(m.student_id), lyDo, baoLai);
}

/**
 * QL Huỷ quyết định duyệt thu hồi bấm nhầm (trong ngày — PR-LUI-a2, TRONG tx của hộp): lần xử lý về đã xử lý. Chặn khi đã có lần sau, hoặc vi phạm của lần này đã vào lần xử lý khác (bậc / vi phạm sẽ đếm hai lần).
 */
export function huyThuHoiYThuc(p: Principal, measureId: number, hoanTac = false): void {
  const m = loadXuLy(measureId, true);   // Hoàn tác / Khôi phục của người gửi đã qua `loadXuLy` chặn ở hàm gọi
  if (m.status !== 'thu_hoi') throw badRequest('Lần xử lý này không còn ở trạng thái Đã thu hồi.');
  const vIds = viPhamCua(measureId);
  const dung = vIds.length && db().prepare(
    `SELECT x.kind, ${TEN_LAN_SQL('x')} AS custom_name, x.status, COALESCE(x.performed_on, date(x.created_at, '+7 hours')) AS ngay FROM measure_violations mv JOIN discipline_measures x ON x.id = mv.measure_id
      WHERE mv.violation_id IN (${vIds.map(() => '?').join(',')}) AND x.id != ? AND x.status IN ('done', 'cho_duyet', 'da_duyet') ORDER BY x.id DESC LIMIT 1`,
  ).get(...vIds, measureId) as { kind: string; custom_name: string | null; status: string; ngay: string } | undefined;
  /* PTA 03/12 (④a): giữ chặn (toàn vẹn dữ liệu — một vi phạm một lần xử lý) nhưng nói lần kia + bước tiếp. K9-L09: chặn TRƯỚC khi hỏi. */
  if (dung) {
    const bien = { ten: nhanLoaiXuLy(dung.kind, dung.custom_name), ngay: ngayNgan(dung.ngay) };
    throw dung.status === 'cho_duyet' ? loi(400, 'Vi phạm này đã ở đề xuất {ten} ngày {ngay}. Rút đề xuất đó trước.', bien) : loi(400, 'Vi phạm này đã ở lần {ten} ngày {ngay}. Thu hồi lần đó trước.', bien);
  }
  hoiLanSau(m, false);
  /* RKC-3a: đã khai cấp bậc sau khi thu hồi → vẫn huỷ được (bậc = max(lần xử lý, bậc khai), không đếm hai lần) — trước đây chặn. */
  /* N278 ②: lần Head đã duyệt là đã xử lý — thu hồi lần `da_duyet` cũ (trước migrate) cũng về đã xử lý, ngày = ngày duyệt. */
  const doi = db().prepare(`UPDATE discipline_measures SET status = 'done', performed_on = COALESCE(performed_on, date(quyet_luc, '+7 hours')), updated_at = ? WHERE id = ? AND status = 'thu_hoi'`)
    .run(nowIso(), measureId).changes;
  if (!doi) throw conflict('Lần xử lý này vừa được cập nhật — mở lại.');
  for (const vid of vIds) noteMeasureChange(vid, null, measureId, p.userId);
  chotHanXuLy([m.student_id]);
  moLaiViecTheoXuLy(measureId);
  writeAudit({ actorUserId: p.userId, action: 'discipline.revoke_undo', entityType: 'discipline_measure', entityId: measureId,
    entityLabel: `${hocVien(m.student_id).student_code} · huỷ thu hồi ${nhanLoaiXuLy(m.kind, m.custom_name)}`, before: { status: 'thu_hoi' }, after: { status: 'done', ...(hoanTac ? { hoanTac: true } : {}) } });
}

/**
 * OV-7a: GVCN RÚT đề xuất "Gửi QL" còn chờ (gọi từ `rutYeuCau`, trong tx của hộp — thẻ đã đóng "Người gửi đã rút"): lần xử lý chờ duyệt bị xoá như Xoá lần
 * xử lý (vi phạm về chưa xử lý, tệp xoá sau giao dịch qua `khoaTep`, nhật ký đủ nội dung).
 */
export function rutDeXuatYThuc(p: Principal, measureId: number, khoaTep: string[]): void {
  const m = loadXuLy(measureId);
  if (m.status !== 'cho_duyet') throw badRequest('Đề xuất này không còn chờ Head duyệt.');
  if (m.thay_cho != null) {   // N159 x4: rút đề xuất đổi bậc — lần cũ giữ nguyên, không đụng vi phạm / việc
    rutThayThe(m.thay_cho, 'Người gửi đã rút');
    writeAudit({ actorUserId: p.userId, action: 'discipline.delete', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hocVien(m.student_id).student_code} · rút đổi bậc → ${nhanLoaiXuLy(m.kind, m.custom_name)}`, before: { thayCho: m.thay_cho, kind: m.kind } });
    return;
  }
  xoaXuLyTrongTx(p, m, hocVien(m.student_id), khoaTep, 'Người gửi đã rút');
}

/** OV-7a: GVCN sửa GHI CHÚ của đề xuất còn chờ (từ `suaYeuCau`) — kiểm như lúc gửi; bằng chứng đếm lại cho thẻ. Trả phần thẻ đổi theo. */
export function suaDeXuatYThuc(measureId: number, note: unknown): { lyDo: string; bangChung: number[]; soTep: number } {
  const m = loadXuLy(measureId);
  if (m.status !== 'cho_duyet') throw badRequest('Đề xuất này không còn chờ Head duyệt.');
  const ghi = moTa(note, m.note);
  const tep = (db().prepare(`SELECT id FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ? ORDER BY id`).all(measureId) as any[]).map((r) => r.id as number);
  db().prepare('UPDATE discipline_measures SET note = ?, updated_at = ? WHERE id = ?').run(ghi, nowIso(), measureId);
  return { lyDo: ghi, bangChung: tep, soTep: tep.length };
}

function xoaXuLyTrongTx(p: Principal, m: any, hv: { student_code: string }, khoaTep: string[], lyDoDong: string): void {
  const measureId = m.id as number;
  const vIds = (db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(measureId) as any[]).map((r) => r.violation_id as number);
  const daBaoPh = !!db().prepare("SELECT 1 FROM sos_coordination_actions WHERE student_id = ? AND kind = 'bao_ph_tvv' AND status = 'done' LIMIT 1").get(m.student_id);
  const files = purgeAttachmentsOf('discipline_measure', measureId, p.userId, khoaTep);
  for (const id of vIds) noteMeasureChange(id, measureId, null, p.userId);
  db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(measureId);
  /* SV-YT-TVV (rà #516): rút chỉ xoá lần CÒN chờ — câu xoá có điều kiện `cho_duyet` (không đổi dòng → lui cả giao dịch, việc Trao đổi với PH không bị đóng). */
  dongViecTheoXuLy(measureId, 'system_rut', lyDoDong, p.userId);
  xoaTraLaiCuaXuLy(measureId);   // TL-1: lần xử lý bị xoá — yêu cầu trả lại cả lần gỡ theo
  if (!db().prepare(`DELETE FROM discipline_measures WHERE id = ? AND status = 'cho_duyet'`).run(measureId).changes) throw conflict('Đề xuất này không còn chờ Head duyệt — mở lại.');
  chotYeuCau(db(), { loai: 'y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: measureId }, 'tu_dong', { lyDo: lyDoDong });
  chotHanXuLy([m.student_id], { nhacVe: vIds });
  /* RA-2711: rút đề xuất → việc "Xử lý vi phạm" về người được giao / hạn như trước (như Hoàn tác) — trước dòng còn 'xong': người được giao mất việc, lập lại bị 403. */
  db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id = ? AND trang_thai = 'xong'`).run(m.student_id);
  writeAudit({ actorUserId: p.userId, action: 'discipline.delete', entityType: 'discipline_measure', entityId: measureId,
    entityLabel: `${hv.student_code} · xoá ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
    before: { studentId: m.student_id, kind: m.kind, customName: m.custom_name ?? null, status: m.status, note: m.note ?? null, performedOn: m.performed_on ?? null,
      performedBy: m.performed_by ?? null, performerName: m.performer_name ?? null, createdBy: m.created_by, violations: vIds, attachments: files, daBaoPhuHuynh: daBaoPh } });
}

/** Đóng panel giữa chừng: xoá NHÁP (chỉ `nhap`). Tệp trong kho xoá SAU khi giao dịch chốt. Nháp bỏ dở (đóng tab) dọn ở lần `deXuat` sau của cùng người · cùng em (#6). */
export function xoaNhap(p: Principal, measureId: number): { ok: true } {
  const m = db().prepare('SELECT id, student_id, status, created_by FROM discipline_measures WHERE id = ?').get(measureId) as any;
  if (!m) throw notFound('Không tìm thấy đề xuất');
  if (!lamXuLyDuocGiao(p, m)) requireManageDiscipline(p, m.student_id, MANAGE_MESSAGE);   // rà #2233 P1-6
  if (m.status !== 'nhap') throw badRequest('Chỉ xoá được đề xuất chưa gửi.');
  const khoaTep: string[] = [];
  tx(() => {
    purgeAttachmentsOf('discipline_measure', measureId, p.userId, khoaTep);
    db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(measureId);
    db().prepare(`DELETE FROM discipline_measures WHERE id = ? AND status = 'nhap'`).run(measureId);
  });
  xoaTepSauGiaoDich(khoaTep);
  return { ok: true };
}

// ---------------------------------------------------------------- [XM 5] Hoàn tác Xác nhận xử lý (10 s)

/** Toast 10 s + trễ mạng: máy chủ nhận Hoàn tác trong 60 s kể từ lúc lưu. */
const HOAN_TAC_XU_LY_GIAY = 60;

/**
 * [XM 5] (PTA Plan 11/11 duyệt, theo lời chủ SP mới hơn B15 / LUAT-5: 07/11 "mở mọi chặn cứng", 11/11 #10 "Hoàn tác 10 s ở mọi nơi"): người VỪA lưu
 * Xác nhận xử lý bấm Hoàn tác ở toast → xoá hẳn lần xử lý + việc Trao đổi với PH (TVV chưa ghi), vi phạm về như trước. Quá hạn / TVV đã ghi / đã có lần sau /
 * lần qua QL duyệt → 400, dùng Thu hồi như cũ. Nhật ký `discipline.measure_undo` đủ nội dung.
 */
export function hoanTacXuLy(p: Principal, measureId: number): { ok: true } {
  const m = loadXuLy(measureId);
  const hv = hocVien(m.student_id);
  if (!giuLanXuLy(p, m)) requireManageDiscipline(p, m.student_id, MANAGE_MESSAGE);   // rà #2233 P1-6 (Hoàn tác chỉ lần của chính mình — kiểm dưới)
  /* Rà chặn 03/12 (⑥): mỗi lý do một câu — trước đây cả ba nói "Quá thời gian Hoàn tác". */
  if (m.status !== 'done' || m.quyet_luc) throw badRequest('Lần xử lý này đã qua Head duyệt — không Hoàn tác nhanh được, dùng Thu hồi… ở lần xử lý.');
  if (m.created_by !== p.userId) throw badRequest('Chỉ người vừa lưu lần xử lý Hoàn tác được — dùng Thu hồi… ở lần xử lý.');
  if (Date.now() - Date.parse(m.created_at) > HOAN_TAC_XU_LY_GIAY * 1000) throw badRequest('Quá thời gian Hoàn tác — dùng Thu hồi… ở lần xử lý.');
  const viec = db().prepare('SELECT id FROM viec_bao_ph WHERE measure_id = ?').get(measureId) as { id: number } | undefined;
  if (viec && db().prepare('SELECT 1 FROM viec_bao_ph_lan WHERE viec_id = ? LIMIT 1').get(viec.id)) throw badRequest('TVV đã ghi báo PH cho lần này — dùng Thu hồi… ở lần xử lý.');
  /* N282: phần Meeting của lần này — đã có người ghi → không xoá (dùng Thu hồi); chưa → gỡ cùng lần xử lý. */
  const meeting = db().prepare('SELECT id FROM meeting_phan WHERE xu_ly_id = ?').all(measureId) as { id: number }[];
  if (meeting.length && meetingDaGhi(measureId)) throw badRequest('Việc meeting của lần này đã có người cập nhật — dùng Thu hồi… ở lần xử lý.');
  if (db().prepare(`SELECT 1 FROM discipline_measures WHERE student_id = ? AND id > ? AND status NOT IN ('nhap', 'rut') LIMIT 1`).get(m.student_id, measureId)) {
    throw badRequest('Đã có lần xử lý sau lần này — dùng Thu hồi… ở lần xử lý.');
  }
  const traLai = db().prepare('SELECT id FROM vi_pham_tra_lai WHERE measure_id = ?').all(measureId) as { id: number }[];
  const vIds = viPhamCua(measureId);
  const khoaTep: string[] = [];
  tx(() => {
    if (coNguoiGhi(db(), [...(viec ? [['viec_bao_ph', viec.id] as const] : []), ...traLai.map((r) => ['vi_pham_tra_lai', r.id] as const)])) throw conflict(DA_DOI_SAU);   // Đợt 37a: xoá việc là mất chữ của họ
    purgeAttachmentsOf('discipline_measure', measureId, p.userId, khoaTep);
    if (viec) { db().prepare('DELETE FROM viec_bao_ph WHERE id = ?').run(viec.id); donViec('bao_ph', [viec.id]); }   // GV-1: id dùng lại — dọn người theo dõi / lịch sử
    if (meeting.length) { db().prepare('DELETE FROM meeting_phan WHERE xu_ly_id = ?').run(measureId); donViec('meeting', meeting.map((x) => x.id)); }
    xoaTraLaiCuaXuLy(measureId);   // TL-1: yêu cầu trả lại cả lần (≤ 60 giây sau lưu) gỡ cùng lần xử lý
    db().prepare('DELETE FROM measure_violations WHERE measure_id = ?').run(measureId);
    db().prepare(`DELETE FROM notifications WHERE dedup_key = ?`).run(`yt-xu-ly:${measureId}`);
    db().prepare(`DELETE FROM discipline_measures WHERE id = ? AND status = 'done'`).run(measureId);
    for (const vid of vIds) noteMeasureChange(vid, measureId, null, p.userId);
    /* ponytail: phản hồi đặt hôm nay bởi chính lần này → gỡ khi vi phạm không còn dấu khác (chưa Đã xem cũ, không lần xử lý khác); dấu cũ hơn giữ. */
    if (vIds.length) {
      db().prepare(`UPDATE violations SET phan_hoi_ngay = NULL WHERE id IN (${vIds.map(() => '?').join(',')}) AND phan_hoi_ngay = ? AND ghi_nhan_luc IS NULL
        AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = violations.id)`).run(...vIds, demoToday());
    }
    chotHanXuLy([m.student_id], { nhacVe: vIds });
    db().prepare(`UPDATE viec_xu_ly SET trang_thai = 'mo' WHERE id = ? AND trang_thai = 'xong'`).run(m.student_id);   // rà #2233 P2-1: Hoàn tác → người được giao / hạn về như trước
    writeAudit({ actorUserId: p.userId, action: 'discipline.measure_undo', entityType: 'discipline_measure', entityId: measureId,
      entityLabel: `${hv.student_code} · hoàn tác ${nhanLoaiXuLy(m.kind, m.custom_name)}`,
      before: { studentId: m.student_id, kind: m.kind, status: m.status, note: m.note ?? null, performedOn: m.performed_on ?? null, violations: vIds } });
  });
  xoaTepSauGiaoDich(khoaTep);
  return { ok: true };
}

// ---------------------------------------------------------------- #6 (rà 11/11 G3-7, G3-8) — ai biết khi QL duyệt đề xuất

/**
 * TRONG tx của Duyệt thẻ `y_thuc` (N278 ②, chủ SP 18/12: Head duyệt = xong, chỉ còn việc TVV): GVCN lớp em (+ người gửi) nhận tin "Để biết" — không việc, không hạn;
 * đề xuất đổi bậc (`cu`) nói "đổi X → Y". Meeting: CX theo dõi việc Meeting (N282), không tin riêng. Thay tin chung "Yêu cầu … · Đã duyệt" của hộp duyệt.
 */
export function baoSauDuyetDeXuat(boi: number | null, measureId: number, tuChot = false, cu?: { id: number; kind: string; custom_name?: string | null }): void {
  const m = db().prepare('SELECT id, student_id, kind, custom_name, created_by FROM discipline_measures WHERE id = ?').get(measureId) as any;
  if (!m) return;
  const em = emCua(m.student_id); const hv = hocVien(m.student_id);
  const nhan = tenLan(m);
  const lop = em.lopId ? db().prepare('SELECT code, branch_id FROM classes WHERE id = ?').get(em.lopId) as { code: string; branch_id: number | null } | undefined : undefined;
  const ai = aiDaDuyet(boi, lop?.branch_id ?? hv.branch_id, tuChot);
  for (const uid of new Set([em.gvcnId, m.created_by].filter((x): x is number => !!x && x !== boi))) {
    notify({ nhom: 'biet', userId: uid, kind: 'discipline_de_biet', title: `${ai} ${cu ? `đổi ${tenLan(cu)} → ` : ''}${nhan} · ${hv.full_name}`,
      entityType: 'discipline_measure', entityId: measureId, dedupKey: `${cu ? 'yt-thay-the' : 'yt-da-duyet'}:${measureId}`, duong: duongHoSoHocVien(m.student_id, { tab: 'y-thuc' }) });
  }
  /* N282 (chủ SP 19/12): Meeting CX/GĐCN → việc thật (Xếp lịch họp · Kết quả meeting, `moPhanMeetingXuLy`) + CX theo dõi — thay tin "Để biết" CX cũ. */
}

/**
 * TINH-HINH — CHỐT một đề xuất Ý thức (QL Duyệt, hoặc quá hạn tự chốt theo GVCN): `cho_duyet` → `done` NGAY (N278 ②, chủ SP 18/12: không còn việc
 * "Thực hiện xử lý" — ngày thực hiện = ngày duyệt, GVCN sửa ở Sửa lần xử lý) + việc Trao đổi với PH của TVV (N1 sửa 12/11) + tin Để biết cho GVCN (+ CX khi Meeting). Gọi TRONG giao dịch của nơi gọi. Không còn chờ (đã rút / đã chốt) → false, không làm gì.
 */
export function chotDeXuatYThuc(measureId: number, homNay: string, boi: number | null, tuChot = false): boolean {
  /* N146: Head duyệt WL kiểm lại (tệp có thể bị gỡ khi đang chờ) — thiếu → 400, thẻ còn chờ. */
  if (deXuatThieuBangChung(measureId)) throw badRequest(CHU_WL_DUYET_THIEU);
  const thay = db().prepare('SELECT id, thay_cho FROM discipline_measures WHERE id = ?').get(measureId) as { id: number; thay_cho: number | null } | undefined;
  if (thay?.thay_cho != null) return apThayThe(thay as { id: number; thay_cho: number }, homNay, boi, tuChot);   // N159 x4: đề xuất đổi bậc
  /* N66 (PTA rà #2016, trước ở "Đã thực hiện" — N278 ② dời về lúc duyệt): GVCN sửa cấp bậc SAU khi gửi đề xuất bậc thang → đề xuất tính theo bậc cũ, duyệt có thể
     nhảy qua bậc giữa. Head bấm → 409 (từ chối để GVCN đề xuất lại); tự chốt là quyết định của chính GVCN → không chặn. */
  if (!tuChot) {
    const m0 = db().prepare('SELECT student_id, kind, created_at FROM discipline_measures WHERE id = ?').get(measureId) as { student_id: number; kind: string; created_at: string | null } | undefined;
    const khai = m0 && laLoaiThang(m0.kind) ? emCua(m0.student_id).khai : null;
    if (khai && khai.moc > String(m0!.created_at ?? '')) throw conflict('Bậc HV đã đổi sau khi gửi đề xuất (GVCN sửa cấp bậc) — từ chối để GVCN đề xuất lại theo bậc mới.');
  }
  const doi = db().prepare(`UPDATE discipline_measures SET status = 'done', ${XONG_KHI_DUYET}, quyet_luc = ?, updated_at = ? WHERE id = ? AND status = 'cho_duyet'`)
    .run(homNay, homNay, nowIso(), measureId).changes;
  if (!doi) return false;
  xoaNho();   // trạng thái Ý thức nhớ theo request đã cũ (cho_duyet → done)
  const m = db().prepare('SELECT id, student_id, kind, custom_name FROM discipline_measures WHERE id = ?').get(measureId) as any;
  sinhViecBaoPh({ id: m.id, studentId: m.student_id, kind: m.kind, customName: m.custom_name ?? null }, homNay);
  baoSauDuyetDeXuat(boi, measureId, tuChot);
  return true;
}

/** N125 ①: thẻ thu hồi còn chờ từ trước khi bỏ bước duyệt. */
export const LY_DO_THU_HOI_N125 = 'Thu hồi không cần duyệt — áp theo GVCN';
const CHUA_CO_THU = 'Chưa có thư cảnh cáo.';

/**
 * TINH-HINH (chủ SP 12/11 "hết 5 ngày thì quyết định của GVCN là quyết định cuối") — quét trong `quetYeuCau` (khi đọc + quét đêm): thẻ `y_thuc` còn chờ có
 * `han_duyet` < hôm nay → chốt theo GVCN (`tu_dong`). Mẫu `quetGiuPaGv`. Trả số thẻ đã chốt.
 * LG-10 (chủ SP 15/11, lời 33): thẻ `thu_hoi_y_thuc` cùng câu, cùng luật — thu hồi có hiệu lực như QL duyệt (bậc tính lại, "Báo lại PH" mặc định bật).
 * Lần sau đã có: GVCN đã xác nhận lúc gửi (`hoiLanSau`) nên không hỏi lại. Lần xử lý không còn để thu hồi: lượt "chết" đã đóng thẻ trước đó.
 */
export function quetYThucHetHan(conn: any, homNay: string): number {
  /* N125 ① (chủ SP 02/12): thu hồi không cần duyệt — sau N125 không thẻ thu hồi nào ở "chờ" (GVCN / Head áp ngay; Head huỷ quyết định → thẻ ĐÓNG, rà #2503 (4)),
     nên thẻ "xin thu hồi" còn chờ chỉ có thể là thẻ gửi trước lúc lên bản → áp NGAY theo GVCN. */
  const doc = () => conn.prepare(`SELECT id, loai, doi_tuong_id, ly_do, du_lieu, hoc_vien_id, nguoi_xin, loi_tu_duyet, loai = 'thu_hoi_y_thuc' AS n125 FROM yeu_cau_duyet
    WHERE trang_thai = 'cho' AND (loai = 'thu_hoi_y_thuc' OR (loai IN ('y_thuc', 'sua_khai_bac') AND han_duyet IS NOT NULL AND han_duyet < ?))`)
    .all(homNay) as { id: number; loai: string; doi_tuong_id: number; ly_do: string | null; du_lieu: string | null; hoc_vien_id: number | null; nguoi_xin: number | null; loi_tu_duyet: string | null; n125: number }[];
  let ds = doc();
  if (!ds.length) return 0;
  /* C-7: MỖI thẻ một savepoint + try/catch — thẻ lỗi (em không còn, thu hồi 409…) chỉ bị bỏ qua + log, các thẻ khác vẫn chốt; không làm 500 mọi đường đọc (`quetTheoMoc`). */
  const chot = (y: (typeof ds)[number]) => {
      if (y.loai === 'sua_khai_bac') {
        /* N70: hết hạn → chốt theo GVCN (người gửi là người sửa). Bậc đã khác lúc gửi (lượt "chết" chưa kịp đóng) → đóng thẻ, không áp. */
        const khop = emCua(y.doi_tuong_id)?.khai?.cho?.id === y.id && y.nguoi_xin != null;
        if (khop) apDungSuaKhai(y.nguoi_xin!, y, { tuChot: true });
        chotYeuCau(conn, theSuaKhai(y.doi_tuong_id), 'tu_dong', { lyDo: khop ? LY_DO_TU_CHOT_Y_THUC : LY_DO_SUA_KHAI_LECH });
        return;
      }
      if (y.loai === 'y_thuc') {
        /* N146: WL không còn bằng chứng → không tự chốt, thẻ còn chờ Head; N334: thẻ nói lý do. Có thư lại thì lượt sau tự chốt. */
        if (deXuatThieuBangChung(y.doi_tuong_id)) { if (!y.loi_tu_duyet) ghiLoiTuDuyet(conn, y.id, CHUA_CO_THU); return; }
        chotDeXuatYThuc(y.doi_tuong_id, homNay, null, true);
      }
      else {
        const m = loadXuLy(y.doi_tuong_id, true);
        if (!THU_HOI_DUOC.has(m.status)) return;
        /* Như `khiDuyet` của thẻ: thẻ giữ số lúc chốt (bậc về / số vi phạm). */
        const sl = y.hoc_vien_id ? soLieuThuHoi([{ measureId: y.doi_tuong_id, studentId: y.hoc_vien_id }]).get(y.doi_tuong_id) : undefined;
        if (sl) conn.prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(JSON.stringify({ ...JSON.parse(y.du_lieu ?? '{}'), ...sl }), y.id);
        apDungThuHoi(y.nguoi_xin, m, hocVien(m.student_id), y.ly_do ?? '', true, 'n125');
        xoaNho();
      }
      chotYeuCau(conn, { loai: y.loai as 'y_thuc' | 'thu_hoi_y_thuc', doiTuongLoai: 'discipline_measure', doiTuongId: y.doi_tuong_id }, 'tu_dong',
        { lyDo: y.loai === 'thu_hoi_y_thuc' ? LY_DO_THU_HOI_N125 : LY_DO_TU_CHOT_Y_THUC });
  };
  tx(() => {
    for (const y of ds = doc()) {   // câu đầu có thể đã gửi trước (`quetGop`): đọc lại trong giao dịch
      try { tx(() => chot(y)); } catch (e) { console.error('[het-han-y-thuc]', y.id, e); }
    }
  });
  return ds.length;
}
