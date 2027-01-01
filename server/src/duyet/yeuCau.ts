/**
 * LÕI HỘP CHỜ DUYỆT (PR-DUYET, T41, §5.5, Q-D) — tạo · chốt · danh sách · duyệt / từ chối / trả lời · quét.
 *
 * Bảng `yeu_cau_duyet` là HỘP THƯ (Q1): bảng nguồn của từng luồng vẫn là sự thật; thẻ chốt cùng giao dịch với nguồn qua
 * `chotYeuCau` (idempotent — `WHERE trang_thai = 'cho'`, lần hai trả 0, không ném, không báo lần hai). Luật riêng của từng loại
 * nằm ở `loaiYeuCau.ts` (giao kèo). Thẻ "chết" đóng bằng QUÉT KHI ĐỌC (Q2), không có tiến trình nền.
 */
import { DS_JSON, chayHenNgay, db, ghiGop, theoLo, tx } from '../db.ts';
import { kem, t, type Khoa } from '../../../shared/i18n/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, conflict, forbidden, loi, loi as loiHttp, notFound, nowIso, addDays, todayInBusinessTz, canXacNhan } from '../util.ts';
import { fmtDateGioVn, shortDate } from '../../../shared/domain/display.ts';
import { chuHeThong } from '../../../shared/domain/chuHeThong.ts';
import { branchesOfStudent, can, duyetYThuc, loadPrincipal, napTruocPhamVi, require_, type Principal } from '../permissions.ts';
import { navOf } from '../platform/nav.ts';
import { baoHeadDuyet, notify, notifyLo, writeAudit } from '../platform/audit.ts';
import { DA_GUI_LAI } from '../platform/thongBao.ts';
import { xoaNho } from '../platform/nguCanhRequest.ts';
import { quetGop, type ViecQuet } from '../platform/mocHeThong.ts';
import { GhiDao, HOAN_TAC_PHUT, chupKhac, daoDuoc, daoLai, luuGhiDao, timGhiDao, type BanGhiDao } from '../platform/ghiDao.ts';
import { ngayNgan, tenLanXuLy,
  PERMISSIONS, HEAD_DA_HUY, LOAI_NGUOI_XIN_SUA, LOAI_YC_META, LY_DO_RUT, LY_DO_HET_HAN_BO, LY_DO_TU_CHOT_Y_THUC, LY_DO_TU_DUYET, PHAN_LOAI_LABEL, TRAN_HANG_LOAT, demHop, duongHoSoHocVien, hanDuyetChuyenLop, hanDuyetMacDinh, laPhanLoai, laTuDuyet, duongThe,
  nhanHanhDongNhatKy, nhanLoaiXuLy, nhomCuaLoai, sapThe, cnLamHead, CHU_TOI_THIEU,
  type DemYeuCau, type LoaiYcMeta, type LoaiYeuCau, type PhanLoai, type TheYeuCauDto, type TruongYeuCau, type VaiNguoiXin,
  tuChoiChungDuoc,
} from '../../../shared/domain/index.ts';
import { dongHuy } from './hoanTacHuy.ts';
import { BANG_CASE_CHUP } from '../cases/chonKyNang.ts';
import { BANG_XOA_KHI_CHUYEN } from '../classes/hoanTacChuyenNgay.ts';
import { DINH_NGHIA_LOAI, dinhNghiaCua, type DinhNghiaLoai, type DongDao, type NguCanhThe, type YeuCauRow } from './loaiYeuCau.ts';
import { chotPhan, chuyenPhan, daQuyetCua, phanCho } from './phanThe.ts';
import { xoaTepSauGiaoDich } from '../platform/attachments.ts';
import { laHieuLuc } from '../worklist/mgmttasks.ts';
import { duongTinViec, type LoaiTheoDoi } from '../worklist/giaoViec.ts';
import { latestAttempts } from '../worklist/danhGia.ts';
import { diemTuEval } from '../worklist/diemDong.ts';
import { diemHvKhiKiem } from '../worklist/metrics.ts';
import { headCua as headNhan, nguoiO } from '../worklist/nguoiNhan.ts';
import { CHUA_KIP_CHUYEN, huyLenh } from '../classes/lenhChuyen.ts';
import { giuLanDaBao } from '../classes/lienPhongBan.ts';
import { KHOA_TU_DUYET } from '../migrate/prDot10Han.ts';

const P_DUYET = PERMISSIONS.REQUEST_APPROVE;
/** "Đã xử lý" trong hộp và "bị từ chối" ở Tổng quan GV nhìn lại 30 ngày; "Yêu cầu của tôi" 60 ngày. */
const NGAY_DA_XU_LY = 30;
const NGAY_CUA_TOI = 60;

/**
 * MỐC GỬI / MỐC XỬ LÝ của thẻ theo NGÀY NGHIỆP VỤ. Bản chính (ngày nghiệp vụ = hôm nay) → giờ thật. Bản demo (ngày demo cố định,
 * khác đồng hồ) → ngày demo + GIỜ THẬT theo giờ Việt Nam: thẻ không ghi "đề xuất 29/09" giữa ngày demo 14/09, lọc 30/60 ngày tính
 * đúng, và các thẻ vẫn có thứ tự thật trong ngày (Đã xử lý mới trước).
 */
export function mocNghiepVu(): string {
  const ngay = demoToday();
  if (ngay === todayInBusinessTz()) return nowIso();
  const gioVN = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(11, 23);
  return new Date(`${ngay}T${gioVN}+07:00`).toISOString();
}

function metaCua(loai: string): LoaiYcMeta {
  const m = (LOAI_YC_META as Record<string, LoaiYcMeta>)[loai];
  if (!m) throw new Error(`Loại yêu cầu chưa khai báo: ${loai}`);
  return m;
}
/*
 * Rà 25/11 (5d) + PTA rà #2190: thẻ của MỘT em theo chi nhánh HIỆN TẠI của em (`branchesOfStudent` — lớp đang học + hồ sơ; CÙNG hàm `grantCovers` dùng cho
 * ngữ cảnh em). Trước: lớp + chi nhánh LÚC TẠO + chi nhánh em, `grantCovers` đòi đủ cả → em đổi chi nhánh thì QL cả hai bên 403 (không luật `chet` nào
 * đóng thẻ khi đổi chi nhánh). Thẻ là việc của lớp lúc tạo (`theoLopTao`: Mini Test, Final dời, Kế hoạch bổ trợ) và thẻ không gắn em giữ lớp + chi nhánh
 * lúc tạo — QL chi nhánh nguồn duyệt. MỘT hàm cho quyền, hộp / dải đếm, người nhận tin.
 */
type DongThe = { loai: string; lop_id: number | null; hoc_vien_id: number | null; chi_nhanh_id: number | null };
const theoEm = (y: DongThe) => y.hoc_vien_id != null && !dinhNghiaCua(y.loai)?.theoLopTao;
const ctxThe = (y: DongThe) => (theoEm(y) ? { studentId: y.hoc_vien_id } : { classId: y.lop_id, branchId: y.chi_nhanh_id });
/** Chi nhánh của thẻ (lọc hộp, dải đếm) — cùng luật `ctxThe`. Chi nhánh em nhớ theo request. */
const cnCuaThe = (y: DongThe): (number | null)[] => (theoEm(y) ? branchesOfStudent(y.hoc_vien_id!) : [y.chi_nhanh_id]);
const theOChiNhanh = (y: DongThe, cn: number) => cnCuaThe(y).includes(cn);
const tenHocVien = (conn: any, id: number | null) =>
  id == null ? null : ((conn.prepare('SELECT full_name FROM students WHERE id = ?').get(id) as any)?.full_name ?? null) as string | null;


// ------------------------------------------------------------------------------------------------ tạo, chốt

export type TaoYeuCauVao = {
  loai: LoaiYeuCau; doiTuongLoai: string; doiTuongId: number; hocVienId?: number | null;
  lopId?: number | null; chiNhanhId?: number | null; nguoiXin: number | null; lyDo?: string | null; bangChung?: unknown; duLieu?: unknown;
  /** Không truyền = hạn mặc định của loại; `null` = không hạn. */
  hanDuyet?: string | null;
};

/**
 * Tạo MỘT thẻ đang chờ. Đã có thẻ chờ cho (loại, đối tượng) → `null`, không tạo, không báo lại (`ux_ycd_dang_cho` + ON CONFLICT —
 * không SELECT rồi INSERT: hai request cùng lúc sẽ tạo đôi). Mỗi thẻ mới một tin cho người trả lời được (N508, thay N206 Q5).
 */
export function taoYeuCau(conn: any, v: TaoYeuCauVao): number | null {
  const meta = metaCua(v.loai);
  let hocVienId = v.hocVienId ?? null;
  let lopId = v.lopId ?? null;
  let chiNhanhId = v.chiNhanhId ?? null;
  if (hocVienId != null && (lopId == null || chiNhanhId == null)) {
    const r = conn.prepare(
      `SELECT e.class_id, c.branch_id, s.branch_id AS sb FROM students s
         LEFT JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' LEFT JOIN classes c ON c.id = e.class_id
        WHERE s.id = ? ORDER BY e.id DESC LIMIT 1`).get(hocVienId) as any;
    lopId ??= r?.class_id ?? null;
    chiNhanhId ??= r?.branch_id ?? r?.sb ?? null;
  }
  if (lopId != null && chiNhanhId == null) {
    chiNhanhId = (conn.prepare('SELECT branch_id FROM classes WHERE id = ?').get(lopId) as any)?.branch_id ?? null;
  }
  const han = v.hanDuyet !== undefined ? v.hanDuyet : hanDuyetMacDinh(v.loai, demoToday());
  const json = (x: unknown) => (x === undefined || x === null ? null : JSON.stringify(x));
  const info = conn.prepare(
    `INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, chi_nhanh_id, nguoi_xin,
                                ly_do, bang_chung, du_lieu, han_duyet, trang_thai, tao_luc)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'cho', ?) ON CONFLICT DO NOTHING`,
  ).run(v.loai, meta.phanLoai, v.doiTuongLoai, v.doiTuongId, hocVienId, lopId, chiNhanhId, v.nguoiXin,
    v.lyDo?.trim() || null, json(v.bangChung), json(v.duLieu), han, mocNghiepVu());
  if (!info.changes) return null;
  const id = Number(info.lastInsertRowid);
  baoYeuCauMoi(conn, id, { loai: v.loai, nguoi_xin: v.nguoiXin, hoc_vien_id: hocVienId, lop_id: lopId, chi_nhanh_id: chiNhanhId, doi_tuong_loai: v.doiTuongLoai, trang_thai: 'cho', du_lieu: json(v.duLieu) });
  return id;
}

/** N508: tin "Việc mới · Duyệt …"; Xin ý kiến chỉ cần trả lời nên không có chữ Duyệt (N560 ⑦). Không gửi: thẻ chỉ nhắc · loại áp ngay, thẻ chỉ là lịch sử (`huyThanhDong`) · hạn việc tay (người giao đã có tin "Đề nghị hạn mới", `deNghiHan`). */
function baoYeuCauMoi(conn: any, id: number, r: DongThe & { nguoi_xin: number | null; doi_tuong_loai: string; trang_thai: string; du_lieu: string | null }): void {
  const meta = metaCua(r.loai);
  if (meta.kieuNut === 'nhac' || dinhNghiaCua(r.loai)?.huyThanhDong || choNguoiGiao(r)) return;
  const den = nguoiTraLoi(r).den.filter((u) => u !== r.nguoi_xin);
  if (!den.length) return;
  const ten = /^\p{Lu}\p{Ll}/u.test(meta.nhan) ? meta.nhan[0].toLowerCase() + meta.nhan.slice(1) : meta.nhan;   // "PA khác quy chế" giữ hoa
  const d = r.loai === 'y_thuc' ? JSON.parse(r.du_lieu ?? '{}') : null;
  baoHeadDuyet(id, den, [meta.kieuNut === 'tra-loi' ? meta.nhan : `Duyệt ${ten}`, d && tenLanXuLy(d.kind, d.customName, d.cach === 'khong_nang' && !d.nhanCu) /* đổi bậc (`nhanCu`): như tiêu đề thẻ */, tenVe(r, tenHocVien(conn, r.hoc_vien_id))].filter(Boolean).join(' · '));
}

/**
 * BỔ SUNG vào thẻ ĐANG CHỜ của (loại, đối tượng) — khi luồng nguồn gửi lại lúc thẻ cũ chưa được quyết (ví dụ GV bấm "Xin hỗ trợ QL"
 * lần 2 trên cùng PA). Nối lý do mới vào thẻ (giữ câu cũ), trộn `duLieu` (không tin mới — N508). Không có thẻ
 * chờ → `null` (nơi gọi dùng `taoYeuCau`). `nguoi`: phần nối không kèm lần ghi kết quả (nút Kết thúc sớm…) thì nhớ ai nối (`noiBoi`), để lần ghi của
 * người khác hoàn tác không kéo phần này theo (Đợt 53c).
 */
export function boSungYeuCau(conn: any, doiTuong: { loai: LoaiYeuCau; doiTuongLoai: string; doiTuongId: number },
  v: { lyDo: string | null; duLieu?: Record<string, unknown>; ngay: string; nguoi?: number }): number | null {
  const r = conn.prepare(
    `SELECT y.id, y.ly_do, y.du_lieu FROM yeu_cau_duyet y
      WHERE y.trang_thai = 'cho' AND y.loai = ? AND y.doi_tuong_loai = ? AND y.doi_tuong_id = ?`,
  ).get(doiTuong.loai, doiTuong.doiTuongLoai, doiTuong.doiTuongId) as any;
  if (!r) return null;
  let cu: Record<string, unknown> = {};
  try { cu = r.du_lieu ? JSON.parse(r.du_lieu) : {}; } catch { cu = {}; }
  const them = v.lyDo?.trim();
  const lyDo = them ? (r.ly_do ? `${r.ly_do}\nBổ sung ${ngayNgan(v.ngay)}: ${them}` : them) : r.ly_do;
  /* Phần nối bị bỏ (`boPhanNoi`) thì thẻ về đúng lần ghi trước. */
  const truoc = v.duLieu && 'followupId' in v.duLieu ? { followupTruoc: [...((cu.followupTruoc as unknown[]) ?? []), cu.followupId ?? null] }
    : v.nguoi && them ? { noiBoi: [...((cu.noiBoi as unknown[]) ?? []), v.nguoi] } : {};
  conn.prepare('UPDATE yeu_cau_duyet SET ly_do = ?, du_lieu = ? WHERE id = ?').run(lyDo, JSON.stringify({ ...cu, ...(v.duLieu ?? {}), ...truoc }), r.id);
  return r.id as number;
}
/** Bỏ phần lần ghi kết quả mới nhất khỏi thẻ: `lyDo` = chữ còn lại; thẻ nhận lại lần ghi trước (thẻ gửi không kèm lần ghi thì không có). `nguoiXin`: phần bỏ là phần đầu thẻ, thẻ đứng tên người nối kế. */
export function boPhanNoi(conn: any, the: { id: number; du_lieu: string | null }, lyDo: string, nguoiXin?: number | null): void {
  let d: Record<string, unknown> = {};
  try { d = JSON.parse(the.du_lieu ?? '{}'); } catch { d = {}; }
  const { followupId: _, followupTruoc, ...con } = d, ds = [...((followupTruoc as unknown[]) ?? [])], id = ds.pop();
  conn.prepare('UPDATE yeu_cau_duyet SET ly_do = ?, du_lieu = ?, nguoi_xin = COALESCE(?, nguoi_xin) WHERE id = ?')
    .run(lyDo, JSON.stringify({ ...con, ...(id != null ? { followupId: id } : {}), ...(ds.length ? { followupTruoc: ds } : {}) }), nguoiXin ?? null, the.id);
}

/** Case / PA của thẻ (Xin xoá: Case đã vào Thùng rác → không). */
const COT_DICH_THE = `y.doi_tuong_loai AS dt_loai, y.doi_tuong_id AS dt_id,
            CASE WHEN y.loai = 'xin_xoa' THEN NULL WHEN y.doi_tuong_loai = 'sos_case' THEN y.doi_tuong_id WHEN y.doi_tuong_loai = 'intervention' THEN (SELECT iv.case_id FROM case_interventions iv WHERE iv.id = y.doi_tuong_id) END AS case_id,
            CASE WHEN y.loai != 'xin_xoa' AND y.doi_tuong_loai = 'intervention' THEN y.doi_tuong_id END AS pa_id`;
