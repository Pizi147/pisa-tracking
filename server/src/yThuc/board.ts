import { db, theoLo } from '../db.ts';
import {
  NHOM_EM, PERMISSIONS, XU_LY_STATUS_LABEL, bacCuaLoai, bacHienTai, bacKeTiep, hanBaoPhHieuLuc, kindCuaBac, nhanLoaiXuLy, tenLanXuLy, KHONG_NANG_SQL, TEN_LAN_SQL, laDongLs, quaHanBaoPh, viPhamDangCho, soTenVi, ngayTheoGioVN,
  type NhomEm, type TrangThaiVp, soTenViet } from '../../../shared/domain/index.ts';
import { VAI_PHIA_TVV, boVaiCx, can, duyetYThuc, lopDayDu, napTruocPhamVi, type Principal } from '../permissions.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import { gioHanLo } from '../worklist/hanGio.ts';
import { notFound } from '../util.ts';
import { khoiPhucDuoc, requireViewClass } from './access.ts';
import { khoiPhucRutDuoc } from './khoiPhucRut.ts';
import { daVaoLan, docTrangThai, emCuaLop, ghiDanhLop, trangThaiYThuc, type EmYThuc } from './trangThai.ts';
import { violationsOfStudents } from './violations.ts';
import { LY_DO_NHAC_ROI_SQL, SUA_LA_GVCN_SQL, nhanChoSua, coTheGhi, coTheSuaHan, nhanTrangThaiBaoPh } from './baoPhTvv.ts';
import { khoangTamDung } from '../students/tamDung.ts';
import { dongTinhHinh, emHoiQuyen, tinhHinhCuaEm, type TinhHinhView } from './tinhHinh.ts';

/**
 * TAB Ý THỨC CỦA LỚP — HAI KHUNG (mockup M6, K2-38, PR-YT4).
 *
 *   Khung trái "Xử lý": em ĐANG HỌC ở lớp, mỗi em đúng MỘT nhóm (`nhomEm`): Quá hạn › Bắt buộc xử lý › Chờ QL duyệt › Mới, chưa ghi nhận
 *   › Đã xử lý (7 ngày). Nhóm rỗng thì giao diện không vẽ.
 *   Khung phải "Vi phạm": dòng thời gian cả lớp (vi phạm + lần xử lý, mới nhất trước, có tên em). Chọn em → giao diện gọi
 *   `/students/:id/y-thuc` (thang + vi phạm của riêng em).
 *
 * Mọi nhãn, hạn, nhóm đọc từ `trangThaiYThuc()` — không đếm riêng. Vấn đề Ý thức đi theo em sang lớp mới (chủ sản phẩm 21/09).
 */

export type DongEm = {
  studentId: number; ten: string; maHv: string;
  bac: number; bacNhan: string | null;
  keTiep: { kind: string; nhan: string };
  /** Vi phạm chưa nằm trong lần xử lý nào (Mới · Đã ghi nhận · Cần xử lý · Quá hạn). */
  soMo: number; soBatBuoc: number; soMoi: number;
  han: string | null; hanXem: string | null; quaHanNgay: number | null;
  /** Nhóm Mới: số ngày từ ngày ghi vi phạm Mới cũ nhất (đổi tone khi ≥ 4 ngày). */
  moiTuoi: number | null;
  deXuat: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet'; han: string | null } | null;
  xuLyGanNhat: { id: number; nhan: string; ngay: string } | null;
  /** PR-UXF-b (VN26): Quản lý ĐÃ TỪ CHỐI đề xuất mà vi phạm còn mở của em đi kèm — em về "bắt buộc xử lý" vì lý do này, không phải vì ≥ 3 vi phạm / 2 tuần. */
  tuChoi: { id: number; nhan: string } | null;
  /**
   * UI-Y-THUC-LOP (mockup V5 `lop-y-thuc-*`, brief 22/10 mục 10) — bốn khối nghĩa của một hàng em:
   *  · `viPhamCho`: vi phạm còn chờ (Mới · Cần xử lý · Quá hạn), cũ nhất trước. Chỉ `bangYThucLop` điền (một câu cho cả lớp).
   *  · `thuHoi`: lần xử lý đang xin thu hồi (`cho`, chờ QL) hoặc lần đã thu hồi mới hơn lần xử lý gần nhất (luật 5 — giữ dòng, lịch sử).
   *  · `baoPh`: việc Trao đổi với PH mới nhất của em (TVV) — trạng thái đọc cùng tên với panel (`nhanTrangThaiBaoPh`).
   */
  viPhamCho: { id: number; ngay: string; ten: string; trangThai: TrangThaiVp; /** GD-19: được yêu cầu xử lý (chưa "Không xử lý") — người ghi. */ yeuCau?: string | null; /** Đợt 40b: người ghi đề xuất nâng bậc. */ deXuatNangBac?: true }[];
  thuHoi: { id: number; nhan: string; cho: boolean } | null;
  /** UI-2: `daChinh` = hạn đã sửa (mockup K1 "hạn 10/11 · đã chỉnh"). */
  baoPh: { id: number; nhan: string; han: string; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string; quaHan: boolean; ngayXong: string | null; coTheGhi: boolean; daChinh: boolean } | null;
  /** UI-2 (mockup K1): TVV của em dưới tên — chỉ `bangYThucLop` điền (cùng câu đọc tên em). */
  tvv: string | null;
  /** G3-14: người xem GIỮ việc Trao đổi với PH của em (TVV của em; em chưa có TVV → QL) — chỉ bảng lớp. */
  giuBaoPh?: boolean;
};

