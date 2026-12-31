/**
 * QTV2-QUYEN — NHẬT KÝ CHUNG của Quản trị (chủ SP 11/11, spec `2026-11-11-quan-tri-v2-design.md` mục 5.8): mọi lần đổi tài khoản, quyền, cấu hình
 * trong `audit_logs`, lọc theo MỤC (tab Quản trị) · người · khoảng ngày; 50 dòng / trang. Thay 40 dòng nhật ký + 6 câu `COUNT(*)` + đọc mọi tài khoản
 * của `/admin/overview` cũ.
 * Quyền: mục tài khoản / quyền / mở sửa lịch — chỉ Quản trị hệ thống; mục cấu hình (chương trình, chi nhánh, bảng quy đổi…) — thêm vai Quản lý (xem).
 * Đọc: lọc `entity_type IN (…)` — đi chỉ mục `idx_audit_entity`, không quét cả `audit_logs`.
 */
import { db } from '../db.ts';
import { NGUOI_NK, TEN_NK } from './audit.ts';
import { can, type Principal } from '../permissions.ts';
import { PERMISSIONS, PERMISSION_LABEL, laMaHanNhatKy, lonCuaHangMuc, nhanTabCv, nhanTruongHan, roleLabel, shortDate, tenMon } from '../../../shared/domain/index.ts';
import { badRequest, forbidden } from '../util.ts';
import { xemDuocBangQuyDoi } from './bangQuyDoi.ts';

export const MUC_NHAT_KY = ['tai-khoan', 'quyen', 'mo-sua-lich', 'chuong-trinh', 'chi-nhanh', 'band', 'han', 'hang-muc', 'case-sos'] as const;
export type MucNhatKy = (typeof MUC_NHAT_KY)[number];
/** `entity_type` mỗi mục ghi (kiểm trong mã: accounts / xoaTaiKhoan `users` + `user`, sysconfig `role` · `routes` · `programmes` · `branch`, moSuaLichTest `cai_dat`, bangQuyDoi). */
export const ENTITY_CUA_MUC: Record<MucNhatKy, string[]> = {
  'tai-khoan': ['users', 'user'], quyen: ['role'], 'mo-sua-lich': ['cai_dat'],
  'chuong-trinh': ['routes', 'programmes'], 'chi-nhanh': ['branch'], band: ['bang_quy_doi', 'cau_hinh.ky_vong_ft', 'cau_hinh.nguong_thuong'], han: ['cau_hinh.han_mac_dinh'], 'hang-muc': ['task_group'], 'case-sos': ['cau_hinh_phien_ban'],   // CAU-HINH-CASE-SOS
};
const CHI_QUAN_TRI: ReadonlySet<MucNhatKy> = new Set(['tai-khoan', 'quyen', 'mo-sua-lich']);
const TRANG = 50;

/** Tên trường hay gặp trong before / after — còn lại giữ khoá gốc. */
/** Tên trường cho người đọc; khoá thô `ma_han.truong` (dòng hạn mặc định cũ) → "Tên việc (trường)". */
const tenTruong = (k: string): string => {
  if (TEN_TRUONG[k]) return TEN_TRUONG[k];
  const [ma, truong] = k.split('.');
  return truong && laMaHanNhatKy(ma) ? nhanTruongHan(ma, truong) : k;
};
const TEN_TRUONG: Record<string, string> = {
  name: 'Tên', fullName: 'Họ tên', email: 'Email', phone: 'Số điện thoại', title: 'Chức danh', diaChi: 'Địa chỉ', soDienThoai: 'Số điện thoại',
  status: 'Trạng thái', weeks: 'Số tuần', scoringMode: 'Cách chấm', nguongDat: 'Đạt từ', lapMoiTuan: 'Mốc Test', bai: 'Bài Test', tenLap: 'Tên bài lặp', apCho: 'Áp cho', baoCaoPhTu: 'Báo cáo PH từ', lichMt: 'Lịch MT', roles: 'Vai trò', skills: 'Kỹ năng',
  granted: 'Có quyền', permission: 'Quyền', bat: 'Mở', scoring: 'Cách chấm', trangThai: 'Trạng thái', soNguoiAnhHuong: 'Số tài khoản ảnh hưởng',
  /* K8-03 (rà 16/12): khoá còn lộ thô trên Nhật ký chung. */
  them: 'Cấp thêm', bot: 'Gỡ', quyenRieng: 'Quyền cấp riêng', lyDo: 'Lý do', mon: 'Môn', vai: 'Vai trò', chuyen: 'Việc đã chuyển', chuyenMoi: 'Việc đã chuyển',
  traLai: 'Việc trả lại', giu: 'Việc giữ người mới', lopDangChay: 'Lớp đang học', luotDoi: 'Bài Test đổi môn', luotGiu: 'Bài giữ bộ môn cũ', lopChonLaiGv: 'Lớp cần chọn lại GV',
};
/**
 * K8-03: chỉ hiện trường có tên cho người đọc — khoá trong `TEN_TRUONG`, khoá hạn mặc định, hoặc khoá đã là chữ (có dấu cách / dấu tiếng Việt, vd "L 10",
 * "Thay đổi"). Khoá máy (`note`, `truoc`, `roleIds`, `nhatKyId`, `_nguon`…) không hiện — `note` đã được `chuanHoa` đổi sang trường thật.
 */
