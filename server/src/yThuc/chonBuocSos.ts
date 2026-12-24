/**
 * N434 — GVCN chọn bước phối hợp rồi "Mở tuyến" (đặc tả 2026-12-24-chon-buoc-sos). Bước còn tích chạy ngay; bước bị bỏ chờ Head / GĐCN duyệt (thẻ `bo_buoc_sos`),
 * trừ khi người mở bỏ thẳng được (Head / QT) hoặc máy bỏ sẵn vì thi thật gần.
 * Tệp riêng (như `deNghiBo.ts`) để `phoiHop` không nhập `duyet/yeuCau`.
 */
import { LY_DO_CHO_DUYET_BO, LY_DO_THI_GAN, TRAN_CHU_DAI, laChonBuoc, laMeetingCx, laViecTvvBaoPh, sosCoordinationFor, tenViec } from '../../../shared/domain/index.ts';
import { db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { taoYeuCau } from '../duyet/yeuCau.ts';
import { resultOf, routeCuaLuot } from '../fasttrack/attempts.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { GhiDao, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { badRequest, conflict, loi, notFound, nowIso } from '../util.ts';
import { baoHopMoi, chonNguoiLuat, nguoiMeeting } from '../worklist/giaoViec.ts';
import { gvcnCuaEm } from './access.ts';
import { nguoiGiuBaoPh } from './baoPhTvv.ts';
import { DOI_TUONG_BO, boThang, boThiGan, cacDong, daChonBuoc, kiemPhamVi, loadAction, requireLam, sinhBuoc, type BuocBo } from './phoiHop.ts';
import { KHOA_XONG_SOS, xetTuXongSos } from './sosCha.ts';

const LOAI = 'chon_buoc_sos';
const HOAN_TAC_GIAY = 60;

function loadChon(p: Principal, id: number): any {
  const r = loadAction(id);
  kiemPhamVi(p, r);
  if (!laChonBuoc(r.kind)) throw badRequest('Việc này không phải bước Chọn bước phối hợp.');
  return r;
}
/** Bảng bước của lượt, tính lại từ điểm (cùng luật `syncSosCoordination`) — không tin danh sách web gửi. */
function bangCuaLuot(r: any): { a: any; muc: number; kinds: readonly string[]; thiGan: Map<string, BuocBo> } {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(r.attempt_id) as any;
  if (!a) throw notFound('Không tìm thấy lượt Mock Test');
  if (a.status === 'cancelled') throw badRequest('Lượt Mock Test này đã huỷ — không còn Phối hợp SOS.');
  const res = resultOf(a), muc = res.kckDuoi ? 0 : res.sosLevel ?? 0;
  const kinds = sosCoordinationFor(a.attempt_no, muc, routeCuaLuot(a), r.pb_moc ?? null) as readonly string[];
  return { a, muc, kinds, thiGan: boThiGan(a.id, kinds) };
}

/** `nguoi`: Meeting = [người xếp lịch, người ghi kết quả]; bước khác = một người. Chưa có ai giữ → bỏ trống. */
export type BuocChon = { kind: string; ten: string; nguoi: { id: number; ten: string }[]; tich: boolean; thiGan: boolean };
/** `GET /phoi-hop-sos/:id/chon-buoc`. Đã mở tuyến → `buoc` rỗng (Tuyến có các bước thật). */
export function xemChon(p: Principal, id: number): { updatedAt: string | null; buoc: BuocChon[]; duocChon: boolean; boThang: boolean } {
  const r = loadChon(p, id);
  const ra = { updatedAt: r.updated_at ?? null, boThang: boThang(p, r), duocChon: false, buoc: [] as BuocChon[] };
  if (r.status !== 'pending' || daChonBuoc(cacDong(r.attempt_id))) return ra;
  try { requireLam(p, r); ra.duocChon = true; } catch (e: any) { if (e?.status !== 403) throw e; }
  const { kinds, thiGan } = bangCuaLuot(r), sid = r.student_id as number;
  const g = gvcnCuaEm(sid, demoToday());
  const hv = db().prepare('SELECT consultant_user_id AS tvv, branch_id AS cn FROM students WHERE id = ?').get(sid) as { tvv: number | null; cn: number | null };
  const cn = g.branchId ?? hv.cn;
  const ids = kinds.map((k) => (laMeetingCx(k) ? ['xep_lich', 'ket_qua'].map((phan) => nguoiMeeting(phan, cn, chonNguoiLuat(phan, cn, sid, g.lopId), hv.tvv).u)
    : laViecTvvBaoPh(k) ? nguoiGiuBaoPh(sid).slice(0, 1) : [g.gvcn]));
  const ten = new Map((db().prepare('SELECT id, full_name AS ten FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ids.flat().filter(Boolean))) as { id: number; ten: string }[]).map((u) => [u.id, u]));
  ra.buoc = kinds.map((kind, i) => ({ kind, ten: tenViec(kind, r.pb_moc ?? null), nguoi: ids[i].flatMap((u) => ten.get(u!) ?? []), tich: !thiGan.has(kind), thiGan: thiGan.has(kind) }));
  return ra;
}

/** Bước bị bỏ + lý do từ web. Meeting máy bỏ sẵn vì thi gần không cần lý do. */
function docBo(v: unknown, kinds: readonly string[], thiGan: ReadonlyMap<string, BuocBo>): Map<string, string> {
  if (!Array.isArray(v)) throw badRequest('Gửi danh sách bước bị bỏ.');
  const ra = new Map<string, string>();
  for (const x of v) {
    const kind = x?.kind;
    if (typeof kind !== 'string' || !kinds.includes(kind)) throw badRequest('Bước không có trong tuyến của lượt này — tải lại.');
    if (ra.has(kind)) throw badRequest('Một bước gửi hai lần — tải lại.');
    const chu = typeof x.lyDo === 'string' ? x.lyDo.trim() : '';
    if (!thiGan.has(kind)) {
      if ((chu.match(/\p{L}/gu) ?? []).length < 3) throw loi(400, 'Ghi lý do bỏ "{ten}" (ít nhất 3 chữ cái).', { ten: tenViec(kind) });
      if (chu.length > TRAN_CHU_DAI) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label: 'Lý do', max: TRAN_CHU_DAI });
    }
    ra.set(kind, chu);
  }
  return ra;
}

/** `POST /phoi-hop-sos/:id/mo-tuyen` { updatedAt, bo: [{ kind, lyDo }] }. */
export function moTuyen(p: Principal, id: number, body: { updatedAt?: unknown; bo?: unknown }): { id: number; attemptId: number; choDuyet: boolean; hoanTacGiay: number } {
  /* Đọc trong một bộ nhớ tạm: quyền, bảng bước hỏi lại cùng lớp / điểm của HV. */
  const { r, dong, ...bang } = trongBoNho(() => {
    const r = loadChon(p, id);
    requireLam(p, r);
    return { r, dong: cacDong(r.attempt_id), ...bangCuaLuot(r) };
  });
  const { a, muc, kinds, thiGan } = bang;
  if (body.updatedAt !== null && typeof body.updatedAt !== 'string') throw badRequest('Thiếu bản đang xem — tải lại rồi chọn lại.');
  if (r.status !== 'pending' || body.updatedAt !== (r.updated_at ?? null) || daChonBuoc(dong)) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
  if (!kinds.length) throw conflict('Lượt này không còn bước phối hợp (điểm đã đổi) — tải lại.');
  const lyDo = docBo(body.bo, kinds, thiGan), thang = boThang(p, r), luc = nowIso();
  const bo = new Map<string, BuocBo>([...lyDo].map(([k, text]) => [k, thiGan.has(k) ? { code: LY_DO_THI_GAN, text: null }
    : thang ? { code: 'other', text, boi: p.userId } : { code: LY_DO_CHO_DUYET_BO, text }]));
  const cho = kinds.filter((k) => bo.get(k)?.code === LY_DO_CHO_DUYET_BO);
  const ten = (ks: readonly string[]) => ks.map((k) => tenViec(k, r.pb_moc ?? null)).join(' · ') || null;
  tx(() => {
    const conn = db();
    /* Chụp để Hoàn tác, ghép tay cho ít câu (như N160): dòng sửa trước khi ghi, dòng thêm theo id sau khi ghi. */
    const g = new GhiDao(conn), CON = 'phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)';
    g.suaDong('sos_coordination_actions', dong.map((x) => ({ __r: x.id, ...x })));
    if (dong.length > 1) for (const b of ['viec_bao_ph', 'meeting_phan']) g.sua(b, CON, a.id);   // chưa có bước nào thì chưa có việc con
    g.sua('viec_sos_cha', 'attempt_id = ?', a.id);
    const xet = xetTuXongSos();
    /* Giữ chỗ TRƯỚC (so-và-đổi), khép dòng chọn SAU khi có bước: khép trước thì `trg_sos_cha_ph_doi` thấy hết việc con và khép luôn việc chính. */
    if (conn.prepare(`UPDATE sos_coordination_actions SET updated_at = ? WHERE id = ? AND status = 'pending' AND updated_at IS ?`).run(luc, id, r.updated_at ?? null).changes !== 1) {
      throw conflict('Việc vừa được người khác cập nhật — tải lại.');
    }
    const chay = sinhBuoc(a, muc, { bo, coSan: dong }), sau = cacDong(a.id);
    const phan = conn.prepare(`SELECT id, phan, nguoi_luat AS u, branch_id AS cn FROM meeting_phan WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT value FROM json_each(?))`)
      .all(JSON.stringify(chay)) as { id: number; phan: string; u: number | null; cn: number | null }[];
    if (phan.length) baoHopMoi(phan, r.student_id, phan[0].cn);
    const lan = Number(conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'chon_buoc', ?, ?, ?, ?)`)
      .run(a.id, ten(kinds.filter((k) => bo.has(k))), ten(kinds.filter((k) => !bo.has(k))), p.userId, luc).lastInsertRowid);
    let yc: number | null = null;
    if (cho.length) {
      yc = taoYeuCau(conn, { loai: 'bo_buoc_sos', doiTuongLoai: DOI_TUONG_BO, doiTuongId: id, hocVienId: r.student_id, nguoiXin: p.userId, lyDo: cho.map((k) => `${ten([k])}: ${lyDo.get(k)}`).join('\n'),
        duLieu: { attemptId: a.id, buoc: cho.map((k) => ({ id: sau.find((x) => x.kind === k).id, ten: ten([k]), lyDo: lyDo.get(k) })) } });
      if (yc === null) throw conflict('Bước bị bỏ đang chờ Head duyệt — tải lại.');
    } else {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ? WHERE id = ?`).run(demoToday(), p.userId, id);
    }
    xet();   // Head bỏ hết → việc chính tự xong (thêm dòng lịch sử + tin)
    const them = conn.prepare(`SELECT 'viec_bao_ph' AS b, id FROM viec_bao_ph WHERE ${CON} UNION ALL SELECT 'meeting_phan', id FROM meeting_phan WHERE ${CON}
        UNION ALL SELECT 'viec_sos_cha', rowid FROM viec_sos_cha WHERE attempt_id = ? UNION ALL SELECT 'viec_giao_lan', id FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND id >= ?
        UNION ALL SELECT 'notifications', id FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ?`)
      .all(a.id, a.id, a.id, a.id, lan, KHOA_XONG_SOS(a.id), `gv:sos:${a.id}:xong;`, luc) as { b: string; id: number }[];
    const cu = new Set(g.muc.flatMap((m) => m.truoc.map((d) => `${m.bang}:${d.__r}`)));
    for (const [bang, ids] of [['sos_coordination_actions', sau.map((x) => x.id)], ...['viec_bao_ph', 'meeting_phan', 'viec_sos_cha', 'viec_giao_lan', 'notifications'].map((b) => [b, them.filter((x) => x.b === b).map((x) => x.id)]),
      ['yeu_cau_duyet', yc === null ? [] : [yc]]] as [string, number[]][]) {   // cha trước con: Hoàn tác đi ngược
      const truoc = ids.filter((x) => !cu.has(`${bang}:${x}`)).map((x) => ({ __r: x }));
      if (truoc.length) g.muc.push({ k: 'tao', bang, truoc, sau: [] });
    }
    for (const b of dong.length > 1 ? ['sos_coordination_actions', 'viec_bao_ph', 'meeting_phan', 'viec_sos_cha'] : ['viec_sos_cha']) g.boKhongDoi(b);
    luuGhiDao(conn, { loai: LOAI, bang: 'sos_coordination_actions', id, nguoi: p.userId, ghi: g });
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.mo_tuyen', entityType: 'assessment_attempt', entityId: a.id, entityLabel: `MT${a.attempt_no} · Chọn bước phối hợp`,
      after: { chay: kinds.filter((k) => !bo.has(k)), bo: [...bo].map(([kind, b]) => ({ kind, code: b.code, text: b.text })) } });
  });
  return { id, attemptId: a.id, choDuyet: cho.length > 0, hoanTacGiay: HOAN_TAC_GIAY };
}

