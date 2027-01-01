/**
 * Đợt 65b câu 12: việc của một người khi xoá tài khoản — có bao nhiêu (đúng số ở Công việc của họ), sang ai, việc nào thành chưa có người; và tin cho Head.
 * Không viết lại luật chuyển việc: xoá THẬT trong một giao dịch rồi cuộn lại, đọc danh sách việc trước và sau. Đợt 71k: hộp Sửa tài khoản dùng cùng bảng khi gỡ vai.
 */
import { db, tx } from '../db.ts';
import type { KqChuyen } from '../cases/owner.ts';
import { O_TRONG, demDongViec, donViDem, dongCuaToi, khopLocNhanh, laDuyetHanVh, laViecChamCheo, soSanhLop, tenMon, type DongViecChuyen, type ViecChuyen } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { nowIso } from '../util.ts';
import { loadPrincipal, type Principal } from '../permissions.ts';
import { myWork, nhanNhomViec, type WorkItem } from '../worklist/mywork.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { DAU_ADMIN } from '../worklist/tuyenLe.ts';
import { notify } from './audit.ts';
import { trongBoNho, xoaNho } from './nguCanhRequest.ts';

const CHUA = 'Chưa có người';

/** Đọc danh sách việc như một lượt mới — không dùng lại bộ nhớ của trước / sau khi xoá. */
const doc = <T>(fn: () => T): T => { xoaNho(); try { return trongBoNho(fn); } finally { xoaNho(); } };

/** Việc CỦA người đó, mỗi phần tử = một đơn vị đếm (tổng = `summary.viec`, `demDongViec`). */
export const viecCuaNguoi = (userId: number): WorkItem[] =>
  doc(() => donViDem(dongCuaToi(myWork(loadPrincipal(userId)).dong ?? [])).filter((x) => !laViecChamCheo(x) && !laDuyetHanVh(x)));

/** Việc `v` đang ở dòng nào sau khi xoá: Báo cáo PH và Chấm điểm có tên người trong khoá nên khớp theo lớp · đợt · kỹ năng; Bổ sung hồ sơ khớp theo HV (chia nhiều TVV: dòng giữ nhiều HV của việc cũ nhất). */
function dongSau(v: WorkItem, sau: readonly WorkItem[], theoKhoa: ReadonlyMap<string, WorkItem>): WorkItem | undefined {
  const boBc = (k: string) => k.split(':').slice(2).join(':'), boU = (k: string) => k.replace(/\|u.*/, '');
  if (v.group === 'bo_sung_ho_so') {
    const chung = (q: WorkItem) => q.emIds?.filter((id) => v.emIds?.includes(id)).length ?? 0;
    return sau.filter((q) => q.group === v.group && q.classId === v.classId && chung(q)).sort((a, b) => chung(b) - chung(a))[0];
  }
  return theoKhoa.get(v.key) ?? sau.find((q) => q.group === v.group && q.classId === v.classId && (
    v.group === 'bao_cao_ph' ? boBc(q.key) === boBc(v.key) : v.group === 'score' && boU(q.key) === boU(v.key) && !!v.kns?.every((k) => q.kns?.includes(k))));
}

