import { db, ghiGop, tx } from '../db.ts';
import {
  ATTEMPT_KIND_SHORT, MA_CHUONG_TRINH_MOI, MON_GOP, MT_TOI_DA, PERMISSIONS, QUYEN_SUY_RA_GV, RATIO_PASS_THRESHOLD, ROUTES as BUILTIN_ROUTES, ROUTE_NAME, docLichMt,
  khoaMonNhap, laChuongTrinhGoc, SO_BAI_GOC, laNgay, lichMtGoc, lyDoCamVai, laMonRieng, maMonRieng, nhanBaiThuong, programmeOf, docBaiTest, dsBai, ghiBaiTest, hangLuot, type BaiTest,
} from '../../../shared/domain/index.ts';
import { createHash } from 'node:crypto';
import { badRequest, canXacNhan, chuTuDo, forbidden, loi, notFound, nowIso } from '../util.ts';
import { clearScoringModeCache } from '../fasttrack/skillSchedule.ts';
import { can, require_, type Principal } from '../permissions.ts';
import { writeAudit } from './audit.ts';
import { xemDuocBangQuyDoi } from './bangQuyDoi.ts';
import { apDoiMon, keHoachDoiMon } from './doiMonCt.ts';
import { demoToday } from '../demoConfig.ts';
import { allProgrammes } from '../normal/regular.ts';
import { loadBundle } from '../fasttrack/attempts.ts';
import { attemptsNewestFirst, evaluateAttemptRow, hvSosHienTai } from '../worklist/danhGia.ts';
import { apChoLopDangChay, chupLopChuaCo, kieuMoc, voiHoanTacCt, type CauHinhCt, type NhomO } from './apChuongTrinh.ts';

/** QTV2-CAU-HINH (chủ SP 11/11: "chỉ vai Quản trị sửa, QL xem") — Quản lý XEM cấu hình (chương trình, lộ trình, chi nhánh); mọi đường sửa giữ `ADMIN_CONFIG`. */
const xemCauHinh = (p: Principal, cau: string) => { if (!xemDuocBangQuyDoi(p)) throw forbidden(cau); };

/**
 * CẤU HÌNH HỆ THỐNG — mục 7.3: Quản trị hệ thống SỬA lộ trình và chương trình.
 *
 * LỘ TRÌNH FT không thêm mã mới (K1-48): lịch MT và kỳ vọng gắn với LT1 / LT2 / RF. CHƯƠNG TRÌNH thì thêm được từ OV-6b2 (bỏ K1-48 cho
 * chương trình): mã mới chấm đúng/tổng, môn chọn từ danh sách cố định, số tuần (Progress / Final) hoặc liên tục (Checkpoint mỗi n tuần) —
 * tên lớp `{CN} {MÃ} {số}`; luật riêng FOU / BE / ELE / FT không áp cho mã mới.
 *
 * ĐIỀU KHÔNG CHO PHÉP: XOÁ một lộ trình hay loại lớp đang có lớp/học viên dùng. Xoá nó thì
 * mọi lớp cũ mất chỗ tựa, và lịch sử đọc lại thành vô nghĩa. Thay vào đó là NGỪNG DÙNG:
 * biến mất khỏi các ô chọn khi tạo mới, nhưng lớp cũ vẫn đọc được.
 */

const KHONG_THEM_MA = 'Không thêm lộ trình mới ở đây — lịch MT và kỳ vọng đang gắn với LT1, LT2, LT3, RF.';
/** OV-6b1: lỗi 400 gắn đúng ô của panel sửa (`details.o`: ten · so-tuan · moc · nguong) — web hiện dưới ô, giữ chữ đã gõ. */
const loiO = (o: string, m: string) => badRequest(m, { o });

/* ------------------------------------------------------------------ lộ trình */

/** `includeInactive` = bản Quản trị: cả mã đã ngừng, kèm `inUse`. Bản chọn (`/ref/routes`) không có `inUse` (PR-Dọn, quét #10).
 *  `demSo` = kèm số "đang dùng" (lộ quy mô): chỉ Quản trị — Quản lý xem cấu hình không thấy (QTV2-CAU-HINH, PTA chốt 11/11). */
export function listRoutes(includeInactive = false, demSo = includeInactive) {
  const conn = db();
  const rows = conn
    .prepare(`SELECT * FROM routes ${includeInactive ? '' : "WHERE status = 'active'"} ORDER BY seq, code`)
    .all() as any[];
  return rows.map((r) => ({
    code: r.code, name: r.name, note: r.note, seq: r.seq, status: r.status,
    /* OV-6b1: tuần học của từng MT — Quản trị sửa, chép vào lớp FT lúc tạo. */
    lichMt: docLichMt(r.lich_mt) ?? lichMtGoc(r.code),
    /* Đang có bao nhiêu lộ trình học viên dùng mã này — con số quyết định có ngừng được không. */
    ...(demSo ? {
      inUse: (conn.prepare('SELECT COUNT(*) n FROM learning_cycles WHERE route = ?').get(r.code) as any).n
        + (conn.prepare('SELECT COUNT(*) n FROM classes WHERE route = ?').get(r.code) as any).n,
      lopDangChay: (conn.prepare("SELECT COUNT(*) n FROM classes WHERE is_fast_track = 1 AND route = ? AND status = 'active'").get(r.code) as any).n,
    } : {}),
  }));
}

export function saveRoute(p: Principal, input: {
  code: string; name: string; note?: string | null; seq?: number; status?: string;
  /** OV-6b1: tuần học của MT1, MT2… (tăng dần, 1–104, tối đa MT8). Bỏ trống = giữ lịch đang có. */
  lichMt?: unknown;
}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được lộ trình.');
  const conn = db();
  const code = String(input.code ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,12}$/.test(code)) throw badRequest('Mã lộ trình dùng chữ in hoa, số và gạch ngang, 2–12 ký tự.');
  const name = String(input.name ?? '').trim();
  if (!name) throw loiO('ten', 'Đặt tên cho lộ trình.');
  const status = input.status === 'inactive' ? 'inactive' : 'active';

  const had = conn.prepare('SELECT * FROM routes WHERE code = ?').get(code) as any;
  if (!had) throw badRequest(KHONG_THEM_MA);
  const lichMt = input.lichMt === undefined ? had.lich_mt : JSON.stringify(kiemLichMt(input.lichMt));
  /* Ngừng dùng thì được; XOÁ thì không — xem chú thích đầu file. Tuần MT mới chỉ áp lớp FT mở sau (lớp đang chạy giữ `classes.lich_mt`). */
  conn.prepare('UPDATE routes SET name=?, note=?, seq=?, status=?, lich_mt=? WHERE code=?')
    .run(name, input.note ?? null, input.seq ?? had.seq, status, lichMt, code);
  writeAudit({
    actorUserId: p.userId, action: 'route_updated',
    entityType: 'routes', entityLabel: code, before: { lichMt: had.lich_mt }, after: { name, status, lichMt },
  });
  return { ok: true };
}

/** Tuần MT của lộ trình: 1–MT8 mốc, số nguyên 1–104, tăng dần. */
function kiemLichMt(v: unknown): number[] {
  if (!Array.isArray(v) || !v.length) throw loiO('moc', 'Cần ít nhất một Mock Test.');
  if (v.length > MT_TOI_DA) throw loiO('moc', `Tối đa MT${MT_TOI_DA}.`);
  const ds = v.map(Number);
  if (ds.some((w) => !Number.isInteger(w) || w < 1 || w > 104)) throw loiO('moc', 'Tuần học của Mock Test là số nguyên từ 1 đến 104.');
  if (ds.some((w, i) => i > 0 && w <= ds[i - 1])) throw loiO('moc', 'Tuần Mock Test phải tăng dần (MT sau ở tuần sau MT trước).');
  return ds;
}

/* ------------------------------------------------------------------ chương trình */

