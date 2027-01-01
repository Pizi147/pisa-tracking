import { db } from '../db.ts';
import { can, vaiPhVoiEm, xemGhiChuHv, type Principal } from '../permissions.ts';
import { badRequest, forbidden, notFound } from '../util.ts';
import { NHAN_SAU_THI, coONhapLienHe, kyThiCuaChuongTrinh, nhanHanhDongNhatKy, PERMISSIONS, STUDENT_STATUS_LABEL, tuanLich, chuMon, chuTargetKck, tachKck, type LuaChonSauThi, tenRoute } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { fmtBand, ngayNgan } from '../../../shared/domain/display.ts';
import { NGUOI_NK, TEN_NK } from '../platform/audit.ts';

/**
 * OV-13j — LỊCH SỬ SỬA THÔNG TIN HỌC VIÊN (chủ SP 15/10): ai sửa gì, cũ → mới. Đọc `audit_logs` của em (entity `student`) và các lộ trình của em
 * (`learning_cycle`), so từng TRƯỜNG đã biết giữa `before_json` / `after_json` (dòng cũ ghi cả hàng, dòng mới chỉ trường đổi — cùng cách so).
 * Các dòng của MỘT lần lưu (cùng người, cùng nguồn, ≤ 5 giây, việc `GOP`) gộp MỘT khối (Sửa thông tin gửi hồ sơ + lộ trình; Sửa cả lớp một em nhiều bảng).
 * OV-13o: hai lần sửa liền nhau (cùng việc, ≤ 5 giây) cũng một khối — trường đổi hai lần lấy cũ của lần đầu, mới của lần sau.
 */

export type LoaiLichSu = 'thong-tin' | 'target' | 'trang-thai';
type Kieu = 'chu' | 'ngay' | 'thang' | 'band' | 'co' | 'trangThai' | 'nguoi' | 'chiNhanh' | 'tuan' | 'lop' | 'buocTiep' | 'tuanNgay' | 'ketLuan';

