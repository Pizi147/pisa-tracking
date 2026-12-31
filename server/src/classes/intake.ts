import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { nhanThang } from '../../../shared/domain/lichThiOv15f.ts';
import { createHash } from 'node:crypto';
import { chenNhieuDong, db, theoLo, tx } from '../db.ts';
import { ngayTheoGioVN,
  CHO_TAO_PRE_FOU, ENTRY_SKILLS, PERMISSIONS, PROGRAMME_TEMPLATES, chuanHoaMaLop, ghepMaLop, khoaMaLopSql, kiemSoLop,
  moRongPhanCong, programmeOf, laLienTuc, type ProgrammeCode, TOI_DA_DONG_TAO_LOP, type LoiDong, type Route, type SlotPhanCong,
  NGAY_SINH_TOI_THIEU, canNamGan, chuTargetKck, chuanOTarget, hienTargetKck, tachKck, docDongDan, COT_DIEM, docEmail, docNgayNhap, docTuanLich, laDongTieuDe, laMtCu, nhanCotNhap, mtDaThiChuaQua, tuanBatDauMacDinh, soMtCan, tuanHocCuaMt, tuanLich, type CachDoc, type VanDeNhap,
  docTargetKyThi, duocDoiKck, kyThiCuaChuongTrinh, ROUTE_KHAC, luuMonCt, maLoTrinhNgan, maLoTrinhNhap, tenMonNgan, tenRoute, TEN_LO_TRINH_TOI_DA, hanTheoNgay, HAN_KHAI_BAC_NGAY, type ViecSeGiao,
} from '../../../shared/domain/index.ts';
import { boMonThuong, docMon, duocDoiMon } from '../fasttrack/monDangKy.ts';
import { demoToday } from '../demoConfig.ts';
import { TUYEN_LE, docTaoViec, dungTuyenLe, seGiaoTuyenLe, tuyenLe, tuyenLeLopMoi } from '../worklist/tuyenLe.ts';
import { phuTrachChinh } from './lienPhongBan.ts';
import { docSlots, ghiPhanCong, kiemTruocPhanCong } from './classes.ts';
import { allProgrammes, mocChupVaoLop, programmeByCode, taoBaiThuongMacDinh } from '../normal/regular.ts';
import { activeRouteCodes } from '../platform/sysconfig.ts';
import { HttpError, addDays, badRequest, conflict, forbidden, isIsoDate, kiemKieuO, normalizeName, notFound, nowIso, padCode, loi as loiHttp } from '../util.ts';
import { xoaHocVien } from '../students/xoaHocVien.ts';
import { HOAN_TAC_PHUT } from '../platform/ghiDao.ts';
import { can, duocTaoLop, duocThemHv, napTruocPhamVi, phanCongGvDuoc, require_, vaiTaiChiNhanh, type Principal } from '../permissions.ts';
import { notifyLo, writeAudit, writeAuditLo } from '../platform/audit.ts';
import { ensurePeriods, mondayOf, periodById } from '../platform/week.ts';
import { taoMtMacDinhLo } from '../fasttrack/mtMacDinh.ts';
import { lichMtCua } from './schedule.ts';
import { cauEmailTrung, emailDangDung } from '../students/emailHocVien.ts';
import { CHI_DAT_KCK } from '../fasttrack/cycles.ts';
import { docGrammar, dsTvv, kiemTvvCungChiNhanh, wDauVao } from '../students/students.ts';

/**
 * Thêm học viên hàng loạt.
 *
 * Dán từ Excel/Google Sheets (TSV) hoặc nhập tay. Server validate lại từng dòng theo phạm vi
 * quyền, chạy trong một transaction và có khoá idempotency để bấm hai lần hoặc thử lại
 * không tạo bản ghi trùng.
 */
/**
 * CỘT CỦA BẢNG NHẬP THEO ĐÚNG CHƯƠNG TRÌNH CỦA LỚP (mục 12.1).
 *
 *   Fast Track   Họ tên · Ngày sinh · Email · OVR · L · R · W1 · W2 · W · S · Grammar · Target · Dự kiến thi · Tuần bắt đầu
 *   Lớp thường   Họ tên · Ngày sinh · Email · L · R · Grammar · S · Target · Dự kiến thi · Tuần bắt đầu   (F09 / N144 07/12 — bộ cột ở `cotLuoiNhap`)
 *
 * LỚP KHÔNG CÒN LÀ MỘT CỘT. Nó được chọn MỘT LẦN ở đầu panel, và cả lô vào lớp đó. Bản
 * trước để lớp thành một cột dán, nên một file bốn mươi dòng gõ sai mã lớp ở dòng ba mươi
 * là ba mươi em vào đúng lớp còn mười em rơi đi đâu không ai biết. Lớp là quyết định của cả
 * lô, không phải một ô dữ liệu lặp lại bốn mươi lần.
 *
 * KHÔNG BÀY TRƯỜNG CỦA FAST TRACK CHO LỚP NORMAL rồi bắt người dùng điền dấu '-'. Em lớp
 * Foundation không có band đầu vào từng kỹ năng, không có MT; hỏi là hỏi thừa, và một
 * cột thừa luôn được ai đó điền bừa. Target + Dự kiến thi thì có (04/10) — chỉ để theo dõi.
 */
export type IntakeRow = {
  /** 71n: điểm đọc theo vị trí từ bảng dán không tiêu đề, người nhập chưa soát. */
  cotChuaChac?: boolean;
  fullName?: string;
  /**
   * Chỉ còn để ĐỌC file cũ. Bảng dán của các chi nhánh vẫn hay có cột "Lớp", và bỏ hẳn alias
   * thì cột đó bị hiểu nhầm thành cột bên cạnh — đúng kiểu "silently shift cột" mà mục 12.1
   * cấm. Nên vẫn nhận diện, nhưng KHÔNG dùng: lớp lấy từ ô chọn ở đầu panel.
   */
  classCode?: string;
  /** Chữ thô `dd/mm/yyyy` (hoặc ISO) — máy chủ đọc bằng `docNgayNhap`, từ chối ngày không có thật (C10). */
  dob?: string;
  /** T8: bắt buộc khi thêm mới; lưu chữ thường. */
  email?: string;
  /**
   * OVR ĐẦU VÀO — con số trên phiếu điểm chính thức, nhập ĐỘC LẬP với bốn môn bên dưới.
   * Thiếu vài môn không được lấy OVR lấp vào, và có đủ bốn môn cũng không ghi đè OVR.
   */
  baselineScore?: number | string | null;
  /** Band đầu vào từng kỹ năng — chỉ lớp Fast Track. W là Writing TỔNG, không chia W1/W2. */
  entryListening?: number | string | null;
  entryReading?: number | string | null;
  entryWriting?: number | string | null;
  /** F09 / N144: W1 / W2 đầu vào (FT) — đủ hai bài thì W = `writingBand`; Grammar chữ tự do (mọi lớp), không quy band. */
  entryWriting1?: number | string | null;
  entryWriting2?: number | string | null;
  entryGrammar?: string | number | null;
  entrySpeaking?: number | string | null;
  target?: number | string | null;
  /** T9 · Dự kiến thi: `dd/mm/yyyy` (ngày) hoặc `mm/yyyy` (tháng). Xem trước trả ISO `yyyy-mm-dd` / `yyyy-mm`. */
  examDate?: string;
  /** K2-33(1) · Đã thi tới MT (0–8, lớp FT): em cũ đã thi ngoài web tới MT mấy — web tạo sẵn các lượt đó (MT lịch sử) để nhập điểm bù. */
  daThiToiMt?: number | string | null;
  /** N239 · Số lượng MT HV mua (1–20): lớp FT máy xếp đủ số này, trống vẫn lưu — HV vào nhóm "Thiếu thông tin" tới khi có người ghi. Lớp thường (Đợt 36a): chỉ giữ số tới khi lên FT, trống = NULL. */
  soMt?: number | string | null;
  /** Thứ Hai của TUẦN BẮT ĐẦU HỌC. Có mặc định cho cả lô, ghi đè được từng dòng. */
  startWeek?: string;
  /** #9 (LO-TRINH-THEO-HV, chủ SP 11/11): lộ trình của EM ở lớp FT — trống = lộ trình lớp; lớp thường bỏ qua (có báo). */
  route?: string;
  /** N329: tên lộ trình "Khác" (bắt buộc khi `route` = KHAC, tối đa 80 ký tự — như Lộ trình mới). */
  routeTen?: string;
  /** Chữ "Tư vấn viên" (cột dán / file cũ) — vẫn ghi `consultant_name`; khớp tên một TVV chi nhánh lớp thì gán luôn tài khoản đó. */
  consultant?: string;
  /**
   * TVV-THEM (chủ SP 28/11): tài khoản TVV của em, không bắt buộc. `undefined` (không gửi) = theo cột chữ "Tư vấn viên" nếu khớp, không thì
   * người thêm nếu chính họ là TVV chi nhánh lớp; `null` / '' = để trống. TVV ngoài chi nhánh lớp → 400 (`kiemTvvCungChiNhanh`).
   */
  consultantUserId?: number | string | null;
};

export type RowIssue = VanDeNhap;

/** Ô chữ / ô số (nhận cả số từ lưới) của một dòng nhập — cho `kiemKieuO` (PR-TOC). */
const COT_CHU = ['fullName', 'classCode', 'dob', 'email', 'examDate', 'startWeek', 'route', 'routeTen', 'consultant'] as const;
/** OV-9: ô Target đã qua xem trước ("6.5 KCK" / "KCK" / số) → Target + dấu KCK để ghi lộ trình. */
const targetCua = (v: unknown) => { const t = tachKck(v); return { so: t.so === '' || t.so == null ? null : Number(t.so), kck: t.kck }; };

const COT_SO = ['baselineScore', 'entryListening', 'entryReading', 'entryWriting', 'entryWriting1', 'entryWriting2', 'entrySpeaking', 'entryGrammar', 'target', 'daThiToiMt', 'soMt', 'consultantUserId'] as const;

export type IntakePreview = {
  rows: (IntakeRow & {
    row: number;
    classId: number | null;
    consultantUserId?: number | null;
    duplicates: { id: number; studentCode: string; fullName: string; dob: string | null; email: string | null }[];
    issues: RowIssue[];
  })[];
  issues: RowIssue[];
  canPlanWeeks: boolean;
  /** Chương trình của lớp đã chọn — giao diện bày đúng bộ cột của nó (mục 12.1). */
  programme: string | null;
  /** Lớp chấm điểm đạt/tổng (Normal) hay band IELTS (Fast Track). */
  ratio: boolean;
  classCode: string | null;
  defaultStartWeek?: string | null;
  /** TVV-THEM: ô chọn TVV của lưới — TVV đang hoạt động cùng chi nhánh lớp (`dsTvv`). */
  tvv?: { id: number; ten: string; phu: string }[];
  /** TVV-THEM: TVV mặc định của dòng không chọn, không có cột chữ — người thêm nếu là TVV chi nhánh lớp. */
  tvvMacDinh?: number | null;
  /** N155: ô Môn học của cả lô — môn chương trình (lớp thường; null = lớp FT, ô theo môn FT) + người thêm có đổi được môn không. */
  monLop?: { k: string; nhan: string }[] | null;
  coTheDoiMon?: boolean;
};

