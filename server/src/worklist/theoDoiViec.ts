/**
 * PR Theo dõi việc chấm / Báo cáo PH / Case (PTA 02/12, kiểu #2432 việc chính SOS) — khối đầu N113 có ô Theo dõi + thanh Nhật ký cho ba loại việc có luồng riêng
 * (không phải `LOAI_GIAO`): người theo dõi lưu `viec_theo_doi`, lịch sử thêm / bỏ `viec_giao_lan` (truong 'theo_doi': moi = thêm, cu = bỏ).
 *   · `cham`  — việc Nhập điểm một người (khoá Công việc `score:{lớp}|{loại}|p{tuần}|u{người}`) · `bc_ph` — Viết Báo cáo PH (`bc-ph:{người}:{lớp}:{đợt}`):
 *     việc TÍNH KHI ĐỌC, không id → bảng phụ `viec_khoa(id, loai, khoa)` cấp id lần đầu có người theo dõi (đọc không tạo dòng).
 *   · `case`  — Case (khoá = id Case).
 * Quyền: thêm / bỏ người khác = người sửa được việc (chấm: người giữ việc hoặc Head lớp — `qlDiem`; Báo cáo PH: người giữ phần hoặc Head / Quản trị — `quyenBc`;
 * Case: `SOS_EDIT` của Case); ai cũng tự bỏ mình. Người được thêm: có vai đang hiệu lực ở chi nhánh của việc (`kiemNguoiNhanLo`).
 * Đọc: MỘT câu (id + người theo dõi + Nhật ký) sau câu kiểm quyền / chi nhánh. Không đụng `/my-work`.
 * PR ① (N167, bảng L01a): Case có người theo dõi MẶC ĐỊNH tính khi đọc (`theoDoiMacDinh` nhóm 'case' — Head CN · GĐCN · GVCN · GV lớp, trừ người phụ trách), không dòng;
 * tự bỏ = một dòng lịch sử "bỏ" (T1), thêm lại = dòng lịch sử "thêm". Chấm / Báo cáo PH: không có (L01a "không có").
 */
import { db, tx } from '../db.ts';
import { bangLop, boVaiBpxl, can, loadPrincipal, phanCongDangHoatDong, qlDiem, type Principal } from '../permissions.ts';
import { CASE_CATEGORY_SHORT, PERMISSIONS, VAI_GDCN, quaHan30, type CaseCategory } from '../../../shared/domain/index.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { listAttempts } from '../fasttrack/attempts.ts';
import { gomBaiNhapDiem, type BaiChuaCham, type WorkItem } from './mywork.ts';
import { viecBaoCaoPhGv } from '../classes/xuatBaoCaoPh.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { badRequest, forbidden, loi, notFound, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { kiemNguoiNhanLo } from './giaoViec.ts';
import { quyenBc } from '../classes/baoCaoPh.ts';
import { ctxSuaCaseNhieu } from '../cases/cases.ts';
import { daBoTheoLichSu, gvcnCuaLop, theoDoiMacDinh, type NguoiMacDinh } from './theoDoiMacDinh.ts';

export const LOAI_THEO_DOI_VIEC = ['cham', 'bc_ph', 'case'] as const;
export type LoaiTheoDoiViec = (typeof LOAI_THEO_DOI_VIEC)[number];

/** Bảng phụ (migrate `prTheoDoiViec`, `schema.sql`). */
export const BANG_VIEC_KHOA = `CREATE TABLE IF NOT EXISTS viec_khoa (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, khoa TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_khoa ON viec_khoa(loai, khoa);`;

export type TheoDoiViec = {
  loai: LoaiTheoDoiViec; khoa: string;
  /** `vai` + `nguon: 'mac_dinh'` = người theo dõi mặc định (PR ①, không dòng). */
  theoDoi: { id: number; ten: string | null; vai?: string; nguon?: 'mac_dinh' }[];
  /** Nhật ký: lần thêm / bỏ người theo dõi (cũ → mới), `ten` = người được thêm / bỏ. */
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten: string | null }[];
  coTheSua: boolean; branchId: number | null;
};

const KHOA_CHAM = /^score:(\d+)\|[a-z0-9_]+\|p\d+\|u(\d+)$/;
const KHOA_BC = /^bc-ph:(\d+):(\d+):[^\s]+$/;

