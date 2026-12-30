/**
 * Đợt 65b câu 12: việc của một người khi xoá tài khoản — có bao nhiêu (đúng số ở Công việc của họ), sang ai, việc nào thành chưa có người; và tin cho Head.
 * Không viết lại luật chuyển việc: xoá THẬT trong một giao dịch rồi cuộn lại, đọc danh sách việc trước và sau. Đợt 71k: hộp Sửa tài khoản dùng cùng bảng khi gỡ vai.
 */
import { db, tx } from '../db.ts';
import type { KqChuyen } from '../cases/owner.ts';
import { demDongViec, donViDem, dongCuaToi, khopLocNhanh, laDuyetHanVh, laViecChamCheo, soSanhLop, tenMon } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { loadPrincipal, type Principal } from '../permissions.ts';
import { myWork, nhanNhomViec, type WorkItem } from '../worklist/mywork.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { DAU_ADMIN } from '../worklist/tuyenLe.ts';
import { notify } from './audit.ts';
import { trongBoNho, xoaNho } from './nguCanhRequest.ts';

type DongViecXoa = { nhan: string; so: number; den: { ai: string; so: number }[] };
/** `casePa` (Đợt 66b): Case, PA người đó đang giữ — có thể không nằm ở Công việc nên không tính vào `tong`. */
export type ViecKhiXoa = { tong: number; loai: DongViecXoa[]; casePa: DongViecXoa[] };
const CHUA = 'Chưa có người';

/** Đọc danh sách việc như một lượt mới — không dùng lại bộ nhớ của trước / sau khi xoá. */
const doc = <T>(fn: () => T): T => { xoaNho(); try { return trongBoNho(fn); } finally { xoaNho(); } };

/** Việc CỦA người đó, mỗi phần tử = một đơn vị đếm (tổng = `summary.viec`, `demDongViec`). */
export const viecCuaNguoi = (userId: number): WorkItem[] =>
  doc(() => donViDem(dongCuaToi(myWork(loadPrincipal(userId)).dong ?? [])).filter((x) => !laViecChamCheo(x) && !laDuyetHanVh(x)));

/** Việc `v` đang ở dòng nào sau khi xoá: Báo cáo PH và Chấm điểm có tên người trong khoá nên khớp theo lớp · đợt · kỹ năng. */
function dongSau(v: WorkItem, sau: readonly WorkItem[], theoKhoa: ReadonlyMap<string, WorkItem>): WorkItem | undefined {
  const boBc = (k: string) => k.split(':').slice(2).join(':'), boU = (k: string) => k.replace(/\|u.*/, '');
  return theoKhoa.get(v.key) ?? sau.find((q) => q.group === v.group && q.classId === v.classId && (
    v.group === 'bao_cao_ph' ? boBc(q.key) === boBc(v.key) : v.group === 'score' && boU(q.key) === boU(v.key) && !!v.kns?.every((k) => q.kns?.includes(k))));
}

type Di = { v: WorkItem; ai: string };
/** Đọc sau khi đã xoá (hoặc đang mô phỏng xoá). */
function diDau(p: Principal, userId: number, viec: readonly WorkItem[]): Di[] {
  if (!viec.length) return [];
  const cn = [...new Set(viec.map((v) => v.cn ?? null))];
  const sau = doc(() => myWork(p, { nguoi: 'tat-ca', branchId: cn.length === 1 ? cn[0] : null })).items ?? [];
  const theoKhoa = new Map(sau.map((x) => [x.key, x]));
  return viec.map((v) => {
    const s = dongSau(v, sau, theoKhoa);
    /* Case, Kết quả PA giữ tên người cũ tới hết kỳ (N140): Head làm thay. Không còn dòng: việc của người nhận lớp, hiện lại khi phân công. */
    return { v, ai: !s ? (v.tieuDe.startsWith(DAU_ADMIN) ? 'Dừng' : 'Chờ người mới') : s.ownerId === userId ? 'Head làm thay'
      : s.ownerId != null ? s.owner ?? (s.ownerId === p.userId ? p.fullName : CHUA) : khopLocNhanh(s, 'chua-nguoi', '') ? CHUA : 'Người cùng vai' };   // việc cả lớp / theo dõi đợt: mọi Head, Admin cùng giữ
  });
}

