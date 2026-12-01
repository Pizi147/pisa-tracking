/**
 * PR Theo dõi việc chấm / Báo cáo PH / Case (PTA 02/12, kiểu #2432 việc chính SOS) — khối đầu N113 có ô Theo dõi + thanh Nhật ký cho ba loại việc có luồng riêng
 * (không phải `LOAI_GIAO`): người theo dõi lưu `viec_theo_doi`, lịch sử thêm / bỏ `viec_giao_lan` (truong 'theo_doi': moi = thêm, cu = bỏ).
 *   · `cham`  — việc Nhập điểm một người (khoá Công việc `score:{lớp}|{loại}|p{tuần}|u{người}`) · `bc_ph` — Viết Báo cáo PH (`bc-ph:{người}:{lớp}:{đợt}`):
 *     việc TÍNH KHI ĐỌC, không id → bảng phụ `viec_khoa(id, loai, khoa)` cấp id lần đầu có người theo dõi (đọc không tạo dòng).
 *   · `case`  — Case (khoá = id Case).
 * Quyền: thêm / bỏ người khác = người sửa được việc (chấm: người giữ việc hoặc Head lớp — `qlDiem`; Báo cáo PH: người giữ phần hoặc Head / Quản trị — `quyenBc`;
 * Case: `SOS_EDIT` của Case); ai cũng tự bỏ mình. Người được thêm: có vai đang hiệu lực ở chi nhánh của việc (`kiemNguoiNhanLo`).
 * Đọc: MỘT câu (id + người theo dõi + Nhật ký) sau câu kiểm quyền / chi nhánh. Không đụng `/my-work`.
 */
import { db, tx } from '../db.ts';
import { can, qlDiem, type Principal } from '../permissions.ts';
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { badRequest, forbidden, notFound, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { kiemNguoiNhanLo } from './giaoViec.ts';
import { quyenBc } from '../classes/baoCaoPh.ts';
import { ctxSuaCaseNhieu } from '../cases/cases.ts';

export const LOAI_THEO_DOI_VIEC = ['cham', 'bc_ph', 'case'] as const;
export type LoaiTheoDoiViec = (typeof LOAI_THEO_DOI_VIEC)[number];

/** Bảng phụ (migrate `prTheoDoiViec`, `schema.sql`). */
export const BANG_VIEC_KHOA = `CREATE TABLE IF NOT EXISTS viec_khoa (
  id INTEGER PRIMARY KEY, loai TEXT NOT NULL, khoa TEXT NOT NULL, tao_luc TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_viec_khoa ON viec_khoa(loai, khoa);`;

export type TheoDoiViec = {
  loai: LoaiTheoDoiViec; khoa: string;
  theoDoi: { id: number; ten: string | null }[];
  /** Nhật ký: lần thêm / bỏ người theo dõi (cũ → mới), `ten` = người được thêm / bỏ. */
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten: string | null }[];
  coTheSua: boolean; branchId: number | null;
};

const KHOA_CHAM = /^score:(\d+)\|[a-z0-9_]+\|p\d+\|u(\d+)$/;
const KHOA_BC = /^bc-ph:(\d+):(\d+):[^\s]+$/;

