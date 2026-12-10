/**
 * N194 (chủ SP 10/12, mockup `thiet-ke/v38/binh-luan.html`): BÌNH LUẬN + TRẢ LỜI trong việc. Khoá việc (loai, ref_id):
 *   - `LOAI_GIAO` (khối giao việc) — quyền đọc = `requireDoc` · `van_hanh` (việc tay) — `coQuyenTheoViec` · `case` — `kiemXemCase`.
 * Ai đọc được việc thì đọc + viết + trả lời (người chỉ xem cũng vậy — bình luận không đổi việc). Sửa: chỉ người viết. Xoá mềm + khôi phục: người viết, Quản trị.
 * Trả lời một tầng: `cha_id` = gốc luồng; trả lời một trả lời vẫn vào luồng đó, `tra_loi_id` giữ dòng được trả lời ("↳ tên").
 * Chuông (tin "Cập nhật", không vào số việc): phụ trách · người giao · người theo dõi trừ người viết; trả lời báo thêm người viết dòng gốc + dòng được trả lời.
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { TRAN_CHU_DAI } from '../../../shared/domain/index.ts';
import { notifyLo } from '../platform/audit.ts';
import { LOAI_GIAO, baoTheoDoiLo, docViecBinhLuan, type LoaiGiao } from './giaoViec.ts';
import { coQuyenTheoViec } from './mgmttasks.ts';
import { caseTitleOf, kiemXemCase } from '../cases/cases.ts';
import { kiemXemTuyen } from '../yThuc/tuyen.ts';
import { chaCuaLuot } from '../yThuc/sosCha.ts';

export type LoaiBinhLuan = LoaiGiao | 'van_hanh' | 'case' | 'sos';
export type DongBinhLuan = {
  id: number; chaId: number | null; nguoi: { id: number; ten: string | null; vai: string | null };
  /** null = đã xoá (chỉ còn khi luồng còn trả lời — chỗ mờ "Bình luận đã xoá"). */ noiDung: string | null;
  taoLuc: string; suaLuc: string | null; traLoi: string | null; cuaToi: boolean; xoaDuoc: boolean;
};

export function docLoaiBinhLuan(v: unknown): LoaiBinhLuan {
  if (v === 'van_hanh' || v === 'case' || v === 'sos' || (LOAI_GIAO as readonly unknown[]).includes(v)) return v as LoaiBinhLuan;
  throw badRequest('Loại việc không hợp lệ.');
}

const laQt = (p: Principal) => p.roleKeys.includes('system_admin');

/** Cổng đọc việc + (khi gửi) tiêu đề / người nhận chuông ngoài dòng theo dõi. 403 / 404 như đường đọc việc đó. */
export function congBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number): { tieuDe: string; studentId: number | null; them: () => number[] } {
  if (loai === 'van_hanh') {
    if (!coQuyenTheoViec(p, id)) throw forbidden('Công việc này không được giao cho bạn.');
    return { tieuDe: '', studentId: null, them: () => {
      const t = db().prepare('SELECT created_by FROM tasks WHERE id = ?').get(id) as { created_by: number | null } | undefined;
      return t?.created_by ? [t.created_by] : [];
    } };
  }
  if (loai === 'sos') {   // việc chính SOS (id = lần thi) — panel mở qua tuyến Phối hợp của lượt: cùng cổng đọc
    kiemXemTuyen(p, { loai: 'phoi_hop', khoa: String(id) });
    const o = { tieuDe: 'SOS', studentId: null as number | null, them: () => {   // chỉ khi gửi: đọc việc chính một lần (tên + người nhận chuông)
      const c = chaCuaLuot([id], p).get(id);
      if (c) { o.tieuDe = c.ten; o.studentId = c.studentId; }
      return c ? [c.phuTrach?.id, ...c.theoDoi.map((t) => t.id)].filter((u): u is number => !!u) : [];
    } };
    return o;
  }
  if (loai === 'case') {
    const { c, giu } = kiemXemCase(p, id);
    return { tieuDe: caseTitleOf(c), studentId: c.eff_student_id ?? null, them: () => [c.owner_user_id, ...giu.values()].filter((u): u is number => typeof u === 'number' && u > 0) };
  }
  return docViecBinhLuan(p, loai, id);
}

