/**
 * TÌNH HÌNH HỌC TẬP (chủ SP 12/11, đặc tả `docs/superpowers/specs/2026-11-12-tinh-hinh-hoc-tap/dac-ta.md` mục 1a, 1e; mockup `thiet-ke/v20/tinh-hinh.html`).
 *
 *   `gv_tvv`   GV đang dạy em / QL (quyền ghi vi phạm) báo TVV — nội dung tự do, KHÔNG phân loại. Sinh việc TVV "Trao đổi với PH · Tình hình học tập" trong
 *              `viec_bao_ph` (`tinh_hinh_id`) — cùng luật Trao đổi với PH: hạn 5 ngày, sửa hạn N34, Đã báo PH / Chưa liên hệ được, bỏ việc. Kết quả về người gửi.
 *   `tvv_gvcn` TVV của em / TVV cùng chi nhánh / QL hỏi GVCN lớp em đang học — hạn 3 ngày tính cả ngày hỏi. GVCN (QL làm thẳng) ghi kết quả → người giữ việc báo PH của
 *              HV có việc Trao đổi với PH (N494 mục 6 ⑩: tuyến ba bước, cùng cột `tinh_hinh_id`). Mỗi em một câu đang chờ của cùng người hỏi.
 *
 * Sửa / Rút khi chưa có kết quả (người gửi, QL); Hoàn tác ngay sau gửi (≤ 2 phút, chưa có kết quả) xoá hẳn. Mọi đổi ghi `writeAudit`.
 */
import { DS_JSON, db, docNho, docKhiMo, docTruocGhi, tx } from '../db.ts';
import { boNguoiLucXong, laNguoiLucXong } from '../phanTich/viecDaXong.ts';
import { ngayNgan, CHU_TOI_THIEU, HAN_HANG, TRAN_CHU_DAI, PERMISSIONS, addDaysIso, daQuaHan, duongHoSoHocVien, hanBaoPh, hanBaoPhHieuLuc } from '../../../shared/domain/index.ts';
import { can, lopCnHet30, napTruocPhamVi, type Principal } from '../permissions.ts';
import { badRequest, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { coNguoiGhi } from '../platform/ghiDao.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { gioHanLo } from '../worklist/hanGio.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { activeClassOf, canManageDiscipline, giuQuanYThuc, gvcnCuaEm, requireRecordViolation } from './access.ts';
import { CHI_NHANH_EM, chotLeadBaoPh, coTheGhi } from './baoPhTvv.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { ROI_LOP_SQL, nguoiGiuGoc } from '../cases/lucHan.ts';
import { baoTheoDoi, chenTheoDoi, conLam, docTheoDoiLo, docViec, donViec, ghiLan, goTinRutLai, macDinhNhanTin, theoDoiVaiBaoPh } from '../worklist/giaoViec.ts';
import { khoangTamDung } from '../students/tamDung.ts';
import type { WorkItem } from '../worklist/mywork.ts';

export const CHIEU_TINH_HINH = ['gv_tvv', 'tvv_gvcn'] as const;
export type ChieuTinhHinh = (typeof CHIEU_TINH_HINH)[number];
export const NHAN_VIEC_TINH_HINH = 'Tình hình học tập';
/** Ô chữ ≥ 8 ký tự; N138: không giới hạn chữ — chỉ trần kỹ thuật. */
const TOI_THIEU = CHU_TOI_THIEU, TOI_DA = TRAN_CHU_DAI;   // N50 (6)
/** Hạn câu hỏi TVV → GVCN: `HAN_HANG.tinh_hinh` (3) ngày tính cả ngày hỏi (hỏi T2 → hết T4) — cùng số Hướng dẫn chèn (`{hang:tinh_hinh}`). */
export const hanHoiTinhHinh = (homNay: string): string => addDaysIso(homNay, HAN_HANG.tinh_hinh - 1);
/** Hoàn tác ngay sau gửi / trả lời: trong 2 phút, chưa ai làm bước sau. */
const HOAN_TAC_MS = 2 * 60_000;
const LO_EM = 8;

export type TinhHinhView = {
  id: number; studentId: number; chieu: ChieuTinhHinh; noiDung: string;
  nguoiGuiId: number; nguoiGui: string | null; taoLuc: string; suaLuc: string | null;
  /** Bước `tra_loi`: hạn GVCN trả lời. Bước `bao_ph`: hạn hiệu lực việc TVV. */
  han: string | null; /** N326 */ gio: string | null; quaHan: boolean;
  /** `bo` (bước `bao_ph`): TVV "Bỏ việc" — đã khép (không quá hạn, không nút), KHÔNG phải xong (rà 25/11 PR 2). */
  trangThai: 'mo' | 'xong' | 'rut' | 'bo';
  /** `tvv_gvcn`: kết quả GVCN ghi. */
  traLoi: string | null; traLoiBoi: string | null; traLoiLuc: string | null;
  /** Việc Trao đổi với PH của TVV (chiều TVV hỏi: sinh khi GVCN trả lời) — id + lần ghi mới nhất. */
  baoPh: { id: number; trangThai: 'mo' | 'xong' | 'bo'; tvv: string | null; lan: { ketQua: string; ngay: string; noiDung: string | null } | null; coTheGhi: boolean } | null;
  coTheSua: boolean; coTheTraLoi: boolean; hoanTacDuoc: boolean;
  /** Đang ở bước nào: chờ GVCN trả lời, hay việc báo PH của TVV (chiều TVV hỏi: từ khi GVCN trả lời). */
  buoc: 'tra_loi' | 'bao_ph';
};

function kiemChu(v: unknown, ten: string): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < TOI_THIEU) throw badRequest(`${ten}: ít nhất ${TOI_THIEU} ký tự.`);
  if (s.length > TOI_DA) throw badRequest(`${ten}: tối đa ${TOI_DA} ký tự.`);
  return s;
}

