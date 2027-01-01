/**
 * Đợt 79c: một lần chuyển người (xoá tài khoản, gỡ vai, đổi TVV, thay GV) = MỘT tin cho mỗi người nhận. Các chỗ gửi giữ nguyên; cuối lần chuyển (cùng giao dịch) ai có từ hai tin thì gom lại thành
 * `nguoi_nghi:{người cũ}:gom:{nhật ký lần chuyển}`: tiêu đề có số lớp, HV, Case, việc như trên hộp chuyển, thân = JSON `{ ds: [{ ten, chu, duong }] }` mở ra từng dòng. Hoàn tác, Khôi phục: tin chưa đọc thì rút, ai đã đọc
 * mới nhận một tin trả lại. ponytail: lớp hay HV trong tin gom đổi tiếp sang người khác thì tin chưa đọc không bớt dòng (tin lẻ thì có).
 */
import { duongHoSoHocVien, tinhViec, viecTheoTen, type Chia, type XemChuyen } from '../../../shared/domain/index.ts';
import { DS_JSON, db } from '../db.ts';
import { nowIso } from '../util.ts';
import { COT_LOAI, cotLoai, notifyLo, tinDayViec } from './audit.ts';
import { choDay } from './dayTin.ts';
import { duoiPhieuBanGiao, duongPhieuBanGiao, viecBanGiao } from '../classes/banGiao.ts';
import { nhanNhomViec } from '../worklist/mywork.ts';

type Dong = { ten: string; chu: string; duong: string | null };
type TinLe = { id: number; u: number; ten: string; title: string; body: string | null; k: string; duong: string | null; entity_id: number | null; hv: string | null; sid: number | null };
export const CHUA_CHIA: Chia = { hv: [], phan: [], viec: null };
const goc = (ten: string) => ten.replace(/ \(đã xoá\)$/, '');
/** Mốc để đọc "tin sinh từ lúc này": số tin dùng lại được sau khi gỡ tin cuối bảng nên lùi 1000 số rồi lọc theo giờ, không quét cả bảng. */
export type MocTin = { id: number; luc: string };
export const mocTin = (): MocTin => ({ id: (db().prepare('SELECT COALESCE(MAX(id), 0) AS id FROM notifications').get() as { id: number }).id - 1000, luc: nowIso() });

