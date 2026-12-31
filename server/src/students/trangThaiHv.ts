/**
 * P7 SV-LO-TRINH (plan.md 1.6 N11, N22 ⑤) — "Tạm dừng / Kết thúc học" và "Quay lại học", phần không nằm trong hàm một em sẵn có:
 *  · `tomTatTrangThai` — khối "Khi lưu, web sẽ" (một em / hàng loạt), đọc CÙNG luật lúc thi hành (Case mở như `closeCasesBySystem`);
 *  · quyết định chuyển lớp chờ khi Tạm dừng / Kết thúc học — RKC: huỷ luôn cùng giao dịch (`doiTrangThai`); hàng loạt vẫn bỏ em đó kèm câu (`cauLenhCho`);
 *  · `thongTinQuayLai` / `quayLaiHoc` — Quay lại học từ Lưu trữ: lớp cũ còn chạy → một bấm; lớp cũ đã kết thúc → chọn lớp (gợi ý cùng chương trình, cùng chi nhánh);
 *    lộ trình đã đóng (tạm dừng sau thi) / em kết thúc có KQ thi thật → panel Lộ trình mới; em kết thúc giữa khoá → đường Học lại sẵn có.
 */
import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { chayHenNgay, db, docKhiMo, docTruocGhi, gapLoiTam, ghiGop, theoLo, tx } from '../db.ts';
import { choSuaLichTest } from '../platform/moSuaLichTest.ts';
import { khoangTamDung } from './tamDung.ts';
import { dongXemMtThem, boChuongKetThuc, docTaoViec, gomKetThucHoc, khoaHenQuayLai, seGiaoTuyenLe, trongLuot, tuyenLe, tuyenLeHv } from '../worklist/tuyenLe.ts';
import { O_TRONG, LOI_TUAN_BAT_DAU, PERMISSIONS, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, cungThangTarget, duongHoSoHocVien, luuMon, routeGoiYLoTrinhMoi, tachKck, targetLenFt, tenRoute, tuanHopLe, tuanLich, type MonVao, type ViecSeGiao, type MucTieuLenh } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { HttpError, badRequest, canXacNhan, chuTuDo, conflict, forbidden, notFound, loi, nowIso } from '../util.ts';
import { can, coQuyenBuocTiepCtx, laAdminCua, loadPrincipal, nhomXuLy, quyenHoanTac, quyenTamXuLy, quyenTrangThai, require_, type Principal } from '../permissions.ts';
import { addJourney, notify, theoHen, vaiTheoHen, writeAudit } from '../platform/audit.ts';
import { DA_DOI_SAU, HOAN_TAC_PHUT, chupKhac, daoLai, luuGhiDao, timGhiDao, type DongChup } from '../platform/ghiDao.ts';
import { dongDaoChuyenNgay } from '../classes/hoanTacChuyenNgay.ts';
import { LY_DO_HOAN_TAC, apThiMonQuayLai, docChoTrangThai, ghiVeTamDung, hoanTacQuayLai as hoanTacQuayLaiCu, hocLai, loTrinhDoKetThuc, nhatKyKetThucGanNhat, setStudentStatus, traHenQuayLai, transferStudent, viecTrangThaiCuoi } from './students.ts';
import { docLenh, LOI_LENH_HEAD, huyLenh, khoaLenhNguoiKhac, khoiPhucLenh, quyenLenh, thiHanhLenhKhiQuayLai } from '../classes/lenhChuyen.ts';
import { tinhLaiBaoPh } from '../classes/lienPhongBan.ts';
import { suaTinBaoPh } from '../yThuc/baoPhTvv.ts';
import { chuKqGan, danhSachLopDich, docTenKhac, lopDichHopLe } from '../classes/luatLoTrinh.ts';
import { chanThemKck, docTarget, duocDatKck } from '../fasttrack/cycles.ts';
import { coTheChonBuocTiep, docThiTiep, gonLtm, lopCua, oHen, tgChu, trangThaiBuocTiep } from '../loTrinh/buocTiep.ts';
import { ketThucSau, boHenKetThuc } from '../loTrinh/henKetThuc.ts';
import { daBaoLucHen, dongBoViecHen, henKhongThanh, henToiTuan, thiHanhHen, type HenVao, type ViecHen } from '../worklist/viecHen.ts';

/** RKC-5b: lý do ghi vào quyết định chuyển lớp bị huỷ CÙNG Tạm dừng / Kết thúc học — Hoàn tác trạng thái tìm đúng quyết định này để trả lại. */
export const LY_DO_HUY_THEO_TRANG_THAI = 'Huỷ cùng Tạm dừng / Kết thúc học';

/**
 * RKC-5b (PTA 07/11): Hoàn tác Tạm dừng / Kết thúc học TRẢ LẠI quyết định chuyển lớp đã huỷ cùng lần đó (qua `khoiPhucLenh`: quyền lớp nguồn, em còn ở lớp
 * nguồn, tuần chưa tới, trong hạn giờ…). Không trả được → Hoàn tác trạng thái vẫn xong, trả câu báo kèm bước tiếp (web hiện ở toast). Gọi SAU khi trả trạng thái.
 * ponytail: lấy quyết định gắn dấu gần nhất, không buộc đúng lần đổi trạng thái đang hoàn tác — lệch chỉ khi đổi trạng thái hai lần trong hạn giờ khôi phục.
 */
export function traLaiLenhDaHuy(p: Principal, studentId: number): string | null {
  const l = db().prepare(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'huy' AND ly_do_huy = ? ORDER BY huy_luc DESC, id DESC LIMIT 1`)
    .get(studentId, LY_DO_HUY_THEO_TRANG_THAI) as any;
  if (!l) return null;
  let lyDo: string;
  try { const r = khoiPhucLenh(p, [l.id]); if (!r.failed.length) return null; lyDo = r.failed[0].message; } catch (e) { if (!(e instanceof HttpError)) throw e; lyDo = (e as any).details?.canXacNhan ? 'tuần bắt đầu đã qua' : e.message; }
  return `Chưa trả lại quyết định chuyển lớp (${lyDo}) — xem ở Chuyển lớp…`;
}

/** Câu khi em có quyết định chuyển lớp chờ mà người làm không huỷ được quyết định (hàng loạt nạp cả lô một lần). */
export const cauLenhCho = (tuanBatDau: string): string =>
  `HV đang có quyết định chuyển lớp chờ ${tuanLich(tuanBatDau, demoToday())} — Head phụ trách huỷ quyết định (Chuyển lớp…) hoặc làm việc này, rồi làm lại.`;

/**
 * "Khi lưu, web sẽ" của hộp Tạm dừng / Kết thúc học (k2, k3). `ketThuc` = ô "Có thể quay lại học" tắt. Em đã kết thúc / không tìm thấy không tính.
 * Số Case = Case chưa xong của em (cùng cách chọn của `closeCasesBySystem`); tạm dừng thì Case dừng hạn (`HV_DANG_HOC_SQL`), kết thúc thì đóng + PA đang chạy huỷ.
 */
export function tomTatTrangThai(ids: readonly number[], ketThuc: boolean): { dong: string[]; soCase: number; soPa: number } {
  const conn = db();
  const em: { id: number; status: string; lop: string | null; loTrinh: string | null }[] = [];
  theoLo([...ids], (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT s.id, s.status,
              (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = s.id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1) AS lop,
              (SELECT cy.route FROM learning_cycles cy WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.seq DESC LIMIT 1) AS route,
              (SELECT cy.route_ten FROM learning_cycles cy WHERE cy.student_id = s.id AND cy.status = 'active' ORDER BY cy.seq DESC LIMIT 1) AS route_ten
         FROM students s WHERE s.id IN (${ph}) AND s.status != 'finished'`,
    ).all(...lo) as any[]) {
      em.push({ id: r.id, status: r.status, lop: r.lop ?? null, loTrinh: tenRoute(r) });
    }
  });
  /* Chỉ em thực sự đổi: tạm dừng = em đang học; kết thúc = em chưa kết thúc. */
  const tinh = (ketThuc ? em : em.filter((e) => e.status === 'active')).map((e) => e.id);
  let soCase = 0, soPa = 0;
  theoLo(tinh, (lo, ph) => {
    soCase += (conn.prepare(`SELECT COUNT(*) n FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE COALESCE(sc.student_id, a.student_id) IN (${ph}) AND sc.status != 'done'`).get(...lo) as any).n;
    if (ketThuc) soPa += (conn.prepare(`SELECT COUNT(*) n FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE COALESCE(sc.student_id, a.student_id) IN (${ph}) AND sc.status != 'done' AND iv.status IN ('planned', 'started')`).get(...lo) as any).n;
  });
  return { dong: dongTomTat(em, ketThuc, soCase, soPa), soCase, soPa };
}