const hienDuoc = (k: string) => !!TEN_TRUONG[k] || /[\s\u00C0-\u1EF9]/.test(k) || (k.includes('.') && laMaHanNhatKy(k.split('.')[0]));
const quyenDoc = (x: string) => { const [k, cn] = x.split('@'); return `${PERMISSION_LABEL[k] ?? k}${cn ? ` · ${cn === '*' ? 'toàn hệ thống' : cn}` : ''}`; };
/** "scheduler:MB/UB · teacher:toàn hệ thống" (ô `note` của lần đổi vai) → danh sách vai như `before.roles`. */
const vaiTuNote = (n: string) => (n === 'gỡ hết vai' ? [] : n.split(' · ').map((x) => { const [role, cn = ''] = x.split(':'); return { role, branches: cn === 'toàn hệ thống' ? [] : cn.split('/').filter(Boolean) }; }));
/**
 * K8-03: giá trị mảng / đối tượng → chữ đọc được (không JSON): vai · chi nhánh, quyền · chi nhánh, kỹ năng, môn, số việc đã chuyển. Mảng rỗng = trống.
 */
function chuDoc(k: string, v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (Array.isArray(v)) {
    if (!v.length) return null;
    if (k === 'roles') return v.map((r: any) => `${roleLabel(r.role)} · ${r.branches?.length ? r.branches.join(', ') : 'toàn hệ thống'}`).join('; ');
    if (k === 'them' || k === 'bot' || k === 'quyenRieng') return v.map((x) => quyenDoc(String(x))).join('; ');
    if (k === 'skills' || k === 'mon') return v.map((x) => tenMon(null, String(x))).join(', ');
    return v.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ');
  }
  if (k === 'lichMt' && typeof v === 'string' && /^\[[\d,\s]*\]$/.test(v)) { const ds = JSON.parse(v) as number[]; return ds.length ? `tuần ${ds.join(', ')}` : null; }
  if ((k === 'chuyen' || k === 'chuyenMoi') && typeof v === 'object') {
    const c = v as Record<string, number>;
    const ds = [c.soCase && `${c.soCase} Case`, c.soPa && `${c.soPa} PA`, c.soTinHieu && `${c.soTinHieu} Case chờ xác nhận nguyên nhân`, c.soXuLy && `${c.soXuLy} lần xử lý`, c.soBaoPh && `${c.soBaoPh} việc Trao đổi với PH`].filter(Boolean);
    return ds.length ? ds.join(' · ') : null;
  }
  return typeof v === 'object' ? JSON.stringify(v) : String(v);
}
/** Lần đổi vai / kỹ năng ghi phần SAU vào `note` — đưa về cùng khoá với phần TRƯỚC để thành một dòng "Vai trò: cũ → mới". */
function chuanHoa(action: string, sau: Record<string, unknown>): Record<string, unknown> {
  const n = typeof sau.note === 'string' ? sau.note : null;
  if (n === null) return sau;
  if ((action === 'user_roles_set' || action === 'user_created') && !('roles' in sau)) return { ...sau, roles: vaiTuNote(n) };
  if (action === 'user_approved') { const m = /^Vai (\S+) · (.*)$/.exec(n); if (m) return { ...sau, roles: [{ role: m[1], branches: m[2].split(', ').filter(Boolean) }] }; }
  if (action === 'user_skills_set' && !('skills' in sau)) return { ...sau, skills: n === 'bỏ hết kỹ năng' ? [] : n.split(', ') };
  if (action === 'user_declined' && !('lyDo' in sau)) return { ...sau, lyDo: n };
  if (action === 'user_permissions_set' && !('them' in sau)) return { ...sau, quyenRieng: n === 'gỡ hết quyền riêng' ? [] : n.split(' · ').map((x) => x.replace(' (toàn hệ thống)', '@*')) };
  return sau;
}
/**
 * GD-17 (PTA rà #1675): GIÁ TRỊ cho người đọc — cùng chữ với ô ở trang (một tên một khái niệm): Đạt từ 0.65 → "65 %"; trạng thái chương trình
 * active / inactive → "Còn dùng: Có / Không"; Mở sửa lịch Test true / false → "Có / Không"; cách chấm ratio / band → "Đúng / tổng" / "Band IELTS"; số tuần → "n tuần".
 */
