/**
 * LPB-0 (N73 + N74 / N76b / N77, chủ SP 26/11 — đặc tả `docs/superpowers/specs/2026-11-26-viec-lien-phong-ban/thiet-ke.md`, sửa bởi
 * `…/2026-11-26-vai-gdcn-lead-tvv-bpxl/thiet-ke.md`): VIỆC LIÊN PHÒNG BAN khi chuyển lớp / đổi GV, phần máy chủ.
 *
 *  · TVV "Trao đổi với PH · Chuyển lớp" = một nguồn nữa của `viec_bao_ph` (`lenh_chuyen_id`): mọi lệnh có lớp đích, thi hành "Từ tuần …" (`raLenh` — lẻ, Cuối khoá,
 *    Xét lại, duyệt đề xuất, Lộ trình mới). "Ngay hôm nay" / không lớp đích (Bảo lưu, Dừng học) / xếp lớp lần đầu: không việc. Hạn Chủ nhật (`hanChuNhat`).
 *    Em chưa có TVV → Lead TVV chốt lúc sinh (`chotLeadBaoPh`) → Head. Theo dõi: Head + Lead TVV (`theoDoiVaiBaoPh`) + người ra lệnh.
 *    Gộp với "Kết quả Final" đang mở (một dòng hai nguồn, hạn muộn hơn) — chiều ngược ở `dongBoViecTvvLuot`.
 *    Lệnh sửa: việc mở đọc nội dung từ lệnh; đã báo mà lớp đích / tuần đổi → "Báo lại · Chuyển lớp". Huỷ: mở → tự đóng; đã báo → "Báo lại · Huỷ chuyển lớp"
 *    (sửa sang Bảo lưu / Dừng học — không lớp đích: KHÔNG báo lại, chủ SP 28/11 LOI-4).
 *    Sửa sang "Ngay hôm nay": mở → tự đóng, đã báo → không gì. Khôi phục lệnh → việc tự đóng mở lại.
 *  · BPXL "Nhận thông tin · Chuyển lớp" (`viec_nhan_tin`, loai chuyen_lop): một việc mỗi LỚP ĐÍCH còn mở (N77 — lệnh sau dồn vào, đã xác nhận → việc mới);
 *    người nhận MỘT người lúc sinh: CVXL nhận lớp đích → BPXL chi nhánh ít việc nhất → Head (`nguoiNhanTuDong`). CVXL lớp nguồn + người ra lệnh theo dõi.
 *    Lệnh đổi / huỷ: việc mở → bảng em đổi (hết em → tự đóng) · đã xác nhận → tin "Cập nhật" cho người giữ, lớp đích mới nhận việc của lớp đó.
 *  · BPXL "Nhận thông tin · Đổi GV" (loai doi_gv): một việc mỗi lần lưu phân công × lớp, gom các cặp có tích "Tạo việc bàn giao" (kể cả "Ngay hôm nay").
 *    Hoàn tác lưu / Huỷ lịch đổi: việc mở hết cặp → tự đóng (khôi phục → mở lại) · đã xác nhận → tin "Cập nhật". Đổi mốc: như sửa lệnh.
 * Không chặn, không làm chậm lệnh / lưu: chạy TRONG tx của nơi gọi, theo LÔ (số câu không theo số em).
 */
import { DS_JSON, chenNhieuDong, db, tx } from '../db.ts';
import type { BanGhiDao } from '../platform/ghiDao.ts';
import { boNguoiLucXong, laNguoiLucXong } from '../phanTich/viecDaXong.ts';
import { O_TRONG, CHOT_NHAN_TIN_CU, LUAT_QUA_HAN, PERMISSIONS, TEN_VIEC_NHAN_TIN, CO_PHIEU_SQL, LENH_TRUOC_QUAY_LAI_SQL, dongBanGiao, hanBanGiaoLenh, hanBaoPh, hanChuNhat, hanNhanTin, hanTruocTuanVao, lenhDemHv, mondayOfDate, ngayNgan, soTenViet, tenMon, tuanLich, tuanXemTruoc, type NguonChotLop, type NhanTinLop, type ViecSeGiao } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { DOI, baoViecLuot, boDongLuot, suaChuLuot, tinCuSql, type ViecLuot } from './tinLuotChuyen.ts';
import { CO_VIEC_GVCN_SQL, LTM_SQL, dongBoGvcnMoi } from './viecGvcnMoi.ts';
import { CO_HEN_NGHI_SQL, baoHenNghi, laNghi } from './henNghi.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { ghiVuaSinh, laNangCap } from '../platform/nguCanhRequest.ts';
import { addDays, badRequest, conflict, forbidden, nowIso } from '../util.ts';
import { can, phanCongDangHoatDong, type Principal } from '../permissions.ts';
import { HOAT_DONG_O, LO_LENH_SQL } from '../worklist/hieuLuc.ts';
import { giaoCua } from '../worklist/khungViec.ts';
import { boMonBanGiaoCt } from '../normal/regular.ts';
import { dongBoTinDoiGv } from './phanCongGv.ts';
import { cungGvTuPhanCong, docPhanCongLop, gvMonBanGiao, viecBanGiao } from './banGiao.ts';
import { CON_VAI_BPXL, adminO, chonLanLuot, conVaiO, headCua, nhomVaiCn } from '../worklist/nguoiNhan.ts';
import { DAU_ADMIN } from '../worklist/tuyenLe.ts';
import { leadTvvCua, tvvConVai } from '../worklist/viecTvv.ts';
import { adminDaBiet, adminSeGiaoChuyen, dongBoAdminChuyen, dongBoAdminDoi, noiDungChuyen, type LanChuyen, type LenhAdmin } from '../worklist/viecAdmin.ts';
import { botTinBaoPh, chotLeadBaoPh, suaTinBaoPh } from '../yThuc/baoPhTvv.ts';
import { datTheoCon, docViecChinh, dongBoViecChinh, dungViecChinh, docBuocMo, hanBuocMo, moLaiViecChinh, taoViecChinh, tinLenhMoViecChinh, type BuocMo, type DongChinh } from '../worklist/tuyenChinh.ts';
import { GVCN_NGUON_NT, HL_NHAN_TIN, baoTheoDoi, docViec, ghiLamThay, ghiLan, goTinRutLai, laLeadBpxl, macDinhNhanTin, theoDoiVaiBaoPh, vaiQuanLyLam, xemGiaoViec, type KhoiGiaoViec } from '../worklist/giaoViec.ts';

export const LOAI_NHAN_TIN = ['chuyen_lop', 'doi_gv'] as const;
export type LoaiNhanTin = (typeof LOAI_NHAN_TIN)[number];
/** Tên việc TVV theo nguồn chuyển lớp (`viec_bao_ph.nhan`) — gộp với Kết quả Final: "Kết quả Final · Chuyển lớp". */
export const NHAN_BAO_PH_CL = { moi: 'Chuyển lớp', baoLai: 'Báo lại · Chuyển lớp', huy: 'Báo lại · Huỷ chuyển lớp' } as const;
const GOP = ' · Chuyển lớp';
/** Lý do hệ thống tự đóng việc TVV theo lệnh (chữ ở `LY_DO_HE_THONG`, baoPhTvv) — lệnh trở lại "sinh việc" (khôi phục / sửa lại) thì mở lại. */
const LY_DO_LENH = { system_lenh_huy: 1, system_chuyen_ngay: 1, system_lenh_khoi_phuc: 1, system_khong_ban_giao: 1, system_dung_tuyen: 1, system_lenh_da_chay: 1 } as const;
const NHAN_HUONG: Record<string, string> = { len_lop: 'Lên lớp', hoc_lai: 'Học lại', fast_track: 'Lên FT', chuyen_lop: 'Chuyển lớp' };

type Lenh = { id: number; student_id: number; lop_nguon_id: number; lop_dich_id: number | null; tuan_bat_dau: string; trang_thai: string; nguoi_ra_lenh: number; han_gvcn: string | null; ngay_ra_lenh: string };
type TrangLenh = 'sinh' | 'ngay' | 'huy' | 'tat';
/**
 * Lệnh SINH việc = chờ thi hành, có lớp đích, tuần bắt đầu sau hôm nay ("Từ tuần …"). Có lớp đích mà đã / sắp chuyển hôm nay = "Ngay hôm nay".
 * S3 L30 (chủ SP 07/12): "Từ tuần …" mà bỏ tích "Cần bàn giao" (hạn bàn giao rỗng, N153 ②) = `tat` — không tuyến việc (như "Ngay hôm nay"), chỉ chuông (`baoKhongBanGiao`).
 */
const trangLenh = (l: Lenh, homNay: string): TrangLenh =>
  (l.lop_dich_id == null || l.trang_thai === 'huy' ? 'huy' : l.trang_thai === 'cho' && l.tuan_bat_dau > homNay ? (l.han_gvcn == null ? 'tat' : 'sinh') : 'ngay');
const mauLenh = (l: Lenh) => `${l.lop_dich_id}|${l.tuan_bat_dau}`;
/** `viec_nhan_tin_dong.mau` = 'x': em đã RỜI bảng của việc đang mở (lệnh đổi lớp đích / huỷ / chuyển ngay) — giữ dòng (Hoàn tác), không tính. */
export const ROI = 'x';
/** Câu SQL: dòng còn trong bảng của việc (bí danh `d`). */
export const CON_DONG = (d: string) => `COALESCE(${d}.mau, '') != '${ROI}'`;
/** Dòng đã rời bảng của việc không còn mở (`v`): người giữ việc chưa từng nhận HV này, coi như không có dòng (như `dongBoNhanTinLenh`). */
const DONG_THAT = (d: string, v: string) => `(${CON_DONG(d)} OR ${v}.trang_thai = 'mo')`;
const J = (x: unknown) => JSON.stringify(x);

/**
 * TRONG tx của nơi đổi lệnh (`raLenh` — ra / sửa / chuyển ngay; huỷ; huỷ hệ thống; khôi phục): đồng bộ việc TVV + việc BPXL của các lệnh. Chạy lặp không đổi.
 * `boi` = người thao tác (null = hệ thống). Số câu theo LÔ: vài câu đọc + một câu ghi mỗi loại thay đổi (không một câu mỗi em).
 */
type CachDongBo = {
  /** false: nơi gọi tự đồng bộ khung việc chính một lần cho cả lượt (`dongBoKhungChuyenLop` — huỷ nhiều lệnh). */ khung?: boolean;
  /** Có: gom khoá tin cần gỡ vào đây, nơi gọi gỡ MỘT lần cho cả lượt (`goTinGom`) — nhiều lệnh cùng nằm trong một tin lượt. */ gom?: TinGom;
  /** PR-84: Hoàn tác — việc chính về như trước mà không chuông. */ hoanTac?: boolean;
  /** Nơi gọi tự gọi `tinLenhMoViecChinh` sau khi sửa tin "Sắp nhận". */ tinSau?: boolean;
  /** D27-10: Hoàn tác lượt lưu — HV về lại việc Nhận thông tin cũ thì hạn việc đó giữ, không tính từ hôm nay. */ giuHan?: boolean;
  /** PR-84: người vừa có tin riêng của thao tác này (`baoNguoiRaCu`; tin "không cần bàn giao" cộng thêm ở dưới) — không thêm tin "Dừng hẳn". */ daBao?: readonly number[];
  /** false: nơi gọi tự báo hẹn nghỉ một lần cho cả lô (`baoHenNghi`). */ henNghi?: boolean;
  /** Lần lưu có mã lượt (panel nhiều HV) — tin việc gom theo lượt, không gộp vào tin cũ chưa đọc (Đợt 25b Q8). */ coLuot?: boolean };
/** Lý do huỷ ghi ở quyết định khi Hoàn tác lựa chọn bước tiếp (`buocTiep.hoanTac`). */
export const HOAN_TAC_BUOC_TIEP = 'Hoàn tác bước tiếp sau thi';
type TinGom = { khoa: string[]; ph: string[]; doi: string[] };
/** TRONG tx: gỡ tin của các lệnh — `khoa` cả tin lẻ lẫn dòng tin lượt, `ph` (Trao đổi với PH) chỉ dòng tin lượt, `doi` (tin "Cập nhật") chỉ tin chưa đọc. */
export function goTinGom(g: TinGom): void { boDongLuot({ khoa: g.ph, chiLuot: true }); boDongLuot({ khoa: g.khoa, chuaDoc: g.doi }); }
export function dongBoLienPhongLenh(lenhIds: readonly number[], boi: number | null, o: CachDongBo = {}): void {
  if (!lenhIds.length) return;
  /* Một câu đọc lệnh + cờ "đã có việc" — huỷ / sửa lệnh chưa từng sinh việc (Bảo lưu, Ngay hôm nay) dừng ở câu này. */
  const ls = db().prepare(`SELECT id, student_id, lop_nguon_id, lop_dich_id, huong, tuan_bat_dau, trang_thai, nguoi_ra_lenh, han_gvcn, ngay_ra_lenh, ${CO_HEN_NGHI_SQL('l')} AS co_hen,
      EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = l.student_id AND v.lenh_chuyen_id IS NOT NULL) AS co_tvv, EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.lenh_id = l.id) AS co_nt, ${LENH_TRUOC_QUAY_LAI_SQL('l')} AS truoc_ql,
      ${LTM_SQL('l')} AS ltm, ${LTM_SQL('l', 'hoc_tiep')} AS hoc_tiep, ${CO_VIEC_GVCN_SQL('l')} AS co_gv,
      CASE WHEN l.trang_thai != 'huy' THEN (SELECT json_group_array(n.id) FROM lenh_chuyen_lop o JOIN notifications n ON n.dedup_key = 'lenh_huy:' || o.id AND n.read_at IS NULL
        WHERE o.student_id = l.student_id AND o.trang_thai = 'huy' AND o.ly_do_huy = '${HOAN_TAC_BUOC_TIEP}' AND o.lop_dich_id = l.lop_dich_id) END AS tin_huy
    FROM lenh_chuyen_lop l WHERE id IN (${DS_JSON})`).all(J([...new Set(lenhIds)])) as (Lenh & { huong: string; co_hen: number; co_tvv: number; co_nt: number; truoc_ql: number; ltm: number | null; hoc_tiep: number | null; co_gv: number; tin_huy: string | null })[];
  const homNay = demoToday();
  /* Đợt 71l: HV lại có quyết định sang ĐÚNG lớp đó sau khi Hoàn tác bước tiếp → tin "Đã huỷ quyết định" chưa đọc của lần đó gỡ (như "không chuyển tới nữa", "Dừng hẳn"). */
  const tinHuy = ls.flatMap((l) => JSON.parse(l.tin_huy ?? '[]') as number[]);
  if (tinHuy.length) db().prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(J(tinHuy));
  const can = (c: 'co_tvv' | 'co_nt') => ls.some((l) => l[c] || trangLenh(l, homNay) === 'sinh');
  const gom: TinGom = o.gom ?? { khoa: [], ph: [], doi: [] };
  /* N569: Lộ trình mới làm ngay có "Tạo việc" → Admin có việc, tin đi cùng việc đó. */
  const ltmNgay = new Set(o.hoanTac || !boi ? [] : ls.filter((l) => l.ltm && l.han_gvcn != null && trangLenh(l, homNay) === 'ngay').map((l) => l.id));
  const tinNgayDu = o.hoanTac ? [] : tinChuyenNgay(ls.filter((l) => trangLenh(l, homNay) === 'ngay' && !l.truoc_ql).map((l) => l.id), ltmNgay, new Set(ls.filter((l) => l.ltm || l.hoc_tiep).map((l) => l.id)), o.coLuot);   // TRƯỚC khi việc Nhận thông tin đổi theo: người đang giữ việc đó là người nhận
  const chinhKhac: number[] = [];
  const coViecPh = can('co_tvv') ? dongBoBaoPh(ls.map((l) => l.student_id), homNay, gom, { hoanTac: o.hoanTac, vuaLuu: ls.map((l) => l.id), chinhKhac }) : new Set<number>();
  const tinNgay: ViecLuot[] = tinNgayDu.filter((x) => !x.tvv || !coViecPh.has(x.sid)), tvvNgay = new Set(tinNgayDu.filter((x) => x.tvv).map((x) => x.u));   // N613: TVV vừa có tin việc "Báo lại" PH thì thôi tin để biết
  const nt = can('co_nt') ? dongBoNhanTinLenh(ls, boi, homNay, o.giuHan) : { moi: [], roi: [] };
  const biet = baoKhongBanGiao(ls.filter((l) => trangLenh(l, homNay) === 'tat').map((l) => l.id), boi, o.hoanTac ? [] : tinNgay, coViecPh);
  /* PR-84: quyết định không còn "không bàn giao" (huỷ, Hoàn tác, bật lại) → gỡ tin đã gửi. N305 ②: thôi sinh việc / rời lớp đến → gỡ tin việc của nó. */
  gom.khoa.push(...ls.map((l) => (trangLenh(l, homNay) !== 'tat' ? `cl-khong-bg:${l.id}` : `cl-bg:${l.lop_nguon_id}:${l.id}`)),
    ...ls.filter((l) => !['sinh', 'tat'].includes(trangLenh(l, homNay))).map((l) => `cl-bg:${l.lop_nguon_id}:${l.id}`), ...ls.filter((l) => !l.ltm || trangLenh(l, homNay) === 'huy').map((l) => `cl-ltm:${l.id}`),
    ...ls.filter((l) => trangLenh(l, homNay) !== 'ngay').map((l) => `cl-ngay:${l.lop_dich_id}:${l.id}`), ...ls.filter((l) => trangLenh(l, homNay) !== 'tat').map((l) => `cl-ngay:0:${l.id}`), ...nt.roi);
  if (!o.gom) goTinGom(gom);   // N295 ㉕: cả tin lẻ lẫn dòng trong tin lượt
  /* N367: "Ngay hôm nay" cũng giao việc Bàn giao → có tin (không việc Nhận thông tin); tin "Từ tuần" cũ đã gỡ ở trên. */
  const ngay = o.hoanTac ? [] : ls.filter((l) => trangLenh(l, homNay) === 'ngay' && l.han_gvcn != null && !l.truoc_ql).map((l) => ({ lenh: l.id, viec: 0, banGiao: true }));
  baoViecMoi([...nt.moi, ...ngay], boi, homNay, o.coLuot, tinNgay);
  if (o.henNghi !== false) baoHenNghi(ls.filter((l) => l.co_hen || laNghi(l.huong)).map((l) => l.id), boi, o.daBao);
  const lan = o.khung !== false ? viecChinhLenh(ls.map((l) => l.id), homNay, o.hoanTac ? null : boi ?? 0, [...(o.daBao ?? []), ...biet]) : null;
  const ltm = ls.filter((l) => l.ltm || l.co_gv).map((l) => ({ id: l.id, ltm: l.ltm, trang: trangLenh(l, homNay), chiLuu: l.han_gvcn == null }));
  if (ltm.length) dongBoGvcnMoi(ltm, boi, o.hoanTac);
  if (lan) dongBoAdminChuyen([...lan.lan, ...lanNgay(lan.dong.filter((l) => ltmNgay.has(l.id)), boi, homNay)], boi, { hoanTac: o.hoanTac, coLuot: o.coLuot, vuaNgay: boi ? ls.filter((l) => trangLenh(l, homNay) === 'ngay').map((l) => l.id) : [], im: new Set([...(o.daBao ?? []), ...biet, ...tinNgay.map((x) => x.u).filter((u) => !tvvNgay.has(u))]) });
  if (lan && !o.tinSau) tinLenhMoViecChinh(ls.map((l) => l.id), !lan.lan.length || lan.lan.some((x) => !x.moi));   // N570 ③: sau mọi tin của lần lưu; việc chính vừa sinh thì chưa có ai để gỡ
  /* N255: lệnh vừa ra / huỷ thay (hoặc trả lại) lệnh cũ cùng HV + lớp nguồn → bước Bàn giao của lệnh cũ đổi → khung của lệnh cũ tính lại (tự xong; Hoàn tác thì trả về). Một câu. */
  const cu = (db().prepare(`SELECT DISTINCT o.id FROM lenh_chuyen_lop l JOIN lenh_chuyen_lop o ON o.student_id = l.student_id AND o.lop_nguon_id = l.lop_nguon_id AND o.id < l.id
      AND o.trang_thai != 'huy' WHERE l.id IN (${DS_JSON})`).all(J(ls.map((l) => l.id))) as { id: number }[]).map((r) => r.id);
  if (cu.length || chinhKhac.length) dongBoViecChinh({ lenh: [...new Set([...cu, ...chinhKhac])], boi, hoanTac: o.hoanTac, dungLai: true });
}

/** Người đã có tin "HV chuyển vào lớp" của lớp `lop` (cùng tập `nguoiVaoLop`, 0 câu): GV của lớp, Head chi nhánh. */
const coTinVaoLop = (u: number, lop: { id: number; cn: number | null }, pc: ReturnType<typeof docPhanCongLop>): boolean => conVaiO(u, 'manager', lop.cn) || !!pc.get(lop.id)?.rows.some((r) => r.user_id === u);
/**
 * N563 (chủ SP 30/12): HV sang lớp khác "Ngay bây giờ" → BPXL mà lần chuyển hẹn tuần sẽ giao "Nhận thông tin" có một tin, không việc. Người giữ: việc của chính quyết định (vừa đổi từ hẹn
 * sang ngay) → việc đang mở nhận lớp đó → `boChonNhanTin`, như `seGiaoChuyenLop`. Bỏ người đã xác nhận việc của HV này (có tin "Cập nhật") và người có tin "HV chuyển vào lớp". MỘT câu cho cả lô: kèm BPXL đã nhận lớp
 * (`cvxlCacLop`), GV đang dạy lớp đến, tin chưa đọc về HV khác vào lớp đó (`tinCuSql`; `coLuot`: tin của lượt gom sau, không đọc).
 * N569: mọi Admin của chi nhánh lớp đến và lớp cũ cũng có tin này, trừ quyết định ở `coViec` (Admin có việc).
 * N613: TVV của HV cũng có (dòng `tvv`), trừ quyết định ở `coTinTvv` (TVV có tin Lộ trình mới, Học tiếp).
 */