export function listProgrammes(p: Principal) {
  xemCauHinh(p, 'Chỉ Quản trị hệ thống và Head xem được cấu hình chương trình.');
  /* Số lớp (lộ quy mô, PR-Dọn quét #10) chỉ ở bản Quản trị; Quản lý xem cấu hình không có. */
  const laQt = can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true });
  const conn = db();
  const dau = new Map(laQt ? (conn.prepare(CAU_DAU).all() as any[]).map((r) => [r.code as string, bamDau(r)]) : []);
  return (conn.prepare('SELECT * FROM programmes ORDER BY code').all() as any[]).map((r) => ({
    code: r.code, name: r.name, weeks: r.weeks, scoringMode: r.scoring_mode, status: r.status,
    skills: (conn.prepare('SELECT skill FROM programme_skills WHERE programme_code = ? ORDER BY seq')
      .all(r.code) as any[]).map((x) => x.skill),
    checkpoints: (conn.prepare('SELECT kind, study_week FROM programme_checkpoints WHERE programme_code = ? ORDER BY study_week')
      .all(r.code) as any[]).map((x) => ({ kind: x.kind, studyWeek: x.study_week })),
    /* OV-6b1: đạt từ (%) — chỉ chương trình đúng/tổng. */
    nguongDat: r.scoring_mode === 'ratio' ? Math.round((r.nguong_dat ?? RATIO_PASS_THRESHOLD) * 1000) / 10 : null,   // 0.725 → 72.5
    /* OV-6b2: liên tục — Checkpoint mỗi n tuần; `goc` = chương trình có sẵn trong mã (môn, cách chấm khoá); `coLop` = đã có lớp (môn khoá, mã không đổi). */
    ...baiCuaCt(conn, r),
    lapMoiTuan: r.lap_moi_tuan ?? null, ...(r.lap_moi_tuan === 0 ? { baoCaoPhTu: r.bao_cao_ph_tu ?? null } : {}), goc: laChuongTrinhGoc(r.code),
    /* MON-CT-1311: Môn khoá (FT, Pre FOU) → lý do hiện tại ô; null = Quản trị sửa được. */
    khoaMon: lyDoKhoaMon(r.code, r.scoring_mode),
    ...(laQt ? {
      dau: dau.get(r.code),
      coLop: !!conn.prepare('SELECT 1 FROM classes WHERE programme_code = ? LIMIT 1').get(r.code),
      /* Chỉ lớp ĐANG CHẠY — lớp đã kết thúc không còn chịu ảnh hưởng gì của cấu hình. */
      lopDangChay: (conn.prepare("SELECT COUNT(*) n FROM classes WHERE programme_code = ? AND status = 'active'").get(r.code) as any).n,
    } : {}),
  }));
}

/** Dấu bản của một chương trình: mọi ô màn Quản trị gửi lại khi lưu. Lệch = người khác vừa sửa. */
const CAU_DAU = `SELECT code, name, weeks, status, nguong_dat, lap_moi_tuan, bao_cao_ph_tu, bai_test, (SELECT json_group_array(kind || study_week) FROM (SELECT kind, study_week FROM programme_checkpoints WHERE programme_code = p.code ORDER BY kind)) moc,
  (SELECT json_group_array(skill) FROM (SELECT skill FROM programme_skills WHERE programme_code = p.code ORDER BY seq, skill)) mon FROM programmes p`;
const bamDau = (r: unknown): string => createHash('sha1').update(JSON.stringify(r ?? null)).digest('hex').slice(0, 16);
const dauCt = (conn: any, code: string): string => bamDau(conn.prepare(`${CAU_DAU} WHERE code = ?`).get(code));

/**
 * SỬA CHƯƠNG TRÌNH — không thêm mã mới (K1-48).
 *
 * Cách chấm (`scoring_mode`) CỐ Ý KHOÁ — đổi nó là đổi ý nghĩa của MỌI điểm đã nhập từ trước.
 * MON-CT-1311 (chủ SP 13/11): Môn sửa được ở MỌI chương trình lớp thường, kể cả gốc và đang có lớp (`apDoiMon`: lớp mở sau + bài Test chưa ghi đổi,
 * bài đã ghi giữ bộ cũ). FT (band) giữ L · R · W1 · W2 · S; Pre FOU một ô Tổng hợp (PF6 — GVCN dạy luôn, Case / phân công một ô) khoá.
 *
 * Tên, số tuần, các bài Test và "Đạt từ" (OV-6b1) thì sửa được. Đợt 50b-2: `apCho` 'sau' (mặc định) chỉ áp cho lớp tạo sau khi lưu, lớp đang học giữ bản chụp
 * lúc tạo; 'chay' đổi cả bản chụp và bài chưa có điểm của mọi lớp đang chạy (`apChuongTrinh.ts`). Lỗi gắn đúng ô (`details.o`), kiểm hết TRƯỚC khi ghi. Trả `dao` để Hoàn tác.
 */