/** Tin nói về ai / việc gì. Đề nghị đổi hạn: tên VIỆC (đã kèm tên HV nếu có); cắt trước để chữ kết quả ở cuối không mất. */
const tenVe = (r: { loai: string; du_lieu?: string | null }, hv: string | null): string | null =>
  r.loai === 'doi_han' ? String(JSON.parse(r.du_lieu ?? '{}').tieuDe ?? '').trim().slice(0, 100) || hv : hv;
/** Trang mở từ tin gửi NGƯỜI XIN (`r` đọc kèm `COT_DICH_THE`): panel việc · Case / PA · hồ sơ HV khi họ không có "Yêu cầu của tôi" · null = trang mặc định. */
const duongNguoiXin = (r: any): string | null => (String(r.dt_loai).startsWith('viec:') ? duongTinViec(String(r.dt_loai).slice(5) as LoaiTheoDoi, r.dt_id, true, r.nguoi_xin)
  : r.hoc_vien_id != null && r.case_id != null ? duongHoSoHocVien(r.hoc_vien_id, { caseId: r.case_id, ...(r.pa_id != null && { paId: r.pa_id }) })
  : r.hoc_vien_id != null && !navOf(loadPrincipal(r.nguoi_xin)).workRequests
  ? duongHoSoHocVien(r.hoc_vien_id, r.loai === 'bo_phoi_hop' ? { tab: 'y-thuc', sub: 'phoi-hop' } : undefined) : null);

/**
 * Chốt thẻ đang chờ của một đối tượng. Idempotent: chỉ đổi thẻ `cho`, trả số thẻ đổi (lần hai = 0, không ném, không báo lại).
 * `lyDo`: lý do từ chối (`tu_choi`) · lý do tự đóng (`tu_dong`) · ghi chú của người duyệt (`duyet`). `traLoi`: câu trả lời (`da_tra_loi`).
 * Báo người xin (`duyet_ket_qua`) — trừ Báo QL tự đóng, người xin là hệ thống, hoặc chính người duyệt. QL tự duyệt → báo Quản trị (Q-D).
 * N334: `duyet` mà không có người duyệt = tự duyệt vì quá hạn → lý do `LY_DO_TU_DUYET`, người gửi + người đáng lẽ trả lời mỗi người MỘT tin (`baoTuDuyet`).
 */
export function chotYeuCau(
  conn: any, doiTuong: { loai?: LoaiYeuCau; doiTuongLoai: string; doiTuongId: number },
  trangThai: 'duyet' | 'tu_choi' | 'tu_dong' | 'da_tra_loi',
  v: { nguoiDuyet?: number | null; lyDo?: string | null; traLoi?: string | null } = {},
): number {
  const rows = conn.prepare(
    `SELECT y.id, y.loai, y.nguoi_xin, y.hoc_vien_id, y.lop_id, y.chi_nhanh_id, y.doi_tuong_loai, y.trang_thai, y.du_lieu, s.full_name AS hv,
            ${COT_DICH_THE}
       FROM yeu_cau_duyet y LEFT JOIN students s ON s.id = y.hoc_vien_id
      WHERE y.trang_thai = 'cho' AND y.doi_tuong_loai = ? AND y.doi_tuong_id = ?${doiTuong.loai ? ' AND y.loai = ?' : ''}`,
  ).all(...[doiTuong.doiTuongLoai, doiTuong.doiTuongId, ...(doiTuong.loai ? [doiTuong.loai] : [])]) as any[];
  if (!rows.length) return 0;
  const nguoiDuyet = v.nguoiDuyet ?? null;
  const quaHan = trangThai === 'duyet' && nguoiDuyet == null;   // N334
  const lyDoVao = quaHan ? LY_DO_TU_DUYET : v.lyDo?.trim() || null, trangThaiVao = trangThai;
  return tx(() => {
    let n = 0;
    for (const r of rows) {
      /* Đợt 62b: đã quyết riêng vài phần → trạng thái và lời của cả thẻ gộp mọi phần. */
      const phan = chotPhan(r.du_lieu, trangThaiVao, lyDoVao), trangThai = phan?.trangThai ?? trangThaiVao, lyDo = phan?.trangThai && !quaHan ? phan.chu : lyDoVao;
      if (phan) conn.prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(phan.duLieu, r.id);
      const meta = metaCua(r.loai);
      const tuDuyet = trangThai === 'duyet' && nguoiDuyet != null && laTuDuyet(r.nguoi_xin, nguoiDuyet);
      const doi = conn.prepare(
        `UPDATE yeu_cau_duyet SET trang_thai = ?, nguoi_duyet = ?, ly_do_tu_choi = ?, tra_loi = ?, ly_do_dong = ?, tu_duyet = ?, xu_ly_luc = ?
          WHERE id = ? AND trang_thai = 'cho'`,
      ).run(trangThai, nguoiDuyet, trangThai === 'tu_choi' ? lyDo : null,
        trangThai === 'da_tra_loi' ? (v.traLoi?.trim() || null) : trangThai === 'duyet' ? lyDo : null,
        trangThai === 'tu_dong' ? lyDo : null, tuDuyet ? 1 : 0, mocNghiepVu(), r.id).changes as number;
      if (!doi) continue;
      n += doi;
      /* N279 ④: quyết lại → tin "Head huỷ quyết định · chờ duyệt lại" chưa đọc đã cũ, gỡ (tin kết quả mới thay nó). Khoảng khoá theo chỉ mục `dedup_key`. */
      conn.prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(`duyet_huy:${r.id}:`, `duyet_huy:${r.id};`);
      /* PR-25 (N237 ④): người xin không có "Yêu cầu của tôi" (TVV gửi Đề nghị bỏ) → tin trỏ thẳng hồ sơ em, không trỏ trang người đó không vào được. */
      /* N273 c22: yêu cầu về Case / PA → tin mở thẳng Case / PA; đề nghị hạn của việc → mở thẳng panel việc (không về Yêu cầu của tôi). Xin xoá: Case đã vào Thùng rác → như cũ. */
      const laViec = String(r.dt_loai).startsWith('viec:');
      const ve = tenVe(r, r.hv);
      const duongXin = () => duongNguoiXin(r);
      if (quaHan) {
        const duongHead = laViec ? duongTinViec(String(r.dt_loai).slice(5) as LoaiTheoDoi, r.dt_id, false)
          : r.hoc_vien_id == null ? duongThe(r.id, 'duyet') : duongHoSoHocVien(r.hoc_vien_id, r.case_id != null ? { caseId: r.case_id } : undefined);
        const { ai, den } = nguoiTraLoi(r);
        const title = `Đã làm theo yêu cầu, ${ai} chưa trả lời trong hạn · ${meta.nhan}${ve ? ` · ${ve}` : ''}`.slice(0, 200);
        const nhan = new Map<number, string | null>(den.map((u) => [u, duongHead]));
        if (r.nguoi_xin != null) nhan.set(r.nguoi_xin, duongXin());
        notifyLo([...nhan].map(([userId, duong]) => ({ nhom: 'biet' as const, userId, kind: 'duyet_ket_qua', title, duong, entityType: 'yeu_cau_duyet', entityId: r.id, dedupKey: `duyet_ket_qua:${r.id}`, cuaBan: userId === r.nguoi_xin, ...(phan ? { body: phan.chu } : {}) })));
        continue;
      }
      /* #6 (rà 11/11 G3-7): Duyệt đề xuất Ý thức có tin RIÊNG "Cần làm" (`baoSauDuyetDeXuat`) — không gửi thêm tin chung "Đã duyệt" (Để biết). */
      const baoNguoiXin = r.nguoi_xin != null && r.nguoi_xin !== nguoiDuyet && !(trangThai === 'tu_dong' && meta.kieuNut === 'nhac')
        && !(r.loai === 'y_thuc' && (trangThai === 'duyet' || (trangThai === 'tu_dong' && lyDo === LY_DO_TU_CHOT_Y_THUC)));   // N279 ④: tự chốt cũng đã có tin "Tự chốt …" (`baoSauDuyetDeXuat`)
      if (baoNguoiXin) {
        const ketQua = phan?.motPhan ? 'Đã duyệt một phần' : trangThai === 'duyet' ? 'Đã duyệt'
          : trangThai === 'tu_choi' ? `Bị từ chối: ${lyDo ?? ''}`
          : trangThai === 'da_tra_loi' ? `Đã trả lời: ${(v.traLoi ?? '').trim()}`
          : `Tự đóng: ${lyDo ?? ''}`;
        notify({ nhom: trangThai === 'tu_choi' || (r.loai === 'bo_phoi_hop' && trangThai === 'tu_dong' && lyDo === LY_DO_HET_HAN_BO) ? 'viec' : 'biet',
          /* PR-VAI-a (Q19): từ chối là việc CẦN LÀM (sửa và gửi lại) — tách loại để chuông xếp đúng nhóm; duyệt / trả lời vẫn là tin để biết. */
          /* N170 (PTA 08/12): Đề nghị bỏ hết hạn duyệt = bước vẫn phải làm → chuông như bị từ chối (không loại chuông mới). */
          userId: r.nguoi_xin, kind: trangThai === 'tu_choi' || (r.loai === 'bo_phoi_hop' && trangThai === 'tu_dong' && lyDo === LY_DO_HET_HAN_BO) ? 'duyet_tu_choi' : 'duyet_ket_qua',
          title: `Yêu cầu ${meta.nhan}${ve ? ` · ${ve}` : ''} · ${ketQua}`.slice(0, 200),
          entityType: 'yeu_cau_duyet', entityId: r.id, dedupKey: `duyet_ket_qua:${r.id}`, cuaBan: true,
          duong: duongXin(), ...(phan ? { body: phan.chu } : {}),
        });
      }
    }
    return n;
  });
}

// ------------------------------------------------------------------------------------------------ quét khi đọc

/**
 * MỘT hàm quét, gọi ở mọi đường đọc hộp (my-work, hộp, đếm, Tổng quan QL — K5-17); nhớ theo request nên một request chỉ quét một lần.
 * (a) thẻ "chết" → `tu_dong` · (b) Báo QL: loại có `quet` tự tạo thẻ · (c) quá hạn duyệt → làm theo người gửi (N334, `tuDuyetQuaHan`); thẻ gửi trước
 * ngày áp dụng: loại có `hetHan` tự đóng, loại khác chờ tiếp.
 * Không có gì để ghi thì không mở giao dịch.
 */
export function quetYeuCau(homNay = demoToday()): void {
  /* TL-NEN: quét theo mốc DB toàn hệ thống — ≥ 60 s, sau một lần ghi qua API, hoặc sang ngày (`quetGop`). */
  quetGop([viecQuetYeuCau(homNay)], homNay);
}
/** Lượt quét này để gộp với lượt khác của cùng trang (`quetGop`, Đợt 28b). */
export const viecQuetYeuCau = (homNay: string): ViecQuet => ({
  khoa: 'quet:yeu-cau', chay: () => quetThat(homNay),
  doc: [docTheChet, ...DINH_NGHIA_LOAI.filter((d) => d.quet).map((d) => () => d.quet!(db(), homNay)), () => docTuDuyet(homNay).length && tuDuyetTu(), () => docTheQuaHan(homNay)],
});

/** Thẻ "chết" (việc gốc không còn chờ). */
function docTheChet(): any[] {
  const coChet = DINH_NGHIA_LOAI.filter((d) => d.chet);
  return coChet.length ? db().prepare(
    `SELECT y.id, y.loai, y.doi_tuong_loai, y.doi_tuong_id, y.du_lieu FROM yeu_cau_duyet y
        WHERE y.trang_thai = 'cho' AND (${coChet.map((d) => `(y.loai = ? AND (${d.chet!.sql}))`).join(' OR ')})`,
  ).all(...coChet.map((d) => d.loai)) as any[] : [];
}
/** Thẻ quá hạn của loại tự đóng (`hetHan`). */
function docTheQuaHan(homNay: string): any[] {
  const coHet = DINH_NGHIA_LOAI.filter((d) => d.hetHan && (LOAI_YC_META as Record<string, LoaiYcMeta>)[d.loai]?.kieuNut !== 'nhac').map((d) => d.loai);
  return coHet.length ? db().prepare(
    `SELECT id, loai, doi_tuong_loai, doi_tuong_id, lop_id, hoc_vien_id, chi_nhanh_id, han_duyet, tao_luc FROM yeu_cau_duyet
      WHERE trang_thai = 'cho' AND han_duyet IS NOT NULL AND han_duyet < ? AND loai IN (${coHet.map(() => '?').join(',')})`,
  ).all(homNay, ...coHet) as any[] : [];
}

/* Đợt 28b: câu đọc đầu có thể đã gửi trước, nên có dòng thì đọc lại trong giao dịch rồi mới ghi. */
function quetThat(homNay: string) {
  const conn = db();
  if (docTheChet().length) {
    tx(() => {
      for (const r of docTheChet()) {
        chotYeuCau(conn, { loai: r.loai, doiTuongLoai: r.doi_tuong_loai, doiTuongId: r.doi_tuong_id }, 'tu_dong',
          { lyDo: dinhNghiaCua(r.loai)!.chet!.lyDo });
        dinhNghiaCua(r.loai)!.chet!.sau?.(r);
      }
    });
  }
  for (const d of DINH_NGHIA_LOAI) d.quet?.(conn, homNay);
  tuDuyetQuaHan(conn, homNay);

  /* PR-TB2 (N209 bảng 5): thẻ quá hạn đã ở Nhắc việc (đếm `quaHan`) — bỏ chuông duyet_qua_han; quét chỉ còn tự đóng loại có `hetHan`. */
  const quaTat = docTheQuaHan(homNay);
  if (!quaTat.length) return;
  const tu = tuDuyetTu(), tuDong = (r: any) => !thuocTuDuyet(r, tu);   // N334: thẻ tự duyệt (kể cả thẻ đang lỗi) không tự đóng
  if (!quaTat.some(tuDong)) return;
  tx(() => {
    for (const r of docTheQuaHan(homNay).filter(tuDong)) {
      const def = dinhNghiaCua(r.loai)!;
      if (chotYeuCau(conn, { loai: r.loai, doiTuongLoai: r.doi_tuong_loai, doiTuongId: r.doi_tuong_id }, 'tu_dong', { lyDo: def.hetHan! })) def.khiHetHan?.(r);
    }
  });
}

// ------------------------------------------------------------------------------------------------ N334: quá hạn mà chưa ai trả lời → làm theo người gửi

/** Ngày áp dụng (`prDot10Han.ts`): không có khoá → `undefined` = không tự duyệt thẻ nào. */
const tuDuyetTu = (): string | undefined => (db().prepare('SELECT value FROM demo_config WHERE key = ?').get(KHOA_TU_DUYET) as { value: string } | undefined)?.value;
/** Thẻ hết hạn thì tự duyệt: loại có `tuDuyetKhiHet`, có hạn, gửi từ ngày áp dụng. */
const thuocTuDuyet = (y: { loai: string; han_duyet: string | null; tao_luc: string }, tu: string | undefined): boolean =>
  tu !== undefined && !!dinhNghiaCua(y.loai)?.tuDuyetKhiHet && y.han_duyet != null && ngayCua(y.tao_luc) >= tu;
/** Hạn duyệt của thẻ thuộc diện tự duyệt, tính như thẻ mới gửi hôm nay. */
const hanTuHomNay = (loai: LoaiYeuCau, duLieu: { tuan?: string | null }, homNay: string): string =>
  (loai === 'de_xuat_chuyen_lop' ? hanDuyetChuyenLop(duLieu.tuan ?? null, homNay) : hanDuyetMacDinh(loai, homNay)!);
/**
 * Thẻ vừa về Chờ duyệt (khôi phục, mở lại, Hoàn tác) mà hạn cũ đã qua → hạn mới tính từ hôm nay: Head có thời gian xem, lượt quét sau không tự làm ngay.
 * Chỉ thẻ thuộc diện tự duyệt; thẻ còn hạn, thẻ đang có lý do chưa làm được giữ nguyên. Gọi trong tx của nơi trả thẻ.
 */