const LA_CHUONG_TRINH = new Set(['programmes', 'routes']);
const tenTruongCua = (k: string, entity: string): string => (k === 'status' && LA_CHUONG_TRINH.has(entity) ? 'Còn dùng' : tenTruong(k));
export function giaTriDoc(k: string, v: string | null, entity: string): string | null {
  if (v === null) return null;
  if (k === 'nguongDat' && Number(v) === 0) return null;   // Đợt 50a: không có Test thì không có Đạt từ
  if (k === 'lapMoiTuan' && v === '0') return 'Không có Test';
  if (k === 'mon' && v === 'Tổng hợp' && LA_CHUONG_TRINH.has(entity)) return 'Không chia môn';   // cùng chữ với bảng Chương trình
  if (k === 'baoCaoPhTu') return shortDate(v);
  if (k === 'nguongDat') { const n = Number(v); return Number.isFinite(n) ? `${Math.round(n <= 1 ? n * 100 : n)}\u00a0%` : v; }
  if (k === 'status' && LA_CHUONG_TRINH.has(entity)) return v === 'active' ? 'Có' : v === 'inactive' ? 'Không' : v;
  if (k === 'bat') return v === 'true' ? 'Có' : v === 'false' ? 'Không' : v;
  if (k === 'scoring' || k === 'scoringMode') return v === 'ratio' ? 'Đúng / tổng' : v === 'band' ? 'Band IELTS' : v;
  if (k === 'lapMoiTuan') return /^\d+$/.test(v) ? `Checkpoint cách ${v} tuần` : v;
  if (k === 'weeks') return /^\d+$/.test(v) ? `${v} tuần` : v;
  return v;
}
/** Quyền vai ghi before = 'có' / 'không' (chuỗi) — đặt cùng khoá với `after.trangThai` để so được. */
const docJson = (s: string | null): Record<string, unknown> => { try { const v = s ? JSON.parse(s) : {}; return v && typeof v === 'object' && !Array.isArray(v) ? v : { trangThai: v }; } catch { return {}; } };

/** N427: hạng mục công việc — thêm vào hạng mục lớn nào · tên cũ → mới (web đọc thành câu "Thêm X vào Vận hành"). */
const truongHangMuc = (viec: string, truoc: Record<string, any>, sau: Record<string, any>): DongNhatKy['truong'] =>
  viec === 'task_group.create' ? [{ ten: 'Vào', cu: null, moi: nhanTabCv(lonCuaHangMuc(sau.hangMuc)) }]
    : viec === 'task_group.rename' ? [{ ten: 'Tên', cu: truoc.ten ?? null, moi: sau.ten ?? null }] : [];

export type DongNhatKy = { id: number; luc: string; nguoi: string; muc: MucNhatKy; viec: string; doiTuong: string | null; truong: { ten: string; cu: string | null; moi: string | null }[] };