export type DongThoiGianYt =
  | { loai: 'vi-pham'; id: number; studentId: number; ten: string; ngay: string; nhom: string; category: string; mon: string | null; /** N82 */ skills: string[]; categories: string[];
      /** PR-LUI-a1: dòng chính = ô `Vi phạm` (ngắn); mô tả đầy đủ chỉ hiện khi mở dòng (`ChiTietViPham`). */
      viPham: string; trangThai: TrangThaiVp; nhanTrangThai: string; han: string | null; nguoiGhi: string | null; /** Đợt 40b: bộ lọc "Tôi ghi". */ nguoiGhiId: number;
      /** Đợt 40b (N504): đang bị trả lại, chờ GV sửa. */ traLai?: { lyDo: string; nguoi: string | null };
      /** UI-2 (mockup K6 "Ai · lúc nào" của dòng Đã xem). */
      xemBoi: string | null; xemLuc: string | null; trongChuoi?: boolean; /** v31: số tệp đính kèm (📎). */ soTep?: number;
      /** N126 ㉖b / ⑤: mã lớp lúc ghi — CHỈ ở dòng ngoài chuỗi khi `danhDauChuoi` (nhãn "lớp cũ" dưới ngày, dòng mờ). */ lopCu?: string;
      /** LG-12 / GD-19: "Không xử lý" (ngày, lý do, người) — dòng Lịch sử ghi trạng thái + lý do. */
      khongXuLy?: { luc: string; lyDo: string; boiName: string | null } | null;
      /** Y-THUC-V2 (mockup 11/11): mã môn (chip) + mô tả cắt ngắn cho hộp rê — từ chính câu đã đọc, không thêm câu. */
      skill: string | null; moTa: string;
      /** TINH-HINH: "Chỉ nhắc nhở" — ngoài luật, không việc (dòng "Nhắc nhở"). N125: `rutLuc` = máy rút (GV không phản hồi trả lại). */
      chiNhac?: boolean; rutLuc?: string; /** Đợt 40b: người xem khôi phục được vi phạm máy rút. */ coTheKhoiPhuc?: true; /** N301: việc Trao đổi với PH của nhắc nhở (TVV); không có = chưa vào việc / đã rời việc. `ngay` = ngày đã báo PH. */ nhacPh?: { trangThai: 'mo' | 'xong' | 'bo'; ngay: string | null }; /** PR-D: `viPhamDangCho` — dòng ở "Vi phạm đang chờ", không ở Lịch sử. */ dangCho?: true; /** Đợt 40b. */ deXuatNangBac?: true }
  | { loai: 'xu-ly'; id: number; studentId: number; ten: string; ngay: string; nhan: string; kind: string; status: string;
      statusLabel: string; soViPham: number; nguoi: string | null; soTep: number;
      tenViPham: string[]; baoPh: BaoPhLan | null;
      /** G3-14 (YT-BAO-PH): lần ĐÃ THU HỒI — việc "Báo lại PH" của TVV (`viec_bao_ph.bao_lai_cua`); `baoPh` giữ việc gốc (lịch sử). */
      baoLai?: BaoPhLan | null;
      /** Y-THUC-V2: vi phạm của lần (một lần = một khối dòng). */
      viPhamIds: number[];
      /** PR-D: `viPhamDangCho` · `hopMo`: lần còn phần Meeting chưa xong (N282). */ dangCho?: true; hopMo?: true;
      /** N300: người xem Khôi phục được lần đã thu hồi ngay tại dòng (`khoiPhucDuoc`). */ coTheKhoiPhuc?: true;
      /** N298 ⑤: kết quả họp của lần — chỉ khi đã họp và người xem thấy Ý thức HV (BPXL không). */ ketQuaHop?: { ngay: string | null; noiDung: string; nguoi: string | null };
      /** UI-2 (`danhDauChuoi`): dòng thuộc lộ trình hiện tại của em — tab lớp đổi phạm vi Lộ trình | Cả lịch sử tại trình duyệt, không đọc lại. */
      trongChuoi?: boolean };

/**
 * Y-THUC-V2 (chủ SP 11/11 — GV đọc được kết quả Trao đổi với PH): việc Trao đổi với PH CỦA ĐÚNG LẦN xử lý (`measure_id`), đọc trong câu phụ sẵn có của dòng thời gian.
 * `lan` = lần ghi mới nhất của TVV (kết quả · ngày · nội dung); `ngay` = ngày "Đã báo PH" mới nhất. Mọi lần ghi: `GET /y-thuc/bao-ph/:id` khi người dùng mở.
 */
export type BaoPhLan = {
  id: number; trangThai: 'mo' | 'xong' | 'bo'; ngay: string | null; han: string; quaHan: boolean; daChinh: boolean; coTheGhi: boolean;
  /** G3-20: người xem sửa hạn được (TVV · GVCN lớp em · QL — `coTheSuaHan`) — nút "Sửa hạn" cạnh hạn, không giấu sau "Xem đủ". */ coTheSuaHan: boolean;
  soLan: number; lan: { ketQua: string; ngay: string; noiDung: string | null } | null;
  /** TL-1 (N61): có yêu cầu trả lại đang mở — "Chờ GV sửa", hạn tạm dừng (không quá hạn). Chỉ có khi đúng. */ choGvSua?: true;
};

export type BangYThucLop = {
  classId: number; classCode: string; homNay: string;
  canManage: boolean; canRecord: boolean;
  nhom: Record<NhomEm, DongEm[]>;
  dongThoiGian: DongThoiGianYt[];
  /** UI-Y-THUC-LOP: em không còn việc Ý thức nào (nhóm rỗng) nhưng TVV chưa báo PH xong — hàng "Chờ TVV báo PH". */
  choBaoPh: DongEm[];
  /** UI-2 (mockup K4): em không còn việc Ý thức nào nhưng có lần xử lý đang xin thu hồi (chờ QL) — vào nhóm "Chờ QL duyệt". */
  choThuHoi: DongEm[];
  /** UI-2 (mockup K4): người xem duyệt được yêu cầu của lớp (Duyệt / Từ chối tại chỗ). */
  coTheDuyet: boolean;
  /** UI-2 (mockup K4): GVCN của lớp — dòng dưới tên em ở nhóm Chờ QL duyệt (QL biết ai đề xuất / xin thu hồi). */
  gvcn: string | null;
  /** G3-14: người xem là GVCN của lớp. */
  laGvcn: boolean;
  /**
   * YT-a (mockup `thiet-ke/v19/y-thuc.html`): MỌI em của lớp (theo tên) — `soLs` = số dòng lịch sử (Đã xem / Đã xử lý / Đã thu hồi, mọi lộ trình).
   * Lấy từ dữ liệu đã đọc (không thêm câu). `catLs`: `dongThoiGian` bị cắt ở 150 dòng → em thiếu dòng thì web đọc `/students/:id/y-thuc` khi bấm.
   */
  emLop: EmLop[];
  catLs: boolean;
  /** TINH-HINH: tình hình học tập hai chiều GV ↔ TVV của các em đang học (mới nhất trước) — một câu. */
  tinhHinh: TinhHinhView[]; /** PR-D: lượt SOS chưa xong của HV lớp. */ sosMo: { hv: number; luot: number }[];
  /** TINH-HINH: nút "Báo tình hình" (GV dạy lớp / QL — quyền ghi vi phạm) · "Hỏi tình hình" (TVV / QL). Máy chủ kiểm lại từng em. */
  coTheBao: boolean; coTheHoi: boolean;
  /** N71, N550: lớp đã kết thúc — HV từng học, chỉ xem. */ daKetThuc?: true;
};
/** `bac` / `bacNhan` cùng `trangThaiYThuc` với thang (`/students/:id/y-thuc`) — mốc dưới tên em = `nhanMocViPham(bac)` (chủ SP 12/11). */
export type EmLop = { studentId: number; ten: string; bac: number; bacNhan: string | null; /** Tên bậc kế, theo thang của HV (N568). */ bacKe: string; tvv: string | null; soLs: number };