export function moiHanThe(ids: readonly number[]): void {
  if (!ids.length) return;
  const conn = db(), homNay = demoToday();
  const qua = conn.prepare(`SELECT id, loai, han_duyet, tao_luc, du_lieu FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND han_duyet < ? AND loi_tu_duyet IS NULL AND id IN (${DS_JSON})`)
    .all(homNay, JSON.stringify(ids)) as { id: number; loai: LoaiYeuCau; han_duyet: string; tao_luc: string; du_lieu: string | null }[];
  const tu = qua.length ? tuDuyetTu() : undefined;
  for (const y of qua) if (thuocTuDuyet(y, tu)) conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?')
    .run(hanTuHomNay(y.loai, JSON.parse(y.du_lieu ?? '{}'), homNay), y.id);
}
/** Mỗi lượt quét làm tối đa bấy nhiêu thẻ — còn lại để lượt sau (quét chạy trong lời gọi đọc). Thẻ gặp lỗi máy không tính: nó không được giữ chỗ của thẻ sau. */
const TU_DUYET_MOI_LUOT = 20;
/**
 * Vai hệ thống của MỘT thẻ: không người (`userId` null — cột người làm để trống), đúng các quyền loại đó cần, ở chi nhánh của thẻ. Chỉ sống trong lời gọi:
 * không lưu, không đường API nào nhận. HV học ở hai chi nhánh: quyền của một chi nhánh không phủ HV (`grantCovers`) nên để mọi chi nhánh.
 */
export const vaiHeThong = (cn: readonly (number | null)[], quyen: readonly string[]): Principal => ({
  userId: null as unknown as number, code: '', fullName: 'Hệ thống', title: null, roleKeys: ['manager'], assignments: [],
  grants: [{ id: -1, roleKey: 'manager', roleName: 'Hệ thống', branchId: cn.length === 1 ? cn[0] : null, branchName: null, permissions: new Set(quyen) }],
});
/** Người đáng lẽ trả lời thẻ: Head các chi nhánh của thẻ; hạn việc tay = người giao (N226). */
function nguoiTraLoi(r: any): { ai: 'Head' | 'người giao'; den: number[] } {
  if (choNguoiGiao(r)) return { ai: 'người giao', den: [Number(JSON.parse(r.du_lieu).nguoiGiao)] };
  return { ai: 'Head', den: [...new Set(cnCuaThe(r).flatMap((cn) => {
    const ds = nguoiO('manager', cn);
    return ds.length ? ds : [headNhan(cn)].filter((x): x is number => x != null);
  }))] };
}
function docTuDuyet(homNay: string): any[] {
  const loai = DINH_NGHIA_LOAI.filter((d) => d.tuDuyetKhiHet).map((d) => d.loai);
  return db().prepare(`SELECT * FROM yeu_cau_duyet WHERE trang_thai = 'cho' AND han_duyet < ? AND loi_tu_duyet IS NULL AND loai IN (${loai.map(() => '?').join(',')}) ORDER BY id`)
    .all(homNay, ...loai) as any[];
}
/**
 * Mỗi thẻ một giao dịch, đọc lại thẻ còn `cho` ngay trong giao dịch (Head bấm cùng lúc thì bỏ qua). Lỗi luật → cuộn lại, thẻ ở lại với `loi_tu_duyet`, báo MỘT
 * lần, không thử lại tới khi người gửi sửa. Lỗi máy → ghi log, lượt sau thử lại, không báo ai.
 */
function tuDuyetQuaHan(conn: any, homNay: string): void {
  const qua = docTuDuyet(homNay);
  if (!qua.length) return;
  const tu = tuDuyetTu();
  let xong = 0;
  for (const { id } of qua.filter((y) => thuocTuDuyet(y, tu))) {
    if (xong >= TU_DUYET_MOI_LUOT) break;
    xoaNho();   // ngữ cảnh nhớ theo người — vai hệ thống của thẻ này không được dùng cho thẻ khác
    try {
      tx(() => {
        const yc = docThe(id);
        if (yc.trang_thai !== 'cho') return;
        const def = dinhNghiaCua(yc.loai)!, p = vaiHeThong(cnCuaThe(yc), def.tuDuyetKhiHet!);
        voiGhiDao(p, yc, 'duyet', () => {
          def.khiDuyet?.(p, yc, { ghiChu: null, duLieu: yc.du_lieu ? JSON.parse(yc.du_lieu) : {} });
          chotYeuCau(conn, doiTuongCua(yc), 'duyet');
        });
        writeAudit({ actorUserId: null, action: 'request.approve', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: metaCua(yc.loai).nhan, after: { lyDo: LY_DO_TU_DUYET } });
      });
      xong++;
    } catch (e: any) {
      if (!(e?.status >= 400 && e.status < 500) || e.message === CHUA_KIP_CHUYEN) console.error(`Tự duyệt thẻ ${id} quá hạn chưa được, lượt sau thử lại:`, e);
      else { ghiLoiTuDuyet(conn, id, e.details?.canXacNhan ? 'Head phải tự làm ở màn gốc.' : e.message); xong++; }   // câu hỏi xác nhận chỉ người mới trả lời được
    }
    xoaNho();
  }
}
/** Ghi lý do chưa làm theo được + báo người đáng lẽ trả lời và người gửi MỘT lần. Thẻ gửi trước ngày áp dụng: không ghi, không báo. */
export function ghiLoiTuDuyet(conn: any, id: number, lyDo: string): void {
  const tu = tuDuyetTu();
  if (tu === undefined || ngayCua(docThe(id).tao_luc) < tu) return;
  tx(() => {
    if (!conn.prepare(`UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ? AND trang_thai = 'cho' AND loi_tu_duyet IS NULL`).run(lyDo, id).changes) return;
    const y = docThe(id) as any, hv = tenHocVien(conn, y.hoc_vien_id), luc = nowIso();
    const nhan = new Map<number, string>(nguoiTraLoi(y).den.map((u) => [u, duongThe(id, 'duyet')]));
    if (y.nguoi_xin != null) nhan.set(y.nguoi_xin, y.hoc_vien_id != null && !navOf(loadPrincipal(y.nguoi_xin)).workRequests ? duongHoSoHocVien(y.hoc_vien_id) : duongThe(id, 'nguoi-xin'));
    notifyLo([...nhan].map(([userId, duong]) => ({ nhom: 'viec' as const, userId, kind: 'duyet_ket_qua', duong, entityType: 'yeu_cau_duyet', entityId: id, dedupKey: `tu_duyet_loi:${id}:${luc}`,
      title: `Chưa làm theo được: ${lyDo.replace(/\.$/, '')} · ${metaCua(y.loai).nhan}${hv ? ` · ${hv}` : ''}`.slice(0, 200) })));
  });
}

// ------------------------------------------------------------------------------------------------ đọc

/** Đợt 28d Việc 5: câu đọc của `napNguCanh`, mỗi câu một hàm (không chờ nhau) để `cauTheDoiTuong` gửi chung một lượt. */
function docNguCanh(conn: any, rows: YeuCauRow[]) {
  const map = (sql: string, ids: (number | null)[]) => {
    const ds = [...new Set(ids.filter((x): x is number => x != null))];
    if (!ds.length) return new Map<number, string>();
    return new Map((conn.prepare(sql.replace('(?)', `(${ds.map(() => '?').join(',')})`)).all(...ds) as any[]).map((r) => [r.id, r.ten]));
  };
  const them = (d: (typeof DINH_NGHIA_LOAI)[number]): Map<number, any> => {
    const cua = rows.filter((r) => r.loai === d.loai);
    return cua.length && d.nap ? d.nap(conn, cua) : new Map();
  };
  /* [XM] #939: tên + VAI người gửi đối với EM / lớp của thẻ trong cùng câu đọc tên người (UNION tên người duyệt — số câu như cũ):
     GVCN / GVBM lớp em đang học (hoặc lớp của thẻ), TVV của em, QL chi nhánh thẻ. */
  const xin = rows.filter((r) => r.nguoi_xin != null);
  const duyet = [...new Set(rows.map((r: any) => r.nguoi_duyet).filter((x): x is number => x != null))];
  const nguoi = (): any[] => (xin.length || duyet.length ? conn.prepare(
      `WITH j AS (SELECT json_extract(value, '$[0]') AS yc, json_extract(value, '$[1]') AS u, json_extract(value, '$[2]') AS hv,
                         json_extract(value, '$[3]') AS lop, json_extract(value, '$[4]') AS cn FROM json_each(?)),
            ta AS (SELECT j.yc, ta.is_core, ta.skill FROM j JOIN teacher_assignments ta ON ta.user_id = j.u AND ta.status = 'active'
                    AND (ta.class_id = j.lop OR ta.class_id IN (SELECT e.class_id FROM enrollments e WHERE e.student_id = j.hv AND e.status = 'active')))
       SELECT j.yc AS yc, j.u AS id, us.full_name AS ten, CASE
         WHEN EXISTS (SELECT 1 FROM ta WHERE ta.yc = j.yc AND ta.is_core = 1) THEN 'GVCN'
         WHEN EXISTS (SELECT 1 FROM ta WHERE ta.yc = j.yc AND ta.skill IS NOT NULL) THEN 'GVBM'
         WHEN s.consultant_user_id = j.u THEN 'TVV'
         WHEN EXISTS (SELECT 1 FROM user_roles ur JOIN roles ro ON ro.id = ur.role_id WHERE ur.user_id = j.u AND ur.status = 'active'
                       AND ro.key = 'manager' AND (ur.branch_id IS NULL OR ur.branch_id = COALESCE(j.cn, s.branch_id))) THEN 'Head'
       END AS vai
       FROM j JOIN users us ON us.id = j.u LEFT JOIN students s ON s.id = j.hv
       UNION ALL SELECT NULL, id, full_name, NULL FROM users WHERE id IN (${DS_JSON})`,
    ).all(JSON.stringify(xin.map((r: any) => [r.id, r.nguoi_xin, r.hoc_vien_id, r.lop_id, r.chi_nhanh_id])), JSON.stringify(duyet)) : []);
  const tuDong = rows.filter((r) => r.trang_thai === 'cho' && dinhNghiaCua(r.loai)?.tuDuyetKhiHet);
  return {
    them, nguoi, tuDong, tu: () => (tuDong.length ? tuDuyetTu() : undefined),   // N334: chỉ đọc khoá khi có thẻ thuộc loại này
    hocVien: () => map('SELECT id, full_name AS ten FROM students WHERE id IN (?)', rows.map((r) => r.hoc_vien_id)),
    lop: () => map('SELECT id, code AS ten FROM classes WHERE id IN (?)', rows.map((r) => r.lop_id)),
  };
}
function napNguCanh(conn: any, rows: YeuCauRow[], homNay: string): NguCanhThe {
  const doc = docNguCanh(conn, rows);
  const them = new Map<number, any>(DINH_NGHIA_LOAI.flatMap((d) => [...doc.them(d)]));
  const nguoi = new Map<number, string>(), vaiXin = new Map<number, string>();
  for (const r of doc.nguoi()) {
    nguoi.set(r.id, r.ten);
    if (r.vai) vaiXin.set(r.yc, r.vai);
  }
  const tu = doc.tu();
  return {
    homNay, them, nguoi, vaiXin, tuDuyetHet: new Set(doc.tuDong.filter((r: any) => thuocTuDuyet(r, tu)).map((r) => r.id)),
    hocVien: doc.hocVien(), lop: doc.lop(),
  };
}

/**
 * 42c (N334): hết hạn mà chưa ai trả lời thì sao, nói đúng việc máy sẽ làm (`tuDuyetQuaHan`, `quetYThucHetHan`, `quetGiuPaGv`, `sweepExpiredMoves`, `hetHan`).
 * `quaHan` rỗng = loại không tự duyệt, hoặc máy sẽ không làm được: thẻ vẫn chờ.
 */
function cauKhongTraLoi(r: YeuCauRow & { loi_tu_duyet?: string | null }, ngu: NguCanhThe, quaHan: string | null): string | null {
  if (r.trang_thai !== 'cho' || nhomCuaLoai(r.loai) === 'de-biet') return null;
  if (r.loi_tu_duyet) return r.loi_tu_duyet === HEAD_DA_HUY ? 'Head đã huỷ, chờ Head trả lời lại' : `Chưa làm theo được: ${r.loi_tu_duyet}`;
  const het = `Hết ${shortDate(r.han_duyet, ngu.homNay)}`;
  if (quaHan && r.han_duyet) {
    if (r.loai === 'y_thuc' || r.loai === 'sua_khai_bac') return `${het} web chốt theo GVCN: ${quaHan}`;
    if (r.loai === 'giu_pa_gv') return `${het} web ${quaHan}`;
    if (r.loai === 'lich_thi') return `${het} web huỷ ${quaHan}`;
    if (ngu.tuDuyetHet?.has(r.id)) return `${het} web tự duyệt: ${quaHan}`;
    if (dinhNghiaCua(r.loai)?.hetHan) return `${het} đề nghị tự đóng, bước chạy lại`;
  }
  return choNguoiGiao(r) ? 'Vẫn chờ người giao trả lời' : 'Vẫn chờ Head trả lời';
}

function theRa(r: any, ngu: NguCanhThe): TheYeuCauDto {
  const meta = metaCua(r.loai);
  const def = dinhNghiaCua(r.loai);
  const mt: ReturnType<NonNullable<typeof def>['moTa']> = def ? def.moTa(r, ngu) : { tieuDe: meta.nhan, dong: r.ly_do ? [r.ly_do] : [] };
  let duLieu: Record<string, unknown> | null = null;
  try { duLieu = r.du_lieu ? JSON.parse(r.du_lieu) : null; } catch { duLieu = null; }
  const { quaHan, ...khai } = mt.truong ?? {};
  const truong: TruongYeuCau = { ht: [], dn: mt.truong ? [mt.tieuDe] : [mt.tieuDe, ...mt.dong], canCu: [], tuChoiThi: null, duyetThi: mt.neuDuyet ?? null,
    lyDo: mt.truong ? r.ly_do || null : null, ...khai, khongTraLoi: cauKhongTraLoi(r, ngu, quaHan ?? null) };
  return {
    id: r.id, loai: r.loai, nhanLoai: meta.nhan, phanLoai: meta.phanLoai, nhanPhanLoai: PHAN_LOAI_LABEL[meta.phanLoai], doiTuongId: r.doi_tuong_id ?? null,
    kieuNut: meta.kieuNut, hangLoat: meta.hangLoat,
    tieuDe: mt.tieuDe, phu: mt.phu ?? null, dong: mt.dong, neuDuyet: mt.neuDuyet ?? null, truong,
    mo: mt.mo ?? (r.hoc_vien_id ? duongHoSoHocVien(r.hoc_vien_id) : null),
    hocVienId: r.hoc_vien_id, hocVien: ngu.hocVien.get(r.hoc_vien_id) ?? null,
    lopId: r.lop_id, lop: ngu.lop.get(r.lop_id) ?? null,
    nguoiXinId: r.nguoi_xin, nguoiXin: r.nguoi_xin == null ? null : ngu.nguoi.get(r.nguoi_xin) ?? null, vaiNguoiXin: (ngu.vaiXin?.get(r.id) as VaiNguoiXin | undefined) ?? null,
    nguoiDuyet: r.nguoi_duyet == null ? null : ngu.nguoi.get(r.nguoi_duyet) ?? null,
    lyDo: r.ly_do, lyDoTuChoi: r.ly_do_tu_choi, traLoi: r.tra_loi, lyDoDong: chuHeThong(r.ly_do_dong),
    tuDuyetHet: !ngu.tuDuyetHet?.has(r.id) ? null : choNguoiGiao(r) ? 'Người giao' : 'Head', loiTuDuyet: r.loi_tu_duyet ?? null,
    hanDuyet: r.han_duyet, trangThai: r.trang_thai, tuDuyet: !!r.tu_duyet, taoLuc: r.tao_luc, xuLyLuc: r.xu_ly_luc,
    duLieu: mt.duLieu ? { ...(duLieu ?? {}), ...mt.duLieu } : duLieu,
  };
}

