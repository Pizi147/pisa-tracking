/**
 * N434 — GVCN chọn bước phối hợp rồi "Mở tuyến" (đặc tả 2026-12-24-chon-buoc-sos). Bước còn tích chạy ngay; bước bị bỏ chờ Head / GĐCN duyệt (thẻ `bo_buoc_sos`),
 * trừ khi người mở bỏ thẳng được (Head / QT) hoặc máy bỏ sẵn vì thi thật gần.
 * Tệp riêng (như `deNghiBo.ts`) để `phoiHop` không nhập `duyet/yeuCau`.
 */
import { KIND_CHON_BUOC, LY_DO_CHO_DUYET_BO, LY_DO_KHOI_PHUC_BUOC, LY_DO_RUT, LY_DO_THI_GAN, LY_DO_VE_TAM, PERMISSIONS, TRAN_CHU_DAI, boTheoThe, duLyDoBuoc, hanPhoiHop, laChonBuoc, laMeetingCx, laViecTvvBaoPh, maViecHop, sosCoordinationFor, tenViec } from '../../../shared/domain/index.ts';
import { caseCoNguoiLam, chayKyNang, chinhKyNangCho, dongCaseChup, dongKyNangBo, kyNangCuaLuot, kyNangXinBo, moKyNang, xetXongPa, xinBoKyNang, type KyNangChon, type KyNangXinBo } from '../cases/chonKyNang.ts';
import { goChuCase } from '../cases/sos.ts';
import { loiVeTam } from './sosVeTam.ts';
import { chayHenNgay, db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import type { DongDao, YeuCauRow } from '../duyet/loaiYeuCau.ts';
import { goDaQuyet } from '../duyet/phanThe.ts';
import { chotYeuCau, taoYeuCau } from '../duyet/yeuCau.ts';
import { resultOf, routeCuaLuot } from '../fasttrack/attempts.ts';
import { boVaiBpxl, can, type Principal } from '../permissions.ts';
import { notifyLo, writeAudit } from '../platform/audit.ts';
import { GhiDao, chayCoChup, daoLai, luuGhiDao, timGhiDao } from '../platform/ghiDao.ts';
import { trongBoNho } from '../platform/nguCanhRequest.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';
import { badRequest, conflict, loi, notFound, nowIso } from '../util.ts';
import { baoHopMoi, chonNguoiLuat, nguoiMeeting } from '../worklist/giaoViec.ts';
import { nguoiO } from '../worklist/nguoiNhan.ts';
import { khongTvvCua } from '../worklist/viecTvv.ts';
import { gvcnCuaEm } from './access.ts';
import { CHI_NHANH_EM, dongBoViecTvvLuot, nguoiGiuBaoPh } from './baoPhTvv.ts';
import { DOI_TUONG_BO, LOAI_BO_PHOI_HOP, boThang, boThiGan, cacDong, chuBuocXinBo, daChonBuoc, dongBoViecTvv, duocLamChon, goBuocKhoiThe, hoiDong, kiemPhamVi, loadAction, ghiMoLaiPhoiHop, requireLam, sinhBuoc,
  viewOf, type BuocBo, type BuocXinBo, type CoordinationAction } from './phoiHop.ts';
import { KHOA_XONG_SOS, chaCuaLuot, goTinTuXongSos, hoanThanhCha, kiemHocLai } from './sosCha.ts';

const LOAI = 'chon_buoc_sos';
export const HOAN_TAC_GIAY = 60;

function loadChon(p: Principal, id: number): any {
  const r = loadAction(id);
  kiemPhamVi(p, r);
  if (!laChonBuoc(r.kind)) throw badRequest('Việc này không phải Chọn bước SOS.');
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

/** `nguoi`: Meeting = [người xếp lịch, người ghi kết quả]; bước khác = một người. Chưa có ai giữ → bỏ trống; TVV báo PH chưa có TVV → `id` 0 và chữ. */
export type BuocChon = { kind: string; ten: string; nguoi: { id: number; ten: string }[]; tich: boolean; thiGan: boolean };
/** `GET /phoi-hop-sos/:id/chon-buoc`. Đã mở tuyến → `buoc`, `kyNang` rỗng (Tuyến có các bước thật, phần đã bỏ). Người không xem được Case (BPXL): `kyNang` rỗng. */
export function xemChon(p: Principal, id: number): { updatedAt: string | null; han: string | null; buoc: BuocChon[]; kyNang: KyNangChon[]; duocChon: boolean; boThang: boolean } {
  const r = loadChon(p, id);
  const ra = { updatedAt: r.updated_at ?? null, han: hanPhoiHop(r.kind, r.created_at, r.han_chon), boThang: boThang(p, r), duocChon: false, buoc: [] as BuocChon[], kyNang: [] as KyNangChon[] };
  if (r.status !== 'pending' || daChonBuoc(cacDong(r.attempt_id))) return ra;
  ra.duocChon = duocLamChon(p, r);
  const { kinds, thiGan } = bangCuaLuot(r), nguoi = nguoiBuoc(r.student_id, kinds);
  ra.buoc = kinds.map((kind, i) => ({ kind, ten: tenViec(kind, r.pb_moc ?? null), nguoi: nguoi[i], tich: !thiGan.has(kind), thiGan: thiGan.has(kind) }));
  if (can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { studentId: r.student_id })) ra.kyNang = kyNangCuaLuot(r.attempt_id);
  return ra;
}

/** Ai sẽ nhận từng bước (Meeting: người xếp lịch, rồi người ghi kết quả). */
function nguoiBuoc(sid: number, kinds: readonly string[]): BuocChon['nguoi'][] {
  const g = gvcnCuaEm(sid, demoToday());
  const hv = db().prepare('SELECT consultant_user_id AS tvv, branch_id AS cn FROM students WHERE id = ?').get(sid) as { tvv: number | null; cn: number | null };
  const cn = g.branchId ?? hv.cn;
  const ids: (number | string | null)[][] = kinds.map((k) => (laMeetingCx(k) ? ['xep_lich', 'ket_qua'].map((phan) => nguoiMeeting(phan, cn, chonNguoiLuat(phan, cn, sid, false, g.lopId), hv.tvv, false).u)
    : laViecTvvBaoPh(k) ? [hv.tvv && nguoiGiuBaoPh(sid)[0] === hv.tvv ? hv.tvv : nguoiO('lead_consultant', cn).length ? 'Lead TVV' : khongTvvCua(hv.tvv) === 'da_nghi' ? 'TVV đã nghỉ' : 'Chưa có TVV'] : [g.gvcn]));   // N487 ⑥: Head chỉ gán TVV, không báo PH; chữ như Tuyến (`cuaTvv`)
  const ten = new Map((db().prepare('SELECT id, full_name AS ten FROM users WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(ids.flat().filter((u) => typeof u === 'number'))) as { id: number; ten: string }[]).map((u) => [u.id, u]));
  return ids.map((x) => x.flatMap((u) => (typeof u === 'string' ? { id: 0, ten: u } : ten.get(u!) ?? [])));
}

/** Lý do bỏ một bước / kỹ năng: thiếu, quá dài → 400. */
function docLyDo(v: unknown, ten: string): string {
  const chu = typeof v === 'string' ? v.trim() : '';
  if (!duLyDoBuoc(chu)) throw loi(400, 'Ghi lý do bỏ "{ten}" (ít nhất 3 chữ cái).', { ten });
  if (chu.length > TRAN_CHU_DAI) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label: 'Lý do', max: TRAN_CHU_DAI });
  return chu;
}
/** Bước bị bỏ + lý do từ web. Meeting máy bỏ sẵn vì thi gần không cần lý do. */
function docBo(v: unknown, kinds: readonly string[], thiGan: ReadonlyMap<string, BuocBo>): Map<string, string> {
  if (!Array.isArray(v)) throw badRequest('Gửi danh sách bước bị bỏ.');
  const ra = new Map<string, string>();
  for (const x of v) {
    const kind = x?.kind;
    if (typeof kind !== 'string' || !kinds.includes(kind)) throw badRequest('Bước không có trong tuyến của lượt này — tải lại.');
    if (ra.has(kind)) throw badRequest('Một bước gửi hai lần — tải lại.');
    ra.set(kind, thiGan.has(kind) ? '' : docLyDo(x.lyDo, tenViec(kind)));
  }
  return ra;
}
/** Kỹ năng bị bỏ + lý do từ web: chỉ kỹ năng có ô tích. */
function docBoKyNang(v: unknown, ds: readonly KyNangChon[]): KyNangXinBo[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw badRequest('Gửi danh sách kỹ năng bị bỏ.');
  const ra: KyNangXinBo[] = [];
  for (const x of v) {
    const k = ds.find((y) => y.caseId === x?.caseId && y.coO);
    if (!k) throw badRequest('Kỹ năng không bỏ được ở đây. Tải lại rồi chọn lại.');
    if (ra.some((y) => y.caseId === k.caseId)) throw badRequest('Một kỹ năng gửi hai lần. Tải lại.');
    ra.push({ caseId: k.caseId, skill: k.skill, ten: k.ten, lyDo: docLyDo(x.lyDo, k.ten) });
  }
  return ra;
}

/** `POST /phoi-hop-sos/:id/mo-tuyen` { updatedAt, bo: [{ kind, lyDo }], buoc: các bước đang thấy, kyNang: các Case đang chờ chọn đang thấy, boKyNang: [{ caseId, lyDo }] }. */
export function moTuyen(p: Principal, id: number, body: { updatedAt?: unknown; bo?: unknown; buoc?: unknown; kyNang?: unknown; boKyNang?: unknown }): { id: number; attemptId: number; choDuyet: boolean; hoanTacGiay: number } {
  /* Đọc trong một bộ nhớ tạm: quyền, bảng bước hỏi lại cùng lớp / điểm của HV. */
  const { r, dong, kn, ...bang } = trongBoNho(() => {
    const r = loadChon(p, id);
    requireLam(p, r);
    return { r, dong: cacDong(r.attempt_id), kn: kyNangCuaLuot(r.attempt_id), ...bangCuaLuot(r) };
  });
  const { a, muc, kinds, thiGan } = bang;
  if (body.updatedAt !== null && typeof body.updatedAt !== 'string') throw badRequest('Thiếu bản đang xem — tải lại rồi chọn lại.');
  if (r.status === 'removed' && r.remove_reason_code === LY_DO_VE_TAM) throw loiVeTam();
  if (r.status !== 'pending' || body.updatedAt !== (r.updated_at ?? null) || daChonBuoc(dong)) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
  if (!kinds.length) throw conflict('Lượt này không còn bước phối hợp (điểm đã đổi) — tải lại.');
  /* Điểm sửa không đổi `updated_at` của dòng chọn: bảng bước khác lúc GVCN xem thì không chạy bước họ chưa thấy. */
  if (body.buoc !== undefined && JSON.stringify(body.buoc) !== JSON.stringify(kinds)) throw conflict('Các bước vừa đổi theo điểm. Xem lại rồi mở tuyến.');
  const dangChoKn = (ds: readonly KyNangChon[]) => JSON.stringify(ds.filter((k) => k.trangThai === 'cho').map((k) => k.caseId).sort((x, y) => x - y)), choKn = JSON.parse(dangChoKn(kn)) as number[];
  const DOI_KN = 'Kỹ năng vừa đổi. Xem lại rồi mở tuyến.';
  if (JSON.stringify(Array.isArray(body.kyNang) ? [...body.kyNang].sort((x, y) => x - y) : []) !== dangChoKn(kn)) throw conflict(DOI_KN);
  const boKn = docBoKyNang(body.boKyNang, kn), chayKn = choKn.filter((c) => !boKn.some((k) => k.caseId === c));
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
    /* Giữ chỗ TRƯỚC (so-và-đổi), khép dòng chọn SAU khi có bước: khép trước thì `trg_sos_cha_ph_doi` thấy hết việc con và khép luôn việc chính. */
    if (conn.prepare(`UPDATE sos_coordination_actions SET updated_at = ? WHERE id = ? AND status = 'pending' AND updated_at IS ?`).run(luc, id, r.updated_at ?? null).changes !== 1) {
      throw conflict('Việc vừa được người khác cập nhật — tải lại.');
    }
    if (choKn.length && dangChoKn(kyNangCuaLuot(a.id)) !== JSON.stringify(choKn)) throw conflict(DOI_KN);
    /* Kỹ năng chạy TRƯỚC bước: `chayHenNgay` điền mốc PA vào bản chụp, chưa có gì của việc chính SOS để xét. */
    const gKn = !choKn.length ? null : chayCoChup(conn, dongCaseChup(choKn), () => {
      if (thang) dongKyNangBo(p.userId, boKn); else xinBoKyNang(boKn);
      moKyNang(p.userId, a, muc, chayKn);
      chayHenNgay();
    }).g;
    gKn?.xoaThat();
    const chay = sinhBuoc(a, muc, { bo, coSan: dong }), sau = cacDong(a.id);
    baoMeeting(chay, r.student_id);
    const lan = Number(conn.prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'chon_buoc', ?, ?, ?, ?)`)
      .run(a.id, ten(kinds.filter((k) => bo.has(k))), ten(kinds.filter((k) => !bo.has(k))), p.userId, luc).lastInsertRowid);
    let yc: number | null = null;
    const boChoKn = thang ? [] : boKn;
    if (cho.length || boChoKn.length) {
      const nguoi = trongBoNho(() => nguoiBuoc(r.student_id, cho));
      const buoc: BuocXinBo[] = cho.map((k, i) => ({ id: sau.find((x) => maViecHop(x.kind) === k).id, ten: tenViec(k, r.pb_moc ?? null), lyDo: lyDo.get(k)!, nguoi: nguoi[i][0] ?? null }));
      yc = taoYeuCau(conn, { loai: 'bo_buoc_sos', doiTuongLoai: DOI_TUONG_BO, doiTuongId: id, hocVienId: r.student_id, nguoiXin: p.userId, lyDo: chuBuocXinBo([...buoc, ...boChoKn]),
        duLieu: { attemptId: a.id, mt: a.attempt_no, buoc, kyNang: boChoKn } });
      if (yc === null) throw conflict('Bước bị bỏ đang chờ Head duyệt — tải lại.');
    } else {
      conn.prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = ? WHERE id = ?`).run(demoToday(), p.userId, id);
    }
    chayHenNgay();   // Head bỏ hết → việc chính tự xong: tin Xong phải nằm trong bản chụp
    const them = conn.prepare(`SELECT 'viec_bao_ph' AS b, id AS id FROM viec_bao_ph WHERE ${CON} UNION ALL SELECT 'meeting_phan', id FROM meeting_phan WHERE ${CON}
        UNION ALL SELECT 'viec_sos_cha', rowid FROM viec_sos_cha WHERE attempt_id = ? UNION ALL SELECT 'viec_giao_lan', id FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND id >= ?
        UNION ALL SELECT 'notifications', id FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ? UNION ALL SELECT 'notifications', id FROM notifications WHERE dedup_key = ?`)
      .all(a.id, a.id, a.id, a.id, lan, KHOA_XONG_SOS(a.id), `gv:sos:${a.id}:xong;`, luc, `duyet-yt:${yc}`) as { b: string; id: number }[];
    const cu = new Set(g.muc.flatMap((m) => m.truoc.map((d) => `${m.bang}:${d.__r}`)));
    for (const [bang, ids] of [['sos_coordination_actions', sau.map((x) => x.id)], ...['viec_bao_ph', 'meeting_phan', 'viec_sos_cha', 'viec_giao_lan', 'notifications'].map((b) => [b, them.filter((x) => x.b === b).map((x) => x.id)]),
      ['yeu_cau_duyet', yc === null ? [] : [yc]]] as [string, number[]][]) {   // cha trước con: Hoàn tác đi ngược
      const truoc = ids.filter((x) => !cu.has(`${bang}:${x}`)).map((x) => ({ __r: x }));
      if (truoc.length) g.muc.push({ k: 'tao', bang, truoc, sau: [] });
    }
    for (const b of dong.length > 1 ? ['sos_coordination_actions', 'viec_bao_ph', 'meeting_phan', 'viec_sos_cha'] : ['viec_sos_cha']) g.boKhongDoi(b);
    g.muc.push(...gKn?.muc ?? []);
    luuGhiDao(conn, { loai: LOAI, bang: 'sos_coordination_actions', id, nguoi: p.userId, ghi: g });
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.mo_tuyen', entityType: 'assessment_attempt', entityId: a.id, entityLabel: `MT${a.attempt_no} · Chọn bước SOS`,
      after: { chay: kinds.filter((k) => !bo.has(k)), bo: [...bo].map(([kind, b]) => ({ kind, code: b.code, text: b.text })), kyNang: chayKn, boKyNang: boKn } });
  });
  return { id, attemptId: a.id, choDuyet: cho.length > 0 || (!thang && boKn.length > 0), hoanTacGiay: HOAN_TAC_GIAY };
}

