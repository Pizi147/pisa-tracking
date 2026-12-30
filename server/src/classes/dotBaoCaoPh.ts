/**
 * BC-DOT-QL (chủ SP 06/11): QL / Admin quyết đợt Báo cáo PH nào cần báo cáo — mọi loại lớp (FT đợt tháng, lớp thường Progress / Final).
 *   · `bo`: "Không cần báo cáo đợt này" — đợt mất khỏi tab, việc Admin, "thiếu n em", Excel chi nhánh; bài đã viết GIỮ NGUYÊN (khôi phục là hiện lại);
 *   · `khoi-phuc`: xoá dòng bỏ (Hoàn tác của `bo`);
 *   · `them`: "+ Đợt báo cáo" bất chợt — tên ngắn tuỳ chọn, mở + hạn; bộ phần theo chương trình lớp; điểm tự điền = lượt gần nhất có điểm trước hạn (`diemGoc`);
 *   · `xoa` / `hoan-xoa`: xoá mềm đợt thêm (bài đã viết giữ, khôi phục được; Hoàn tác của `them` là `xoa`);
 *   · `sua` (LG-2): đổi tên / ngày mở / hạn MỘT đợt thêm (Hoàn tác = `sua` về giá trị cũ). Mã đợt (`them:{id}`) không đổi → bài đã viết giữ.
 *   · `han` (N281): sửa hạn MỘT đợt tính (tháng / Progress / Final) ở MỘT lớp — Head · GĐCN · Admin · QT (`quyenBc().quyetDot` — GĐCN mang vai Head, VAI-0); `han` null / bằng hạn tính = về mặc định.
 *   · `han-dong` (PR-89, N298 ⑧): sửa hạn MỌI lớp FT trong một dòng theo dõi (đợt tháng / đợt thêm) — `suaHanDong`.
 * Áp một lớp hoặc nhiều lớp CÙNG chi nhánh một lần; máy chủ kiểm quyền từng lớp (`quyenBc(...).quyetDot`: QL · Quản trị · Admin, không TVV / GV).
 * Nhật ký mỗi lớp mỗi việc. Turso: ≈ 4 câu cho cả lô lớp (lớp, tuỳ chỉnh, tiến độ, ghi) + 1 nhật ký mỗi lớp (một câu).
 * LG-2 (chủ SP 14/11): ngày mở được ở tương lai — trước ngày đó đợt là "sắp mở" (`dsDotLop().sapMo`): chưa viết, chưa chip / việc; tới ngày tự mở.
 */
import { DS_JSON, db, theoLoJson, tx } from '../db.ts';
import { demoToday, getConfig } from '../demoConfig.ts';
import { type Principal } from '../permissions.ts';
import { notifyLo, writeAuditLo } from '../platform/audit.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate, loi, nowIso, toInt } from '../util.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { viecBaoCaoPhGv, type ViecBcGv } from './xuatBaoCaoPh.ts';
import { classProgressMany } from './schedule.ts';
import { boPhanCua, docLop, docNguoiViet, docTuyChinhDot, dongPcBc, dotCuaLop, lopFt, nguoiVietDot, phanCuaNguoi, quyenBc, type LopBc } from './baoCaoPh.ts';
import { dongTheoDoiBcPh, panelCuaLop, type DongBcPh } from './theoDoiBcPh.ts';
import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { coGanKhoa, doiKhoa } from '../worklist/viecKhoa.ts';
import { ngay, nhanDotBc, type DotBc } from '../../../shared/domain/index.ts';

const TOI_DA_LOP = 50;
const TEN_TOI_DA = 40;
export type ViecDotBc = 'bo' | 'khoi-phuc' | 'them' | 'xoa' | 'hoan-xoa' | 'sua' | 'han' | 'han-dong';
const MA_DOT_TINH = /^(thang:\d{4}-\d{2}|(progress|final):\d{4}-\d{2}-\d{2})$/;

const dsSo = (v: unknown, toiDa: number): number[] => {
  const ds = [...new Set((Array.isArray(v) ? v : []).map(toInt).filter((n): n is number => !!n && n > 0))];
  if (!ds.length) throw badRequest('Chọn ít nhất một lớp');
  if (ds.length > toiDa) throw loi(400, 'Tối đa {n} lớp một lần', { n: toiDa });
  return ds;
};

