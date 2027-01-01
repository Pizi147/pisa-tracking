/**
 * N251 ① (PR-38a, chủ SP 16/12): `GET /my-work/mo?khoa=` — mở MỘT việc theo khoá dòng Công việc (link chuông, `?viec=`, F5) khi việc không có trong danh sách
 * người xem đã nạp: việc đã xong (mọi ngày), việc người khác mình được xem, việc chỉ thấy qua tuyến. Trả MỘT dòng để mở CÙNG panel việc; không quyền → lỗi
 * (web báo bằng toast, không màn chữ "đã xong hoặc không còn").
 * Thứ tự: (1) việc đã xong của tôi (`daXongCua`, khoá đúng) → (2) việc giao / khung theo khoá, cổng `requireDoc` → (3) 403 thì qua tuyến (N152, chỉ đọc).
 */
import { db } from '../db.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { bangLop, boVaiBpxl, can, laVaiThat, loadPrincipal, type Principal } from '../permissions.ts';
import { HttpError, forbidden, loi, notFound } from '../util.ts';
import { quyenBanGiao, viecBanGiao } from '../classes/banGiao.ts';
import { giaoCuaDong } from '../../../shared/domain/tongQuan.ts';
import { khoaGopCu, khoaGopCua, khoaGopTruocDot16, khoaMoTaBoHan } from '../../../shared/domain/gopViec.ts';
import { daXongCua, daXongCuaNguoi, dongDaXong } from '../phanTich/viecDaXong.ts';
import { docViecMo, khoaTuyenCha, type LoaiGiao } from './giaoViec.ts';
import { duocGiao } from './khungViec.ts';
import { KHONG_XEM_TUYEN, docKhoaTuyen, kiemViecQuaTuyen, kiemXemTuyen, type KhoaTuyen } from '../yThuc/tuyen.ts';
import { dangVietOTungGiu } from '../classes/baoCaoPh.ts';
import { VAI_XEM_TD, cnTheoDoiBc } from '../classes/theoDoiBcPh.ts';
import { requireViewStudent } from '../yThuc/access.ts';
import { xemXuLy } from '../yThuc/xuLy.ts';
import { gvDangXem, myWork, type WorkItem } from './mywork.ts';
import { phamViXemViec } from './xemViec.ts';
import { congBinhLuan } from './binhLuan.ts';
import { khoaCuaNguoi, laNguoiCuaKhoa, tungGiu } from './viecKhoa.ts';
import { KHOA_CHAM_GIAO, LOAI_GHI_DE, doiDuoc, ghiDeHieuLuc, lamDuoc, loaiTheoKhoa, nguCanh, nguoiXemGoc, nhomCua } from './ghiDe.ts';
import { ganKhanDuoc } from './khanDong.ts';
import { LOAI_NHAC } from './theoDoiViec.ts';

/** Nhóm dòng theo loại việc — cùng khoá / nhóm dòng `viecCuaBuoc` (web) và `/my-work`. */
const NHOM: Partial<Record<LoaiGiao, string>> = {
  bao_ph: 'bao_ph_yt', nhan_tin: 'nhan_tin', tra_lai: 'yt_tra_lai', phoi_hop: 'phoi_hop_sos', xu_ly: 'yt_xu_ly', da_thuc_hien: 'yt_thuc_hien', tinh_hinh: 'yt_hoi_tinh_hinh',
  buoc_tiep: 'buoc_tiep', thi_that: 'thi_that', ban_giao: 'ban_giao', ban_giao_gv: 'ban_giao',
};
/** Khoá dòng của việc khung (máy chủ `khungViec`): Bước tiếp / Thi thật (id = lộ trình) · Bàn giao lớp (id = lớp nguồn) · Bàn giao đổi GV (id = phiếu). */
const KHOA_KHUNG = /^(buoc_tiep|thi_that|ban_giao|ban_giao_gv):(\d+)$/;
const LOAI_QUA_TUYEN = new Set(['xu_ly', 'da_thuc_hien', 'bao_ph', 'nhan_tin', 'phoi_hop', 'meeting', 'tinh_hinh', 'tra_lai']);

type Dong = Record<string, unknown> & { key: string; group: string };
/* PR-38b: `reason` chuỗi rỗng (không null) — dòng giữ chỗ vừa làm ở danh sách gọi `bacNgan(dich(reason))`; null làm sập trang khi lưu trong panel mở bằng link. */
const dongToiThieu = (key: string, group: string, o: Record<string, unknown>): Dong =>
  ({ key, group, studentId: null, studentName: '', classId: null, classCode: null, tieuDe: '', due: null, reason: '', mine: false, ownerId: null, owner: null, urgency: 'normal', ...o });

