import { db, theoLo, tx } from '../db.ts';
import {
  CHI_SUA_THONG_TIN, CO_DIEM_SQL, chuTargetKck, docEmail, PERMISSIONS, LO_LUU_SUA_CA_LOP, TOI_DA_LUU_SUA_CA_LOP, chiaLoSuaCaLop, cauMtSeDoi, coONhapLienHe, NHAN_LIEN_HE, kyThiCuaChuongTrinh, type VanDeNhap, soTenViet, tenMonNgan } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { chanGiaoDichNeuSapHetGio } from '../platform/hanGio.ts';
import { voiNguon, writeAudit } from '../platform/audit.ts';
import { can, napTruocPhamVi, require_, vaiTaiChiNhanh, vaiVoiEm, type Ctx, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, kiemKieuO, loi, loi as loiHttp, notFound, nowIso } from '../util.ts';
import { chanDoiLienHe, chuanHoaSuaHoSo, docDauVao, docGrammar, dsTvv, kiemTvvCungChiNhanh, updateStudent } from '../students/students.ts';
import {
  docDiemXuatPhat, docDuKienThi, docTargetCua, docTuanBatDau, duocDoiTarget, loiDoiTarget, reviseTarget, setBaseline, updateCycle,
} from '../fasttrack/cycles.ts';
import { donKhoaGuiCu, laLopThuong } from './intake.ts';
import { lichMtCua } from './schedule.ts';
import { isRatioCycle } from '../normal/regular.ts';
import { cauEmailTrung, emailDangDung } from '../students/emailHocVien.ts';
import { apMonDangKy, boMonThuong, duocDoiMon, type TomTatMon } from '../fasttrack/monDangKy.ts';
import { trongLoTheoDoi } from '../worklist/giaoViec.ts';

/**
 * PR-SL (Q-0310-3): SỬA THÔNG TIN CẢ LỚP — Họ tên, Ngày sinh, Email, Tuần bắt đầu, Dự kiến thi, Target, Điểm đầu vào (OV-10b: + liên hệ). Mỗi dòng chỉ gửi
 * trường ĐÃ ĐỔI. Luật kiểm là của đường sửa một em (`chuanHoaSuaHoSo`, `docTuanBatDau`, `docDuKienThi`, `docTarget`, `docDiemXuatPhat`),
 * không viết lại. Lưu: kiểm HẾT (thuộc lớp, quyền theo trường, dữ liệu) trước khi ghi, rồi MỘT giao dịch gọi lần lượt các hàm ghi sẵn có
 * (giao dịch lồng = savepoint, `db.ts`) — lỗi ở bất kỳ dòng nào cuộn lại cả lô. F09 / N144: lớp thường cũng có
 * điểm đầu vào (Overall ở đây; L · R · Grammar · S ở Sửa thông tin).
 */
export type DongSua = {
  studentId: number; fullName?: string; dob?: string | null; email?: string | null; consultantUserId?: number | null; startWeek?: string;
  examDate?: string | null; target?: number | string | null; baseline?: number | null;
  phone?: string | null; parentName?: string | null; parentRelation?: string | null; parentPhone?: string | null;
  /** P8 (N13): môn đăng ký (mảng con L R W1 W2 S; null = đủ) — chỉ lộ trình FT. */
  monDangKy?: string[] | null;
  /** #2699 (chủ SP 08/12): đầu vào lớp thường từng ô — L · R · S band, Grammar chữ (cùng luật Sửa thông tin một em). */
  dvL?: number | string | null; dvR?: number | string | null; dvS?: number | string | null; dvGrammar?: string | null;
};
type DauVao = { rows: DongSua[]; lyDoTarget?: string };

