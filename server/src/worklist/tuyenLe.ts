/**
 * S3 L32 / L34 (`docs/chuyen-giao-lms/luat-cong-viec.md`, PTA chốt 09/12 D3): thao tác đổi HV / lớp có ô "Tạo việc".
 *  · Tích → việc chính "{Sự kiện} · {HV / lớp}" (người giao = người bấm, `tuyenChinh.ts`) + việc con giao tay: GVCN nhận thông tin · BPXL nhận thông tin
 *    · Admin nhận thông tin (N569: một Admin chi nhánh; các Admin khác có một tin) (hạn `hanNhanTin`, N543). Người nhận chính là người bấm → bỏ việc con đó; không còn việc con → không tạo gì.
 *  · Không tích → chỉ chuông cho cùng người nhận.
 *  · Mặc định: L32 (HV mới, lộ trình mới) BẬT · L34 (quay lại, tạm dừng, lớp mới) TẮT — đổi = sửa `TAO_VIEC_MAC_DINH`.
 *  · N177 (chủ SP 08/12): Kết thúc học GIỮA CHỪNG (`dung_hoc`, chưa thi thật) — việc con khác: Trao đổi với PH (TVV) · Gỡ lịch MT (BPXL); mặc định TẮT.
 *    Không tích → không gọi (chuông Kết thúc học của `ghiKetThucHoc` đã báo). Nơi gọi: `trangThaiHv.ts` `doiTrangThai`.
 * Chạy TRONG tx của nơi gọi. Câu: lớp + GVCN (một) · BPXL (một) · [tạo: việc chính ~8 · mã + chèn con + id + HV + tin] · [không: chuông].
 */
import { DS_JSON, chenNhieuDong, db, docTruocGhi, ghiGop, tx } from '../db.ts';
import { ngayNgan, duongHoSoHocVien, hanNhanTin, hienTargetKck, nhanLoTrinhMt, soMtThem, tenTin, TUAN_NHAC_MT, tuanLich, tuanNghi, type ViecSeGiao } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { notify, notifyLo, writeAuditLo } from '../platform/audit.ts';
import { badRequest, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { boChonNhanTin, cvxlCacLop, phuTrachChinh } from '../classes/lienPhongBan.ts';
import { currentCycle, luotSoCuaLoTrinh } from '../fasttrack/cycles.ts';
import { khoangTamDung } from '../students/tamDung.ts';
import { baoTheoDoiLo, duongTinViec, type TinTheoDoi } from './giaoViec.ts';
import { adminNhan, adminO, headCua, headGdcnO, henDaBao, nguoiVaoLop } from './nguoiNhan.ts';
import { docHenDaChay, goHenNghi } from '../classes/henNghi.ts';
import { leadTvvCua, tvvConVai } from './viecTvv.ts';
import { docViecChinh, dungViecChinh, goTin, maMoi, taoViecChinh, tinMoViecChinh, type DongChinh, type LoaiTuyenLe } from './tuyenChinh.ts';

/** PTA 09/12 (D3): L32 BẬT, L34 TẮT. Chủ SP đổi ý → sửa ở đây. */
export const TAO_VIEC_MAC_DINH: Record<LoaiTuyenLe, boolean> = { hv_moi: true, lo_trinh_moi: true, hoc_tiep: false, quay_lai: false, tam_dung: false, lop_moi: false, dung_hoc: false };
/** Ô "Tạo việc" từ thân yêu cầu — không gửi (web cũ) = mặc định; giá trị lạ → 400 (không lặng lẽ thành mặc định). */
export function docTaoViec(loai: LoaiTuyenLe, v: unknown): boolean {
  if (v == null) return TAO_VIEC_MAC_DINH[loai];
  if (typeof v !== 'boolean') throw badRequest('Ô "Tạo việc": giá trị không hợp lệ.');
  return v;
}

export const TEN: Record<LoaiTuyenLe | 'chuyen_lop' | 'doi_gv', string> = { chuyen_lop: 'Chuyển lớp', doi_gv: 'Đổi GV', hv_moi: 'HV mới', lo_trinh_moi: 'Lộ trình mới', hoc_tiep: 'Học tiếp', quay_lai: 'Quay lại học', tam_dung: 'Tạm dừng', lop_moi: 'Lớp mới', dung_hoc: 'Kết thúc học' };
const J = (x: unknown) => JSON.stringify(x);
/**
 * PR-TB2 (XM-3, PTA 12/12): sự kiện HV khi KHÔNG tạo việc = nhật ký (xem ở hồ sơ HV, thiết kế 4.2) → `bo`; chỉ giữ `biet` khi người nhận (GVCN / BPXL)
 * phải đổi việc đang làm: HV mới / quay lại / tạm dừng đổi sĩ số + lịch thi của lớp. Lớp mới: không đổi việc đang làm.
 * N329 (chủ SP 22/12): Lộ trình mới cũng `biet` — không tích "Tạo việc" thì GVCN + BPXL vẫn có chuông.
 * Đợt 40c-2 (N499): Học tiếp đã có tin riêng cho TVV + GVCN (N257) → `bo`; việc con như Lộ trình mới, khoá = lộ trình.
 */
const NHOM_KHONG_VIEC: Record<LoaiTuyenLe, 'biet' | 'bo'> = { hv_moi: 'biet', quay_lai: 'biet', tam_dung: 'biet', lo_trinh_moi: 'biet', hoc_tiep: 'bo', lop_moi: 'bo', dung_hoc: 'bo' };

export type SuKienLe = {
  /** Khoá việc chính: HV (quay lại, tạm dừng) · lộ trình (lộ trình mới) · lô nhập (HV mới) · lớp (lớp mới). */
  khoa: number;
  lop: number;
  hv: readonly { id: number; ten: string }[];
  /** Dòng mô tả (N156, mỗi dòng bắt đầu "- "). */
  dong: readonly string[];
  tao: boolean;
  /** TVV của em (N177 `dung_hoc`: việc con Trao đổi với PH). */
  tvv?: number | null;
  /** N329: HV vừa sang LỚP KHÁC trong cùng thao tác — GV + Head lớp đó đã có tin "chuyển vào lớp" (`thongBaoChuyenVao`), không báo lần hai. */
  sangLop?: boolean;
  /** N539 ⑳: HV vừa quay lại học bằng Lộ trình mới → báo đủ người như Quay lại học (`BAO_DU`). */
  quayLai?: boolean;
  /** Người đã có tin riêng của chính thao tác này (Bước tiếp › Học tiếp, N257). */
  tru?: readonly number[];
  /** N543: ngày chuyện xảy ra (tuần hẹn, khai giảng), khi chưa tới: hạn Nhận thông tin trước tuần đó. */
  tuan?: string | null;
  /** N543: việc của một hẹn chưa tới tuần (`viecHen.ts`) → tin ghi tuần bắt đầu. */
  hen?: boolean;
  /** N543: người nhận việc con hẹn đã chọn. */
  /** Người `baoGvLop` báo, nơi gọi đã đọc (`nguoiBaoLop`). */ bao?: readonly number[];
  con?: readonly ConLe[];
  /** N569: chi nhánh → Admin đã nhận việc trong cùng lần bấm (tạo nhiều lớp): lớp sau cùng chi nhánh vẫn người đó. */ admin?: Map<number | null, number>;
  /** Đợt 61: mã lớp HV vào ngay sau đó theo quyết định chuyển lớp đã tới tuần — chữ trong tin ghi lớp này; người nhận vẫn theo `lop`. */
  vaoLop?: string | null;
  /** N559: Lộ trình mới nói gọn, ghi sau tuần bắt đầu trong tin của GV. */ gon?: string;
};

/** Dữ liệu demo (`runSeed`) là HV / lớp đã có từ trước — như bản chính: không việc, không chuông. Chỉ seed tắt. */
export const TUYEN_LE = { bat: true };

/** Đầu tên việc con của GVCN (`viecConLe`). */
export const DAU_GVCN = 'GVCN nhận thông tin';
/** N569: đầu tên việc con của Admin. */
import { DAU_ADMIN } from './hieuLuc.ts';
export { DAU_ADMIN };
export type LopLe = { id: number; branch_id: number | null };
export type ConLe = { ten: string; u: number; viec: string; vai: string };
/**
 * N569: một lần bấm nhiều HV, mỗi HV một việc chính → việc Admin cùng chi nhánh về một người: người vừa nhận việc như vậy từ chính người bấm. Ngoài lượt thì 0 câu.
 * ponytail: việc không ghi khoá lượt nên hai lần bấm hàng loạt trong 10 phút cũng về cùng Admin; cần chia lại thì ghi `luot` vào việc.
 */
export const adminCungLuot = (boi: number, cn: number | null, coLuot = !!dangLuot || !!dangGomKt): number | undefined => (!coLuot ? undefined : (db().prepare(`SELECT assignee_user_id AS u FROM tasks WHERE id > (SELECT MAX(id) FROM tasks) - 2000 AND created_by = ? AND branch_id = ?
    AND source_type = 'tuyen' AND title LIKE '${DAU_ADMIN} · %' AND created_at >= ? ORDER BY id DESC LIMIT 1`).get(boi, cn, new Date(Date.now() - 6e5).toISOString()) as { u: number | null } | undefined)?.u ?? undefined);
/** Việc con của sự kiện ở từng lớp: bỏ người bấm; một người giữ cả hai vai → một việc. MỘT nguồn cho lúc sinh việc và hộp báo giao việc (N367). `tvv` chỉ dùng cho `dung_hoc`. */
export function viecConLe(boi: number, loai: LoaiTuyenLe, lops: readonly LopLe[], tvv?: number | null,
  /** Người đang giữ việc của BPXL (`boChonNhanTin`), của Admin (`adminNhan`). `tru`: thêm một người không giao việc Admin. */ giu: { bpxl?: number; admin?: number; tru?: number } = {}): Map<number, ConLe[]> {
  const ids = lops.map((l) => l.id), cv = cvxlCacLop(ids), chinh = loai === 'dung_hoc' ? null : phuTrachChinh(ids);
  const theoCn = new Map<number | null, number | null>();
  const bpxl = (l: LopLe) => {
    if (cv.has(l.id)) return cv.get(l.id)!;
    if (!theoCn.has(l.branch_id)) theoCn.set(l.branch_id, boChonNhanTin(cv)(l.id, l.branch_id, giu.bpxl ? [giu.bpxl] : []));
    return theoCn.get(l.branch_id)!;
  };
  /* N569: các lớp cùng chi nhánh về một Admin, trừ lớp mà người đó đã có việc GVCN / BPXL. */
  const adminCn = new Map<string, number | null>();
  const admin = (l: LopLe, co: readonly number[]) => {
    const tru = [boi, ...co, giu.tru === giu.admin ? null : giu.tru], k = `${l.branch_id}:${adminO(l.branch_id).filter((u) => tru.includes(u))}`;
    if (!adminCn.has(k)) adminCn.set(k, adminNhan(l.branch_id, { tru, giu: [giu.admin ?? adminCungLuot(boi, l.branch_id)] }));
    return adminCn.get(k);
  };
  return new Map(lops.map((l) => {
    const vai: [string, string, string, number | null | undefined][] = [];
    if (loai === 'dung_hoc') {
      /* N203 #5: em chưa có TVV / TVV hết vai → Lead TVV chi nhánh lớp → Head (như mọi việc TVV — `nguoiGiuBaoPh`), không mất việc báo PH. */
      const con = !!tvv && tvvConVai(tvv, l.branch_id), lead = con ? null : leadTvvCua(l.branch_id);
      vai.push(['Trao đổi với PH', 'Trao đổi với PH', con ? 'TVV' : lead ? 'Lead TVV' : 'Head', con ? tvv : lead ?? headCua(l.branch_id)], ['Gỡ lịch MT', 'Gỡ lịch MT', 'BPXL', bpxl(l)]);
    } else {
      const c = chinh!.get(l.id);
      vai.push([DAU_GVCN, 'Nhận thông tin', c?.gvcn ? 'GVCN' : 'Head', c?.id], ['BPXL nhận thông tin', 'Nhận thông tin', 'BPXL', bpxl(l)]);
    }
    const con: ConLe[] = [];
    for (const [ten, viec, v, u] of vai) if (u != null && u !== boi && !con.some((c) => c.u === u)) con.push({ ten, u, viec, vai: v });
    const ad = loai === 'dung_hoc' ? null : admin(l, con.map((c) => c.u));
    if (ad) con.push({ ten: DAU_ADMIN, u: ad, viec: 'Nhận thông tin', vai: 'Admin' });
    return [l.id, con];
  }));
}

/**
 * Đợt 13 (N367): việc `tuyenLe` SẼ giao nếu lưu có "Tạo việc", theo từng lớp, cho hộp báo. `khoa` = khoá việc chính đã biết trước (HV): việc cùng khoá còn mở → không tạo lần hai.
 * Bốn, năm câu cho cả danh sách lớp.
 */
export function seGiaoTuyenLe(boi: number, loai: LoaiTuyenLe, lopIds: readonly number[], o: { khoa?: number; tvv?: number | null; tuan?: string | null } = {}): Map<number, ViecSeGiao[]> {
  const cu = o.khoa != null ? docViecChinh(loai, [o.khoa]).get(o.khoa) : undefined;
  if (!lopIds.length || (cu && cu.progress !== 'done' && cu.progress !== 'stopped')) return new Map();
  const con = viecConLe(boi, loai, db().prepare(`SELECT id, branch_id FROM classes WHERE id IN (${DS_JSON})`).all(J(lopIds)) as LopLe[], o.tvv);
  const ten = new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(J([...new Set([...con.values()].flatMap((ds) => ds.map((c) => c.u)))])) as { id: number; full_name: string }[]).map((u) => [u.id, u.full_name]));
  const homNay = demoToday();
  return new Map([...con].map(([id, ds]) => [id, ds.map((c) => ({ viec: c.viec, vai: c.vai, nguoi: [ten.get(c.u) ?? ''], han: hanNhanTin(c.vai, o.tuan, homNay) }))]));
}

