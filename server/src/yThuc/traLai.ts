/**
 * TRẢ LẠI VI PHẠM (TL-1, luật N61 — chủ SP 20/11; thiết kế `docs/superpowers/specs/2026-11-20-bpxl-giao-viec/thiet-ke.md` E; mockup `thiet-ke/v22/tra-lai-vi-pham.html`).
 *
 *  · Ai trả: TVV của em · TVV cùng chi nhánh · CX · Head / Quản trị (`coTheTraLai`). Lý do ≥ 8 ký tự (N50 (6)).
 *    N504: + GVCN đang quản HV, chỉ MỘT vi phạm do người khác ghi (`ghiKhacConLam`); chỉ rút yêu cầu do mình gửi.
 *    MỘT vi phạm → người đã ghi (`reported_by`; hết hoạt động / hết vai ở chi nhánh em → GVCN lớp em đang học → Head). Cả lần xử lý → GVCN (→ Head).
 *  · Việc GV "Vi phạm bị trả lại" (`/my-work` nhóm `yt_tra_lai`, tab Ý thức & Phối hợp): hạn `hanTraLai` (3 ngày tính cả ngày trả, Hạn mặc định
 *    `tra_lai_vi_pham`), sửa hạn + đổi người + theo dõi qua khung giao việc (`giaoViec.ts`, loại `tra_lai`). Quá hạn chỉ đỏ.
 *  · GV chọn: Sửa rồi gửi lại (`guiLai` — sửa qua `editViolation`, lịch sử từng trường) · Giữ nguyên + trả lời ≥ 8 (`giuNguyen`) · Xoá vi phạm (đường
 *    `deleteViolation` sẵn có — tự đóng "đã xoá", Thùng rác 30 ngày). Cả lần xử lý: GVCN thêm Thu hồi (đường `thuHoiXuLy` sẵn có — tự đóng "thu hồi").
 *  · Trong lúc chờ: việc Trao đổi với PH của lần xử lý chứa vi phạm đó `tra_lai_id` ≠ NULL = "Chờ GV sửa", không quá hạn; đóng / rút → hạn Trao đổi với PH tính lại
 *    `hanBaoPh(hôm nay)` (không rút ngắn hạn đang có), ghi `viec_han_lan`. TVV ghi "Đã báo PH" khi đang chờ → yêu cầu tự đóng "TVV đã báo PH".
 *    Trao đổi với PH đã xong / đã bỏ → không trả lại. Vi phạm chưa có lần xử lý → trả được, không có gì tạm dừng.
 *  · Rút (phía TVV) khi còn chờ · Hoàn tác 60 giây (người trả) xoá hẳn · một yêu cầu mở mỗi vi phạm / lần xử lý (chỉ mục UNIQUE một phần).
 *  · Không đổi bậc, luật 3 vi phạm / 2 tuần, việc `yt_xu_ly`. Lịch sử vi phạm: `violation_history` field `tra_lai*` (reason = `tra_lai:{id}`).
 */
import { DS_JSON, db, tx } from '../db.ts';
import { TEN_LAN_SQL, CHU_TOI_THIEU, NGAY_HOAN_VIEC_CON, PERMISSIONS, duongHoSoHocVien, hanBaoPhHieuLuc, hanTheoNgay, hanTraLai, nhanLoaiXuLy, tachTenMoTa } from '../../../shared/domain/index.ts';
import { boVaiBpxl, can, coQuyenBuocTiep, laTvvCuaEm, type Principal } from '../permissions.ts';
import { badRequest, canXacNhan, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { gioHan } from '../worklist/hanGio.ts';
import { daQuaHan } from '../../../shared/domain/hienThiNgay.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { khoangTamDung } from '../students/tamDung.ts';
import { LT_KHAC, LT_KHAC_SQL, canManageDiscipline, chanLanLoTrinhCu, gvcnCuaEm, laLanLoTrinhCu, quanYThucNho } from './access.ts';
import { CHI_NHANH_EM, LY_DO_HE_THONG, nguoiGiuBaoPh, nhanChoSua, xuLyCon } from './baoPhTvv.ts';
import { CN_EM, HOAT_DONG_O, SUA_LA_GVCN_SQL } from '../worklist/hieuLuc.ts';
import { addHistory, editViolation, violationsByIds, type ViolationView } from './violations.ts';
import { baoTheoDoi, conHieuLuc, docViec, donViec, duongTinViec, ghiLan, kinVeCon, macDinhNhanTin, laNguoiTheoDoi, nguoiNhanTraLai, themTheoDoiDong } from '../worklist/giaoViec.ts';
import { dongBoViecChinh } from '../worklist/tuyenChinh.ts';
import { boNguoiLucXong } from '../phanTich/viecDaXong.ts';
import { goTinTuXongSos } from './sosCha.ts';
import { DA_DOI_SAU, GhiDao, coNguoiGhi, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { chotHanXuLy } from './trangThai.ts';

const TOI_DA = 500;
const HOAN_TAC_MS = 60_000;
/** Tuyến quá hạn (spec 02/12 4.2): `tu_rut` = máy rút vi phạm vì GV không phản hồi (`xong_boi` NULL). `thu_hoi` + `xong_boi` NULL = máy thu hồi cả lần. */
export type KetQuaTraLai = 'da_sua' | 'khong_sua' | 'giu_nguyen' | 'da_xoa' | 'thu_hoi' | 'tvv_da_bao' | 'tu_rut';
export const NHAN_KET_QUA: Record<KetQuaTraLai, string> = { da_sua: 'GV đã sửa', khong_sua: 'Gửi lại, không sửa', giu_nguyen: 'GV đã trả lời', da_xoa: 'GV đã xoá vi phạm', thu_hoi: 'GVCN đã thu hồi', tvv_da_bao: 'TVV đã báo PH',
  tu_rut: 'Hệ thống rút · GV không phản hồi' };
export const NHAN_MAY_THU_HOI = 'Hệ thống thu hồi · GV không phản hồi';
const KIND = 'tra_lai_vi_pham';
const DA_DOI = 'Yêu cầu trả lại vừa được cập nhật — mở lại để xem.';

function kiemChu(v: unknown, ten: string): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < CHU_TOI_THIEU) throw badRequest(`${ten}: ít nhất ${CHU_TOI_THIEU} ký tự.`);
  if (s.length > TOI_DA) throw badRequest(`${ten}: tối đa ${TOI_DA} ký tự.`);
  return s;
}

/** Phía TVV của em (N61): TVV của em · TVV / CX cùng phạm vi (`coQuyenBuocTiep`) · Head / Quản trị trong phạm vi. GV, Admin, BPXL: không. GVCN đi luật riêng (N504). */
export const coTheTraLai = (p: Principal, s: { consultant_user_id: number | null; student_id: number; em_branch?: number | null }): boolean =>
  /* rà #1927 (8) + AU-2111 R1: "TVV của em" phải còn vai TVV ở chi nhánh của em. */
  laTvvCuaEm(p, s) || coQuyenBuocTiep(p, s.student_id) || can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: s.student_id });

/** N504: trong các vi phạm này, id nào do người KHÁC ghi mà người đó còn làm ở chi nhánh HV (yêu cầu về đúng người ghi, không quay lại người trả) — một câu. */
const ghiKhacConLam = (ids: readonly number[], uid: number, studentId: number): number[] => (db().prepare(`SELECT v.id FROM violations v WHERE v.id IN (${DS_JSON})
    AND v.reported_by != ? AND ${HOAT_DONG_O('v.reported_by', CN_EM('?'))}`).all(JSON.stringify(ids), uid, studentId, studentId) as { id: number }[]).map((r) => r.id);
/** Rút: phía TVV rút mọi yêu cầu · GVCN chỉ rút yêu cầu do chính mình gửi (N504). */
const rutDuoc = (p: Principal, r: any, tvv = coTheTraLai(p, r)): boolean => tvv || (r.nguoi_tra === p.userId && canManageDiscipline(p, r.student_id));
type GiuBaoPh = { phu_trach_id: number | null; nguoi_luat: number | null };
/** Người đang giữ một việc Trao đổi với PH: người được giao tay, không có thì theo luật. */
const nguoiGiuViecBaoPh = (sid: number, b: GiuBaoPh): number[] => (b.phu_trach_id ? [b.phu_trach_id] : nguoiGiuBaoPh(sid, b.nguoi_luat));
const duongBaoPh = (id: number) => `/cong-viec?viec=${encodeURIComponent(`bao-ph:${id}`)}`;
/** Tin kết quả mở việc nào cho người đã trả: người giữ việc Trao đổi với PH đang chờ `bp` → việc đó; người khác (GVCN, kể cả GVCN cũ, CX, Head) → chính yêu cầu trả lại. */
const duongNguoiTra = (r: any, bp: number | undefined) => (bp && nguoiGiuViecBaoPh(r.student_id, db().prepare('SELECT phu_trach_id, nguoi_luat FROM viec_bao_ph WHERE id = ?').get(bp) as GiuBaoPh).includes(r.nguoi_tra)
  ? duongBaoPh(bp) : duongTinViec('tra_lai', r.id, false));

export function load(id: number): any {
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Yêu cầu không hợp lệ.');
  const r = db().prepare(`SELECT t.*, s.full_name, s.student_code, s.consultant_user_id, ${CHI_NHANH_EM} AS em_branch
      FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id WHERE t.id = ?`).get(id) as any;
  if (!r) throw notFound('Không tìm thấy yêu cầu trả lại.');
  return r;
}