export function saveProgramme(p: Principal, input: {
  code: string; name: string; weeks?: number | null;
  progressWeek?: number | null; finalWeek?: number | null;
  /** OV-6b1: đạt từ, phần trăm 1–100 (chỉ chương trình đúng/tổng). Bỏ trống = giữ. */
  nguongDat?: number | null;
  status?: string;
  /** OV-6b2: "+ Chương trình" — tạo mã mới (mã đã có → 400). Không có = sửa mã đã có. */
  taoMoi?: boolean;
  /** OV-6b2 + MON-CT-1311: môn (chọn từ `MON_CHON`, theo thứ tự) — mọi chương trình lớp thường trừ Pre FOU. Không gửi = giữ. Đợt 50a: không có Test thì nhận cả tên tự đặt, trống = 0 môn. */
  skills?: unknown;
  /** OV-6b2: liên tục (`weeks` trống) — Checkpoint mỗi n tuần (1–52). Đợt 50a: 0 = không có Test (`weeks` có hoặc trống), Đạt từ luôn 0. */
  lapMoiTuan?: number | null;
  /** Đợt 50a: Báo cáo PH mỗi tháng — chỉ chương trình không có Test; bật = tính từ hôm nay (gửi ngày = từ ngày đó), tắt = giữ mọi chữ đã viết. Không gửi = giữ. */
  baoCaoPh?: boolean | string;
  /** Đợt 50b: bài Test của chương trình có số tuần — `[{ ten, tuan }]`, bài muộn nhất là bài cuối. Không gửi = giữ. Sửa thì kèm `k`, `so` của bài đang có (thiếu: nhận theo tên). */
  bai?: unknown;
  /** Đợt 50b: tên chuỗi bài lặp ("Unit Test" → "Unit Test 1"); trống = "Checkpoint". Không gửi = giữ. */
  tenLap?: unknown;
  /** Đợt 50b-2: 'sau' = Lớp mở sau (mặc định) · 'chay' = cả lớp đang chạy. */
  apCho?: unknown;
  /** Đợt 50b-2: hộp đang sửa (`so-tuan` · `moc` · `nguong`): áp cả ô này cho lớp đang chạy dù chương trình không đổi (lần trước chỉ áp lớp mở sau). */
  o?: unknown;
  /** Dấu bản lúc mở ô (`listProgrammes`). Có gửi mà lệch → 409: màn gửi lại cả dòng, lưu tiếp là đè bản người khác vừa lưu. */
  dau?: unknown;
}): { ok: true; dao?: number; lop?: number; dau?: string } {
  const dauCu = input.taoMoi || input.dau == null ? null : String(input.dau);
  const kq = luuChuongTrinh(p, input, () => {
    if (dauCu !== null && dauCt(db(), String(input.code ?? '').trim().toUpperCase()) !== dauCu) throw loi(409, 'Chương trình vừa được người khác sửa, tải lại rồi sửa tiếp.');
  });
  return dauCu === null ? kq : { ...kq, dau: dauCt(db(), String(input.code).trim().toUpperCase()) };
}
function luuChuongTrinh(p: Principal, input: Parameters<typeof saveProgramme>[1], kiemDau: () => void): { ok: true; dao?: number; lop?: number } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được chương trình.');
  const conn = db();
  const code = String(input.code ?? '').trim().toUpperCase();
  if (input.taoMoi) {
    if (!MA_CHUONG_TRINH_MOI.test(code)) throw loiO('ma', 'Mã 2–6 ký tự: chữ in hoa và số, bắt đầu bằng chữ (vd PET).');
    if (programmeOf(code) !== code) throw loiO('ma', `${code} là mã cũ của ${programmeOf(code)} — chọn mã khác.`);   // OV-11b (QT-10f)
    if (conn.prepare('SELECT 1 FROM programmes WHERE code = ?').get(code)) throw loiO('ma', `Đã có chương trình ${code}.`);
    return taoChuongTrinh(p, code, input);
  }
  if (!/^[A-Z0-9-]{2,12}$/.test(code)) throw badRequest('Mã chương trình dùng chữ in hoa, số và gạch ngang, 2–12 ký tự.');
  const name = String(input.name ?? '').trim();
  if (!name) throw loiO('ten', 'Đặt tên cho chương trình.');

  const had = conn.prepare('SELECT * FROM programmes WHERE code = ?').get(code) as any;
  if (!had) throw badRequest('Không có chương trình này — thêm mới bằng "+ Chương trình".');
  kiemDau();
  /* OV-11b (QT-7, "Sửa sau khi lưu" 13/10): chương trình Quản trị tạo, chưa có lớp nào → sửa như lúc tạo (thêm / bỏ Progress, Số tuần ↔ Liên tục). */
  if (!laChuongTrinhGoc(code) && !conn.prepare('SELECT 1 FROM classes WHERE programme_code = ? LIMIT 1').get(code)) return taoChuongTrinh(p, code, input, had);
  /* Cách chấm không đổi sau khi tạo (đổi là đổi ý nghĩa mọi điểm đã nhập). Môn: MON-CT-1311 — `monSuaDuoc`. */
  const scoring = had.scoring_mode;
  const khongTest = had.lap_moi_tuan === 0;
  if (![undefined, null, 'sau', 'chay'].includes(input.apCho as any)) throw badRequest('Yêu cầu không hợp lệ');
  const chay = input.apCho === 'chay';
  if (chay && scoring !== 'ratio') throw badRequest('Yêu cầu không hợp lệ');   // FT theo lộ trình, không có gì để áp
  /* Đợt 50b-2 (chốt 26/12): đổi kiểu Mốc Test khi đã có lớp chỉ áp cho lớp mở sau. */
  const kieu = kieuMoc(had.lap_moi_tuan), kieuMoi = kieuMocVao(input, kieu);
  if (kieuMoi !== kieu) {
    if (scoring !== 'ratio' || laChuongTrinhGoc(code)) throw loiO('moc', 'Chương trình có sẵn giữ kiểu Mốc Test.');
    if (chay) throw loiO('moc', 'Đổi kiểu Mốc Test chỉ áp cho lớp mở sau.');
    return taoChuongTrinh(p, code, input, had, true);
  }
  const doiMon = input.skills === undefined ? null : kiemMonSua(conn, code, scoring, input.skills, khongTest);
  if (doiMon && chay) throw loiO('mon', 'Đổi Môn áp cho mọi lớp, lưu riêng với ô khác.');
  /* OV-6b2: liên tục giữ liên tục (không số tuần) — chỉ đổi "mỗi n tuần". */
  const lap = had.lap_moi_tuan == null ? null : khongTest ? 0 : input.lapMoiTuan == null ? had.lap_moi_tuan : kiemLap(input.lapMoiTuan);
  if (lap !== null) input = { ...input, weeks: khongTest ? (input.weeks === undefined ? had.weeks : input.weeks) : null, progressWeek: null, finalWeek: null };
  const weeks = input.weeks === null || input.weeks === undefined ? null : Number(input.weeks);
  if (weeks !== null && (!Number.isInteger(weeks) || weeks < 1 || weeks > 104)) {
    throw loiO('so-tuan', 'Số tuần phải là số nguyên từ 1 đến 104, hoặc để trống nếu khoá không cố định.');
  }
  const bcPhTu = kiemBaoCaoPh(input.baoCaoPh, khongTest, had);
  const status = input.status === 'inactive' ? 'inactive' : 'active';
  /* Tuần Cuối khoá bỏ trống = số tuần. Chương trình không có bài Giữa khoá (Pre FOU) không nhận tuần Giữa khoá;
     chương trình có thì bắt buộc — bỏ trống là xoá mất mốc mà màn này không thêm lại được. */
  const cu = cauHinhCt(conn, had);
  const coGiuaKhoa = cu.bai.some((b) => b.k === 'progress');
  const theoBai = input.bai != null;   // Đợt 50b-2: gửi cả danh sách bài; không gửi thì hai ô tuần như trước, bài khác giữ
  const finalWeek = theoBai ? null : input.finalWeek || weeks;
  const progressWeek = theoBai ? null : input.progressWeek || null;
  if (theoBai && (weeks === null || khongTest)) throw loiO('moc', 'Đặt bài Test cần chương trình có Test và có số tuần.');
  if (progressWeek && !coGiuaKhoa) throw loiO('moc', 'Chương trình này không có bài Progress Test.');
  if (!theoBai && weeks !== null && !khongTest && coGiuaKhoa && !progressWeek) throw loiO('moc', 'Chọn tuần Progress Test.');
  /* Hai mốc kiểm tra chỉ có nghĩa với khoá có số tuần cố định. */
  if (weeks !== null && finalWeek) {
    for (const [kind, w] of [['progress', progressWeek], ['final', finalWeek]] as const) {
      if (!w) continue;
      const n = Number(w);
      if (!Number.isInteger(n) || n < 1 || n > weeks) throw loiO('moc', `Tuần ${nhanBaiThuong(kind)} phải nằm trong 1–${weeks}.`);
    }
  }
  if (progressWeek && finalWeek && Number(progressWeek) >= Number(finalWeek)) throw loiO('moc', 'Progress Test phải ở trước Final Test.');
  const bai = weeks === null || khongTest ? [] : kiemBai(theoBai ? input.bai : cu.bai.map((b) => (b.k === 'final' ? { ...b, tuan: Number(finalWeek) } : b.k === 'progress' ? { ...b, tuan: Number(progressWeek) } : b)), weeks,
    { cu: cu.bai, dung: soBaiDaDung(conn, code), goc: laChuongTrinhGoc(code) });
  if (input.tenLap != null && !lap) throw loiO('moc', 'Tên bài lặp chỉ dùng cho Mốc Test lặp mỗi n tuần.');
  const tenLap = lap ? (input.tenLap === undefined ? cu.tenLap : kiemTenLap(input.tenLap)) : null;
  let nguong: number | null = had.nguong_dat ?? null;
  if (scoring === 'ratio' && !khongTest && input.nguongDat !== undefined && input.nguongDat !== null) {
    nguong = kiemNguong(input.nguongDat);
  }
  /* Có lớp đang học → HỎI trước (RKC: hộp xác nhận chung), nêu đúng hậu quả — sau khi mọi ô đã kiểm. Chỉ đổi thứ tự thì không hỏi. */
  if (doiMon) hoiDoiMon(conn, code, doiMon);

  const moi: CauHinhCt = { weeks, lap, nguong, bai, tenLap }, baiTest = ghiBaiTest(bai, tenLap);
  const doiMoc = baiTest !== (had.bai_test ?? null) || lap !== cu.lap || chuBai(bai) !== chuBai(cu.bai), doiDai = weeks !== (had.weeks ?? null);
  const nhom = new Set<NhomO>([...(doiDai ? ['so-tuan' as const] : []), ...(doiMoc ? ['moc' as const] : []), ...(nguong !== (had.nguong_dat ?? null) ? ['nguong' as const] : []),
    ...(['so-tuan', 'moc', 'nguong'] as const).filter((x) => x === input.o)]);
  const luu = () => {
    const conn = db();   // kết nối của giao dịch gộp
    kiemDau();   // hai người bấm Lưu cùng lúc: người sau thấy bản người trước ở đây
    /*
     * Cách chấm quyết định hạn chấm của từng môn, và câu trả lời đó được nhớ lại theo lớp
     * để danh sách không phải hỏi từng dòng. Sửa chương trình thì bỏ hết phần đã nhớ.
     */
    clearScoringModeCache();
    if (doiDai || doiMoc || chay) chupLopChuaCo(conn, code, cu);
    conn.prepare('UPDATE programmes SET name=?, weeks=?, scoring_mode=?, status=?, nguong_dat=?, lap_moi_tuan=?, bao_cao_ph_tu=?, bai_test=? WHERE code=?')
      .run(name, weeks, scoring, status, nguong, lap, bcPhTu, baiTest, code);
    const monCu = doiMon ? boMonHien(conn, code) : null;
    const kqMon = doiMon ? apDoiMon(conn, p, code, doiMon, demoToday()) : null;

    if (weeks !== null && !khongTest) ghiMoc(conn, code, bai);
    const lopAp = chay ? apChoLopDangChay(conn, p, code, moi, nhom) : 0;

    writeAudit({
      actorUserId: p.userId, action: 'programme_updated',
      entityType: 'programmes', entityLabel: code,
      before: { nguongDat: had.nguong_dat, lapMoiTuan: had.lap_moi_tuan, ...(doiDai ? { weeks: had.weeks } : {}), ...(doiMoc && cu.bai.length ? { bai: chuBai(cu.bai) } : {}), ...(cu.tenLap ? { tenLap: cu.tenLap } : {}), ...(bcPhTu !== (had.bao_cao_ph_tu ?? null) ? { baoCaoPhTu: had.bao_cao_ph_tu ?? null } : {}), ...(kqMon ? { mon: monCu } : {}) },
      after: { name, weeks, scoring, status, nguongDat: nguong, lapMoiTuan: lap, ...(doiMoc && bai.length ? { bai: chuBai(bai) } : {}), ...(tenLap ? { tenLap } : {}), ...(nhom.size ? { apCho: chay ? `Cả ${lopAp} lớp đang chạy` : 'Lớp mở sau' } : {}), ...(bcPhTu !== (had.bao_cao_ph_tu ?? null) ? { baoCaoPhTu: bcPhTu } : {}),
        ...(kqMon ? { mon: doiMon, lopDangChay: kqMon.lopDangChay, luotDoi: kqMon.luotDoi, luotGiu: kqMon.luotGiu, lopChonLaiGv: kqMon.lopChonLaiGv } : {}) },
    });
    return { ok: true as const, ...(chay ? { lop: lopAp } : {}) };
  };
  return doiMon ? tx(luu) : ghiGop(() => tx(() => voiHoanTacCt(db(), p, code, chay, luu)));   // Môn: Hoàn tác bằng lưu lại bộ cũ như trước
}
function kiemNguong(v: unknown): number {
  const pt = Number(v);
  if (!Number.isFinite(pt) || pt < 1 || pt > 100) throw loiO('nguong', 'Đạt từ là phần trăm từ 1 đến 100.');
  return Math.round(pt * 100) / 10000;   // 72.5 % → 0.725, không lệch số lẻ dấu phẩy động
}
/**
 * Đợt 80b câu 9 (N596): lưu mức "Đạt từ" này thì số "Đang SOS" thêm / bớt mấy HV. Không ghi gì: đúng lượt mới nhất của `hvSosHienTai`, chấm lại bằng cùng
 * `evaluateAttemptRow` với mức mới. Lớp đang chạy chỉ nhận khi `apCho` = 'chay' (như `apChoLopDangChay`); bài không thuộc lớp nào đọc thẳng mức của chương trình.
 */