/**
 * ĐIỂM ĐẦU VÀO — ưu tiên OVR, và bỏ qua chứ KHÔNG báo lỗi khi ô để trống.
 *
 * Owner nói rõ: không phải em nào cũng có điểm đầu vào, bổ sung sau được. Bắt lỗi ở đây thì
 * một bảng bốn mươi em có ba ô trống là cả bảng không nhập được.
 */
function baselineOf(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const raw = String(v).trim();
  /*
   * DẤU '-' VÀ Ô TRỐNG ĐỀU LÀ "CHƯA CÓ THÔNG TIN", KHÔNG PHẢI 0 (mục 12.1).
   *
   * File của các chi nhánh gõ '-' cho ô chưa có là chuyện thường. Đọc nó thành 0 thì em đó
   * vào hệ thống với điểm đầu vào 0 — và mọi biểu đồ tiến bộ về sau đều kể một câu chuyện
   * sai ngay từ điểm xuất phát.
   */
  if (raw === '' || raw === '-' || raw === '–' || raw === '—' || raw === 'n/a' || raw === 'N/A') return null;
  const n = Number(raw.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 9) return null;
  return n;
}

/** Band 0–9 bước 0,5. Trả về `'invalid'` để nơi gọi báo lỗi tại đúng ô, không im lặng bỏ qua. */
function bandOf(v: number | string | null | undefined): number | null | 'invalid' {
  if (v === null || v === undefined) return null;
  const raw = String(v).trim();
  if (raw === '' || raw === '-' || raw === '–' || raw === '—' || raw === 'n/a' || raw === 'N/A') return null;
  const n = Number(raw.replace(',', '.'));
  if (!Number.isFinite(n) || n < 0 || n > 9) return 'invalid';
  if (Math.round(n * 2) !== n * 2) return 'invalid';
  return n;
}

/** Ô có dữ liệu thật (không tính trống / '-'). */
const coDuLieu = (v: unknown) => !['', '-', '–', '—', 'n/a'].includes(String(v ?? '').trim().toLowerCase());

/** Lớp chấm theo tỷ lệ (lớp thường) — chương trình quyết định bộ cột của lưới nhập. */
export function laLopThuong(programmeCode: string | null): boolean {
  const pc = programmeCode ? programmeOf(programmeCode) ?? 'FT' : null;
  return ((pc ? programmeByCode(pc)?.scoringMode ?? PROGRAMME_TEMPLATES[pc as ProgrammeCode]?.scoringMode : null) ?? 'ielts_band') === 'ratio';
}

/**
 * Đọc TSV/CSV dán từ bảng tính. Có dòng tiêu đề → cột nhận THEO TÊN (YC-5.2), thứ tự tuỳ ý. PR-NT (04/10): KHÔNG bắt buộc tiêu đề — không
 * có thì đọc theo MẪU EXCEL CHUNG (`docDongDan`: thứ tự cột FT, lớp thường bỏ cột band — PR-SL 04/10), nên cần `classId`. `coTieuDe` = người dùng chọn cách đọc (bỏ đoán).
 */
export function parsePaste(text: string, o: { classId?: number | null; coTieuDe?: boolean; cotTruoc?: unknown } = {}): { rows: IntakeRow[]; cotBoQua: string[]; cach: CachDoc | null } {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  if (!lines.length) return { rows: [], cotBoQua: [], cach: null };
  const split = (l: string) => (l.includes('\t') ? l.split('\t') : l.split(',')).map((c) => c.trim());
  const dong = lines.map(split);
  const lop = o.classId ? db().prepare('SELECT programme_code FROM classes WHERE id = ?').get(o.classId) as any : null;
  const laTieuDe = o.coTieuDe ?? laDongTieuDe(dong[0]);
  if (!laTieuDe && !lop) throw badRequest('Chọn lớp trước khi dán dữ liệu không có dòng tiêu đề — web đọc theo mẫu Excel chung (thứ tự cột Fast Track), lớp thường bỏ cột band.');
  const { cot, batDau, cach, viTri } = docDongDan(dong, laLopThuong(lop?.programme_code ?? null), o.coTieuDe, o.cotTruoc);
  if (!cot.includes('fullName')) {
    throw badRequest('Dòng tiêu đề chưa có cột "Họ và tên". Thêm cột đó, hoặc bấm "Dòng đầu là học viên?" để đọc theo mẫu Excel chung.');
  }
  const homNay = demoToday();
  /* 71n: đọc theo VỊ TRÍ (mẫu chung hay cột lần dán trước) mà vùng dán có ô ngoài Họ tên · Ngày sinh · Email thì không suy chắc được cột: cả LẦN DÁN chưa chắc,
     kể cả HV để trống điểm — điểm có thể đã rơi vào Target, "Đã thi tới MT" hay cột lớp này bỏ, và từng dòng không cho biết bảng gốc xếp cột thế nào. */
  const lechCot = (v: string, k: string) => (k === 'dob' || k === 'email' ? /^\d+([.,]\d+)?$/.test(v) : k !== 'fullName' && coDuLieu(v));   // một con số ở ô ngày sinh / email = điểm rơi nhầm
  const chuaChac = !cach.coTieuDe && dong.some((d) => d.some((v, i) => lechCot(v, viTri[i] ?? '')));
  const rows: IntakeRow[] = [];
  for (const cells of dong.slice(batDau)) {
    const row: IntakeRow = {};
    cot.forEach((k, i) => { const v = cells[i]; if (k && v !== undefined && v !== '') (row as any)[k] = v; });
    /* Ô tuần của lưới là ô ngày thống nhất (giá trị ISO) — đổi sẵn chữ dán đọc được; đọc không được thì giữ chữ để xem trước báo lỗi. */
    if (row.startWeek) { const w = docNgayNhap(docTuanLich(row.startWeek, homNay) ?? row.startWeek, homNay); if (w.iso) row.startWeek = mondayOf(w.iso); }
    /* Q29-1 + OV-9: '-' / "không cam kết" hiện thống nhất là KCK trên lưới; "6.5 kck" → "6.5 KCK" (Target + dấu KCK). */
    if (typeof row.target === 'string') row.target = chuanOTarget(row.target);
    if (Object.keys(row).length) rows.push(chuaChac ? { ...row, cotChuaChac: true } : row);
  }
  cach.chuaChac = chuaChac && rows.length > 0;
  return { rows, cotBoQua: cach.boQua, cach };
}