/** Câu SQL con: lần xử lý liên quan của một yêu cầu (`?1` = measure_id, `?2` = violation_id). */
const XU_LY_LIEN_QUAN = `SELECT m.id AS measure_id FROM discipline_measures m WHERE m.id = ?1 UNION SELECT mv.measure_id AS measure_id FROM measure_violations mv WHERE mv.violation_id = ?2`;
/** N301: hàng nhắc nhở (bí danh `b`) còn trả lại được — mở, hoặc đã báo PH mà nhắc nhở chưa vào lần xử lý nào (vào rồi thì theo việc của lần đó). */
const NHAC_CON = `(b.trang_thai = 'mo' OR (b.trang_thai = 'xong' AND NOT EXISTS (SELECT 1 FROM measure_violations mv WHERE mv.violation_id = b.nhac_nho_id)))`;
/** Việc Trao đổi với PH (vi phạm, không phải "báo lại") của các lần xử lý liên quan · việc của chính nhắc nhở đó (N301). */
const baoPhLienQuan = (measureId: number | null, violationId: number | null) => db().prepare(
  `SELECT v.id, v.trang_thai, v.measure_id, v.bao_lai_cua, v.phoi_hop_id, v.tinh_hinh_id, v.nhac_nho_id, v.phu_trach_id, v.nguoi_luat, m.status AS xu_ly_status FROM viec_bao_ph v
     LEFT JOIN discipline_measures m ON m.id = v.measure_id
    WHERE v.id IN (SELECT b.id FROM viec_bao_ph b WHERE b.measure_id IN (${XU_LY_LIEN_QUAN}) UNION SELECT b.id FROM viec_bao_ph b WHERE b.nhac_nho_id = ?2 AND ${NHAC_CON}) ORDER BY v.id`,
).all(measureId, violationId) as { id: number; trang_thai: string; measure_id: number | null; nhac_nho_id: number | null; phu_trach_id: number | null; nguoi_luat: number | null; xu_ly_status: string | null }[];

/**
 * TRONG tx: đặt lại "Chờ GV sửa" của các việc Trao đổi với PH `ids` theo yêu cầu trả lại ĐANG MỞ của lần xử lý của việc đó (cả lần, hoặc một vi phạm còn trong lần đó).
 * Việc vừa HẾT dừng + `tinhLai` + còn mở → hoãn hạn một kiểu (spec 02/12 4.1): hạn = `hanTheoNgay(hôm nay, 3)` khi muộn hơn hạn hiệu lực đang có (không rút ngắn);
 * PTA chốt rà #2503: kể cả hạn người đã đặt — luôn MAX(hạn đang có, hôm nay + 2), không rút ngắn.
 * Một câu đọc + chỉ ghi khi đổi. Gọi khi: trả lại (việc liên quan) · đóng / rút / Hoàn tác (việc đang trỏ yêu cầu đó — `tra_lai_id`, rà #1927 (2)) ·
 * sửa vi phạm của lần xử lý. (Sinh việc Trao đổi với PH: đặt `tra_lai_id` ngay trong câu INSERT của `sinhViecBaoPh` — rà #1927 (5).)
 */
export function dongBoTamDung(ids: readonly number[], boi: number | null, tinhLai: boolean): void {
  if (!ids.length) return;
  const ds = db().prepare(`SELECT b.id, b.student_id, b.trang_thai, b.han, b.han_chon, b.tra_lai_id,
      (SELECT t.id FROM vi_pham_tra_lai t WHERE t.trang_thai = 'mo' AND (t.measure_id = b.measure_id OR t.violation_id = b.nhac_nho_id
          OR t.violation_id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = b.measure_id)) ORDER BY t.id DESC LIMIT 1) AS moi
    FROM viec_bao_ph b WHERE b.id IN (${DS_JSON}) AND (b.measure_id IS NOT NULL OR b.nhac_nho_id IS NOT NULL)`).all(JSON.stringify(ids)) as any[];
  const het = ds.filter((b) => b.tra_lai_id != null && b.moi == null && tinhLai && b.trang_thai === 'mo');
  const khoang = het.length ? khoangTamDung([...new Set(het.map((b) => b.student_id as number))]) : {};
  const homNay = demoToday();
  for (const b of ds) {
    if ((b.tra_lai_id ?? null) !== (b.moi ?? null)) db().prepare('UPDATE viec_bao_ph SET tra_lai_id = ? WHERE id = ?').run(b.moi ?? null, b.id);
    if (!het.includes(b)) continue;
    const cu = hanBaoPhHieuLuc(b.han, 'vi_pham', khoang[b.student_id], b.han_chon);
    const moi = hanTheoNgay(homNay, NGAY_HOAN_VIEC_CON);
    if (moi <= cu) continue;
    db().prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(moi, b.id);
    db().prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES (?,?,?,?,2,?,?)').run('bao_ph', b.id, cu, moi, boi, nowIso());   // TL-2: 2 = máy tính lại (không phải người chỉnh)
  }
}
/** Việc Trao đổi với PH đang dừng vì yêu cầu `id` (chỉ mục một phần `idx_viec_bao_ph_tra_lai`). */
const baoPhDangDung = (id: number) => (db().prepare('SELECT id FROM viec_bao_ph WHERE tra_lai_id = ?').all(id) as any[]).map((r) => r.id as number);

/** Vi phạm ghi lịch sử của yêu cầu (một vi phạm → nó; cả lần xử lý → mọi vi phạm của lần đó). */
const viPhamCua = (r: { violation_id: number | null; measure_id: number | null }): number[] => (r.violation_id ? [r.violation_id]
  : (db().prepare('SELECT violation_id FROM measure_violations WHERE measure_id = ? ORDER BY violation_id').all(r.measure_id) as any[]).map((x) => x.violation_id as number));
const ghiLichSu = (r: any, field: string, moi: string | null, boi: number | null) => { for (const vid of viPhamCua(r)) addHistory(vid, field, null, moi, boi, `tra_lai:${r.id}`); };

// ---------------------------------------------------------------- trả lại

export type TraLaiView = {
  id: number; studentId: number; tenEm: string; violationId: number | null; measureId: number | null; nhanXuLy: string | null;
  lyDo: string; nguoiTra: { id: number; ten: string | null }; traLuc: string;
  han: string; gio: string | null; hanMacDinh: string; quaHan: boolean; trangThai: 'mo' | 'xong' | 'rut'; ketQua: KetQuaTraLai | null; nhanKetQua: string | null;
  traLoi: string | null; xongLuc: string | null; xongBoi: string | null; phuTrach: { id: number; ten: string | null }[];
  viPham: ViolationView[];
  /** TL-2 (mockup v22 T4c "Còn lại n vi phạm trong REPORT 1"): lần xử lý chứa vi phạm (một vi phạm) / chính lần đó (cả lần) + số vi phạm của lần. null = chưa có lần xử lý. */
  lanXuLy: { id: number; nhan: string; soViPham: number } | null;
  /** Phía TVV: rút (còn chờ) · Hoàn tác (người trả, ≤ 60 giây). Phía GV: gửi lại / giữ nguyên / xoá (một vi phạm) · thu hồi (cả lần, GVCN / Head). */
  coTheRut: boolean; hoanTacDuoc: boolean; coTheLam: boolean; coTheXoa: boolean; coTheThuHoi: boolean;
};

/** Ai làm được việc GV: người đang phụ trách (người nhận / người được giao còn hiệu lực) · GVCN lớp em đang học / Head (`discipline.manage`). */
/* rà #1927 (8): người đã trả (CX / Head) không tự trả lời phía GV cho chính yêu cầu đó — trừ khi chính họ là người giữ việc. */
const coTheLam = (p: Principal, v: ReturnType<typeof docViec>) => v.phuTrach.includes(p.userId) || (canManageDiscipline(p, v.studentId!) && v.row.nguoi_tra !== p.userId);