const DONG_THOI_GIAN_TOI_DA = 150;
/** Mốc giờ → ngày theo giờ Việt Nam (0h–7h sáng không lùi một hôm). */
const ngayVn = (s: string) => ngayTheoGioVN(s) ?? s.slice(0, 10);
const ngayCach = (tu: string, den: string) => Math.round((Date.parse(`${den}T00:00:00Z`) - Date.parse(`${tu.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

export function dongEm(em: EmYThuc, ten: string, maHv: string, homNay: string): DongEm {
  const viPham = [...em.viPham.entries()];
  const moiNgay = em.dsViPham.filter((v) => { const t = em.viPham.get(v.id); return t?.t === 'moi' || t?.lyDoQuaHan === 'xem'; })
    .map((v) => v.reportedOn).sort()[0] ?? null;
  const xong = em.xuLy.filter((m) => m.status === 'done' && m.performedOn).sort((a, b) => (b.performedOn ?? '').localeCompare(a.performedOn ?? ''))[0];
  const dangMo = new Set(viPham.filter(([, t]) => t.t !== 'da_xu_ly').map(([id]) => id));
  const thuHoi = em.thuHoi.slice().sort((a, b) => (b.quyetLuc ?? b.createdAt).localeCompare(a.quyetLuc ?? a.createdAt))[0];
  const tuChoi = em.xuLy.filter((m) => m.status === 'tu_choi' && m.violationIds.some((id) => dangMo.has(id)))
    .sort((a, b) => (b.quyetLuc ?? b.createdAt).localeCompare(a.quyetLuc ?? a.createdAt) || b.id - a.id)[0];   // N279 ⑤: mốc quyết chỉ có ngày — cùng ngày lấy lần sau
  return {
    studentId: em.studentId, ten, maHv, bac: em.bac, bacNhan: em.bac > 0 ? nhanLoaiXuLy(kindCuaBac(em.bac, em.rf)) : null,
    keTiep: { kind: em.keTiep.kind, nhan: nhanLoaiXuLy(em.keTiep.kind) },
    soMo: viPham.filter(([, t]) => !t.dung && (t.t === 'moi' || t.t === 'da_ghi_nhan' || t.t === 'can_xu_ly' || t.t === 'qua_han')).length,   // Lưu trữ (26/11): bỏ vi phạm Dừng
    soBatBuoc: em.soBatBuoc, soMoi: em.soMoi, han: em.han, hanXem: em.hanXem,
    quaHanNgay: Math.max(0, ...viPham.map(([, t]) => t.quaHanNgay ?? 0)) || null,
    moiTuoi: moiNgay ? ngayCach(moiNgay, homNay) : null,
    deXuat: em.deXuat ? { id: em.deXuat.id, nhan: nhanLoaiXuLy(em.deXuat.kind, em.deXuat.customName), status: em.deXuat.status, han: em.deXuat.han } : null,
    xuLyGanNhat: xong ? { id: xong.id, nhan: nhanLoaiXuLy(xong.kind, xong.customName), ngay: xong.performedOn! } : null,
    tuChoi: tuChoi ? { id: tuChoi.id, nhan: nhanLoaiXuLy(tuChoi.kind, tuChoi.customName) } : null,
    viPhamCho: [], tvv: null,
    thuHoi: thuHoi && (!xong || ngayVn(thuHoi.quyetLuc ?? thuHoi.createdAt) >= xong.performedOn!)
      ? { id: thuHoi.id, nhan: nhanLoaiXuLy(thuHoi.kind, thuHoi.customName), cho: false } : null,
    baoPh: null,
  };
}

/** Một dòng có thuộc lộ trình đang tính của em / có hiện trong dòng thời gian không. */
const xetChuoi = (trang: Map<number, EmYThuc>, o: TuyChonDong) => {
  const laTrongChuoi = (sid: number, cycleId: number | null) => {
    const em = trang.get(sid);
    return !em || !em.chuoi.length || (cycleId != null && em.chuoi.includes(cycleId));
  };
  return { laTrongChuoi, trongChuoi: (sid: number, cycleId: number | null) => laTrongChuoi(sid, cycleId) || (!o.chiTrongChuoi && (cycleId == null || !!o.giuLoTrinhCu)) };
};
/** Lần xử lý (cả đã thu hồi) hiện trong dòng thời gian. */
const lanHien = (emIds: readonly number[], trang: Map<number, EmYThuc>, o: TuyChonDong) => {
  const { trongChuoi } = xetChuoi(trang, o);
  return emIds.flatMap((sid) => { const em = trang.get(sid); return [...(em?.xuLy ?? []), ...(em?.thuHoi ?? [])].filter((m) => trongChuoi(sid, m.cycleId)).map((m) => ({ sid, m })); });
};
function tenCacEm(emIds: readonly number[]): Map<number, string> {
  const ten = new Map<number, string>();
  for (let i = 0; i < emIds.length; i += 400) {
    const lo = emIds.slice(i, i + 400);
    for (const r of db().prepare(`SELECT id, full_name FROM students WHERE id IN (${lo.map(() => '?').join(',')})`).all(...lo) as any[]) ten.set(r.id, r.full_name);
  }
  return ten;
}
/** Phần kèm của mỗi lần xử lý (người làm, tệp, họp, xin thu hồi, việc Trao đổi với PH). */
function phuCuaLan(mIds: readonly number[]): any[] {
  const ra: any[] = [];
  for (let i = 0; i < mIds.length; i += 400) {
    const lo = mIds.slice(i, i + 400);
    ra.push(...db().prepare(
      `SELECT m.id, ${KHONG_NANG_SQL('m')} AS khong_nang, m.created_by AS lap, m.status = 'thu_hoi' AS th, COALESCE(m.performer_name, pu.full_name) AS nguoi,
              (SELECT COUNT(*) FROM attachments a WHERE a.owner_type = 'discipline_measure' AND a.owner_id = m.id) AS so_tep,
              EXISTS (SELECT 1 FROM meeting_phan mp WHERE mp.xu_ly_id = m.id AND mp.trang_thai = 'mo') AS hop_mo,
              (SELECT json_object('ngay', COALESCE(mp.ngay_gio, (SELECT x.ngay_gio FROM meeting_phan x WHERE x.xu_ly_id = m.id AND x.phan = 'xep_lich' AND x.trang_thai = 'xong' ORDER BY x.id DESC LIMIT 1)),
                 'noiDung', mp.ket_qua, 'nguoi', (SELECT u.full_name FROM users u WHERE u.id = mp.xong_boi)) FROM meeting_phan mp
                 WHERE mp.xu_ly_id = m.id AND mp.phan = 'ket_qua' AND mp.trang_thai = 'xong' AND TRIM(COALESCE(mp.ket_qua, '')) <> '' ORDER BY mp.id DESC LIMIT 1) AS hop_kq,
              EXISTS (SELECT 1 FROM yeu_cau_duyet y WHERE y.loai = 'thu_hoi_y_thuc' AND y.trang_thai = 'cho' AND y.doi_tuong_id = m.id) AS xin,
              CASE WHEN m.status = 'thu_hoi' THEN (SELECT json_object('lop', v.class_id, 'han', (SELECT MIN(w.han_xu_ly) FROM measure_violations mw JOIN violations w ON w.id = mw.violation_id WHERE mw.measure_id = m.id))
                 FROM measure_violations mv JOIN violations v ON v.id = mv.violation_id WHERE mv.measure_id = m.id AND v.class_id IS NOT NULL ORDER BY v.id LIMIT 1) END AS th_dot,
              CASE WHEN m.status = 'thu_hoi' THEN (SELECT x.phu_trach_id FROM viec_xu_ly x WHERE x.id = m.student_id AND x.trang_thai IN ('mo', 'xong')) END AS th_giu,
              b.id AS bp_id, b.trang_thai AS bp_tt, b.han AS bp_han, b.han_chon AS bp_han_chon, (SELECT h.mac_dinh FROM viec_han_lan h WHERE h.loai = 'bao_ph' AND h.viec_id = b.id AND b.han_chon IS NOT NULL ORDER BY h.id DESC LIMIT 1) AS bp_han_lan, b.tra_lai_id AS bp_cho, b.phu_trach_id AS bp_pt, b.giao_boi AS bp_gb, m.student_id, s.consultant_user_id,
              (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id AND l.ket_qua = 'da_bao') AS bp_ngay,
              (SELECT COUNT(*) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id) AS bp_so,
              (SELECT json_object('k', l.ket_qua, 'n', l.ngay, 'g', l.ghi_chu) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id ORDER BY l.id DESC LIMIT 1) AS bp_lan
         FROM discipline_measures m LEFT JOIN users pu ON pu.id = m.performed_by LEFT JOIN viec_bao_ph b ON b.measure_id = m.id
         LEFT JOIN students s ON s.id = m.student_id WHERE m.id IN (${lo.map(() => '?').join(',')})`,
    ).all(...lo));
  }
  return ra;
}
/** Việc "Báo lại PH" của các lần đã thu hồi. */
function baoLaiCuaLan(xuLy: ReturnType<typeof lanHien>): any[] {
  const thIds = xuLy.filter((x) => x.m.status === 'thu_hoi').map((x) => x.m.id), ra: any[] = [];
  for (let i = 0; i < thIds.length; i += 400) {
    const lo = thIds.slice(i, i + 400);
    ra.push(...db().prepare(
      `SELECT v.bao_lai_cua AS id, v.id AS bp_id, v.trang_thai AS bp_tt, v.han AS bp_han, v.han_chon AS bp_han_chon, (SELECT h.mac_dinh FROM viec_han_lan h WHERE h.loai = 'bao_ph' AND h.viec_id = v.id AND v.han_chon IS NOT NULL ORDER BY h.id DESC LIMIT 1) AS bp_han_lan, v.tra_lai_id AS bp_cho, v.phu_trach_id AS bp_pt, v.giao_boi AS bp_gb, v.student_id, s.consultant_user_id,
              (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao') AS bp_ngay,
              (SELECT COUNT(*) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id) AS bp_so,
              (SELECT json_object('k', l.ket_qua, 'n', l.ngay, 'g', l.ghi_chu) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id ORDER BY l.id DESC LIMIT 1) AS bp_lan
         FROM viec_bao_ph v JOIN students s ON s.id = v.student_id WHERE v.bao_lai_cua IN (${lo.map(() => '?').join(',')}) AND v.vi_pham_them IS NULL ORDER BY v.id`,   // N159: việc Báo PH bổ sung không phải Báo lại PH
    ).all(...lo));
  }
  return ra;
}
/** Dòng việc Trao đổi với PH đại diện của mỗi em (`baoPhMoiNhat`). */
function dongBaoPhMoi(ids: readonly number[]): any[] {
  const ra: any[] = [];
  theoLo(ids, (lo, ph) => {
    ra.push(...db().prepare(
      `SELECT v.id, v.student_id, v.nhan, v.han, v.han_chon, CASE WHEN v.tra_lai_id IS NOT NULL THEN ${SUA_LA_GVCN_SQL('v.tra_lai_id', 'v.student_id')} END AS sua_gvcn, (SELECT h.mac_dinh FROM viec_han_lan h WHERE h.loai = 'bao_ph' AND h.viec_id = v.id AND v.han_chon IS NOT NULL ORDER BY h.id DESC LIMIT 1) AS han_lan, v.trang_thai, v.tra_lai_id, v.phu_trach_id, s.consultant_user_id, m.kind AS m_kind, ${TEN_LAN_SQL('m')} AS m_custom,
              (SELECT COUNT(*) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id) AS so_lan,
              (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao') AS ngay_xong   -- rà 25/11 PR 2: lần "đã báo" ĐẦU như sổ đúng hạn
         FROM viec_bao_ph v JOIN students s ON s.id = v.student_id LEFT JOIN discipline_measures m ON m.id = v.measure_id
        WHERE v.id IN (SELECT COALESCE(MIN(CASE WHEN trang_thai = 'mo' THEN id END), MAX(id)) FROM viec_bao_ph WHERE student_id IN (${ph}) AND phoi_hop_id IS NULL AND tinh_hinh_id IS NULL AND lenh_chuyen_id IS NULL AND nhac_nho_id IS NULL GROUP BY student_id)`   /* PHOI-HOP-V2: việc TVV sau Meeting CX không phải Trao đổi với PH về ý thức */,
    ).all(...lo));
  });
  return ra;
}

/**
 * Dòng thời gian trộn (vi phạm + lần xử lý, mới nhất trước) của các em — dùng chung tab lớp (cả lớp) và tab HV (một em).
 * `chiTrongChuoi`: chỉ vi phạm / lần xử lý thuộc chuỗi thang hiện tại của em (phạm vi mặc định của tab HV).
 * `danhDauChuoi` (UI-2, tab lớp): không lọc — ghi `trongChuoi` từng dòng để trình duyệt đổi phạm vi không cần request mới.
 * N304: dòng của lộ trình cũ (có lộ trình, ngoài chuỗi) không hiện; `giuLoTrinhCu` (lớp đã kết thúc) giữ. Dòng không gắn lộ trình (dữ liệu cũ) vẫn hiện mờ.
 */
type TuyChonDong = { /** Lớp đã kết thúc: chỉ vi phạm ghi ở lớp này và lần xử lý của chúng. */ chiLop?: number; chiTrongChuoi?: boolean; danhDauChuoi?: boolean; giuLoTrinhCu?: boolean; p?: Principal; homNay?: string; kqHop?: boolean };
export function dongThoiGian(emIds: readonly number[], trang: Map<number, EmYThuc>, o: TuyChonDong = {}): DongThoiGianYt[] {
  if (!emIds.length) return [];
  const conn = db();
  const ten = tenCacEm(emIds);
  const { laTrongChuoi, trongChuoi } = xetChuoi(trang, o);
  const dau = (sid: number, cycleId: number | null) => (o.danhDauChuoi ? { trongChuoi: laTrongChuoi(sid, cycleId) } : {});
  /* N126 ⑤: dòng ngoài chuỗi mang mã lớp lúc ghi (đã có trong `violationsOfStudents`, không thêm câu). */
  const lopCu = (v: { studentId: number; cycleId: number | null; classCode: string | null }) => (o.danhDauChuoi && v.classCode && !laTrongChuoi(v.studentId, v.cycleId) ? { lopCu: v.classCode } : {});
  const out: DongThoiGianYt[] = [];
  /* PR-F: nhắc nhở đã vào một lần còn hiệu lực → như vi phạm của lần: chỉ hiện ở dòng của lần, không ở Chờ / Lịch sử. */
  const nhacVaoLan = new Map(emIds.flatMap((sid) => [...daVaoLan(trang.get(sid))]));
  const tenVp = new Map<number, string>();   // UI-3 (mockup K6): tên vi phạm của mỗi lần xử lý — từ chính danh sách đã đọc, không thêm câu
  const ngayGhi = new Map<number, string>();
  const dsVp = violationsOfStudents(emIds);
  if (o.p) napTruocPhamVi(dsVp.filter((v) => v.rutLuc).map((v) => v.studentId));   // Đợt 40b: cờ `coTheKhoiPhuc` hỏi quyền từng HV
  for (const v of dsVp) {
    tenVp.set(v.id, v.ten); ngayGhi.set(v.id, v.reportedOn);
    if (!trongChuoi(v.studentId, v.cycleId) || (o.chiLop && v.classId !== o.chiLop)) continue;
    out.push({
      loai: 'vi-pham', id: v.id, studentId: v.studentId, ten: v.studentName, ngay: v.occurredOn, nhom: v.categoryLabel, category: v.category, categories: v.categories,
      mon: v.skillLabel, viPham: v.ten, trangThai: (v.chiNhac && nhacVaoLan.get(v.id)) || v.trangThai, nhanTrangThai: v.nhanTrangThai, han: v.han, nguoiGhi: v.reportedByName, nguoiGhiId: v.reportedBy,
      xemBoi: v.ghiNhanBoiName, xemLuc: v.ghiNhanLuc, ...dau(v.studentId, v.cycleId), ...lopCu(v),
      skill: v.skill, skills: v.skills, moTa: (v.moTa ?? '').slice(0, 240), ...(v.chiNhac ? { chiNhac: true } : {}), ...(v.rutLuc ? { rutLuc: v.rutLuc } : {}),
      ...(v.rutLuc && o.p && khoiPhucRutDuoc(o.p, { student_id: v.studentId, reported_by: v.reportedBy, cycle_id: v.cycleId, rut_luc: v.rutLuc }) ? { coTheKhoiPhuc: true as const } : {}), ...(v.khongXuLy ? { khongXuLy: v.khongXuLy } : {}), ...((v as any).dung ? { dung: true } : {}), ...(v.deXuatNangBac ? { deXuatNangBac: true } : {}),
    });
  }
  /* v31 a1: 📎 cạnh vi phạm có tệp — MỘT câu đếm theo lô (chỉ khi có vi phạm). */
  const vpIds = out.map((x) => x.id);
  if (vpIds.length) {
    const soTep = new Map((conn.prepare(`SELECT owner_id AS id, COUNT(*) AS n FROM attachments WHERE owner_type = 'violation' AND owner_id IN (SELECT value FROM json_each(?)) GROUP BY owner_id`)
      .all(JSON.stringify(vpIds)) as { id: number; n: number }[]).map((r) => [r.id, r.n]));
    for (const x of out) if (x.loai === 'vi-pham' && soTep.get(x.id)) x.soTep = soTep.get(x.id);
  }
  /* N301: nhắc nhở đang ở / đã qua việc Trao đổi với PH — MỘT câu, chỉ khi có nhắc nhở. Hàng máy đưa ra khỏi việc (vào lần xử lý, thu hồi, lộ trình mới) không tính. */
  const nhac = out.flatMap((x) => (x.loai === 'vi-pham' && x.chiNhac && !x.rutLuc && !nhacVaoLan.has(x.id) ? [x] : []));
  if (nhac.length) {
    const viec = new Map((conn.prepare(`SELECT b.nhac_nho_id AS id, b.trang_thai AS tt, (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = b.id AND l.ket_qua = 'da_bao') AS ngay
        FROM viec_bao_ph b WHERE b.nhac_nho_id IN (SELECT value FROM json_each(?)) AND (b.trang_thai != 'bo' OR b.bo_ly_do NOT IN (${LY_DO_NHAC_ROI_SQL}))`)
      .all(JSON.stringify(nhac.map((x) => x.id))) as { id: number; tt: 'mo' | 'xong' | 'bo'; ngay: string | null }[]).map((r) => [r.id, r]));
    for (const x of nhac) { const b = viec.get(x.id); if (b) x.nhacPh = { trangThai: b.tt, ngay: b.ngay }; }
  }
  /* LUAT-5: lần "Đã thu hồi" vẫn hiện (giữ dòng + lịch sử) — chỉ ở đây, không vào số nào. */
  const cuaLop = new Set(vpIds), xuLy = lanHien(emIds, trang, o).filter((x) => !o.chiLop || x.m.violationIds.some((id) => cuaLop.has(id)));
  const phu = new Map<number, { nguoi: string | null; khongNang: boolean; soTep: number; hopMo?: boolean; hopKq?: string | null; xin?: boolean; baoPh: BaoPhLan | null; baoLai?: BaoPhLan | null }>();
  const homNay = o.homNay ?? demoToday();
  const bp: any[] = [], thuHoi: Parameters<typeof khoiPhucDuoc>[1][number][] = [];
  for (const r of phuCuaLan(xuLy.map((x) => x.m.id))) {
    phu.set(r.id, { nguoi: r.nguoi ?? null, khongNang: !!r.khong_nang, soTep: r.so_tep, hopMo: !!r.hop_mo, hopKq: r.hop_kq, xin: !!r.xin, baoPh: null }); if (r.bp_id) bp.push(r);
      if (r.th) thuHoi.push({ id: r.id, student_id: r.student_id, created_by: r.lap, giuXl: r.th_giu ?? null, ...(r.th_dot ? JSON.parse(r.th_dot) : { lop: null, han: null }) });
  }
  /* G3-14: việc "Báo lại PH" của các lần đã thu hồi — MỘT câu (chỉ mục bao_lai_cua), chỉ khi lớp có lần thu hồi. */
  for (const r of baoLaiCuaLan(xuLy)) bp.push({ ...r, laBaoLai: true });
  /* Hạn hiệu lực trừ Tạm dừng — chỉ đọc khi có việc đang mở (một câu cho các em đó). */
  const mo = bp.filter((r) => r.bp_tt === 'mo');
  const khoang = mo.length ? khoangTamDung(mo.map((r) => r.student_id)) : {};
  const gioHan = gioHanLo();
  for (const r of bp) {
    const han = r.bp_tt === 'mo' ? hanBaoPhHieuLuc(r.bp_han, 'vi_pham', khoang[r.student_id], r.bp_han_chon) : (r.bp_han_chon ?? r.bp_han);
    const lan = r.bp_lan ? JSON.parse(r.bp_lan) : null;
    phu.get(r.id)![r.laBaoLai ? 'baoLai' : 'baoPh'] = {
      id: r.bp_id, trangThai: r.bp_tt, ngay: r.bp_ngay ?? null, han, quaHan: r.bp_tt === 'mo' && quaHanBaoPh(han, homNay, r.bp_cho, gioHan('bao_ph', r.bp_id, han), gioNay()), daChinh: r.bp_han_chon != null && r.bp_han_lan !== 2,   /* TL-2: hạn máy tính lại (mac_dinh 2) không là "đã chỉnh" */ ...(r.bp_cho ? { choGvSua: true as const } : {}),
      /* Rà 25/11 PR 2 (N58, N64): người được giao / người giao có nút như ở Công việc — đọc `phu_trach_id`, `giao_boi` cùng câu. */
      coTheGhi: r.bp_tt === 'mo' && !!o.p && coTheGhi(o.p, { consultant_user_id: r.consultant_user_id ?? null, student_id: r.student_id, phu_trach_id: r.bp_pt }),
      coTheSuaHan: r.bp_tt === 'mo' && !!o.p && coTheSuaHan(o.p, { consultant_user_id: r.consultant_user_id ?? null, student_id: r.student_id, phu_trach_id: r.bp_pt, giao_boi: r.bp_gb }),
      soLan: r.bp_so, lan: lan ? { ketQua: lan.k, ngay: lan.n, noiDung: lan.g ?? null } : null,
    };
  }
  const khoiPhuc = o.p ? khoiPhucDuoc(o.p, thuHoi) : new Set<number>();
  for (const { sid, m } of xuLy) {
    out.push({
      loai: 'xu-ly', id: m.id, studentId: sid, ten: ten.get(sid) ?? '', ngay: ngayVn(m.performedOn ?? m.quyetLuc ?? m.createdAt),
      nhan: tenLanXuLy(m.kind, m.customName, phu.get(m.id)?.khongNang), kind: m.kind, status: m.status,
      statusLabel: (XU_LY_STATUS_LABEL as Record<string, string>)[m.status] ?? m.status,
      soViPham: m.violationIds.length, nguoi: phu.get(m.id)?.nguoi ?? null, soTep: phu.get(m.id)?.soTep ?? 0,
      tenViPham: m.violationIds.map((id) => tenVp.get(id)).filter((x): x is string => !!x), baoPh: phu.get(m.id)?.baoPh ?? null, ...(m.status === 'thu_hoi' ? { baoLai: phu.get(m.id)?.baoLai ?? null } : {}), viPhamIds: m.violationIds, ...(phu.get(m.id)?.hopMo ? { hopMo: true as const } : {}),
      ...(o.kqHop && phu.get(m.id)?.hopKq ? { ketQuaHop: JSON.parse(phu.get(m.id)!.hopKq!) } : {}),
      ...(khoiPhuc.has(m.id) ? { coTheKhoiPhuc: true as const } : {}), ...dau(sid, m.cycleId),
    });
  }
  for (const x of out) if (viPhamDangCho(x.loai === 'vi-pham' ? { ...x, ngayGhi: ngayGhi.get(x.id) } : x, homNay) || (x.loai === 'xu-ly' && phu.get(x.id)?.xin)) x.dangCho = true;   // lần đang xin thu hồi: chờ Head
  /* Đợt 40b (N504): vi phạm đang bị trả lại nằm ở tầng Đang chờ, ghi người trả + lý do — một câu, chỉ khi có. */
  const tra = out.flatMap((x) => (x.loai === 'vi-pham' && x.dangCho && trang.get(x.studentId)?.biTra.has(x.id) ? [x] : []));
  if (tra.length) {
    const cua = new Map((conn.prepare(`SELECT t.violation_id AS id, t.ly_do AS lyDo, u.full_name AS nguoi FROM vi_pham_tra_lai t LEFT JOIN users u ON u.id = t.nguoi_tra
        WHERE t.trang_thai = 'mo' AND t.violation_id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(tra.map((x) => x.id))) as { id: number; lyDo: string; nguoi: string | null }[]).map((r) => [r.id, r]));
    for (const x of tra) { const r = cua.get(x.id); if (r) x.traLai = { lyDo: r.lyDo, nguoi: r.nguoi }; }
  }
  out.sort((a, b) => b.ngay.localeCompare(a.ngay) || (a.loai === b.loai ? b.id - a.id : a.loai === 'xu-ly' ? -1 : 1));
  return out;
}

