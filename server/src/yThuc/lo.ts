/**
 * Ý THỨC NHIỀU EM CÙNG LÚC Ở MỨC LỚP (OV-13d — đặc tả OV-13 §0 Q5, §3 dòng 5; mockup OV-13 mục 4).
 *
 * Tab Ý thức của lớp và dòng gộp Ý thức ở Công việc chọn nhiều em → hai hành động (N158: bỏ Ghi nhận):
 *   Xác nhận xử lý chung   ngày · người · mô tả chung (sửa riêng từng em được); mỗi em tự lấy bậc kế (máy chủ tính). Em không còn vi phạm chờ
 *                          (Mới / bắt buộc) hoặc có đề xuất chờ QL bị loại kèm lý do (`lyDoXuLy`; N158: em chỉ có vi phạm Mới cũng xử lý được).
 *   Xác nhận cấp bậc       bậc 0 "Chưa có xử lý vi phạm" … WL 2; N70 (chủ SP 24/11): em CHƯA khai lưu là áp ngay; em ĐÃ khai — Head / Quản trị áp ngay,
 *                          GVCN thành yêu cầu chờ Head duyệt từng em (`guiSuaKhai`, kết quả `guiDuyet` + `ycId`; Hoàn tác lô = rút thẻ).
 *
 * Mỗi em đi qua ĐÚNG phần ghi của hàm một em (`luuXuLy` · `luuKhai` / `luuSuaKhai`): mỗi em một giao dịch, luật tính lại trong
 * giao dịch, giữ khoá chống gửi trùng (khoá lô + `:{em}`) và `bacDaThay`; lỗi em nào báo riêng em đó, em khác vẫn lưu.
 * Rà #408 (Netlify ~7,5 s, Turso ~20–50 ms/câu): quyền xét theo LỚP một lần, trạng thái các em đọc một lượt, ngày nghiệp vụ đọc một lần,
 * không đọc lại lần xử lý vừa ghi — xử lý ~12 câu / em, cấp bậc ~5 câu / em (phép kiểm OV13d-6 khoá); web chia lô ≤ 4 / ≤ 12 em mỗi lời gọi.
 */
import { db, tx } from '../db.ts';
import {
  BAC_0_NHAN, PERMISSIONS, VIOLATION_CATEGORY_LABEL, kindCuaBac, macDinhTick, ngayTheoGioVN, nhanLoaiXuLy, laWl, CHU_WL_CAN_BANG_CHUNG,
  type NhomEm, type ViolationCategory, soTenViet } from '../../../shared/domain/index.ts';
import { kem, type ChuKhoa } from '../../../shared/i18n/index.ts';
import { boVaiBpxl, can, duyetYThuc, require_, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, loi, notFound, todayInBusinessTz } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { requireViewClass } from './access.ts';
import { laNguoiCuaKhoa } from '../worklist/viecKhoa.ts';
import { emCuaLop, trangThaiYThuc, type EmYThuc } from './trangThai.ts';
import { MANAGE_MESSAGE, boNhapTep, guiSuaKhai, khoiPhucSuaKhai, kiemKhai, luuKhai, luuSuaKhai, luuXuLy, moTa, ngayThucHien, nguoiThucHien } from './xuLy.ts';
import { rutYeuCau } from '../duyet/yeuCau.ts';
import { KEY_TAKEN_MESSAGE } from './access.ts';
import { noiTheoDoiTuyen, xongViecXuLy } from '../worklist/giaoViec.ts';
import { dongBoNhacNho } from './nhacNho.ts';

/** Một lô tối đa — một lớp đông nhất ~40 em; chặn thân request quá lớn. */
const LO_TOI_DA = 200;