/* Vai ngắn cạnh tên (mockup): vai đang hoạt động "cao" nhất của người viết — một câu con trong câu đọc, không câu thêm. */
const CHON = `SELECT b.id, b.loai, b.ref_id, b.cha_id, b.nguoi_id, u.full_name AS ten, b.noi_dung, b.tao_luc, b.sua_luc, b.xoa_luc, tu.full_name AS tra_loi_ten,
    (SELECT r.key FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = b.nguoi_id AND ur.status = 'active'
      ORDER BY CASE r.key WHEN 'system_admin' THEN 0 WHEN 'manager' THEN 1 WHEN 'branch_director' THEN 2 WHEN 'cx' THEN 3 WHEN 'lead_consultant' THEN 4
        WHEN 'consultant' THEN 5 WHEN 'teacher' THEN 6 WHEN 'scheduler' THEN 7 ELSE 8 END LIMIT 1) AS vai
  FROM viec_binh_luan b LEFT JOIN users u ON u.id = b.nguoi_id
  LEFT JOIN viec_binh_luan tl ON tl.id = b.tra_loi_id AND tl.id != b.cha_id LEFT JOIN users tu ON tu.id = tl.nguoi_id`;

const raDong = (p: Principal, r: any): DongBinhLuan => ({
  id: r.id, chaId: r.cha_id ?? null, nguoi: { id: r.nguoi_id, ten: r.ten ?? null, vai: r.vai ?? null },
  noiDung: r.xoa_luc ? null : r.noi_dung, taoLuc: r.tao_luc, suaLuc: r.sua_luc ?? null, traLoi: r.tra_loi_ten ?? null,
  cuaToi: r.nguoi_id === p.userId, xoaDuoc: !r.xoa_luc && (r.nguoi_id === p.userId || laQt(p)),
});

/** Danh sách của một việc — MỘT câu. Cũ trên, mới dưới; dòng đã xoá chỉ còn khi là gốc của luồng còn trả lời. */
export function dsBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number): DongBinhLuan[] {
  congBinhLuan(p, loai, id);
  return (db().prepare(`${CHON} WHERE b.loai = ?1 AND b.ref_id = ?2 AND (b.xoa_luc IS NULL
      OR (b.cha_id IS NULL AND EXISTS (SELECT 1 FROM viec_binh_luan c WHERE c.cha_id = b.id AND c.xoa_luc IS NULL))) ORDER BY b.id`).all(loai, id) as any[])
    .map((r) => raDong(p, r));
}

const motDong = (id: number): any => db().prepare(`${CHON} WHERE b.id = ?`).get(id);

const docChu = (v: unknown): string => {
  const s = chuTuDo(v, 'Bình luận', TRAN_CHU_DAI);
  if (!s) throw badRequest('Bình luận trống — gõ nội dung rồi gửi.');
  return s;
};