const studentRow = (sid: number) => {
  const s = db().prepare('SELECT id, full_name, student_code, consultant_user_id, branch_id FROM students WHERE id = ?').get(sid) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  return s;
};

const quyenGui = (p: Principal, chieu: ChieuTinhHinh, s: any): void => {
  if (chieu === 'gv_tvv') { requireRecordViolation(p, s.id); return; }
  if (!coTheGhi(p, { consultant_user_id: s.consultant_user_id ?? null, student_id: s.id })) {
    throw forbidden('Chỉ TVV hoặc Head của HV hỏi được tình hình học tập.');
  }
};

/**
 * Việc "Trao đổi với PH · Tình hình học tập" của một câu, cả hai chiều. Người giữ suy khi đọc (TVV của HV; không có → Lead TVV / Head); `nguoi` (GV gửi, GVCN trả lời) theo dõi việc.
 * Nơi gọi chốt Lead + chuông (`chotLeadBaoPh`) và người theo dõi theo vai (`theoDoiVaiBaoPh`) một lượt cho cả lô.
 */
function sinhBaoPhTinhHinh(r: { id: number; student_id: number; cn: number | null }, nguoi: number, homNay: string): number {
  const viec = Number(db().prepare(`INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, trang_thai, tao_luc, tinh_hinh_id) VALUES (NULL, ?, ?, ?, 'mo', ?, ?)`)
    .run(r.student_id, NHAN_VIEC_TINH_HINH, hanBaoPh(homNay, 'tinh_hinh'), nowIso(), r.id).lastInsertRowid);
  chenTheoDoi('bao_ph', viec, [nguoi], 'tay', nguoi, r.cn);   // BAOPH-0 (N72 ⑤): + Head, CX ở `theoDoiVaiBaoPh`
  return viec;
}
/** Câu trả lời bị gỡ hoặc mở lại: việc báo PH chưa ai đụng thì gỡ theo; TVV đã ghi gì (kết quả, chữ, bình luận, tệp), thêm việc con, sửa hạn, giao người khác hay đã khép thì giữ → true. */
const coNguoiGhiViec = (r: { bp_id: number | null }): boolean => !!r.bp_id && (coNguoiGhi(db(), [['viec_bao_ph', r.bp_id]])
  || !!db().prepare(`SELECT 1 FROM viec_bao_ph b WHERE b.id = ? AND (b.han_chon IS NOT NULL OR b.phu_trach_id IS NOT NULL OR EXISTS (SELECT 1 FROM tasks t WHERE t.cha_loai = 'bao_ph' AND t.cha_id = b.id))`).get(r.bp_id));
function goBaoPhTinhHinh(r: { bp_id: number | null }): boolean {
  if (!r.bp_id) return false;
  if (coNguoiGhiViec(r)
    || !db().prepare(`DELETE FROM viec_bao_ph WHERE id = ? AND trang_thai = 'mo' AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l WHERE l.viec_id = viec_bao_ph.id)`).run(r.bp_id).changes) return true;
  donViec('bao_ph', [r.bp_id]);
  return false;
}