function dongTomTat(em: { status: string; lop: string | null; loTrinh: string | null }[], ketThuc: boolean, soCase: number, soPa: number): string[] {
  if (!em.length) return [];
  const ten = (n: number) => (n === 1 && em.length === 1 ? 'HV' : `${n} HV`);
  const mot = em.length === 1 ? em[0] : null;
  if (!ketThuc) {
    const dung = em.filter((e) => e.status === 'active');
    return [
      `Đưa ${ten(dung.length)} vào Lưu trữ · Tạm dừng`,
      mot ? `Giữ chỗ ở ${mot.lop ?? O_TRONG}${mot.loTrinh ? ` · lộ trình ${mot.loTrinh} đứng yên` : ''}` : 'Giữ chỗ ở lớp · lộ trình đứng yên',
      ...(soCase ? [`Đóng ${soCase} Case`] : []),
    ];
  }
  return [
    `Đưa ${ten(em.length)} vào Lưu trữ · Kết thúc học`,
    mot ? `Rời ${mot.lop ?? O_TRONG}${mot.loTrinh ? ` · kết thúc lộ trình ${mot.loTrinh}` : ''}` : 'Rời lớp · kết thúc lộ trình',
    ...(soCase ? [`Đóng ${soCase} Case${soPa ? ` · huỷ ${soPa} PA đang chạy` : ''}`] : []),
  ];
}

/** Quyết định chuyển lớp CHỜ của em (một dòng) — RKC: Kết thúc học huỷ nó luôn (N273 c1: Tạm dừng giữ) (người huỷ được quyết định ở lớp nguồn). */
function lenhChoCua(studentId: number): { id: number; tuan_bat_dau: string; lop_nguon_id: number; boi_canh: string; nguoi_ra_lenh: number } | null {
  return (db().prepare(`SELECT id, tuan_bat_dau, lop_nguon_id, boi_canh, nguoi_ra_lenh FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho' LIMIT 1`).get(studentId) as any) ?? null;
}
/** Câu chặn khi người này không huỷ được quyết định chờ — CÙNG luật `huyLenh` (`quyenLenh`, N63 ①: CX không huỷ quyết định Cuối khoá của Head). null = huỷ được. */
export const chanLenh = (p: Principal, l: NonNullable<ReturnType<typeof lenhChoCua>>): string | null =>
  quyenLenh(p, l) ? null : khoaLenhNguoiKhac(p, l) ? LOI_LENH_HEAD : cauLenhCho(l.tuan_bat_dau);

/**
 * GET /students/:id/trang-thai/xem-truoc — hộp một em: tóm tắt + câu chặn (nếu có). Ai xem được em thì đọc được; quyền làm do máy chủ kiểm lúc lưu.
 * RKC (chủ SP 07/11 "không chặn cứng"): có quyết định chuyển lớp chờ → thêm dòng "Huỷ quyết định…" (lưu = huỷ luôn); chỉ chặn khi người xem không huỷ được
 * quyết định (không có quyền ở lớp nguồn — nhờ Quản lý).
 */
export function xemTruocTrangThai(p: Principal, studentId: number, ketThuc: boolean): { dong: string[]; chan: string | null; huyLenh?: boolean; giuaChung?: boolean; viec?: ViecSeGiao[] } {
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  const dong = tomTatTrangThai([studentId], ketThuc).dong;
  /* N224 lệch 8: em Kết thúc học → Tạm dừng (`ketThucSangTamDung`) — `tomTatTrangThai` bỏ em kết thúc nên tự nói đích; chỉ đọc khi tóm tắt rỗng. */
  if (!ketThuc && !dong.length && (db().prepare('SELECT status FROM students WHERE id = ?').get(studentId) as any)?.status === 'finished') dong.push('Kết thúc học → Tạm dừng (vẫn ở Lưu trữ)');
  /* N177: Kết thúc giữa chừng → hộp hiện ô "Tạo việc" (mặc định tắt) — gửi `taoViec` khi lưu. */
  const dung = ketThuc ? dungGiuaChung(studentId) : null;
  const giua = dung ? { giuaChung: true, viec: seGiaoTuyenLe(p.userId, 'dung_hoc', [dung.lop], { khoa: studentId, tvv: dung.tvv }).get(dung.lop) ?? [] } : {};   // N367: việc sẽ giao, cho hộp báo
  const l = ketThuc ? lenhChoCua(studentId) : null;   // N273 c1: Tạm dừng giữ quyết định chuyển lớp
  if (!l) return { dong, chan: null, ...giua };
  const chan = chanLenh(p, l);   // rà PTA #1950 vòng 3: hộp xem trước khớp kết quả lưu
  if (chan) return { dong, chan, ...giua };
  return { dong: [...dong, `Huỷ quyết định chuyển lớp chờ ${tuanLich(l.tuan_bat_dau, demoToday())}`], chan: null, huyLenh: true, ...giua };
}

/**
 * N177 (chủ SP 08/12): Kết thúc học GIỮA CHỪNG = lộ trình đang chạy chưa có KQ thi thật (cùng điều kiện "có kết quả" của `cotSauThi`) và lớp đang học chưa kết thúc.
 * Trả lớp + tên + TVV (còn hoạt động) để tạo việc; null = kết thúc bình thường (chỉ chuông). Đọc TRƯỚC khi ghi danh đóng. Một câu.
 */
function dungGiuaChung(studentId: number): { lop: number; ten: string; tvv: number | null } | null {
  const r = db().prepare(`SELECT s.full_name AS ten, e.class_id AS lop, l.status AS ls,
      (SELECT u.id FROM users u WHERE u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL) AS tvv,
      EXISTS (SELECT 1 FROM learning_cycles c WHERE c.student_id = s.id AND c.status = 'active' AND (c.thi_that_khong_thi = 1 OR c.thi_that_s IS NOT NULL
        OR c.outcome_score IS NOT NULL OR COALESCE(c.outcome, 'unknown') != 'unknown')) AS da_thi
    FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status IN ('active', 'paused') JOIN classes l ON l.id = e.class_id
    WHERE s.id = ? AND s.status != 'finished' ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1`).get(studentId) as any;
  return r && !r.da_thi && r.ls !== 'finished' ? { lop: r.lop, ten: r.ten, tvv: r.tvv ?? null } : null;
}

const trangThaiCua = (id: number): string | undefined => (db().prepare('SELECT status FROM students WHERE id = ?').get(id) as any)?.status;

/** PR-09: em đã ở trạng thái đích trước khi bấm — một em (`doiTrangThai`) và hàng loạt (`khongDoi`) cùng câu. */
export const KHONG_DOI = 'Đã ở trạng thái này từ trước — không đổi gì.';

/** Câu báo sau khi lưu, đọc trạng thái THẬT của em. Web hiện đúng câu này. */
export function thongBaoTrangThai(s: { status: string; archived_at: string | null } | null | undefined): string | null {
  if (!s) return null;
  if (s.status === 'inactive') return 'Đã vào Lưu trữ · Tạm dừng';
  if (s.status === 'finished') return 'Đã vào Lưu trữ · Kết thúc học';   // NGHI-HOC-LUU-TRU: Kết thúc học luôn vào Lưu trữ
  return null;
}

/**
 * POST /students/:id/status — như `setStudentStatus`. Tạm dừng / Kết thúc học khi em có quyết định chuyển lớp chờ: RKC (B) — huỷ quyết định cùng giao dịch.
 * Hộp đã nêu dòng "Huỷ quyết định…" thì gửi `huyLenh: true` (không hỏi lại); đường khác → hỏi một câu. Người không huỷ được quyết định → câu chỉ đường.
 */
/** Đợt 28a (N437): cả lần đổi đi giao dịch gộp (`ghiGop`, db.ts); luật và câu ghi ở hàm dưới. */
export const doiTrangThai = (...a: Parameters<typeof doiTrangThaiGoc>): ReturnType<typeof doiTrangThaiGoc> => ghiGop(() => doiTrangThaiGoc(...a));
function doiTrangThaiGoc(p: Principal, studentId: number, b: { status: 'active' | 'inactive' | 'finished'; date?: string; reason?: string; endKind?: any; huyLenh?: boolean; taoViec?: unknown }) {
  docTruocGhi([() => trangThaiCua(studentId), ...docChoTrangThai(studentId), ...(b.status === 'finished' ? [() => lenhChoCua(studentId), () => dungGiuaChung(studentId)] : [])]);
  /* K11-02: ngoài phạm vi → 403 TRƯỚC câu chặn quyết định (không lộ); cùng cổng hộp xem trước. Người đổi được (`quyenTrangThai`) không hỏi thêm. */
  if (!quyenTrangThai(p, studentId)) require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  /* PR-09 (B4-02): em ĐÃ ở trạng thái đích (người khác vừa làm · Thử lại) → không ghi, không chuông, `khongDoi` để web không mời Hoàn tác (sẽ đảo việc người khác).
     `setStudentStatus` vẫn chạy để kiểm quyền + ngày như mọi lần lưu (cùng trạng thái → trả em, không ghi). */
  if (trangThaiCua(studentId) === b.status) {
    return { ...(setStudentStatus(p, studentId, b.status, b.date ?? demoToday(), b.reason) as any), khongDoi: true, thongBao: KHONG_DOI };
  }
  const l = b.status === 'finished' ? lenhChoCua(studentId) : null;   // N273 c1: Tạm dừng giữ quyết định chuyển lớp (lúc quay lại học mới thi hành)
  const chan = l ? chanLenh(p, l) : null;
  if (chan) throw l && khoaLenhNguoiKhac(p, l) ? forbidden(chan) : badRequest(chan);   // kiểm TRƯỚC khi ghi, cùng câu với hộp xem trước
  if (l && !b.huyLenh) canXacNhan('HV đang có quyết định chuyển lớp chờ {x} — huỷ quyết định rồi lưu?', { x: tuanLich(l.tuan_bat_dau, demoToday()) }, 'Huỷ quyết định và lưu');
  /* N177: Kết thúc học giữa chừng + tích "Tạo việc" → việc chính "Kết thúc học" + TVV báo PH · BPXL gỡ lịch MT; họ không nhận thêm chuông Kết thúc học. */
  const dung = b.status === 'finished' && docTaoViec('dung_hoc', b.taoViec) ? dungGiuaChung(studentId) : null;
  docKhiMo([() => quyenTrangThai(p, studentId), ...docChoTrangThai(studentId, b.status === 'active'), ...(l ? [() => docLenh(l.id)] : [])]);
  return gomKetThucHoc(p.userId, () => tx(() => {
    const s = setStudentStatus(p, studentId, b.status, b.date ?? demoToday(), b.reason, b.endKind ?? null, l ? { lenh: { id: l.id, huy: () => huyLenh(p, l.id, LY_DO_HUY_THEO_TRANG_THAI) } } : {}) as any;
    if (dung) boChuongKetThuc(tuyenLe(p, 'dung_hoc', { khoa: studentId, lop: dung.lop, hv: [{ id: studentId, ten: dung.ten }], tao: true, tvv: dung.tvv,
      dong: [`- Kết thúc học từ ${ngayNgan(b.date ?? demoToday())}`, ...(b.reason?.trim() ? [`- Lý do: ${b.reason.trim()}`] : [])] }));
    /* S3 L34: Tạm dừng / bảo lưu → việc (ô "Tạo việc", mặc định TẮT) hoặc chỉ chuông GVCN · BPXL. */
    if (b.status === 'inactive') tuyenLeHv(p, 'tam_dung', studentId, studentId, [`- Tạm dừng từ ${ngayNgan(b.date ?? demoToday())}`,
      ...(b.reason?.trim() ? [`- Lý do: ${b.reason.trim()}`] : [])], b.taoViec);
    return { ...s, thongBao: thongBaoTrangThai(s) };
  }));
}