export function previewIntake(
  p: Principal,
  input: {
    rows: IntakeRow[];
    /** Lớp của CẢ LÔ, chọn một lần ở đầu panel (mục 12.1). */
    classId?: number | null;
    /** Tuần bắt đầu mặc định cho cả lô; từng dòng vẫn ghi đè được. */
    defaultStartWeek?: string | null;
    /* Tên cũ của `classId`, giữ để đường gọi cũ không gãy. */
    defaultClassId?: number | null;
  },
): IntakePreview {
  const conn = db();
  const issues: RowIssue[] = [];
  /* PR-TOC: kiểu dữ liệu ở biên — gửi sai kiểu (object, mảng…) là 400 có lời, không phải 500. */
  if (!Array.isArray(input.rows) || input.rows.some((r) => !r || typeof r !== 'object' || Array.isArray(r))) {
    throw badRequest('Dữ liệu nhập không hợp lệ — cần danh sách dòng.');
  }
  if (input.rows.length > 200) throw badRequest('Tối đa 200 học viên một lần thêm.');   // PR-Dọn (Q6, quét #16)
  input.rows.forEach((r, i) => kiemKieuO(r as Record<string, unknown>, COT_CHU, COT_SO, (k) => `Dòng ${i + 1} · ${nhanCotNhap(k)}`));
  kiemKieuO(input as Record<string, unknown>, ['defaultStartWeek'], [], () => 'Tuần bắt đầu LT');

  /*
   * LỚP LÀ QUYẾT ĐỊNH CỦA CẢ LÔ, không phải một ô lặp lại ở từng dòng (mục 12.1).
   * Thiếu lớp thì không soát được gì có ý nghĩa — chương trình của lớp quyết định bảng này
   * có những cột nào và cột nào hợp lệ.
   */
  const classId = input.classId ?? input.defaultClassId ?? null;
  const cls = classId
    ? (conn.prepare("SELECT id, code, route, start_date, programme_code, branch_id, status, is_fast_track, lich_mt, moc_lap FROM classes WHERE id = ?")
        .get(classId) as any)
    : null;
  if (!cls) {
    return {
      rows: [], issues: [{ row: 0, field: 'classId', message: 'Chưa chọn lớp cho nhóm này.', muc: 'loi' }],
      canPlanWeeks: false, programme: null, ratio: false, classCode: null,
    };
  }
  if (!duocThemHv(p, cls.id)) {
    return {
      rows: [],
      issues: [{ row: 0, field: 'classId', message: `Lớp ${cls.code} nằm ngoài phạm vi bạn được cấp quyền.`, muc: 'loi' }],
      canPlanWeeks: false, programme: cls.programme_code ?? null, ratio: false, classCode: cls.code,
    };
  }
  /* K4-10 (RKC-4b): lớp đã kết thúc → Mở lại lớp trước (web hỏi "Mở lại lớp để thêm học viên?"). `commitIntake` đi qua đây nên cũng chặn. */
  if (cls.status === 'finished') throw conflict('Lớp đã kết thúc — Mở lại lớp trước');

  /* Chương trình quyết định bộ cột: Fast Track có band đầu vào từng kỹ năng, Normal không. */
  const ratio = laLopThuong(cls.programme_code ?? null);
  /* P13 KET-PET: lớp liên tục có kỳ thi (KET, PET) — cột Target theo thang Cambridge; liên tục khác: bỏ qua Target như cũ. */
  const kyThi = laLienTuc(cls) ? kyThiCuaChuongTrinh(cls.programme_code) : null;
  /* Đợt 52: đặt KCK lúc thêm HV cùng luật với lúc sửa (`loiDoiTarget`), xét vai ở chi nhánh lớp. Lớp liên tục bỏ qua ô Target nên không hỏi. */
  const chanKck = !laLienTuc(cls) && !duocDoiKck(vaiTaiChiNhanh(p, [cls.branch_id]), can(p, PERMISSIONS.CYCLE_EDIT, { classId: cls.id }));

  /*
   * TUẦN BẮT ĐẦU CẢ LÔ (YC-5.4, K2-19): gửi lên thì đọc; không gửi thì mặc định (N47: lớp đã chạy → tuần này; lớp chưa khai giảng → tuần khai giảng).
   * Gửi mà sai → báo ở cả lô và KHÔNG lặng lẽ thay bằng mặc định (dòng không tự ghi tuần sẽ báo thiếu).
   */
  const homNay = demoToday();
  const tuanMacDinh = tuanBatDauMacDinh({ lopThuong: ratio, khaiGiang: cls.start_date ?? null }, homNay);
  /* PR-Dọn (Q17, VN21): cận năm chỉ áp khi tuần KHÁC mặc định của lớp và khác tuần khai giảng — lớp khai giảng đã lâu vẫn thêm HV với tuần khai giảng
     (N47: mặc định nay là tuần này cho lớp đã chạy). */
  const tuanKg = cls.start_date ? mondayOf(cls.start_date) : null;
  const docTuan = (chu: string) => {
    const v = docTuanLich(chu, homNay) ?? chu;   // Đợt 61 ý 71: dán cũng nhận mã tuần ("W1 JAN") như ô gõ tay
    const w = docNgayNhap(v, homNay);
    return w.iso && mondayOf(w.iso) !== tuanMacDinh && mondayOf(w.iso) !== tuanKg ? docNgayNhap(v, homNay, canNamGan(homNay)) : w;
  };
  const w0 = input.defaultStartWeek ? docTuan(input.defaultStartWeek) : null;
  if (w0?.loi) issues.push({ row: 0, field: 'startWeek', message: w0.loi, muc: 'loi' });
  const defaultWeek = w0?.loi ? null : w0?.iso ? mondayOf(w0.iso) : tuanMacDinh;

  /* #9: lộ trình nhận được ở cột "Lộ trình" (lớp FT) — lộ trình FT đang dùng + "Khác" (N329, kèm tên). */
  const loTrinhNhap = cls.is_fast_track && cls.route ? [...activeRouteCodes().filter((c) => c !== ROUTE_KHAC), ROUTE_KHAC] : [];

  /* TVV-THEM (chủ SP 28/11): MỘT câu cho cả lô — danh sách TVV chi nhánh lớp; người thêm là TVV trong đó → mặc định chính họ. */
  const tvv = dsTvv(null, cls.branch_id ?? null);
  const tvvTheoTen = new Map(tvv.map((x) => [normalizeName(x.ten), x.id]));
  const tvvMacDinh = tvv.some((x) => x.id === p.userId) ? p.userId : null;

  /* TRÙNG HỒ SƠ đọc MỘT câu cho cả lô (PR-TOC), lọc theo ngày sinh từng dòng ở dưới. */
  const cungTen = new Map<string, any[]>();
  theoLo([...new Set(input.rows.map((r) => normalizeName((r.fullName ?? '').trim())).filter(Boolean))], (lo, ph) => {
    for (const d of conn.prepare(
      `SELECT id, student_code, full_name, dob, email, normalized_name FROM students WHERE normalized_name IN (${ph}) ORDER BY id`).all(...lo) as any[]) {
      if (!cungTen.has(d.normalized_name)) cungTen.set(d.normalized_name, []);
      cungTen.get(d.normalized_name)!.push(d);
    }
  });
  /* K4-01 (P0, rà 16/12): gợi ý trùng chỉ nêu em người nhập XEM được (`STUDENT_VIEW`, cùng cổng hồ sơ HV) — em ngoài phạm vi không lộ tên / email. */
  napTruocPhamVi([...cungTen.values()].flat().map((d) => d.id));
  for (const [k, ds] of cungTen) cungTen.set(k, ds.filter((d) => can(p, PERMISSIONS.STUDENT_VIEW, { studentId: d.id })));

  /* OV-13f (Q8): email không trùng — với em đã có (một câu cho cả lô) và với dòng TRƯỚC trong cùng lô (dòng đầu giữ, dòng sau báo lỗi). */
  const dungEmail = emailDangDung(p, input.rows.map((r) => docEmail(r.email).email ?? ''));
  const emailTrongLo = new Map<string, { row: number; ten: string }>();

  const rows = input.rows.map((r, i) => {
    const rowNo = i + 1;
    const rowIssues: RowIssue[] = [];
    const loi = (field: string, message: string) => rowIssues.push({ row: rowNo, field, message, muc: 'loi' });
    const luuY = (field: string, message: string) => rowIssues.push({ row: rowNo, field, message, muc: 'luu_y' });
    const name = (r.fullName ?? '').trim();
    /*
     * THIẾU TÊN LÀ LỖI TẠI DÒNG ĐÓ, không phải lý do tạo một em tên '-' (mục 12.1).
     * Dòng hỏng vẫn nằm lại trong lưới để người nhập sửa; cả lô không vì thế mà hỏng.
     */
    if (!name || name === '-') loi('fullName', 'Chưa điền');

    const dob = docNgayNhap(r.dob, homNay, { toiThieu: NGAY_SINH_TOI_THIEU, toiDa: homNay });
    if (dob.loi) loi('dob', dob.loi);

    const email = docEmail(r.email);
    if (email.loi) loi('email', email.loi);
    else if (email.email) {
      const truoc = emailTrongLo.get(email.email);
      const em = dungEmail.get(email.email);
      if (em) loi('email', cauEmailTrung(em));
      else if (truoc) loi('email', `Email trùng dòng ${truoc.row}${truoc.ten ? ` (${truoc.ten})` : ''}`);
      else emailTrongLo.set(email.email, { row: rowNo, ten: name });
    }

    /*
     * OVR, BAND ĐẦU VÀO, ĐÃ THI TỚI MT. F09 / N144 → N195 (chủ SP 10/12): lớp thường cùng bộ ô với FT (L · R · W1 · W2 · W · S · Grammar); cột Overall
     * của lớp thường là do file trộn: bỏ qua có báo (Q4), không chặn cả dòng — cùng cách với cột Lớp/Lộ trình. Mọi lớp: đủ W1 + W2 thì W tính
     * như MT (`wDauVao`), cột W cùng dòng bỏ qua có báo; chỉ W (phiếu IELTS) thì ghi W gộp. Target, Dự kiến thi — mọi lớp (chủ sản phẩm 04/10).
     */
    const band: Record<string, number | null> = {};
    for (const key of COT_DIEM) {
      const v = bandOf(r[key] as any);
      band[key] = null;
      if (ratio && key === 'baselineScore') { if (coDuLieu(r[key])) luuY(key, 'Bỏ qua — lớp thường không có Overall đầu vào'); }
      else if (v === 'invalid') loi(key, 'Gõ band 0–9, bước 0,5 — ví dụ 5.5');
      else band[key] = v;
    }
    if (band.entryWriting1 !== null && band.entryWriting2 !== null && band.entryWriting !== null) {
      luuY('entryWriting', 'Bỏ qua — đã có W1 + W2, W tính từ hai bài');
      band.entryWriting = null;
    }
    /* 71n: dòng đọc theo vị trí, chưa ai soát — nói rõ ô nào đang vào đâu; sửa ô điểm / "Đúng thứ tự cột" (web bỏ dấu) hoặc dán lại kèm tiêu đề. */
    if (r.cotChuaChac) {
      const co = ([...COT_DIEM, 'target', 'daThiToiMt', 'examDate', 'soMt', 'entryGrammar', 'startWeek'] as const).filter((k) => coDuLieu(r[k]));
      loi(co[0] ?? 'fullName', co.length ? `Chưa chắc cột điểm. Đang đọc: ${co.map((k) => `${nhanCotNhap(k)} ${String(r[k]).trim()}`).join(' · ')}`
        : 'Chưa chắc cột điểm. Chưa đọc được ô điểm nào.');
    }
    const grammar = docGrammar(r.entryGrammar);
    if (grammar.loi !== undefined) loi('entryGrammar', grammar.loi);

    /* Q29-1 + OV-9: KCK là dấu riêng, Target giữ — "6.5 KCK" / "KCK" (/ '-') / "6.5"; trống = chưa có. Lưới giữ chữ "6.5 KCK". */
    let target: number | string | null = null;
    if (kyThi) {   // P13 KET-PET: Target theo điểm Cambridge — số nguyên trong thang, không KCK
      const d = docTargetKyThi(kyThi, r.target);
      if ('loi' in d) loi('target', d.loi);
      else target = d.so;
    } else {
      const tk = tachKck(r.target);
      const t = bandOf(tk.so as any);
      if (t === 'invalid') loi('target', 'Gõ band 0–9, bước 0,5 (ví dụ 6.5), thêm KCK nếu HV không cam kết (ví dụ 6.5 KCK)');
      else if (tk.kck && chanKck) loi('target', CHI_DAT_KCK);
      /* Lớp thường không có kỳ vọng MT → trống Target không cần nhắc. */
      else {
        if (t === null && !ratio && !tk.kck) luuY('target', 'Chưa có — vẫn thêm được, bổ sung sau để tính kỳ vọng. HV không cam kết đầu ra thì thêm KCK');
        target = tk.kck ? chuTargetKck(t, true) : t;
      }
    }

    let examDate: string | undefined;
    {
      const t = docNgayNhap(r.examDate, homNay, { choThang: true, toiThieu: homNay, toiDa: canNamGan(homNay).toiDa });
      if (t.loi) loi('examDate', t.loi);
      else examDate = t.iso ?? undefined;
    }

    let daThiToiMt: number | undefined;
    if (ratio) { if (coDuLieu(r.daThiToiMt)) luuY('daThiToiMt', 'Bỏ qua — lớp thường không có MT'); }
    else if (coDuLieu(r.daThiToiMt)) {
      const s = String(r.daThiToiMt).trim();
      if (/^\d$/.test(s) && Number(s) <= 8) daThiToiMt = Number(s);
      else loi('daThiToiMt', 'Gõ số MT đã thi, 0–8');
    }
    /* TUẦN BẮT ĐẦU: ô trống thì dùng mặc định của cả lô. */
    let startWeek: string | null = defaultWeek;
    if (coDuLieu(r.startWeek)) {
      const w = docTuan(String(r.startWeek));
      startWeek = w.iso ? mondayOf(w.iso) : null;
      if (w.loi) loi('startWeek', w.loi);
    }
    if (!startWeek && !rowIssues.some((x) => x.field === 'startWeek')) loi('startWeek', 'Chưa có — chọn Tuần bắt đầu LT ở đầu panel');

    /*
     * #9 LỘ TRÌNH THEO EM (chủ SP 11/11 "lộ trình theo HV, không theo lớp"): lớp FT nhận LT1 / LT2 / RF từng dòng (chữ thường được), trống = lộ trình lớp;
     * "Khác" (N329) cần tên — thiếu tên là lỗi của riêng dòng đó; mã lạ → lưu ý rồi theo lớp, không chặn dòng. Lớp thường đi theo chương trình: cột bỏ qua có báo (K2-20).
     */
    let route: string | null = cls.route ?? null;
    let routeTen: string | null = null;
    if (coDuLieu(r.route)) {
      const guiRoute = maLoTrinhNhap(r.route);
      if (!cls.is_fast_track || !cls.route) {
        luuY('route', `Bỏ qua — lớp thường đi theo chương trình`);
      } else if (loTrinhNhap.includes(guiRoute)) route = guiRoute;
      else luuY('route', `Bỏ qua "${String(r.route).trim()}" — chọn ${loTrinhNhap.map(maLoTrinhNgan).join(' · ')}; theo lớp (${cls.route})`);
      if (guiRoute === ROUTE_KHAC && route === ROUTE_KHAC) {
        routeTen = String(r.routeTen ?? '').trim() || null;
        if (!routeTen) loi('routeTen', 'Ghi tên lộ trình "Khác".');
        else if (routeTen.length > TEN_LO_TRINH_TOI_DA) loi('routeTen', `Tối đa ${TEN_LO_TRINH_TOI_DA} ký tự (đang có ${routeTen.length})`);
      }
    }

    /* N239: Số lượng MT — FT bán bắt buộc: trống = lưu, nhắc thiếu thông tin; lớp thường (Đợt 36a) không bắt buộc: trống không nhắc; lộ trình "Khác" không có lịch MT nên không hỏi (N329). */
    let soMt: number | null | undefined = r.soMt === undefined ? undefined : null;   // null = ô gửi mà trống (thiếu thông tin), undefined = không gửi khoá
    if (route === ROUTE_KHAC) soMt = undefined;
    else if (coDuLieu(r.soMt)) {
      const s = String(r.soMt).trim();
      if (/^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 20) soMt = Number(s);
      else { soMt = undefined; loi('soMt', 'Gõ số MT HV mua, 1–20'); }
    } else if (r.soMt !== undefined && !ratio) luuY('soMt', 'Chưa có — vẫn thêm được; HV vào nhóm Thiếu thông tin tới khi ghi số MT');   // không gửi khoá (seed, script) = mặc định, không lưu ý

    /*
     * BÁO TRƯỚC MT CŨ (K2-19, T1 PR-MTa): cùng luật với `taoMtMacDinh` lúc ghi — MT(n) ở tuần học `tuanHocCuaMt`, là MT cũ khi tuần
     * thi cách tuần này ≥ 2 tuần (`laMtCu`). Em vào muộn mà để tuần khai giảng thì người nhập thấy ngay, trước khi lưu.
     */
    if (cls.is_fast_track && route && startWeek) {
      const lich = lichMtCua(cls, route);
      const soLuot = Math.max(soMtCan(soMt, lich.length), daThiToiMt ?? 0);
      const lichSu = Array.from({ length: soLuot }, (_, k) => k + 1).filter((n) =>
        laMtCu(addDays(startWeek!, (tuanHocCuaMt(lich, n) - 1) * 7 + 6), homNay));
      if (lichSu.length) {
        luuY('startWeek', `Học từ ${tuanLich(startWeek)} — ${lichSu.length} MT sẽ là MT cũ (${lichSu.map((n) => 'MT' + n).join(', ')})`);
      }
      /* Rà #120 (PR-XLMT): đã thi tới MT d mà có MT ≤ d rơi vào tuần chưa qua → tuần bắt đầu để muộn quá, nhắc lùi. */
      const chuaQua = daThiToiMt ? mtDaThiChuaQua(lich, startWeek, daThiToiMt, homNay) : [];
      if (chuaQua.length) {
        luuY('daThiToiMt', `Đã thi tới MT${daThiToiMt} nhưng ${chuaQua.map((n) => 'MT' + n).join(', ')} rơi vào tuần chưa qua — lùi Tuần bắt đầu LT về tuần HV bắt đầu học thật`);
      }
    }

    if (r.classCode && r.classCode.trim() && r.classCode.trim().toLowerCase() !== cls.code.toLowerCase()) {
      luuY('classCode', `Bỏ qua — cả nhóm vào ${cls.code} (lớp chọn ở đầu panel)`);
    }

    /*
     * CẢNH BÁO TRÙNG HỒ SƠ — dựa trên TÊN VÀ NGÀY SINH, và chỉ là gợi ý (lưu ý, không chặn — Mâu thuẫn #1 của kế hoạch).
     *
     * Trùng mỗi tên thì KHÔNG gộp: "Nguyễn Văn An" là một cái tên rất nhiều người mang. Em
     * đã có hồ sơ thì nên dùng ghi danh hoặc chuyển lớp, chứ tạo mã mới là chẻ lịch sử của
     * một đứa trẻ thành hai hồ sơ không ai nối lại được.
     */
    const duplicates = name
      ? (cungTen.get(normalizeName(name)) ?? []).filter((d) => !dob.iso || d.dob === dob.iso).slice(0, 5)
      : [];
    if (duplicates.length) {
      /* OV-13f: mã HV không hiện trên màn — phân biệt bằng email. */
      luuY('fullName', `Có thể trùng ${duplicates.map((d) => `${d.full_name} (${d.email ?? 'chưa có email'})`).join(', ')}`
        + ' — HV đã có hồ sơ thì dùng Chuyển lớp');
    }

    /* TVV-THEM: chọn ở ô (gửi id / trống) thắng; không gửi → cột chữ khớp tên TVV chi nhánh lớp → người thêm (nếu là TVV). Chặn ở máy chủ, không chỉ web. */
    let consultantUserId: number | null;
    if (r.consultantUserId !== undefined) {
      const raw = r.consultantUserId === null ? '' : String(r.consultantUserId).trim();
      consultantUserId = raw === '' ? null : Number(raw);
      if (consultantUserId !== null && !tvv.some((x) => x.id === consultantUserId)) {
        if (Number.isInteger(consultantUserId)) kiemTvvCungChiNhanh(consultantUserId, cls.branch_id ?? null);
        throw badRequest('TVV: chọn một tài khoản Tư vấn viên đang hoạt động.');
      }
    } else if (coDuLieu(r.consultant)) {
      consultantUserId = tvvTheoTen.get(normalizeName(String(r.consultant).trim())) ?? null;
      if (consultantUserId === null) luuY('consultantUserId', `Không có TVV "${String(r.consultant).trim()}" ở chi nhánh lớp — chọn ở ô TVV hoặc để trống`);
    } else consultantUserId = tvvMacDinh;

    issues.push(...rowIssues);
    return {
      row: rowNo,
      fullName: name,
      classCode: cls.code,
      classId: cls.id,
      dob: dob.iso ?? undefined,
      email: email.email ?? undefined,
      baselineScore: band.baselineScore,
      entryListening: band.entryListening,
      entryReading: band.entryReading,
      entryWriting: band.entryWriting,
      entryWriting1: band.entryWriting1,
      entryWriting2: band.entryWriting2,
      entryGrammar: grammar.loi === undefined ? grammar.chu : null,
      entrySpeaking: band.entrySpeaking,
      target,
      examDate,
      daThiToiMt,
      soMt,
      startWeek: startWeek ?? undefined,
      route: route ?? undefined,
      routeTen: routeTen ?? undefined,
      consultant: r.consultant,
      consultantUserId,
      duplicates: duplicates.map((d) => ({ id: d.id, studentCode: d.student_code, fullName: d.full_name, dob: d.dob, email: d.email ?? null })),
      issues: rowIssues,
    };
  });

  return {
    rows, issues,
    /* M1: lớp FT tự tạo lịch MT mặc định khi thêm (tuần do hệ thống tính theo tuần bắt đầu học). */
    canPlanWeeks: !!cls.is_fast_track,
    programme: cls.programme_code ?? null,
    ratio,
    classCode: cls.code,
    defaultStartWeek: defaultWeek,
    tvv, tvvMacDinh,
    monLop: laLopThuong(cls.programme_code ?? null) ? boMonThuong(cls.programme_code).map((k) => ({ k, nhan: tenMonNgan(cls.programme_code, k) })) : null,
    coTheDoiMon: duocDoiMon(p, { classId: cls.id }),
  };
}