export function xemTraLai(p: Principal, id: number): TraLaiView {
  const r = load(id);
  const v = docViec('tra_lai', id);
  const tvv = coTheTraLai(p, r);
  if (!tvv && !v.phuTrach.includes(p.userId) && !can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { studentId: r.student_id }) /* N298 ⑤: BPXL không đọc vi phạm */ && !(laNguoiTheoDoi('tra_lai', id, p.userId, r.em_branch ?? null) && !kinVeCon(p, 'tra_lai', id, v))) {
    throw forbidden('Học viên ngoài phạm vi của bạn.');
  }
  const m = r.measure_id ? db().prepare(`SELECT m.kind, ${TEN_LAN_SQL('m')} AS custom_name, m.status FROM discipline_measures m WHERE m.id = ?`).get(r.measure_id) as any : null;
  /* TL-2: một câu — lần xử lý mới nhất (không nháp) chứa vi phạm / chính lần đó + số vi phạm của lần. */
  const lan = db().prepare(`SELECT x.id, x.kind, ${TEN_LAN_SQL('x')} AS custom_name, (SELECT COUNT(*) FROM measure_violations c WHERE c.measure_id = x.id) AS so FROM discipline_measures x
      WHERE x.status != 'nhap' AND (x.id = ?1 OR x.id IN (SELECT mv.measure_id FROM measure_violations mv WHERE mv.violation_id = ?2)) ORDER BY x.id DESC LIMIT 1`)
    .get(r.measure_id ?? null, r.violation_id ?? null) as any;
  const ten = new Map<number, string>((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`)
    .all(JSON.stringify([r.nguoi_tra, r.xong_boi, ...v.phuTrach].filter(Boolean))) as any[]).map((u) => [u.id, u.full_name]));
  const han = r.han_chon ?? r.han;
  const mo = r.trang_thai === 'mo';
  const lam = mo && coTheLam(p, v);
  return {
    id, studentId: r.student_id, tenEm: r.full_name, violationId: r.violation_id ?? null, measureId: r.measure_id ?? null, nhanXuLy: m ? nhanLoaiXuLy(m.kind, m.custom_name ?? null) : null,
    lyDo: r.ly_do, nguoiTra: { id: r.nguoi_tra, ten: ten.get(r.nguoi_tra) ?? null }, traLuc: r.tra_luc,
    han, gio: gioHan('tra_lai', id, han), hanMacDinh: r.han, quaHan: mo && daQuaHan(han, gioHan('tra_lai', id, han), demoToday(), gioNay()), trangThai: r.trang_thai, ketQua: r.ket_qua ?? null, nhanKetQua: r.ket_qua ? (r.ket_qua === 'thu_hoi' && r.xong_boi == null ? NHAN_MAY_THU_HOI : NHAN_KET_QUA[r.ket_qua as KetQuaTraLai] ?? null) : null,
    traLoi: r.tra_loi ?? null, xongLuc: r.xong_luc ?? null, xongBoi: r.xong_boi ? ten.get(r.xong_boi) ?? null : null,
    phuTrach: v.phuTrach.map((u) => ({ id: u, ten: ten.get(u) ?? null })),
    viPham: violationsByIds(viPhamCua(r)),
    lanXuLy: lan ? { id: lan.id, nhan: nhanLoaiXuLy(lan.kind, lan.custom_name ?? null), soViPham: lan.so } : null,
    coTheRut: mo && rutDuoc(p, r, tvv), hoanTacDuoc: (mo && r.nguoi_tra === p.userId && Date.now() - Date.parse(r.tra_luc) <= HOAN_TAC_MS) || gvHoanTacDuoc(p, r),
    coTheLam: lam, coTheXoa: lam && r.violation_id != null, coTheThuHoi: mo && r.measure_id != null && m?.status !== 'thu_hoi' && canManageDiscipline(p, r.student_id),
  };
}

/** N278 ②: trạng thái Trao đổi với PH còn trả lại được (đã bỏ thì không). */
const CON_TRA_DUOC = new Set(['mo', 'xong']);
/**
 * N278 ② (PR-70, chủ SP 18/12 Q2): TRONG tx — trả lại khi Trao đổi với PH ĐÃ XONG: việc mở lại (như Mở lại của TVV), lịch sử `mo_lai` mang mốc `tra_lai:{traId}`
 * để Hoàn tác tìm đúng việc; việc chính tự xong theo TVV (N204 ⑤) mở lại theo.
 */
function moLaiDeTraLai(ids: readonly number[], traId: number, boi: number): void {
  if (!ids.length) return;
  for (const id of ids) {
    if (!db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo' WHERE id = ? AND trang_thai = 'xong'`).run(id).changes) throw conflict('Việc Trao đổi với PH vừa được cập nhật — mở lại để xem.');
    ghiLan('bao_ph', id, 'mo_lai', null, `tra_lai:${traId}`, boi);
    boNguoiLucXong(`bao-ph:${id}`);
  }
  dongBoViecChinh({ baoPh: ids, boi });
  goTinTuXongSos({ phoiHop: (db().prepare(`SELECT phoi_hop_id AS p FROM viec_bao_ph WHERE id IN (${DS_JSON}) AND phoi_hop_id IS NOT NULL`).all(JSON.stringify(ids)) as { p: number }[]).map((r) => r.p) });
}
/** Hoàn tác của `moLaiDeTraLai`: việc còn mở (chưa ai ghi thêm) → về đã xong, gỡ lịch sử mở lại. Theo chỉ mục (loai, ref_id). */
function veXongSauTraLai(ids: readonly number[], traId: number, boi: number): void {
  if (!ids.length) return;
  const moc = `tra_lai:${traId}`;
  const ve = (db().prepare(`SELECT DISTINCT ref_id FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id IN (${DS_JSON}) AND truong = 'mo_lai' AND moi = ?`)
    .all(JSON.stringify(ids), moc) as any[]).map((r) => r.ref_id as number);
  if (!ve.length) return;
  for (const id of ve) {
    if (!db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'xong' WHERE id = ? AND trang_thai = 'mo'`).run(id).changes) throw conflict('Việc Trao đổi với PH vừa được cập nhật — mở lại để xem.');
  }
  db().prepare(`DELETE FROM viec_giao_lan WHERE loai = 'bao_ph' AND ref_id IN (${DS_JSON}) AND truong = 'mo_lai' AND moi = ?`).run(JSON.stringify(ve), moc);
  dongBoViecChinh({ baoPh: ve, boi });
}

/**
 * Trả MỘT vi phạm (`violationId`) hoặc cả lần xử lý (`measureId`) + lý do. Bấm hai lần (cùng người, cùng lý do, còn chờ) → trả bản đã có.
 * Đã có yêu cầu mở của người khác / lý do khác → 409.
 */
export function traLai(p: Principal, body: { violationId?: unknown; measureId?: unknown; lyDo?: unknown }): TraLaiView {
  const vid = body.violationId == null || body.violationId === '' ? null : Number(body.violationId);
  const mid = body.measureId == null || body.measureId === '' ? null : Number(body.measureId);
  if ((vid === null) === (mid === null)) throw badRequest('Chọn một vi phạm hoặc một lần xử lý để trả lại.');
  const id0 = (vid ?? mid)!;
  if (!Number.isInteger(id0) || id0 <= 0) throw badRequest('Vi phạm / lần xử lý không hợp lệ.');
  const lyDo = kiemChu(body.lyDo, 'Lý do');
  const goc = vid ? db().prepare(`SELECT m.id, m.student_id, m.reported_by, m.cycle_id, ${LT_KHAC_SQL} FROM violations m WHERE m.id = ?`).get(vid) as any
    : db().prepare(`SELECT m.id, m.student_id, m.kind, m.custom_name, m.cycle_id, ${LT_KHAC_SQL} FROM discipline_measures m WHERE m.id = ?`).get(mid) as any;
  if (!goc) throw notFound(vid ? 'Không tìm thấy vi phạm.' : 'Không tìm thấy lần xử lý.');
  chanLanLoTrinhCu(goc);   // N304, N363: cả lần xử lý lẫn từng vi phạm
  const s = db().prepare(`SELECT s.id AS student_id, s.full_name, s.student_code, s.consultant_user_id, ${CHI_NHANH_EM} AS em_branch FROM students s WHERE s.id = ?`).get(goc.student_id) as any;
  if (!coTheTraLai(p, s)) {
    /* N504: GVCN trả từng vi phạm người khác ghi. */
    if (mid) throw forbidden('Chỉ TVV, CX hoặc Head của HV trả lại được cả lần xử lý.');
    if (!canManageDiscipline(p, s.student_id)) throw forbidden('Chỉ GVCN, TVV, CX hoặc Head của HV trả lại được vi phạm.');
    if (goc.reported_by === p.userId) throw forbidden('Vi phạm này do bạn ghi: sửa hoặc xoá trực tiếp.');
    if (!ghiKhacConLam([vid!], p.userId, s.student_id).length) throw forbidden('Người ghi vi phạm này không còn làm ở chi nhánh: sửa hoặc xoá trực tiếp.');
  }
  /* N61 (sửa theo N278 ②, chủ SP 18/12 Q2): Trao đổi với PH đã bỏ thì không trả lại; ĐÃ XONG vẫn trả được — việc tự mở lại (`moLaiDeTraLai`). Vi phạm chưa có lần
   * xử lý (chưa sinh Trao đổi với PH) → trả được. */
  const bp = baoPhLienQuan(mid, vid);
  /* rà #1927 lần 2: lần xử lý không còn (thu hồi / Head từ chối) → việc Trao đổi với PH chỉ xem — cùng câu với giao diện (`xuLyCon`). */
  const moBp = bp.filter((b) => CON_TRA_DUOC.has(b.trang_thai) && xuLyCon(b) === 'con');
  const ngoai = bp.find((b) => b.trang_thai === 'mo' && xuLyCon(b) !== 'con');
  if ((bp.length || mid) && !moBp.length) {
    throw badRequest(ngoai ? `${(LY_DO_HE_THONG as Record<string, string>)[`system_${xuLyCon(ngoai)}`]} — việc Trao đổi với PH chỉ xem.` : 'Việc Trao đổi với PH của lần xử lý này đã xong hoặc đã bỏ — không trả lại được nữa.');
  }
  const cot = vid ? 'violation_id' : 'measure_id';
  const DANG_CHO = vid ? 'Vi phạm này đang chờ GV sửa — rút yêu cầu cũ nếu muốn trả lại lần nữa.' : 'Lần xử lý này đang chờ GVCN sửa — rút yêu cầu cũ nếu muốn trả lại lần nữa.';
  const dangMo = db().prepare(`SELECT id, nguoi_tra, ly_do FROM vi_pham_tra_lai WHERE ${cot} = ? AND trang_thai = 'mo'`).get(id0) as any;
  if (dangMo) {
    if (dangMo.nguoi_tra === p.userId && dangMo.ly_do === lyDo) return xemTraLai(p, dangMo.id);
    throw conflict(DANG_CHO);
  }
  const homNay = demoToday();
  const g = gvcnCuaEm(s.student_id, homNay);
  const branchId: number | null = s.em_branch ?? null;
  const nhan = nguoiNhanTraLai({ student_id: s.student_id, violation_id: vid });   // một hàm với `docViec` / `/my-work` (rà #1927 (4))
  const han = hanTraLai(homNay);
  const id = tx(() => {
    let id: number;
    try {
      id = Number(db().prepare(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, measure_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, trang_thai)
          VALUES (?,?,?,?,?,?,?,?, 'mo')`).run(s.student_id, vid, mid, lyDo, p.userId, nowIso(), han, nhan).lastInsertRowid);
    } catch (e: any) {
      /* rà #1927 (7): hai người trả cùng lúc — chỉ mục UNIQUE một phần chặn người sau. */
      if (/UNIQUE/i.test(String(e?.message ?? e))) throw conflict(DANG_CHO);
      throw e;
    }
    const moLai = moBp.filter((b) => b.trang_thai === 'xong');
    moLaiDeTraLai(moLai.map((b) => b.id), id, p.userId);
    if (moLai.length && !coTheTraLai(p, s)) baoMoLaiBaoPh(moLai[0], id, s, p.userId);
    dongBoTamDung(moBp.map((b) => b.id), p.userId, false);
    /* Theo dõi mặc định (thiết kế E): người trả + GVCN khi người nhận là GVBM. */
    themTheoDoiDong('tra_lai', id, [p.userId], 'tay', p.userId, branchId);
    if (g.gvcn && g.gvcn !== nhan) themTheoDoiDong('tra_lai', id, [g.gvcn], 'gvcn', null, branchId);
    ghiLichSu({ id, violation_id: vid, measure_id: mid }, 'tra_lai', lyDo, p.userId);
    if (nhan && nhan !== p.userId) {
      baoBiTraLai(nhan, { id, violation_id: vid, student_id: s.student_id, full_name: s.full_name, han, ly_do: lyDo });
    }
    thuTinDaRut(id, cot, id0, p.userId, lyDo);
    writeAudit({ actorUserId: p.userId, action: 'tra_lai.tao', entityType: 'vi_pham_tra_lai', entityId: id,
      entityLabel: `${s.student_code} · trả lại ${vid ? 'vi phạm' : nhanLoaiXuLy(goc.kind, goc.custom_name ?? null)}`, after: { violationId: vid, measureId: mid, lyDo, nguoiNhan: nhan, han } });
    return id;
  });
  return xemTraLai(p, id);
}