export function xemTruocNguong(p: Principal, input: { code?: unknown; nguongDat?: unknown; apCho?: unknown }): { them: number; bot: number } {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được chương trình.');
  const nguong = kiemNguong(input.nguongDat), code = String(input.code ?? '').trim().toUpperCase(), chay = input.apCho === 'chay', conn = db();
  const ct = allProgrammes().get(code);
  if (ct?.scoringMode !== 'ratio') throw badRequest('Yêu cầu không hợp lệ');
  const lop = new Set(!chay ? [] : (conn.prepare(`SELECT id FROM classes WHERE programme_code = ? AND status = 'active' AND COALESCE(moc_lap, 1) != 0`).all(code) as any[]).map((r) => r.id as number));
  const em = new Set((conn.prepare(`SELECT DISTINCT a.student_id AS id FROM assessment_attempts a LEFT JOIN classes c ON c.id = a.class_id LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id
    WHERE a.status != 'cancelled' AND CASE WHEN a.class_id IS NULL THEN cy.programme_code ELSE c.programme_code END = ?`).all(code) as any[]).map((r) => r.id as number));
  const nay = hvSosHienTai(p, null, demoToday(), em).luotHv;
  const id = new Set([...nay.values()].map((x) => x.attemptId));
  const luot = [...attemptsNewestFirst([...nay.keys()]).values()].flat()
    .filter((a) => id.has(a.id) && (a.class_id == null ? a.cy_programme_code === code : lop.has(a.class_id)));
  const goi = loadBundle(luot.map((a) => a.id as number), { boCase: true }), ctr = allProgrammes();
  const ra = { them: 0, bot: 0 };
  for (const a of luot) {
    const truoc = (nay.get(a.student_id)!.sosLevel ?? 0) > 0, sau = (evaluateAttemptRow({ ...a, class_id: a.class_id ?? -1, programme_code: code, lop_nguong_dat: nguong }, goi, ctr).sosLevel ?? 0) > 0;
    if (truoc !== sau) ra[sau ? 'them' : 'bot'] += 1;
  }
  return ra;
}
/** Đợt 50b-2: kiểu Mốc Test của lần gửi. Không nói gì tới mốc → kiểu đang có. */
function kieuMocVao(i: Parameters<typeof saveProgramme>[1], cu: ReturnType<typeof kieuMoc>): ReturnType<typeof kieuMoc> {
  if (i.lapMoiTuan === 0) return 'khong';
  if (i.lapMoiTuan != null) return 'lap';
  return i.weeks != null && (cu !== 'khong' || i.bai != null || i.finalWeek != null || i.lapMoiTuan === null) ? 'tuan' : cu;
}
/** Cấu hình đang có của một chương trình (dòng `programmes`). */
function cauHinhCt(conn: any, had: any): CauHinhCt {
  const moc = new Map((conn.prepare('SELECT kind, study_week FROM programme_checkpoints WHERE programme_code = ?').all(had.code) as any[]).map((r) => [r.kind as string, r.study_week as number]));
  const bt = docBaiTest(had.bai_test), tuan = kieuMoc(had.lap_moi_tuan) === 'tuan' && had.weeks;
  return { weeks: had.weeks ?? null, lap: had.lap_moi_tuan ?? null, nguong: had.nguong_dat ?? null, bai: tuan ? dsBai(bt, moc.get('progress'), moc.get('final') ?? had.weeks) : [], tenLap: bt.lap };
}
/** Số bài đã dùng ở bản chụp của các lớp (kể cả bài đã bỏ): bài mới không lấy lại số cũ, không thì điểm cũ đọc ra tên bài mới. */
const soBaiDaDung = (conn: any, code: string): Set<number> => new Set((conn.prepare('SELECT DISTINCT bai_test FROM classes WHERE programme_code = ? AND bai_test IS NOT NULL').all(code) as any[])
  .flatMap((r) => docBaiTest(r.bai_test).bai.flatMap((b) => b.so ?? [])));
/** Mốc Progress / Final ở bảng: sửa đúng dòng đang có (không xoá rồi chèn lại). */
function ghiMoc(conn: any, code: string, bai: readonly BaiTest[]) {
  const moc = bai.filter((b) => b.k !== 'checkpoint');
  conn.prepare(`DELETE FROM programme_checkpoints WHERE programme_code = ? AND kind NOT IN (SELECT value FROM json_each(?))`).run(code, JSON.stringify(moc.map((b) => b.k)));
  for (const b of moc) conn.prepare('INSERT INTO programme_checkpoints (programme_code, kind, study_week) VALUES (?,?,?) ON CONFLICT (programme_code, kind) DO UPDATE SET study_week = excluded.study_week').run(code, b.k, b.tuan);
}

/**
 * OV-6b2: môn chọn từ danh sách hoặc tên tự đặt (`khoaMonNhap`; Đợt 50b: cả chương trình có Test), không trùng, môn gộp không đi cùng môn nó đã gồm (L+S với L hoặc S).
 * Đợt 50a: `choRong` (chương trình không có Test): không môn nào → một ô Tổng hợp như Pre FOU, chỉ GVCN.
 */
function kiemMon(v: unknown, choRong = false): string[] {
  if (choRong && Array.isArray(v) && (!v.length || (v.length === 1 && v[0] === 'tong_hop'))) return ['tong_hop'];
  if (!Array.isArray(v) || !v.length || v.includes('tong_hop')) throw loiO('mon', 'Chọn ít nhất một môn.');
  const ds = v.map((x) => {
    const k = khoaMonNhap(x);
    if (!k) throw loiO('mon', 'Tên môn 1 đến 20 ký tự, không dùng dấu , | : ".');
    return k;
  });
  if (new Set(ds.map((k) => k.toLowerCase())).size !== ds.length) throw loiO('mon', 'Môn bị trùng.');
  /* Đợt 50a: hai tên trùng mã id (`maMonRieng`) thì ô điểm của môn này đọc ra tên môn kia — kiểm với mọi chương trình, không chỉ chương trình này. */
  const rieng = new Set([...ds, ...[...allProgrammes().values()].flatMap((x) => x.skills)].filter(laMonRieng));
  if (ds.some((k) => laMonRieng(k) && [...rieng].some((x) => x !== k && maMonRieng(x) === maMonRieng(k)))) throw loiO('mon', 'Tên môn này không dùng được, đặt tên khác.');
  const gop = ds.find((k) => MON_GOP[k]?.some((x) => ds.includes(x)));
  if (gop) throw loiO('mon', `${gop === 'listening_speaking' ? 'L+S' : 'R+W'} đã gồm ${gop === 'listening_speaking' ? 'L và S' : 'R và W'} — bỏ môn lẻ.`);
  return ds;
}
const CAU_DOI_MON = '{n} lớp đang học · {m} bài Test chưa có điểm sẽ đổi môn. Bài đã ghi giữ môn cũ. Lưu môn mới?';
const CAU_DOI_MON_PC = '{n} lớp đang học · {m} bài Test chưa có điểm sẽ đổi môn · phân công cần chọn lại ở {k} lớp. Bài đã ghi giữ môn cũ. Lưu môn mới?';
const NUT_DOI_MON = 'Lưu môn mới';
function hoiDoiMon(conn: any, code: string, mon: readonly string[]): void {
  const kh = keHoachDoiMon(conn, code, mon);
  if (!kh.lopDangChay || [...kh.cu].sort().join() === [...mon].sort().join()) return;
  if (kh.lopChonLaiGv) canXacNhan(CAU_DOI_MON_PC, { n: kh.lopDangChay, m: kh.luotDoi, k: kh.lopChonLaiGv }, NUT_DOI_MON);
  else canXacNhan(CAU_DOI_MON, { n: kh.lopDangChay, m: kh.luotDoi }, NUT_DOI_MON);
}
const boMonHien = (conn: any, code: string): string[] =>
  (conn.prepare('SELECT skill FROM programme_skills WHERE programme_code = ? ORDER BY seq, skill').all(code) as any[]).map((x) => x.skill as string);