export type EmLo = {
  studentId: number; ten: string; nhom: NhomEm | null;
  bac: number; bacNhan: string | null; keTiep: { nhan: string; bac: number };
  /** `canBc` (N146, chủ SP 07/12): bước kế là WL — HV cần thư cảnh cáo riêng (tệp / liên kết của chính lần xử lý), thêm ở "Sửa riêng" của HV trong lô. */
  xuLy: { duoc: boolean; lyDo: ChuKhoa | null; soViPham: number; tomTat: string; ids: number[]; canBc?: true };
  /** `khai`: bậc đã khai của chuỗi (0 = "Chưa có xử lý vi phạm"), null = chưa khai. N70 `cho`: yêu cầu sửa bậc đang chờ Head (bậc xin · hạn duyệt). */
  capBac: { duoc: boolean; lyDo: ChuKhoa | null; khai: number | null; luc: string | null; cho: { id: number; bac: number; han: string | null } | null };
};
export type BangLo = { classId: number; classCode: string; canManage: boolean; laQl: boolean; em: EmLo[] };
/** `truoc` / `bac` (Xác nhận cấp bậc): bậc khai trước khi lưu (null = chưa khai) và bậc vừa lưu — web giữ để Hoàn tác cả lô. */
export type BacKhai = { bac: number; thang: string | null; ghiChu: string };
/** N70 `guiDuyet` + `ycId`: em đã khai, GVCN sửa → KHÔNG áp, đã gửi Head duyệt (Hoàn tác = rút thẻ `ycId`). */
export type KqEm = { studentId: number; ten: string; ok: boolean; loi?: ChuKhoa; nhan?: string; ids?: number[]; truoc?: BacKhai | null; bac?: number; guiDuyet?: true; ycId?: number;
  /** Lần gửi này GHI ĐÈ một thẻ đang chờ từ trước → Hoàn tác khôi phục nội dung thẻ cũ (máy chủ giữ), không rút. */ ghiDe?: true;
  /** RA-2511: mã lỗi gốc của em lỗi (403 quyền / 400 dữ liệu) — đường một em ném lại đúng mã. */ ma?: number };

function lopCua(classId: number): { id: number; code: string } {
  const cls = db().prepare('SELECT id, code FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  return cls;
}

function hvCua(ids: readonly number[]): Map<number, { full_name: string; student_code: string }> {
  const out = new Map<number, { full_name: string; student_code: string }>();
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400);
    for (const r of db().prepare(`SELECT id, full_name, student_code FROM students WHERE id IN (${lo.map(() => '?').join(',')})`).all(...lo) as any[]) out.set(r.id, r);
  }
  return out;
}

/** Vi phạm đưa vào lần xử lý — đúng tick mặc định của panel một em (`macDinhTick`). */
const viPhamXuLy = (em: EmYThuc, homNay: string) =>
  macDinhTick(em.dsViPham.map((v) => ({ id: v.id, t: em.viPham.get(v.id)!.t, occurredOn: v.occurredOn })), homNay).tick;

function lyDoXuLy(em: EmYThuc): ChuKhoa | null {
  /* N184: một em một lần đang đi — vi phạm mới gộp vào lần đó ở hồ sơ HV / Công việc, lô không tạo lần mới. */
  const d = em.lanDangDi;
  if (d) return kem(d.status === 'da_duyet' ? 'có lần {nhan} chưa thực hiện — gộp vi phạm vào lần đó' : 'có đề xuất {nhan} chờ Head duyệt',
    { nhan: nhanLoaiXuLy(d.kind, d.customName) });
  if (em.coChoDuyet) {
    const cho = em.xuLy.filter((m) => m.status === 'cho_duyet').sort((a, b) => b.id - a.id)[0];
    return kem('có đề xuất {nhan} chờ Head duyệt', { nhan: cho ? nhanLoaiXuLy(cho.kind, cho.customName) : '' });
  }
  /* N158 (chủ SP 09/12): Xử lý vi phạm cho cả cụm chưa xử lý, kể cả khi chưa bắt buộc (bỏ "Đã xem"). */
  if (em.soBatBuoc === 0 && !em.soMoi) return kem('không có vi phạm chờ xử lý');
  return null;
}
/** N146: HV WL trong lô thiếu thư cảnh cáo riêng — câu tại hàng HV, chỉ đúng chỗ thêm (Sửa riêng). Web dùng cùng khoá. */
const CHU_WL_LO = kem('Cần thư WL riêng — Sửa riêng để thêm tệp.');
/** N66 (chủ SP 24/11): khai / sửa mọi lúc, cả khi chuỗi đã có xử lý trên web — chỉ chặn em chưa có lộ trình. RKC-3a: em Tạm dừng khai được. */
function lyDoCapBac(em: EmYThuc): ChuKhoa | null {
  return em.chuoi.length ? null : kem('chưa có lộ trình');
}