/** Trường hiện được: tên cột (camelCase trong nhật ký đổi về snake_case) → [tên hiển thị, nhóm lọc, kiểu giá trị]. Thứ tự = thứ tự hiện. */
const TRUONG: Record<string, [string, LoaiLichSu, Kieu]> = {
  full_name: ['Họ tên', 'thong-tin', 'chu'],
  dob: ['Ngày sinh', 'thong-tin', 'ngay'],
  email: ['Email', 'thong-tin', 'chu'],
  phone: ['SĐT', 'thong-tin', 'chu'],
  parent_name: ['Phụ huynh', 'thong-tin', 'chu'],
  parent_relation: ['Quan hệ', 'thong-tin', 'chu'],
  parent_phone: ['SĐT phụ huynh', 'thong-tin', 'chu'],
  consultant_user_id: ['TVV', 'thong-tin', 'nguoi'],
  consultant_name: ['Tư vấn viên', 'thong-tin', 'chu'],
  branch_id: ['Chi nhánh', 'thong-tin', 'chiNhanh'],
  note: ['Ghi chú', 'thong-tin', 'chu'],
  baseline_score: ['Điểm đầu vào', 'thong-tin', 'band'],
  baseline_listening: ['Đầu vào L', 'thong-tin', 'band'],
  baseline_reading: ['Đầu vào R', 'thong-tin', 'band'],
  baseline_writing: ['Đầu vào W', 'thong-tin', 'band'],
  baseline_speaking: ['Đầu vào S', 'thong-tin', 'band'],
  baseline_writing1: ['Đầu vào W1', 'thong-tin', 'band'],   // F09 / N144
  baseline_writing2: ['Đầu vào W2', 'thong-tin', 'band'],
  baseline_grammar: ['Đầu vào Grammar', 'thong-tin', 'chu'],
  /* P8 (N13): môn đăng ký — nhật ký `cycle.mon_dang_ky` ghi sẵn chữ "Đủ môn" / "L · R · W2 · S". */
  mon_dang_ky: ['Môn học', 'thong-tin', 'chu'],
  class_id: ['Lớp', 'target', 'lop'],
  route: ['Lộ trình', 'target', 'chu'],
  target_score: ['Target', 'target', 'band'],
  khong_cam_ket: ['KCK', 'target', 'co'],
  exam_period_id: ['Dự kiến thi', 'target', 'tuan'],
  exam_month: ['Dự kiến thi', 'target', 'thang'],
  exam_date: ['Ngày thi', 'target', 'ngay'],
  start_period_id: ['Tuần bắt đầu LT', 'target', 'tuan'],
  status: ['Trạng thái', 'trang-thai', 'trangThai'],
  archived_at: ['Lưu trữ', 'trang-thai', 'ngay'],
  /* OV-13m: Bước tiếp sau thi (`cycle.buoc_tiep`). */
  buoc_tiep: ['Bước tiếp', 'trang-thai', 'buocTiep'],
  buoc_tiep_hen: ['Hẹn bắt đầu', 'trang-thai', 'tuanNgay'],
  /* Đợt 62h: các ô của Bước tiếp, so với lần ghi liền trước (`oBuocTiep`) — nhật ký không có khoá tên này. */
  bt_lop: ['Lớp', 'target', 'chu'], bt_route: ['Lộ trình', 'target', 'chu'], bt_mon: ['Môn học', 'target', 'chu'], bt_target: ['Target', 'target', 'chu'],
  bt_so_mt: ['Số lượng MT', 'target', 'chu'], bt_thi: ['Thi tiếp', 'target', 'chu'], bt_ngay: ['Ngày', 'trang-thai', 'chu'], bt_ly_do: ['Lý do', 'trang-thai', 'chu'],
  /* OV-13q: Gia hạn / Bỏ gia hạn sau thi. */
  han_sau_thi: ['Hạn sau thi', 'trang-thai', 'ngay'],
  /* OV-15g: Lịch thi (OV-15f, nhật ký `lich_thi.luu`) — kết luận họp, tháng, ghi chú. */
  ket_luan: ['Kết luận lịch thi', 'target', 'ketLuan'],
  thang: ['Tháng thi', 'target', 'thang'],
  ghi_chu: ['Ghi chú lịch Test', 'target', 'chu'],
};
const KET_LUAN: Record<string, string> = { 'giu-thang': 'Giữ tháng', 'chot-ngay': 'Chốt ngày', 'chuyen-thang': 'Chuyển tháng', 'can-xac-nhan': 'Chưa kết luận' };
const THU_TU = Object.keys(TRUONG);
const BIET_DANH: Record<string, string> = { target: 'target_score', targetScore: 'target_score' };
const cot = (k: string) => BIET_DANH[k] ?? k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

/** Việc được đọc. Nhật ký `learning_cycle` của lộ trình (cycle.status…) dùng `status` khác nghĩa — chỉ đọc trường của các việc dưới đây. */
const HANH_DONG = ['student.create', 'student.update', 'student.status', 'student.rejoin', 'student.rejoin_undo', 'student.finish_undo', 'student.pause_undo', 'student.resume_undo',
  'student.status_hoan_tac', 'student.rejoin_hoan_tac', 'student.transfer_hoan_tac', 'student.resume_undo_td', 'student.finish_undo_td',
  'student.archive', 'student.unarchive', 'student.transfer', 'cycle.create', 'cycle.update', 'cycle.target.revise', 'cycle.baseline.set', 'cycle.baseline.clear', 'cycle.buoc_tiep', 'cycle.han_sau_thi', 'lich_thi.luu', 'cycle.mon_dang_ky'];
/** Việc tự nói nguồn (chữ của Nhật ký Quản trị); sửa thường thì không ghi nguồn. */
const CO_NGUON = new Set(['student.rejoin', 'student.rejoin_undo', 'student.finish_undo', 'student.pause_undo', 'student.resume_undo', 'student.resume_undo_td', 'student.finish_undo_td', 'student.transfer', 'cycle.create']);
const BO_QUA_CYCLE = new Set(['status']);   // trạng thái lộ trình ≠ trạng thái học của em
const CUA_LICH_THI = new Set(['ket_luan', 'thang', 'ghi_chu']);   // chỉ đọc ở nhật ký `lich_thi` — việc khác có thể dùng cùng tên khoá
/** Việc của MỘT lần lưu form (hồ sơ + lộ trình + Target + đầu vào) — chỉ những việc này gộp; Tạm dừng rồi Quay lại học là hai khối. */
const GOP = new Set(['student.update', 'cycle.update', 'cycle.target.revise', 'cycle.baseline.set', 'cycle.baseline.clear', 'lich_thi.luu', 'cycle.mon_dang_ky']);   // OV-15g: Chốt ngày = lịch thi + ngày thi