/** `hangDaThem`: số dòng (theo lưới) đã thêm — panel bỏ các dòng đó, giữ dòng còn lỗi (K2-21). */
/**
 * `mt` (K2-21, K2-32): lượt MT mặc định vừa tạo — số em có lịch, số lượt MT lịch sử chưa có điểm, số em có lượt lịch sử, lượt lịch sử
 * đầu tiên (panel mở thẳng trang nhập điểm của lượt đó).
 */
export type IntakeResult = {
  added: number; skipped: number; failed: RowIssue[]; studentIds: number[]; hangDaThem: number[];
  mt: { soEm: number; soLuotLichSu: number; soEmCoLichSu: number; luotLichSuDau: number | null };
  /** R2 C5: id nhật ký của lô — `POST /intake/hoan-tac { nhap }`. */
  nhap?: number;
};

/**
 * R2 C5 (rà 24/11): HOÀN TÁC THÊM HỌC VIÊN — bỏ cả lô vừa thêm (nhầm lớp, dán nhầm) = xoá mềm từng em vào Thùng rác (N28, `xoaHocVien` — Khôi phục 30 ngày),
 * thay "Xoá hàng loạt gõ XOÁ". Chỉ trong `HOAN_TAC_PHUT` phút sau khi thêm; quyền = quyền thêm HV ở lớp đó (GVCN thêm được thì bỏ được), kiểm TRƯỚC khi ghi.
 * Mỗi em một giao dịch (như Xoá hàng loạt); em đã xoá rồi thì bỏ qua.
 */