/**
 * Mọi thẻ (mọi trạng thái, mới trước) của một nhóm đối tượng — ví dụ các PA của một Case (Ngăn Case: thẻ Đề xuất PA chờ duyệt,
 * dòng Xin ý kiến). Một câu cho cả nhóm + các câu nạp chữ. Không lọc quyền: nơi gọi đã kiểm quyền xem đối tượng.
 */
export function theCuaDoiTuong(doiTuongLoai: string, ids: readonly number[]): (TheYeuCauDto & { doiTuongId: number })[] {
  return theCuaCacDoiTuong([[doiTuongLoai, ids]])[0];
}
type NhomDoiTuong = readonly (readonly [doiTuongLoai: string, ids: readonly number[]])[];
const dongTheDoiTuong = ([doiTuongLoai, ids]: NhomDoiTuong[number]): any[] => (ids.length ? db().prepare(
  `SELECT * FROM yeu_cau_duyet WHERE doi_tuong_loai = ? AND doi_tuong_id IN (${ids.map(() => '?').join(',')}) ORDER BY id DESC`,
).all(doiTuongLoai, ...ids) as any[] : []);
/** Như `theCuaDoiTuong` cho nhiều nhóm một lần (thẻ của PA + thẻ của Case): các câu nạp chữ chạy một lần cho cả các nhóm. Trả đúng thứ tự nhóm. */
export function theCuaCacDoiTuong(nhom: NhomDoiTuong): (TheYeuCauDto & { doiTuongId: number })[][] {
  const cac = nhom.map(dongTheDoiTuong), rows = cac.flat();
  if (!rows.length) return cac;
  const ngu = napNguCanh(db(), rows, demoToday());
  return cac.map((ds) => ds.map((r) => ({ ...theRa(r, ngu), doiTuongId: r.doi_tuong_id as number })));
}
/** Các câu đọc của `theCuaCacDoiTuong`, để khai cho `docTruoc`: câu tìm thẻ một lượt, rồi mọi câu nạp chữ một lượt. */
export const cauTheDoiTuong = (nhom: NhomDoiTuong): (() => unknown)[] => {
  const doc = () => docNguCanh(db(), nhom.flatMap(dongTheDoiTuong));
  return [...nhom.map((n) => () => dongTheDoiTuong(n)), ...DINH_NGHIA_LOAI.map((d) => () => doc().them(d)), () => doc().nguoi(), () => doc().tu(), () => doc().hocVien(), () => doc().lop()];
};

/** Thẻ trong phạm vi duyệt của người xem (quyền theo TỪNG thẻ, không anyScope). */
export function trongPhamVi(p: Principal, rows: any[]): any[] {
  napTruocPhamVi(rows.map((r) => r.hoc_vien_id));
  /* PTA rà #2190 (5d): thẻ ĐÃ xử lý — người đã quyết vẫn xem (Đã xử lý, `/lich-su`) dù em đã sang chi nhánh khác. Chỉ XEM: thao tác vẫn qua `kiemDuyetThe`. */
  return rows.filter((r) => duyetDuocThe(p, r) || (r.trang_thai !== 'cho' && r.nguoi_duyet != null && r.nguoi_duyet === p.userId));
}
/** Duyệt được thẻ này: `request.approve` theo phạm vi thẻ; N52 — thẻ Ý thức thêm CX (`duyetYThuc`), loại khác vẫn chỉ Head.
 *  PR-05 (B1-03, chủ SP 17/12 — N237): thẻ sửa cấp bậc (N70) CHỈ Head / QT — CX không duyệt, cùng phạm vi hộp Chờ duyệt (`request.approve`). */
const duyetDuocThe = (p: Principal, r: any): boolean => (laDeNghiHanVh(r) ? duyetDeNghiHanVh(p, r)
  : r.loai === 'y_thuc' ? duyetYThuc(p, ctxThe(r)) : can(p, P_DUYET, ctxThe(r)));
/** N226 (L-VT2): thẻ đề nghị hạn của việc tay (việc gốc / việc con — mọi `tasks`). */
export const laDeNghiHanVh = (r: { loai: string; doi_tuong_loai?: string | null }) => r.loai === 'doi_han' && r.doi_tuong_loai === 'viec:van_hanh';
/**
 * Rà #2947 C1–C2: thẻ đề nghị hạn việc tay ĐANG CHỜ người giao duyệt (dấu `du_lieu.nguoiGiao` lúc gửi, người đó còn hoạt động + còn vai ở chi nhánh việc) — chỉ rời
 * hộp CHỜ + số đếm của Head (người giao duyệt ở dòng "Duyệt hạn"). Thẻ không dấu (trước N226) / người giao hết hiệu lực → hộp Head như cũ. Lịch sử, Đã xử lý: không lọc.
 */
const choNguoiGiao = (r: any): boolean => {
  if (!laDeNghiHanVh(r) || r.trang_thai !== 'cho') return false;
  const g = Number(JSON.parse(r.du_lieu ?? '{}').nguoiGiao);
  return Number.isInteger(g) && g > 0 && laHieuLuc(g, r.chi_nhanh_id ?? null);
};
/** N226: người duyệt = người giao (người tạo việc, còn hoạt động + còn vai ở chi nhánh) · Head / GĐCN / QT của chi nhánh việc (`request.approve`). Người chuyển không duyệt. */
function duyetDeNghiHanVh(p: Principal, r: any): boolean {
  const t = db().prepare('SELECT created_by, branch_id FROM tasks WHERE id = ?').get(r.doi_tuong_id) as { created_by: number | null; branch_id: number | null } | undefined;
  if (!t) return false;
  return (t.created_by === p.userId && t.created_by !== r.nguoi_xin && laHieuLuc(p.userId, t.branch_id)) || can(p, P_DUYET, { branchId: t.branch_id });
}
const kiemDuyetThe = (p: Principal, r: any) => { if (!duyetDuocThe(p, r)) throw forbidden('Yêu cầu này nằm ngoài phạm vi bạn được duyệt.'); };

const tuNgay = (n: number) => `${addDays(demoToday(), -n)}T00:00:00.000Z`;
const xepDaXuLy = (a: TheYeuCauDto, b: TheYeuCauDto) => ((b.xuLyLuc ?? '') < (a.xuLyLuc ?? '') ? -1 : 1);

