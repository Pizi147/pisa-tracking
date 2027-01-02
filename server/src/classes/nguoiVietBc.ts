/**
 * Đợt 32b (N459, N463 ③): ĐỔI NGƯỜI VIẾT Báo cáo PH theo cột, theo HV (`bao_cao_ph_nguoi`). Người viết một ô = `nguoiVietO` (đổi riêng HV → đổi của cột → luật).
 *  · Ai đổi: Head / GĐCN / Admin chi nhánh / Quản trị (`doiDuoc`, N359 ②). Người được chọn: bất kì ai còn làm việc (N287 ③).
 *  · Một lượt đổi = nhiều ô trong MỘT giao dịch: ghi bảng, khoá việc Công việc (`viec_khoa` — theo dõi / Mô tả / lịch sử đi theo việc), nhật ký, tin chuông.
 *  · Hoàn tác = trả đúng các dòng trước lượt đó (đọc từ nhật ký); ai đổi tiếp sau đó → 409.
 * Bài đã viết, nháp, tên người đã viết không đụng tới (mục 7 kế hoạch 32b).
 */
import { db, tx } from '../db.ts';
import { addDaysIso, nguoiVietO, nhanDotBc, tinRutViec, type DotBc, type NguoiViet } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import type { Principal } from '../permissions.ts';
import { cotLoai, notify, writeAudit, type TinCoLoai } from '../platform/audit.ts';
import { doiDuoc } from '../worklist/ghiDe.ts';
import { CON_LAM, conLam } from '../worklist/hieuLuc.ts';
import { ghiNhanKhoa } from '../worklist/theoDoiViec.ts';
import { doiKhoa } from '../worklist/viecKhoa.ts';
import { HttpError, badRequest, forbidden, notFound, nowIso, toInt } from '../util.ts';
import { docLop, dongPcBc, dotCuaLop, docNguoiViet, emCuaDot, kemLopCu, nguoiVietDot, gopGiu, phanCuaNguoi, type DongNguoiBc, type LopBc, type NguoiVietDot } from './baoCaoPh.ts';

const VUA_DOI = 'Người viết vừa được người khác đổi — mở lại để xem.';
const LUOT = 'bao_cao_ph.nguoi', LUOT_HOAN = 'bao_cao_ph.nguoi_hoan';
const khoaViec = (uid: number, lop: number, ma: string) => `bc-ph:${uid}:${lop}:${ma}`;
const khoaTin = (lop: number, ma: string) => `bc-ph-nguoi:${lop}:${ma}:`;

type O = { phan: string; hv: number | null };
/** Dòng `bao_cao_ph_nguoi` như đã lưu — ảnh trong nhật ký để Hoàn tác trả đúng. */
type DongLuu = O & { nguoi: number; giaoBoi: number | null; luc: string };
type Bang = DongLuu & { ten: string; con: number };
const cung = (a: O, b: O) => a.phan === b.phan && a.hv === b.hv;

/** Lớp + đợt đang mở + bộ phần + HV của đợt; người gọi không đổi được người → 403. */
function boiCanh(p: Principal, classId: number, ma: unknown) {
  const c = docLop(classId);
  if (!doiDuoc(p, c.branch_id, 'bc_ph')) throw forbidden('Chỉ Head, GĐCN, Admin hoặc Quản trị đổi được người phụ trách việc này.');
  const homNay = demoToday(), lich = dotCuaLop(c, homNay);
  if (!lich) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const d = lich.ds.find((x) => x.ma === String(ma ?? ''));
  if (!d) throw badRequest('Đợt báo cáo chưa mở hoặc không có ở lớp này');
  return { c, d, homNay, bo: lich.bo };
}
type BoiCanh = ReturnType<typeof boiCanh>;

/** Dòng đang lưu của lớp × đợt — đọc thẳng bảng (trong giao dịch), kể cả dòng của người đã nghỉ việc (`con` = 0, không có tác dụng). */
const docBang = (c: LopBc, d: DotBc): Bang[] => db().prepare(`SELECT n.phan, n.student_id AS hv, n.user_id AS nguoi, n.giao_boi AS giaoBoi, n.luc, u.full_name AS ten, ${CON_LAM('n.user_id')} AS con
    FROM bao_cao_ph_nguoi n JOIN users u ON u.id = n.user_id WHERE n.class_id = ? AND n.dot = ?`).all(c.id, d.ma) as Bang[];
