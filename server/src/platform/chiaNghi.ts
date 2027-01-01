/**
 * Đợt 77e (N585 ý 10): một hộp chuyển HV, lớp, việc của một người (nghỉ, bị gỡ vai, hoặc chỉ đổi TVV). Người dùng chọn người nhận cho từng HV, từng phần của lớp;
 * phần để trống đi đường sẵn có (Head, Lead TVV). Chạy TRONG giao dịch của nơi gọi, trước khi gỡ vai; Hoàn tác trả đúng phần còn ở người nhận.
 */
import { DS_JSON, db, tx } from '../db.ts';
import { HttpError, badRequest, conflict, forbidden, notFound, nowIso } from '../util.ts';
import { PERMISSIONS, keTen, khongChiaMon, kyNangGoiY, oPhanCong, soSanhLop, soTenViet, type Chia, type DaLuu, type XemChuyen } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { can, napTruocPhamVi, phanCongGvDuoc, require_, type Principal } from '../permissions.ts';
import { notifyLo, writeAudit, writeAuditLo } from './audit.ts';
import { trongBoNho } from './nguCanhRequest.ts';
import { DUNG_LOP, chuanVai } from './accounts.ts';
import { docNguoi, lyDoChan } from './xoaTaiKhoan.ts';
import { lopSeGiao, viecGiu } from './viecGiu.ts';
import { TVV_SQL, goDauTvv } from '../students/students.ts';
import { allProgrammes } from '../normal/regular.ts';
import { teacherCandidatesBranch, type TeacherSlot } from '../classes/classes.ts';
import { hoanTacLuu, luuPhanCong } from '../classes/phanCongGv.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { theoTvvHienTai, traLaiViecGiao, viecTheoNguoiNhanHv, type ViecRoi } from '../worklist/giaoViec.ts';
import { xetLaiHen } from '../worklist/viecHen.ts';
import { CN_EM } from '../worklist/hieuLuc.ts';
import { goTinVeBaoPh } from '../yThuc/baoPhTvv.ts';
import { HOAN_TAC_PHUT } from './ghiDao.ts';
import { gomTinChuyen, mocTin, thuTinChuyen, xetDongTinGom } from './tinNghi.ts';

/** Nhật ký giữ để Hoàn tác. `lo`: các lần lưu phân công. */
export type DaChia = { hv: [number, number][]; viec: ViecRoi[]; phan: Chia['phan']; lo: number[]; luc: string; /** Số đã ghi, web báo xong. */ dem: DaLuu };

const SAI = 'Lựa chọn không hợp lệ — tải lại trang rồi thử lại.';
const laId = (x: unknown): x is number => Number.isInteger(x) && (x as number) > 0;
export function docChia(v: unknown): Chia {
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') throw badRequest(SAI);
  const hv = o.hv ?? [], phan = o.phan ?? [], viec = o.viec ?? null, xem = o.xem as { hv?: unknown; phan?: unknown } | undefined;
  if (!Array.isArray(hv) || !Array.isArray(phan) || !(viec === null || laId(viec))
    || !hv.every((x) => Array.isArray(x) && x.length === 2 && laId(x[0]) && laId(x[1])) || new Set(hv.map((x) => x[0])).size !== hv.length
    || !phan.every((x) => Array.isArray(x) && x.length === 3 && laId(x[0]) && typeof x[1] === 'string' && x[1] && laId(x[2])) || new Set(phan.map((x) => `${x[0]}|${x[1]}`)).size !== phan.length
    || (xem !== undefined && !(Array.isArray(xem?.hv) && xem.hv.every(laId) && Array.isArray(xem.phan) && xem.phan.every((x) => typeof x === 'string')))) throw badRequest(SAI);
  return { hv, phan, viec, ...(xem === undefined ? {} : { xem: { hv: xem.hv as number[], phan: xem.phan as string[] } }) };
}

// ---------------------------------------------------------------- ghi