/** Case ở lại, Head làm thay tới hết kỳ (N140); Case đang mời người này nhận thì mời người khác; PA sang người theo luật. Đọc từ chính kết quả xoá. */
function casePaCua(kq: KqChuyen | null): DongViecXoa[] {
  if (!kq) return [];
  const pa = kq.ds.filter((m) => m.k === 'p').map((m) => m.moi), moi = kq.ds.filter((m) => m.k === 'n').length;
  const ten = new Map((pa.length ? db().prepare('SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(pa)) as any[] : []).map((u) => [u.id as number, u.full_name as string]));
  const dem = [...new Set(pa)].map((id) => ({ ai: ten.get(id) ?? '—', so: pa.filter((x) => x === id).length })).sort((a, b) => b.so - a.so);
  const den = [{ ai: 'Head làm thay', so: (kq.soCaseGiu ?? 0) - moi }, { ai: 'Chờ người mới', so: moi }].filter((x) => x.so > 0);
  return [{ nhan: 'Case', so: kq.soCaseGiu ?? 0, den }, { nhan: 'PA', so: pa.length, den: dem }].filter((x) => x.so > 0);
}

const CUON_LAI = Symbol('xem-truoc-xoa');
/** Xem trước cho hộp xoá: `xoa` là lõi xoá mềm, chạy rồi cuộn lại nên không để lại gì. `coCasePa`: từng đứng tên Case / PA (số đếm dấu vết đã đọc) — không có thì khỏi mô phỏng.
 *  `doiVai` (Đợt 71k): `xoa` là lần đổi vai, người đó còn làm nên chỉ kể việc rời khỏi họ. */
export function xemViecKhiXoa(p: Principal, userId: number, coCasePa: boolean, xoa: () => { chuyen: KqChuyen | null }, doiVai = false): ViecKhiXoa {
  const viec = viecCuaNguoi(userId);
  let ds: Di[] = [], casePa: DongViecXoa[] = [];
  if (viec.length || coCasePa) {
    try { tx(() => { 
      casePa = casePaCua(xoa().chuyen);
      const con = new Set(doiVai && viec.length ? viecCuaNguoi(userId).map((v) => v.key) : []);
      ds = diDau(p, userId, viec.filter((v) => !con.has(v.key)));
      throw CUON_LAI;
    }); }
    catch (e) { if (e !== CUON_LAI) throw e; }
    finally { xoaNho(); }
  }
  const loai = new Map<string, Map<string, number>>();
  for (const { v, ai } of ds) {
    const nhan = nhanNhomViec(v.group), den = loai.get(nhan) ?? new Map<string, number>();
    loai.set(nhan, den.set(ai, (den.get(ai) ?? 0) + 1));
  }
  return { tong: ds.length, loai: [...loai].map(([nhan, den]) => ({
    nhan, so: [...den.values()].reduce((a, b) => a + b, 0), den: [...den].map(([ai, so]) => ({ ai, so })).sort((a, b) => b.so - a.so) })).sort((a, b) => b.so - a.so), casePa };
}

/** Đầu khoá tin của lần xoá người này — Khôi phục gỡ tin chưa đọc. */
export const khoaTinXoa = (userId: number) => `nghi-chua-nguoi:${userId}:`;

/** Lớp đang hoạt động mà `o` (GVCN, GV môn) chỉ có người này giữ. Đọc TRƯỚC khi xoá, một câu. */
export type LopThieu = { id: number; code: string; cn: number | null; o: string[] };
export function lopSeThieu(userId: number): LopThieu[] {
  const con = (a: string) => `${a}.status = 'active' AND (${a}.effective_to IS NULL OR ${a}.effective_to >= ?2)`;
  const khac = (dk: string) => `NOT EXISTS (SELECT 1 FROM teacher_assignments k JOIN users ku ON ku.id = k.user_id WHERE k.class_id = c.id AND k.user_id != ?1 AND ${con('k')} AND ku.status = 'active' AND ku.deleted_at IS NULL AND ${dk})`;
  const ds = db().prepare(`SELECT c.id, c.code, c.branch_id AS cn, c.programme_code AS ct, MAX(ta.is_core = 1 AND ${khac('k.is_core = 1')}) AS gvcn, CASE WHEN ${khac('k.skill = ta.skill')} THEN ta.skill END AS mon
      FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id WHERE ta.user_id = ?1 AND ${con('ta')} AND c.status = 'active' GROUP BY c.id, ta.skill ORDER BY ta.skill`)
    .all(userId, demoToday()) as { id: number; code: string; cn: number | null; ct: string | null; gvcn: number; mon: string | null }[];
  const lop = new Map<number, LopThieu>();
  for (const r of ds.sort((a, b) => soSanhLop(a, b) || b.gvcn - a.gvcn)) {
    const o = [...(r.gvcn ? ['GVCN'] : []), ...(r.mon ? [`GV ${tenMon(r.ct, r.mon)}`] : [])];
    if (o.length) (lop.get(r.id) ?? lop.set(r.id, { id: r.id, code: r.code, cn: r.cn, o: [] }).get(r.id)!).o.push(...o);
  }
  return [...lop.values()];
}
const KE_LOP = 3;
const keLop = (ds: readonly LopThieu[]) => ds.slice(0, KE_LOP).map((l) => `${l.code} thiếu ${l.o.join(', ')}`).join('; ') + (ds.length > KE_LOP ? ` (+${ds.length - KE_LOP} lớp)` : '');

/** Sau khi xoá: mỗi Head có lớp vừa thiếu GV (N565) hoặc có việc vừa thành chưa có người nhận MỘT tin. Số việc trên tin = số việc của danh sách tin mở ra. */
export function baoHeadChuaNguoi(p: Principal, u: { id: number; full_name: string }, viec: readonly WorkItem[], lop: readonly LopThieu[]): void {
  const theoHead = new Map<number, WorkItem[]>(), lopHead = new Map<number, LopThieu[]>(), luc = nowIso();
  for (const l of lop) {
    const h = headCua(l.cn);
    if (h && h !== p.userId) { lopHead.set(h, [...(lopHead.get(h) ?? []), l]); if (!theoHead.has(h)) theoHead.set(h, []); }
  }
  for (const { v, ai } of diDau(p, u.id, viec)) {
    const h = ai === CHUA ? headCua(v.cn) : null;
    if (h && h !== p.userId) theoHead.set(h, [...(theoHead.get(h) ?? []), v]);
  }
  for (const [h, moi] of theoHead) {
    const cn = [...new Set(moi.map((v) => v.cn ?? null))], mot = cn.length === 1 ? cn[0] : null;
    const thieu = lopHead.get(h) ?? [], cnLop = [...new Set(thieu.map((l) => l.cn))];
    const n = !moi.length ? 0 : demDongViec((doc(() => myWork(loadPrincipal(h), { nguoi: 'tat-ca', branchId: mot })).dong ?? []).filter((x) => khopLocNhanh(x, 'chua-nguoi', demoToday()))).n;
    notify({ nhom: 'viec', userId: h, kind: 'nghi_chua_nguoi',
      title: [thieu.length ? (thieu.length === 1 ? `Lớp ${thieu[0].code} thiếu GV` : `${thieu.length} lớp thiếu GV`) : '', moi.length ? `${n} việc chưa có người` : ''].filter(Boolean).join(' · '),
      body: [`Tài khoản ${u.full_name} đã xoá${moi.length ? `, để lại ${moi.length} việc` : ''}`, keLop(thieu)].filter(Boolean).join(' · '),
      duong: moi.length ? `/cong-viec?nguoi=tat-ca&loc=chua-nguoi&cn=${mot ?? 'tat-ca'}` : thieu.length === 1 ? `/hoc-vien/lop/${thieu[0].id}`
        : `/hoc-vien?view=phan-cong${cnLop.length === 1 ? `&phamVi=chi-nhanh&cn=${cnLop[0]}` : ''}`, dedupKey: `${khoaTinXoa(u.id)}${h}:${luc}` });   // mỗi lần xoá một tin, kể cả khi Head đã đọc tin lần trước
  }
}