/** Viết bình luận / trả lời (`traLoiId`) → dòng vừa lưu (web chỉ thêm dòng này). Chuông trong cùng tx. */
export function vietBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number, body: { noiDung?: unknown; traLoiId?: unknown }): DongBinhLuan {
  const v = congBinhLuan(p, loai, id);
  const noiDung = docChu(body.noiDung);
  let tl: any = null;
  if (body.traLoiId != null) {
    const tid = Number(body.traLoiId);
    if (!Number.isInteger(tid)) throw badRequest('Bình luận được trả lời không hợp lệ.');
    tl = db().prepare('SELECT id, cha_id, nguoi_id, xoa_luc FROM viec_binh_luan WHERE id = ? AND loai = ? AND ref_id = ?').get(tid, loai, id);
    if (!tl) throw notFound('Không thấy bình luận được trả lời.');
    if (tl.xoa_luc) throw conflict('Bình luận này vừa bị xoá — chữ của bạn còn nguyên, gửi thành bình luận mới nếu cần.');
  }
  const cha: number | null = tl ? tl.cha_id ?? tl.id : null;
  return tx(() => {
    const moi = Number(db().prepare(`INSERT INTO viec_binh_luan (loai, ref_id, cha_id, tra_loi_id, nguoi_id, noi_dung, tao_luc) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(loai, id, cha, tl?.id ?? null, p.userId, noiDung, nowIso()).lastInsertRowid);
    /* Trả lời: + người viết dòng gốc + người viết dòng được trả lời. */
    const goc = cha != null && cha !== tl.id ? (db().prepare('SELECT nguoi_id FROM viec_binh_luan WHERE id = ?').get(cha) as { nguoi_id: number } | undefined)?.nguoi_id : null;
    const them = [...v.them(), ...(tl ? [tl.nguoi_id] : []), ...(goc ? [goc] : [])];
    const ten = p.fullName ?? 'Ai đó';
    const nhan = tl ? `${ten} trả lời bình luận` : `${ten} bình luận`;
    if (loai === 'case' || loai === 'sos') {
      const ds = [...new Set(them)].filter((u) => u !== p.userId);
      notifyLo(ds.map((u) => ({ userId: u, kind: 'giao_viec', title: `${nhan} · ${v.tieuDe}`, body: noiDung.slice(0, 160), entityType: 'student', entityId: v.studentId,
        dedupKey: `bl:${loai}:${id}:${moi}`,
        duong: loai === 'sos' ? `/cong-viec?viec=sos_cha:${id}&bl=${moi}` : v.studentId ? `/hoc-vien/${v.studentId}?case=${id}&bl=${moi}` : null })));
    } else {
      const tieuDe = v.tieuDe || (db().prepare('SELECT title FROM tasks WHERE id = ?').get(id) as { title: string } | undefined)?.title || '';
      baoTheoDoiLo(loai, [{ id, suKien: 'binh_luan', nhan, tieuDe, chiTiet: noiDung, khoa: moi, studentId: v.studentId, them,
        ...(loai !== 'van_hanh' && { duong: `/cong-viec?theo-doi=${loai}:${id}&bl=${moi}` }) }], p.userId);
    }
    return raDong(p, motDong(moi));
  });
}

/** Dòng của chính người gọi (hoặc Quản trị khi `qt`) + cổng đọc việc của nó. */
function dongCuaToi(p: Principal, blId: number, qt: boolean): any {
  const r = db().prepare('SELECT id, loai, ref_id, nguoi_id, noi_dung, xoa_luc FROM viec_binh_luan WHERE id = ?').get(blId) as any;
  if (!r) throw notFound('Không thấy bình luận.');
  congBinhLuan(p, docLoaiBinhLuan(r.loai), r.ref_id);
  if (r.nguoi_id !== p.userId && !(qt && laQt(p))) throw forbidden(qt ? 'Chỉ người viết hoặc Quản trị xoá được bình luận này.' : 'Chỉ người viết sửa được bình luận này.');
  return r;
}

/** Sửa chữ (rời ô là lưu; Hoàn tác = gửi lại chữ cũ). Dòng đã xoá: 409. */
export function suaBinhLuan(p: Principal, blId: number, body: { noiDung?: unknown }): DongBinhLuan {
  const r = dongCuaToi(p, blId, false);
  if (r.xoa_luc) throw conflict('Bình luận này đã bị xoá.');
  const noiDung = docChu(body.noiDung);
  if (noiDung !== r.noi_dung) db().prepare('UPDATE viec_binh_luan SET noi_dung = ?, sua_luc = ? WHERE id = ?').run(noiDung, nowIso(), blId);
  return raDong(p, motDong(blId));
}

/** Xoá mềm (`xoa = true`) / khôi phục (Hoàn tác). Lặp lại không lỗi. */
export function xoaBinhLuan(p: Principal, blId: number, xoa: boolean): DongBinhLuan {
  const r = dongCuaToi(p, blId, true);
  if (!!r.xoa_luc !== xoa) db().prepare('UPDATE viec_binh_luan SET xoa_luc = ? WHERE id = ?').run(xoa ? nowIso() : null, blId);
  return raDong(p, motDong(blId));
}