export function hoanTacNhap(p: Principal, nhapVao: unknown, homNayIso = nowIso()): { ok: number[]; thungRac: number[]; failed: { studentId: number; message: string }[] } {
  const nhap = Number(nhapVao);
  if (!Number.isInteger(nhap) || nhap <= 0) throw badRequest('Thiếu nhóm cần hoàn tác.');
  const conn = db();
  const a = conn.prepare(`SELECT entity_id, actor_user_id, after_json, created_at FROM audit_logs WHERE id = ? AND action = 'student.bulk_add'`).get(nhap) as any;
  if (!a) throw loiHttp(404, 'Không còn nhóm thêm học viên này.');
  /* PTA rà #2026: chỉ CHÍNH người thêm lô, hoặc người xoá được học viên của lớp (`cycle.edit`) — không phải ai thêm được HV ở lớp cũng bỏ được lô người khác. */
  if (a.actor_user_id !== p.userId) require_(p, PERMISSIONS.CYCLE_EDIT, { classId: a.entity_id }, 'Chỉ người thêm nhóm này hoặc Head của lớp hoàn tác được.');
  /* E-9: người thêm cũng phải CÒN quyền thêm HV ở lớp (bị gỡ vai / đổi lớp trong 15 phút thì không bỏ được nữa). */
  else if (!duocThemHv(p, a.entity_id)) require_(p, PERMISSIONS.STUDENT_ADD, { classId: a.entity_id }, 'Bạn không còn quyền thêm học viên ở lớp này — nhờ Head của lớp hoàn tác.');
  if (Date.parse(homNayIso) - Date.parse(a.created_at) > HOAN_TAC_PHUT * 60_000) throw loiHttp(409, 'Đã quá {n} phút — xoá từng HV ở danh sách học viên.', { n: HOAN_TAC_PHUT });
  const ids = ((JSON.parse(a.after_json ?? '{}').hv ?? []) as { id: number }[]).map((h) => h.id);
  const con = new Set((conn.prepare('SELECT id FROM students WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ids)) as any[]).map((r) => r.id as number));
  const kq = { ok: [] as number[], thungRac: [] as number[], failed: [] as { studentId: number; message: string }[] };
  for (const id of ids.filter((x) => con.has(x))) {
    /* Chỉ em CÒN ở lớp đó và chưa có dữ liệu ghi sau lúc thêm (điểm, vi phạm, Case, tín hiệu, Mini Test): có rồi thì xoá ở danh sách HV (Thùng rác như thường). */
    const e = conn.prepare(`SELECT
        (SELECT COUNT(*) FROM enrollments WHERE student_id = ?1 AND status = 'active' AND class_id = ?2) AS o_lop,
        (SELECT COUNT(*) FROM enrollments WHERE student_id = ?1) AS so_ghi_danh,
        (SELECT COUNT(*) FROM assessment_scores sc JOIN assessment_attempts at ON at.id = sc.attempt_id WHERE at.student_id = ?1 AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL)) AS diem,
        (SELECT COUNT(*) FROM violations WHERE student_id = ?1) AS vp, (SELECT COUNT(*) FROM sos_cases WHERE student_id = ?1) AS ca,
        (SELECT COUNT(*) FROM case_signals WHERE student_id = ?1) AS tin, (SELECT COUNT(*) FROM mini_test WHERE student_id = ?1) AS mt`).get(id, a.entity_id) as any;
    if (!e.o_lop || e.so_ghi_danh !== 1 || e.diem || e.vp || e.ca || e.tin || e.mt) {
      kq.failed.push({ studentId: id, message: 'Học viên đã có dữ liệu hoặc đã đổi lớp — xoá ở danh sách học viên.' });
      continue;
    }
    try { const r = xoaHocVien(p, id, { daKiemQuyen: true, lo: nhap }); kq.ok.push(id); kq.thungRac.push(r.thungRacId); }
    catch (er: any) { kq.failed.push({ studentId: id, message: er?.message ?? 'Không xoá được.' }); }
  }
  /* S3 L32: cả lô đã gỡ → việc HV mới của lô Dừng hẳn (còn em nào ở lại thì việc giữ). */
  if (kq.ok.length && !kq.failed.length) tx(() => {
    dungTuyenLe('hv_moi', nhap, 'Hoàn tác thêm HV', '', p.userId);
    conn.prepare('DELETE FROM notifications WHERE dedup_key GLOB ?1 OR dedup_key GLOB ?2').run(`doi-tvv:lo:${nhap}:*`, `hv-moi:${nhap}:*`);   // Đợt 61 ý 74: + chuông GV, Head của lớp
  });
  return kq;
}

/**
 * Đợt 23 (N397): HV thêm vào có sẵn TVV → mỗi TVV MỘT tin để biết cho cả lô (trừ người bấm). TVV đã nhận tin khác của lô (cũng là GVCN / BPXL / Head của lớp — `tuyenLe`) thì thôi.
 * `luc` = lúc giao dịch bắt đầu ghi. Không TVV nào → 0 câu.
 */
function baoTvvMoi(p: Principal, cls: { id: number; code: string }, nhap: number, em: readonly { id: number; ten: string; tvv: number | null }[], luc: string): void {
  const theo = new Map<number, { id: number; ten: string }[]>();
  for (const e of em) if (e.tvv && e.tvv !== p.userId) theo.set(e.tvv, [...(theo.get(e.tvv) ?? []), e]);
  if (!TUYEN_LE.bat || !theo.size) return;
  const daBao = new Set((db().prepare('SELECT DISTINCT user_id AS u FROM notifications WHERE user_id IN (SELECT value FROM json_each(?)) AND created_at >= ?').all(JSON.stringify([...theo.keys()]), luc) as { u: number }[]).map((r) => r.u));
  notifyLo([...theo].filter(([u]) => !daBao.has(u)).map(([userId, ds]) => ({ nhom: 'biet', userId, kind: 'doi_tvv', title: `HV mới về bạn · ${ds.length === 1 ? ds[0].ten : `${ds.length} HV`} · ${cls.code}`,
    hv: ds.map((e) => e.id), dedupKey: `doi-tvv:lo:${nhap}:${userId}`,
    ...(ds.length === 1 ? { entityType: 'student', entityId: ds[0].id } : { entityType: 'class', entityId: cls.id, duong: `/hoc-vien/lop/${cls.id}` }) })));
}

/** N543: ngày HV mới đầu tiên vào học, lớp chưa khai giảng thì không trước ngày khai giảng. */
const tuanVaoLop = (classId: number, rows: readonly { startWeek?: string | null }[]): string | null => {
  const mo = tuanKhaiGiang(classId), som = rows.map((r) => r.startWeek).filter((x): x is string => !!x).sort()[0] ?? null;
  return mo && (!som || mo > som) ? mo : som;
};
/** Đợt 13 (N367): xem trước ở panel + việc sẽ giao nếu thêm, cho hộp báo. `rows` rỗng = không có quyền thêm ở lớp này → không kể người nhận. `commitIntake` không đi qua đây. */
export function xemTruocNhap(p: Principal, input: Parameters<typeof previewIntake>[1] & { classId: number | null }): IntakePreview & { viec: ViecSeGiao[] } {
  const r = previewIntake(p, input);
  if (!r.rows.length || !input.classId) return { ...r, viec: [] };
  const vao = tuanVaoLop(input.classId, r.rows);
  const viec = [...seGiaoTuyenLe(p.userId, 'hv_moi', [input.classId], { tuan: vao }).get(input.classId) ?? []];
  /* N401 ③: có HV đã học từ trước tuần này → Công việc sinh thêm việc Xác nhận cấp bậc (cùng mốc `HV_TUNG_HOC_SQL`), hộp phải kể đủ. */
  const homNay = demoToday(), tuan = mondayOf(homNay);
  if (r.rows.some((x) => x.startWeek && x.startWeek < tuan && x.fullName && !x.issues.some((i) => i.muc === 'loi'))) {
    const giu = phuTrachChinh([input.classId]).get(input.classId);
    if (giu) viec.push({ viec: 'Xác nhận cấp bậc vi phạm HV cũ', vai: giu.gvcn ? 'GVCN' : 'Head', nguoi: [giu.ten], han: hanTheoNgay(homNay, HAN_KHAI_BAC_NGAY) });
  }
  return { ...r, viec };
}

/** N47 (chủ SP 16/11): mặc định của `commitIntake` cho lớp đã chạy là TUẦN NÀY — seed demo giữ tuần khai giảng như dữ liệu demo cũ (phép kiểm dựa vào). */
export const tuanKhaiGiang = (classId: number): string | null => (db().prepare('SELECT start_date FROM classes WHERE id = ?').get(classId) as any)?.start_date ?? null;

export function commitIntake(
  p: Principal,
  input: {
    rows: IntakeRow[];
    classId?: number | null; defaultStartWeek?: string | null;
    defaultClassId?: number | null;
    /** S3 L32: ô "Tạo việc" (mặc định BẬT). */ taoViec?: unknown;
    idempotencyKey?: string;
    /** N155: môn học của CẢ LÔ (ô đầu panel); không gửi / null = đủ môn. */
    monDangKy?: unknown;
  },
): IntakeResult {
  const conn = db();
  /*
   * LỚP VÀ QUYỀN KIỂM TRƯỚC (PR-TOC): lớp ngoài phạm vi → 403, không phải "200 · 0 em · không lỗi" (xem trước báo ở dòng 0 rồi
   * bị bỏ qua). Kiểm trước cả khoá idempotency để người khác không đọc được kết quả đã lưu của một lô.
   */
  const classId = input.classId ?? input.defaultClassId ?? null;
  if (!classId) throw badRequest('Chưa chọn lớp cho nhóm này.');
  const cls = conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!duocThemHv(p, cls.id)) require_(p, PERMISSIONS.STUDENT_ADD, { classId: cls.id }, `Lớp ${cls.code} nằm ngoài phạm vi bạn được cấp quyền.`);
  /* N155: môn của lô — lớp FT theo môn FT (`docMon`), lớp thường theo môn chương trình (`luuMonCt`); đủ môn → NULL (không chạm). */
  let monLo: string | null = null;
  if (input.monDangKy != null) {
    if (cls.route) monLo = docMon(input.monDangKy as any);
    else { try { monLo = luuMonCt(input.monDangKy as any, boMonThuong(cls.programme_code)); } catch (e: any) { throw badRequest(e.message); } }
    if (monLo && !duocDoiMon(p, { classId: cls.id })) throw forbidden('Bạn không có quyền đổi môn học — bỏ chọn để thêm đủ môn.');
  }
  /*
   * IDEMPOTENCY — bấm hai lần hoặc thử lại sau lỗi mạng không được tạo thêm học viên. Khoá gắn NGƯỜI GỬI + LỚP (PR-TOC): khoá do
   * trình duyệt sinh, người khác gửi lại đúng chuỗi đó không được đọc kết quả (mã HV, id) của lô người khác.
   */
  const key = input.idempotencyKey?.trim() ? `intake:${p.userId}:${cls.id}:${input.idempotencyKey.trim()}` : null;
  /*
   * N205 A05 (rà ngoài sau #2857): khoá gắn ĐÚNG MỘT lô — lưu kèm dấu vân tay (dòng theo thứ tự, tuần, môn, Tạo việc). Thử lại cùng lô → kết quả cũ;
   * cùng khoá mà dữ liệu đã khác (lô trước mất phản hồi, người dùng sửa lưới rồi bấm lại) → 409 kèm kết quả lô trước, không trả nó như kết quả lô mới.
   * Bản ghi trước N205 (không có dấu) giữ cách cũ. Khoá chưa có = lô trước chưa ghi gì (ghi khoá cùng giao dịch) → ghi lô mới dưới khoá đó là đúng.
   */
  const vanTay = createHash('sha256').update(JSON.stringify([
    (Array.isArray(input.rows) ? input.rows : []).map((r) => Object.fromEntries(Object.entries(r ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)))),
    input.defaultStartWeek ?? null, input.monDangKy ?? null, input.taoViec ?? null,
  ])).digest('base64url').slice(0, 22);
  const daGhi = (): IntakeResult | null => {
    const r = key ? (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(key) as any) : null;
    if (!r) return null;
    const { vanTay: cu, ...kq } = JSON.parse(r.value);
    if (cu && cu !== vanTay) throw conflict('Nhóm gửi trước đã được lưu — dữ liệu trong lưới đã khác nhóm đó. Kiểm lại lưới rồi bấm Thêm lần nữa.', { loTruoc: kq });
    return kq as IntakeResult;
  };
  const seen = daGhi();
  if (seen) return seen;

  const preview = previewIntake(p, input);
  const failed: RowIssue[] = [];
  const studentIds: number[] = [];
  const hangDaThem: number[] = [];
  const mt: IntakeResult['mt'] = { soEm: 0, soLuotLichSu: 0, soEmCoLichSu: 0, luotLichSuDau: null };
  let skipped = 0;

  const result = tx((): IntakeResult => {
    /* Đọc lại khoá TRONG giao dịch (đã giữ khoá ghi): hai lời gọi song song cùng khoá — lời gọi sau thấy kết quả của lời gọi trước. */
    const vuaGhi = daGhi();
    if (vuaGhi) return vuaGhi;
    const luc = nowIso();
    const ok: typeof preview.rows = [];
    for (const r of preview.rows) {
      /* Chỉ LỖI chặn dòng; lưu ý (trùng hồ sơ, cột bị bỏ qua, thiếu target) không chặn. */
      const blocking = r.issues.filter((i) => i.muc === 'loi');
      if (blocking.length) { failed.push(...blocking); skipped += 1; continue; }
      if (!r.classId || !r.fullName) { skipped += 1; continue; }
      ok.push(r);
    }
    /* OV-13f: kiểm lại email trong giao dịch (đã giữ khoá ghi) — hai lô lưu cùng lúc cùng email thì lô sau bị chặn đúng dòng. */
    const dungLai = emailDangDung(p, ok.map((r) => r.email ?? ''));
    for (let i = ok.length - 1; i >= 0; i -= 1) {
      const em = ok[i].email ? dungLai.get(ok[i].email!) : undefined;
      if (em) { failed.push({ row: ok[i].row, field: 'email', message: cauEmailTrung(em), muc: 'loi' }); skipped += 1; ok.splice(i, 1); }
    }

    /*
     * GHI THEO LÔ (PR-TOC): mỗi bảng MỘT câu nhiều dòng cho cả lô, không một câu mỗi em — trên Turso mỗi câu là một lượt mạng, lô
     * 35 em từng tốn ~1900 câu (~1 phút) và bị Netlify cắt giữa chừng. Cả lô chung MỘT lớp (đã kiểm quyền ở đầu hàm).
     */
    if (ok.length) {
      const now = nowIso();
      const seq = (conn.prepare('SELECT next_value FROM student_code_seq WHERE id = 1').get() as any)?.next_value ?? 1;
      conn.prepare('UPDATE student_code_seq SET next_value = next_value + ? WHERE id = 1').run(ok.length);
      const ma = ok.map((_, i) => padCode('PISA', seq + i));
      chenNhieuDong(
        `INSERT INTO students (student_code, full_name, normalized_name, dob, email, branch_id, status, consultant_name, consultant_user_id, created_at)`,
        ok.map((r, i) => [ma[i], r.fullName, normalizeName(r.fullName!), r.dob ?? null, r.email ?? null, cls.branch_id, 'active',
          r.consultant ?? null, r.consultantUserId ?? null, now]));
      const sidOf = new Map<string, number>();
      theoLo(ma, (lo, ph) => {
        for (const x of conn.prepare(`SELECT id, student_code FROM students WHERE student_code IN (${ph})`).all(...lo) as any[]) {
          sidOf.set(x.student_code, x.id);
        }
      });
      const sids = ma.map((m) => sidOf.get(m)!);
      studentIds.push(...sids);
      hangDaThem.push(...ok.map((r) => r.row));

      const startWeek = (r: (typeof ok)[number]) => r.startWeek ?? cls.start_date ?? ngayTheoGioVN(now)!;
      chenNhieuDong('INSERT INTO enrollments (student_id, class_id, status, started_at, created_at)',
        ok.map((r, i) => [sids[i], r.classId, 'active', startWeek(r), now]));
      chenNhieuDong('INSERT INTO journey_events (student_id, event_type, event_date, title, created_by, created_at)',
        ok.map((r, i) => [sids[i], 'enrollment', startWeek(r), `Vào lớp ${cls.code}`, p.userId, now]));

      /*
       * MỞ LỘ TRÌNH CHO MỌI EM, lộ trình theo cột "Lộ trình" của dòng (#9 — xem trước đã chuẩn hoá, trống = lộ trình lớp).
       * Nhờ vậy em nào cũng có chỗ để gắn target, tuần bắt đầu, lịch MT.
       *
       * OVR VÀ BỐN BAND LÀ HAI NGUỒN KHÁC NHAU (mục 12.1). OVR là con số trên phiếu điểm; bốn band là bốn con số cũng trên
       * phiếu đó. Không suy cái này ra cái kia: thiếu vài môn thì để trống đúng những môn thiếu, và có đủ bốn môn cũng không tính
       * lại OVR — làm tròn của IELTS không phải trung bình cộng.
       *
       * T9: dự kiến thi là NGÀY → lưu ngày + suy tháng, tuần; là THÁNG → chỉ tháng.
       */
      const routeOf = (r: (typeof ok)[number]) => (cls.route ? r.route ?? cls.route : null) as string | null;
      const tenLt = (r: (typeof ok)[number]) => tenRoute({ route: routeOf(r), routeTen: r.routeTen });
      const examDateOf = (r: (typeof ok)[number]) => (r.examDate?.length === 10 ? r.examDate : null);
      const tuan = ensurePeriods([...ok.map(startWeek), ...ok.map(examDateOf).filter((x): x is string => !!x).map(mondayOf)]);
      const dongLt = ok.map((r, i) => {
          const ovr = baselineOf(r.baselineScore);
          const [w1, w2] = [baselineOf(r.entryWriting1), baselineOf(r.entryWriting2)];
          const bands = [baselineOf(r.entryListening), baselineOf(r.entryReading), wDauVao(w1, w2, baselineOf(r.entryWriting)), baselineOf(r.entrySpeaking), w1, w2];
          const grammar = r.entryGrammar == null || r.entryGrammar === '' ? null : String(r.entryGrammar);   // đã kiểm ở xem trước (`docGrammar`)
          const hasEntry = ovr !== null || grammar !== null || bands.some((b) => b !== null);
          const thi = r.examDate ?? null;
          const examDate = examDateOf(r);
          /* TUẦN BẮT ĐẦU HỌC lấy từ ô của dòng, hoặc mặc định của cả lô (mục 12.1). */
          /* OV-6b2: lớp liên tục không có Target (cột Target của file bỏ qua) — trừ KET / PET (P13: Target Cambridge, đã kiểm ở bước xem trước). */
          const tg = laLienTuc(cls) && !kyThiCuaChuongTrinh(cls.programme_code) ? null : targetCua(r.target);
          return [sids[i], 1, routeOf(r), cls.programme_code ?? null, tg?.so ?? null, tg?.kck ? 1 : 0,
            thi ? thi.slice(0, 7) : null,
            examDate, examDate ? tuan.get(mondayOf(examDate))!.id : null,
            ovr, hasEntry ? 'entrance' : null, ...bands, grammar,
            tuan.get(startWeek(r))!.id, startWeek(r), 'active', now,
            /* N239: số HV mua. Ô để trống (web luôn gửi khoá): lớp FT = 0 (thiếu thông tin), lớp thường = NULL (Đợt 36a); không gửi khoá (seed, script) = NULL (mặc định). */
            r.soMt === undefined ? null : r.soMt === null || r.soMt === '' ? (cls.is_fast_track ? 0 : null) : Number(r.soMt),
            r.routeTen ?? null];
        });
      chenNhieuDong(
        `INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, khong_cam_ket, exam_month, exam_date, exam_period_id,
                                      baseline_score, baseline_source,
                                      baseline_listening, baseline_reading, baseline_writing, baseline_speaking, baseline_writing1, baseline_writing2, baseline_grammar,
                                      start_period_id, started_at, status, created_at, so_mt, route_ten)`, dongLt);
      /* OV-13j: mỗi em một dòng "Thêm học viên" — Lịch sử sửa thấy giá trị lúc nhập (cũ = trống). */
      writeAuditLo(ok.map((r, i) => {
        const [, , , , target_score, khong_cam_ket, exam_month, exam_date, , baseline_score, , baseline_listening, baseline_reading, baseline_writing,
          baseline_speaking, baseline_writing1, baseline_writing2, baseline_grammar, start_period_id, , , , so_mt] = dongLt[i];
        return { actorUserId: p.userId, action: 'student.create', entityType: 'student', entityId: sids[i], entityLabel: ma[i],
          after: { full_name: r.fullName, dob: r.dob ?? null, email: r.email ?? null, consultant_name: r.consultant ?? null, consultant_user_id: r.consultantUserId ?? null, branch_id: cls.branch_id,
            class_id: r.classId, target_score, khong_cam_ket, exam_month, exam_date, start_period_id,
            baseline_score, baseline_listening, baseline_reading, baseline_writing, baseline_speaking, baseline_writing1, baseline_writing2, baseline_grammar,
            so_mt, _nguon: `Thêm học viên · ${cls.code}` } };
      }));
      /* Em mới tạo nên mỗi em đúng một lộ trình. */
      const cycOf = new Map<number, number>();
      theoLo(sids, (lo, ph) => {
        for (const c of conn.prepare(`SELECT id, student_id FROM learning_cycles WHERE student_id IN (${ph})`).all(...lo) as any[]) {
          cycOf.set(c.student_id, c.id);
        }
      });
      chenNhieuDong(
        'INSERT INTO journey_events (student_id, event_type, event_date, title, detail, ref_table, ref_id, created_by, created_at)',
        ok.map((r, i) => [sids[i], 'cycle_start', startWeek(r), routeOf(r) ? `Bắt đầu lộ trình ${tenLt(r)}` : 'Bắt đầu khoá học',
          laLienTuc(cls) && !kyThiCuaChuongTrinh(cls.programme_code) ? null : r.target ? `Target ${hienTargetKck(targetCua(r.target).so, targetCua(r.target).kck)}` : 'Chưa có Target', 'learning_cycles', cycOf.get(sids[i]), p.userId, now]));

      /* N155: môn của lô ghi TRƯỚC khi tạo bài — bài mới theo môn (`apMonChoLuotMoi`, cả FT lẫn lớp thường). */
      if (monLo) theoLo(sids.map((s) => cycOf.get(s)!), (lo, ph) => conn.prepare(`UPDATE learning_cycles SET mon_dang_ky = ? WHERE id IN (${ph})`).run(monLo, ...lo));
      /* M1: lịch MT mặc định tạo ngay, MT đã qua là MT lịch sử (T33, T34). Tuần do hệ thống tính, không lấy từ file dán. */
      if (cls.is_fast_track && cls.route) {
        const luotOf = taoMtMacDinhLo(ok.map((r, i) => ({
          cycleId: cycOf.get(sids[i])!, daThiToiMt: r.daThiToiMt == null ? undefined : Number(r.daThiToiMt),
        })), { actorUserId: p.userId });
        for (const sid of sids) {
          const luot = luotOf.get(cycOf.get(sid)!) ?? [];
          const lichSu = luot.filter((l) => l.lichSu);
          if (luot.length) mt.soEm += 1;
          if (lichSu.length) { mt.soEmCoLichSu += 1; mt.soLuotLichSu += lichSu.length; mt.luotLichSuDau ??= lichSu[0].attemptId; }
        }
      }
      /* PR-LT2a M1b (K2-23): vào LỚP THƯỜNG = tự có bài Giữa khoá + Cuối khoá theo mốc của lớp (bỏ mốc đã qua). */
      if (!cls.is_fast_track && !cls.route) taoBaiThuongMacDinh(sids.map((s) => cycOf.get(s)!), p.userId);
    }

    const out: IntakeResult = { added: studentIds.length, skipped, failed, studentIds, hangDaThem, mt };
    /* OV-15g: MỘT mục cho cả lô, gắn LỚP (Lịch sử thay đổi › nhập HV của lớp mở ra từng em). OV-15i1: lô 0 em không có gì để ghi. */
    /* R2 C5: id nhật ký của lô = khoá Hoàn tác (`hoanTacNhap`). */
    if (out.added) out.nhap = writeAudit({ actorUserId: p.userId, action: 'student.bulk_add', entityType: 'class', entityId: cls.id,
      entityLabel: `${out.added} học viên`, after: { added: out.added, skipped: out.skipped, lop: cls.code,
        hv: ok.map((r, i) => ({ id: studentIds[i], ten: r.fullName })) } });
    /* S3 L32: HV mới → việc chính (một việc mỗi lô, khoá = nhật ký lô) + GVCN · BPXL nhận thông tin, hoặc chỉ chuông. Mô tả: thông tin cơ bản từng HV. */
    if (out.nhap) tuyenLe(p, 'hv_moi', { khoa: out.nhap, lop: cls.id, hv: ok.map((r, i) => ({ id: studentIds[i], ten: r.fullName ?? '' })),
      dong: ok.map((r) => `- **${r.fullName ?? ''}**${[r.baselineScore != null && r.baselineScore !== '' ? `Đầu vào ${r.baselineScore}` : null,
        r.target != null && r.target !== '' ? `Target ${r.target}` : null, r.examDate ? `Dự kiến thi ${r.examDate.length === 7 ? nhanThang(r.examDate) : ngayNgan(r.examDate)}` : null].filter(Boolean).map((x) => ` · ${x}`).join('')}`),
      tao: docTaoViec('hv_moi', input.taoViec), tuan: tuanVaoLop(cls.id, ok) });
    if (out.nhap) baoTvvMoi(p, cls, out.nhap, ok.map((r, i) => ({ id: studentIds[i], ten: r.fullName ?? '', tvv: r.consultantUserId ?? null })), luc);
    if (key) {
      donKhoaGuiCu(conn, nowIso());
      conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)')
        .run(key, JSON.stringify({ ...out, vanTay }), nowIso());
    }
    return out;
  });
  return result;
}