/** Lớp em đang học (ghi danh active mới nhất) — một câu; việc của lớp đọc thẳng lớp. */
const lopCua = (em: number | null, lop: number | null): { id: number; code: string } | null => (em == null && lop == null ? null
  : db().prepare(em != null
    ? `SELECT l.id, l.code FROM enrollments e JOIN classes l ON l.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`
    : 'SELECT id, code FROM classes WHERE id = ?').get(em ?? lop) as { id: number; code: string } | undefined ?? null);

/** Việc chỉ thấy qua tuyến (N152) → dòng của panel CHỈ ĐỌC; cổng = `kiemViecQuaTuyen` (404 khi không xem được / việc không thuộc tuyến). */
const dongXemViec = (p: Principal, t: KhoaTuyen, loai: string, id: number): Dong => {
  const qua = kiemViecQuaTuyen(p, t, loai, id);
  return dongToiThieu(`xem_viec:${t.loai}:${t.khoa}|${loai}:${id}`, 'xem_viec', { viecId: id, studentId: qua.t.em?.id ?? null, studentName: qua.t.em?.ten ?? '',
    classCode: qua.t.em?.lop ?? qua.t.lop?.code ?? null, tieuDe: qua.b.ten });
};

/** Đợt 63b: link việc ngoài phạm vi báo MỘT câu ở mọi loại việc; mã 403 / 404 của từng cổng giữ nguyên. */
export const NGOAI_PHAM_VI = 'Việc này ngoài phạm vi của bạn.';
const ngoaiPhamVi = (e: any): unknown => (e?.status === 403 || e?.message === KHONG_XEM_TUYEN ? new HttpError(e.status, NGOAI_PHAM_VI, e.details) : e);

/** Đợt 3 (bấm thử): mở bằng link / chuông cũng có Khẩn (`khanDuoc`) như dòng ở "Tất cả" (0 câu — vai nạp sẵn). */
export function moViecTheoKhoa(p: Principal, khoa: string, theo = true): Dong {
  let d: Dong | null = null, loi: unknown = null;
  try { d = moViecGoc(p, khoa); } catch (e: any) { if (e?.status !== 403 && e?.status !== 404) throw e; loi = e; }
  /* Đợt 8 · Việc 2: người cũ của việc đã giao đi — dòng của việc dựng từ góc Head (dòng ĐANG MỞ trước; đường thường của người giữ theo luật chỉ còn dòng xong cũ
     cùng khoá → panel từng ghi "Hoàn thành" khi việc còn đang làm — bấm thử Đợt 8); dòng nào cũng mang "Đã giao cho …", không thao tác đổi người. */
  const cu = nguoiCu(p, khoa);
  if (cu) d = dongViecGiao(cu, khoa) ?? d;
  /* Đợt 32b: khoá Báo cáo PH mang người đang viết — tin / link cũ của người đã thôi hết ô mở việc ở khoá của người viết mới.
     Đợt 61 (ý 55): cả khi link trỏ người viết ở giữa mà Head đã đổi tiếp; chỉ các khoá người xem vốn mở được (`khoaCuaNguoi`), thử một lượt. */
  const bcPh = !d && theo ? /^bc-ph:(\d+):(\d+):(\S+)$/.exec(khoa) : null;
  for (const x of bcPh ? khoaCuaNguoi(p.userId, ['bc_ph'], `bc-ph:*:${bcPh[2]}:${bcPh[3]}`) : []) {
    if (x.khoa === khoa) continue;
    try { return moViecTheoKhoa(p, x.khoa, false); } catch (e: any) { if (e?.status !== 403 && e?.status !== 404) throw e; }
  }
  if (!d) throw ngoaiPhamVi(loi);
  if (cu) d = { ...d, ownerId: cu.g.pt, owner: cu.g.ten, mine: false, doiNguoi: undefined, daGiaoCho: cu.g.ten ?? '', ...(cu.lam ? {} : { chiXem: true }) };
  ganKhanDuoc(p, [d as unknown as WorkItem]);
  return d;
}

/**
 * Đợt 8 · Việc 2 (chủ SP 23/12): người xem là NGƯỜI CŨ của việc tính lúc đọc đã giao đi (ghi đè còn hiệu lực, người khác giữ) — làm được theo vai / phân công
 * (`lamDuoc`: người theo luật, GV lớp, Head lớp… → panel sửa như thường) hoặc có tên ở nhật ký giao của đúng việc (`tungGiu` → chỉ xem). Head / GĐCN / QT đổi
 * được người: xem như cũ (null). Không ghi đè ở khoá này: 0 câu (ghi đè nhớ theo request).
 */
