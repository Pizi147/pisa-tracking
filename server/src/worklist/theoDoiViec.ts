/**
 * PR Theo dõi việc chấm / Báo cáo PH / Case (PTA 02/12, kiểu #2432 việc chính SOS) — khối đầu N113 có ô Theo dõi + thanh Nhật ký cho ba loại việc có luồng riêng
 * (không phải `LOAI_GIAO`): người theo dõi lưu `viec_theo_doi`, lịch sử thêm / bỏ `viec_giao_lan` (truong 'theo_doi': moi = thêm, cu = bỏ).
 *   · `cham`  — việc Nhập điểm một người (khoá Công việc `score:{lớp}|{loại}|p{tuần}|u{người}`) · `bc_ph` — Viết Báo cáo PH (`bc-ph:{người}:{lớp}:{đợt}`):
 *     việc TÍNH KHI ĐỌC, không id → bảng phụ `viec_khoa(id, loai, khoa)` cấp id lần đầu có người theo dõi (đọc không tạo dòng).
 *   · `case`  — Case (khoá = id Case).
 * Quyền: thêm / bỏ người khác = người sửa được việc (chấm: người giữ việc hoặc Head lớp — `qlDiem`; Báo cáo PH: người giữ phần hoặc Head / Quản trị — `quyenBc`;
 * hai loại này thêm người ĐANG ĐƯỢC GIAO đúng khoá, kể cả không dạy lớp — Đợt 22d;
 * Case: `SOS_EDIT` của Case); ai cũng tự bỏ mình. Người được thêm: bất kì ai còn làm việc (`kiemNguoiNhanLo`, N287 ③) — xem được đúng việc đó (`laTheoDoi`).
 * Đọc: MỘT câu (id + người theo dõi + Nhật ký) sau câu kiểm quyền / chi nhánh. Không đụng `/my-work`.
 * N204 ② (chủ SP 11/12 "Bỏ người theo dõi mặc định ở Case - PA", thay PR ① N167): Case — cả Phương án, Kết quả PA (cùng khoá Case) — KHÔNG có người theo dõi
 * mặc định; chỉ người được thêm tay / được tag (dòng `viec_theo_doi`). Chấm / Báo cáo PH: không có (L01a "không có").
 */
import { db, tx } from '../db.ts';
import { bangLop, boVaiBpxl, can, coTheXemLuotCham, loadPrincipal, qlDiem, type Principal } from '../permissions.ts';
import { CASE_CATEGORY_SHORT, PERMISSIONS, TRAN_CHU_DAI, quaHan30, tenDotBcPh, type CaseCategory } from '../../../shared/domain/index.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { listAttempts } from '../fasttrack/attempts.ts';
import { gomBaiNhapDiem, myWork, type BaiChuaCham, type WorkItem } from './mywork.ts';
import { viecBaoCaoPhGv } from '../classes/xuatBaoCaoPh.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { badRequest, chuTuDo, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { kiemNguoiNhanLo, nguoiCuaCha, themTuChinh, vuaBo } from './giaoViec.ts';
import { daBoTheoLichSu } from './theoDoiMacDinh.ts';
import { chaCuaLuot } from '../yThuc/sosCha.ts';
import { nguoiBoSos } from '../yThuc/tuyen.ts';
import { nhoDoiNguoi, quyenBc } from '../classes/baoCaoPh.ts';
import { ctxSuaCaseNhieu } from '../cases/cases.ts';
import { TEN as TEN_GHI_DE, doiDuoc, ghiDeHieuLuc, lamDuoc, nguCanh, nguoiXemGoc, nhomCua, type LoaiGhiDe } from './ghiDe.ts';
import type { WorkGroupKey } from './mywork.ts';
import { VAI_XEM_TD, cnTheoDoiBc, dongTheoDoiBcPh, truongDongBc } from '../classes/theoDoiBcPh.ts';
import { tungGiu } from './viecKhoa.ts';

export const LOAI_THEO_DOI_VIEC = ['cham', 'bc_ph', 'case'] as const;
/**
 * Đợt 3 · Việc 8 (N294 ③): DÒNG NHẮC có khuôn đủ theo khoá — Theo dõi · Mô tả · Nhật ký (việc con: Việc 9). Dòng `viec_khoa` dùng chung với ghi đè (loai = loại ghi đè /
 * `bc_ph_dot`); người theo dõi / Mô tả / lịch sử lưu với loai `k:{loại}` (không trùng `LOAI_GIAO`).
 * `no_owner`: theo dõi là của Case (như trước), Mô tả `k:no_owner` theo id Case.
 * Đợt 7 · Việc 1: + 4 dòng nhắc MT (ghi đè ở `ghiDe.ts`; Đợt 47 bỏ Nhập điểm MT cũ): Xếp lại MT trùng tuần · Xếp lại lịch · MT sau ngày thi ·
 * Nhập dự kiến thi (theo HV). Người của việc đọc / ghi Lịch MT qua `vaiViecMtEm` (Đợt 3).
 */
export const LOAI_NHAC_MT = ['mt_trung', 'xep_lai_vang', 'mt_thi', 'thieu_mt', 'du_kien_thi'] as const;
export const LOAI_NHAC = ['khai_bac', 'ky_vong', 'bc_ph_dot', 'no_owner', ...LOAI_NHAC_MT] as const;
export type LoaiNhac = (typeof LOAI_NHAC)[number];
/** Dòng nhắc có ghi đè người phụ trách (`ghiDe.ts`): Khai bậc · Kỳ vọng · 4 dòng MT. */
type LoaiNhacGhiDe = Exclude<LoaiNhac, 'no_owner' | 'bc_ph_dot'>;
const laNhacGhiDe = (l: string): l is LoaiNhacGhiDe => l !== 'no_owner' && l !== 'bc_ph_dot' && (LOAI_NHAC as readonly string[]).includes(l);
export type LoaiTheoDoiViec = (typeof LOAI_THEO_DOI_VIEC)[number] | Exclude<LoaiNhac, 'no_owner'>;

/** Bảng phụ (migrate `prTheoDoiViec`, `schema.sql`). */
export const BANG_VIEC_KHOA = `CREATE TABLE IF NOT EXISTS viec_khoa (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, khoa TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_khoa ON viec_khoa(loai, khoa);`;

/** Đợt 3 · Việc 7: nhớ tên việc, lớp, HV của dòng `viec_khoa` — chỉ điền cột còn trống (dòng cũ điền ở lần ghi kế, không đè). Một câu; gọi sau INSERT. */
export function ghiNhanKhoa(loai: string, khoa: string, o: { nhan: string | null; lop: number | null; hv: number | null }): void {
  db().prepare('UPDATE viec_khoa SET nhan = COALESCE(nhan, ?), lop_id = COALESCE(lop_id, ?), hv_id = COALESCE(hv_id, ?) WHERE loai = ? AND khoa = ? AND (nhan IS NULL OR lop_id IS NULL OR hv_id IS NULL)')
    .run(o.nhan, o.lop, o.hv, loai, khoa);
}

export type TheoDoiViec = {
  loai: LoaiTheoDoiViec; khoa: string;
  /** `nguon: 'viec_chinh'` (N494, N495 ⑮): Case / PA hiện người giữ + người theo dõi của việc chính SOS, chỉ tên, không dòng. */
  theoDoi: { id: number; ten: string | null; vai?: string | null; nguon?: string }[];
  /** Nhật ký: lần thêm / bỏ người theo dõi (cũ → mới), `ten` = người được thêm / bỏ. */
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten: string | null }[];
  coTheSua: boolean; branchId: number | null;
};

