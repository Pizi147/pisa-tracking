import { DS_JSON, db, docTruocGhi, ghiGop, guiHetGhi, motLanTinh, tx } from '../db.ts';
import { TEN_LAN_SQL,
  VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, kiemTenViPham, tachTenMoTa, LO_GHI_VI_PHAM, VI_PHAM_TOI_DA_DONG,
  VIOLATION_SKILLS, laMonRieng, XU_LY_STATUS_LABEL, nhanLoaiXuLy, tenMon, nhomViPham, kyNangViPham, cotViPham, nhanNhomViPham,
  type ViolationCategory, type TrangThaiVp,
} from '../../../shared/domain/index.ts';
import { chotHanXuLy, docTrangThai, trangThaiYThuc, type EmYThuc } from './trangThai.ts';
import { TRAN_CHU_DAI } from '../../../shared/domain/index.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { baoKhiGhiViPham, dangBatBuoc, giuMoTaMay, tuVaoLan, type VaoLan } from './xuLy.ts';
import { roiViecBaoPh } from './baoPhTvv.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, conflict, loi, chuTuDo, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit, writeAuditLo } from '../platform/audit.ts';
import { currentCycle } from '../fasttrack/cycles.ts';
import { programmeOfClass } from '../normal/regular.ts';
import { purgeAttachmentsOf } from '../platform/attachments.ts';
import { HOAN_TAC_PHUT } from '../platform/ghiDao.ts';
import { BoChup, ghiThungRac } from '../platform/thungRac.ts';
import { baoNguoiGhi, dongKhiXoaViPham, traLaiCuaViPham } from './traLai.ts';
import { donViec, dongDotXuLyCu } from '../worklist/giaoViec.ts';
import { nguoiNhanTin, tinViPhamMoi } from './nhacNho.ts';
import { khoiPhucRutDuoc } from './khoiPhucRut.ts';
import {
  EDIT_VIOLATION_MESSAGE, KEY_TAKEN_MESSAGE, activeClassOf, canEditViolation, canManageDiscipline, laLanLoTrinhCu, lopCuoiCuaLoTrinh, lopGanNhat, requireRecordViolation, requireViewClass, requireViewStudent, suaDuocViPhamLoTrinhCu,
} from './access.ts';

/**
 * VI PHẠM — MỖI SỰ VIỆC MỘT DÒNG ĐỘC LẬP (đặc tả §4.1 và §5.1–§5.2, nguồn mục 13–16).
 *
 * Vi phạm KHÔNG phải case: không đợt, không hạn, không mức độ, không người phụ trách. Ghi một vi phạm không sinh
 * biện pháp, Case, tín hiệu, việc hay thông báo (V08) — nó chỉ xuất hiện trong hồ sơ học viên để GVCN theo dõi.
 *
 * TRẠNG THÁI KHÔNG ĐƯỢC LƯU Ở ĐÂY (PR-YT4): sáu nhãn §5.4 (`Mới · Đã ghi nhận · Cần xử lý · Quá hạn · Chờ QL duyệt · Đã xử lý`) đọc qua
 * MỘT cửa `trangThaiYThuc()` (trangThai.ts). Cột `ghi_nhan_luc` = "Đã ghi nhận" (N246: "Chỉ ghi nhận", GVCN tự ghi, dấu "Đã xem" cũ).
 *
 * GHI SAI THÌ SỬA HOẶC XOÁ THẲNG (rulebook v3, V11′–V14′ — thay "đánh dấu không chính xác" của PR-J): không còn trạng thái `Không còn hiệu lực`.
 * Các cột `valid`/`invalid_*` của bảng `violations` NGỪNG DÙNG (giữ trong schema để `migrate` an toàn; mọi dòng cũ `valid = 0` đã được xoá khi nâng cấp).
 */

export type ViolationView = {
  id: number;
  studentId: number; studentName: string; studentCode: string;
  classId: number | null; classCode: string | null; /** Đợt 83b: chương trình của lớp, cho ô Môn. */ chuongTrinh: string | null; cycleId: number | null;
  /** `category` / `skill` = giá trị đầu (N82); đủ danh sách ở `categories` / `skills`; nhãn đã ghép ("BTVN · Chuyên cần"). */
  category: ViolationCategory; categoryLabel: string; categories: ViolationCategory[];
  skill: string | null; skillLabel: string | null; skills: string[];
  occurredOn: string; reportedOn: string;
  reportedBy: number; reportedByName: string | null;
  /** PR-LUI-a: `ten` = dòng chính (Vi phạm, ≤ 60); `moTa` = Mô tả (có thể rỗng). `description` giữ chữ thô cho nơi gọi cũ. */
  ten: string; moTa: string;
  description: string;
  /** Nhãn §5.4 — từ `trangThaiYThuc()`, không tính riêng. */
  trangThai: TrangThaiVp; nhanTrangThai: string;
  /** Hạn (Mới: ghi nhận/xử lý; bắt buộc: xử lý) và số ngày quá hạn — null khi không có. */
  han: string | null; quaHanNgay: number | null;
  /** Quá hạn vì bắt buộc chưa xử lý (`xu-ly`) hay vì GVCN chưa quyết (`xem`, N246) — chỉ `xem` còn "Chỉ ghi nhận" được. */
  lyDoQuaHan: 'xu-ly' | 'xem' | null;
  ghiNhanLuc: string | null; ghiNhanBoiName: string | null;
  /** N451: nhãn "Quá cũ" — chỉ `yThucHocVien` và `xemXuLy` điền. */ quaCu?: true;
  createdAt: string; updatedAt: string | null;
  /** TINH-HINH: "Chỉ nhắc nhở" — ngoài luật 3 vi phạm / 2 tuần, bậc, việc; nhãn "Nhắc nhở", trạng thái trung tính `da_ghi_nhan` (không hạn). */
  chiNhac: boolean;
  rutLuc?: string;
  /** LG-12: người ghi yêu cầu GVCN xử lý · GVCN "Không xử lý" (null = chưa / đã Hoàn tác). */
  yeuCauXuLy: boolean;
  khongXuLy: { luc: string; lyDo: string; boiName: string | null } | null;
  /** Đợt 40b (N479): người ghi đề xuất GVCN nâng bậc. Chỉ để GVCN đọc: không việc, tin, hạn. Đã xử lý, đã rút thì không gửi. */
  deXuatNangBac?: true;
};

const SELECT = `
  SELECT v.*, s.full_name AS student_name, s.student_code, s.consultant_user_id AS em_tvv, c.code AS class_code, c.programme_code AS class_ct,
         ru.full_name AS reported_by_name, gu.full_name AS ghi_nhan_boi_name, ku.full_name AS khong_xu_ly_boi_name
    FROM violations v
    JOIN students s ON s.id = v.student_id
    LEFT JOIN classes c ON c.id = v.class_id
    LEFT JOIN users ru ON ru.id = v.reported_by
    LEFT JOIN users gu ON gu.id = v.ghi_nhan_boi
    LEFT JOIN users ku ON ku.id = v.khong_xu_ly_boi`;

/** `em`: trạng thái Ý thức của học viên đó (nơi gọi theo lô truyền vào); thiếu thì tự hỏi cửa trạng thái cho riêng em. */

/**
 * LỚP GHI VI PHẠM. Em đang học → lớp đang học. RKC-3a (chủ SP 07/11 "không chặn cứng"; trước: DON-LUONG K23 chặn kèm câu): em tạm dừng / đã học xong /
 * đã thôi học / chỉ còn ghi danh đã chuyển → ghi vào lớp của ghi danh hiện tại (tạm dừng trước, rồi mới nhất). Vi phạm có Thùng rác + nhật ký như mọi lần ghi.
 * Chỉ chặn khi em CHƯA TỪNG xếp lớp (không có lớp để gắn — dữ liệu không thể đúng).
 */
function lopGhiViPham(studentId: number): number {
  const lop = lopGanNhat(studentId);
  if (!lop) throw loi(400, 'HV chưa xếp lớp — xếp lớp trước khi ghi vi phạm.');
  return lop;
}