function nguoiCu(p: Principal, khoa: string) {
  const loai = loaiTheoKhoa(khoa);
  if (loai === 'bc_ph') {   // Đợt 32b: khoá mang người đang viết — tôi từng giữ, người đó đang giữ nhờ được đổi sang (`TUNG_GIU`)
    const c = nguCanh(loai, khoa);
    if (c.gv === p.userId || doiDuoc(p, c.branchId, loai) || !tungGiu(p.userId, loai, khoa) || !dangVietOTungGiu(p.userId, c.classId!, c.gv!, khoa.split(':').slice(3).join(':'))) return null;
    const ten = (db().prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(c.gv!) as { ten: string } | undefined)?.ten ?? null;
    return { loai, g: { pt: c.gv!, ten, branchId: c.branchId }, c, lam: false };
  }
  const g = loai ? ghiDeHieuLuc().get(`${loai}|${khoa}`) : undefined;
  if (!loai || !g || g.pt === p.userId || doiDuoc(p, g.branchId, loai)) return null;
  const c = nguCanh(loai, khoa);
  const lam = lamDuoc(p, c);
  return lam || tungGiu(p.userId, loai, khoa) ? { loai, g, c, lam } : null;
}
/** Dòng của việc đã giao: dựng từ góc Head chi nhánh (như Kỳ vọng / Khai bậc ở `moViecGoc`), chỉ nhóm + lớp của việc; hết việc thì dòng xong của người được giao. */
function dongViecGiao(cu: NonNullable<ReturnType<typeof nguoiCu>>, khoa: string): Dong | null {
  const head = nguoiXemGoc(cu.c.branchId);
  const ds = head ? (myWork(loadPrincipal(head), { nguoi: 'tat-ca', chiNhom: new Set([nhomCua(cu.loai)]), boGiao: true, branchId: cu.g.branchId, ...(cu.c.classId ? { chiLop: cu.c.classId } : {}) }) as { items?: WorkItem[] }).items ?? [] : [];
  const d = ds.flatMap((x) => [x, ...((x as { con?: WorkItem[] }).con ?? [])]).find((x) => x.key === khoa) ?? daXongCua(loadPrincipal(cu.g.pt), { khoa, boTuGiao: true }).ds[0];
  return (d ?? null) as unknown as Dong | null;
}