function tinChuyenNgay(lenhIds: readonly number[], coViec: ReadonlySet<number>, coTinTvv: ReadonlySet<number>, coLuot = false): (ViecLuot & { tvv?: true })[] {
  if (!lenhIds.length || laNangCap()) return [];
  const ds = db().prepare(`SELECT l.id, l.student_id AS sid, s.full_name AS hv, s.consultant_user_id AS tvv, l.tuan_bat_dau AS tuan, cn.code AS nguon, cn.branch_id AS cnn, cd.id AS lop, cd.code AS dich, cd.branch_id AS cn,
      (SELECT json_array(v.trang_thai, COALESCE(v.phu_trach_id, v.nguoi_luat)) FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id
        WHERE d.lenh_id = l.id AND v.trang_thai != 'bo' AND ${DONG_THAT('d', 'v')} AND COALESCE(d.lop_dich_id, v.class_id) = l.lop_dich_id ORDER BY d.id LIMIT 1) AS cua,
      (SELECT COALESCE(v.phu_trach_id, v.nguoi_luat) FROM viec_nhan_tin v WHERE v.loai = 'chuyen_lop' AND v.trang_thai = 'mo'
        AND (v.class_id = l.lop_dich_id OR EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = v.id AND d.lop_dich_id = l.lop_dich_id)) ORDER BY v.id DESC LIMIT 1) AS mo,
      (SELECT x.user_id FROM lop_xep_lich x WHERE x.class_id = l.lop_dich_id AND ${CON_VAI_BPXL('x.user_id')} LIMIT 1) AS cv,
      (SELECT json_group_array(ta.user_id) FROM teacher_assignments ta WHERE ta.class_id = l.lop_dich_id AND ta.status = 'active') AS gv, ${coLuot ? 'NULL' : tinCuSql(`'cl-ngay:' || l.lop_dich_id || ':'`)} AS cu
    FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes cn ON cn.id = l.lop_nguon_id JOIN classes cd ON cd.id = l.lop_dich_id WHERE l.id IN (${DS_JSON}) ORDER BY l.id`)
    .all(J(lenhIds)) as { id: number; sid: number; hv: string; tvv: number | null; tuan: string; nguon: string; cnn: number | null; lop: number; dich: string; cn: number | null; cua: string | null; mo: number | null; cv: number | null; gv: string; cu: string | null }[];
  const chon = boChonNhanTin(new Map(ds.flatMap((r) => (r.cv ? [[r.lop, r.cv] as const] : [])))), theoLop = new Map<number, number | null>();
  return ds.flatMap((r) => {
    const [tt, giu] = r.cua ? JSON.parse(r.cua) as [string, number | null] : [null, r.mo];
    if (tt !== 'xong' && !giu && !theoLop.has(r.lop)) theoLop.set(r.lop, chon(r.lop, r.cn));
    const u = giu ?? theoLop.get(r.lop), ad = coViec.has(r.id) ? [] : [...adminO(r.cn), ...adminO(r.cnn)].filter((x) => x !== giu), gv = JSON.parse(r.gv) as number[], cu = r.cu ? JSON.parse(r.cu) : [];
    const nhan = new Set([...(u && tt !== 'xong' ? [u] : []), ...ad]), tvv = r.tvv && !coTinTvv.has(r.id) && !nhan.has(r.tvv) && tvvConVai(r.tvv, r.cnn) ? r.tvv : null;
    return [...nhan, ...(tvv ? [tvv] : [])].filter((x) => !conVaiO(x, 'manager', r.cn) && !gv.includes(x))
      .map((x) => ({ u: x, sid: r.sid, hv: r.hv, lop: r.lop, khoa: `cl-ngay:${r.lop}:${r.id}`, chu: `${r.nguon} → ${r.dich} · ${ngayNgan(r.tuan)}`, cu, ...(x === tvv ? { tvv: true as const } : {}) }));
  });
}

const chuViecMoi = (r: { nguon: string; dich: string; tuan: string }, homNay: string) => `${r.nguon} → ${r.dich} · ${r.tuan > homNay ? tuanLich(r.tuan, homNay) : ngayNgan(r.tuan)}`;
/** N305 ②: em VỪA vào bảng của BPXL (`viec`) → tin cho người giữ việc Nhận thông tin; quyết định vừa bắt đầu sinh việc (`banGiao`) → tin cho người phải bàn giao: người giữ phiếu (người được giao → GVCN lớp cũ → Head) + GV bộ môn còn môn phải ghi (N367, đúng việc `viecBanGiao`), mỗi người một tin. Đọc theo lô, không theo số HV. */
function baoViecMoi(moi: readonly { lenh: number; viec: number; banGiao: boolean }[], boi: number | null, homNay: string, coLuot = false, tinNgay: readonly ViecLuot[] = []): void {
  if (laNangCap()) return;
  if (!moi.length) { if (tinNgay.length) baoViecLuot(boi, tinNgay, !coLuot); return; }
  const rows = new Map((db().prepare(`SELECT l.id, l.student_id AS sid, l.lop_nguon_id AS ln, l.tuan_bat_dau AS tuan, l.xac_nhan_luc AS xn, s.full_name AS hv, cn.code AS nguon, cd.code AS dich,
      (SELECT json_group_object(v.id, COALESCE(v.phu_trach_id, v.nguoi_luat)) FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = l.id) AS giu,
      (EXISTS (SELECT 1 FROM lenh_chuyen_lop k WHERE k.lop_nguon_id = l.lop_nguon_id AND k.id != l.id)
        OR EXISTS (SELECT 1 FROM viec_nhan_tin_dong d JOIN viec_nhan_tin_dong k ON k.viec_id = d.viec_id AND k.id != d.id WHERE d.lenh_id = l.id)) AS co_khac
    FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes cn ON cn.id = l.lop_nguon_id JOIN classes cd ON cd.id = l.lop_dich_id WHERE l.id IN (${DS_JSON})`)
    .all(J(moi.map((x) => x.lenh))) as { id: number; sid: number; ln: number; tuan: string; xn: string | null; hv: string; nguon: string; dich: string; giu: string; co_khac: number }[]).map((r) => [r.id, r]));
  const lop = [...new Set([...rows.values()].map((r) => r.ln))], chinh = phuTrachChinh(lop);
  const giuBg = new Map(lop.map((c) => [c, giaoCua('ban_giao', c)?.pt ?? chinh.get(c)?.id ?? null]));   // một lần mỗi lớp, không theo số HV
  const lopBg = [...new Set(moi.filter((x) => x.banGiao && !rows.get(x.lenh)!.xn).map((x) => rows.get(x.lenh)!.ln))];
  const gvbm = new Map<number, Set<number>>();   // lệnh → GV bộ môn còn môn phải ghi
  if (lopBg.length) for (const v of viecBanGiao(null, null, lopBg)) if (v.loai === 'gvbm') for (const [l] of v.lenhEm) (gvbm.get(l) ?? gvbm.set(l, new Set()).get(l)!).add(v.userId);
  const viecMoi = moi.flatMap(({ lenh, viec, banGiao }) => {
    const r = rows.get(lenh)!, chung = { sid: r.sid, hv: r.hv, lop: r.ln, chu: chuViecMoi(r, homNay) };
    const giu = giuBg.get(r.ln);
    return [{ u: (JSON.parse(r.giu) as Record<string, number | null>)[viec], khoa: `cl-nt:${viec}:${lenh}` },
      ...(banGiao && !r.xn ? [...new Set([giu, ...(gvbm.get(lenh) ?? [])])].map((u) => ({ u, khoa: `cl-bg:${r.ln}:${lenh}` })) : [])].flatMap((x) => (x.u ? [{ ...chung, u: x.u, khoa: x.khoa }] : []));
  });
  baoViecLuot(boi, [...tinNgay.filter((x) => !viecMoi.some((v) => v.u === x.u && v.sid === x.sid)), ...viecMoi], !coLuot && [...rows.values()].some((r) => r.co_khac));   // Q8: lớp / việc chưa có lượt chuyển nào khác → không có tin cũ để gộp
}

/** Đổi tuần (cùng lớp đến): tin "Việc mới" CHƯA ĐỌC của người giữ Nhận thông tin và Bàn giao ghi tuần mới, cùng chữ với `baoViecMoi`. */
function suaTinViecMoi(ds: readonly { lenh: number; viec: number }[], homNay: string): void {
  if (!ds.length) return;
  const chu = new Map((db().prepare(`SELECT l.id, l.lop_nguon_id AS ln, l.tuan_bat_dau AS tuan, cn.code AS nguon, cd.code AS dich FROM lenh_chuyen_lop l JOIN classes cn ON cn.id = l.lop_nguon_id JOIN classes cd ON cd.id = l.lop_dich_id
    WHERE l.id IN (${DS_JSON})`).all(J(ds.map((x) => x.lenh))) as { id: number; ln: number; tuan: string; nguon: string; dich: string }[]).map((r) => [r.id, { ln: r.ln, chu: chuViecMoi(r, homNay) }]));
  suaChuLuot(new Map(ds.flatMap((x) => { const c = chu.get(x.lenh)!; return [[`cl-nt:${x.viec}:${x.lenh}`, c.chu], [`cl-bg:${c.ln}:${x.lenh}`, c.chu]] as [string, string][]; })));
}

/** N204 H1 (migration `prN204Khung`): đồng bộ khung việc chính của các lô chứa `lenhIds` — tên, HV, trạng thái (câu: `viecChinhLenh`). */
export function dongBoKhungChuyenLop(lenhIds: readonly number[], /** null: không gửi tin. */ boi: number | null = 0, daBao?: readonly number[]): void {
  if (!lenhIds.length) return;
  const { lan } = viecChinhLenh(lenhIds, boi === null ? ngayCho(lenhIds) : demoToday(), boi, daBao);
  dongBoAdminChuyen(lan, boi, { hoanTac: boi === null, im: new Set(daBao) });
}
/** Xét lại việc mà không ai đổi quyết định (Hoàn tác, xoá, khôi phục HV): quyết định hẹn đã tới tuần mà còn chờ vẫn là hẹn, không phải "làm ngay" → tính như ngày trước tuần sớm nhất. */
const ngayCho = (lenhIds: readonly number[]): string => {
  const homNay = demoToday(), t = (db().prepare(`SELECT MIN(y.tuan_bat_dau) AS t FROM lenh_chuyen_lop x JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh
      WHERE x.id IN (SELECT value FROM json_each(?)) AND y.trang_thai = 'cho'`).get(J(lenhIds)) as { t: string | null }).t;
  return t && t <= homNay ? addDays(t, -1) : homNay;
};
/** Sau khi đảo một lần "Ngay hôm nay" (Hoàn tác không chụp việc Admin đang có): việc, tin của Admin về đúng các quyết định đang chờ lại; Admin đã xong việc của HV khác thì HV trở lại có việc mới. */
export function traAdminChuyen(lenhIds: readonly number[], boi: number): void {
  if (!lenhIds.length) return;
  dongBoAdminChuyen(viecChinhLenh(lenhIds, ngayCho(lenhIds), null).lan, boi, { hoanTac: true });
  tinLenhMoViecChinh(lenhIds);
}
/** Admin đang giữ việc còn mở của HV ở lần hẹn (quyết định này vừa đổi sang làm ngay). */
const giuAdmin = (l: LenhAdmin): number | null => (db().prepare(`SELECT c.assignee_user_id AS u FROM tasks v JOIN tasks c ON c.parent_task_id = v.id JOIN task_students s ON s.task_id = c.id AND s.student_id = ?1
    WHERE v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa IN ${LO_LENH_SQL('?2')} AND c.title LIKE '${DAU_ADMIN}%' AND c.progress NOT IN ('done', 'stopped') ORDER BY c.id DESC LIMIT 1`).get(l.student_id, l.id) as { u: number | null } | undefined)?.u ?? null;