/** Người nhận việc riêng còn vai ở ít nhất một chi nhánh người cũ đang có vai; từng việc còn xét chi nhánh của nó (`donGiaoHetHieuLuc`). */
function kiemNguoiViec(cu: number, moi: number): void {
  if (moi === cu || !db().prepare(`SELECT 1 FROM user_roles a JOIN users u ON u.id = a.user_id AND u.status = 'active' AND u.deleted_at IS NULL
      JOIN user_roles b ON b.user_id = ?1 AND b.status = 'active' AND (a.branch_id IS NULL OR b.branch_id IS NULL OR a.branch_id = b.branch_id) WHERE a.user_id = ?2 AND a.status = 'active'`).get(cu, moi)) throw badRequest('Người nhận việc: chọn người đang làm ở cùng chi nhánh.');
}

/** HV `cap` đổi TVV từ `cu`: việc giao tay đi theo, việc theo luật tự theo TVV; TVV mới một tin. `luc` = mốc sau lần ghi: việc ai sửa sau mốc này thì Hoàn tác không đụng. */
function doiTvvLo(p: Principal, cu: number, cap: Chia['hv']): Pick<DaChia, 'viec' | 'luc'> {
  if (!cap.length) return { viec: [], luc: nowIso() };
  const conn = db(), J = JSON.stringify(cap), ids = cap.map(([s]) => s);
  const hv = conn.prepare(`SELECT s.id, s.student_code AS ma, s.full_name AS ten, s.consultant_user_id AS tvv, ${CN_EM('s.id')} AS cn FROM students s WHERE s.id IN (${DS_JSON})`).all(JSON.stringify(ids)) as { id: number; ma: string; ten: string; tvv: number | null; cn: number | null }[];
  if (hv.length !== cap.length || hv.some((h) => h.tvv !== cu)) throw conflict('Có HV vừa đổi TVV. Đã đọc lại danh sách, lựa chọn vẫn giữ.');
  const tvv = conn.prepare(`${TVV_SQL} AND u.id IN (${DS_JSON})`).all(JSON.stringify([...new Set(cap.map(([, u]) => u))])) as { id: number; branch_id: number | null }[];
  const nhan = new Map(cap), o = new Set(tvv.map((t) => `${t.id}|${t.branch_id}`)), la = new Set(tvv.map((t) => t.id));
  if (hv.some((h) => { const u = nhan.get(h.id)!; return u === cu || !la.has(u) || (h.cn !== null && !o.has(`${u}|${h.cn}`)); })) throw badRequest('TVV: chọn Tư vấn viên cùng chi nhánh của học viên.');
  chotTruocDoiNguoi({ studentIds: ids });
  const viec = viecTheoNguoiNhanHv(cu, cap, p.userId), luc = nowIso();
  conn.prepare('UPDATE students SET consultant_user_id = j.value ->> 1 FROM json_each(?) j WHERE students.id = j.value ->> 0').run(J);
  sauDoiTvv(p, hv.map((h) => ({ ...h, moi: nhan.get(h.id)! })));
  notifyLo([...new Set(cap.map(([, u]) => u))].filter((u) => u !== p.userId).map((userId) => {
    const ds = hv.filter((h) => nhan.get(h.id) === userId);
    return { nhom: 'biet' as const, userId, kind: 'doi_tvv', title: `HV mới về bạn · ${ds.length === 1 ? ds[0].ten : `${ds.length} HV`}`, hv: ds.map((h) => h.id), dedupKey: khoaTin(cu, luc),
      ...(ds.length === 1 ? { entityType: 'student', entityId: ds[0].id } : { duong: '/hoc-vien?view=hoc-sinh' }) };
  }));
  return { viec, luc };
}
const khoaTin = (cu: number, luc: string) => `doi-tvv:chia:${cu}:${luc}`;
/** Các bước kèm của `updateStudent` khi đổi TVV, một lượt cho cả lô. */
function sauDoiTvv(p: Principal, hv: readonly { id: number; ma: string; tvv: number | null; moi: number }[], hoan = false): void {
  const ids = hv.map((h) => h.id);
  theoTvvHienTai(ids);
  xetDongTinGom({ hv: ids });
  xetLaiHen(p.userId, { hv: ids });
  goTinVeBaoPh();
  writeAuditLo(hv.map((h) => ({ actorUserId: p.userId, action: 'student.update', entityType: 'student', entityId: h.id, entityLabel: h.ma, before: { consultant_user_id: h.tvv }, after: { consultant_user_id: h.moi, ...(hoan ? { _hoan: true } : {}) } })));
}