function moViecGoc(p: Principal, khoa: string): Dong {
  /* Đợt 62b: Case hết PA lần nữa → việc Thêm PA mới cùng khoá với lần đầu đã xong; dòng đang mở thắng. */
  if (/^support:\d+$/.test(khoa)) {
    const mo = dongDangMo(p, khoa, { chiNhom: new Set(['no_plan']) });
    if (mo) return mo;
  }
  const xong = daXongCua(p, { khoa }).ds[0];
  /* PR-36b (d): `mine` theo người xem như dòng /my-work — thiếu thì Công việc coi việc đã xong của chính mình là "theo dõi" (mất "Việc tiếp ›" sau tải lại). */
  if (xong) return { ...xong, mine: xong.ownerId === p.userId } as unknown as Dong;
  /* N367: tin Bàn giao của một lượt chuyển trỏ `ban_giao:{lớp}` cho mọi người nhận — GV bộ môn mở ra đúng việc môn của mình (Head / GĐCN / QT: phiếu của lớp như cũ). */
  const bg = /^ban_giao:(\d+)$/.exec(khoa);
  if (bg && !doiDuoc(p, bangLop().get(Number(bg[1]))?.branchId ?? null)) {
    const cua = viecBanGiao(p.userId, null, Number(bg[1])), mon = cua.find((v) => v.loai === 'gvbm');
    if (mon?.loai === 'gvbm' && !cua.some((v) => v.loai === 'gvcn')) return moViecTheoKhoa(p, `ban_giao_mon:${bg[1]}:${mon.mon}`);
  }
  /* Việc chính "SOS · {HV}" (khoá = lượt): người xem được tuyến Phối hợp → dòng tối thiểu, panel tự đọc tuyến (như `PanelSosTheoDoi`). */
  const sos = /^sos_cha:(\d+)$/.exec(khoa);
  if (sos) {
    /* PR-38c (agent PR-40): đầu panel có tên HV + lớp như dòng danh sách (trước đây trống) — HV từ chính tuyến, lớp một câu. */
    const em = kiemXemTuyen(p, { loai: 'phoi_hop', khoa: sos[1] });
    const l = lopCua(em?.id ?? null, null);
    return dongToiThieu(khoa, 'phoi_hop_sos', { attemptId: Number(sos[1]), tieuDe: em ? `SOS · ${em.ten}` : 'SOS', studentId: em?.id ?? null, studentName: em?.ten ?? '',
      classId: l?.id ?? null, classCode: l?.code ?? em?.lop ?? null });
  }
  /* PR-79: địa chỉ theo bước đang xem → F5 ở bước chỉ đọc (`xem_viec:`) và lần xử lý đã khép (`yt-xong:`) mở lại đúng panel (khoá dựng ở web `moBuocChung`). */
  const xem = /^xem_viec:([a-z_]+):(\w+)\|([a-z_]+):(\d+)$/.exec(khoa);
  if (xem) return dongXemViec(p, docKhoaTuyen(xem[1], xem[2]), xem[3], Number(xem[4]));
  const lan = /^yt-xong:\d+:lan(\d+)$/.exec(khoa);
  if (lan) {
    const v = xemXuLy(p, Number(lan[1])), l = lopCua(v.studentId, null);   // cùng cổng `GET /y-thuc/xu-ly/:id`
    return dongToiThieu(`yt-xong:${v.studentId}:lan${v.id}`, 'yt_xu_ly', { lanXuLy: v.id, studentId: v.studentId, studentName: v.ten, classId: l?.id ?? null, classCode: l?.code ?? null, tieuDe: 'Xử lý vi phạm' });
  }
  /* PR-F: link của việc Vi phạm đã xong (`viecDaXong.ts` mục 6: HV + ngày phản hồi) — người khác người làm cũng mở được, qua đúng cổng xem. */
  const ngay = /^yt-xong:(\d+):(\d{4}-\d\d-\d\d)$/.exec(khoa);
  if (ngay) {
    const sid = Number(ngay[1]);
    const r = db().prepare(`SELECT s.full_name AS ten, group_concat(DISTINCT v.id) AS vps,
        COALESCE(MAX(CASE WHEN m.status NOT IN ('nhap', 'rut', 'thu_hoi') THEN m.id END), MAX(CASE WHEN m.status NOT IN ('nhap', 'rut') THEN m.id END)) AS lan,
        (SELECT u.full_name FROM viec_xong_nguoi x JOIN users u ON u.id = x.nguoi WHERE x.khoa = ?) AS lamTen
      FROM violations v JOIN students s ON s.id = v.student_id LEFT JOIN measure_violations mv ON mv.violation_id = v.id LEFT JOIN discipline_measures m ON m.id = mv.measure_id
      WHERE v.student_id = ? AND v.phan_hoi_ngay = ?`).get(khoa, sid, ngay[2]) as { ten: string | null; vps: string | null; lan: number | null; lamTen: string | null };
    if (!r.vps) throw notFound('Không tìm thấy việc.');
    if (r.lan) xemXuLy(p, r.lan); else requireViewStudent(p, sid);
    const l = lopCua(sid, null);
    return dongToiThieu(khoa, 'yt_xu_ly', { lanXuLy: r.lan, ...(r.lan ? {} : { vpIds: r.vps.split(',').map(Number) }), xong: ngay[2], nguoiXong: r.lamTen ?? undefined, owner: r.lamTen, studentId: sid, studentName: r.ten ?? '', classId: l?.id ?? null, classCode: l?.code ?? null, tieuDe: 'Xử lý vi phạm' });
  }
  /* PR-38c ([XM] PR-38b): Bàn giao môn `ban_giao_mon:{lớp}:{môn,…}` — cùng cổng `moBanGiaoMon` (đọc được bàn giao lớp nguồn); khung theo môn đầu
     (như web `khungCua`), chưa có dòng khung → id null, panel tạo khi mở. Một câu đọc khung + một câu lớp. */
  const bgm = /^ban_giao_mon:(\d+):((?:m:[^,:|"]+|[a-z0-9_]+)(?:,(?:m:[^,:|"]+|[a-z0-9_]+))*)$/.exec(khoa);
  if (bgm) {
    const lop = Number(bgm[1]);
    if (!quyenBanGiao(p, { lop_nguon_id: lop }).doNguon) throw forbidden('Bàn giao của lớp này ngoài phạm vi của bạn.');
    const l = lopCua(null, lop);
    if (!l) throw notFound('Không tìm thấy việc.');
    const kh = db().prepare('SELECT id FROM viec_ban_giao_mon WHERE lop_id = ? AND mon = ?').get(lop, bgm[2].split(',')[0]) as { id: number } | undefined;
    return dongToiThieu(khoa, 'ban_giao', { classId: l.id, classCode: l.code, studentName: `Lớp ${l.code}`, tieuDe: `Bàn giao môn · ${l.code}`,
      khungViec: { loai: 'ban_giao_mon', id: kh?.id ?? null } });
  }
  /* PR-38c (người dùng bấm thử): việc chỉ xem tự sinh theo vai, không bảng giao — Xét kỳ vọng · Khai bậc · Nhập dự kiến thi / Xếp lịch MT (`moc:`).
     Cổng = cổng Bình luận của việc (403 đúng lời như panel); rồi dựng lại dòng như `/my-work?nguoi=tat-ca`, chỉ nhóm + lớp của việc (cùng cách `sinhLai`
     của ghi đè). GV chỉ thấy việc của mình (myWork tự lọc). Việc đã hết (đủ HV, đã có mốc) → 404 như cũ. */
  const cx = /^(kyvong|khai_bac|moc):(\d+)$/.exec(khoa);
  if (cx) {
    const id = Number(cx[2]);
    if (cx[1] !== 'moc' || !duocGiao(p, 'xep_lich_mt', id)) congBinhLuan(p, cx[1] === 'kyvong' ? 'ky_vong' : cx[1] === 'khai_bac' ? 'khai_bac' : 'ngay_thi', id);
    const lop = cx[1] !== 'moc' ? id : lopCua((db().prepare(`SELECT COALESCE(sc.student_id, a.student_id) AS sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = ?`).get(id) as { sid: number | null } | undefined)?.sid ?? null, null)?.id;
    const nhom = cx[1] === 'kyvong' ? 'ky_vong_dau_ra' : cx[1] === 'khai_bac' ? 'khai_bac' : 'missing_data';
    const r = myWork(p, { nguoi: 'tat-ca', chiNhom: new Set([nhom]), boGiao: true, ...(lop ? { chiLop: lop } : {}) }) as { items?: WorkItem[] };
    let d = (r.items ?? []).find((it) => it.key === khoa);
    /* Đợt 3 (N287 ③, bấm thử): người phụ trách / theo dõi ngoài phạm vi lớp (cổng trên đã cho qua) — dòng dựng từ lượt của Head chi nhánh (`trangThaiNhac`), không thao tác Head. */
    if (!d && cx[1] !== 'moc' && lop && laNguoiCuaKhoa(p.userId, cx[1] === 'kyvong' ? 'ky_vong' : 'khai_bac', khoa)) {
      const head = nguoiXemGoc(bangLop().get(lop)?.branchId ?? null);
      const g = head ? (myWork(loadPrincipal(head), { nguoi: 'tat-ca', chiNhom: new Set([nhom]), boGiao: true, chiLop: lop }) as { items?: WorkItem[] }).items?.find((it) => it.key === khoa) : undefined;
      if (g) d = { ...g, mine: false, doiNguoi: undefined } as WorkItem;
    }
    if (!d) throw notFound('Không tìm thấy việc.');
    return d as unknown as Dong;
  }
  /* Đợt 25b b6: Chốt lộ trình người khác đã chốt xong — cùng cổng panel (`transitionPlan`: xem được lớp hoặc được giao); việc còn mở thì đi đường thường. */
  const ck = /^chotft:(\d+)$/.exec(khoa);
  if (ck) {
    const lop = Number(ck[1]);
    if (!can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: lop }) && !duocGiao(p, 'chot_lo_trinh', lop)) throw forbidden('Lớp này nằm ngoài phạm vi bạn được xem.');
    const bam = db().prepare(`SELECT nguoi_ra_lenh AS id FROM lenh_chuyen_lop WHERE lop_nguon_id = ? AND boi_canh = 'cuoi-khoa' AND trang_thai != 'huy' ORDER BY ngay_ra_lenh DESC, id DESC LIMIT 1`).get(lop) as { id: number } | undefined;
    const d = bam && daXongCua(loadPrincipal(bam.id), { khoa }).ds[0];
    if (d) return { ...d, owner: d.nguoiXong, mine: false } as unknown as Dong;
  }
  const k = KHOA_KHUNG.exec(khoa);
  const g = k ? [k[1], Number(k[2])] as const : giaoCuaDong({ key: khoa });
  if (g?.[0] === 'van_hanh') throw notFound('Không tìm thấy việc.');   // việc tay: web đọc `/mgmt-tasks/:id` (PR-04)
  if (!g) return viecNguoiKhac(p, khoa);
  const loai = g[0] as LoaiGiao, id = g[1];
  try {
    const v = docViecMo(p, loai, id);
    if (loai === 'meeting') {
      return dongToiThieu(khoa, `meeting_${v.row.phan}`, { ...(v.row.xu_ly_id ? { xuLyId: v.row.xu_ly_id } : { phoiHopId: v.row.phoi_hop_id }), viecId: id, studentId: v.studentId, studentName: v.tenEm,
        classCode: lopCua(v.studentId, null)?.code ?? null });
    }
    const laLop = loai === 'ban_giao' || loai === 'ban_giao_gv' || loai === 'nhan_tin';
    const l = lopCua(laLop ? null : v.studentId, loai === 'ban_giao' ? id : laLop ? v.row.class_id ?? null : null);
    return dongToiThieu(khoa, NHOM[loai] ?? loai, { viecId: loai === 'xu_ly' ? null : id, studentId: v.studentId, studentName: v.tenEm, classId: l?.id ?? null, classCode: l?.code ?? null,
      ...(loai === 'phoi_hop' ? { tieuDe: v.tieuDe } : {}),   // panel lấy tên việc từ dòng
      ...(v.xong ? { xong: v.xong.ngay, nguoiXong: v.xong.nguoi, phuTrachNay: null } : {}),
      ...(loai === 'buoc_tiep' || loai === 'thi_that' ? { cycleId: id } : {}),
      ...(k ? { khungViec: { loai, id } } : {}) });
  } catch (e: any) {
    /* N152: không đọc được việc (403) mà xem được tuyến chứa việc → panel CHỈ ĐỌC (`xem_viec:`, máy chủ kiểm lại khi panel đọc). Không qua tuyến → giữ lỗi gốc. */
    if (e?.status !== 403 || !LOAI_QUA_TUYEN.has(loai)) throw e;
    const t = khoaTuyenCha(loai, id);   // PR-79: đợt Xử lý vi phạm đã khép → tuyến của lần xử lý mới nhất
    if (!t) throw e;
    try { return dongXemViec(p, t, loai, id); } catch { throw e; }
  }
}