export type DongLichSu = { id: number; luc: string; nguoi: string; nguon: string | null; truong: { ten: string; cu: string | null; moi: string | null; heThong?: true }[] };

const TRANG = 20;
const LO = 60;

export function lichSuSua(p: Principal, studentId: number, q: { loai?: string; truoc?: number | null }): { dong: DongLichSu[]; tiep: number | null } {
  const conn = db();
  if (!conn.prepare('SELECT 1 FROM students WHERE id = ?').get(studentId)) throw notFound('Không tìm thấy học viên');
  if (!xemLichSuHv(p, studentId)) throw forbidden('Chỉ Head, GVCN, Tư vấn viên và CX của HV xem được lịch sử sửa.');
  const anPh = !xemPhCuaEm(p, studentId);   // PR-27 A1: GVCN xem lịch sử nhưng không xem PH
  const anGhiChu = !xemGhiChuHv(p, studentId);   // N412 a7
  const loai = q.loai || null;
  if (loai && !['thong-tin', 'target', 'trang-thai'].includes(loai)) throw badRequest('Bộ lọc không hợp lệ.');

  const ph = HANH_DONG.map(() => '?').join(',');
  const cau = conn.prepare(
    `SELECT a.id, a.action, a.entity_type et, a.before_json b, a.after_json f, a.created_at luc, a.actor_user_id uid, ${TEN_NK} ten, ${COT_BT_TRUOC} bt,
            (SELECT CASE WHEN x.route IS NULL THEN x.programme_code END FROM learning_cycles x WHERE a.entity_type IN ('learning_cycle', 'lich_thi') AND x.id = a.entity_id) ct
       FROM audit_logs a LEFT JOIN users u ON u.id = ${NGUOI_NK}
      WHERE a.action IN (${ph}) AND a.id < ?
        AND ((a.entity_type = 'student' AND a.entity_id = ?)
          OR (a.entity_type IN ('learning_cycle', 'lich_thi') AND a.entity_id IN (SELECT id FROM learning_cycles WHERE student_id = ?)))
      ORDER BY a.id DESC LIMIT ?`,
  );

  type Tho = { id: number; luc: string; uid: number | null; nguoi: string; nguon: string | null; hd: Set<string>; doi: Map<string, [unknown, unknown]>; ct: string | null; luot: string | null };
  const khoi: Tho[] = [];
  let truoc = q.truoc ?? Number.MAX_SAFE_INTEGER;
  let conNua = true;
  /* Lọc theo nhóm có thể để trống cả lô — đọc tiếp tối đa 4 lô cho đủ một trang. */
  for (let vong = 0; vong < 4 && conNua && khoi.length <= TRANG; vong += 1) {
    const rows = cau.all(...HANH_DONG, truoc, studentId, studentId, LO) as any[];
    conNua = rows.length === LO;
    if (rows.length) truoc = rows[rows.length - 1].id;
    for (const r of rows) {
      const f = docJson(r.f);
      const doi = doiCuaDong(r, f, loai);
      if (!doi.size) continue;
      const nguon = viecHen(f) ?? (typeof f._nguon === 'string' ? f._nguon : null) ?? (CO_NGUON.has(r.action) ? nhanHanhDongNhatKy(r.action) : null);
      const tr = khoi[khoi.length - 1], luot = luotCuaHen(f);
      /* Sắp mới → cũ: dòng này CŨ hơn khối trước — giá trị cũ của nó là "cũ" của cả khối. Đợt 62h: một lượt thi hành hẹn = một khối, mọi việc. */
      if (tr && tr.luot === luot && (luot || (tr.uid === r.uid && tr.nguon === nguon && Math.abs(Date.parse(tr.luc) - Date.parse(r.luc)) <= 5000
        && GOP.has(r.action) && [...tr.hd].every((x) => GOP.has(x))))) {
        for (const [c, [cu, moi]] of doi) tr.doi.set(c, [cu, tr.doi.has(c) ? tr.doi.get(c)![1] : moi]);   // mới nhất là "trống" cũng phải giữ
        tr.id = r.id; tr.hd.add(r.action); tr.ct ??= ctCua(r, f);
      } else khoi.push({ id: r.id, luc: r.luc, uid: r.uid, nguoi: r.ten ?? 'Hệ thống', nguon, hd: new Set([r.action]), doi, ct: ctCua(r, f), luot });
    }
  }
  /* Còn dòng chưa đọc → khối cuối có thể nối tiếp ở trang sau: bỏ, đọc lại từ đó (con trỏ = id nhỏ nhất đã giữ). */
  if (conNua && khoi.length > 1) khoi.pop();
  const trang = khoi.slice(0, TRANG);
  const tiep = conNua || khoi.length > TRANG ? trang[trang.length - 1]?.id ?? truoc : null;

  const ten = tenTheoLo(trang);
  const dong = trang.map((k) => ({
    id: k.id, luc: k.luc, nguoi: k.nguoi, nguon: k.nguon,
    truong: [...k.doi].sort((x, y) => THU_TU.indexOf(x[0]) - THU_TU.indexOf(y[0]))
      .map(([c, [cu, moi]]) => ({ ten: TRUONG[c][0], cu: hien(c, cu, ten, k.ct), moi: hien(c, moi, ten, k.ct), ...(c.startsWith('bt_') && c !== 'bt_ly_do' ? { heThong: true as const } : {}) }))
      .flatMap(gopDuKienThi).filter((x) => x.cu !== x.moi && !(anPh && TEN_TRUONG_PH.has(x.ten)) && !(anGhiChu && x.ten === TEN_GHI_CHU))
      .filter((x, i, ds) => ds.findIndex((y) => y.ten === x.ten) === i),
  })).filter((d) => d.truong.length);
  return { dong, tiep };
}