type OCu = { lop: number; code: string; ct: string | null; cn: number | null; khoa: string };
/** Phần (GVCN, từng môn) `cu` đang giữ ở lớp đang chạy. */
const phanCua = (cu: number): OCu[] => (db().prepare(`SELECT c.id AS lop, c.code, c.programme_code AS ct, c.branch_id AS cn, CASE WHEN ta.is_core = 1 THEN 'gvcn' ELSE ta.skill END AS khoa FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
    WHERE ta.user_id = ? AND ta.status = 'active' AND c.status = 'active' AND (ta.effective_to IS NULL OR ta.effective_to >= ?) AND (ta.is_core = 1 OR ta.skill IS NOT NULL) ORDER BY ta.is_core, instr('listening reading writing1 writing2 speaking', ta.skill), ta.id`).all(cu, demoToday()) as OCu[]).sort((a, b) => soSanhLop(a, b));
/**
 * Phần có ô trên hộp (`oPhanCong` của chương trình), kèm ô đó. Dòng không có ô: `tong_hop` Pre FOU (theo GVCN, `moRongPhanCong` tự ghi), môn gộp cũ. Người dùng không chọn được nên không so, không đếm;
 * người nghỉ thì chúng hết cùng tài khoản và về khi Khôi phục, Hoàn tác.
 */
const coO = (ds: readonly OCu[]) => {
  const progs = ds.length ? allProgrammes() : null;
  return ds.flatMap((p) => {
    const pr = p.ct ? progs!.get(p.ct) ?? null : null, o = oPhanCong(pr?.code ?? null, pr?.skills ?? [p.khoa]).find((x) => x.khoa === p.khoa);
    return o ? [{ ...p, pr, o }] : [];
  });
};
const khoaSlot = (r: { skill: string | null; is_core: number }) => (r.is_core === 1 ? 'gvcn' : r.skill);
/** Đổi người giữ các ô `doi` = [lớp, ô, người đang giữ (null: ô trống), người mới], nguyên các ô khác. `nghi`: người cũ nghỉ, không viết bàn giao, ô không đổi của lớp thì không kiểm. Một lần lưu cho mọi lớp: BPXL nhận một tin. */
function luuPhan(p: Principal, doi: readonly [number, string, number | null, number][], bao: boolean, nghi = true): number[] {
  const lops = [...new Set(doi.map(([l]) => l))];
  const dang = db().prepare(`SELECT class_id AS l, user_id AS u, skill, is_core FROM teacher_assignments WHERE status = 'active' AND class_id IN (${DS_JSON}) ORDER BY id`).all(JSON.stringify(lops)) as { l: number; u: number; skill: string | null; is_core: number }[];
  const { lo } = luuPhanCong(p, { lop: lops.map((classId) => ({ classId, slots: [...dang.filter((r) => r.l === classId).map((r): TeacherSlot => (
    { userId: doi.find(([l, k, u]) => l === classId && k === khoaSlot(r) && u === r.u)?.[3] ?? r.u, skill: r.skill, isCore: r.is_core === 1 })),
    ...doi.filter(([l, , u]) => l === classId && u === null).map(([, k, , moi]): TeacherSlot => ({ userId: moi, skill: k === 'gvcn' ? null : k, isCore: k === 'gvcn' }))],
    ...(nghi || bao ? {} : { banGiao: Object.fromEntries(doi.filter(([l]) => l === classId).map(([, k]) => [k, false])) }) })) }, { nghi, bao });
  return lo === null ? [] : [lo];
}

type VaiSau = { role: string; branches: string[] };
const LA_TVV = new Set(['consultant']), HV_CUA = `s.consultant_user_id = ? AND (s.archived_at IS NULL OR s.status = 'inactive')`;
/** Vai sau khi lưu (`vai`, trống = nghỉ hẳn) còn phủ chi nhánh `cn` không. */
const conPhu = (vai: readonly VaiSau[]) => {
  const ma = vai.length ? new Map((db().prepare('SELECT id, code FROM branches').all() as { id: number; code: string }[]).map((b) => [b.id, b.code])) : null;
  return (keys: ReadonlySet<string>, cn: number | null) => vai.some((r) => keys.has(r.role) && (!r.branches.length || (cn !== null && r.branches.includes(ma!.get(cn)!))));
};
const hvCua = (u: number) => db().prepare(`SELECT s.id, s.full_name AS ten, ${CN_EM('s.id')} AS cn, c.id AS lop, c.code FROM students s LEFT JOIN enrollments e ON e.id = (SELECT MAX(id) FROM enrollments WHERE student_id = s.id AND status IN ('active', 'paused'))
    LEFT JOIN classes c ON c.id = e.class_id WHERE ${HV_CUA}`).all(u) as { id: number; ten: string; cn: number | null; lop: number | null; code: string | null }[];