/**
 * N363: ghi vào lộ trình CŨ (`cycleId` ngoài chuỗi đang học) — chỉ GVCN (lớp đang học, lớp cũ đó) và cấp cao hơn (`suaDuocViPhamLoTrinhCu`). `null` = ghi như thường. Vi phạm này chỉ là dòng ghi
 * + nhật ký: không đổi mức, hạn, việc, chuông của lộ trình đang học.
 */
function ghiLoTrinhCu(p: Principal, studentId: number, cycleId: number | null | undefined): { cycleId: number; classId: number } | null {
  if (cycleId == null) return null;
  if (!db().prepare('SELECT 1 FROM learning_cycles WHERE id = ? AND student_id = ?').get(cycleId, studentId)) throw badRequest('Lộ trình không phải của học viên này.');
  if (!laLanLoTrinhCu({ student_id: studentId, cycle_id: cycleId })) return null;
  if (!suaDuocViPhamLoTrinhCu(p, { student_id: studentId, cycle_id: cycleId })) throw forbidden('Vi phạm của lộ trình cũ: chỉ GVCN hoặc Head ghi được.');
  return { cycleId, classId: lopCuoiCuaLoTrinh(cycleId) ?? lopGhiViPham(studentId) };
}

export function shapeViolation(r: any, em?: EmYThuc): ViolationView {
  const tm = tachTenMoTa(r.ten, r.description, r.category);
  const chiNhac = !!r.chi_nhac;
  /* Nhắc nhở không nằm trong cửa trạng thái (nạp `chi_nhac = 0`) — khỏi hỏi. */
  const tt = chiNhac ? { t: 'da_ghi_nhan' as const, nhan: r.rut_luc ? 'Đã rút · GV không phản hồi' : 'Nhắc nhở', han: null, quaHanNgay: null, lyDoQuaHan: null }
    : (em ?? trangThaiYThuc([r.student_id]).get(r.student_id)!).viPham.get(r.id);
  return {
    id: r.id,
    studentId: r.student_id, studentName: r.student_name, studentCode: r.student_code,
    classId: r.class_id ?? null, classCode: r.class_code ?? null, chuongTrinh: r.class_ct ?? null, cycleId: r.cycle_id ?? null,
    category: r.category, categoryLabel: nhanNhomViPham(nhomViPham(r)), categories: nhomViPham(r) as ViolationCategory[],
    /* MH2: tên môn theo chương trình lớp (FOU "Grammar + Vocabulary"). N82: nhiều / không kỹ năng. */
    skill: r.skill ?? null, skillLabel: kyNangViPham(r).map((s) => tenMon(r.class_ct ?? null, s)).join(' · ') || null, skills: kyNangViPham(r),
    occurredOn: r.occurred_on, reportedOn: r.reported_on,
    reportedBy: r.reported_by, reportedByName: r.reported_by_name ?? null,
    ten: tm.ten, moTa: tm.moTa, description: r.description,
    trangThai: tt?.t ?? 'moi', nhanTrangThai: tt?.nhan ?? 'Chờ xử lý', han: tt?.han ?? null, quaHanNgay: tt?.quaHanNgay ?? null, lyDoQuaHan: tt?.lyDoQuaHan ?? null,
    ...(tt?.dung ? { dung: true } : {}),   // Lưu trữ (26/11): vi phạm Dừng — web không đếm vào "Trong 2 tuần"
    ghiNhanLuc: r.ghi_nhan_luc ?? null, ghiNhanBoiName: r.ghi_nhan_boi_name ?? null,
    createdAt: r.created_at, updatedAt: r.updated_at ?? null,
    chiNhac,
    /* Tuyến quá hạn (N125): máy rút vì GV không phản hồi trả lại — không tính (như nhắc nhở), lịch sử ghi "Đã rút · GV không phản hồi · {ngày}". */
    ...(r.rut_luc ? { rutLuc: r.rut_luc as string } : {}),
    yeuCauXuLy: !!r.yeu_cau_xu_ly,
    khongXuLy: r.khong_xu_ly_luc ? { luc: r.khong_xu_ly_luc, lyDo: r.khong_xu_ly_ly_do ?? '', boiName: r.khong_xu_ly_boi_name ?? null } : null,
    ...(r.de_xuat_nang_bac && !chiNhac && tt?.t !== 'da_xu_ly' ? { deXuatNangBac: true as const } : {}),
  };
}

function loadRow(id: number): any {
  const r = db().prepare(`${SELECT} WHERE v.id = ?`).get(id);
  if (!r) throw notFound('Không tìm thấy vi phạm');
  return r;
}

export function loadViolation(id: number): ViolationView {
  return shapeViolation(loadRow(id));
}

/** Nhiều vi phạm theo mã, cũ trước mới sau. Mã không tồn tại thì bị bỏ qua — nơi gọi so độ dài để biết. */
export function violationsByIds(ids: number[]): ViolationView[] {
  const rows: any[] = [];
  for (let i = 0; i < ids.length; i += 400) {
    const chunk = ids.slice(i, i + 400);
    rows.push(...(db().prepare(`${SELECT} WHERE v.id IN (${chunk.map(() => '?').join(',')})`).all(...chunk) as any[]));
  }
  return shapeMany(rows).sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id);
}

/** Mọi vi phạm của các em (mới nhất trước) — dòng thời gian tab Ý thức lớp / HV. Một câu mỗi lô 400 em + một lần hỏi cửa trạng thái. */
export function violationsOfStudents(studentIds: readonly number[]): ViolationView[] {
  const rows: any[] = [];
  for (let i = 0; i < studentIds.length; i += 400) {
    const chunk = studentIds.slice(i, i + 400);
    rows.push(...(db().prepare(`${SELECT} WHERE v.student_id IN (${chunk.map(() => '?').join(',')})`).all(...chunk) as any[]));
  }
  return shapeMany(rows).sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.id - a.id);
}

/** Dựng nhiều dòng: MỘT lần hỏi cửa trạng thái cho mọi em trong lô. */
export function shapeMany(rows: any[]): ViolationView[] {
  const em = trangThaiYThuc(rows.map((r) => r.student_id as number));
  return rows.map((r) => shapeViolation(r, em.get(r.student_id)));
}

function loadStudent(studentId: number): any {
  const s = db().prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  if (!s) throw notFound('Không tìm thấy học viên');
  return s;
}

// ---------------------------------------------------------------- kiểm dữ liệu vào (V02–V05)

function checkCategory(category: unknown): ViolationCategory {
  if (typeof category !== 'string' || !(VIOLATION_CATEGORIES as readonly string[]).includes(category)) {
    throw loi(400, 'Chọn nhóm vi phạm: {ds}.', { ds: VIOLATION_CATEGORIES.map((c) => VIOLATION_CATEGORY_LABEL[c]).join(' · ') });
  }
  return category as ViolationCategory;
}

/**
 * PR-LUI-a: `Vi phạm` (ten, 3–60 ký tự, bắt buộc) + `Mô tả` (≤ 2000, không bắt buộc). Nơi gọi cũ chỉ gửi `description`: chữ ngắn thành Vi phạm,
 * chữ dài cắt ở chữ gần 60 (`tachTenMoTa`) — mô tả giữ nguyên.
 */
function checkTenMoTa(input: { ten?: unknown; description?: unknown }): { ten: string; moTa: string } {
  const moTa = chuTuDo(input.description, 'Mô tả vi phạm', TRAN_CHU_DAI) ?? '';
  const guiTen = input.ten !== undefined && input.ten !== null;
  const ten = guiTen ? String(input.ten).trim() : tachTenMoTa(null, moTa, '').ten;
  const sai = kiemTenViPham(ten);
  if (sai) throw loi(400, 'Vi phạm: {loi}.', { loi: sai });
  return { ten, moTa: !guiTen && moTa === ten ? '' : moTa };
}

/** N82: một hoặc nhiều nhóm — `categories` (mảng) hoặc `category` cũ. Bỏ trùng, xếp theo thứ tự năm nhóm (giá trị đầu ổn định). */
function checkCategories(x: { categories?: unknown; category?: unknown }): ViolationCategory[] {
  const vao = Array.isArray(x.categories) && x.categories.length ? x.categories : [x.category];
  const co = new Set(vao.map(checkCategory));
  return VIOLATION_CATEGORIES.filter((c) => co.has(c));
}