/**
 * GHI một lớp mới — hàm nội bộ (seed, phép kiểm, Chuyển tiếp); đường Tạo lớp của người dùng đi qua `taoLopVaPhanCong` (kiểm mẫu
 * tên đầy đủ + phân công). Kỹ năng lấy theo cấu hình gửi lên, không suy từ tên lớp.
 */
export function createClass(p: Principal, input: {
  code: string; branchId: number; kind: string; route?: Route | null;
  isFastTrack?: boolean; startDate?: string | null; skills?: string[]; note?: string | null;
  /** Tuần khai giảng — với lớp thường đây là mốc gốc của hai kỳ kiểm tra. */
  startPeriodId?: number | null;
  /** Lớp này học tiếp từ lớp nào — giữ sợi dây FOU → BE → FT. */
  previousClassId?: number | null;
}) {
  /* PR-QU (B): tạo lớp cần `class.create` — không còn ké `student.edit`; N496 ⑪: hoặc Admin chi nhánh (`duocTaoLop`). */
  if (!duocTaoLop(p, input.branchId)) require_(p, PERMISSIONS.CLASS_CREATE, { branchId: input.branchId }, 'Bạn không có quyền tạo lớp ở chi nhánh này.');
  const conn = db();
  const branch = conn.prepare('SELECT * FROM branches WHERE id = ?').get(input.branchId) as any;
  if (!branch) throw notFound('Không tìm thấy chi nhánh');
  const code = (input.code ?? '').trim();
  if (!code) throw badRequest('Cần mã lớp.');
  // Mã lớp luôn bắt đầu bằng mã chi nhánh — nhận tên cũ `CN-` lẫn mới `CN ` (Q5).
  if (!new RegExp(`^${branch.code}[\\s-]`, 'i').test(code)) {
    throw loiHttp(400, 'Mã lớp phải bắt đầu bằng "{code} ", ví dụ {code2} FT 101.', { code: branch.code, code2: branch.code });
  }
  // Trùng so bằng mã chuẩn hoá (bỏ "-", khoảng trắng, hoa/thường) — khớp chỉ mục ux_classes_ma_chuan (Q3, K5-68).
  if (conn.prepare(`SELECT id FROM classes WHERE ${khoaMaLopSql()} = ?`).get(chuanHoaMaLop(code))) throw loiHttp(400, 'Đã có lớp {code}.', { code });
  if (input.startDate && !isIsoDate(input.startDate)) throw badRequest('Ngày khai giảng không hợp lệ.');
  const ct = programmeOf(input.kind ?? 'FT');

  const chup = mocChupVaoLop(ct, input.route);   // PF1 + OV-6b1: lớp giữ cấu hình lúc tạo — Quản trị sửa sau chỉ áp lớp mở sau

  return tx(() => {
    const info = conn
      .prepare(
        /*
         * MÃ CHƯƠNG TRÌNH ghi thẳng lúc tạo, không để suy sau từ tên lớp.
         *
         * Thiếu nó thì hệ thống không biết lớp chấm theo band hay theo tỷ lệ, và trang lớp
         * dựng ra bảng band IELTS cho một lớp Foundation — lỗi im lặng đã từng xảy ra.
         */
        `INSERT INTO classes (code, branch_id, kind, programme_code, route, is_fast_track,
                              start_date, start_period_id, previous_class_id, status, note, created_at,
                              so_tuan, tuan_giua_khoa, tuan_cuoi_khoa, lich_mt, nguong_dat, moc_lap, bai_test)
         VALUES (?,?,?,?,?,?,?,?,?, 'active', ?, ?, ?,?,?,?,?,?,?)`,
      )
      .run(code, input.branchId, (input.kind ?? 'FT').trim(),
           ct, input.route ?? null,
           input.isFastTrack ? 1 : 0, input.startDate ?? null, input.startPeriodId ?? null,
           input.previousClassId ?? null,
           input.note ?? null, nowIso(),
           chup.so_tuan, chup.tuan_giua_khoa, chup.tuan_cuoi_khoa, chup.lich_mt, chup.nguong_dat, chup.moc_lap, chup.bai_test);
    const id = Number(info.lastInsertRowid);
    /* Không khai kỹ năng thì lấy ĐÚNG bộ môn của chương trình lớp đó (bảng `programmes`, K5-45), không mặc định bộ FT. */
    const fallback = allProgrammes().get(ct ?? '')?.skills
      ?? (ct ? PROGRAMME_TEMPLATES[ct as ProgrammeCode]?.skills : null) ?? ENTRY_SKILLS;
    for (const skill of input.skills?.length ? input.skills : fallback) {
      conn.prepare('INSERT INTO class_skills (class_id, skill, sessions_per_week) VALUES (?,?,1)').run(id, skill);
    }
    writeAudit({ actorUserId: p.userId, action: 'class.create', entityType: 'class', entityId: id,
      entityLabel: code, after: input });
    return conn.prepare('SELECT * FROM classes WHERE id = ?').get(id);
  });
}