/**
 * Dòng của một khoá trong danh sách (thứ tự danh sách = gấp nhất trước). Khoá đúng thắng; không có thì link `gop:` đã gửi trước N332 / Đợt 16 → dòng ĐẦU
 * của nhóm cũ (nhóm nay mỗi HV một dòng). Dòng gộp Chuyển lớp: so theo việc con; việc Chuyển lớp được giao trước đây nằm ở mục Trao đổi với PH (không `nhomChuyenLop`).
 */
export function timDongTheoKhoa(dong: readonly WorkItem[], khoa: string): WorkItem | undefined {
  for (const d of dong) {
    /* N272 a3: link / F5 tới dòng gộp đã tan (còn một HV → dòng lẻ `action:…`) — dòng lẻ mang khoá gộp đó là CÙNG việc. */
    if (d.key === khoa || (khoa.startsWith('gop:') && khoaGopCua(d) === khoa)) return d;
    const c = d.con?.find((x) => x.key === khoa);
    if (c) return c;
  }
  if (!khoa.startsWith('gop:')) return undefined;
  /* Đợt 39a-1: link gửi trước khi cây hạng mục đổi — khoá mang mã mục cũ. */
  const moi = khoa.replace(/^gop:(?:mock|pf|cp):score:/, 'gop:cham-test:score:').replace(/^gop:bao-ph:yt_hoi_tinh_hinh:/, 'gop:tinh-hinh:yt_hoi_tinh_hinh:')
    .replace(/(\|lchuyen_lop)\|t(?:\d{4}-\d{2}-\d{2})?$/, '$1');   // Đợt 39a-3: khoá Chuyển lớp thôi mang tuần vào
  if (moi !== khoa) return timDongTheoKhoa(dong, moi);
  const khopCu = (x: WorkItem) => [x, { ...x, nhomChuyenLop: null }].some((y) => { const k = khoaGopTruocDot16(y); return k !== null && (khoaMoTaBoHan(k) === khoaMoTaBoHan(khoa) || khoaGopCu(k) === khoa); });
  return dong.find((d) => (d.key.startsWith('gop:') ? d.con ?? [] : [d]).some(khopCu));
}