/** N569: Lộ trình mới sang lớp khác làm ngay, có "Tạo việc": việc của Admin nằm dưới việc chính Lộ trình mới, cùng chỗ với việc GVCN lớp mới (`viecGvcnMoi.ts`). */
function lanNgay(ds: readonly LenhAdmin[], boi: number | null, homNay: string): LanChuyen[] {
  return ds.flatMap((l): LanChuyen[] => {
    if (!boi || !adminO(l.cnd).some((u) => u !== boi)) return [];
    const khoa = (db().prepare('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(l.student_id) as { id: number }).id, cu = docViecChinh('lo_trinh_moi', [khoa]).get(khoa);
    const chinh = cu && cu.progress !== 'done' && cu.progress !== 'stopped' ? cu.id : taoViecChinh('lo_trinh_moi', [{ khoa, boi, tieuDe: `Lộ trình mới · ${l.hv}`, moTa: noiDungChuyen([l], homNay).dong.join('\n'), cn: l.cnd, lop: l.lop_dich_id, hv: [l.student_id], han: homNay }]).get(khoa)!;
    return [{ chinh, loai: 'lo_trinh_moi', ds: [l], cnn: l.cnn, giu: giuAdmin(l), chu: 'Quyết định chuyển lớp đã huỷ hoặc đổi' }];
  });
}

/** Lý do Dừng hẳn việc chính khi lệnh thôi sinh việc (hiện ở việc). */
const DUNG_CHINH: Record<Exclude<TrangLenh, 'sinh'>, string> = { huy: 'Quyết định chuyển lớp đã huỷ', ngay: 'Chuyển lớp ngay hôm nay', tat: 'Bỏ tích "Cần bàn giao"' };
/**
 * PR-84 (N291 C5) TRONG tx: khung đã có → mô tả + người phụ trách theo quyết định MỚI. Người đã sửa khung thì giữ chữ của họ; người đã đổi phụ trách thì giữ người đó;
 * người phụ trách còn là người ra một quyết định của lô → giữ. Hạn theo hạn mới của các bước (như lúc tạo khung), hạn sửa tay thì giữ. Hai câu đọc mỗi lô, ghi chỉ khi đổi. Trả các bước đã dựng cho `datTheoCon` dùng lại.
 * ponytail: nhật ký sửa việc không ghi sửa ô nào → có lần sửa tay bất kì là thôi ghi mô tả; cần chính xác hơn thì nhật ký phải ghi ô mô tả.
 */
function theoQuyetDinh(ds: readonly { id: number; khoa: number; moTa: string; raLenh: number[] }[], luc: string): BuocMo | undefined {
  const cu = new Map((db().prepare(`SELECT t.id, t.note, t.due_date AS han, t.assignee_user_id AS pt,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'due_date' AND h.actor_user_id IS NOT NULL) AS han_tay,
      EXISTS (SELECT 1 FROM audit_logs a WHERE a.entity_type = 'task' AND a.entity_id = t.id AND a.action = 'mgmt_task.edit') AS sua_tay,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'assignee_user_id' AND h.actor_user_id IS NOT NULL) AS doi_tay
    FROM tasks t WHERE t.id IN (${DS_JSON})`).all(J(ds.map((d) => d.id))) as { id: number; note: string | null; han: string | null; pt: number | null; han_tay: number; sua_tay: number; doi_tay: number }[]).map((r) => [r.id, r]));
  /* Mô tả ghi lớp, tuần của mọi HV: mô tả không đổi thì hạn cũng không đổi, khỏi dựng tuyến. */
  const buoc = ds.some((d) => { const c = cu.get(d.id)!; return !c.han_tay && (c.sua_tay || c.note !== d.moTa); }) ? docBuocMo(ds.map((d) => d.khoa)) : undefined;
  for (const d of ds) {
    const c = cu.get(d.id)!, han = c.han_tay ? null : hanBuocMo(buoc, d.khoa);
    if (han && han !== c.han) db().prepare('UPDATE tasks SET due_date = ?, updated_at = ? WHERE id = ?').run(han, luc, d.id);
    if (!c.sua_tay && c.note !== d.moTa) db().prepare('UPDATE tasks SET note = ?, updated_at = ? WHERE id = ?').run(d.moTa, luc, d.id);
    if (c.doi_tay || (c.pt !== null && d.raLenh.includes(c.pt))) continue;
    db().prepare('UPDATE tasks SET assignee_user_id = ?, assignee_name = NULL, updated_at = ? WHERE id = ?').run(d.raLenh[0], luc, d.id);
    db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'assignee_user_id', ?, ?, 'Theo quyết định chuyển lớp', NULL, ?)`)
      .run(d.id, c.pt === null ? null : String(c.pt), String(d.raLenh[0]), luc);
  }
  return buoc;
}
/**
 * N204 H1 (chủ SP 11/12 — thay S3 D1 L30 "mỗi em một việc chính"): MỘT khung việc chính mỗi LẦN chuyển (lô = lớp nguồn × ngày ra lệnh, `tuyenChinh.ts`), neo = lệnh
 * nhỏ nhất của lô. Lô còn lệnh sinh việc: chưa có khung → tạo (người phụ trách = người ra lệnh; khung không là việc cần làm — chỉ ở Đang theo dõi), máy đã dừng → mở lại;
 * tên + HV theo các em còn sinh việc; rồi tự xong / mở lại theo việc con. Lô hết lệnh sinh việc (huỷ / chuyển ngay / bỏ "Cần bàn giao") → Dừng hẳn, lý do theo lệnh vừa đổi.
 * Câu: lô + tên (1) · khung (1) · ghi khi đổi.
 */
function viecChinhLenh(lenhIds: readonly number[], homNay: string, boi: number | null, daBao?: readonly number[]): { /** Việc chính vừa xét, cho việc của Admin (`dongBoAdminChuyen`). */ lan: LanChuyen[]; dong: LenhAdmin[] } {
  const lo = db().prepare(`SELECT l.id, l.student_id, l.lop_nguon_id, l.lop_dich_id, l.tuan_bat_dau, l.trang_thai, l.nguoi_ra_lenh, l.han_gvcn, l.ngay_ra_lenh, l.huong, l.ly_do,
      s.full_name AS hv, cn.code AS nguon, cn.branch_id AS cnn, cd.code AS dich, cd.branch_id AS cnd FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id
      JOIN classes cn ON cn.id = l.lop_nguon_id LEFT JOIN classes cd ON cd.id = l.lop_dich_id
     WHERE l.id IN (SELECT y.id FROM lenh_chuyen_lop x JOIN lenh_chuyen_lop y ON y.lop_nguon_id = x.lop_nguon_id AND y.ngay_ra_lenh = x.ngay_ra_lenh
       WHERE x.id IN (SELECT value FROM json_each(?))) ORDER BY l.id`).all(J(lenhIds)) as (Lenh & { ngay_ra_lenh: string; huong: string; ly_do: string | null;
         hv: string; nguon: string; cnn: number | null; dich: string | null; cnd: number | null })[];
  const theoLo = new Map<string, typeof lo>();
  for (const l of lo) { const k = `${l.lop_nguon_id}:${l.ngay_ra_lenh}`; (theoLo.get(k) ?? theoLo.set(k, []).get(k)!).push(l); }
  const co = docViecChinh('chuyen_lop', lo.map((l) => l.id));
  const khung = (ds: typeof lo) => ds.map((l) => co.get(l.id)).filter((x): x is DongChinh => !!x).at(-1);
  const sinh = [...theoLo.values()].map((ds) => {
    const sinh = ds.filter((l) => trangLenh(l, homNay) === 'sinh'), kh = khung(ds);
    /* PR-84 (N291 C4): huỷ / sửa HV cuối cùng còn chờ mà HV khác của lô ĐÃ sang lớp theo tuyến → khung còn là của các HV đó: không "Dừng hẳn", theo việc con. */
    return { ds, sinh, kh, hv: sinh.length || !kh ? sinh : ds.filter((l) => l.trang_thai === 'da_chuyen' && !lenhIds.includes(l.id) && lenhDemHv(l)) };
  });
  /* Lô hết lệnh sinh việc → Dừng hẳn, lý do theo lệnh vừa đổi của lô. */
  const dung = sinh.filter((x) => !x.hv.length && x.kh).map((x) => ({ kh: x.kh!, t: trangLenh(x.ds.find((d) => lenhIds.includes(d.id)) ?? x.ds[0], homNay) as Exclude<TrangLenh, 'sinh'>, ds: x.ds }));
  /* Đợt 66a: làm ngay thì HV chuyển thật, mỗi người đã có tin riêng (vào lớp, Bàn giao) → việc chính dừng không tin. */
  const boQua = [...(daBao ?? []), ...adminDaBiet(dung.filter((x) => x.t !== 'ngay').map((x) => x.kh.id))];
  for (const t of ['huy', 'ngay', 'tat'] as const) dungViecChinh(dung.filter((x) => x.t === t).map((x) => x.kh), DUNG_CHINH[t], t === 'ngay' ? null : boi, boQua);
  /* Lần lưu này vừa huỷ quyết định của các HV `hv`, không ai trong đó còn quyết định nào của lô. */
  const daHuy = (ds: typeof lo) => (hv: readonly number[]) => { const cua = ds.filter((l) => hv.includes(l.student_id)); return cua.some((l) => lenhIds.includes(l.id)) && cua.every((l) => trangLenh(l, homNay) === 'huy'); };
  const lan: LanChuyen[] = dung.map((x) => ({ chinh: x.kh.id, ds: [], cnn: null, chu: DUNG_CHINH[x.t], ngay: x.t === 'ngay', daHuy: daHuy(x.ds) }));
  const con = sinh.filter((x) => x.hv.length);
  /* Đợt 63d: người đã dừng tay cả tuyến mà quyết định vừa đổi lại sinh việc (thêm HV cùng ngày) → việc đó cần việc chính đang mở. */
  const lai = new Map(moLaiViecChinh(con.flatMap((x) => (x.kh && x.sinh.length ? [x.kh] : [])), boi, (d) => con.some((x) => x.kh === d && x.sinh.some((l) => lenhIds.includes(l.id)))).map((r) => [r.id, r]));
  /* N219 A3: cùng cách đếm đầu Tuyến (`dungChuyenLopLo`) — lệnh đã chuyển vẫn tính; ⊇ `sinh` nên không rỗng. Tên, mô tả và "Liên quan" cùng MỘT tập HV (PR-84). */
  const emCua = (x: (typeof con)[number]) => x.ds.filter(lenhDemHv);
  const ten = (x: (typeof con)[number]) => {
    const em = emCua(x);
    const d = [...new Set(em.map((l) => l.dich).filter(Boolean))];
    return em.length === 1 ? `Chuyển lớp · ${em[0].hv} · ${em[0].nguon} → ${em[0].dich}`
      : `Chuyển lớp · ${em[0].nguon} → ${d.length > 2 ? `${d.length} lớp` : d.join(', ')} · ${em.length} HV`;
  };
  /* Mô tả theo ký hiệu N156 (`**đậm**`, dòng "- ", L30). Cả lô cùng lớp đích · tuần · hướng · lý do → các dòng chung + một dòng tên HV (N623: luôn biết ai chuyển);
     lô lẫn → mỗi em một dòng. */
  const moTa = (x: (typeof con)[number]) => {
    const em = emCua(x), l = em[0];
    const nhan = (e: typeof l) => [e.dich, tuanLich(e.tuan_bat_dau, homNay), NHAN_HUONG[e.huong] ?? e.huong, e.ly_do?.trim() ?? ''];
    const chung = em.every((e) => nhan(e).join('|') === nhan(l).join('|'));
    return (chung ? [`**${l.nguon} → ${l.dich}**`, `- Bắt đầu ở lớp mới: ${nhan(l)[1]}`, `- Hướng: ${nhan(l)[2]}`, ...(nhan(l)[3] ? [`- Lý do: ${nhan(l)[3]}`] : []),
      ...(em.length > 1 ? [`- ${em.length} HV: ${em.map((e) => e.hv).sort(soTenViet).join(', ')}`] : [])]
      : [`**${l.nguon} · ${em.length} HV**`, ...em.map((e) => `- ${e.hv} → ${nhan(e).filter(Boolean).join(' · ')}`)]).join('\n');
  };
  /* Khung đã có: tên + HV theo các em của lô (sửa / huỷ một em → khung đổi theo). ponytail: tên do máy đặt — người đổi tên khung thì lần đổi lô sau ghi đè. */
  const sua = con.filter((x) => x.kh);
  let buoc: BuocMo | undefined;
  if (sua.length) {
    if (boi !== null) ghiVuaSinh(sua.filter((x) => x.sinh.some((l) => lenhIds.includes(l.id))).map((x) => x.kh!.id));   // Đợt 43c: HV sau của cùng lần chuyển vào việc đang mở
    const luc = nowIso();
    for (const x of sua) if (x.kh!.title !== ten(x)) db().prepare('UPDATE tasks SET title = ?, updated_at = ? WHERE id = ?').run(ten(x), luc, x.kh!.id);
    buoc = theoQuyetDinh(sua.map((x) => ({ id: x.kh!.id, khoa: x.kh!.k, moTa: moTa(x), raLenh: x.hv.map((l) => l.nguoi_ra_lenh) })), luc);
    const cap = sua.flatMap((x) => emCua(x).map((l) => [x.kh!.id, l.student_id]));
    db().prepare(`DELETE FROM task_students WHERE task_id IN (${DS_JSON}) AND case_id IS NULL
        AND (task_id, student_id) NOT IN (SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?))`).run(J(sua.map((x) => x.kh!.id)), J(cap));
    chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', cap.map(([t, s2]) => [t, s2, luc]));
  }
  datTheoCon(sua.map((x) => lai.get(x.kh!.id) ?? x.kh!), boi, false, buoc);
  const moi = con.filter((x) => !x.kh);
  const cu = (x: (typeof con)[number], chinh: number | undefined): LanChuyen[] => (chinh ? [{ chinh, moi: !x.kh, kh: x.kh, ds: emCua(x), cnn: x.ds[0].cnn, chu: 'Quyết định chuyển lớp đã huỷ hoặc đổi', daHuy: daHuy(x.ds) }] : []);
  lan.push(...sua.flatMap((x) => cu(x, x.kh!.id)));
  const id = taoViecChinh('chuyen_lop', moi.map((x) => {
    const l = x.sinh[0];
    return { khoa: x.ds[0].id, boi: l.nguoi_ra_lenh, tieuDe: ten(x), moTa: moTa(x), cn: l.cnn ?? null, lop: l.lop_nguon_id, hv: emCua(x).map((e) => e.student_id) };
  }));
  lan.push(...moi.flatMap((x) => cu(x, id.get(x.ds[0].id))));
  return { lan, dong: lo };
}

/**
 * S3 L30 / L34 (chủ SP 07/12: "nếu không sinh việc thì sẽ sinh thông báo thôi"): lệnh "Từ tuần …" bỏ tích "Cần bàn giao" → CHUÔNG cho người lẽ ra nhận việc của tuyến:
 * GVCN lớp nguồn (không có → Head) · TVV của em (không còn vai → Lead TVV → Head, N76b) · BPXL lớp đích (người nhận Nhận thông tin). Khoá chống trùng theo lệnh — sửa lệnh không báo lại.
 * Theo LÔ: một câu đọc lệnh + câu của các hàm chọn người (một lần cho cả lô). Không gì khi lô không có lệnh tắt.
 */
function baoKhongBanGiao(lenhIds: readonly number[], boi: number | null, /** N569: nhận tin của Admin, gửi cùng lượt với tin chuyển ngay (nhiều HV một tin). */ tinAdmin: ViecLuot[],
  /** Đợt 71l: HV mà lần lưu này đã gửi tin việc Trao đổi với PH ("Báo lại") → người giữ việc đó thôi tin này. */ coViecPh: ReadonlySet<number>): Set<number> {
  const biet = new Set<number>();
  if (!lenhIds.length) return biet;
  const rows = db().prepare(`SELECT l.id, l.student_id, l.lop_nguon_id, l.lop_dich_id, l.tuan_bat_dau, s.full_name AS hv, s.consultant_user_id AS tvv, cn.code AS nguon, cn.branch_id AS cnn,
      cd.code AS dich, cd.branch_id AS cnd FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id JOIN classes cn ON cn.id = l.lop_nguon_id
      JOIN classes cd ON cd.id = l.lop_dich_id WHERE l.id IN (${DS_JSON})`).all(J(lenhIds)) as any[];
  const chinh = phuTrachChinh(rows.map((r) => r.lop_nguon_id));
  const chon = boChonNhanTin(cvxlCacLop(rows.map((r) => r.lop_dich_id)));
  const homNay = demoToday();
  for (const r of rows) {
    /* N200 ④ (N76b): em chưa có TVV → Lead TVV chi nhánh → Head, như lúc sinh việc thật (`chotLeadBaoPh`). */
    const ph = r.tvv && tvvConVai(r.tvv, r.cnn) ? r.tvv : leadTvvCua(r.cnn) ?? headCua(r.cnn);
    const nhan = new Set([chinh.get(r.lop_nguon_id)?.id, ph, chon(r.lop_dich_id, r.cnd)].filter((u): u is number => u != null && u !== boi));
    if (coViecPh.has(r.student_id) && nhan.delete(ph)) biet.add(ph);
    for (const u of new Set([...adminO(r.cnd), ...adminO(r.cnn)])) if (u !== boi && !nhan.has(u) && !(u === ph && biet.has(u) && coViecPh.has(r.student_id))) {
      biet.add(u);
      tinAdmin.push({ u, sid: r.student_id, hv: r.hv, lop: r.lop_dich_id, khoa: `cl-ngay:0:${r.id}`, chu: `${r.nguon} → ${r.dich} · ${tuanLich(r.tuan_bat_dau, homNay)} · không cần bàn giao` });
    }
    for (const u of nhan) {
      biet.add(u);
      notify({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `Chuyển lớp · ${r.hv} · ${r.nguon} → ${r.dich}`,
        body: `${tuanLich(r.tuan_bat_dau, homNay)} · không cần bàn giao`, entityType: 'class', entityId: r.lop_dich_id, dedupKey: `cl-khong-bg:${r.id}` });
    }
  }
  return biet;
}

/** Id lệnh MỚI NHẤT của các em ở lớp nguồn — sau upsert / thi hành ngay của `raLenh` (một câu). */
export function lenhVuaLuu(lopNguonId: number, sids: readonly number[]): number[] {
  if (!sids.length) return [];
  return (db().prepare(`SELECT MAX(id) AS id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND trang_thai != 'huy' AND student_id IN (${DS_JSON}) GROUP BY student_id`)
    .all(lopNguonId, J(sids)) as { id: number }[]).map((r) => r.id);
}

// ---------------------------------------------------------------- TVV · Trao đổi với PH · Chuyển lớp

/** Việc gộp Kết quả Final: bỏ phần chuyển lớp, việc còn. */
export function tachBaoPh(ids: readonly number[]): void {
  if (ids.length) db().prepare(`UPDATE viec_bao_ph SET lenh_chuyen_id = NULL, lenh_mau = NULL, nhan = REPLACE(nhan, '${GOP}', ''), han = MIN(han, ?2) WHERE id IN (SELECT value FROM json_each(?1))`).run(J(ids), hanBaoPh(demoToday(), 'test'));
}
/** Quyết định và việc báo PH của MỘT HV, đủ để trả lời "PH đang tin gì". `luc`: lúc quyết định thành sự thật (đã chuyển: lúc chạy; còn lại: lúc ra). `lan`: lần "đã báo" sau cùng của việc. */
type QdPh = { id: number; nguon: number; dich: number | null; tuan: string; tt: string; bg: number; ra: string; luc: string; huy: string; /** Bảo lưu, Dừng học đã chạy mà HV đã Quay lại học. */ ve?: number };
type ViecPh = { id: number; lenh: number; trang_thai: string; bo_ly_do: string | null; lenh_mau: string | null; nhan: string; phoi_hop_id: number | null; tao_luc: string; pt: number | null; lan: number | null; bo_luc: string | null; bao: string | null };
/** MỘT câu cho cả lô HV. `lop`: lớp HV đang học (null: đang Lưu trữ). HV đã Quay lại học thì việc máy đóng lúc vào Lưu trữ tính như còn nợ (Đợt 76b, N581 câu 28). */
function docPh(sids: readonly number[]): Map<number, { qd: QdPh[]; viec: ViecPh[]; lop: number | null }> {
  const dangHoc = `(SELECT e.class_id FROM enrollments e WHERE e.student_id = s.value AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)`;
  return new Map((db().prepare(`SELECT s.value AS sid, ${dangHoc} AS lop,
      (SELECT json_group_array(json_object('id', l.id, 'nguon', l.lop_nguon_id, 'dich', l.lop_dich_id, 'tuan', l.tuan_bat_dau, 'tt', l.trang_thai, 'bg', l.han_gvcn IS NOT NULL, 'ra', l.ngay_ra_lenh,
        'luc', COALESCE(CASE WHEN l.trang_thai = 'da_chuyen' THEN l.thi_hanh_luc END, l.tao_luc), 'huy', COALESCE(l.huy_luc, l.tao_luc),
        've', l.lop_dich_id IS NULL AND l.trang_thai = 'da_chuyen' AND ${dangHoc} IS NOT NULL)) FROM lenh_chuyen_lop l WHERE l.student_id = s.value) AS qd,
      (SELECT json_group_array(json_object('id', v.id, 'lenh', v.lenh_chuyen_id, 'trang_thai', v.trang_thai, 'bo_ly_do', CASE WHEN v.bo_ly_do = 'system_luu_tru' AND ${dangHoc} IS NOT NULL THEN 'system_lenh_da_chay' ELSE v.bo_ly_do END, 'lenh_mau', v.lenh_mau, 'nhan', v.nhan, 'phoi_hop_id', v.phoi_hop_id, 'tao_luc', v.tao_luc, 'pt', v.phu_trach_id,
        'bo_luc', v.bo_luc, 'lan', (SELECT MAX(n.id) FROM viec_bao_ph_lan n WHERE n.viec_id = v.id AND n.ket_qua = 'da_bao'), 'bao', (SELECT MAX(n.ghi_luc) FROM viec_bao_ph_lan n WHERE n.viec_id = v.id AND n.ket_qua = 'da_bao'))) FROM (SELECT * FROM viec_bao_ph WHERE student_id = s.value AND lenh_chuyen_id IS NOT NULL ORDER BY id) v) AS viec
      FROM json_each(?) s`).all(J([...new Set(sids)])) as { sid: number; lop: number | null; qd: string; viec: string }[]).map((r) => [r.sid, { qd: JSON.parse(r.qd), viec: JSON.parse(r.viec), lop: r.lop }]));
}
type CanBao = { /** Việc dùng tiếp (đang mở, máy đã đóng, hoặc người dùng đã bỏ); không có thì sinh việc tên `nhan`. */ cu?: ViecPh; nhan: string; lenh: QdPh; mau: string };
/**
 * Đợt 71l, MỘT chỗ trả lời "PH đang tin gì, còn phải báo gì" cho mọi đường (quyết, sửa, huỷ, Ngay, tới tuần, TVV mở lại / ghi lại, Hoàn tác, hộp trước khi lưu), tính từ sự thật đã lưu:
 *  ① PH đang tin HV ở lớp nào = lần báo xong sau cùng trên mọi quyết định của HV ("Báo lại · Huỷ" nghĩa là vẫn ở lớp đi). Chưa nghe lần nào: lớp trước quyết định đầu tiên mà việc báo của nó còn nợ (`no`), không nợ thì coi như PH đã biết.
 *  ② HV ở hoặc sắp sang lớp nào = quyết định đang chờ, không có thì lớp HV đang ở.
 *  ③ khác nhau thì đúng MỘT việc nói đúng ②, giống nhau thì không việc nào. "Từ tuần" có Cần bàn giao: PH phải biết đúng cả tuần. "Ngay hôm nay", không bàn giao mà PH chưa nghe gì, không nợ: không việc (N73, N563).
 * `vuaLuu`: quyết định vừa lưu (việc của chính nó không phải nợ khi nó là Ngay). `viecMo`: việc TVV vừa mở lại → HV đã sang lớp thì PH lại chưa được báo.
 */
function canBaoPh(qd: readonly QdPh[], moiViec: readonly ViecPh[], o: { vuaLuu?: readonly number[]; viecMo?: number; /** Lớp HV đang học thật. */ lop?: number | null } = {}): { trang: TrangLenh; id: number | null; can: CanBao | null; /** ①: lớp PH đang tin; `mau` = "lớp|tuần" của lần báo xong sau cùng. */ tin?: number | null; mau?: string | null } {
  const thuTu = [...qd].sort((a, b) => Number(a.tt === 'cho') - Number(b.tt === 'cho') || (a.luc < b.luc ? -1 : a.luc > b.luc ? 1 : a.id - b.id)), vi = (id?: number) => thuTu.findIndex((l) => l.id === id), viec = moiViec.filter((v) => v.lenh_mau && vi(v.lenh) >= 0);
  const cuoi = thuTu.at(-1);
  if (!cuoi) return { trang: 'huy', id: null, can: null };
  const cho = cuoi.tt === 'cho' ? cuoi : undefined, chay = thuTu.filter((l) => l.tt === 'da_chuyen' && l.dich != null), vao = chay.at(-1);
  /* Đang chờ hoặc đang Bảo lưu, Dừng học: không báo gì mới (LOI-4). Việc đang mở mà đúng lớp HV đang ở thì giữ, trừ "Báo lại · Huỷ" của chính quyết định vừa sửa sang nghỉ. */
  const nghi = cuoi.tt !== 'huy' && cuoi.dich == null && !cuoi.ve;
  /* HV rời lớp đó bằng đường khác (không có quyết định) thì quyết định đã chạy không còn nói HV ở đâu. */
  const conO = vao && (o.vuaLuu?.includes(vao.id) || (o.lop ?? vao.dich) === vao.dich) && !thuTu.slice(vi(vao.id) + 1).some((l) => l.nguon !== vao.dich) ? vao : undefined;
  const d = cho?.dich != null ? cho : conO, trang: TrangLenh = nghi || !d ? 'huy' : d.tt === 'cho' ? (d.bg ? 'sinh' : 'tat') : 'ngay';   // tới tuần mà chưa chạy được: vẫn là đang chờ

  /* ① */
  const lopNghe = (v: ViecPh): number => (v.lenh_mau === 'huy' ? thuTu[vi(v.lenh)].nguon : Number(v.lenh_mau!.split('|')[0]));
  let nghe = viec.filter((v) => v.trang_thai === 'xong').sort((a, b) => (a.lan ?? 0) - (b.lan ?? 0) || a.id - b.id).at(-1);
  if (nghe) {
    /* PH đã biết đúng, rồi HV đổi lớp bằng đường khác: lần quyết sau là chuyện mới. */
    const k = thuTu[vi(nghe.lenh)], o1 = k.tt === 'da_chuyen' ? k.dich : k.nguon, sau = thuTu[vi(k.id) + 1];
    if (lopNghe(nghe) === o1 && sau && sau.nguon !== o1) nghe = undefined;
  }
  let no: number | null = null, veDung = false;   // veDung: HV đã về đúng lớp PH vẫn tin
  for (const k of chay) {
    const cua = viec.filter((v) => v.lenh === k.id && v.lenh_mau !== 'huy' && v.trang_thai !== 'xong'), sau = cua.at(-1);
    if (cua.some((v) => (v.trang_thai === 'mo' && !(k === d && o.vuaLuu?.includes(k.id))) || v.bo_ly_do === 'system_lenh_da_chay')) { no ??= k.nguon; veDung = false; }
    if (k.dich === no) veDung = true;
    if (k.dich === no || (sau?.trang_thai === 'bo' && !mayDong(sau))) no = null;   // về đúng lớp PH tin · TVV tự bỏ việc
  }
  if (trang === 'ngay' && !veDung && viec.some((v) => v.id === o.viecMo && v.trang_thai === 'mo')) no ??= d!.nguon;
  const tin = nghe ? lopNghe(nghe) : no;

  /* ③ */
  /* Việc bỏ (TVV bỏ, HV Tạm dừng) TRƯỚC lần báo sau cùng thì không còn trả lời cho điều PH vừa nghe. */
  const dung = (ds: readonly ViecPh[]) => ds.filter((v) => v.trang_thai === 'mo').at(-1) ?? ds.filter((v) => mayDong(v) || !(v.bo_luc && nghe?.bao && v.bo_luc < nghe.bao)).at(-1);
  const kq = (can: CanBao | null) => ({ trang, id: d?.id ?? null, tin, mau: nghe?.lenh_mau ?? null, can: nghi && !(can?.cu?.trang_thai === 'mo' && (can.mau !== 'huy' || can.cu.lenh !== cuoi.id)) ? null : can });
  const o2 = d?.dich ?? o.lop ?? cuoi.nguon, mau = d ? `${d.dich}|${d.tuan}` : 'huy';
  if (trang === 'sinh' ? nghe?.lenh_mau === mau : tin == null || tin === o2) return kq(null);
  const kNghe = nghe && thuTu[vi(nghe.lenh)];
  /* PH đang tin một quyết định đã huỷ rời lớp HV đang ở → "Báo lại · Huỷ"; không thì việc của quyết định đã đưa HV vào lớp. */
  if (!d || (d === conO && kNghe && kNghe.nguon === o2 && vi(kNghe.id) > vi(d.id))) {
    if (!nghe) return kq(null);
    const huy = thuTu.filter((l) => l.tt === 'huy' && l.nguon === o2).sort((a, b) => (a.huy < b.huy ? -1 : a.huy > b.huy ? 1 : a.id - b.id)).at(-1) ?? kNghe!;
    if (huy.nguon !== o2) return kq(null);   // HV đang học lớp thứ ba, không quyết định nào nói tới: việc sẽ nói sai lớp
    return kq({ cu: dung(viec.filter((v) => v.lenh_mau === 'huy' && v.trang_thai !== 'xong' && lopNghe(v) === o2 && (v.trang_thai === 'mo' || (v.id > nghe!.id && (mayDong(v) || v.lenh === huy.id))))), nhan: NHAN_BAO_PH_CL.huy, lenh: huy, mau: 'huy' });
  }
  return kq({ cu: dung(viec.filter((v) => v.lenh === d.id && v.lenh_mau !== 'huy' && v.trang_thai !== 'xong' && (v.trang_thai === 'mo' || v.id > (nghe?.id ?? 0)))), lenh: d, mau,
    nhan: nghe && (tin !== d.nguon || nghe.lenh === d.id) ? NHAN_BAO_PH_CL.baoLai : NHAN_BAO_PH_CL.moi });
}
const mayDong = (v: { trang_thai: string; bo_ly_do: string | null }): boolean => v.trang_thai === 'bo' && !!v.bo_ly_do && v.bo_ly_do in LY_DO_LENH;
/** TRONG tx: TVV vừa mở lại hoặc ghi lại việc báo PH `viecId` của quyết định `lenhId` → tính lại. `boi`: người bấm. Một câu khi không có gì để tính (HV chỉ có quyết định đó, việc duy nhất, đúng lớp, tuần). */
export function baoPhTheoLenhCho(lenhId: number | null, viecId: number, boi: number): void {
  const l = lenhId == null ? undefined : db().prepare(`SELECT l.student_id AS sid FROM lenh_chuyen_lop l WHERE l.id = ?1 AND (l.trang_thai = 'huy' OR EXISTS (SELECT 1 FROM lenh_chuyen_lop o WHERE o.student_id = l.student_id AND o.id != l.id)
      OR EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = l.student_id AND v.lenh_chuyen_id IS NOT NULL AND CASE WHEN v.id = ?2 THEN v.lenh_mau IS NOT l.lop_dich_id || '|' || l.tuan_bat_dau ELSE v.trang_thai = 'mo' END))`).get(lenhId, viecId) as { sid: number } | undefined;
  if (l) tinhLaiBaoPh([l.sid], { viecMo: viecId, boi, cua: [lenhId!], vuaXong: true });   // việc chính của chính `lenhId`: nơi gọi tính
}
/** TRONG tx: việc báo PH của các HV tính lại từ sự thật đang có. */
export function tinhLaiBaoPh(sids: readonly number[], o: CachBaoPh = {}): void {
  const gom: TinGom = { khoa: [], ph: [], doi: [] };
  dongBoBaoPh(sids, demoToday(), gom, o);
  goTinGom(gom);
}
/**
 * TRONG tx, quanh `daoLai` một lần chuyển "Ngay hôm nay": TVV đã ghi, mở lại việc báo PH mà lần chuyển đó sinh / mở lại / đóng → lần ghi có thật, không bị xoá và không chặn Hoàn tác (409). Việc rời bản chụp (cùng người theo
 * dõi của nó); quyết định của nó sắp bị xoá thì gắn vào quyết định trước của HV ở lớp đi, hoặc quyết định đã đưa HV vào lớp đi; không có thì bỏ liên kết (id quyết định đã xoá được dùng lại cho HV khác).
 * `sauDao()`: tính lại điều PH đang tin.
 */
export function giuLanDaBao(g: BanGhiDao): { g: BanGhiDao; sauDao: () => void } {
  type Dong = Record<string, any>;
  const muc = JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: Dong[]; sau: Dong[] }[];
  const sinh = muc.filter((m) => m.bang === 'viec_bao_ph' && m.k !== 'xoa').flatMap((m) => m.sau.filter((d) => d.trang_thai && d.lenh_chuyen_id != null).map((d) => [d.id, J([d.trang_thai, d.bo_luc ?? null, d.lenh_mau ?? null])]));
  const lenh = muc.filter((m) => m.bang === 'lenh_chuyen_lop'), sids = [...new Set(lenh.flatMap((m) => m.sau.map((d, i) => (d.student_id ?? m.truoc[i]?.student_id) as number)))];
  const moi = new Set(lenh.filter((m) => m.k === 'tao').flatMap((m) => m.sau.map((d) => d.id as number)));
  /* Việc TVV đã ghi, mở lại sau lần chuyển, hoặc lần tính lại sau đó đã đổi, sinh. `giu`: có trong bản chụp, hoặc của quyết định sắp bị xoá. Không có việc nào như vậy: bản chụp trả đúng như trước, không tính lại. */
  const doi = !sids.length ? [] : db().prepare(`SELECT v.id, l.id AS lenh, j.value IS NOT NULL OR v.lenh_chuyen_id IN (SELECT value FROM json_each(?3)) AS giu, (SELECT MAX(o.id) FROM lenh_chuyen_lop o WHERE o.student_id = l.student_id AND o.id < l.id
        AND (o.lop_nguon_id = l.lop_nguon_id OR (o.trang_thai = 'da_chuyen' AND o.lop_dich_id = l.lop_nguon_id))) AS truoc
      FROM viec_bao_ph v JOIN lenh_chuyen_lop l ON l.id = v.lenh_chuyen_id LEFT JOIN json_each(?1) j ON json_extract(j.value, '$[0]') = v.id
      WHERE v.student_id IN (SELECT value FROM json_each(?4)) AND (CASE WHEN j.value IS NULL THEN v.tao_luc >= ?2 OR v.bo_luc >= ?2 ELSE json_array(v.trang_thai, v.bo_luc, v.lenh_mau) != json_extract(j.value, '$[1]') END
        OR EXISTS (SELECT 1 FROM viec_bao_ph_lan n WHERE n.viec_id = v.id AND n.ghi_luc >= ?2) OR EXISTS (SELECT 1 FROM viec_giao_lan n WHERE n.loai = 'bao_ph' AND n.ref_id = v.id AND n.truong = 'mo_lai' AND n.luc >= ?2))`)
    .all(J(sinh), g.luc, J([...moi]), J(sids)) as { id: number; lenh: number; giu: number; truoc: number | null }[];
  if (!doi.length) return { g, sauDao: () => {} };
  const sauDao = () => tinhLaiBaoPh(sids), giu = doi.filter((v) => v.giu);
  const ids = new Set(giu.map((v) => v.id));
  const cua = (bang: string, d: Dong) => (bang === 'viec_bao_ph' ? ids.has(d.id) : ['viec_theo_doi', 'viec_giao_lan'].includes(bang) && d.loai === 'bao_ph' && ids.has(d.ref_id));
  const con = muc.map((m) => { const i = m.sau.map((d, k) => (cua(m.bang, { ...m.truoc[k], ...d }) ? -1 : k)).filter((k) => k >= 0); return i.length === m.sau.length ? m : { ...m, truoc: i.map((k) => m.truoc[k]), sau: i.map((k) => m.sau[k]) }; }).filter((m) => m.sau.length);
  for (const v of giu) if (moi.has(v.lenh)) db().prepare(`UPDATE viec_bao_ph SET lenh_chuyen_id = ?1, lenh_mau = CASE WHEN ?1 IS NOT NULL THEN lenh_mau END,
      (trang_thai, bo_ly_do) = (SELECT 'bo', 'system_lenh_huy' WHERE ?1 IS NULL AND trang_thai = 'mo' UNION ALL SELECT trang_thai, bo_ly_do LIMIT 1) WHERE id = ?2`).run(v.truoc, v.id);
  return { g: { ...g, du_lieu: J(con) }, sauDao };
}
/** Quyết định `l` tới tuần có thể làm việc báo PH đang mở của HV thành thừa (PH đã tin HV ở lớp đó). Việc duy nhất của HV, của chính `l`, thì không. */
export const CON_BAO_PH_VAO_SQL = (l: string) => `(${l}.lop_dich_id IS NOT NULL AND EXISTS (SELECT 1 FROM viec_bao_ph v WHERE v.student_id = ${l}.student_id AND v.trang_thai = 'mo' AND v.lenh_chuyen_id IS NOT NULL
  AND (v.lenh_chuyen_id != ${l}.id OR EXISTS (SELECT 1 FROM viec_bao_ph x WHERE x.student_id = ${l}.student_id AND x.id != v.id AND x.lenh_chuyen_id IS NOT NULL))))`;
/** TRONG tx: quyết định "Từ tuần" vừa chạy → việc báo PH còn mở tính lại, một lần cho cả nhóm. `lenhIds`: chỉ quyết định có `CON_BAO_PH_VAO_SQL`. */
export function baoPhToiTuan(lenhIds: readonly number[]): void {
  if (!lenhIds.length) return;
  tinhLaiBaoPh((db().prepare(`SELECT student_id AS sid FROM lenh_chuyen_lop WHERE id IN (${DS_JSON})`).all(J(lenhIds)) as { sid: number }[]).map((r) => r.sid));
}
type CachBaoPh = { hoanTac?: boolean; /** Quyết định vừa lưu (`dongBoLienPhongLenh`). */ vuaLuu?: readonly number[]; /** Việc TVV vừa mở lại, ghi lại. */ viecMo?: number; boi?: number | null;
  /** Quyết định mà nơi gọi tự tính việc chính. */ cua?: readonly number[]; /** Có: gom quyết định cần tính lại việc chính vào đây, nơi gọi tính một lần. */ chinhKhac?: number[]; /** Người vừa ghi việc con: việc chính hết việc con mở thì tự xong như bấm tay. */ vuaXong?: boolean };
/** TRONG tx: việc báo PH của các HV theo `canBaoPh`. Trả HV vừa có việc mới (có tin). */
function dongBoBaoPh(sids: readonly number[], homNay: string, gom: TinGom, o: CachBaoPh = {}): Set<number> {
  if (!sids.length) return new Set();
  const conn = db(), hv = docPh(sids), viec = [...hv.values()].flatMap((x) => x.viec);
  const han = (tuan: string) => hanTruocTuanVao(tuan, homNay);   // N333: theo tuần vào của TỪNG lệnh
  const luc = nowIso();
  const them: [number, string, number, string, string][] = [];   // em · nhãn · lệnh · mẫu · hạn
  const gop: [number, number, string, string][] = [];            // việc Final · lệnh · mẫu · hạn
  const tach: number[] = [], tachNo: number[] = [];              // việc gộp: bỏ phần chuyển lớp · trong đó quyết định đã chạy, PH chưa được báo
  const dong: Record<string, number[]> = { system_lenh_huy: [], system_chuyen_ngay: [], system_lenh_khoi_phuc: [], system_khong_ban_giao: [], system_lenh_da_chay: [] };
  const moLai: number[] = [], huyLai: number[] = [];   // huyLai: "Báo lại · Huỷ" mở lại, có tin
  const mau: [number, string, string][] = [];   // việc · mẫu · hạn (mẫu đổi = lớp / tuần đổi → hạn theo tuần mới; hạn tự chọn `han_chon` không đụng)
  const canMoi: { sid: number; id: number; mau: string; han: string }[] = [];
  for (const [sid, x] of hv) {
    const { trang, id, can } = canBaoPh(x.qd, x.viec, { ...o, lop: x.lop }), chay = new Set(x.qd.filter((l) => l.tt === 'da_chuyen' && l.id !== id).map((l) => l.id));
    /* Chỉ giữ một việc, việc còn mở khác đóng: không xoá, Hoàn tác đảo được. Việc gộp Kết quả Final: việc còn, chỉ bỏ phần chuyển lớp. */
    for (const v of x.viec) if (v.trang_thai === 'mo' && v !== can?.cu) {
      if (v.phoi_hop_id) { tach.push(v.id); if (chay.has(v.lenh)) tachNo.push(v.id); }
      else dong[chay.has(v.lenh) ? 'system_lenh_da_chay' : { huy: 'system_lenh_huy', ngay: 'system_chuyen_ngay', tat: 'system_khong_ban_giao', sinh: 'system_lenh_khoi_phuc' }[trang]].push(v.id);
    }
    if (!can) continue;
    const h = can.mau === 'huy' ? hanChuNhat(homNay) : han(can.lenh.tuan);
    if (can.cu) {
      /* Người dùng đã bỏ việc: giữ (Khôi phục ở panel Trao đổi với PH). */
      if (mayDong(can.cu)) { moLai.push(can.cu.id); if (can.mau === 'huy') huyLai.push(can.cu.id); }
      if (mayDong(can.cu) || (can.cu.trang_thai === 'mo' && can.cu.lenh_mau !== can.mau)) mau.push([can.cu.id, can.mau, h]);
    } else if (can.nhan === NHAN_BAO_PH_CL.moi) canMoi.push({ sid, id: can.lenh.id, mau: can.mau, han: h });
    else them.push([sid, can.nhan, can.lenh.id, can.mau, h]);
  }
  /* Em cần việc mới: tìm việc "Kết quả Final" đang mở để GỘP (một câu cho cả lô). */
  if (canMoi.length) {
    const final = new Map((conn.prepare(`SELECT v.student_id AS sid, MIN(v.id) AS id FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
        JOIN assessment_attempts a ON a.id = x.attempt_id WHERE v.student_id IN (${DS_JSON}) AND v.trang_thai = 'mo' AND v.lenh_chuyen_id IS NULL
        AND x.kind = 'bao_ph_tvv' AND a.kind = 'final' GROUP BY v.student_id`).all(J(canMoi.map((l) => l.sid))) as { sid: number; id: number }[]).map((r) => [r.sid, r.id]));
    for (const l of canMoi) {
      const f = final.get(l.sid);
      if (f) { gop.push([f, l.id, l.mau, l.han]); final.delete(l.sid); } else them.push([l.sid, NHAN_BAO_PH_CL.moi, l.id, l.mau, l.han]);
    }
  }

  for (const [lyDo, ids] of Object.entries(dong)) if (ids.length) {
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = ?, bo_boi = NULL, bo_luc = ? WHERE trang_thai = 'mo' AND id IN (${DS_JSON})`).run(lyDo, luc, J(ids));
  }
  /* N305 ①: việc vừa đóng → bỏ dòng khỏi tin lượt của TVV. Tin lẻ không đụng: ẩn lúc đọc, việc mở lại thì tự hiện (`TIN_BAO_PH_DA_BO`).
     ponytail: việc mở lại thì dòng trong tin lượt không trở lại (việc vẫn ở Công việc) — cần thì báo lại như Bàn giao.
     Đợt 61: Hoàn tác thì tin lẻ cũng gỡ như tin Bàn giao, Nhận thông tin — việc này không mở lại, chốt lại là việc khác nên tin cũ sẽ hiện thành tin thứ hai. */
  const vuaDong = new Set(Object.values(dong).flat());
  (o.hoanTac ? gom.khoa : gom.ph).push(...viec.filter((v) => vuaDong.has(v.id)).map((v) => `bao-ph-moi:${v.id}:${v.tao_luc}`));
  gom.doi.push(...[...vuaDong].map((id) => `bao-ph-moi:${id}:${DOI}`));   // tin "Cập nhật" chưa đọc: lẻ hay gộp đều gỡ
  /* Mở lại: hạn ghi cùng mẫu ở câu sau (mốc mới ≥ hôm nay, không đỏ ngay). */
  if (moLai.length) conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_boi = NULL, bo_luc = NULL,
      han_chon = CASE WHEN han_chon >= ?2 THEN han_chon END WHERE trang_thai = 'bo' AND id IN (SELECT value FROM json_each(?1))`).run(J(moLai), homNay);
  if (mau.length) conn.prepare(`UPDATE viec_bao_ph SET lenh_mau = json_extract(j.value, '$[1]'), han = json_extract(j.value, '$[2]') FROM json_each(?1) j WHERE viec_bao_ph.id = json_extract(j.value, '$[0]')`).run(J(mau));
  suaTinBaoPh(mau.map((m) => m[0]), homNay);
  /* Phần chuyển lớp của lần đã chạy mà PH chưa nghe: để lại một việc đã đóng, như việc không gộp, để lần tính sau còn biết. */
  if (tachNo.length) conn.prepare(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, bo_ly_do, bo_luc, tao_luc, lenh_chuyen_id, lenh_mau)
      SELECT student_id, '${NHAN_BAO_PH_CL.moi}', han, 'bo', 'system_lenh_da_chay', ?2, ?2, lenh_chuyen_id, lenh_mau FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?1))`).run(J(tachNo), luc);
  /* Hạn lúc gộp theo tuần vào lớp có thể xa nhiều tuần → về hạn của việc Kết quả Final, tính từ hôm nay. */
  tachBaoPh(tach);
  /* Gộp: một dòng hai nguồn — hạn theo tuần vào lớp (N333, trước: hạn muộn hơn). */
  if (gop.length) conn.prepare(`UPDATE viec_bao_ph SET lenh_chuyen_id = json_extract(j.value, '$[1]'), lenh_mau = json_extract(j.value, '$[2]'), nhan = nhan || '${GOP}',
        han = json_extract(j.value, '$[3]') FROM json_each(?1) j WHERE viec_bao_ph.id = json_extract(j.value, '$[0]') AND viec_bao_ph.lenh_chuyen_id IS NULL`).run(J(gop));
  const huySid = [...hv].filter(([, x]) => x.viec.some((v) => huyLai.includes(v.id))).map(([sid]) => sid);
  if (huyLai.length) {
    /* Như việc mới: HV mất TVV thì về Lead TVV (N76b), người giữ có một tin; tin cũ của chính việc đó gỡ trước (đã đọc thì gửi lại không hiện), tin chung nhiều HV chỉ bớt HV đó. */
    botTinBaoPh(huyLai);
    chotLeadBaoPh(huyLai);
    theoDoiVaiBaoPh({ studentIds: huySid });
  }
  const coTin = new Set([...them.map((x) => x[0]), ...huySid]);
  /* Việc của quyết định khác quyết định nơi gọi đang xử lý vừa đóng, mở lại, sinh → việc chính của nó tính lại, một lần cho cả lô. */
  const viecChinh = () => {
    /* Cùng lô (lớp đi, ngày ra) với quyết định vừa lưu: chung một việc chính, `dongBoLienPhongLenh` tính ngay sau đây. */
    const cungLo = new Set([...hv.values()].flatMap(({ qd }) => { const lo = qd.filter((l) => o.vuaLuu?.includes(l.id)); return qd.filter((l) => lo.some((k) => k.nguon === l.nguon && k.ra === l.ra)).map((l) => l.id); }));
    const lenh = [...new Set([...viec.filter((v) => vuaDong.has(v.id) || tach.includes(v.id) || moLai.includes(v.id)).map((v) => v.lenh), ...them.map((x) => x[2]), ...gop.map((x) => x[1])])].filter((id) => !(o.cua ?? o.vuaLuu)?.includes(id) && !cungLo.has(id));
    if (o.chinhKhac) o.chinhKhac.push(...lenh);
    else if (lenh.length) dongBoViecChinh({ lenh, boi: o.boi ?? 0, hoanTac: o.hoanTac, dungLai: !o.vuaXong });
  };
  if (!them.length && !gop.length) { viecChinh(); return coTin; }
  const moi = !them.length ? [] : conn.prepare(`INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, trang_thai, tao_luc, lenh_chuyen_id, lenh_mau)
      SELECT NULL, json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[4]'), 'mo', ?2, json_extract(j.value, '$[2]'), json_extract(j.value, '$[3]') FROM json_each(?1) j WHERE true
      RETURNING id`).all(J(them), luc) as { id: number }[];
  const ids = moi.map((r) => r.id);
  if (ids.length) chotLeadBaoPh(ids);   // VAI-0 (N76b): em chưa có TVV → Lead TVV gán chi nhánh em → Head
  /* Theo dõi mặc định (N72 ⑤): Head + Lead TVV chi nhánh em (`theoDoiVaiBaoPh`) + người ra lệnh — một câu cho cả lô. */
  conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT 'bao_ph', v.id, l.nguoi_ra_lenh, 'tay', l.nguoi_ra_lenh, ?2 FROM viec_bao_ph v JOIN lenh_chuyen_lop l ON l.id = v.lenh_chuyen_id
       WHERE v.id IN (SELECT value FROM json_each(?1)) AND ${HOAT_DONG_O('l.nguoi_ra_lenh', 'COALESCE((SELECT c.branch_id FROM classes c WHERE c.id = l.lop_nguon_id), 0)')}
      ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(J([...ids, ...gop.map((g) => g[0])]), luc);   // rà PTA #2266: việc gộp từ phía lệnh — người ra lệnh cũng theo dõi (4.1)
  if (them.length) theoDoiVaiBaoPh({ studentIds: [...new Set(them.map((x) => x[0]))] });
  viecChinh();
  return coTin;
}