export type CachQuayLai = 'hoc_tiep' | 'lo_trinh_moi';

/** Lộ trình FT mới nhất của em có mục Bước tiếp (có KQ thi thật / đã chọn) → id, để web mở panel Bước tiếp. */
function cycleLoTrinhMoi(p: Principal, studentId: number): number | null {
  const cy = db().prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND route IS NOT NULL ORDER BY seq DESC LIMIT 1`).get(studentId) as any;
  return cy && trangThaiBuocTiep(p, cy.id) ? cy.id as number : null;
}

/**
 * GET /students/:id/quay-lai — N224 ⑥ (chủ SP 15/12): Quay lại học = HAI cách, như nhau với em Tạm dừng và em Kết thúc học. **Học tiếp** = mở lại lộ trình dở
 * (MT chưa làm xếp tiếp từ tuần quay lại, giữ bậc vi phạm); **Lộ trình mới** = lộ trình mới từ tuần quay lại, reset bậc vi phạm. Lớp: lớp cũ nếu còn chạy, không thì
 * chọn lớp (`lop`, gợi ý `goiYId` cùng chương trình cùng chi nhánh). Lộ trình có Bước tiếp chờ chọn (`cycleId`) → cả hai cách làm ở panel Bước tiếp. Ai xem được em thì đọc được.
 */
export function thongTinQuayLai(p: Principal, studentId: number, /** Rà #2939 ⑩-6: `undefined` = GET (cả danh sách lớp) · `null` = không cần lớp · id = chỉ kiểm lớp đó. */ chiLop?: number | null) {
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
  const conn = db();
  const s = conn.prepare('SELECT id, status, finished_at, hen_quay_lai_tuan, hen_quay_lai FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  if (s.status !== 'inactive' && s.status !== 'finished') throw badRequest(DANG_HOC);
  /* N224 ⑧: lộ trình gần nhất (lộ trình, môn) — mặc định ô Kỹ năng học / Lộ trình của hộp; câu con trong cùng câu ghi danh (không thêm vòng mạng). */
  const enr = conn.prepare(`SELECT e.class_id, c.code, c.status AS class_status, c.programme_code, c.is_fast_track, c.route, c.branch_id,
    (SELECT json_array(lc.route, lc.mon_dang_ky) FROM learning_cycles lc WHERE lc.student_id = e.student_id ORDER BY lc.seq DESC LIMIT 1) AS lt_cuoi FROM enrollments e JOIN classes c ON c.id = e.class_id
    WHERE e.student_id = ? AND e.status IN ('paused', 'active', 'completed') ORDER BY CASE e.status WHEN 'completed' THEN 1 ELSE 0 END, e.id DESC LIMIT 1`).get(studentId) as any;
  const lopCu = enr ? { id: enr.class_id as number, code: enr.code as string, daKetThuc: enr.class_status === 'finished' } : null;
  /* Lộ trình dở: Tạm dừng — lộ trình còn mở; Kết thúc học — lộ trình đóng lúc Kết thúc (Học lại mở lại). Không còn → Học tiếp không có gì để mở. */
  const dangDo = s.status === 'inactive' ? conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1`).get(studentId) as any : null;
  const coLoTrinhDo = s.status === 'inactive' ? !!dangDo : loTrinhDoKetThuc(studentId, s.finished_at).length > 0;
  /* N224 ⑦: em Tạm dừng mà lộ trình dở đã có KQ thi thật CHƯA chọn bước tiếp → đi panel Bước tiếp (Học tiếp thẳng sẽ bỏ qua bước chọn). Đã chọn Học tiếp rồi mới tạm dừng → quay lại thường. */
  const btDo = dangDo ? trangThaiBuocTiep(p, dangDo.id) : null;
  const cycleId = s.status === 'finished' || !coLoTrinhDo ? cycleLoTrinhMoi(p, studentId) : btDo && !btDo.chon ? dangDo.id as number : null;
  const chonLop = !cycleId && (!lopCu || lopCu.daKetThuc);
  const xuLy = nhomXuLy(p, studentId);
  /* Sĩ số lớp chỉ cho người xếp được lớp (nhóm xử lý — như panel Học lại); GV xem được em không thấy sĩ số lớp khác.
     N224 ⑩ (chủ SP 15/12 đêm): ô Lớp LUÔN có — nhóm xử lý nhận danh sách lớp đang mở (lớp khác = Quay lại học + Chuyển lớp) trong CÙNG lần đọc này (không thêm request);
     người khác chỉ về lớp cũ (không nạp danh sách). */
  const nguonFt = !!enr?.is_fast_track;
  /* Rà #2939 ⑩-6: chỉ GET nạp cả danh sách (~70–125 câu); POST / sửa hẹn / lượt hẹn (trong giao dịch giữ khoá ghi) chỉ kiểm lớp đến. */
  const ds0: LopNhe[] = cycleId || !xuLy || chiLop === null ? [] : chiLop === undefined ? danhSachLopDich(lopCu?.id ?? -1, !!lopCu).lop : motLopDich(chiLop, lopCu?.id ?? -1);
  /* N224 ⑦ (bấm nhầm): lớp thường → lớp FT cần Target (`transferStudent` / `hocLai` chặn 400) — Target sẵn có như Chuyển lớp (`targetLenFt`: GVCN ghi ở Cuối khoá → khoá,
     cùng thang); null → web hỏi ô Target (`canHoiTarget`). Chỉ đọc khi có lớp FT để chọn. */
  const coLopFt = !nguonFt && ds0.some((l) => l.ft);
  const lt = coLopFt && lopCu ? conn.prepare('SELECT muc_tieu FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?').get(studentId, lopCu.id) as any : null;
  const cyc = coLopFt ? conn.prepare(`SELECT programme_code, route, target_score, khong_cam_ket FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`).get(studentId) as any : null;
  const ds = ds0.map((l) => (coLopFt && l.ft ? {
    ...l, targetSan: targetLenFt({ lt: lt ? { mucTieu: lt.muc_tieu ?? null } : null, khoa: cyc && !cyc.route && cungThangTarget(cyc.programme_code, l.ma) ? { target: cyc.target_score ?? null, kck: !!cyc.khong_cam_ket } : null }) as MucTieuLenh | null,
  } : l));
  const cung = ds.filter((l) => enr && l.chiNhanhId === enr.branch_id && l.ma === (enr.programme_code ?? null) && l.ft === !!enr.is_fast_track);
  /* N273 c1: em Tạm dừng giữ quyết định chuyển lớp — quay lại từ tuần của lệnh trở đi thì vào lớp đích (`thiHanhLenhKhiQuayLai`); web nói đúng lớp vào.
     Lớp cũ đã kết thúc → vẫn chọn lớp, gợi ý lớp đích của lệnh. Một câu, chỉ em Tạm dừng. */
  const lc = s.status === 'inactive' ? conn.prepare(`SELECT l.tuan_bat_dau AS tuan, l.lop_dich_id AS id, c.code AS lopMa FROM lenh_chuyen_lop l LEFT JOIN classes c ON c.id = l.lop_dich_id
    WHERE l.student_id = ? AND l.trang_thai = 'cho'`).get(studentId) as { tuan: string; id: number | null; lopMa: string | null } | undefined : undefined;
  const lenhCho = lc?.id ? { tuan: lc.tuan, lopMa: lc.lopMa, lopId: lc.id } : null;
  const goiY = (lc && ds.find((l) => l.id === lc.id)) || (cung.find((l) => l.route === enr?.route) ?? cung[0] ?? null);
  /* MỘT cổng cho cờ web và POST: Bước tiếp → người chọn được Bước tiếp; Học tiếp về lớp cũ → thêm GV `student.edit` (OV-11d, giờ như nhau TD / KT); còn lại nhóm xử lý. */
  const quyen = (cach: CachQuayLai) => cycleId ? coTheChonBuocTiep(p, cycleId) : cach === 'hoc_tiep' && !chonLop ? quyenTrangThai(p, studentId) : xuLy;
  const cach = (k: CachQuayLai) => {
    const lyDo = k === 'hoc_tiep' && !cycleId && !coLoTrinhDo ? KHONG_LO_TRINH_DO : quyen(k) ? null : cycleId ? LY_DO_BUOC_TIEP : chonLop ? LY_DO_CHON_LOP : k === 'lo_trinh_moi' ? LY_DO_LO_TRINH_MOI : LY_DO_QUAY_LAI;
    return { duoc: !lyDo, lyDo };
  };
  const hocTiep = cach('hoc_tiep'), loTrinhMoi = cach('lo_trinh_moi');
  /* Đợt 53c: ẩn ô KCK với người không đặt được, như panel Chuyển lớp. Đang có KCK (lộ trình gần nhất, hẹn) thì ai cũng thấy: cùng luật `lamQuayLai`. Chỉ hỏi khi có lớp FT phải ghi Target. */
  const hoiKck = ds.some((l) => (l as { targetSan?: MucTieuLenh | null }).targetSan === null);
  /* `tamDung` (giữ cho web cũ). */
  const [ltRoute, ltMon] = enr?.lt_cuoi ? JSON.parse(enr.lt_cuoi) as [string | null, string | null] : [null, null];
  const loTrinhCuoi = { route: ltRoute, mon: ltMon ? JSON.parse(ltMon) as string[] : null, routeGoiY: routeGoiYLoTrinhMoi(ltRoute) };
  /* N224 ⑩: hẹn đang chờ (tuần sau) — hộp mở lại đúng lựa chọn đã hẹn, sửa / huỷ được trước tuần đó. */
  const vaoHen = s.hen_quay_lai_tuan ? (JSON.parse(s.hen_quay_lai) as HenQuayLai).vao : null;
  /* Rà #2939 ⑩-2: mã lớp đã hẹn — người xem không có lớp đó trong `lop` (GV, lớp đã đóng) vẫn thấy đúng lớp; một câu, chỉ khi hẹn lớp khác. */
  const lopMa = vaoHen?.lopMoiId ? (conn.prepare('SELECT code FROM classes WHERE id = ?').get(vaoHen.lopMoiId) as any)?.code ?? null : null;
  const hen = vaoHen ? { tuan: s.hen_quay_lai_tuan as string, ...vaoHen, ...(vaoHen.lopMoiId ? { lopMa } : {}) } : null;
  /* Đợt 13 (N367): việc sẽ giao nếu Lộ trình mới ngay hôm nay, theo từng lớp chọn được, cho hộp báo — chỉ GET, một lần đọc cho cả danh sách lớp. */
  const viecMoi: Record<number, ViecSeGiao[]> = chiLop === undefined && !cycleId && loTrinhMoi.duoc
    ? Object.fromEntries(seGiaoTuyenLe(p.userId, 'lo_trinh_moi', [...new Set([...(lopCu && !chonLop ? [lopCu.id] : []), ...ds.map((l) => l.id)])])) : {};
  return { viecMoi, lopCu, cycleId, chonLop, doiLop: xuLy, hen, lenhCho, tuanLenh: lc?.tuan ?? null, tamDung: s.status === 'inactive', nguonFt, ...(hoiKck ? { datKck: !!cyc?.khong_cam_ket || tachKck(vaoHen?.mucTieu).kck || duocDatKck(p, studentId) } : {}), loTrinhCuoi, lop: ds, goiYId: goiY?.id ?? null, hocTiep, loTrinhMoi,
    /* N539 ⑪: chỉ hộp (GET) và người xếp được MT; web tự đếm tuần theo tuần quay lại đang chọn. */
    nghiTu: chiLop === undefined && dangDo && ltRoute && !cycleId && hocTiep.duoc && choSuaLichTest(p, { classId: lopCu?.id ?? null, studentId }) ? khoangTamDung([studentId])[studentId]?.at(-1)?.tu ?? null : null,
    duoc: hocTiep.duoc || loTrinhMoi.duoc, lyDo: hocTiep.duoc || loTrinhMoi.duoc ? null : loTrinhMoi.lyDo };
}