const tomTat = (em: EmYThuc, ids: readonly number[]) => {
  const dem = new Map<string, number>();
  for (const v of em.dsViPham) if (ids.includes(v.id)) for (const c of v.categories) dem.set(c, (dem.get(c) ?? 0) + 1);   // N82: mỗi nhóm
  return [...dem].sort((a, b) => b[1] - a[1])
    .map(([k, n]) => `${VIOLATION_CATEGORY_LABEL[k as ViolationCategory] ?? k}${n > 1 ? ` ×${n}` : ''}`).join(' · ');
};

/** Bảng chọn nhiều của tab Ý thức lớp: MỌI em đang học (kể cả em chưa có vi phạm — để Xác nhận cấp bậc), theo tên. */
export function loYThucLop(p: Principal, classId: number): BangLo {
  const cls = lopCua(classId);
  /* Đợt 3 (N287 ③): người của việc Xác nhận cấp bậc lớp này đọc được bảng — người phụ trách khai được (`chuanBi`), người theo dõi chỉ xem; xử lý vi phạm không mở. */
  const xemLop = can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId });
  const vaiViec = xemLop ? null : laNguoiCuaKhoa(p.userId, 'khai_bac', `khai_bac:${classId}`);
  if (!xemLop && !vaiViec) requireViewClass(p, classId);
  const homNay = demoToday();
  const ids = emCuaLop(classId);
  const trang = trangThaiYThuc(ids, homNay);
  const hv = hvCua(ids);
  const laQl = duyetYThuc(p, { classId });
  const em: EmLo[] = ids.map((sid) => {
    const e = trang.get(sid)!;
    const tick = viPhamXuLy(e, homNay);
    const lx = lyDoXuLy(e); const lc = lyDoCapBac(e);
    const canBc = !lx && laWl(e.keTiep.kind);
    return {
      studentId: sid, ten: hv.get(sid)?.full_name ?? '', nhom: e.nhom,
      bac: e.bac, bacNhan: e.bac > 0 ? nhanLoaiXuLy(kindCuaBac(e.bac)) : null,
      keTiep: { nhan: nhanLoaiXuLy(e.keTiep.kind), bac: e.keTiep.bac },
      xuLy: { duoc: !lx && !vaiViec, lyDo: lx, soViPham: tick.length, tomTat: tomTat(e, tick), ids: tick, ...(canBc ? { canBc: true as const } : {}) },   // TEP-XU-LY lô: id vi phạm trong đợt → khối Tệp của HV
      capBac: { duoc: !lc && vaiViec !== 'theo_doi', lyDo: lc, khai: e.khai ? e.khai.bac : null, luc: e.khai ? e.khai.luc : null,
        cho: e.khai?.cho ? { id: e.khai.cho.id, bac: e.khai.cho.bac, han: e.khai.cho.han } : null },
    };
  }).sort((a, b) => soTenViet(a.ten, b.ten));
  return { classId, classCode: cls.code, canManage: can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }), laQl, em };
}

/**
 * Khung chung của hai hành động: lớp có thật, quyền xử lý Ý thức của LỚP — MỘT lần (GV khác 403 cả lô), danh sách em sạch, em đang học lớp này
 * (ghi danh `active`, đúng lớp em đang học như `activeClassOf` / `lopId`), trạng thái + ngày nghiệp vụ đọc một lượt.
 */