/** N82: nhiều kỹ năng hoặc để trống — `skills` (mảng, [] = trống) hoặc `skill` cũ. `undefined` = không gửi (tự điền theo phân công, V04). */
function checkSkills(x: { skills?: unknown; skill?: unknown }): string[] | undefined {
  if (Array.isArray(x.skills)) {
    const co = new Set(x.skills.map(checkSkill).filter((s): s is string => !!s));
    return [...VIOLATION_SKILLS.filter((s) => co.has(s)), ...[...co].filter(laMonRieng)];
  }
  if (x.skill === undefined) return undefined;
  const s = checkSkill(x.skill);
  return s ? [s] : [];
}
const monMacDinh = (p: Principal, classId: number | null, today?: string): string[] => { const s = defaultSkillFor(p, classId, today); return s ? [s] : []; };

/** Đợt 50a: môn tự đặt phải thuộc chương trình của lớp (`cu` = môn vi phạm đang có, giữ được kể cả khi chương trình đã bỏ). Gọi sau khi biết lớp. */
function kiemMonLop(skills: readonly string[], classId: number | null, cu: readonly string[] = []): void {
  const rieng = skills.filter((k) => laMonRieng(k) && !cu.includes(k));
  if (!rieng.length) return;
  const bo = classId ? programmeOfClass(classId)?.skills ?? [] : [];
  if (!rieng.every((k) => bo.includes(k))) throw badRequest(MON_SAI);
}
const MON_SAI = 'Môn không hợp lệ — chọn một môn của lớp hoặc để trống.';

function checkSkill(skill: unknown): string | null {
  if (skill === null || skill === undefined || skill === '') return null;
  if (typeof skill !== 'string' || !((VIOLATION_SKILLS as readonly string[]).includes(skill) || laMonRieng(skill))) {
    throw badRequest(MON_SAI);
  }
  return skill;
}

/** V03: mặc định hôm nay, cho chọn ngày quá khứ (GV nhớ ra sau), không cho ngày tương lai. */
function checkOccurredOn(value: unknown, today: string = demoToday()): string {
  if (value === undefined || value === null || value === '') return today;
  if (!isIsoDate(value)) throw badRequest('Ngày xảy ra không hợp lệ.');
  if (value > today) throw badRequest('Ngày xảy ra không được ở tương lai.');
  return value;
}

/**
 * V04: môn TỰ ĐIỀN theo phân công của giáo viên ở lớp đó. Dạy đúng một môn thì điền môn đó; dạy nhiều môn, hoặc không dạy
 * môn nào (GVCN thuần, Quản lý), thì để trống cho người ghi chọn — hệ thống không đoán.
 */
function monDayTai(p: Principal, classId: number | null, today: string): string[] {
  if (!classId) return [];
  /* Pre FOU: GVCN giữ ô `tong_hop` — không phải môn vi phạm (K5-47), nên không đếm. */
  return [...new Set(
    p.assignments
      .filter((a) => a.classId === classId && a.skill && a.effectiveFrom <= today && (!a.effectiveTo || a.effectiveTo >= today))
      .map((a) => a.skill as string),
  )].filter((m) => (VIOLATION_SKILLS as readonly string[]).includes(m) || laMonRieng(m));
}
export function defaultSkillFor(p: Principal, classId: number | null, today: string = demoToday()): string | null {
  const ds = monDayTai(p, classId, today);
  return ds.length === 1 ? ds[0] : null;
}
/* G3-19 (Môn bắt buộc khi dạy từ 2 môn, chủ SP 13/11) BỎ theo chủ SP 29/11: kỹ năng chọn nhiều hoặc để trống (N82). */


// ---------------------------------------------------------------- ghi (V01–V08)

/** N82: vi phạm có nhóm `?` (hai tham số cùng giá trị) — nhóm đầu hoặc trong `nhom_ds`. */
const CO_NHOM = `(v.category = ? OR instr(',' || COALESCE(v.nhom_ds, '') || ',', ',' || ? || ',') > 0)`;

/**
 * V06 — CẢNH BÁO TRÙNG MỀM: cùng học viên, cùng nhóm, cùng ngày xảy ra. Chỉ trả bản đang có; KHÔNG chặn, KHÔNG gộp.
 * N82: `category` có thể là nhiều nhóm "a,b" — trùng khi có CHUNG ít nhất một nhóm (một câu, `OR`).
 */
export function similarViolations(
  p: Principal,
  q: { studentId: number; category: string; occurredOn?: string | null; excludeId?: number | null },
): ViolationView[] {
  loadStudent(q.studentId);
  requireViewStudent(p, q.studentId);
  const on = q.occurredOn || demoToday();
  const ds = [...new Set(String(q.category ?? '').split(',').map((x) => x.trim()).filter(Boolean))].slice(0, VIOLATION_CATEGORIES.length);
  if (!ds.length) return [];
  return (db()
    .prepare(`${SELECT} WHERE v.student_id = ? AND (${ds.map(() => CO_NHOM).join(' OR ')}) AND v.occurred_on = ? AND v.id != ? ORDER BY v.id`)
    .all(q.studentId, ...ds.flatMap((c) => [c, c]), on, q.excludeId ?? 0) as any[]).map((r) => shapeViolation(r));
}

/** N479 (chủ SP 25/12): chỉ còn một loại vi phạm. Trang mở từ trước còn công tắc cũ → chặn, không lặng lẽ thành vi phạm thật. Dòng nhắc nhở cũ (`chi_nhac = 1`) giữ nguyên. */
export const BO_CHI_NHAC = 'Đã bỏ "Chỉ nhắc nhở". Tải lại trang rồi ghi lại.';

/** Một dòng vi phạm đã kiểm (dùng cho cả ghi một em và ghi nhiều em). */
type DongDaKiem = { categories: ViolationCategory[]; skills: string[]; occurredOn: string; ten: string; moTa: string; chiNhac?: boolean;
  /** N246 luật 4: người ghi là GVCN của em → vi phạm tự "Đã ghi nhận" (người ghi nhận = GVCN), không sinh việc cho chính mình. */ gvcnTuGhi?: boolean; deXuatNangBac?: boolean };

type GhiViPham = { student: any; classId: number; cycleId: number | null; dong: DongDaKiem; key: string | null };
/**
 * Phần ghi vi phạm + nhật ký — gọi TRONG `tx` của nơi gọi; mọi dòng một câu, trả id theo đúng thứ tự `ds`. KHÔNG báo GVCN / chốt hạn: nơi gọi làm MỘT lần
 * cho cả lần lưu (sau mọi dòng) vì hai việc đó tính lại trạng thái Ý thức của em (nhiều câu SQL).
 */
function ghiViPham(p: Principal, today: string, ds: readonly GhiViPham[]): number[] {
  const luc = nowIso();
  const cot = ds.map(({ student, classId, cycleId, dong, key }) => [student.id, cycleId, classId, ...cotViPham(dong.categories), ...cotViPham(dong.skills), dong.occurredOn, today, p.userId,
    dong.ten, dong.moTa, key, luc, dong.chiNhac ? 1 : 0,   // N230: không còn "Yêu cầu GVCN xử lý" — yeu_cau_xu_ly giữ mặc định 0, dòng cũ đã bật giữ nguyên
    /* N246 luật 4: GVCN tự ghi → "Đã ghi nhận" ngay (nhắc nhở không cần — ngoài luật). Chạm ngưỡng 3 / 2 tuần vẫn sinh việc bắt buộc (`trangThaiViPham`). */
    ...(dong.gvcnTuGhi && !dong.chiNhac ? [luc, p.userId] : [null, null]), dong.deXuatNangBac ? 1 : 0]);
  /* Một câu, đang giữ khoá ghi: rowid liền nhau theo thứ tự VALUES. */
  const cuoi = Number(db().prepare(
    `INSERT INTO violations (student_id, cycle_id, class_id, category, nhom_ds, skill, ky_nang_ds, occurred_on, reported_on, reported_by,
                             ten, description, idempotency_key, created_at, chi_nhac, ghi_nhan_luc, ghi_nhan_boi, de_xuat_nang_bac)
     VALUES ${cot.map((c) => `(${c.map(() => '?').join(',')})`).join(',')}`).run(...cot.flat()).lastInsertRowid);
  const ids = ds.map((_, i) => cuoi - ds.length + 1 + i);
  writeAuditLo(ds.map(({ student, dong }, i) => ({
    actorUserId: p.userId, action: 'violation.record', entityType: 'violation', entityId: ids[i],
    entityLabel: `${student.student_code} · ${nhanNhomViPham(dong.categories)}`,
    after: { category: dong.categories.join(','), skill: dong.skills.join(',') || null, occurredOn: dong.occurredOn, ten: dong.ten, description: dong.moTa, ...(dong.chiNhac ? { chiNhac: true } : {}), ...(dong.deXuatNangBac ? { deXuatNangBac: true } : {}) },
  })));
  return ids;
}