/** Các lớp: người gọi có quyền quyết đợt ở TỪNG lớp, cùng chi nhánh (hộp "nhiều lớp" chỉ chọn trong một chi nhánh). */
function lopQuyen(p: Principal, ids: readonly number[]): LopBc[] {
  const lop = ids.map((id) => docLop(id));
  for (const c of lop) if (!quyenBc(p, c).quyetDot) throw forbidden('Chỉ Head, Quản trị, Admin của chi nhánh quyết đợt báo cáo PH.');
  if (new Set(lop.map((c) => c.branch_id)).size > 1) throw badRequest('Chỉ chọn các lớp cùng một chi nhánh');
  return lop;
}

/** Ngày mở + hạn của đợt thêm (`them`, `sua`): ngày thật, hạn ≥ ngày mở. */
function ngayDot(body: any): { mo: string; han: string } {
  const mo = body?.mo, han = body?.han;
  if (!isIsoDate(mo) || !isIsoDate(han)) throw badRequest('Chọn ngày mở và hạn của đợt');
  if (han < mo) throw badRequest('Hạn phải sau hoặc cùng ngày mở');
  return { mo, han };
}

/** POST /bao-cao-ph/dot { viec, classIds | dotIds | dotId | classId, ma?, ten?, mo?, han?, hanCu? }. */
export function doiDotBaoCaoPh(p: Principal, body: any) {
  const viec = body?.viec as ViecDotBc;
  if (!['bo', 'khoi-phuc', 'them', 'xoa', 'hoan-xoa', 'sua', 'han', 'han-dong'].includes(viec)) throw badRequest('Việc không hợp lệ');
  if (viec === 'han') return suaHanDot(p, body);
  if (viec === 'han-dong') return suaHanDong(p, body);
  if (viec === 'xoa' || viec === 'hoan-xoa') return xoaDotThem(p, dsSo(body?.dotIds, 500), viec === 'xoa');
  if (viec === 'sua') return suaDotThem(p, body);
  const lop = lopQuyen(p, dsSo(body?.classIds, TOI_DA_LOP));
  const homNay = demoToday();
  const luc = nowIso();

  if (viec === 'khoi-phuc') {
    const ma = String(body?.ma ?? '');
    const co: number[] = [];
    theoLoJson(lop.map((c) => c.id), (json) => {
      for (const r of db().prepare(`SELECT class_id FROM bao_cao_ph_dot WHERE loai = 'bo' AND ma = ? AND class_id IN (${DS_JSON})`).all(ma, json) as any[]) co.push(r.class_id);
    });
    if (!co.length) throw badRequest('Đợt này đang được báo cáo');
    tx(() => {
      theoLoJson(co, (json) => db().prepare(`DELETE FROM bao_cao_ph_dot WHERE loai = 'bo' AND ma = ? AND class_id IN (${DS_JSON})`).run(ma, json));
      writeAuditLo(lop.filter((c) => co.includes(c.id)).map((c) => ({ actorUserId: p.userId, action: 'bao_cao_ph.dot_khoi_phuc', entityType: 'class', entityId: c.id,
        entityLabel: c.code, after: { dot: ma } })));
    });
    return { lopDoi: co, boQua: lop.length - co.length };
  }

  const tienDo = classProgressMany(lop.map((c) => c.id));   // FT cũng cần: tuần khai giảng (BC-PH-MOC)
  if (viec === 'bo') {
    const ma = String(body?.ma ?? '');
    if (!MA_DOT_TINH.test(ma)) throw badRequest('Đợt không hợp lệ');
    const tuyChinh = docTuyChinhDot(lop.map((c) => c.id));
    const ap = lop.flatMap((c) => { const d = dotCuaLop(c, homNay, tienDo, tuyChinh)?.ds.find((x) => x.ma === ma); return d ? [{ c, d }] : []; });
    if (!ap.length) throw badRequest('Đợt báo cáo không có ở lớp này');
    tx(() => {
      const ghi = db().prepare(`INSERT OR IGNORE INTO bao_cao_ph_dot (class_id, ma, loai, mo, han, nguoi, luc) VALUES (?, ?, 'bo', ?, ?, ?, ?)`);
      for (const { c, d } of ap) ghi.run(c.id, ma, d.mo, d.han, p.userId, luc);
      writeAuditLo(ap.map(({ c, d }) => ({ actorUserId: p.userId, action: 'bao_cao_ph.dot_bo', entityType: 'class', entityId: c.id, entityLabel: c.code,
        after: { dot: ma, nhan: nhanDotBc(d, homNay) } })));
    });
    return { lopDoi: ap.map((x) => x.c.id), boQua: lop.length - ap.length };
  }

  /* them */
  const { mo, han } = ngayDot(body);
  const ten = chuTuDo(body?.ten, 'Tên đợt', TEN_TOI_DA);
  const ap = lop.filter((c) => boPhanCua(c));
  if (!ap.length) throw badRequest('Chương trình của lớp chưa có mẫu báo cáo PH');
  const dotIds: number[] = [];
  tx(() => {
    const ghi = db().prepare(`INSERT INTO bao_cao_ph_dot (class_id, loai, ten, mo, han, nguoi, luc) VALUES (?, 'them', ?, ?, ?, ?, ?)`);
    for (const c of ap) dotIds.push(Number(ghi.run(c.id, ten, mo, han, p.userId, luc).lastInsertRowid));
    writeAuditLo(ap.map((c, i) => ({ actorUserId: p.userId, action: 'bao_cao_ph.dot_them', entityType: 'class', entityId: c.id, entityLabel: c.code,
      after: { dot: `them:${dotIds[i]}`, ten, mo, han } })));
    tinThemDot(p, dotIds, homNay);
  });
  return { lopDoi: ap.map((c) => c.id), dotIds, ma: ap.map((c, i) => ({ classId: c.id, ma: `them:${dotIds[i]}` })), boQua: lop.length - ap.length };
}