const khoaGom = (cu: number, nhatKy: number) => `nguoi_nghi:${cu}:gom:${nhatKy}`;
/** TRONG tx, sau mọi thay đổi. `moc`: `mocTin()` trước lần chuyển; `xem`: hộp chuyển đọc trước khi ghi; `nhatKy`: dòng nhật ký của lần chuyển. */
export function gomTinChuyen(xem: XemChuyen, chia: Chia, moc: MocTin, nhatKy: number): void {
  const conn = db(), theo = new Map<number, TinLe[]>();
  for (const n of conn.prepare(`SELECT n.id, n.user_id AS u, u.full_name AS ten, n.title, n.body, n.dedup_key AS k, n.duong, n.entity_id, n.hv, COALESCE(sc.student_id, a.student_id) AS sid FROM notifications n JOIN users u ON u.id = n.user_id
      LEFT JOIN sos_cases sc ON n.entity_type = 'sos_case' AND sc.id = n.entity_id LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE n.id > ? AND n.created_at >= ? AND n.user_id != ? ORDER BY n.id`).all(moc.id, moc.luc, xem.id) as TinLe[]) (theo.get(n.u) ?? theo.set(n.u, []).get(n.u)!).push(n);
  /* Đợt 80a câu 16: lúc tin nhận lớp sinh ra, GVCN cũ còn vai nên phiếu bàn giao chưa về GVCN mới; đọc lại ở đây, cả khi người nhận chỉ có một tin. */
  for (const n of [...theo.values()].flat()) {
    if (!n.k.startsWith('phan_cong_moi:') || !/ · GVCN\b/.test(n.title) || n.title.includes(' phiếu bàn giao, ')) continue;
    const them = duoiPhieuBanGiao(n.u, n.entity_id!);
    if (them) { n.title += them; n.duong = duongPhieuBanGiao(n.entity_id!); conn.prepare('UPDATE notifications SET title = ?, duong = ? WHERE id = ?').run(n.title, n.duong, n.id); }
  }
  const gom = [...theo].filter(([, ds]) => ds.length > 1);
  if (!gom.length) return;
  const viec = tinhViec(xem, chia), soViec = viecTheoTen(viec), tenHv = new Map(xem.lopHv.flatMap((l) => l.em.map((e) => [e.id, { ten: e.ten, lop: l.code }] as const))), luc = nowIso(), khoa = khoaGom(xem.id, nhatKy);
  conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(gom.flatMap(([, ds]) => ds.map((n) => n.id))));
  const chen = conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at, duong, ${COT_LOAI}) VALUES (?, 'case_giao', ?, ?, ?, ?, '/cong-viec', ?, ?, ?, ?, ?)`);
  for (const [u, tin] of gom) {
    const cua = (ds: typeof viec.loai) => ds.flatMap((d) => d.den.filter((q) => q.ai === tin[0].ten).map((q) => ({ nhan: d.nhan, so: q.so })));
    const la = (dau: string) => tin.filter((n) => n.k.startsWith(dau)), loai = cua(viec.loai), thieu = la('nghi-chua-nguoi:');
    const [soCase, pa] = ['Case', 'PA'].map((k) => cua(viec.casePa).find((d) => d.nhan === k)?.so ?? 0);
    const hv = chia.hv.filter(([, x]) => x === u), phan = chia.phan.filter(([, , x]) => x === u), lop = new Set(phan.map(([l]) => l)).size, so = soViec.get(tin[0].ten) ?? 0;
    /* Hộp không đếm cho người này (việc giao tay không ở Công việc, Case chờ xác nhận nguyên nhân) thì giữ chữ của tin lẻ. */
    const ngoai = la('nguoi_nghi:').flatMap((n) => n.title.replace(/^Bạn nhận việc của .+?: /, '').split(' · ')).filter((x) => (x.endsWith(' chờ xác nhận nguyên nhân') ? !loai.some((d) => d.nhan === nhanNhomViec('cause')) : !(so + pa)));
    /* Đợt 81b: đúng một việc Bàn giao thì mở thẳng việc đó. */
    const BG = nhanNhomViec('ban_giao'), lopBg = [...new Set(phan.filter(([l, k]) => xem.viec.ds.some((v) => v.nhan === BG && v.cho.includes(`p:${l}|${k}`))).map(([l]) => l))];
    const moBg = loai.some((d) => d.nhan === BG && d.so === 1) && lopBg.length === 1 && viecBanGiao(u, null, lopBg[0]).length ? duongPhieuBanGiao(lopBg[0]) : null;
    const dong: Dong[] = [
      ...la('phan_cong_moi:').map((n) => { const [ten, ...con] = n.title.replace(/^Bạn nhận /, '').split(' · '); return { ten, chu: con.join(' · '), duong: n.duong }; }),
      ...la('case_nhan:').map((n) => { const [viecCase, ten] = n.title.split(' — ')[0].split(' · '); return { ten, chu: viecCase, duong: n.sid === null ? null : duongHoSoHocVien(n.sid, { caseId: n.entity_id! }) }; }),
      ...loai.map((d) => ({ ten: d.nhan, chu: `${d.so} việc`, duong: (d.nhan === BG && moBg) || '/cong-viec' })), ...(pa ? [{ ten: 'PA', chu: `${pa} PA`, duong: '/cong-viec' }] : []), ...ngoai.map((ten) => ({ ten, chu: '', duong: '/cong-viec' })),
      ...hv.map(([s]) => ({ ten: tenHv.get(s)?.ten ?? '', chu: tenHv.get(s)?.lop ?? '', duong: duongHoSoHocVien(s) })),
      /* Tin khác (việc mới của Admin, BPXL; lớp thiếu GV; việc hộp không đếm): giữ nguyên chữ. */
      ...tin.filter((n) => !/^(phan_cong_moi|case_nhan|doi-tvv|nguoi_nghi):/.test(n.k) && !(so && n.k.startsWith('bao-ph-ve:'))).map((n) => { const [ten, ...con] = n.title.replace(/^Việc mới · /, '').replace(/^Nhận thông tin · (Đổi GV) · ([^·]+)/, '$2 · $1').split(' · '); return { ten: ten.trim(), chu: [...con, n.body?.replace(/^Tài khoản .+? đã xoá(?:, để lại \d+ việc)?(?: · )?/, '')].filter(Boolean).join(' · '), duong: n.duong }; }),
    ];
    const nhan = [lop && `${lop} lớp`, hv.length && `${hv.length} HV`, soCase && `${soCase} Case`, pa && `${pa} PA`, so && `${so} việc`, ...ngoai].filter(Boolean);
    const title = [nhan.length && `Bạn nhận việc của ${goc(xem.ten)}: ${nhan.join(' · ')}`, ...thieu.map((n) => n.title)].filter(Boolean).join(' · ') || `Việc mới · Đổi GV · ${tin.length} việc`;
    chen.run(u, title, JSON.stringify({ ds: dong }), khoa, luc, ...cotLoai({ nhom: 'viec', kind: 'case_giao', title, dedupKey: khoa, tay: true }));
    choDay(tinDayViec([{ nhom: 'viec', userId: u, kind: 'case_giao', title, dedupKey: khoa, duong: '/cong-viec' }]));
  }
}

/**
 * TRONG tx, sau khi Hoàn tác, Khôi phục đã trả xong: rút tin chưa đọc của lần chuyển `nhatKy`, ai đã đọc thì một tin trả lại; người còn giữ HV, phần lớp nào của lần đó (người cũ hết vai) thì tin ở lại.
 * `luc`: lúc chuyển việc (khoá tin lẻ `nguoi_nghi:`). `moc`: `mocTin()` trước lúc trả lại: tin nhận lớp, thôi lớp do chính lần trả lại sinh ra thì bỏ.
 */
export function thuTinChuyen(boi: number, cu: { id: number; ten: string }, nhatKy: number, moc: MocTin, luc: string | undefined, chia: { hv: Chia['hv']; phan: Chia['phan']; lo: number[]; luc: string } | undefined): void {
  const conn = db();
  conn.prepare(`DELETE FROM notifications WHERE id > ? AND created_at >= ? AND (dedup_key GLOB 'thoi_day:*' OR dedup_key GLOB 'phan_cong_moi:*')`).run(moc.id, moc.luc);
  const ra = chia ?? { hv: [], phan: [], lo: [], luc: '' };
  const giu = new Set((conn.prepare(`SELECT s.consultant_user_id AS u FROM json_each(?1) j JOIN students s ON s.id = j.value ->> 0 AND s.consultant_user_id = j.value ->> 1
      UNION SELECT t.user_id FROM json_each(?2) j JOIN teacher_assignments t ON t.class_id = j.value ->> 0 AND t.user_id = j.value ->> 2 AND t.status = 'active' AND CASE j.value ->> 1 WHEN 'gvcn' THEN t.is_core = 1 ELSE t.is_core = 0 AND t.skill = j.value ->> 1 END`)
    .all(JSON.stringify(ra.hv), JSON.stringify(ra.phan)) as { u: number }[]).map((r) => r.u));
  const tin = (conn.prepare(`SELECT id, user_id AS u, read_at AS doc FROM notifications WHERE dedup_key IN (SELECT value FROM json_each(?1) UNION ALL SELECT 'phan_cong_moi:' || id FROM doi_phan_cong WHERE lo IN (SELECT value FROM json_each(?2)))`)
    .all(JSON.stringify([khoaGom(cu.id, nhatKy), ...(luc ? [`nguoi_nghi:${cu.id}:${luc}`] : []), ...(ra.luc ? [`doi-tvv:chia:${cu.id}:${ra.luc}`] : [])]), JSON.stringify(ra.lo)) as { id: number; u: number; doc: string | null }[]).filter((n) => !giu.has(n.u));
  conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(tin.filter((n) => !n.doc).map((n) => n.id)));
  notifyLo([...new Set(tin.filter((n) => n.doc && n.u !== boi).map((n) => n.u))].map((userId) => ({ nhom: 'viec' as const, userId, kind: 'case_giao', title: `${goc(cu.ten)} được trả lại việc đã chuyển cho bạn`,
    duong: '/cong-viec', dedupKey: `tra_lai_nguoi_nghi:${cu.id}:${userId}:${nhatKy}` })));
}