/** MON-CT-1311: lý do Môn của chương trình này KHOÁ (null = sửa được). Một chỗ cho máy chủ + `listProgrammes` (web ghi lý do tại ô). */
export function lyDoKhoaMon(code: string, scoring: string): string | null {
  if (scoring !== 'ratio') return 'Fast Track giữ L · R · W1 · W2 · S.';
  if (programmeOf(code) === 'PREFOU') return 'Pre FOU một ô Tổng hợp, GVCN dạy luôn — không đổi môn.';
  return null;
}
/** Môn gửi lên khi sửa: chương trình khoá môn thì chỉ nhận đúng bộ đang có (web gửi lại nguyên bức tranh); còn lại kiểm như lúc tạo. */
function kiemMonSua(conn: any, code: string, scoring: string, v: unknown, choRong: boolean): string[] | null {
  const hien = boMonHien(conn, code);
  const lyDo = lyDoKhoaMon(code, scoring);
  if (lyDo) {
    if (Array.isArray(v) && v.map(String).join() === hien.join()) return null;
    throw loiO('mon', lyDo);
  }
  const mon = kiemMon(v, choRong);
  return mon.join() === hien.join() ? null : mon;
}

/** Đợt 50a: ngày bật Báo cáo PH sau lần lưu. Đang bật thì giữ ngày cũ. Gửi ngày (≤ hôm nay) = bật lại từ ngày đó: Hoàn tác lần tắt nhầm. */
function kiemBaoCaoPh(v: unknown, khongTest: boolean, had?: any): string | null {
  const tuNgay = typeof v === 'string' && laNgay(v) && v <= demoToday() ? v : null;
  if (v !== undefined && typeof v !== 'boolean' && !tuNgay) throw loiO('bao-cao-ph', 'Yêu cầu không hợp lệ');
  if (v && !khongTest) throw loiO('bao-cao-ph', 'Báo cáo PH mỗi tháng chỉ có ở chương trình không có Test.');
  const cu = khongTest ? had?.bao_cao_ph_tu ?? null : null;
  return v === undefined ? cu : v ? cu ?? tuNgay ?? demoToday() : null;
}
function kiemLap(v: unknown): number {
  const n = Number(v);
  if (v === null || v === undefined || v === '' || !Number.isInteger(n) || n < 1 || n > 52) throw loiO('moc', 'Lặp mỗi 1–52 tuần.');
  return n;
}
const BAI_TOI_DA = 12, TEN_BAI_TOI_DA = 40;
const chuanTen = (v: unknown): string => (typeof v === 'string' ? v.normalize('NFC').replace(/\s+/g, ' ').trim() : '');
/**
 * Đợt 50b: bài Test của chương trình có số tuần. Xếp theo tuần, bài muộn nhất = `final` (giữ Cuối khoá, Lộ trình tiếp theo), bài trước đó = `checkpoint`
 * số 1010, 1020… (cách 10 để chèn giữa). Trả kèm tuần của bài cuối; lúc lưu tuần đó ở `programme_checkpoints`.
 * Đợt 50b-2: `cu` = bài đang có của chương trình đã có lớp: bài gửi kèm `k`, `so` (hoặc cùng tên) là CHÍNH bài đó, giữ số; bài mới lấy số ở giữa, không lấy số
 * trong `dung`. Bài cuối giữ là bài cuối, bài cũ không đổi thứ tự cho nhau (thứ tự "mới nhất" đọc từ số). Chưa có lớp: đánh số lại từ đầu, `k` 'progress' giữ là Progress.
 */
function kiemBai(v: unknown, weeks: number, o: { cu?: readonly BaiTest[]; dung?: ReadonlySet<number>; goc?: boolean } = {}): BaiTest[] {
  if (!Array.isArray(v) || !v.length) throw loiO('moc', 'Cần ít nhất một bài Test.');
  if (v.length > BAI_TOI_DA) throw loiO('moc', `Tối đa ${BAI_TOI_DA} bài Test.`);
  const ds = v.map((x: any) => ({ ten: chuanTen(x?.ten), tuan: x?.tuan === null || x?.tuan === '' ? NaN : Number(x?.tuan), k: x?.k as unknown, so: Number(x?.so) }));
  if (ds.some((b) => !b.ten || b.ten.length > TEN_BAI_TOI_DA)) throw loiO('moc', `Tên bài Test 1 đến ${TEN_BAI_TOI_DA} ký tự.`);
  if (new Set(ds.map((b) => b.ten.toLowerCase())).size !== ds.length) throw loiO('moc', 'Tên bài Test bị trùng.');
  if (ds.some((b) => !Number.isInteger(b.tuan) || b.tuan < 1 || b.tuan > weeks)) throw loiO('moc', `Tuần của bài Test phải nằm trong 1–${weeks}.`);
  if (new Set(ds.map((b) => b.tuan)).size !== ds.length) throw loiO('moc', 'Hai bài Test không cùng một tuần.');
  ds.sort((a, b) => a.tuan - b.tuan);
  const con = [...(o.cu ?? [])], cuoi = ds.length - 1;
  const lay = (dk: (x: BaiTest) => boolean): BaiTest | null => { const i = con.findIndex(dk); return i < 0 ? null : con.splice(i, 1)[0]; };
  const la = ds.map((b) => (b.k ? lay((x) => x.k === b.k && (b.k !== 'checkpoint' || x.so === b.so)) : null));
  ds.forEach((b, i) => { la[i] ??= lay((x) => x.ten.toLowerCase() === b.ten.toLowerCase()); });
  if (o.cu) {
    la[cuoi] ??= lay((x) => x.k === 'final');   // bài mới, muộn nhất, mà bài cuối cũ không còn trong danh sách: chính là bài cuối, đổi tên
    const ten = (k: string) => o.cu!.find((b) => b.k === k)?.ten;
    if (la[cuoi]!.k !== 'final') throw con.some((b) => b.k === 'final') ? loiO('moc', `Cần giữ bài cuối ${ten('final')}.`) : loiO('moc', `${ds[la.findIndex((b) => b?.k === 'final')].ten} phải ở sau mọi bài khác.`);
    if (o.goc && con.some((b) => b.k === 'progress')) throw loiO('moc', `Chương trình này cần bài ${ten('progress')}.`);
    const thu = (b: BaiTest) => hangLuot(b.k, b.so) * 1e6 + (b.so ?? 0), co = la.filter((b): b is BaiTest => !!b);
    const nguoc = co.findIndex((b, i) => i > 0 && thu(b) < thu(co[i - 1]));
    if (nguoc > 0) throw loiO('moc', `${co[nguoc].ten} phải ở trước ${co[nguoc - 1].ten}.`);
  }
  const giua = o.cu ? la.findIndex((b) => b?.k === 'progress') : ds.findIndex((b, i) => b.k === 'progress' && i < cuoi);
  const ra: BaiTest[] = [], dung = new Set([...(o.dung ?? []), ...(o.cu ?? []).flatMap((b) => b.so ?? [])]);
  ds.forEach(({ ten, tuan }, i) => {
    if (i === cuoi || i === giua) { ra.push({ k: i === cuoi ? 'final' : 'progress', ten, tuan }); return; }
    let so = la[i]?.so;
    if (!so) {
      /* Số trên 1000 đứng sau Progress (hoặc không có Progress), 501–1000 đứng trước: `hangLuot`. */
      const day = i < giua ? SO_BAI_GOC : 1000, truoc = ra.at(-1)?.so ?? day, sau = la.slice(i + 1, i < giua ? giua : cuoi).find((b) => b?.so)?.so;
      if (sau) so = Array.from({ length: Math.max(0, sau - truoc - 1) }, (_, n) => truoc + 1 + n).filter((n) => !dung.has(n)).sort((a, b) => Math.abs(a - (truoc + sau) / 2) - Math.abs(b - (truoc + sau) / 2))[0];
      else { so = truoc + 10; while (dung.has(so)) so += 10; }
      if (!so || (i < giua && so > 1000)) throw loiO('moc', `Không thêm được bài ở tuần ${tuan}, đặt tuần khác.`);
      dung.add(so);
    }
    ra.push({ k: 'checkpoint', so, ten, tuan });
  });
  return ra;
}
function kiemTenLap(v: unknown): string | null {
  const ten = chuanTen(v);
  if (ten.length > TEN_BAI_TOI_DA) throw loiO('moc', `Tên bài Test 1 đến ${TEN_BAI_TOI_DA} ký tự.`);
  return ten && ten !== ATTEMPT_KIND_SHORT.checkpoint ? ten : null;
}
/** `bai` (kèm tuần của bài cuối) và `tenLap` ở bảng Chương trình — chỉ có khi chương trình đặt tên. */
function baiCuaCt(conn: any, r: any): { bai?: BaiTest[]; tenLap?: string } {
  if (!r.bai_test) return {};
  const { bai, lap } = docBaiTest(r.bai_test);
  const tuan = (k: string) => (conn.prepare('SELECT study_week w FROM programme_checkpoints WHERE programme_code = ? AND kind = ?').get(r.code, k) as any)?.w;
  return { ...(bai.length ? { bai: bai.map((b) => (b.k === 'checkpoint' ? b : { ...b, tuan: tuan(b.k) })) } : {}), ...(lap ? { tenLap: lap } : {}) };
}
const chuBai = (bai: readonly BaiTest[]): string => bai.map((b) => `${b.ten} tuần ${b.tuan}`).join(', ');
function ghiMon(conn: any, code: string, mon: readonly string[]) {
  conn.prepare('DELETE FROM programme_skills WHERE programme_code = ?').run(code);
  mon.forEach((k, i) => conn.prepare('INSERT INTO programme_skills (programme_code, skill, seq) VALUES (?,?,?)').run(code, k, i));
}