/** N412 a7: Ghi chú của HV — chỉ người qua `xemGhiChuHv` thấy trong lịch sử. */
export const TEN_GHI_CHU = TRUONG.note[0];
/** PR-27 A1: trường PH trong lịch sử sửa (tên hiện) + ai xem được — cùng luật `locLienHe` (`coONhapLienHe` theo vai ở chi nhánh em). */
export const TEN_TRUONG_PH: ReadonlySet<string> = new Set(['parent_name', 'parent_relation', 'parent_phone'].map((c) => TRUONG[c][0]));
export const xemPhCuaEm = (p: Principal, studentId: number): boolean => coONhapLienHe(vaiPhVoiEm(p, studentId));

/** Cùng cờ `viewer.coTheSuaThongTin` của hồ sơ: QL / QT / GVCN lớp đang học (`student.edit`) · TVV / CX / Admin (`student.edit_info`), đúng phạm vi. GVBM → không.
 *  OV-15i1: một cổng cho mọi lịch sử của em (hồ sơ + thi thật / Bước tiếp / Gia hạn — `lichSu.ts`). */
export function xemLichSuHv(p: Principal, studentId: number): boolean {
  return can(p, PERMISSIONS.STUDENT_VIEW, { studentId })
    && (can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId }));
}

/** Đợt 79c: Dự kiến thi nằm ở hai cột (tuần, hoặc tháng khi chưa có ngày) mà là một ô trên màn: một dòng, mỗi đầu lấy cột có giá trị ("03/2027 → W3 MAR 2027"). */
const gopDuKienThi = <D extends { ten: string; cu: string | null; moi: string | null }>(x: D, i: number, ds: readonly D[]): D[] => {
  if (x.ten !== TRUONG.exam_month[0]) return [x];
  const cung = ds.filter((y) => y.ten === x.ten), dau = (k: 'cu' | 'moi') => cung.find((y) => y[k] !== null)?.[k] ?? null;
  return cung[0] === x ? [{ ...x, cu: dau('cu'), moi: dau('moi') }] : [];
};
/** Trường đã biết đổi trong MỘT dòng nhật ký (dòng cũ ghi cả hàng, dòng mới chỉ trường đổi — cùng cách so). */
function doiCuaDong(r: { action: string; et: string; b: string | null; bt?: string | null }, f: Record<string, any>, loai: string | null): Map<string, [unknown, unknown]> {
  const b = docJson(r.b);
  const doi = new Map<string, [unknown, unknown]>();
  for (const k of new Set([...Object.keys(b), ...Object.keys(f)])) {
    const c = cot(k);
    if (!TRUONG[c] || (r.et === 'learning_cycle' && BO_QUA_CYCLE.has(c)) || (r.et === 'lich_thi') !== CUA_LICH_THI.has(c)) continue;
    if (loai && TRUONG[c][1] !== loai) continue;
    if (c === 'buoc_tiep' && r.action !== 'cycle.buoc_tiep') continue;   // Đợt 62h: `student.status` ghi cờ `buocTiep: true`, không phải lựa chọn
    if (!(k in f) && r.action !== 'student.create') continue;   // trường chỉ có ở `before` (vd ghi danh giữ) — không phải đổi
    doi.set(c, c === 'route' ? [tenRoute(b), tenRoute(f)] : [b[k] ?? null, f[k] ?? null]);   // N381: "Khác" → tên đã đặt
  }
  /* Đợt 62h: học lại luôn bỏ lưu trữ mà nhật ký không ghi. Trong khối của một lượt hẹn (kết thúc rồi học lại ngay) phải bù, không thì khối ghi HV bị lưu trữ. */
  if (r.action === 'student.rejoin' && viecHen(f) && b.archivedAt && (!loai || TRUONG.archived_at[1] === loai)) doi.set('archived_at', [b.archivedAt, null]);
  if (r.action === 'cycle.buoc_tiep') for (const [c, v] of oBuocTiep(f, r.bt ?? null)) if (!loai || TRUONG[c][1] === loai) doi.set(c, v);
  return doi;
}