/** LG-2: sửa tên / ngày mở / hạn một đợt thêm chưa xoá (đợt sắp mở hay đã mở). Một câu đọc + một ghi + một nhật ký. */
function suaDotThem(p: Principal, body: any) {
  const id = toInt(body?.dotId);
  const h = id ? db().prepare(`SELECT id, class_id, ten, mo, han FROM bao_cao_ph_dot WHERE id = ? AND loai = 'them' AND xoa_luc IS NULL`).get(id) as any : null;
  if (!h) throw badRequest('Không tìm thấy đợt');
  const [c] = lopQuyen(p, [h.class_id]);
  const { mo, han } = ngayDot(body);
  const ten = chuTuDo(body?.ten, 'Tên đợt', TEN_TOI_DA);
  tx(() => {
    db().prepare(`UPDATE bao_cao_ph_dot SET ten = ?, mo = ?, han = ? WHERE id = ?`).run(ten, mo, han, h.id);
    writeAuditLo([{ actorUserId: p.userId, action: 'bao_cao_ph.dot_sua', entityType: 'class', entityId: c.id, entityLabel: c.code,
      before: { dot: `them:${h.id}`, ten: h.ten, mo: h.mo, han: h.han }, after: { dot: `them:${h.id}`, ten, mo, han } }]);
    tinHanSom(p, [{ c, ma: `them:${h.id}` }], h.han, han, body?.hoanTac === true);
    suaTinThem([h.id], demoToday());
  });
  return { lopDoi: [c.id], truoc: { ten: h.ten as string | null, mo: h.mo as string, han: h.han as string } };
}

/**
 * PR-84 (N291 B4, chủ SP 20/12) TRONG tx, sau khi ghi hạn: kéo hạn SỚM → mỗi GV còn việc của đợt MỘT tin; kéo dài / Hoàn tác → gỡ tin của đợt, không gửi thêm.
 * Người còn việc = đúng `viecBaoCaoPhGv` (việc ở Công việc). Đợt chưa mở → chưa ai có việc → không tin.
 */
/**
 * PR-89 (PTA 20/12, cùng nếp N295 ㉕): `caDong` = đổi cả dòng một lần bấm → mỗi GV vẫn MỘT tin: còn việc ở một lớp → tin lẻ như trên; từ hai lớp → một tin gộp, khoá theo
 * lớp đầu của GV. Đổi cả dòng lần nữa / Hoàn tác gỡ cả tin gộp; đổi riêng một lớp thì tin gộp để yên.
 */