type VaoQuayLai = { cach?: unknown; lopMoiId?: unknown; date?: unknown; tuan?: unknown; taoViec?: unknown; mucTieu?: unknown;
  thiTiep?: unknown; monDangKy?: unknown; route?: unknown; routeTen?: unknown;
  /** N539 ⑳: khoá chung của một lần bấm Quay lại học nhiều HV → gom một tin (`trongLuot`). */ luot?: unknown };
/** N224 ⑩: hẹn Quay lại học (`students.hen_quay_lai`, JSON) — đầu vào đã kiểm + người hẹn; `truoc` = hẹn bị lần lưu này thay (Hoàn tác trả về). */
type HenQuayLai = { tuan: string; vao: VaoQuayLai & { cach: CachQuayLai }; nguoi: number; luc: string; truoc?: HenQuayLai | null; /** N543: việc, tin đã sinh lúc lưu hẹn. */ viecHen?: ViecHen | null };
const HEN_CUA = 'SELECT hen_quay_lai_tuan AS t, hen_quay_lai AS j FROM students WHERE id = ?';
const GHI_HEN = `UPDATE students SET hen_quay_lai_tuan = ?, hen_quay_lai = ? WHERE id = ? AND status IN ('inactive', 'finished')`;
/** Rà #2939 ⑩-4: ghi hẹn chỉ khi HV còn ở Lưu trữ (đường khác vừa cho học lại → 409, không ghi hẹn mồ côi). */
/** N543: hẹn Quay lại học → việc của nó. Lớp = lớp đã chọn, lớp của quyết định chuyển lớp tới tuần trước tuần hẹn, hoặc lớp cũ. */
function moTaHen(sid: number, tuan: string, vao: HenQuayLai['vao']): HenVao | null {
  const conn = db();
  const c = conn.prepare('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(sid) as any;
  const cu = conn.prepare(`SELECT e.class_id AS id, c.code, (SELECT l.lop_dich_id FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho' AND l.tuan_bat_dau <= ?1 AND s.status = 'inactive') AS lenh
    FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN students s ON s.id = e.student_id
    WHERE e.student_id = ?2 AND e.status IN ('paused', 'active', 'completed') ORDER BY CASE e.status WHEN 'completed' THEN 1 ELSE 0 END, e.id DESC LIMIT 1`).get(tuan, sid) as { id: number; code: string; lenh: number | null } | undefined;
  const lop = lopCua(Number(vao.lopMoiId) || (cu?.lenh ?? cu?.id));
  if (!lop) return null;
  const moi = vao.cach === 'lo_trinh_moi', route = moi && lop.ft ? String(vao.route || routeGoiYLoTrinhMoi(c?.route)) : null;
  const o = oHen({ ...c, student_id: sid }, { chon: vao.cach, route, routeTen: route === ROUTE_KHAC ? String(vao.routeTen ?? c?.route_ten ?? '') || null : null, lop: lop.code, ft: !!lop.ft && (moi || !!c?.route), tuan,
    target: vao.mucTieu != null && vao.mucTieu !== '' ? String(vao.mucTieu) : c ? tgChu(c) : null, thiTiep: typeof vao.thiTiep === 'string' ? vao.thiTiep : null,
    mon: vao.monDangKy !== undefined ? luuMon(vao.monDangKy as MonVao) : c?.route ? c.mon_dang_ky ?? null : null });
  const loai = moi ? 'lo_trinh_moi' : 'quay_lai';
  const khac = !!cu && cu.id !== lop.id, kq = moi && khac ? chuKqGan(c) : null;   // N559: chỉ Lộ trình mới sang lớp khác
  return { loai, khoa: khoaHenQuayLai(sid), lop: lop.id, tuan, tao: docTaoViec(loai, vao.taoViec), o: moi ? o : [['Quay lại học', 'Học tiếp'], ...o], tuLop: cu && cu.id !== lop.id ? cu.code : null, ...(cu && (moi || !vao.lopMoiId) && cu.id !== lop.id ? { lopCu: cu.id } : {}), quayLai: true, phu: moi ? (kq ? [kq.dong] : []) : dongXemMtThem(sid, tuan, true), ...(moi && khac ? { gon: gonLtm(o, kq) } : {}) };
}
const ttHv = (sid: number): string => (db().prepare('SELECT status FROM students WHERE id = ?').get(sid) as { status: string }).status;
/** Hẹn cũ trở lại sau Hoàn tác Quay lại học → việc của nó trở lại theo. */
export function viecKhiTraHen(p: Principal, sid: number, j: string, tuan: string): string {
  const h = JSON.parse(j) as HenQuayLai;
  return h.viecHen ? JSON.stringify({ ...h, viecHen: dongBoViecHen(p, sid, h.viecHen, moTaHen(sid, tuan, h.vao), { chu: 'Đổi hẹn' }) }) : j;
}
export const ghiHen = (tuan: string | null, j: string, id: number) => { if (!db().prepare(GHI_HEN).run(tuan, j, id).changes) throw conflict('Học viên đã học lại — hẹn quay lại học không còn dùng.'); };

/**
 * POST /students/:id/quay-lai { cach, lopMoiId?, tuan?, … } — N224 ⑩ (chủ SP 15/12 đêm): `tuan` = "Ngay hôm nay" (mặc định — làm ngay như trước) hoặc Thứ Hai sau tuần
 * này (`tuanHopLe`, cùng luật Chuyển lớp) = HẸN: kiểm đủ như lưu ngay (quyền, lớp, Target, lộ trình, Thi tiếp, môn) rồi chỉ ghi hẹn — em ở nguyên Lưu trữ tới tuần đó
 * (như "Hẹn bắt đầu" của Bước tiếp), tới tuần thì `chayHenQuayLai` làm đúng lựa chọn đó với ngày = Thứ Hai đã hẹn. Lưu lại = sửa hẹn.
 */
/** Đợt 37a: sang lớp khác chụp cả dữ liệu của HV để Hoàn tác → giao dịch gộp (`ghiGop`, db.ts). */
export const quayLaiHoc = (...a: Parameters<typeof quayLaiGoc>): ReturnType<typeof quayLaiGoc> => trongLuot(a[2].luot, () => (a[2].lopMoiId ? ghiGop(() => quayLaiGoc(...a)) : quayLaiGoc(...a)));
function quayLaiGoc(p: Principal, studentId: number, o: VaoQuayLai) {
  const homNay = demoToday();
  const tuan = o.tuan === undefined || o.tuan === null || o.tuan === '' ? homNay : String(o.tuan);
  if (!tuanHopLe(tuan, homNay)) throw badRequest(LOI_TUAN_BAT_DAU);
  /* Rà #2939 ⑩-2: hẹn sang lớp khác do nhóm xử lý đặt — người không đổi được lớp không lưu đè (kể cả quay lại ngay), như Huỷ hẹn. */
  const r0 = db().prepare(HEN_CUA).get(studentId) as any;
  if (r0?.t && (JSON.parse(r0.j) as HenQuayLai).vao.lopMoiId && !nhomXuLy(p, studentId)) throw forbidden(LY_DO_DOI_LOP);
  if (tuan === homNay) {
    const ngay = typeof o.date === 'string' && o.date ? o.date : homNay;
    if (!r0?.t) return lamQuayLai(p, studentId, o, ngay, false, true);
    /* Rà #2939 ⑩-3: HV đang học lại → trigger bỏ hẹn; ghi hẹn bị bỏ SAU dòng trạng thái để Hoàn tác Quay lại học trả lại (`traHenQuayLai`). */
    const daHen = JSON.parse(r0.j) as HenQuayLai, som = daBaoLucHen(daHen.viecHen, ttHv(studentId));
    const vaoNgay = som ? lamQuayLai(p, studentId, o, ngay, true) : null;
    const chay = () => tx(() => {
      let j = r0.j as string;
      /* N543: bắt đầu sớm một hẹn đã sinh việc → việc giữ, đổi theo lần này, không sinh lại. */
      const vh = vaoNgay ? dongBoViecHen(p, studentId, daHen.viecHen, moTaHen(studentId, homNay, vaoNgay), { chu: 'Quay lại học' }) : null;
      if (vh) ghiHen(r0.t, j = JSON.stringify({ ...daHen, viecHen: vh }), studentId);
      const lam = () => lamQuayLai(p, studentId, o, ngay, false, true);
      const kq = vh && !vh.huy ? thiHanhHen(vh, studentId, p.userId, lam) : lam();
      writeAudit({ actorUserId: p.userId, action: 'student.hen_quay_lai', entityType: 'student', entityId: studentId,
        before: { henQuayLai: r0.t }, after: { henQuayLai: null, _nguon: 'Quay lại học', _hen: j } });
      return kq;
    });
    return vaoNgay ? ghiGop(chay) : chay();
  }
  const vao = lamQuayLai(p, studentId, o, tuan, true);
  return tx(() => {
    const r = db().prepare(HEN_CUA).get(studentId) as any;
    const cu = r?.t ? { ...(JSON.parse(r.j) as HenQuayLai), truoc: null, viecHen: undefined } : null;
    const moi: HenQuayLai = { tuan, vao, nguoi: p.userId, luc: nowIso(), truoc: cu };
    moi.viecHen = dongBoViecHen(p, studentId, r?.j ? (JSON.parse(r.j) as HenQuayLai).viecHen : null, moTaHen(studentId, tuan, vao), { chu: 'Đổi hẹn', chup: true });
    ghiHen(tuan, JSON.stringify(moi), studentId);
    writeAudit({ actorUserId: p.userId, action: 'student.hen_quay_lai', entityType: 'student', entityId: studentId,
      before: { henQuayLai: cu?.tuan ?? null }, after: { henQuayLai: tuan, cach: vao.cach, lopMoiId: vao.lopMoiId ?? null } });
    return { hen: tuan, luc: moi.luc };
  });
}

/**
 * POST /students/:id/hen-quay-lai { lam } — N224 ⑩: `huy` Huỷ hẹn (một bấm) · `khoi_phuc` Hoàn tác của Huỷ (tuần hẹn chưa tới) · `hoan_tac` Hoàn tác của lần lưu hẹn
 * (về hẹn trước nếu có, không thì bỏ). Quyền = quyền của cách đã hẹn (+ nhóm xử lý khi hẹn lớp khác) — như lúc lưu.
 */
export function suaHenQuayLai(p: Principal, studentId: number, lam: unknown, luc?: unknown) {
  if (lam !== 'huy' && lam !== 'hoan_tac' && lam !== 'khoi_phuc') throw badRequest('Thao tác không hợp lệ.');
  const tt = thongTinQuayLai(p, studentId, null);
  const homNay = demoToday();
  const conTuan = (t: string) => tuanHopLe(t, homNay) && t !== homNay;
  /* Rà #2939 ⑩-7: đọc hẹn TRONG giao dịch — Hoàn tác chỉ đảo đúng lần lưu đã bấm (`luc`); người khác vừa lưu hẹn mới → 409. */
  return tx(() => {
    const r = db().prepare(HEN_CUA).get(studentId) as any;
    const h = r?.j ? JSON.parse(r.j) as HenQuayLai : null;
    if (!h) throw badRequest('Học viên không có hẹn quay lại học.');
    const c = h.vao.cach === 'lo_trinh_moi' ? tt.loTrinhMoi : tt.hocTiep;
    if (!c.duoc) throw forbidden(c.lyDo ?? LY_DO_QUAY_LAI);
    if (h.vao.lopMoiId && !tt.doiLop) throw forbidden(LY_DO_DOI_LOP);
    let ghi: [string | null, HenQuayLai];
    if (lam === 'khoi_phuc') {
      if (r.t) return { hen: r.t as string };
      if (!conTuan(h.tuan)) throw badRequest('Tuần hẹn đã tới — mở Quay lại học để chọn lại.');
      ghi = [h.tuan, h];
    } else {
      if (!r.t) throw badRequest('Hẹn quay lại học đã huỷ.');
      if (lam === 'hoan_tac' && luc !== h.luc) throw conflict('Hẹn đã được sửa sau lần lưu này — mở Quay lại học để xem hẹn mới.');
      ghi = lam === 'hoan_tac' && h.truoc ? [conTuan(h.truoc.tuan) ? h.truoc.tuan : null, h.truoc] : [null, h];
    }
    ghi[1] = { ...ghi[1], viecHen: dongBoViecHen(p, studentId, h.viecHen, ghi[0] ? moTaHen(studentId, ghi[0], ghi[1].vao) : null, { chu: 'Huỷ hẹn' }) };
    ghiHen(ghi[0], JSON.stringify(ghi[1]), studentId);
    writeAudit({ actorUserId: p.userId, action: 'student.hen_quay_lai', entityType: 'student', entityId: studentId,
      before: { henQuayLai: r.t ?? null }, after: { henQuayLai: ghi[0], _nguon: lam === 'huy' ? 'Huỷ hẹn' : 'Hoàn tác' } });
    return { hen: ghi[0] };
  });
}

export const docHenQuayLai = (homNay: string, gioiHan: number) => db().prepare('SELECT id FROM students WHERE hen_quay_lai_tuan IS NOT NULL AND hen_quay_lai_tuan <= ? ORDER BY hen_quay_lai_tuan, id LIMIT ?').all(homNay, gioiHan) as any[];   // ponytail: `gioiHan` HV / lượt, lượt sau làm tiếp

/**
 * N224 ⑩: HẸN QUAY LẠI HỌC tới tuần — cron Thứ Hai (`chotVangDinhKy`) + quét khi đọc (`quetLenhDenHan`), như `batDauHenDenHan`. Một câu rẻ khi không có gì đến hạn (chỉ mục
 * `idx_student_hen_quay_lai`); mỗi em một giao dịch, đọc lại trong giao dịch (chạy hai lần liền → lần hai không làm gì). Ngày quay lại = đúng Thứ Hai đã hẹn, dưới tên
 * người hẹn. Xong → em đang học, trigger `trg_hen_quay_lai_het` bỏ hẹn. Không làm được → bỏ hẹn (em ở nguyên Lưu trữ), ghi Hành trình + báo người hẹn chọn lại.
 */
export function chayHenQuayLai(homNay = demoToday(), /** Rà #2939 ⑩-6: quét trên đường GET chỉ vài HV; cron 20. */ gioiHan = 20): number {
  const ds = docHenQuayLai(homNay, gioiHan);
  let n = 0;
  for (const { id } of ds) {
    let nguoi: number | null = null;
    try {
      theoHen('Quay lại học', () => tx(() => {
        const r = db().prepare(HEN_CUA).get(id) as any;
        if (!r?.t || r.t > homNay) return;
        const h = JSON.parse(r.j) as HenQuayLai;
        nguoi = h.nguoi;
        if (ttHv(id) === 'finished' && ketThucSau(id, h.luc)) { boHenKetThuc({ userId: 0 }, id, { hen_quay_lai_tuan: r.t, hen_quay_lai: r.j }); return; }   // N555
        const lam = () => lamQuayLai(vaiTheoHen(loadPrincipal(h.nguoi)), id, h.vao, r.t);
        const vh = henToiTuan(h.nguoi, id, h.viecHen, ttHv(id));
        if (vh) thiHanhHen(vh, id, h.nguoi, lam); else lam();   // N543: việc đã sinh lúc lưu hẹn
        n++;
      }));
    } catch (e) {
      const msg = String((e as Error)?.message ?? e).slice(0, 300);
      console.error('[quay-lai] hẹn', id, msg);
      /* Rà #2939 ⑩-1: chỉ lỗi nghiệp vụ (4xx: lớp đóng, quyền, Target…) mới bỏ hẹn + báo; máy chủ bận (503), mất mạng Turso, lỗi 5xx → GIỮ hẹn, lượt sau thử lại.
         ponytail: lỗi không phải 4xx lặp mãi thì thử lại mỗi lượt quét (log), sửa dữ liệu / mã rồi tự chạy. */
      if (!(e instanceof HttpError && e.status >= 400 && e.status < 500)) { if (gapLoiTam(e) === 'dung') break; continue; }
      try {
        tx(() => {
          const r = db().prepare(HEN_CUA).get(id) as any;
          if (!r?.t) return;
          db().prepare(GHI_HEN).run(null, null, id);
          henKhongThanh((JSON.parse(r.j) as HenQuayLai).viecHen, msg);
          if (msg === DANG_HOC) return;   // em đã học lại bằng đường khác — hẹn hết việc, không báo
          addJourney({ studentId: id, eventType: 'note', eventDate: homNay, title: 'Hẹn quay lại học không thành', detail: msg, createdBy: null, dedupKey: `hen_quay_lai_loi:${id}:${r.t}` });
          const ten = (db().prepare('SELECT full_name FROM students WHERE id = ?').get(id) as any)?.full_name ?? 'học viên';
          if (nguoi) notify({ nhom: 'viec', userId: nguoi, kind: 'hen_quay_lai_loi', title: `Chưa quay lại học được · ${ten}`, body: `${msg} Mở Quay lại học để chọn lại.`,
            entityType: 'student', entityId: id, dedupKey: `hen_quay_lai_loi:${id}:${r.t}`, duong: duongHoSoHocVien(id) });
        });
      } catch (e2) { console.error('[quay-lai] ghi lỗi hẹn', id, e2); }
    }
  }
  return n;
}

/**
 * Làm Quay lại học với ngày `date` (hôm nay, hoặc Thứ Hai đã hẹn khi `chayHenQuayLai` chạy). `chiKiem`: kiểm đủ rồi trả đầu vào đã kiểm, KHÔNG ghi (lưu hẹn).
 * N224 ⑥. Học tiếp: Tạm dừng → đang học lại (lớp cũ, hoặc Chuyển lớp cùng giao dịch khi lớp cũ đã
 * kết thúc); Kết thúc học → Học lại mở lại lộ trình dở. Lộ trình mới: Học lại với lộ trình MỚI + reset bậc (em Tạm dừng: Kết thúc nối trước, cùng giao dịch).
 * Hoàn tác mọi cách = `hoanTacQuayLai`; Học tiếp sang lớp khác, hoặc về lớp cũ mà quyết định chuyển lớp đưa sang lớp đích, thì đảo bản ghi `chup` lưu (máy chạy hẹn không chụp). Lộ trình có Bước tiếp chờ chọn → 400 chỉ đường panel Bước tiếp.
 */
function lamQuayLai(p: Principal, studentId: number, o: VaoQuayLai, date: string, chiKiem?: false, chup?: boolean): any;
function lamQuayLai(p: Principal, studentId: number, o: VaoQuayLai, date: string, chiKiem: true): HenQuayLai['vao'];
function lamQuayLai(p: Principal, studentId: number, o: VaoQuayLai, date: string, chiKiem = false, chup = false): any {
  const chon = o.lopMoiId === undefined || o.lopMoiId === null || o.lopMoiId === '' ? null : Number(o.lopMoiId);
  const tt = thongTinQuayLai(p, studentId, chon);
  const cach: CachQuayLai = o.cach === 'lo_trinh_moi' ? 'lo_trinh_moi' : 'hoc_tiep';
  if (tt.cycleId) throw badRequest('Lộ trình cũ đã có kết quả thi thật — chọn Học tiếp / Lộ trình mới ở Bước tiếp.');
  const c = cach === 'hoc_tiep' ? tt.hocTiep : tt.loTrinhMoi;
  if (!c.duoc) throw c.lyDo === KHONG_LO_TRINH_DO ? badRequest(c.lyDo) : forbidden(c.lyDo!);
  /* N224 ⑩: ô Lớp luôn có — lớp cũ còn mở = không đổi lớp; lớp khác = Quay lại học + Chuyển lớp: nhóm xử lý, lớp trong danh sách lớp đang mở. */
  const lopMoiId = chon !== null && !tt.chonLop && chon === tt.lopCu?.id ? null : chon;
  if (tt.chonLop && lopMoiId === null) throw loi(400, 'Lớp {x} đã kết thúc — chọn lớp để HV quay lại học.', { x: tt.lopCu?.code ?? 'cũ' });
  if (lopMoiId !== null && !tt.doiLop) throw forbidden(LY_DO_DOI_LOP);
  const lopDen = lopMoiId === null ? null : tt.lop.find((l) => l.id === lopMoiId);
  if (lopMoiId !== null && !lopDen) throw badRequest('Lớp này không nhận HV quay lại — chọn lớp đang mở trong danh sách.');
  /* N224 ⑦: Target khi lên FT — ô web (`mucTieu`), không có thì Target sẵn có của lớp đó; cả hai trống → máy chủ chặn "Lên FT cần Target." như cũ. */
  const tsan = lopMoiId ? (tt.lop.find((l) => l.id === lopMoiId) as { targetSan?: MucTieuLenh | null } | undefined)?.targetSan ?? null : null;
  const mucTieu = (o.mucTieu === undefined || o.mucTieu === null || o.mucTieu === '' ? tsan : o.mucTieu) as number | string | null;
  if (lopDen?.ft && !tt.nguonFt && mucTieu === null) throw badRequest('Lên FT cần Target.');
  /* Rà #2939 ⑩-5: Target sai (12) → 400 lúc lưu hẹn, không mang tới tuần. ⑩: kiểm TRƯỚC (hẹn không được mang lỗi tới tuần đó). */
  if (o.mucTieu !== undefined && o.mucTieu !== null && o.mucTieu !== '' && docTarget(o.mucTieu).kck) {   // Đợt 52: KCK sẵn có = của lộ trình gần nhất, hoặc hẹn người khác đã đặt
    const hen = (db().prepare(HEN_CUA).get(studentId) as any)?.j;
    chanThemKck(p, studentId, true, (db().prepare('SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(studentId) as any)?.k
      || (hen && tachKck((JSON.parse(hen) as HenQuayLai).vao.mucTieu).kck));
  }
  const tamDung = (db().prepare('SELECT status FROM students WHERE id = ?').get(studentId) as any).status === 'inactive';
  /* N224 ⑧ (chủ SP 15/12): Thi tiếp (ngày / tháng) + Kỹ năng học — như Học tiếp ở Bước tiếp; kiểm TRƯỚC khi ghi. */
  const thiTiep = docThiTiep(o.thiTiep, demoToday());
  let mon: string | null | undefined;
  if (o.monDangKy !== undefined) try { mon = luuMon(o.monDangKy as MonVao); } catch (e: any) { throw badRequest(e.message); }
  const dong = [`- Quay lại học từ ${ngayNgan(date)}`];
  /* Đợt 37a, 45: về lớp cũ mà quyết định chuyển lớp đã tới tuần → thi hành ngay trong lượt này (vào lớp đích; Đợt 39b-3: Bảo lưu / Dừng học thì bỏ quyết định), nên cũng chụp để Hoàn tác như sang lớp khác. */
  const theoLenh = chup && tamDung && !lopMoiId && tt.lopCu && tt.tuanLenh && tt.tuanLenh <= date ? [tt.lopCu.id, ...(tt.lenhCho?.lopId ? [tt.lenhCho.lopId] : [])] : null;
  /* Đợt 61: tin gửi trước khi thi hành quyết định (người nhận theo lớp cũ), chữ ghi lớp HV sẽ vào. ponytail: quyết định bị luật từ chối lúc thi hành (hiếm, người ra quyết định có tin lỗi) thì chữ vẫn ghi lớp đích. */
  const vaoLop = tamDung && !lopMoiId && tt.lenhCho && tt.lenhCho.tuan <= date ? tt.lenhCho.lopMa : null;
  const xong = <R>(fn: () => R) => (): R => { const r = fn(); tinhLaiBaoPh([studentId]); return r; };   // Đợt 76b (N581 câu 28): PH đang tin sai lớp thì đúng một việc báo
  const ghiLopCu = <R>(fn: () => R): R => (theoLenh ? ghiGop(() => tx(() => chupDoiLop(p, studentId, theoLenh, xong(fn)))) : tx(xong(fn)));
  if (cach === 'lo_trinh_moi') {
    /* Rà PTA #2939 ⑦: em Tạm dừng — ngày quay lại không trước ngày Tạm dừng (như Học tiếp, `setStudentStatus`), kiểm TRƯỚC bước nối Kết thúc. */
    const ngayDung = tamDung ? (db().prepare(`SELECT MAX(event_date) d FROM journey_events WHERE student_id = ? AND event_type = 'pause'`).get(studentId) as any)?.d as string | null : null;
    if (ngayDung && date < ngayDung) throw loi(400, 'Ngày quay lại không được trước ngày tạm dừng ({x}).', { x: ngayNgan(ngayDung) });
    /* N224 ⑧: lộ trình LT1 · LT2 · RF · Khác (+ Tên) như panel Lộ trình mới — mặc định `routeGoiYLoTrinhMoi`; lộ trình + môn chỉ khi lớp đích FT (N22 ④).
       Không gửi "Thi tiếp" → giữ dự kiến thi lộ trình cũ như trước (`giuThi`). Hoàn tác gỡ cả lộ trình mới (lịch + môn đi theo). */
    const cuoi = db().prepare('SELECT id, route, route_ten, mon_dang_ky FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(studentId) as any;
    const route = o.route === undefined || o.route === null || o.route === '' ? routeGoiYLoTrinhMoi(cuoi?.route) : String(o.route);
    if (!(ROUTE_LO_TRINH_MOI as readonly string[]).includes(route)) throw badRequest('Lộ trình không hợp lệ — chọn LT1, LT2, LT3, RF hoặc Khác.');
    const henCu = (db().prepare(HEN_CUA).get(studentId) as any)?.j;   // N381: tên đã hẹn trước Đợt 17 vẫn giữ
    const routeTen = route === ROUTE_KHAC ? docTenKhac(o.routeTen, cuoi?.route_ten, henCu && (JSON.parse(henCu) as HenQuayLai).vao.routeTen) : null;
    if (route === ROUTE_KHAC && !routeTen) throw badRequest('Ghi tên lộ trình "Khác".');
    const denFt = lopMoiId ? !!tt.lop.find((l) => l.id === lopMoiId)?.ft : !!tt.nguonFt;
    const sauThi = denFt && cuoi ? { route, routeTen, boTarget: false, cuoiId: cuoi.id as number, monDangKy: mon !== undefined ? mon : cuoi.route ? cuoi.mon_dang_ky ?? null : null, giuThi: true } : null;
    if (chiKiem) { kiemLopDen(p, studentId, lopMoiId); return daKiem(cach, lopMoiId, o); }
    return ghiLopCu(() => {
      if (tamDung) setStudentStatus(quyenTamXuLy(p, studentId), studentId, 'finished', date, 'Quay lại học — Lộ trình mới', undefined, { giuViec: true });   // bước nối, như Bước tiếp › Lộ trình mới
      /* ⑦: lớp cũ CHƯA kết thúc (`chonLop` false) mà đã đóng lúc này (lưới an toàn — N229 bỏ đóng ngay khi hết em) thì mở lại cùng giao dịch; Hoàn tác đóng lại. */
      const kq = hocLai(p, studentId, { date, lyDo: 'Quay lại học — Lộ trình mới', lopMoiId, moiLoTrinh: true, resetBac: true, tuTamDung: tamDung, moLaiLop: !tt.chonLop, quayLai: true, taoViec: o.taoViec, mucTieu, thangThi: thiTiep, sauThi, vaoLop });
      if (tamDung && !lopMoiId) thiHanhLenhKhiQuayLai(studentId, date);   // N273 c1: như Học tiếp
      return kq;
    });
  }
  if (chiKiem) { kiemLopDen(p, studentId, lopMoiId); return daKiem(cach, lopMoiId, o); }
  if (!lopMoiId) {
    if (!tamDung) return tx(xong(() => { const r = hocLai(p, studentId, { date, lyDo: 'Quay lại học', daKiem: !nhomXuLy(p, studentId), quayLai: true, taoViec: o.taoViec }); apThiMonQuayLai(p, studentId, thiTiep, mon); return r; }));
    return ghiLopCu(() => {
      const s = setStudentStatus(p, studentId, 'active', date, 'Quay lại học'); tuyenLeHv(p, 'quay_lai', studentId, studentId, [...dong, ...dongXemMtThem(studentId, date)], o.taoViec, false, vaoLop); apThiMonQuayLai(p, studentId, thiTiep, mon);   // S3 L34
      thiHanhLenhKhiQuayLai(studentId, date);   // N273 c1: quyết định chuyển lớp đã tới tuần → vào lớp đích
      return s;
    });
  }
  const q = kiemLopDen(p, studentId, lopMoiId);
  /* Rà PTA #2939 ④: Học tiếp + lớp cũ đã kết thúc — em TD và em KT cùng một đường: lộ trình dở chạy tiếp ở lớp cũ (không mở lại lớp), rồi Chuyển lớp, cùng giao dịch.
     (Trước: em KT đi `hocLai(lopMoiId)` = lộ trình MỚI — lệch Học tiếp.) */
  const ghi = () => {
    if (tamDung) setStudentStatus(q, studentId, 'active', date, 'Quay lại học', null, { lopKetThucDuoc: true });
    else hocLai(p, studentId, { date, lyDo: 'Quay lại học', lopKetThucDuoc: true, quayLai: true, baoSau: true });
    transferStudent(q, studentId, lopMoiId, date, tt.chonLop ? 'Quay lại học — lớp cũ đã kết thúc' : 'Quay lại học', { note: tt.chonLop ? `Quay lại học — lớp ${tt.lopCu?.code ?? 'cũ'} đã kết thúc.` : 'Quay lại học.', mucTieu: mucTieu as number | null });
    tuyenLeHv(p, 'quay_lai', studentId, studentId, [...dong, ...dongXemMtThem(studentId, date)], o.taoViec, true);   // S3 L34
    apThiMonQuayLai(p, studentId, thiTiep, mon);   // N224 ⑧: lộ trình đang chạy sau Chuyển lớp
    return db().prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  };
  return tx(() => (chup ? chupDoiLop(p, studentId, [tt.lopCu?.id, lopMoiId].filter((x): x is number => !!x), xong(ghi)) : xong(ghi)()));
}

/** Đợt 37a (N489): bản ghi đảo của lượt Quay lại học mà HV sang LỚP KHÁC (chọn lớp, hoặc theo quyết định chuyển lớp), ngay hôm nay. */
const LOAI_DOI_LOP = 'quay_lai.doi_lop';
/**
 * Chạy `fn` có chụp: dòng SỬA theo `dongDaoChuyenNgay`; dòng THÊM nhận theo rowid (lớn hơn trước lượt này).
 */
function chupDoiLop<T>(p: Principal, studentId: number, lopIds: readonly number[], fn: () => T): T {
  const conn = db();
  const chuyen = dongDaoChuyenNgay(studentId, lopIds);
  /* Bảng cha trước bảng con (đảo xoá ngược): bảng của lần chuyển, rồi việc Quay lại học. */
  const bang = [...new Set([...chuyen.map((d) => d.bang), 'attempt_skill_skips', 'tasks', 'task_students', 'task_history'])];
  const lonNhat = conn.prepare(bang.map((b) => `SELECT '${b}' AS bang, COALESCE(MAX(rowid), 0) AS n FROM ${b}`).join(' UNION ALL ')).all() as { bang: string; n: number }[];
  const ds: DongChup[] = [...chuyen.filter((d) => d.k !== 'them').map((d) => ({ ...d, k: 'sua' as const })),
    /* Đổi môn (`apMonDangKy`) sửa / xoá ô bỏ thi. */
    { bang: 'attempt_skill_skips', dk: 'attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)', args: [studentId], k: 'sua' },
    ...lonNhat.map(({ bang: b, n }) => ({ bang: b, dk: 'rowid > ?', args: [n], k: 'ca' as const }))];
  const { kq, g } = chupKhac(conn, ds, () => { const r = fn(); chayHenNgay(); return r; });
  luuGhiDao(conn, { loai: LOAI_DOI_LOP, bang: 'students', id: studentId, nguoi: p.userId, ghi: g });
  return kq;
}

/**
 * Đợt 39b-4: POST /students/:id/transfer khi HV đang Tạm dừng (`fn` xếp thẳng sang lớp khác, HV đang học lại) → chụp như Quay lại học sang lớp khác, `hoanTacQuayLai` trả
 * hạn, quyết định, ghi danh y như trước. HV không giữ lớp nào (xếp lớp lần đầu) → chỉ chạy `fn`.
 */
export function xepLopCoHoanTac<T>(p: Principal, studentId: number, lopMoiId: number, fn: () => T): T {
  const giu = db().prepare(`SELECT e.class_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'inactive' WHERE e.student_id = ? AND e.status = 'paused' ORDER BY e.id DESC LIMIT 1`).get(studentId) as { id: number } | undefined;
  /* N539 ⑳: xếp lớp cho HV Tạm dừng cũng là quay lại học — GV, Head lớp mới có tin "chuyển vào lớp". */
  return giu ? ghiGop(() => tx(() => chupDoiLop(p, studentId, [giu.id, lopMoiId], () => { const r = fn(); tuyenLeHv(p, 'quay_lai', studentId, studentId, [], false, true); tinhLaiBaoPh([studentId]); return r; }))) : fn();
}

/** Case mới nằm trong lộ trình / lượt thi mà lần đảo vừa gỡ (`traLai` ở Thùng rác cũng kiểm bằng câu này). */
const caseMatGoc = (): boolean => !!db().prepare(`SELECT 1 FROM json_each('["sos_cases","case_interventions","case_milestones","case_signals"]') t, pragma_foreign_key_check(t.value) LIMIT 1`).get();

/**
 * POST /students/:id/hoan-tac-quay-lai — lượt sang lớp khác còn là việc cuối (chuyển lớp) → đảo bản ghi của nó: HV về Lưu trữ y như trước, hẹn cũ trở lại; có thay đổi
 * sau đó hoặc quá `HOAN_TAC_PHUT` phút → 409. HV về Tạm dừng thì việc mới sinh sau lượt đó đóng như đường cũ (N203). Mọi lượt khác → `hoanTacQuayLai` ở students.ts.
 */
export function hoanTacQuayLai(p: Principal, studentId: number) {
  const cuoi = viecTrangThaiCuoi(studentId);
  /* Đợt 39b-3: về lớp cũ, quyết định Bảo lưu / Dừng học bị bỏ (`lenhBo`) → việc cuối là chính lần Quay lại học; quá giờ hoặc dữ liệu đã đổi thì đi đường cũ như mọi lần về lớp cũ. */
  const veLopCu = !!cuoi?.after?.lenhBo;
  const g = cuoi?.action === 'student.transfer' || veLopCu ? timGhiDao(db(), LOAI_DOI_LOP, 'students', studentId) : null;
  const quaGio = !!g && Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000;
  if (!cuoi || !g || (veLopCu && (quaGio || g.luc < cuoi.luc))) return hoanTacQuayLaiCu(p, studentId);
  /* Nhóm xử lý TRƯỚC lượt này: HV có thể đã sang chi nhánh khác nên hỏi theo lớp cũ; GV thì chỉ gỡ lần mình làm (N224 ⑦: về lớp cũ, quyết định đưa HV sang lớp đích). Đảo xong hỏi lại đúng `quyenHoanTac`.
     Lớp cũ = lần chuyển ĐẦU sau khi HV học lại; `cuoi` có thể là dòng Hoàn tác của một lần chuyển tiếp (mang lớp thứ ba). */
  const lopCu = db().prepare(veLopCu ? `SELECT class_id AS classId FROM enrollments WHERE student_id = ?1 AND status = 'active' ORDER BY id DESC LIMIT 1` : `SELECT COALESCE(json_extract(before_json, '$.classId'), (SELECT class_id FROM enrollments WHERE id = json_extract(before_json, '$.ghiDanhGiu[0]'))) AS classId FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?1 AND action = 'student.transfer'
    AND id > (SELECT MAX(id) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?1 AND action IN ('student.status', 'student.rejoin')) ORDER BY id LIMIT 1`).get(studentId) as { classId: number } | undefined;
  if (!lopCu) return hoanTacQuayLaiCu(p, studentId);
  if (!coQuyenBuocTiepCtx(p, lopCu) && !laAdminCua(p, lopCu) && !(g.nguoi === p.userId && can(p, PERMISSIONS.STUDENT_EDIT, lopCu))) throw forbidden(LY_DO_HOAN_TAC);
  if (quaGio) throw loi(409, 'Đã quá {n} phút — dùng Chuyển lớp hoặc Tạm dừng ở hồ sơ HV.', { n: HOAN_TAC_PHUT });
  try { return ghiGop(() => tx(() => {
    const conn = db();
    conn.pragma('defer_foreign_keys = ON');
    daoLai(conn, g, p.userId);
    /* Tin việc báo PH ghi lại lớp, tuần, hạn cũ, như Hoàn tác chuyển ngay. */
    suaTinBaoPh((JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.bang === 'viec_bao_ph' && m.k === 'sua')
      .flatMap((m) => m.truoc.filter((d, i) => (d.lenh_mau ?? null) !== (m.sau[i].lenh_mau ?? null)).map((d) => d.id as number)), demoToday());
    if (!quyenHoanTac(p, studentId, 'quay_lai', { action: 'student.status', actor: g.nguoi, after: null }, () => [])) throw forbidden(LY_DO_HOAN_TAC);
    const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
    const kt = s.status === 'finished' ? nhatKyKetThucGanNhat(studentId) : null;
    if (s.status === 'inactive' && caseMatGoc()) throw loi(409, DA_DOI_SAU);
    if (s.status === 'inactive') ghiVeTamDung(p, s, s.archived_at);
    else writeAudit({ actorUserId: p.userId, action: 'student.rejoin_undo', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
      before: { status: cuoi.after?.status ?? 'active', classId: cuoi.after?.classId ?? null },
      after: { status: s.status, archivedAt: s.archived_at, classId: lopCu.classId, finishedAt: s.finished_at,
        ...(kt && !kt.buocTiep ? { veKetThuc: { ghiDanhDong: kt.ghiDanhDong, actor: kt.actor } } : {}) } });
    if (s.hen_quay_lai_tuan) {   // hẹn cũ: cùng luật (tuần đã tới thì bỏ) và dòng nhật ký với đường cũ
      conn.prepare('UPDATE students SET hen_quay_lai_tuan = NULL, hen_quay_lai = NULL WHERE id = ?').run(studentId);
      traHenQuayLai(p, studentId, s.hen_quay_lai);
    }
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  })); } catch (e: any) {
    if (veLopCu && ((e instanceof HttpError && e.status === 409) || /FOREIGN KEY/i.test(String(e?.message)))) return hoanTacQuayLaiCu(p, studentId);
    throw /FOREIGN KEY/i.test(String(e?.message)) ? loi(409, DA_DOI_SAU) : e;   // dòng mới trỏ vào dòng lượt này thêm (vd vi phạm trong lộ trình mới): khoá ngoại chặn lúc chốt, không gì đổi
  }
}

type LopNhe = Pick<ReturnType<typeof danhSachLopDich>['lop'][number], 'id' | 'code' | 'chiNhanhId' | 'ma' | 'ft' | 'route'>;
/** Rà #2939 ⑩-6: một lớp đến (đang mở, khác lớp cũ) — 1 câu thay cả danh sách. */
const motLopDich = (id: number, lopCuId: number): LopNhe[] => {
  const c = Number.isInteger(id) ? lopDichHopLe(id, lopCuId) : null;
  return c ? [{ id: c.id, code: c.code, chiNhanhId: c.branch_id, ma: c.programme_code ?? null, ft: !!c.is_fast_track, route: c.route ?? null }] : [];
};
/** ⑩: đầu vào đã kiểm của hẹn — đúng những trường lúc tới tuần cần (lớp đã quy về lớp đến thật, null = lớp cũ). */
const daKiem = (cach: CachQuayLai, lopMoiId: number | null, o: VaoQuayLai): HenQuayLai['vao'] => ({
  cach, ...(lopMoiId ? { lopMoiId } : {}),
  ...Object.fromEntries((['mucTieu', 'thiTiep', 'monDangKy', 'route', 'routeTen', 'taoViec'] as const).filter((k) => o[k] !== undefined).map((k) => [k, o[k]])),
});
/** N224 ①: nhóm xử lý chọn lớp như nhau — ai không có `cycle.edit` nhận quyền tạm (chuyển lớp ở lớp cũ), lớp đến trong phạm vi grant gốc (như Học lại). ⑩: hẹn kiểm cùng cổng. */
function kiemLopDen(p: Principal, studentId: number, lopMoiId: number | null): Principal {
  if (!lopMoiId) return p;
  const q = quyenTamXuLy(p, studentId, LY_DO_CHON_LOP);
  if (q !== p && !can(q, PERMISSIONS.CLASS_EDIT, { classId: lopMoiId })) throw forbidden('Lớp chuyển đến nằm ngoài chi nhánh của bạn.');
  return q;
}
const DANG_HOC = 'Học viên đang học — không cần Quay lại học.';
const KHONG_LO_TRINH_DO = 'Không còn lộ trình dở để học tiếp — chọn Lộ trình mới.';
const LY_DO_DOI_LOP = 'Chỉ quản lý, TVV, CX hoặc Admin cho HV quay lại học ở lớp khác.';
const LY_DO_QUAY_LAI = 'Bạn không có quyền cho học viên này quay lại học.';
const LY_DO_LO_TRINH_MOI = 'Lộ trình mới: chỉ quản lý, TVV, CX hoặc Admin chọn.';
const LY_DO_CHON_LOP = 'Lớp cũ đã kết thúc — chỉ quản lý, TVV, CX hoặc Admin chọn lớp mới cho HV quay lại học.';
const LY_DO_BUOC_TIEP = 'Lộ trình cũ đã có kết quả thi thật — chỉ TVV của HV hoặc quản lý chọn bước tiếp.';