export function hopChoDuyet(p: Principal, f: {
  phanLoai?: PhanLoai | null; xem?: 'cho' | 'de-biet' | 'da-xu-ly'; studentId?: number | null; branchId?: number | null; classId?: number | null; cuaToi?: boolean;
  /** PR-VAI-a (Q17): chỉ thẻ quá hạn — cùng điều kiện `quaHan` của `demHop`; chip vẫn đếm cả hộp (như lọc phân loại). */
  quaHan?: boolean;
  /** PANEL-MC: kèm chip SOS / dòng điểm / số Lịch sử (`ganBoiCanh`) — chỉ panel duyệt Công việc xin; Tổng quan, hồ sơ HV không trả thêm câu. */
  boiCanh?: boolean;
  /** N305 ⑤: thẻ mở từ chuông — không còn chờ thì trả trạng thái của nó (`theDaXuLy`); 1 câu thêm chỉ khi thẻ không còn ở hộp. */
  theId?: number | null;
} = {}) {
  require_(p, P_DUYET, { anyScope: true }, 'Chỉ Head và Quản trị hệ thống mở được hộp Chờ duyệt.');
  const homNay = demoToday();
  quetYeuCau(homNay);
  const conn = db();
  /* PR-GVb (J5b): `de-biet` = thẻ Báo QL đang chờ, đọc cùng câu với `cho`, tách nhóm sau khi lọc phạm vi. */
  const xem = f.xem === 'da-xu-ly' || f.xem === 'de-biet' ? f.xem : 'cho';
  let rows = trongPhamVi(p, xem !== 'da-xu-ly'
    /* PANEL-MC: `boiCanh` — số Lịch sử đếm NGAY trong câu đọc thẻ (không câu thứ hai). */
    ? conn.prepare(f.boiCanh && xem === 'cho'
      ? `SELECT y.*, (SELECT COUNT(*) FROM audit_logs a WHERE ${DK_NHAT_KY}) AS so_lich_su FROM yeu_cau_duyet y WHERE y.trang_thai = 'cho'`
      : `SELECT * FROM yeu_cau_duyet WHERE trang_thai = 'cho'`).all() as any[]
    : conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE trang_thai != 'cho' AND xu_ly_luc >= ?`).all(tuNgay(NGAY_DA_XU_LY)) as any[]);
  if (xem === 'cho') rows = rows.filter((r) => !choNguoiGiao(r));   // rà #2947 C2
  if (f.studentId) rows = rows.filter((r) => r.hoc_vien_id === f.studentId);
  /* SL1 (A7-01, X-03): hộp theo chi nhánh của trang — thẻ đang chờ ở chi nhánh khác không giấu, chỉ đếm để hiện dòng "n thẻ ở chi nhánh khác". */
  let khacChiNhanh = 0;
  /* PR-05 (B1-01, N210): `cuaToi` (trang chưa chọn chi nhánh) = chi nhánh mình làm Head — CÙNG luật `demYeuCau` (chuông, số tab); thẻ chi nhánh khác như `branchId`. */
  const head = !f.branchId && f.cuaToi ? headCua(p) : null;
  if (head) {
    if (xem === 'cho' && !f.classId) khacChiNhanh = rows.filter((r) => !cuaHead(r, head) && nhomCuaLoai(r.loai) === 'can-quyet').length;
    rows = rows.filter((r) => cuaHead(r, head) || (xem === 'da-xu-ly' && head.includes(r.chi_nhanh_id)));
  } else if (f.branchId) {
    /* SL2: đang lọc một lớp → thẻ chi nhánh khác không thuộc lớp đó, không có gì để "Xem". */
    const cn = f.branchId;
    if (xem === 'cho' && !f.classId) khacChiNhanh = rows.filter((r) => !theOChiNhanh(r, cn) && nhomCuaLoai(r.loai) === 'can-quyet').length;
    rows = rows.filter((r) => theOChiNhanh(r, cn) || (xem === 'da-xu-ly' && r.chi_nhanh_id === cn));   // Đã xử lý: cả chi nhánh lúc tạo
  }
  /* PR-S4F #5: badge "n chờ duyệt" của một lớp mở hộp lọc ĐÚNG lớp đó — cùng luật đếm `viecHocVienTheoLop` (thẻ theo lớp, thẻ không lớp thì lớp em đang học). */
  let lopDangLoc: { id: number; code: string } | null = null;
  if (f.classId) {
    lopDangLoc = (conn.prepare('SELECT id, code FROM classes WHERE id = ?').get(f.classId) as any) ?? null;
    const emLop = new Set((conn.prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active'`).all(f.classId) as any[]).map((r) => r.student_id));
    rows = rows.filter((r) => (r.lop_id ?? null) === f.classId || (r.lop_id == null && emLop.has(r.hoc_vien_id)));
  }
  const d = demHop(rows.map((r) => ({ loai: r.loai, phanLoai: metaCua(r.loai).phanLoai, hanDuyet: r.han_duyet })), homNay);
  /* Đã xử lý không tách nhóm — lịch sử đủ. */
  if (xem !== 'da-xu-ly') rows = rows.filter((r) => nhomCuaLoai(r.loai) === (xem === 'de-biet' ? 'de-biet' : 'can-quyet'));
  if (f.phanLoai && laPhanLoai(f.phanLoai)) rows = rows.filter((r) => metaCua(r.loai).phanLoai === f.phanLoai);
  if (f.quaHan && xem !== 'da-xu-ly') rows = rows.filter((r) => !!r.han_duyet && r.han_duyet < homNay);
  const ngu = napNguCanh(conn, rows, homNay);
  const huyDuoc = xem === 'da-xu-ly' ? theHuyDuoc(conn, rows) : new Set<number>();
  const the = rows.map((r) => ({ ...theRa(r, ngu), ...(huyDuoc.has(r.id) ? { coTheHuy: true } : {}),
    /* Nút "Sửa câu trả lời" theo đúng quyền của `suaTraLoi` (phạm vi thẻ) — không theo vai. */
    ...(r.trang_thai === 'da_tra_loi' && duyetDuocThe(p, r) ? { suaTraLoiDuoc: true } : {}) }));
  if (xem === 'cho' && f.boiCanh) ganBoiCanh(the, rows);
  let theDaXuLy: TheYeuCauDto | null = null;
  if (f.theId && xem === 'cho' && !the.some((x) => x.id === f.theId)) {
    const r = trongPhamVi(p, [conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE id = ? AND trang_thai != 'cho'`).get(f.theId)].filter(Boolean))[0];
    if (r) theDaXuLy = theRa(r, napNguCanh(conn, [r], homNay));
  }
  return { the: xem !== 'da-xu-ly' ? sapThe(the) : the.sort(xepDaXuLy), dem: d.chip, demBiet: d.deBiet, homNay, lopDangLoc, khacChiNhanh, theDaXuLy };
}

/**
 * PANEL-MC (T11): nhật ký của MỘT thẻ = dòng `audit_logs` của chính thẻ (`yeu_cau_duyet`) + của đối tượng gốc (`doi_tuong_loai` → `entity_type`)
 * + của Case khi đối tượng là PA. Có chỉ mục `idx_audit_entity`; dùng chung cho số "Lịch sử · n" và danh sách — không lệch nhau.
 */
const ENTITY_SQL = `CASE y.doi_tuong_loai WHEN 'intervention' THEN 'case_intervention' WHEN 'attempt' THEN 'assessment_attempt' ELSE y.doi_tuong_loai END`;
const DK_NHAT_KY = `(a.entity_type = 'yeu_cau_duyet' AND a.entity_id = y.id)
  OR (a.entity_type = ${ENTITY_SQL} AND a.entity_id = y.doi_tuong_id)
  OR (y.doi_tuong_loai = 'intervention' AND a.entity_type = 'sos_case' AND a.entity_id = (SELECT iv.case_id FROM case_interventions iv WHERE iv.id = y.doi_tuong_id))`;
const NOI_NHAT_KY = `JOIN audit_logs a ON ${DK_NHAT_KY}`;
/** Số "Lịch sử · n" của MỘT thẻ (cùng điều kiện `DK_NHAT_KY`) — trả kèm kết quả Duyệt / Từ chối / Trả lời để panel cộng dòng vừa ghi, không gọi lại. */
export const soLichSuYeuCau = (id: number): number =>
  Number((db().prepare(`SELECT (SELECT COUNT(*) FROM audit_logs a WHERE ${DK_NHAT_KY}) AS n FROM yeu_cau_duyet y WHERE y.id = ?`).get(id) as any)?.n ?? 0);

/**
 * Thẻ Chờ duyệt: chip SOS + dòng điểm — MỘT `latestAttempts` cho mọi em của các thẻ (CÙNG hàm chỉ số "SOS hiện tại"; lượt + lịch kỹ năng + điểm theo lô,
 * không đọc lộ trình / Case như `standingFor`) + số Lịch sử (đã đếm trong câu đọc thẻ — `so_lich_su`).
 */
/** Chủ SP 11/11: "những vấn đề liên quan đến ý thức thì đừng nhét thêm điểm" — thẻ Ý thức không có dòng điểm / chip SOS (và không đọc lượt cho chúng). */
/* N119: thẻ Đề nghị đổi hạn cũng không kèm điểm / chip SOS (việc giao, không phải học thuật). */
const LOAI_Y_THUC: ReadonlySet<string> = new Set(['y_thuc', 'thu_hoi_y_thuc', 'bao_len_y_thuc', 'sua_khai_bac', 'doi_han']);
function ganBoiCanh(the: TheYeuCauDto[], rows: any[]) {
  if (!the.length || diemHvKhiKiem.tat) return;
  const coDiem = (x: TheYeuCauDto) => x.hocVienId != null && !LOAI_Y_THUC.has(x.loai);
  const luot = latestAttempts([...new Set(the.filter(coDiem).map((x) => x.hocVienId!))].sort((a, b) => a - b), 'valid', demoToday());
  const so = new Map(rows.map((r) => [r.id as number, Number(r.so_lich_su ?? 0)]));
  for (const x of the) {
    const ev = coDiem(x) ? luot.get(x.hocVienId!) : undefined;
    const d = ev ? diemTuEval(ev) : null;
    x.sos = ev && d && (ev.sosLevel ?? 0) > 0 ? { muc: ev.sosLevel!, tam: d.tam, kyNang: d.kn.filter((k) => k.dat === false).map((k) => k.k) } : null;
    x.diemHv = d;
    x.soLichSu = so.get(x.id) ?? 0;
  }
}

const NHAN_HANH_DONG: Record<string, string> = {
  'request.create': 'Gửi yêu cầu', 'request.approve': 'Duyệt', 'request.decline': 'Từ chối', 'request.approve_part': 'Đồng ý một phần', 'request.decline_part': 'Từ chối một phần', 'request.undo_part': 'Hoàn tác một phần', 'request.withdraw': 'Rút yêu cầu',
  'request.edit': 'Sửa yêu cầu', 'request.answer': 'Trả lời', 'request.answer_edit': 'Sửa trả lời', 'request.undo': 'Hoàn tác',
};

/** `GET /lich-su?loai=yeu-cau&id=` — quyền = quyền xem thẻ ở hộp Chờ duyệt (`trongPhamVi`); ≤ 50 dòng mới nhất trước. */
export function lichSuYeuCau(p: Principal, id: number): { dong: { luc: string; nguoi: string | null; chu: string }[] } {
  if (!Number.isInteger(id) || id < 1) throw badRequest('Thiếu đối tượng cần xem lịch sử.');
  require_(p, P_DUYET, { anyScope: true }, 'Chỉ Head và Quản trị hệ thống mở được hộp Chờ duyệt.');
  const conn = db();
  const y = conn.prepare('SELECT * FROM yeu_cau_duyet WHERE id = ?').get(id) as any;
  if (!y || !trongPhamVi(p, [y]).length) throw forbidden('Yêu cầu này nằm ngoài phạm vi bạn được xem.');
  const dong = conn.prepare(
    `SELECT a.action, a.entity_label, a.created_at, u.full_name FROM yeu_cau_duyet y ${NOI_NHAT_KY} LEFT JOIN users u ON u.id = a.actor_user_id
      WHERE y.id = ? ORDER BY a.id DESC LIMIT 50`,
  ).all(id) as any[];
  return { dong: dong.map((r) => ({ luc: r.created_at, nguoi: r.full_name ?? null,
    chu: NHAN_HANH_DONG[r.action] ? t(NHAN_HANH_DONG[r.action] as Parameters<typeof t>[0]) : [nhanHanhDongNhatKy(r.action), chuHeThong(r.entity_label)].filter(Boolean).join(' · ') })) };   // DUYET-QL: nhãn nhật ký chung, không lộ mã máy
}

/** N353: thẻ `y` bị từ chối CÒN VIỆC — quyết trong NGAY_DA_XU_LY ngày (tham số `?`), người gửi chưa gửi lại. Một luật cho số ở cột mục và nhóm "Bị từ chối". */
const TU_CHOI_CON_VIEC = `(y.trang_thai = 'tu_choi' AND y.xu_ly_luc >= ? AND NOT ${DA_GUI_LAI('y')})`;

/** Dòng gốc các thẻ `nguoiXin` đã gửi (đang chờ + gửi trong NGAY_CUA_TOI ngày + bị từ chối còn việc), sau lượt quét — CÙNG tập thẻ của "Yêu cầu của tôi". Hồ sơ GV đếm số trên dòng này (không dựng thẻ). */
export function dongYeuCauCuaToi(nguoiXin: number, homNay = demoToday()): (YeuCauRow & { con_viec: 0 | 1 })[] {
  quetYeuCau(homNay);
  const moc = tuNgay(NGAY_DA_XU_LY);
  return db().prepare(
    `SELECT y.*, ${TU_CHOI_CON_VIEC} AS con_viec FROM yeu_cau_duyet y WHERE y.nguoi_xin = ? AND (y.trang_thai = 'cho' OR y.tao_luc >= ? OR ${TU_CHOI_CON_VIEC})`,
  ).all(moc, nguoiXin, tuNgay(NGAY_CUA_TOI), moc) as any[];
}

/** Yêu cầu của tôi: mọi thẻ đang chờ + thẻ đã xử lý trong 60 ngày gần nhất. */
export function yeuCauCuaToi(p: Principal) {
  const homNay = demoToday();
  const conn = db();
  const rows = dongYeuCauCuaToi(p.userId, homNay);
  const ngu = napNguCanh(conn, rows, homNay);
  const the = rows.map((r) => ({ ...theRa(r, ngu), conViec: !!r.con_viec }));
  return { the: [...sapThe(the.filter((x) => x.trangThai === 'cho')), ...the.filter((x) => x.trangThai !== 'cho').sort(xepDaXuLy)], homNay };
}

/**
 * N210 (chủ SP 11/12): chi nhánh người này là Head / GĐCN (grant `manager` — GĐCN mang `roleKey: 'manager'`); `null` = Head toàn hệ thống.
 * Quyền Quản trị toàn hệ thống KHÔNG tính: QT vẫn xem / duyệt chi nhánh khác ở trang, nhưng thẻ đó không là "Chờ bạn duyệt" của QT.
 */
const headCua = (p: Principal) => cnLamHead(p.grants.map((x) => ({ role: x.roleKey, branchId: x.branchId, duyet: x.permissions.has(P_DUYET) })));
const cuaHead = (r: DongThe, head: readonly number[]) => cnCuaThe(r).some((cn) => cn != null && head.includes(cn));

export function demYeuCau(p: Principal, f: { branchId?: number | null; cuaToi?: boolean } = {}): DemYeuCau {
  const homNay = demoToday();
  quetYeuCau(homNay);
  const conn = db();
  const kq: DemYeuCau = { cho: 0, quaHan: 0, baoLen: 0, deBiet: 0, deBietQuaHan: 0, cuaToiCho: 0, cuaToiTuChoi: 0 };
  if (can(p, P_DUYET, { anyScope: true })) {
    /* PR-VAI-a (Q17, VN05): dải Chờ duyệt theo chi nhánh đang chọn — hỏi chi nhánh ngoài phạm vi thì 403, không trả số rỗng. */
    if (f.branchId && !can(p, P_DUYET, { branchId: f.branchId })) throw forbidden('Chi nhánh này nằm ngoài phạm vi bạn được duyệt.');
    let rows = trongPhamVi(p, conn.prepare(
      `SELECT loai, doi_tuong_loai, doi_tuong_id, nguoi_xin, trang_thai, du_lieu, han_duyet, hoc_vien_id, lop_id, chi_nhanh_id FROM yeu_cau_duyet WHERE trang_thai = 'cho'`).all() as any[])
      .filter((r) => !choNguoiGiao(r));   // rà #2947 C2: cùng luật với hộp
    if (f.branchId) { const cn = f.branchId; rows = rows.filter((r) => theOChiNhanh(r, cn)); }
    else if (f.cuaToi) {
      /* N210: chuông / badge / ô Tổng quan "Chờ bạn duyệt" = chi nhánh mình là Head; `choPhamVi` giữ tổng trong quyền cho công tắc tải hộp (không câu thêm). */
      kq.choPhamVi = rows.filter((r) => nhomCuaLoai(r.loai) === 'can-quyet').length;
      const head = headCua(p);
      if (head) rows = rows.filter((r) => cuaHead(r, head));
    }
    /* CÙNG hàm đếm với chip của hộp — badge, dải Tổng quan và chip "Tất cả" luôn một số. */
    const d = demHop(rows.map((r) => ({ loai: r.loai, phanLoai: metaCua(r.loai).phanLoai, hanDuyet: r.han_duyet })), homNay);
    kq.cho = d.tong; kq.quaHan = d.quaHan; kq.ganHan = d.ganHan; kq.homNay = d.homNay; kq.toi = d.toi; kq.baoLen = d.baoLen; kq.deBiet = d.deBiet; kq.deBietQuaHan = d.deBietQuaHan;
    kq.chip = d.chip;
  }
  for (const r of conn.prepare(
    `SELECT trang_thai, COUNT(*) AS n FROM yeu_cau_duyet y WHERE nguoi_xin = ? AND (trang_thai = 'cho' OR ${TU_CHOI_CON_VIEC})
      GROUP BY trang_thai`).all(p.userId, tuNgay(NGAY_DA_XU_LY)) as any[]) {
    if (r.trang_thai === 'cho') kq.cuaToiCho = r.n; else kq.cuaToiTuChoi = r.n;
  }
  return kq;
}

// ------------------------------------------------------------------------------------------------ quyết định

function docThe(id: number): YeuCauRow {
  const r = db().prepare('SELECT * FROM yeu_cau_duyet WHERE id = ?').get(id) as YeuCauRow | undefined;
  if (!r) throw notFound('Không tìm thấy yêu cầu này.');
  return r;
}
/**
 * Chủ SP 07/11 (mục 7): thẻ "chết" mà lượt quét nền chưa kịp đóng (≤ 15 s, #1099) — đóng ngay như lượt quét (`tu_dong` + lý do + `sau`), để
 * quyết định không chạy trên đối tượng đã mất. 1 câu đọc mỗi lần bấm (chỉ loại có `chet`).
 */
function dongNeuChet(yc: YeuCauRow): void {
  const chet = dinhNghiaCua(yc.loai)?.chet;
  if (!chet || yc.trang_thai !== 'cho') return;
  if (!db().prepare(`SELECT 1 FROM yeu_cau_duyet y WHERE y.id = ? AND y.trang_thai = 'cho' AND (${chet.sql})`).get(yc.id)) return;
  tx(() => {
    if (chotYeuCau(db(), doiTuongCua(yc), 'tu_dong', { lyDo: chet.lyDo })) chet.sau?.(yc);
  });
}
/**
 * PR-05 (B1-16): người chậm chân (hai Head cùng xử lý) biết AI đã quyết, quyết gì, lúc nào — "Yêu cầu này đã được A duyệt lúc 15/12/26 09:30."; thẻ tự đóng /
 * không người quyết → câu chung như cũ. Một câu đọc tên, chỉ chạy khi đã lỗi.
 */
function loiDaXuLy(yc: YeuCauRow & { nguoi_duyet?: number | null; xu_ly_luc?: string | null }) {
  const ten = yc.nguoi_duyet != null ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(yc.nguoi_duyet) as { full_name: string } | undefined)?.full_name : undefined;
  const luc = fmtDateGioVn(yc.xu_ly_luc);
  const khoa = !ten ? null : yc.trang_thai === 'duyet' ? 'Yêu cầu này đã được {ten} duyệt lúc {luc}. Danh sách đã được làm mới.'
    : yc.trang_thai === 'tu_choi' ? 'Yêu cầu này đã được {ten} từ chối lúc {luc}. Danh sách đã được làm mới.'
    : yc.trang_thai === 'da_tra_loi' ? 'Yêu cầu này đã được {ten} trả lời lúc {luc}. Danh sách đã được làm mới.' : null;
  return khoa ? loi(400, khoa, { ten: ten!, luc }, { daXuLy: true }) : badRequest('Yêu cầu này đã được xử lý. Danh sách đã được làm mới.');
}
/** Đọc thẻ, kiểm quyền theo phạm vi CỦA THẺ; trong giao dịch đọc lại để hai người bấm cùng lúc chỉ một người chốt. */
function quyetDinh<T>(p: Principal, id: number, lam: (yc: YeuCauRow, meta: LoaiYcMeta) => T): T {
  const truoc = docThe(id);
  kiemDuyetThe(p, truoc);
  dongNeuChet(truoc);
  return gopHanVh(truoc, () => tx(() => {
    const yc = docThe(id);
    if (yc.trang_thai !== 'cho') throw loiDaXuLy(yc);
    return lam(yc, metaCua(yc.loai));
  }));
}
/** Đợt 28d: thẻ hạn mới của việc giao tay sửa việc qua `editMgmtTask` → gửi gộp như sửa thẳng. shortcut: loại thẻ khác chưa gộp, gộp khi có phép kiểm riêng cho từng loại. */
const gopHanVh = <T>(yc: YeuCauRow, lam: () => T): T => (yc.doi_tuong_loai === 'viec:van_hanh' ? ghiGop(lam) : lam());
const doiTuongCua = (yc: YeuCauRow) => ({ loai: yc.loai, doiTuongLoai: yc.doi_tuong_loai, doiTuongId: yc.doi_tuong_id });

/** Q-RL2c: khoá bản ghi đảo của một quyết định ở hộp (thẻ là đối tượng). */
const GD = { loai: 'quyet_dinh', bang: 'yeu_cau_duyet' } as const;
const daoCua = (loai: string, trangThai: string) => {
  const d = dinhNghiaCua(loai)?.dao;
  return trangThai === 'duyet' ? d?.duyet : trangThai === 'tu_choi' ? d?.tuChoi : undefined;
};
/** Chụp các dòng `ds` quanh `lam` ('sua' trước, 'them' theo dõi). PR-84: sổ nghĩa vụ ghi lúc COMMIT cũng phải nằm trong bản chụp (như `chuyenNgayCoHoanTac`). */
function chupQuanh(g: GhiDao, ds: readonly DongDao[], lam: () => void): void {
  for (const d of ds) if (d.k !== 'them') g.sua(d.bang, d.dk, ...d.args);
  ds.filter((d) => d.k !== 'sua').reduce<() => void>((f, d) => () => g.theoDoi(d.bang, d.dk, d.args, f), () => { lam(); chayHenNgay(); })();
}
/**
 * Q-RL2c: chạy quyết định (bảng nguồn + chốt thẻ); loại có `dao` cho quyết định này → chụp thẻ + dòng nguồn bằng `GhiDao` cùng giao dịch để Huỷ quyết định
 * đảo được. Chuông và nhật ký không chụp (lịch sử giữ; Huỷ đổi khoá chuông như cũ).
 */
function voiGhiDao(p: Principal, yc: YeuCauRow, trangThai: 'duyet' | 'tu_choi', lam: () => void): void {
  const ds = daoCua(yc.loai, trangThai)?.(yc);
  if (!ds) return lam();
  const conn = db();
  const g = new GhiDao(conn);
  g.sua('yeu_cau_duyet', 'id = ?', yc.id);
  chupQuanh(g, ds, lam);
  for (const bang of ['viec_theo_doi', 'notifications', 'viec_han_lan', ...(yc.loai === 'bo_buoc_sos' ? BANG_CASE_CHUP : yc.loai === 'de_xuat_chuyen_lop' ? BANG_XOA_KHI_CHUYEN : [])]) g.xoaThat(bang);   // PR-84: duyệt chuyển lớp sang chi nhánh khác gỡ người theo dõi chi nhánh cũ → Huỷ quyết định chèn lại · Đợt 32e: dòng giữ Case + chuông "Nhận Case"
  for (const bang of ['viec_theo_doi', 'notifications', 'viec_han_lan', 'meeting_phan', ...(yc.loai === 'de_xuat_chuyen_lop' ? ['tasks', ...BANG_XOA_KHI_CHUYEN] : yc.loai === 'bo_buoc_sos' ? ['viec_bao_ph', 'viec_sos_cha', ...BANG_CASE_CHUP] : yc.loai === 'sua_thong_tin' ? ['case_interventions'] : [])]) g.boKhongDoi(bang);   // chụp rộng: bỏ theo dõi / nhập giờ họp / sửa việc chính Chuyển lớp của HV khác (PR-88) sau đó không chặn Huỷ quyết định
  luuGhiDao(conn, { ...GD, id: yc.id, nguoi: p.userId, ghi: g });
}
/** Sau quyết định (trong tx): thẻ này còn Huỷ quyết định được không — web hiện Hoàn tác 5 s theo cờ này. Hàng loạt (`boCo`) không tính: web không dùng. */
const coTheHuyNgay = (id: number, boCo?: boolean) => (boCo ? undefined : theHuyDuoc(db(), [docThe(id)]).has(id));
/** Như trên, kèm trạng thái thẻ đã lưu: thẻ nhiều phần có phần được đồng ý trước đó thì từ chối phần cuối vẫn là "duyệt". */
const sauQuyet = <T extends string>(id: number, trangThai: T, boCo?: boolean): { trangThai: T; coTheHuy?: boolean } => {
  if (boCo) return { trangThai };
  const y = docThe(id);
  return { trangThai: y.trang_thai as T, coTheHuy: theHuyDuoc(db(), [y]).has(id) };
};
/** Q-RL2c: câu chặn của loại (việc làm sau quyết định ở dòng ngoài ảnh chụp) — null = không chặn. */
const chanDao = (conn: any, yc: any, g: NonNullable<ReturnType<typeof timGhiDao>>) => dinhNghiaCua(yc.loai)?.dao?.chan?.(conn, yc, g) ?? null;

export function duyetYeuCau(p: Principal, id: number, v: { ghiChu?: string | null; duLieu?: unknown } = {}, o: { boCo?: boolean } = {}) {
  return quyetDinh(p, id, (yc, meta) => {
    if (meta.kieuNut === 'tra-loi') throw badRequest('Xin ý kiến chỉ cần Trả lời, không có Duyệt.');
    if (meta.kieuNut === 'nhac') throw badRequest('Báo Head chỉ để biết — bấm Mở.');
    const ghiChu = chuTuDo(v.ghiChu, 'Ghi chú', 2000);   // PR-Dọn (Q4, quét #24)
    voiGhiDao(p, yc, 'duyet', () => {
      dinhNghiaCua(yc.loai)?.khiDuyet?.(p, yc, { ghiChu, duLieu: v.duLieu });
      chotYeuCau(db(), doiTuongCua(yc), 'duyet', { nguoiDuyet: p.userId, lyDo: ghiChu });
    });
    const tuDuyet = laTuDuyet(yc.nguoi_xin, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'request.approve', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan,
      after: { ghiChu, tuDuyet } });
    return { ok: true, id, tuDuyet, ...sauQuyet(id, 'duyet', o.boCo) };
  });
}

/** PR-05 (B1-09): lý do từ chối theo luật N50 (6) — MỘT ngưỡng `CHU_TOI_THIEU` cho mọi ô lý do (thay T7 PR-MTa "chỉ cần không trống"). Trống giữ câu cũ. */
function kiemLyDoTuChoi(ld: string) {
  if (!ld) throw badRequest('Ghi lý do từ chối.');
  if (ld.length < CHU_TOI_THIEU) throw loi(400, 'Lý do từ chối cần ít nhất {n} ký tự.', { n: CHU_TOI_THIEU });
}
export function tuChoiYeuCau(p: Principal, id: number, lyDo: unknown, o: { boCo?: boolean } = {}) {
  const ld = typeof lyDo === 'string' ? chuTuDo(lyDo, 'Lý do', 2000) ?? '' : '';   // PR-Dọn (Q4, quét #24)
  kiemLyDoTuChoi(ld);
  return quyetDinh(p, id, (yc, meta) => {
    if (meta.kieuNut !== 'duyet-tu-choi') throw badRequest('Yêu cầu này không có Từ chối.');
    voiGhiDao(p, yc, 'tu_choi', () => {
      dinhNghiaCua(yc.loai)?.khiTuChoi?.(p, yc, ld);
      chotYeuCau(db(), doiTuongCua(yc), 'tu_choi', { nguoiDuyet: p.userId, lyDo: ld });
    });
    writeAudit({ actorUserId: p.userId, action: 'request.decline', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan, after: { lyDo: ld } });
    return { ok: true, id, ...sauQuyet<'duyet' | 'tu_choi'>(id, 'tu_choi', o.boCo) };
  });
}

/** Khoá bản ghi đảo của một phần (thẻ là đối tượng). */
const gdPhan = (ma: string) => `quyet_phan:${ma}`;
const luuPhan = (id: number, duLieu: string) => db().prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(duLieu, id);
/**
 * Đợt 62b (N539 ②): Head Đồng ý / Từ chối MỘT phần của thẻ nhiều phần — có hiệu lực ngay, phần khác vẫn chờ (quá hạn theo N334 như thường). Phần cuối cùng = Duyệt / Từ chối
 * cả thẻ: thẻ đóng, người gửi nhận một tin gộp mọi phần.
 */
export function quyetPhan(p: Principal, id: number, v: { phan?: unknown; dongY?: unknown; lyDo?: unknown }) {
  if (typeof v.phan !== 'string' || typeof v.dongY !== 'boolean') throw badRequest('Chọn một phần của yêu cầu.');
  const ma = v.phan, dongY = v.dongY, ld = dongY ? null : typeof v.lyDo === 'string' ? chuTuDo(v.lyDo, 'Lý do', 2000) ?? '' : '';
  if (ld !== null) kiemLyDoTuChoi(ld);
  const con = quyetDinh(p, id, (yc, meta) => {
    const def = dinhNghiaCua(yc.loai)?.phan, cho = phanCho(yc.du_lieu);
    if (!def) throw badRequest('Yêu cầu này chỉ duyệt được cả thẻ.');
    if (!cho.includes(ma)) throw conflict('Phần này vừa được xử lý. Tải lại rồi xem.');
    if (cho.length === 1) return 0;
    const conn = db(), g = new GhiDao(conn), ds = def.dao(yc, ma, !dongY);
    chupQuanh(g, ds, () => def.lam(p, yc, ma, dongY));
    g.xoaThat();
    for (const bang of new Set(ds.map((d) => d.bang))) g.boKhongDoi(bang);
    luuGhiDao(conn, { loai: gdPhan(ma), bang: GD.bang, id, nguoi: p.userId, ghi: g });
    luuPhan(id, chuyenPhan(yc.du_lieu, ma, { dongY, vi: ld, boi: p.userId, luc: nowIso() }));
    writeAudit({ actorUserId: p.userId, action: dongY ? 'request.approve_part' : 'request.decline_part', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan, after: { phan: ma, lyDo: ld } });
    return cho.length - 1;
  });
  if (!con) return { ...(ld === null ? duyetYeuCau(p, id) : tuChoiYeuCau(p, id, ld)), con: 0 };
  xoaNho();
  return { ok: true, id, trangThai: 'cho' as const, con };
}
/** Hoàn tác một phần đã quyết khi thẻ còn chờ (thẻ đã đóng thì Huỷ quyết định trước). Như Huỷ quyết định: từ đây web không tự duyệt thẻ này nữa. */
export function hoanTacPhan(p: Principal, id: number, ma: unknown) {
  return quyetDinh(p, id, (yc, meta) => {
    const def = dinhNghiaCua(yc.loai)?.phan, x = daQuyetCua(yc.du_lieu).find((k) => k.ma === ma), g = x && timGhiDao(db(), gdPhan(x.ma), GD.bang, id);
    if (!def || !x || !g) throw conflict('Phần này vừa được xử lý. Tải lại rồi xem.');
    const chan = x.dongY ? null : def.chan(x.ma, g.luc);
    if (chan) throw conflict(chan);
    daoLai(db(), g, p.userId);
    luuPhan(id, chuyenPhan(yc.du_lieu, x.ma, null));
    def.sau(docThe(id));   // đọc lại: phần vừa về chờ phải có trong thẻ thì mới gỡ được tin Case của nó
    if (thuocTuDuyet(yc as any, tuDuyetTu())) db().prepare('UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ?').run(HEAD_DA_HUY, id);
    writeAudit({ actorUserId: p.userId, action: 'request.undo_part', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan, before: { phan: x.ma, dongY: x.dongY, lyDo: x.vi } });
    xoaNho();
    return { ok: true, id, trangThai: 'cho' as const };
  });
}

export function traLoiYeuCau(p: Principal, id: number, traLoi: unknown) {
  const tl = typeof traLoi === 'string' ? chuTuDo(traLoi, 'Câu trả lời', 2000) ?? '' : '';   // PR-Dọn (Q4, quét #24)
  if (!tl) throw badRequest('Ghi câu trả lời.');
  return quyetDinh(p, id, (yc, meta) => {
    if (meta.kieuNut !== 'tra-loi') throw badRequest('Yêu cầu này cần Duyệt hoặc Từ chối, không phải Trả lời.');
    dinhNghiaCua(yc.loai)?.khiTraLoi?.(p, yc, tl);
    chotYeuCau(db(), doiTuongCua(yc), 'da_tra_loi', { nguoiDuyet: p.userId, traLoi: tl });
    writeAudit({ actorUserId: p.userId, action: 'request.answer', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan, after: { traLoi: tl } });
    return { ok: true, id, trangThai: 'da_tra_loi' as const, coTheHuy: coTheHuyNgay(id) };
  });
}

// ------------------------------------------------------------------------------------------------ sửa sau khi lưu (OV-7a, chủ SP 13/10)

/** Thẻ còn chờ của CHÍNH người gửi, loại sửa / rút được. QL đã trả lời → 400 như mọi thẻ đã xử lý. */
function theCuaNguoiGui(p: Principal, id: number, rut = false): YeuCauRow {
  const yc = docThe(id);
  if (yc.nguoi_xin !== p.userId) throw forbidden('Chỉ người gửi mới sửa hoặc rút được yêu cầu này.');
  if (rut && yc.loai === 'de_xuat_pa' && yc.trang_thai === 'duyet') throw badRequest('Head đã duyệt đổi PA — nhờ Head Huỷ quyết định (Chờ duyệt › Đã xử lý · 30 ngày) rồi Hoàn tác.');   // OV-13b: Hoàn tác = Rút
  if (yc.trang_thai !== 'cho') throw badRequest('Yêu cầu này đã được xử lý. Danh sách đã được làm mới.');
  /* OV-13b: loại chỉ Rút được (không Sửa) — có `khiRut` (Đề xuất PA). */
  if (!LOAI_NGUOI_XIN_SUA.includes(yc.loai) && !(rut && dinhNghiaCua(yc.loai)?.khiRut)) throw badRequest('Loại yêu cầu này không sửa hoặc rút được.');
  return yc;
}

/** NGƯỜI GỬI RÚT thẻ Quản lý chưa trả lời: thẻ đóng `tu_dong` "Người gửi đã rút" (không chuông — người đóng là người gửi), bảng nguồn đảo qua `khiRut`. */
export function rutYeuCau(p: Principal, id: number) {
  theCuaNguoiGui(p, id, true);
  const khoaTep: string[] = [];
  const coTheHoanTac = tx(() => {
    const yc = theCuaNguoiGui(p, id, true);
    const def = dinhNghiaCua(yc.loai);
    /* Rà Hoàn tác 25/11: loại có `hoanTacRut` → chụp thẻ (+ dòng `khiRut` xoá) cùng giao dịch để `boRutYeuCau` trả về đúng như trước (hạn, người duyệt). */
    const rong = def?.hoanTacRut?.rong?.(yc);
    let g = def?.hoanTacRut ? new GhiDao(db()) : null;
    if (g && !rong) {
      g.sua('yeu_cau_duyet', 'id = ?', id);
      for (const d of def!.hoanTacRut!.xoa?.(yc) ?? []) g.xoa(d.bang, d.dk, ...d.args);
      for (const d of def!.hoanTacRut!.sua?.(yc) ?? []) g.sua(d.bang, d.dk, ...d.args);
    }
    const rut = () => { chotYeuCau(db(), doiTuongCua(yc), 'tu_dong', { nguoiDuyet: p.userId, lyDo: LY_DO_RUT }); def?.khiRut?.(p, yc, khoaTep); };
    const dao = def?.hoanTacRut?.dao?.(yc);
    if (rong) g = chupKhac(db(), [...dongHuy(yc), ...rong], () => { rut(); chayHenNgay(); }).g;
    else if (g && dao) { chupQuanh(g, dao, rut); g.xoaThat(); for (const b of new Set(dao.map((d) => d.bang))) g.boKhongDoi(b); }
    else rut();
    writeAudit({ actorUserId: p.userId, action: 'request.withdraw', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: metaCua(yc.loai).nhan,
      before: { trangThai: 'cho', lyDo: yc.ly_do, duLieu: yc.du_lieu }, after: { trangThai: 'tu_dong', lyDoDong: LY_DO_RUT } });
    if (g) luuGhiDao(db(), { ...GD_RUT, id, nguoi: p.userId, ghi: g });
    return !!g;
  });
  if (!coTheHoanTac) xoaTepSauGiaoDich(khoaTep);   // còn Hoàn tác được: tệp giữ trong kho, `donGhiDao` dọn
  return { ok: true, id, trangThai: 'tu_dong' as const, coTheHoanTac };
}

const GD_RUT = { loai: 'rut', bang: 'yeu_cau_duyet' } as const;
const GD_HUY = { loai: 'huy_quyet_dinh', bang: 'yeu_cau_duyet' } as const;
/**
 * Hoàn tác Rút (rà Hoàn tác 25/11): CHỈ người đã rút, trong `HOAN_TAC_PHUT` phút, khi thẻ (và dòng đã xoá) còn y như lúc rút và chưa có thẻ mới đang chờ
 * cho cùng việc → thẻ về `cho` đúng như trước (hạn, người duyệt, lý do); quyền kiểm lại như lúc rút (`hoanTacRut.kiem`). Nhật ký `request.withdraw_undo`.
 */
export function boRutYeuCau(p: Principal, id: number) {
  return tx(() => {
    const conn = db();
    const yc = docThe(id);
    const g = timGhiDao(conn, GD_RUT.loai, GD_RUT.bang, id);
    if (yc.nguoi_xin !== p.userId || (g && g.nguoi !== p.userId)) throw forbidden('Chỉ người vừa rút mới hoàn tác được yêu cầu này.');
    if (!g) throw conflict('Yêu cầu này không có lần rút nào để hoàn tác.');
    if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Đã quá lâu sau khi rút — gửi lại yêu cầu nếu vẫn cần.');
    const def = dinhNghiaCua(yc.loai);
    def?.hoanTacRut?.kiem?.(p, yc);
    /* PTA rà #2166: đối tượng đã không còn ý nghĩa (luật `chet` của loại — Case đóng, em thôi học / chuyển lớp…) hoặc có việc mới sau lúc rút → 409 có
       lý do, KHÔNG đưa thẻ về chờ rồi để lượt quét đóng lại. */
    const kiemChet = () => {
      if (def?.chet && conn.prepare(`SELECT 1 FROM yeu_cau_duyet y WHERE y.id = ? AND (${def.chet.sql})`).get(id)) {
        throw loi(409, '{lyDo} — không hoàn tác rút được; gửi yêu cầu mới nếu vẫn cần.', { lyDo: kem(def.chet.lyDo as Khoa) });   // lý do dịch theo khoá ở web
      }
    };
    if (!def?.hoanTacRut?.chetSau) kiemChet();
    const chan = def?.hoanTacRut?.chan?.(conn, yc, g.luc, g);
    if (chan) throw conflict(chan);
    if (conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_loai = ? AND doi_tuong_id = ? AND trang_thai = 'cho' AND id != ?`)
      .get(yc.loai, yc.doi_tuong_loai, yc.doi_tuong_id, id)) {
      throw conflict('Đã có yêu cầu mới đang chờ cho cùng việc này — không hoàn tác lần rút cũ được.');
    }
    daoLai(conn, g, p.userId);   // thẻ đã đổi sau khi rút (người khác xử lý / đã hoàn tác) → 409, không ghi gì
    if (def?.hoanTacRut?.chetSau) kiemChet();   // ném trong giao dịch: phần vừa đảo cuộn lại
    def?.hoanTacRut?.sau?.(yc, p, g);
    writeAudit({ actorUserId: p.userId, action: 'request.withdraw_undo', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: metaCua(yc.loai).nhan,
      before: { trangThai: yc.trang_thai, lyDoDong: (yc as YeuCauRow & { ly_do_dong?: string | null }).ly_do_dong ?? null }, after: { trangThai: 'cho' } });
    xoaNho();
    return { ok: true, id, trangThai: 'cho' as const };
  });
}