function tinHanSom(p: Principal, ds: readonly { c: LopBc; ma: string }[], hanCu: string, han: string, hoanTac: boolean, caDong = false): void {
  const khoa = (id: number, ma: string) => `bc-ph-han:${id}:${ma}`, khoaGop = (id: number, ma: string) => `bc-ph-han:dong:${id}:${ma}`, homNay = demoToday();
  db().prepare(`DELETE FROM notifications WHERE dedup_key IN (${DS_JSON})`).run(JSON.stringify(ds.flatMap(({ c, ma }) => [khoa(c.id, ma), ...(caDong ? [khoaGop(c.id, ma)] : [])])));
  if (hoanTac || han >= hanCu) return;
  const co = new Set(ds.map(({ c, ma }) => `${c.id}|${ma}`)), ids = [...new Set(ds.map(({ c }) => c.id))];
  const theoGv = new Map<number, ViecBcGv[]>();
  for (const v of trongBoNho(() => viecBaoCaoPhGv([{ userId: 0, assignments: [], lopCu: ids }], homNay, getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay, { tatCa: new Set(ids) }))) {
    if (v.userId !== p.userId && co.has(`${v.classId}|${v.dot}`)) theoGv.set(v.userId, [...(theoGv.get(v.userId) ?? []), v]);
  }
  notifyLo([...theoGv].map(([userId, viec]) => {
    const [v] = viec, chung = { nhom: 'biet' as const, userId, kind: 'bc_ph_han' };
    return viec.length === 1
      ? { ...chung, title: `Báo cáo PH ${v.code}: hạn sớm hơn, ${ngay(han, homNay)}`, body: `${v.nhanDot} · trước là ${ngay(hanCu, homNay)} · còn ${v.thieu} HV`, entityType: 'class', entityId: v.classId,
        dedupKey: khoa(v.classId, v.dot), duong: `/hoc-vien/lop/${v.classId}?tab=bao-cao-ph&dot=${encodeURIComponent(v.dot)}` }
      : { ...chung, title: `${v.nhanDot.replace('Báo cáo tháng · Tháng', 'Báo cáo tháng')} · ${viec.length} lớp: hạn sớm hơn, ${ngay(han, homNay)}`, body: viec.map((x) => x.code).join(', '),
        dedupKey: khoaGop(v.classId, v.dot), duong: '/cong-viec' };
  }));
}

/**
 * N281 (chủ SP 19/12): sửa hạn một đợt tính ở một lớp — lưu ngay (bấm chữ hạn đầu tab). `hanCu` = hạn đã sửa người gọi đang thấy (null = hạn tính): khác → 409.
 * Hạn mới áp mọi nơi đọc đợt (`dsDotLop`): việc GV, theo dõi Admin, Phân tích, chuông. Ngày mở không đổi. Turso: lớp (nhớ) + tiến độ + tuỳ chỉnh + 1 ghi + 1 nhật ký.
 */
function suaHanDot(p: Principal, body: any) {
  const c = docLop(toInt(body?.classId) ?? 0);
  if (!quyenBc(p, c).quyetDot) throw forbidden('Chỉ Head, GĐCN, Quản trị, Admin của chi nhánh sửa hạn đợt báo cáo PH.');
  const ma = String(body?.ma ?? '');
  if (!MA_DOT_TINH.test(ma)) throw badRequest('Đợt không hợp lệ');
  const d = dotCuaLop(c, demoToday())?.ds.find((x) => x.ma === ma);
  if (!d) throw badRequest('Đợt báo cáo không có ở lớp này');
  const hanGoc = d.hanGoc ?? d.han;
  if (body?.hanCu !== undefined && (body.hanCu ?? null) !== (d.hanGoc ? d.han : null)) throw conflict('Người khác vừa sửa hạn này.');
  const han = body?.han == null || body.han === hanGoc ? null : body.han;
  if (han !== null && !isIsoDate(han)) throw badRequest('Chọn ngày hạn');
  if (han !== null && han < d.mo) throw loi(400, 'Hạn phải từ {ngay} (ngày đợt mở)', { ngay: ngay(d.mo, demoToday()) });
  tx(() => {
    if (han === null) db().prepare('DELETE FROM bao_cao_ph_han WHERE class_id = ? AND ma = ?').run(c.id, ma);
    else db().prepare('INSERT INTO bao_cao_ph_han (class_id, ma, han, luc) VALUES (?, ?, ?, ?) ON CONFLICT (class_id, ma) DO UPDATE SET han = excluded.han, luc = excluded.luc')
      .run(c.id, ma, han, nowIso());
    writeAuditLo([{ actorUserId: p.userId, action: 'bao_cao_ph.dot_han', entityType: 'class', entityId: c.id, entityLabel: c.code,
      before: { dot: ma, han: d.han }, after: { dot: ma, han: han ?? hanGoc } }]);
    tinHanSom(p, [{ c, ma }], d.han, han ?? hanGoc, body?.hoanTac === true);
  });
  return { lopDoi: [c.id], han: han ?? hanGoc, hanGoc: han === null ? null : hanGoc };
}