/** `gioiHan` (1–8): cột Nhật ký của một tab — chỉ đọc đúng n dòng, không trang tiếp, không đọc danh sách người. */
export function nhatKyQuanTri(p: Principal, q: { muc?: string | null; nguoi?: number | null; tu?: string | null; den?: string | null; tiep?: number | null; gioiHan?: number | null }) {
  const laQt = can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true });
  if (!laQt && !xemDuocBangQuyDoi(p)) throw forbidden('Chỉ Quản trị hệ thống và Head xem được nhật ký cấu hình.');
  if (q.muc && !(MUC_NHAT_KY as readonly string[]).includes(q.muc)) throw badRequest('Mục nhật ký không hợp lệ.');
  const muc = q.muc as MucNhatKy | undefined;
  if (muc && CHI_QUAN_TRI.has(muc) && !laQt) throw forbidden('Chỉ Quản trị hệ thống xem được nhật ký tài khoản và quyền.');
  const ngay = /^\d{4}-\d{2}-\d{2}$/;
  if ((q.tu && !ngay.test(q.tu)) || (q.den && !ngay.test(q.den))) throw badRequest('Ngày lọc phải dạng YYYY-MM-DD.');
  const gioiHan = q.gioiHan ? Math.min(8, Math.max(1, Math.trunc(q.gioiHan))) : null;
  const cacMuc = muc ? [muc] : MUC_NHAT_KY.filter((m) => laQt || !CHI_QUAN_TRI.has(m));
  const loai = cacMuc.flatMap((m) => ENTITY_CUA_MUC[m]);
  const mucCua = new Map(cacMuc.flatMap((m) => ENTITY_CUA_MUC[m].map((e) => [e, m] as const)));
  const where = [`a.entity_type IN (${loai.map(() => '?').join(',')})`];
  const ts: unknown[] = [...loai];
  if (q.nguoi) { where.push('a.actor_user_id = ?'); ts.push(q.nguoi); }
  if (q.tu) { where.push('a.created_at >= ?'); ts.push(q.tu); }
  if (q.den) { where.push('a.created_at < ?'); ts.push(`${q.den}T99`); }   // hết ngày `den` (ISO so chuỗi)
  if (q.tiep) { where.push('a.id < ?'); ts.push(q.tiep); }
  const rows = db().prepare(
    `SELECT a.id, a.action, a.entity_type, a.entity_label, a.before_json, a.after_json, a.created_at, ${TEN_NK} AS ten
       FROM audit_logs a LEFT JOIN users u ON u.id = ${NGUOI_NK} WHERE ${where.join(' AND ')} ORDER BY a.id DESC LIMIT ${gioiHan ?? TRANG + 1}`,
  ).all(...ts) as any[];
  const dong: DongNhatKy[] = rows.slice(0, TRANG).map((r) => {
    const truoc = docJson(r.before_json); const sau = chuanHoa(r.action, docJson(r.after_json));
    const truong = r.entity_type === 'task_group' ? truongHangMuc(r.action, truoc, sau) : [...new Set([...Object.keys(truoc), ...Object.keys(sau)])].filter((k) => hienDuoc(k) && chuDoc(k, truoc[k]) !== chuDoc(k, sau[k]))
      .map((k) => ({ ten: tenTruongCua(k, r.entity_type), cu: giaTriDoc(k, chuDoc(k, truoc[k]), r.entity_type), moi: giaTriDoc(k, chuDoc(k, sau[k]), r.entity_type) })).filter((x) => x.cu !== null || x.moi !== null);
    /* Hạn mặc định: tên việc đã nằm trong "Sửa hạn mặc định" — bỏ "· Hạn mặc định" lặp. */
    const doiTuong = r.entity_type.startsWith('cau_hinh.') ? null : r.entity_label ?? null;   // tên mục đã nằm trong việc ("Sửa hạn mặc định")
    return { id: r.id, luc: r.created_at, nguoi: r.ten ?? 'Hệ thống', muc: mucCua.get(r.entity_type)!, viec: r.action, doiTuong, truong };
  });
  /* Ô lọc "Người": ai đã từng đổi trong các mục này — chỉ trang đầu (web dùng danh sách của trang đầu). */
  const nguoi = q.tiep || gioiHan ? [] : db().prepare(
    `SELECT DISTINCT u.id, u.full_name AS ten FROM audit_logs a JOIN users u ON u.id = a.actor_user_id
      WHERE a.entity_type IN (${loai.map(() => '?').join(',')}) ORDER BY u.full_name`,
  ).all(...loai) as { id: number; ten: string }[];
  return { dong, tiep: !gioiHan && rows.length > TRANG ? dong[dong.length - 1].id : null, nguoi, muc: cacMuc };
}

/** Đơn vị báo cáo (chỉ xem, tab Chi nhánh — chuyển từ `/admin/overview` cũ): một câu. */
export function donViBaoCao(p: Principal) {
  if (!can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }) && !xemDuocBangQuyDoi(p)) throw forbidden('Chỉ Quản trị hệ thống và Head xem được đơn vị báo cáo.');
  return db().prepare("SELECT id, name, kind FROM reporting_units WHERE status = 'active' ORDER BY seq").all() as { id: number; name: string; kind: string }[];
}