/** Hai nội dung thẻ có như nhau không (không kể thứ tự khoá). */
const nhuNhau = (a: object, b: object): boolean => { const chu = (o: object) => JSON.stringify(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : 1))); return chu(a) === chu(b); };
/**
 * NGƯỜI GỬI SỬA nội dung thẻ còn chờ — kiểm như lúc gửi (`khiSua` của loại), nhật ký trước → sau. Người nhận không đổi nên không chuông.
 * N334: thẻ thuộc diện tự duyệt đổi nội dung → hạn như thẻ mới gửi hôm nay (web không tự áp bản Head chưa kịp xem), bỏ lý do lỗi của nội dung cũ; dấu Head đã huỷ
 * thì giữ. Lưu không đổi gì, thẻ gửi trước ngày áp dụng: giữ hạn.
 */
export function suaYeuCau(p: Principal, id: number, vao: unknown) {
  theCuaNguoiGui(p, id);
  return tx(() => {
    const yc = theCuaNguoiGui(p, id) as YeuCauRow & { bang_chung: string | null };
    const kq = dinhNghiaCua(yc.loai)!.khiSua!(p, yc, (vao ?? {}) as Record<string, unknown>);
    const bangChung = kq.bangChung ? JSON.stringify(kq.bangChung) : yc.bang_chung;
    const doi = kq.lyDo !== yc.ly_do || bangChung !== yc.bang_chung || !nhuNhau(kq.duLieu, JSON.parse(yc.du_lieu ?? '{}'));
    db().prepare(`UPDATE yeu_cau_duyet SET ly_do = ?1, du_lieu = ?2, bang_chung = ?3, han_duyet = COALESCE(?4, han_duyet),
        loi_tu_duyet = CASE WHEN ?5 AND loi_tu_duyet != ?6 THEN NULL ELSE loi_tu_duyet END WHERE id = ?7`)
      .run(kq.lyDo, JSON.stringify(kq.duLieu), bangChung, doi && thuocTuDuyet(yc as any, tuDuyetTu()) ? hanTuHomNay(yc.loai, kq.duLieu, demoToday()) : null, doi ? 1 : 0, HEAD_DA_HUY, id);
    writeAudit({ actorUserId: p.userId, action: 'request.edit', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: metaCua(yc.loai).nhan,
      before: { lyDo: yc.ly_do, duLieu: yc.du_lieu ? JSON.parse(yc.du_lieu) : null }, after: { lyDo: kq.lyDo, duLieu: kq.duLieu } });
    return { ok: true, id };
  });
}