const nguoiTu = ({ c, d, homNay }: BoiCanh, bang: readonly Bang[], lop = kemLopCu([c.id])): NguoiVietDot => nguoiVietDot(c.id, d, homNay, {
  dong: dongPcBc(lop), doi: new Map([...(lop.length > 1 ? docNguoiViet(lop) : []), [c.id, bang.filter((r) => r.con).map((r): DongNguoiBc => ({ dot: d.ma, phan: r.phan, hv: r.hv, id: r.nguoi, ten: r.ten, giaoBoi: null }))]]),
});

/** Ô (phần → HV) mỗi người đang giữ, chỉ HV cần phần đó. */
type Giu = Map<number, Map<string, number[]>>;
function oCua(b: BoiCanh, nv: NguoiVietDot, em: ReturnType<typeof emCuaDot>): Giu {
  const m: Giu = new Map();
  for (const ph of b.bo) for (const e of em) {
    if (e.khong[ph.khoa]) continue;
    for (const x of nv.nguoi(ph.khoa, e.id)) { const cua = m.get(x.id) ?? m.set(x.id, new Map()).get(x.id)!; cua.set(ph.khoa, [...(cua.get(ph.khoa) ?? []), e.id]); }
  }
  return m;
}
const TRONG: ReadonlyMap<string, readonly number[]> = new Map();
const tru = (a: ReadonlyMap<string, readonly number[]>, b: ReadonlyMap<string, readonly number[]>) => new Map([...a].map(([k, ds]) => [k, ds.filter((x) => !b.get(k)?.includes(x))] as const).filter(([, ds]) => ds.length));

/** "L, W2" · cột chỉ còn riêng vài HV: "W2 (tên HV)", trên hai HV thì "W2 (3 HV)". `chung(phần)` = HV theo cả cột (không đổi riêng). */
function tenO(b: BoiCanh, nv: NguoiVietDot, em: ReturnType<typeof emCuaDot>, o: ReadonlyMap<string, readonly number[]>, noi = ', '): string {
  return b.bo.filter((x) => o.has(x.khoa)).map((x) => {
    const ds = o.get(x.khoa)!;
    const chung = em.filter((e) => !e.khong[x.khoa] && !nv.rieng.some((r) => r.phan === x.khoa && r.hv === e.id));
    if (chung.length && chung.every((e) => ds.includes(e.id))) return x.ngan;
    return `${x.ngan} (${ds.length > 2 ? `${ds.length} HV` : ds.map((id) => em.find((e) => e.id === id)?.ten ?? '').join(', ')})`;
  }).join(noi);
}
/** Ô `uid` đang giữ ở mức đã lưu / theo luật: cả cột, hoặc riêng từng HV — đổi người ở dòng Công việc là đổi đúng các mức này. */
const mucCua = (nv: NguoiVietDot, uid: number, em: readonly { id: number }[]): O[] => phanCuaNguoi(nv, uid).flatMap((phan): O[] => [
  ...(nv.nguoi(phan, null).some((x) => x.id === uid) && (!em.length || em.some((e) => nv.nguoi(phan, e.id).some((x) => x.id === uid))) ? [{ phan, hv: null }] : []),
  ...nv.rieng.filter((r) => r.phan === phan && r.id === uid && em.some((e) => e.id === r.hv)).map((r) => ({ phan, hv: r.hv }))]);

const tenNguoi = (id: number): string => (db().prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(id) as { ten: string } | undefined)?.ten ?? '';
/** Người theo mức DƯỚI của ô: bỏ chính dòng của ô đó. */
const mucDuoi = (nv: NguoiVietDot, o: O): readonly NguoiViet[] => nguoiVietO(nv.luat, nv.doi.filter((r) => !cung(r, o)), o.phan, o.hv, nv.theoHv);

/**
 * Lõi: đưa các ô về `dat` (dòng mới, hoặc null = xoá dòng, về mức dưới) trong giao dịch đang mở. Trả id lượt (nhật ký) để Hoàn tác, null = không có gì đổi.
 */