const KHOA_CHAM = /^score:(\d+)\|[a-z0-9_]+\|p\d+\|u(\d+)$/;
const KHOA_BC = /^bc-ph:(\d+):(\d+):[^\s]+$/;

type CtxCase = NonNullable<ReturnType<ReturnType<typeof ctxSuaCaseNhieu>['get']>>;
/** Phần việc dùng để xét quyền: chấm / Báo cáo PH — lớp + người giữ (từ khoá); Case — ngữ cảnh sửa Case. */
type QuyenViec = { loai: 'cham' | 'bc_ph' | 'case'; lopId: number | null; nguoi: number | null; /** Báo cáo PH: mã đợt của khoá. */ dot?: string; branchId: number | null; ctx: CtxCase | null };
/** Sửa được việc (thêm / bỏ người theo dõi khác): chấm — người giữ hoặc Head lớp (`qlDiem`); Báo cáo PH — người giữ phần hoặc `qlViec`; Case — `SOS_EDIT`. */
function suaDuoc(q: Principal, v: QuyenViec): boolean {
  if (v.loai === 'case') return can(q, PERMISSIONS.SOS_EDIT, v.ctx!);
  if (v.loai === 'cham') return (v.nguoi === q.userId && coTheXemLuotCham(q, { classId: v.lopId! })) || qlDiem(q, { classId: v.lopId! });
  /* Rà bảo mật Đợt 3: `nguoi` đọc từ KHOÁ người gọi gửi — chỉ là người giữ khi chính họ có quyền sẵn có ở lớp (người giữ ô / phần thật luôn có), không thì ai cũng
     tự nhận "người giữ" khoá mang id mình, tự thêm theo dõi rồi đọc qua cổng việc (`quaViec`, `quaViecBc`). */
  if (v.branchId === null) return false;
  const bc = quyenBc(q, { id: v.lopId!, branch_id: v.branchId });
  /* Đợt 32b: người chỉ được đổi sang (không từng dạy lớp) — đúng đợt họ đang giữ ô, không phải đợt khác của lớp. */
  return (v.nguoi === q.userId && (bc.xem || (q.lopPcHet?.includes(v.lopId!) ? bc.gvCu().size > 0 : bc.gvCu().has(v.dot ?? '')))) || bc.qlViec;
}
/**
 * Xem được việc (người xem · người ĐƯỢC THÊM theo dõi · dòng tab Đang theo dõi): sửa được hoặc `STUDENT_VIEW` lớp / HV — KHÔNG tính vai BPXL (N57: BPXL chỉ xếp lịch,
 * không đọc điểm / Case / Báo cáo PH). 0 câu (quyền nạp sẵn trong principal).
 */
function xemDuoc(q0: Principal, v: QuyenViec): boolean {
  const q = boVaiBpxl(q0);
  if (suaDuoc(q, v)) return true;
  return v.loai === 'case' ? can(q, PERMISSIONS.STUDENT_VIEW, { classId: v.ctx!.classId ?? null, studentId: v.ctx!.studentId ?? null })
    : can(q, PERMISSIONS.STUDENT_VIEW, { classId: v.lopId });
}

/** Việc của khoá: chi nhánh + người sửa được (một câu lớp / Case). Khoá sai dạng → 400; lớp / Case không có → 404. */
type ViecKhoa = Omit<QuyenViec, 'loai'> & { loai: LoaiTheoDoiViec | 'no_owner'; khoa: string; refCase: number | null; coTheSua: boolean; xem: boolean; ten: string;
  /** Đợt 22d: sửa được CHỈ nhờ đang được giao (không quyền sẵn có ở lớp). */ nhoGiao?: boolean;
  /** loai ở `viec_theo_doi` / `viec_giao_lan` · loai ở `viec_khoa`. */ bang: string; lk: string; /** HV của việc theo HV (dòng nhắc MT) — `viec_khoa.hv_id`. */ hvId?: number | null };
function viecCua(p: Principal, loai: string, khoa: string): ViecKhoa {
  const k = String(khoa ?? '');
  if (k.length > 200) throw badRequest('Khoá việc không hợp lệ.');
  /* Đợt 3 · Việc 8: dòng nhắc — quyền sửa = người phụ trách (sau ghi đè) + Head / GĐCN / Quản trị chi nhánh (`doiDuoc` không kèm loại: Admin đổi được người Báo cáo PH nhưng không sửa người theo dõi, N234 ④); xem = sửa được hoặc làm được
     theo quyền sẵn có hoặc xem HV của lớp (không tính BPXL). 0 câu ngoài ghi đè (nhớ theo request). */
  if (laNhacGhiDe(loai)) {
    const c = nguCanh(loai, k);
    const g = ghiDeHieuLuc().get(`${loai}|${k}`);
    const lam = lamDuoc(p, c);
    const doi = doiDuoc(p, c.branchId), coTheSua = (g ? g.pt === p.userId : lam) || doi;
    const xem = coTheSua || lam || can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, c.classId ? { classId: c.classId } : { studentId: c.studentId });
    /* Việc theo HV: tên không mang tên HV (tên HV ở cột HV của Đang theo dõi, đọc theo `hv_id`). */
    const ma = c.classId ? (db().prepare('SELECT code FROM classes WHERE id = ?').get(c.classId) as { code: string } | undefined)?.code ?? '' : '';
    return { loai, lopId: c.classId, nguoi: null, branchId: c.branchId, ctx: null, khoa: k, refCase: null, coTheSua, xem, nhoGiao: coTheSua && !lam && !doi, bang: `k:${loai}`, lk: loai, hvId: c.studentId,
      ten: ma ? `${TEN_GHI_DE[loai]} · ${ma}` : TEN_GHI_DE[loai] };
  }
  if (loai === 'bc_ph_dot') {
    const m = /^bc-dot:(\d+):\d{4}-\d{2}-\d{2}:([^\s:]+)$/.exec(k);
    let ten = '';
    try { ten = m ? decodeURIComponent(m[2]) : ''; } catch { /* khoá hỏng */ }
    if (!m || !ten) throw badRequest('Khoá việc không hợp lệ.');
    const cn = Number(m[1]);
    const coTheSua = cnTheoDoiBc(p, VAI_XEM_TD).includes(cn);
    return { loai, lopId: null, nguoi: null, branchId: cn, ctx: null, khoa: k, refCase: null, coTheSua, xem: coTheSua, bang: 'k:bc_ph_dot', lk: 'bc_ph_dot', ten: tenDotBcPh(ten) };
  }
  if (loai === 'no_owner') {
    const m = /^owner:(\d+)$/.exec(k);
    if (!m) throw badRequest('Khoá việc không hợp lệ.');
    return { ...viecCua(p, 'case', m[1]), loai, khoa: k, ten: `Chưa có người phụ trách · Case #${m[1]}` };
  }
  if (loai === 'cham' || loai === 'bc_ph') {
    const m = loai === 'cham' ? KHOA_CHAM.exec(k) : KHOA_BC.exec(k);
    if (!m) throw badRequest('Khoá việc không hợp lệ.');
    const lopId = Number(loai === 'cham' ? m[1] : m[2]), nguoi = Number(loai === 'cham' ? m[2] : m[1]);
    const lop = db().prepare('SELECT id, branch_id, code FROM classes WHERE id = ?').get(lopId) as { id: number; branch_id: number | null; code: string } | undefined;
    if (!lop) throw notFound('Không tìm thấy lớp của việc.');
    const dot = loai === 'bc_ph' ? k.split(':').slice(3).join(':') : undefined;
    const q: QuyenViec = { loai, lopId: lop.id, nguoi, dot, branchId: lop.branch_id, ctx: null };
    /* Đợt 22d: người được giao có thể không dạy lớp. Đọc từ ghi đè ĐÃ LƯU (Head giao), không từ id người trong khoá: khoá do trình duyệt gửi, ai cũng viết được id mình
       vào đó (`suaDuoc`). Giao lại / hoàn tác → ghi đè đổi → quyền hết theo. Chỉ hỏi khi quyền sẵn có đã hỏng (một câu, nhớ theo request). */
    const san = suaDuoc(p, q), nhoGiao = loai === 'cham' ? !san && ghiDeHieuLuc().get(`${loai}|${k}`)?.pt === p.userId
      : san && nguoi === p.userId && lop.branch_id !== null && nhoDoiNguoi(p, { id: lop.id, branch_id: lop.branch_id }, dot!);
    return { ...q, khoa: k, refCase: null, coTheSua: san || nhoGiao, xem: nhoGiao || xemDuoc(p, q), nhoGiao, bang: loai, lk: loai, ten: `${loai === 'cham' ? 'Nhập điểm' : 'Báo cáo PH'} · ${lop.code}` };
  }
  if (loai === 'case') {
    const id = Number(k);
    if (!Number.isInteger(id) || id <= 0) throw badRequest('Khoá việc không hợp lệ.');
    const ctx = ctxSuaCaseNhieu([id]).get(id);
    if (!ctx) throw notFound('Không tìm thấy Case');
    const cn = ctx.classId ? (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(ctx.classId) as { branch_id: number | null } | undefined)?.branch_id ?? null
      : (db().prepare('SELECT branch_id FROM students WHERE id = ?').get(ctx.studentId) as { branch_id: number | null } | undefined)?.branch_id ?? null;
    const q: QuyenViec = { loai, lopId: ctx.classId ?? null, nguoi: null, branchId: cn, ctx };
    return { ...q, khoa: String(id), refCase: id, coTheSua: suaDuoc(p, q), xem: xemDuoc(p, q), bang: 'case', lk: 'case', ten: `Case #${id}` };
  }
  throw badRequest('Loại việc không hợp lệ.');
}