/** TRONG tx, trước khi gỡ vai của `cu`: ghi phần người dùng đã chọn. Sai một dòng thì ném lỗi, nơi gọi cuộn lại hết. `vai`: vai sau khi lưu (cửa gỡ vai). */
export function apChia(p: Principal, cu: number, chia: Chia, bao: boolean, nghi = true, vai: readonly VaiSau[] = []): DaChia {
  if (nghi && chia.xem) {
    const hv = new Set(chia.xem.hv), phan = new Set(chia.xem.phan), con = conPhu(vai);
    if (hvCua(cu).some((h) => !con(LA_TVV, h.cn) && !hv.has(h.id)) || coO(phanCua(cu)).some((o) => !con(DUNG_LOP, o.cn) && !phan.has(`${o.lop}|${o.khoa}`))) throw conflict('Người này vừa nhận thêm HV hoặc lớp. Đã đọc lại danh sách, lựa chọn vẫn giữ.');
  }
  if (chia.viec !== null) kiemNguoiViec(cu, chia.viec);
  const daHv = doiTvvLo(p, cu, chia.hv);
  if (chia.phan.some(([, , u]) => u === cu)) throw badRequest(SAI);
  if (chia.phan.length) {
    const co = new Set(coO(phanCua(cu)).map((o) => `${o.lop}|${o.khoa}`));
    if (chia.phan.some(([l, k]) => !co.has(`${l}|${k}`))) throw conflict('Phân công lớp vừa đổi. Đã đọc lại danh sách, lựa chọn vẫn giữ.');
  }
  const lo = chia.phan.length ? luuPhan(p, chia.phan.map(([l, k, u]) => [l, k, cu, u]), bao, nghi) : [];
  /* Đọc lại sau khi ghi: số thật, không phải số web gửi. */
  const nhan = [...new Set([...chia.hv.map(([, u]) => u), ...chia.phan.map(([, , u]) => u)])], con = conPhu(vai);
  const dem: DaLuu = { hv: chia.hv.length, phan: chia.phan.length, nguoi: nhan.length, ten: nhan.length === 1 ? (db().prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(nhan[0]) as { ten: string }).ten : null,
    hvTrong: nghi ? hvCua(cu).filter((h) => !con(LA_TVV, h.cn)).length : 0, phanTrong: nghi ? coO(phanCua(cu)).filter((o) => !con(DUNG_LOP, o.cn)).length : 0 };
  return { hv: chia.hv, ...daHv, phan: chia.phan, lo, dem };
}

/** HV trong `ids` mà `tvv` còn nhận được: đang làm, còn vai TVV ở chi nhánh của HV đó (cùng `TVV_SQL` của đường sửa từng HV). */
export const hvVeDuoc = (tvv: number, ids: readonly number[]): Set<number> => new Set(!ids.length ? [] : (db().prepare(`SELECT s.id FROM students s WHERE s.id IN (${DS_JSON})
    AND EXISTS (SELECT 1 FROM (${TVV_SQL} AND u.id = ?) t WHERE t.branch_id IS NULL OR ${CN_EM('s.id')} IS NULL OR t.branch_id = ${CN_EM('s.id')})`).all(JSON.stringify(ids), tvv) as { id: number }[]).map((r) => r.id));
/** Phần không trả được vì `cu` không còn vai ở chi nhánh của HV, của lớp: tên HV, mã lớp. */
export type HetVai = { hv: string[]; lop: string[] };
export const cauHetVai = (tenCu: string, h: HetVai): string[] => { const ten = tenCu.replace(/ \(đã xoá\)$/, ''); return [
  ...(h.hv.length ? [`${ten} không còn là TVV ở chi nhánh của ${keTen(h.hv)}, giữ nguyên.`] : []), ...(h.lop.length ? [`${ten} không còn dạy ở chi nhánh của lớp ${keTen(h.lop)}, giữ nguyên.`] : [])]; };