function ghiLuot(p: Principal, b: BoiCanh, bang: readonly Bang[], dat: readonly (O & { moi: DongLuu | null })[], hoan: boolean): number | null {
  const { c, d, homNay } = b;
  const doi = dat.filter((x) => { const cu = bang.find((r) => cung(r, x)); return cu?.nguoi !== x.moi?.nguoi; });
  if (!doi.length) return null;
  chotTruocDoiNguoi({ cns: [c.branch_id] });   // XM-2: việc vừa xong giữ tên người lúc xong
  const con = new Map([...new Set(doi.flatMap((x) => (x.moi ? [x.moi.nguoi] : [])))].map((id) => [id, { ten: tenNguoi(id), con: conLam(id) ? 1 : 0 }]));
  const sauBang: Bang[] = [...bang.filter((r) => !doi.some((x) => cung(x, r))), ...doi.flatMap((x) => (x.moi ? [{ ...x.moi, ...con.get(x.moi.nguoi)! }] : []))];
  for (const x of doi) {
    db().prepare('DELETE FROM bao_cao_ph_nguoi WHERE class_id = ? AND dot = ? AND phan = ? AND student_id IS ?').run(c.id, d.ma, x.phan, x.hv);
    if (x.moi) db().prepare('INSERT INTO bao_cao_ph_nguoi (class_id, dot, phan, student_id, user_id, giao_boi, luc) VALUES (?, ?, ?, ?, ?, ?, ?)').run(c.id, d.ma, x.phan, x.hv, x.moi.nguoi, x.moi.giaoBoi, x.moi.luc);
  }
  const em = emCuaDot(c, b.bo, d, homNay);
  const nvTruoc = nguoiTu(b, bang), nvSau = nguoiTu(b, sauBang), truoc = oCua(b, nvTruoc, em), sau = oCua(b, nvSau, em);
  const dinh = [...new Set([...truoc.keys(), ...sau.keys()])].filter((u) => tru(truoc.get(u) ?? TRONG, sau.get(u) ?? TRONG).size || tru(sau.get(u) ?? TRONG, truoc.get(u) ?? TRONG).size);
  const luu = (rows: readonly Bang[]): DongLuu[] => doi.flatMap((x) => rows.filter((r) => cung(r, x))).map(({ phan, hv, nguoi, giaoBoi, luc }) => ({ phan, hv, nguoi, giaoBoi, luc }));
  const luot = writeAudit({ actorUserId: p.userId, action: hoan ? LUOT_HOAN : LUOT, entityType: 'class', entityId: c.id, entityLabel: c.code,
    before: { dot: d.ma, dong: luu(bang), giu: Object.fromEntries(dinh.map((u) => [u, Object.fromEntries(truoc.get(u) ?? [])])) }, after: { dot: d.ma, dong: luu(sauBang) } });
  chuyenKhoa(p, b, nvTruoc, truoc, sau, dinh, hoan);
  guiTin(p, b, nvTruoc, nvSau, em, truoc, sau, dinh, luot, hoan);
  return luot;
}

/** Người nhận các ô `uid` vừa thôi, nhiều ô nhất trước. */
const nhanTu = (uid: number, truoc: Giu, sau: Giu): number[] => {
  const mat = tru(truoc.get(uid) ?? TRONG, sau.get(uid) ?? TRONG);
  const dem = [...sau].filter(([v]) => v !== uid).map(([v, o]) => {
    const them = tru(o, truoc.get(v) ?? TRONG);
    return { v, n: [...mat].reduce((s, [k, ds]) => s + ds.filter((x) => them.get(k)?.includes(x)).length, 0) };
  });
  return dem.filter((x) => x.n).sort((x, y) => y.n - x.n || x.v - y.v).map((x) => x.v);
};

/**
 * Khoá việc `bc-ph:{người}:{lớp}:{đợt}`: người thôi hết ô → theo dõi / Mô tả / lịch sử / Khẩn sang khoá người nhận; Hoàn tác thì về lại (người kia còn ô → bản sao).
 * Mỗi lần X → Y ghi một dòng lịch sử giao ở khoá của Y (`cu` = X, kể cả người theo luật) — X còn mở xem được việc (`TUNG_GIU`).
 */