/**
 * Đọc: id (bảng phụ / Case) + người theo dõi + Nhật ký — MỘT câu. Dòng nhắc (`?5` = `k:{loại}`): + Mô tả + ghi đè người phụ trách; Nhật ký gồm cả lần đổi người
 * (loai ghi đè `?4`) và lần sửa Mô tả. Chưa có dòng `viec_khoa` → khuôn trống, không ghi gì.
 */
type MoTaKhoa = { noiDung: string; suaBoi: string | null; suaLuc: string };
type ConKhoa = { id: number; ten: string; nguoi: string | null; han: string | null; tienDo: string };
function doc(v: ViecKhoa): TheoDoiViec & { id: number; moTa: MoTaKhoa | null; con: ConKhoa[] } {
  const nguon = v.refCase !== null ? 'SELECT ?3 AS id' : 'SELECT id FROM viec_khoa WHERE loai = ?4 AND khoa = ?2';
  const nhac = (LOAI_NHAC as readonly string[]).includes(v.loai) ? `k:${v.loai}` : null;
  const r = db().prepare(`SELECT k.id,
      json((SELECT json_group_array(json_object('id', u.id, 'ten', u.full_name)) FROM viec_theo_doi td JOIN users u ON u.id = td.user_id
        WHERE td.loai = ?1 AND td.ref_id = k.id)) AS td,
      json((SELECT json_group_array(json_object('truong', l.truong, 'cu', l.cu, 'moi', l.moi, 'nguoi', lu.full_name, 'luc', l.luc,
          'ten', CASE WHEN l.truong = 'mo_ta' THEN NULL ELSE (SELECT full_name FROM users WHERE id = COALESCE(l.moi, l.cu)) END))
        FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi
        WHERE l.ref_id = k.id AND (l.loai = ?1 OR l.loai = ?5 OR (?5 IS NOT NULL AND l.loai = ?4 AND l.truong = 'phu_trach')))) AS lan,
      (SELECT json_object('noiDung', m.noi_dung, 'suaBoi', mu.full_name, 'suaLuc', m.sua_luc) FROM viec_mo_ta m LEFT JOIN users mu ON mu.id = m.sua_boi
        WHERE m.loai = ?5 AND m.ref_id = k.id) AS mt,
      json((SELECT json_group_array(json_object('id', t.id, 'ten', t.title, 'nguoi', cu.full_name, 'han', t.due_date, 'tienDo', t.progress)) FROM tasks t
        LEFT JOIN users cu ON cu.id = t.assignee_user_id WHERE ?3 IS NULL AND t.cha_loai = 'khoa' AND t.cha_id = k.id)) AS con
    FROM (${nguon}) k`).get(v.bang, v.khoa, v.refCase, v.lk, nhac) as { id: number; td: string | null; lan: string | null; mt: string | null; con: string | null } | undefined;
  const lichSu = (JSON.parse(r?.lan ?? '[]') as TheoDoiViec['lichSu']).filter((l) => l && l.luc).sort((a, b) => a.luc.localeCompare(b.luc));
  const theoDoi: TheoDoiViec['theoDoi'] = JSON.parse(r?.td ?? '[]');
  if (v.refCase !== null) theoDoi.push(...nguoiSosCuaCase(v.refCase, theoDoi.map((x) => x.id), daBoTheoLichSu(lichSu)));
  const con = (JSON.parse(r?.con ?? '[]') as ConKhoa[]).sort((a, b) => (a.han ?? '9999').localeCompare(b.han ?? '9999') || a.id - b.id);   // việc con tay: cùng thứ tự `chaViecCua`
  return { loai: v.loai as LoaiTheoDoiViec, khoa: v.khoa, theoDoi, lichSu, coTheSua: v.coTheSua, branchId: v.branchId, id: r?.id ?? 0, moTa: r?.mt ? JSON.parse(r.mt) : null, con };
}

/** Người của việc chính "SOS · {HV}" chứa Case (lượt MT Case đang gắn), trừ người giữ Case / PA. Case không từ SOS: một câu rồi thôi. */
function nguoiSosCuaCase(caseId: number, da: readonly number[], daBo: (u: number) => boolean): TheoDoiViec['theoDoi'] {
  const c = db().prepare(`SELECT c.attempt_id AS luot, c.owner_user_id AS giu, (SELECT json_group_array(i.performer_user_id) FROM case_interventions i WHERE i.case_id = c.id AND i.performer_user_id IS NOT NULL AND i.status IN ('planned', 'started')) AS pa
      FROM sos_cases c WHERE c.id = ?`).get(caseId) as { luot: number | null; giu: number | null; pa: string } | undefined;
  const cha = c?.luot ? chaCuaLuot([c.luot], undefined, { boMoTa: true }).get(c.luot) : undefined;
  const bo = cha && nguoiBoSos(cha.attemptId);
  return cha ? themTuChinh(nguoiCuaCha(cha), [...da, c!.giu ?? 0, ...JSON.parse(c!.pa) as number[]], (u) => bo!.has(u) || daBo(u), () => null) : [];
}