const DA_LAM = 'Việc đã có người làm. Khôi phục hoặc đề nghị bỏ từng bước.';
/**
 * `POST /phoi-hop-sos/:id/mo-tuyen/hoan-tac` — chính người vừa mở, trong `HOAN_TAC_GIAY` (+ 10 giây mạng): xoá các bước vừa sinh, rút thẻ, về lúc chưa chọn.
 * Có người đụng việc vừa sinh (ghi, bình luận, tệp, đổi hạn / người, thêm việc con) → 409, giữ nguyên.
 */
export function hoanTacMoTuyen(p: Principal, id: number): { id: number; attemptId: number } {
  const r = loadChon(p, id);
  requireLam(p, r);
  const g = timGhiDao(db(), LOAI, 'sos_coordination_actions', id);
  if (!g || g.nguoi !== p.userId) throw conflict('Không còn lần mở tuyến nào của bạn để hoàn tác.');
  if (Date.now() - Date.parse(g.luc) > (HOAN_TAC_GIAY + 10) * 1000) throw conflict('Đã quá thời gian hoàn tác. Khôi phục hoặc đề nghị bỏ từng bước.');
  const muc = JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: { __r: number }[] }[];
  const tao = (bang: string) => muc.filter((m) => m.k === 'tao' && m.bang === bang).flatMap((m) => m.truoc.map((x) => x.__r));
  const ph = tao('sos_coordination_actions'), viec = JSON.stringify([...ph.map((x) => ['phoi_hop', x]), ...tao('viec_bao_ph').map((x) => ['bao_ph', x]), ...tao('meeting_phan').map((x) => ['meeting', x])]);
  tx(() => {
    /* Thứ gắn vào việc mà không đổi dòng việc (`daoLai` không thấy, `donViec` sẽ xoá mất) + bước / việc con thêm sau khi mở. */
    const V = `(SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?1))`;
    const dung = db().prepare(`SELECT 1 FROM viec_bao_ph_lan WHERE ('bao_ph', viec_id) IN ${V}
      ${['viec_binh_luan', 'viec_mo_ta', 'viec_ten', 'viec_ket_qua', 'viec_khan', 'viec_han_gio', 'viec_giao_lan'].map((b) => `UNION ALL SELECT 1 FROM ${b} WHERE (loai, ref_id) IN ${V}`).join('\n      ')}
      UNION ALL SELECT 1 FROM viec_han_lan WHERE (loai, viec_id) IN ${V}
      UNION ALL SELECT 1 FROM attachments WHERE owner_type = 'sos_coordination_action' AND ('phoi_hop', owner_id) IN ${V}
      UNION ALL SELECT 1 FROM tasks WHERE (cha_loai = 'sos' AND cha_id = ?2 AND created_at >= ?3) OR (cha_loai, cha_id) IN ${V}
      UNION ALL SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?2 AND id != ?4 AND ('phoi_hop', id) NOT IN ${V} LIMIT 1`).get(viec, r.attempt_id, r.updated_at ?? g.luc, id);
    if (dung) throw conflict(DA_LAM);
    try { daoLai(db(), g, p.userId); } catch (e: any) { throw e?.status === 409 ? conflict(DA_LAM) : e; }
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.mo_tuyen_hoan_tac', entityType: 'assessment_attempt', entityId: r.attempt_id, entityLabel: 'Chọn bước phối hợp' });
  });
  return { id, attemptId: r.attempt_id };
}