function chuanBi(p: Principal, classId: number, studentIds: unknown[], khaiBac = false) {
  const cls = lopCua(classId);
  /* Đợt 3 (N287 ③): Xác nhận cấp bậc (khai / Hoàn tác) — cả người phụ trách được giao việc `khai_bac:{lớp}` (một câu, chỉ khi quyền gốc hỏng). */
  if (!can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }) && !(khaiBac && laNguoiCuaKhoa(p.userId, 'khai_bac', `khai_bac:${classId}`) === 'phu_trach')) {
    require_(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }, MANAGE_MESSAGE);
  }
  const ids = [...new Set(studentIds.map(Number).filter((x) => Number.isInteger(x) && x > 0))];
  if (!ids.length) throw badRequest('Chọn ít nhất một HV.');
  if (ids.length > LO_TOI_DA) throw loi(400, 'Một lần tối đa {n} HV.', { n: LO_TOI_DA });
  const homNay = demoToday();
  const trongLop = new Set((db().prepare(`SELECT student_id FROM enrollments WHERE class_id = ? AND status = 'active' AND student_id IN (${ids.map(() => '?').join(',')})`)
    .all(classId, ...ids) as any[]).map((r) => r.student_id as number));
  return { cls, ids, homNay, trongLop, hv: hvCua(ids), trang: trangThaiYThuc(ids, homNay), laQl: duyetYThuc(p, { classId }) };
}
type Lo = ReturnType<typeof chuanBi>;
type HvLo = { full_name: string; student_code: string };

/** Chạy từng em, lỗi em nào giữ ở em đó. Em không còn học lớp này báo riêng (quyền đã xét theo lớp). */
function tungEm(c: Lo, fn: (sid: number, em: EmYThuc, hv: HvLo) => Omit<KqEm, 'studentId' | 'ten' | 'ok'>): KqEm[] {
  return c.ids.map((sid) => {
    const hv = c.hv.get(sid);
    const em = c.trang.get(sid)!;
    const ten = hv?.full_name ?? '';
    if (!hv || !c.trongLop.has(sid) || em.lopId !== c.cls.id) return { studentId: sid, ten, ok: false, loi: kem('HV không học lớp này') };
    try {
      return { studentId: sid, ten, ok: true, ...fn(sid, em, hv) };
    } catch (e: any) {
      if (e instanceof HttpError) return { studentId: sid, ten, ok: false, loi: { chu: e.message, khoa: e.khoa, bien: e.bien }, ma: e.status };
      console.error('[y-thuc nhóm]', sid, e);
      return { studentId: sid, ten, ok: false, loi: kem('Lỗi máy chủ — chưa lưu HV này, thử lại.') };
    }
  });
}
const loiEm = (lyDo: ChuKhoa) => Object.assign(badRequest(lyDo.chu), { khoa: lyDo.khoa, bien: lyDo.bien });