export const TOI_DA_DONG_SUA_CA_LOP = 60;
/** Panel này không có nút "Đề xuất sửa" (khác `CHI_QL_SUA` của đường một em) — chỉ nói ai được đổi. */
export const CHI_QL_DOI_TARGET = 'Chỉ Head, TVV hoặc CX đổi được Target.';
/**
 * OV-13i (chủ SP 15/10): ai mở được panel — GVCN / QL (`student.edit`) hoặc TVV / CX (`student.edit_more`) đúng phạm vi. Một luật cho cờ nút
 * ở hồ sơ lớp (`coTheSuaCaLop`) và máy chủ. TVV / CX chỉ sửa trường của `CHI_SUA_THONG_TIN` + Target (`duocDoiTarget`); Tuần bắt đầu: [XM-C1] TVV chi nhánh em
 * (`duocDoiMon`, như Sửa thông tin một em), CX → 403.
 */
export const duocSuaCaLop = (p: Principal, ctx: Ctx) => can(p, PERMISSIONS.STUDENT_EDIT, ctx) || can(p, PERMISSIONS.STUDENT_EDIT_MORE, ctx);
const HO_SO = ['fullName', 'dob', 'email', 'consultantUserId', 'phone', 'parentName', 'parentRelation', 'parentPhone'] as const;
const LO_TRINH = ['startWeek', 'examDate', 'target', 'baseline', 'monDangKy', 'dvL', 'dvR', 'dvS', 'dvGrammar'] as const;
/** Ô đầu vào lớp thường → cột `learning_cycles`. */
const DV_THUONG = { dvL: ['listening', 'baseline_listening'], dvR: ['reading', 'baseline_reading'], dvS: ['speaking', 'baseline_speaking'] } as const;
const NHAN: Record<string, string> = { monDangKy: 'Môn học', fullName: 'Họ tên', dob: 'Ngày sinh', email: 'Email', consultantUserId: 'TVV', startWeek: 'Tuần bắt đầu', examDate: 'Dự kiến thi', target: 'Target', baseline: 'Điểm đầu vào', dvL: 'Đầu vào L', dvR: 'Đầu vào R', dvS: 'Đầu vào S', dvGrammar: 'Đầu vào Grammar', ...NHAN_LIEN_HE };

/**
 * Em ĐANG HỌC lớp `classId` (`ids` = chỉ những em này; `null` = cả lớp) + lộ trình hiện tại (đang chạy, seq lớn nhất — như
 * `currentCycle`), đọc theo lô. Chung cho panel (đọc) và kiểm lô — panel hiện đúng lộ trình mà lưu sẽ sửa.
 */