/**
 * BAOPH-0 ↔ LPB-0 (chiều ngược của gộp, gọi trong `dongBoViecTvvLuot`): em sắp có việc "Kết quả Final" mà đang có việc Trao đổi với PH · Chuyển lớp còn mở → nhập nguồn Final
 * vào việc đó (một dòng hai nguồn, giữ hạn chuyển lớp — N333) thay vì sinh việc thứ hai; hạn chuyển lớp đã qua → không gộp, Final thành việc riêng.
 * Trả id việc đã nhập, không có → null. Một câu đọc + một câu ghi.
 */
export function gopFinalVaoChuyenLop(phoiHopId: number, studentId: number, nhanFinal: string, homNay: string): number | null {
  const v = db().prepare(`SELECT id FROM viec_bao_ph WHERE student_id = ? AND trang_thai = 'mo' AND lenh_chuyen_id IS NOT NULL AND phoi_hop_id IS NULL
      AND nhan = '${NHAN_BAO_PH_CL.moi}' AND COALESCE(han_chon, han) >= ? ORDER BY id LIMIT 1`).get(studentId, homNay) as { id: number } | undefined;
  if (!v) return null;
  db().prepare(`UPDATE viec_bao_ph SET phoi_hop_id = ?, nhan = ? || '${GOP}' WHERE id = ?`).run(phoiHopId, nhanFinal, v.id);
  return v.id;
}

// ---------------------------------------------------------------- BPXL · Nhận thông tin

/**
 * Người nhận việc BPXL của lớp (N74 / N77): CVXL nhận lớp → BPXL gán chi nhánh lớp ít việc mở nhất → Head. Một bộ chọn cho MỘT lô (rà PTA #2266): đếm việc mở
 * một lần mỗi chi nhánh rồi chia LẦN LƯỢT (`chonLanLuot`, cộng dần), CVXL lớp đọc một lần mỗi lớp (`cvSan` = đã đọc sẵn cả lô).
 * `giu` = người đã nhận chuyện này từ trước: còn là BPXL chi nhánh thì giữ, không chọn lại người ít việc.
 */
export function boChonNhanTin(cvSan: ReadonlyMap<number, number>): (classId: number, cn: number | null, giu?: readonly number[]) => number | null {
  const lanLuot = new Map<number, () => number | null>();
  return (classId, cn, giu) => {
    const c = cvSan.get(classId);
    if (c) return c;
    const cu = cn && giu?.length ? nhomVaiCn('scheduler', cn).find((u) => giu.includes(u)) : undefined;
    if (cu) return cu;
    if (cn && !lanLuot.has(cn)) lanLuot.set(cn, chonLanLuot(nhomVaiCn('scheduler', cn)));
    return (cn ? lanLuot.get(cn)!() : null) ?? headCua(cn);
  };
}

/** CVXL đã nhận các lớp (N77) — còn hoạt động + còn vai BPXL; MỘT câu cho cả lô (rà PTA #2266 P2-3 — không một câu mỗi lớp). */
export function cvxlCacLop(ids: readonly number[]): Map<number, number> {
  if (!ids.length) return new Map();
  return new Map((db().prepare(`SELECT l.class_id AS c, l.user_id AS u FROM lop_xep_lich l JOIN users u ON u.id = l.user_id WHERE l.class_id IN (${DS_JSON})
      AND u.status = 'active' AND u.deleted_at IS NULL AND ${CON_VAI_BPXL('l.user_id')}`).all(J([...new Set(ids)])) as { c: number; u: number }[]).map((r) => [r.c, r.u]));
}