/**
 * Đợt 61: Hoàn tác của Rút (web gửi lại đúng lý do cũ) → tin "đã rút" chưa đọc của lần rút đó gỡ, tin trả lại cũ (đã đọc) mở yêu cầu đang sống.
 * Nhận ra bằng: yêu cầu gần nhất của cùng nội dung, do chính người này rút, cùng lý do.
 */
function thuTinDaRut(id: number, cot: 'violation_id' | 'measure_id', ref: number, boi: number, lyDo: string): void {
  const cu = db().prepare(`SELECT id, trang_thai, xong_boi, ly_do FROM vi_pham_tra_lai WHERE ${cot} = ? AND id < ? ORDER BY id DESC LIMIT 1`).get(ref, id) as { id: number; trang_thai: string; xong_boi: number | null; ly_do: string } | undefined;
  if (cu?.trang_thai !== 'rut' || cu.xong_boi !== boi || cu.ly_do !== lyDo) return;
  db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND (dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?))').run(`tra-lai-kq:${cu.id}`, `gv:tra_lai:${cu.id}:bo:`, `gv:tra_lai:${cu.id}:bo;`);
  db().prepare('UPDATE notifications SET duong = ? WHERE dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?)').run(duongTraLai(id), `tra-lai:${cu.id}`, `tra-lai:${cu.id}:nhan:`, `tra-lai:${cu.id}:nhan;`);
}

const duongTraLai = (id: number) => `/cong-viec?viec=${encodeURIComponent(`yt_tra_lai:${id}`)}`;
/** GVCN trả lại vi phạm đã báo PH: việc Trao đổi với PH mở lại → người giữ việc một tin để biết. Hoàn tác / Rút gỡ (`KHOA_MO_LAI`). */
const KHOA_MO_LAI = (id: number) => `tra-lai-mo:${id}`;
function baoMoLaiBaoPh(b: GiuBaoPh & { id: number }, id: number, s: { student_id: number; full_name: string }, boi: number): void {
  for (const userId of nguoiGiuViecBaoPh(s.student_id, b)) {
    if (userId !== boi) notify({ nhom: 'biet', cuaBan: true, userId, kind: KIND, title: `Trao đổi với PH mở lại · ${s.full_name} · GVCN trả lại vi phạm`, entityType: 'student', entityId: s.student_id, dedupKey: KHOA_MO_LAI(id), duong: duongBaoPh(b.id) });
  }
}
/** Tin "bị trả lại" tới người nhận việc. */
const baoBiTraLai = (userId: number, r: { id: number; violation_id: number | null; student_id: number; full_name: string; han: string; ly_do: string }) =>
  notify({ nhom: 'viec', userId, kind: KIND, title: `${r.violation_id ? 'Vi phạm' : 'Lần xử lý'} bị trả lại · ${r.full_name} · hạn ${r.han.slice(8, 10)}/${r.han.slice(5, 7)}`, body: r.ly_do.slice(0, 160),
    entityType: 'student', entityId: r.student_id, dedupKey: `tra-lai:${r.id}`, duong: duongTraLai(r.id), han: r.han });
/**
 * Hoàn tác (người trả, ≤ 60 giây, còn chờ) → xoá hẳn: Trao đổi với PH bỏ tạm dừng (hạn như cũ), lịch sử + tin của lần trả gỡ.
 * B1-11 (AUDIT-2111): GV vừa "Sửa rồi gửi lại" / "Giữ nguyên" (người làm, ≤ 60 giây) → đảo về "mở" (`hoanTacGv`).
 */
export function hoanTacTraLai(p: Principal, id: number): { ok: true } {
  const r = load(id);
  if (r.trang_thai === 'xong' && GV_HOAN_TAC.has(r.ket_qua)) return hoanTacGv(p, r);
  if (r.nguoi_tra !== p.userId) throw forbidden('Chỉ người trả lại hoàn tác được — dùng Rút yêu cầu.');   // AU-2111 B1-07: nói đúng lý do
  if (!conHieuLuc(p.userId, r.student_id)) throw forbidden('Bạn không còn vai ở chi nhánh của HV — nhờ Head chi nhánh của HV rút yêu cầu.');   // AU-2111 R1
  if (r.trang_thai !== 'mo' || Date.now() - Date.parse(r.tra_luc) > HOAN_TAC_MS) throw badRequest('Quá thời gian Hoàn tác — dùng Rút yêu cầu.');
  tx(() => {
    if (coNguoiGhi(db(), [['vi_pham_tra_lai', id]])) throw conflict(DA_DOI_SAU);   // Đợt 37a: xoá yêu cầu là mất chữ của họ
    const dung = baoPhDangDung(id);
    /* rà #1927 (6): theo chỉ mục vi phạm, không quét cả bảng. */
    db().prepare(`DELETE FROM violation_history WHERE violation_id IN (${DS_JSON}) AND reason = ?`).run(JSON.stringify(viPhamCua(r)), `tra_lai:${id}`);
    db().prepare('DELETE FROM notifications WHERE dedup_key IN (?, ?)').run(`tra-lai:${id}`, KHOA_MO_LAI(id));
    if (!db().prepare(`DELETE FROM vi_pham_tra_lai WHERE id = ? AND trang_thai = 'mo'`).run(id).changes) throw conflict('Yêu cầu vừa được cập nhật — mở lại để xem.');
    donViec('tra_lai', [id]);
    dongBoTamDung(dung, p.userId, false);   // Hoàn tác: hạn Trao đổi với PH như cũ
    veXongSauTraLai(dung, id, p.userId);   // N278 ②: việc mở lại vì lần trả này → về đã xong
    writeAudit({ actorUserId: p.userId, action: 'tra_lai.hoan_tac', entityType: 'vi_pham_tra_lai', entityId: id, entityLabel: `${r.student_code} · hoàn tác trả lại`,
      before: { violationId: r.violation_id, measureId: r.measure_id, lyDo: r.ly_do } });
  });
  return { ok: true };
}

/** B1-11: kết quả phía GV có Hoàn tác 60 giây (Xoá vi phạm: Hoàn tác = khôi phục Thùng rác; Thu hồi: đường của lần xử lý). */
const GV_HOAN_TAC = new Set(['da_sua', 'khong_sua', 'giu_nguyen']);
const LOAI_DAO_GV = 'tra_lai.gv';
const gvHoanTacDuoc = (p: Principal, r: any) => r.trang_thai === 'xong' && GV_HOAN_TAC.has(r.ket_qua) && r.xong_boi === p.userId && Date.now() - Date.parse(r.xong_luc) <= HOAN_TAC_MS;

/**
 * TRONG tx: GV gửi lại / giữ nguyên — chụp yêu cầu + vi phạm + Trao đổi với PH đang dừng (sửa), lịch sử vi phạm · lịch sử hạn Trao đổi với PH · tin vừa thêm (`ghi_dao`).
 * Đảo = về đúng lúc trước (yêu cầu "mở", vi phạm như trước khi sửa, Trao đổi với PH "Chờ GV sửa" + hạn cũ, tin gỡ) — chỉ khi chưa ai đổi tiếp (không → 409).
 */
function ghiDaoGv(r: any, boi: number, fn: () => void): void {
  const g = new GhiDao(db());
  const vids = JSON.stringify(viPhamCua(r));
  const bp = JSON.stringify(baoPhDangDung(r.id));
  g.sua('vi_pham_tra_lai', 'id = ?', r.id);
  if (r.violation_id) g.sua('violations', 'id = ?', r.violation_id);
  g.sua('viec_bao_ph', `id IN (${DS_JSON})`, bp);
  g.sua('viec_xu_ly', 'id = ?', r.student_id);
  /* Tin của lần đóng: `tra-lai-kq:{id}` (TVV) + `gv:tra_lai:{id}:…` (người theo dõi) — khoảng khoá theo chỉ mục `dedup_key`, không quét bảng. */
  g.theoDoi('violation_history', `violation_id IN (${DS_JSON})`, [vids], () =>
    g.theoDoi('viec_han_lan', `(loai = 'bao_ph' AND viec_id IN (${DS_JSON})) OR (loai = 'xu_ly' AND viec_id = ?)`, [bp, r.student_id], () =>
      g.theoDoi('notifications', 'dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?)', [`tra-lai-kq:${r.id}`, `gv:tra_lai:${r.id}:`, `gv:tra_lai:${r.id};`], fn)));
  g.boKhongDoi('viec_xu_ly');   // không dời hạn thì GVCN sửa việc sau đó không chặn Hoàn tác
  luuGhiDao(db(), { loai: LOAI_DAO_GV, bang: 'vi_pham_tra_lai', id: r.id, nguoi: boi, ghi: g });
}