/** Gửi (một hoặc nhiều em, ≤ 8, cùng nội dung). `chieu` do web chọn theo vai; máy chủ kiểm quyền từng em. */
export function guiTinhHinh(p: Principal, v: { chieu?: unknown; studentIds?: unknown; noiDung?: unknown }): { ids: number[] } {
  const chieu = String(v.chieu ?? '') as ChieuTinhHinh;
  if (!(CHIEU_TINH_HINH as readonly string[]).includes(chieu)) throw badRequest('Chiều không hợp lệ.');
  const ids = [...new Set((Array.isArray(v.studentIds) ? v.studentIds : [v.studentIds]).map(Number))];
  if (!ids.length || ids.length > LO_EM || ids.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest(`Chọn từ 1 đến ${LO_EM} học viên.`);
  if (chieu === 'tvv_gvcn' && ids.length > 1) throw badRequest('Hỏi tình hình từng HV một.');
  const em = ids.map(studentRow);
  for (const s of em) quyenGui(p, chieu, s);
  const noiDung = kiemChu(v.noiDung, chieu === 'gv_tvv' ? 'Nội dung' : 'Câu hỏi');   // PR-24 (K11-03): quyền trước đầu vào
  const homNay = demoToday();
  const out: number[] = [];
  /* Gửi lại (bấm hai lần / thử lại sau mất mạng): cùng người, cùng em, cùng nội dung trong 2 phút, bản chưa Rút → trả bản đã có, không sinh việc thứ hai.
     Bản đã Rút không tính (F05 audit 13/11): gửi lại sau Rút là ý định mới → bản mới + việc mới; bản rút giữ lịch sử. */
  const tu = new Date(Date.now() - HOAN_TAC_MS).toISOString();
  const daCo = (sid: number) => (db().prepare(
    `SELECT id FROM tinh_hinh_hoc_tap WHERE student_id = ? AND nguoi_gui = ? AND chieu = ? AND noi_dung = ? AND tao_luc >= ? AND trang_thai <> 'rut' ORDER BY id DESC LIMIT 1`,
  ).get(sid, p.userId, chieu, noiDung, tu) as { id: number } | undefined)?.id;
  const emViec: number[] = [];
  const viecMoi: number[] = [];
  tx(() => {
    for (const s of em) {
      const cu = daCo(s.id);
      if (cu) { out.push(cu); continue; }
      if (chieu === 'tvv_gvcn' && db().prepare(`SELECT 1 FROM tinh_hinh_hoc_tap WHERE student_id = ? AND nguoi_gui = ? AND chieu = 'tvv_gvcn' AND trang_thai = 'mo'`).get(s.id, p.userId)) {
        throw conflict('Bạn đang hỏi tình hình HV này — sửa câu đang chờ hoặc Rút.');
      }
      const g = gvcnCuaEm(s.id, homNay);
      const id = Number(db().prepare(
        `INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, han, trang_thai) VALUES (?,?,?,?,?,?,?, 'mo')`,
      ).run(s.id, g.lopId, chieu, noiDung, p.userId, nowIso(), chieu === 'tvv_gvcn' ? hanHoiTinhHinh(homNay) : null).lastInsertRowid);
      out.push(id);
      if (chieu === 'gv_tvv') {
        viecMoi.push(sinhBaoPhTinhHinh({ id, student_id: s.id, cn: g.branchId ?? s.branch_id ?? null }, p.userId, homNay));
        emViec.push(s.id);
      } else {
        const nhan = g.gvcn ? [g.gvcn] : [headCua(g.branchId ?? s.branch_id)].filter((u): u is number => !!u);   // N74: một Head — cùng người giữ việc
        for (const uid of nhan) {
          if (uid === p.userId) continue;
          notify({ nhom: 'viec', userId: uid, kind: 'tinh_hinh', title: `TVV hỏi tình hình học tập · ${s.full_name} · hạn ${ngayNgan(hanHoiTinhHinh(homNay))}`,
            entityType: 'student', entityId: s.id, dedupKey: `tinh-hinh-hoi:${id}`, duong: `/cong-viec?viec=${encodeURIComponent(`yt_hoi_tinh_hinh:${id}`)}`,
            han: hanHoiTinhHinh(homNay) });
        }
      }
      writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.gui', entityType: 'tinh_hinh_hoc_tap', entityId: id,
        entityLabel: `${s.student_code} · ${chieu === 'gv_tvv' ? 'Báo tình hình' : 'Hỏi tình hình'}`, after: { chieu, noiDung } });
    }
    chotLeadBaoPh(viecMoi);   // VAI-0 (N76b) + chuông việc mới (N279 ①): một lượt cho cả lô
    theoDoiVaiBaoPh({ studentIds: emViec });   // rà #2233 P2-3: Head + CX MỘT lượt cho cả lô
  });
  return { ids: out };
}

function load(id: number): any {
  const r = db().prepare(
    `SELECT t.*, s.full_name, s.student_code, s.consultant_user_id, ${CHI_NHANH_EM} AS em_cn, b.id AS bp_id, b.trang_thai AS bp_tt,
            (SELECT COUNT(*) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id) AS bp_so
       FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id LEFT JOIN viec_bao_ph b ON b.tinh_hinh_id = t.id WHERE t.id = ?`,
  ).get(id) as any;
  if (!r) throw notFound('Không tìm thấy tình hình học tập.');
  return r;
}
/** Người gửi hoặc QL / Quản trị trong phạm vi em. */
const laNguoiGuiHoacQl = (p: Principal, r: any) => r.nguoi_gui === p.userId || can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: r.student_id });
/** Đã có kết quả: gv_tvv — TVV đã ghi lần nào; tvv_gvcn — GVCN đã trả lời. */
const coKetQua = (r: any) => (r.chieu === 'gv_tvv' ? (r.bp_so ?? 0) > 0 : r.tra_loi != null);
const trongHoanTac = (luc: string | null) => !!luc && Date.now() - Date.parse(luc) <= HOAN_TAC_MS;

/** N137: người gửi / QL sửa được câu hỏi (= Mô tả của việc) khi còn chờ, chưa có kết quả — GVCN (người trả lời) chỉ đọc. */
export const suaCauHoiDuoc = (p: Principal, r: any) => laNguoiGuiHoacQl(p, r) && r.trang_thai === 'mo' && !coKetQua(r);
/**
 * Sửa nội dung / câu hỏi — người gửi hoặc QL, khi còn chờ và chưa có kết quả. N137: `noiDungCu` (Mô tả ở panel việc) = chữ đang thấy — khác → 409;
 * có thì ghi lịch sử `mo_ta` của việc (Nhật ký panel).
 */