const docSosMo = (ids: readonly number[], lop: number | null = null) => (ids.length ? db().prepare(`SELECT DISTINCT x.student_id AS hv, x.attempt_id AS luot FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND a.status != 'cancelled'
        WHERE x.status = 'pending' AND x.student_id IN (SELECT value FROM json_each(?1)) AND (?2 IS NULL OR a.class_id = ?2)`).all(JSON.stringify(ids), lop) as { hv: number; luot: number }[] : []);
const emConMo = (dong: readonly any[]): number[] => dong.filter((r) => r.trang_thai === 'mo').map((r) => r.student_id);
/** Bảng lớp và lô Tuyến của nó hỏi quyền từng em: nạp phạm vi MỘT lần cho em có hàng, việc mở, câu hỏi hoặc SOS mở (em không có gì thì không đọc). */
const napPhamViBang = (trang: Map<number, EmYThuc>, baoPh: readonly any[], tinhHinh: readonly any[], sosMo: readonly { hv: number }[]) =>
  napTruocPhamVi([...[...trang.values()].filter((x) => x.nhom).map((x) => x.studentId), ...emConMo(baoPh), ...emHoiQuyen(tinhHinh), ...sosMo.map((x) => x.hv)]);
/** Lớp có thật + quyền xem lớp (404 / 403) — cũng là cổng `docTruocSauCong` của `GET /classes/:id/y-thuc`. */
export function lopYThucXemDuoc(p: Principal, classId: number): any {
  const cls = db().prepare('SELECT id, code, status, finished_at FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  requireViewClass(p, classId);
  return cls;
}
/** Đợt 28b (`docTruocSauCong`): câu đọc của `bangYThucLop` không chờ nhau, khai sau khi qua `lopYThucXemDuoc`. */
export function docBangYThucLop(p: Principal, classId: number, homNay = demoToday()): (() => unknown)[] {
  if (lopDayDu().get(classId)?.status === 'finished') {
    const cu = emTungHoc(classId), tr = () => trangThaiYThuc(cu, homNay);
    return cu.length ? [...docTrangThai(cu, homNay), ...docDongThoiGian(cu, tr, () => dongLopCu(classId, homNay)), () => tinhHinhLopCu(p, classId, cu, homNay), () => docSosMo(cu, classId)] : [];
  }
  const ids = emCuaLop(classId), trang = () => trangThaiYThuc(ids, homNay);
  if (!ids.length) return [];
  return [...docTrangThai(ids, homNay), () => tenTvvCacEm(ids, trang().get(ids[0])?.gvcnId ?? 0),
    ...docDongThoiGian(ids, trang, () => ({ danhDauChuoi: true, p, homNay, kqHop: true })),
    () => { napPhamViBang(trang(), dongBaoPhMoi(ids), dongTinhHinh(ids), docSosMo(ids)); return tinhHinhCuaEm(p, ids, homNay); }, () => docSosMo(ids)];
}
/** Tên, mã, TVV các em + tên GVCN `gvcnId` (câu con hằng). */
const tenTvvCacEm = (ids: readonly number[], gvcnId: number): any[] => {
  const ra: any[] = [];
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400);
    ra.push(...db().prepare(
      `SELECT s.id, s.full_name, s.student_code, u.full_name AS tvv, s.consultant_user_id AS tvv_id, (SELECT full_name FROM users WHERE id = ?) AS gvcn
         FROM students s LEFT JOIN users u ON u.id = s.consultant_user_id WHERE s.id IN (${lo.map(() => '?').join(',')})`,
    ).all(gvcnId, ...lo) as any[]);
  }
  return ra;
};
/** N71, N550: HV từng học ở lớp đã kết thúc, cùng tập với bảng HV (`hocVienCuaLop`). */
const emTungHoc = (classId: number): number[] => [...new Set(ghiDanhLop(classId).map((e) => e.studentId))].sort((a, b) => a - b);
const dongLopCu = (classId: number, homNay: string): TuyChonDong => ({ danhDauChuoi: true, giuLoTrinhCu: true, homNay, kqHop: true, chiLop: classId });   // không `p`: không cờ sửa
const tinhHinhLopCu = (p: Principal, classId: number, ids: readonly number[], homNay: string): TinhHinhView[] =>
  tinhHinhCuaEm(p, ids, homNay, dongTinhHinh(ids).filter((r) => r.class_id === classId))
    .map((x) => ({ ...x, coTheSua: false, coTheTraLoi: false, hoanTacDuoc: false, baoPh: x.baoPh && { ...x.baoPh, coTheGhi: false } }));
