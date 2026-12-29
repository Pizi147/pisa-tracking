import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { db, theoLo, tx } from '../db.ts';
import {
  CHU_XAC_NHAN_XOA, LO_HANG_LOAT_EM, PERMISSIONS, TOI_DA_HANG_LOAT_EM, VIEC_HANG_LOAT, khopXacNhanXoa, tuanLich,
  type DongXemTruoc, type KetQuaHangLoat, type ViecHangLoat, type XemTruocHangLoat,
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { HttpError, addDays, badRequest, canXacNhan, chuTuDo, forbidden, isIsoDate, notFound, loi } from '../util.ts';
import { dongYThem } from '../platform/nguCanhRequest.ts';
import { mondayOf } from '../platform/week.ts';
import { can, napTruocPhamVi, nhomXuLy, quyenTrangThai, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { chanGiaoDichNeuSapHetGio } from '../platform/hanGio.ts';
import { huyLenh, huyNhieuLenh, khoiPhucLenh } from '../classes/lenhChuyen.ts';
import { duocChuyenLop } from '../classes/quyenChuyenLop.ts';
import { CAU_MO_LAI_LOP, NUT_MO_LAI_LOP, archiveStudent, coTheHoanTacKetThuc, hoanTacHocLai, hoanTacKetThuc, hoanTacTamDung, hocLai, hoiMoLaiLop, lopMoLaiKhiHoanTac, setStudentStatus, unarchiveStudent } from './students.ts';
import { KHONG_DOI, LY_DO_HUY_THEO_TRANG_THAI, chanLenh, tomTatTrangThai, traLaiLenhDaHuy } from './trangThaiHv.ts';
import { matNhieuEm, xoaHocVien } from './xoaHocVien.ts';
import { ghiTamDung, gomKetThucHoc } from '../worklist/tuyenLe.ts';

/**
 * LÀM NHIỀU HỌC VIÊN MỘT LẦN (PR-LUI-b, chủ sản phẩm 06/10) — Kết thúc học · Lưu trữ · Bỏ lưu trữ · Học lại · Huỷ chuyển lớp · Khôi phục chuyển lớp. Quyền của TỪNG
 * học viên = đúng hàm quyền của đường một em (`coQuyenViec`, N224). Không có luật riêng: mỗi học viên đi qua đúng hàm một em (`setStudentStatus`, `archiveStudent`, `unarchiveStudent`,
 * `hocLai`, `huyNhieuLenh`, `khoiPhucLenh`, OV-12a: `xoaHocVien` — mọi trạng thái, gõ XOÁ, web gửi mỗi request một em `LO_XOA_EM`). MỖI HỌC VIÊN MỘT GIAO DỊCH — lỗi một em (ngoài quyền, sai trạng thái, máy chủ sắp hết giờ) không cuộn lại các em đã xong; kết quả
 * trả `ok` + `failed` để web nói "Đã lưu n học viên · m học viên chưa lưu".
 * ponytail: không có "một giao dịch cho cả lô" — cố ý (lỗi giữa chừng phải giữ phần đã lưu); thêm khoá chống gửi trùng nếu cần: các việc đều lặp lại an toàn.
 */
const CHI_QL = 'Bạn không làm được việc này với học viên nào đã chọn.';

function docViec(v: unknown): ViecHangLoat {
  if (!(VIEC_HANG_LOAT as readonly unknown[]).includes(v)) throw badRequest('Việc không hợp lệ.');
  return v as ViecHangLoat;
}
function docIds(v: unknown, toiDa: number): number[] {
  if (!Array.isArray(v) || !v.length) throw badRequest('Chưa chọn học viên nào.');
  const ids = [...new Set(v.map(Number))];
  if (ids.some((x) => !Number.isInteger(x) || x <= 0)) throw badRequest('Mã học viên không hợp lệ.');
  if (ids.length > toiDa) throw loi(400, 'Tối đa {toiDa} học viên một lần.', { toiDa });
  return ids;
}

type Em = { s: any; lopCuoi: any | null; lenhCho: any | null; lenhHuy: any | null };

/** Em này có làm được `viec` không? Chữ = KHÔNG (lý do ngắn hiện ở màn xem trước và ở "chưa lưu"); `null` = làm được. */
/** OV-8b: Hoàn tác Thôi học — TVV / CX (`student.edit_more`) làm được như QL (họ Thôi học được); mọi việc khác của hàng loạt chỉ QL. */
/** N143 · N286: Huỷ / Khôi phục quyết định chuyển lớp = luật Chuyển lớp (`duocChuyenLop`: Head, CX, Lead TVV, Admin, TVV chi nhánh) ở lớp nguồn của quyết định — nút Hoàn tác của MỘT em
    cũng đi đường này. Chưa có quyết định → xét lớp em đang / vừa học. */
/* N224 lệch 12 (chủ SP 15/12): việc đổi trạng thái học dùng ĐÚNG hàm quyền của đường một em — Tạm dừng / Kết thúc học / Hoàn tác Tạm dừng `quyenTrangThai`,
   Hoàn tác Kết thúc `coTheHoanTacKetThuc`, Học lại + Hoàn tác `nhomXuLy` (`quyenTamXuLy`). Lưu trữ / Bỏ lưu trữ / Xoá giữ `cycle.edit` như hàm một em. */
const coQuyenViec = (p: Principal, viec: ViecHangLoat, studentId: number, e: Em | undefined): boolean => {
  switch (viec) {
    case 'tam-dung': case 'ket-thuc': case 'hoan-tac-tam-dung': return quyenTrangThai(p, studentId);
    case 'hoan-tac-ket-thuc': return coTheHoanTacKetThuc(p, studentId);   // nhóm xử lý trả ngay; chỉ GV mới đọc nhật ký (một câu một em)
    case 'hoc-lai': case 'hoan-tac-hoc-lai': return nhomXuLy(p, studentId);
    case 'huy-lenh': case 'khoi-phuc-lenh': {
      const lop = (viec === 'huy-lenh' ? e?.lenhCho : e?.lenhHuy)?.lop_nguon_id ?? e?.lopCuoi?.class_id;
      return !!lop && duocChuyenLop(p, lop) && can(p, PERMISSIONS.STUDENT_VIEW, { studentId });   // HV đã sang chi nhánh khác: không lộ tên, mã, lớp ở xem trước (khôi phục vốn đòi HV còn ở lớp nguồn)
    }
    default: return can(p, PERMISSIONS.CYCLE_EDIT, { studentId });
  }
};

/** Rà PTA #2939 ⑧: quyền MỘT lần mỗi em trong một lần gọi — Hoàn tác Kết thúc của GV đọc nhật ký (2 câu / em) một lần thay vì 2–4 (lọc phạm vi + `lyDoBo`). */
const nhoQuyen = (p: Principal, viec: ViecHangLoat, em: ReadonlyMap<number, Em>) => {
  const m = new Map<number, boolean>();
  return (id: number): boolean => { let v = m.get(id); if (v === undefined) m.set(id, v = coQuyenViec(p, viec, id, em.get(id))); return v; };
};

/** RKC-5b: em chưa từng có lớp — Học lại chỉ được khi chọn "Sang lớp mới" cho lô. */
export const CAU_CHUA_CO_LOP_CU = 'Chưa có lớp cũ — chọn "Sang lớp mới" để HV học lại.';
const chuaCoLopCu = (e: Em) => e.lopCuoi?.status !== 'completed';

/** `coLopMoi`: lô đã chọn lớp mới (xem trước truyền `true` — chưa biết hộp chọn gì, dòng mang cờ `chuaCoLop`). */
function lyDoBo(p: Principal, viec: ViecHangLoat, e: Em, quyen: (id: number) => boolean, coLopMoi = false): string | null {
  const { s } = e;
  if (!quyen(s.id)) return 'Ngoài phạm vi của bạn.';
  /* RKC-5b (PTA 07/11): quyết định chuyển lớp chờ chỉ còn chặn khi người làm KHÔNG huỷ được nó (ngoài quyền lớp nguồn); huỷ được → huỷ cùng lúc (`chay`). */
  const lenhChan = () => (e.lenhCho ? chanLenh(p, e.lenhCho) : null);
  switch (viec) {
    case 'tam-dung': return s.status !== 'active' ? (s.status === 'inactive' ? 'Đang tạm dừng' : 'Đã kết thúc học') : null;   // N273 c1: Tạm dừng giữ quyết định chuyển lớp
    case 'ket-thuc': return s.status === 'finished' ? 'Đã kết thúc học' : lenhChan();
    case 'hoan-tac-tam-dung': return s.status === 'inactive' ? null : 'Không còn ở trạng thái tạm dừng';
    case 'luu-tru': return s.status !== 'finished' ? 'Chưa kết thúc học' : s.archived_at ? 'Đã lưu trữ' : null;
    case 'bo-luu-tru': return s.archived_at ? null : 'Chưa lưu trữ';
    case 'hoc-lai': return s.status !== 'finished' ? (s.status === 'inactive' ? 'Đang tạm dừng' : 'Đang học') : chuaCoLopCu(e) && !coLopMoi ? CAU_CHUA_CO_LOP_CU : null;
    case 'huy-lenh': return e.lenhCho ? lenhChan() : 'Chưa có quyết định chuyển lớp';
    case 'khoi-phuc-lenh': return e.lenhHuy ? null : 'Không có quyết định vừa huỷ để khôi phục';
    case 'hoan-tac-ket-thuc': return s.status === 'finished' ? null : 'Không còn ở trạng thái kết thúc học';
    case 'hoan-tac-hoc-lai': return s.status === 'active' ? null : 'Không còn ở trạng thái đang học';
    case 'xoa': return null;
  }
}

function docEm(ids: number[]): Map<number, Em> {
  const conn = db();
  const kq = new Map<number, Em>();
  theoLo(ids, (lo, ph) => {
    for (const s of conn.prepare(`SELECT id, student_code, full_name, status, archived_at FROM students WHERE id IN (${ph})`).all(...lo) as any[]) {
      kq.set(s.id, { s, lopCuoi: null, lenhCho: null, lenhHuy: null });
    }
    /* Ghi danh MỚI NHẤT mỗi em (id lớn nhất đè) — cùng cách `hocLai` chọn dòng `completed` cuối. */
    for (const r of conn.prepare(
      `SELECT e.student_id, e.status, e.class_id, c.code, c.status AS class_status FROM enrollments e JOIN classes c ON c.id = e.class_id
        WHERE e.student_id IN (${ph}) ORDER BY e.id`,
    ).all(...lo) as any[]) { const e = kq.get(r.student_id); if (e) e.lopCuoi = r; }
    for (const l of conn.prepare(`SELECT id, student_id, huong, lop_nguon_id, tuan_bat_dau, boi_canh, nguoi_ra_lenh FROM lenh_chuyen_lop WHERE trang_thai = 'cho' AND student_id IN (${ph})`).all(...lo) as any[]) {
      const e = kq.get(l.student_id); if (e) e.lenhCho = l;
    }
    /* Quyết định huỷ GẦN NHẤT của em (lệnh nào cũng được — `khoiPhucLenh` kiểm người huỷ, giờ, tuần, em còn ở lớp nguồn). */
    for (const l of conn.prepare(`SELECT id, student_id, huong, lop_nguon_id, tuan_bat_dau FROM lenh_chuyen_lop WHERE trang_thai = 'huy' AND student_id IN (${ph}) ORDER BY id`).all(...lo) as any[]) {
      const e = kq.get(l.student_id); if (e) e.lenhHuy = l;
    }
  });
  return kq;
}

/** POST /hang-loat-hoc-vien/xem-truoc — KHÔNG ghi gì. Mỗi học viên một dòng (`lyDoBo`) + số hệ quả của cả lô. */
export function xemTruoc(p: Principal, input: { viec?: unknown; studentIds?: unknown }): XemTruocHangLoat {
  const viec = docViec(input?.viec);
  const ids = docIds(input?.studentIds, TOI_DA_HANG_LOAT_EM);
  napTruocPhamVi(ids);
  const em = docEm(ids);
  /* Chỉ người có quyền ở ÍT NHẤT một học viên mới được xem trước (GVCN / GVBM → 403 cả lô, như `chay`); em ngoài phạm vi chỉ hiện "#id" — không lộ tên, mã, lớp. */
  const quyen = nhoQuyen(p, viec, em);
  const trongPhamVi = (id: number) => em.has(id) && quyen(id);
  if (!ids.some(trongPhamVi)) throw forbidden(CHI_QL);
  const rows: DongXemTruoc[] = ids.map((id) => {
    const e = em.get(id);
    if (!e) return { studentId: id, ten: `#${id}`, ma: '', lop: null, trangThai: 'dang-hoc', lyDoBo: 'Không tìm thấy học viên.' };
    if (!trongPhamVi(id)) return { studentId: id, ten: `#${id}`, ma: '', lop: null, trangThai: 'dang-hoc', lyDoBo: 'Ngoài phạm vi của bạn.' };
    const s = e.s;
    return {
      studentId: id, ten: s.full_name, ma: s.student_code, lop: e.lopCuoi?.code ?? null,
      trangThai: s.archived_at ? 'luu-tru' : s.status === 'finished' ? 'da-ket-thuc' : s.status === 'inactive' ? 'tam-dung' : 'dang-hoc',
      lyDoBo: lyDoBo(p, viec, e, quyen, true),
      ...(viec === 'hoc-lai' && s.status === 'finished' && chuaCoLopCu(e) ? { chuaCoLop: true } : {}),
    };
  });
  const duoc = rows.filter((r) => !r.lyDoBo);
  const tong = { duoc: duoc.length, boQua: rows.length - duoc.length, caseDong: 0, paHuy: 0, lenhHuy: 0, lopMoLai: [] as string[], theoHuong: {} as Record<string, number>, tomTat: undefined as string[] | undefined };
  /* P7: tóm tắt + số Case / PA của Kết thúc học — cùng một hàm với hộp một em. RKC-5b: em có quyết định chuyển lớp chờ (người làm huỷ được) → huỷ cùng lúc. */
  if ((viec === 'tam-dung' || viec === 'ket-thuc') && duoc.length) {
    const tt = tomTatTrangThai(duoc.map((r) => r.studentId), viec === 'ket-thuc');
    tong.lenhHuy = viec === 'ket-thuc' ? duoc.filter((r) => em.get(r.studentId)!.lenhCho).length : 0;
    tong.tomTat = [...tt.dong, ...(tong.lenhHuy ? [`Huỷ ${tong.lenhHuy} quyết định chuyển lớp chờ`] : [])];
    if (viec === 'ket-thuc') { tong.caseDong = tt.soCase; tong.paHuy = tt.soPa; }
  }
  if (viec === 'hoc-lai') {
    tong.lopMoLai = [...new Set(duoc.map((r) => em.get(r.studentId)!.lopCuoi).filter((l) => l?.class_status === 'finished').map((l) => l.code as string))];
  }
  if (viec === 'huy-lenh') {
    for (const r of duoc) { const h = em.get(r.studentId)!.lenhCho.huong as string; tong.theoHuong[h] = (tong.theoHuong[h] ?? 0) + 1; }
  }
  /* OV-12a: Xoá — dữ liệu sẽ mất của cả lô, MỘT câu (cùng câu đếm của Xoá một em). */
  if (viec === 'xoa') return { viec, rows, tong: { ...tong, mat: matNhieuEm(duoc.map((r) => r.studentId)) } };
  return { viec, rows, tong };
}

/** POST /hang-loat-hoc-vien — làm ≤ `LO_HANG_LOAT_EM` học viên. Trả `ok` (đã làm) và `failed` (em nào, vì sao chưa). */
export function chay(p: Principal, input: {
  viec?: unknown; studentIds?: unknown; lyDo?: unknown; date?: unknown; moLaiLop?: unknown; lopMoiId?: unknown; xacNhan?: unknown;
  /** RKC-5b: hộp đã nêu "Huỷ n quyết định chuyển lớp chờ" → huỷ luôn, không hỏi lại. */
  huyLenh?: unknown;
  /** PR-09 (B4-02): toast Hoàn tác — chỉ đảo lần CHÍNH người bấm làm (`hoanTacTamDung` / `hoanTacKetThuc`). */
  chiCuaToi?: unknown;
}): KetQuaHangLoat {
  const viec = docViec(input?.viec);
  if (viec === 'xoa' && !khopXacNhanXoa(input.xacNhan)) throw loi(400, 'Gõ {CHU_XAC_NHAN_XOA} để xác nhận xoá.', { CHU_XAC_NHAN_XOA });
  const ids = docIds(input?.studentIds, LO_HANG_LOAT_EM);
  const lyDo = chuTuDo(input.lyDo, 'Lý do', 2000);
  const date = (input.date || undefined) as string | undefined;
  if (date !== undefined && !isIsoDate(date)) throw badRequest('Ngày không hợp lệ.');
  /* P7 (k2): lý do không bắt buộc ở hộp "Tạm dừng / Kết thúc học" — một em hay nhiều em cùng luật. */
  const lopMoiId = input.lopMoiId === undefined || input.lopMoiId === null ? null : Number(input.lopMoiId);
  if (lopMoiId !== null && (!Number.isInteger(lopMoiId) || lopMoiId <= 0)) throw badRequest('Lớp chuyển đến không hợp lệ.');
  /* Sang lớp Fast Track cần Target của từng em — làm từng em ở hồ sơ, không làm hàng loạt. */
  if (viec === 'hoc-lai' && lopMoiId !== null && (db().prepare('SELECT is_fast_track FROM classes WHERE id = ?').get(lopMoiId) as any)?.is_fast_track) throw badRequest('Học lại sang lớp Fast Track cần Target — làm từng học viên.');
  napTruocPhamVi(ids);
  const em = docEm(ids);
  /* OV-12a: Xoá lại em đã bị xoá → 404 nói đúng lý do (không phải 403). */
  if (viec === 'xoa' && ids.every((id) => !em.has(id))) throw notFound('Học viên đã bị xoá.');
  /* Không học viên nào trong phạm vi người gọi → 403 cả lô (GVCN gọi thẳng API). */
  const quyen = nhoQuyen(p, viec, em);
  if (!ids.some((id) => em.has(id) && quyen(id))) throw forbidden(CHI_QL);

  const kq: KetQuaHangLoat = { ok: [], failed: [] };
  const lyDoCua = (id: number): string | null => { const e = em.get(id); return e ? lyDoBo(p, viec, e, quyen, lopMoiId !== null) : viec === 'xoa' ? 'Học viên đã bị xoá.' : 'Không tìm thấy học viên.'; };
  /* PR-09 (B4-02, B4-08, B4-12): em ĐÃ ở đích trước khi bấm (người khác vừa làm) → `khongDoi`: không ghi, không Hoàn tác, web không mời "Thử lại". */
  const daODich = (id: number): string | null => {
    const e = em.get(id);
    if (!e) return viec === 'xoa' ? 'Học viên đã bị xoá.' : null;
    if (!quyen(id)) return null;
    if ((viec === 'tam-dung' && e.s.status === 'inactive') || (viec === 'ket-thuc' && e.s.status === 'finished')) return KHONG_DOI;
    return viec === 'huy-lenh' && !e.lenhCho && e.lenhHuy ? 'Quyết định chuyển lớp đã được huỷ từ trước.' : null;
  };
  const lamDuoc: number[] = [];
  for (const id of ids) {
    const xong = daODich(id);
    if (xong) { (kq.khongDoi ??= []).push({ studentId: id, message: xong }); continue; }
    const bo = lyDoCua(id); if (bo) kq.failed.push({ studentId: id, message: bo }); else lamDuoc.push(id);
  }
  const chiCuaToi = input.chiCuaToi === true;
  /* RKC-5b: Tạm dừng / Kết thúc học em có quyết định chuyển lớp chờ → huỷ quyết định trong giao dịch của em đó; hộp chưa nêu thì hỏi MỘT lần cho cả lô. */
  const soHuy = viec === 'ket-thuc' ? lamDuoc.filter((id) => em.get(id)!.lenhCho).length : 0;
  if (soHuy && input.huyLenh !== true) canXacNhan('{n} HV đang có quyết định chuyển lớp chờ — huỷ các quyết định đó rồi lưu?', { n: soHuy }, 'Huỷ quyết định và lưu');

  /* RKC-4a: Khôi phục quyết định có tuần bắt đầu đã qua → hỏi MỘT lần cho cả lô (cùng câu `khoiPhucLenh`), đồng ý = dời sang tuần sau. */
  if (viec === 'khoi-phuc-lenh') {
    const homNay = demoToday();
    const qua = lamDuoc.filter((id) => em.get(id)!.lenhHuy?.tuan_bat_dau <= homNay).length;
    if (qua) canXacNhan('{n} quyết định có tuần bắt đầu đã qua — khôi phục với tuần bắt đầu {tuan}?', { n: qua, tuan: tuanLich(mondayOf(addDays(homNay, 7)), homNay) }, 'Khôi phục, dời tuần');
  }
  /* N273 c13: Hoàn tác phải mở lại lớp đã kết thúc → hỏi MỘT lần trước vòng lặp; đồng ý thì câu của từng em đi qua (`dongYThem`). */
  if (viec === 'hoan-tac-tam-dung' || viec === 'hoan-tac-ket-thuc') {
    const kt = viec === 'hoan-tac-ket-thuc', theoEm = lamDuoc.map((id) => [id, lopMoLaiKhiHoanTac(id, kt)] as const).filter(([, m]) => m.length);
    const ma = [...new Set(theoEm.flatMap(([, m]) => m))];
    /* Một em → cùng câu với hộp một em (K6, N275); nhiều em → một câu gộp nêu số HV + lớp. */
    if (theoEm.length === 1) hoiMoLaiLop(theoEm[0][0], kt, ma);
    else if (theoEm.length) {
      canXacNhan(kt ? 'Hoàn tác Kết thúc học của {n} HV? {k} lớp đã kết thúc sẽ mở lại ({x}), HV về học ở lớp cũ.' : 'Hoàn tác Tạm dừng của {n} HV? {k} lớp đã kết thúc sẽ mở lại ({x}), HV về học ở lớp cũ.',
        { n: theoEm.length, k: ma.length, x: ma.join(', ') }, NUT_MO_LAI_LOP[0], NUT_MO_LAI_LOP[1]);
      dongYThem(CAU_MO_LAI_LOP[kt ? 'ketThuc' : 'tamDung']);
    }
  }
  if (viec === 'huy-lenh') {
    /* MỘT lần gọi cho cả lô: mỗi lệnh một giao dịch bên trong, nhưng chuông gom MỘT cái cho mỗi người nhận. */
    const theoLenh = new Map(lamDuoc.map((id) => [em.get(id)!.lenhCho.id as number, id]));
    const r = theoLenh.size ? huyNhieuLenh(p, [...theoLenh.keys()], lyDo) : { ok: [], failed: [] };   // cả lô bị bỏ (Head chốt…) → trả lý do từng em, không 400
    kq.ok.push(...r.ok.map((lid) => theoLenh.get(lid)!));
    kq.failed.push(...r.failed.map((f) => ({ studentId: theoLenh.get(f.id) ?? f.studentId, message: f.message })));
  } else gomKetThucHoc(p.userId, () => {   // S5 N177: Kết thúc cả lô → một chuông mỗi người nhận
    for (const id of lamDuoc) {
      const e = em.get(id)!;
      try {
        /* Xoá: giao dịch + chặn sắp hết giờ (6 s) + xoá tệp SAU khi chốt nằm trong `xoaHocVien` — không bọc thêm `tx` (tệp không được xoá trước khi lô chốt). */
        if (viec === 'xoa') { const r = xoaHocVien(p, id, { maXacNhan: e.s.student_code }); kq.ok.push(id); (kq.thungRac ??= []).push(r.thungRacId); continue; }
        tx(() => {
          chanGiaoDichNeuSapHetGio();   // sắp hết giờ → 503 "chưa lưu" cho em này (và các em sau)
          if (viec === 'tam-dung') {
            setStudentStatus(p, id, 'inactive', date ?? demoToday(), lyDo ?? undefined);
            /* N224 ⑦ (bấm nhầm): lô Tạm dừng cùng đường một em (`doiTrangThai`) — chuông GVCN · BPXL (lô không có ô "Tạo việc" → mặc định tắt);
               PR-09 (B4-01): mặc định tắt → MỘT chuông gộp mỗi người nhận cho cả lô (`ghiTamDung`). */
            ghiTamDung(p, id, [`- Tạm dừng từ ${ngayNgan(date ?? demoToday())}`, ...(lyDo ? [`- Lý do: ${lyDo}`] : [])], undefined);
          }
          else if (viec === 'ket-thuc') setStudentStatus(p, id, 'finished', date ?? demoToday(), lyDo ?? undefined, undefined, e.lenhCho ? { lenh: { id: e.lenhCho.id, huy: () => huyLenh(p, e.lenhCho.id, LY_DO_HUY_THEO_TRANG_THAI) } } : {});
          else if (viec === 'hoan-tac-tam-dung' || viec === 'hoan-tac-ket-thuc') {
            const s = viec === 'hoan-tac-tam-dung' ? hoanTacTamDung(p, id, { chiCuaToi }) as any : hoanTacKetThuc(p, id, { chiCuaToi });
            const cb = s?.canhBao !== undefined ? s.canhBao : traLaiLenhDaHuy(p, id);   // RKC-5b: trả lại quyết định huỷ cùng lần; không được thì báo
            if (cb) (kq.canhBao ??= []).push({ studentId: id, message: cb });
          }
          else if (viec === 'luu-tru') archiveStudent(p, id);
          else if (viec === 'bo-luu-tru') unarchiveStudent(p, id);
          else if (viec === 'hoc-lai') hocLai(p, id, { date, lyDo, moLaiLop: input.moLaiLop === true, lopMoiId, baoDu: true });
          else if (viec === 'hoan-tac-hoc-lai') hoanTacHocLai(p, id);
          else { const r = khoiPhucLenh(p, [e.lenhHuy.id]); if (r.failed.length) throw new HttpError(409, r.failed[0].message); }
        });
        kq.ok.push(id);
      } catch (err) {
        if (!(err instanceof HttpError)) {
          /* RA-LUONG-12: lỗi máy chủ ở giữa lô — các em trước đã chốt (mỗi em một giao dịch): trả đúng em đã lưu + nhật ký, em này và các em sau "chưa lưu"
             (như lưu lô điểm cũ) — trước đây ném 500, web báo cả lô chưa lưu, Thử lại kẹt ở em đã xong. */
          console.error('[hang-loat]', viec, id, err);
          kq.failed.push(...lamDuoc.slice(lamDuoc.indexOf(id)).map((sid) => ({ studentId: sid, message: 'Lỗi máy chủ — chưa lưu HV này, thử lại.' })));
          break;
        }
        kq.failed.push({ studentId: id, message: err.message });
      }
    }
  });
  if (kq.ok.length) {
    writeAudit({ actorUserId: p.userId, action: 'student.hang_loat', entityType: 'student', entityId: null,
      after: { viec, soEm: kq.ok.length, soLoi: kq.failed.length, studentIds: kq.ok, lyDo, date: date ?? null, lopMoiId } });
  }
  return kq;
}