/** V07: khoá đã dùng → chỉ phát lại cho đúng người ghi và đúng học viên; khoá của bản ghi khác mà trả về là lộ vi phạm của em ngoài phạm vi. */
function daGhiTheoKhoa(p: Principal, studentId: number, seen: any): number | null {
  if (!seen) return null;
  if (seen.student_id !== studentId || seen.reported_by !== p.userId) throw badRequest(KEY_TAKEN_MESSAGE);
  return seen.id;
}

export function recordViolation(p: Principal, input: {
  studentId: number;
  category?: string;
  /** N82: nhiều nhóm (thay `category`). */
  categories?: string[];
  /** Mô tả (không bắt buộc). Nơi gọi cũ không gửi `ten` thì chữ này tự thành Vi phạm (ngắn) — xem `checkTenMoTa`. */
  description?: string;
  ten?: string | null;
  occurredOn?: string | null;
  /** `undefined` = tự điền theo phân công (V04); `null` hoặc rỗng = người ghi chủ động để trống. */
  skill?: string | null;
  /** N82: nhiều kỹ năng, [] = để trống (thay `skill`). */
  skills?: string[];
  idempotencyKey?: string | null;
  /** TINH-HINH: "Chỉ nhắc nhở" — N479: đường API đã chặn; giữ để dựng dòng cũ. */
  chiNhac?: boolean;
  /** N363: lộ trình hồ sơ đang mở. Trong chuỗi đang học = ghi như thường. */
  cycleId?: number | null;
  /** Đợt 40b: ô "Đề xuất nâng bậc" — người tự quyết được bậc (GVCN, Head, Admin) gửi thì bỏ qua. */
  deXuatNangBac?: boolean;
}): { violation: ViolationView; similar: ViolationView[]; vaoLan?: { id: number; nhan: string } } {
  const student = loadStudent(input.studentId);
  const cu = ghiLoTrinhCu(p, input.studentId, input.cycleId);
  if (!cu) requireRecordViolation(p, input.studentId);
  const classId = cu?.classId ?? lopGhiViPham(input.studentId);

  const key = input.idempotencyKey?.trim() || null;
  if (key) {
    /* V07: gửi lại cùng một request (bấm hai lần, thử lại sau lỗi mạng) không tạo dòng thứ hai và không ghi audit thêm. */
    const daGhi = daGhiTheoKhoa(p, input.studentId, db().prepare('SELECT id, student_id, reported_by FROM violations WHERE idempotency_key = ?').get(key));
    if (daGhi) return { violation: loadViolation(daGhi), similar: [] };
  }

  const categories = checkCategories(input);
  const category = categories[0];
  const { ten, moTa } = checkTenMoTa(input);
  const occurredOn = checkOccurredOn(input.occurredOn);
  const skills = checkSkills(input) ?? monMacDinh(p, classId);
  kiemMonLop(skills, classId);

  /* Tính bản trùng TRƯỚC khi ghi để không tự thấy chính mình. */
  const similar = similarViolations(p, { studentId: input.studentId, category: categories.join(','), occurredOn });
  const emTruoc = trangThaiYThuc([input.studentId]).get(input.studentId)!;
  const truocBatBuoc = dangBatBuoc(input.studentId, emTruoc);
  const deXuatNangBac = !!input.deXuatNangBac && !canManageDiscipline(p, input.studentId);

  let vao: VaoLan | undefined;
  const id = tx(() => {
    if (!cu) dongDotXuLyCu([emTruoc]);
    const [newId] = ghiViPham(p, demoToday(), [{ student, classId, cycleId: cu?.cycleId ?? currentCycle(input.studentId)?.id ?? null, key,
      dong: { categories, skills, occurredOn, ten, moTa, chiNhac: !!input.chiNhac, gvcnTuGhi: emTruoc.gvcnId === p.userId, deXuatNangBac } }]);
    if (cu) { xoaNho(); return newId; }
    vao = tuVaoLan(p, new Map([[input.studentId, [newId]]]), new Map([[input.studentId, emTruoc]])).get(input.studentId);   // N384
    xoaNho();   // báo GVCN đọc trạng thái SAU khi ghi (vừa đủ 3 vi phạm / 2 tuần?)
    const trang = trangThaiYThuc([input.studentId]), nhan = nguoiNhanTin([input.studentId]);
    const daBao = baoKhiGhiViPham(p, trang.get(input.studentId)!, student.full_name, nhan.get(input.studentId)?.giu ?? null, truocBatBuoc, { chiNhac: !!input.chiNhac, vaoLan: vao });
    chotHanXuLy([input.studentId], { trang, nhan });
    tinViPhamMoi([newId], { trang, nhan, daBao: new Set(daBao ? [input.studentId] : []) });
    return newId;
  });
  return { violation: loadViolation(id), similar, ...vaoLanRa(vao) };
}
/** N384: "đã vào {lần}" ở kết quả ghi — web báo và mở lần đó. */
const vaoLanRa = (v: VaoLan | undefined): { vaoLan?: { id: number; nhan: string } } => (v ? { vaoLan: { id: v.lanId, nhan: v.nhan } } : {});

export type DongViPhamVao = { category?: string; categories?: string[]; skill?: string | null; skills?: string[]; occurredOn?: string | null; ten?: string | null; moTa?: string };

/**
 * GHI NHIỀU (PR-LUI-a1, chủ sản phẩm 06/10): một học viên nhiều dòng, HOẶC nhiều học viên một dòng. ≤ `LO_GHI_VI_PHAM` em mỗi request (web chia lô);
 * lỗi một em không cuộn lại em khác (`loi`). Nội dung sai (khuôn, nhóm, Vi phạm, ngày, môn) → 400 TRƯỚC khi ghi gì.
 * Đợt 28d (N456): cả lần lưu MỘT giao dịch gộp (trước: mỗi em một giao dịch, báo GVCN + chốt hạn chạy ngoài) → mất kết nối giữa chừng thì không lưu gì và web nhận lỗi.
 * Gửi lại cùng `idempotencyKey`: mỗi dòng có khoá `{key}:{em}:{i}` nên không thêm dòng, trả lại đúng id.
 * Ít câu SQL (trần 10 s Netlify × ~35 ms/câu): học viên, khoá gửi, trạng thái Ý thức đọc MỘT lần theo lô; báo GVCN + chốt hạn một lần sau khi ghi cả lô.
 */