/** Hoàn tác, Khôi phục, TRONG tx: HV, phần lớp còn ở người nhận hoặc đang trống thì về `cu`, nếu `cu` còn nhận được; đã đổi tiếp thì giữ. Trả số HV, mã lớp đã đổi tiếp, phần `cu` hết vai và câu báo phần đó. */
export function traChia(p: Principal, cu: number, da: DaChia): { giuHv: number; giuLop: string[]; hetVai: HetVai; cau: string[] } {
  const conn = db(), hetVai: HetVai = { hv: [], lop: [] };
  let giuHv = 0;
  if (da.hv.length) {
    const con = conn.prepare(`SELECT s.id, s.student_code AS ma, s.full_name AS ten, s.consultant_user_id AS tvv FROM json_each(?) j JOIN students s ON s.id = j.value ->> 0 AND (s.consultant_user_id = j.value ->> 1 OR s.consultant_user_id IS NULL) AND s.created_at <= ? ORDER BY j.key`)
      .all(JSON.stringify(da.hv), da.luc) as { id: number; ma: string; ten: string; tvv: number | null }[];
    const duoc = hvVeDuoc(cu, con.map((h) => h.id)), hv = con.filter((h) => duoc.has(h.id));
    giuHv = da.hv.length - con.length;
    hetVai.hv = con.filter((h) => !duoc.has(h.id)).map((h) => h.ten);
    if (hv.length) {
      const ids = hv.map((h) => h.id);
      chotTruocDoiNguoi({ studentIds: ids });
      conn.prepare(`UPDATE students SET consultant_user_id = ? WHERE id IN (${DS_JSON})`).run(cu, JSON.stringify(ids));
      traLaiViecGiao(da.viec.filter((v) => duoc.has(v.sid!)), da.luc, p.userId);
      sauDoiTvv(p, hv.map((h) => ({ ...h, moi: cu })), true);
      goDauTvv(da.hv.filter(([s]) => duoc.has(s)).map(([s, u]) => [s, u, da.luc]));
    }
    /* Tin "HV mới về bạn" chỉ gỡ ở người không còn giữ HV nào của lần đổi. */
    conn.prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key = ? AND user_id NOT IN (SELECT s.consultant_user_id FROM json_each(?) j JOIN students s ON s.id = j.value ->> 0 AND s.consultant_user_id = j.value ->> 1)`).run(khoaTin(cu, da.luc), JSON.stringify(da.hv));
  }
  const xong = (giuLop: string[]) => ({ giuHv, giuLop, hetVai, cau: hetVai.hv.length + hetVai.lop.length ? cauHetVai((conn.prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(cu) as { ten: string }).ten, hetVai) : [] });
  if (!da.phan.length) return xong([]);
  const cuaLo = da.lo.length ? conn.prepare(`SELECT DISTINCT lo, class_id AS l FROM doi_phan_cong WHERE lo IN (${DS_JSON})`).all(JSON.stringify(da.lo)) as { lo: number; l: number }[] : [];
  const giuLop = new Set<string>(), lopTat = [...new Set(da.phan.map(([l]) => l))];
  const lop = new Map((conn.prepare(`SELECT id, code, branch_id AS cn FROM classes WHERE id IN (${DS_JSON})`).all(JSON.stringify([...lopTat, ...cuaLo.map((r) => r.l)])) as { id: number; code: string; cn: number }[]).map((c) => [c.id, c]));
  const day = new Map([...new Set([...lop.values()].map((c) => c.cn))].map((cn) => [cn, teacherCandidatesBranch(cn).some((x) => x.id === cu)])), dayO = (l: number) => day.get(lop.get(l)!.cn)!;
  hetVai.lop = lopTat.filter((l) => !dayO(l)).map((l) => lop.get(l)!.code);
  /* Lần lưu còn nguyên thì đảo hẳn; có ô đã đổi tiếp, có lớp `cu` hết vai thì đảo từng ô còn ở người nhận hoặc đang trống, ô kia giữ. */
  const loi = new Set(da.lo.filter((lo) => {
    if (cuaLo.some((r) => r.lo === lo && !dayO(r.l))) return true;
    try { tx(() => hoanTacLuu(p, { lo })); return false; } catch (e) { if (!(e instanceof HttpError)) throw e; return true; }
  }));
  const lops = [...new Set(cuaLo.filter((r) => loi.has(r.lo)).map((r) => r.l))].filter(dayO);
  if (lops.length) {
    const giu = new Map<string, number>((conn.prepare(`SELECT class_id AS l, user_id AS u, skill, is_core FROM teacher_assignments WHERE status = 'active' AND class_id IN (${DS_JSON})`).all(JSON.stringify(lops)) as any[]).map((r) => [`${r.l}|${khoaSlot(r)}`, r.u]));
    for (const l of lops) {
      const o = da.phan.filter(([x]) => x === l), con = o.filter(([, k, u]) => (giu.get(`${l}|${k}`) ?? u) === u);
      if (con.length < o.length) giuLop.add(lop.get(l)!.code);
      if (con.length) try { tx(() => luuPhan(p, con.map(([x, k]) => [x, k, giu.get(`${l}|${k}`) ?? null, cu]), false)); } catch (e) { if (!(e instanceof HttpError)) throw e; giuLop.add(lop.get(l)!.code); }
    }
  }
  return xong([...giuLop]);
}

// ---------------------------------------------------------------- đổi TVV, thay GV (không ai nghỉ)

const duocSuaTvv = (p: Principal, ids: readonly number[]): Set<number> => trongBoNho(() => {
  napTruocPhamVi(ids);
  return new Set(ids.filter((studentId) => can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId })));
});
/** Số HV của `tvv` mà người xem đổi được TVV: nút "Đổi TVV" ở Danh sách học sinh. */
export const soHvDoiDuoc = (p: Principal, tvv: number): number => duocSuaTvv(p, (db().prepare(`SELECT s.id FROM students s WHERE ${HV_CUA}`).all(tvv) as { id: number }[]).map((r) => r.id)).size;
/** Đổi TVV nhiều HV một lần; HV không gửi, hoặc gửi đúng TVV đang có, thì giữ như cũ. Quyền từng HV như sửa hồ sơ. */
export function doiTvv(p: Principal, cu: number, body: unknown): { ok: true; soHv: number; nhatKyId: number; dem: DaLuu } {
  const hv = docChia({ hv: (body as any)?.hv }).hv.filter(([, u]) => u !== cu);
  if (!hv.length) throw badRequest('Chưa chọn TVV mới cho HV nào.');
  const duoc = duocSuaTvv(p, hv.map(([s]) => s));
  if (hv.some(([s]) => !duoc.has(s))) throw forbidden('Có HV bạn không sửa được TVV.');
  return { ...ghiDoi(p, cu, { hv, phan: [], viec: null }, false), soHv: hv.length };
}
/** Thay một GV ở nhiều phần của nhiều lớp một lần. Luật, việc bàn giao, tin như lưu ở Phân công GV; `baoDoi` false thì không giao việc. */
export function thayGv(p: Principal, cu: number, body: unknown): { ok: true; nhatKyId: number; dem: DaLuu } {
  const phan = docChia({ phan: (body as any)?.phan }).phan;
  if (!phan.length) throw badRequest('Chưa chọn GV mới cho phần nào.');
  return ghiDoi(p, cu, { hv: [], phan, viec: null }, (body as any)?.baoDoi !== false);
}
const ghiDoi = (p: Principal, cu: number, chia: Chia, bao: boolean) => tx(() => {
  const xem = xemChuyen(p, cu, { cua: chia.hv.length ? 'tvv' : 'gv' }), moc = mocTin(), da = apChia(p, cu, chia, bao, false);
  const nhatKyId = writeAudit({ actorUserId: p.userId, action: 'nguoi.thay', entityType: 'users', entityId: cu, after: { chia: da } });
  gomTinChuyen(xem, chia, moc, nhatKyId);
  return { ok: true as const, dem: da.dem, nhatKyId };
});
/** Hoàn tác đổi TVV, thay GV: chính người đổi, trong 15 phút, một lần. `giu`: số HV, `lop`: mã lớp đã đổi tiếp nên giữ; `hetVai`: người cũ không còn vai nên không về. */
export function hoanTacThay(p: Principal, cu: number, nhatKyId: unknown): { ok: true; giu: number; lop: string[]; hetVai: HetVai; cau: string[] } {
  if (!laId(nhatKyId)) throw badRequest(SAI);
  return tx(() => {
    const nk = db().prepare(`SELECT actor_user_id AS boi, after_json AS a, created_at AS luc, EXISTS (SELECT 1 FROM audit_logs h WHERE h.action = 'nguoi.thay_hoan' AND h.entity_id = ?2 AND json_extract(h.after_json, '$.nhatKyId') = ?1) AS da
        FROM audit_logs WHERE id = ?1 AND action = 'nguoi.thay' AND entity_id = ?2`).get(nhatKyId, cu) as { boi: number; a: string; luc: string; da: number } | undefined;
    if (!nk) throw notFound('Không tìm thấy lần đổi để hoàn tác.');
    if (nk.boi !== p.userId) throw forbidden('Chỉ người đổi hoàn tác được lần đổi này.');
    if (nk.da) throw badRequest('Lần đổi này đã hoàn tác rồi.');
    if (Date.now() - Date.parse(nk.luc) > HOAN_TAC_PHUT * 60_000) throw conflict('Đã quá 15 phút — đổi lại bằng tay.');
    const moc = mocTin(), da = JSON.parse(nk.a).chia as DaChia, { giuHv, giuLop, hetVai, cau } = traChia(p, cu, da);
    thuTinChuyen(p.userId, { id: cu, ten: (db().prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(cu) as { ten: string }).ten }, nhatKyId, moc, undefined, da);
    writeAudit({ actorUserId: p.userId, action: 'nguoi.thay_hoan', entityType: 'users', entityId: cu, after: { nhatKyId, giu: giuHv, lop: giuLop } });
    return { ok: true as const, giu: giuHv, lop: giuLop, hetVai, cau };
  });
}

// ---------------------------------------------------------------- hộp chuyển: đọc và xem trước

/** Một đường cho cả bốn cửa: `xoa` (xoá tài khoản), `vai` (gỡ vai, `roles` là vai sau khi lưu), `tvv` (chỉ đổi TVV), `gv` (chỉ thay GV ở lớp). `viec` là kết quả thật của lần lưu với đúng lựa chọn `chia`, chạy rồi cuộn lại. */
export function xemChuyen(p: Principal, userId: number, body: { cua?: unknown; roles?: unknown }): XemChuyen {
  const cua = body.cua;
  if (cua !== 'xoa' && cua !== 'vai' && cua !== 'tvv' && cua !== 'gv') throw badRequest(SAI);
  const nghi = cua === 'xoa' || cua === 'vai';
  if (nghi) require_(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }, 'Chỉ Quản trị hệ thống đổi được vai trò.');
  const conn = db(), homNay = demoToday(), u = docNguoi(userId, homNay);
  if (nghi && u.status === 'deleted') throw badRequest('Tài khoản đã xoá — bấm Khôi phục ở Tài khoản › Đã xoá.');
  const chan = cua === 'xoa' ? lyDoChan(p, u) : null;
  const vai = cua === 'vai' ? chuanVai(body.roles) : [], con = conPhu(vai);

  const tatHv = cua === 'gv' ? [] : hvCua(userId);
  const duoc = cua === 'tvv' ? duocSuaTvv(p, tatHv.map((h) => h.id)) : null;
  const hv = tatHv.filter((h) => (duoc ? duoc.has(h.id) : !con(LA_TVV, h.cn)));
  if (duoc && !hv.length) throw forbidden('Không có HV nào của người này mà bạn sửa được TVV.');
  const phanTat = cua === 'tvv' ? [] : phanCua(userId).filter((o) => (cua === 'gv' ? phanCongGvDuoc(p, { classId: o.lop }) : !con(DUNG_LOP, o.cn))), phan = coO(phanTat);
  if (cua === 'gv' && !phan.length) throw forbidden('Không có lớp nào của người này mà bạn phân công được.');
  const lopHv = new Map<number | null, XemChuyen['lopHv'][number]>();
  for (const h of hv.sort((a, b) => (a.code === null ? 1 : 0) - (b.code === null ? 1 : 0) || soSanhLop({ code: a.code ?? '' }, { code: b.code ?? '' }) || soTenViet(a.ten, b.ten))) {
    (lopHv.get(h.lop) ?? lopHv.set(h.lop, { id: h.lop, code: h.code, em: [] }).get(h.lop)!).em.push({ id: h.id, ten: h.ten, cn: h.cn });
  }
  const cnHv = new Set(hv.map((h) => h.cn)), tvv = new Map<number, XemChuyen['tvv'][number]>();
  if (hv.length) {
    const dem = new Map((conn.prepare(`SELECT consultant_user_id AS u, COUNT(*) AS n FROM students s WHERE s.consultant_user_id IS NOT NULL AND (s.archived_at IS NULL OR s.status = 'inactive') GROUP BY 1`).all() as { u: number; n: number }[]).map((r) => [r.u, r.n]));
    for (const r of conn.prepare(TVV_SQL).all() as { id: number; full_name: string; branch_id: number | null }[]) {
      if (r.id === userId || !(cnHv.has(null) || cnHv.has(r.branch_id))) continue;
      (tvv.get(r.id) ?? tvv.set(r.id, { id: r.id, ten: r.full_name, cn: [], hv: dem.get(r.id) ?? 0 }).get(r.id)!).cn.push(r.branch_id);
    }
  }

  const lopGv = new Map<number, XemChuyen['lopGv'][number]>();
  const dayLop = phan.length ? conn.prepare(`SELECT DISTINCT class_id AS l, user_id AS u FROM teacher_assignments WHERE status = 'active' AND is_core = 0 AND skill IS NOT NULL AND user_id != ? AND class_id IN (${DS_JSON})`).all(userId, JSON.stringify([...new Set(phan.map((o) => o.lop))])) as { l: number; u: number }[] : [];
  for (const o of phan) {
    const { pr, o: oPc } = o;
    (lopGv.get(o.lop) ?? lopGv.set(o.lop, { id: o.lop, code: o.code, cn: o.cn, o: [], dangDay: pr && (!pr.skills.length || khongChiaMon(pr.code, pr.skills)) ? null : dayLop.filter((d) => d.l === o.lop).map((d) => d.u) }).get(o.lop)!).o.push({ khoa: o.khoa, nhan: oPc.nhan, kn: oPc.skill ? [...kyNangGoiY(pr?.code ?? null, oPc.skill)] : [] });
  }
  const gv = [...new Set([...lopGv.values()].map((l) => l.cn))].filter((c): c is number => c !== null).flatMap((cn) => teacherCandidatesBranch(cn).filter((x) => x.id !== userId)
    .map((x) => ({ id: x.id as number, ten: x.full_name as string, cn, lop: x.load_classes as number, kn: String(x.skills ?? '').split(',').filter(Boolean) })));

  const nguoi = cua === 'xoa' || (cua === 'vai' && !vai.length) ? (conn.prepare(`SELECT u.id, u.full_name AS ten, json_group_array(DISTINCT a.branch_id) AS cn FROM users u JOIN user_roles a ON a.user_id = u.id AND a.status = 'active'
      JOIN user_roles b ON b.user_id = ?1 AND b.status = 'active' AND (a.branch_id IS NULL OR b.branch_id IS NULL OR a.branch_id = b.branch_id) WHERE u.id != ?1 AND u.status = 'active' AND u.deleted_at IS NULL GROUP BY u.id`).all(userId) as { id: number; ten: string; cn: string }[]).map((n) => ({ ...n, cn: JSON.parse(n.cn) as (number | null)[] })).sort((a, b) => soTenViet(a.ten, b.ten)) : [];
  const viec = chan ? { ds: [], casePa: [], theoHv: [] } : viecGiu({ userId, hv, phan, doi: !nghi, con: (keys, cn) => (nghi ? con(keys, cn) : true) }), seGiao = chan ? [] : lopSeGiao(p.userId, userId, phanTat, nghi);
  return { id: u.id, ten: u.full_name, vai: u.vai?.split(',') ?? [], chiNhanh: u.chi_nhanh?.split(',') ?? [], chan, lopHv: [...lopHv.values()], tvv: [...tvv.values()].sort((a, b) => soTenViet(a.ten, b.ten)), lopGv: [...lopGv.values()], gv, nguoi, viec, seGiao };
}