/**
 * Sau `dong` (GV gửi lại: trong `ghiDaoGv`; N517 ⑥: người trả rút): một vi phạm GVCN còn phải quyết → việc Vi phạm có 3 ngày tính cả hôm nay (chủ SP 26/12), như `dongBoTamDung`: MAX(hạn đang có, hạn mới),
 * không rút ngắn. Hạn theo luật tự tính (`guiLai` ở trangThai.ts); ở đây chốt lại `han_xu_ly` cho Phân tích và dời hạn đặt tay.
 */
function hoanHanXuLy(r: any, boi: number): void {
  if (!r.violation_id) return;
  const conn = db(), moi = hanTheoNgay(demoToday(), NGAY_HOAN_VIEC_CON);
  const v = conn.prepare(`SELECT (SELECT han_chon FROM viec_xu_ly WHERE id = ?1 AND trang_thai = 'mo' AND EXISTS (SELECT 1 FROM violations WHERE id = ?2 AND phan_hoi_ngay IS NULL)) AS chon,
      EXISTS (SELECT 1 FROM violations WHERE id = ?2 AND phan_hoi_ngay IS NULL AND (han_xu_ly IS NULL OR han_xu_ly < ?3)) AS chot`).get(r.student_id, r.violation_id, moi) as { chon: string | null; chot: number };
  if (v.chot) {
    conn.prepare('UPDATE violations SET han_xu_ly = NULL WHERE id = ?').run(r.violation_id);
    chotHanXuLy([r.student_id]);
  }
  if (v.chon && v.chon < moi) {
    conn.prepare('UPDATE viec_xu_ly SET han_chon = ? WHERE id = ?').run(moi, r.student_id);
    conn.prepare('INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc) VALUES (?,?,?,?,2,?,?)').run('xu_ly', r.student_id, v.chon, moi, boi, nowIso());
  }
}

/** Người dùng bấm thử PR-39: "Sửa rồi gửi lại" cả lần đi qua Sửa lần xử lý (`suaLanXuLy` đóng yêu cầu, bản đảo `xu_ly.sua_lan`, không `tra_lai.gv`) →
 *  link Hoàn tác của yêu cầu đi đường đó (route gọi `hoanTacSuaLan`) thay vì 409. Trả id lần xử lý, hoặc null nếu yêu cầu có bản đảo riêng. */
export function suaLanCuaTraLai(id: number): number | null {
  const r = load(id);
  return r.trang_thai === 'xong' && (r.ket_qua === 'da_sua' || r.ket_qua === 'khong_sua') && r.measure_id && !timGhiDao(db(), LOAI_DAO_GV, 'vi_pham_tra_lai', id) ? r.measure_id : null;
}

function hoanTacGv(p: Principal, r: any): { ok: true } {
  if (!gvHoanTacDuoc(p, r)) throw badRequest('Quá thời gian Hoàn tác — nhờ người trả lại gửi lần nữa nếu cần sửa.');
  const g = timGhiDao(db(), LOAI_DAO_GV, 'vi_pham_tra_lai', r.id);
  if (!g) throw conflict(DA_DOI);
  /* Rà PTA #1954 (3): TVV đã trả lại lần nữa (yêu cầu mới đang mở cho cùng vi phạm / lần xử lý) → không để hai yêu cầu cùng mở. */
  const cot = r.violation_id ? 'violation_id' : 'measure_id';
  if (db().prepare(`SELECT 1 FROM vi_pham_tra_lai WHERE ${cot} = ? AND trang_thai = 'mo' AND id != ?`).get(r.violation_id ?? r.measure_id, r.id)) {
    throw conflict('Vi phạm vừa bị trả lại lần nữa — xử lý yêu cầu mới ở Công việc thay vì Hoàn tác.');
  }
  tx(() => {
    daoLai(db(), g, p.userId);
    chotHanXuLy([r.student_id]);   // vi phạm về như trước khi sửa → hạn xử lý tính lại
    writeAudit({ actorUserId: p.userId, action: 'tra_lai.hoan_tac_gv', entityType: 'vi_pham_tra_lai', entityId: r.id, entityLabel: `${r.student_code} · hoàn tác ${NHAN_KET_QUA[r.ket_qua as KetQuaTraLai]}`,
      before: { trangThai: 'xong', ketQua: r.ket_qua }, after: { trangThai: 'mo' } });
  });
  return { ok: true };
}

/** P1-03 (AUDIT-2111 A1-01): lúc xoá vi phạm — yêu cầu còn mở + Trao đổi với PH đang dừng vì chúng (hạn trước / sau khi máy tính lại, dòng lịch sử hạn máy vừa thêm). */
export type TraLaiKhiXoa = { mo: number[]; baoPh: { id: number; sid: number; truoc: string | null; sau: string | null; lan: number[] }[] };

/** TRONG tx của `deleteViolation`: đóng "GV đã xoá vi phạm" (tin TVV, Trao đổi với PH hết dừng — đường cũ) và trả lại phần cần để khôi phục như cũ. */
export function dongKhiXoaViPham(violationId: number, boi: number): TraLaiKhiXoa {
  const mo = (db().prepare(`SELECT id FROM vi_pham_tra_lai WHERE violation_id = ? AND trang_thai = 'mo'`).all(violationId) as any[]).map((r) => r.id as number);
  if (!mo.length) return { mo, baoPh: [] };
  const truoc = db().prepare(`SELECT id, student_id, han_chon FROM viec_bao_ph WHERE tra_lai_id IN (${DS_JSON})`).all(JSON.stringify(mo)) as any[];
  const lanMax = (db().prepare('SELECT COALESCE(MAX(id), 0) AS m FROM viec_han_lan').get() as any).m as number;
  dongTheoDuongSanCo({ violationId }, 'da_xoa', boi);
  const ids = JSON.stringify(truoc.map((b) => b.id as number));
  const sau = new Map((db().prepare(`SELECT id, han_chon FROM viec_bao_ph WHERE id IN (${DS_JSON})`).all(ids) as any[]).map((b) => [b.id as number, (b.han_chon ?? null) as string | null]));
  const lan = db().prepare(`SELECT id, viec_id FROM viec_han_lan WHERE id > ? AND loai = 'bao_ph' AND viec_id IN (${DS_JSON})`).all(lanMax, ids) as any[];
  return { mo, baoPh: truoc.map((b) => ({ id: b.id, sid: b.student_id, truoc: b.han_chon ?? null, sau: sau.get(b.id) ?? null,
    lan: lan.filter((l) => l.viec_id === b.id).map((l) => l.id as number) })) };
}

/**
 * TRONG tx khôi phục vi phạm (Hoàn tác / Thùng rác — yêu cầu đã về "mở" theo bản chụp): Trao đổi với PH của đúng em, còn mở → "Chờ GV sửa"; hạn như trước khi hạn còn đúng
 * hạn máy vừa tính lúc xoá (ai đã sửa sau đó thì giữ); TVV người trả nhận MỘT tin "GV đã hoàn tác xoá". `khoa` = id mục Thùng rác (mỗi lần khôi phục một tin).
 */