/**
 * OV-6b2 — "+ CHƯƠNG TRÌNH": mã mới chấm Đúng / tổng ("Band IELTS" chỉ FT). Độ dài = số tuần (mốc Progress / Final cố định) hoặc liên tục
 * (Checkpoint mỗi n tuần). Kiểm hết trước khi ghi, lỗi gắn đúng ô (`details.o`). Áp cho lớp mở sau (bản chụp lúc tạo lớp).
 * OV-11b (QT-7): `had` = sửa chương trình mới chưa có lớp — cùng luật kiểm; môn / đạt từ / mỗi n tuần không gửi thì giữ.
 * Đợt 50a: `lapMoiTuan` 0 = không có Test — số tuần có hoặc trống, Đạt từ 0, không mốc. Bật Test lại thì phải chọn Đạt từ (không lấy 0).
 * Đợt 50b-2: `coLop` = đổi kiểu Mốc Test của chương trình đã có lớp: lớp đang chạy giữ bản chụp, môn đổi theo `apDoiMon`.
 */
function taoChuongTrinh(p: Principal, code: string, input: Parameters<typeof saveProgramme>[1], had?: any, coLop = false): { ok: true; dao?: number } {
  const conn = db();
  const name = String(input.name ?? '').trim();
  if (!name) throw loiO('ten', 'Đặt tên cho chương trình.');
  const giuKhongTest = had?.lap_moi_tuan === 0 && input.lapMoiTuan === undefined && !input.finalWeek && !input.progressWeek;   // sửa ô khác: giữ Không có Test
  const khongTest = input.lapMoiTuan === 0 || giuKhongTest;
  const monHad = had && input.skills === undefined ? boMonHien(conn, code) : null;
  const mon = !monHad ? kiemMon(input.skills, khongTest) : had.lap_moi_tuan === 0 ? kiemMon(monHad, khongTest) : monHad;
  const nguongVao = khongTest ? null : had && had.lap_moi_tuan !== 0 && (input.nguongDat === null || input.nguongDat === undefined)
    ? Math.round((had.nguong_dat ?? RATIO_PASS_THRESHOLD) * 1000) / 10 : input.nguongDat;
  const pt = Number(nguongVao);
  if (!khongTest && (nguongVao === null || nguongVao === undefined || !Number.isFinite(pt) || pt < 1 || pt > 100)) throw loiO('nguong', 'Đạt từ là phần trăm từ 1 đến 100.');
  const weeksVao = giuKhongTest && input.weeks === undefined ? had.weeks : input.weeks;
  const lienTuc = weeksVao === null || weeksVao === undefined;
  const lap = khongTest ? 0 : lienTuc ? kiemLap(had && input.lapMoiTuan === undefined ? had.lap_moi_tuan : input.lapMoiTuan) : null;
  let moc: [string, number][] = [];
  const weeks = lienTuc ? null : Number(weeksVao);
  if (weeks !== null) {
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > 104) throw loiO('so-tuan', 'Số tuần phải là số nguyên từ 1 đến 104.');
  }
  if (input.bai != null && (weeks === null || khongTest)) throw loiO('moc', 'Đặt bài Test cần chương trình có Test và có số tuần.');
  const cu = had && cauHinhCt(conn, had), dat = !!cu && docBaiTest(had.bai_test).bai.some((b) => !b.bo);   // chương trình đang có bài tự đặt
  const dung = coLop ? soBaiDaDung(conn, code) : undefined;
  const bai = weeks === null || khongTest ? null : input.bai != null ? kiemBai(input.bai, weeks, { dung })
    : dat ? kiemBai(cu.bai.map((b: BaiTest) => (b.k === 'final' ? { ...b, tuan: Number(input.finalWeek || weeks) } : b)), weeks, { cu: cu.bai }) : null;
  const tenLap = lap ? (input.tenLap === undefined ? docBaiTest(had?.bai_test).lap : kiemTenLap(input.tenLap)) : null;
  const baiTest = ghiBaiTest(bai ?? [], tenLap);
  if (bai) moc = bai.flatMap((b) => (b.k === 'checkpoint' ? [] : [[b.k, b.tuan!] as [string, number]]));
  else if (weeks !== null && !khongTest) {
    const fi = Number(input.finalWeek || weeks);
    const pr = input.progressWeek ? Number(input.progressWeek) : null;
    for (const [k, w] of [['progress', pr], ['final', fi]] as const) {
      if (w !== null && (!Number.isInteger(w) || w < 1 || w > weeks)) throw loiO('moc', `Tuần ${nhanBaiThuong(k)} phải nằm trong 1–${weeks}.`);
    }
    if (pr !== null && pr >= fi) throw loiO('moc', 'Progress Test phải ở trước Final Test.');
    moc = [...(pr !== null ? [['progress', pr] as [string, number]] : []), ['final', fi]];
  }
  const bcPhTu = kiemBaoCaoPh(input.baoCaoPh, khongTest, had);
  const status = input.status === 'inactive' ? 'inactive' : 'active';
  const baiTruoc = had && baiCuaCt(conn, had).bai;
  const doiMon = coLop && mon.join() !== boMonHien(conn, code).join() ? mon : null;
  if (doiMon) hoiDoiMon(conn, code, doiMon);
  const luu = () => {
    clearScoringModeCache();
    if (coLop) chupLopChuaCo(conn, code, cu!);
    if (had) {
      conn.prepare('UPDATE programmes SET name=?, weeks=?, nguong_dat=?, lap_moi_tuan=?, bao_cao_ph_tu=?, status=?, bai_test=? WHERE code=?')
        .run(name, weeks, khongTest ? 0 : Math.round(pt * 100) / 10000, lap, bcPhTu, status, baiTest, code);
      conn.prepare('DELETE FROM programme_checkpoints WHERE programme_code = ?').run(code);
    } else {
      conn.prepare(`INSERT INTO programmes (code, name, weeks, scoring_mode, nguong_dat, lap_moi_tuan, bao_cao_ph_tu, status, bai_test, created_at) VALUES (?,?,?, 'ratio', ?,?,?,?,?,?)`)
        .run(code, name, weeks, khongTest ? 0 : Math.round(pt * 100) / 10000, lap, bcPhTu, status, baiTest, nowIso());
    }
    if (!coLop) ghiMon(conn, code, mon); else if (doiMon) apDoiMon(conn, p, code, doiMon, demoToday());
    for (const [k, w] of moc) conn.prepare('INSERT INTO programme_checkpoints (programme_code, kind, study_week) VALUES (?,?,?)').run(code, k, w);
    writeAudit({ actorUserId: p.userId, action: had ? 'programme_updated' : 'programme_created', entityType: 'programmes', entityLabel: code,
      ...(had ? { before: { ...(baiTruoc ? { bai: chuBai(baiTruoc) } : {}), weeks: had.weeks, nguongDat: had.nguong_dat, lapMoiTuan: had.lap_moi_tuan, ...(bcPhTu !== (had.bao_cao_ph_tu ?? null) ? { baoCaoPhTu: had.bao_cao_ph_tu ?? null } : {}) } } : {}),
      after: { name, mon, weeks, lapMoiTuan: lap, nguongDat: khongTest ? 0 : pt, status, ...(bai ? { bai: chuBai(bai) } : {}), ...(tenLap ? { tenLap } : {}), ...(coLop ? { apCho: 'Lớp mở sau' } : {}), ...(bcPhTu !== (had?.bao_cao_ph_tu ?? null) ? { baoCaoPhTu: bcPhTu } : {}) } });
    return { ok: true as const };
  };
  return tx(() => (coLop && !doiMon ? voiHoanTacCt(conn, p, code, false, luu) : luu()));
}