function chuyenKhoa(p: Principal, { c, d }: BoiCanh, nvTruoc: NguoiVietDot, truoc: Giu, sau: Giu, dinh: readonly number[], hoan: boolean): void {
  const luc = nowIso();
  /* Đợt 61 (ý 55): W → X → Y: dòng "W → X" của ô vừa sang Y đi theo sang khoá Y, W vẫn mở xem được đúng ô mình từng giữ. Một câu cho cả lượt. */
  const truocDo = (db().prepare(`SELECT k.khoa, l.cu, l.moi, l.boi, l.luc, (SELECT json_group_array(json_extract(a.before_json, '$.giu."' || l.cu || '"') || '') FROM audit_logs a WHERE a.entity_type = 'class' AND a.entity_id = ?2
        AND a.action IN (?3, ?4) AND json_extract(a.before_json, '$.dot') = ?5) AS giu
      FROM viec_khoa k JOIN viec_giao_lan l ON l.loai = 'bc_ph' AND l.ref_id = k.id AND l.truong = 'phu_trach' AND l.cu IS NOT NULL
     WHERE k.loai = 'bc_ph' AND k.khoa IN (SELECT value FROM json_each(?1))`).all(JSON.stringify(dinh.map((x) => khoaViec(x, c.id, d.ma))), c.id, LUOT, LUOT_HOAN, d.ma) as { khoa: string; cu: string; moi: string | null; boi: number | null; luc: string; giu: string }[])
    .map((r) => ({ ...r, o: gopGiu(JSON.parse(r.giu)) }));
  for (const x of dinh) {
    const nhan = nhanTu(x, truoc, sau);
    if (!nhan.length) continue;
    const kx = khoaViec(x, c.id, d.ma), ky = khoaViec(nhan[0], c.id, d.ma), mat = tru(truoc.get(x) ?? TRONG, sau.get(x) ?? TRONG);
    /* Đợt 56: ô của HV đổi lớp nhập vào việc cả cột của người đang viết lớp này → người theo dõi việc của GV lớp cũ không theo sang (họ sẽ đọc được cả lớp). */
    const chiTheoHv = nvTruoc.theoHv.some((r) => r.id === x) && !nvTruoc.doi.some((r) => r.id === x) && ![...nvTruoc.luat.keys()].some((ph) => nvTruoc.nguoi(ph, null).some((g) => g.id === x));
    if (!sau.has(x) && !(chiTheoHv && truoc.has(nhan[0]))) doiKhoa('bc_ph', { khoa: kx, han: d.han }, () => ({ khoa: ky, han: d.han, cuCon: false }));
    else if (sau.has(x) && hoan && !truoc.has(x)) doiKhoa('bc_ph', { khoa: kx, han: d.han }, () => ({ khoa: ky, han: d.han, cuCon: true }));
    for (const y of nhan) {
      const k = khoaViec(y, c.id, d.ma);
      /* Hoàn tác: người nhận lại mà chưa có khoá riêng → bản sao theo dõi / Mô tả từ khoá của người còn giữ. */
      if (hoan && sau.has(x) && !truoc.has(y) && !db().prepare("SELECT 1 FROM viec_khoa WHERE loai = 'bc_ph' AND khoa = ?").get(k)) doiKhoa('bc_ph', { khoa: kx, han: d.han }, () => ({ khoa: k, han: d.han, cuCon: true }));
      db().prepare("INSERT INTO viec_khoa (loai, khoa, tao_luc, branch_id) VALUES ('bc_ph', ?, ?, ?) ON CONFLICT(loai, khoa) DO UPDATE SET branch_id = excluded.branch_id").run(k, luc, c.branch_id);
      ghiNhanKhoa('bc_ph', k, { nhan: 'Viết Báo cáo PH', lop: c.id, hv: null });
      for (const r of truocDo) {
        if (r.khoa !== kx || Number(r.cu) === y || !r.o || ![...mat].some(([ph, ds]) => ds.some((hv) => r.o!.get(ph)?.has(hv) && sau.get(y)?.get(ph)?.includes(hv)))) continue;
        db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'bc_ph', k.id, 'phu_trach', ?1, ?2, ?3, ?4 FROM viec_khoa k WHERE k.loai = 'bc_ph' AND k.khoa = ?5
          AND NOT EXISTS (SELECT 1 FROM viec_giao_lan l WHERE l.loai = 'bc_ph' AND l.ref_id = k.id AND l.truong = 'phu_trach' AND l.cu = ?1 AND l.moi IS ?2 AND l.luc = ?4)`).run(r.cu, r.moi, r.boi, r.luc, k);
      }
      db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT 'bc_ph', id, 'phu_trach', ?, ?, ?, ? FROM viec_khoa WHERE loai = 'bc_ph' AND khoa = ?`).run(String(x), String(y), p.userId, luc, k);
    }
  }
}

