/**
 * Ý THỨC NHIỀU EM CÙNG LÚC Ở MỨC LỚP (OV-13d — đặc tả OV-13 §0 Q5, §3 dòng 5; mockup OV-13 mục 4).
 *
 * Tab Ý thức của lớp chọn nhiều HV → Xác nhận cấp bậc (N374: xử lý vi phạm từng HV một, không còn đường xử lý chung).
 *   Xác nhận cấp bậc       bậc 0 "Chưa có xử lý vi phạm" … WL 2; N70 (chủ SP 24/11): em CHƯA khai lưu là áp ngay (N580: GVCN khai thấp hơn bậc đang có thì gửi Head); em ĐÃ khai — Head / Quản trị áp ngay,
 *                          GVCN thành yêu cầu chờ Head duyệt từng em (`guiSuaKhai`, kết quả `guiDuyet` + `ycId`; Hoàn tác lô = rút thẻ).
 *
 * Mỗi em đi qua ĐÚNG phần ghi của hàm một em (`luuKhai` / `luuSuaKhai`): mỗi em một giao dịch, luật tính lại trong giao dịch; lỗi em nào báo riêng
 * em đó, em khác vẫn lưu.
 * Rà #408 (Netlify ~7,5 s, Turso ~20–50 ms/câu): quyền xét theo LỚP một lần, trạng thái các em đọc một lượt, ngày nghiệp vụ đọc một lần —
 * ~5 câu / em (phép kiểm OV13d-6 khoá); web chia lô ≤ 12 em mỗi lời gọi (≤ 4 khi gửi Head duyệt).
 */
import { db, tx } from '../db.ts';
import {
  BAC_0_NHAN, PERMISSIONS, kindCuaBac, ngayTheoGioVN, nhanLoaiXuLy,
  type NhomEm, soTenViet } from '../../../shared/domain/index.ts';
import { kem, type ChuKhoa } from '../../../shared/i18n/index.ts';
import { boVaiBpxl, can, duyetYThuc, require_, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, loi, notFound, todayInBusinessTz } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { requireViewClass } from './access.ts';
import { laNguoiCuaKhoa } from '../worklist/viecKhoa.ts';
import { emCuaLop, trangThaiYThuc, type EmYThuc } from './trangThai.ts';
import { MANAGE_MESSAGE, docThangCu, guiSuaKhai, khoiPhucSuaKhai, kiemKhai, luuKhai, luuSuaKhai, traTheKhaiNgay } from './xuLy.ts';
import { rutYeuCau } from '../duyet/yeuCau.ts';

/** Một lô tối đa — một lớp đông nhất ~40 em; chặn thân request quá lớn. */
const LO_TOI_DA = 200;

export type EmLo = {
  studentId: number; ten: string; nhom: NhomEm | null;
  /** N568 */ rf: boolean; bac: number; bacNhan: string | null; keTiep: { nhan: string; bac: number };
  /** `khai`: bậc đã khai của chuỗi (0 = "Chưa có xử lý vi phạm"), null = chưa khai. N70 `cho`: yêu cầu sửa bậc đang chờ Head (bậc xin · hạn duyệt). */
  capBac: { duoc: boolean; lyDo: ChuKhoa | null; khai: number | null; luc: string | null; /** Đợt 83b: ngày / tháng đang khai (web gửi lại để so). */ thang: string | null; cho: { id: number; bac: number; han: string | null } | null };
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

/** N66 (chủ SP 24/11): khai / sửa mọi lúc, cả khi chuỗi đã có xử lý trên web — chỉ chặn em chưa có lộ trình. RKC-3a: em Tạm dừng khai được. */
function lyDoCapBac(em: EmYThuc): ChuKhoa | null {
  return em.chuoi.length ? null : kem('chưa có lộ trình');
}

/** Bảng chọn nhiều của tab Ý thức lớp: MỌI em đang học (kể cả em chưa có vi phạm — để Xác nhận cấp bậc), theo tên. */
export function loYThucLop(p: Principal, classId: number): BangLo {
  const cls = lopCua(classId);
  /* Đợt 3 (N287 ③): người của việc Xác nhận cấp bậc lớp này đọc được bảng — người phụ trách khai được (`chuanBi`), người theo dõi chỉ xem. */
  const xemLop = can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId });
  const quanLy = can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId });
  const vaiViec = quanLy ? null : laNguoiCuaKhoa(p.userId, 'khai_bac', `khai_bac:${classId}`);
  if (!xemLop && !vaiViec) requireViewClass(p, classId);
  const homNay = demoToday();
  const ids = emCuaLop(classId);
  const trang = trangThaiYThuc(ids, homNay);
  const hv = hvCua(ids);
  const laQl = duyetYThuc(p, { classId });
  const em: EmLo[] = ids.map((sid) => {
    const e = trang.get(sid)!;
    const lc = lyDoCapBac(e);
    return {
      studentId: sid, ten: hv.get(sid)?.full_name ?? '', nhom: e.nhom,
      rf: e.rf, bac: e.bac, bacNhan: e.bac > 0 ? nhanLoaiXuLy(kindCuaBac(e.bac, e.rf)) : null,
      keTiep: { nhan: nhanLoaiXuLy(e.keTiep.kind), bac: e.keTiep.bac },
      capBac: { duoc: !lc && (quanLy || vaiViec === 'phu_trach'), lyDo: lc, khai: e.khai && !e.khai.giuCho ? e.khai.bac : null, luc: e.khai ? e.khai.luc : null, thang: e.khai?.thang ?? null,
        cho: e.khai?.cho ? { id: e.khai.cho.id, bac: e.khai.cho.bac, han: e.khai.cho.han } : null },
    };
  }).sort((a, b) => soTenViet(a.ten, b.ten));
  return { classId, classCode: cls.code, canManage: quanLy, laQl, em };
}