/** Lớp đã kết thúc (chỉ xem): vi phạm, lần xử lý, tình hình, SOS CỦA LỚP NÀY; chuyện của HV ở lớp mới không hiện. Việc còn dở của ai thì người đó làm ở Công việc (N71). */
function bangLopDaKetThuc(p: Principal, cls: { id: number; code: string; finished_at: string | null }, homNay: string): BangYThucLop {
  const ids = emTungHoc(cls.id), trang = trangThaiYThuc(ids, homNay);
  const dong = dongThoiGian(ids, trang, dongLopCu(cls.id, homNay)), tinhHinh = tinhHinhLopCu(p, cls.id, ids, homNay);
  const lanCuaLop = new Set(dong.flatMap((x) => (x.loai === 'xu-ly' ? [x.id] : [])));
  const bacCua = (em: EmYThuc) => bacHienTai(em.xuLy.filter((m) => m.status === 'done' && lanCuaLop.has(m.id)), em.khai && (!cls.finished_at || em.khai.luc.slice(0, 10) <= cls.finished_at.slice(0, 10)) ? em.khai.bac : null);
  return {
    classId: cls.id, classCode: cls.code, homNay, daKetThuc: true,
    canManage: false, canRecord: false, coTheDuyet: false, coTheBao: false, coTheHoi: false, laGvcn: false, gvcn: null,
    nhom: Object.fromEntries(NHOM_EM.map((k) => [k, []])) as unknown as Record<NhomEm, DongEm[]>, choBaoPh: [], choThuHoi: [],
    dongThoiGian: dong, catLs: false, tinhHinh, sosMo: docSosMo(ids, cls.id),
    emLop: tenTvvCacEm(ids, 0).map((r) => { const em = trang.get(r.id)!, bac = bacCua(em);
      /* N568: bậc ở lớp cũ gọi đúng tên lần xử lý đã ghi (HV sang RF sau lớp này không đổi tên bậc cũ). */
      const lan = em.xuLy.find((m) => m.status === 'done' && lanCuaLop.has(m.id) && bacCuaLoai(m.kind) === bac);
      return { studentId: r.id, ten: r.full_name, bac, bacNhan: bac > 0 ? nhanLoaiXuLy(lan?.kind ?? kindCuaBac(bac, em.rf)) : null, bacKe: nhanLoaiXuLy(bacKeTiep(bac, em.rf).kind), tvv: r.tvv ?? null,
      soLs: dong.filter((x) => x.studentId === r.id && laDongLs(x)).length + tinhHinh.filter((x) => x.studentId === r.id && x.trangThai !== 'mo').length }; })
      .sort((a, b) => soTenVi(a.ten, b.ten) || a.studentId - b.studentId),
  };
}
export function bangYThucLop(p: Principal, classId: number, homNay = demoToday()): BangYThucLop {
  const cls = lopYThucXemDuoc(p, classId);
  if (cls.status === 'finished') return bangLopDaKetThuc(p, cls, homNay);
  const ids = emCuaLop(classId);
  const trang = trangThaiYThuc(ids, homNay);
  const info = new Map<number, { ten: string; ma: string; tvv: string | null; tvvId: number | null }>();
  /* Em đang học ở lớp cùng GVCN — tên GVCN đi kèm câu đọc tên em (câu con hằng, không thêm câu). */
  const gvcnId = ids.length ? trang.get(ids[0])?.gvcnId ?? 0 : 0;
  let gvcn: string | null = null;
  for (const r of tenTvvCacEm(ids, gvcnId)) {
    info.set(r.id, { ten: r.full_name, ma: r.student_code, tvv: r.tvv ?? null, tvvId: r.tvv_id ?? null });
    gvcn = r.gvcn ?? null;
  }
  const nhom = Object.fromEntries(NHOM_EM.map((k) => [k, [] as DongEm[]])) as Record<NhomEm, DongEm[]>;
  const giaoCho = new Map<number, number>();   // em → người được giao việc Trao đổi với PH đang mở (N58)
  const dongBp = dongBaoPhMoi(ids), dongTh = dongTinhHinh(ids), sosMo = docSosMo(ids);
  napPhamViBang(trang, dongBp, dongTh, sosMo);
  const baoPh = baoPhMoiNhat(p, ids, homNay, giaoCho, dongBp);
  const choBaoPh: DongEm[] = [];
  const choThuHoi: DongEm[] = [];
  const dongCuaEm = new Map<number, DongEm>();
  /* Hàng dựng trong bộ nhớ cho mọi em; "đang xin thu hồi" đọc MỘT câu cho cả lớp (UI-2: em chỉ còn việc thu hồi chờ QL vẫn có hàng — K4). */
  /* G3-14: người GIỮ việc Trao đổi với PH của em (như Công việc): TVV của em; em chưa có TVV → QL trong phạm vi. */
  const coTheDuyet = duyetYThuc(p, { classId });   // N52: CX duyệt Ý thức như Head
  const tatCa = ids.map((id) => ({ ...dongEm(trang.get(id)!, info.get(id)?.ten ?? '', info.get(id)?.ma ?? '', homNay), baoPh: baoPh.get(id) ?? null, tvv: info.get(id)?.tvv ?? null,
    /* Rà 25/11 PR 2 (N58): việc đã giao → người được giao giữ (TVV đã giao đi không còn "của tôi"), như Công việc. */
    giuBaoPh: giaoCho.has(id) ? giaoCho.get(id) === p.userId : info.get(id)?.tvvId != null ? info.get(id)!.tvvId === p.userId : coTheDuyet }));
  danhDauDangXinThuHoi(tatCa);
  for (const dong of tatCa) {
    const em = trang.get(dong.studentId)!;
    if (!em.nhom && dong.baoPh?.trangThai !== 'mo' && !dong.thuHoi?.cho) continue;
    dongCuaEm.set(dong.studentId, dong);
    (em.nhom ? nhom[em.nhom] : dong.baoPh?.trangThai === 'mo' ? choBaoPh : choThuHoi).push(dong);
  }
  /* Vi phạm còn chờ của các em có hàng — một lần đọc (cùng cửa trạng thái với dòng thời gian). */
  const vps = violationsOfStudents([...dongCuaEm.keys()]);
  /* UI-2 (K4): hàng "Xin thu hồi" (em không còn vi phạm chờ) liệt kê vi phạm của lần đang xin — từ chính danh sách vừa đọc. */
  const cuaLanXin = new Map<number, Set<number>>();
  for (const x of dongCuaEm.values()) {
    const em = trang.get(x.studentId)!;
    if (x.thuHoi?.cho && (!em.nhom || em.nhom === 'da_xu_ly')) cuaLanXin.set(x.studentId, new Set(em.xuLy.find((m) => m.id === x.thuHoi!.id)?.violationIds ?? []));
  }
  for (const v of vps.sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id)) {
    if (cuaLanXin.get(v.studentId)?.has(v.id)) { dongCuaEm.get(v.studentId)?.viPhamCho.push({ id: v.id, ngay: v.occurredOn, ten: v.ten, trangThai: v.trangThai }); continue; }
    /* UI-2 (mockup K1 / K4): cả vi phạm đang trong đề xuất chờ QL — hàng "Chờ QL duyệt" liệt kê vi phạm của lần. */
    if (v.trangThai === 'moi' || v.trangThai === 'can_xu_ly' || v.trangThai === 'qua_han' || v.trangThai === 'cho_duyet') {
      dongCuaEm.get(v.studentId)?.viPhamCho.push({ id: v.id, ngay: v.occurredOn, ten: v.ten, trangThai: v.trangThai,
        ...(v.yeuCauXuLy && !v.khongXuLy ? { yeuCau: v.reportedByName ?? '' } : {}), ...(v.deXuatNangBac ? { deXuatNangBac: true } : {}) });
    }
  }
  const dong = dongThoiGian(ids, trang, { danhDauChuoi: true, p, homNay, kqHop: true });   // `requireViewClass`: BPXL không vào được
  const tinhHinh = tinhHinhCuaEm(p, ids, homNay, dongTh);
  /* PR-D: dòng đang chờ + vi phạm của lần đang chờ luôn gửi đủ; trần 150 chỉ cắt phần còn lại (Lịch sử). */
  const cuaLanCho = new Set(dong.flatMap((x) => (x.loai === 'xu-ly' && x.dangCho ? x.viPhamIds : [])));
  let conLai = DONG_THOI_GIAN_TOI_DA;
  const dongGui = dong.filter((x) => x.dangCho || (x.loai === 'vi-pham' && cuaLanCho.has(x.id)) || conLai-- > 0);
  const soLs = new Map<number, number>();
  for (const x of dong) if (laDongLs(x)) soLs.set(x.studentId, (soLs.get(x.studentId) ?? 0) + 1);
  for (const x of tinhHinh) if (x.trangThai !== 'mo') soLs.set(x.studentId, (soLs.get(x.studentId) ?? 0) + 1);
  const theoHan = (a: DongEm, b: DongEm) => (a.han ?? a.hanXem ?? a.deXuat?.han ?? '9').localeCompare(b.han ?? b.hanXem ?? b.deXuat?.han ?? '9')
    || soTenViet(a.ten, b.ten);
  for (const k of NHOM_EM) nhom[k].sort(k === 'da_xu_ly' ? (a, b) => (b.xuLyGanNhat?.ngay ?? '').localeCompare(a.xuLyGanNhat?.ngay ?? '') : theoHan);
  return {
    classId, classCode: cls.code, homNay,
    canManage: can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }),
    canRecord: can(p, PERMISSIONS.VIOLATION_RECORD, { classId }),
    nhom,
    dongThoiGian: dongGui,
    choBaoPh: choBaoPh.sort((a, b) => (a.baoPh?.han ?? '').localeCompare(b.baoPh?.han ?? '') || soTenViet(a.ten, b.ten)),
    choThuHoi: choThuHoi.sort((a, b) => soTenViet(a.ten, b.ten)),
    coTheDuyet,
    gvcn,
    /* G3-14: việc GVCN (xử lý / xem / ghi Đã thực hiện) là việc CỦA người xem khi người xem là GVCN lớp — như Công việc "Của tôi". */
    laGvcn: gvcnId === p.userId,
    emLop: tatCa.map((x) => ({ studentId: x.studentId, ten: x.ten, bac: x.bac, bacNhan: x.bacNhan, bacKe: x.keTiep.nhan, tvv: x.tvv, soLs: soLs.get(x.studentId) ?? 0 }))
      .sort((a, b) => soTenVi(a.ten, b.ten) || a.studentId - b.studentId),
    catLs: dong.length > dongGui.length,
    tinhHinh,
    /* PR-D: số HV trên tab "Tình hình học tập" (lượt SOS chỉ tải khi mở tab) — còn việc phối hợp chờ làm = lượt chưa xong (`coordinationSummary`). */
    sosMo,
    coTheBao: can(boVaiCx(p), PERMISSIONS.VIOLATION_RECORD, { classId }),   // A3-06: CX hỏi như TVV (N52), không mẫu GV báo
    coTheHoi: p.roleKeys.some((k) => VAI_PHIA_TVV.has(k)) || coTheDuyet,   // N52: CX hỏi tình hình như TVV
  };
}