/**
 * QUẢN LÝ SỬA CÂU TRẢ LỜI "Xin ý kiến" (cùng quyền trả lời — phạm vi CỦA THẺ). Người hỏi thấy bản mới + MỘT chuông "QL đã sửa câu trả lời" mỗi lần
 * sửa; chữ không đổi thì không làm gì. Hành trình: sự kiện trả lời cũ đổi khoá, ghi sự kiện mới.
 */
export function suaTraLoi(p: Principal, id: number, traLoi: unknown) {
  const tl = typeof traLoi === 'string' ? chuTuDo(traLoi, 'Câu trả lời', 2000) ?? '' : '';
  if (!tl) throw badRequest('Ghi câu trả lời.');
  const truoc = docThe(id);
  kiemDuyetThe(p, truoc);
  return tx(() => {
    const conn = db();
    const yc = conn.prepare('SELECT * FROM yeu_cau_duyet WHERE id = ?').get(id) as any;
    if (yc.trang_thai !== 'da_tra_loi') throw badRequest('Yêu cầu này chưa có câu trả lời để sửa.');
    if (yc.tra_loi === tl) return { ok: true, id, trangThai: 'da_tra_loi' as const };
    const meta = metaCua(yc.loai);
    const luc = nowIso();
    conn.prepare('UPDATE yeu_cau_duyet SET tra_loi = ?, nguoi_duyet = ? WHERE id = ?').run(tl, p.userId, id);
    conn.prepare('UPDATE journey_events SET dedup_key = dedup_key || ? WHERE dedup_key = ?').run(`:sua:${luc}`, `xin-y-kien:${id}`);
    dinhNghiaCua(yc.loai)?.khiTraLoi?.(p, yc, tl);
    if (yc.nguoi_xin != null && yc.nguoi_xin !== p.userId) {
      const hv = tenHocVien(conn, yc.hoc_vien_id);
      notify({ nhom: 'biet',
        userId: yc.nguoi_xin, kind: 'duyet_ket_qua', title: `Head đã sửa câu trả lời · ${meta.nhan}${hv ? ` · ${hv}` : ''}: ${tl}`.slice(0, 200),
        entityType: 'yeu_cau_duyet', entityId: id, dedupKey: `sua_tra_loi:${id}:${luc}`, cuaBan: true,
      });
    }
    writeAudit({ actorUserId: p.userId, action: 'request.answer_edit', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan,
      before: { traLoi: yc.tra_loi }, after: { traLoi: tl } });
    return { ok: true, id, trangThai: 'da_tra_loi' as const };
  });
}

/** Đợt 71c (K7-L14): đánh dấu đã đọc tin kết quả của thẻ `id` (Head quyết, trả lời, sửa trả lời). Chỉ thẻ do chính người gọi gửi (người khác: 404), chỉ tin của họ; cùng khoá với `traLoiChuaDoc`. */
export function docTinKetQua(p: Principal, id: number): number {
  if (!db().prepare('SELECT 1 FROM yeu_cau_duyet WHERE id = ? AND nguoi_xin = ?').get(id, p.userId)) throw notFound('Không tìm thấy yêu cầu này.');
  return Number(db().prepare(`UPDATE notifications SET read_at = ?1 WHERE user_id = ?2 AND read_at IS NULL
    AND (dedup_key = ?3 OR (dedup_key >= ?4 AND dedup_key < ?5))`).run(demoToday(), p.userId, `duyet_ket_qua:${id}`, `sua_tra_loi:${id}:`, `sua_tra_loi:${id};`).changes);
}

/** Duyệt hàng loạt — cùng MỘT loại có `hangLoat`. Mỗi thẻ một giao dịch: thẻ lỗi báo riêng (kèm mã HTTP — PR-GVb G7), thẻ khác vẫn xong. */
type KqNhieu = { ok: number[]; loi: { id: number; loi: string; ma: number }[]; /** Đợt 61 ý 67: thẻ trong `ok` huỷ quyết định được — toast có Hoàn tác. */ huyDuoc: number[] };
export function duyetNhieu(p: Principal, ids: unknown): KqNhieu {
  return lamNhieu(p, ids, 'duyệt', (id) => { duyetYeuCau(p, id, {}, { boCo: true }); });
}

/** PR-LUI-a2: Từ chối hàng loạt — CÙNG luật Duyệt nhiều, MỘT lý do chung (kiểm trước khi đụng thẻ nào). */
export function tuChoiNhieu(p: Principal, ids: unknown, lyDo: unknown): KqNhieu {
  require_(p, P_DUYET, { anyScope: true }, 'Chỉ Head và Quản trị hệ thống từ chối được yêu cầu.');
  const ld = typeof lyDo === 'string' ? chuTuDo(lyDo, 'Lý do', 2000) ?? '' : '';
  kiemLyDoTuChoi(ld);
  return lamNhieu(p, ids, 'từ chối', (id) => { tuChoiYeuCau(p, id, ld, { boCo: true }); });
}