type CtxCase = NonNullable<ReturnType<ReturnType<typeof ctxSuaCaseNhieu>['get']>>;
/** Phần việc dùng để xét quyền: chấm / Báo cáo PH — lớp + người giữ (từ khoá); Case — ngữ cảnh sửa Case. */
type QuyenViec = { loai: LoaiTheoDoiViec; lopId: number | null; nguoi: number | null; branchId: number | null; ctx: CtxCase | null };
/** Sửa được việc (thêm / bỏ người theo dõi khác): chấm — người giữ hoặc Head lớp (`qlDiem`); Báo cáo PH — người giữ phần hoặc `vietHo`; Case — `SOS_EDIT`. */
function suaDuoc(q: Principal, v: QuyenViec): boolean {
  if (v.loai === 'case') return can(q, PERMISSIONS.SOS_EDIT, v.ctx!);
  return v.nguoi === q.userId || (v.loai === 'cham' ? qlDiem(q, { classId: v.lopId! }) : v.branchId !== null && quyenBc(q, { id: v.lopId!, branch_id: v.branchId }).vietHo);
}
/**
 * Xem được việc (người xem · người ĐƯỢC THÊM theo dõi · dòng tab Đang theo dõi): sửa được hoặc `STUDENT_VIEW` lớp / HV — KHÔNG tính vai BPXL (N57: BPXL chỉ xếp lịch,
 * không đọc điểm / Case / Báo cáo PH — như `KHUNG_KHONG_BPXL`). 0 câu (quyền nạp sẵn trong principal).
 */
function xemDuoc(q0: Principal, v: QuyenViec): boolean {
  const q = boVaiBpxl(q0);
  if (suaDuoc(q, v)) return true;
  return v.loai === 'case' ? can(q, PERMISSIONS.STUDENT_VIEW, { classId: v.ctx!.classId ?? null, studentId: v.ctx!.studentId ?? null })
    : can(q, PERMISSIONS.STUDENT_VIEW, { classId: v.lopId });
}

/** Việc của khoá: chi nhánh + người sửa được (một câu lớp / Case). Khoá sai dạng → 400; lớp / Case không có → 404. */
function viecCua(p: Principal, loai: string, khoa: string): QuyenViec & { khoa: string; refCase: number | null; coTheSua: boolean; xem: boolean; ten: string } {
  const k = String(khoa ?? '');
  if (loai === 'cham' || loai === 'bc_ph') {
    const m = loai === 'cham' ? KHOA_CHAM.exec(k) : KHOA_BC.exec(k);
    if (!m) throw badRequest('Khoá việc không hợp lệ.');
    const lopId = Number(loai === 'cham' ? m[1] : m[2]), nguoi = Number(loai === 'cham' ? m[2] : m[1]);
    const lop = db().prepare('SELECT id, branch_id, code FROM classes WHERE id = ?').get(lopId) as { id: number; branch_id: number | null; code: string } | undefined;
    if (!lop) throw notFound('Không tìm thấy lớp của việc.');
    const q: QuyenViec = { loai, lopId: lop.id, nguoi, branchId: lop.branch_id, ctx: null };
    return { ...q, khoa: k, refCase: null, coTheSua: suaDuoc(p, q), xem: xemDuoc(p, q), ten: `${loai === 'cham' ? 'Nhập điểm' : 'Báo cáo PH'} · ${lop.code}` };
  }
  if (loai === 'case') {
    const id = Number(k);
    if (!Number.isInteger(id) || id <= 0) throw badRequest('Khoá việc không hợp lệ.');
    const ctx = ctxSuaCaseNhieu([id]).get(id);
    if (!ctx) throw notFound('Không tìm thấy Case');
    const cn = ctx.classId ? (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(ctx.classId) as { branch_id: number | null } | undefined)?.branch_id ?? null
      : (db().prepare('SELECT branch_id FROM students WHERE id = ?').get(ctx.studentId) as { branch_id: number | null } | undefined)?.branch_id ?? null;
    const q: QuyenViec = { loai, lopId: ctx.classId ?? null, nguoi: null, branchId: cn, ctx };
    return { ...q, khoa: String(id), refCase: id, coTheSua: suaDuoc(p, q), xem: xemDuoc(p, q), ten: `Case #${id}` };
  }
  throw badRequest('Loại việc không hợp lệ.');
}

/** PR ①: người theo dõi mặc định của Case (0 câu — vai + phân công đã nhớ). `owner` = người phụ trách Case (không theo dõi việc của mình). */
const macDinhCase = (v: QuyenViec, owner: number | null, daBo?: (u: number) => boolean): NguoiMacDinh[] => (v.loai !== 'case' ? []
  : theoDoiMacDinh({ nhom: 'case', cn: v.branchId, lop: [v.lopId], gvcn: gvcnCuaLop(v.lopId), tru: [owner], daBo }));