export function loXuLy(p: Principal, classId: number, v: {
  em?: unknown; performedOn?: unknown; performerUserId?: unknown; performerName?: unknown; note?: unknown; idempotencyKey?: unknown; moLuc?: unknown;
}): { em: KqEm[] } {
  const ds = (Array.isArray(v.em) ? v.em : []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object');
  const c = chuanBi(p, classId, ds.map((x) => x.studentId));
  const rieng = new Map(ds.map((x) => [Number(x.studentId), x]));
  /* Ngày · người · mô tả chung sai thì cả lô 400 (một chỗ sửa); mô tả chung chỉ bắt buộc khi còn em không có mô tả riêng. */
  const performedOn = ngayThucHien(v.performedOn);
  const nguoi = nguoiThucHien(p, v);
  const chung = String(v.note ?? '').trim();
  if (chung) moTa(chung);   // N56 ③: mô tả chung trống được — em không có mô tả riêng thì máy tự ghi "{BẬC} · {vi phạm}" (`luuXuLy`)
  const key = typeof v.idempotencyKey === 'string' && v.idempotencyKey.trim() ? v.idempotencyKey.trim().slice(0, 100) : null;
  const khoaEm = (sid: number) => (key ? `${key}:${sid}` : null);
  /* Gửi lại cùng khoá (mất phản hồi, Thử lại): em đã lưu trả lần cũ — không bị loại vì "không còn bắt buộc". Một câu cho cả lô. */
  const daGui = new Map<string, { student_id: number; created_by: number; kind: string }>();
  if (key) {
    const ks = c.ids.map((sid) => khoaEm(sid)!);
    for (const r of db().prepare(`SELECT idempotency_key AS k, student_id, created_by, kind FROM discipline_measures WHERE idempotency_key IN (${ks.map(() => '?').join(',')})`).all(...ks) as any[]) daGui.set(r.k, r);
  }
  const daLuu: [number, number][] = [];
  const kq = {
    em: tungEm(c, (sid, em, hv) => {
      const k = khoaEm(sid);
      const cu = k ? daGui.get(k) : undefined;
      if (cu) {
        if (cu.student_id !== sid || cu.created_by !== p.userId) throw badRequest(KEY_TAKEN_MESSAGE);
        boNhapTep(p, sid, rieng.get(sid)?.nhapId);   // N146: gửi lại cùng khoá — nháp tệp lần này dọn
        return { nhan: nhanLoaiXuLy(cu.kind) };
      }
      const ld = lyDoXuLy(em);
      if (ld) throw loiEm(ld);
      const note = String(rieng.get(sid)?.note ?? '').trim();
      let m: { id: number; kind: string };
      try {
        m = luuXuLy(p, hv, sid, {
          violationIds: viPhamXuLy(em, c.homNay), performedOn, nguoi, note: note ? moTa(note) : chung, key: k, bacDaThay: rieng.get(sid)?.bacDaThay, tepBo: rieng.get(sid)?.tepBo,   // N116 ③: tệp bỏ theo từng HV (kiểm ở `kiemTepBo`)
          moLuc: v.moLuc,   // N159: lúc mở màn lô — vi phạm ghi sau đó không tính là bị lần này bỏ ra
          nhapId: rieng.get(sid)?.nhapId,   // N146: thư cảnh cáo riêng của HV — web tải lên nháp của HV trước (như panel một em)
        }, c.homNay);
      } catch (e) {
        if (e instanceof HttpError && e.message === CHU_WL_CAN_BANG_CHUNG) throw loiEm(CHU_WL_LO);   // N146: câu tại hàng HV, chỉ đúng chỗ thêm
        throw e;
      }
      daLuu.push([sid, m.id]);
      return { nhan: nhanLoaiXuLy(m.kind) };
    }),
  };
  /* BAOPH-0 (4.6): khối giao việc Xử lý vi phạm của các em vừa xử lý kết thúc — MỘT câu cho cả lô. PTA 30/11: theo dõi tuyến đi theo (hai câu cho cả lô). */
  xongViecXuLy(daLuu.map(([sid]) => sid));   // PR-90: chỉ em lưu ở lượt NÀY — gửi lại cùng khoá không đụng đợt đã xong (hạn cũ còn cho Hoàn tác) hay đợt mới đang mở
  noiTheoDoiTuyen(daLuu);
  dongBoNhacNho(daLuu.map(([sid]) => sid));   // N301: nhắc nhở vào lần xử lý rời việc của TVV — vài câu cho cả lô
  return kq;
}

/**
 * KHAI-BAC-LO (mockup `thiet-ke/v7/khai-bac-lo.html`, chủ SP 28/10): tháng + ghi chú CHUNG cho cả lô (tuỳ chọn; sai định dạng → cả lô 400, một
 * chỗ sửa). Bỏ trống: em đã khai giữ tháng / ghi chú cũ; em khai mới ghi chú tự điền "Xác nhận theo lớp …". Mỗi em trả `truoc` + `bac` để Hoàn tác.
 */
export function loCapBac(p: Principal, classId: number, v: { em?: unknown; thang?: unknown; ghiChu?: unknown }): { em: KqEm[] } {
  const ds = (Array.isArray(v.em) ? v.em : []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object');
  const c = chuanBi(p, classId, ds.map((x) => x.studentId), true);
  const chung = kiemKhai({ bac: 0, thang: v.thang, ghiChu: v.ghiChu });
  const theoEm = new Map(ds.map((x) => [Number(x.studentId), x]));
  return {
    em: tungEm(c, (sid, em, hv) => {
      const ld = lyDoCapBac(em);
      if (ld) throw loiEm(ld);
      const x = theoEm.get(sid)!;
      /* PR-11 (B4-11): `luc` = mốc khai web đang thấy (null = chưa khai) — người khác vừa khai / sửa sau khi mở bảng → em này 409, không đè; em khác vẫn lưu.
         So với trạng thái đã đọc một lượt (`chuanBi`); trong giao dịch ghi so tiếp `bacCu` (luuSuaKhai / guiSuaKhai) hoặc "đã khai" (luuKhai) — không thêm câu đọc. */
      const soMoc = 'luc' in x;
      if (soMoc && (em.khai?.luc ?? null) !== (x.luc ?? null)) {
        throw em.khai?.boi ? loi(409, '{ten} vừa sửa, tải lại?', { ten: em.khai.boi }) : new HttpError(409, 'Người khác vừa sửa, tải lại?');
      }
      const bacCu = soMoc && em.khai ? { bacCu: em.khai.bac } : {};
      /* Tháng riêng từng em (web: em khai mới / người dùng đã chạm ô tháng) thắng tháng chung; không gửi → giữ tháng cũ của em đã khai. */
      const k = kiemKhai({
        bac: x.bac,
        thang: x.thang !== undefined ? x.thang : chung.thang ?? em.khai?.thang ?? null,
        ghiChu: chung.ghiChu || (em.khai ? em.khai.ghiChu : `Xác nhận theo lớp ${c.cls.code}`),
      });
      const truoc: BacKhai | null = em.khai ? { bac: em.khai.bac, thang: em.khai.thang, ghiChu: em.khai.ghiChu } : null;
      const nhan = k.bac > 0 ? nhanLoaiXuLy(kindCuaBac(k.bac)) : BAC_0_NHAN;
      /* N70 (chủ SP 24/11): em ĐÃ KHAI mà người lưu không phải người duyệt (GVCN) → gửi Head duyệt từng em, bậc cũ giữ; lý do = ghi chú chung (bắt buộc). */
      if (em.khai && !c.laQl) {
        const g = guiSuaKhai(p, hv, sid, { ...k, ghiChu: chung.ghiChu }, c.homNay, bacCu);
        return { nhan, truoc, bac: k.bac, guiDuyet: true as const, ycId: g.yeuCauId, ...(g.ghiDe ? { ghiDe: true as const } : {}) };
      }
      if (em.khai) luuSuaKhai(p, hv, sid, k, c.homNay, bacCu);
      else luuKhai(p, hv, sid, k, c.homNay);
      return { nhan, truoc, bac: k.bac };
    }),
  };
}

/**
 * Hoàn tác chỉ cho lần lưu của CHÍNH người bấm, trong hôm nay (người ghi cuối dòng khai = người này, ngày ghi = hôm nay) — gửi giả `truoc: null`
 * không xoá được bậc người khác đã khai / bậc khai từ trước (rà KHAI-BAC-LO, bảo mật).
 */
function chiLanCuaMinh(p: Principal, sid: number, em: EmYThuc, homNay: string, xoa = false) {
  const r = db().prepare('SELECT khai_boi, khai_luc, sua_boi, sua_luc FROM y_thuc_khai_bac WHERE student_id = ? AND chuoi_cycle_id = ?').get(sid, em.khai?.cycleId ?? em.chuoi[0]) as any;
  /* N70: XOÁ dòng khai (về "chưa khai") chỉ khi dòng chưa từng được sửa — dòng đã qua Head duyệt / tự chốt không xoá rồi khai lại để né duyệt. */
  if (xoa && r?.sua_luc) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
  const boi = r?.sua_boi ?? r?.khai_boi, luc: string | null = r?.sua_luc ?? r?.khai_luc ?? null;
  /* N66: lần lưu mới ghi giờ thật (`nowIso`) → so ngày VN với hôm nay thật; dòng cũ ghi ngày nghiệp vụ → so `homNay` như trước. */
  const homNayCuaLuc = luc && luc.length > 10 ? ngayTheoGioVN(luc) === todayInBusinessTz() : luc === homNay;
  if (!r || boi !== p.userId || !homNayCuaLuc) throw badRequest('Chỉ hoàn tác được lần lưu của chính bạn trong hôm nay.');
}

/**
 * Bản TRƯỚC lần sửa bậc gần nhất, do máy chủ ghi (`discipline.declare_level_edit`.before) — chỉ khi lần ghi dòng khai cuối của em là lần sửa của
 * CHÍNH `p` và đã ra đúng bậc `sau`; null = không có lần sửa nào của `p` để hoàn tác. Nhật ký cũ (trước 25/11, chỉ có bậc) → null: không đoán tháng / ghi chú.
 */
function banTruocCuaMinh(p: Principal, sid: number, sau: number): { bac: number; thang: string | null; ghiChu: string; cycleId: number } | null {
  const a = db().prepare(`SELECT actor_user_id, action, before_json, after_json FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?
    AND action IN ('discipline.declare_level', 'discipline.declare_level_edit', 'discipline.declare_level_undo') ORDER BY id DESC LIMIT 1`).get(sid) as any;
  if (a?.action !== 'discipline.declare_level_edit' || a.actor_user_id !== p.userId) return null;
  const b = JSON.parse(a.before_json ?? 'null'), s = JSON.parse(a.after_json ?? 'null');
  /* PTA rà #2166: lần sửa áp từ thẻ `sua_khai_bac` (Head duyệt) không phải lần lưu lô — không hoàn tác ở lô (thẻ có Huỷ quyết định riêng). */
  if (s?.bac !== sau || s?.yeuCauId != null || typeof b?.bac !== 'number' || typeof b.ghiChu !== 'string' || typeof b.cycleId !== 'number') return null;
  return { bac: b.bac, thang: b.thang ?? null, ghiChu: b.ghiChu, cycleId: b.cycleId };
}

/**
 * KHAI-BAC-LO · Hoàn tác cả lô: trả mỗi em về bậc trước máy chủ đã ghi (`banTruocCuaMinh`; không có = xoá dòng khai vừa tạo) — CHỈ khi bậc khai hiện tại vẫn là `bac` vừa lưu (người khác đổi
 * sau đó thì em đó báo riêng, không đè). Quyền như khai / sửa: lớp một lần (`chuanBi`); xoá dòng khai (về "chưa khai") khi chuỗi chưa có lần xử lý
 * trên web, trừ QL. Nhật ký từng em (`discipline.declare_level_undo`).
 */
export function loHoanTacCapBac(p: Principal, classId: number, v: { em?: unknown }): { em: KqEm[] } {
  const ds = (Array.isArray(v.em) ? v.em : []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object');
  const c = chuanBi(p, classId, ds.map((x) => x.studentId), true);
  const theoEm = new Map(ds.map((x) => [Number(x.studentId), x]));
  return {
    em: tungEm(c, (sid, em, hv) => {
      const x = theoEm.get(sid)!;
      /* N70: em vừa GỬI Head duyệt → Hoàn tác = Rút đúng thẻ đang chờ của em (thẻ của chính người bấm — `rutYeuCau` kiểm). */
      if (x.ycId != null) {
        if (em.khai?.cho?.id !== Number(x.ycId)) throw badRequest('Yêu cầu sửa bậc của HV không còn chờ Head — không hoàn tác HV này.');
        /* PTA rà #2058: lô GHI ĐÈ thẻ gửi từ trước → trả nội dung cũ (thẻ vẫn chờ); thẻ lô vừa tạo → rút. */
        if (!khoiPhucSuaKhai(p, sid, em.khai.cho.id)) rutYeuCau(p, em.khai.cho.id);
        return { nhan: '' };
      }
      const sau = Number(x.bac);
      if (!em.khai || em.khai.bac !== sau) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
      /* Rà Hoàn tác 25/11: bậc trước lấy từ nhật ký MÁY CHỦ ghi lúc sửa (`truoc` web gửi bỏ qua) — lần ghi cuối là lần sửa của chính người bấm
         thì về bản trước đó; không thì chỉ còn đường xoá dòng vừa khai (dưới), `chiLanCuaMinh` chặn mọi trường hợp khác. Đọc + ghi cùng giao dịch. */
      const tr = tx(() => {
        const b = banTruocCuaMinh(p, sid, sau);
        if (!b) return null;
        /* N70: "về bậc trước" là SỬA bậc đã khai — chỉ người áp thẳng được (Head / Quản trị); GVCN không có lần sửa thẳng nào để hoàn tác. */
        if (!c.laQl) throw forbidden('Sửa bậc đã khai cần Head duyệt — không hoàn tác HV này.');
        luuSuaKhai(p, hv, sid, kiemKhai(b, true), c.homNay, { bacCu: sau, cycleId: b.cycleId, hoanTac: (e) => chiLanCuaMinh(p, sid, e, c.homNay) });
        return b;
      });
      if (tr) return { nhan: tr.bac > 0 ? nhanLoaiXuLy(kindCuaBac(tr.bac)) : BAC_0_NHAN };
      /* Web báo "về bậc trước" mà máy chủ không có lần sửa nào của người bấm để về → không đoán, không xoá thay (lần lưu web nói tới không khớp). */
      if (x.truoc) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
      tx(() => {
        const lai = trangThaiYThuc([sid], c.homNay).get(sid)!;
        if (!lai.khai || lai.khai.bac !== sau) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
        chiLanCuaMinh(p, sid, lai, c.homNay, true);
        db().prepare('DELETE FROM y_thuc_khai_bac WHERE student_id = ? AND chuoi_cycle_id = ?').run(sid, lai.khai.cycleId);
        writeAudit({ actorUserId: p.userId, action: 'discipline.declare_level_undo', entityType: 'student', entityId: sid,
          entityLabel: `${hv.student_code} · hoàn tác cấp bậc`, before: { bac: sau }, after: null });
      });
      return { nhan: '' };
    }),
  };
}

/**
 * RA-2511 (N66): Hoàn tác khai / sửa cấp bậc của MỘT em (panel một em) — CÙNG lõi `loHoanTacCapBac` (bậc trước đọc nhật ký máy chủ, không tin client;
 * vừa gửi Head duyệt → rút / khôi phục thẻ), lớp = lớp em đang học. `bac` = bậc vừa lưu; `ycId` = thẻ vừa gửi.
 */
export function hoanTacCapBacEm(p: Principal, studentId: number, v: { bac?: unknown; ycId?: unknown }): KqEm {
  const lop = trangThaiYThuc([studentId], demoToday()).get(studentId)?.lopId;
  if (!lop) throw badRequest('HV không còn học lớp nào — không hoàn tác được.');
  const kq = loHoanTacCapBac(p, lop, { em: [v.ycId != null ? { studentId, ycId: v.ycId } : { studentId, bac: v.bac }] }).em[0];
  if (!kq.ok) {
    const e = new HttpError(kq.ma ?? 400, kq.loi?.chu ?? 'Không hoàn tác được — thử lại.');
    e.khoa = kq.loi?.khoa as HttpError["khoa"]; e.bien = kq.loi?.bien;
    throw e;
  }
  return kq;
}