/**
 * Q10 — hàm đêm, MỘT chi nhánh (`doiChieuSo`): việc chọn quá hạn (hôm nay > hạn) mà GVCN chưa chọn → máy mở đủ bước như GVCN bấm lúc này (Meeting sát ngày thi vẫn bỏ
 * sẵn), không thẻ, người phụ trách việc chính một tin. Mỗi lượt một giao dịch: lượt lỗi chỉ ghi log, đêm sau thử lại. Trả số lượt đã mở.
 */
export function moBuocQuaHan(branchId: number, homNay: string): number {
  const ds = db().prepare(`SELECT c.* FROM sos_coordination_actions c JOIN students s ON s.id = c.student_id
      JOIN assessment_attempts a ON a.id = c.attempt_id AND a.status != 'cancelled' AND NOT ${LUOT_SAU_THI_SQL('a')}   -- N46
      WHERE c.kind = '${KIND_CHON_BUOC}' AND c.status = 'pending' AND ${CHI_NHANH_EM} = ?
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = c.attempt_id AND b.preset = 1 AND b.kind != c.kind)`).all(branchId) as any[];
  /* Đợt 41b, lưới an toàn: Case còn chờ chọn mà dòng chọn đã đóng theo đường khác (tự đóng quá hạn 30 ngày, đổi chương trình…) → dọn như MT mới thay. */
  for (const { sid } of db().prepare(`SELECT DISTINCT sc.student_id AS sid FROM sos_cases sc JOIN students s ON s.id = sc.student_id WHERE sc.chon_sos IS NOT NULL AND sc.status != 'done' AND ${CHI_NHANH_EM} = ?
      AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = sc.attempt_id AND c.kind = '${KIND_CHON_BUOC}' AND c.status = 'pending')`).all(branchId) as { sid: number }[]) {
    try { tx(() => chinhKyNangCho(null, sid)); } catch (e) { console.error('[chon-sos] dọn lỗi', sid, e); }
  }
  let n = 0;
  for (const r of ds.filter((x) => (hanPhoiHop(x.kind, x.created_at, x.han_chon) ?? homNay) < homNay)) {
    try {
      tx(() => {
        if (cacDong(r.attempt_id).find((x) => x.id === r.id)?.status !== 'pending') return;   // GVCN vừa mở trong lúc máy chạy
        const { a, muc, kinds, thiGan } = bangCuaLuot(r), luc = nowIso();
        if (!kinds.length) return;
        const ten = (ks: readonly string[]) => ks.map((k) => tenViec(k, r.pb_moc ?? null)).join(' · ') || null, chayKind = kinds.filter((k) => !thiGan.has(k));
        baoMeeting(sinhBuoc(a, muc, { bo: thiGan }), r.student_id);
        const kyNang = moKyNang(null, a, muc, kyNangCuaLuot(a.id).flatMap((k) => (k.trangThai === 'cho' ? [k.caseId] : [])));
        db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES ('sos', ?, 'chon_buoc', ?, ?, NULL, ?)`).run(a.id, ten([...thiGan.keys()]), ten(chayKind), luc);
        db().prepare(`UPDATE sos_coordination_actions SET status = 'done', performed_on = ?, performed_by = NULL, updated_at = ? WHERE id = ?`).run(homNay, luc, r.id);
        writeAudit({ actorUserId: null, action: 'sos_coordination.may_mo', entityType: 'assessment_attempt', entityId: a.id, entityLabel: `MT${a.attempt_no} · Chọn bước SOS`, after: { chay: chayKind, bo: [...thiGan.keys()], kyNang } });
        const c = chaCuaLuot([a.id], undefined, { boMoTa: true }).get(a.id);
        if (c?.phuTrach) notifyLo([{ nhom: 'biet', userId: c.phuTrach.id, kind: 'giao_viec', title: `Hệ thống mở đủ bước · ${c.ten}`, body: 'Quá hạn chọn bước', entityType: 'student', entityId: c.studentId,
          dedupKey: `gv:sos:${a.id}:may_mo:${luc}`, duong: `/cong-viec?viec=sos_cha:${a.id}` }]);
        n += 1;
      });
    } catch (e) { console.error('[mo-buoc-sos] lượt lỗi', r.attempt_id, e); }
  }
  return n;
}

/**
 * Đã có người đụng các bước `ph` hay việc con của chúng từ lúc `tu` mà dòng việc không đổi (`daoLai` không thấy, `donViec` sẽ xoá mất): TVV ghi "chưa liên hệ
 * được", bình luận, tệp, đổi hạn / người, thêm việc con… Mở tuyến · Từ chối · Rút dùng chung.
 * `luot` (Đợt 35d, Hoàn tác xoá kỹ năng ở hộp MT): kèm việc chính SOS của các lượt này; bước có thể có từ trước lần lưu nên chỉ tính chữ ghi từ `tu`; chỉ thêm / bớt
 * người theo dõi thì chưa phải có người làm.
 */
export function coNguoiLam(ph: readonly number[], tu: string, luot?: readonly number[]): boolean {
  const V = '(SELECT loai, id FROM v)', tuLuc = (cot: string) => (luot ? ` AND ${cot} >= ?2` : '');
  const SO = { viec_mo_ta: 'sua_luc', viec_ten: 'sua_luc', viec_ket_qua: 'sua_luc', viec_khan: 'luc', viec_han_gio: 'luc', viec_giao_lan: 'luc' };
  return !!db().prepare(`WITH ph AS (SELECT value AS id FROM json_each(?1)), v AS (SELECT 'phoi_hop' AS loai, id FROM ph
        UNION ALL SELECT 'bao_ph', id FROM viec_bao_ph WHERE phoi_hop_id IN (SELECT id FROM ph) UNION ALL SELECT 'meeting', id FROM meeting_phan WHERE phoi_hop_id IN (SELECT id FROM ph)
        UNION ALL SELECT 'sos', value FROM json_each(?3))
      SELECT 1 FROM viec_bao_ph_lan WHERE ('bao_ph', viec_id) IN ${V}${tuLuc('ghi_luc')}
      UNION ALL SELECT 1 FROM viec_binh_luan WHERE (loai, ref_id) IN ${V} AND tao_luc >= ?2
      ${Object.entries(SO).map(([b, cot]) => `UNION ALL SELECT 1 FROM ${b} WHERE (loai, ref_id) IN ${V}${tuLuc(cot)}${luot && b === 'viec_giao_lan' ? " AND truong != 'theo_doi'" : ''}`).join('\n      ')}
      UNION ALL SELECT 1 FROM viec_han_lan WHERE (loai, viec_id) IN ${V}${tuLuc('luc')}
      UNION ALL SELECT 1 FROM attachments WHERE ((owner_type = 'sos_coordination_action' AND owner_id IN (SELECT id FROM ph)) OR (owner_type, owner_id) IN (SELECT 'gv_' || loai, id FROM v))${tuLuc('created_at')}
      UNION ALL SELECT 1 FROM tasks WHERE (cha_loai, cha_id) IN ${V}${tuLuc('created_at')} LIMIT 1`).get(JSON.stringify(ph), tu, JSON.stringify(luot ?? []));
}
/** Tin "việc mới" cho BPXL + CX / GĐCN của các bước Meeting vừa chạy. TRONG tx. */
export function baoMeeting(ph: readonly number[], studentId: number): void {
  const phan = db().prepare(`SELECT id, phan, nguoi_luat AS u, branch_id AS cn FROM meeting_phan WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(ph)) as { id: number; phan: string; u: number | null; cn: number | null }[];
  if (phan.length) baoHopMoi(phan, studentId, phan[0].cn, false);
}

export const DA_LAM = 'Việc đã có người làm. Khôi phục hoặc đề nghị bỏ từng bước.';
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
  const ph = tao('sos_coordination_actions'), cs = muc.filter((m) => m.bang === 'sos_cases').flatMap((m) => m.truoc.map((x) => x.__r)), tu = r.updated_at ?? g.luc;
  tx(() => {
    const them = db().prepare(`SELECT 1 FROM tasks WHERE cha_loai = 'sos' AND cha_id = ?1 AND created_at >= ?2
      UNION ALL SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?1 AND id != ?3 AND id NOT IN (SELECT value FROM json_each(?4)) LIMIT 1`).get(r.attempt_id, tu, id, JSON.stringify(ph));
    if (them || coNguoiLam(ph, tu) || (cs.length && caseCoNguoiLam(cs, g.luc).size)) throw conflict(DA_LAM);
    try { daoLai(db(), g, p.userId); } catch (e: any) { throw e?.status === 409 ? conflict(DA_LAM) : e; }
    if (cs.length) { goChuCase([r.attempt_id]); xetXongPa({ luot: r.attempt_id }); }
    writeAudit({ actorUserId: p.userId, action: 'sos_coordination.mo_tuyen_hoan_tac', entityType: 'assessment_attempt', entityId: r.attempt_id, entityLabel: 'Chọn bước SOS' });
  });
  return { id, attemptId: r.attempt_id };
}

// ---------------------------------------------------------------- thẻ "Bỏ bước SOS" (Q5–Q7): Head trả lời · GVCN Rút · thẻ tự đóng · Khôi phục từng bước

const CHO = `status = 'removed' AND remove_reason_code = '${LY_DO_CHO_DUYET_BO}'`;
const cuaThe = (yc: { doi_tuong_id: number }) => `attempt_id = (SELECT attempt_id FROM sos_coordination_actions WHERE id = ${Number(yc.doi_tuong_id)})`;
const buocDangCho = (yc: YeuCauRow): any[] => db().prepare(`SELECT * FROM sos_coordination_actions WHERE ${cuaThe(yc)} AND ${CHO}`).all() as any[];
const luotCuaThe = (yc: YeuCauRow): number => (db().prepare('SELECT attempt_id AS id FROM sos_coordination_actions WHERE id = ?').get(yc.doi_tuong_id) as { id: number }).id;
const kyNangCuaThe = (yc: YeuCauRow): number[] => ((JSON.parse(yc.du_lieu!) as { kyNang?: KyNangXinBo[] }).kyNang ?? []).map((k) => k.caseId);   // thẻ N434 cũ không có
/** Thẻ đóng cách nào thì dòng chọn cũng xong (người và ngày = lúc GVCN chọn). Gọi SAU khi các bước đã đổi: việc chính tự khép khi không còn gì mở. */
export const khepDongChon = (chonId: number) => db().prepare(`UPDATE sos_coordination_actions SET status = 'done', remove_reason_code = NULL, removed_at = NULL, updated_at = ?2,
    (performed_by, performed_on) = (SELECT nguoi_xin, date(tao_luc, '+7 hours') FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND doi_tuong_id = ?1 ORDER BY id DESC LIMIT 1) WHERE id = ?1 AND status != 'done'`).run(chonId, nowIso());
const ghiNhatKy = (boi: number | null, r: any, action: 'remove' | 'reopen', after: Record<string, unknown>) => writeAudit({ actorUserId: boi, action: `sos_coordination.${action}`, entityType: 'sos_coordination_action',
  entityId: r.id, entityLabel: r.kind, before: { status: r.status, removeReason: r.remove_reason_code, removeText: r.remove_reason_text }, after });

/** Q7: bước chạy từ BÂY GIỜ (hạn tính lại) + việc con + tin cho người làm. TRONG tx. */
function chayBuoc(boi: number | null, rows: readonly any[]): void {
  if (!rows.length) return;
  const luc = nowIso();
  for (const r of rows) { hoiDong(r.id, luc); ghiNhatKy(boi, r, 'reopen', { status: 'pending' }); }
  dongBoViecTvvLuot([rows[0].attempt_id]);
  for (const r of rows) dongBoViecTvv(r.id, null);
  baoMeeting(rows.map((r) => r.id), rows[0].student_id);
}
/** Bước đang chờ duyệt → bỏ hẳn. TRONG tx. */
function boBuoc(p: Principal, rows: readonly any[]): void {
  const luc = nowIso();
  db().prepare(`UPDATE sos_coordination_actions SET remove_reason_code = 'other', removed_by = ?1, removed_at = ?2, updated_at = ?2 WHERE id IN (SELECT value FROM json_each(?3))`)
    .run(p.userId ?? null, luc, JSON.stringify(rows.map((r) => r.id)));
  for (const r of rows) ghiNhatKy(p.userId ?? null, r, 'remove', { status: 'removed', reason: 'other', text: r.remove_reason_text });
}
/** Q6 — Head duyệt, hoặc quá hạn (`p.userId` trống = máy). */
export function duyetBoBuoc(p: Principal, yc: YeuCauRow): void {
  boBuoc(p, buocDangCho(yc));
  const a = luotCuaThe(yc);
  dongKyNangBo(p.userId ?? null, kyNangXinBo(a));
  khepDongChon(yc.doi_tuong_id);
}
/** Q7 — Head từ chối, hoặc GVCN Rút lại. */
export function chayBuocBiBo(p: Principal, yc: YeuCauRow): void {
  const a = luotCuaThe(yc);
  chayBuoc(p.userId, buocDangCho(yc));
  chayKyNang(p.userId, a, kyNangXinBo(a).map((k) => k.caseId));
  khepDongChon(yc.doi_tuong_id);
}
/** Đợt 62b (N539 ②): MỘT phần của thẻ (`b<id bước>` · `k<id Case>`) có hiệu lực ngay; dòng chọn vẫn chờ tới khi thẻ hết phần. */
export function quyetPhanBo(p: Principal, yc: YeuCauRow, ma: string, dongY: boolean): void {
  const a = luotCuaThe(yc), id = Number(ma.slice(1)), kn = ma[0] === 'k' ? kyNangXinBo(a).filter((k) => k.caseId === id) : [], rows = ma[0] === 'b' ? buocDangCho(yc).filter((r) => r.id === id) : [];
  if (!kn.length && !rows.length) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
  if (dongY) { boBuoc(p, rows); dongKyNangBo(p.userId, kn); }
  else { chayBuoc(p.userId, rows); chayKyNang(p.userId, a, kn.map((k) => k.caseId)); }
}
/** Các dòng một phần đụng tới. */
export const dongCuaPhan = (yc: YeuCauRow, ma: string, chay: boolean): DongDao[] => (ma[0] === 'k' ? dongCaseChup([Number(ma.slice(1))])
  : [{ bang: 'sos_coordination_actions', dk: 'id = ?', args: [Number(ma.slice(1))], k: 'sua' }, ...dongCuaThe(yc, chay).filter((d) => ['viec_bao_ph', 'meeting_phan', 'viec_sos_cha'].includes(d.bang))]);
/** Phần bị từ chối đã chạy: có người làm rồi thì không đưa về chờ duyệt. */
export const chanPhanVeCho = (ma: string, luc: string): string | null => {
  const id = Number(ma.slice(1));
  return (ma[0] === 'k' ? caseCoNguoiLam([id], luc).size : coNguoiLam([id], luc)) ? CO_NGUOI_LAM : null;
};
/** Các dòng quyết định / Rút đụng tới (cha trước con) — `chay`: bước chạy lại nên có cả việc con. */
export const dongCuaThe = (yc: YeuCauRow, chay: boolean): DongDao[] => {
  const attemptId = Number(JSON.parse(yc.du_lieu!).attemptId), con = `phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`, khoa = KHOA_XONG_SOS(attemptId);
  return [{ bang: 'sos_coordination_actions', dk: `attempt_id = ? AND (id = ? OR (${CHO}))`, args: [attemptId, yc.doi_tuong_id], k: 'sua' },
    ...(chay ? ['viec_bao_ph', 'meeting_phan'].map((bang): DongDao => ({ bang, dk: con, args: [attemptId], k: 'ca' })) : []),
    { bang: 'viec_sos_cha', dk: 'attempt_id = ?', args: [attemptId], k: 'ca' }, { bang: 'viec_giao_lan', dk: `loai = 'sos' AND ref_id = ?`, args: [attemptId], k: 'them' },
    { bang: 'notifications', dk: 'dedup_key >= ? AND dedup_key < ?', args: [khoa, `${khoa.slice(0, -1)};`], k: 'them' }, ...dongCaseChup(kyNangCuaThe(yc))];
};
const CO_NGUOI_LAM = 'Bước đã có người làm. Đề nghị bỏ từng bước nếu vẫn muốn bỏ.';
/** Từ chối / Rút đã cho bước chạy: có người làm rồi thì không đưa về chờ duyệt (sẽ xoá mất chữ họ ghi). */
export const chanDuaVeCho = (yc: YeuCauRow, luc: string): string | null =>
  (coNguoiLam((JSON.parse(yc.du_lieu!) as { buoc: BuocXinBo[] }).buoc.map((b) => b.id), luc) || caseCoNguoiLam(kyNangCuaThe(yc), luc).size ? CO_NGUOI_LAM : null);

/** Thẻ về chờ duyệt: Case của kỹ năng lại đứng yên, gỡ HV khỏi tin Case của GV. */
export const goTinKyNang = (yc: YeuCauRow): void => { const a = luotCuaThe(yc); if (kyNangCuaThe(yc).length) goChuCase([a]); xetXongPa({ luot: a }); };

/** Thẻ hết ý nghĩa: lượt huỷ, dòng chọn bị máy đóng (Lưu trữ HV, kết thúc lộ trình, MT mới thay), hoặc điểm đổi hết bước xin bỏ. */
export const THE_CHET_SQL = `NOT EXISTS (SELECT 1 FROM sos_coordination_actions c JOIN assessment_attempts a ON a.id = c.attempt_id AND a.status != 'cancelled'
    WHERE c.id = y.doi_tuong_id AND (c.status = 'done' OR (c.status = 'pending' AND EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = c.attempt_id AND b.${CHO.replace('AND ', 'AND b.')})
      OR (c.status = 'pending' AND EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.attempt_id = c.attempt_id AND sc.status != 'done' AND sc.chon_sos = 'xin_bo')))))`;
/** Thẻ tự đóng: bước mang lý do hệ thống của dòng chọn, KHÔNG chạy lại; dòng chọn xong nên không hàm mở lại nào đưa nó về "chờ" mà thiếu thẻ. */
export function dongTheoThe(yc: YeuCauRow): void {
  db().prepare(`UPDATE sos_coordination_actions SET remove_reason_code = COALESCE((SELECT remove_reason_code FROM sos_coordination_actions WHERE id = ?1), 'system_luot_huy'), updated_at = ?2 WHERE ${cuaThe(yc)} AND ${CHO}`)
    .run(yc.doi_tuong_id, nowIso());
  /* Đợt 41b: MT mới thay / hết SOS thì Case dọn theo lý do của dòng chọn (trước khi khép); còn lại sau khi khép là tuyến đã mở → chạy. */
  if (yc.hoc_vien_id != null) chinhKyNangCho(null, yc.hoc_vien_id);
  khepDongChon(yc.doi_tuong_id);
  if (yc.hoc_vien_id != null) chinhKyNangCho(null, yc.hoc_vien_id);
}

/** Bước GVCN bỏ lúc mở tuyến, chưa chạy lần nào (đang chờ duyệt, đã được duyệt bỏ, hoặc thẻ tự đóng theo HV / lượt). */
const boLucMo = (r: any): boolean => r.status === 'removed' && r.preset === 1 && (r.remove_reason_code === LY_DO_CHO_DUYET_BO || ((r.remove_reason_code === 'other' || boTheoThe(r.remove_reason_code, r.remove_reason_text))
  && !timGhiDao(db(), LOAI_BO_PHOI_HOP, 'sos_coordination_actions', r.id)
  && !!db().prepare(`SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = ?1 AND c.kind = '${KIND_CHON_BUOC}' AND NOT EXISTS (SELECT 1 FROM viec_bao_ph WHERE phoi_hop_id = ?2)
       AND NOT EXISTS (SELECT 1 FROM meeting_phan WHERE phoi_hop_id = ?2)`).get(r.attempt_id, r.id)));
const nguoiXinThe = (chonId: number): number | undefined => (db().prepare(`SELECT nguoi_xin AS u FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND doi_tuong_id = ? AND trang_thai = 'cho'`).get(chonId) as { u: number } | undefined)?.u;
/** Khôi phục / Đưa lại một bước. Bước bỏ lúc mở tuyến → chạy như Q7 (cả Trao đổi với PH: TVV chưa từng có việc); còn trong thẻ đang chờ thì lấy khỏi thẻ. Bước khác: như cũ. */
export function moLaiBuoc(p: Principal, id: number): CoordinationAction {
  ghiMoLaiBuoc(p, id);
  return viewOf(id, p);
}
export function ghiMoLaiBuoc(p: Principal, id: number, /** nơi gọi đã `boDaQuyet` cả lô */ daGo = false): void {
  const r0 = loadAction(id);
  if (laChonBuoc(r0.kind) && r0.status === 'removed' && ['system_thay_mt', 'system_luu_tru'].includes(r0.remove_reason_code)) { hoanThanhCha(p, r0.attempt_id, { hoanTac: true }); return; }   // cùng "Mở lại" việc chính
  if (!boLucMo(r0)) return ghiMoLaiPhoiHop(p, id);
  tx(() => {
    const r = loadAction(id);
    kiemPhamVi(p, r);
    requireLam(p, r);
    const chon = cacDong(r.attempt_id).find((x) => laChonBuoc(x.kind)), dangCho = r.remove_reason_code === LY_DO_CHO_DUYET_BO;
    if (!boLucMo(r) || (dangCho && chon?.status !== 'pending')) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
    if (boTheoThe(r.remove_reason_code, r.remove_reason_text)) kiemHocLai(r.attempt_id);
    chayBuoc(p.userId, [r]);
    if (dangCho) roiThe(p, r.attempt_id, chon.id); else if (!daGo) boDaQuyet(r.attempt_id, [`b${id}`]);
    goTinTuXongSos({ phoiHop: [id] });
  });
}
/** Phần Head đã đồng ý bỏ mà GVCN khôi phục lúc thẻ còn chờ: thẻ và tin gộp thôi ghi các phần đó (`ma`: bước `b{id}`, kỹ năng `k{case}`). Một câu đọc cho cả lô. */
export function boDaQuyet(attemptId: number, ma: readonly string[]): void {
  const y = db().prepare(`SELECT id, du_lieu FROM yeu_cau_duyet WHERE loai = 'bo_buoc_sos' AND trang_thai = 'cho'
    AND doi_tuong_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`).get(attemptId) as { id: number; du_lieu: string } | undefined;
  const moi = y && ma.reduce((dl, m) => goDaQuyet(dl, m) ?? dl, y.du_lieu);
  if (moi && moi !== y.du_lieu) db().prepare('UPDATE yeu_cau_duyet SET du_lieu = ? WHERE id = ?').run(moi, y.id);
}
/** Sau khi một bước / kỹ năng đang chờ duyệt được Khôi phục: bớt khỏi thẻ, thẻ hết nội dung thì đóng như Rút. */
function roiThe(p: Principal, attemptId: number, chonId: number): void {
  if (goBuocKhoiThe(attemptId)) return;
  chotYeuCau(db(), { loai: 'bo_buoc_sos', doiTuongLoai: DOI_TUONG_BO, doiTuongId: chonId }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: nguoiXinThe(chonId) === p.userId ? LY_DO_RUT : LY_DO_KHOI_PHUC_BUOC });
  khepDongChon(chonId);
}

/** `POST /phoi-hop-sos/:id/ky-nang/:caseId/khoi-phuc`: kỹ năng đã bỏ / đang chờ duyệt bỏ → chạy, hạn từ hôm nay. */
export function moLaiKyNang(p: Principal, chonId: number, caseId: number, /** như `ghiMoLaiBuoc` */ daGo = false): { caseId: number } {
  tx(() => {
    const r = loadChon(p, chonId);
    requireLam(p, r);
    const k = kyNangCuaLuot(r.attempt_id).find((x) => x.caseId === caseId);
    if (r.status === 'removed' || (k?.trangThai !== 'xin_bo' && k?.trangThai !== 'bo')) throw conflict('Việc vừa được người khác cập nhật — tải lại.');
    kiemHocLai(r.attempt_id);
    chayKyNang(p.userId, r.attempt_id, [caseId]);
    if (k.trangThai === 'xin_bo') roiThe(p, r.attempt_id, chonId); else if (!daGo) boDaQuyet(r.attempt_id, [`k${caseId}`]);
  });
  return { caseId };
}