export type TaoLopInput = {
  branchId: number; chuongTrinh: string; loTrinh?: string | null; so: string;
  startPeriodId?: number | null; slots?: SlotPhanCong[]; previousClassId?: number | null; note?: string | null;
};

/** Một dòng đã qua kiểm — đủ để ghi. */
type DongDaKiem = { dong: number; input: TaoLopInput; ct: string; loTrinh: string | null; code: string; tuanBatDau: string | null; slots: SlotPhanCong[] };

/** Lỗi 400 của hàm kiểm dùng chung (`docSlots`, `kiemTruocPhanCong`) thành câu lỗi của dòng; lỗi khác ném tiếp. */
function loiCua(e: unknown): string {
  if (e instanceof HttpError && e.status === 400) return e.message;
  throw e;
}

/**
 * KIỂM MỘT DÒNG tạo lớp — thuần kiểm, không ghi. Trả lỗi theo ô của dòng (không ném) để lưới gắn đúng chỗ; lỗi quyền KHÔNG ở đây
 * (`taoLopHangLoat` kiểm quyền cả lô trước). Trùng mã với DB kiểm ở đây; trùng giữa các dòng kiểm ở `taoLopHangLoat`.
 */
export function kiemDongTaoLop(input: TaoLopInput, dong: number): { ok: DongDaKiem } | { loi: LoiDong[] } {
  const conn = db();
  const loi: LoiDong[] = [];
  const branch = Number.isInteger(input.branchId) ? conn.prepare('SELECT * FROM branches WHERE id = ?').get(input.branchId) as any : null;
  if (!branch) loi.push({ dong, truong: 'branchId', loi: 'Chọn chi nhánh.' });
  const ct = programmeOf(String(input.chuongTrinh ?? ''));
  const prog = ct ? allProgrammes().get(ct) : null;
  if (!ct || !prog) return { loi: [...loi, { dong, truong: 'chuongTrinh', loi: 'Chọn chương trình của lớp.' }] };
  if (!prog.active) return { loi: [...loi, { dong, truong: 'chuongTrinh', loi: `Chương trình ${ct} đã ngừng dùng — chọn chương trình khác.` }] };
  if (ct === 'PREFOU' && !CHO_TAO_PRE_FOU) loi.push({ dong, truong: 'chuongTrinh', loi: 'Lớp Pre FOU chưa mở — sẽ mở cùng đợt cập nhật hệ môn học.' });
  const loTrinh = ct === 'FT' ? String(input.loTrinh ?? '') : null;
  if (ct === 'FT' && !activeRouteCodes().includes(loTrinh!)) loi.push({ dong, truong: 'loTrinh', loi: 'Chọn lộ trình LT1, LT2, LT3 hoặc RF.' });
  const loiSo = kiemSoLop(String(input.so ?? ''));
  if (loiSo) loi.push({ dong, truong: 'so', loi: loiSo });
  if (ct !== 'FT' && !input.startPeriodId) loi.push({ dong, truong: 'tuan', loi: prog.lapMoiTuan === 0 ? 'Chọn tuần khai giảng.' : `Chọn tuần khai giảng — mốc ${prog.lapMoiTuan ? 'Checkpoint' : 'Progress/Final Test'} đếm từ tuần này.` });
  /* Lớp thường: ngày khai giảng = thứ Hai của tuần khai giảng (mốc Giữa/Cuối khoá đếm từ đây). */
  const tuan = input.startPeriodId ? periodById(input.startPeriodId) : null;
  if (input.startPeriodId && !tuan) loi.push({ dong, truong: 'tuan', loi: 'Tuần khai giảng không hợp lệ.' });
  let slots: SlotPhanCong[] = [];
  try {
    slots = moRongPhanCong(ct, prog.skills, docSlots(input.slots));   // Pre FOU: GVCN tự nhận ô Tổng hợp (T56)
    if (branch) kiemTruocPhanCong(null, branch.id, ct, prog.skills, slots);
  } catch (e) { loi.push({ dong, truong: 'slots', loi: loiCua(e) }); }
  if (loi.length || !branch) return { loi };
  const code = ghepMaLop(branch.code, ct, loTrinh, String(input.so));
  if (conn.prepare(`SELECT id FROM classes WHERE ${khoaMaLopSql()} = ?`).get(chuanHoaMaLop(code))) {
    return { loi: [{ dong, truong: 'so', loi: `Đã có lớp ${code}.` }] };
  }
  return { ok: { dong, input, ct, loTrinh, code, tuanBatDau: tuan?.week_start ?? null, slots } };
}