export function khoiPhucTraLaiKhiXoa(k: TraLaiKhiXoa | undefined, nguoi: number, khoa: number): void {
  if (!k?.mo.length) return;
  const ids = k.mo;   // vi_pham_tra_lai AUTOINCREMENT: khôi phục giữ id cũ
  const mo = db().prepare(`SELECT t.id, t.student_id, t.nguoi_tra, s.full_name FROM vi_pham_tra_lai t JOIN students s ON s.id = t.student_id
      WHERE t.id IN (${DS_JSON}) AND t.trang_thai = 'mo'`).all(JSON.stringify(ids)) as any[];
  if (!mo.length) return;
  /* Rà PTA #1954 (1): tin kết quả của lần đóng "GV đã xoá vi phạm" (TVV `tra-lai-kq` + người theo dõi `gv:tra_lai:{id}:ket_qua:…`) gỡ — yêu cầu mở lại;
     lần đóng sau gửi tin MỚI (notify trùng khoá chỉ sửa chữ, không đặt lại "chưa đọc"). Khoảng khoá theo chỉ mục `dedup_key`. */
  for (const r of mo) {
    db().prepare('DELETE FROM notifications WHERE dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?)').run(`tra-lai-kq:${r.id}`, `gv:tra_lai:${r.id}:ket_qua:`, `gv:tra_lai:${r.id}:ket_qua;`);
  }
  const con = new Map((db().prepare(`SELECT id, student_id, trang_thai FROM viec_bao_ph WHERE id IN (${DS_JSON})`).all(JSON.stringify(k.baoPh.map((b) => b.id))) as any[])
    .map((b) => [b.id as number, b]));
  const dung: number[] = [];
  let baoXong = false;
  for (const b of k.baoPh) {
    const r = con.get(b.id);
    if (r && r.student_id === b.sid && r.trang_thai === 'xong') baoXong = true;
    if (!r || r.student_id !== b.sid || r.trang_thai !== 'mo') continue;   // id việc đã thuộc em khác / Trao đổi với PH đã xong → không đụng
    dung.push(b.id);
    if (b.truoc === b.sau || !db().prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ? AND han_chon IS ?').run(b.truoc, b.id, b.sau).changes) continue;
    if (b.lan.length) db().prepare(`DELETE FROM viec_han_lan WHERE loai = 'bao_ph' AND viec_id = ? AND id IN (${DS_JSON})`).run(b.id, JSON.stringify(b.lan));
  }
  /* Rà PTA #1954 (2), N61: trong lúc vi phạm nằm ở Thùng rác, TVV đã báo PH xong → yêu cầu không mở lại mà đóng "TVV đã báo PH" (GV nhận tin như đường cũ). */
  if (!dung.length && baoXong) {
    for (const r of mo) dong(load(r.id), nguoi, { trangThai: 'xong', ketQua: 'tvv_da_bao' });
    return;
  }
  dongBoTamDung(dung, nguoi, false);
  const ten = (db().prepare('SELECT full_name FROM users WHERE id = ?').get(nguoi) as any)?.full_name ?? null;
  for (const r of mo) {
    if (r.nguoi_tra === nguoi || !conHieuLuc(r.nguoi_tra, r.student_id)) continue;
    notify({ nhom: 'biet', userId: r.nguoi_tra, kind: KIND, title: ['GV đã hoàn tác xoá', r.full_name, ten].filter(Boolean).join(' · '), body: null, entityType: 'student', entityId: r.student_id,
      dedupKey: `tra-lai-kp:${r.id}:${khoa}`, duong: duongNguoiTra(r, dung[0]) });
  }
}

/**
 * TRONG tx: đóng một yêu cầu đang mở — `xong` + kết quả, hoặc `rut`. So-và-đổi (`trang_thai = 'mo'`) → hai người cùng bấm: người sau 409.
 * Bỏ tạm dừng Trao đổi với PH + tính lại hạn · lịch sử vi phạm · tin: TVV người trả (GV đã sửa / trả lời / xoá / thu hồi) · người phụ trách (khi TVV rút / đã báo PH) ·
 * người theo dõi (khung giao việc). Không gửi người thao tác. Trả người đã nhận tin: nơi gọi đóng tiếp Trao đổi với PH thì không báo họ lần hai (`dongViecTheoXuLy`).
 */
export function dong(r: any, boi: number | null, o: { trangThai: 'xong' | 'rut'; ketQua?: KetQuaTraLai; traLoi?: string | null; /** N504: GVCN rút (không phải phía TVV). */ gvcnRut?: boolean }): Set<number> {
  const phuTrach = docViec('tra_lai', r.id).phuTrach;
  const dungBp = baoPhDangDung(r.id);   // TL-2: đọc TRƯỚC khi gỡ tạm dừng — tin TVV mở đúng panel Trao đổi với PH
  if (!db().prepare(`UPDATE vi_pham_tra_lai SET trang_thai = ?, ket_qua = ?, tra_loi = ?, xong_luc = ?, xong_boi = ? WHERE id = ? AND trang_thai = 'mo'`)
    .run(o.trangThai, o.ketQua ?? null, o.traLoi ?? null, nowIso(), boi, r.id).changes) throw conflict(DA_DOI);
  /* Spec 02/12 4.2 (thay PTA chốt rà #1927 "rút giữ hạn cũ"): mọi lần việc con chốt — kể cả TVV Rút — hoãn hạn một kiểu (TVV vừa có lại việc cần làm). */
  dongBoTamDung(dungBp, boi, true);
  if (o.ketQua !== 'da_xoa') ghiLichSu(r, o.trangThai === 'rut' ? 'tra_lai_rut' : `tra_lai_${o.ketQua}`, o.traLoi ?? null, boi);   // đã xoá: lịch sử đi theo vi phạm vào Thùng rác
  const tieuDe = `${r.measure_id ? 'Lần xử lý' : 'Vi phạm'} bị trả lại · ${r.full_name}`;
  const chu = o.trangThai === 'rut' ? (boi == null ? 'Hệ thống rút · lần xử lý đã đóng' : o.gvcnRut ? 'GVCN đã rút yêu cầu' : 'TVV đã rút yêu cầu') : boi == null && o.ketQua === 'thu_hoi' ? NHAN_MAY_THU_HOI : NHAN_KET_QUA[o.ketQua!];
  const aid = writeAudit({ actorUserId: boi, action: o.trangThai === 'rut' ? 'tra_lai.rut' : `tra_lai.${o.ketQua}`, entityType: 'vi_pham_tra_lai', entityId: r.id,
    entityLabel: `${r.student_code} · ${chu}`, before: { trangThai: 'mo' }, after: { trangThai: o.trangThai, ketQua: o.ketQua ?? null, traLoi: o.traLoi ?? null } });
  const phiaTvv = o.trangThai === 'rut' || o.ketQua === 'tvv_da_bao';
  /* N279 ④: TVV rút / đã báo PH khi người nhận CHƯA đọc tin "bị trả lại" → gỡ tin đó, không gửi tin kết thúc (người đó chưa biết gì). Đã đọc → một tin như cũ. */
  const khoaTra = [`tra-lai:${r.id}`, `tra-lai:${r.id}:nhan:`, `tra-lai:${r.id}:nhan;`];
  const CHUA_DOC = 'FROM notifications WHERE read_at IS NULL AND (dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?))';
  const chuaBiet = phiaTvv ? (db().prepare(`SELECT DISTINCT user_id AS u ${CHUA_DOC}`).all(...khoaTra) as { u: number }[]).map((x) => x.u) : [];
  if (chuaBiet.length) db().prepare(`DELETE ${CHUA_DOC}`).run(...khoaTra);
  const v = phiaTvv ? null : docViec('tra_lai', r.id);
  /* D49a-4: thu hồi cả lần xử lý → TVV của HV nhận tin "việc của bạn đóng" ngay sau (`dongViecTheoXuLy`), không nhận tin theo dõi thay cho nó. */
  const tvvCoTinRieng = v && r.measure_id && o.ketQua === 'thu_hoi' ? [v.tvv] : [];
  const daBao = baoTheoDoi('tra_lai', r.id, boi ?? 0, { suKien: phiaTvv ? 'bo' : 'ket_qua', tieuDe, chiTiet: [chu, o.traLoi].filter(Boolean).join(' · '), khoa: aid,
    studentId: r.student_id, them: v ? macDinhNhanTin(v) : [], boQua: phiaTvv ? chuaBiet : [r.nguoi_tra, ...tvvCoTinRieng] });
  /* rà #1927 (8): người trả chỉ nhận tin khi còn hoạt động + còn vai ở chi nhánh em. */
  const den = phiaTvv ? phuTrach : conHieuLuc(r.nguoi_tra, r.student_id) ? [r.nguoi_tra] : [];
  /* TL-2 (mockup v22 T6a): tin TVV = "{kết quả} · {em} · {người làm}" + nội dung (vi phạm sau sửa / lời trả lời); bấm tin mở đúng panel Trao đổi với PH đang chờ.
     Tin phía GV (TVV rút / đã báo PH) giữ chữ cũ, mở hồ sơ HV › Ý thức. */
  const tenBoi = !phiaTvv && boi ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(boi) as any)?.full_name ?? null : null;
  const sau = o.ketQua === 'da_sua' && r.violation_id ? db().prepare('SELECT ten, description, category FROM violations WHERE id = ?').get(r.violation_id) as any : null;
  const tm = sau ? tachTenMoTa(sau.ten, sau.description, sau.category) : null;
  const daNhan = new Set(daBao);
  const noiDung = o.traLoi ?? (tm ? [tm.ten, tm.moTa].filter(Boolean).join(' · ') || null : null);
  for (const uid of den) {
    if (uid === boi || daBao.has(uid) || chuaBiet.includes(uid)) continue;
    daNhan.add(uid);
    notify({ nhom: 'biet', userId: uid, kind: KIND, title: phiaTvv ? `${chu} · ${tieuDe}` : [chu, r.full_name, tenBoi].filter(Boolean).join(' · '), body: noiDung?.slice(0, 160) ?? null,
      entityType: 'student', entityId: r.student_id, dedupKey: `tra-lai-kq:${r.id}`,
      duong: phiaTvv ? duongTinViec('tra_lai', r.id, true) : duongNguoiTra(r, dungBp[0]) });
  }
  if (o.ketQua === 'tu_rut' && r.violation_id) baoNguoiGhi(r.violation_id, 'vp-rut:', 'Vi phạm đã rút vì chưa phản hồi trả lại', boi, daBao);
  return daNhan;
}

/** N503: vi phạm bị máy rút / người khác xoá → người đã ghi một tin để biết (gọi TRƯỚC khi xoá dòng). */
export function baoNguoiGhi(vpId: number, khoa: 'vp-rut:' | 'vp-xoa:', chu: string, boi: number | null, daBao?: ReadonlySet<number>): void {
  const v = db().prepare(`SELECT v.reported_by AS ghi, v.student_id AS sid, v.ten, v.description, v.category, s.full_name FROM violations v JOIN students s ON s.id = v.student_id WHERE v.id = ?`).get(vpId) as any;
  if (!v?.ghi || v.ghi === boi || daBao?.has(v.ghi) || !conHieuLuc(v.ghi, v.sid)) return;
  notify({ nhom: 'biet', userId: v.ghi, kind: 'discipline_de_biet', title: `${chu} · ${v.full_name}`, body: tachTenMoTa(v.ten, v.description, v.category).ten || null, entityType: 'student', entityId: v.sid,
    dedupKey: khoa + vpId, duong: duongHoSoHocVien(v.sid, { tab: 'y-thuc' }) });
}

/** Rút (phía TVV, hoặc GVCN với yêu cầu mình gửi — khi GV chưa xử lý). N278 ②: Trao đổi với PH mở lại vì lần trả này → về đã xong như trước khi trả (K5). */
export function rutTraLai(p: Principal, id: number): TraLaiView {
  const r = load(id);
  const tvv = coTheTraLai(p, r);
  if (!rutDuoc(p, r, tvv)) throw forbidden('Chỉ người gửi, TVV, CX hoặc Head của HV rút được yêu cầu.');
  if (r.trang_thai !== 'mo') throw conflict(DA_DOI);
  tx(() => { const dung = baoPhDangDung(id); dong(r, p.userId, { trangThai: 'rut', gvcnRut: !tvv }); hoanHanXuLy(r, p.userId); veXongSauTraLai(dung, id, p.userId); db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(KHOA_MO_LAI(id)); });
  return xemTraLai(p, id);
}