/** Trả người nhận việc con vừa tạo ([] = không tạo việc). */
/** Người bấm: chỉ cần id. */
type Boi = Pick<Principal, 'userId'>;
export function tuyenLe(p: Boi, loai: LoaiTuyenLe, e: SuKienLe): number[] {
  if (!TUYEN_LE.bat || henDaBao()) return [];
  const lop = db().prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(e.lop) as { id: number; code: string; branch_id: number | null } | undefined;
  if (!lop) return [];
  /* N569: không giao việc thì mọi Admin chỉ có tin (`baoGvLop`, `tuyenLeLopMoi`). */
  const chon = (e.con?.filter((c) => c.u !== p.userId) ?? viecConLe(p.userId, loai, [lop], e.tvv, { admin: e.admin?.get(lop.branch_id) }).get(lop.id)!).filter((c) => e.tao || c.ten !== DAU_ADMIN);
  const ad = chon.find((c) => c.ten === DAU_ADMIN);
  if (ad) e.admin?.set(lop.branch_id, ad.u);
  const con = chon.map((c): ConMoi => [c.ten, c.u, hanNhanTin(c.vai, e.tuan, demoToday())]);
  /* Người có tin "chuyển vào lớp" của cùng thao tác (HV sang lớp khác, hoặc quyết định chuyển lớp chạy ngay sau đó) — không báo lần hai. */
  const vao = e.sangLop ? lop : e.vaoLop ? db().prepare('SELECT id, branch_id FROM classes WHERE code = ?').get(e.vaoLop) as { id: number; branch_id: number | null } | undefined : undefined;
  const daBao = new Set([...(e.tru ?? []), ...(vao ? nguoiVaoLop(vao.id, vao.branch_id).keys() : [])]);
  /* N569: quay lại học sang lớp chi nhánh khác → Admin chi nhánh cũ cũng có tin. */
  const cnCu = loai === 'quay_lai' && e.sangLop && e.hv.length === 1 ? (db().prepare(`SELECT c.branch_id AS b FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.class_id != ? ORDER BY e.id DESC LIMIT 1`).get(e.hv[0].id, lop.id) as { b: number | null } | undefined)?.b : null;
  const adCu = cnCu && cnCu !== lop.branch_id ? adminO(cnCu) : [];
  /* N569: quay lại học nhiều HV một lần bấm mà mỗi HV tự báo (có "Tạo việc", hoặc sang lớp khác) → Admin không giữ việc có một tin cho cả lần. */
  const adLuot = loai === 'quay_lai' && dangLuot && !dangGomKt && !e.quayLai && e.hv.length === 1 ? [...new Set([...adminO(lop.branch_id), ...adCu])].filter((u) => u !== p.userId && !daBao.has(u) && !con.some((c) => c[1] === u)) : [];
  /* Hàng loạt Học lại: tin "quay lại học" của cả lô gom một; người đã nhận việc hoặc tin "chuyển vào lớp" của HV này thì thôi. */
  if (e.quayLai && dangGomKt) dangGomKt.hv.push(...e.hv.map((h) => ({ sid: h.id, lop: lop.id, loai: 'quay_lai' as const, tru: [...con.map((c) => c[1]), ...daBao] })));
  else if (BAO_DU.has(loai) || e.quayLai || (BAO_GV_LOP.has(loai) && !e.sangLop)) baoGvLop(p, loai, lop, adCu.length ? { ...e, bao: [...nguoiBaoLop(loai, lop, e.hv.map((h) => h.id), e.quayLai), ...adCu] } : e, [...con.map((c) => c[1]), ...daBao, ...adLuot]);   // N329: HV cũ vào lớp cũng báo GV bộ môn + Head
  /* N569: Học tiếp, Lộ trình mới sang lớp khác: GV, Head đã có tin riêng, còn Admin. Học tiếp không giao việc thì GVCN, BPXL không có tin ở đây. */
  else if (loai === 'hoc_tiep' || BAO_GV_LOP.has(loai)) baoGvLop(p, loai, lop, { ...e, bao: adminO(lop.branch_id) }, [...(e.tao ? con.map((c) => c[1]) : []), ...daBao]);
  if (adLuot.length) baoAdminLuot(p.userId, { id: e.hv[0].id, ten: e.hv[0].ten, code: lop.code }, adLuot);
  if (!con.length) return [];
  const ai = e.hv.length === 1 ? e.hv[0].ten : e.hv.length ? `${lop.code} · ${e.hv.length} HV` : lop.code;
  const tieuDe = `${TEN[loai]} · ${ai}`;
  const han = con.map((c) => c[2]).sort().at(-1)!;   // L03: việc chính theo việc con muộn nhất
  /* N227 (PTA 17/12): dòng "- Lớp: …" (Lộ trình mới / Học lại) đã nói lớp → đầu mô tả chỉ tên, không ba lớp lẫn nhau. */
  const moTa = [!e.hv.length ? `**${lop.code}**` : e.dong.some((d) => d.startsWith(DAU_LOP)) ? `**${ai}**` : `**${ai}** · ${lop.code}`, ...e.dong].join('\n');
  const cha = e.tao ? taoViecChinh(loai, [{ khoa: e.khoa, boi: p.userId, tieuDe, moTa, cn: lop.branch_id, lop: lop.id, hv: e.hv.map((h) => h.id), han }]).get(e.khoa) : undefined;
  if (!cha) {   // không tích, hoặc việc cùng khoá còn mở (không tạo lần hai) → chuông để người nhận vẫn biết lần này (dừng học: chuông Kết thúc học đã báo)
    if (loai !== 'dung_hoc') for (const [ten, u] of con) if (!daBao.has(u)) notify({ nhom: (e.tao && e.hen) || ten === DAU_ADMIN ? 'biet' : NHOM_KHONG_VIEC[loai], userId: u, kind: 'giao_viec', title: motHv(loai, e) ? `${tieuDe} · ${e.vaoLop ?? lop.code}` : tieuDe, ...(motHv(loai, e) ? { hv: [e.hv[0].id], duong: duongLe(loai, lop.id, e) } : {}), body: `${e.vaoLop ?? lop.code} · ${e.hen ? `bắt đầu ${tuanLich(e.tuan!, demoToday())} · ` : ''}${e.tao ? 'việc cùng tuyến đang mở' : 'không tạo việc'}`,
      entityType: 'class', entityId: lop.id, dedupKey: `tuyen-le:${loai}:${e.khoa}:${u}:${khoaLan(loai, e.hen)}` });
    return [];
  }
  taoConLe(p, loai, lop, cha, con, e.hv, ai, moTa);
  if (!e.hen) tinMoViecChinh([[cha, `tuyen-le:${loai}:${e.khoa}:`, `tuyen-le:${loai}:${e.khoa};`], [cha, `hv-moi:${e.khoa}:${lop.id}`, `hv-moi:${e.khoa}:${lop.id}!`],
    ...(vao && e.hv.length ? (db().prepare(`SELECT MAX(id) AS id FROM enrollments WHERE class_id = ? AND student_id IN (${DS_JSON}) GROUP BY student_id`).all(vao.id, J(e.hv.map((h) => h.id))) as { id: number }[]).map((x) => [cha, `transfer:${x.id}`, `transfer:${x.id}!`] as const) : [])]);
  return con.map((c) => c[1]);
}
/** N559: HV đang Tạm dừng, Lưu trữ sang lớp khác bằng Lộ trình mới ngay hôm nay → GV lớp cũ chưa có tin nào của thao tác này (từ `luc`) có một tin. Hẹn tuần: `baoLopCu` (`viecHen.ts`). */
export function baoLopCuLtm(p: Boi, h: { sid: number; ten: string; khoa: number; lop: number; vaoLop: string; ngay: string; gon: string }, luc: string, daGiao: readonly number[]): void {
  if (!TUYEN_LE.bat || henDaBao()) return;
  const lop = db().prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(h.lop) as { id: number; code: string; branch_id: number | null };
  const co = (db().prepare(`SELECT DISTINCT user_id AS u FROM notifications WHERE ${TIN_TU} AND entity_type = 'student' AND entity_id = ? OR ${TIN_TU} AND instr(COALESCE(hv, ''), ?)`).all(luc, h.sid, luc, `[${h.sid}]`) as { u: number }[]).map((r) => r.u);
  baoGvLop(p, 'lo_trinh_moi', lop, { khoa: h.khoa, lop: h.lop, hv: [{ id: h.sid, ten: h.ten }], dong: [], tao: false, tuan: h.ngay, vaoLop: h.vaoLop, gon: h.gon, quayLai: true, bao: [...nguoiVaoLop(lop.id, null).keys(), ...adminO(lop.branch_id)] }, [...co, ...daGiao]);
  const cha = daGiao.length ? docViecChinh('lo_trinh_moi', [h.khoa]).get(h.khoa) : undefined;
  if (cha) tinMoViecChinh([[cha.id, `tuyen-le:lo_trinh_moi:${h.khoa}:`, `tuyen-le:lo_trinh_moi:${h.khoa};`]]);
}
/** N559: lộ trình mới vừa mở, nói gọn cho tin: "LT2 (trước: LT1), Target 7, KQ 6.0". */
export const gonLoTrinh = (moiId: number, kq?: string | null): string => {
  const d = dongLoTrinh(db(), 'lo_trinh_moi', moiId, { ngay: demoToday() }), cua = (n: string) => d.find((x) => x.startsWith(`- ${n}: `))?.slice(n.length + 4), tg = cua('Target');
  return [cua('Lộ trình mới'), tg ? `Target ${tg}` : null, kq].filter(Boolean).join(', ');
};
/** [tên việc con, người nhận, hạn]. */
export type ConMoi = [string, number, string];
/** TRONG tx: thêm việc con cho việc chính `cha` (người bấm theo dõi, người nhận có tin "Việc mới"). */
export function taoConLe(p: Boi, loai: LoaiTuyenLe | 'chuyen_lop' | 'doi_gv', lop: LopLe, cha: number, con: readonly ConMoi[], hv: readonly { id: number }[], ai: string, moTa: string, /** Người đã có tin riêng của thao tác này. */ im: (u: number) => boolean = () => false): void {
  taoConLeLo(p, [{ loai, lop, cha, con, hv, ai, moTa, im }]);
}
/** `taoConLe` cho nhiều việc chính một lượt (N569: đổi GV nhiều lớp): số câu không theo số việc chính. */
export type LoConLe = { loai: LoaiTuyenLe | 'chuyen_lop' | 'doi_gv'; lop: LopLe; cha: number; con: readonly ConMoi[]; hv: readonly { id: number }[]; ai: string; moTa: string; im: (u: number) => boolean; /** Đuôi khoá tin giao việc (viecAdmin.ts). */ khoa?: string };
export function taoConLeLo(p: Boi, lo: readonly LoConLe[]): void {
  const luc = nowIso(), ds = lo.flatMap((x) => x.con.map(([ten, u, han]) => ({ x, ten, u, han })));
  if (!ds.length) return;
  const ma = maMoi(ds.length);
  /* `RETURNING` = các việc vừa sinh, khỏi đọc lại; không hứa thứ tự nên sắp theo id. */
  const ids = (db().prepare(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, note, source_type, created_by, created_at, hang_muc, class_id, parent_task_id)
      SELECT j.value ->> 0, j.value ->> 1, 'branch_ops', 'long_term', j.value ->> 2, j.value ->> 3, j.value ->> 4, 'not_started', j.value ->> 5, 'tuyen', ?2, ?3, NULL, j.value ->> 6, j.value ->> 7 FROM json_each(?1) j RETURNING id, code, title, due_date AS han, assignee_user_id AS u`)
    .all(J(ds.map(({ x, ten, u, han }, i) => [ma[i], `${ten} · ${x.ai}`, x.lop.branch_id, u, han, x.moTa, x.lop.id, x.cha])), p.userId, luc) as { id: number; code: string; title: string; han: string; u: number }[]).sort((a, b) => a.id - b.id).map((t) => ({ ...t, x: ds[ma.indexOf(t.code)].x }));
  const hv = ids.flatMap((t) => t.x.hv.map((h) => [t.id, h.id, luc]));
  if (hv.length) chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', hv);
  writeAuditLo(ids.map((t) => ({ actorUserId: p.userId, action: 'mgmt_task.create', entityType: 'task', entityId: t.id, entityLabel: t.title })));
  /* N287 ②, N494 ③: người giao theo dõi việc con (`viecConLe` đã bỏ người bấm khỏi người nhận). `luc` = giờ sinh việc: tab Đang theo dõi đã có dòng việc chính của họ nên không thêm dòng (`viecTheoDoi`). */
  chenNhieuDong('INSERT OR IGNORE INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)', ids.map((t) => ['van_hanh', t.id, p.userId, 'tay', p.userId, luc]));
  baoTheoDoiLo('van_hanh', ids.filter((t) => !t.x.im(t.u)).map((t) => ({ id: t.id, suKien: 'giao', nhan: 'Việc mới', tieuDe: tenTin('van_hanh', t.title).replace(' · ', ` · ${TEN[t.x.loai]} · `), chiTiet: `hạn ${ngayNgan(t.han)}`, khoa: `${t.id}${t.x.khoa ?? ''}` })), p.userId);
}

/** Tạm dừng, quay lại học của đúng một HV: tin ghi lớp, bấm mở hồ sơ HV; còn lại mở lớp. */
const motHv = (loai: LoaiTuyenLe, e: Pick<SuKienLe, 'hv' | 'quayLai'>): boolean => (BAO_DU.has(loai) || !!e.quayLai) && e.hv.length === 1;
const duongLe = (loai: LoaiTuyenLe, lopId: number, e: Pick<SuKienLe, 'hv' | 'quayLai'>): string => (motHv(loai, e) ? duongHoSoHocVien(e.hv[0].id) : `/hoc-vien/lop/${lopId}`);
const BAO_GV_LOP: ReadonlySet<LoaiTuyenLe> = new Set(['hv_moi', 'lo_trinh_moi']);
/** N539 ⑳ (chủ SP 29/12): mỗi lần Tạm dừng / Quay lại học, TVV của HV · GVCN · GV bộ môn · Head · GĐCN chi nhánh mỗi người đúng một tin. */
const BAO_DU: ReadonlySet<LoaiTuyenLe> = new Set(['tam_dung', 'quay_lai']);
/** Đuôi khoá tin: một tin mỗi ngày; sự kiện lặp lại được trong ngày (nghỉ, quay lại, huỷ rồi hẹn lại) thì mỗi lần một tin, không viết đè tin đã đọc. */
const khoaLan = (loai: LoaiTuyenLe, hen?: boolean): string => (hen || BAO_DU.has(loai) ? nowIso() : demoToday());
/**
 * S5 L44: HV mới vào lớp → GV khác của lớp (GV bộ môn; GVCN / BPXL đã nhận việc hoặc chuông ở trên) biết — MỘT chuông mỗi người cho cả lô, không tạo việc.
 * Một câu đọc GV lớp (còn hoạt động) + một câu chèn tin.
 */
export function baoGvLop(p: Boi, loai: LoaiTuyenLe, lop: { id: number; code: string; branch_id: number | null }, e: SuKienLe, daNhan: readonly number[]): void {
  if (!e.hv.length) return;
  /* N277 (chủ SP 18/12): Head của chi nhánh lớp CŨNG nhận MỘT chuông mỗi lô; người bấm là Head thì không tự báo mình (lọc `p.userId` chung). */
  const gv = (e.bao ?? nguoiBaoLop(loai, lop, e.hv.map((h) => h.id), e.quayLai)).filter((u) => u !== p.userId && !daNhan.includes(u));
  const ten = e.hv.length === 1 ? e.hv[0].ten : `${e.hv.length} HV`;
  notifyLo(gv.map((userId) => ({ nhom: 'biet', userId, kind: loai === 'tam_dung' ? 'giao_viec' : loai === 'hoc_tiep' ? 'hoc_tiep' : 'hv_moi', title: `${TEN[loai]} · ${ten} · ${e.vaoLop ?? lop.code}`, body: e.hv.length > 1 ? e.hv.map((h) => h.ten).join(', ').slice(0, 160) : e.hen || e.gon ? `Bắt đầu ${tuanLich(e.tuan ?? demoToday(), demoToday())}${e.gon ? ` · ${e.gon}` : ''}` : null,
    entityType: 'class', entityId: lop.id, hv: e.hv.map((h) => h.id), /* khoá `tuyen-le:…` để Hoàn tác thu cùng chuông GVCN / BPXL (`thuChuong`) */
    dedupKey: loai === 'hv_moi' ? `hv-moi:${e.khoa}:${lop.id}` : `tuyen-le:${loai}:${e.khoa}:gv:${lop.id}:${khoaLan(loai, e.hen)}`, duong: duongLe(loai, lop.id, e) })));
}
/**
 * N569: tạo lớp (một lần bấm, một hay nhiều lớp): mỗi lớp một việc chính như cũ, việc của Admin về một người mỗi chi nhánh; Admin khác một tin cho cả lần tạo.
 */
export function tuyenLeLopMoi(p: Boi, tao: boolean, ds: readonly { id: number; code: string; cn: number | null; tuan: string | null }[]): void {
  const admin = new Map<number | null, number>(), homNay = demoToday(), theo = new Map<number, (typeof ds)[number][]>();
  for (const l of ds) {
    const giao = tuyenLe(p, 'lop_moi', { khoa: l.id, lop: l.id, hv: [], dong: l.tuan ? [`- Khai giảng: ${tuanLich(l.tuan, homNay)}`] : [], tao, tuan: l.tuan, admin });
    for (const u of adminO(l.cn)) if (u !== p.userId && !giao.includes(u)) theo.set(u, [...(theo.get(u) ?? []), l]);
  }
  if (!TUYEN_LE.bat) return;
  const chinh = tao ? docViecChinh('lop_moi', ds.map((l) => l.id)) : new Map<number, DongChinh>();   // N570 ③
  notifyLo([...theo].map(([userId, m]) => ({ nhom: 'biet', userId, kind: 'giao_viec', title: `Lớp mới · ${m.length === 1 ? m[0].code : `${m.length} lớp`}`, body: m.length > 1 ? m.map((l) => l.code).join(', ').slice(0, 160) : m[0].tuan ? `Khai giảng ${tuanLich(m[0].tuan, homNay)}` : null,
    entityType: 'class', entityId: m[0].id, dedupKey: `tuyen-le:lop_moi:${m[0].id}:admin`, duong: m.length > 1 ? (chinh.size ? '/cong-viec?nhom=theo-doi' : '/hoc-vien') : chinh.has(m[0].id) ? duongTinViec('van_hanh', chinh.get(m[0].id)!.id, false) : `/hoc-vien/lop/${m[0].id}` })));
}
/** Người `baoGvLop` báo: GV lớp, Head, Admin chi nhánh (N569; `admin` false: hẹn đặt trước Đợt 70); quay lại học, tạm dừng thêm GĐCN, TVV của HV. */
export const nguoiBaoLop = (loai: LoaiTuyenLe, lop: LopLe, sids: readonly number[], quayLai?: boolean, admin = true): number[] =>
  [...new Set([...nguoiVaoLop(lop.id, lop.branch_id).keys(), ...(admin ? adminO(lop.branch_id) : []), ...(BAO_DU.has(loai) || quayLai ? [...headGdcnO(lop.branch_id).map((x) => x.u), ...tvvCua(sids)] : [])])];
/** TVV đang làm việc của các HV. */
export const tvvCua = (sids: readonly number[]): number[] => (db().prepare(`SELECT DISTINCT u.id AS u FROM students s JOIN users u ON u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL
    WHERE s.id IN (${DS_JSON})`).all(J(sids)) as { u: number }[]).map((r) => r.u);

/** Sự kiện của MỘT HV (quay lại, tạm dừng, lộ trình mới): lớp = ghi danh đang học / tạm dừng mới nhất. Một câu. `tao` = ô từ thân yêu cầu. Trả như `tuyenLe`: người nhận việc vừa tạo ([] = không tạo). */
export function tuyenLeHv(p: Principal, loai: LoaiTuyenLe, sid: number, khoa: number, dong: readonly string[], tao: unknown, sangLop = false, vaoLop: string | null = null, them: Pick<SuKienLe, 'quayLai' | 'tru'> = {}): number[] {
  if (loai === 'quay_lai' && !sangLop && !vaoLop && !them.tru && (dangGomKt || dangLuot) && !docTaoViec(loai, tao)) { baoTrongLo('quay_lai', p.userId, sid); return []; }
  const r = db().prepare(`SELECT s.full_name AS ten, (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused')
      ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1) AS lop FROM students s WHERE s.id = ?`).get(sid) as { ten: string; lop: number | null } | undefined;
  return r?.lop ? tuyenLe(p, loai, { khoa, lop: r.lop, hv: [{ id: sid, ten: r.ten }], dong, tao: docTaoViec(loai, tao), sangLop, vaoLop, ...them }) : [];
}

/**
 * N227 (chủ SP duyệt 17/12; mẫu PTA 17/12): dòng mô tả việc tuyến Lộ trình mới / Quay lại học (Học lại) — lộ trình (+ lộ trình trước) · Target ·
 * "Lớp: {lớp trước} → {lớp} · bắt đầu {W…}" · lý do. Một câu (lộ trình + lộ trình liền trước). `conn` để migrate `prN227` dùng chung.
 */
export function dongLoTrinh(conn: { prepare: (s: string) => any }, loai: 'lo_trinh_moi' | 'quay_lai', cycleId: number | null,
  o: { ngay: string; lyDo?: string | null; lop?: string | null; tuLop?: string | null }): string[] {
  const c = cycleId ? conn.prepare(`SELECT c.route, c.route_ten, c.programme_code AS ct, c.target_score, c.khong_cam_ket,
      (SELECT COUNT(*) FROM learning_cycles x WHERE x.student_id = c.student_id AND x.route = c.route AND x.route_ten IS c.route_ten AND x.id <= c.id) AS thu_tu,
      p.route AS p_route, p.route_ten AS p_route_ten, p.programme_code AS p_ct,
      (SELECT COUNT(*) FROM learning_cycles x WHERE x.student_id = p.student_id AND x.route = p.route AND x.route_ten IS p.route_ten AND x.id <= p.id) AS p_thu_tu
    FROM learning_cycles c LEFT JOIN learning_cycles p ON p.id = (SELECT y.id FROM learning_cycles y WHERE y.student_id = c.student_id AND y.seq < c.seq AND y.id < c.id ORDER BY y.seq DESC LIMIT 1)
    WHERE c.id = ?`).get(cycleId) as any : null;
  const nhan = (r: string | null, ten: string | null, tt: number | null, ct: string | null) => nhanLoTrinhMt({ route: r, routeTen: ten, thuTu: tt }) || ct || '';
  const lt = c ? nhan(c.route, c.route_ten, c.thu_tu, c.ct) : '';
  const truoc = c && loai === 'lo_trinh_moi' && (c.p_route || c.p_ct) ? nhan(c.p_route, c.p_route_ten, c.p_thu_tu, c.p_ct) : '';
  const tuan = tuanDinh(o.ngay);
  const moc = loai === 'lo_trinh_moi' ? `bắt đầu ${tuan}` : `học lại từ ${tuan}`;
  return [
    ...(lt ? [`- ${loai === 'lo_trinh_moi' ? 'Lộ trình mới' : 'Lộ trình'}: ${lt}${truoc ? ` (trước: ${truoc})` : ''}`] : []),
    ...(c && (c.target_score != null || c.khong_cam_ket) ? [`- Target: ${hienTargetKck(c.target_score, !!c.khong_cam_ket)}`] : []),
    o.lop ? `${DAU_LOP}${o.tuLop && o.tuLop !== o.lop ? `${o.tuLop} → ` : ''}${o.lop} · ${moc}` : loai === 'lo_trinh_moi' ? `- Bắt đầu: ${tuan}` : `- Học lại từ ${tuan}`,
    ...(o.lyDo ? [`- Lý do: ${o.lyDo}`] : []),
  ];
}


/**
 * Đợt 44: HV Fast Track Tạm dừng từ hai tuần tròn trở lên (N539 ⑪, trước là một), Quay lại học chạy tiếp lộ trình → một dòng nhắc xem có cần MT thêm. Gọi SAU khi đã quay lại
 * (khoảng dừng khép đúng ngày `ngay`). Chỉ là chữ trong mô tả: không thêm việc, không thêm chuông.
 */
export function dongXemMtThem(sid: number, ngay: string, /** Còn Tạm dừng, sẽ quay lại ngày `ngay`. */ hen = false): string[] {
  const nghi = khoangTamDung([sid])[sid]?.at(-1), tuan = nghi && (hen ? !nghi.den : nghi.den === ngay) ? tuanNghi(nghi.tu, ngay) : 0;
  const lt = tuan >= TUAN_NHAC_MT ? currentCycle(sid) : null, so = lt?.route && lt.status === 'active' ? soMtThem(luotSoCuaLoTrinh(lt.id)) : null;
  return so === null ? [] : [`- Nghỉ ${tuan} tuần, xem có cần MT${so}`];
}

const DAU_LOP = '- Lớp: ';
/** Mã tuần dính một khối (NBSP, như SUA-375 `lichMt.ts`) — panel 375 không gãy "W3 / SEP". */
const tuanDinh = (ngay: string): string => tuanLich(ngay, demoToday()).replace(' ', '\u00a0');
/** N227 ②: dòng em chuyển lớp — cùng chữ ở đường chạy (`noiChuyenLopTuyenLe`) và migrate (`prN227`). */
export const dongChuyenLop = (lop: string, ngay: string): string => `- Chuyển sang ${lop} từ ${tuanDinh(ngay)}`;
/** Nối một dòng vào cuối mô tả (đã có đúng dòng đó → giữ nguyên; chữ người dùng sửa tay không bị ghi đè). */
export const noiDong = (note: string | null, dong: string): string => (note ?? '').split('\n').includes(dong) ? note ?? '' : [note, dong].filter(Boolean).join('\n');

/**
 * N227 ② (chủ SP duyệt 17/12): em chuyển lớp khi việc tuyến Lộ trình mới / Quay lại học còn mở → việc chính + việc con còn mở thêm MỘT dòng "Chuyển sang {lớp} từ {W…}"
 * vào cuối mô tả + Liên quan (`class_id`) đổi sang lớp mới. Không thêm việc. Gọi từ `sauDoiChiNhanhEm` — chỗ chung mọi đường đổi ghi danh
 * (Chuyển lớp một em / cả lớp, xếp lớp, Học lại sang lớp mới).
 * PTA 17/12 ("mặc định làm điều hiển nhiên"): việc con "GVCN nhận thông tin" còn mở → Phụ trách = GVCN lớp mới (+ chuông "giao" cho GVCN mới, khoá theo ghi danh mới
 * để Hoàn tác thu lại); GVCN cũ không còn trong việc (theo dõi mặc định tính khi đọc). Lớp mới chưa có GVCN → Head chi nhánh lớp (cùng `phuTrachChinh` lúc tạo việc).
 * Câu: đọc (một) · mỗi việc lệch lớp một câu ghi · [có việc con GVCN: GVCN lớp (một) + đọc người nhận + chèn tin].
 */
export function noiChuyenLopTuyenLe(sids: readonly number[], boi: number | null = null): void {
  if (!sids.length || henDaBao()) return;   // hẹn đang thi hành: việc đã ghi lớp sẽ vào, `thiHanhHen` xét một lần khi xong
  const conn = db();
  const ds = conn.prepare(`SELECT t.id AS id, t.note AS note, t.title AS title, t.parent_task_id AS cha, t.assignee_user_id AS u, e.id AS ghi_danh, e.class_id AS lop, c.code AS code, e.started_at AS ngay
      FROM tasks v JOIN task_students ts ON ts.task_id = v.id
      JOIN enrollments e ON e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = ts.student_id AND x.status = 'active')
      JOIN classes c ON c.id = e.class_id
      JOIN tasks t ON (t.id = v.id OR t.parent_task_id = v.id) AND t.progress NOT IN ('done', 'stopped') AND COALESCE(t.class_id, 0) != e.class_id
      WHERE ts.student_id IN (SELECT value FROM json_each(?1)) AND v.tuyen_loai IN ('lo_trinh_moi', 'quay_lai', 'hoc_tiep') AND v.progress NOT IN ('done', 'stopped')
      /* N559: việc GVCN lớp mới dưới việc chính Chuyển lớp, khi HV đã vào lớp đó rồi lại sang lớp khác. */
      UNION ALL SELECT t.id, t.note, t.title, t.parent_task_id, t.assignee_user_id, e.id, e.class_id, c.code, e.started_at FROM task_students ts JOIN tasks t ON t.id = ts.task_id JOIN tasks v ON v.id = t.parent_task_id
      JOIN enrollments e ON e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = ts.student_id AND x.status = 'active') JOIN classes c ON c.id = e.class_id
      WHERE ts.student_id IN (SELECT value FROM json_each(?1)) AND v.tuyen_loai = 'chuyen_lop' AND t.title LIKE '${DAU_GVCN}%' AND t.progress NOT IN ('done', 'stopped') AND t.class_id != e.class_id
        AND EXISTS (SELECT 1 FROM enrollments x WHERE x.student_id = ts.student_id AND x.class_id = t.class_id AND x.id < e.id AND x.created_at >= t.created_at)`)
    .all(J(sids)) as { id: number; note: string | null; title: string; cha: number | null; u: number | null; ghi_danh: number; lop: number; code: string; ngay: string }[];
  if (!ds.length) return;
  const laGvcn = (r: (typeof ds)[number]) => r.cha != null && r.title.startsWith(DAU_GVCN);
  const gvcn = ds.some(laGvcn) ? phuTrachChinh([...new Set(ds.filter(laGvcn).map((r) => r.lop))]) : new Map<number, { id: number }>();
  const tin: TinTheoDoi[] = [];
  for (const r of ds) {
    const moi = laGvcn(r) ? gvcn.get(r.lop)?.id ?? null : null;
    const doiNguoi = moi != null && moi !== r.u;
    conn.prepare('UPDATE tasks SET note = ?, class_id = ?, assignee_user_id = ? WHERE id = ?').run(noiDong(r.note, dongChuyenLop(r.code, r.ngay)), r.lop, doiNguoi ? moi : r.u, r.id);
    if (doiNguoi) tin.push({ id: r.id, suKien: 'giao', tieuDe: r.title, chiTiet: `HV chuyển sang ${r.code}`, khoa: `${KHOA_GVCN_MOI}${r.ghi_danh}` });
  }
  if (tin.length) baoTheoDoiLo('van_hanh', tin, boi ?? 0);
}
/** Khoá chuông GVCN mới (`gv:van_hanh:{việc}:giao:{khoá}`) — Hoàn tác Chuyển lớp "Ngay hôm nay" thu lại theo khoá này. */
export const KHOA_GVCN_MOI = 'n227-gvcn-';

/** N543: khoá việc của một hẹn chưa tới tuần (số âm, không trùng lộ trình / HV thật): Bước tiếp theo lộ trình cũ, Quay lại học theo HV. */
export const khoaHenBuocTiep = (cycleId: number): number => -2 * cycleId;
export const khoaHenQuayLai = (sid: number): number => -2 * sid - 1;
/**
 * TRONG tx: Hoàn tác thao tác khởi đầu → việc chính + việc con còn mở Dừng hẳn (hệ thống) + chuông của lần này thu lại (`thuChuong`). Không có việc → một câu.
 * `tu` = lúc ghi thao tác đang hoàn tác: khoá theo HV (tạm dừng, quay lại) dùng lại qua nhiều lần — chỉ dừng việc tạo từ lần này.
 */
export function dungTuyenLe(loai: LoaiTuyenLe, khoa: number, chu: string, tu = '', boi = 0): void {
  if (loai === 'quay_lai' && khoa > 0) for (const l of ['quay_lai', 'lo_trinh_moi'] as const) dungTuyenLe(l, khoaHenQuayLai(khoa), chu, '', boi);   // lần quay lại này từ một hẹn: việc sinh lúc lưu hẹn
  const tra = henDaBao()?.tra;
  if (tra && tra.loai === loai && tra.khoa === khoa) return;
  thuChuong(loai, khoa, tu);
  const c = db().prepare(`SELECT id, title, progress FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa = ? AND created_at >= ? AND progress NOT IN ('done', 'stopped')
      ORDER BY id DESC LIMIT 1`).get(loai, khoa, tu) as DongChinh | undefined;
  if (!c) return;
  const con = db().prepare(`SELECT id, title, progress FROM tasks WHERE parent_task_id = ? AND progress NOT IN ('done', 'stopped')`).all(c.id) as DongChinh[];
  dungConLe(con, chu, boi, c);
}
/** TRONG tx: việc con (và việc chính `cha`) Dừng hẳn, không qua tin của tuyến. */
export function dungConLe(con: readonly Pick<DongChinh, 'id' | 'title' | 'progress'>[], chu: string, boi: number, cha?: DongChinh, /** Người có tin khác của lần này: dừng mà không báo. */ im: ReadonlySet<number> = new Set()): void {
  /* N405 ①: Hoàn tác Kết thúc học (Đợt 40c-2: + Học tiếp, Tạm dừng; Đợt 61: mọi loại, như nhau) — tin "Việc mới" chưa đọc thì thu; ai đang giữ việc và đã đọc thì nhận đúng một tin "Dừng hẳn" của việc đó, người khác không nhận gì. */
  const ids = con.map((x) => x.id);
  const daDoc = db().prepare(`SELECT DISTINCT t.id, t.title, t.assignee_user_id AS u FROM json_each(?) j JOIN tasks t ON t.id = j.value
      JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' AND n.user_id = t.assignee_user_id AND n.read_at IS NOT NULL
      WHERE t.assignee_user_id != ?`).all(J(ids), boi) as { id: number; title: string; u: number }[];
  goTin(ids, 'giao', true);
  dungViecChinh([...con, ...(cha ? [cha] : [])] as DongChinh[], chu, null);
  const luc = nowIso();
  notifyLo(daDoc.filter((x) => !im.has(x.u)).map((x) => ({ nhom: 'biet', userId: x.u, kind: 'giao_viec', title: `Dừng hẳn · ${x.title}`, body: chu, dedupKey: `gv:van_hanh:${x.id}:dung:${luc}`, duong: duongTinViec('van_hanh', x.id, true, x.u) })));
}

/**
 * PR-09 (B4-09, B2-04): Hoàn tác → chuông lần này đã gửi bị thu (xoá — như mẫu thu chuông sẵn có, vd `khanDong.ts`). Chuông riêng của sự kiện (`tuyen-le:{loai}:{khoa}:…`)
 * xoá ngay; chuông GỘP của lô (`CHUONG_LO`, khoá có danh sách em) chỉ xoá khi mọi em trong đó đã rời trạng thái (Hoàn tác cả lô — em cuối thì thu).
 * Câu: xoá chuông riêng (một) · tìm chuông gộp theo khoảng khoá (chỉ mục `ix_notifications_dedup`, một) · mỗi danh sách em khác nhau một câu đếm + một câu xoá.
 * ponytail: Hoàn tác được một phần lô → chuông gộp còn liệt kê cả em đã hoàn tác; viết lại chữ chuông nếu chủ SP thấy cần.
 */
function thuChuong(loai: LoaiTuyenLe, khoa: number, tu: string): void {
  const conn = db();
  const chuaDoc = BAO_DU.has(loai) || loai === 'lo_trinh_moi' ? ' AND read_at IS NULL' : '';   // N539 ⑳: đã đọc thì để
  conn.prepare(`DELETE FROM notifications WHERE dedup_key GLOB ? AND created_at >= ?${chuaDoc}`).run(`tuyen-le:${loai}:${khoa}:*`, tu);
  const g = loai === 'tam_dung' || loai === 'quay_lai' ? CHUONG_LO[loai] : loai === 'dung_hoc' ? CHUONG_LO.ket_thuc : null;
  if (!g) return;
  const docDs = () => conn.prepare(`SELECT dedup_key AS k FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND instr(dedup_key, ?) > 0`).all(g.tien + tu, `${g.tien}~`, `,${khoa},`) as { k: string }[];
  if (loai !== 'quay_lai') docTruocGhi([docDs, () => docHenDaChay(khoa)]);
  const ds = docDs();
  if (loai !== 'quay_lai') goHenNghi(khoa);
  for (const k of new Set(ds.map((n) => n.k))) {
    const ids = k.slice(k.lastIndexOf(':') + 1).split(',').filter(Boolean).map(Number);
    if (conn.prepare(`SELECT 1 FROM students WHERE id IN (SELECT value FROM json_each(?)) AND status = ? LIMIT 1`).get(J(ids), g.status)) continue;
    conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?${chuaDoc}`).run(k);
  }
}