/**
 * PR-49 ② (PR-45 / PR-48 bấm thử): việc THEO LUẬT của người khác (dòng gộp `gop:…:{lớp}:u{người}`, Nhập điểm, Kết quả PA…) mở theo link — trước đây luôn 404.
 * (1) Việc đã xong: người có thể giữ — sổ người làm (`viec_xong_nguoi`), đuôi `|u{người}` / `:u{người}` của khoá, Kết quả PA (`action:{PA}`, sổ không ghi):
 *     người thực hiện, chủ Case, người ghi / phụ trách kỳ cuối — mỗi người qua cùng cổng + dòng của `/my-work/da-xong?nguoi=` (`gvDangXem` 403 ngoài phạm vi).
 * (2) Việc đang mở: dòng / việc con trong "Tất cả" của người xem (`/my-work?nguoi=tat-ca`, `timLink`; dòng gộp chỉ lớp của khoá) — không xem việc người khác → chỉ việc của mình.
 * ponytail: dựng lại danh sách để tìm một dòng (đường hiếm — link tới việc không có trong danh sách đã nạp); khoá đủ để dựng thẳng một dòng thì đổi khi đo thấy chậm.
 */
function viecNguoiKhac(p: Principal, khoa: string): Dong {
  const pa = Number(/^action:(\d+)$/.exec(khoa)?.[1]) || null;
  /* Đợt 7 (bấm thử): việc Nhập điểm đã giao — người xem đổi được việc (Head / GĐCN / QT chi nhánh việc) hoặc là người theo luật của khoá: dòng ĐANG MỞ trước
     (khoá gom mọi lượt cùng tuần — dòng xong cũ cùng khoá không che việc đang làm), hết thì dòng xong của người được giao (kể cả chi nhánh khác: không qua bộ chọn
     người). Không thử dòng xong của người theo luật (việc đã sang người được giao). Người khác đi đường thường (403 như cũ). */
  const gd = ghiDeHieuLuc().get(`cham|${khoa}`);
  const giao = gd && (doiDuoc(p, gd.branchId, gd.loai) || Number(/\|u(\d+)$/.exec(khoa)?.[1]) === p.userId) ? gd : null;
  const ung = giao ? new Set<number>() : new Set<number>([
    (db().prepare('SELECT nguoi FROM viec_xong_nguoi WHERE khoa = ?').get(khoa) as { nguoi: number } | undefined)?.nguoi ?? 0,
    Number(/[|:]u(\d+)(?:\||$)/.exec(khoa)?.[1]) || 0,
    ...(!pa ? [] : Object.values(db().prepare(`SELECT ci.performer_user_id a, sc.owner_user_id b,
        (SELECT COALESCE(f.phu_trach_user_id, f.observer_user_id) FROM case_followups f WHERE f.intervention_id = ci.id ORDER BY f.id DESC LIMIT 1) c
      FROM case_interventions ci JOIN sos_cases sc ON sc.id = ci.case_id WHERE ci.id = ?`).get(pa) ?? {}) as number[]),
  ].filter((x) => x && x !== p.userId));
  let loi: unknown = null;
  const moiCn = p.grants.some((g) => laVaiThat(g, 'cx') || laVaiThat(g, 'system_admin'));
  for (const ai of ung) {
    try {
      const g = gvDangXem(p, ai);
      /* N549: đúng luật của danh sách Đã xong (N273 c7: chi nhánh mình, riêng CX và QT mở được chi nhánh khác; Admin không Case, PA — N539 ⑯). Việc ở chi nhánh khác chỉ mở cho người theo dõi, người đã giao. */
      const v = (g.xemViec === 'cham-diem' ? daXongCuaNguoi(p, ai, { khoa }, g) : daXongCua(g.x, { khoa, boTuGiao: true })).ds[0];
      const xong = v && (g.xemViec === 'cham-diem' || moiCn || lienQuan(p, khoa, v.caseId) || daXongCuaNguoi(p, ai, { khoa }, g).ds.length) ? v : undefined;
      if (xong) return { ...xong, owner: g.pv.ten, mine: false } as unknown as Dong;   // Phụ trách = người làm (dòng Đã hoàn thành chỉ điền người xong)
    } catch (e) { loi ??= e; }   // ngoài phạm vi người đó: vẫn thử người khác / việc đang mở, hết thì trả 403 đúng lời
  }
  const lop = Number(/^gop:[^:]+:[^:]+:(\d+):u\d+/.exec(khoa)?.[1]) || undefined;
  const thay = dongDangMo(p, khoa, lop ? { chiLop: lop } : {});
  if (thay) return thay;
  const xongGiao = giao ? daXongCua(loadPrincipal(giao.pt), { khoa, boTuGiao: true }).ds[0] : undefined;
  if (xongGiao) return { ...xongGiao, owner: giao!.ten, mine: false } as unknown as Dong;
  /* Danh sách có thì link mở được: người làm không ở bộ chọn người (TVV với CX, Admin), dòng cũ không có trong sổ người làm. Chỉ khi các đường trên không thấy. */
  const d = dongDaXong(p, khoa);
  if (d) return { ...d, owner: d.nguoiXong ?? null, mine: d.ownerId === p.userId } as unknown as Dong;
  /* Đợt 63b: việc đang mở của người khác mà người xem không thấy → "ngoài phạm vi", không phải "không tìm thấy". Tra bằng góc Quản trị, chỉ khi mọi đường trên đã hết. */
  const het = hetViecCham(p, khoa) ?? hetDotBc(p, khoa) ?? ((loi as HttpError | null)?.status === 403 ? loi : null);   // 404 của `gvDangXem` nói về người, không về việc
  if (het) throw het;
  const qt = nguoiXemGoc(null);
  throw notFound(qt && qt !== p.userId && dongDangMo(loadPrincipal(qt), khoa, lop ? { chiLop: lop } : {}) ? NGOAI_PHAM_VI : 'Không tìm thấy việc.');
}