export const recordViolations = (...a: Parameters<typeof recordViolationsGoc>): ReturnType<typeof recordViolationsGoc> => ghiGop(() => recordViolationsGoc(...a));
function recordViolationsGoc(p: Principal, input: {
  studentIds: number[]; lines: DongViPhamVao[]; moTaRieng?: Record<string, string> | null; idempotencyKey: string;
  /** Như `recordViolation`. */
  chiNhac?: boolean;
  /** N363: lộ trình hồ sơ đang mở (chỉ khi ghi cho một HV). */
  cycleId?: number | null;
  /** Như `recordViolation`: một ô cho cả lượt, xét riêng từng HV. */
  deXuatNangBac?: boolean;
}): { ok: { studentId: number; ids: number[]; vaoLan?: { id: number; nhan: string } }[]; loi: { studentId: number; loi: string; ma: number }[] } {
  const ids = Array.isArray(input.studentIds) ? input.studentIds : [];
  if (!ids.length || ids.length > LO_GHI_VI_PHAM || new Set(ids).size !== ids.length || !ids.every((x) => Number.isInteger(x) && x > 0)) {
    throw loi(400, 'Chọn từ 1 đến {n} học viên mỗi lần gửi.', { n: LO_GHI_VI_PHAM });
  }
  const lines = Array.isArray(input.lines) ? input.lines : [];
  if (!lines.length || lines.length > VI_PHAM_TOI_DA_DONG) throw loi(400, 'Mỗi học viên ghi từ 1 đến {n} vi phạm.', { n: VI_PHAM_TOI_DA_DONG });
  if (!lines.every((l) => l && typeof l === 'object')) throw badRequest('Vi phạm: dòng không hợp lệ.');
  if (ids.length > 1 && lines.length > 1) throw badRequest('Chọn nhiều học viên thì ghi một vi phạm.');
  if (ids.length > 1 && input.cycleId != null) throw badRequest('Ghi vào lộ trình cũ: một học viên mỗi lần.');
  const ltCu = ids.length === 1 ? ghiLoTrinhCu(p, ids[0], input.cycleId) : null;
  const key = String(input.idempotencyKey ?? '').trim();
  if (key.length < 8 || key.length > 80) throw badRequest('Thiếu khoá gửi (idempotencyKey).');
  const today = demoToday();
  const dong = lines.map((l) => ({
    categories: checkCategories(l), occurredOn: checkOccurredOn(l.occurredOn, today),
    ...checkTenMoTa({ ten: l.ten ?? '', description: l.moTa }),
    /* Môn: kiểm TRƯỚC khi ghi gì; `undefined` = tự điền theo phân công của từng em. */
    skills: checkSkills(l),
  }));
  /* Mô tả riêng từng em chỉ có nghĩa khi MỘT dòng chung cho nhiều em — một em nhiều dòng thì bỏ qua (khỏi đè mọi dòng). */
  const rieng = lines.length === 1 ? input.moTaRieng ?? {} : {};
  const moTaRieng = new Map<number, string>();
  for (const sid of ids) {
    const r = rieng[String(sid)];
    if (r !== undefined && String(r).trim()) moTaRieng.set(sid, chuTuDo(r, 'Mô tả riêng', TRAN_CHU_DAI) ?? '');
  }

  /* Đọc theo lô một lần: học viên, khoá đã dùng, trạng thái Ý thức TRƯỚC khi ghi. */
  const hang = (n: number) => Array.from({ length: n }, () => '?').join(',');
  const docHv = () => new Map((db().prepare(`SELECT * FROM students WHERE id IN (${hang(ids.length)})`).all(...ids) as any[]).map((r) => [r.id as number, r]));
  const khoa = (sid: number, i: number) => `${key}:${sid}:${i}`;
  const tatCaKhoa = ids.flatMap((sid) => dong.map((_, i) => khoa(sid, i)));
  const docDaCo = () => new Map((db().prepare(`SELECT id, student_id, reported_by, idempotency_key FROM violations WHERE idempotency_key IN (${hang(tatCaKhoa.length)})`)
    .all(...tatCaKhoa) as any[]).map((r) => [r.idempotency_key as string, r]));
  /** Kiểm một em (báo lỗi của em đó) rồi soạn các dòng còn phải ghi; dòng đã có thì giữ id cũ. */
  const soan = (sid: number, student: any, daCo: ReturnType<typeof docDaCo>): { cu: (number | null)[]; classId: number; cycleId: number | null; deXuatNangBac: boolean } => {
    if (!student) throw notFound('Không tìm thấy học viên');
    if (!ltCu) requireRecordViolation(p, sid);
    const classId = ltCu?.classId ?? lopGhiViPham(sid);
    for (const dg of dong) kiemMonLop(dg.skills ?? [], classId);
    const cu = dong.map((_, i) => daGhiTheoKhoa(p, sid, daCo.get(khoa(sid, i))));
    return { cu, classId, deXuatNangBac: !!input.deXuatNangBac && !canManageDiscipline(p, sid), cycleId: cu.every((x) => x !== null) ? null : ltCu?.cycleId ?? currentCycle(sid)?.id ?? null };
  };
  const soanEm = new Map(ids.map((sid) => [sid, motLanTinh(() => soan(sid, docHv().get(sid), docDaCo()))]));
  docTruocGhi([docHv, docDaCo, ...docTrangThai(ids), () => trangThaiYThuc(ids), ...soanEm.values()]);
  const students = docHv(), truoc = trangThaiYThuc(ids);

  const xong = new Map<number, { studentId: number; ids: number[]; vaoLan?: { id: number; nhan: string } }>();
  const hong = new Map<number, { studentId: number; loi: string; ma: number }>();
  const baoHong = (sid: number, e: any) => hong.set(sid, { studentId: sid, loi: String(e?.message ?? 'Không lưu được.'), ma: Number(e?.status) || 500 });
  const can: { sid: number; cu: (number | null)[]; ghi: GhiViPham[] }[] = [];
  for (const sid of ids) {
    try {
      const { cu, classId, cycleId, deXuatNangBac } = soanEm.get(sid)!();
      if (cu.every((x) => x !== null)) { xong.set(sid, { studentId: sid, ids: cu as number[] }); continue; }
      can.push({ sid, cu, ghi: dong.flatMap((dg, i) => (cu[i] !== null ? [] : [{ student: students.get(sid), classId, cycleId, key: khoa(sid, i), dong: {
        categories: dg.categories, occurredOn: dg.occurredOn, ten: dg.ten, moTa: moTaRieng.get(sid) ?? dg.moTa,
        skills: dg.skills ?? monMacDinh(p, classId, today), chiNhac: !!input.chiNhac, gvcnTuGhi: truoc.get(sid)!.gvcnId === p.userId, deXuatNangBac } }])) });
    } catch (e) { baoHong(sid, e); }
  }
  if (can.length) tx(() => {
    const viec: { sid: number; ids: number[]; categories: ViolationCategory[] }[] = [];
    /** Điểm lưu riêng: hỏng thì chỉ các em này cuộn lại. `guiHetGhi`: lỗi câu nhật ký phải hiện ở đây. */
    const ghi = (ds: typeof can) => {
      const moi = tx(() => { const r = ghiViPham(p, today, ds.flatMap((x) => x.ghi)); guiHetGhi(); return r; });
      for (const { sid, cu, ghi: g } of ds) {
        const cua = moi.splice(0, g.length);
        viec.push({ sid, ids: cua, categories: g[g.length - 1].dong.categories });
        const con = [...cua];
        xong.set(sid, { studentId: sid, ids: cu.map((x) => x ?? con.shift()!) });
      }
    };
    const thu = (ds: typeof can, khiHong: (e: unknown) => void) => {
      try { ghi(ds); } catch (e) { if (!db().inTransaction) throw e; khiHong(e); }   // giao dịch đã mất: không em nào lưu
    };
    thu(can, (e) => { if (can.length === 1) baoHong(can[0].sid, e); else for (const x of can) thu([x], (e1) => baoHong(x.sid, e1)); });
    if (!viec.length) return;
    if (ltCu) { xoaNho(); return; }
    /* Sau cả lô: MỘT lần tính lại trạng thái các em vừa ghi → báo GVCN (dedup mỗi em mỗi ngày) + chốt hạn xử lý. */
    const sids = viec.map((v) => v.sid);
    dongDotXuLyCu(sids.map((sid) => truoc.get(sid)!));
    const vao = tuVaoLan(p, new Map(viec.map((v) => [v.sid, v.ids])), truoc);   // N384
    for (const [sid, v] of vao) Object.assign(xong.get(sid)!, vaoLanRa(v));
    xoaNho();
    docTruocGhi([...docTrangThai(sids), () => nguoiNhanTin(sids)]);
    const sau = trangThaiYThuc(sids), nhan = nguoiNhanTin(sids);
    const daBao = new Set(viec.filter((v) => baoKhiGhiViPham(p, sau.get(v.sid)!, students.get(v.sid).full_name, nhan.get(v.sid)?.giu ?? null, dangBatBuoc(v.sid, truoc.get(v.sid)!),
      { chiNhac: !!input.chiNhac, vaoLan: vao.get(v.sid) })).map((v) => v.sid));
    chotHanXuLy(sids, { trang: sau, nhan });
    tinViPhamMoi(viec.flatMap((v) => v.ids), { trang: sau, nhan, daBao, khoa: key });
  });
  const theoThuTu = <T>(m: Map<number, T>): T[] => ids.flatMap((sid) => { const x = m.get(sid); return x ? [x] : []; });
  return { ok: theoThuTu(xong), loi: theoThuTu(hong) };
}