/**
 * Khung chung của Xác nhận cấp bậc và Hoàn tác: lớp có thật, quyền xử lý Ý thức của LỚP — MỘT lần (GV khác 403 cả lô), danh sách em sạch, em đang học lớp này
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
      const bacCu = { ...(soMoc && em.khai ? { bacCu: em.khai.bac } : {}), ...(x.bacDangCo == null ? {} : { bacDangCo: Number(x.bacDangCo) }),
        ...(x.thang === undefined ? {} : docThangCu(x)) };   // Đợt 83b: chỉ khi gửi kèm tháng
      /* Tháng riêng từng em (web: em khai mới / người dùng đã chạm ô tháng) thắng tháng chung; không gửi → giữ tháng cũ của em đã khai. */
      const k = kiemKhai({
        bac: x.bac,
        thang: x.thang !== undefined ? x.thang : chung.thang ?? em.khai?.thang ?? null,
        ghiChu: chung.ghiChu || (em.khai && !em.khai.giuCho ? em.khai.ghiChu : `Xác nhận theo lớp ${c.cls.code}`),
      }, false, em);
      const truoc: BacKhai | null = em.khai ? { bac: em.khai.bac, thang: em.khai.thang, ghiChu: em.khai.ghiChu } : null;
      const nhan = k.bac > 0 ? nhanLoaiXuLy(kindCuaBac(k.bac, em.rf)) : BAC_0_NHAN;
      /* N70 (chủ SP 24/11): em ĐÃ KHAI mà người lưu không phải người duyệt (GVCN) → gửi Head duyệt từng em, bậc cũ giữ; lý do = ghi chú chung (bắt buộc). */
      if (em.khai && !c.laQl) {
        const g = guiSuaKhai(p, hv, sid, em.khai.giuCho && k.bac >= em.bac ? k : { ...k, ghiChu: chung.ghiChu }, c.homNay, bacCu);
        if (!('guiDuyet' in g)) return { nhan, truoc: null, bac: k.bac };   // N580: đang chờ Head mà chọn bậc bằng hoặc cao hơn → đã lưu ngay
        return { nhan, truoc, bac: k.bac, guiDuyet: true as const, ycId: g.yeuCauId, ...(g.ghiDe ? { ghiDe: true as const } : {}) };
      }
      if (em.khai) luuSuaKhai(p, hv, sid, k, c.homNay, bacCu);
      else {
        /* N580: khai lần đầu thấp hơn bậc đang có cũng qua Head (`luuKhai` quyết), lý do = ghi chú chung người dùng gõ. */
        const g = luuKhai(p, hv, sid, !c.laQl && k.bac < em.bac ? { ...k, ghiChu: chung.ghiChu } : k, c.homNay, c.laQl);
        if (g.guiDuyet) return { nhan, truoc, bac: k.bac, guiDuyet: true as const, ycId: g.yeuCauId };
      }
      return { nhan, truoc, bac: k.bac };
    }),
  };
}

/**
 * XOÁ dòng khai (về "chưa khai") chỉ cho lần khai của CHÍNH người bấm, trong hôm nay — gửi giả `truoc: null`
 * không xoá được bậc người khác đã khai / bậc khai từ trước (rà KHAI-BAC-LO, bảo mật).
 */
const CHI_HOM_NAY = 'Chỉ hoàn tác được lần lưu của chính bạn trong hôm nay.';
/** Trả thẻ mà lần khai đó đã đóng (`theDong`, N580), nếu có. */
function chiLanKhaiCuaMinh(p: Principal, sid: number, em: EmYThuc, homNay: string): number | null {
  const r = db().prepare(`SELECT k.*, (SELECT a.after_json FROM audit_logs a WHERE a.entity_type = 'student' AND a.entity_id = k.student_id AND a.action = 'discipline.declare_level' ORDER BY a.id DESC LIMIT 1) AS goc
    FROM y_thuc_khai_bac k WHERE k.student_id = ? AND k.chuoi_cycle_id = ?`).get(sid, em.khai?.cycleId ?? em.chuoi[0]) as any;
  /* N70: chỉ khi dòng còn như lúc khai — dòng đã qua Head duyệt / tự chốt không xoá rồi khai lại để né duyệt. Đợt 69: chỉ đổi tháng, ghi chú thì `sua_luc` giữ → so với nhật ký lúc khai. */
  const goc = JSON.parse(r?.goc ?? 'null');
  if (r?.sua_luc || (goc && (goc.bac !== r.bac || (goc.thang ?? null) !== r.thang || goc.ghiChu !== r.ghi_chu))) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
  const boi = r?.khai_boi, luc: string | null = r?.khai_luc ?? null;
  /* N66: lần lưu mới ghi giờ thật (`nowIso`) → so ngày VN với hôm nay thật; dòng cũ ghi ngày nghiệp vụ → so `homNay` như trước. */
  const homNayCuaLuc = luc && luc.length > 10 ? ngayTheoGioVN(luc) === todayInBusinessTz() : luc === homNay;
  if (!r || boi !== p.userId || !homNayCuaLuc) throw badRequest(CHI_HOM_NAY);
  return goc?.theDong ?? null;
}