/** Việc của khoá: chi nhánh + người sửa được (một câu lớp / Case). Khoá sai dạng → 400; lớp / Case không có → 404. */
function viecCua(p: Principal, loai: string, khoa: string): { loai: LoaiTheoDoiViec; khoa: string; refCase: number | null; branchId: number | null; coTheSua: boolean; xem: boolean; ten: string } {
  const k = String(khoa ?? '');
  if (loai === 'cham' || loai === 'bc_ph') {
    const m = loai === 'cham' ? KHOA_CHAM.exec(k) : KHOA_BC.exec(k);
    if (!m) throw badRequest('Khoá việc không hợp lệ.');
    const lopId = Number(loai === 'cham' ? m[1] : m[2]), nguoi = Number(loai === 'cham' ? m[2] : m[1]);
    const lop = db().prepare('SELECT id, branch_id, code FROM classes WHERE id = ?').get(lopId) as { id: number; branch_id: number | null; code: string } | undefined;
    if (!lop) throw notFound('Không tìm thấy lớp của việc.');
    const coTheSua = nguoi === p.userId || (loai === 'cham' ? qlDiem(p, { classId: lop.id }) : lop.branch_id !== null && quyenBc(p, { id: lop.id, branch_id: lop.branch_id }).vietHo);
    return { loai, khoa: k, refCase: null, branchId: lop.branch_id, coTheSua, xem: coTheSua || can(p, PERMISSIONS.STUDENT_VIEW, { classId: lop.id }), ten: `${loai === 'cham' ? 'Nhập điểm' : 'Báo cáo PH'} · ${lop.code}` };
  }
  if (loai === 'case') {
    const id = Number(k);
    if (!Number.isInteger(id) || id <= 0) throw badRequest('Khoá việc không hợp lệ.');
    const ctx = ctxSuaCaseNhieu([id]).get(id);
    if (!ctx) throw notFound('Không tìm thấy Case.');
    const cn = ctx.classId ? (db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(ctx.classId) as { branch_id: number | null } | undefined)?.branch_id ?? null
      : (db().prepare('SELECT branch_id FROM students WHERE id = ?').get(ctx.studentId) as { branch_id: number | null } | undefined)?.branch_id ?? null;
    const coTheSua = can(p, PERMISSIONS.SOS_EDIT, ctx);
    return { loai, khoa: String(id), refCase: id, branchId: cn, coTheSua, xem: coTheSua || can(p, PERMISSIONS.STUDENT_VIEW, { classId: ctx.classId ?? null, studentId: ctx.studentId ?? null }), ten: `Case #${id}` };
  }
  throw badRequest('Loại việc không hợp lệ.');
}

/** Đọc: id (bảng phụ / Case) + người theo dõi + Nhật ký — MỘT câu. */
function doc(v: ReturnType<typeof viecCua>): TheoDoiViec {
  const nguon = v.refCase !== null ? 'SELECT ?3 AS id' : 'SELECT id FROM viec_khoa WHERE loai = ?1 AND khoa = ?2';
  const r = db().prepare(`SELECT
      json((SELECT json_group_array(json_object('id', u.id, 'ten', u.full_name)) FROM viec_theo_doi td JOIN users u ON u.id = td.user_id
        WHERE td.loai = ?1 AND td.ref_id = k.id)) AS td,
      json((SELECT json_group_array(json_object('truong', l.truong, 'cu', l.cu, 'moi', l.moi, 'nguoi', lu.full_name, 'luc', l.luc,
          'ten', (SELECT full_name FROM users WHERE id = COALESCE(l.moi, l.cu))))
        FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi WHERE l.loai = ?1 AND l.ref_id = k.id)) AS lan
    FROM (${nguon}) k`).get(v.loai, v.khoa, v.refCase) as { td: string | null; lan: string | null } | undefined;
  const lichSu = (JSON.parse(r?.lan ?? '[]') as TheoDoiViec['lichSu']).filter((l) => l && l.luc).sort((a, b) => a.luc.localeCompare(b.luc));
  return { loai: v.loai, khoa: v.khoa, theoDoi: JSON.parse(r?.td ?? '[]'), lichSu, coTheSua: v.coTheSua, branchId: v.branchId };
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
  if (!v.coTheSua) throw forbidden('Chỉ người giữ việc hoặc Head thêm được người theo dõi.');
  const ds = kiemNguoiNhanLo((Array.isArray(body.userIds) ? body.userIds : [body.userIds]).slice(0, 20), v.branchId);
  if (!ds.length) throw badRequest('Chọn người theo dõi.');
  tx(() => {
    const id = idCua(v, true)!;
    const luc = nowIso();
    const moi = (db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, CAST(value AS INTEGER), 'tay', ?3, ?4 FROM json_each(?5) WHERE true
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING RETURNING user_id`).all(v.loai, id, p.userId, luc, JSON.stringify(ds)) as { user_id: number }[]).map((r) => r.user_id);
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
    if (id === null || !db().prepare('DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ?').run(v.loai, id, uid).changes) return;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'theo_doi', ?, NULL, ?, ?)`).run(v.loai, id, String(uid), p.userId, nowIso());
    writeAudit({ actorUserId: p.userId, action: 'theo_doi_viec.theo_doi', entityType: v.loai, entityId: id, entityLabel: v.ten, after: { khoa: v.khoa, bo: uid } });
  });
  return doc(v);
}