/** TRONG tx: một việc Nhận thông tin mới của lớp — `nguoi` = người nhận đã chọn (`boChonNhanTin`). */
function taoViec(loai: LoaiNhanTin, lop: { id: number; branch_id: number | null }, boi: number | null, nguoi: number | null, han: string): number {
  return Number(db().prepare(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_boi, tao_luc) VALUES (?, ?, ?, 'mo', ?, ?, ?, ?)`)
    .run(loai, lop.id, lop.branch_id, han, nguoi, boi, nowIso()).lastInsertRowid);
}

/**
 * TRONG tx: chốt lại người nhận (`nguoi_luat`) của việc Nhận thông tin — `moi` (Nhận lớp) hoặc theo N74 (bỏ nhận lớp / người chốt hết vai). Người nhận lưu ở MỘT
 * cột — panel, Công việc, Tuyến, Đang theo dõi đọc cùng cột (rà PTA #2266 P1-3). Hai câu cho cả lô.
 */
export function chotNguoiNhanTin(ids: readonly number[], moi?: number | null): void {
  if (!ids.length) return;
  const vs = db().prepare(`SELECT id, class_id, branch_id FROM viec_nhan_tin WHERE id IN (${DS_JSON})`).all(J(ids)) as any[];
  const chon = boChonNhanTin(moi != null ? new Map() : cvxlCacLop(vs.map((v) => v.class_id)));
  const ghi = vs.map((v) => [v.id, moi ?? chon(v.class_id, v.branch_id ?? null)]);
  db().prepare(`UPDATE viec_nhan_tin SET nguoi_luat = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = viec_nhan_tin.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(J(ghi));
}

/** TRONG tx của đổi vai / xoá tài khoản (`donGiaoHetHieuLuc`): việc Nhận thông tin đang mở chốt cho người vừa hết hiệu lực → chốt lại theo N74 (một câu khi không có). */
export function nhanTinHetHieuLuc(userId: number): void {
  /* Người theo luật còn hiệu lực = còn vai BPXL (mọi chi nhánh — N77), hoặc là Head / Quản trị (đường lùi N74) — có vai khác ở chi nhánh (vd. GV) KHÔNG đủ. */
  chotNguoiNhanTin((db().prepare(`SELECT id FROM viec_nhan_tin WHERE trang_thai = 'mo' AND nguoi_luat = ?1 AND NOT (${CON_VAI_BPXL('?1')} OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
      JOIN users u ON u.id = ur.user_id WHERE ur.user_id = ?1 AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND r.key IN ('manager', 'system_admin')
      AND (ur.branch_id IS NULL OR ur.branch_id = viec_nhan_tin.branch_id)))`)
    .all(userId) as { id: number }[]).map((r) => r.id));
}

/**
 * N73 ④ — PHỤ TRÁCH CHÍNH của tuyến, MỘT hàm cho nơi ghi (người theo dõi) và Tuyến (đứng tên): GVCN đang hiệu lực của lớp (nhiều GVCN → phân công `id` nhỏ nhất,
 * như `GVCN_SQL` của tuyến) · không có → MỘT Head chi nhánh CỦA LỚP ĐÓ (`headCua`). Chuyển lớp = lớp nguồn · Đổi GV = lớp. Một câu (+ một câu tên Head khi cần).
 */
/** Câu con của quy tắc phụ trách chính: GVCN đang hiệu lực của lớp `c` (phân công `id` nhỏ nhất) → `[id, tên]` · `?2` = hôm nay. Tuyến đọc trong câu dựng tuyến. */
export const GV_CHINH_SQL = (c: string) => `(SELECT json_array(ta.user_id, gu.full_name) FROM teacher_assignments ta JOIN users gu ON gu.id = ta.user_id
    WHERE ta.class_id = ${c} AND ta.is_core = 1 AND ta.status = 'active' AND ta.effective_from <= ?2 AND (ta.effective_to IS NULL OR ta.effective_to >= ?2) ORDER BY ta.id LIMIT 1)`;
/** Phần còn lại của quy tắc: GVCN (json của `GV_CHINH_SQL`) → không có: MỘT Head chi nhánh của lớp đó (`headCua`; tên do nơi gọi điền khi cần). */
export function chinhTuGv(gv: string | null, cnLop: number | null, layHead: (cn: number | null) => number | null = headCua): { id: number; ten: string | null } | null {
  const g = gv ? JSON.parse(gv) as [number, string] : null;
  if (g) return { id: g[0], ten: g[1] };
  const h = layHead(cnLop);
  return h ? { id: h, ten: null } : null;
}
/** `gvcn`: người là GVCN thật của lớp (false = Head thay vì lớp chưa có GVCN — PR-18 K4-05, chữ panel Chuyển lớp). */
export function phuTrachChinh(ids: readonly number[]): Map<number, { id: number; ten: string; gvcn: boolean } | null> {
  const ra = new Map<number, { id: number; ten: string; gvcn: boolean } | null>();
  if (!ids.length) return ra;
  const rows = db().prepare(`SELECT c.id, c.branch_id, ${GV_CHINH_SQL('c.id')} AS gv FROM classes c WHERE c.id IN (SELECT value FROM json_each(?1))`)
    .all(J([...new Set(ids)]), demoToday()) as { id: number; branch_id: number | null; gv: string | null }[];
  const thieu: [number, number][] = [];
  for (const r of rows) {
    const c = chinhTuGv(r.gv, r.branch_id);
    if (c?.ten != null) ra.set(r.id, { id: c.id, ten: c.ten, gvcn: true });
    else if (c) thieu.push([r.id, c.id]); else ra.set(r.id, null);
  }
  if (thieu.length) {
    const ten = new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(J([...new Set(thieu.map((x) => x[1]))])) as any[]).map((u) => [u.id as number, u.full_name as string]));
    for (const [c, h] of thieu) ra.set(c, { id: h, ten: ten.get(h) ?? '', gvcn: false });
  }
  return ra;
}

/**
 * LPB-2b (mockup v28 L1a): khối "Sau khi lưu · việc tự giao" ở panel Chuyển lớp — AI nhận ba việc nếu lưu lệnh này (cùng luật với lúc sinh việc, không câu mới theo em):
 * Bàn giao → GVCN lớp nguồn (không GVCN → Head) · Trao đổi với PH → TVV của em còn vai ở chi nhánh em, không thì Lead TVV, rồi Head (N76b) · Nhận thông tin → người nhận của lớp đích (`boChonNhanTin`).
 * Hạn Bàn giao, Trao đổi với PH trong khối do web tính theo tuần đang chọn. `viecGiao` (Đợt 13): tuần chọn được → việc thật sẽ sinh, cho hộp báo giao việc.
 */
export function seGiaoChuyenLop(sid: number, nguon: { id: number; ft: boolean; vao: string }, lopDich: { id: number; branch_id: number | null },
  o: { huong: string; boiCanh: string; homNay: string; /** Lệnh đang chờ sẽ bị huỷ ngay trước khi ra lệnh mới (sửa Bước tiếp đã lưu) → tính như chưa có. */ boLenh?: number; /** Tuần đang chọn, khi xa hơn `tuanChonDuoc`. */ tuan?: string | null; /** Người bấm: không tự báo mình. */ boi?: number; /** Lộ trình mới: GVCN lớp mới có việc riêng (N559). */ ltm?: boolean }):
  { banGiao: string | null; banGiaoGvcn: boolean; banGiaoXong: boolean; /** N367: tên GV bộ môn có việc Bàn giao môn. */ banGiaoMon: string[]; baoPh: { ten: string | null; vai: 'TVV' | 'Lead TVV' | 'Head' }; nhanTin: string | null; /** N563: BPXL có tin (không việc) nếu chuyển ngay hôm nay. */ tinNgay: string | null; /** N430: hạn việc Nhận thông tin theo ngày giao; web kéo về Chủ nhật trước tuần đang chọn (N543); null = BPXL đã xác nhận việc của HV này. */ hanNhanTin: string | null; viecGiao: Record<string, ViecSeGiao[]>; /** Đợt 71l: bỏ Cần bàn giao thì tuần đó vẫn có việc này ("Báo lại" cho PH). */ baoLai: Record<string, ViecSeGiao[]> } {
  /* PR-08 (rà 16/12 B3-11): mở lại lệnh đang chờ CÙNG lớp đích → việc đã sinh là nguồn: BPXL = người đang giữ việc Nhận thông tin (có thể đã giao lại), Bàn giao đã xác nhận nói rõ. */
  const lenh = db().prepare(`SELECT l.id, l.xac_nhan_luc AS xn, l.lop_dich_id AS dich, l.huong, l.han_gvcn AS han,
      (SELECT json_group_array(json_array(v.trang_thai, d.mau, COALESCE(v.phu_trach_id, v.nguoi_luat), COALESCE(v.han_chon, v.han))) FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id
        WHERE d.lenh_id = l.id AND v.trang_thai != 'bo' AND ${DONG_THAT('d', 'v')} AND COALESCE(d.lop_dich_id, v.class_id) = ?2) AS nt
    FROM lenh_chuyen_lop l WHERE l.student_id = ?1 AND l.trang_thai = 'cho' AND l.id != ?3`).get(sid, lopDich.id, o.boLenh ?? 0) as { id: number; xn: string | null; dich: number | null; huong: string; han: string | null; nt: string } | undefined;
  /* `mo` = việc Nhận thông tin đang mở nhận lớp đích (kể cả việc gộp — câu `mo` ở `dongBoNhanTinLenh`): HV vào việc đó. `final` = Kết quả Final đang mở: Trao đổi với PH nhập vào (`dongBoBaoPh`). */
  const s = db().prepare(`SELECT s.consultant_user_id AS tvv, c.branch_id AS cn, (SELECT lc.mon_dang_ky FROM learning_cycles lc WHERE lc.student_id = s.id ORDER BY lc.seq DESC LIMIT 1) AS mdk,
      (SELECT json_array(v.han_chon, COALESCE(v.phu_trach_id, v.nguoi_luat), ${TUAN_SOM_SQL('v')}) FROM viec_nhan_tin v WHERE v.loai = 'chuyen_lop' AND v.trang_thai = 'mo'
        AND (v.class_id = ?3 OR EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = v.id AND d.lop_dich_id = ?3))
        AND (?4 = 0 OR EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = v.id AND COALESCE(d.lenh_id, 0) != ?4)) ORDER BY v.id DESC LIMIT 1) AS mo,
      (SELECT json_array(v.han_chon, v.phu_trach_id, v.nguoi_luat) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id JOIN assessment_attempts a ON a.id = x.attempt_id
        WHERE v.student_id = s.id AND v.trang_thai = 'mo' AND v.lenh_chuyen_id IS NULL AND x.kind = 'bao_ph_tvv' AND a.kind = 'final' ORDER BY v.id LIMIT 1) AS final
    FROM students s JOIN classes c ON c.id = ?2 WHERE s.id = ?1`).get(sid, nguon.id, lopDich.id, o.boLenh ?? 0) as { tvv: number | null; cn: number | null; mdk: string | null; mo: string | null; final: string | null } | undefined;
  const tvv = s?.tvv && tvvConVai(s.tvv, s.cn) ? s.tvv : null;
  /* N200 ④ (N76b): em chưa có TVV → Lead TVV chi nhánh ít việc nhất → Head, như lúc sinh việc (`chotLeadBaoPh`).
     ponytail: xem trước từng HV — lô nhiều HV sang nhiều lớp chưa có CVXL ở chi nhánh nhiều BPXL / Lead TVV thì lúc lưu chia lần lượt, có thể khác tên; cần đúng thì xem trước theo lô. */
  const final = s?.final ? JSON.parse(s.final) as [string | null, number | null, number | null] : null;
  const leads = tvv || !s?.cn ? [] : nhomVaiCn('lead_consultant', s.cn);
  const lead = final ? leads.find((u) => u === final[2]) ?? null : chonLanLuot(leads)();   // nhập vào việc Kết quả Final: giữ người của việc đó, không chia lượt mới
  const head = headCua(s?.cn);
  const nt = JSON.parse(lenh?.nt ?? '[]') as [string, string | null, number | null, string][];
  const mo = s?.mo ? JSON.parse(s.mo) as [string | null, number | null, string | null] : null;
  const bpxl = nt[0]?.[2] ?? mo?.[1] ?? boChonNhanTin(cvxlCacLop([lopDich.id]))(lopDich.id, lopDich.branch_id);
  const bg = phuTrachChinh([nguon.id]).get(nguon.id) ?? null;
  const giaoBg = giaoCua('ban_giao', nguon.id);
  const pc = docPhanCongLop([nguon.id, lopDich.id]), gvMon = gvMonBanGiao(nguon.id, pc);
  const cungGv = cungGvTuPhanCong([{ id: 0, lop_nguon_id: nguon.id, lop_dich_id: lopDich.id }], pc).get(0)?.mon;
  const capMon = boMonBanGiaoCt(pc.get(nguon.id)?.ct ?? null, s?.mdk).filter((m) => !cungGv?.has(m)).flatMap((m) => (gvMon.get(m) ?? []).map((u) => [m, u] as const));
  const bgMon = [...new Set(capMon.map(([, u]) => u))];
  const ph = docPh([sid]).get(sid)!;
  const giuPh = tvv ?? lead ?? head;
  const adm = adminSeGiaoChuyen(nguon.id, [lopDich.branch_id], [bpxl, o.ltm ? phuTrachChinh([lopDich.id]).get(lopDich.id)?.id : null], o.boi, bg?.id).get(lopDich.branch_id ?? 0);   // N569
  const coNt = nt.find(([tt, m]) => !(m === ROI && tt === 'mo'));   // HV đã có trong việc của lớp đích: không việc mới, việc giữ hạn
  const hanNt = coNt ? (coNt[0] === 'mo' ? coNt[3] : null) : mo?.[0] ?? hanChuNhat(o.homNay);
  const ten = new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(J([giuPh, bpxl, adm?.u, giaoBg?.pt, final?.[1], ...bgMon, ...ph.viec.map((x) => x.pt)].filter((x): x is number => x != null))) as { id: number; full_name: string }[]).map((u) => [u.id, u.full_name]));
  const tenMonBg = bgMon.flatMap((u) => ten.get(u) ?? []);
  const vaiPh = tvv ? 'TVV' as const : lead ? 'Lead TVV' as const : 'Head' as const;
  const dong = (viec: string, vai: string, nguoi: (string | null | undefined)[], han: string): ViecSeGiao[] => { const n = nguoi.filter((x): x is string => !!x); return n.length ? [{ viec, vai, nguoi: n, han }] : []; };

  /** Đợt 13 (N367): việc THẬT sẽ sinh / mở lại nếu lưu có "Tạo bàn giao" với tuần `tuan` — cùng luật `raLenh` + `dongBoBaoPh` + `dongBoNhanTinLenh`; việc đang mở sẵn không kể. */
  const trongTuanVao = (tuan: string) => mondayOfDate(nguon.vao.slice(0, 10)) === mondayOfDate(tuan);   // N273 c12: rời lớp trong tuần vào lớp → không phiếu, không tuyến việc
  /** Việc Trao đổi với PH sẽ sinh / mở lại. `coBg` = có Cần bàn giao; không thì chỉ báo lại khi PH đang tin điều khác. */
  const viecPh = (tuan: string, coBg: boolean): ViecSeGiao[] => {
    /* Như thể quyết định này đã lưu: sửa quyết định đang chờ, quyết định sẽ bị huỷ thì coi như đã huỷ. */
    const id = lenh?.id ?? Number.MAX_SAFE_INTEGER, moi: QdPh = { id, nguon: nguon.id, dich: lopDich.id, tuan, tt: tuan <= o.homNay ? 'da_chuyen' : 'cho', bg: coBg && !trongTuanVao(tuan) ? 1 : 0, ra: o.homNay, luc: '~', huy: '~' };
    const bao = canBaoPh([...ph.qd.filter((l) => l.id !== id).map((l) => (l.id === o.boLenh ? { ...l, tt: 'huy' } : l)), moi], ph.viec, { vuaLuu: [id] }).can;
    if (!bao || (bao.cu && !mayDong(bao.cu))) return [];
    const vaoFinal = !bao.cu && bao.nhan === NHAN_BAO_PH_CL.moi ? final : null, pt = bao.cu?.pt ?? vaoFinal?.[1];
    return dong('Trao đổi với PH', pt ? 'TVV' : vaiPh, [ten.get(pt ?? giuPh ?? 0)], vaoFinal?.[0] || hanTruocTuanVao(tuan, o.homNay));
  };
  const viecTuan = (tuan: string): ViecSeGiao[] => {
    if (trongTuanVao(tuan)) return viecPh(tuan, false);
    const ra: ViecSeGiao[] = [];
    /* Quyết định đang chờ đã có phiếu → không việc Bàn giao mới, trừ đổi hướng / lớp ở Cuối khoá lớp thường (`phieuLamLai`). */
    if (!lenh?.han || (o.boiCanh === 'cuoi-khoa' && !nguon.ft && (lenh.huong !== o.huong || lenh.dich !== lopDich.id))) {
      /* Q1 (N407): HV chuyển có hạn riêng theo tuần chuyển, không theo hạn các HV đang chờ của lớp. */
      const hanLenh = hanBanGiaoLenh({ ngay: o.homNay, tuanVao: tuan }).gvcn;
      const giuBg = giaoBg?.pt ? ten.get(giaoBg.pt) : bg?.ten;
      ra.push(...dongBanGiao(giaoBg?.pt || bg?.gvcn ? 'GVCN' : bg ? 'Head' : '', giuBg ? [giuBg] : [], hanLenh, tenMonBg.map((x) => [x, hanLenh])));
    }
    ra.push(...viecPh(tuan, true));
    if (tuan <= o.homNay) return ra;   // "Ngay hôm nay": chỉ Bàn giao, và báo lại PH khi PH đang tin điều khác
    if (!coNt) ra.push(...dong(TEN_VIEC_NHAN_TIN.chuyen_lop, 'BPXL', [ten.get(bpxl ?? 0)], mo?.[0] ?? hanNhanTin('BPXL', mo?.[2] && mo[2] < tuan ? mo[2] : tuan, o.homNay)));
    if (adm && (!adm.hv.includes(sid) || o.boLenh)) { const h = hanNhanTin('Admin', tuan, o.homNay); ra.push(...dong(TEN_VIEC_NHAN_TIN.chuyen_lop, 'Admin', [ten.get(adm.u ?? 0)], adm.han && (adm.tay || (adm.han < h && adm.hv.some((x) => x !== sid))) ? adm.han : h)); }
    return ra;
  };
  return {
    banGiao: bg?.ten ?? null,
    banGiaoGvcn: !!bg?.gvcn,   // PR-18 (K4-05): lớp nguồn chưa có GVCN → Head nhận, panel không ghi "GVCN <Head>"
    banGiaoXong: !!lenh?.xn && lenh.dich === lopDich.id,
    banGiaoMon: tenMonBg,
    baoPh: { ten: ten.get(giuPh ?? 0) ?? null, vai: vaiPh },
    nhanTin: ten.get(bpxl ?? 0) ?? null,
    tinNgay: bpxl && nt[0]?.[0] !== 'xong' && bpxl !== o.boi && !coTinVaoLop(bpxl, { id: lopDich.id, cn: lopDich.branch_id }, pc) ? ten.get(bpxl) ?? null : null,
    hanNhanTin: hanNt,
    viecGiao: Object.fromEntries(tuanXemTruoc(o.homNay, o.tuan).map((t) => [t, viecTuan(t)])),
    baoLai: Object.fromEntries(tuanXemTruoc(o.homNay, o.tuan).map((t) => [t, viecPh(t, false)])),
  };
}

/** Đợt 13 (N367): người nhận việc Nhận thông tin của từng lớp chuyển đến ở trang Cuối khoá — theo LÔ (việc đang mở + CVXL một câu mỗi loại). `chia`: lớp chưa có CVXL để null (chia lần lượt lúc chốt). `nguon`: lớp HV rời — môn cùng GV ở lớp đến không phải bàn giao. */
export function nhanTinCacLop(lops: readonly { id: number; branchId: number | null }[], chia: boolean, nguon: number, /** Người bấm (N563). */ boi?: number): Map<number, NhanTinLop> {
  if (!lops.length) return new Map();
  const cv = cvxlCacLop(lops.map((l) => l.id));
  const mo = new Map((db().prepare(`SELECT COALESCE(d.lop_dich_id, v.class_id) AS c, MAX(v.id) AS id, v.han_chon, COALESCE(v.phu_trach_id, v.nguoi_luat) AS u, ${TUAN_SOM_SQL('v')} AS tuan FROM viec_nhan_tin v LEFT JOIN viec_nhan_tin_dong d ON d.viec_id = v.id
      WHERE v.loai = 'chuyen_lop' AND v.trang_thai = 'mo' AND COALESCE(d.lop_dich_id, v.class_id) IN (${DS_JSON}) GROUP BY COALESCE(d.lop_dich_id, v.class_id)`).all(J(lops.map((l) => l.id))) as any[]).map((r) => [r.c as number, r]));
  const dau = new Map<number | null, number | null>();   // lớp chi nhánh khác: chốt từng HV một → người ít việc nhất
  const uid = (l: (typeof lops)[number]): number | null => {
    const c = mo.get(l.id)?.u ?? cv.get(l.id);
    if (c || chia) return c ?? null;
    if (!dau.has(l.branchId)) dau.set(l.branchId, boChonNhanTin(new Map())(l.id, l.branchId));
    return dau.get(l.branchId)!;
  };
  const pc = docPhanCongLop([nguon, ...lops.map((l) => l.id)]), adm = adminSeGiaoChuyen(nguon, lops.map((l) => l.branchId), [], boi, pc.get(nguon)?.rows.find((r) => r.is_core)?.user_id);   // N569
  const cung = cungGvTuPhanCong(lops.map((l) => ({ id: l.id, lop_nguon_id: nguon, lop_dich_id: l.id })), pc);
  const cap = lops.map((l) => [l.id, uid(l), l.branchId] as const), ten = tenCacNguoi([...cap.map((x) => x[1]), ...[...adm.values()].map((x) => x.u)]);
  return new Map(cap.map(([id, u, cn]) => [id, { admin: ((a) => (a?.u ? { ten: ten.get(a.u) ?? '', han: a.han, tay: a.tay } : null))(adm.get(cn ?? 0)), nguoi: u ? ten.get(u) ?? null : null, tinNgay: u && u !== boi && !coTinVaoLop(u, { id, cn }, pc) ? ten.get(u) ?? null : null, hanChon: mo.get(id)?.han_chon ?? null, tuanMo: mo.get(id)?.tuan ?? null, monCungGv: [...(cung.get(id)?.mon ?? [])] }]));
}
const tenCacNguoi = (ids: readonly (number | null | undefined)[]): Map<number, string> => {
  const ds = [...new Set(ids.filter((x): x is number => x != null))];
  return new Map(ds.length ? (db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(J(ds)) as { id: number; full_name: string }[]).map((u) => [u.id, u.full_name]) : []);
};