export function requireLam(p: Principal, r: any): void {
  if (r.trang_thai !== 'mo') throw conflict(r.trang_thai === 'rut' ? 'Yêu cầu đã được rút — mở lại để xem.' : DA_DOI);
  if (!coTheLam(p, docViec('tra_lai', r.id))) throw forbidden('Chỉ người nhận việc, GVCN lớp HV đang học hoặc Head xử lý được yêu cầu trả lại.');
}

/**
 * N298 ⑬: kết quả lúc GV gửi lại (gọi SAU khi ghi phần sửa, trong tx). Đã sửa = vi phạm / lần xử lý có bản mới hơn, hoặc có tệp mới, từ lúc TVV trả lại — kể cả sửa trước đó ở
 * màn khác. Chưa sửa gì → hỏi, đồng ý thì ghi "Gửi lại, không sửa". `doi`: lần lưu này có đổi (nơi gọi đã biết).
 */
export function ketQuaGuiLai(r: any, doi = false): 'da_sua' | 'khong_sua' {
  const vids = JSON.stringify(viPhamCua(r));
  if (doi || (db().prepare(`SELECT EXISTS (SELECT 1 FROM violations WHERE id IN (${DS_JSON}) AND updated_at > ?2) OR EXISTS (SELECT 1 FROM discipline_measures WHERE id = ?3 AND updated_at > ?2)
      OR EXISTS (SELECT 1 FROM attachments WHERE owner_type = 'violation' AND owner_id IN (${DS_JSON}) AND created_at > ?2) OR EXISTS (SELECT 1 FROM attachments WHERE owner_type = 'discipline_measure' AND owner_id = ?3 AND created_at > ?2) AS x`
    .replaceAll('json_each(?)', 'json_each(?1)')).get(vids, r.tra_luc, r.measure_id ?? null) as { x: number }).x) return 'da_sua';
  canXacNhan('Chưa sửa gì, vẫn gửi?', undefined, 'Vẫn gửi', { khong: 'Sửa tiếp' });
  return 'khong_sua';
}

/**
 * Sửa rồi gửi lại: một vi phạm — `sua` = thân sửa vi phạm (Vi phạm, Mô tả, nhóm, môn, NGÀY…) đi đường `editViolation` (mỗi trường đổi một dòng lịch sử; người
 * nhận việc sửa được dù không còn là người ghi hợp lệ — `canEditViolation`); cả lần xử lý — GVCN đã sửa ở tab Ý thức, chỉ gửi lại. Lưu = xong.
 */
export function guiLaiTraLai(p: Principal, id: number, body: { sua?: unknown }): TraLaiView {
  const r = load(id);
  requireLam(p, r);
  tx(() => ghiDaoGv(r, p.userId, () => {
    const b = body.sua && typeof body.sua === 'object' ? body.sua as Record<string, any> : null;
    /* Cùng ánh xạ với PATCH /violations/:id (không nhận `chiNhac` — đổi Vi phạm ↔ Nhắc nhở đi đường sửa thường). */
    if (r.violation_id && b) editViolation(p, r.violation_id, { ten: 'ten' in b ? (b.ten ?? null) : undefined, description: b.description, category: b.category,
      skill: 'skill' in b ? (b.skill ?? null) : undefined, occurredOn: 'occurredOn' in b ? (b.occurredOn ?? null) : undefined,
      /* N82 (PTA rà #2352 P1): nhiều nhóm / kỹ năng — không gửi thì giữ nguyên (không cắt về giá trị đầu). */
      categories: Array.isArray(b.categories) ? b.categories : undefined, skills: Array.isArray(b.skills) ? b.skills : undefined,
      capNhatLuc: typeof b.capNhatLuc === 'string' ? b.capNhatLuc : undefined });   // N205 A04: bản cũ → 409, yêu cầu còn mở (cả tx huỷ)
    dong(r, p.userId, { trangThai: 'xong', ketQua: ketQuaGuiLai(r) });
    hoanHanXuLy(r, p.userId);
  }));
  return xemTraLai(p, id);
}

/** Giữ nguyên + trả lời ≥ 8 ký tự. */
export function giuNguyenTraLai(p: Principal, id: number, body: { traLoi?: unknown }): TraLaiView {
  const r = load(id);
  requireLam(p, r);
  const traLoi = kiemChu(body.traLoi, 'Trả lời');
  tx(() => ghiDaoGv(r, p.userId, () => { dong(r, p.userId, { trangThai: 'xong', ketQua: 'giu_nguyen', traLoi }); hoanHanXuLy(r, p.userId); }));
  return xemTraLai(p, id);
}

/**
 * TRONG tx của đường sẵn có: vi phạm bị xoá (`deleteViolation`) → yêu cầu mở của nó đóng "đã xoá" · thu hồi CHỐT (`apDungThuHoi` — Head làm thẳng / duyệt /
 * tự chốt; GVCN gửi chờ duyệt thì yêu cầu còn mở, PTA chốt) → yêu cầu mở cả lần đóng "thu hồi" · TVV ghi "Đã báo PH" (`ghiKetQuaBaoPh`, gọi TRƯỚC khi việc
 * sang xong → hạn tính lại trước, lần báo không bị tính trễ) → mọi yêu cầu đang dừng việc đó đóng "TVV đã báo PH".
 */
export function dongTheoDuongSanCo(o: { violationId?: number; measureId?: number; baoPhId?: number }, ketQua: KetQuaTraLai, boi: number | null): Set<number> {
  const rows = o.baoPhId
    ? db().prepare(`SELECT t.id FROM vi_pham_tra_lai t WHERE t.trang_thai = 'mo' AND (t.measure_id IN (SELECT measure_id FROM viec_bao_ph WHERE id = ?1)
        OR t.violation_id = (SELECT nhac_nho_id FROM viec_bao_ph WHERE id = ?1)
        OR t.violation_id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id IN (SELECT measure_id FROM viec_bao_ph WHERE id = ?1)))`).all(o.baoPhId) as any[]
    : db().prepare(`SELECT id FROM vi_pham_tra_lai WHERE ${o.violationId ? 'violation_id' : 'measure_id'} = ? AND trang_thai = 'mo'`).all(o.violationId ?? o.measureId) as any[];
  return new Set(rows.flatMap((x) => [...dong(load(x.id), boi, { trangThai: 'xong', ketQua })]));
}

/**
 * TRONG tx Hoàn tác thu hồi (N125 ①, rà #2503 (3) — sau `huyThuHoiYThuc` đã mở lại Trao đổi với PH): yêu cầu trả lại cả lần mà CHÍNH người đó vừa đóng "thu hồi"
 * (từ `tu` = lúc áp thu hồi) về "mở" như trước — lịch sử vi phạm + tin của lần đóng gỡ, hạn Trao đổi với PH máy vừa tính lại trả về như cũ, "Chờ GV sửa" đặt lại.
 */
export function moLaiTraLaiKhiHoanTacThuHoi(measureId: number, boi: number, tu: string): void {
  moLaiTraLaiDaDong(db().prepare(`SELECT id, violation_id, measure_id FROM vi_pham_tra_lai WHERE measure_id = ? AND trang_thai = 'xong' AND ket_qua = 'thu_hoi' AND xong_boi = ? AND xong_luc >= ?`)
    .all(measureId, boi, tu) as TraLaiDong[], 'thu_hoi', measureId, boi, tu);
}
/** PR-C (bấm thử H1): Hoàn tác "Hoàn thành" của Trao đổi với PH lúc "Chờ GV sửa" → yêu cầu máy vừa đóng "TVV đã báo PH" mở lại; tin "bị trả lại" GV chưa đọc (đã gỡ lúc đóng) gửi lại. */
export function moLaiTraLaiKhiHoanTacBaoPh(baoPhId: number, boi: number): void {
  const b = db().prepare(`SELECT v.measure_id AS m, v.nhac_nho_id AS nn, (SELECT l.ghi_luc FROM viec_bao_ph_lan l WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao' ORDER BY l.id DESC LIMIT 1) AS tu FROM viec_bao_ph v WHERE v.id = ?`).get(baoPhId) as any;
  if (!(b?.m || b?.nn) || !b.tu) return;
  const ds = db().prepare(`SELECT t.id, t.violation_id, t.measure_id FROM vi_pham_tra_lai t WHERE t.trang_thai = 'xong' AND t.ket_qua = 'tvv_da_bao' AND t.xong_boi = ?2 AND t.xong_luc >= ?3
      AND (t.measure_id = ?1 OR t.violation_id = ?4 OR t.violation_id IN (SELECT mv.violation_id FROM measure_violations mv WHERE mv.measure_id = ?1))`).all(b.m, boi, b.tu, b.nn) as TraLaiDong[];
  moLaiTraLaiDaDong(ds, 'tvv_da_bao', b.m, boi, b.tu, b.nn);
  for (const { id } of ds) for (const uid of docViec('tra_lai', id).phuTrach) {
    if (uid !== boi && !db().prepare('SELECT 1 FROM notifications WHERE user_id = ? AND (dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?))').get(uid, `tra-lai:${id}`, `tra-lai:${id}:nhan:`, `tra-lai:${id}:nhan;`)) baoBiTraLai(uid, load(id));
  }
}
type TraLaiDong = { id: number; violation_id: number | null; measure_id: number | null };
function moLaiTraLaiDaDong(ds: readonly TraLaiDong[], ketQua: KetQuaTraLai, measureId: number | null, boi: number, tu: string, nhacNhoId: number | null = null): void {
  if (!ds.length) return;
  for (const r of ds) {
    const id = r.id, vids = JSON.stringify(viPhamCua(r));
    db().prepare(`UPDATE vi_pham_tra_lai SET trang_thai = 'mo', ket_qua = NULL, tra_loi = NULL, xong_luc = NULL, xong_boi = NULL WHERE id = ?`).run(id);
    db().prepare(`DELETE FROM violation_history WHERE violation_id IN (${DS_JSON}) AND reason = ? AND field = ?`).run(vids, `tra_lai:${id}`, `tra_lai_${ketQua}`);
    db().prepare('DELETE FROM notifications WHERE dedup_key = ? OR (dedup_key >= ? AND dedup_key < ?)').run(`tra-lai-kq:${id}`, `gv:tra_lai:${id}:`, `gv:tra_lai:${id};`);
  }
  const bp = (db().prepare(`SELECT id, han FROM viec_bao_ph WHERE ${nhacNhoId ? 'nhac_nho_id' : 'measure_id'} = ? AND trang_thai = 'mo'`).all(nhacNhoId ?? measureId) as any[]);
  for (const b of bp) {
    const lan = db().prepare(`SELECT id, han_cu FROM viec_han_lan WHERE loai = 'bao_ph' AND viec_id = ? AND mac_dinh = 2 AND luc >= ? ORDER BY id`).all(b.id, tu) as any[];
    if (!lan.length) continue;
    db().prepare('UPDATE viec_bao_ph SET han_chon = ? WHERE id = ?').run(lan[0].han_cu === b.han ? null : lan[0].han_cu, b.id);
    db().prepare(`DELETE FROM viec_han_lan WHERE id IN (${DS_JSON})`).run(JSON.stringify(lan.map((l) => l.id)));
  }
  dongBoTamDung(bp.map((b) => b.id as number), boi, false);
}