/**
 * Mục 9 (N463), Đợt 92 (N629): mỗi LẦN đổi một tin cho mỗi người (khoá = lượt), kể đúng ô của lần đó. Ô của tin còn đúng hay không tính từ ảnh `before.giu` của các lượt sau nó:
 * tin chưa đọc mà người đó lại thôi (hoặc nhận lại) ô đã báo → bớt đúng ô đó, hết ô thì gỡ, và ô đó không báo thêm; tin của lần khác, tin đã đọc giữ nguyên.
 * Hoàn tác thì tin mới dùng câu `tinRutViec`. Người bấm không nhận tin.
 * Đợt 61 (ý 55): tin "Việc chuyển sang …" (kể cả đã đọc) luôn ghi tên người đang viết và mở việc của họ: sửa chữ, không bật lại.
 */
function guiTin(p: Principal, b: BoiCanh, nvTruoc: NguoiVietDot, nvSau: NguoiVietDot, em: ReturnType<typeof emCuaDot>, truoc: Giu, sau: Giu, dinh: readonly number[], luot: number, hoan: boolean): void {
  const { c, d, homNay } = b, dau = khoaTin(c.id, d.ma);
  const tinCu = db().prepare(`SELECT id, user_id AS uid, CAST(substr(dedup_key, ?2) AS INTEGER) AS luot, title, body, duong, read_at IS NULL AS chua FROM notifications WHERE dedup_key GLOB ?1 AND (read_at IS NULL OR title LIKE 'Việc chuyển sang %') ORDER BY id`)
    .all(`${dau}*`, dau.length + 1) as { id: number; uid: number; luot: number; title: string; body: string | null; duong: string | null; chua: number }[];
  const anh = new Map<number, { id: number; o: Map<string, number[]> }[]>();
  if (tinCu.length) for (const r of db().prepare(`SELECT a.id, CAST(j.key AS INTEGER) AS uid, j.value AS giu FROM audit_logs a, json_each(a.before_json, '$.giu') j
      WHERE a.entity_type = 'class' AND a.entity_id = ? AND a.action IN (?, ?) AND a.id >= ? AND json_extract(a.before_json, '$.dot') = ? ORDER BY a.id`)
    .all(c.id, LUOT, LUOT_HOAN, Math.min(...tinCu.map((t) => t.luot)), d.ma) as { id: number; uid: number; giu: string }[]) (anh.get(r.uid) ?? anh.set(r.uid, []).get(r.uid)!).push({ id: r.id, o: new Map(Object.entries(JSON.parse(r.giu))) });

  const duoi = ` · ${nhanDotBc(d, homNay)} · ${c.code}`;
  const viec = (o: ReadonlyMap<string, readonly number[]>, nv: NguoiVietDot) => `Báo cáo PH ${tenO(b, nv, em, o)}${duoi}`;
  const tin = (uid: number, khoa: number, them: ReadonlyMap<string, readonly number[]>, bot: ReadonlyMap<string, readonly number[]>, rut: boolean): Parameters<typeof notify>[0] => {
    /* Người đang giữ các ô vừa thôi, tính trên người viết hiện nay. */
    const sang = [...new Map([...bot].flatMap(([ph, ds]) => ds.flatMap((hv) => nvSau.nguoi(ph, hv))).map((x) => [x.id, x.ten])).entries()], co = them.size > 0;
    const mat = `Việc chuyển sang ${sang.map(([, ten]) => ten).join(', ') || 'người theo luật'}: ${viec(bot, nvTruoc)}`;
    return {
      userId: uid, kind: 'giao_viec', nhom: co ? 'viec' : 'biet', tay: co && !rut,
      title: rut ? (co ? tinRutViec.veLai(viec(them, nvSau)) : tinRutViec.hoanTac(viec(bot, nvTruoc))) : co ? `Việc mới · ${viec(them, nvSau)}` : mat,
      body: co && bot.size ? mat : null, entityType: 'class', entityId: c.id, dedupKey: `${dau}${khoa}`, han: co ? d.han : null,
      duong: co || sang.length ? `/cong-viec?viec=${encodeURIComponent(khoaViec(co ? uid : sang[0][0], c.id, d.ma))}` : '/cong-viec',
    };
  };
  const giao = (a: ReadonlyMap<string, readonly number[]>, x: ReadonlyMap<string, readonly number[]>) => tru(a, tru(a, x));
  /** Ô đã có ở tin chưa đọc mà lần này đảo lại: không báo thêm. */
  const daBao = new Map<number, ReadonlyMap<string, readonly number[]>[]>();
  const sua = db().prepare('UPDATE notifications SET title = ?, body = ?, duong = ?, han = ?, loai = ?, cua_ban = ? WHERE id = ?'), go = db().prepare('DELETE FROM notifications WHERE id = ?');
  for (const t of tinCu) {
    const ds = anh.get(t.uid) ?? [], i = ds.findIndex((x) => x.id === t.luot), cuoi = sau.get(t.uid) ?? TRONG;
    if (i < 0) continue;
    /* `ds` có cả ảnh của lượt này (trước khi đổi) nếu người đó đổi ô. */
    const nen = ds[i].o, buoc = [...ds.slice(i + 1).map((x) => x.o), cuoi];
    const themCu = (dinh.includes(t.uid) ? buoc.slice(0, -1) : buoc).reduce(giao, tru(buoc[0], nen)), botCu = (dinh.includes(t.uid) ? buoc.slice(0, -1) : buoc).reduce(tru, tru(nen, buoc[0]));
    const them = giao(themCu, cuoi), bot = tru(botCu, cuoi), doi = tru(themCu, them).size > 0 || tru(botCu, bot).size > 0;
    if (t.chua && doi) daBao.set(t.uid, [...(daBao.get(t.uid) ?? []), themCu, botCu]);
    if (t.chua && doi && !them.size && !bot.size) { go.run(t.id); continue; }
    if (doi ? !t.chua : !(bot.size && t.title.startsWith('Việc chuyển sang '))) continue;
    const n = tin(t.uid, t.luot, them, bot, false);
    if (n.title !== t.title || (n.body ?? null) !== t.body || n.duong !== t.duong) { const [, loai, cuaBan] = cotLoai(n as TinCoLoai); sua.run(n.title, n.body ?? null, n.duong ?? null, n.han ?? null, loai, cuaBan, t.id); }
  }
  for (const uid of dinh) {
    if (uid === p.userId) continue;
    const [x, y] = [truoc.get(uid) ?? TRONG, sau.get(uid) ?? TRONG], da = daBao.get(uid) ?? [], them = da.reduce(tru, tru(y, x)), bot = da.reduce(tru, tru(x, y));
    if (them.size || bot.size) notify(tin(uid, luot, them, bot, hoan));
  }
}