/** Đợt 13 (N367): trang Cuối khoá — ai nhận việc nếu chốt các HV của lớp (`viecChotLop` dựng danh sách theo lựa chọn). Mọi câu theo LÔ, không câu theo HV. */
export function nguonChotLop(lop: { id: number; cn: number | null }, hv: readonly { id: number; tvv: number | null; vao: string; mdk: string | null }[], soLopChia: number, boi?: number): NguonChotLop {
  const conn = db();
  const pc = docPhanCongLop([lop.id]), ct = pc.get(lop.id)?.ct ?? null, gvMon = gvMonBanGiao(lop.id, pc);
  /* Đợt 83a: PH đã nghe gì từ các quyết định trước, hỏi `canBaoPh` như thể đang quyết một lần nữa. `baoLai`: việc sẽ sinh là "Báo lại", không nhập vào việc Kết quả Final. */
  const ph = new Map([...docPh(hv.map((s) => s.id))].filter(([, x]) => x.qd.length).map(([sid, x]) => {
    const r = canBaoPh([...x.qd, { id: Number.MAX_SAFE_INTEGER, nguon: lop.id, dich: 0, tuan: '', tt: 'cho', bg: 1, ra: '', luc: '~', huy: '~' }], x.viec);
    return [sid, { mau: r.mau ?? null, lop: r.tin ?? null, baoLai: r.can?.nhan === NHAN_BAO_PH_CL.baoLai }] as const;
  }));
  /* Việc báo PH của lượt Final, mỗi lượt một dòng. Còn mở: Trao đổi với PH nhập vào việc đó (`dongBoBaoPh`). Đã có, kể cả đã xong: chốt lại không sinh thêm (`sauChuyenCuoiKhoa`). */
  const phFinal = conn.prepare(`SELECT a.student_id AS sid, a.id AS luot, x.custom_name AS rieng, v.id, v.han_chon AS han, v.phu_trach_id AS pt, v.nguoi_luat AS luat FROM assessment_attempts a JOIN sos_coordination_actions x ON x.attempt_id = a.id AND x.kind = 'bao_ph_tvv'
      LEFT JOIN viec_bao_ph v ON v.phoi_hop_id = x.id AND v.trang_thai = 'mo' AND v.lenh_chuyen_id IS NULL WHERE a.student_id IN (${DS_JSON}) AND a.kind = 'final' ORDER BY v.id DESC`).all(J(hv.map((s) => s.id))) as any[];
  const final = new Map(phFinal.filter((x) => x.id && !ph.get(x.sid)?.baoLai).map((x) => [x.sid as number, x]));
  const bg = phuTrachChinh([lop.id]).get(lop.id) ?? null, giao = giaoCua('ban_giao', lop.id), head = headCua(lop.cn);
  const tvvCua = (s: (typeof hv)[number]) => final.get(s.id)?.pt ?? (s.tvv && tvvConVai(s.tvv, lop.cn) ? s.tvv : null);
  const leads = lop.cn && hv.some((s) => !tvvCua(s)) ? nhomVaiCn('lead_consultant', lop.cn) : [];
  /** [người, vai]; việc Kết quả Final đang mở giữ người của nó (không chia lượt mới); null = chia lần lượt cho Lead TVV. */
  const giuCua = new Map(hv.map((s): [number, [number | null, string] | null] => {
    const f = final.get(s.id), tvv = tvvCua(s);
    return [s.id, tvv ? [tvv, 'TVV'] : f && leads.includes(f.luat) ? [f.luat, 'Lead TVV'] : f || !leads.length ? [head, 'Head'] : null];
  }));
  const thieu = [...giuCua.values()].filter((x) => !x).length;
  const lay = (chon: () => number | null, n: number) => Array.from({ length: n }, chon).filter((x): x is number => x != null);
  const lead = thieu ? lay(chonLanLuot(leads), thieu) : [];
  const xep = lop.cn && soLopChia ? lay(boChonNhanTin(new Map()).bind(null, 0, lop.cn), soLopChia) : [];
  const ten = tenCacNguoi([head, giao?.pt, ...[...giuCua.values()].map((x) => x?.[0]), ...lead, ...xep, ...[...gvMon.values()].flat()]);
  const dsTen = (ids: number[]) => ids.map((u) => ten.get(u) ?? '');
  return {
    banGiao: { vai: giao?.pt || bg?.gvcn ? 'GVCN' : bg ? 'Head' : '', nguoi: [giao?.pt ? ten.get(giao.pt) : bg?.ten].filter((x): x is string => !!x), mon: Object.fromEntries([...gvMon].map(([m, ds]) => [m, dsTen(ds)])) },
    hv: Object.fromEntries(hv.map((s) => {
      const g = giuCua.get(s.id);
      return [s.id, { vao: s.vao, mon: boMonBanGiaoCt(ct, s.mdk), vai: g?.[1] ?? 'Lead TVV', nguoi: g?.[0] ? ten.get(g[0]) ?? null : null, hanChon: final.get(s.id)?.han ?? null, phNghe: ph.get(s.id) ?? null, luotDaBao: phFinal.filter((x) => x.sid === s.id && !x.rieng).map((x) => x.luot as number) }];
    })),
    leadTvv: dsTen(lead), xepLich: dsTen(xep),
    tinNgay: xep.length && xep[0] !== boi && !conVaiO(xep[0], 'manager', lop.cn) ? ten.get(xep[0]) ?? null : null,
  };
}

/**
 * Tin "Cập nhật" cho người đang giữ việc ĐÃ XÁC NHẬN (không mở lại, không thêm việc — N73 ①) — MỘT tin mỗi việc cho cả lần đổi (rà PTA #2266: không một tin mỗi em).
 */
function boTin(boi: number | null) {
  const theo = new Map<number, { v: any; chu: string[]; khoa: string[] }>();
  return {
    them: (v: { viec_id: number; giu: number | null; loai: string; lop: string }, chu: string, khoa: string) => {
      if (!v.giu || v.giu === boi) return;
      const g = theo.get(v.viec_id) ?? theo.set(v.viec_id, { v, chu: [], khoa: [] }).get(v.viec_id)!;
      g.chu.push(chu); g.khoa.push(khoa);
    },
    gui: () => {
      for (const { v, chu, khoa } of theo.values()) {
        notify({ nhom: 'biet', userId: v.giu, kind: 'giao_viec', title: `Cập nhật · ${TEN_VIEC_NHAN_TIN[v.loai as LoaiNhanTin]} · ${v.lop}`,
          body: (chu.length > 3 ? `${chu.slice(0, 3).join('; ')} (+${chu.length - 3})` : chu.join('; ')).slice(0, 160),
          entityType: 'class', entityId: null, dedupKey: `nt:${v.viec_id}:${khoa.join(',').slice(0, 200)}`, duong: `/cong-viec?theo-doi=nhan_tin:${v.viec_id}` });
      }
    },
  };
}
/** N240: `class_id` = lớp đích CỦA DÒNG (dòng cũ không ghi → lớp của việc). */
const DONG_VIEC = `d.id, d.viec_id, d.lenh_id, d.doi_id, d.mau, COALESCE(d.lop_dich_id, v.class_id) AS class_id, v.trang_thai, v.loai, v.han, c.code AS lop, COALESCE(v.phu_trach_id, v.nguoi_luat) AS giu`;

/** D27-10: hạn cũ của việc mà `fn` tính lại hạn, gom cho bản chụp Hoàn tác — lấy từ câu đọc có sẵn của `dongBoNhanTinLenh`, không thêm câu. */
let hanCu: Map<number, string> | null = null;
export function gomHanCu<T>(vao: Map<number, string>, fn: () => T): T {
  hanCu = vao;
  try { return fn(); } finally { hanCu = null; }
}

/** Ngày vào sớm nhất của các HV còn chờ ở việc Nhận thông tin `v` (NULL = không còn ai chờ). */
const TUAN_SOM_SQL = (v: string) => `(SELECT MIN(lt_.tuan_bat_dau) FROM viec_nhan_tin_dong dt_ JOIN lenh_chuyen_lop lt_ ON lt_.id = dt_.lenh_id AND lt_.trang_thai = 'cho' WHERE dt_.viec_id = ${v}.id AND COALESCE(dt_.mau, '') != '${ROI}')`;
/** N543: việc đang mở — `tinhLai` lấy hạn theo hôm nay, `giu` giữ hạn đang có; cả hai không để hạn sau Chủ nhật trước ngày vào sớm nhất (`tuanSql`). Một câu. */
function datHanNhanTin(tinhLai: readonly number[], giu: readonly number[], homNay: string, tuanSql: string): void {
  db().prepare(`UPDATE viec_nhan_tin SET han = (SELECT MIN(x.goc, COALESCE(CASE WHEN x.vao > ?1 THEN MAX(date(x.vao, '-6 days', 'weekday 1', '-1 day'), ?1) END, x.goc))
        FROM (SELECT CASE WHEN viec_nhan_tin.id IN (SELECT value FROM json_each(?2)) THEN ?3 ELSE viec_nhan_tin.han END AS goc, ${tuanSql} AS vao) x)
      WHERE trang_thai = 'mo' AND id IN (SELECT value FROM json_each(?2) UNION SELECT value FROM json_each(?4))`).run(homNay, J(tinhLai), hanChuNhat(homNay), J(giu));
}
/** Trả em vừa vào bảng (`banGiao`: quyết định trước đó chưa / thôi sinh việc) + khoá tin của em vừa rời bảng (N305 ②). */
function dongBoNhanTinLenh(ls: Lenh[], boi: number | null, homNay: string, giuHan = false): { moi: { lenh: number; viec: number; banGiao: boolean }[]; roi: string[] } {
  const conn = db();
  const moi: { lenh: number; viec: number; banGiao: boolean }[] = [], roi: string[] = [];
  const dongs = conn.prepare(`SELECT ${DONG_VIEC} FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id JOIN classes c ON c.id = COALESCE(d.lop_dich_id, v.class_id)
      WHERE d.lenh_id IN (${DS_JSON})`).all(J(ls.map((l) => l.id))) as any[];
  const dich = [...new Set(ls.filter((l) => trangLenh(l, homNay) === 'sinh').map((l) => l.lop_dich_id!))];
  const lop = new Map<number, any>();
  const mo = new Map<number, number>();
  const hanViec = new Map<number, string>(dongs.map((d) => [d.viec_id, d.han]));
  if (dich.length) {
    for (const c of conn.prepare(`SELECT id, code, branch_id FROM classes WHERE id IN (${DS_JSON})`).all(J(dich)) as any[]) lop.set(c.id, c);
    /* N240: việc đang mở NHẬN lớp đích = việc của lớp đó hoặc việc gộp có dòng ghi lớp đó. */
    for (const v of conn.prepare(`SELECT COALESCE(d.lop_dich_id, v.class_id) AS c, MAX(v.id) AS id, v.han FROM viec_nhan_tin v LEFT JOIN viec_nhan_tin_dong d ON d.viec_id = v.id
        WHERE v.loai = 'chuyen_lop' AND v.trang_thai = 'mo' AND (v.class_id IN (SELECT value FROM json_each(?1)) OR d.lop_dich_id IN (SELECT value FROM json_each(?1)))
        GROUP BY COALESCE(d.lop_dich_id, v.class_id)`).all(J(dich)) as any[]) if (dich.includes(v.c)) { mo.set(v.c, v.id); hanViec.set(v.id, v.han); }
  }
  /* Tên em chỉ cần cho tin "Cập nhật" (việc đã xác nhận) — đọc MỘT lần khi cần. */
  let tenCua: Map<number, string> | null = null;
  const ten = { get: (sid: number) => (tenCua ??= new Map((conn.prepare(`SELECT id, full_name FROM students WHERE id IN (${DS_JSON})`).all(J(ls.map((l) => l.student_id))) as any[])
    .map((r) => [r.id as number, r.full_name as string]))).get(sid) };
  const dongViec = new Set<number>(); const mau: [number, string][] = [];
  const doiHan = new Set<number>(), doiTuan = new Set<number>();   // N430: việc đang mở vừa nhận thêm HV → tính lại hạn; HV rời / đổi tuần thì giữ, trừ khi hạn rơi sau Chủ nhật trước tuần vào (N543)
  const them: [number, number, string, number][] = [];   // việc · lệnh · mẫu · lớp đích
  /* N240 (chủ SP 17/12): việc VỪA sinh trong lượt này theo (lô = lớp nguồn × ngày ra lệnh, người nhận, chi nhánh) — lớp đích khác cùng lô, cùng người → cùng việc.
     ponytail: chỉ gộp trong một lượt ghi (lô ra lệnh một lần); lệnh thêm vào lô ở lượt sau sang lớp đích mới → việc riêng — gộp chéo lượt khi cần. */
  const loMoi = new Map<string, number>(), tuanMoi = new Map<number, string>();   // tuần của HV đầu trong việc vừa sinh
  const somHon = new Set<number>();   // … có HV sau vào sớm hơn
  const theoDoi = new Map<number, Set<number>>(), chuMoi: { lenh: number; viec: number }[] = [];
  const tinLo = boTin(boi);
  /* Đọc lười, MỘT lần cho cả lô (chỉ khi có dòng mới): CVXL lớp đích + lớp nguồn (một câu) · phụ trách chính của lớp nguồn (một câu). */
  let cv: Map<number, number> | null = null;
  let chon: ReturnType<typeof boChonNhanTin> | null = null;
  let chinhCua: ReturnType<typeof phuTrachChinh> | null = null;
  for (const l of ls) {
    const t = trangLenh(l, homNay);
    const d = t === 'sinh' ? l.lop_dich_id : null;
    const moc = t === 'sinh' ? mauLenh(l) : t;   // 'huy' | 'ngay' | 'tat' khi rời lớp đích
    /* Dòng của việc đã tự đóng, và dòng đã rời bảng ('x') của việc không còn mở: như không có. */
    const banGiao = !dongs.some((y) => y.lenh_id === l.id && ![ROI, 'huy', 'ngay', 'tat'].includes(y.mau));
    const hl = dongs.filter((y) => y.lenh_id === l.id && y.trang_thai !== 'bo' && !(y.mau === ROI && y.trang_thai !== 'mo'));
    const tin = (x: any) => {
      const chu = t === 'huy' ? 'huỷ chuyển lớp' : t === 'ngay' ? 'chuyển lớp ngay hôm nay' : t === 'tat' ? 'không cần bàn giao' : x.class_id === d ? `vào lớp từ ${tuanLich(l.tuan_bat_dau, homNay)}`
        : `chuyển sang lớp khác (${lop.get(d!)?.code ?? ''})`;
      tinLo.them(x, `${ten.get(l.student_id) ?? 'Học viên'}: ${chu}`, `${l.id}:${moc}`);
    };
    for (const x of hl) {
      if (x.class_id === d) {
        /* Cùng lớp đích: tuần đổi (đã xác nhận → tin "Cập nhật") · em về lại bảng. */
        if (x.mau === moc) continue;
        if (x.trang_thai === 'xong' && x.mau !== ROI) tin(x);
        if (x.mau === ROI) { moi.push({ lenh: l.id, viec: x.viec_id, banGiao }); doiHan.add(x.viec_id); } else if (x.trang_thai === 'mo') { doiTuan.add(x.viec_id); chuMoi.push({ lenh: l.id, viec: x.viec_id }); }
        mau.push([x.id, moc]);
      } else if (x.trang_thai === 'mo') {
        /* Việc còn mở: em rời bảng — ĐÁNH DẤU, không xoá (bản chụp Hoàn tác chuyển ngay / duyệt đề xuất đảo được). */
        if (x.mau !== ROI) { mau.push([x.id, ROI]); dongViec.add(x.viec_id); roi.push(`cl-nt:${x.viec_id}:${l.id}`); }
      } else if (x.mau !== moc) {
        /* Đã xác nhận mà em đổi lớp đích / huỷ / chuyển ngay → tin "Cập nhật" (một lần mỗi mẫu), dòng giữ làm lịch sử. */
        tin(x);
        mau.push([x.id, moc]);
      }
    }
    if (!d || hl.some((y) => y.class_id === d)) continue;
    let vid = mo.get(d);
    cv ??= cvxlCacLop([...dich, ...ls.map((x) => x.lop_nguon_id)]);
    chon ??= boChonNhanTin(cv);
    if (!vid) {
      const ld = lop.get(d);
      const nguoi = chon(d, ld.branch_id ?? null);
      const k = `${l.lop_nguon_id}:${l.ngay_ra_lenh}|${nguoi}|${ld.branch_id}`;
      vid = loMoi.get(k) ?? taoViec('chuyen_lop', ld, boi, nguoi, hanNhanTin('BPXL', l.tuan_bat_dau, homNay));
      if (!tuanMoi.has(vid)) tuanMoi.set(vid, l.tuan_bat_dau);
      loMoi.set(k, vid); mo.set(d, vid);
    }
    if (l.tuan_bat_dau < (tuanMoi.get(vid) ?? '')) somHon.add(vid);
    them.push([vid, l.id, moc, d]); doiHan.add(vid);
    moi.push({ lenh: l.id, viec: vid, banGiao });
    const td = theoDoi.get(vid) ?? theoDoi.set(vid, new Set()).get(vid)!;
    td.add(l.nguoi_ra_lenh);
    const cvNguon = cv.get(l.lop_nguon_id);   // N77: CVXL lớp nguồn chỉ theo dõi
    if (cvNguon) td.add(cvNguon);
    /* N73 ④: phụ trách chính của tuyến (GVCN lớp cũ → Head chi nhánh lớp cũ) theo dõi việc — Tuyến / panel chỉ cho họ thấy em của lớp mình (rà PTA #2266 P2-1). */
    chinhCua ??= phuTrachChinh(ls.map((x) => x.lop_nguon_id));
    const chinh = chinhCua.get(l.lop_nguon_id)?.id ?? null;
    if (chinh) td.add(chinh);
  }
  tinLo.gui();
  suaTinViecMoi(chuMoi, homNay);

  if (mau.length) conn.prepare(`UPDATE viec_nhan_tin_dong SET mau = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = viec_nhan_tin_dong.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(J(mau));
  if (them.length) conn.prepare(`INSERT INTO viec_nhan_tin_dong (viec_id, lenh_id, mau, lop_dich_id) SELECT json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]'),
      json_extract(j.value, '$[3]') FROM json_each(?) j WHERE true`).run(J(them));
  if (dongViec.size) conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'het_em', bo_luc = ? WHERE trang_thai = 'mo' AND id IN (${DS_JSON})
      AND NOT EXISTS (SELECT 1 FROM viec_nhan_tin_dong d WHERE d.viec_id = viec_nhan_tin.id AND ${CON_DONG('d')})`).run(nowIso(), J([...dongViec]));
  for (const v of loMoi.values()) if (!somHon.has(v)) doiHan.delete(v);   // vừa sinh: đã đúng hạn
  if (hanCu && !giuHan) for (const v of [...doiHan, ...doiTuan]) if (hanViec.has(v)) hanCu.set(v, hanCu.get(v) ?? hanViec.get(v)!);
  if (doiHan.size + doiTuan.size && !giuHan) datHanNhanTin([...doiHan], [...doiTuan], homNay, TUAN_SOM_SQL('viec_nhan_tin'));
  theoDoiNhanTinLo([...theoDoi].flatMap(([vid, uids]) => [...uids].map((u) => [vid, u] as [number, number])), boi);
  return { moi, roi };
}

type MucHan = { bang: string; truoc: any[]; sau: any[] };
/**
 * D27-10: Hoàn tác một lượt lưu → hạn việc Nhận thông tin mà lượt đó tính lại (`muc` của bản ghi đảo) về như trước. Gọi TRƯỚC khi trả quyết định / cặp đổi. Việc đã nhận thêm HV / cặp
 * của lượt sau (dòng thêm sau dòng của lượt này, lưu sau `luc`) thì giữ hạn đang có. Hạn tự chọn nằm ở `han_chon`, không đụng.
 * 43b: giữ hạn vì còn lượt sau → lượt sau gần nhất nhận "hạn trước" của lượt này, để lúc hoàn tác nốt lượt sau thì về đúng hạn gốc.
 */
export function traHanNhanTin(g: Pick<BanGhiDao, 'id' | 'du_lieu' | 'luc'>): void {
  const muc = JSON.parse(g.du_lieu) as MucHan[];
  const cap = muc.filter((m) => m.bang === 'viec_nhan_tin').flatMap((m) => m.truoc.map((d, i) => [d.id, d.han, m.sau[i]?.han])).filter(([, truoc, sau]) => truoc !== sau);
  if (!cap.length) return;
  const cua = (bang: string) => J(muc.filter((m) => m.bang === bang).flatMap((m) => m.sau.map((d) => d.id)));
  const da = new Set((db().prepare(`UPDATE viec_nhan_tin SET han = json_extract(j.value, '$[1]') FROM json_each(?1) j
      WHERE viec_nhan_tin.id = json_extract(j.value, '$[0]') AND viec_nhan_tin.han = json_extract(j.value, '$[2]') AND viec_nhan_tin.trang_thai = 'mo'
        AND NOT EXISTS (SELECT 1 FROM viec_nhan_tin_dong d LEFT JOIN lenh_chuyen_lop l ON l.id = d.lenh_id LEFT JOIN doi_phan_cong p ON p.id = d.doi_id
          WHERE d.viec_id = viec_nhan_tin.id AND ${CON_DONG('d')} AND COALESCE(d.mau, '') != 'huy' AND COALESCE(l.sua_luc, p.tao_luc) > ?2
            AND d.id > (SELECT MAX(x.id) FROM viec_nhan_tin_dong x WHERE x.viec_id = d.viec_id AND (x.lenh_id IN (SELECT value FROM json_each(?3)) OR x.doi_id IN (SELECT value FROM json_each(?4))))) RETURNING id`)
    .all(J(cap), g.luc, cua('lenh_chuyen_lop'), cua('doi_phan_cong')) as { id: number }[]).map((r) => r.id));
  const con = new Map(cap.filter(([id, truoc]) => truoc && !da.has(id)).map(([id, truoc, sau]) => [id as number, { truoc: truoc as string, sau }]));
  if (!con.size) return;
  /* Chỉ bản ghi SAU lượt này (đi theo id), và chỉ lượt gần nhất của mỗi việc. */
  for (const s of db().prepare(`SELECT id, du_lieu FROM ghi_dao WHERE id > ? AND dao_luc IS NULL AND bang IN ('doi_phan_cong', 'students', 'classes') AND instr(du_lieu, '"viec_nhan_tin"') > 0 ORDER BY id`)
    .all(g.id) as { id: number; du_lieu: string }[]) {
    const m = JSON.parse(s.du_lieu) as MucHan[];
    let doi = false;
    for (const x of m) if (x.bang === 'viec_nhan_tin') for (const d of x.truoc) {
      const c = con.get(d.id);
      if (!c || !con.delete(d.id) || d.han !== c.sau) continue;
      d.han = c.truoc; doi = true;
    }
    if (doi) db().prepare('UPDATE ghi_dao SET du_lieu = ? WHERE id = ?').run(J(m), s.id);
    if (!con.size) return;
  }
}