/** GHI một dòng đã kiểm — gọi TRONG `tx`. */
function ghiDongTaoLop(p: Principal, d: DongDaKiem): { dong: number; id: number; code: string } {
  const lop = createClass(p, {
    code: d.code, branchId: d.input.branchId, kind: d.ct, route: d.loTrinh as Route | null, isFastTrack: d.ct === 'FT',
    startDate: d.tuanBatDau, startPeriodId: d.input.startPeriodId ?? null,
    previousClassId: d.input.previousClassId ?? null, note: d.input.note ?? null,
  }) as any;
  /* OV-15g: phân công lúc tạo lớp vào Lịch sử thay đổi của lớp (cùng dạng `truoc` / `sau` với Phân công GV). */
  if (d.slots.length) ghiPhanCong(p, lop.id, d.slots, demoToday(), { via: 'tao_lop', truoc: [], sau: d.slots.map((x) => `${x.isCore ? 'GVCN' : x.skill}:${x.userId}`).sort() });
  return { dong: d.dong, id: lop.id as number, code: d.code };
}

export type DongTaoLop = TaoLopInput & { dong: number };
export type KetQuaTaoLopHangLoat =
  | { ok: true; lop: { dong: number; id: number; code: string }[] }
  | { ok: false; loi: LoiDong[]; xemTruoc: { dong: number; code: string | null }[]; dryRun?: true };

/**
 * PR-QU (C): TẠO NHIỀU LỚP MỘT LẦN — tất cả hoặc không gì. Thứ tự (không bao giờ đảo):
 *   1. Lô hợp lệ (1–30 dòng) → kiểm QUYỀN từng dòng theo chi nhánh của dòng (`duocTaoLop`; + `phanCongGvDuoc` nếu dòng có phân công) —
 *      một dòng ngoài quyền thì 403 cả lô. Quyền kiểm TRƯỚC khi tra khoá: người khác gửi lại đúng khoá không đọc được kết quả cũ.
 *   2. Khoá idempotency `bulkclass:{người gửi}:{khoá}` đã có → trả đúng kết quả cũ, không tạo thêm (bấm đúp, thử lại sau mất mạng).
 *   3. Kiểm từng dòng (`kiemDongTaoLop`) + trùng mã GIỮA các dòng. Có lỗi, hoặc `dryRun` → trả lỗi từng dòng + mã xem trước, không ghi.
 *   4. Ghi mọi dòng trong MỘT giao dịch; lỗi giữa chừng → cuộn lại hết.
 */
export function taoLopHangLoat(p: Principal, input: { rows: unknown; idempotencyKey?: string | null; dryRun?: boolean; /** S3 L34: ô "Tạo việc" (mặc định TẮT). */ taoViec?: unknown },
  /** Chỉ phép kiểm: chạy sau khi ghi mỗi dòng (giả lập lỗi giữa giao dịch). */
  sauMoiDong?: (i: number) => void): KetQuaTaoLopHangLoat {
  const raw = input.rows;
  if (!Array.isArray(raw) || raw.length === 0) throw badRequest('Chưa có dòng nào để tạo lớp.');
  if (raw.length > TOI_DA_DONG_TAO_LOP) throw loiHttp(400, 'Tối đa {TOI_DA_DONG_TAO_LOP} lớp một lần.', { TOI_DA_DONG_TAO_LOP });
  const rows: DongTaoLop[] = raw.map((r: any, i) => ({
    ...(r && typeof r === 'object' ? r : {}), dong: i + 1, branchId: Number(r?.branchId),
    startPeriodId: r?.startPeriodId == null || r?.startPeriodId === '' ? null : Number(r.startPeriodId),
    previousClassId: r?.previousClassId == null ? null : Number(r.previousClassId),
  }));
  for (const r of rows) {
    if (!duocTaoLop(p, r.branchId)) require_(p, PERMISSIONS.CLASS_CREATE, { branchId: r.branchId }, `Dòng ${r.dong}: bạn không có quyền tạo lớp ở chi nhánh này.`);
    if (Array.isArray(r.slots) && r.slots.length && !phanCongGvDuoc(p, { branchId: r.branchId })) {
      require_(p, PERMISSIONS.CLASS_ASSIGN, { branchId: r.branchId }, `Dòng ${r.dong}: bạn không có quyền phân công giáo viên ở chi nhánh này.`);
    }
  }
  const conn = db();
  /* Lớp trước (nối từ Chuyển lớp / Cuối khoá): phải ở chi nhánh người này tạo lớp được — nối lớp nơi khác thì lớp đó thành "đã có lớp học tiếp", không xoá được. */
  for (const id of new Set(rows.map((r) => r.previousClassId).filter((x) => x != null))) {
    const truoc = conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(Number.isInteger(id) ? id : -1) as any;
    if (!truoc) throw notFound('Không tìm thấy lớp');
    if (!duocTaoLop(p, truoc.branch_id)) require_(p, PERMISSIONS.CLASS_CREATE, { branchId: truoc.branch_id });
  }
  const k = input.idempotencyKey ? String(input.idempotencyKey).trim().slice(0, 100) : '';
  const key = k && !input.dryRun ? `bulkclass:${p.userId}:${k}` : null;
  const daGhi = () => (key ? (conn.prepare('SELECT value FROM demo_config WHERE key = ?').get(key) as any) : null);
  const seen = daGhi();
  if (seen) return JSON.parse(seen.value) as KetQuaTaoLopHangLoat;

  const loi: LoiDong[] = [];
  const ok: DongDaKiem[] = [];
  const xemTruoc: { dong: number; code: string | null }[] = [];
  const maTrongLo = new Map<string, number>();
  for (const r of rows) {
    const kq = kiemDongTaoLop(r, r.dong);
    if ('loi' in kq) { loi.push(...kq.loi); xemTruoc.push({ dong: r.dong, code: null }); continue; }
    xemTruoc.push({ dong: r.dong, code: kq.ok.code });
    const khoa = chuanHoaMaLop(kq.ok.code);
    const truoc = maTrongLo.get(khoa);
    if (truoc) { loi.push({ dong: r.dong, truong: 'so', loi: `Trùng tên ${kq.ok.code} với dòng ${truoc}.` }); continue; }
    maTrongLo.set(khoa, r.dong);
    ok.push(kq.ok);
  }
  if (loi.length || input.dryRun) return { ok: false, loi, xemTruoc, ...(input.dryRun ? { dryRun: true as const } : {}) };

  return tx((): KetQuaTaoLopHangLoat => {
    /* Đọc lại khoá TRONG giao dịch (đã giữ khoá ghi): hai lời gọi song song cùng khoá — lời gọi sau thấy kết quả của lời gọi trước. */
    const vuaGhi = daGhi();
    if (vuaGhi) return JSON.parse(vuaGhi.value) as KetQuaTaoLopHangLoat;
    const lop = ok.map((d, i) => { const r = ghiDongTaoLop(p, d); sauMoiDong?.(i); return r; });
    /* S3 L34: lớp mới → việc GV · BPXL nhận thông tin (ô "Tạo việc") hoặc chỉ chuông. ponytail: vài câu mỗi lớp — lô tạo lớp ≤ TOI_DA_DONG_TAO_LOP, hiếm. */
    const tao = docTaoViec('lop_moi', input.taoViec);
    tuyenLeLopMoi(p, tao, ok.map((d, i) => ({ id: lop[i].id, code: lop[i].code, cn: d.input.branchId ?? null, tuan: d.tuanBatDau })));
    const out: KetQuaTaoLopHangLoat = { ok: true, lop };
    if (lop.length > 1) {
      writeAudit({ actorUserId: p.userId, action: 'class.bulk_create', entityType: 'class', entityLabel: `${lop.length} lớp`,
        after: { codes: lop.map((l) => l.code) } });
    }
    if (key) {
      donKhoaGuiCu(conn, nowIso());
      conn.prepare('INSERT OR REPLACE INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(key, JSON.stringify(out), nowIso());
    }
    return out;
  });
}

/**
 * PR-SO (04/10): khoá chống gửi trùng của Thêm HV (`intake:*`), Tạo lớp hàng loạt (`bulkclass:*`) và Sửa cả lớp (`suacalop:*`, PR-SL) chỉ cần sống qua lần bấm lại — dọn
 * khoá cũ hơn 7 ngày ngay trước khi ghi khoá mới, để `demo_config` không phình mãi. Khoá cấu hình khác không đụng.
 */
export function donKhoaGuiCu(conn: any, now: string): void {
  const moc = new Date(Date.parse(now) - 7 * 864e5).toISOString();
  conn.prepare(`DELETE FROM demo_config WHERE (key LIKE 'bulkclass:%' OR key LIKE 'intake:%' OR key LIKE 'suacalop:%' OR key LIKE 'xephl:%') AND updated_at < ?`).run(moc);
}

/**
 * YC-1/T5/L4: TẠO LỚP = MỘT lệnh, MỘT giao dịch (lớp + phân công). Tên lớp do máy ghép `{CN} {ký hiệu} {số}` (T1); kiểm tên + ba
 * luật phân công TRƯỚC, sai thì không ghi gì — không còn "lớp tàng hình" không ai phụ trách. Thiếu phân công vẫn tạo được (L4).
 * PR-QU: một lớp = lô một dòng của `taoLopHangLoat` (một đường kiểm, một đường ghi); lỗi dòng → 400 với câu lỗi đầu tiên như cũ.
 */
export function taoLopVaPhanCong(p: Principal, input: TaoLopInput & { idempotencyKey?: string | null; taoViec?: unknown }): { id: number; code: string } {
  const r = taoLopHangLoat(p, { rows: [input], idempotencyKey: input.idempotencyKey ?? null, taoViec: input.taoViec });
  if (!r.ok) throw badRequest(r.loi[0]?.loi ?? 'Không tạo được lớp.');
  return { id: r.lop[0].id, code: r.lop[0].code };
}