/**
 * Bản TRƯỚC lần sửa bậc gần nhất, do máy chủ ghi (`discipline.declare_level_edit`.before) — chỉ khi lần ghi dòng khai cuối của em là lần sửa của
 * CHÍNH `p` và đã ra đúng bậc `sau`; null = không có lần sửa nào của `p` để hoàn tác. Nhật ký cũ (trước 25/11 chỉ có bậc; trước Đợt 69 không có mốc sửa) → null: không đoán.
 */
function banTruocCuaMinh(p: Principal, sid: number, sau: number): { bac: number; thang: string | null; ghiChu: string; cycleId: number; suaBoi: number | null; suaLuc: string | null; /** Bậc ở dòng khai sau lần sửa: chỉ đổi tháng thì khác `sau`. */ bacKhai: number } | null {
  const a = db().prepare(`SELECT actor_user_id, action, before_json, after_json, created_at FROM audit_logs WHERE entity_type = 'student' AND entity_id = ?
    AND action IN ('discipline.declare_level', 'discipline.declare_level_edit', 'discipline.declare_level_undo') ORDER BY id DESC LIMIT 1`).get(sid) as any;
  if (a?.action !== 'discipline.declare_level_edit' || a.actor_user_id !== p.userId) return null;
  const b = JSON.parse(a.before_json ?? 'null'), s = JSON.parse(a.after_json ?? 'null');
  /* PTA rà #2166: lần sửa áp từ thẻ `sua_khai_bac` (Head duyệt) không phải lần lưu lô — không hoàn tác ở lô (thẻ có Huỷ quyết định riêng). */
  if ((s?.bacDangCo ?? s?.bac) !== sau || s?.yeuCauId != null || typeof b?.bac !== 'number' || typeof b.ghiChu !== 'string' || typeof b.cycleId !== 'number' || b.suaLuc === undefined) return null;
  if (ngayTheoGioVN(a.created_at) !== todayInBusinessTz()) throw badRequest(CHI_HOM_NAY);
  return { bac: b.bac, thang: b.thang ?? null, ghiChu: b.ghiChu, cycleId: b.cycleId, suaBoi: b.suaBoi ?? null, suaLuc: b.suaLuc, bacKhai: s.bac };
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
      if (!em.khai) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
      /* Rà Hoàn tác 25/11: bậc trước lấy từ nhật ký MÁY CHỦ ghi lúc sửa (`truoc` web gửi bỏ qua) — lần ghi cuối là lần sửa của chính người bấm
         thì về bản trước đó; không thì chỉ còn đường xoá dòng vừa khai (dưới), `chiLanKhaiCuaMinh` chặn mọi trường hợp khác. Đọc + ghi cùng giao dịch. */
      const tr = tx(() => {
        const b = banTruocCuaMinh(p, sid, sau);
        if (!b) return null;
        /* N70: "về bậc trước" là SỬA bậc đã khai — chỉ người áp thẳng được (Head / Quản trị); GVCN không có lần sửa thẳng nào để hoàn tác. */
        if (!c.laQl) throw forbidden('Sửa bậc đã khai cần Head duyệt — không hoàn tác HV này.');
        luuSuaKhai(p, hv, sid, kiemKhai(b, true), c.homNay, { bacCu: b.bacKhai, cycleId: b.cycleId, hoanTac: b });
        return b;
      });
      if (tr) return { nhan: tr.bac > 0 ? nhanLoaiXuLy(kindCuaBac(tr.bac, em.rf)) : BAC_0_NHAN };
      /* Web báo "về bậc trước" mà máy chủ không có lần sửa nào của người bấm để về → không đoán, không xoá thay (lần lưu web nói tới không khớp). */
      if (x.truoc) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
      tx(() => {
        const lai = trangThaiYThuc([sid], c.homNay).get(sid)!;
        if (!lai.khai || lai.khai.bac !== sau) throw badRequest('Bậc của HV đã đổi sau lần lưu này — không hoàn tác HV này.');
        const theDong = chiLanKhaiCuaMinh(p, sid, lai, c.homNay);
        if (theDong) traTheKhaiNgay(p, sid, theDong);
        else db().prepare('DELETE FROM y_thuc_khai_bac WHERE student_id = ? AND chuoi_cycle_id = ?').run(sid, lai.khai.cycleId);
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