/**
 * Chuông GỘP của một lần bấm (một chuông / người, liệt kê các em). Khoá `{tien}{lúc}:{người bấm}:,{id em},` — `thuChuong` tìm theo khoảng lúc + id em.
 *  · Kết thúc học (S5 N177; N553: đủ người như Tạm dừng): không tạo việc, theo lớp em vừa rời (trừ người bấm).
 *  · Tạm dừng hàng loạt (PR-09 B4-01): ô "Tạo việc" mặc định tắt → người nhận như đường một em (`tuyenLe`; N539 ⑳: đủ người), nhưng MỘT chuông cho cả lô.
 *  · Quay lại học nhiều HV (N539 ⑳): web gửi từng HV, cùng khoá `luot` → tin của HV sau thay tin của HV trước.
 */
const CHUONG_LO = {
  ket_thuc: { tien: 'ket-thuc-hoc:', ten: 'Kết thúc học', kind: 'ket_thuc_hoc', status: 'finished' },
  tam_dung: { tien: 'tam-dung-lo:', ten: 'Tạm dừng', kind: 'giao_viec', status: 'inactive' },
  quay_lai: { tien: 'quay-lai-lo:', ten: 'Quay lại học', kind: 'hv_moi', status: 'active' },
} as const;
type LoaiLo = keyof typeof CHUONG_LO;