/**
 * Nạp bảng `routes` lần đầu từ danh sách viết cứng, nếu bảng còn trống.
 *
 * Gọi khi seed và khi nâng cấp, nên một database đã chạy vẫn có đủ LT1/LT2 sau khi cập nhật.
 * Bảng trống → nạp đủ LT1, LT2, LT3, RF.
 */
export function seedRoutes(conn: any) {
  const n = (conn.prepare('SELECT COUNT(*) n FROM routes').get() as any).n;
  if (n > 0) return 0;
  /* P7: KHAC nạp ở trạng thái ngừng (không mở lớp; không ghi `lich_mt` vì bảng cũ chưa có cột — `lichMtCua` trả [] cho KHAC), cùng dòng migrate `prSvLoTrinh` thêm cho DB cũ. */
  const ds = BUILTIN_ROUTES.filter((code) => code !== 'KHAC');
  ds.forEach((code, i) => {
    conn.prepare('INSERT INTO routes (code, name, note, seq, status, created_at) VALUES (?,?,?,?,?,?)')
      .run(code, ROUTE_NAME[code], null, i + 1, 'active', nowIso());
  });
  conn.prepare('INSERT INTO routes (code, name, note, seq, status, created_at) VALUES (?,?,?,?,?,?)')
    .run('KHAC', ROUTE_NAME.KHAC, 'Lộ trình "Khác" (Bước tiếp › Lộ trình mới) — không mở lớp, 0 MT', ds.length + 1, 'inactive', nowIso());
  return ds.length + 1;
}

/** Mã lộ trình đang dùng được — thay cho hằng số `ROUTES` ở những chỗ cần danh sách sống. */
export function activeRouteCodes(): string[] {
  const conn = db();
  const rows = conn.prepare("SELECT code FROM routes WHERE status = 'active' ORDER BY seq, code").all() as any[];
  return rows.length ? rows.map((r) => r.code) : [...BUILTIN_ROUTES];
}

// ==================================================================== quyền theo vai

/**
 * HAI QUYỀN KHÔNG GỠ ĐƯỢC KHỎI QUẢN TRỊ HỆ THỐNG.
 *
 * Bỏ tick `admin.config` của vai Quản trị hệ thống là tự khoá mình ra khỏi chính màn hình
 * đang đứng, và không còn đường nào vào lại ngoài sửa thẳng cơ sở dữ liệu. `student.view` là
 * điều kiện để còn nhìn thấy học viên — mất nó thì hệ thống vẫn chạy nhưng không ai vận hành
 * được nữa.
 */
const LOCKED: Record<string, string[]> = {
  system_admin: [PERMISSIONS.ADMIN_CONFIG, PERMISSIONS.STUDENT_VIEW],
};

/**
 * Bật/tắt MỘT ô trong bảng quyền theo vai.
 *
 * Cố ý làm từng ô một chứ không phải "lưu cả bảng": một lần lưu cả bảng là một lần có thể
 * ghi đè thay đổi của người khác mà không ai biết, và cũng khó ghi nhật ký cho tử tế.
 */
export function setRolePermission(p: Principal, input: {
  roleKey: string; permissionKey: string; granted: boolean;
}) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true },
    'Chỉ Quản trị hệ thống mới sửa được bảng quyền.');
  const conn = db();
  const role = conn.prepare('SELECT id, key, name_vi AS name FROM roles WHERE key = ?').get(input.roleKey) as any;
  if (!role) throw notFound(`Không có vai trò "${input.roleKey}".`);
  const perm = conn.prepare('SELECT id, key, name_vi AS name FROM permissions WHERE key = ?')
    .get(input.permissionKey) as any;
  if (!perm) throw notFound(`Không có quyền "${input.permissionKey}".`);

  if (!input.granted && (LOCKED[role.key] ?? []).includes(perm.key)) {
    throw badRequest(
      `Không gỡ được quyền "${perm.name}" khỏi vai ${role.name} — gỡ xong thì không còn ai vào được màn này.`,
    );
  }
  /* PR-QU (D): ô cấm bật — SCH-01 (`plan.week` cho Giáo viên) và quyền chỉ suy ra (`class.assign_subject`). Lý do hiện nguyên văn. */
  const cam = input.granted ? lyDoCamVai(role.key, perm.key) : null;
  if (cam) throw badRequest(`Không bật được "${perm.name}" cho vai ${role.name}. ${cam}`);

  return tx(() => {
    const had = !!conn
      .prepare('SELECT 1 FROM role_permissions WHERE role_id = ? AND permission_id = ?')
      .get(role.id, perm.id);
    if (had === input.granted) return { ok: true, changed: false };

    if (input.granted) {
      conn.prepare('INSERT INTO role_permissions (role_id, permission_id) VALUES (?,?)').run(role.id, perm.id);
    } else {
      conn.prepare('DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?').run(role.id, perm.id);
    }
    writeAudit({
      actorUserId: p.userId,
      action: input.granted ? 'role.permission.grant' : 'role.permission.revoke',
      entityType: 'role', entityId: role.id,
      entityLabel: `${role.name} · ${perm.name}`,
      /* Ghi cả hai đầu để tra lại được ai đổi cái gì, không chỉ trạng thái hiện tại. */
      before: had ? 'có' : 'không',
      /* PR-QU: kèm số tài khoản đang hoạt động đổi quyền theo ô này — tra lại được tầm ảnh hưởng của một lần bấm. */
      after: { trangThai: input.granted ? 'có' : 'không', soNguoiAnhHuong: soNguoiCuaVai(role.key) },
    });
    return { ok: true, changed: true };
  });
}

/**
 * UX-C7 (Q23): chế độ "Sửa quyền" gửi CHỈ các ô đã đổi, lưu MỘT lần. Kiểm hết khoá trước (sai một khoá → 400, không ghi ô nào), rồi ghi trong
 * MỘT giao dịch qua đúng đường một ô ở trên — mỗi ô một dòng nhật ký, luật khoá quyền Quản trị giữ nguyên (ném giữa chừng → cuộn lại cả lô).
 * Vẫn không ghi đè cả bảng: ô không gửi giữ nguyên, nên hai người sửa hai ô khác nhau không đè nhau.
 */
export function setRolePermissions(p: Principal, thayDoi: unknown) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống mới sửa được bảng quyền.');
  if (!Array.isArray(thayDoi) || thayDoi.length === 0) throw badRequest('Chưa có ô nào thay đổi.');
  if (thayDoi.length > 200) throw badRequest('Tối đa 200 ô một lần lưu.');
  const conn = db();
  const vai = new Set((conn.prepare('SELECT key FROM roles').all() as { key: string }[]).map((r) => r.key));
  const quyen = new Set((conn.prepare('SELECT key FROM permissions').all() as { key: string }[]).map((r) => r.key));
  const ds = thayDoi.map((x: any, i) => {
    const roleKey = String(x?.roleKey ?? ''), permissionKey = String(x?.permissionKey ?? '');
    if (!vai.has(roleKey)) throw badRequest(`Ô ${i + 1}: không có vai trò "${roleKey}".`);
    if (!quyen.has(permissionKey)) throw badRequest(`Ô ${i + 1}: không có quyền "${permissionKey}".`);
    if (typeof x?.granted !== 'boolean') throw badRequest(`Ô ${i + 1}: thiếu bật/tắt.`);
    return { roleKey, permissionKey, granted: x.granted as boolean };
  });
  // ponytail: mỗi ô 3–4 câu SQL qua đường một ô (≤ 200 ô, chỉ Quản trị bấm Lưu); gom câu nếu bảng quyền lớn lên nhiều.
  return tx(() => ({ ok: true, changed: ds.filter((o) => setRolePermission(p, o).changed).length }));
}

/** PR-QU (D): số tài khoản đang hoạt động mang vai này (bất kỳ chi nhánh) — "Ảnh hưởng n tài khoản" ở hộp xác nhận. */
export function soNguoiCuaVai(roleKey: string): number {
  return (db().prepare(
    `SELECT COUNT(DISTINCT ur.user_id) n FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE r.key = ? AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL`,
  ).get(roleKey) as any).n as number;
}