/** N287 ③: `uid` đang theo dõi đúng việc này (Case: id Case; chấm / Báo cáo PH: dòng `viec_khoa`). Một câu. */
export function laTheoDoi(uid: number, loai: LoaiTheoDoiViec | 'no_owner', khoa: string): boolean {
  if (loai === 'no_owner') return laTheoDoi(uid, 'case', khoa.slice('owner:'.length));
  const bang = (LOAI_NHAC as readonly string[]).includes(loai) ? `k:${loai}` : loai;
  return !!db().prepare(`SELECT 1 FROM viec_theo_doi t WHERE t.loai = ?4 AND t.user_id = ?3
      AND t.ref_id = (CASE WHEN ?1 = 'case' THEN CAST(?2 AS INTEGER) ELSE (SELECT id FROM viec_khoa WHERE loai = ?1 AND khoa = ?2) END)`).get(loai, khoa, uid, bang);
}

const LOAI_TD_CU = new Set<string>(LOAI_THEO_DOI_VIEC);
/** Đường cũ `/theo-doi-viec/:loai` chỉ nhận chấm · Báo cáo PH · Case — dòng nhắc đi `/giao-viec-khoa`. */
const viecCuaCu = (p: Principal, loai: string, khoa: string) => { if (!LOAI_TD_CU.has(loai)) throw badRequest('Loại việc không hợp lệ.'); return viecCua(p, loai, khoa); };
const docCu = (v: ViecKhoa): TheoDoiViec => { const { id: _id, moTa: _m, con: _c, ...d } = doc(v); return d; };

function kiemXem(p: Principal, v: ViecKhoa): void {
  /* Đợt 8 · Việc 2: người từng giữ việc đã giao đi đọc khuôn (chỉ xem — `coTheSua` theo quyền sẵn có). */
  if (!v.xem && !laTheoDoi(p.userId, v.loai, v.khoa) && !tungGiu(p.userId, v.lk, v.khoa)) throw forbidden('Bạn không xem được việc này.');
}
export function docTheoDoiViec(p: Principal, loai: string, khoa: string): TheoDoiViec {
  const v = viecCuaCu(p, loai, khoa);
  kiemXem(p, v);
  return docCu(v);
}

/** id của việc — Case: id Case; chấm / Báo cáo PH: dòng `viec_khoa` (tạo nếu chưa có). Gọi TRONG giao dịch. */
function idCua(v: ViecKhoa, taoNeuThieu: boolean): number | null {
  if (v.refCase !== null) return v.refCase;
  if (taoNeuThieu) {
    db().prepare('INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES (?, ?, ?) ON CONFLICT(loai, khoa) DO NOTHING').run(v.lk, v.khoa, nowIso());
    ghiNhanKhoa(v.lk, v.khoa, { nhan: v.ten, lop: v.lopId, hv: v.hvId ?? v.ctx?.studentId ?? null });
  }
  return (db().prepare('SELECT id FROM viec_khoa WHERE loai = ? AND khoa = ?').get(v.lk, v.khoa) as { id: number } | undefined)?.id ?? null;
}

export const themTheoDoiViec = (p: Principal, loai: string, khoa: string, body: { userIds?: unknown }): TheoDoiViec => { const v = viecCuaCu(p, loai, khoa); them(p, v, body); return docCu(v); };
export const boTheoDoiViec = (p: Principal, loai: string, khoa: string, uid: number): TheoDoiViec => { const v = viecCuaCu(p, loai, khoa); bo(p, v, uid); return docCu(v); };

function them(p: Principal, v: ViecKhoa, body: { userIds?: unknown }): void {
  const tho = (Array.isArray(body.userIds) ? body.userIds : [body.userIds]).slice(0, 20);
  /* Đợt 45: vừa tự bỏ thì Hoàn tác thêm lại được chính mình (như `themTheoDoi` ở giaoViec.ts) — chỉ về như trước khi bỏ, không mở thêm quyền. */
  const cu = (!v.coTheSua || v.nhoGiao) && tho.length === 1 && Number(tho[0]) === p.userId ? idCua(v, false) : null;
  const themLai = cu !== null && vuaBo(v.bang, cu, [p.userId], p.userId).has(p.userId);
  if (!v.coTheSua && !themLai) throw forbidden('Chỉ người giữ việc hoặc Head thêm được người theo dõi.');
  /* Đợt 22d: quyền chỉ đến từ việc được giao thì không tự thêm mình — không thì hết giao vẫn đọc được việc với tư cách người theo dõi. */
  const ds = kiemNguoiNhanLo(tho).filter((id) => themLai || !v.nhoGiao || id !== p.userId);
  if (!ds.length) throw badRequest(v.nhoGiao ? 'Bạn đang giữ việc này. Chọn người khác để theo dõi.' : 'Chọn người theo dõi.');
  /* N287 ③ (PR-83): thêm được BẤT KÌ AI còn làm việc — người được thêm xem ĐÚNG việc này (`laTheoDoi`), không mở quyền lớp / HV. */
  tx(() => {
    const id = idCua(v, true)!;
    const luc = nowIso();
    const moi = (db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, CAST(value AS INTEGER), 'tay', ?3, ?4 FROM json_each(?5) WHERE true
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING RETURNING user_id`).all(v.bang, id, p.userId, luc, JSON.stringify(ds)) as { user_id: number }[]).map((r) => r.user_id);
    if (!moi.length) return;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, ?2, 'theo_doi', NULL, value, ?3, ?4 FROM json_each(?5)`)
      .run(v.bang, id, p.userId, luc, JSON.stringify(moi.map(String)));
    writeAudit({ actorUserId: p.userId, action: 'theo_doi_viec.theo_doi', entityType: v.bang, entityId: id, entityLabel: v.ten, after: { khoa: v.khoa, them: moi } });
  });
}