const docUid = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  const n = toInt(v);
  if (!n || n < 1) throw badRequest('Người phụ trách không hợp lệ.');
  return n;
};
const phaiConLam = (uid: number | null) => { if (uid !== null && !conLam(uid)) throw badRequest('Người này không còn làm việc — chọn người khác.'); };
/** Dòng mới cho một ô; chọn đúng người vốn viết theo mức dưới (một mình họ) = về mặc định, không giữ dòng thừa. */
const dongMoi = (p: Principal, nv: NguoiVietDot, o: O, uid: number | null): O & { moi: DongLuu | null } => {
  const duoi = mucDuoi(nv, o);
  return { ...o, moi: uid === null || (duoi.length === 1 && duoi[0].id === uid) ? null : { ...o, nguoi: uid, giaoBoi: p.userId, luc: nowIso() } };
};

/**
 * POST /classes/:id/bao-cao-ph/nguoi { dot, phan, studentId?, userId | null, nguoiCu } — người viết một cột (`studentId` vắng) hoặc riêng một HV; `userId` null = về mặc định.
 * `nguoiCu` = người đã đổi ở ĐÚNG mức đó lúc mở hộp (null = chưa đổi); khác bản đang lưu → 409. { dot, hoanTac: luot } = Hoàn tác lượt đó. Trả `luot`.
 */
export function doiNguoiViet(p: Principal, classId: number, body: any): { luot: number | null } {
  const b = boiCanh(p, classId, body?.dot);
  if (body?.hoanTac != null) return hoanTacLuot(p, b, toInt(body.hoanTac));
  const phan = String(body?.phan ?? ''), uid = docUid(body?.userId);
  if (!b.bo.some((x) => x.khoa === phan)) throw badRequest('Phần báo cáo không hợp lệ');
  if (!body || !('nguoiCu' in body)) throw badRequest('Thiếu người phụ trách đang xem — mở lại việc rồi đổi.');
  const hv = body.studentId == null || body.studentId === '' ? null : toInt(body.studentId);
  if (hv !== null && !emCuaDot(b.c, b.bo, b.d, b.homNay, true).some((e) => e.id === hv)) throw badRequest('Học viên không có trong đợt báo cáo này');
  if (hv === undefined) throw badRequest('Học viên không có trong đợt báo cáo này');
  phaiConLam(uid);
  const o: O = { phan, hv };
  return tx(() => {
    const bang = docBang(b.c, b.d);
    if ((bang.find((r) => r.con && cung(r, o))?.nguoi ?? null) !== docUid(body.nguoiCu)) throw new HttpError(409, VUA_DOI);
    return { luot: ghiLuot(p, b, bang, [dongMoi(p, nguoiTu(b, bang), o, uid)], false) };
  });
}