/** TRONG tx của chỗ xoá dòng gốc (Hoàn tác xử lý, rút đề xuất): gỡ hẳn yêu cầu của lần xử lý + dọn khung giao việc (Trao đổi với PH của lần đó cũng bị gỡ). */
export function xoaTraLaiCuaXuLy(measureId: number): void {
  const ids = (db().prepare('SELECT id FROM vi_pham_tra_lai WHERE measure_id = ?').all(measureId) as any[]).map((r) => r.id as number);
  if (!ids.length) return;
  db().prepare(`DELETE FROM vi_pham_tra_lai WHERE id IN (${DS_JSON})`).run(JSON.stringify(ids));
  donViec('tra_lai', ids);
}

/** Yêu cầu mở của các vi phạm / lần xử lý (panel Trao đổi với PH, tab Ý thức) — MỘT câu. */
export type TraLaiMo = { id: number; violationId: number | null; measureId: number | null; han: string; /** N394: giờ của hạn. */ gio: string | null; nguoiTra: number; lyDo: string; traLuc: string; nguoiNhan: string | null; /** N295 ⑭ "Chờ GVCN sửa" / "Chờ GV sửa" */ nhan: string; /** Người xem rút được (có ở `traLaiNhieuViPham`, `xemViecBaoPh`). */ coTheRut?: boolean; /** Rút xong gửi lại được (nút Hoàn tác): lộ trình cũ thì không. */ guiLai?: boolean };
/* TL-2 (mockup v22 T3a / T7b): dải "Chờ GV sửa" cần lý do + người đang giữ việc — đọc CÙNG câu (người được giao trước, không thì người nhận theo luật). */
export function traLaiDangMo(o: { violationIds: readonly number[]; measureIds: readonly number[] }): TraLaiMo[] {
  if (!o.violationIds.length && !o.measureIds.length) return [];
  return (db().prepare(`SELECT t.id, t.violation_id, t.measure_id, COALESCE(t.han_chon, t.han) AS han, t.nguoi_tra, t.ly_do, t.tra_luc, u.full_name AS nguoi_nhan, ${SUA_LA_GVCN_SQL('t.id', 't.student_id')} AS sua_gvcn
      FROM vi_pham_tra_lai t LEFT JOIN users u ON u.id = COALESCE(t.phu_trach_id, t.nguoi_nhan) WHERE t.trang_thai = 'mo'
      AND (t.violation_id IN (${DS_JSON}) OR t.measure_id IN (${DS_JSON})) ORDER BY t.id`).all(JSON.stringify(o.violationIds), JSON.stringify(o.measureIds)) as any[])
    .map((r) => ({ id: r.id, violationId: r.violation_id ?? null, measureId: r.measure_id ?? null, han: r.han, gio: gioHan('tra_lai', r.id, r.han), nguoiTra: r.nguoi_tra, lyDo: r.ly_do, traLuc: r.tra_luc, nguoiNhan: r.nguoi_nhan ?? null, nhan: nhanChoSua(!!r.sua_gvcn) }));
}

/**
 * TL-2: nút "Trả lại" ở chi tiết vi phạm (tab Ý thức lớp / HV) — người xem phía TVV + đúng luật chặn của `traLai` (Trao đổi với PH của lần xử lý còn mở; chưa có lần xử lý
 * thì trả được) + yêu cầu đang mở (dải "Chờ GV sửa"). Phía TVV mới đọc Trao đổi với PH (một câu); yêu cầu mở một câu.
 */
export function traLaiCuaViPham(p: Principal, violationId: number, s: { consultant_user_id: number | null; student_id: number }): { coThe: boolean; dangMo: TraLaiMo | null } {
  return traLaiNhieuViPham(p, [violationId], s).get(violationId)!;
}

/** Trao đổi với PH + thẻ thu hồi của các vi phạm + vi phạm có thể thuộc lộ trình cũ (`cycle_id`) — cùng một câu cho `traLaiNhieuViPham` và lượt đọc trước. */
const cauPhCuaViPham = (ids: readonly number[]) => db().prepare(`SELECT mv.violation_id AS vid, v.trang_thai AS trang_thai, v.measure_id AS measure_id, v.bao_lai_cua AS bao_lai_cua, v.phoi_hop_id AS phoi_hop_id, v.tinh_hinh_id AS tinh_hinh_id, NULL AS nhac_nho_id, m.status AS xu_ly_status,
      EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'thu_hoi_y_thuc' AND y.trang_thai = 'cho' AND y.doi_tuong_id = v.measure_id) AS cho_thu_hoi, NULL AS cycle_id
    FROM measure_violations mv JOIN viec_bao_ph v ON v.measure_id = mv.measure_id LEFT JOIN discipline_measures m ON m.id = v.measure_id
    WHERE mv.violation_id IN (${DS_JSON})
    UNION ALL SELECT v.nhac_nho_id, v.trang_thai, NULL, NULL, NULL, NULL, v.nhac_nho_id, NULL, 0, NULL FROM viec_bao_ph v JOIN (SELECT b.id FROM viec_bao_ph b WHERE b.nhac_nho_id IN (${DS_JSON}) AND ${NHAC_CON}) n ON n.id = v.id
    UNION ALL SELECT m.id, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, m.cycle_id FROM violations m WHERE m.id IN (${DS_JSON}) AND ${LT_KHAC}`).all(JSON.stringify(ids), JSON.stringify(ids), JSON.stringify(ids)) as any[];
/** Người xem trả lại được những vi phạm nào: phía TVV → tất cả (null) · GVCN → vi phạm người khác ghi (N504) · còn lại → rỗng. */
const traDuoc = (p: Principal, ids: readonly number[], s: { consultant_user_id: number | null; student_id: number }): ReadonlySet<number> | null =>
  (!ids.length ? new Set() : coTheTraLai(p, s) ? null : new Set(quanYThucNho(p, s.student_id) ? ghiKhacConLam(ids, p.userId, s.student_id) : []));
/** Đợt 28b (`docTruoc`): câu thứ hai của `traLaiNhieuViPham` (yêu cầu mở là câu đầu). */
export const docPhCuaViPham = (p: Principal, ids: readonly number[], s: { consultant_user_id: number | null; student_id: number }): void => { if (traDuoc(p, ids, s)?.size !== 0) cauPhCuaViPham(ids); };
/** L61: `traLaiCuaViPham` cho cả danh sách vi phạm CÙNG một em — yêu cầu mở một câu; người xem trả lại được (phía TVV, GVCN) đọc thêm Trao đổi với PH + thẻ thu hồi của mọi vi phạm một câu. */
export function traLaiNhieuViPham(p: Principal, ids: readonly number[], s: { consultant_user_id: number | null; student_id: number }): Map<number, { coThe: boolean; dangMo: TraLaiMo | null }> {
  const duoc = traDuoc(p, ids, s);
  const mo = new Map(traLaiDangMo({ violationIds: ids, measureIds: [] }).filter((t) => t.violationId != null).map((t) => [t.violationId!, { ...t, coTheRut: duoc === null || (t.nguoiTra === p.userId && quanYThucNho(p, s.student_id)) }]));   // cùng luật `rutDuoc`
  const the = duoc?.size !== 0 ? cauPhCuaViPham(ids) : null;
  return new Map(ids.map((id): [number, { coThe: boolean; dangMo: TraLaiMo | null }] => {
    const dangMo = mo.get(id) ?? null;
    const ra = (coThe: boolean): [number, { coThe: boolean; dangMo: TraLaiMo | null }] => [id, dangMo ? { coThe: false, dangMo: { ...dangMo, guiLai: coThe } } : { coThe, dangMo }];
    if (!the || (duoc && !duoc.has(id))) return ra(false);
    const cua = the.filter((b) => b.vid === id), bp = cua.filter((b) => b.cycle_id == null);
    if (cua.some((b) => laLanLoTrinhCu({ student_id: s.student_id, cycle_id: b.cycle_id }))) return ra(false);   // cùng luật `traLai`
    /* Chưa có lần xử lý → trả được. Có: Trao đổi với PH mở hoặc đã xong (N278 ③, cùng luật `traLai`) + lần xử lý còn. PTA chốt (TL-2): lần xử lý đang chờ Head duyệt thu hồi → không trả lại. */
    const moBp = bp.filter((b) => CON_TRA_DUOC.has(b.trang_thai) && xuLyCon(b) === 'con');
    return ra(!bp.length || (moBp.length > 0 && !moBp.some((b) => b.cho_thu_hoi)));
  }));
}