function bo(p: Principal, v: ViecKhoa, uid: number): void {
  if (uid !== p.userId && !v.coTheSua) throw forbidden('Chỉ người giữ việc hoặc Head bỏ được người theo dõi khác.');
  tx(() => {
    const id = idCua(v, false);
    if (id === null) return;
    if (!db().prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?').run(v.bang, id, uid).changes) return;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'theo_doi', ?, NULL, ?, ?)`).run(v.bang, id, String(uid), p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'theo_doi_viec.theo_doi', entityType: v.bang, entityId: id, entityLabel: v.ten, after: { khoa: v.khoa, bo: uid } });
  });
}

// ---------------------------------------------------------------- Đợt 3 · Việc 8: khuôn dòng nhắc (`/giao-viec-khoa/:loai`)

/** Khuôn của dòng nhắc — cùng tên trường khối giao (`KhoiGv` web) cho phần khuôn: Theo dõi · Mô tả · Nhật ký · việc con. Phụ trách · Hạn lấy từ dòng Công việc. */
export type KhoiKhoa = TheoDoiViec & { id: number; coTheSuaTheoDoi: boolean; moTa: MoTaKhoa | null; coTheSuaMoTa: boolean; viecCon: ConKhoa[]; quanViecCon: boolean;
  /** Việc 9: chỉ khi web hỏi (`?tt=1` — mở từ "‹ Quay lại việc chính", không có dòng Công việc): còn mở + Phụ trách · Hạn · nhãn theo CÙNG hàm Công việc. */
  trangThai?: { mo: boolean; pt: string | null; /** N369: tài khoản của `pt` (ảnh). */ ptId: number | null; han: string | null; nhan: string | null };
  /** Bấm thử Đợt 3 (PTA 22/12, K4): Khai bậc / Kỳ vọng (+ 4 dòng MT, Đợt 7) — người được giao (ghi đè) + ai đổi được, để ô Phụ trách của panel đổi tại chỗ (`POST /ghi-de/:loai`). */
  ghiDe?: { pt: { id: number; ten: string | null } | null; coThe: boolean } };
function viecNhac(p: Principal, loai: string, khoa: string): ViecKhoa {
  if (!(LOAI_NHAC as readonly string[]).includes(loai)) throw badRequest('Loại việc không hợp lệ.');
  return viecCua(p, loai, khoa);
}
function khoi(p: Principal, v: ViecKhoa, tt = false): KhoiKhoa {
  const { con, ...d } = doc(v);
  const g = laNhacGhiDe(v.loai) ? ghiDeHieuLuc().get(`${v.loai}|${v.khoa}`) : undefined;   // nhớ theo request (0 câu thêm)
  const ghiDe = laNhacGhiDe(v.loai) ? { ghiDe: { pt: g ? { id: g.pt, ten: g.ten } : null, coThe: doiDuoc(p, v.branchId, v.loai) } } : {};
  /* Việc 9: việc con chỉ ở dòng nhắc có `viec_khoa` (Case chưa người giữ: việc con thêm ở Case). */
  const it = tt && v.loai !== 'no_owner' ? trangThaiNhac(v.loai as Exclude<LoaiNhac, 'no_owner'>, v.khoa) : undefined;
  return { ...d, coTheSuaTheoDoi: v.coTheSua, coTheSuaMoTa: v.coTheSua, viecCon: con, quanViecCon: v.coTheSua && v.refCase === null,
    ...(tt ? { trangThai: { mo: !!it, pt: it?.pt ?? null, ptId: it?.ptId ?? null, han: it?.han ?? null, nhan: it?.nhan ?? null } } : {}), ...ghiDe };
}
/** `GET /giao-viec-khoa/:loai?khoa=[&tt=1]` — một câu sau kiểm quyền (+ một lượt Công việc khi `tt`); KHÔNG ghi (chưa có dòng → khuôn trống). Người ngoài → 403. */
export function docKhoiKhoa(p: Principal, loai: string, khoa: string, o: { tt?: boolean } = {}): KhoiKhoa {
  const v = viecNhac(p, loai, khoa);
  kiemXem(p, v);
  return khoi(p, v, !!o.tt);
}

/** Đợt 7 · Việc 4: `POST /giao-viec-khoa/:loai/id` — id dòng `viec_khoa` (tạo nếu chưa có) cho khối Bình luận (Theo dõi BC đợt) của khuôn chưa có dòng; người xem được. Người ngoài 403. */
export function idKhoa(p: Principal, loai: string, khoa: string): { id: number } {
  const v = viecNhac(p, loai, khoa);
  kiemXem(p, v);
  return { id: tx(() => idCua(v, true)!) };
}

/** Việc 9: dòng `viec_khoa` của việc con (`tasks.cha_loai = 'khoa'`, `cha_id`). Một câu. */
export const khoaCuaId = (id: number): { loai: string; khoa: string } | undefined =>
  db().prepare('SELECT loai, khoa FROM viec_khoa WHERE id = ?').get(id) as { loai: string; khoa: string } | undefined;
/**
 * Việc 9 (N294 ③): việc chính của việc con tay gắn dòng nhắc — `{ loai, khoa }` từ web (khuôn chưa có dòng thì chưa có id) hoặc `id` (thêm từ một việc con, N283).
 * Người thêm = người sửa được dòng nhắc (người phụ trách sau ghi đè · Head / GĐCN / Quản trị); `quaCon` = đã qua kiểm quyền ở việc con. Tạo dòng `viec_khoa` nếu chưa có.
 */
export function chaKhoa(p: Principal, nguon: unknown, id: unknown, quaCon: boolean): { id: number; branchId: number | null; ten: string; pt: () => number | null } {
  const k = id != null && id !== '' ? khoaCuaId(Number(id)) : nguon && typeof nguon === 'object' ? { loai: String((nguon as any).loai ?? ''), khoa: String((nguon as any).khoa ?? '') } : undefined;
  if (!k) throw notFound('Không tìm thấy việc chính.');
  const v = viecNhac(p, k.loai, k.khoa);
  if (v.refCase !== null) throw badRequest('Việc con của Case thêm ở Case.');
  if (!quaCon && !v.coTheSua) throw forbidden('Chỉ người phụ trách, Head, GĐCN hoặc Quản trị thêm được việc con.');
  /* `pt`: người phụ trách dòng lúc này (luật hoặc ghi đè) — chỉ hỏi khi có người nhận (một lượt Công việc): người đó không vào Theo dõi của chính dòng mình. */
  return { id: idCua(v, true)!, branchId: v.branchId, ten: v.ten, pt: () => v.loai === 'no_owner' ? null : trangThaiNhac(v.loai as Exclude<LoaiNhac, 'no_owner'>, v.khoa)?.ptId ?? null };
}
/** Việc 9: người giữ dòng nhắc của việc con (`giuViecCha`) · người xem được việc chính (đọc việc con). Lỗi khoá / quyền → false. */
export function quyenKhoaCha(p: Principal, id: number): { sua: boolean; xem: boolean; loai: string; khoa: string; ten: string } | null {
  const k = khoaCuaId(id);
  if (!k) return null;
  try {
    const v = viecNhac(p, k.loai, k.khoa);
    return { sua: v.coTheSua, xem: v.xem || laTheoDoi(p.userId, v.loai, v.khoa), loai: v.loai, khoa: v.khoa, ten: v.ten };
  } catch { return null; }
}

/**
 * Dòng nhắc còn mở ⇔ CÙNG hàm Công việc còn sinh đúng khoá (Khai bậc / Kỳ vọng: lượt "Tất cả" của Head chi nhánh lớp, chỉ nhóm + lớp đó; Theo dõi BC đợt:
 * `dongTheoDoiBcPh` đã nhớ). null = đã xong. Dùng ở tab Đang theo dõi, khuôn (`tt`) và việc con lặp (việc chính còn mở).
 */
export function trangThaiNhac(loai: Exclude<LoaiNhac, 'no_owner'> | LoaiGhiDe, khoa: string, today = demoToday()): TrangThaiNhac | null {
  return trangThaiNhacNhieu([{ loai, khoa }], today).get(khoa) ?? null;
}
type TrangThaiNhac = { han: string | null; pt: string | null; ptId: number | null; nhan: string | null; /** Dòng Công việc (dòng nhắc ghi đè) — panel mở từ Đang theo dõi. */ it?: WorkItem };
/** Như `trangThaiNhac` cho nhiều dòng (tab Đang theo dõi, K18 không N+1): một lượt `dongTheoDoiBcPh` cho mọi chi nhánh; một lượt Công việc mỗi (Head, nhóm) — một lớp thì chỉ lớp đó. */
export function trangThaiNhacNhieu(ds: readonly { loai: Exclude<LoaiNhac, 'no_owner'> | LoaiGhiDe; khoa: string }[], today = demoToday()): Map<string, TrangThaiNhac | null> {
  const kq = new Map<string, TrangThaiNhac | null>();
  const bc = ds.filter((x) => x.loai === 'bc_ph_dot');
  const cns = [...new Set(bc.map((x) => Number(/^bc-dot:(\d+):/.exec(x.khoa)?.[1])).filter((n) => n > 0))];
  const dongBc = cns.length ? dongTheoDoiBcPh(cns, today) : [];
  for (const { khoa } of bc) {
    const d = dongBc.find((x) => x.key === khoa);
    kq.set(khoa, d?.thieu ? { han: d.han, pt: 'Admin', ptId: null, nhan: truongDongBc(d).statusLabel } : null);
  }
  /* Dòng có ghi đè (Khai bậc · Kỳ vọng · 4 dòng MT): gom theo (Head chi nhánh, nhóm Công việc) — một lớp thì chỉ lớp đó.
     ponytail: dòng MT theo HV đọc chi nhánh mỗi khoá một câu (`nguCanh`) — vài dòng theo dõi; gom một câu nếu có người theo dõi hàng chục dòng MT. */
  const nhom = new Map<string, { head: number; cn: number | null; nv: WorkGroupKey; lop: Set<number | null>; khoa: string[] }>();
  for (const { loai, khoa } of ds) {
    if (loai === 'bc_ph_dot') continue;
    let c: { classId: number | null; branchId: number | null } | null = null;
    try { c = nguCanh(loai, khoa); } catch { /* khoá hỏng / HV, lượt đã xoá → xong */ }
    const head = c ? nguoiXemGoc(c.branchId) : null;
    if (!c || !head) { kq.set(khoa, null); continue; }
    const nv = nhomCua(loai as LoaiGhiDe);
    const k = `${head}|${c.branchId}|${nv}`;
    const g = nhom.get(k) ?? { head, cn: c.branchId, nv, lop: new Set<number | null>(), khoa: [] };
    g.lop.add(c.classId); g.khoa.push(khoa); nhom.set(k, g);
  }
  for (const g of nhom.values()) {
    const lop = g.lop.size === 1 ? [...g.lop][0] : null;
    const pham = lop ? { chiLop: lop } : { branchId: g.cn ?? undefined };
    const w = ((myWork(loadPrincipal(g.head), { nguoi: 'tat-ca', chiNhom: new Set([g.nv]), boGiao: true, ...pham }) as any).items ?? []) as WorkItem[];
    for (const khoa of g.khoa) {
      const x = w.find((y) => y.key === khoa);
      kq.set(khoa, x ? { han: x.due ?? null, pt: x.owner ?? null, ptId: x.ownerId ?? null, nhan: x.statusLabel ?? null, it: x } : null);
    }
  }
  return kq;
}
export function themTheoDoiKhoa(p: Principal, loai: string, khoa: string, body: { userIds?: unknown }): KhoiKhoa {
  const v = viecNhac(p, loai, khoa);
  them(p, v, body);
  return khoi(p, v);
}
export function boTheoDoiKhoa(p: Principal, loai: string, khoa: string, uid: number): KhoiKhoa {
  const v = viecNhac(p, loai, khoa);
  kiemXem(p, v);
  bo(p, v, uid);
  return khoi(p, v);
}
/**
 * `PUT /giao-viec-khoa/:loai/mo-ta` { khoa, moTa, moTaCu } — so-và-đổi như Mô tả việc giao (`suaMoTa`): `moTaCu` BẮT BUỘC = chữ đang thấy (khác → 409); rỗng = bỏ;
 * Hoàn tác = gửi lại chữ cũ. Lần đầu tạo dòng `viec_khoa`. Lịch sử `viec_giao_lan` truong 'mo_ta' + nhật ký.
 */
export function suaMoTaKhoa(p: Principal, loai: string, khoa: string, body: { moTa?: unknown; moTaCu?: unknown }): KhoiKhoa {
  if (!('moTaCu' in body)) throw badRequest('Thiếu mô tả đang xem — mở lại việc rồi sửa.');
  if (!('moTa' in body)) throw badRequest('Thiếu mô tả mới (gửi chuỗi rỗng để bỏ).');
  const v = viecNhac(p, loai, khoa);
  kiemXem(p, v);
  if (!v.coTheSua) throw forbidden('Chỉ người phụ trách, Head, GĐCN hoặc Quản trị sửa được mô tả.');
  const moi = chuTuDo(body.moTa, 'Mô tả', TRAN_CHU_DAI);
  const cuGui = body.moTaCu == null || body.moTaCu === '' ? null : String(body.moTaCu);
  const bang = `k:${v.loai}`;
  const CHAM = 'Mô tả vừa được người khác sửa — mở lại việc để xem.';
  tx(() => {
    const id = idCua(v, cuGui === null && moi !== null);
    const cu = id === null ? null : (db().prepare('SELECT noi_dung FROM viec_mo_ta WHERE loai = ? AND ref_id = ?').get(bang, id) as { noi_dung: string } | undefined)?.noi_dung ?? null;
    if (cuGui !== cu) throw conflict(CHAM);
    if (moi === cu || id === null) return;
    if (moi === null) db().prepare('DELETE FROM viec_mo_ta WHERE loai = ? AND ref_id = ?').run(bang, id);
    else db().prepare('INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(loai, ref_id) DO UPDATE SET noi_dung = ?3, sua_boi = ?4, sua_luc = ?5')
      .run(bang, id, moi, p.userId, nowIso());
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'mo_ta', ?, ?, ?, ?)`).run(bang, id, cu, moi, p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'giao_viec.mo_ta', entityType: bang, entityId: id, entityLabel: v.ten, before: { khoa: v.khoa, moTa: cu }, after: { moTa: moi } });
  });
  return khoi(p, v);
}

/** Dòng tab "Đang theo dõi" — cùng dáng `DongTheoDoi` (giaoViec.ts); `khoa` = khoá việc (mở panel), `viec` = dòng Công việc của việc chấm (panel Nhập điểm cần lượt / tuần). */
export type DongTdViec = { loai: LoaiTheoDoiViec; refId: number; khoa: string; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  phuTrach: string | null; han: string | null; quaHan: boolean; trangThai: 'mo' | 'xong'; nhanTrangThai: string; xongLuc: string | null; cn: number | null; viec?: WorkItem;
  /** N551: dòng đợt Báo cáo PH — ô Lớp, ô HV cùng chữ với Công việc (`truongDongBc`); mã lớp thiếu chỉ cho người mở được panel đợt. Đợt ra khỏi cửa sổ theo dõi → không có. */
  dotBc?: Pick<ReturnType<typeof truongDongBc>, 'studentName' | 'statusLabel' | 'contextLabel'> };
const TEN_NHOM_CU: Partial<Record<LoaiTheoDoiViec, string>> = { cham: 'Nhập điểm', bc_ph: 'Báo cáo PH', case: 'Case', khai_bac: 'Xác nhận cấp bậc vi phạm', ky_vong: 'Kỳ vọng đầu ra',
  bc_ph_dot: 'Theo dõi Báo cáo PH' };
/** Dòng nhắc MT: tên việc ở `ghiDe.ts` (đọc lúc gọi — hai tệp nạp vòng). */
const tenNhom = (l: LoaiTheoDoiViec): string => TEN_NHOM_CU[l] ?? TEN_GHI_DE[l as LoaiGhiDe];
/** loai `viec_theo_doi` của dòng nhắc theo dõi được ở tab (Case chưa người giữ theo dõi ở Case). */
const BANG_NHAC = LOAI_NHAC.filter((l) => l !== 'no_owner').map((l) => `k:${l}`);
/**
 * Đợt 7 · Việc 1: lộ trình của dòng nhắc MT ĐÃ XONG (không còn dòng Công việc) — panel Lịch MT / Chốt ngày thi vẫn mở được (K8). Một câu mỗi dòng xong.
 * ponytail: mỗi dòng xong một câu — dòng xong ở tab tới khi bỏ theo dõi, thường vài dòng.
 */
function loTrinhNhacMt(loai: string, khoa: string): number | null {
  const so = khoa.slice(khoa.indexOf(':') + 1).split(':');
  const sql = loai === 'mt_thi' || loai === 'thieu_mt' ? 'SELECT id AS cy FROM learning_cycles WHERE id = ?1'
    : loai === 'xep_lai_vang' ? 'SELECT cycle_id AS cy FROM assessment_attempts WHERE id = ?1'
    : loai === 'du_kien_thi' ? 'SELECT a.cycle_id AS cy FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = ?1'
    : loai === 'mt_trung' ? `SELECT MIN(a.cycle_id) AS cy FROM assessment_attempts a JOIN attempt_skills ask ON ask.attempt_id = a.id
        JOIN report_periods pr ON pr.id = ask.planned_period_id WHERE a.student_id = ?1 AND pr.week_start = ?2` : null;
  return sql ? (db().prepare(sql).get(...(loai === 'mt_trung' ? [Number(so[0]), so[1] ?? null] : [Number(so[0])])) as { cy: number | null } | undefined)?.cy ?? null : null;
}

/**
 * Tab "Đang theo dõi" (PTA 02/12): việc chấm / Báo cáo PH / Case tôi theo dõi. CÂU RIÊNG — câu chính `viecTheoDoi` đã 19 / 20 vế UNION (Turso ≤ 20, plan.md 1.4).
 * Case: trạng thái đọc cùng câu (mở / đóng ≤ 7 ngày). Chấm · Báo cáo PH là việc TÍNH KHI ĐỌC → còn mở ⇔ CÙNG hàm của Công việc (`gomBaiNhapDiem` trên lượt của
 * người giữ · `viecBaoCaoPhGv`) còn sinh đúng khoá đó; một lượt tính mỗi người giữ (chỉ khi có dòng). Việc tôi đang giữ không vào đây (đã ở "Của tôi").
 * ponytail: việc tính khi đọc không có ngày xong → xong là rời tab, không vào "Vừa xong 7 ngày"; thêm cột xong vào `viec_khoa` nếu chủ SP cần.
 */
export function nhomTheoDoiViec(p: Principal): { loai: LoaiTheoDoiViec; ten: string; mo: DongTdViec[]; vuaXong: DongTdViec[] }[] {
  const today = demoToday();
  const tu = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const rows = db().prepare(`SELECT t.loai, t.ref_id, k.khoa, sc.status, sc.closed_at, sc.student_id, sc.category, sc.topic, s.full_name, sc.owner_user_id AS owner, ou.full_name AS owner_ten,
        (SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = sc.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) AS lop
      , k.nhan, k.lop_id, (SELECT code FROM classes WHERE id = k.lop_id) AS ma_lop, k.hv_id, (SELECT full_name FROM students WHERE id = k.hv_id) AS hv_ten
      , COALESCE((SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = sc.student_id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1), s.branch_id,
        (SELECT branch_id FROM students WHERE id = k.hv_id)) AS cn_hv
      FROM viec_theo_doi t
      LEFT JOIN viec_khoa k ON (t.loai IN ('cham', 'bc_ph') OR t.loai IN (SELECT value FROM json_each(?3))) AND k.id = t.ref_id
      LEFT JOIN sos_cases sc ON t.loai = 'case' AND sc.id = t.ref_id
      LEFT JOIN students s ON s.id = sc.student_id
      LEFT JOIN users ou ON ou.id = sc.owner_user_id
     WHERE t.user_id = ?1 AND (t.loai IN ('cham', 'bc_ph', 'case') OR t.loai IN (SELECT value FROM json_each(?3))) AND (k.id IS NOT NULL OR sc.status != 'done' OR sc.closed_at >= ?2)`)
    .all(p.userId, tu, JSON.stringify(BANG_NHAC)) as any[];
  if (!rows.length) return [];
  const out = new Map<LoaiTheoDoiViec, { mo: DongTdViec[]; vuaXong: DongTdViec[] }>();
  const them = (d: DongTdViec) => { const g = out.get(d.loai) ?? out.set(d.loai, { mo: [], vuaXong: [] }).get(d.loai)!; (d.trangThai === 'mo' ? g.mo : g.vuaXong).push(d); };
  /* Người giữ việc chấm / Báo cáo PH (phần `u{người}` / `bc-ph:{người}`) → lớp của các khoá đang theo dõi. */
  const giu = new Map<number, Set<number>>();
  for (const r of rows) {
    const m = r.loai === 'cham' ? KHOA_CHAM.exec(r.khoa ?? '') : r.loai === 'bc_ph' ? KHOA_BC.exec(r.khoa ?? '') : null;
    if (!m) continue;
    r.u = Number(r.loai === 'cham' ? m[2] : m[1]); r.lopId = Number(r.loai === 'cham' ? m[1] : m[2]);
    if (r.u !== p.userId) (giu.get(r.u) ?? giu.set(r.u, new Set()).get(r.u)!).add(r.lopId);
  }
  /* N287 ③ (PR-83): người theo dõi xem được ĐÚNG việc mình theo dõi (thay lọc `xemDuoc` của #2442) — việc dựng bằng vai người giữ việc bên dưới. */
  for (const r of rows) r.xem = r.loai === 'case' || r.lopId != null;
  for (const [u, lops] of giu) for (const l of [...lops]) if (!rows.some((r) => r.xem && r.u === u && r.lopId === l)) lops.delete(l);
  for (const [u, lops] of giu) if (!lops.size) giu.delete(u);
  const moc = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || today;
  /* Chi nhánh của dòng: lớp của việc → HV → khoá đợt Báo cáo PH (`bc-dot:{chi nhánh}:…`). */
  const cnCua = (r: any): number | null => bangLop().get(r.lopId ?? r.lop_id)?.branchId ?? r.cn_hv ?? (Number(/^bc-dot:(\d+):/.exec(r.khoa ?? '')?.[1]) || null);
  const ctCua = (id: number | null | undefined) => (id ? bangLop().get(id)?.ct ?? null : null);
  const viecMo = new Map<string, { han: string | null; quaHan: boolean; lop: string | null; ten: string; nhan: string; viec?: WorkItem }>();
  for (const [u, lops] of giu) {
    const pu = loadPrincipal(u);
    if (rows.some((r) => r.loai === 'cham' && r.u === u)) {
      const dongs: BaiChuaCham[] = [];
      for (const a of listAttempts(pu, { chiDangHoc: true, chiConO: true, classIds: [...lops] }).rows as any[]) {
        if (a.status === 'cancelled') continue;
        for (const c of (a.myPendingDetail ?? []) as any[]) dongs.push({ classId: a.classId ?? null, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, luotLop: a.luotLop, kind: a.kind ?? null,
          attemptId: a.id, studentId: a.studentId, studentName: a.studentName, skill: c.skill, deadline: c.deadline, ownerId: u, overdue: !!c.overdue, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null });
      }
      for (const it of dongs.length ? gomBaiNhapDiem(pu, today, ctCua, dongs) : []) {
        /* Đợt 7 · Việc 2: việc đã giao người khác (ghi đè `cham`) — Phụ trách là người được giao (ghi đè nhớ theo request, 0 câu thêm). */
        const gd = ghiDeHieuLuc().get(`cham|${it.key}`);
        const ten = gd ? gd.ten ?? '' : pu.fullName;
        viecMo.set(`cham|${it.key}`, { han: it.due, quaHan: it.urgency === 'overdue', lop: it.classCode, ten, nhan: it.statusLabel ?? 'Chưa nhập điểm',
          viec: { ...it, mine: false, owner: ten, ...(gd ? { ownerId: gd.pt } : {}) } });
      }
    }
    if (rows.some((r) => r.loai === 'bc_ph' && r.u === u)) {
      for (const v of viecBaoCaoPhGv([{ userId: u, assignments: pu.assignments, lopCu: pu.lopPcHet }], today, moc)) {
        viecMo.set(`bc_ph|bc-ph:${v.userId}:${v.classId}:${v.dot}`, { han: v.han, quaHan: v.han < today, lop: v.code, ten: v.ten, nhan: `còn ${v.thieu}/${v.soEm} HV` });
      }
    }
  }
  /* Đợt 3 · Việc 8 (8.3): dòng nhắc tôi theo dõi — còn mở ⇔ `trangThaiNhac`. Hết → "Xong" với tên đã nhớ (`viec_khoa.nhan`). Gom lượt (`trangThaiNhacNhieu`).
     ponytail: dòng nhắc không có ngày xong → nằm ở "Vừa xong" tới khi bỏ theo dõi; thêm cột xong vào `viec_khoa` nếu chủ SP cần cắt 7 ngày. */
  type Nhac = Exclude<LoaiNhac, 'no_owner'>;
  const ttNhac = trangThaiNhacNhieu(rows.filter((r) => r.loai.startsWith('k:') && r.khoa).map((r) => ({ loai: r.loai.slice(2) as Nhac, khoa: r.khoa! })), today);
  /* N551: cùng các chi nhánh như `trangThaiNhacNhieu` → đọc bản đã nhớ, 0 câu. */
  const cnBc = [...new Set(rows.filter((r) => r.loai === 'k:bc_ph_dot').map((r) => Number(/^bc-dot:(\d+):/.exec(r.khoa ?? '')?.[1])).filter((n) => n > 0))];
  const dotBc = new Map(dongTheoDoiBcPh(cnBc, today).map((d) => [d.key, d])), cnMo = cnTheoDoiBc(p, VAI_XEM_TD);
  const chuBc = (khoa: string): Pick<DongTdViec, 'dotBc'> => {
    const d = dotBc.get(khoa);
    if (!d) return {};
    const { studentName, statusLabel, contextLabel } = truongDongBc(d);
    return { dotBc: { studentName, statusLabel, contextLabel: cnMo.includes(d.chiNhanh) ? contextLabel : null } };
  };
  for (const r of rows) {
    if (!r.loai.startsWith('k:') || !r.khoa) continue;
    const loai = r.loai.slice(2) as Nhac;
    const it = ttNhac.get(r.khoa) ?? null;
    if (it?.ptId === p.userId) continue;
    /* Đợt 7 · Việc 1: dòng nhắc MT mở panel của chính việc (Lịch MT / Chốt ngày thi) → kèm dòng Công việc; đã xong → dòng tối thiểu (lộ trình đọc lại). */
    const mt = (LOAI_NHAC_MT as readonly string[]).includes(loai);
    const viec: WorkItem | undefined = !mt ? undefined : it?.it ? { ...it.it, mine: false }
      : { key: r.khoa, group: 'missing_data', studentId: r.hv_id ?? null, studentName: r.hv_ten ?? null, classId: r.lop_id ?? null, classCode: r.ma_lop ?? null,
        tieuDe: r.nhan ?? tenNhom(loai), ...(loai === 'du_kien_thi' ? { kind: 'thi' } : {}), cycleId: loTrinhNhacMt(loai, r.khoa), mine: false } as unknown as WorkItem;
    them({ loai, refId: r.ref_id, khoa: r.khoa, tieuDe: (loai === 'bc_ph_dot' && r.nhan ? tenDotBcPh(r.nhan) : r.nhan) ?? `${tenNhom(loai)}${r.ma_lop ? ` · ${r.ma_lop}` : ''}`, studentId: r.hv_id ?? null, studentName: r.hv_ten ?? null,
      classCode: r.ma_lop ?? it?.it?.classCode ?? null, phuTrach: it?.pt ?? null, han: it?.han ?? null, quaHan: !!it?.han && it.han < today, trangThai: it ? 'mo' : 'xong',
      nhanTrangThai: it ? it.nhan ?? 'Đang mở' : 'Xong', xongLuc: null, cn: cnCua(r), ...(viec ? { viec } : {}), ...(loai === 'bc_ph_dot' ? chuBc(r.khoa) : {}) });
  }
  for (const r of rows) {
    if (!r.xem) continue;
    if (r.loai === 'case') {
      if (r.owner === p.userId) continue;
      const xong = r.status === 'done';
      them({ loai: 'case', refId: r.ref_id, khoa: String(r.ref_id), tieuDe: `Case ${CASE_CATEGORY_SHORT[(r.category ?? r.topic) as CaseCategory] ?? ''}`.trim(), studentId: r.student_id,
        studentName: r.full_name, classCode: r.lop ?? null, phuTrach: r.owner_ten ?? null, han: null, quaHan: false, trangThai: xong ? 'xong' : 'mo', nhanTrangThai: xong ? 'Đã đóng' : 'Đang mở',
        xongLuc: xong ? r.closed_at : null, cn: cnCua(r) });
      continue;
    }
    const v = r.u !== p.userId ? viecMo.get(`${r.loai}|${r.khoa}`) : undefined;
    if (!v) continue;
    them({ loai: r.loai, refId: r.ref_id, khoa: r.khoa, tieuDe: `${tenNhom(r.loai as LoaiTheoDoiViec)} · ${v.lop ?? ''}`, studentId: null, studentName: null, classCode: v.lop,
      phuTrach: v.ten, han: v.han, quaHan: v.quaHan, trangThai: 'mo', nhanTrangThai: v.nhan, xongLuc: null, cn: cnCua(r), ...(v.viec ? { viec: v.viec } : {}) });
  }
  const xep = (a: DongTdViec, b: DongTdViec) => Number(b.quaHan) - Number(a.quaHan) || (a.han ?? '9999').localeCompare(b.han ?? '9999');
  return ([...LOAI_THEO_DOI_VIEC, 'khai_bac', 'ky_vong', 'bc_ph_dot', ...LOAI_NHAC_MT] as const).filter((l) => out.has(l)).map((l) => ({ loai: l, ten: tenNhom(l), mo: out.get(l)!.mo.filter((d) => !(d.quaHan && quaHan30(d.han, today))).sort(xep),   // N81: như câu chính
    vuaXong: out.get(l)!.vuaXong.sort((a, b) => (b.xongLuc ?? '').localeCompare(a.xongLuc ?? '')) })).filter((g) => g.mo.length || g.vuaXong.length);
}