// ---------------------------------------------------------------- sửa và xoá (V09–V10, V11′–V14′)

export function addHistory(violationId: number, field: string, oldValue: string | null, newValue: string | null,
  actor: number | null, reason: string | null = null) {
  db()
    .prepare(
      `INSERT INTO violation_history (violation_id, field, old_value, new_value, reason, actor_user_id, created_at)
       VALUES (?,?,?,?,?,?,?)`,
    )
    .run(violationId, field, oldValue, newValue, reason, actor, nowIso());
}

/**
 * Ghi vào NHẬT KÝ SỬA VI PHẠM một lần thay đổi liên quan tới biện pháp (thêm hoặc bỏ vi phạm khỏi biện pháp). Đặc tả §10
 * tình huống 8: bỏ một vi phạm khỏi biện pháp `preparing` để lại một dòng lịch sử. Giá trị là mã biện pháp; `field = 'measure'`.
 */
export function noteMeasureChange(violationId: number, oldMeasureId: number | null, newMeasureId: number | null, actor: number | null) {
  addHistory(violationId, 'measure', oldMeasureId === null ? null : String(oldMeasureId), newMeasureId === null ? null : String(newMeasureId), actor);
}

/**
 * V09 — sửa mô tả · nhóm · môn · ngày xảy ra. Mỗi trường ĐỔI ghi một dòng lịch sử (cũ → mới); không đổi gì thì không ghi.
 * V10 — người sửa: người ghi (vi phạm của chính mình), GVCN của lớp, Quản lý trong phạm vi.
 */
/** N205 A04 (rà ngoài sau #2857): sửa trên bản cũ — câu 409 + bản đang có (web giữ nháp, hiện bản mới; lưu lại theo `capNhatLuc` mới = người dùng đã xem). */
const VUA_SUA_VP = 'Vi phạm vừa được người khác sửa — xem bản mới rồi lưu lại.';
const banMoiVp = (r: any) => {
  const tm = tachTenMoTa(r.ten, r.description, r.category);
  return { capNhatLuc: (r.updated_at ?? r.created_at) as string, ten: tm.ten, moTa: tm.moTa, occurredOn: r.occurred_on as string, skills: kyNangViPham(r), categories: nhomViPham(r), chiNhac: !!r.chi_nhac };
};

export function editViolation(p: Principal, id: number, patch: {
  ten?: string | null; description?: string; category?: string; skill?: string | null; occurredOn?: string | null;
  /** N82: nhiều nhóm / kỹ năng (thay `category` / `skill`; `skills: []` = để trống). */
  categories?: string[]; skills?: string[];
  /** TINH-HINH: đổi Nhắc nhở → Vi phạm (ngày ghi giữ — luật tự tính lại); chiều ngược lại đã bỏ (N479). */
  chiNhac?: boolean;
  /** N205 A04: phiên bản lúc mở form (`updatedAt ?? createdAt`) — khác bản đang có → 409 kèm bản mới, không ghi gì; `undefined` (máy cũ) = không so trước. */
  capNhatLuc?: string;
  /** Đợt 40b: chỉ người ghi đổi được; người khác gửi thì bỏ qua. */
  deXuatNangBac?: boolean;
}): ViolationView {
  const row = loadRow(id);
  /* TL-1 (N61): người nhận việc "Vi phạm bị trả lại" sửa / xoá được đúng vi phạm đó dù không xem được cả hồ sơ em — quyền theo việc trước, xem sau. */
  if (!canEditViolation(p, row)) { requireViewStudent(p, row.student_id); throw forbidden(EDIT_VIOLATION_MESSAGE); }
  const ban = row.updated_at ?? row.created_at;
  if (patch.capNhatLuc !== undefined && patch.capNhatLuc !== ban) throw conflict(VUA_SUA_VP, banMoiVp(row));

  const nhomCu = nhomViPham(row), knCu = kyNangViPham(row);
  const categories = patch.categories === undefined && patch.category === undefined ? nhomCu as ViolationCategory[] : checkCategories(patch);
  /* Form sửa gửi lại cả `ten` + `description`. Nội dung không đổi so với cái đang HIỆN (đã tách khi đọc) thì giữ nguyên cột, để vi phạm cũ
     vẫn đổi được ngày / môn mà không bị bắt viết lại. */
  const cur = tachTenMoTa(row.ten, row.description, row.category);
  let ten: string | null = row.ten ?? null;
  let moTa: string = row.description;
  if ((patch.ten !== undefined && patch.ten !== null) || patch.description !== undefined) {
    const kq = checkTenMoTa({ ten: patch.ten ?? cur.ten, description: patch.description ?? cur.moTa });
    if (kq.ten !== cur.ten || kq.moTa !== cur.moTa) { ten = kq.ten; moTa = kq.moTa; }
  }
  const skills = checkSkills(patch) ?? knCu;
  kiemMonLop(skills, row.class_id, knCu);
  const occurredOn = patch.occurredOn === undefined ? row.occurred_on : checkOccurredOn(patch.occurredOn);
  const chiNhac = patch.chiNhac === undefined ? !!row.chi_nhac : !!patch.chiNhac;
  if (chiNhac && !row.chi_nhac) throw badRequest(BO_CHI_NHAC);
  const dxCu = !!row.de_xuat_nang_bac;
  const deXuat = patch.deXuatNangBac === undefined || patch.deXuatNangBac === dxCu || row.reported_by !== p.userId ? dxCu
    : patch.deXuatNangBac && !canManageDiscipline(p, row.student_id);

  const changes: Array<[string, string | null, string | null]> = [];
  if (ten !== (row.ten ?? null)) changes.push(['ten', row.ten ?? cur.ten, ten]);
  if (moTa !== row.description) changes.push(['description', row.description, moTa]);
  if (categories.join(',') !== nhomCu.join(',')) changes.push(['category', nhomCu.join(','), categories.join(',')]);
  if (skills.join(',') !== knCu.join(',')) changes.push(['skill', knCu.join(',') || null, skills.join(',') || null]);
  if (occurredOn !== row.occurred_on) changes.push(['occurred_on', row.occurred_on, occurredOn]);
  if (chiNhac !== !!row.chi_nhac) changes.push(['chi_nhac', row.chi_nhac ? '1' : '0', chiNhac ? '1' : '0']);
  if (deXuat !== dxCu) changes.push(['de_xuat_nang_bac', dxCu ? '1' : '0', deXuat ? '1' : '0']);
  if (!changes.length) return shapeViolation(row);
  const cu = laLanLoTrinhCu(row);   // N363: lộ trình cũ — không đụng hạn, việc của lộ trình đang học

  tx(() => {
    /* N205 A04: phiên bản tăng ngặt (hai lần sửa trong cùng mili giây vẫn khác nhau) và so NGAY trong câu ghi — lời ghi khác chen giữa lúc đọc và lúc ghi
       → 409, không ghi đè (lịch sử, nhật ký, tin chưa ghi gì). */
    const luc = nowIso();
    const banSau = luc > ban ? luc : new Date(Date.parse(ban) + 1).toISOString();
    const ghiLaiMoTa = ten !== (row.ten ?? null) ? giuMoTaMay(id) : undefined;
    if (!db()
      /* Thành nhắc nhở: gỡ hạn xử lý đã chốt (chưa phản hồi) — nhắc nhở ngoài cửa trạng thái nên `chotHanXuLy` không tự gỡ. */
      .prepare(`UPDATE violations SET ten = ?, description = ?, category = ?, nhom_ds = ?, skill = ?, ky_nang_ds = ?, occurred_on = ?, chi_nhac = ?, de_xuat_nang_bac = ?, updated_at = ?,
                  han_xu_ly = CASE WHEN ? = 1 AND phan_hoi_ngay IS NULL THEN NULL ELSE han_xu_ly END,
                  khoi_phuc_luc = CASE WHEN ? = 0 AND rut_luc IS NOT NULL THEN ? ELSE khoi_phuc_luc END,
                  rut_luc = CASE WHEN ? = 0 THEN NULL ELSE rut_luc END WHERE id = ? AND COALESCE(updated_at, created_at) = ?`)   // N125: vi phạm máy rút đổi lại thành vi phạm thường = ghi lại → tính; N499 ④: hạn đếm từ hôm nay
      .run(ten, moTa, ...cotViPham(categories), ...cotViPham(skills), occurredOn, chiNhac ? 1 : 0, deXuat ? 1 : 0, banSau, chiNhac ? 1 : 0, chiNhac ? 1 : 0, luc, chiNhac ? 1 : 0, id, ban).changes) {
      throw conflict(VUA_SUA_VP, banMoiVp(loadRow(id)));
    }
    ghiLaiMoTa?.();
    for (const [field, from, to] of changes) addHistory(id, field, from, to, p.userId);
    if (cu) xoaNho(); else chotHanXuLy([row.student_id]);
    if (!cu && row.chi_nhac && !chiNhac) tinViPhamMoi([id], { chiGvcn: true, boi: p.userId });   // thành vi phạm: GVCN phải quyết như vi phạm mới (N503)
    writeAudit({
      actorUserId: p.userId, action: 'violation.edit', entityType: 'violation', entityId: id,
      entityLabel: `${row.student_code} · ${nhanNhomViPham(categories)}`,
      before: Object.fromEntries(changes.map(([f, from]) => [f, from])),
      after: Object.fromEntries(changes.map(([f, , to]) => [f, to])),
    });
  });
  return loadViolation(id);
}

