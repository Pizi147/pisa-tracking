import { db, theoLo, tx } from '../db.ts';
import {
  CHI_SUA_THONG_TIN, chuTargetKck, fmtBand, docEmail, PERMISSIONS, LO_LUU_SUA_CA_LOP, TOI_DA_LUU_SUA_CA_LOP, chiaLoSuaCaLop, ROI_LOP_SUA_CA_LOP, coONhapLienHe, locLienHe, NHAN_LIEN_HE, kyThiCuaChuongTrinh, type VanDeNhap, soTenViet, tenMonNgan, luuMon, luuMonCt } from '../../../shared/domain/index.ts';
import { CAU_DAN_QUA_LON, TOI_DA_COT_DAN, TOI_DA_DONG_DAN, cotDanSua, danQuaLon, docBang, khoaODan, khopBang, loiBanDo, tachBang, type BoiCanhDan } from '../../../shared/domain/danBang.ts';
import { demoToday } from '../demoConfig.ts';
import { chanGiaoDichNeuSapHetGio } from '../platform/hanGio.ts';
import { NGUOI_NK, TEN_NK, voiNguon, writeAudit } from '../platform/audit.ts';
import { can, laAdminCua, napTruocPhamVi, require_, vaiTaiChiNhanh, vaiVoiEm, type Ctx, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, kiemKieuO, loi, loi as loiHttp, notFound, nowIso } from '../util.ts';
import { chanDoiLienHe, chuanHoaSuaHoSo, docDauVao, docGrammar, dsTvv, goDauTvv, kiemTvvCungChiNhanh, updateStudent, type DauTvv } from '../students/students.ts';
import {
  docDuKienThi, docTargetCua, docTuanBatDau, kiemTuanSauLoTrinhTruoc, duocDoiTarget, loiDoiTarget, reviseTarget, updateCycle,
} from '../fasttrack/cycles.ts';
import { donKhoaGuiCu, laLopThuong } from './intake.ts';
import { doiMtTheoTuan, mtSeDoi } from './schedule.ts';
import { dongDaoLoTrinhNhieu, ghiSoTheoDao } from '../fasttrack/doiLoTrinh.ts';
import { xaMoc } from '../cases/sosAuto.ts';
import { chayCoChup, daoDuoc, daoLai, luuGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { isRatioCycle } from '../normal/regular.ts';
import { cauEmailTrung, emailDangDung } from '../students/emailHocVien.ts';
import { apMonDangKy, boMonThuong, duocDoiMon, type TomTatMon } from '../fasttrack/monDangKy.ts';
import { xetDongTinGom } from '../platform/tinNghi.ts';
import { trongLoTheoDoi } from '../worklist/giaoViec.ts';
import { goTinVeBaoPh, veLeadBaoPh, viecBaoPhTheoLuat } from '../yThuc/baoPhTvv.ts';
import { dauVaoCua, type DauVaoFt } from '../loTrinh/dauVao.ts';

/**
 * PR-SL (Q-0310-3): SỬA THÔNG TIN CẢ LỚP — Họ tên, Ngày sinh, Email, Tuần bắt đầu, Dự kiến thi, Target, Điểm đầu vào (OV-10b: + liên hệ). Mỗi dòng chỉ gửi
 * trường ĐÃ ĐỔI. Luật kiểm là của đường sửa một em (`chuanHoaSuaHoSo`, `docTuanBatDau`, `docDuKienThi`, `docTarget`, `docDauVao`),
 * không viết lại. Lưu: kiểm HẾT (thuộc lớp, quyền theo trường, dữ liệu) trước khi ghi, rồi MỘT giao dịch gọi lần lượt các hàm ghi sẵn có
 * (giao dịch lồng = savepoint, `db.ts`) — lỗi ở bất kỳ dòng nào cuộn lại cả lô. N195: FT và lớp thường cùng bộ ô
 * điểm đầu vào với Sửa thông tin một em (Overall · L · R · W1 · W2 · W · S · Grammar).
 */
export type DongSua = {
  studentId: number; fullName?: string; dob?: string | null; email?: string | null; consultantUserId?: number | null; startWeek?: string;
  examDate?: string | null; target?: number | string | null; baseline?: number | string | null;
  phone?: string | null; parentName?: string | null; parentRelation?: string | null; parentPhone?: string | null;
  /** P8 (N13): môn đăng ký (mảng con L R W1 W2 S; null = đủ) — chỉ lộ trình FT. */
  monDangKy?: string[] | null;
  /** N195 (thay #2699): đầu vào từng ô, mọi lớp — band L · R · W1 · W2 · W gộp · S (`baseline` = Overall), Grammar chữ (cùng luật Sửa thông tin một em). */
  dvL?: number | string | null; dvR?: number | string | null; dvW1?: number | string | null; dvW2?: number | string | null; dvW?: number | string | null;
  dvS?: number | string | null; dvGrammar?: string | null;
  /** PR-11 (B4-05): giá trị web đang thấy của các ô gửi đi — ô đã khác lúc lưu → 409 (Hoàn tác: bỏ ô đó). */
  cu?: Record<string, unknown>;
};
/** PR-11: `hoanTac` = lần lưu là Hoàn tác — ô lệch `cu` thì bỏ (giữ sửa của người khác), không 409. */
type DauVao = { rows: DongSua[]; lyDoTarget?: string; hoanTac?: boolean;
  /** N351: đổi Tuần bắt đầu — chỉ `true` mới dời MT (một lựa chọn cho cả lô). */ doiMt?: unknown;
  /** N351: Hoàn tác — bản ghi đảo MT của đúng lô đó. */ daoMt?: unknown };

export const TOI_DA_DONG_SUA_CA_LOP = 60;
/** Panel này không có nút "Đề xuất sửa" (khác `CHI_QL_SUA` của đường một em) — chỉ nói ai được đổi. */
export const CHI_QL_DOI_TARGET = 'Chỉ Head, Admin, TVV hoặc CX đổi được Target.';
/**
 * OV-13i (chủ SP 15/10): ai mở được panel — GVCN / QL (`student.edit`) hoặc TVV / CX (`student.edit_more`) hoặc Admin (N496 ⑪) đúng phạm vi. Một luật cho cờ nút
 * ở hồ sơ lớp (`coTheSuaCaLop`) và máy chủ. TVV / CX / Admin chỉ sửa trường của `CHI_SUA_THONG_TIN` + Target (`duocDoiTarget`); Tuần bắt đầu: Admin (N499 ①); [XM-C1] TVV chi nhánh em
 * (`duocDoiMon`, như Sửa thông tin một em), CX → 403.
 */
export const duocSuaCaLop = (p: Principal, ctx: Ctx) => can(p, PERMISSIONS.STUDENT_EDIT, ctx) || can(p, PERMISSIONS.STUDENT_EDIT_MORE, ctx) || laAdminCua(p, ctx);
const HO_SO = ['fullName', 'dob', 'email', 'consultantUserId', 'phone', 'parentName', 'parentRelation', 'parentPhone'] as const;
const LO_TRINH = ['startWeek', 'examDate', 'target', 'baseline', 'monDangKy', 'dvL', 'dvR', 'dvW1', 'dvW2', 'dvW', 'dvS', 'dvGrammar'] as const;
const NHAN: Record<string, string> = { monDangKy: 'Môn học', fullName: 'Họ tên', dob: 'Ngày sinh', email: 'Email', consultantUserId: 'TVV', startWeek: 'Tuần bắt đầu LT', examDate: 'Dự kiến thi', target: 'Target', baseline: 'Đầu vào Overall', dvL: 'Đầu vào L', dvR: 'Đầu vào R', dvW1: 'Đầu vào W1', dvW2: 'Đầu vào W2', dvW: 'Đầu vào W', dvS: 'Đầu vào S', dvGrammar: 'Đầu vào Grammar', ...NHAN_LIEN_HE };

/**
 * Em ĐANG HỌC lớp `classId` (`ids` = chỉ những em này; `null` = cả lớp) + lộ trình hiện tại (đang chạy, seq lớn nhất — như
 * `currentCycle`), đọc theo lô. Chung cho panel (đọc) và kiểm lô — panel hiện đúng lộ trình mà lưu sẽ sửa.
 */
function emVaLoTrinh(classId: number, ids: number[] | null) {
  const conn = db();
  const em = new Map<number, any>();
  const loTrinh = new Map<number, any>();
  const moiLoTrinh = new Map<number, any[]>();   // N221: mọi lộ trình của em (theo seq)
  const dsEm = ids === null
    ? (conn.prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id
        WHERE e.class_id = ? AND e.status = 'active'`).all(classId) as any[]).map((r) => r.id as number)
    : [...new Set(ids)];
  theoLo(dsEm, (lo, ph) => {
    for (const s of conn.prepare(`SELECT s.id, s.full_name, s.dob, s.email, s.consultant_user_id, s.consultant_name, s.phone, s.parent_name, s.parent_relation, s.parent_phone
        FROM students s JOIN enrollments e ON e.student_id = s.id
        WHERE e.class_id = ? AND e.status = 'active' AND s.id IN (${ph})`).all(classId, ...lo) as any[]) em.set(s.id, s);
    /* N221 ⓑ: giữ mọi lộ trình của em (lộ trình trước) + tuần bắt đầu đang lưu — kiểm Tuần bắt đầu không đọc thêm câu nào. */
    for (const c of conn.prepare(`SELECT *, (SELECT p.week_start FROM report_periods p WHERE p.id = learning_cycles.start_period_id) AS tuan_bd
        FROM learning_cycles WHERE student_id IN (${ph}) ORDER BY (status = 'active') ASC, seq ASC`).all(...lo) as any[]) {
      loTrinh.set(c.student_id, c);
      (moiLoTrinh.get(c.student_id) ?? moiLoTrinh.set(c.student_id, []).get(c.student_id)!).push(c);
    }
  });
  /* N195: ô đầu vào hiện ĐÚNG giá trị hồ sơ đang hiện (`dauVaoCua` — MT liên kết trước, không thì cột `baseline_*`). Điểm MT liên kết: một câu, chỉ khi có em như vậy. */
  const idMt = [...new Set([...loTrinh.values()].map((c) => c.baseline_attempt_id).filter((v): v is number => v != null))];
  const diemMt = new Map<number, Record<string, number | null>>();
  if (idMt.length) {
    for (const r of conn.prepare('SELECT attempt_id, skill, band FROM assessment_scores WHERE attempt_id IN (SELECT value FROM json_each(?))').all(JSON.stringify(idMt)) as any[]) {
      diemMt.set(r.attempt_id, { ...(diemMt.get(r.attempt_id) ?? {}), [r.skill]: r.band ?? null });
    }
  }
  const dauVao = (c: any) => (c ? dauVaoCua(c, c.baseline_attempt_id ? diemMt.get(c.baseline_attempt_id) : undefined) : null);
  /* N221 ⓑ: lộ trình liền trước (seq nhỏ hơn gần nhất) của lộ trình `c`. */
  const truocCua = (c: any) => (moiLoTrinh.get(c.student_id) ?? []).filter((x) => x.seq < c.seq && x.id < c.id).sort((a, b) => b.seq - a.seq)[0] ?? null;
  return { em, loTrinh, dauVao, truocCua };
}

/** N195: bảy ô đầu vào của Sửa cả lớp (Overall · L · R · W1 · W2 · W gộp · S) ↔ khoá của `docDauVao`. W gộp chỉ khi không có W1 / W2 (có thì W tính từ hai bài). */
const DV = { baseline: 'overall', dvL: 'listening', dvR: 'reading', dvW1: 'writing1', dvW2: 'writing2', dvW: 'writing', dvS: 'speaking' } as const;
type ODv = keyof typeof DV;
const giaTriDv = (d: DauVaoFt | null): Record<ODv, number | null> => ({
  baseline: d?.overall ?? null, dvL: d?.listening ?? null, dvR: d?.reading ?? null, dvW1: d?.writing1 ?? null, dvW2: d?.writing2 ?? null,
  dvW: d && d.writing1 == null && d.writing2 == null ? d.writing : null, dvS: d?.speaking ?? null,
});

/** Giá trị HIỆN TẠI các ô sửa được của một em — panel (`duLieuSuaCaLop`) và so-và-đổi lúc lưu (PR-11) cùng một hàm. Tuần bắt đầu = `tuan_bd` (`emVaLoTrinh`). */
const giaTriO = (s: any, c: any, dv: DauVaoFt | null) => ({
  fullName: s.full_name as string, dob: (s.dob ?? null) as string | null, email: (s.email ?? null) as string | null,
  consultantUserId: (s.consultant_user_id ?? null) as number | null,
  startWeek: (c?.tuan_bd ?? null) as string | null,
  examDate: (c ? c.exam_date ?? c.exam_month ?? null : null) as string | null,
  target: (c ? (c.khong_cam_ket ? chuTargetKck(c.target_score ?? null, true) : c.target_score ?? null) : null) as number | string | null,   // OV-9: "6.5 KCK"
  ...giaTriDv(dv), dvGrammar: (c?.baseline_grammar ?? null) as string | null,
  monDangKy: (c?.mon_dang_ky ? JSON.parse(c.mon_dang_ky) : null) as string[] | null,
  phone: (s.phone ?? null) as string | null, parentName: (s.parent_name ?? null) as string | null,
  parentRelation: (s.parent_relation ?? null) as string | null, parentPhone: (s.parent_phone ?? null) as string | null,
});
/** PR-11: chuẩn hoá ô để so (cùng cách web gửi: trống = null, số "6,50" = "6.5", Môn học = JSON mảng). */
const SO_O = new Set(['target', 'baseline', 'dvL', 'dvR', 'dvW1', 'dvW2', 'dvW', 'dvS', 'consultantUserId']);
const chuO = (k: string, v: unknown) => {
  if (v == null) return '';
  if (Array.isArray(v)) return JSON.stringify(v);
  const t = String(v).trim();
  const n = Number(t.replace(',', '.'));
  return SO_O.has(k) && t && Number.isFinite(n) ? String(n) : t;
};

/**
 * Dữ liệu panel "Sửa thông tin học viên": mọi em đang học, A→Z, giá trị HIỆN TẠI của bảy ô (Q-0310-3). `coTheSuaTarget` chỉ để panel
 * khoá cột Target (máy chủ vẫn kiểm `duocDoiTarget` từng em khi lưu).
 */
export function duLieuSuaCaLop(p: Principal, classId: number) {
  const conn = db();
  const cls = conn.prepare('SELECT id, code, programme_code, branch_id, moc_lap FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!duocSuaCaLop(p, { classId: cls.id })) require_(p, PERMISSIONS.STUDENT_EDIT, { classId: cls.id }, `Lớp ${cls.code} nằm ngoài phạm vi bạn được cấp quyền.`);
  const { em, loTrinh, dauVao } = emVaLoTrinh(cls.id, null);
  /* QUYEN-CN: ô Liên hệ theo CHI NHÁNH EM — cùng luật lúc lưu (`chanDoiLienHe` → `vaiVoiEm`). Em đang học lớp này nên chi nhánh em ⊇ chi nhánh lớp:
     tài khoản không có vai ở chi nhánh nào khác thì mọi em như lớp, không đọc thêm; có thì nạp chi nhánh cả lớp một câu (`napTruocPhamVi`). */
  const cnLop = cls.branch_id ?? null;
  const vaiLop = vaiTaiChiNhanh(p, [cnLop]);
  const lhLop = coONhapLienHe(vaiLop);
  const theoEm = p.grants.some((g) => g.roleKey !== 'granted' && g.branchId !== null && g.branchId !== cnLop);
  if (theoEm) napTruocPhamVi([...em.keys()]);
  const rows = [...em.values()].map((s) => {
    const c = loTrinh.get(s.id) ?? null;
    const vaiEm = theoEm ? vaiVoiEm(p, s.id) : vaiLop;
    return {
      nhapLienHe: coONhapLienHe(vaiEm),
      /* PR-27 A1: vai không xem PH nhận ô PH = null (`locLienHe`) — web chỉ gửi ô ĐÃ ĐỔI (`daDoi`), nên null này không đè dữ liệu. */
      studentId: s.id as number, ...locLienHe(giaTriO(s, c, dauVao(c)), vaiEm), consultantName: (s.consultant_name ?? null) as string | null,
      coLoTrinh: !!c,
      /* P8 (N13, N22 ④): ô Môn học chỉ ở lộ trình FT. */
      laFt: !!c?.route,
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
    /** P8: người xem đổi được Môn học (cột + thanh "Áp cho n em") — QL, Quản trị, GVCN, TVV, Admin. */
    coTheDoiMon: duocDoiMon(p, { classId: cls.id }),
    /** OV-13i → [XM-C1] (chủ SP 13/11): cột Tuần bắt đầu — QL, Quản trị, GVCN, TVV, Admin chi nhánh lớp (`duocDoiMon`, cùng luật `updateCycle`); CX khoá. */
    coTheDoiTuan: duocDoiMon(p, { classId: cls.id }),
    /** OV-10b: cột Liên hệ — QL / Quản trị; GVCN không thấy ô nhập (chủ SP 13/10). */
    nhapLienHe: rows.some((r) => r.nhapLienHe),   // QUYEN-CN: cột hiện khi có em sửa được; ô từng em theo `rows[].nhapLienHe`
    /** PR-OV2b: ô chọn TVV — TVV cùng chi nhánh lớp lên trước. */
    tvv: dsTvv(null, cls.branch_id ?? null),
  };
}

/**
 * Đợt 77d (N587): đọc vùng dán từ Excel theo cột người dùng đã chọn, ghép từng dòng với HV đang học của lớp. Không ghi gì: ô vào lưới rồi đi đường Lưu có sẵn (cả W: lưới biết W1, W2 vừa xoá hay chưa).
 * Không tin web: bản đồ cột kiểm theo quyền của người này, ghép dòng tính lại trên dữ liệu đang lưu; khác với cái người dùng đã xem (`khop`) thì 409.
 */
export function docDanCaLop(p: Principal, classId: number, input: { text?: unknown; tieuDe?: unknown; cot?: unknown; tu?: unknown; gan?: unknown; khop?: unknown }) {
  const d = duLieuSuaCaLop(p, classId);
  const raw = tachBang(typeof input.text === 'string' ? input.text : '');
  if (!raw.length) throw badRequest('Chưa có nội dung để đọc.');
  if (danQuaLon(raw)) throw loiHttp(400, CAU_DAN_QUA_LON, { dong: TOI_DA_DONG_DAN, cot: TOI_DA_COT_DAN });
  const bc: BoiCanhDan = { homNay: demoToday(), luoi: 'sua', cot: cotDanSua(d), tvv: d.tvv, mon: d.monLop, kyThi: d.kyThi };
  const xau = loiBanDo(input.cot, raw[0].length, bc);
  if (xau) throw badRequest(xau);
  const cot = input.cot as (string | null)[], tieuDe = input.tieuDe === true, tu = Number.isInteger(input.tu) && (input.tu as number) >= 0 ? input.tu as number : 0;
  const co = new Set(d.rows.map((r) => r.studentId));
  const gan = Object.fromEntries(Object.entries(input.gan && typeof input.gan === 'object' ? input.gan : {}).filter(([, v]) => co.has(v as number))) as Record<number, number>;
  const khop = khopBang(raw, tieuDe, cot, bc, d.rows.map((r) => ({ id: r.studentId, ten: r.fullName, dob: r.dob })), tu, gan).map((k) => k.id);
  if (JSON.stringify(khop) !== JSON.stringify(input.khop)) throw loiHttp(409, 'Danh sách HV của lớp vừa đổi, đóng rồi mở lại để dán.');
  const theo = new Map(d.rows.map((r) => [r.studentId, r]));
  const rows = docBang(raw, tieuDe, cot, bc).flatMap((o, k) => {
    const r = typeof khop[k] === 'number' ? theo.get(khop[k] as number) : undefined;
    const ghi = r ? Object.fromEntries(o.flatMap((x, j) => (x && cot[j] !== 'fullName' && !khoaODan(d, r, cot[j]!) ? [[cot[j]!, x.v]] : []))) as Record<string, string> : {};
    return r && Object.keys(ghi).length ? [{ studentId: r.studentId, o: ghi }] : [];
  });
  return { rows };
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
  if (lap !== undefined) throw loiHttp(400, 'Học viên #{lap} có hai dòng trong nhóm.', { lap });
  const { em, loTrinh, dauVao: dauVaoEm, truocCua } = emVaLoTrinh(cls.id, ids.filter(Number.isInteger));
  /* PR-09 (B4-06): em vừa rời lớp (người khác Tạm dừng / chuyển lớp lúc đang sửa) → dòng đó báo lỗi bằng TÊN, các em khác vẫn lưu được (không 400 cả lô, không id thô).
     Chỉ em TỪNG học lớp này (có ghi danh của lớp) — em chưa từng thuộc lớp vẫn 400 như cũ, không lộ tên. Tên đọc MỘT câu, chỉ khi có em như vậy. */
  const vang = ids.filter((id) => !em.has(id));
  const tenVang = new Map(vang.length ? (conn.prepare(`SELECT s.id, s.full_name FROM students s WHERE s.id IN (SELECT value FROM json_each(?))
    AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.class_id = ?)`).all(JSON.stringify(vang), cls.id) as any[]).map((x) => [x.id as number, x.full_name as string]) : []);

  const hoanTac = input.hoanTac === true;
  const dong = input.rows.map((r0, i) => {
    const s = em.get(ids[i]);
    if (!s && !tenVang.has(ids[i])) throw loiHttp(400, 'Học viên #{studentId} không thuộc lớp này.', { studentId: r0.studentId });
    if (!s) {
      return { r: r0, s: { id: ids[i], full_name: tenVang.get(ids[i])! } as any, c: null as any, hoSo: {} as Record<string, unknown>, doiTarget: false, tuanMoi: undefined as string | undefined,
        cuTuan: null, monTom: undefined as TomTatMon | undefined, dauVao: undefined as Record<string, unknown> | null | undefined, roi: true, giu: 0,
        issues: [{ row: i + 1, field: 'fullName', message: ROI_LOP_SUA_CA_LOP, muc: 'loi' }] as VanDeNhap[] };
    }
    const c = loTrinh.get(s.id) ?? null;
    /* PR-11 (B4-05): so-và-đổi theo Ô — `cu` = giá trị web đang thấy của đúng các ô gửi đi; ô đã khác (người khác vừa sửa) → lỗi tại ô (lưu: 409), không đè.
       Hoàn tác (`hoanTac`): ô đã khác giá trị lần lưu đó → bỏ ô (giữ sửa của người khác), các ô khác vẫn về cũ. So với bản đọc sẵn của lô — không thêm câu đọc. */
    const { cu: cu0, ...r1 } = r0 as DongSua & { cu?: unknown };
    const cu = cu0 && typeof cu0 === 'object' && !Array.isArray(cu0) ? cu0 as Record<string, unknown> : {};
    const hienTai: Record<string, unknown> = giaTriO(s, c, dauVaoEm(c));
    /* Môn học: so theo bộ môn đã chuẩn (đủ môn = null, thứ tự theo bộ) — web giữ mảng vừa gửi, máy chủ lưu bản chuẩn. */
    const monChuan = (v: unknown) => { try { return (c?.route ? luuMon(v as any) : luuMonCt(v as any, boMonThuong(cls.programme_code))) ?? ''; } catch { return chuO('monDangKy', v); } };
    const so = (k: string, v: unknown) => (k === 'monDangKy' ? monChuan(v) : chuO(k, v));
    const lech = Object.keys(cu).filter((k) => k in hienTai && (r1 as Record<string, unknown>)[k] !== undefined && so(k, cu[k]) !== so(k, hienTai[k]));
    const r = (hoanTac ? Object.fromEntries(Object.entries(r1).filter(([k]) => !lech.includes(k))) : r1) as DongSua;
    kiemKieuO(r as Record<string, unknown>, ['fullName', 'dob', 'email', 'startWeek', 'examDate', 'phone', 'parentName', 'parentRelation', 'parentPhone', 'dvGrammar'], ['target', 'baseline', 'consultantUserId', 'dvL', 'dvR', 'dvW1', 'dvW2', 'dvW', 'dvS'],
      (k) => `${s.full_name} · ${NHAN[k] ?? k}`);
    const issues: VanDeNhap[] = hoanTac ? [] : lech.map((k) => ({ row: i + 1, field: k, message: 'Người khác vừa sửa, tải lại?', muc: 'loi' as const, xungDot: true as const }));
    const thu = <T>(field: string, fn: () => T): T | undefined => {
      try { return fn(); } catch (e) {
        if (!(e instanceof HttpError) || e.status !== 400) throw e;
        issues.push({ row: i + 1, field, message: e.message, muc: 'loi' });
        return undefined;
      }
    };
    /* QUYỀN THEO TRƯỜNG, trước mọi lần ghi: hồ sơ + lộ trình (trừ Target) cần `student.edit` — OV-13i: hoặc TVV / CX / Admin trong `CHI_SUA_THONG_TIN`;
       đổi Target THẬT cần `duocDoiTarget`. */
    const coSua = [...HO_SO, ...LO_TRINH].some((k) => k !== 'target' && k !== 'monDangKy' && r[k] !== undefined);
    if (coSua && !can(p, PERMISSIONS.STUDENT_EDIT, { studentId: s.id })) {
      if (!can(p, PERMISSIONS.STUDENT_EDIT_MORE, { studentId: s.id }) && !laAdminCua(p, { studentId: s.id })) throw loiHttp(403, 'Bạn không có quyền sửa học viên {full_name}.', { full_name: s.full_name });
      if (r.startWeek !== undefined && !duocDoiMon(p, { studentId: s.id })) throw forbidden(CHI_SUA_THONG_TIN);   // [XM-C1]: TVV, Admin chi nhánh em được
    }
    /* QUYEN-LIEN-HE: cột Liên hệ — GV đổi giá trị → 403 ngay ở xem trước (cả lô), như ô web ẩn với GV. */
    chanDoiLienHe(p, r as Record<string, unknown>, s);
    /* P8 (chủ SP 26/10 đêm): Môn học — QL, Quản trị, GVCN, TVV, Admin đúng phạm vi (`duocDoiMon`); CX, GV bộ môn không. */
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
    if (c && r.startWeek !== undefined) tuanMoi = thu('startWeek', () => {
      const w = docTuanBatDau(c, r.startWeek);
      if (c.tuan_bd !== w) kiemTuanSauLoTrinhTruoc(p, c, w, truocCua(c));   // N221 ⓑ: cùng hàm lúc lưu, chỉ khi tuần đổi
      return w;
    });
    if (c && r.examDate !== undefined) thu('examDate', () => docDuKienThi(c, r.examDate));
    /* P8 (N13; N155 chủ SP 08/12: cả lớp thường — môn của chương trình); rỗng / lạ → lỗi tại ô. Tóm tắt "Khi lưu" cùng hàm lúc lưu (`apMonDangKy` xem trước). */
    let monTom: TomTatMon | undefined;
    if (c && r.monDangKy !== undefined) {
      /* N155: lớp thường cũng chọn môn — ô theo loại lớp, nên lộ trình khác loại lớp báo lỗi tại ô (không đoán bộ môn). */
      if (!!c.route === laLopThuong(cls.programme_code ?? null)) {
        issues.push({ row: i + 1, field: 'monDangKy', message: c.route ? 'Lộ trình Fast Track — đổi môn ở hồ sơ học viên.' : 'Môn học chỉ áp cho lộ trình Fast Track.', muc: 'loi' });
      } else monTom = thu('monDangKy', () => apMonDangKy(p, c.id, r.monDangKy, { xemTruoc: true }));
    }
    /*
     * N195 (chủ SP 10/12, thay #2699 "FT một ô Overall"): FT và lớp thường cùng ô Overall · L · R · W1 · W2 · W gộp · S · Grammar như Sửa thông tin một em.
     * Ô đổi ghép với giá trị đang hiện của các ô khác (`dauVaoCua`) → MỘT đầu vào gửi đường một em (`updateStudent` › `docDauVao`): FT đủ L R W S thì Overall tự tính.
     */
    let dauVao: Record<string, unknown> | null | undefined;
    const doiDv = (Object.keys(DV) as ODv[]).filter((k) => r[k] !== undefined);
    if (c && doiDv.length) {
      const cu = giaTriDv(dauVaoEm(c));
      for (const k of doiDv) thu(k, () => docDauVao({ [DV[k]]: r[k] }, true));   // band 0–9 bước 0.5, lỗi tại đúng ô
      dauVao = Object.fromEntries((Object.keys(DV) as ODv[]).map((k) => [DV[k], r[k] !== undefined ? r[k] : cu[k]]));
      if (Object.values(dauVao).every((v) => v == null || v === '')) dauVao = null;   // xoá hết = bỏ đầu vào (như Sửa thông tin một em)
      else if (!issues.some((i) => i.muc === 'loi')) {
        const dv = thu(doiDv[0], () => docDauVao(dauVao, isRatioCycle(c)));
        if (dv && !isRatioCycle(c) && dv.bands.every((b) => b !== null)) issues.push({ row: i + 1, field: 'baseline', message: `Overall tự tính ${fmtBand(dv.overall)}`, muc: 'luu_y' });
      }
    }
    if (c && r.dvGrammar !== undefined) { const g = docGrammar(r.dvGrammar); if (g.loi !== undefined) issues.push({ row: i + 1, field: 'dvGrammar', message: g.loi, muc: 'loi' }); }
    const cuTuan = c?.start_period_id ?? null;
    return { r, s, c, issues, hoSo, doiTarget, tuanMoi, cuTuan, monTom, dauVao, roi: false, giu: hoanTac ? lech.length : 0 };
  });
  /* PR-11: tên người sửa cuối (nhật ký hồ sơ em hoặc lộ trình) — MỘT câu, chỉ khi có ô lệch. */
  const xungDot = dong.filter((x) => x.issues.some((i) => i.xungDot));
  if (xungDot.length) {
    const ten = new Map((conn.prepare(`SELECT json_extract(j.value, '$[0]') AS sid, (SELECT ${TEN_NK} FROM audit_logs a JOIN users u ON u.id = ${NGUOI_NK}
        WHERE (a.entity_type = 'student' AND a.entity_id = json_extract(j.value, '$[0]')) OR (a.entity_type = 'learning_cycle' AND a.entity_id = json_extract(j.value, '$[1]'))
        ORDER BY a.id DESC LIMIT 1) AS ten FROM json_each(?) j`).all(JSON.stringify(xungDot.map((x) => [x.s.id, x.c?.id ?? null]))) as any[]).map((x) => [x.sid as number, x.ten as string | null]));
    for (const x of xungDot) {
      const t = ten.get(x.s.id);
      if (t) for (const i of x.issues) if (i.xungDot) { i.ten = t; i.message = `${t} vừa sửa, tải lại?`; }
    }
  }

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
  const dungEmail = emailDangDung(p, doiEmail.map((d) => d.e), roiEmail);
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

  return { cls, dong, roiEmail };
}

/** N351: HV lộ trình FT đang có Tuần bắt đầu và đổi sang tuần khác (điền lần đầu không hỏi dời). */
const doiTuan = (x: { c: any; tuanMoi?: string }) => !!x.c?.route && !!x.c.start_period_id && !!x.tuanMoi && x.tuanMoi !== x.c.tuan_bd;
const LOAI_DAO_MT = 'lop.doi_mt';

export function xemTruocSuaCaLop(p: Principal, classId: number, input: DauVao) {
  const { dong } = kiemLo(p, classId, input);
  return {
    rows: dong.map((x) => ({ studentId: x.s.id as number, issues: x.issues })),
    /** N351: MT sẽ dời nếu chọn "Dời MT theo" — cùng lõi lúc lưu; web chỉ tính HV gửi được. */
    mtSeDoi: mtSeDoi(dong.filter(doiTuan).map((x) => ({ cycleId: x.c.id as number, tuanMoi: x.tuanMoi! }))),
    /** P8: tóm tắt đổi môn từng em (chỉ em đổi thật) — chân panel cộng lại. */
    monHoc: dong.filter((x) => x.monTom?.doi).map((x) => ({ studentId: x.s.id as number, ...x.monTom! })),
  };
}

export function luuSuaCaLop(p: Principal, classId: number, input: DauVao & { idempotencyKey?: string }): { daSua: number; boQua?: { studentId: number; ten: string }[]; giu?: number; /** N351: bản ghi đảo MT của lô (Hoàn tác gửi lại). */ daoMt?: number } {
  const conn = db();
  /* Lưu theo lô (web gửi từng `LO_LUU_SUA_CA_LOP` em): một request không ghi cả lớp — 10 s của Netlify. */
  if (Array.isArray(input?.rows) && input.rows.length > TOI_DA_LUU_SUA_CA_LOP) {
    throw loiHttp(400, 'Lưu tối đa {TOI_DA_LUU_SUA_CA_LOP} học viên một lần.', { TOI_DA_LUU_SUA_CA_LOP });
  }
  const { cls, dong: tatCa, roiEmail } = kiemLo(p, classId, input);
  /* PR-09 (B4-06): em rời lớp sau lần xem trước → bỏ qua dòng đó, trả `boQua` (web báo theo tên); các em khác vẫn lưu. */
  const dong = tatCa.filter((x) => !x.roi);
  const boQua = tatCa.filter((x) => x.roi).map((x) => ({ studentId: x.s.id as number, ten: x.s.full_name as string }));
  /* Chống gửi trùng như `commitIntake`: khoá gắn NGƯỜI GỬI + LỚP, kiểm sau quyền; đọc lại trong giao dịch. */
  const k = typeof input.idempotencyKey === 'string' ? input.idempotencyKey.trim().slice(0, 100) : '';
  const key = k ? `suacalop:${p.userId}:${cls.id}:${k}` : null;
  const daGhi = () => (key ? (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(key) as any) : null);
  const seen = daGhi();
  if (seen) return JSON.parse(seen.value);

  /* N195: chỉ lỗi chặn lưu — lưu ý ("Overall tự tính 6.0") không. */
  const laLoi = (x: (typeof dong)[number]) => x.issues.some((i) => i.muc === 'loi');
  /* PR-11 (B4-05): ô người khác vừa sửa → 409 (web giữ chữ đang gõ, cho tải lại), trước mọi lỗi dữ liệu khác. */
  const xd = dong.find((x) => x.issues.some((i) => i.xungDot));
  const xdO = xd?.issues.find((i) => i.xungDot);
  if (xd && xdO) {
    const rows = { rows: dong.filter(laLoi).map((x) => ({ studentId: x.s.id, issues: x.issues })) };
    throw xdO.ten ? loiHttp(409, '{hv}: {ten} vừa sửa, tải lại?', { hv: xd.s.full_name, ten: xdO.ten }, rows) : loiHttp(409, '{hv}: Người khác vừa sửa, tải lại?', { hv: xd.s.full_name }, rows);
  }
  const loi = dong.find(laLoi);
  const dau = loi?.issues.find((i) => i.muc === 'loi');
  if (loi && dau) throw badRequest(`${loi.s.full_name} · ${NHAN[dau.field] ?? dau.field}: ${dau.message}`,
    { rows: dong.filter(laLoi).map((x) => ({ studentId: x.s.id, issues: x.issues })) });
  const lyDo = typeof input.lyDoTarget === 'string' ? input.lyDoTarget.trim() : '';   // N586: để trống được

  /* OV-13j: mỗi dòng nhật ký của lô ghi kèm nguồn — Lịch sử sửa của em gộp thành MỘT khối "Sửa cả lớp {mã lớp}". */
  return voiNguon(`Sửa cả lớp ${cls.code}`, () => tx(() => {
    const vuaGhi = daGhi();
    if (vuaGhi) return JSON.parse(vuaGhi.value);
    let daSua = 0;
    /* N351: Hoàn tác — trả MT về đúng chỗ trước lần lưu đó, TRƯỚC khi trả các ô; có người vừa sửa MT thì giữ MT, các ô khác vẫn về cũ. */
    let giuMt = 0;
    if (input.hoanTac === true && input.daoMt != null) {
      const g = conn.prepare(`SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND bang = 'classes' AND doi_tuong_id = ?`).get(Number(input.daoMt), LOAI_DAO_MT, cls.id) as BanGhiDao | undefined;
      if (g && g.nguoi === p.userId && daoDuoc(g)) { daoLai(conn, g, p.userId); ghiSoTheoDao(g); }
      else giuMt = 1;
    }
    const tu = (conn.prepare('SELECT COALESCE(MAX(id), 0) m FROM audit_logs').get() as any).m as number;   // OV-15i1: dòng nhật ký của lô nằm sau id này
    /* TD-HEAD-CX (rà PTA (3)): đổi TVV cả lớp → đồng bộ người theo dõi Head / CX MỘT lần cuối lô (không 2 câu mỗi em). */
    /* Đợt 71k (N76b): HV bị gỡ TVV → việc Trao đổi với PH sang Lead TVV một lần cho cả lô, mỗi Lead một tin. */
    const go = new Map<number, number[]>();
    for (const { s, hoSo } of dong) if (hoSo.consultantUserId !== undefined && !hoSo.consultantUserId && s.consultant_user_id) go.set(s.consultant_user_id, [...(go.get(s.consultant_user_id) ?? []), s.id]);
    const ve = [...go].map(([tvv, hv]) => ({ tvv, ids: viecBaoPhTheoLuat(tvv, hv) }));
    const dauTvv: DauTvv[] = [];
    trongLoTheoDoi(() => { for (const { r, s, c, hoSo, doiTarget, monTom, dauVao } of dong) {
      /* Netlify cắt hàm sau 10 s, bị cắt giữa giao dịch là giữ khoá ghi Turso: sắp hết giờ thì dừng — cả lô cuộn lại, 503 "chưa lưu gì". */
      chanGiaoDichNeuSapHetGio();
      try {
        if (Object.keys(hoSo).length) updateStudent(p, s.id, { ...hoSo, cu: {} }, roiEmail, dauTvv);   // lô đã so từng ô ở `kiemLo`
        const ct = { ...(r.startWeek !== undefined ? { startWeek: r.startWeek } : {}), ...(r.examDate !== undefined ? { examDate: r.examDate } : {}) };
        if (Object.keys(ct).length) updateCycle(p, c.id, ct);
        if (doiTarget) reviseTarget(p, c.id, { newTarget: r.target ?? null, reason: lyDo });
        if (monTom?.doi) apMonDangKy(p, c.id, r.monDangKy);
        const dvGui = { ...(dauVao !== undefined ? { dauVao } : {}), ...(r.dvGrammar !== undefined ? { dauVaoGrammar: r.dvGrammar } : {}) };
        if (Object.keys(dvGui).length) updateStudent(p, s.id, dvGui);
        /* Chỉ đếm em có ghi thật (Target gửi lại đúng giá trị cũ không tính). */
        if (Object.keys(hoSo).length || Object.keys(ct).length || doiTarget || monTom?.doi || Object.keys(dvGui).length) daSua += 1;
      } catch (e) {
        /* Cả lô cuộn lại (giao dịch ngoài); câu lỗi nói rõ em nào. */
        if (e instanceof HttpError) throw new HttpError(e.status, `${s.full_name}: ${e.message}`, { studentId: s.id });
        throw e;
      }
    }
    goDauTvv(dauTvv);
    const doiTvv = dong.filter((d) => d.hoSo.consultantUserId !== undefined).map((d) => d.s.id as number); if (doiTvv.length) xetDongTinGom({ hv: doiTvv });
    for (const v of ve) veLeadBaoPh(v.ids, { id: v.tvv }, p.userId, 'hv');
    if (dong.some((x) => x.hoSo.consultantUserId && x.hoSo.consultantUserId !== x.s.consultant_user_id)) goTinVeBaoPh();
    });
    /* N351: "Dời MT theo" — một lần cho mọi lộ trình vừa đổi tuần của lô, sau khi các ô đã lưu. */
    let daoMt: number | null = null;
    const cyDoi = input.doiMt === true ? dong.filter(doiTuan) : [];
    if (cyDoi.length) {
      chanGiaoDichNeuSapHetGio();
      const ids = cyDoi.map((x) => x.c.id as number);
      const { g } = chayCoChup(conn, dongDaoLoTrinhNhieu(ids, cyDoi.map((x) => x.s.id as number)), () => { doiMtTheoTuan(ids, p.userId); xaMoc(); });
      if (!g.rong) daoMt = luuGhiDao(conn, { loai: LOAI_DAO_MT, bang: 'classes', id: cls.id, nguoi: p.userId, ghi: g });
    }
    const giu = giuMt + dong.reduce((n, x) => n + x.giu, 0);   // PR-11: Hoàn tác — số ô giữ bản người khác vừa sửa
    const out = { daSua, ...(boQua.length ? { boQua } : {}), ...(giu ? { giu } : {}), ...(daoMt ? { daoMt } : {}) };
    /* OV-15i1 (C22 "lô = một lần lưu"): MỘT mục ở Lịch sử lớp, mở ra từng em (đọc các dòng giữa `tu` và mục này). */
    if (daSua) writeAudit({ actorUserId: p.userId, action: 'class.sua_ca_lop', entityType: 'class', entityId: cls.id, entityLabel: cls.code, after: { daSua, tu } });
    if (key) {
      donKhoaGuiCu(conn, nowIso());
      conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(key, JSON.stringify(out), nowIso());
    }
    return out;
  }));
}