/** N287: người ra lệnh / lưu = 'tay'; người máy thêm theo vai (GVCN lớp nguồn, CVXL, phụ trách chính) = 'head' → hết vai đó là thôi đọc (`THEO_DOI_CON`).
    Người theo dõi việc Nhận thông tin theo LÔ — MỘT câu cho mọi cặp (việc, người); bỏ người đang giữ, người không còn hiệu lực; trùng bỏ qua. */
function theoDoiNhanTinLo(cap: readonly [number, number][], boi: number | null): void {
  if (!cap.length) return;
  db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT 'nhan_tin', v.id, json_extract(j.value, '$[1]'), CASE WHEN json_extract(j.value, '$[1]') IS ?2 THEN 'tay' ELSE 'head' END, ?2, ?3 FROM json_each(?1) j JOIN viec_nhan_tin v ON v.id = json_extract(j.value, '$[0]')
       WHERE json_extract(j.value, '$[1]') IS NOT COALESCE(v.phu_trach_id, v.nguoi_luat)
         AND (${HL_NHAN_TIN("json_extract(j.value, '$[1]')", 'v.branch_id')} OR ${GVCN_NGUON_NT("json_extract(j.value, '$[1]')", 'v.id')})   -- LOI-4: GVCN lớp nguồn khác CN
      ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(J(cap), boi, nowIso());
}

const DOI_SOM_SQL = `(SELECT MIN(p_.hieu_luc) FROM viec_nhan_tin_dong d_ JOIN doi_phan_cong p_ ON p_.id = d_.doi_id AND p_.trang_thai = 'cho' WHERE d_.viec_id = viec_nhan_tin.id)`;
/** Đợt 25b b2: việc Đổi GV còn mở của các lớp (mỗi lớp nhiều nhất một) + người đang giữ — lúc lưu và hộp xem trước cùng đọc. Một câu. */
export function viecDoiGvMo(ids: readonly number[]): Map<number, { id: number; giu: number | null }> {
  return new Map((db().prepare(`SELECT class_id AS c, id, COALESCE(phu_trach_id, nguoi_luat) AS giu FROM viec_nhan_tin WHERE loai = 'doi_gv' AND trang_thai = 'mo' AND class_id IN (${DS_JSON}) ORDER BY id`)
    .all(J([...ids])) as { c: number; id: number; giu: number | null }[]).map((r) => [r.c, r]));
}
/** Đợt 76b (N581 câu 7): ô mất GV mà chưa giao ai. */
export const CHUA_GV_MOI = 'chưa có GV mới';
/** Dòng "- Reading: A → B · từ …" của các cặp đổi trong việc (mô tả việc chính Đổi GV); `dau` = phần trước tên GV mới. Một câu. */
function dongMoTaDoi(viec: readonly number[]): Map<number, { lop: string; ds: { dau: string; dong: string }[] }> {
  const kq = new Map<number, { lop: string; ds: { dau: string; dong: string }[] }>(), homNay = demoToday();
  for (const c of db().prepare(`SELECT d.viec_id AS v, c.code AS lop, c.programme_code AS ct, p.khoa, uc.full_name AS cu, um.full_name AS moi, p.hieu_luc FROM viec_nhan_tin_dong d
      JOIN doi_phan_cong p ON p.id = d.doi_id JOIN classes c ON c.id = p.class_id LEFT JOIN users uc ON uc.id = p.nguoi_cu LEFT JOIN users um ON um.id = p.nguoi_moi
      WHERE d.viec_id IN (${DS_JSON}) ORDER BY d.id`).all(J([...viec])) as { v: number; lop: string; ct: string | null; khoa: string; cu: string | null; moi: string | null; hieu_luc: string }[]) {
    const dau = `- ${tenO(c.ct, c.khoa)}: ${c.cu ?? O_TRONG} → `;
    (kq.get(c.v) ?? kq.set(c.v, { lop: c.lop, ds: [] }).get(c.v)!).ds.push({ dau, dong: `${dau}${c.moi ?? CHUA_GV_MOI} · từ ${tuanLich(c.hieu_luc, homNay)}` });
  }
  return kq;
}

/**
 * TRONG tx của `luuPhanCong` (N73 ②): mỗi lớp có cặp đổi GV tích "Tạo việc bàn giao" → MỘT việc "Nhận thông tin · Đổi GV" của lớp (kể cả "Ngay hôm nay"). Người lưu theo dõi.
 * Đợt 25b b2: lớp còn việc Đổi GV đang mở (`mo`) → thêm cặp vào việc đó, người đang giữ và việc chính không đổi.
 * Theo LÔ cả lần lưu (nhiều lớp): CVXL các lớp một câu · chèn việc / dòng / theo dõi mỗi loại một câu.
 */
/** Đợt 71l (L1-L07): hạn việc chính Đổi GV = bước muộn nhất còn mở, trừ khi người đã sửa hạn tay (như `theoQuyetDinh`). Trả bước đã đọc để `datTheoCon` khỏi dựng tuyến lần nữa. Hai câu + dựng tuyến một lần cho cả lô. */
function hanChinhDoiGv(ds: readonly DongChinh[]): BuocMo | undefined {
  const can = ds.filter((d) => d.progress !== 'done' && d.progress !== 'stopped');
  if (!can.length) return undefined;
  const buoc = docBuocMo(can.map((d) => d.k), 'doi_gv'), moi = can.flatMap((d) => { const h = hanBuocMo(buoc, d.k, 'doi_gv'); return h ? [[d.id, h]] : []; });
  db().prepare(`UPDATE tasks SET due_date = j.value ->> 1, updated_at = ?2 FROM json_each(?1) j WHERE tasks.id = j.value ->> 0 AND tasks.due_date IS NOT j.value ->> 1
      AND NOT EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = tasks.id AND h.field = 'due_date' AND h.actor_user_id IS NOT NULL)`).run(J(moi), nowIso());
  return buoc;
}
export function sinhNhanTinDoiGv(p: Pick<Principal, 'userId'>, ds: readonly { lop: { id: number; branch_id: number | null; ct?: string | null }; doi: readonly { id: number; hieuLuc: string }[] }[], mo = viecDoiGvMo(ds.map((x) => x.lop.id))): void {
  const co = ds.filter((x) => x.doi.length);
  if (!co.length) return;
  const conn = db();
  const luc = nowIso(), homNay = demoToday();
  const vid = new Map<number, number>();
  const cu = co.filter((x) => mo.has(x.lop.id)), moi = co.filter((x) => !mo.has(x.lop.id));
  if (cu.length) {
    for (const x of cu) vid.set(x.lop.id, mo.get(x.lop.id)!.id);
  }
  if (moi.length) {
    const chon = boChonNhanTin(cvxlCacLop(moi.map((x) => x.lop.id)));   // N74: chia lần lượt trong lô (cộng dần)
    for (const v of conn.prepare(`INSERT INTO viec_nhan_tin (loai, class_id, branch_id, trang_thai, han, nguoi_luat, tao_boi, tao_luc)
        SELECT 'doi_gv', json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), 'mo', json_extract(j.value, '$[3]'), json_extract(j.value, '$[2]'), ?2, ?3 FROM json_each(?1) j WHERE true RETURNING id, class_id`)
      .all(J(moi.map((x) => [x.lop.id, x.lop.branch_id, chon(x.lop.id, x.lop.branch_id), hanNhanTin('BPXL', x.doi.map((c) => c.hieuLuc).sort()[0], homNay)])), p.userId, luc) as { id: number; class_id: number }[]) vid.set(v.class_id, v.id);
  }
  conn.prepare(`INSERT INTO viec_nhan_tin_dong (viec_id, doi_id, mau) SELECT json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]') FROM json_each(?) j WHERE true`)
    .run(J(co.flatMap((x) => x.doi.map((d) => [vid.get(x.lop.id), d.id, d.hieuLuc]))));
  if (cu.length) datHanNhanTin(cu.map((x) => vid.get(x.lop.id)!), [], homNay, DOI_SOM_SQL);   // nhận thêm cặp: tính lại từ hôm nay (cùng cách việc Chuyển lớp nhận thêm HV)
  /* Người lưu + phụ trách chính (GVCN lớp → Head — N73 ④) theo dõi tuyến Đổi GV — một câu. */
  const gv = phuTrachChinh(co.map((x) => x.lop.id));
  theoDoiNhanTinLo(co.flatMap((x) => {
    const v = vid.get(x.lop.id)!;
    const chinh = gv.get(x.lop.id)?.id ?? null;
    return [[v, p.userId], ...(chinh ? [[v, chinh]] : [])] as [number, number][];
  }), p.userId);
  /* S3 L31: việc chính "Đổi GV · {lớp}" (khoá = việc Nhận thông tin; người giao = người lưu phân công) — mô tả liệt kê các cặp đổi (N156). Một câu đọc cặp. */
  const cap = dongMoTaDoi([...vid.values()]);
  taoViecChinh('doi_gv', moi.map((x) => {
    const v = vid.get(x.lop.id)!, c = cap.get(v);
    return { khoa: v, boi: p.userId, tieuDe: `Đổi GV · ${c?.lop ?? ''}`, moTa: [`**${c?.lop ?? ''}** · đổi GV`, ...(c?.ds ?? []).map((d) => d.dong)].join('\n'), cn: x.lop.branch_id, lop: x.lop.id, hv: [] };
  }));
  if (!cu.length) return;
  const chinh = docViecChinh('doi_gv', cu.map((x) => vid.get(x.lop.id)!));
  for (const x of cu) {
    const v = vid.get(x.lop.id)!, t = chinh.get(v);
    if (t) ghiVuaSinh([t.id]);   // Đợt 43c
    if (t) suaMoTaChinh(t.id, (dong) => { const cuoi = dong.map((l) => LA_DONG_DOI.test(l)).lastIndexOf(true); dong.splice(cuoi < 0 ? dong.length : cuoi + 1, 0, ...(cap.get(v)?.ds ?? []).slice(-x.doi.length).map((d) => d.dong)); return dong; });
  }
  hanChinhDoiGv([...chinh.values()]);
}
/**
 * Đợt 76b (N581 câu 7), TRONG tx: GV nghỉ hoặc hết vai → các ô người đó vừa thôi giữ (`pc`: id phân công, lớp đang chạy, không GV nào khác giữ, chưa báo) là lần đổi GV áp ngay, chưa có GV mới: BPXL, Admin nhận việc và tin như đổi GV.
 * Không tạo phiếu bàn giao (người viết đã nghỉ), không cho xem lớp tạm. Trả id các dòng đổi để Khôi phục, Hoàn tác gỡ (`goBaoLopMatGv`).
 */
/** Đợt 77e: `lo` = lần lưu phân công vừa chọn người thay cho các ô khác của người đó; chung một lần lưu nên BPXL một tin. */
export function baoLopMatGv(boi: number, userId: number, pc: readonly number[], lo?: number): number[] {
  if (!pc.length) return [];
  const conn = db(), homNay = demoToday(), luc = nowIso();
  const o = conn.prepare(`SELECT o.l, o.k, c.branch_id AS cn FROM (SELECT class_id AS l, 'gvcn' AS k FROM teacher_assignments WHERE id IN (SELECT value FROM json_each(?1)) AND is_core = 1
        UNION SELECT class_id, skill FROM teacher_assignments WHERE id IN (SELECT value FROM json_each(?1)) AND skill IS NOT NULL) o JOIN classes c ON c.id = o.l AND c.status = 'active'
      WHERE NOT EXISTS (SELECT 1 FROM teacher_assignments k JOIN users u ON u.id = k.user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE k.class_id = o.l AND k.user_id != ?2 AND k.status = 'active'
        AND (k.effective_to IS NULL OR k.effective_to >= ?3) AND CASE o.k WHEN 'gvcn' THEN k.is_core = 1 ELSE k.skill = o.k END)
        AND NOT EXISTS (SELECT 1 FROM doi_phan_cong p WHERE p.class_id = o.l AND p.khoa = o.k AND ${MAT_GV_SQL('p')} AND p.nguoi_cu = ?2) ORDER BY o.l, o.k != 'gvcn', o.k`).all(J([...pc]), userId, homNay) as { l: number; k: string; cn: number | null }[];
  if (!o.length) return [];
  const dong = conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, hieu_luc, trang_thai, tao_ban_giao, tao_boi, tao_luc, ap_luc)
      SELECT j.value ->> 0, j.value ->> 1, ?2, ?3, 'da_ap', 1, ?4, ?5, ?5 FROM json_each(?1) j WHERE true RETURNING id, class_id AS l`).all(J(o.map((x) => [x.l, x.k])), userId, homNay, boi, luc) as { id: number; l: number }[];
  const ids = dong.map((d) => d.id), cn = new Map(o.map((x) => [x.l, x.cn]));
  conn.prepare(`UPDATE doi_phan_cong SET lo = ? WHERE id IN (${DS_JSON})`).run(lo ?? Math.min(...ids), J(ids));
  sinhNhanTinDoiGv({ userId: boi }, [...cn].map(([l, b]) => ({ lop: { id: l, branch_id: b }, doi: dong.filter((d) => d.l === l).map((d) => ({ id: d.id, hieuLuc: homNay })) })));
  dongBoTinDoiGv([lo ?? Math.min(...ids)], boi, { gui: true });   // trước tin Admin: BPXL kiêm Admin có một tin
  dongBoAdminDoi(ids, boi);
  return ids;
}
/** Dòng đổi "chưa có GV mới" còn đúng: lần đổi cuối của ô. */
const MAT_GV_SQL = (p: string) => `${p}.trang_thai = 'da_ap' AND ${p}.nguoi_moi IS NULL AND NOT EXISTS (SELECT 1 FROM doi_phan_cong s_ WHERE s_.class_id = ${p}.class_id AND s_.khoa = ${p}.khoa AND s_.trang_thai = 'da_ap' AND (s_.ap_luc, s_.id) > (${p}.ap_luc, ${p}.id))`;
/** TRONG tx: cấp lại vai đứng lớp bằng tay ở các chi nhánh `ma` → các ô người đó vẫn giữ có GV lại, gỡ như Hoàn tác. */
export function goBaoLopCoLaiGv(userId: number, ma: readonly string[], boi: number): void {
  if (!ma.length) return;
  goBaoLopMatGv((db().prepare(`SELECT p.id FROM doi_phan_cong p JOIN classes c ON c.id = p.class_id JOIN branches b ON b.id = c.branch_id WHERE p.nguoi_cu = ? AND ${MAT_GV_SQL('p')} AND b.code IN (${DS_JSON})`)
    .all(userId, J([...ma])) as { id: number }[]).map((r) => r.id), boi);
}
/** Khôi phục, Hoàn tác: ô đã về đúng người đó thì huỷ dòng đổi, gỡ việc và tin; ô đã giao GV khác thì giữ. */
export function goBaoLopMatGv(ids: readonly number[] | undefined, boi: number): void {
  if (!ids?.length) return;
  const ve = (db().prepare(`UPDATE doi_phan_cong SET trang_thai = 'huy', huy_luc = ?2, huy_boi = ?3, ly_do_huy = 'Khôi phục / Hoàn tác' WHERE id IN (SELECT value FROM json_each(?1)) AND trang_thai = 'da_ap'
      AND EXISTS (SELECT 1 FROM teacher_assignments k WHERE k.class_id = doi_phan_cong.class_id AND k.user_id = doi_phan_cong.nguoi_cu AND k.status = 'active' AND CASE khoa WHEN 'gvcn' THEN k.is_core = 1 ELSE k.skill = khoa END) RETURNING id, lo`)
    .all(J([...ids]), nowIso(), boi) as { id: number; lo: number }[]), vei = ve.map((r) => r.id);
  dongBoNhanTinDoi(vei, boi, { hoanTac: true });
  /* Việc còn ô khác: mô tả việc chính bỏ dòng của ô vừa có GV lại. Việc hết ô thì đã dừng, giữ nguyên nội dung. */
  const bo = !vei.length ? [] : db().prepare(`SELECT d.viec_id AS v, c.programme_code AS ct, p.khoa FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id JOIN classes c ON c.id = p.class_id
      JOIN viec_nhan_tin v ON v.id = d.viec_id AND v.trang_thai = 'mo' WHERE d.doi_id IN (${DS_JSON})`).all(J(vei)) as { v: number; ct: string | null; khoa: string }[];
  if (bo.length) for (const c of docViecChinh('doi_gv', [...new Set(bo.map((x) => x.v))]).values()) {
    const dau = bo.filter((x) => x.v === c.k).map((x) => `- ${tenO(x.ct, x.khoa)}: `);
    suaMoTaChinh(c.id, (dong) => dong.filter((l) => !(l.includes(`→ ${CHUA_GV_MOI} · từ `) && dau.some((d) => l.startsWith(d)))));
  }
  dongBoTinDoiGv([...new Set(ve.map((r) => r.lo))], boi);
  dongBoAdminDoi(vei, boi, true);
}
/** Mô tả lưu trước N589 ghi "—" ở ô chưa có GV cũ. */
const khopDau = (l: string, dau: string) => l.startsWith(dau) || l.startsWith(dau.replace(`: ${O_TRONG} → `, ': — → '));
/** Dòng cặp đổi máy viết trong mô tả việc chính Đổi GV. */
const LA_DONG_DOI = /^- [^:]+: .+ → .+ · từ /;
function suaMoTaChinh(id: number, sua: (dong: string[]) => string[]): void {
  const cu = (db().prepare('SELECT note FROM tasks WHERE id = ?').get(id) as { note: string | null }).note ?? '';
  const moi = sua(cu.split('\n')).join('\n');
  if (moi !== cu) db().prepare('UPDATE tasks SET note = ? WHERE id = ?').run(moi, id);
}

/**
 * TRONG tx sau khi lịch đổi GV đổi (Huỷ lịch đổi · Đổi mốc · Hoàn tác lưu · lần lưu sau thay lịch chờ): việc mở hết cặp còn hiệu lực → tự đóng, có lại → mở lại ·
 * việc đã xác nhận mà cặp đổi hiệu lực / bị huỷ → tin "Cập nhật". Ba câu cho cả lô.
 */
/** `o.hoanTac`: Hoàn tác lưu — việc chính Đổi GV đổi theo nhưng không chuông (trả về như trước). Trả cặp đổi của việc vừa tự đóng / vừa mở lại. */
export function dongBoNhanTinDoi(doiIds: readonly number[], boi: number | null, o: { hoanTac?: boolean } = {}): { dong: number[]; mo: number[] } {
  if (!doiIds.length) return { dong: [], mo: [] };
  const conn = db();
  const rows = conn.prepare(`SELECT ${DONG_VIEC}, p.trang_thai AS doi_tt, p.hieu_luc, p.khoa, p.nguoi_cu, p.nguoi_moi, c.programme_code AS ct, uc.full_name AS ten_cu, um.full_name AS ten_moi,
        (SELECT json_group_array(json_array(s.nguoi_moi, s.tao_ban_giao, s.hieu_luc, s.ten)) FROM (SELECT x.nguoi_moi, x.tao_ban_giao, x.hieu_luc, ux.full_name AS ten FROM doi_phan_cong x
           LEFT JOIN users ux ON ux.id = x.nguoi_moi WHERE x.class_id = p.class_id AND x.khoa = p.khoa AND x.trang_thai = 'da_ap' AND (x.ap_luc, x.id) > (p.ap_luc, p.id)
            AND (v.trang_thai != 'xong' OR x.hieu_luc = p.hieu_luc OR d.mau != p.hieu_luc) ORDER BY x.ap_luc, x.id) s) AS sau
      FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id
      JOIN classes c ON c.id = v.class_id LEFT JOIN doi_phan_cong p ON p.id = d.doi_id LEFT JOIN users uc ON uc.id = p.nguoi_cu LEFT JOIN users um ON um.id = p.nguoi_moi
      WHERE d.doi_id IN (${DS_JSON})`).all(J([...new Set(doiIds)])) as any[];
  if (!rows.length) return { dong: [], mo: [] };
  const doiTen: { viec: number; dau: string; ten: string }[] = [];
  const mau: [number, string][] = [];
  const tinLo = boTin(boi);
  for (const x of rows) {
    const nay = x.doi_tt === 'da_ap' ? nguoiSauDoi(x) : null;
    const moc = !x.doi_tt ? 'mat' : x.doi_tt === 'huy' || nay?.ve ? 'huy' : nay && nay.id !== x.nguoi_moi ? `${GV_NAY}${nay.id ?? ''}` : x.hieu_luc;
    if (moc === x.mau) continue;
    mau.push([x.id, moc]);
    if (nay && !nay.ve) doiTen.push({ viec: x.viec_id, dau: `- ${tenO(x.ct, x.khoa)}: ${x.ten_cu ?? O_TRONG} → `, ten: nay.ten ?? CHUA_GV_MOI });
    if (x.trang_thai === 'xong' && nay?.viecRieng) continue;   // lần đổi về đã có việc Nhận thông tin riêng
    if (x.trang_thai === 'xong' && moc.startsWith(GV_NAY)) tinLo.them(x, `${x.khoa === 'gvcn' ? 'GVCN' : x.khoa}: ${x.ten_cu ?? O_TRONG} → ${nay!.ten ?? O_TRONG}`, `${x.id}:${moc}`);
    else if (x.trang_thai === 'xong') tinLo.them(x, `${x.khoa === 'gvcn' ? 'GVCN' : x.khoa ?? 'Phân công'}: ${moc === 'huy' || moc === 'mat' ? 'lịch đổi GV đã huỷ' : `hiệu lực ${tuanLich(moc, demoToday())}`}`, `${x.id}:${moc}`);
  }
  tinLo.gui();
  if (mau.length) conn.prepare(`UPDATE viec_nhan_tin_dong SET mau = (SELECT json_extract(j.value, '$[1]') FROM json_each(?1) j WHERE json_extract(j.value, '$[0]') = viec_nhan_tin_dong.id)
      WHERE id IN (SELECT json_extract(value, '$[0]') FROM json_each(?1))`).run(J(mau));
  const viec = J([...new Set(rows.map((r) => r.viec_id))]);
  /* N543: dời mốc sớm hơn thì hạn theo. ponytail: Hoàn tác dời mốc không trả hạn cũ (sớm hơn cần, không muộn). */
  if (mau.length && !o.hoanTac) datHanNhanTin([], JSON.parse(viec), demoToday(), DOI_SOM_SQL);
  const CON = `EXISTS (SELECT 1 FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id WHERE d.viec_id = viec_nhan_tin.id AND p.trang_thai IN ('cho', 'da_ap') AND COALESCE(d.mau, '') != 'huy')`;
  const dong = conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'bo', bo_ly_do = 'het_doi', bo_luc = ? WHERE trang_thai = 'mo' AND id IN (${DS_JSON}) AND NOT ${CON} RETURNING id`).all(nowIso(), viec) as { id: number }[];
  const mo = conn.prepare(`UPDATE viec_nhan_tin SET trang_thai = 'mo', bo_ly_do = NULL, bo_luc = NULL WHERE trang_thai = 'bo' AND bo_ly_do = 'het_doi' AND id IN (${DS_JSON}) AND ${CON} RETURNING id`).all(viec) as { id: number }[];
  const capCua = (v: { id: number }[]) => rows.filter((r) => v.some((x) => x.id === r.viec_id)).map((r) => r.doi_id as number);
  const kq = { dong: capCua(dong), mo: capCua(mo) };
  /* S3 L31: việc Nhận thông tin hết cặp (Hoàn tác lưu / Huỷ lịch đổi) → việc chính Đổi GV Dừng hẳn · có cặp lại → mở lại, rồi tự xong / mở lại theo việc con. */
  const co = docViecChinh('doi_gv', JSON.parse(viec));
  if (!co.size) return kq;
  /* Mô tả việc chính ("- Reading: A → B · từ …") ghi đúng người đang dạy, bỏ dòng của lần lưu vừa Hoàn tác; dòng người dùng đã sửa khác mẫu thì giữ. */
  const mat = new Set(rows.filter((x) => !x.doi_tt).map((x) => x.viec_id as number));
  const con = mat.size ? dongMoTaDoi([...mat]) : null;
  for (const c of co.values()) {
    const doi = doiTen.filter((x) => x.viec === c.k), giu = mat.has(c.k) ? con!.get(c.k)?.ds : null;
    if (!doi.length && !giu) continue;
    suaMoTaChinh(c.id, (dong) => dong.filter((l) => {
      if (!giu || !LA_DONG_DOI.test(l)) return true;
      const i = giu.findIndex((g) => khopDau(l, g.dau));
      return i >= 0 && !!giu.splice(i, 1);
    }).map((l) => { const d = doi.find((x) => khopDau(l, x.dau) && l.includes(' · từ ')); return d ? `${d.dau}${d.ten}${l.slice(l.lastIndexOf(' · từ '))}` : l; }));
  }
  const tt = new Map((conn.prepare(`SELECT id, trang_thai FROM viec_nhan_tin WHERE id IN (${DS_JSON})`).all(viec) as { id: number; trang_thai: string }[]).map((r) => [r.id, r.trang_thai]));
  const ds = [...co.values()];
  const ai = o.hoanTac ? null : boi ?? 0;
  /* N539 ㉑: huỷ lịch đổi chỉ báo người từng có tin về lần đổi đó (đã đọc hay chưa), không báo hết người theo dõi. Một câu, theo khoảng khoá tin. */
  const huy = ds.filter((d) => tt.get(d.k) === 'bo'), nhan = new Map<number, Set<number>>(huy.map((d) => [d.id, new Set()]));
  if (huy.length && ai !== null) for (const r of conn.prepare(`SELECT DISTINCT k.c AS c, n.user_id AS u FROM (
        SELECT json_extract(value, '$[0]') AS c, 'gv:van_hanh:' || json_extract(value, '$[0]') || ':' AS dau FROM json_each(?1)
        UNION SELECT json_extract(value, '$[0]'), 'gv:nhan_tin:' || json_extract(value, '$[1]') || ':' FROM json_each(?1)
        UNION SELECT json_extract(j.value, '$[0]'), t.value || p.class_id || ':' || p.hieu_luc || ':' FROM json_each(?1) j JOIN viec_nhan_tin_dong d ON d.viec_id = json_extract(j.value, '$[1]') JOIN doi_phan_cong p ON p.id = d.doi_id, json_each('["sap_day:","thoi_day:"]') t
      ) k JOIN notifications n ON n.dedup_key >= k.dau AND n.dedup_key < substr(k.dau, 1, length(k.dau) - 1) || ';'
      UNION SELECT json_extract(j.value, '$[0]'), n.user_id FROM json_each(?1) j JOIN viec_nhan_tin_dong d ON d.viec_id = json_extract(j.value, '$[1]') JOIN doi_phan_cong p ON p.id = d.doi_id JOIN notifications n ON n.dedup_key = 'doi-gv:' || p.lo`)
    .all(J(huy.map((d) => [d.id, d.k]))) as { c: number; u: number }[]) nhan.get(r.c)?.add(r.u);
  dungViecChinh(huy, 'Lịch đổi GV đã huỷ', ai, undefined, nhan);
  const lai = new Map(moLaiViecChinh(ds.filter((d) => tt.get(d.k) !== 'bo'), ai).map((r) => [r.k, r]));
  const con2 = ds.filter((d) => tt.get(d.k) !== 'bo').map((d) => lai.get(d.k) ?? d);
  datTheoCon(con2, ai, false, mau.length ? hanChinhDoiGv(con2) : undefined);
  return kq;
}
/** `mau` của cặp đổi GV đã bị đổi tiếp mà không có việc riêng: `gv:{id người đang dạy}` ('huy' = đã về GV cũ). */
const GV_NAY = 'gv:';
const tenO = (ct: string | null, khoa: string) => (khoa === 'gvcn' ? 'GVCN' : tenMon(ct, khoa));
/** Đợt 24a mục 5: cặp đã áp → người đang giữ ô sau các lần đổi tiếp. Lần đổi có việc riêng thì cặp này thôi theo; về GV cũ hết ngày là hết hẳn. */
function nguoiSauDoi(x: { nguoi_cu: number | null; nguoi_moi: number | null; ten_moi: string | null; sau: string }): { id: number | null; ten: string | null; ve: boolean; viecRieng?: boolean } {
  let nay = { id: x.nguoi_moi, ten: x.ten_moi, ve: false }, ngayVe = '';
  for (const [id, rieng, ngay, ten] of JSON.parse(x.sau) as [number | null, number, string, string | null][]) {
    if (nay.ve && ngay !== ngayVe) break;
    const ve = id === x.nguoi_cu;
    if (rieng) return ve ? { id, ten, ve, viecRieng: true } : nay;
    nay = { id, ten, ve }; ngayVe = ngay;
  }
  return nay;
}
/**
 * Cặp đổi GV có việc Nhận thông tin cần xét lại khi các ô `o` vừa đổi: việc chưa xác nhận · việc đã xác nhận có cặp hiệu lực hôm nay. `hoanTac` = lúc bắt đầu thao tác đang Hoàn tác: thêm việc tự đóng
 * từ lúc đó (mở lại) và cặp đã theo một lần đổi sau. Đợt 25b b2: lưu thường không mở lại việc đã tự đóng — hộp không ghi việc thì không có việc. `truoc`: bỏ cặp của chính lần lưu này.
 */