export function suaTinhHinh(p: Principal, id: number, v: { noiDung?: unknown; noiDungCu?: string | null }): { ok: true } {
  const r = load(id);
  if (!laNguoiGuiHoacQl(p, r)) throw forbidden('Chỉ người gửi hoặc Head sửa được.');
  if (r.trang_thai !== 'mo' || coKetQua(r)) throw badRequest('Đã có kết quả — không sửa được.');
  if (v.noiDungCu !== undefined && (v.noiDungCu ?? '') !== (r.noi_dung ?? '')) throw conflict('Câu hỏi vừa được người khác sửa — mở lại việc để xem.');
  const noiDung = kiemChu(v.noiDung, r.chieu === 'gv_tvv' ? 'Nội dung' : 'Câu hỏi');
  if (noiDung === r.noi_dung) return { ok: true };
  tx(() => {
    db().prepare('UPDATE tinh_hinh_hoc_tap SET noi_dung = ?, sua_luc = ? WHERE id = ?').run(noiDung, nowIso(), id);
    if (v.noiDungCu !== undefined) ghiLan('tinh_hinh', id, 'mo_ta', r.noi_dung, noiDung, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.sua', entityType: 'tinh_hinh_hoc_tap', entityId: id, entityLabel: `${r.student_code} · tình hình học tập`,
      before: { noiDung: r.noi_dung }, after: { noiDung } });
  });
  return { ok: true };
}

/**
 * Rút (người gửi hoặc QL) khi chưa có kết quả → `rut`, giữ dòng; việc TVV (gv_tvv) "Đã bỏ" lý do hệ thống. Ngay sau gửi (≤ 2 phút, `hoanTac`) → xoá hẳn,
 * trừ khi đã có người ghi bình luận, tệp… vào việc (Đợt 37a): khi đó Rút, chữ còn nguyên.
 */
export function rutTinhHinh(p: Principal, id: number, o: { hoanTac?: boolean } = {}): { ok: true; xoa: boolean } {
  /* Rà 25/11 (việc 5b): đọc + kiểm "đã có kết quả" TRONG giao dịch (khoá ghi `BEGIN IMMEDIATE`) — TVV / GVCN ghi kết quả xen giữa thì Rút báo lỗi,
     không bỏ việc đã có kết quả. Cùng một câu đọc như trước (0 câu thêm). */
  return tx(() => {
    const r = load(id);
    if (!laNguoiGuiHoacQl(p, r)) throw forbidden('Chỉ người gửi hoặc Head rút được.');
    if (r.trang_thai !== 'mo' || coKetQua(r)) throw badRequest('Đã có kết quả — không rút được.');
    const xoa = !!o.hoanTac && r.nguoi_gui === p.userId && trongHoanTac(r.tao_luc) && !r.bp_so
      && !coNguoiGhi(db(), [['tinh_hinh_hoc_tap', id], ...(r.bp_id ? [['viec_bao_ph', r.bp_id] as const] : [])]);
    if (xoa) {
      if (r.bp_id && db().prepare('DELETE FROM viec_bao_ph WHERE id = ? AND NOT EXISTS (SELECT 1 FROM viec_bao_ph_lan l WHERE l.viec_id = viec_bao_ph.id)').run(r.bp_id).changes) donViec('bao_ph', [r.bp_id]);   // GV-1: id dùng lại
      db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`tinh-hinh-hoi:${id}`);
      db().prepare('DELETE FROM tinh_hinh_hoc_tap WHERE id = ?').run(id);
      donViec('tinh_hinh', [id]);
    } else {
      db().prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'rut', rut_boi = ?, rut_luc = ? WHERE id = ? AND trang_thai = 'mo'`).run(p.userId, nowIso(), id);
      if (r.chieu === 'tvv_gvcn') baoTheoDoi('tinh_hinh', id, p.userId, { suKien: 'bo', tieuDe: `Tình hình học tập · ${r.full_name}`, chiTiet: 'TVV đã rút câu hỏi', khoa: nowIso(), studentId: r.student_id });   // GV-1
      if (r.bp_id) {
        db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_rut_tinh_hinh', bo_boi = ?, bo_luc = ? WHERE id = ? AND trang_thai = 'mo'`)
          .run(p.userId, nowIso(), r.bp_id);
      }
    }
    writeAudit({ actorUserId: p.userId, action: xoa ? 'tinh_hinh.hoan_tac' : 'tinh_hinh.rut', entityType: 'tinh_hinh_hoc_tap', entityId: id,
      entityLabel: `${r.student_code} · tình hình học tập`, before: { noiDung: r.noi_dung, trangThai: r.trang_thai } });
  return { ok: true as const, xoa };
  });
}

/**
 * Đề xuất 10 (S4-LUAT, chủ SP 20/11): Rút không hỏi — toast "Hoàn tác" gọi đây. Cùng người rút, trong 2 phút, còn đang `rut` → về chờ như trước;
 * việc TVV do chính lần rút bỏ (`system_rut_tinh_hinh`, còn `bo`) mở lại. Nhật ký `tinh_hinh.bo_rut`.
 */