/**
 * PR-89 (N298 ⑧, chủ SP 20/12): sửa hạn MỌI lớp trong một dòng theo dõi (`key` = `bc-dot:…`) — ghi cả lô hoặc không ghi gì.
 *   · Sửa `{ key, han, lop: [{ classId, ma }] }`: các lớp người bấm đang thấy phải đúng bằng dòng hiện tại, lệch → 409 nêu mã lớp.
 *   · Hoàn tác `{ hoanTac: true, han: <hạn vừa đặt>, lop: [{ classId, ma, han: <hạn trước> }] }`: lớp nay khác `han` (người khác đổi sau đó) giữ nguyên, trả mã ở `boQua`.
 * Chỉ lớp FT, đợt tháng (`bao_cao_ph_han`) / đợt thêm (`bao_cao_ph_dot`). `panel` = dòng đang chứa các lớp (khoá mới; null = rời danh sách theo dõi) → web không gọi thêm.
 */
function suaHanDong(p: Principal, body: any) {
  const hoanTac = body?.hoanTac === true, han = body?.han, homNay = demoToday();
  const gui = [...new Map((Array.isArray(body?.lop) ? body.lop as any[] : []).map((x) => ({ classId: toInt(x?.classId) ?? 0, ma: String(x?.ma ?? ''), han: x?.han })).map((x) => [`${x.classId}|${x.ma}`, x])).values()];
  /* Request ghi không nhớ câu đọc → đọc / kiểm trong một bộ nhớ tạm (mọi câu ghi nằm sau), dựng panel trong bộ nhớ tạm khác: số câu không theo số lớp. */
  const { cn, boQua, doi, cu } = trongBoNho(() => {
    const lop = new Map(lopQuyen(p, dsSo(gui.map((x) => x.classId), TOI_DA_LOP)).map((c) => [c.id, c]));
    if (!gui.every((x) => lop.has(x.classId) && lopFt(lop.get(x.classId)!) && /^(thang:\d{4}-\d{2}|them:\d+)$/.test(x.ma))) throw badRequest('Đợt này sửa hạn ở tab Báo cáo của lớp');
    if (!isIsoDate(han) || (hoanTac && !gui.every((x) => isIsoDate(x.han)))) throw badRequest('Chọn ngày hạn');
    const ids = [...lop.keys()], cn = lop.get(ids[0])!.branch_id;
    let dongNay: DongBcPh | undefined;
    if (!hoanTac) {
      const ds = dongTheoDoiBcPh([cn], homNay), dong = ds.find((d) => d.key === body?.key);
      dongNay = dong;
      const nay = new Map((dong?.lop ?? []).map((l) => [`${l.id}|${l.dot?.ma}`, l.ma])), thay = new Map(gui.map((x) => [`${x.classId}|${x.ma}`, lop.get(x.classId)!.code]));
      const lech = [...new Set([...[...thay].filter(([k]) => !nay.has(k)), ...[...nay].filter(([k]) => !thay.has(k))].map(([, ma]) => ma))];
      if (lech.length) {
        /* Cả dòng đã sang hạn khác → khoá cũ không còn: kèm khoá + hạn của dòng nay chứa các lớp để "Tải lại" mở đúng. */
        const nayO = dong ?? ds.find((d) => d.lop.some((l) => thay.has(`${l.id}|${l.dot?.ma}`)));
        throw loi(409, 'Hạn vừa được đổi ở {lop}.', { lop: lech.slice(0, 3).join(', ') + (lech.length > 3 ? ` +${lech.length - 3}` : '') }, nayO && { key: nayO.key, han: nayO.han });
      }
    }
    const tienDo = classProgressMany(ids), tuyChinh = docTuyChinhDot(ids);
    const dot = new Map(ids.map((id) => [id, dotCuaLop(lop.get(id)!, homNay, tienDo, tuyChinh)?.ds ?? []]));
    const boQua: string[] = [], doi: { c: LopBc; d: DotBc; han: string }[] = [];
    for (const x of gui) {
      const c = lop.get(x.classId)!, d = dot.get(c.id)!.find((y) => y.ma === x.ma);
      if (hoanTac && d?.han !== han) { boQua.push(c.code); continue; }
      if (!d) throw badRequest('Đợt báo cáo không có ở lớp này');
      doi.push({ c, d, han: hoanTac ? x.han : han });
    }
    const mo = doi.reduce((a, x) => (x.han < x.d.mo && x.d.mo > a ? x.d.mo : a), '');
    if (mo) throw loi(400, 'Hạn phải từ {ngay} (ngày đợt mở)', { ngay: ngay(mo, homNay) });
    /* Đợt 3 · Việc 10: dòng chứa lớp đầu TRƯỚC khi đổi — Mô tả / theo dõi / việc con / Khẩn theo khoá mới. Hoàn tác: chỉ dựng danh sách khi khoá cũ có gắn gì (một câu). */
    const cu = !doi.length ? undefined : dongNay
      ?? (coGanKhoa('bc_ph_dot', `bc-dot:${cn}:${doi[0].d.han}:*`) ? dongTheoDoiBcPh([cn], homNay).find((d) => d.lop.some((l) => l.id === doi[0].c.id && l.dot?.ma === doi[0].d.ma)) : undefined);
    return { cn, boQua, doi, cu };
  });
  if (doi.length) tx(() => {
    const laThem = (x: typeof doi[number]) => x.d.loai === 'them', goc = (x: typeof doi[number]) => x.d.hanGoc ?? x.d.han;
    const veGoc = doi.filter((x) => !laThem(x) && x.han === goc(x)), sua = doi.filter((x) => !laThem(x) && x.han !== goc(x)), them = doi.filter(laThem);
    if (veGoc.length) db().prepare(`DELETE FROM bao_cao_ph_han WHERE (class_id, ma) IN (SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?))`)
      .run(JSON.stringify(veGoc.map((x) => [x.c.id, x.d.ma])));
    if (sua.length) db().prepare(`INSERT INTO bao_cao_ph_han (class_id, ma, han, luc) SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), json_extract(value, '$[2]'), ? FROM json_each(?) WHERE true
      ON CONFLICT (class_id, ma) DO UPDATE SET han = excluded.han, luc = excluded.luc`).run(nowIso(), JSON.stringify(sua.map((x) => [x.c.id, x.d.ma, x.han])));
    if (them.length) {
      const json = JSON.stringify(Object.fromEntries(them.map((x) => [x.d.ma.slice(5), x.han])));
      db().prepare(`UPDATE bao_cao_ph_dot SET han = (SELECT value FROM json_each(?) WHERE key = CAST(bao_cao_ph_dot.id AS TEXT)) WHERE id IN (${DS_JSON})`).run(json, JSON.stringify(them.map((x) => Number(x.d.ma.slice(5)))));
    }
    writeAuditLo(doi.map((x) => {
      const ghi = (h: string) => (laThem(x) ? { dot: x.d.ma, ten: x.d.ten ?? null, mo: x.d.mo, han: h } : { dot: x.d.ma, han: h });
      return { actorUserId: p.userId, action: laThem(x) ? 'bao_cao_ph.dot_sua' : 'bao_cao_ph.dot_han', entityType: 'class', entityId: x.c.id, entityLabel: x.c.code, before: ghi(x.d.han), after: ghi(x.han) };
    }));
    tinHanSom(p, doi.map((x) => ({ c: x.c, ma: x.d.ma })), doi[0].d.han, doi[0].han, hoanTac, true);
    if (them.length) suaTinThem(them.map((x) => Number(x.d.ma.slice(5))), homNay);
    /* Lớp FT: dòng riêng theo hạn → khoá mới = cùng tên, hạn mới (tên dòng không theo hạn sửa — `khoaTen` dùng hạn gốc). Dòng cũ còn lớp không đổi (Hoàn tác tách) → `cuCon`. */
    if (cu) doiKhoa('bc_ph_dot', { khoa: cu.key, han: cu.han }, () => ({ khoa: `bc-dot:${cn}:${doi[0].han}:${cu.key.split(':').slice(3).join(':')}`, han: doi[0].han,
      cuCon: cu.lop.some((l) => !doi.some((x) => x.c.id === l.id && x.d.ma === l.dot?.ma)) }));
  });
  const dau = doi[0] ? { id: doi[0].c.id, ma: doi[0].d.ma } : { id: gui[0].classId, ma: gui[0].ma };
  return { lopDoi: [...new Set(doi.map((x) => x.c.id))], boQua, han: han as string, truoc: doi.map((x) => ({ classId: x.c.id, ma: x.d.ma, han: x.d.han })), panel: trongBoNho(() => panelCuaLop(p, cn, dau.id, dau.ma)) };
}