type Di = { v: WorkItem; ai: string };
/** Đọc sau khi đã xoá (hoặc đang mô phỏng xoá). */
function diDau(p: Principal, userId: number, viec: readonly WorkItem[], kq: KqChuyen | null = null): Di[] {
  if (!viec.length) return [];
  const cn = [...new Set(viec.map((v) => v.cn ?? null))];
  const sau = doc(() => myWork(p, { nguoi: 'tat-ca', branchId: cn.length === 1 ? cn[0] : null })).items ?? [];
  const theoKhoa = new Map(sau.map((x) => [x.key, x]));
  /* Việc do chính Head giao về Head thì thành việc tự giao, không nằm ở "Tất cả" (N226): đọc ở Công việc của Head. */
  /* Đợt 77e: việc Vận hành thì lần chuyển đã ghi ai nhận, khỏi đọc cả Công việc của Head. */
  const nhan = new Map<string, number>((kq?.ds ?? []).flatMap((m) => (m.k === 'v' && m.giao?.loai === 'van_hanh' && m.moi ? [[`mgmt:${m.id}`, m.moi] as const] : [])));
  const tenNhan = new Map(nhan.size ? (db().prepare('SELECT id, full_name AS ten FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify([...new Set(nhan.values())])) as { id: number; ten: string }[]).map((r) => [r.id, r.ten]) : []);
  const cnThieu = new Set(viec.filter((v) => !dongSau(v, sau, theoKhoa) && !nhan.has(v.key) && !v.tieuDe.startsWith(DAU_ADMIN)).map((v) => v.cn));
  const cuaHead = new Map([...new Set([...cnThieu].map((c) => headCua(c)))].flatMap((id) => {
    if (!id || id === userId) return [];
    const h = loadPrincipal(id);
    return (doc(() => myWork(h)).items ?? []).filter((x) => x.ownerId === id).map((x) => [x.key, { ...x, owner: h.fullName }] as const);
  }));
  /* Đợt 77e: đã sang người mới nhưng hôm nay chưa thành dòng (Kết quả PA dời hạn sang kỳ sau, SOS chỉ còn bước của người cũ) → người giữ Case, không có Case thì GVCN lớp. */
  const an = viec.filter((v) => (v.caseId || v.group === 'phoi_hop_sos') && !nhan.has(v.key) && !dongSau(v, sau, theoKhoa) && !cuaHead.has(v.key));
  const giu = new Map(!an.length ? [] : (db().prepare(`SELECT 'c' || c.id AS k, u.full_name AS ten FROM sos_cases c JOIN users u ON u.id = c.owner_user_id WHERE c.id IN (SELECT value FROM json_each(?1)) AND u.id != ?3
      UNION ALL SELECT 'l' || t.class_id, u.full_name FROM teacher_assignments t JOIN users u ON u.id = t.user_id WHERE t.class_id IN (SELECT value FROM json_each(?2)) AND t.is_core = 1 AND t.status = 'active' AND u.id != ?3`)
    .all(JSON.stringify(an.flatMap((v) => v.caseId ?? [])), JSON.stringify(an.flatMap((v) => (v.caseId ? [] : v.classId ?? []))), userId) as { k: string; ten: string }[]).map((r) => [r.k, r.ten]));
  return viec.map((v) => {
    if (nhan.has(v.key)) return { v, ai: tenNhan.get(nhan.get(v.key)!) ?? CHUA };
    const s = dongSau(v, sau, theoKhoa) ?? cuaHead.get(v.key);
    /* Case, Kết quả PA giữ tên người cũ tới hết kỳ (N140): Head làm thay. Không còn dòng: việc của người nhận lớp, hiện lại khi phân công. */
    return { v, ai: !s ? (v.tieuDe.startsWith(DAU_ADMIN) ? 'Dừng' : giu.get(v.caseId ? `c${v.caseId}` : `l${v.classId}`) ?? 'Chờ người mới') : s.ownerId === userId ? 'Head làm thay'
      : s.ownerId != null ? s.owner ?? (s.ownerId === p.userId ? p.fullName : CHUA) : khopLocNhanh(s, 'chua-nguoi', '') ? CHUA : 'Người cùng vai' };   // việc cả lớp / theo dõi đợt: mọi Head, Admin cùng giữ
  });
}

/** Case ở lại, Head làm thay tới hết kỳ (N140); Case đang mời người này nhận thì mời người khác; PA sang người theo luật. Đọc từ chính kết quả xoá. */
function casePaCua(kq: KqChuyen | null): DongViecChuyen[] {
  if (!kq) return [];
  const pa = kq.ds.filter((m) => m.k === 'p').map((m) => m.moi), moi = kq.ds.filter((m) => m.k === 'n').length;
  const ten = new Map((pa.length ? db().prepare('SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(pa)) as any[] : []).map((u) => [u.id as number, u.full_name as string]));
  const dem = [...new Set(pa)].map((id) => ({ ai: ten.get(id) ?? O_TRONG, so: pa.filter((x) => x === id).length })).sort((a, b) => b.so - a.so);
  /* Đợt 79c: Case đã xong kỳ cuối được mời ngay GV của lớp, không phải Head làm thay. */
  const cho = db().prepare(`SELECT u.full_name AS ai, COUNT(*) AS so FROM viec_han_lan h JOIN users u ON u.id = h.nguoi_moi WHERE h.loai = 'cho_nhan' AND h.viec_id IN (SELECT value FROM json_each(?)) GROUP BY u.id ORDER BY 2 DESC`).all(JSON.stringify(kq.ds.flatMap((m) => (m.k === 'g' ? [m.id] : [])))) as { ai: string; so: number }[];
  const den = [...cho, { ai: 'Head làm thay', so: (kq.soCaseGiu ?? 0) - moi - cho.reduce((n, d) => n + d.so, 0) }, { ai: 'Chờ người mới', so: moi }].filter((x) => x.so > 0);
  return [{ nhan: 'Case', so: kq.soCaseGiu ?? 0, den }, { nhan: 'PA', so: pa.length, den: dem }].filter((x) => x.so > 0);
}

const hvCua = (v: WorkItem): number[] => (v.studentId ? [v.studentId] : [...v.emIds ?? []]);
const CUON_LAI = Symbol('xem-truoc-xoa');
/** Xem trước cho hộp xoá: `xoa` là lõi xoá mềm, chạy rồi cuộn lại nên không để lại gì. `coCasePa`: từng đứng tên Case / PA (số đếm dấu vết đã đọc) — không có thì khỏi mô phỏng.
 *  `doi` (Đợt 71k): `xoa` là lần đổi vai, người đó còn làm nên chỉ kể việc rời khỏi họ; gỡ hết vai (`hetVai`) thì mọi việc đều rời, khỏi đọc lại Công việc của họ.
 *  Đợt 77e: hộp chuyển không qua đây (`viecGiu.ts`, chỉ đọc); còn `GET /admin/accounts/:id/xoa` và câu hỏi của `PUT …/roles` khi nơi gọi không gửi `chia`, web không dùng. */
export function xemViecKhiXoa(p: Principal, userId: number, coCasePa: boolean, xoa: () => { chuyen: KqChuyen | null }, doi: { hetVai: boolean } | null = null): ViecChuyen {
  const viec = viecCuaNguoi(userId);
  let ds: Di[] = [], casePa: DongViecChuyen[] = [];
  if (viec.length || coCasePa) {
    try { tx(() => { 
      const kq = xoa().chuyen;
      casePa = casePaCua(kq);
      const con = new Set((doi && !doi.hetVai && viec.length ? viecCuaNguoi(userId) : []).map((v) => v.key));
      ds = diDau(p, userId, viec.filter((v) => !con.has(v.key)), kq);
      throw CUON_LAI;
    }); }
    catch (e) { if (e !== CUON_LAI) throw e; }
    finally { xoaNho(); }
  }
  const loai = new Map<string, Map<string, number>>(), tre = new Map<string, number>(), rieng = new Set<string>(), theoHv = new Map<number, number>();
  for (const v of viec) for (const id of hvCua(v)) theoHv.set(id, (theoHv.get(id) ?? 0) + 1);
  for (const { v, ai } of ds) {
    const nhan = nhanNhomViec(v.group), den = loai.get(nhan) ?? new Map<string, number>();
    loai.set(nhan, den.set(ai, (den.get(ai) ?? 0) + 1));
    if (v.group === 'mgmt') rieng.add(nhan);
    if (v.urgency === 'overdue') tre.set(nhan, (tre.get(nhan) ?? 0) + 1);
  }
  return { tong: ds.length, loai: [...loai].map(([nhan, den]) => ({
    nhan, so: [...den.values()].reduce((a, b) => a + b, 0), tre: tre.get(nhan) ?? 0, ...(rieng.has(nhan) ? { rieng: true } : {}), den: [...den].map(([ai, so]) => ({ ai, so })).sort((a, b) => b.so - a.so) })).sort((a, b) => b.so - a.so), casePa, theoHv: [...theoHv] };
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