/**
 * Kết thúc / Tạm dừng hàng loạt bọc cả lô trong `gomKetThucHoc` → một chuông mỗi người nhận cho mỗi loại. Câu khi xả: HV + TVV (một) · GVCN (một–hai) · CVXL (một) · chèn tin (một).
 */
type Gom = { boi: number; hv: { sid: number; lop: number | null; loai: LoaiLo; /** N555: hẹn vừa bỏ, ghi vào tin Kết thúc học. */ hen?: HenVuaBo; /** Đã có tin hay việc riêng về HV này. */ tru?: readonly number[] }[]; bo: Set<number> };
let dangGomKt: Gom | null = null;
export function gomKetThucHoc<T>(boi: number, fn: () => T): T {
  if (dangGomKt) return fn();
  const g: Gom = (dangGomKt = { boi, hv: [], bo: new Set() });
  try { return fn(); } finally {
    dangGomKt = null;
    baoLo('ket_thuc', g.boi, g.hv.filter((h) => h.loai === 'ket_thuc'), g.bo);
    for (const loai of ['tam_dung', 'quay_lai'] as const) baoLo(loai, g.boi, g.hv.filter((h) => h.loai === loai));
  }
}
let dangLuot: string | null = null;
/** Quay lại học nhiều HV, mỗi HV một yêu cầu: `luot` do web đặt chung cho cả lần bấm; giá trị lạ → coi như không có. */
export function trongLuot<T>(luot: unknown, fn: () => T): T {
  const cu = dangLuot;
  dangLuot = typeof luot === 'string' && /^[\w-]{8,64}$/.test(luot) ? luot : null;
  try { return fn(); } finally { dangLuot = cu; }
}
/** Báo một HV vừa Tạm dừng / Quay lại học, không tạo việc: trong `gomKetThucHoc` thì gom, ngoài thì báo ngay. */
export function baoTrongLo(loai: 'tam_dung' | 'quay_lai', boi: number, ...sids: number[]): void {
  if (!TUYEN_LE.bat) return;
  const ds = sids.map((sid) => ({ sid, lop: null }));
  if (dangGomKt) dangGomKt.hv.push(...ds.map((d) => ({ ...d, loai }))); else baoLo(loai, boi, ds, undefined, dangLuot);
}
/** N569: một tin mỗi Admin cho cả lần bấm Quay lại học nhiều HV; tin của HV sau thay tin của HV trước. */
function baoAdminLuot(boi: number, hv: { id: number; ten: string; code: string }, us: readonly number[]): void {
  const conn = db(), g = CHUONG_LO.quay_lai, dau = `:${boi}:${dangLuot}-ad:`, luc = nowIso();
  const cu = new Map((conn.prepare(`DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND instr(dedup_key, ?) > 0 AND user_id IN (${DS_JSON}) RETURNING user_id AS u, title, body, dedup_key AS k`)
    .all(g.tien + new Date(Date.now() - 36e5).toISOString(), `${g.tien}~`, dau, J(us)) as { u: number; title: string; body: string | null; k: string }[]).map((r) => [r.u, r]));
  notifyLo(us.map((userId) => {
    const t = cu.get(userId), ids = t ? t.k.slice(t.k.lastIndexOf(':') + 1).split(',').filter(Boolean).map(Number) : [], moi = `${hv.ten} (${hv.code})`;
    const [, tenCu, lopCu] = t && ids.length === 1 ? t.title.split(' · ') : [], ke = t ? [ids.length === 1 ? `${tenCu} (${lopCu})` : t.body, moi].join(', ') : null;
    return { nhom: 'biet' as const, userId, kind: g.kind, title: t ? `${g.ten} · ${ids.length + 1} HV` : `${g.ten} · ${hv.ten} · ${hv.code}`, body: ke, entityType: 'student', entityId: t ? null : hv.id, dedupKey: `${g.tien}${luc}${dau},${[...ids, hv.id].join(',')},`, hv: [...ids, hv.id], duong: t ? null : duongHoSoHocVien(hv.id) };
  }));
}
/** N177: người vừa nhận VIỆC dừng học của lần bấm này — không nhận thêm chuông Kết thúc học (trong `gomKetThucHoc`). */
export function boChuongKetThuc(us: readonly number[]): void {
  for (const u of us) dangGomKt?.bo.add(u);
}
/** Bước tiếp Đổi khỏi "Kết thúc học" thu tin (em học lại) — nơi gọi nhớ lại, Hoàn tác về thì trả ĐÚNG tin cũ (đã đọc vẫn đã đọc), không báo lần hai. */
export const tinKetThuc = (sid: number): Record<string, unknown>[] => db().prepare(`SELECT * FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND instr(dedup_key, ?) > 0`)
  .all(CHUONG_LO.ket_thuc.tien, `${CHUONG_LO.ket_thuc.tien}~`, `,${sid},`) as Record<string, unknown>[];