/** Khung giao việc của một loại việc (người theo dõi, bàn giao, hạn, mô tả, tên, kết quả, bình luận, bản ghi đảo) → bản chụp Thùng rác, TRƯỚC khi gỡ. */
function chupKhungViec(chup: BoChup, loai: 'tra_lai' | 'bao_ph', bang: string, ids: readonly number[]): void {
  const ds = JSON.stringify(ids);
  for (const [b, cot] of [['viec_theo_doi', 'ref_id'], ['viec_giao_lan', 'ref_id'], ['viec_han_lan', 'viec_id'], ['viec_mo_ta', 'ref_id'], ['viec_ten', 'ref_id'], ['viec_han_gio', 'ref_id'], ['viec_khan', 'ref_id'],
    ['viec_ket_qua', 'ref_id'], ['viec_binh_luan', 'ref_id']] as const) chup.chupXoa(b, `loai = '${loai}' AND ${cot} IN (${DS_JSON})`, ds);
  chup.chupXoa('ghi_dao', `loai = 'giao_viec' AND bang = '${bang}' AND doi_tuong_id IN (${DS_JSON})`, ds);
}

/**
 * V11′–V14′ — XOÁ THẲNG (rulebook v3, thay "đánh dấu không chính xác" của PR-J). Không lý do, không hộp thoại nhập chữ: giao diện chỉ hỏi một dòng
 * `Xoá vi phạm này? Nó sẽ bị gỡ khỏi {n} biện pháp.`
 *
 *   V11′  không còn trạng thái `Không còn hiệu lực`.
 *   V12′  xoá được ở mọi nơi — kể cả vi phạm đang nằm trong biện pháp ĐÃ THỰC HIỆN.
 *   V13′  xoá dòng `violations`, các dòng `measure_violations`, lịch sử sửa và tệp gắn với nó; mọi số liệu tự cập nhật (không có gì lưu sẵn để lệch);
 *         ghi MỘT dòng `audit_logs` (ai · lúc nào · nội dung đã xoá) — chỉ để truy vết, không hiện trên giao diện.
 *   V14′  biện pháp ĐÃ THỰC HIỆN mất hết vi phạm do xoá vẫn được giữ (việc đã làm thật), hiện `0 vi phạm`: số của biện pháp luôn là số ĐANG GẮN.
 *   V10   người xoá: người ghi (của mình) · GVCN của lớp · Quản lý trong phạm vi — cùng quyền với sửa.
 *
 * Trả về số biện pháp đã bị gỡ vi phạm (để giao diện nói "đã gỡ khỏi n biện pháp").
 */
export function deleteViolation(p: Principal, id: number, /** Hoàn tác Khôi phục: mục Đã xoá mà chính người này vừa khôi phục ra vi phạm → mục mới giữ người xoá, giờ xoá cũ (30 ngày không tính lại). */ tuRac?: number): { ok: true; removedFromMeasures: number; thungRacId: number } {
  const row = loadRow(id);
  /* TL-1 (N61): người nhận việc "Vi phạm bị trả lại" sửa / xoá được đúng vi phạm đó dù không xem được cả hồ sơ em — quyền theo việc trước, xem sau. */
  if (!canEditViolation(p, row)) { requireViewStudent(p, row.student_id); throw forbidden(EDIT_VIOLATION_MESSAGE); }

  /* V4-12 (PR-YT4): không còn "Đang chuẩn bị" nên không chặn gì. Xoá vi phạm trong lần xử lý đã xong: lần xử lý còn, số vi phạm giảm,
     bậc KHÔNG lùi (bậc đọc từ `kind` của lần xử lý). */
  /* Tệp trong kho chỉ xoá SAU KHI giao dịch chốt — giao dịch lui thì dòng còn mà tệp mất là không hoàn tác được. */
  /* Q-RL2a: chụp vào thùng rác cùng giao dịch — Hoàn tác / Khôi phục 30 ngày; tệp trong kho giữ tới khi dọn thùng rác. */
  const chup = new BoChup(db());
  const cu = laLanLoTrinhCu(row);   // N363
  return tx(() => {
    const measureIds = (db().prepare('SELECT measure_id FROM measure_violations WHERE violation_id = ? ORDER BY measure_id').all(id) as any[])
      .map((r) => r.measure_id as number);
    chup.ghiGoc('students', row.student_id);
    chup.chupXoa('attachments', `owner_type = 'violation' AND owner_id = ?`, id);
    const files = purgeAttachmentsOf('violation', id, p.userId, chup.tep);
    /* TL-1 (N61): yêu cầu trả lại đang mở → "GV đã xoá vi phạm" (Trao đổi với PH bỏ tạm dừng, TVV nhận tin); mọi yêu cầu của vi phạm vào Thùng rác cùng nó.
       P1-03 (AUDIT-2111 A1-01): chụp yêu cầu (còn "mở") + khung giao việc của nó TRƯỚC khi đóng — Hoàn tác / Khôi phục trả lại như cũ (`khoiPhucTraLaiKhiXoa`). */
    const traLaiIds = (db().prepare('SELECT id FROM vi_pham_tra_lai WHERE violation_id = ?').all(id) as any[]).map((r) => r.id as number);
    if (traLaiIds.length) {
      chupKhungViec(chup, 'tra_lai', 'vi_pham_tra_lai', traLaiIds);
      chup.chupXoa('vi_pham_tra_lai', 'violation_id = ?', id);
    }
    /* N301: nhắc nhở đang là nội dung việc Trao đổi với PH → hàng đó vào Thùng rác cùng nó, khôi phục trả lại như cũ. */
    const baoPhIds = (db().prepare('SELECT id FROM viec_bao_ph WHERE nhac_nho_id = ?').all(id) as { id: number }[]).map((r) => r.id);
    if (baoPhIds.length) {
      chupKhungViec(chup, 'bao_ph', 'viec_bao_ph', baoPhIds);
      chup.chupXoa('viec_bao_ph', 'nhac_nho_id = ?', id);   // kèm `viec_bao_ph_lan` (khoá ngoại)
    }
    const traLaiKhiXoa = dongKhiXoaViPham(id, p.userId);
    if (!cu) baoNguoiGhi(id, 'vp-xoa:', 'Vi phạm đã xoá', p.userId);
    if (baoPhIds.length) {
      db().prepare(`DELETE FROM viec_bao_ph_lan WHERE viec_id IN (${DS_JSON})`).run(JSON.stringify(baoPhIds));
      db().prepare('DELETE FROM viec_bao_ph WHERE nhac_nho_id = ?').run(id);
      donViec('bao_ph', baoPhIds);
    }
    db().prepare('DELETE FROM vi_pham_tra_lai WHERE violation_id = ?').run(id);
    donViec('tra_lai', traLaiIds);
    const ghiLaiMoTa = measureIds.length ? giuMoTaMay(id) : undefined;
    const boSung = roiViecBaoPh(id, measureIds, chup);   // N384: tin "Nội dung mới", việc báo bổ sung đang nói về mục này
    chup.chay('DELETE FROM measure_violations WHERE violation_id = ?', id);
    chup.chay('DELETE FROM violation_history WHERE violation_id = ?', id);
    chup.chay('DELETE FROM violations WHERE id = ?', id);
    ghiLaiMoTa?.();
    if (cu) xoaNho(); else chotHanXuLy([row.student_id]);
    const tenHv = (db().prepare('SELECT full_name FROM students WHERE id = ?').get(row.student_id) as any)?.full_name;
    const thungRacId = ghiThungRac(db(), { loai: 'vi_pham', doiTuongId: id, nhan: [nhanNhomViPham(nhomViPham(row)), tenHv, row.student_code].filter(Boolean).join(' · '),
      hocVienId: row.student_id, classId: row.class_id ?? null, nguoi: p.userId, chup,
      phu: { ...(traLaiKhiXoa.mo.length ? { traLai: traLaiKhiXoa } : {}), ...(boSung.length ? { boSung } : {}) } });
    if (tuRac) db().prepare(`UPDATE thung_rac SET xoa_boi = c.xoa_boi, xoa_luc = c.xoa_luc FROM thung_rac c WHERE thung_rac.id = ?1 AND c.id = ?2 AND c.loai = 'vi_pham' AND c.khoi_phuc_boi = ?3 AND c.khoi_phuc_luc >= ?5
        AND EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'vi_pham' AND a.action = 'vi_pham.restore' AND a.entity_id = ?4 AND json_extract(a.after_json, '$.thungRacId') = c.id)`).run(thungRacId, tuRac, p.userId, id, new Date(Date.now() - HOAN_TAC_PHUT * 60_000).toISOString());
    writeAudit({
      actorUserId: p.userId, action: 'violation.delete', entityType: 'violation', entityId: id,
      entityLabel: `${row.student_code} · ${nhanNhomViPham(nhomViPham(row))}`,
      before: {
        studentId: row.student_id, studentCode: row.student_code, classId: row.class_id ?? null, category: nhomViPham(row).join(','), skill: kyNangViPham(row).join(',') || null,
        occurredOn: row.occurred_on, reportedOn: row.reported_on, reportedBy: row.reported_by, ten: row.ten ?? null, description: row.description,
        measureIds, attachments: files,
      },
      after: { thungRacId },
    });
    return { ok: true as const, removedFromMeasures: measureIds.length, thungRacId };
  });
}