/** N549: người xem đang theo dõi hoặc đã giao đúng việc này (dòng `viec_khoa` của khoá), hoặc đang theo dõi Case của việc. */
const lienQuan = (p: Principal, khoa: string, caseId?: number | null): boolean =>
  !!db().prepare(`SELECT 1 FROM viec_khoa k WHERE k.loai IN (SELECT value FROM json_each(?1)) AND k.khoa = ?2 AND (k.giao_boi = ?3
      OR EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai IN (k.loai, 'k:' || k.loai) AND t.ref_id = k.id AND t.user_id = ?3))`).get(JSON.stringify([...LOAI_NHAC, ...LOAI_GHI_DE]), khoa, p.userId)
  || (!!caseId && !!db().prepare(`SELECT 1 FROM viec_theo_doi WHERE loai = 'case' AND ref_id = ? AND user_id = ?`).get(caseId, p.userId));

/** Dòng đang mở của khoá trong "Tất cả" của người xem (không xem việc người khác → chỉ việc của mình). */
function dongDangMo(p: Principal, khoa: string, loc: Parameters<typeof myWork>[1]): Dong | undefined {
  const r = myWork(p, { ...(phamViXemViec(p) ? { nguoi: 'tat-ca' as const, tachCuaToi: true, timLink: true } : {}), ...loc }) as { dong?: WorkItem[] };
  return timDongTheoKhoa(r.dong ?? [], khoa) as unknown as Dong | undefined;
}