/** Luật 5: lần xử lý đang xin thu hồi (thẻ chờ QL) — lần đó vẫn tính tới khi QL duyệt. Ghi `thuHoi.cho` vào hàng. */
function danhDauDangXinThuHoi(dong: DongEm[]) {
  const mIds = dong.flatMap((x) => [x.xuLyGanNhat?.id, x.deXuat?.id]).filter((x): x is number => !!x);
  const dangXin = new Set<number>();
  theoLo(mIds, (lo, ph) => {
    for (const r of db().prepare(`SELECT doi_tuong_id FROM yeu_cau_duyet WHERE loai = 'thu_hoi_y_thuc' AND trang_thai = 'cho' AND doi_tuong_id IN (${ph})`).all(...lo) as any[]) dangXin.add(r.doi_tuong_id);
  });
  for (const x of dong) {
    const m = x.xuLyGanNhat && dangXin.has(x.xuLyGanNhat.id) ? x.xuLyGanNhat : x.deXuat && dangXin.has(x.deXuat.id) ? x.deXuat : null;
    if (m) x.thuHoi = { id: m.id, nhan: m.nhan, cho: true };
  }
}

/** UI-Y-THUC-HV: hàng của MỘT em (Duyệt · thu hồi, Trao đổi với PH) cho tab Ý thức hồ sơ HV — cùng hàm, cùng câu với bảng lớp. */
export function hangCuaEm(p: Principal, em: EmYThuc, ten: string, maHv: string, homNay: string): DongEm {
  const hang = { ...dongEm(em, ten, maHv, homNay), baoPh: baoPhMoiNhat(p, [em.studentId], homNay).get(em.studentId) ?? null };
  danhDauDangXinThuHoi([hang]);
  return hang;
}