/**
 * OV-15i1 (C22 "lô = một lần lưu"): MỘT lần Sửa cả lớp — các dòng nhật ký của em nằm giữa hai id (`tu`, `den`) vì lô ghi trong một giao dịch.
 * Trả từng trường "cũ → mới" gắn tên em (`doiTuong`) và `sid` (em — kể cả em đã xoá; null = không suy được em) để nơi gọi kiểm quyền theo em.
 * Em đổi một trường hai lần lấy cũ của lần đầu, mới của lần sau. Em đã xoá: mỗi em một khối "Học viên đã xoá · n" (không dồn chung). Một câu cho cả lô.
 */
export function truongSuaCaLop(tu: number, den: number): { ten: string; cu: string | null; moi: string | null; doiTuong: string; sid: number | null; khoa: string }[] {
  const rows = db().prepare(
    `SELECT a.action, a.entity_type et, a.entity_id eid, a.before_json b, a.after_json f, COALESCE(s.id, lc.student_id) sid, COALESCE(s.full_name, s2.full_name) hv,
            (SELECT CASE WHEN x.route IS NULL THEN x.programme_code END FROM learning_cycles x WHERE a.entity_type IN ('learning_cycle', 'lich_thi') AND x.id = a.entity_id) ct
       FROM audit_logs a LEFT JOIN students s ON a.entity_type = 'student' AND s.id = a.entity_id
       LEFT JOIN learning_cycles lc ON a.entity_type IN ('learning_cycle', 'lich_thi') AND lc.id = a.entity_id LEFT JOIN students s2 ON s2.id = lc.student_id
      WHERE a.id > ? AND a.id < ? AND a.action IN (${HANH_DONG.map(() => '?').join(',')}) ORDER BY a.id`,
  ).all(tu, den, ...HANH_DONG) as any[];
  const theoEm = new Map<string, { hv: string | null; sid: number | null; doi: Map<string, [unknown, unknown]>; ct: string | null }>();
  for (const r of rows) {
    /* Em đã xoá: không còn hàng `students` — khoá theo đối tượng của dòng nhật ký (em = id em ở dòng `student`). */
    const sid: number | null = r.sid ?? (r.et === 'student' ? r.eid : null);
    const khoa = sid !== null ? `s${sid}` : `${r.et}:${r.eid}`;
    const em = theoEm.get(khoa) ?? { hv: r.hv ?? null, sid, doi: new Map(), ct: null };
    em.ct ??= ctCua(r, docJson(r.f));
    theoEm.set(khoa, em);
    for (const [c, [cu, moi]] of doiCuaDong(r, docJson(r.f), null)) em.doi.set(c, [em.doi.has(c) ? em.doi.get(c)![0] : cu, moi]);
  }
  const ten = tenTheoLo([...theoEm.values()]);
  let daXoa = 0;
  return [...theoEm].flatMap(([khoa, { hv, sid, doi, ct }]) => {
    const doiTuong = hv ?? `Học viên đã xoá · ${(daXoa += 1)}`;
    return [...doi].sort((x, y) => THU_TU.indexOf(x[0]) - THU_TU.indexOf(y[0]))
      .map(([c, [cu, moi]]) => ({ ten: TRUONG[c][0], cu: hien(c, cu, ten, ct), moi: hien(c, moi, ten, ct), doiTuong, sid, khoa }))
      .flatMap(gopDuKienThi).filter((x) => x.cu !== x.moi).filter((x, i, ds) => ds.findIndex((y) => y.ten === x.ten) === i);
  });
}