/** `GET /admin/roles/:key/permissions/:perm/impact` — trước khi bật/tắt một ô vai × quyền. */
export function anhHuongOVai(p: Principal, roleKey: string, permissionKey: string) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống mới xem được phần này.');
  const conn = db();
  const role = conn.prepare('SELECT id, key FROM roles WHERE key = ?').get(roleKey) as any;
  if (!role) throw notFound(`Không có vai trò "${roleKey}".`);
  const perm = conn.prepare('SELECT id, key FROM permissions WHERE key = ?').get(permissionKey) as any;
  if (!perm) throw notFound(`Không có quyền "${permissionKey}".`);
  const dangCo = !!conn.prepare('SELECT 1 FROM role_permissions WHERE role_id = ? AND permission_id = ?').get(role.id, perm.id);
  return {
    soNguoiAnhHuong: soNguoiCuaVai(roleKey), dangCo,
    /** Lý do ô này bị khoá theo chiều sẽ bấm (gỡ khi đang có / bật khi chưa có), hoặc null. */
    khoa: dangCo
      ? ((LOCKED[roleKey] ?? []).includes(permissionKey) ? 'Gỡ xong thì không còn ai vào được màn Quản trị.' : null)
      : lyDoCamVai(roleKey, permissionKey),
  };
}

/** `GET /admin/permissions/matrix` — vai × quyền từ DB, kèm quyền suy ra cho cột GVCN (chỉ đọc) và lý do các ô bị khoá. */
export function maTranQuyen(p: Principal) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống mới xem được ma trận quyền.');
  const conn = db();
  const vai = conn.prepare("SELECT key, name_vi AS ten FROM roles WHERE status = 'active' ORDER BY id").all() as { key: string; ten: string }[];
  const quyen = conn.prepare('SELECT key, name_vi AS ten FROM permissions ORDER BY id').all() as { key: string; ten: string }[];
  const co = conn.prepare(
    `SELECT r.key AS role_key, p.key AS perm_key FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id`,
  ).all() as any[];
  const khoa: { vai: string; quyen: string; lyDo: string }[] = [];
  for (const v of vai) {
    for (const k of LOCKED[v.key] ?? []) khoa.push({ vai: v.key, quyen: k, lyDo: 'Không gỡ được: gỡ xong thì không còn ai vào được màn Quản trị.' });
    for (const q of quyen) { const l = lyDoCamVai(v.key, q.key); if (l) khoa.push({ vai: v.key, quyen: q.key, lyDo: l }); }
  }
  return {
    vai: vai.map((v) => ({ ...v, soNguoi: soNguoiCuaVai(v.key) })),
    quyen,
    co: Object.fromEntries(vai.map((v) => [v.key, co.filter((x) => x.role_key === v.key).map((x) => x.perm_key as string)])),
    suyRaGv: QUYEN_SUY_RA_GV,
    khoa,
  };
}

/* ------------------------------------------------------------------ chi nhánh (CHI-NHANH-LIEN-HE, chủ SP 07/11) */

type LienHeCn = { name: string; diaChi: string | null; soDienThoai: string | null };
const lienHe = (r: any): LienHeCn => ({ name: r.name, diaChi: r.dia_chi ?? null, soDienThoai: r.so_dien_thoai ?? null });

/** GET /admin/chi-nhanh — Quản trị › Chi nhánh: tên hiển thị, địa chỉ, SĐT (đầu tệp Báo cáo PH). Một câu, ≤ số chi nhánh dòng. */
export function listChiNhanh(p: Principal) {
  xemCauHinh(p, 'Chỉ Quản trị hệ thống và Head xem được thông tin chi nhánh.');
  return (db().prepare('SELECT id, code, name, status, dia_chi, so_dien_thoai FROM branches ORDER BY id').all() as any[])
    .map((r) => ({ id: r.id, code: r.code, status: r.status, ...lienHe(r) }));
}

/**
 * PUT /admin/chi-nhanh/:id { name?, diaChi?, soDienThoai?, cu?: { …cùng khoá } } — sửa tên hiển thị, địa chỉ, SĐT. Mã chi nhánh không đổi (tên lớp, quyền dựa vào mã).
 * Ô trống = xoá. Trả `truoc` (giá trị cũ của ĐÚNG các ô vừa đổi) để web Hoàn tác; nhật ký ghi trước / sau của các ô đó.
 * N04 (SUA-RA-1311, đề bài 13/11 — F09): hai Quản trị sửa cùng lúc / Hoàn tác sau lần sửa mới hơn KHÔNG đè nhau:
 *  · chỉ ghi ô gửi lên VÀ khác giá trị đang lưu (ô khác người khác vừa sửa giữ nguyên);
 *  · `cu` = giá trị người sửa đã thấy (phiên bản của từng ô): máy chủ so trong CÙNG giao dịch với lần ghi + nhật ký — khác → 409, không ghi gì, nói ai
 *    sửa thành gì; web giữ chữ đang gõ, bấm Lưu lần nữa là ghi đè có chủ ý (gửi `cu` = bản mới);
 *  · gửi lại y hệt (mất phản hồi, bấm lặp): giá trị đã đúng → không ghi, không nhật ký đôi.
 * Không gửi `cu` (web cũ trong lúc deploy): ghi các ô thật sự đổi, không so.
 */
const O_CN = [
  { k: 'name', cot: 'name', ten: 'Tên chi nhánh', toiDa: 80 },
  { k: 'diaChi', cot: 'dia_chi', ten: 'Địa chỉ', toiDa: 500 },
  { k: 'soDienThoai', cot: 'so_dien_thoai', ten: 'Số điện thoại', toiDa: 60 },
] as const;
type KhoaCn = (typeof O_CN)[number]['k'];
const giongCn = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim() === (b ?? '').trim();

export function luuChiNhanh(p: Principal, id: number, input: Partial<Record<KhoaCn, unknown>> & { cu?: unknown }) {
  require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống sửa được thông tin chi nhánh.');
  const cu = input.cu && typeof input.cu === 'object' ? input.cu as Partial<Record<KhoaCn, unknown>> : null;
  const gui = O_CN.filter((o) => input[o.k] !== undefined);
  return tx(() => {
    const r = db().prepare('SELECT id, code, name, dia_chi, so_dien_thoai FROM branches WHERE id = ?').get(id) as any;
    if (!r) throw notFound('Không tìm thấy chi nhánh');
    const hien = lienHe(r);
    const doi: { o: (typeof O_CN)[number]; moi: string | null }[] = [];
    for (const o of gui) {
      const moi = chuTuDo(input[o.k] ?? '', o.ten, o.toiDa, hien[o.k]);
      if (o.k === 'name' && !moi) throw loiO('ten', 'Đặt tên cho chi nhánh.');
      if (giongCn(moi, hien[o.k])) continue;   // đã đúng (gửi lại / không đổi)
      if (cu && cu[o.k] !== undefined && !giongCn(typeof cu[o.k] === 'string' ? cu[o.k] as string : null, hien[o.k])) {
        const ai = db().prepare(`SELECT u.full_name AS ten FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
            WHERE a.entity_type = 'branch' AND a.entity_id = ? AND a.action = 'chi_nhanh.sua' ORDER BY a.id DESC LIMIT 1`).get(id) as any;
        throw loi(409, '{ten} {ma} vừa được {ai} sửa thành “{hien}” — chưa lưu chữ của bạn. Bấm Lưu lần nữa để thay bằng chữ của bạn.',
          { ten: o.ten, ma: r.code, ai: ai?.ten ?? 'người khác', hien: hien[o.k] ?? 'trống' },
          { truong: o.k, hien: hien[o.k] });
      }
      doi.push({ o, moi });
    }
    if (!doi.length) return { id, code: r.code, ...hien, truoc: {} as Partial<LienHeCn>, doi: [] as KhoaCn[] };
    db().prepare(`UPDATE branches SET ${doi.map((d) => `${d.o.cot} = ?`).join(', ')} WHERE id = ?`).run(...doi.map((d) => d.moi), id);
    const truoc = Object.fromEntries(doi.map((d) => [d.o.k, hien[d.o.k]])) as Partial<LienHeCn>;
    const sau = Object.fromEntries(doi.map((d) => [d.o.k, d.moi])) as Partial<LienHeCn>;
    writeAudit({ actorUserId: p.userId, action: 'chi_nhanh.sua', entityType: 'branch', entityId: id, entityLabel: r.code, before: truoc, after: sau });
    return { id, code: r.code, ...hien, ...sau, truoc, doi: doi.map((d) => d.o.k) };
  });
}