export function capCanXet(o: readonly { classId: number; khoa: string }[], homNay: string, c: { hoanTac?: string; truoc?: number } = {}): number[] {
  if (!o.length) return [];
  return (db().prepare(`SELECT DISTINCT d.doi_id AS id FROM json_each(?1) j JOIN doi_phan_cong p ON p.class_id = json_extract(j.value, '$[0]') AND p.trang_thai = 'da_ap' AND p.khoa = json_extract(j.value, '$[1]')
      JOIN viec_nhan_tin_dong d ON d.doi_id = p.id JOIN viec_nhan_tin v ON v.id = d.viec_id
      WHERE p.id < ?4 AND (v.trang_thai = 'mo' OR (v.bo_ly_do = 'het_doi' AND v.bo_luc >= ?3) OR (v.trang_thai = 'xong' AND (p.hieu_luc = ?2 OR (?3 IS NOT NULL AND d.mau != p.hieu_luc))))`)
    .all(J(o.map((x) => [x.classId, x.khoa])), homNay, c.hoanTac ?? null, c.truoc ?? Number.MAX_SAFE_INTEGER) as { id: number }[]).map((r) => r.id);
}

// ---------------------------------------------------------------- panel · Xác nhận · Mở lại

/** Làm được (Xác nhận / Mở lại): người đang giữ · lead BPXL (toàn hệ thống — N77) · Head / Quản trị / CX của chi nhánh lớp (làm hộ). */
const coTheLam = (p: Principal, v: ReturnType<typeof docViec>) => v.phuTrach.includes(p.userId) || laLeadBpxl(p) || vaiQuanLyLam(p, v.branchId, v.phuTrach);   // N203: Lead TVV không làm thay việc BPXL

export type DongEmNhanTin = { lenhId: number; studentId: number; ten: string; /** PR-28 (v41 A5): mã HV dưới tên. */ ma: string; lopCu: { id: number; code: string }; lopMoi: { id: number; code: string } | null;
  tuan: string; huong: string | null; trangThai: 'cho' | 'da_chuyen' | 'huy' | 'roi' };
/** N249 (chủ SP 16/12): GV lớp mới — GVCN rồi GV từng môn, mỗi người một dòng "môn · tên" (một lớp đích một nhóm). */
export type GvLopMoi = { lop: { id: number; code: string }; gv: { mon: string; ten: string }[] };
export type DongDoiNhanTin = { doiId: number; khoa: string; /** Chương trình của lớp: tên môn (FOU: G+V, P). */ ct: string | null; gvCu: string | null; gvMoi: string | null; hieuLuc: string; trangThai: string };
export type NhanTinView = { id: number; loai: LoaiNhanTin; tieuDe: string; lop: { id: number; code: string }; trangThai: 'mo' | 'xong' | 'bo';
  xong: { nguoi: string | null; luc: string } | null; coTheXacNhan: boolean; coTheMoLai: boolean; em: DongEmNhanTin[]; gvLopMoi: GvLopMoi[]; doi: DongDoiNhanTin[] };

const THU_TU_MON = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking'];
/** N249: GV các lớp đích tại tuần vào (sớm nhất của lớp, không trước hôm nay) — từ phân công đã nhớ (0 câu khi đã nạp). */
function gvLopMoi(em: DongEmNhanTin[], homNay: string, lopViec: { id: number; code: string }): GvLopMoi[] {
  const con = em.filter((e) => e.lopMoi && e.trangThai !== 'huy' && e.trangThai !== 'roi').map((e) => ({ lopMoi: e.lopMoi!, tuan: e.tuan }));
  /* N251: việc tự đóng (mọi em đã rời / huỷ) vẫn đủ nội dung — GV của lớp của việc. */
  return gvCacLop(con.length || !em.length ? con : [{ lopMoi: lopViec, tuan: homNay }], homNay);
}
/** GV từng lớp đến tại tuần sớm nhất của lớp đó. */
export function gvCacLop(em: readonly { lopMoi: { id: number; code: string }; tuan: string }[], homNay: string): GvLopMoi[] {
  const lop = new Map<number, { code: string; tuan: string }>();
  for (const e of em) {
    const cu = lop.get(e.lopMoi.id);
    if (!cu || e.tuan < cu.tuan) lop.set(e.lopMoi.id, { code: e.lopMoi.code, tuan: e.tuan });
  }
  if (!lop.size) return [];
  const pc = phanCongDangHoatDong();
  return [...lop].map(([id, l]) => {
    const ngay = l.tuan > homNay ? l.tuan : homNay;
    const gv: { mon: string; ten: string; k: number }[] = [];
    for (const r of pc) if (r.classId === id && r.effectiveFrom <= ngay && (r.effectiveTo == null || r.effectiveTo >= ngay)) {
      if (r.isCore) gv.push({ mon: 'GVCN', ten: r.ten, k: -1 });
      if (r.skill) gv.push({ mon: tenMon(r.ct, r.skill), ten: r.ten, k: THU_TU_MON.indexOf(r.skill) >>> 0 });
    }
    gv.sort((a, b) => a.k - b.k || a.ten.localeCompare(b.ten));
    return { lop: { id, code: l.code }, gv: gv.filter((x, i) => gv.findIndex((y) => y.mon === x.mon && y.ten === x.ten) === i).map(({ mon, ten }) => ({ mon, ten })) };
  });
}
/** Bảng của panel (sau `docViec` đã kiểm quyền đọc ở `xemGiaoViec`) — hai câu + phân công (đã nhớ). Việc đang mở: HV vào Lưu trữ không còn trong bảng; việc đã xong / đóng giữ đủ HV của lúc đó (Đợt 71l). */
export function xemNhanTin(p: Principal, id: number): NhanTinView {
  const v = docViec('nhan_tin', id);
  const r = v.row;
  const homNay = demoToday();
  /* Rà PTA #2266 P2-1: người giữ / làm hộ / BPXL (xếp lịch mọi CN — N77) / người xem được lớp đích đọc cả bảng; người chỉ theo dõi (GVCN lớp nguồn — phụ trách chính,
     người ra lệnh) chỉ thấy em của lệnh liên quan tới mình — không lộ tên em lớp khác cùng chuyển vào lớp này. */
  const xemHet = coTheLam(p, v) || p.roleKeys.includes('scheduler') || can(p, PERMISSIONS.STUDENT_VIEW, { classId: r.class_id });
  const lopToi = xemHet ? null : new Set((db().prepare(`SELECT class_id FROM teacher_assignments WHERE user_id = ? AND is_core = 1 AND status = 'active'`).all(p.userId) as any[]).map((x) => x.class_id as number));
  /* N249 (chủ SP 16/12): bỏ cột "Lịch đã xếp" — không đọc lượt Test nữa (bớt một câu con mỗi HV). */
  const em: DongEmNhanTin[] = r.loai !== 'chuyen_lop' ? [] : (db().prepare(`SELECT d.lenh_id, l.student_id, s.full_name, s.student_code, l.lop_nguon_id, l.nguoi_ra_lenh, cn.code AS nguon,
        l.lop_dich_id, cd.code AS dich, l.tuan_bat_dau, l.trang_thai, l.huong, d.mau, COALESCE(d.lop_dich_id, ?2) AS dong_dich
      FROM viec_nhan_tin_dong d JOIN lenh_chuyen_lop l ON l.id = d.lenh_id JOIN students s ON s.id = l.student_id AND (?3 != 'mo' OR s.archived_at IS NULL)
      JOIN classes cn ON cn.id = l.lop_nguon_id LEFT JOIN classes cd ON cd.id = l.lop_dich_id WHERE d.viec_id = ?1 AND ${r.trang_thai === 'bo' ? 'true' : CON_DONG('d')} ORDER BY s.full_name, d.id`).all(id, r.class_id, r.trang_thai) as any[])
    .filter((x) => !lopToi || x.nguoi_ra_lenh === p.userId || lopToi.has(x.lop_nguon_id)).map((x) => ({
      lenhId: x.lenh_id, studentId: x.student_id, ten: x.full_name, ma: x.student_code, lopCu: { id: x.lop_nguon_id, code: x.nguon }, lopMoi: x.lop_dich_id ? { id: x.lop_dich_id, code: x.dich } : null,
      tuan: x.tuan_bat_dau, huong: NHAN_HUONG[x.huong] ?? null,
      trangThai: x.trang_thai === 'huy' ? 'huy' : x.lop_dich_id !== x.dong_dich || x.mau === ROI ? 'roi' : x.trang_thai,   // N240: so lớp đích của DÒNG (việc gộp nhiều lớp đích); N251: dòng đã rời (việc tự đóng)
    }) as DongEmNhanTin);
  const doi: DongDoiNhanTin[] = r.loai !== 'doi_gv' ? [] : (db().prepare(`SELECT d.doi_id, p.khoa, uc.full_name AS cu, um.full_name AS moi, p.hieu_luc, CASE d.mau WHEN 'huy' THEN 'huy' ELSE p.trang_thai END AS trang_thai,
        (SELECT programme_code FROM classes WHERE id = ?2) AS ct
      FROM viec_nhan_tin_dong d JOIN doi_phan_cong p ON p.id = d.doi_id LEFT JOIN users uc ON uc.id = p.nguoi_cu
      LEFT JOIN users um ON um.id = CASE WHEN d.mau LIKE '${GV_NAY}%' THEN CAST(substr(d.mau, 4) AS INTEGER) ELSE p.nguoi_moi END
      WHERE d.viec_id = ?1 ORDER BY d.id`).all(id, r.class_id) as any[]).map((x) => ({ doiId: x.doi_id, khoa: x.khoa, ct: x.ct ?? null, gvCu: x.cu ?? null, gvMoi: x.moi ?? null, hieuLuc: x.hieu_luc, trangThai: x.trang_thai }));
  const lam = coTheLam(p, v);
  return {
    id, loai: r.loai, tieuDe: v.tieuDe, lop: { id: r.class_id, code: r.lop_code }, trangThai: r.trang_thai,
    xong: r.trang_thai === 'xong' ? { nguoi: r.xong_ten ?? null, luc: r.xong_luc } : null,
    coTheXacNhan: r.trang_thai === 'mo' && lam, coTheMoLai: r.trang_thai === 'xong' && lam, em, gvLopMoi: gvLopMoi(em, homNay, { id: r.class_id, code: r.lop_code }), doi,
  };
}

/** "Xác nhận đã nhận" — không ô nhập nào. Gửi lại khi đã xác nhận = trả bản đã lưu. */
export function xacNhanNhanTin(p: Principal, id: number, o: { traVe?: boolean } = {}): (KhoiGiaoViec & { nhanTin: NhanTinView }) | null {   // CV-M2b: traVe false = nút trạng thái tự trả phần đổi
  const v = docViec('nhan_tin', id);
  if (!coTheLam(p, v)) throw forbidden('Chỉ người phụ trách, lead BPXL hoặc Head chi nhánh xác nhận được việc này.');
  if (v.row.trang_thai === 'bo') throw conflict('Việc đã tự đóng (không còn HV / lịch đổi đã huỷ).');
  if (v.row.trang_thai === 'mo') tx(() => {
    ghiLamThay(p, v);
    if (!db().prepare(`UPDATE viec_nhan_tin SET trang_thai = 'xong', xong_boi = ?, xong_luc = ? WHERE id = ? AND trang_thai = 'mo'`).run(p.userId, nowIso(), id).changes) {
      throw conflict('Việc vừa được cập nhật — mở lại.');
    }
    ghiLan('nhan_tin', id, 'xong', null, p.userId, p.userId);
    db().prepare(`DELETE FROM viec_ket_qua WHERE loai = 'nhan_tin' AND ref_id = ? AND sua_boi IS NULL AND noi_dung IN (?, ?)`).run(id, LUAT_QUA_HAN.nhan_tin.tuChot!.ketQua, CHOT_NHAN_TIN_CU);   // rà #2505 (9): người xác nhận → bỏ chữ "Hệ thống chốt…"
    const aid = writeAudit({ actorUserId: p.userId, action: 'nhan_tin.xac_nhan', entityType: 'viec_nhan_tin', entityId: id, entityLabel: v.tieuDe, before: { trangThai: 'mo' }, after: { trangThai: 'xong' } });
    baoTheoDoi('nhan_tin', id, p.userId, { suKien: 'xong', tieuDe: v.tieuDe, khoa: aid, them: macDinhNhanTin(v) });
    dongBoViecChinh({ nhanTin: [id] , boi: p.userId });   // S3 D1: việc con cuối xong → việc chính tự xong
  });
  return o.traVe === false ? null : { ...xemGiaoViec(p, 'nhan_tin', id), nhanTin: xemNhanTin(p, id) };
}

/** Hoàn tác / Mở lại (⋯) — việc đã xác nhận về đang mở (hạn giữ). */
export function moLaiNhanTin(p: Principal, id: number, o: { traVe?: boolean } = {}): (KhoiGiaoViec & { nhanTin: NhanTinView }) | null {
  const v = docViec('nhan_tin', id);
  if (!coTheLam(p, v) && !(v.row.trang_thai === 'xong' && laNguoiLucXong(p.userId, `nhan_tin:${id}`, 'nhan_tin'))) throw forbidden('Chỉ người phụ trách, lead BPXL hoặc Head chi nhánh mở lại được việc này.');
  if (v.row.trang_thai !== 'xong') throw badRequest('Việc chưa xác nhận — không có gì để mở lại.');
  tx(() => {
    ghiLamThay(p, v);
    if (!db().prepare(`UPDATE viec_nhan_tin SET trang_thai = 'mo', xong_boi = NULL, xong_luc = NULL WHERE id = ? AND trang_thai = 'xong'`).run(id).changes) throw conflict('Việc vừa được cập nhật — mở lại.');
    ghiLan('nhan_tin', id, 'mo_lai', v.row.xong_boi ?? null, null, p.userId);
    boNguoiLucXong(`nhan_tin:${id}`);   // XM-2
    goTinRutLai(`gv:nhan_tin:${id}:xong`);
    writeAudit({ actorUserId: p.userId, action: 'nhan_tin.mo_lai', entityType: 'viec_nhan_tin', entityId: id, entityLabel: v.tieuDe, before: { trangThai: 'xong' }, after: { trangThai: 'mo' } });
    dongBoViecChinh({ nhanTin: [id] , boi: p.userId });   // S3 D1
  });
  return o.traVe === false ? null : { ...xemGiaoViec(p, 'nhan_tin', id), nhanTin: xemNhanTin(p, id) };
}