function emVaLoTrinh(classId: number, ids: number[] | null) {
  const conn = db();
  const em = new Map<number, any>();
  const loTrinh = new Map<number, any>();
  const dsEm = ids === null
    ? (conn.prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id
        WHERE e.class_id = ? AND e.status = 'active'`).all(classId) as any[]).map((r) => r.id as number)
    : [...new Set(ids)];
  theoLo(dsEm, (lo, ph) => {
    for (const s of conn.prepare(`SELECT s.id, s.full_name, s.dob, s.email, s.consultant_user_id, s.consultant_name, s.phone, s.parent_name, s.parent_relation, s.parent_phone
        FROM students s JOIN enrollments e ON e.student_id = s.id
        WHERE e.class_id = ? AND e.status = 'active' AND s.id IN (${ph})`).all(classId, ...lo) as any[]) em.set(s.id, s);
    for (const c of conn.prepare(`SELECT * FROM learning_cycles WHERE student_id IN (${ph}) ORDER BY (status = 'active') ASC, seq ASC`)
      .all(...lo) as any[]) loTrinh.set(c.student_id, c);
  });
  return { em, loTrinh };
}

/**
 * Dữ liệu panel "Sửa thông tin học viên": mọi em đang học, A→Z, giá trị HIỆN TẠI của bảy ô (Q-0310-3). `coTheSuaTarget` chỉ để panel
 * khoá cột Target (máy chủ vẫn kiểm `duocDoiTarget` từng em khi lưu).
 */
export function duLieuSuaCaLop(p: Principal, classId: number) {
  const conn = db();
  const cls = conn.prepare('SELECT id, code, programme_code, branch_id, moc_lap FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!duocSuaCaLop(p, { classId: cls.id })) require_(p, PERMISSIONS.STUDENT_EDIT, { classId: cls.id }, `Lớp ${cls.code} nằm ngoài phạm vi bạn được cấp quyền.`);
  const { em, loTrinh } = emVaLoTrinh(cls.id, null);
  const tuan = new Map<number, string>();
  theoLo([...new Set([...loTrinh.values()].map((c) => c.start_period_id).filter((v): v is number => v != null))], (lo, ph) => {
    for (const w of conn.prepare(`SELECT id, week_start FROM report_periods WHERE id IN (${ph})`).all(...lo) as any[]) tuan.set(w.id, w.week_start);
  });
  /* QUYEN-CN: ô Liên hệ theo CHI NHÁNH EM — cùng luật lúc lưu (`chanDoiLienHe` → `vaiVoiEm`). Em đang học lớp này nên chi nhánh em ⊇ chi nhánh lớp:
     tài khoản không có vai ở chi nhánh nào khác thì mọi em như lớp, không đọc thêm; có thì nạp chi nhánh cả lớp một câu (`napTruocPhamVi`). */
  const cnLop = cls.branch_id ?? null;
  const lhLop = coONhapLienHe(vaiTaiChiNhanh(p, [cnLop]));
  const theoEm = p.grants.some((g) => g.roleKey !== 'granted' && g.branchId !== null && g.branchId !== cnLop);
  if (theoEm) napTruocPhamVi([...em.keys()]);
  const rows = [...em.values()].map((s) => {
    const c = loTrinh.get(s.id) ?? null;
    return {
      nhapLienHe: theoEm ? coONhapLienHe(vaiVoiEm(p, s.id)) : lhLop,
      studentId: s.id as number, fullName: s.full_name as string, dob: (s.dob ?? null) as string | null, email: (s.email ?? null) as string | null,
      consultantUserId: (s.consultant_user_id ?? null) as number | null, consultantName: (s.consultant_name ?? null) as string | null,
      coLoTrinh: !!c,
      startWeek: (c?.start_period_id != null ? tuan.get(c.start_period_id) ?? null : null) as string | null,
      examDate: (c ? c.exam_date ?? c.exam_month ?? null : null) as string | null,
      target: (c ? (c.khong_cam_ket ? chuTargetKck(c.target_score ?? null, true) : c.target_score ?? null) : null) as number | string | null,   // OV-9: "6.5 KCK"
      baseline: (c?.baseline_score ?? null) as number | null,
      dvL: (c?.baseline_listening ?? null) as number | null, dvR: (c?.baseline_reading ?? null) as number | null,
      dvS: (c?.baseline_speaking ?? null) as number | null, dvGrammar: (c?.baseline_grammar ?? null) as string | null,
      /* P8 (N13, N22 ④): ô Môn học chỉ ở lộ trình FT. */
      laFt: !!c?.route, monDangKy: (c?.mon_dang_ky ? JSON.parse(c.mon_dang_ky) : null) as string[] | null,
      phone: (s.phone ?? null) as string | null, parentName: (s.parent_name ?? null) as string | null,
      parentRelation: (s.parent_relation ?? null) as string | null, parentPhone: (s.parent_phone ?? null) as string | null,
    };
  }).sort((a, b) => soTenViet(a.fullName, b.fullName));
  return {
    lop: { id: cls.id as number, code: cls.code as string }, lopThuong: laLopThuong(cls.programme_code ?? null),
    /** P13: lớp KET / PET — cột Target theo thang Cambridge (gợi ý tiêu đề cột). */
    kyThi: cls.moc_lap != null ? kyThiCuaChuongTrinh(cls.programme_code) : null,
    coTheSuaTarget: duocDoiTarget(p, { classId: cls.id }), rows,
    /** P8 (N22 ④): cột Môn học chỉ ở lớp FT. */
    coMonHoc: true,
    /* N155: lớp thường chọn môn của chương trình (khoá + tên ngắn như Progress / Final Test); null = lớp FT (L · R · W1 · W2 · S). */
    monLop: laLopThuong(cls.programme_code ?? null) ? boMonThuong(cls.programme_code).map((k) => ({ k, nhan: tenMonNgan(cls.programme_code, k) })) : null,
    /** P8: người xem đổi được Môn học (cột + thanh "Áp cho n em") — QL, Quản trị, GVCN, TVV. */
    coTheDoiMon: duocDoiMon(p, { classId: cls.id }),
    /** OV-13i → [XM-C1] (chủ SP 13/11): cột Tuần bắt đầu — QL, Quản trị, GVCN, TVV chi nhánh lớp (`duocDoiMon`, cùng luật `updateCycle`); CX khoá. */
    coTheDoiTuan: duocDoiMon(p, { classId: cls.id }),
    /** OV-10b: cột Liên hệ — QL / Quản trị; GVCN không thấy ô nhập (chủ SP 13/10). */
    nhapLienHe: rows.some((r) => r.nhapLienHe),   // QUYEN-CN: cột hiện khi có em sửa được; ô từng em theo `rows[].nhapLienHe`
    /** PR-OV2b: ô chọn TVV — TVV cùng chi nhánh lớp lên trước. */
    tvv: dsTvv(null, cls.branch_id ?? null),
  };
}

/** Kiểm cả lô, KHÔNG ghi gì. Ném 400 (dạng lô, em ngoài lớp) / 403 (quyền theo trường); lỗi dữ liệu từng ô → `issues`. */
function kiemLo(p: Principal, classId: number, input: DauVao) {
  if (!Array.isArray(input?.rows) || input.rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) {
    throw badRequest('Dữ liệu sửa không hợp lệ — cần danh sách dòng.');
  }
  if (input.rows.length > TOI_DA_DONG_SUA_CA_LOP) throw loiHttp(400, 'Tối đa {TOI_DA_DONG_SUA_CA_LOP} học viên một lần sửa.', { TOI_DA_DONG_SUA_CA_LOP });
  const conn = db();
  const cls = conn.prepare('SELECT id, code, programme_code, lich_mt, route, branch_id FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!duocSuaCaLop(p, { classId: cls.id })) require_(p, PERMISSIONS.STUDENT_EDIT, { classId: cls.id }, `Lớp ${cls.code} nằm ngoài phạm vi bạn được cấp quyền.`);

  const ids = input.rows.map((r) => Number(r.studentId));
  const sai = input.rows.find((_, i) => !Number.isInteger(ids[i]));
  if (sai) throw loiHttp(400, 'Mã học viên "{studentId}" không hợp lệ.', { studentId: String(sai.studentId) });
  const lap = ids.find((id, i) => ids.indexOf(id) !== i);
  if (lap !== undefined) throw loiHttp(400, 'Học viên #{lap} có hai dòng trong lô.', { lap });
  const { em, loTrinh } = emVaLoTrinh(cls.id, ids.filter(Number.isInteger));

  const dong = input.rows.map((r, i) => {
    const s = em.get(ids[i]);
    if (!s) throw loiHttp(400, 'Học viên #{studentId} không thuộc lớp này.', { studentId: r.studentId });
    kiemKieuO(r as Record<string, unknown>, ['fullName', 'dob', 'email', 'startWeek', 'examDate', 'phone', 'parentName', 'parentRelation', 'parentPhone', 'dvGrammar'], ['target', 'baseline', 'consultantUserId', 'dvL', 'dvR', 'dvS'],
      (k) => `${s.full_name} · ${NHAN[k] ?? k}`);
    const c = loTrinh.get(s.id) ?? null;
    const issues: VanDeNhap[] = [];
    const thu = <T>(field: string, fn: () => T): T | undefined => {
      try { return fn(); } catch (e) {
        if (!(e instanceof HttpError) || e.status !== 400) throw e;
        issues.push({ row: i + 1, field, message: e.message, muc: 'loi' });
        return undefined;
      }
    };
    /* QUYỀN THEO TRƯỜNG, trước mọi lần ghi: hồ sơ + lộ trình (trừ Target) cần `student.edit` — OV-13i: hoặc TVV / CX trong `CHI_SUA_THONG_TIN`;
       đổi Target THẬT cần `duocDoiTarget`. */
    const coSua = [...HO_SO, ...LO_TRINH].some((k) => k !== 'target' && k !== 'monDangKy' && r[k] !== undefined);
    if (coSua && !can(p, PERMISSIONS.STUDENT_EDIT, { studentId: s.id })) {
      if (!can(p, PERMISSIONS.STUDENT_EDIT_MORE, { studentId: s.id })) throw loiHttp(403, 'Bạn không có quyền sửa học viên {full_name}.', { full_name: s.full_name });
      if (r.startWeek !== undefined && !duocDoiMon(p, { studentId: s.id })) throw forbidden(CHI_SUA_THONG_TIN);   // [XM-C1]: TVV chi nhánh em được
    }
    /* QUYEN-LIEN-HE: cột Liên hệ — GV đổi giá trị → 403 ngay ở xem trước (cả lô), như ô web ẩn với GV. */
    chanDoiLienHe(p, r as Record<string, unknown>, s);
    /* P8 (chủ SP 26/10 đêm): Môn học — QL, Quản trị, GVCN, TVV đúng phạm vi (`duocDoiMon`); CX, GV bộ môn không. */
    if (r.monDangKy !== undefined && !duocDoiMon(p, { studentId: s.id })) throw loi(403, 'Bạn không có quyền đổi môn học của {ten}.', { ten: s.full_name });
    let doiTarget = false;
    if (r.target !== undefined) {
      const t = thu('target', () => docTargetCua(c, r.target));   // P13: KET / PET theo thang Cambridge
      doiTarget = !t || !c || t.target !== (c.target_score ?? null) || t.kck !== !!c.khong_cam_ket;
      if (doiTarget && !duocDoiTarget(p, { studentId: s.id })) throw new HttpError(403, CHI_QL_DOI_TARGET);
      /* OV-13o: luật lúc lưu (CX đổi KCK, chương trình liên tục) báo ngay ở xem trước, đúng dòng — cùng hàm với `reviseTarget`. */
      const chan = doiTarget && t && c ? loiDoiTarget(p, c, t) : null;
      if (chan) issues.push({ row: i + 1, field: 'target', message: chan.message, muc: 'loi' });
    }

    const hoSo = Object.fromEntries(HO_SO.filter((k) => r[k] !== undefined).map((k) => [k, r[k]]));
    for (const k of Object.keys(hoSo)) thu(k, () => chuanHoaSuaHoSo({ [k]: hoSo[k] }));
    /* OV-8b: TVV cùng chi nhánh (lớp đang học = chi nhánh của em) — báo ở xem trước, cùng câu với hồ sơ. */
    if (hoSo.consultantUserId != null && Number(hoSo.consultantUserId) !== s.consultant_user_id) thu('consultantUserId', () => kiemTvvCungChiNhanh(Number(hoSo.consultantUserId), cls.branch_id));
    /* Q3 (chủ SP 14/10): ngày sinh, email không bắt buộc — thiếu thì vào "Thiếu thông tin" (`missingForStudent`), TVV bổ sung sau. */
    if (LO_TRINH.some((k) => r[k] !== undefined) && !c) issues.push({ row: i + 1, field: 'studentId', message: 'Học viên chưa có lộ trình.', muc: 'loi' });
    let tuanMoi: string | undefined;
    if (c && r.startWeek !== undefined) tuanMoi = thu('startWeek', () => docTuanBatDau(c, r.startWeek));
    if (c && r.examDate !== undefined) thu('examDate', () => docDuKienThi(c, r.examDate));
    /* P8 (N13; N155 chủ SP 08/12: cả lớp thường — môn của chương trình); rỗng / lạ → lỗi tại ô. Tóm tắt "Khi lưu" cùng hàm lúc lưu (`apMonDangKy` xem trước). */
    let monTom: TomTatMon | undefined;
    if (c && r.monDangKy !== undefined) {
      /* N155: lớp thường cũng chọn môn — ô theo loại lớp, nên lộ trình khác loại lớp báo lỗi tại ô (không đoán bộ môn). */
      if (!!c.route === laLopThuong(cls.programme_code ?? null)) {
        issues.push({ row: i + 1, field: 'monDangKy', message: c.route ? 'Lộ trình Fast Track — đổi môn ở hồ sơ học viên.' : 'Môn học chỉ áp cho lộ trình Fast Track.', muc: 'loi' });
      } else monTom = thu('monDangKy', () => apMonDangKy(p, c.id, r.monDangKy, { xemTruoc: true }));
    }
    /* F09 / N144 (chủ SP 06/12): lớp thường cũng có điểm đầu vào — bỏ chặn "Lớp thường không có điểm đầu vào". */
    if (r.baseline !== undefined && r.baseline !== null) thu('baseline', () => docDiemXuatPhat(r.baseline));
    /* #2699 (chủ SP 08/12): ô đầu vào từng kỹ năng — chỉ lớp thường (FT: Overall ở đây, đủ kỹ năng ở Sửa thông tin). Cùng hàm kiểm với đường một em. */
    let dauVao: Record<string, unknown> | null | undefined;
    const coDv = (Object.keys(DV_THUONG) as (keyof typeof DV_THUONG)[]).some((k) => r[k] !== undefined);
    if (c && (coDv || r.dvGrammar !== undefined) && !isRatioCycle(c)) issues.push({ row: i + 1, field: 'dvL', message: 'Ô đầu vào từng kỹ năng chỉ cho lớp thường.', muc: 'loi' });
    else if (c && coDv) {
      dauVao = Object.fromEntries(Object.entries(DV_THUONG).map(([k, [ten, cot]]) => [ten, r[k as keyof typeof DV_THUONG] !== undefined ? r[k as keyof typeof DV_THUONG] : c[cot]]));
      for (const k of Object.keys(DV_THUONG) as (keyof typeof DV_THUONG)[]) if (r[k] !== undefined) thu(k, () => docDauVao({ [DV_THUONG[k][0]]: r[k] }, true));
      if (Object.values(dauVao).every((v) => v == null || v === '')) dauVao = null;   // xoá hết L R S = bỏ đầu vào band (như Sửa thông tin một em)
    }
    if (c && r.dvGrammar !== undefined && isRatioCycle(c)) { const g = docGrammar(r.dvGrammar); if (g.loi !== undefined) issues.push({ row: i + 1, field: 'dvGrammar', message: g.loi, muc: 'loi' }); }
    const cuTuan = c?.start_period_id ?? null;
    return { r, s, c, issues, hoSo, doiTarget, tuanMoi, cuTuan, monTom, dauVao };
  });

  /*
   * OV-13f (Q8): email không trùng — cùng luật `updateStudent` (chỉ dòng ĐỔI email). Báo ở xem trước đúng dòng: trùng em khác (một câu cả lô)
   * hoặc trùng dòng trước trong lô. Email của em khác CÙNG LÔ cũng đang đổi thì không tính (VN-1: hai em đổi email cho nhau). Cả lô ghi trong MỘT
   * giao dịch: `updateStudent` kiểm lại với cùng danh sách em rời email cũ; trùng thật thì 400 — cả lô cuộn lại.
   */
  const doiEmail = dong.flatMap((x, i) => {
    const e = x.hoSo.email !== undefined ? docEmail(x.hoSo.email).email : null;
    return e && e !== String(x.s.email ?? '').trim().toLowerCase() ? [{ x, i, e }] : [];
  });
  const roiEmail = doiEmail.map((d) => d.x.s.id as number);
  const dungEmail = emailDangDung(doiEmail.map((d) => d.e), roiEmail);
  const trongLo = new Map<string, string>();
  for (const { x, i, e } of doiEmail) {
    const em = dungEmail.get(e);
    const truoc = trongLo.get(e);
    if (em && em.id !== x.s.id) x.issues.push({ row: i + 1, field: 'email', message: cauEmailTrung(em), muc: 'loi' });
    else if (truoc) x.issues.push({ row: i + 1, field: 'email', message: `Email trùng dòng ${truoc}`, muc: 'loi' });
    else trongLo.set(e, x.s.full_name);
  }
  /* OV-14a (F05): web lưu theo lô — nhóm em đổi email cho nhau phải chung một lô; nhóm quá một lô thì báo ngay ở xem trước. */
  const emailCu = new Map(dong.map((x) => [x.s.id as number, x.s.email as string | null]));
  const { qua } = chiaLoSuaCaLop(dong.map((x) => ({ studentId: x.s.id as number, email: x.hoSo.email })), (sid) => emailCu.get(sid) ?? null);
  for (const [i, x] of dong.entries()) {
    if (qua.includes(x.s.id)) x.issues.push({ row: i + 1, field: 'email', message: `${qua.length} HV đổi email cho nhau — mỗi lần lưu tối đa ${LO_LUU_SUA_CA_LOP} HV; lưu bớt rồi sửa tiếp.`, muc: 'loi' });
  }

  /* Cảnh báo MT sẽ dời (M6) — cùng câu với panel Thông tin HV (`cauMtSeDoi`). Lượt của mọi lộ trình đổi tuần đọc MỘT câu theo lô. */
  const doiTuan = dong.filter((x) => x.c?.route && x.tuanMoi);
  const luotOf = new Map<number, any[]>();
  theoLo(doiTuan.map((x) => x.c.id as number), (lo, ph) => {
    for (const a of conn.prepare(`SELECT a.cycle_id, a.attempt_no AS attemptNo, a.status, a.plan_source AS planSource, ${CO_DIEM_SQL('a')} AS coDiem
        FROM assessment_attempts a WHERE a.cycle_id IN (${ph})`).all(...lo) as any[]) {
      if (!luotOf.has(a.cycle_id)) luotOf.set(a.cycle_id, []);
      luotOf.get(a.cycle_id)!.push({ ...a, scored: !!a.coDiem });
    }
  });
  const tuanCu = new Map<number, string | null>();
  theoLo([...new Set(doiTuan.map((x) => x.cuTuan).filter((v): v is number => v != null))], (lo, ph) => {
    for (const w of conn.prepare(`SELECT id, week_start FROM report_periods WHERE id IN (${ph})`).all(...lo) as any[]) tuanCu.set(w.id, w.week_start);
  });
  const canhBaoMt: Array<{ studentId: number; cau: string }> = [];
  for (const x of doiTuan) {
    if (x.tuanMoi === (x.cuTuan != null ? tuanCu.get(x.cuTuan) : null)) continue;
    const cau = cauMtSeDoi(lichMtCua(cls, x.c.route), luotOf.get(x.c.id) ?? [], x.tuanMoi!, demoToday());
    if (cau) canhBaoMt.push({ studentId: x.s.id, cau });
  }
  return { cls, dong, canhBaoMt, roiEmail };
}

export function xemTruocSuaCaLop(p: Principal, classId: number, input: DauVao) {
  const { dong, canhBaoMt } = kiemLo(p, classId, input);
  return {
    rows: dong.map((x) => ({ studentId: x.s.id as number, issues: x.issues })), canhBaoMt,
    /** P8: tóm tắt đổi môn từng em (chỉ em đổi thật) — chân panel cộng lại. */
    monHoc: dong.filter((x) => x.monTom?.doi).map((x) => ({ studentId: x.s.id as number, ...x.monTom! })),
  };
}

export function luuSuaCaLop(p: Principal, classId: number, input: DauVao & { idempotencyKey?: string }): { daSua: number } {
  const conn = db();
  /* Lưu theo lô (web gửi từng `LO_LUU_SUA_CA_LOP` em): một request không ghi cả lớp — 10 s của Netlify. */
  if (Array.isArray(input?.rows) && input.rows.length > TOI_DA_LUU_SUA_CA_LOP) {
    throw loiHttp(400, 'Lưu tối đa {TOI_DA_LUU_SUA_CA_LOP} học viên một lần.', { TOI_DA_LUU_SUA_CA_LOP });
  }
  const { cls, dong, roiEmail } = kiemLo(p, classId, input);
  /* Chống gửi trùng như `commitIntake`: khoá gắn NGƯỜI GỬI + LỚP, kiểm sau quyền; đọc lại trong giao dịch. */
  const k = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim().slice(0, 100) : '';
  const key = k ? `suacalop:${p.userId}:${cls.id}:${k}` : null;
  const daGhi = () => (key ? (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(key) as any) : null);
  const seen = daGhi();
  if (seen) return JSON.parse(seen.value);

  const loi = dong.find((x) => x.issues.length);
  if (loi) throw badRequest(`${loi.s.full_name} · ${NHAN[loi.issues[0].field] ?? loi.issues[0].field}: ${loi.issues[0].message}`,
    { rows: dong.filter((x) => x.issues.length).map((x) => ({ studentId: x.s.id, issues: x.issues })) });
  const lyDo = typeof input.lyDoTarget === 'string' ? input.lyDoTarget.trim() : '';
  if (dong.some((x) => x.doiTarget) && !lyDo) throw badRequest('Ghi lý do đổi Target.');   // T7 (PR-MTa): không tối thiểu ký tự

  /* OV-13j: mỗi dòng nhật ký của lô ghi kèm nguồn — Lịch sử sửa của em gộp thành MỘT khối "Sửa cả lớp {mã lớp}". */
  return voiNguon(`Sửa cả lớp ${cls.code}`, () => tx(() => {
    const vuaGhi = daGhi();
    if (vuaGhi) return JSON.parse(vuaGhi.value);
    let daSua = 0;
    const tu = (conn.prepare('SELECT COALESCE(MAX(id), 0) m FROM audit_logs').get() as any).m as number;   // OV-15i1: dòng nhật ký của lô nằm sau id này
    /* TD-HEAD-CX (rà PTA (3)): đổi TVV cả lớp → đồng bộ người theo dõi Head / CX MỘT lần cuối lô (không 2 câu mỗi em). */
    trongLoTheoDoi(() => { for (const { r, s, c, hoSo, doiTarget, monTom, dauVao } of dong) {
      /* Netlify cắt hàm sau 10 s, bị cắt giữa giao dịch là giữ khoá ghi Turso: sắp hết giờ thì dừng — cả lô cuộn lại, 503 "chưa lưu gì". */
      chanGiaoDichNeuSapHetGio();
      try {
        if (Object.keys(hoSo).length) updateStudent(p, s.id, hoSo, roiEmail);
        const ct = { ...(r.startWeek !== undefined ? { startWeek: r.startWeek } : {}), ...(r.examDate !== undefined ? { examDate: r.examDate } : {}) };
        if (Object.keys(ct).length) updateCycle(p, c.id, ct);
        if (r.baseline !== undefined) setBaseline(p, c.id, r.baseline === null ? { source: null } : { source: 'manual', score: r.baseline });
        if (doiTarget) reviseTarget(p, c.id, { newTarget: r.target ?? null, reason: lyDo });
        if (monTom?.doi) apMonDangKy(p, c.id, r.monDangKy);
        const dvGui = { ...(dauVao !== undefined ? { dauVao } : {}), ...(r.dvGrammar !== undefined ? { dauVaoGrammar: r.dvGrammar } : {}) };
        if (Object.keys(dvGui).length) updateStudent(p, s.id, dvGui);
        /* Chỉ đếm em có ghi thật (Target gửi lại đúng giá trị cũ không tính). */
        if (Object.keys(hoSo).length || Object.keys(ct).length || r.baseline !== undefined || doiTarget || monTom?.doi || Object.keys(dvGui).length) daSua += 1;
      } catch (e) {
        /* Cả lô cuộn lại (giao dịch ngoài); câu lỗi nói rõ em nào. */
        if (e instanceof HttpError) throw new HttpError(e.status, `${s.full_name}: ${e.message}`, { studentId: s.id });
        throw e;
      }
    } });
    const out = { daSua };
    /* OV-15i1 (C22 "lô = một lần lưu"): MỘT mục ở Lịch sử lớp, mở ra từng em (đọc các dòng giữa `tu` và mục này). */
    if (daSua) writeAudit({ actorUserId: p.userId, action: 'class.sua_ca_lop', entityType: 'class', entityId: cls.id, entityLabel: cls.code, after: { daSua, tu } });
    if (key) {
      donKhoaGuiCu(conn, nowIso());
      conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(key, JSON.stringify(out), nowIso());
    }
    return out;
  }));
}