/** Việc Trao đổi với PH của mỗi em (một câu cho cả lớp): việc còn MỞ cũ nhất (gấp nhất), không còn việc mở thì việc mới nhất — rà 25/11 PR 2: trước lấy MAX(id), việc cũ còn mở bị giấu.
 *  Hạn hiệu lực trừ ngày tạm dừng như panel TVV. */
function baoPhMoiNhat(p: Principal, ids: readonly number[], homNay: string, giaoCho?: Map<number, number>, dong = dongBaoPhMoi(ids)): Map<number, NonNullable<DongEm['baoPh']>> {
  const out = new Map<number, NonNullable<DongEm['baoPh']>>();
  const khoang = khoangTamDung(ids), gioHan = gioHanLo();
  napTruocPhamVi(emConMo(dong));   // `coTheGhi` hỏi phạm vi từng em — chỉ em còn việc mở
  for (const r of dong) {
      const han = hanBaoPhHieuLuc(r.han, 'vi_pham', khoang[r.student_id], r.han_chon);
      if (r.trang_thai === 'mo' && r.phu_trach_id != null) giaoCho?.set(r.student_id, r.phu_trach_id);
      out.set(r.student_id, {
        id: r.id, nhan: r.m_kind ? nhanLoaiXuLy(r.m_kind, r.m_custom ?? null) : r.nhan, han, trangThai: r.trang_thai,
        nhanTrangThai: r.trang_thai === 'mo' && r.tra_lai_id ? nhanChoSua(!!r.sua_gvcn) : nhanTrangThaiBaoPh(r.trang_thai, r.so_lan > 0), quaHan: r.trang_thai === 'mo' && quaHanBaoPh(han, homNay, r.tra_lai_id, gioHan('bao_ph', r.id, han), gioNay()), ngayXong: r.ngay_xong ?? null,
        coTheGhi: r.trang_thai === 'mo' && coTheGhi(p, { consultant_user_id: r.consultant_user_id ?? null, student_id: r.student_id, phu_trach_id: r.phu_trach_id }),
        daChinh: r.han_chon != null && r.han_lan !== 2,
      });
  }
  return out;
}

/**
 * Đợt 28b (`docTruoc`): các câu đọc không chờ nhau của `dongThoiGian` + hàng Trao đổi với PH + "đang xin thu hồi" của các em — khai kèm chính các hàm đó.
 * `trang` là hàm: đọc trạng thái Ý thức trước (câu của nó khai riêng bằng `docTrangThai`).
 */
export function docDongThoiGian(ids: readonly number[], trang: () => Map<number, EmYThuc>, o: () => TuyChonDong): (() => unknown)[] {
  return ids.length ? [() => dongThoiGian(ids, trang(), o()), () => tenCacEm(ids), () => violationsOfStudents(ids), () => phuCuaLan(lanHien(ids, trang(), o()).map((x) => x.m.id)), () => baoLaiCuaLan(lanHien(ids, trang(), o())),
    () => khoangTamDung(ids), () => dongBaoPhMoi(ids), () => danhDauDangXinThuHoi([...trang().values()].map((em) => dongEm(em, '', '', o().homNay ?? demoToday())))] : [];
}