/**
 * Đợt 62h: các ô của Bước tiếp mà lần ghi này đổi, so với lần ghi LIỀN TRƯỚC của cùng lộ trình (`COT_BT_TRUOC`, cùng câu đọc). Đọc được cả dòng ghi trước đợt này: mỗi lần
 * chọn vốn đã lưu đủ lựa chọn (`vao`). Lộ trình mới / Học tiếp: chỉ khi đang HẸN (áp ngay thì lớp, môn, Target… đã có dòng nhật ký riêng). Tạm dừng / Kết thúc: Ngày, Lý do.
 */
export const COT_BT_TRUOC = `CASE WHEN a.action = 'cycle.buoc_tiep' THEN (SELECT json_extract(t.after_json, '$.vao', '$.lopMoiCode') FROM audit_logs t
  WHERE t.entity_type = 'learning_cycle' AND t.action = 'cycle.buoc_tiep' AND t.entity_id = a.entity_id AND t.id < a.id AND json_type(t.after_json, '$.buocTiep') IS NOT NULL ORDER BY t.id DESC LIMIT 1) END`;
export const TEN_O_BT = (k: string): string => TRUONG[k][0];
const GIU = 'Giữ như cũ';
const O_BT = ['bt_lop', 'bt_route', 'bt_mon', 'bt_target', 'bt_so_mt', 'bt_thi', 'bt_ngay', 'bt_ly_do'] as const;
export function oBuocTiep(f: Record<string, any>, truoc: string | null): Map<string, [string | null, string | null]> {
  const doi = new Map<string, [string | null, string | null]>();
  const dung = (v: any) => v?.chon === 'tam_dung' || v?.chon === 'ket_thuc';
  if (!f.buocTiep || !f.vao || (!dung(f.vao) && !f.buocTiepHen)) return doi;
  let cu: any = null, lopCu: string | null = null;
  try { [cu, lopCu] = JSON.parse(truoc ?? '[null,null]'); } catch { /* dòng cũ hỏng → coi như chưa có lần trước */ }
  if (cu && dung(cu) !== dung(f.vao)) cu = null;   // hai nhóm ô khác nhau
  const chu = (v: any, lop: string | null | undefined): Record<(typeof O_BT)[number], string | null> => {
    const { so, kck } = tachKck(v.mucTieu);
    const mon = v.monDangKy === undefined ? GIU : (() => { try { return chuMon(v.monDangKy); } catch { return null; } })();
    return {
      bt_lop: v.lopMoiId ? lop ?? `#${v.lopMoiId}` : GIU, bt_route: v.route ? tenRoute(v) : null, bt_mon: mon,
      bt_target: v.boTarget ? 'Bỏ Target' : v.mucTieu == null ? GIU : chuTargetKck(so === '' || !Number.isFinite(Number(so)) ? null : Number(so), kck),
      bt_so_mt: v.soMt ? String(v.soMt) : null, bt_thi: v.thiTiep ? (/^\d{4}-\d{2}$/.test(v.thiTiep) ? `${v.thiTiep.slice(5)}/${v.thiTiep.slice(0, 4)}` : ngayNgan(v.thiTiep)) : null,
      bt_ngay: v.date ? ngayNgan(v.date) : null, bt_ly_do: v.lyDo ?? null,
    };
  };
  const moi = chu(f.vao, f.lopMoiCode), xua = cu && chu(cu, lopCu);
  for (const k of O_BT) {
    /* Lần chọn đầu: chỉ ô người chọn đã đặt. Học tiếp giữ lộ trình nên không có ô Lộ trình để so. */
    if (xua ? xua[k] === moi[k] || (k === 'bt_route' && !moi[k]) : !moi[k] || moi[k] === GIU || (k === 'bt_mon' && !f.vao.monDangKy)) continue;
    doi.set(k, [xua ? xua[k] : null, moi[k]]);
  }
  return doi;
}