function lamNhieu(p: Principal, ids: unknown, viec: 'duyệt' | 'từ chối', lam: (id: number) => void): KqNhieu {
  /* PR-Dọn (Q1): kiểm quyền TRƯỚC mọi bước đọc thân yêu cầu (GV → 403, không phải 400). Từng thẻ vẫn kiểm theo phạm vi ở `duyetYeuCau`. */
  require_(p, P_DUYET, { anyScope: true }, `Chỉ Head và Quản trị hệ thống ${viec} được yêu cầu.`);
  if (!Array.isArray(ids) || !ids.length || ids.length > TRAN_HANG_LOAT) throw loiHttp(400, 'Chọn từ 1 đến {TRAN_HANG_LOAT} yêu cầu để {viec}.', { TRAN_HANG_LOAT, viec });
  const ok: number[] = [];
  const loi: { id: number; loi: string; ma: number }[] = [];
  /* Mã sai dạng chỉ lỗi riêng dòng đó (trả lại nguyên giá trị đã gửi), các mã đúng vẫn duyệt. */
  for (const x of ids) if (!(Number.isInteger(x) && x > 0)) loi.push({ id: x as number, loi: 'Mã yêu cầu không hợp lệ.', ma: 400 });
  const ds = [...new Set(ids.filter((x): x is number => Number.isInteger(x) && x > 0))];
  if (!ds.length) return { ok, loi, huyDuoc: [] };
  const conn = db();
  const dong = conn.prepare(`SELECT y.id, y.loai, y.lop_id AS lopId, sc.category AS kyNang FROM yeu_cau_duyet y
      LEFT JOIN case_interventions iv ON y.loai = 'de_xuat_pa' AND iv.id = y.doi_tuong_id LEFT JOIN sos_cases sc ON sc.id = iv.case_id
     WHERE y.id IN (${ds.map(() => '?').join(',')})`).all(...ds) as { id: number; loai: string; lopId: number | null; kyNang: string | null }[];
  const theo = new Map(dong.map((r) => [r.id, r.loai]));
  /* Thẻ không tồn tại chỉ lỗi riêng thẻ đó — không làm hỏng cả lô. */
  for (const id of ds) if (!theo.has(id)) loi.push({ id, loi: 'Không tìm thấy yêu cầu này.', ma: 404 });
  const loai = new Set(theo.values());
  if (loai.size > 1 || (loai.size === 1 && !metaCua([...loai][0]).hangLoat)) throw loiHttp(400, 'Chỉ {viec} hàng loạt các yêu cầu cùng một loại.', { viec });
  if (viec === 'từ chối' && dong.length && !tuChoiChungDuoc(dong.map((r) => ({ ...r, duLieu: { kyNang: r.kyNang } })))) throw badRequest('Từ chối chung: chọn các thẻ cùng kỹ năng và cùng lớp.');
  for (const id of ds) {
    if (!theo.has(id)) continue;
    try { lam(id); ok.push(id); } catch (e: any) { loi.push({ id, loi: e?.message ?? `Không ${viec} được.`, ma: e?.status ?? 500 }); }
  }
  const huy = !ok.length ? null : theHuyDuoc(conn, conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE id IN (${ok.map(() => '?').join(',')})`).all(...ok) as any[]);
  return { ok, loi, huyDuoc: ok.filter((id) => huy!.has(id)) };
}

// ------------------------------------------------------------------------------------------------ huỷ quyết định (PR-LUI-a2)

/** Ngày nghiệp vụ (giờ Việt Nam) của một mốc ISO — `xu_ly_luc` ghi bằng `mocNghiepVu`. */
const ngayCua = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10);

/** Vì sao thẻ KHÔNG huỷ được quyết định ở mức thẻ (null = được; bảng nguồn còn kiểm riêng ở `khiHuy` / bản ghi đảo). */
function lyDoKhongHuy(yc: YeuCauRow & { xu_ly_luc?: string | null }): string | null {
  if (yc.trang_thai === 'cho') return 'Yêu cầu này chưa có quyết định.';
  const def = dinhNghiaCua(yc.loai);
  if (!def?.khiHuy && !def?.dao) return 'Loại yêu cầu này không huỷ quyết định được.';
  if (yc.trang_thai === 'da_tra_loi' && def.khiHuy) return null;   // N539 ⑭: Hoàn tác câu trả lời, `khiHuy` kiểm người hỏi đã đọc chưa
  if (yc.trang_thai !== 'duyet' && yc.trang_thai !== 'tu_choi') return 'Yêu cầu này đã tự đóng — không huỷ quyết định được.';
  if (!def.khiHuy && !daoCua(yc.loai, yc.trang_thai)) return 'Loại yêu cầu này không huỷ quyết định được.';   // Q-RL2c: vd Duyệt chuyển lớp — huỷ lệnh riêng
  /* RKC-3b (chủ SP 07/11 "không chặn cứng"; trước: chỉ trong ngày): huỷ được mọi lúc — bảng nguồn vẫn kiểm dữ liệu sau (`khiHuy` / bản ghi đảo, giữ 30 ngày). */
  void ngayCua;
  return null;
}

/** Thẻ đã xử lý nào hiện nút "Huỷ quyết định": qua luật mức thẻ + bảng nguồn còn cho (`huyDuoc`, một câu mỗi loại). */
function theHuyDuoc(conn: any, rows: any[]): Set<number> {
  const ung0 = rows.filter((r) => lyDoKhongHuy(r) === null);
  /* SUA-NO-RA (LUAT-5-a): đã có thẻ MỚI đang chờ cùng (loại, đối tượng) — huỷ đưa thẻ cũ về `cho` sẽ vướng `ux_ycd_dang_cho` → không hiện nút. */
  const coCho = new Set<number>();
  theoLo(ung0.map((r) => r.id as number), (lo, ph) => {
    for (const r of conn.prepare(`SELECT y.id FROM yeu_cau_duyet y WHERE y.id IN (${ph}) AND EXISTS (SELECT 1 FROM yeu_cau_duyet k
        WHERE k.loai = y.loai AND k.doi_tuong_loai = y.doi_tuong_loai AND k.doi_tuong_id = y.doi_tuong_id AND k.trang_thai = 'cho' AND k.id != y.id)`)
      .all(...lo) as any[]) coCho.add(r.id);
  }, 500);
  const ung = ung0.filter((r) => !coCho.has(r.id));
  const kq = new Set<number>();
  /* Q-RL2c: loại đảo bằng bản ghi. Danh sách (Đã xử lý): MỘT câu — thẻ còn bản ghi đảo chưa dùng (trần câu SQL PR-TD); so từng dòng nguồn để lúc bấm
     Huỷ (đổi sau → 409 nói rõ). Một thẻ (sau Duyệt / Từ chối): so kỹ (`daoDuoc`) — toast Hoàn tác chỉ hiện khi chắc đảo được. */
  const daoCua = (cua: any[]): number[] => {
    if (cua.length === 1) { const g = timGhiDao(conn, GD.loai, GD.bang, cua[0].id); return g && daoDuoc(g) && !chanDao(conn, cua[0], g) ? [cua[0].id] : []; }
    const ids: number[] = [];
    theoLo(cua.map((r) => r.id as number), (lo, ph) => {
      for (const r of conn.prepare(`SELECT DISTINCT doi_tuong_id AS id FROM ghi_dao WHERE loai = ? AND bang = ? AND dao_luc IS NULL AND doi_tuong_id IN (${ph})`)
        .all(GD.loai, GD.bang, ...lo) as any[]) ids.push(r.id);
    }, 500);
    return ids;
  };
  const conDao = ung.filter((r) => { const d = DINH_NGHIA_LOAI.find((x) => x.loai === r.loai); return d && !d.huyDuoc && !d.khiHuy && !d.huyThang; });
  for (const id of daoCua(conDao)) kq.add(id);
  for (const d of DINH_NGHIA_LOAI) {
    const cua = ung.filter((r) => r.loai === d.loai);
    if (!cua.length) continue;
    if (d.huyDuoc) for (const id of d.huyDuoc(conn, cua)) kq.add(id);
    /* RKC-3c: loại có đường đảo riêng / đi thẳng → luôn có nút (không đảo được thật thì bấm sẽ nói lý do + chỗ sửa). Không thêm câu đọc. */
    else if (d.khiHuy || (d.huyThang && (cua.length > 1 || !d.huyThang.giuChan))) for (const r of cua) kq.add(r.id);
    else if (d.huyThang) {   // một thẻ, loại giữ `chan` (D): toast Hoàn tác chỉ khi bấm sẽ được
      const g = timGhiDao(conn, GD.loai, GD.bang, cua[0].id);
      if (!(g && chanDao(conn, cua[0], g))) kq.add(cua[0].id);
    }
  }
  return kq;
}

/**
 * N279 ④ (PTA 20/12): tin của quyết định vừa huỷ — CHƯA đọc thì gỡ im lặng (người nhận chưa biết gì, khỏi nhận hai tin ngược nhau); ĐÃ đọc thì giữ làm lịch sử
 * (đổi khoá để quyết lại vẫn báo được) và đúng người đó nhận MỘT tin "Head huỷ quyết định". Gửi tin mới trước, xoá tin cũ sau: id không bị dùng lại (Hoàn tác chèn lại được).
 * `docViecMoi` = người đã đọc tin "Việc mới" của việc Trao đổi với PH vừa bị gỡ theo quyết định (TVV) — tin mở hồ sơ HV, vì họ không có thẻ duyệt.
 */
function baoHuy(conn: any, p: Principal, yc: any, def: DinhNghiaLoai, docViecMoi: readonly number[]): void {
  const khoa = JSON.stringify([`duyet_ket_qua:${yc.id}`, `tu_duyet:${yc.id}`, ...(def.khoaTinKetQua?.(yc) ?? [])]);   // PR-05 (B1-07): + khoá kết quả của bảng nguồn
  const duoi = `:huy:${nowIso()}`, hv = tenHocVien(conn, yc.hoc_vien_id);
  const daDoc = conn.prepare('SELECT DISTINCT user_id AS u FROM notifications WHERE read_at IS NOT NULL AND user_id != ? AND dedup_key IN (SELECT value FROM json_each(?))').all(p.userId, khoa) as { u: number }[];
  const den = new Map<number, string | null>(docViecMoi.filter((u) => u !== p.userId).map((u) => [u, duongHoSoHocVien(yc.hoc_vien_id, { tab: 'y-thuc' })]));
  for (const { u } of daDoc) den.set(u, null);
  /* N362 mục 5: thẻ web đã tự duyệt (N334) bị Head huỷ → người gửi luôn có MỘT tin, đã đọc tin "Đã làm theo yêu cầu" hay chưa. */
  if (yc.trang_thai === 'duyet' && yc.nguoi_duyet == null && yc.nguoi_xin != null && yc.nguoi_xin !== p.userId && !def.huyThanhDong) {
    den.delete(yc.nguoi_xin);
    const ve = tenVe(yc, hv);
    const r = conn.prepare(`SELECT y.loai, y.nguoi_xin, y.hoc_vien_id, ${COT_DICH_THE} FROM yeu_cau_duyet y WHERE y.id = ?`).get(yc.id);
    notify({ nhom: 'biet', userId: yc.nguoi_xin, kind: 'duyet_ket_qua', duong: duongNguoiXin(r), title: `Head đã huỷ, đang chờ duyệt lại · ${metaCua(yc.loai).nhan}${ve ? ` · ${ve}` : ''}`.slice(0, 200),
      entityType: 'yeu_cau_duyet', entityId: yc.id, dedupKey: `duyet_huy:${yc.id}${duoi}`, cuaBan: true });
  }
  notifyLo([...den].map(([u, duong]) => ({ nhom: 'biet' as const, userId: u, kind: 'duyet_ket_qua', duong,
    title: `Head huỷ quyết định · ${metaCua(yc.loai).nhan}${hv ? ` · ${hv}` : ''} · ${def.huyThanhDong ? 'lần xử lý về như cũ' : 'chờ duyệt lại'}`.slice(0, 200),
    entityType: 'yeu_cau_duyet', entityId: yc.id, dedupKey: `duyet_huy:${yc.id}${duoi}`, cuaBan: u === yc.nguoi_xin })));
  conn.prepare('UPDATE notifications SET dedup_key = dedup_key || ? WHERE read_at IS NOT NULL AND dedup_key IN (SELECT value FROM json_each(?))').run(duoi, khoa);
  conn.prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key IN (SELECT value FROM json_each(?))').run(khoa);
}

/**
 * HUỶ QUYẾT ĐỊNH bấm nhầm (PR-LUI-a2, chủ sản phẩm 06/10 Q3): quyết TRONG NGÀY. Loại có `khiHuy` (Đề xuất PA, Thu hồi Ý thức): bảng nguồn đảo trước,
 * thẻ về `cho` sau. Q-RL2c: loại có `dao` (Đề xuất sửa, Không cần theo dõi, Ý thức, Từ chối chuyển lớp) → `daoLai` trả thẻ + dòng nguồn về y như trước
 * (409 nếu đã có thay đổi sau). Cùng một giao dịch. Chuông cho người gửi. Quyền theo phạm vi CỦA THẺ (bản ghi hiện tại).
 */
export function huyQuyetDinh(p: Principal, id: number) {
  const truoc = docThe(id);
  kiemDuyetThe(p, truoc);
  return gopHanVh(truoc, () => tx(() => {
    const conn = db();
    /* N279 ⑦: chụp trước | sau để Hoàn tác ngay sau Huỷ trả đúng trạng thái đã quyết (không chạy lại Duyệt). */
    const { kq, g } = chupKhac(conn, dongHuy(truoc), () => { const x = huyTrongTx(p, id, conn); chayHenNgay(); return x; });
    luuGhiDao(conn, { ...GD_HUY, id, nguoi: p.userId, ghi: g });
    return { ...kq, coTheHoanTac: true };
  }));
}
/**
 * Đợt 76a: quyết định chuyển lớp mà TVV đã báo PH thì không xoá khi đảo: dòng về "đã huỷ" như Huỷ quyết định ở lớp (`huyLenh`), lần báo còn gắn vào nó nên `giuLanDaBao` tính ra đúng việc
 * "Báo lại · Huỷ chuyển lớp". Xoá thì không còn chỗ gắn, web quên mất PH đang tin HV sang lớp nào. Chưa ai báo: gỡ hẳn như trước. Một câu đọc.
 */
function giuQuyetDinhDaBao(r: BanGhiDao, nguoi: number): BanGhiDao {
  type Muc = { k: string; bang: string; truoc: Record<string, unknown>[]; sau: Record<string, unknown>[] };
  const muc = JSON.parse(r.du_lieu) as Muc[], moi = muc.filter((m) => m.k === 'tao' && m.bang === 'lenh_chuyen_lop').flatMap((m) => m.sau);
  const daBao = new Set((db().prepare(`SELECT DISTINCT v.lenh_chuyen_id AS id FROM viec_bao_ph v JOIN viec_bao_ph_lan n ON n.viec_id = v.id AND n.ket_qua = 'da_bao' WHERE v.lenh_chuyen_id IN (${DS_JSON})`)
    .all(JSON.stringify(moi.map((l) => l.id))) as { id: number }[]).map((x) => x.id));
  if (!daBao.size) return r;
  const luc = nowIso(), giu = moi.filter((l) => daBao.has(l.id as number));
  return { ...r, du_lieu: JSON.stringify([...muc.map((m) => (m.k !== 'tao' || m.bang !== 'lenh_chuyen_lop' ? m : { ...m, truoc: m.truoc.filter((_, i) => !giu.includes(m.sau[i])), sau: m.sau.filter((l) => !giu.includes(l)) })),
    { k: 'sua', bang: 'lenh_chuyen_lop', truoc: giu.map((l) => ({ ...l, trang_thai: 'huy', huy_boi: nguoi, huy_luc: luc, ly_do_huy: null, thi_hanh_luc: null, loi: null, sua_luc: luc })), sau: giu }]) };
}
/**
 * Đợt 83c: Admin, GV đã làm, đã ghi vào việc mà quyết định chuyển lớp sinh ra thì không đảo từng dòng được (409). Quyết định còn chờ tới tuần, chưa ai sửa → huỷ bằng đường Huỷ quyết định ở Chuyển lớp:
 * phần họ đã làm giữ nguyên. Trả số quyết định và nội dung thẻ trước khi duyệt; quyết định đã chạy, đã đổi → null.
 */
function lenhConCho(conn: any, r: BanGhiDao): { lenh: number; duLieu: unknown } | null {
  const muc = JSON.parse(r.du_lieu) as { k: string; bang: string; truoc: Record<string, unknown>[]; sau: Record<string, unknown>[] }[];
  const moi = muc.filter((m) => m.k === 'tao' && m.bang === 'lenh_chuyen_lop').flatMap((m) => m.sau), the = muc.find((m) => m.k === 'sua' && m.bang === 'yeu_cau_duyet')?.truoc.find((d) => d.id === r.doi_tuong_id);
  if (moi.length !== 1 || !the) return null;
  const nay = conn.prepare('SELECT * FROM lenh_chuyen_lop WHERE id = ?').get(moi[0].id) as Record<string, unknown> | undefined;
  return nay?.trang_thai === 'cho' && Object.keys(moi[0]).every((k) => k === '__r' || nay[k] === moi[0][k]) ? { lenh: nay.id as number, duLieu: the.du_lieu } : null;
}
function huyTrongTx(p: Principal, id: number, conn: any) {
    const yc = conn.prepare('SELECT * FROM yeu_cau_duyet WHERE id = ?').get(id) as any;
    const loi = lyDoKhongHuy(yc);
    if (loi) throw yc.trang_thai === 'cho' ? conflict(loi) : badRequest(loi);   // Q-RL2c: huỷ lần hai (thẻ đã về chờ) → 409
    const meta = metaCua(yc.loai);
    /* SUA-NO-RA (LUAT-5-a): mỗi (loại, đối tượng) chỉ một thẻ chờ — có thẻ mới đang chờ thì chặn có lý do, không đảo bảng nguồn rồi vỡ chỉ mục. */
    if (conn.prepare(`SELECT 1 FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_loai = ? AND doi_tuong_id = ? AND trang_thai = 'cho' AND id != ?`)
      .get(yc.loai, yc.doi_tuong_loai, yc.doi_tuong_id, id)) {
      throw badRequest('Đã có yêu cầu mới đang chờ cho cùng việc này — xử lý yêu cầu đó, không huỷ quyết định cũ được.');
    }
    const def = dinhNghiaCua(yc.loai)!;
    /* #8: đảo xoá dòng thêm trước, trả dòng sửa sau (lộ trình / lượt mới của Duyệt chuyển lớp) — khoá ngoại kiểm lúc chốt giao dịch. */
    conn.pragma('defer_foreign_keys = ON');
    /* N279 ④: đọc TRƯỚC khi đảo — đảo gỡ việc Trao đổi với PH cùng tin "Việc mới" của nó (`donViec`). */
    const docViecMoi = yc.loai !== 'y_thuc' ? [] : (conn.prepare(`SELECT DISTINCT n.user_id AS u FROM viec_bao_ph b JOIN notifications n
        ON n.dedup_key >= 'bao-ph-moi:' || b.id || ':' AND n.dedup_key < 'bao-ph-moi:' || b.id || ';' WHERE b.measure_id = ? AND n.read_at IS NOT NULL`).all(yc.doi_tuong_id) as { u: number }[]).map((r) => r.u);
    if (def.khiHuy) {
      def.khiHuy(p, yc);
      const dongLai = def.huyThanhDong ?? null;   // N125: loại không còn bước duyệt → thẻ đóng, không về "chờ"
      const doi = conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = ?, nguoi_duyet = NULL, ly_do_tu_choi = NULL, tra_loi = NULL, ly_do_dong = ?,
          tu_duyet = 0, xu_ly_luc = ? WHERE id = ? AND trang_thai = ?`).run(dongLai ? 'tu_dong' : 'cho', dongLai, dongLai ? mocNghiepVu() : null, id, yc.trang_thai).changes as number;
      if (!doi) throw badRequest('Yêu cầu này vừa đổi. Danh sách đã được làm mới.');
    } else {
      const r = timGhiDao(conn, GD.loai, GD.bang, id);
      const chan = r ? chanDao(conn, yc, r) : null;
      /* Đợt 76a: TVV đã báo PH lần chuyển "Ngay hôm nay" → lần báo giữ nguyên, việc báo tính lại sau khi đảo (như Hoàn tác chuyển ngay). */
      const giu = r && !chan && yc.loai === 'de_xuat_chuyen_lop' ? giuLanDaBao(giuQuyetDinhDaBao(r, p.userId)) : null, d = giu?.g ?? r;
      let con: ReturnType<typeof lenhConCho> = null;
      if (d && !chan && daoDuoc(d)) {
        daoLai(conn, d, p.userId);   // thẻ (đã chụp) về `cho` cùng dòng nguồn
        giu?.sauDao();
        if ((conn.prepare('SELECT trang_thai FROM yeu_cau_duyet WHERE id = ?').get(id) as any)?.trang_thai !== 'cho') throw conflict('Yêu cầu này vừa đổi. Danh sách đã được làm mới.');
      } else if (r && !chan && yc.loai === 'de_xuat_chuyen_lop' && (con = lenhConCho(conn, r))) {
        huyLenh(p, con.lenh, null, true);
        conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ? AND dao_luc IS NULL').run(nowIso(), p.userId, r.id);
        conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'cho', nguoi_duyet = NULL, ly_do_tu_choi = NULL, tra_loi = NULL, ly_do_dong = NULL, tu_duyet = 0, xu_ly_luc = NULL, du_lieu = ? WHERE id = ?`).run(con.duLieu, id);
      } else if (def.huyThang && !(chan && def.huyThang.giuChan)) {
        /* RKC-3c (PTA 07/11): dữ liệu đã đổi sau quyết định / quyết định cũ không có bản ghi đảo → ĐI THẲNG (hỏi một câu), không chặn. */
        canXacNhan(def.huyThang.cau as Parameters<typeof canXacNhan>[0], undefined, 'Vẫn huỷ quyết định');
        def.huyThang.lam(p, yc, r);
        if (r) conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ? AND dao_luc IS NULL').run(nowIso(), p.userId, r.id);
        const doi = conn.prepare(`UPDATE yeu_cau_duyet SET trang_thai = 'cho', nguoi_duyet = NULL, ly_do_tu_choi = NULL, tra_loi = NULL, ly_do_dong = NULL,
            tu_duyet = 0, xu_ly_luc = NULL WHERE id = ? AND trang_thai = ?`).run(id, yc.trang_thai).changes as number;
        if (!doi) throw badRequest('Yêu cầu này vừa đổi. Danh sách đã được làm mới.');
      } else {
        if (!r) throw conflict('Quyết định này ghi trước khi có Hoàn tác — không huỷ được, sửa trực tiếp ở màn gốc.');
        if (chan) throw conflict(chan);
        daoLai(conn, r, p.userId);   // dòng nào đã khác → 409 nói rõ bảng, không đảo gì
      }
      def.dao?.sau?.(p, yc);
      xoaNho();   // trạng thái Ý thức / Case nhớ trong request đã cũ
    }
    /* N334: Head đã nói không thì thẻ chờ Head trả lời lại, còn hạn hay quá hạn — không ghi dấu này thì hết hạn web tự làm đúng việc vừa bị huỷ. */
    if (thuocTuDuyet(docThe(id) as any, tuDuyetTu())) conn.prepare(`UPDATE yeu_cau_duyet SET loi_tu_duyet = ? WHERE id = ? AND trang_thai = 'cho'`).run(HEAD_DA_HUY, id);
    baoHuy(conn, p, yc, def, docViecMoi);
    writeAudit({ actorUserId: p.userId, action: 'request.undo', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: meta.nhan,
      before: { trangThai: yc.trang_thai, nguoiDuyet: yc.nguoi_duyet, lyDoTuChoi: yc.ly_do_tu_choi, traLoi: yc.tra_loi, xuLyLuc: yc.xu_ly_luc },
      after: { trangThai: def.huyThanhDong ? 'tu_dong' : 'cho' } });
    return { ok: true, id, trangThai: (def.huyThanhDong ? 'tu_dong' : 'cho') as 'cho' | 'tu_dong' };
}

/**
 * N279 ⑦ (chủ SP 19/12): HOÀN TÁC HUỶ QUYẾT ĐỊNH — chỉ người vừa huỷ, trong `HOAN_TAC_PHUT` phút, khi mọi dòng còn y như lúc huỷ → thẻ, dòng nguồn, việc sinh theo và
 * chuông về đúng như trước khi huỷ; vẫn Huỷ lại được. Ai đổi tiếp (duyệt lại, sửa…) → 409.
 */
export function boHuyQuyetDinh(p: Principal, id: number) {
  return tx(() => {
    const conn = db(), yc = docThe(id), g = timGhiDao(conn, GD_HUY.loai, GD_HUY.bang, id);
    kiemDuyetThe(p, yc);
    if (g && g.nguoi !== p.userId) throw forbidden('Chỉ người vừa huỷ mới hoàn tác được.');
    if (!g) throw conflict('Yêu cầu này không có lần huỷ quyết định nào để hoàn tác.');
    if (Date.now() - Date.parse(g.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Đã quá lâu sau khi huỷ — duyệt lại nếu vẫn cần.');
    conn.pragma('defer_foreign_keys = ON');   // chèn lại dòng con trước dòng cha
    daoLai(conn, g, p.userId);
    const sau = docThe(id);
    writeAudit({ actorUserId: p.userId, action: 'request.undo_undo', entityType: 'yeu_cau_duyet', entityId: id, entityLabel: metaCua(sau.loai).nhan,
      before: { trangThai: yc.trang_thai }, after: { trangThai: sau.trang_thai } });
    xoaNho();
    return { ok: true, id, trangThai: sau.trang_thai };
  });
}