/* ---------------------------------------------------------------- Đợt 65b câu 15: tin "đợt mới" cho người phải viết */
type DotThem = { id: number; classId: number; code: string; ten: string | null; mo: string; han: string };
const KHOA_THEM = 'bc-ph-them:';
const docDotThem = (ids: readonly number[]): DotThem[] => db().prepare(`SELECT d.id, d.class_id AS classId, c.code, d.ten, d.mo, d.han FROM bao_cao_ph_dot d JOIN classes c ON c.id = d.class_id
  WHERE d.loai = 'them' AND d.xoa_luc IS NULL AND d.id IN (${DS_JSON}) ORDER BY d.id`).all(JSON.stringify(ids)) as DotThem[];
/** Chữ, hạn, đường mở của tin một người về các đợt `ds` (thêm cùng lượt). Một lớp → đúng việc của người đó; chưa tới ngày mở thì chưa có việc → tab Báo cáo của lớp. */
function chuTinThem(uid: number, ds: readonly DotThem[], homNay: string) {
  const [d] = ds, ma = `them:${d.id}`, sapMo = d.mo > homNay;
  return {
    title: `Việc mới · Viết Báo cáo PH · ${nhanDotBc({ loai: 'them', mo: d.mo, ten: d.ten }, homNay)} · ${ds.map((x) => x.code).join(', ')}${sapMo ? ` · viết từ ${ngay(d.mo, homNay)}` : ''}`,
    han: ds.reduce((a, x) => (x.han < a ? x.han : a), d.han),
    duong: ds.length > 1 ? '/cong-viec?nguoi=toi&loai=bao_cao_ph' : sapMo ? `/hoc-vien/lop/${d.classId}?tab=bao-cao-ph&dot=${encodeURIComponent(ma)}`
      : `/cong-viec?viec=${encodeURIComponent(`bc-ph:${uid}:${d.classId}:${ma}`)}`,
  };
}
/** Đợt vừa thêm (hoặc vừa khôi phục): mỗi người phải viết MỘT tin, dù mấy lớp. Người bấm không nhận; khôi phục thì người đã đọc tin của đợt không bị báo lại. */
function tinThemDot(p: Principal, ids: readonly number[], homNay: string): void {
  const dot = docDotThem(ids), mo = dot.filter((d) => d.mo <= homNay), lopMo = [...new Set(mo.map((d) => d.classId))];
  const theo = new Map<number, Set<number>>(), them = (uid: number, id: number) => theo.set(uid, (theo.get(uid) ?? new Set()).add(id));
  trongBoNho(() => {
    /* Người còn việc = đúng việc ở Công việc (`viecBaoCaoPhGv`, như tin hạn sớm). */
    if (mo.length) for (const v of viecBaoCaoPhGv([{ userId: 0, assignments: [], lopCu: lopMo }], homNay, getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay, { tatCa: new Set(lopMo) })) {
      const d = mo.find((x) => x.classId === v.classId && `them:${x.id}` === v.dot);
      if (d) them(v.userId, d.id);
    }
    const sapMo = dot.filter((d) => d.mo > homNay), lop = sapMo.map((d) => d.classId), san = { dong: sapMo.length ? dongPcBc(lop) : [], doi: docNguoiViet(lop) };
    for (const d of sapMo) {
      const nv = nguoiVietDot(d.classId, { loai: 'them', ma: `them:${d.id}`, mo: d.mo, han: d.han }, homNay, san);
      for (const u of new Set([...nv.luat.values()].flat().map((x) => x.id))) if (phanCuaNguoi(nv, u).length) them(u, d.id);
    }
  });
  theo.delete(p.userId);
  for (const r of docTinThem(false)) for (const id of r.ids) theo.get(r.uid)?.delete(id);
  notifyLo([...theo].filter(([, s]) => s.size).map(([userId, s]) => {
    const ds = dot.filter((d) => s.has(d.id));
    return { nhom: 'viec' as const, userId, kind: 'bc_ph_moi', ...chuTinThem(userId, ds, homNay), dedupKey: KHOA_THEM + ds.map((d) => d.id).join(',') };
  }));
}
/** Tin "đợt mới" đang có; khoá ghi mọi đợt của tin. */
const docTinThem = (chiChuaDoc: boolean): { id: number; uid: number; ids: number[] }[] =>
  (db().prepare(`SELECT id, user_id AS uid, dedup_key AS k FROM notifications WHERE dedup_key >= '${KHOA_THEM}' AND dedup_key < 'bc-ph-them;'${chiChuaDoc ? ' AND read_at IS NULL' : ''}`).all() as { id: number; uid: number; k: string }[])
    .map((r) => ({ id: r.id, uid: r.uid, ids: r.k.slice(KHOA_THEM.length).split(',').map(Number) }));