/** Hoàn tác lượt đổi ở dòng Công việc. */
export const hoanTacDongViec = (p: Principal, classId: number, ma: string, luot: unknown): number | null => hoanTacLuot(p, boiCanh(p, classId, ma), toInt(luot)).luot;
function hoanTacLuot(p: Principal, b: BoiCanh, luot: number | null): { luot: number | null } {
  const r = luot ? db().prepare('SELECT before_json AS truoc, after_json AS sau FROM audit_logs WHERE id = ? AND action IN (?, ?) AND entity_type = ? AND entity_id = ?')
    .get(luot, LUOT, LUOT_HOAN, 'class', b.c.id) as { truoc: string; sau: string } | undefined : undefined;
  const truoc = r && JSON.parse(r.truoc) as { dot: string; dong: DongLuu[] }, sau = r && JSON.parse(r.sau) as { dong: DongLuu[] };
  if (!truoc || !sau || truoc.dot !== b.d.ma) throw notFound('Không tìm thấy lần đổi để hoàn tác.');
  return tx(() => {
    const bang = docBang(b.c, b.d);
    const o = [...truoc.dong, ...sau.dong.filter((x) => !truoc.dong.some((y) => cung(x, y)))];
    if (o.some((x) => { const nay = bang.find((y) => cung(x, y)), mong = sau.dong.find((y) => cung(x, y)); return nay?.nguoi !== mong?.nguoi || nay?.luc !== mong?.luc; })) throw new HttpError(409, VUA_DOI);
    return { luot: ghiLuot(p, b, bang, o.map(({ phan, hv }) => ({ phan, hv, moi: truoc.dong.find((y) => cung(y, { phan, hv })) ?? null })), true) };
  });
}

/** GV đang dạy lớp + cột (cả lớp) đang giữ ở đợt: nhóm đầu của hộp từng HV và hộp cả việc (Đợt 63d). */
function dangDayLop(b: BoiCanh, nv: NguoiVietDot): (NguoiViet & { cot: string[] })[] {
  const dang = new Map(dongPcBc(kemLopCu([b.c.id])).filter((r) => r.classId === b.c.id && r.tu <= b.homNay && (!r.den || r.den > b.homNay)).map((r) => [r.userId, r.ten]));
  return [...dang].map(([id, ten]) => ({ id, ten, cot: b.bo.filter((x) => nv.nguoi(x.khoa, null).some((g) => g.id === id)).map((x) => x.ngan) }));
}

/** GET /classes/:id/bao-cao-ph/nguoi?dot=&phan=&em= — danh sách của hộp chọn: đang dạy lớp (kèm cột đang giữ ở đợt), từng dạy (kèm ngày thôi), người về mặc định, người đã đổi ở mức này. */
export function chonNguoiViet(p: Principal, classId: number, dotMa: unknown, phan: string, em: number | null) {
  const b = boiCanh(p, classId, dotMa);
  if (!b.bo.some((x) => x.khoa === phan)) throw badRequest('Phần báo cáo không hợp lệ');
  const nv = nguoiVietDot(b.c.id, b.d, b.homNay), o: O = { phan, hv: em };
  const dangDay = dangDayLop(b, nv), dang = new Set(dangDay.map((g) => g.id)), tung = new Map<number, { ten: string; den: string }>();
  const pc = dongPcBc(kemLopCu([classId])).filter((r) => r.classId === classId);
  for (const r of pc) if (r.den && r.den <= b.homNay && !dang.has(r.userId) && r.den > (tung.get(r.userId)?.den ?? '')) tung.set(r.userId, { ten: r.ten, den: r.den });
  return {
    dangDay,
    tungDay: [...tung].sort((x, y) => y[1].den.localeCompare(x[1].den)).map(([id, r]) => ({ id, ten: r.ten, den: addDaysIso(r.den, -1) })),
    macDinh: mucDuoi(nv, o), nguoiCu: nv.doi.find((r) => cung(r, o))?.id ?? null, branchId: b.c.branch_id,
  };
}