/** Đợt 61 ý 62: tin "Quá hạn chấm" cũ mở việc Nhập điểm không còn → nói lý do + lớp để mở. Người không xem được lớp: null (câu chung, không lộ gì). */
/** Đợt 83b: link Báo cáo PH của đợt đã bỏ, đợt thêm đã xoá → nói đợt đã bỏ. Chỉ nói cho người xem được lớp (dòng theo dõi: chi nhánh). */
function hetDotBc(p: Principal, khoa: string): HttpError | null {
  const [, l, ma] = /^bc-ph:\d+:(\d+):(\S+)$/.exec(khoa) ?? [], lop = Number(l), [, cn, han] = /^bc-dot:(\d+):(\d{4}-\d{2}-\d{2}):/.exec(khoa) ?? [];
  const BO = "(d.loai = 'bo' OR d.xoa_luc IS NOT NULL)";
  if (cn) return cnTheoDoiBc(p, VAI_XEM_TD).includes(Number(cn))
    && db().prepare(`SELECT 1 FROM bao_cao_ph_dot d JOIN classes c ON c.id = d.class_id WHERE c.branch_id = ? AND d.han = ? AND ${BO} LIMIT 1`).get(Number(cn), han) ? notFound('Đợt Báo cáo PH này đã bỏ.') : null;
  if (!ma || !bangLop().has(lop) || !can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId: lop })) return null;
  const x = db().prepare(`SELECT c.code FROM bao_cao_ph_dot d JOIN classes c ON c.id = d.class_id WHERE d.class_id = ?1 AND (d.ma = ?2 OR 'them:' || d.id = ?2) AND ${BO}`).get(lop, ma) as { code: string } | undefined;
  return x ? loi(404, 'Đợt Báo cáo PH này của {lop} đã bỏ.', { lop: x.code }) : null;
}
function hetViecCham(p: Principal, khoa: string): HttpError | null {
  const [, l, bai, dot] = KHOA_CHAM_GIAO.exec(khoa) ?? [], lop = Number(l);
  if (!bangLop().has(lop) || !can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId: lop })) return null;
  const x = db().prepare(`SELECT (SELECT code FROM classes WHERE id = ?1) AS code, COUNT(*) AS n, SUM(sc.attempt_id IS NULL) AS thieu FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id
      LEFT JOIN assessment_scores sc ON sc.attempt_id = a.id AND sc.skill = k.skill
    WHERE a.class_id = ?1 AND a.kind = ?2 AND k.planned_period_id = ?3 AND a.status != 'cancelled' AND k.sit_status != 'cancelled' AND k.required = 1`).get(lop, bai, Number(dot)) as { code: string; n: number; thieu: number | null };
  return loi(404, x.n && !x.thieu ? 'Bài ở {lop} đã chấm xong.' : 'Việc chấm ở {lop} không còn: bài đã chấm, đã huỷ, đổi lịch hoặc đổi người chấm.', { lop: x.code }, { lopId: lop });
}
