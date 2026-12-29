/**
 * N225 (chủ SP 17/12, thiết kế `docs/superpowers/specs/2026-12-15-n225-doi-nguoi-cham/01-thiet-ke.md`): ĐỔI NGƯỜI CHẤM nhóm bài đã thi chưa chấm
 * (lớp × môn × tuần thi) giữa GV lúc thi (mặc định N71 Q2) và GV đang dạy môn. Có dòng `doi_nguoi_cham` = nhóm theo GV đang dạy; xoá dòng = về GV lúc thi.
 * Người giữ ô tính ở `nguoiGiuO` (scoreDebt) — Công việc, Nợ điểm, Lịch Test, quyền nhập, sổ nghĩa vụ đi theo. Không mở quyền mới: GV đang dạy đã nhập được cả môn.
 */
import { db, tx } from '../db.ts';
import { ENTRY_SKILLS, REGULAR_SKILLS, laMonRieng, tenMon, tuanLich } from '../../../shared/domain/index.ts';
import { bangLop, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { notify, writeAudit } from '../platform/audit.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { demoToday } from '../demoConfig.ts';
import { dsBaiQuaHan30 } from '../cham/baiQuaHan30.ts';
import { luaChonCham, monNhomCham, noDiemKemTuan, type LuaChonCham } from './scoreDebt.ts';

/** Quản lý chi nhánh của lớp đổi được (Head, GĐCN mang `manager`, QT — thiết kế N225). CX chỉ thấy tên (N52: CX không sửa học thuật — PTA 17/12). 0 câu. */
export const quanLyDoiCham = (p: Principal, branchId: number | null): boolean =>
  p.grants.some((g) => (g.roleKey === 'manager' || g.roleKey === 'system_admin') && (g.branchId === null || g.branchId === branchId));

/** Người đang giữ nhóm theo lựa chọn. */
export const nguoiGiuNhom = (lc: LuaChonCham) => (lc.theoDangDay ? lc.dangDay : lc.lucThi);

export type LuaChonTraVe = { classId: number; kn: string; tuan: string; lucThi: { id: number; ten: string }; dangDay: { id: number; ten: string }; theoDangDay: boolean };
const traVe = (classId: number, kn: string, tuan: string, lc: LuaChonCham): LuaChonTraVe => ({
  classId, kn, tuan, lucThi: { id: lc.lucThi.userId, ten: lc.lucThi.ten }, dangDay: { id: lc.dangDay.userId, ten: lc.dangDay.ten }, theoDangDay: lc.theoDangDay,
});

const KN = new Set<string>([...ENTRY_SKILLS, ...REGULAR_SKILLS, 'tong_hop']);

/**
 * POST `/doi-nguoi-cham` `{ classId, kn, tuan, theoDangDay, nguoiGiu, hoanTac? }` — `nguoiGiu` = người giữ nhóm người bấm đang thấy (lệch → 409, hai người
 * cùng bấm). Ai bấm: người đang giữ, hoặc quản lý chi nhánh lớp; Hoàn tác (toast của người bấm): thêm GV lúc thi / GV đang dạy của chính nhóm đó.
 */
export function doiNguoiCham(p: Principal, body: Record<string, unknown>): LuaChonTraVe {
  const classId = Number(body.classId);
  const kn = String(body.kn ?? '');
  const tuan = String(body.tuan ?? '').slice(0, 10);
  if (!Number.isInteger(classId) || classId <= 0 || !(KN.has(kn) || laMonRieng(kn)) || !isIsoDate(tuan) || typeof body.theoDangDay !== 'boolean') throw badRequest('Thông tin đổi người chấm không hợp lệ.');
  const nguoiGiuVao = body.nguoiGiu == null ? null : Number(body.nguoiGiu);
  const hoanTac = body.hoanTac === true;
  const lop = bangLop().get(classId);
  if (!lop) throw notFound('Không tìm thấy lớp.');
  const today = demoToday();
  const lc = luaChonCham([classId], today)(classId, kn, tuan);
  if (!lc) throw new HttpError(409, 'Nhóm bài này không còn đổi được người chấm (chưa thi, hoặc GV lúc thi và GV đang dạy là một người) — mở lại việc để xem.');
  const ql = quanLyDoiCham(p, lop.branchId);
  const giu = nguoiGiuNhom(lc);
  const benNhom = p.userId === lc.lucThi.userId || p.userId === lc.dangDay.userId;
  if (!ql && !benNhom) throw forbidden('Chỉ người đang giữ bài hoặc quản lý chi nhánh đổi được người chấm.');
  if (nguoiGiuVao !== giu.userId) throw new HttpError(409, 'Người chấm vừa được người khác đổi — mở lại việc để xem.');
  /* ponytail: Hoàn tác nhận từ CẢ HAI GV của nhóm (không soi người bấm lần đổi trước) — chỉ đổi giữa hai người vốn đã nhập được môn; cần chặt thì so nhật ký lần đổi cuối. */
  if (!ql && p.userId !== giu.userId && !hoanTac) throw forbidden('Chỉ người đang giữ bài hoặc quản lý chi nhánh đổi được người chấm.');
  if (body.theoDangDay === lc.theoDangDay) return traVe(classId, kn, tuan, lc);
  const mon = monNhomCham(classId, kn);
  let soBai = noDiemKemTuan(p, today, [classId]).filter((c) => !c.chamCheo && monNhomCham(classId, c.skill) === mon && c.tuanThi?.slice(0, 10) === tuan).length, qua30 = false;
  /* Bài quá 30 ngày (N484) không còn là việc của GV, nhưng chưa có điểm thì quản lý vẫn chuyển được; chấm ở "Bài quá 30 ngày". */
  if (!soBai) {
    soBai = dsBaiQuaHan30(p, { classId }, true, today).rows!.filter((d) => !d.chung && monNhomCham(classId, d.skill) === mon && d.tuan === tuan).length;
    if (soBai && !ql) throw forbidden('Bài đã quá 30 ngày: chỉ Head, GĐCN hoặc Quản trị đổi được người chấm.');
    qua30 = soBai > 0;
  }
  if (!soBai) throw new HttpError(409, 'Nhóm bài này đã chấm xong — không còn bài để chuyển.');
  const sang = body.theoDangDay ? lc.dangDay : lc.lucThi;
  const khoa = `doi-cham:${classId}|${mon}|${tuan}`;
  tx(() => {
    chotTruocDoiNguoi({ cns: [lop.branchId] });   // như đổi người các việc khác (XM-2): việc vừa xong giữ người lúc xong
    if (body.theoDangDay) {
      db().prepare(`INSERT INTO doi_nguoi_cham (class_id, mon, tuan, tao_boi, tao_luc) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`).run(classId, mon, tuan, p.userId, nowIso());
    } else {
      db().prepare(`DELETE FROM doi_nguoi_cham WHERE class_id = ? AND mon = ? AND tuan = ?`).run(classId, mon, tuan);
    }
    const ma = (db().prepare('SELECT code FROM classes WHERE id = ?').get(classId) as any)?.code ?? '';
    const nhom = `${tuanLich(tuan)} · ${tenMon(lop.ct, mon)} lớp ${ma}`;
    const aid = writeAudit({ actorUserId: p.userId, action: hoanTac ? 'doi_nguoi_cham.hoan_tac' : 'doi_nguoi_cham.doi', entityType: 'class', entityId: classId, entityLabel: nhom,
      before: { mon, tuan, nguoiCham: giu.userId }, after: { mon, tuan, nguoiCham: sang.userId, soBai } });
    if (hoanTac) {
      /* Hoàn tác: gỡ chuông CHƯA ĐỌC của lần đổi cuối (N401 ⑪: mỗi lần một khoá, tin cũ hơn giữ) thay vì gửi chuông mới. */
      db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key = (SELECT dedup_key FROM notifications WHERE dedup_key >= ?1 AND dedup_key < ?1 || '}' ORDER BY id DESC LIMIT 1)`).run(khoa);
      return;
    }
    const ten = p.fullName;
    if (sang.userId !== p.userId) {
      notify({ nhom: 'viec', userId: sang.userId, kind: 'giao_viec', title: `${ten} chuyển ${soBai} bài ${nhom} cho bạn chấm`, entityType: 'class', entityId: classId,
        dedupKey: `${khoa}|${aid}`, duong: qua30 ? '/hoc-vien/luu-tru?tab=viec' : '/cong-viec', tay: true });
    }
    /* Quản lý bấm (không phải người đang giữ) → báo cả người bị chuyển đi. Tối đa hai chuông. */
    if (giu.userId !== p.userId) {
      notify({ nhom: 'biet', userId: giu.userId, kind: 'giao_viec', title: `${ten} chuyển ${soBai} bài ${nhom} sang ${sang.ten} chấm`, entityType: 'class', entityId: classId,
        dedupKey: `${khoa}|${aid}`, duong: '/cong-viec' });
    }
  });
  return traVe(classId, kn, tuan, { ...lc, theoDangDay: body.theoDangDay });
}