// ---------------------------------------------------------------- đọc

export type ViolationFilter = {
  studentId?: number | null;
  /** Nhật ký vi phạm GHI Ở LỚP NÀY (cột `class_id` lúc ghi). Khác với bảng Ý thức của lớp, nơi vấn đề chưa xử lý đi theo học viên sang lớp mới. */
  classId?: number | null;
  /** YT-6 "Theo thời gian" — HV ĐANG HỌC ở lớp này, MỌI trạng thái (không phải "ghi ở lớp lúc đó" như `classId`). */
  activeInClassId?: number | null;
  trangThai?: TrangThaiVp | null;
  category?: string | null;
  from?: string | null;
  to?: string | null;
};

/**
 * Danh sách vi phạm theo học viên hoặc theo lớp. Mặc định trả CẢ vi phạm đã hết hiệu lực (V14: chúng vẫn nằm trong lịch sử,
 * gạch ngang kèm lý do); người gọi lọc bằng `state`.
 */
export function listViolations(p: Principal, f: ViolationFilter): { rows: ViolationView[] } {
  const classId = f.classId ?? f.activeInClassId ?? null;
  if (!f.studentId && !classId) throw badRequest('Cần chọn học viên hoặc lớp để xem danh sách vi phạm.');
  if (f.studentId) {
    loadStudent(f.studentId);
    requireViewStudent(p, f.studentId);
  } else {
    const cls = db().prepare('SELECT id FROM classes WHERE id = ?').get(classId) as any;
    if (!cls) throw notFound('Không tìm thấy lớp');
    requireViewClass(p, classId!);
  }
  const where: string[] = [];
  const args: unknown[] = [];
  if (f.studentId) { where.push('v.student_id = ?'); args.push(f.studentId); }
  if (f.classId) { where.push('v.class_id = ?'); args.push(f.classId); }
  if (f.activeInClassId) { where.push(`v.student_id IN (SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active')`); args.push(f.activeInClassId); }
  if (f.category) { where.push(CO_NHOM); args.push(f.category, f.category); }
  if (f.from) { where.push('v.occurred_on >= ?'); args.push(f.from); }
  if (f.to) { where.push('v.occurred_on <= ?'); args.push(f.to); }
  const rows = shapeMany(db()
    .prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY v.occurred_on DESC, v.id DESC`)
    .all(...args) as any[]);
  return { rows: f.trangThai ? rows.filter((r) => r.trangThai === f.trangThai) : rows };
}

export type ViolationDetail = ViolationView & {
  attachmentCount: number;
  canEdit: boolean; /** Đợt 40b: khôi phục được vi phạm máy rút. */ coTheKhoiPhuc?: true;
  /** Các biện pháp liên quan (nguồn mục 32) — "Đã xử lý" KHÔNG có nghĩa là xoá hay ẩn khỏi lịch sử. */
  measures: Array<{
    id: number; kind: string; kindLabel: string; status: string; statusLabel: string;
    performedOn: string | null; createdAt: string;
  }>;
  history: Array<{
    id: number; field: string; oldValue: string | null; newValue: string | null; reason: string | null;
    actorUserId: number | null; actorName: string | null; createdAt: string;
  }>;
  /** TL-2 (N61): nút "Trả lại" cho người xem phía TVV · yêu cầu đang mở (dải "Chờ GV sửa"). */
  traLai: ReturnType<typeof traLaiCuaViPham>;
};

export function violationDetail(p: Principal, id: number): ViolationDetail {
  const row = loadRow(id);
  requireViewStudent(p, row.student_id);
  const v = shapeViolation(row);
  const measures = (db()
    .prepare(
      `SELECT m.id, m.kind, ${TEN_LAN_SQL('m')} AS custom_name, m.status, m.performed_on, m.created_at
         FROM measure_violations mv JOIN discipline_measures m ON m.id = mv.measure_id
        WHERE mv.violation_id = ? AND m.status != 'nhap' ORDER BY COALESCE(m.performed_on, m.created_at), m.id`,   // PR-S3F #12: nháp đề xuất chưa phải lần xử lý
    )
    .all(id) as any[]).map((m) => ({
      id: m.id, kind: m.kind, kindLabel: nhanLoaiXuLy(m.kind, m.custom_name),
      status: m.status, statusLabel: (XU_LY_STATUS_LABEL as Record<string, string>)[m.status] ?? m.status,
      performedOn: m.performed_on ?? null, createdAt: m.created_at,
    }));
  const history = (db()
    .prepare(
      `SELECT h.*, u.full_name AS actor_name FROM violation_history h LEFT JOIN users u ON u.id = h.actor_user_id
        WHERE h.violation_id = ? ORDER BY h.id`,
    )
    .all(id) as any[]).map((h) => ({
      id: h.id, field: h.field, oldValue: h.old_value ?? null, newValue: h.new_value ?? null, reason: h.reason ?? null,
      actorUserId: h.actor_user_id ?? null, actorName: h.actor_name ?? null, createdAt: h.created_at,
    }));
  const attachmentCount = (db()
    .prepare("SELECT COUNT(*) n FROM attachments WHERE owner_type = 'violation' AND owner_id = ?")
    .get(id) as any).n as number;
  return { ...v, attachmentCount, canEdit: canEditViolation(p, row), ...(khoiPhucRutDuoc(p, row) ? { coTheKhoiPhuc: true as const } : {}), measures, history,
    traLai: traLaiCuaViPham(p, id, { consultant_user_id: row.em_tvv ?? null, student_id: row.student_id }) };
}