const ownerCase = (id: number | null) => (id === null ? null : (db().prepare('SELECT owner_user_id AS o FROM sos_cases WHERE id = ?').get(id) as { o: number | null } | undefined)?.o ?? null);
const lanTheoDoi = (loai: string, id: number) => db().prepare(`SELECT truong, cu, moi FROM viec_giao_lan WHERE loai = ? AND ref_id = ? AND truong = 'theo_doi' ORDER BY id`).all(loai, id) as
  { truong: string; cu: string | null; moi: string | null }[];

/** Đọc: id (bảng phụ / Case) + người theo dõi + Nhật ký — MỘT câu (+ tên người mặc định chưa có dòng: một câu, chỉ Case). */
function doc(v: ReturnType<typeof viecCua>): TheoDoiViec {
  const nguon = v.refCase !== null ? 'SELECT ?3 AS id' : 'SELECT id FROM viec_khoa WHERE loai = ?1 AND khoa = ?2';
  const r = db().prepare(`SELECT
      json((SELECT json_group_array(json_object('id', u.id, 'ten', u.full_name)) FROM viec_theo_doi td JOIN users u ON u.id = td.user_id
        WHERE td.loai = ?1 AND td.ref_id = k.id)) AS td,
      json((SELECT json_group_array(json_object('truong', l.truong, 'cu', l.cu, 'moi', l.moi, 'nguoi', lu.full_name, 'luc', l.luc,
          'ten', (SELECT full_name FROM users WHERE id = COALESCE(l.moi, l.cu))))
        FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi WHERE l.loai = ?1 AND l.ref_id = k.id)) AS lan,
      (SELECT owner_user_id FROM sos_cases WHERE id = ?3) AS owner
    FROM (${nguon}) k`).get(v.loai, v.khoa, v.refCase) as { td: string | null; lan: string | null; owner: number | null } | undefined;
  const lichSu = (JSON.parse(r?.lan ?? '[]') as TheoDoiViec['lichSu']).filter((l) => l && l.luc).sort((a, b) => a.luc.localeCompare(b.luc));
  const theoDoi: TheoDoiViec['theoDoi'] = JSON.parse(r?.td ?? '[]');
  const md = macDinhCase(v, r?.owner ?? null, daBoTheoLichSu(lichSu)).filter((x) => !theoDoi.some((t) => t.id === x.u));
  if (md.length) {
    const ten = new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(md.map((x) => x.u))) as any[]).map((u) => [u.id, u.full_name]));
    for (const x of md) theoDoi.push({ id: x.u, ten: ten.get(x.u) ?? null, vai: x.k, nguon: 'mac_dinh' });
  }
  return { loai: v.loai, khoa: v.khoa, theoDoi, lichSu, coTheSua: v.coTheSua, branchId: v.branchId };
}

export function docTheoDoiViec(p: Principal, loai: string, khoa: string): TheoDoiViec {
  const v = viecCua(p, loai, khoa);
  if (!v.xem) throw forbidden('Bạn không xem được việc này.');
  return doc(v);
}

/** id của việc — Case: id Case; chấm / Báo cáo PH: dòng `viec_khoa` (tạo nếu chưa có). Gọi TRONG giao dịch. */
function idCua(v: ReturnType<typeof viecCua>, taoNeuThieu: boolean): number | null {
  if (v.refCase !== null) return v.refCase;
  if (taoNeuThieu) db().prepare('INSERT INTO viec_khoa (loai, khoa, tao_luc) VALUES (?, ?, ?) ON CONFLICT(loai, khoa) DO NOTHING').run(v.loai, v.khoa, nowIso());
  return (db().prepare('SELECT id FROM viec_khoa WHERE loai = ? AND khoa = ?').get(v.loai, v.khoa) as { id: number } | undefined)?.id ?? null;
}