/** Sau khi xoá / sửa đợt: tin chưa đọc ghi theo các đợt còn lại, hết đợt thì gỡ. */
function suaTinThem(ids: readonly number[], homNay: string): void {
  const tin = docTinThem(true).filter((x) => x.ids.some((i) => ids.includes(i)));
  if (!tin.length) return;
  const dot = docDotThem([...new Set(tin.flatMap((r) => r.ids))]), con = (r: { ids: number[] }) => dot.filter((d) => r.ids.includes(d.id));
  db().prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(JSON.stringify(tin.filter((r) => !con(r).length).map((r) => r.id)));
  const sua = tin.filter((r) => con(r).length).map((r) => { const c = chuTinThem(r.uid, con(r), homNay); return [r.id, c.title, c.han, c.duong]; });
  db().prepare(`UPDATE notifications SET title = json_extract(j.value, '$[1]'), han = json_extract(j.value, '$[2]'), duong = json_extract(j.value, '$[3]')
    FROM json_each(?) j WHERE notifications.id = json_extract(j.value, '$[0]')`).run(JSON.stringify(sua));
}

/** Xoá mềm / khôi phục đợt thêm: bài đã viết (`bao_cao_ph`) không bị đụng. */
function xoaDotThem(p: Principal, dotIds: number[], xoa: boolean) {
  const hang: any[] = [];
  theoLoJson(dotIds, (json) => hang.push(...db().prepare(`SELECT id, class_id, ten, mo, han FROM bao_cao_ph_dot WHERE loai = 'them' AND id IN (${DS_JSON})`).all(json)));
  if (!hang.length) throw badRequest('Không tìm thấy đợt');
  const lop = lopQuyen(p, [...new Set(hang.map((h) => h.class_id as number))]);
  const ma = new Map(lop.map((c) => [c.id, c]));
  tx(() => {
    const luc = xoa ? nowIso() : null;
    theoLoJson(hang.map((h) => h.id as number), (json) => db().prepare(`UPDATE bao_cao_ph_dot SET xoa_luc = ? WHERE id IN (${DS_JSON})`).run(luc, json));
    writeAuditLo(hang.map((h) => ({ actorUserId: p.userId, action: xoa ? 'bao_cao_ph.dot_xoa' : 'bao_cao_ph.dot_hoan_xoa', entityType: 'class', entityId: h.class_id,
      entityLabel: ma.get(h.class_id)!.code, after: { dot: `them:${h.id}`, ten: h.ten } })));
    if (!xoa) tinThemDot(p, hang.map((h) => h.id), demoToday());
    suaTinThem(hang.map((h) => h.id), demoToday());   // khôi phục: tin chưa đọc đã bớt lớp này thì ghi lại đủ
  });
  return { lopDoi: [...ma.keys()] };
}