/** Đợt 62h: việc (vd "Học tiếp") và khoá lượt của dòng do hệ thống thi hành lịch hẹn (`theoHen`, audit.ts); dòng khác → null. */
export const viecHen = (f: Record<string, any>): string | null => (Array.isArray(f._theoHen) ? f._theoHen[2] ?? null : null);
export const luotCuaHen = (f: Record<string, any>): string | null => (Array.isArray(f._theoHen) ? f._theoHen[0] ?? null : null);

function docJson(s: string | null): Record<string, any> {
  try { const v = JSON.parse(s ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}

type BangTen = Record<'nguoi' | 'chiNhanh' | 'tuan' | 'lop', Map<number, string>>;
/** Tên của mọi id trong trang — MỘT câu mỗi loại (không N+1). */
function tenTheoLo(ds: { doi: Map<string, [unknown, unknown]> }[]): BangTen {
  const can_: Record<keyof BangTen, Set<number>> = { nguoi: new Set(), chiNhanh: new Set(), tuan: new Set(), lop: new Set() };
  for (const k of ds) for (const [c, v] of k.doi) {
    const kieu = TRUONG[c][2];
    if (kieu in can_) for (const x of v) if (Number.isInteger(x)) can_[kieu as keyof BangTen].add(x as number);
  }
  const SQL: Record<keyof BangTen, string> = {
    nguoi: 'SELECT id, full_name t FROM users', chiNhanh: 'SELECT id, name t FROM branches',
    tuan: 'SELECT id, code t FROM report_periods', lop: 'SELECT id, code t FROM classes',
  };
  const out = {} as BangTen;
  for (const k of Object.keys(SQL) as (keyof BangTen)[]) {
    const ids = [...can_[k]].slice(0, 400);   // một trang ≤ 20 khối — không chạm trần tham số
    out[k] = new Map(ids.length ? (db().prepare(`${SQL[k]} WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id, r.t]) : []);
  }
  return out;
}

/** P13: thang Target của dòng — tra theo lộ trình; không tra được (lộ trình đã xoá…) thì theo `kyThi` dòng nhật ký ghi (`kyThiAudit`). */
function ctCua(r: { ct?: string | null; b: string | null }, f: Record<string, any>): string | null {
  return r.ct ?? (typeof f.kyThi === 'string' ? f.kyThi : null) ?? (typeof docJson(r.b).kyThi === 'string' ? docJson(r.b).kyThi : null);
}

/** `ct`: mã chương trình của lộ trình (lộ trình lớp thường) — KET / PET hiện Target theo thang Cambridge (số nguyên), không định dạng band. */
function hien(c: string, v: unknown, ten: BangTen, ct: string | null = null): string | null {
  const kieu = TRUONG[c][2];
  if (kieu === 'co') return v ? 'Có' : 'Không';
  if (v === null || v === undefined || v === '') return null;
  const s = String(v);
  switch (kieu) {
    case 'ngay': return /^\d{4}-\d{2}-\d{2}/.test(s) ? ngayNgan(s.slice(0, 10)) : s;
    case 'thang': return /^\d{4}-\d{2}$/.test(s) ? `${s.slice(5, 7)}/${s.slice(0, 4)}` : s;
    case 'band': return Number.isFinite(Number(v)) ? (c === 'target_score' && kyThiCuaChuongTrinh(ct) ? String(Number(v)) : fmtBand(Number(v))) : s;
    case 'trangThai': return STUDENT_STATUS_LABEL[s as keyof typeof STUDENT_STATUS_LABEL] ?? s;
    case 'buocTiep': return NHAN_SAU_THI[s as LuaChonSauThi] ?? s;
    case 'ketLuan': return KET_LUAN[s] ?? s;
    case 'tuanNgay': return tuanLich(s, demoToday());
    case 'nguoi': case 'chiNhanh': case 'tuan': case 'lop': return ten[kieu].get(Number(v)) ?? `#${s}`;
    default: return s;
  }
}