export function themTheoDoiViec(p: Principal, loai: string, khoa: string, body: { userIds?: unknown }): TheoDoiViec {
  const v = viecCua(p, loai, khoa);
  const tho = (Array.isArray(body.userIds) ? body.userIds : [body.userIds]).slice(0, 20);
  /* PR ① (T1): người theo dõi mặc định (Case) tự thêm lại sau khi đã bỏ — không cần quyền sửa việc. */
  const md = new Set(macDinhCase(v, ownerCase(v.refCase)).map((x) => x.u));
  const tuThemLai = !v.coTheSua && tho.length === 1 && Number(tho[0]) === p.userId && md.has(p.userId);
  if (!v.coTheSua && !tuThemLai) throw forbidden('Chỉ người giữ việc hoặc Head thêm được người theo dõi.');
  const ds = tuThemLai ? [p.userId] : kiemNguoiNhanLo(tho, v.branchId);
  if (!ds.length) throw badRequest('Chọn người theo dõi.');
  /* Rà PTA #2442: người được thêm phải XEM được việc (BPXL / không có quyền xem lớp · HV → tab Đang theo dõi lộ tên HV / lớp / Case). Mỗi người một câu nạp vai. */
  const khong = ds.map((id) => loadPrincipal(id)).filter((q) => !xemDuoc(q, v));
  if (khong.length) throw loi(400, '{ten} không xem được việc này — chọn người khác.', { ten: khong.map((q) => q.fullName).join(', ') });
  tx(() => {
    const id = idCua(v, true)!;
    const luc = nowIso();
    /* Người mặc định: không dòng — đang bỏ thì một dòng lịch sử "thêm" (hết bỏ), đang theo dõi thì thôi. */
    const daBo = md.size ? daBoTheoLichSu(lanTheoDoi(v.loai, id)) : () => false;
    const moi = [...(db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, CAST(value AS INTEGER), 'tay', ?3, ?4 FROM json_each(?5) WHERE true
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING RETURNING user_id`).all(v.loai, id, p.userId, luc, JSON.stringify(ds.filter((u) => !md.has(u)))) as { user_id: number }[]).map((r) => r.user_id),
      ...ds.filter((u) => md.has(u) && daBo(u))];
    if (!moi.length) return;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, ?2, 'theo_doi', NULL, value, ?3, ?4 FROM json_each(?5)`)
      .run(v.loai, id, p.userId, luc, JSON.stringify(moi.map(String)));
    writeAudit({ actorUserId: p.userId, action: 'theo_doi_viec.theo_doi', entityType: v.loai, entityId: id, entityLabel: v.ten, after: { khoa: v.khoa, them: moi } });
  });
  return doc(v);
}

export function boTheoDoiViec(p: Principal, loai: string, khoa: string, uid: number): TheoDoiViec {
  const v = viecCua(p, loai, khoa);
  if (uid !== p.userId && !v.coTheSua) throw forbidden('Chỉ người giữ việc hoặc Head bỏ được người theo dõi khác.');
  tx(() => {
    const id = idCua(v, false);
    if (id === null) return;
    /* PR ① (T1): bỏ người mặc định (không dòng) = một dòng lịch sử "bỏ" — điều kiện ẩn khi đọc. */
    if (!db().prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?').run(v.loai, id, uid).changes
      && !macDinhCase(v, ownerCase(v.refCase), v.loai === 'case' ? daBoTheoLichSu(lanTheoDoi(v.loai, id)) : undefined).some((x) => x.u === uid)) return;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'theo_doi', ?, NULL, ?, ?)`).run(v.loai, id, String(uid), p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'theo_doi_viec.theo_doi', entityType: v.loai, entityId: id, entityLabel: v.ten, after: { khoa: v.khoa, bo: uid } });
  });
  return doc(v);
}

/** Dòng tab "Đang theo dõi" — cùng dáng `DongTheoDoi` (giaoViec.ts); `khoa` = khoá việc (mở panel), `viec` = dòng Công việc của việc chấm (panel Nhập điểm cần lượt / tuần). */
export type DongTdViec = { loai: LoaiTheoDoiViec; refId: number; khoa: string; tieuDe: string; studentId: number | null; studentName: string | null; classCode: string | null;
  phuTrach: string | null; han: string | null; quaHan: boolean; trangThai: 'mo' | 'xong'; nhanTrangThai: string; xongLuc: string | null; viec?: WorkItem };
const TEN_NHOM: Record<LoaiTheoDoiViec, string> = { cham: 'Nhập điểm', bc_ph: 'Báo cáo PH', case: 'Case' };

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
      FROM viec_theo_doi t
      LEFT JOIN viec_khoa k ON t.loai IN ('cham', 'bc_ph') AND k.id = t.ref_id
      LEFT JOIN sos_cases sc ON t.loai = 'case' AND sc.id = t.ref_id
      LEFT JOIN students s ON s.id = sc.student_id
      LEFT JOIN users ou ON ou.id = sc.owner_user_id
     WHERE t.user_id = ? AND t.loai IN ('cham', 'bc_ph', 'case') AND (k.id IS NOT NULL OR sc.status != 'done' OR sc.closed_at >= ?)`).all(p.userId, tu) as any[];
  /* PR ① (N167): Case mà tôi theo dõi MẶC ĐỊNH (`macDinhCase` — CÙNG hàm với panel), không dòng. Ứng viên: HV đang học ở chi nhánh tôi làm Head / GĐCN hoặc lớp tôi dạy
     (một câu theo chỉ mục `idx_case_student`; 0 câu khi không có vai / lớp) — trừ Case đã có dòng, Case tôi phụ trách, Case tôi đã bỏ (lịch sử cùng câu). */
  const cnQl = [...new Set(p.grants.filter((g) => (g.roleKey === 'manager' || g.roleKey === VAI_GDCN) && g.branchId !== null).map((g) => g.branchId))];
  const lopDay = [...new Set(phanCongDangHoatDong().filter((r) => r.userId === p.userId).map((r) => r.classId))];
  if (cnQl.length || lopDay.length) {
    const daCo = new Set(rows.filter((r) => r.loai === 'case').map((r) => r.ref_id));
    for (const r of db().prepare(`SELECT 'case' AS loai, sc.id AS ref_id, NULL AS khoa, sc.status, sc.closed_at, sc.student_id, sc.category, sc.topic, s.full_name, sc.owner_user_id AS owner,
          ou.full_name AS owner_ten, c.code AS lop, c.id AS lop_id, c.branch_id AS cn
        FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN sos_cases sc ON sc.student_id = e.student_id JOIN students s ON s.id = sc.student_id
        LEFT JOIN users ou ON ou.id = sc.owner_user_id
       WHERE e.status = 'active' AND (c.branch_id IN (SELECT value FROM json_each(?3)) OR c.id IN (SELECT value FROM json_each(?4)))
         AND (sc.status != 'done' OR sc.closed_at >= ?2) AND sc.owner_user_id IS NOT ?1
         AND NOT EXISTS (SELECT 1 FROM viec_theo_doi t WHERE t.loai = 'case' AND t.ref_id = sc.id AND t.user_id = ?1)
         AND NOT COALESCE((SELECT l.moi IS NULL FROM viec_giao_lan l WHERE l.loai = 'case' AND l.ref_id = sc.id AND l.truong = 'theo_doi' AND (l.cu = ?5 OR l.moi = ?5)
           ORDER BY l.id DESC LIMIT 1), 0)
       ORDER BY e.id DESC`).all(p.userId, tu, JSON.stringify(cnQl), JSON.stringify(lopDay), String(p.userId)) as any[]) {
      if (daCo.has(r.ref_id)) continue;   // HV nhiều lớp đang học: lớp mới nhất (như `ctxSuaCaseNhieu`)
      daCo.add(r.ref_id);
      if (macDinhCase({ loai: 'case', lopId: r.lop_id, nguoi: null, branchId: r.cn, ctx: null }, r.owner).some((x) => x.u === p.userId)) rows.push({ ...r, md: true });
    }
  }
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
  /* Rà PTA #2442: lọc lại theo quyền XEM lúc đọc (quyền đổi sau khi thêm) — cùng `xemDuoc` với panel; Case: ngữ cảnh đọc một lô (1 câu khi có Case). */
  /* Case mặc định (`md`): ứng viên đã chọn theo lớp / chi nhánh của tôi → quyền xem theo LỚP (0 câu; theo HV thì mỗi em một câu tra chi nhánh). */
  const ctxCase = rows.some((r) => r.loai === 'case' && !r.md) ? ctxSuaCaseNhieu(rows.filter((r) => r.loai === 'case' && !r.md).map((r) => r.ref_id)) : new Map<number, CtxCase>();
  for (const r of rows) {
    const ctx = r.loai !== 'case' ? null : r.md ? { classId: r.lop_id, studentId: null, skill: r.topic === 'tong_hop' ? undefined : r.topic ?? undefined } as CtxCase : ctxCase.get(r.ref_id) ?? null;
    r.xem = r.loai === 'case' ? !!ctx && xemDuoc(p, { loai: 'case', lopId: ctx.classId ?? null, nguoi: null, branchId: null, ctx })
      : r.lopId != null && xemDuoc(p, { loai: r.loai, lopId: r.lopId, nguoi: r.u, branchId: bangLop().get(r.lopId)?.branchId ?? null, ctx: null });
  }
  for (const [u, lops] of giu) for (const l of [...lops]) if (!rows.some((r) => r.xem && r.u === u && r.lopId === l)) lops.delete(l);
  for (const [u, lops] of giu) if (!lops.size) giu.delete(u);
  const moc = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || today;
  const ctCua = (id: number | null | undefined) => (id ? bangLop().get(id)?.ct ?? null : null);
  const viecMo = new Map<string, { han: string | null; quaHan: boolean; lop: string | null; ten: string; nhan: string; viec?: WorkItem }>();
  for (const [u, lops] of giu) {
    const pu = loadPrincipal(u);
    if (rows.some((r) => r.loai === 'cham' && r.u === u)) {
      const dongs: BaiChuaCham[] = [];
      for (const a of listAttempts(pu, { chiDangHoc: true, chiConO: true, classIds: [...lops] }).rows as any[]) {
        if (a.status === 'cancelled') continue;
        for (const c of (a.myPendingDetail ?? []) as any[]) dongs.push({ classId: a.classId ?? null, classCode: a.classCode ?? null, attemptNo: a.attemptNo ?? null, kind: a.kind ?? null,
          attemptId: a.id, studentId: a.studentId, studentName: a.studentName, skill: c.skill, deadline: c.deadline, ownerId: u, overdue: !!c.overdue, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null });
      }
      for (const it of dongs.length ? gomBaiNhapDiem(pu, today, ctCua, dongs) : []) {
        viecMo.set(`cham|${it.key}`, { han: it.due, quaHan: it.urgency === 'overdue', lop: it.classCode, ten: pu.fullName, nhan: it.statusLabel ?? 'Chưa nhập điểm',
          viec: { ...it, mine: false, owner: pu.fullName } });
      }
    }
    if (rows.some((r) => r.loai === 'bc_ph' && r.u === u)) {
      for (const v of viecBaoCaoPhGv([{ userId: u, assignments: pu.assignments, lopCu: pu.lopPcHet }], today, moc)) {
        viecMo.set(`bc_ph|bc-ph:${v.userId}:${v.classId}:${v.dot}`, { han: v.han, quaHan: v.han < today, lop: v.code, ten: v.ten, nhan: `còn ${v.thieu}/${v.soEm} HV` });
      }
    }
  }
  for (const r of rows) {
    if (!r.xem) continue;
    if (r.loai === 'case') {
      if (r.owner === p.userId) continue;
      const xong = r.status === 'done';
      them({ loai: 'case', refId: r.ref_id, khoa: String(r.ref_id), tieuDe: `Case ${CASE_CATEGORY_SHORT[(r.category ?? r.topic) as CaseCategory] ?? ''}`.trim(), studentId: r.student_id,
        studentName: r.full_name, classCode: r.lop ?? null, phuTrach: r.owner_ten ?? null, han: null, quaHan: false, trangThai: xong ? 'xong' : 'mo', nhanTrangThai: xong ? 'Đã đóng' : 'Đang mở',
        xongLuc: xong ? r.closed_at : null });
      continue;
    }
    const v = r.u !== p.userId ? viecMo.get(`${r.loai}|${r.khoa}`) : undefined;
    if (!v) continue;
    them({ loai: r.loai, refId: r.ref_id, khoa: r.khoa, tieuDe: `${TEN_NHOM[r.loai as LoaiTheoDoiViec]} · ${v.lop ?? ''}`, studentId: null, studentName: null, classCode: v.lop,
      phuTrach: v.ten, han: v.han, quaHan: v.quaHan, trangThai: 'mo', nhanTrangThai: v.nhan, xongLuc: null, ...(v.viec ? { viec: v.viec } : {}) });
  }
  const xep = (a: DongTdViec, b: DongTdViec) => Number(b.quaHan) - Number(a.quaHan) || (a.han ?? '9999').localeCompare(b.han ?? '9999');
  return LOAI_THEO_DOI_VIEC.filter((l) => out.has(l)).map((l) => ({ loai: l, ten: TEN_NHOM[l], mo: out.get(l)!.mo.filter((d) => !(d.quaHan && quaHan30(d.han, today))).sort(xep),   // N81: như câu chính
    vuaXong: out.get(l)!.vuaXong.sort((a, b) => (b.xongLuc ?? '').localeCompare(a.xongLuc ?? '')) })).filter((g) => g.mo.length || g.vuaXong.length);
}