export function traTinKetThuc(sid: number, cu: readonly Record<string, unknown>[]): void {
  const conn = db();
  for (const t of tinKetThuc(sid)) if (!cu.some((x) => x.dedup_key === t.dedup_key)) conn.prepare('DELETE FROM notifications WHERE id = ?').run(t.id);
  for (const t of cu) themLaiTin(t);
}
/** Một dòng tin đã gỡ trở lại như cũ. Giữ id cũ (pop-up không bật lại); SQLite đã cấp id đó cho tin khác thì lấy id mới. */
export function themLaiTin(t: Record<string, unknown>): void {
  const conn = db(), cot = Object.keys(t).filter((k) => k !== 'id' || !conn.prepare('SELECT 1 FROM notifications WHERE id = ?').get(t.id));
  conn.prepare(`INSERT OR IGNORE INTO notifications (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((k) => t[k]));
}
/** N555: hẹn bỏ cùng lần Kết thúc học (`chu` = "Lộ trình mới, W3 JAN"), tin huỷ của nó gửi từ `tu` tới `den`. */
export type HenVuaBo = { chu?: string; tu: string; den: string };
/** Tin gửi từ lúc `?`. Chỉ xét 2000 dòng cuối, không quét cả bảng: dòng mới luôn ở cuối, một thao tác gỡ hay gửi ít hơn nhiều. */
export const TIN_TU = `id > (SELECT MAX(id) FROM notifications) - 2000 AND created_at >= ?`;
/** Gọi khi em vừa Kết thúc học khỏi lớp `lop` (ghi danh vừa đóng). Ngoài lô → báo ngay. */
export function ghiKetThucHoc(boi: number, sid: number, lop: number | null | undefined, hen?: HenVuaBo): void {
  if (!TUYEN_LE.bat || !lop) return;
  if (dangGomKt) dangGomKt.hv.push({ sid, lop, loai: 'ket_thuc', hen }); else baoLo('ket_thuc', boi, [{ sid, lop, hen }]);
}
/** PR-09 (B4-01): Tạm dừng trong lô (`gomKetThucHoc`) không tạo việc → gom vào chuông gộp; có tạo việc hoặc ngoài lô → `tuyenLeHv` như đường một em. */
export function ghiTamDung(p: Principal, sid: number, dong: readonly string[], tao: unknown): void {
  if (dangGomKt && !docTaoViec('tam_dung', tao)) { baoTrongLo('tam_dung', p.userId, sid); return; }
  tuyenLeHv(p, 'tam_dung', sid, sid, dong, tao);
}
/** Người cần biết HV Tạm dừng / Quay lại / Kết thúc học (N539 ⑳, N553, N569): GVCN, TVV, BPXL lớp, GV bộ môn, Head, GĐCN, Admin. `giu` = người đang có tin: lớp chưa có người xếp lịch thì giữ BPXL đó. Trả theo `id` của dòng. */
export function nguoiNhanLo<T extends { id: number; lop: number; cn: number | null; tvv: number | null }>(ds: readonly T[], giu: (id: number) => readonly number[] | undefined = () => undefined): Map<number, number[]> {
  if (!ds.length) return new Map();
  const lops = [...new Set(ds.map((h) => h.lop))];
  docTruocGhi([() => phuTrachChinh(lops), () => cvxlCacLop(lops), ...new Map(ds.map((h) => [h.lop, () => nguoiVaoLop(h.lop, h.cn)])).values(), ...new Map(ds.map((h) => [h.cn, () => headGdcnO(h.cn)])).values()]);   // N553: một lượt mạng
  const gvcn = phuTrachChinh(lops), bpxl = boChonNhanTin(cvxlCacLop(lops)), them = new Map<number, number[]>();
  for (const h of ds) if (!them.has(h.lop)) them.set(h.lop, [...nguoiVaoLop(h.lop, h.cn).keys(), ...headGdcnO(h.cn).map((x) => x.u), ...adminO(h.cn)]);   // ponytail: một câu mỗi lớp trong lô, gộp một câu nếu lô nhiều lớp
  return new Map(ds.map((h) => [h.id, [...new Set([gvcn.get(h.lop)?.id ?? null, h.tvv, bpxl(h.lop, h.cn, giu(h.id)), ...them.get(h.lop)!])].filter((u): u is number => u != null)]));
}
let daBiet: ReadonlyMap<number, readonly number[]> = new Map();
/** N543 ①: thi hành hẹn nghỉ đã báo lúc lưu — trong lượt này không báo lại người đã biết (`daBaoNghi`: HV → người). */
export function trongHenNghi<T>(biet: ReadonlyMap<number, readonly number[]>, fn: () => T): T {
  const cu = daBiet;
  daBiet = biet;
  try { return fn(); } finally { daBiet = cu; }
}
function baoLo(loai: LoaiLo, boi: number, ds: readonly { sid: number; lop: number | null; tru?: readonly number[]; hen?: HenVuaBo }[], bo: ReadonlySet<number> = new Set(), luot: string | null = null): void {
  if (!ds.length) return;
  const g = CHUONG_LO[loai];
  /* Cùng lượt: tin trước của lượt này nhường chỗ cho tin kể đủ HV. Khoá mang giờ nên chỉ dò trong một giờ gần nhất. */
  const truoc = luot ? db().prepare(`DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND instr(dedup_key, ?) > 0 RETURNING dedup_key AS k`)
    .all(g.tien + new Date(Date.now() - 36e5).toISOString(), `${g.tien}~`, `:${boi}:${luot}:`) as { k: string }[] : [];
  ds = [...new Set(truoc.flatMap((n) => n.k.slice(n.k.lastIndexOf(':') + 1).split(',').filter(Boolean).map(Number)))].filter((sid) => !ds.some((d) => d.sid === sid)).map((sid) => ({ sid, lop: null as number | null })).concat(ds);
  /* Chỉ em ĐANG ở trạng thái (giao dịch của em nào lỗi thì đã cuộn lại — không báo em đó). Tạm dừng: lớp = ghi danh đang học / tạm dừng mới nhất (như `tuyenLeHv`). */
  const hv = db().prepare(`SELECT s.id, s.full_name AS ten, (SELECT u.id FROM users u WHERE u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL) AS tvv,
      c.id AS lop, c.code, c.branch_id AS cn FROM json_each(?1) j JOIN students s ON s.id = json_extract(j.value, '$.sid')
      JOIN classes c ON c.id = COALESCE(json_extract(j.value, '$.lop'), (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused')
        ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1))
      WHERE s.status = ?2`).all(J(ds), g.status) as { id: number; ten: string; tvv: number | null; lop: number; code: string; cn: number | null }[];
  if (!hv.length) return;
  const nhan = nguoiNhanLo(hv, (id) => daBiet.get(id));
  const theoNguoi = new Map<number, typeof hv>(), tru = new Map(ds.map((d) => [d.sid, d.tru])), hen = new Map(ds.map((d) => [d.sid, d.hen?.chu]));
  /* N555: ai có tin Kết thúc học (hoặc việc của nó) thì không nhận thêm tin huỷ hẹn, huỷ quyết định của chính lần đó. "Sắp nhận" là tin gộp của HV khác, giữ. */
  const goTrung = () => { for (const { sid, hen: v } of ds) if (v && nhan.has(sid)) db().prepare(`DELETE FROM notifications WHERE ${TIN_TU} AND created_at <= ? AND user_id IN (${DS_JSON}) AND dedup_key NOT GLOB 'sap_nhan:*' AND (entity_type IS NULL OR entity_type NOT IN ('student', 'sos_case') OR (entity_type = 'student' AND entity_id = ?))`)
    .run(v.tu, v.den, J(nhan.get(sid)!.filter((u) => !daBiet.get(sid)?.includes(u))), sid); };
  for (const h of hv) {
    for (const u of nhan.get(h.id)!) {
      if (u === boi || bo.has(u) || tru.get(h.id)?.includes(u) || daBiet.get(h.id)?.includes(u)) continue;
      const m = theoNguoi.get(u) ?? []; if (!m.some((x) => x.id === h.id)) m.push(h); theoNguoi.set(u, m);
    }
  }
  const luc = nowIso();
  const gui = () => notifyLo([...theoNguoi].map(([userId, m]) => {
    const lop = new Set(m.map((h) => h.code));
    const motLop = lop.size === 1 ? m[0] : null;
    return { nhom: 'biet' as const, userId, kind: g.kind, title: `${g.ten} · ${m.length === 1 ? m[0].ten : `${m.length} HV`}${motLop ? ` · ${motLop.code}` : ''}`.slice(0, 300),
      body: m.length > 1 ? m.map((h) => (motLop ? h.ten : `${h.ten} (${h.code})`) + (hen.get(h.id) ? ', bỏ hẹn' : '')).join(hen.size && m.some((h) => hen.get(h.id)) ? '; ' : ', ').slice(0, 160) : hen.get(m[0].id) ? `Bỏ hẹn ${hen.get(m[0].id)}` : null,
      entityType: m.length === 1 ? 'student' : 'class', entityId: m.length === 1 ? m[0].id : motLop?.lop ?? null,
      dedupKey: `${g.tien}${luc}:${boi}:${luot ? `${luot}:` : ''},${m.map((h) => h.id).join(',')},`, hv: m.map((h) => h.id), duong: m.length === 1 ? duongHoSoHocVien(m[0].id) : motLop ? `/hoc-vien/lop/${motLop.lop}` : null };
  }));
  if (ds.some((d) => d.hen)) ghiGop(() => tx(() => { goTrung(); gui(); })); else gui();
}