export function boRutTinhHinh(p: Principal, id: number): { ok: true } {
  const r = load(id);
  if (r.trang_thai !== 'rut' || r.rut_boi !== p.userId || !trongHoanTac(r.rut_luc)) throw badRequest('Không hoàn tác được nữa — gửi lại tình hình nếu cần.');
  tx(() => {
    db().prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo', rut_boi = NULL, rut_luc = NULL WHERE id = ? AND trang_thai = 'rut'`).run(id);
    if (r.bp_id) {
      db().prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL WHERE id = ? AND trang_thai = 'bo' AND bo_ly_do = 'system_rut_tinh_hinh'`)
        .run(r.bp_id);
    }
    writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.bo_rut', entityType: 'tinh_hinh_hoc_tap', entityId: id, entityLabel: `${r.student_code} · tình hình học tập`,
      before: { trangThai: 'rut' }, after: { trangThai: 'mo' } });
  });
  return { ok: true };
}

/** GVCN lớp em đang học (QL làm thẳng — `discipline.manage`) trả lời câu TVV hỏi; trả lời lại = sửa (nhật ký giữ bản cũ). */
/** N83 (PTA 01/12): câu quá hạn còn mở — GVCN lớp em học LÚC HẠN (người giữ việc ở Công việc) ghi được kết quả. */
/* N219 A3: + em rời lớp lúc hỏi trước hạn → GVCN lớp đó (ngày trước khi rời) giữ; không ai → Head chi nhánh lớp đó làm thay — cùng luật danh sách (`nguoiGiuTinhHinh`). */
const giuLucHan = (p: Principal, r: { id: number; student_id: number; class_id: number | null; han: string; trang_thai: string }) => {
  if (r.trang_thai !== 'mo') return false;
  const g = r.class_id ? db().prepare(`SELECT ${ROI_LOP_SQL('?1', '?2')} AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = ?2) AS cn_goc`).get(r.student_id, r.class_id) as any : null;
  /* rà A3 (2): người giữ vẫn đòi vai thật phủ chi nhánh em — CÙNG `giuQuanYThuc` với `coTheTraLoi` (danh sách). */
  return giuQuanYThuc(p, r.student_id, nguoiGiuTinhHinh([{ id: r.id, student_id: r.student_id, han: r.han, roi: g?.roi ?? null, cn_goc: g?.cn_goc ?? null }], demoToday()).get(r.id));
};
/** Người giữ câu hỏi đã quá hạn / em đã rời lớp lúc hỏi (khoá = id câu); không có khoá = GVCN lớp em đang học (như cũ). Một câu cho cả lô. */
function nguoiGiuTinhHinh(rows: readonly { id: number; student_id: number; han: string; roi: string | null; cn_goc: number | null }[], homNay: string): Map<number, number> {
  return nguoiGiuGoc(rows.map((r) => ({ k: r.id, sid: r.student_id, han: r.han, roi: r.roi, cnGoc: r.cn_goc })), homNay);
}
/** N494 mục 6 ⑩: câu vừa được trả lời (lần đầu, hoặc sau Mở lại / Hoàn tác) mà chưa có việc báo PH thì sinh việc (`sinh`); sửa câu đã trả lời thì không. */
export function traLoiTinhHinh(p: Principal, id: number, v: { traLoi?: unknown }): { ok: true; sinh: boolean } {
  const r = load(id);
  if (r.chieu !== 'tvv_gvcn') throw badRequest('Chỉ trả lời câu TVV hỏi.');
  /* GV-1 (N58): người được giao trả lời được đúng câu này. */
  if (!(r.phu_trach_id === p.userId && conLam(p.userId)) && !canManageDiscipline(p, r.student_id) && !giuLucHan(p, r)) throw forbidden('Chỉ GVCN lớp HV đang học, người được giao hoặc Head ghi được kết quả.');
  if (r.trang_thai === 'rut') throw badRequest('TVV đã rút câu hỏi.');
  const traLoi = kiemChu(v.traLoi, 'Kết quả'), homNay = demoToday();
  const coViec = () => !!db().prepare('SELECT 1 FROM viec_bao_ph WHERE tinh_hinh_id = ?').get(id);   // đọc lại khi đã giữ khoá ghi: bấm lưu hai lần cùng lúc
  docKhiMo([coViec]);
  return tx(() => {
    /* Máy tự chốt (`tra_loi_boi` trống) = chưa ai trả lời. Câu trả lời trước ngày lên bản không có việc: sửa lại cũng không sinh (N325). */
    const sinh = (r.trang_thai === 'mo' || r.tra_loi_boi == null) && !coViec();
    db().prepare(`UPDATE tinh_hinh_hoc_tap SET tra_loi = ?, tra_loi_boi = ?, tra_loi_luc = ?, trang_thai = 'xong' WHERE id = ?`).run(traLoi, p.userId, nowIso(), id);
    let viec: number | null = r.bp_tt === 'mo' ? r.bp_id : null;
    if (sinh) {
      viec = sinhBaoPhTinhHinh({ id, student_id: r.student_id, cn: r.em_cn ?? null }, p.userId, homNay);
      chotLeadBaoPh([viec]);
      theoDoiVaiBaoPh({ studentIds: [r.student_id] });
    }
    const nguoiGiu = () => (viec ? docViec('bao_ph', viec).phuTrach : []);
    docTruocGhi([nguoiGiu, () => macDinhNhanTin(docViec('tinh_hinh', id)), ...docTheoDoiLo('tinh_hinh', [id])]);
    const giu = nguoiGiu();
    baoTheoDoi('tinh_hinh', id, p.userId, { suKien: 'ket_qua', tieuDe: `Tình hình học tập · ${r.full_name}`, chiTiet: traLoi, khoa: nowIso(), studentId: r.student_id, them: macDinhNhanTin(docViec('tinh_hinh', id)), boQua: [r.nguoi_gui, ...giu] });   // người hỏi nhận tin riêng dưới, người giữ việc báo PH nhận tin việc mới
    if (r.nguoi_gui !== p.userId && !giu.includes(r.nguoi_gui)) {
      notify({ nhom: 'biet', userId: r.nguoi_gui, kind: 'tinh_hinh', title: `GVCN đã trả lời tình hình học tập · ${r.full_name}`, body: traLoi.slice(0, 120),
        entityType: 'student', entityId: r.student_id, dedupKey: `tinh-hinh-tra-loi:${id}`, duong: duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }) });
    }
    writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.tra_loi', entityType: 'tinh_hinh_hoc_tap', entityId: id, entityLabel: `${r.student_code} · tình hình học tập`,
      before: r.tra_loi ? { traLoi: r.tra_loi } : null, after: { traLoi } });
    return { ok: true as const, sinh };
  });
}

/**
 * CV-M2 (N100): nút trạng thái bấm lại "Hoàn thành" → "Đang làm" — câu hỏi mở lại, KẾT QUẢ GIỮ (đọc ở khối Kết quả, sửa rồi Hoàn thành lại). Quyền như trả lời;
 * lịch sử `mo_lai`. Khác Hoàn tác ≤ 2 phút (xoá trả lời) bên dưới.
 */
export function moLaiTinhHinh(p: Principal, id: number): { ok: true; giuViec: boolean } {
  const r = load(id);
  if (r.chieu !== 'tvv_gvcn') throw badRequest('Chỉ câu TVV hỏi mới mở lại được.');
  if (!(r.phu_trach_id === p.userId && conLam(p.userId)) && !canManageDiscipline(p, r.student_id) && !giuLucHan(p, r)
    && !(r.trang_thai === 'xong' && laNguoiLucXong(p.userId, `yt_hoi_tinh_hinh:${id}`, 'tinh_hinh'))) throw forbidden('Chỉ GVCN lớp HV đang học, người được giao hoặc Head mở lại được.');
  if (r.trang_thai !== 'xong') return { ok: true, giuViec: !!r.bp_id };
  docKhiMo([() => coNguoiGhiViec(r)]);
  return tx(() => {
    db().prepare(`UPDATE tinh_hinh_hoc_tap SET trang_thai = 'mo' WHERE id = ? AND trang_thai = 'xong'`).run(id);
    ghiLan('tinh_hinh', id, 'mo_lai', null, null, p.userId);
    boNguoiLucXong(`yt_hoi_tinh_hinh:${id}`);   // XM-2
    goTinRutLai(`gv:tinh_hinh:${id}:ket_qua`);
    db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key = ?').run(`tinh-hinh-tra-loi:${id}`);
    writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.mo_lai', entityType: 'tinh_hinh_hoc_tap', entityId: id, entityLabel: `${r.student_code} · tình hình học tập` });
    return { ok: true as const, giuViec: goBaoPhTinhHinh(r) };
  });
}

/** Hoàn tác trả lời ngay sau Lưu (≤ 2 phút, cùng người) → câu hỏi về chờ. */
export function hoanTacTraLoi(p: Principal, id: number): { ok: true; giuViec: boolean } {
  const r = load(id);
  if (r.chieu !== 'tvv_gvcn' || r.trang_thai !== 'xong' || r.tra_loi_boi !== p.userId || !trongHoanTac(r.tra_loi_luc)) throw badRequest('Không hoàn tác được nữa — sửa kết quả.');
  docKhiMo([() => coNguoiGhiViec(r)]);
  return tx(() => {
    db().prepare(`UPDATE tinh_hinh_hoc_tap SET tra_loi = NULL, tra_loi_boi = NULL, tra_loi_luc = NULL, trang_thai = 'mo' WHERE id = ?`).run(id);
    db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`tinh-hinh-tra-loi:${id}`);
    writeAudit({ actorUserId: p.userId, action: 'tinh_hinh.hoan_tac_tra_loi', entityType: 'tinh_hinh_hoc_tap', entityId: id, entityLabel: `${r.student_code} · tình hình học tập`,
      before: { traLoi: r.tra_loi } });
    return { ok: true as const, giuViec: goBaoPhTinhHinh(r) };
  });
}

/** Dòng Tình hình của các em (câu đọc của `tinhHinhCuaEm`). */
export const dongTinhHinh = (ids: readonly number[]): any[] => (ids.length ? db().prepare(
    `SELECT t.*, s.consultant_user_id, gu.full_name AS nguoi_gui_ten, tu.full_name AS tra_loi_ten, tv.full_name AS tvv_ten,
            CASE WHEN t.trang_thai = 'mo' AND t.chieu = 'tvv_gvcn' THEN ${ROI_LOP_SQL('t.student_id', 't.class_id')} END AS roi,
            (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = t.class_id) AS cn_goc,
            b.id AS bp_id, b.trang_thai AS bp_tt, b.han AS bp_han, b.han_chon AS bp_han_chon, b.tao_luc AS bp_tao, b.phu_trach_id AS bp_pt,
            (SELECT json_object('k', l.ket_qua, 'n', l.ngay, 'g', l.ghi_chu) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id ORDER BY l.id DESC LIMIT 1) AS bp_lan
       FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id LEFT JOIN users gu ON gu.id = t.nguoi_gui LEFT JOIN users tu ON tu.id = t.tra_loi_boi
       LEFT JOIN users tv ON tv.id = s.consultant_user_id LEFT JOIN viec_bao_ph b ON b.tinh_hinh_id = t.id
      WHERE t.student_id IN (${DS_JSON}) ORDER BY t.tao_luc DESC, t.id DESC`,
  ).all(JSON.stringify(ids)) as any[] : []);
/** Em mà `tinhHinhCuaEm` hỏi quyền (dòng đã rút chỉ hỏi khi còn việc Trao đổi với PH mở). */
export const emHoiQuyen = (rows: readonly any[]): number[] => rows.filter((r) => r.trang_thai !== 'rut' || r.bp_tt === 'mo').map((r) => r.student_id);
/**
 * Tình hình của các em (mới nhất trước) — tab Ý thức & Phối hợp lớp / HV. MỘT câu mỗi lô (chỉ mục `idx_tinh_hinh_hv`), thêm một câu Tạm dừng chỉ khi có việc TVV mở.
 */
export function tinhHinhCuaEm(p: Principal, ids: readonly number[], homNay = demoToday(), rows = dongTinhHinh(ids)): TinhHinhView[] {
  if (!ids.length) return [];
  napTruocPhamVi(emHoiQuyen(rows));   // quyền hỏi phạm vi từng em
  const mo = rows.filter((r) => r.bp_tt === 'mo');
  const khoang = mo.length ? khoangTamDung(mo.map((r) => r.student_id)) : {};
  const ql = (sid: number) => can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: sid });
  /* N219 A3: người giữ câu chờ trả lời (quá hạn / em rời lớp lúc hỏi) — một lần cho cả lô (không câu mỗi dòng). */
  const giu = nguoiGiuTinhHinh(rows.filter((r) => r.trang_thai === 'mo' && r.chieu === 'tvv_gvcn'), homNay);
  const luc = gioNay(), gioHan = gioHanLo();
  return rows.map((r) => {
    const lan = r.bp_lan ? JSON.parse(r.bp_lan) : null;
    const baoPh = r.chieu === 'gv_tvv' || (r.trang_thai === 'xong' && !!r.bp_id);   // câu GVCN đang mở lại: vẫn ở bước trả lời dù việc TVV còn giữ
    const han = !baoPh ? r.han : r.bp_id ? (r.bp_tt === 'mo' ? hanBaoPhHieuLuc(r.bp_han, 'tinh_hinh', khoang[r.student_id], r.bp_han_chon, r.bp_tao) : (r.bp_han_chon ?? r.bp_han)) : null;
    const gio = !baoPh ? gioHan('tinh_hinh', r.id, han) : gioHan('bao_ph', r.bp_id, han);
    const choKq = r.chieu === 'gv_tvv' ? !lan : r.tra_loi == null;
    /* Rà 25/11 PR 2: TVV "Bỏ việc" (`bo`) = khép như Công việc (chỉ `mo` là việc), trạng thái riêng — trước vẫn mở + quá hạn ở tab Ý thức. */
    const trangThai: TinhHinhView['trangThai'] = r.trang_thai === 'rut' ? 'rut' : baoPh ? (r.bp_tt === 'xong' ? 'xong' : r.bp_tt === 'bo' ? 'bo' : 'mo') : r.trang_thai;
    return {
      id: r.id, studentId: r.student_id, chieu: r.chieu, buoc: baoPh ? 'bao_ph' : 'tra_loi', noiDung: r.noi_dung, nguoiGuiId: r.nguoi_gui, nguoiGui: r.nguoi_gui_ten ?? null,
      taoLuc: r.tao_luc, suaLuc: r.sua_luc ?? null, han, gio, quaHan: trangThai === 'mo' && daQuaHan(han, gio, homNay, luc), trangThai,
      traLoi: r.tra_loi ?? null, traLoiBoi: r.tra_loi_ten ?? null, traLoiLuc: r.tra_loi_luc ?? null,
      baoPh: r.bp_id ? { id: r.bp_id, trangThai: r.bp_tt, tvv: r.tvv_ten ?? null, lan: lan ? { ketQua: lan.k, ngay: lan.n, noiDung: lan.g ?? null } : null,
        coTheGhi: r.bp_tt === 'mo' && coTheGhi(p, { consultant_user_id: r.consultant_user_id ?? null, student_id: r.student_id, phu_trach_id: r.bp_pt }) } : null,
      coTheSua: r.trang_thai === 'mo' && choKq && (r.nguoi_gui === p.userId || ql(r.student_id)),
      coTheTraLoi: r.chieu === 'tvv_gvcn' && r.trang_thai !== 'rut' && ((r.phu_trach_id === p.userId && conLam(p.userId)) || canManageDiscipline(p, r.student_id) || giuQuanYThuc(p, r.student_id, giu.get(r.id))),
      hoanTacDuoc: r.chieu === 'tvv_gvcn' && r.trang_thai === 'xong' && r.tra_loi_boi === p.userId && trongHoanTac(r.tra_loi_luc),
    };
  });
}

/**
 * Công việc GVCN: câu TVV hỏi còn chờ ở lớp mình chủ nhiệm (một câu, chỉ mục `idx_tinh_hinh_cho`). Em không có GVCN → MỘT Head (`headCua`, N74).
 * `tatCa` (QL "Của GV"): thêm câu của GVCN trong phạm vi.
 */
export function viecHoiTinhHinhCuaToi(p: Principal, o: { today: string; tatCa: boolean; branchId: number | null; studentId?: number }): WorkItem[] {
  const lopCn = [...new Set(p.assignments.filter((a) => a.isCore && a.effectiveFrom <= o.today && (!a.effectiveTo || a.effectiveTo >= o.today)).map((a) => a.classId))];
  const ql = p.roleKeys.some((k) => k === 'manager' || k === 'system_admin');
  /* N83 (PTA 01/12): + lớp đã thôi phân công — câu quá hạn lúc người xem còn là GVCN lớp em học vẫn của họ (`nguoiLucHan`). */
  const lopXet = [...new Set([...lopCn, ...lopCnHet30(p, o.today)])];
  if (!lopXet.length && !ql) return [];
  /* Lớp hiển thị = lớp em ĐANG học. N219 A3 (chủ SP 13/12): em rời lớp lúc hỏi trước hạn → GVCN lớp lúc hỏi giữ tới khi xong (`nguoiGiuTinhHinh`), không về GVCN mới.
     GVCN không phải QL: chỉ đọc câu của lớp mình chủ nhiệm (đọc đúng phạm vi). */
  const LOP = `COALESCE((SELECT e.class_id FROM enrollments e WHERE e.student_id = t.student_id AND e.status IN ('active', 'paused') ORDER BY e.id DESC LIMIT 1), t.class_id)`;
  const rows = docNho(   // TOC-DO-2511: nhớ trong request (Tổng quan kèm hai lượt Công việc)
    `SELECT x.*, c.code AS class_code, c.branch_id,
            (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = x.lop AND ta.is_core = 1 AND ta.status = 'active'
                AND ta.effective_from <= ?1 AND (ta.effective_to IS NULL OR ta.effective_to >= ?1) ORDER BY ta.id LIMIT 1) AS gvcn
       FROM (SELECT t.id, t.student_id, ${LOP} AS lop, ${ROI_LOP_SQL('t.student_id', 't.class_id')} AS roi, (SELECT c_g.branch_id FROM classes c_g WHERE c_g.id = t.class_id) AS cn_goc, t.noi_dung, t.han, t.phu_trach_id, s.full_name, s.branch_id AS em_branch, gu.full_name AS nguoi_gui_ten
               FROM tinh_hinh_hoc_tap t JOIN students s ON s.id = t.student_id LEFT JOIN users gu ON gu.id = t.nguoi_gui
              WHERE t.chieu = 'tvv_gvcn' AND t.trang_thai = 'mo'${o.studentId ? ' AND t.student_id = ?' : ''}) x LEFT JOIN classes c ON c.id = x.lop
      ${ql ? '' : `WHERE x.lop IN (${DS_JSON}) OR x.student_id IN (SELECT e.student_id FROM enrollments e WHERE e.class_id IN (${DS_JSON})
                                                   AND e.status IN ('transferred', 'completed') AND substr(e.ended_at, 1, 10) >= ?)`} ORDER BY x.han, x.id`,
  o.today, ...(o.studentId ? [o.studentId] : []), ...(ql ? [] : [JSON.stringify(lopXet), JSON.stringify(lopXet), addDaysIso(o.today, -30)]));   // N81: rời > 30 ngày → việc đã rời Công việc
  const luc = nguoiGiuTinhHinh(rows, o.today);
  const items: WorkItem[] = [];
  for (const r0 of rows) {
    const r = { ...r0, gvcn: luc.get(r0.id) ?? r0.gvcn };   // N83: quá hạn → GVCN lúc hạn · N219 A3: em rời lớp lúc hỏi → GVCN lớp đó / Head làm thay
    if (o.branchId && r.branch_id !== o.branchId) continue;
    let ownerId: number;
    /* GV-1 (N58): câu đã giao rời danh sách GVCN — người được giao thấy qua `viecGiaoChoToi`; "Tất cả" của QL thấy tên người được giao. */
    if (r.phu_trach_id != null) { if (!o.tatCa || r.phu_trach_id === p.userId || !ql) continue; ownerId = r.phu_trach_id; }
    else if (r.gvcn === p.userId) ownerId = p.userId;
    else if (ql && can(p, PERMISSIONS.REQUEST_APPROVE, { studentId: r.student_id })) {
      /* PTA 30/11 (N74): em không GVCN → MỘT Head (`headCua` chi nhánh lớp em, không lớp → chi nhánh hồ sơ) — trước: mọi Head / Quản trị trong phạm vi. */
      const chu = r.gvcn ?? headCua(r.branch_id ?? r.em_branch ?? null);
      if (chu === p.userId) ownerId = p.userId;
      else if (o.tatCa && chu) ownerId = chu;
      else continue;
    } else continue;
    const urgency = r.han < o.today ? 'overdue' : r.han === o.today ? 'today' : 'normal';
    items.push({
      key: `yt_hoi_tinh_hinh:${r.id}`, group: 'yt_hoi_tinh_hinh', urgency,
      studentId: r.student_id, studentName: r.full_name, classId: r.lop ?? null, classCode: r.class_code ?? null,
      attemptId: null, attemptNo: null, caseId: null, level: null, contextLabel: NHAN_VIEC_TINH_HINH, count: null,
      reason: r.noi_dung, tieuDe: `Tình hình học tập · ${r.full_name}`, phu: NHAN_VIEC_TINH_HINH, actionLabel: 'Ghi kết quả',
      href: r.lop ? `/hoc-vien/lop/${r.lop}?tab=tinh-hinh&hv=${r.student_id}` : duongHoSoHocVien(r.student_id, { tab: 'y-thuc' }),
      ownerId, owner: null, mine: ownerId === p.userId, due: r.han, statusLabel: 'Chờ trả lời', viecId: r.id, ...(r.nguoi_gui_ten ? { nguoiHoi: r.nguoi_gui_ten } : {}),
    } as WorkItem);
  }
  return items;
}