// ---------------------------------------------------------------- Dòng Công việc (`bc-ph:{người}:{lớp}:{đợt}`)

/** Hộp đổi người ở dòng việc: tên các ô người trong khoá đang giữ ("L · W2"), có ô nào do đổi mà có (`daDoi` → "Về mặc định"), người theo luật của các ô đó. */
export function viecCuaNguoi(p: Principal, uid: number, classId: number, ma: string) {
  const b = boiCanh(p, classId, ma), nv = nguoiVietDot(classId, b.d, b.homNay), em = emCuaDot(b.c, b.bo, b.d, b.homNay);
  const doi = nv.doi.filter((r) => r.id === uid), macDinh = new Map(doi.flatMap((r) => mucDuoi(nv, r)).map((x) => [x.id, x.ten]));
  return { ten: tenO(b, nv, em, oCua(b, nv, em).get(uid) ?? TRONG, ' · '), daDoi: doi.length > 0, macDinh: macDinh.size === 1 ? [...macDinh].map(([id, ten]) => ({ id, ten }))[0] : null, dangDay: dangDayLop(b, nv) };
}
/**
 * Đợt 56: đổi cả cột ở dòng việc chỉ đổi ô của người giữ dòng — ô của HV đổi lớp (theo HV, người khác đang giữ) ghi riêng để không bị cột mới kéo theo.
 * ponytail: ô hai người cùng giữ thì không ghi riêng được (một dòng một người), theo cột mới.
 */
const giuOKhac = (nv: NguoiVietDot, o: readonly O[], moi: number): (O & { moi: DongLuu })[] => nv.rieng
  .filter((r) => o.some((x) => x.hv === null && x.phan === r.phan) && r.id !== moi && !r.tay && !nv.doi.some((x) => cung(x, r)) && nv.nguoi(r.phan, r.hv).length === 1)
  .map((r) => ({ phan: r.phan, hv: r.hv, moi: { phan: r.phan, hv: r.hv, nguoi: r.id, giaoBoi: null, luc: nowIso() } }));
/** Đổi người ở dòng việc = đổi MỌI ô người trong khoá đang giữ (`moi` null = các ô đã đổi về mặc định). Hết ô → 409. Trả lượt + người giữ mới (khoá việc theo người). */
export function doiDongViec(p: Principal, uid: number, classId: number, ma: string, moi: number | null): { luot: number | null; nguoi: number | null } {
  const b = boiCanh(p, classId, ma);
  phaiConLam(moi);
  return tx(() => {
    const bang = docBang(b.c, b.d), nv = nguoiTu(b, bang), em = emCuaDot(b.c, b.bo, b.d, b.homNay);
    const o = mucCua(nv, uid, em).filter((x) => moi !== null || nv.doi.some((r) => cung(r, x)));
    if (!o.length) throw new HttpError(409, VUA_DOI);
    /* Cột trước, HV sau: ô riêng của HV trùng người của cột mới thì về theo cột. */
    const dat: (O & { moi: DongLuu | null })[] = moi === null ? [] : giuOKhac(nv, o, moi);
    let tam: Bang[] = [...bang, ...dat.map((x) => ({ ...x.moi!, ten: '', con: 1 }))];
    for (const x of [...o].sort((x, y) => Number(x.hv !== null) - Number(y.hv !== null))) {
      const m = dongMoi(p, nguoiTu(b, tam), x, moi);
      dat.push(m);
      tam = [...tam.filter((r) => !cung(r, x)), ...(m.moi ? [{ ...m.moi, ten: '', con: 1 }] : [])];
    }
    /* Về mặc định: dòng riêng nay trùng người theo mức dưới thì bỏ, không để lại dòng thừa. */
    if (moi === null) for (const r of bang) if (r.hv !== null && o.some((x) => x.hv === null && x.phan === r.phan) && !dat.some((x) => cung(x, r)) && !dongMoi(p, nguoiTu(b, tam), r, r.nguoi).moi) dat.push({ phan: r.phan, hv: r.hv, moi: null });
    const nguoi = moi ?? nguoiTu(b, tam).nguoi(o[0].phan, o[0].hv)[0]?.id ?? null;
    return { luot: ghiLuot(p, b, bang, dat, false), nguoi };
  });
}
