/**
 * N91 (chủ SP 30/11, sửa N78 riêng cho Phối hợp SOS) — VIỆC CHÍNH "SOS · {HV}" của MỘT lần lên SOS (= một lượt Mock FT có việc phối hợp; khoá = id lượt, cùng khoá
 * tuyến `phoi_hop`). Không bảng bước: việc chính TÍNH khi đọc từ việc con sẵn có (việc GVCN `sos_coordination_actions`, việc TVV `viec_bao_ph.phoi_hop_id`, hai phần
 * `meeting_phan`); bảng phụ `viec_sos_cha` chỉ có dòng khi GVCN gia hạn / Hoàn thành; mô tả GVCN sửa ở `viec_mo_ta` (loai 'sos'); lịch sử ở `viec_giao_lan` (loai 'sos').
 *  · Phụ trách = GVCN lớp em đang học (không có → MỘT Head, N74). Hạn mặc định 5 ngày từ lúc lên SOS (`HAN_SOS_CON_NGAY`); GVCN bấm hạn để gia hạn —
 *    KHÔNG dời hạn việc con (PTA chốt).
 *  · Trạng thái: GVCN bấm Hoàn thành → xong (việc con còn mở giữ nguyên — N86) · mọi việc con xong / bỏ → tự xong (lịch sử "Tự xong theo việc con") · còn lại mở.
 *  · Mô tả: GVCN sửa (lịch sử); chưa sửa → lập sẵn (`moTaSosTuDong`: lượt · Overall / kỳ vọng · kỹ năng thiếu bao nhiêu). Mọi bước của tuyến (việc con) đọc chung.
 */
import { db, tx } from '../db.ts';
import { HAN_SOS_CON_NGAY, VIEC_TVV_BAO_PH, addDaysIso, ngayTheoGioVN } from '../../../shared/domain/index.ts';
import type { Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, isIsoDate, notFound, nowIso } from '../util.ts';
import { writeAudit } from '../platform/audit.ts';
import { demoToday } from '../demoConfig.ts';
import { headCua } from '../worklist/nguoiNhan.ts';
import { canManageDiscipline } from './access.ts';
import { CHI_NHANH_EM } from './baoPhTvv.ts';
import { moTaSosTuDong } from './phoiHop.ts';
import { LUOT_SAU_THI_SQL } from '../students/tamDung.ts';

export type ChaSos = {
  attemptId: number; studentId: number; ten: string; phuTrach: { id: number; ten: string | null } | null;
  han: string | null; hanMacDinh: string | null; hanChon: string | null;
  trangThai: 'mo' | 'xong' | 'tu_xong'; xongLuc: string | null; xongBoi: string | null;
  moTa: string | null; moTaTuDong: boolean; conMo: number; coTheSua: boolean;
  /** CV-M2b (PTA 02/12): khối Kết quả / ghi chú (`viec_ket_qua` loai 'sos') — GVCN / Head ghi (`coTheSua`), lưu qua `PUT /giao-viec/sos/:id/chu`. */
  ketQua: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null;
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string }[];
};

/** Bảng phụ (migrate `prN91`, `schema.sql`). */
export const BANG_SOS_CHA = `CREATE TABLE IF NOT EXISTS viec_sos_cha (
  attempt_id INTEGER PRIMARY KEY REFERENCES assessment_attempts(id), han_chon TEXT, xong_luc TEXT, xong_boi INTEGER REFERENCES users(id)
)`;

/** Hạn mặc định việc chính: 5 ngày từ lúc lên SOS (ngày VN). */
const hanSos = (sosLuc: string | null): string | null => (sosLuc ? addDaysIso(ngayTheoGioVN(sosLuc) ?? sosLuc.slice(0, 10), HAN_SOS_CON_NGAY) : null);

/** Câu con: việc con CÒN MỞ của lượt `a.id` — việc GVCN chờ (không phải nguồn TVV) · việc TVV mở · phần Meeting mở. */
const CON_MO = `(SELECT COUNT(*) FROM sos_coordination_actions x WHERE x.attempt_id = a.id AND x.status = 'pending' AND x.kind NOT IN (SELECT value FROM json_each(?2)))
  + (SELECT COUNT(*) FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id WHERE x.attempt_id = a.id AND v.trang_thai = 'mo')
  + (SELECT COUNT(*) FROM meeting_phan mp JOIN sos_coordination_actions x ON x.id = mp.phoi_hop_id WHERE x.attempt_id = a.id AND x.status != 'removed' AND mp.trang_thai = 'mo')`;

/**
 * Việc chính của các lượt (lô) — MỘT câu + lô điểm cho mô tả lập sẵn (chỉ lượt chưa có mô tả sửa tay). Lượt không phải SOS Mock (không việc phối hợp) bị bỏ.
 * `p` (tuỳ chọn): cờ `coTheSua` (GVCN lớp em / Head — quyền quản lý Ý thức em).
 */
export function chaCuaLuot(ids: readonly number[], p?: Principal): Map<number, ChaSos> {
  const out = new Map<number, ChaSos>();
  if (!ids.length) return out;
  const homNay = demoToday();
  const rows = db().prepare(
    `SELECT a.id, a.student_id AS sid, s.full_name AS ten, ${CHI_NHANH_EM} AS cn,
            (SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.is_core = 1 AND ta.status = 'active'
                AND ta.effective_from <= ?3 AND (ta.effective_to IS NULL OR ta.effective_to >= ?3) WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC, ta.id LIMIT 1) AS gvcn,
            (SELECT MIN(x.created_at) FROM sos_coordination_actions x WHERE x.attempt_id = a.id) AS sos_luc,
            (SELECT MAX(COALESCE(x.removed_at, x.updated_at, x.created_at)) FROM sos_coordination_actions x WHERE x.attempt_id = a.id) AS con_luc,
            ${CON_MO} AS con_mo, vc.han_chon, vc.xong_luc, xu.full_name AS xong_ten, mt.noi_dung AS mo_ta, kq.noi_dung AS kq, kq.sua_luc AS kq_luc, ku.full_name AS kq_ten,
            json((SELECT json_group_array(json_object('truong', l.truong, 'cu', l.cu, 'moi', l.moi, 'nguoi', lu.full_name, 'luc', l.luc))
              FROM viec_giao_lan l LEFT JOIN users lu ON lu.id = l.boi WHERE l.loai = 'sos' AND l.ref_id = a.id)) AS lan
       FROM assessment_attempts a JOIN students s ON s.id = a.student_id
       LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id LEFT JOIN users xu ON xu.id = vc.xong_boi
       LEFT JOIN viec_mo_ta mt ON mt.loai = 'sos' AND mt.ref_id = a.id
       LEFT JOIN viec_ket_qua kq ON kq.loai = 'sos' AND kq.ref_id = a.id LEFT JOIN users ku ON ku.id = kq.sua_boi   -- CV-M2b: cùng câu, 0 câu thêm
      WHERE a.id IN (SELECT value FROM json_each(?1)) AND COALESCE(a.kind, 'mock') = 'mock'
        AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id)`,
  ).all(JSON.stringify([...new Set(ids)]), JSON.stringify(VIEC_TVV_BAO_PH), homNay) as any[];
  const tuDong = moTaSosTuDong(rows.filter((r) => r.mo_ta == null).map((r) => r.id as number));
  const nguoi = rows.map((r) => r.gvcn ?? headCua(r.cn)).filter(Boolean) as number[];
  const tenCua = new Map<number, string>(nguoi.length ? (db().prepare(`SELECT id, full_name FROM users WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify([...new Set(nguoi)])) as any[]).map((u) => [u.id, u.full_name]) : []);
  for (const r of rows) {
    const pt = (r.gvcn ?? headCua(r.cn)) as number | null;
    const md = hanSos(r.sos_luc);
    const lichSu = (JSON.parse(r.lan ?? '[]') as any[]).filter((l) => l && l.luc).sort((x, y) => String(x.luc).localeCompare(String(y.luc)));
    const trangThai = r.xong_luc ? 'xong' : r.con_mo === 0 ? 'tu_xong' : 'mo';
    if (trangThai === 'tu_xong') lichSu.push({ truong: 'tu_xong', cu: null, moi: null, nguoi: null, luc: r.con_luc ?? r.sos_luc });   // "Tự xong theo việc con" — tính khi đọc
    out.set(r.id, {
      attemptId: r.id, studentId: r.sid, ten: `SOS · ${r.ten}`, phuTrach: pt ? { id: pt, ten: tenCua.get(pt) ?? null } : null,
      han: r.han_chon ?? md, hanMacDinh: md, hanChon: r.han_chon ?? null, trangThai, xongLuc: r.xong_luc ?? null, xongBoi: r.xong_ten ?? null,
      moTa: r.mo_ta ?? tuDong.get(r.id) ?? null, moTaTuDong: r.mo_ta == null, conMo: r.con_mo, coTheSua: !!p && canManageDiscipline(p, r.sid), lichSu,
      ketQua: r.kq != null ? { noiDung: r.kq, suaBoi: r.kq_ten ?? null, suaLuc: r.kq_luc ?? null } : null,
    });
  }
  return out;
}

export function chaSua(p: Principal, attemptId: number): ChaSos {
  const c = chaCuaLuot([attemptId], p).get(attemptId);
  if (!c) throw notFound('Không tìm thấy việc chính của lần lên SOS này.');
  if (!c.coTheSua) throw forbidden('Chỉ GVCN của học viên hoặc Head sửa được việc chính.');
  return c;
}
const ghiLanSos = (id: number, truong: string, cu: string | null, moi: string | null, boi: number) =>
  db().prepare('INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?,?,?,?,?,?,?)').run('sos', id, truong, cu, moi, boi, nowIso());

/** GVCN sửa mô tả việc chính (trống = về mô tả lập sẵn). So-và-đổi: `moTaCu` khác bản đang lưu → 409. */
export function suaMoTaCha(p: Principal, attemptId: number, body: { moTa?: unknown; moTaCu?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  const moi = chuTuDo(body.moTa, 'Mô tả', 2000)?.trim() || null;
  const dangLuu = c.moTaTuDong ? null : c.moTa;
  const cu = body.moTaCu == null || body.moTaCu === '' ? null : String(body.moTaCu);
  if (!c.moTaTuDong && cu !== dangLuu) throw conflict('Mô tả vừa được người khác sửa — mở lại để xem.');
  if (moi === dangLuu) return c;
  tx(() => {
    if (moi) db().prepare(`INSERT INTO viec_mo_ta (loai, ref_id, noi_dung, sua_boi, sua_luc) VALUES ('sos', ?, ?, ?, ?)
        ON CONFLICT(loai, ref_id) DO UPDATE SET noi_dung = excluded.noi_dung, sua_boi = excluded.sua_boi, sua_luc = excluded.sua_luc`).run(attemptId, moi, p.userId, nowIso());
    else db().prepare(`DELETE FROM viec_mo_ta WHERE loai = 'sos' AND ref_id = ?`).run(attemptId);
    ghiLanSos(attemptId, 'mo_ta', dangLuu, moi, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'sos_cha.mo_ta', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, before: { moTa: dangLuu }, after: { moTa: moi } });
  });
  return chaCuaLuot([attemptId], p).get(attemptId)!;
}

/** GVCN bấm hạn việc chính để gia hạn (`han` null = về mặc định) — KHÔNG dời hạn việc con. So-và-đổi theo `hanCu`. */
export function suaHanCha(p: Principal, attemptId: number, body: { han?: unknown; hanCu?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  const han = body.han == null || body.han === '' ? null : String(body.han);
  if (han !== null && !isIsoDate(han)) throw badRequest('Hạn không hợp lệ (YYYY-MM-DD).');
  const hanCu = body.hanCu == null || body.hanCu === '' ? null : String(body.hanCu);
  if (hanCu !== c.hanChon) throw conflict('Hạn vừa được người khác sửa — mở lại để xem.');
  if (han === c.hanChon) return c;
  tx(() => {
    db().prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon) VALUES (?, ?) ON CONFLICT(attempt_id) DO UPDATE SET han_chon = excluded.han_chon`).run(attemptId, han);
    ghiLanSos(attemptId, 'han', c.han, han ?? c.hanMacDinh, p.userId);
    writeAudit({ actorUserId: p.userId, action: 'sos_cha.han', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, before: { han: c.han }, after: { han: han ?? c.hanMacDinh } });
  });
  return chaCuaLuot([attemptId], p).get(attemptId)!;
}

/** GVCN bấm Hoàn thành việc chính bất cứ lúc nào (việc con còn mở giữ nguyên — N86) · `hoanTac` = mở lại. */
export function hoanThanhCha(p: Principal, attemptId: number, body: { hoanTac?: unknown }): ChaSos {
  const c = chaSua(p, attemptId);
  const lai = body.hoanTac === true;
  if (lai ? c.trangThai !== 'xong' : c.trangThai === 'xong') throw conflict(lai ? 'Việc chính chưa Hoàn thành — không có gì để hoàn tác.' : 'Việc chính đã Hoàn thành.');
  tx(() => {
    db().prepare(`INSERT INTO viec_sos_cha (attempt_id, xong_luc, xong_boi) VALUES (?1, ?2, ?3) ON CONFLICT(attempt_id) DO UPDATE SET xong_luc = ?2, xong_boi = ?3`)
      .run(attemptId, lai ? null : nowIso(), lai ? null : p.userId);
    ghiLanSos(attemptId, lai ? 'mo_lai' : 'xong', null, lai ? null : String(c.conMo), p.userId);
    writeAudit({ actorUserId: p.userId, action: lai ? 'sos_cha.mo_lai' : 'sos_cha.xong', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: c.ten, after: { conMo: c.conMo } });
  });
  return chaCuaLuot([attemptId], p).get(attemptId)!;
}

/**
 * Dòng Công việc "SOS · {HV}" (nhóm Phối hợp SOS, khoá `sos_cha:{lượt}`) — MỘT câu cho tập lớp, KHÔNG lô điểm (mô tả chỉ đọc khi mở). Chỉ lượt mà việc chính còn mở
 * (chưa Hoàn thành, còn việc con mở) và người phụ trách (GVCN) KHÔNG còn việc con nào của mình (việc GVCN chờ chưa giao ai) — có việc con thì chính dòng việc con là
 * việc của họ, không cộng thêm dòng việc chính (N91: không nhân đôi nghĩa vụ / chuông). Không vào sổ nghĩa vụ (việc con đã tính).
 */
export function dongChaCongViec(classIds: readonly number[]): { attemptId: number; studentId: number; ten: string; classId: number; han: string | null; conMo: number }[] {
  if (!classIds.length) return [];
  return (db().prepare(
    `SELECT a.id, a.student_id AS sid, s.full_name AS ten, e.class_id, vc.han_chon, (SELECT MIN(x.created_at) FROM sos_coordination_actions x WHERE x.attempt_id = a.id) AS sos_luc, ${CON_MO} AS con_mo
       FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.archived_at IS NULL
       JOIN enrollments e ON e.student_id = a.student_id AND e.status = 'active' AND e.class_id IN (SELECT value FROM json_each(?1))
       LEFT JOIN viec_sos_cha vc ON vc.attempt_id = a.id
      WHERE COALESCE(a.kind, 'mock') = 'mock' AND a.status != 'cancelled' AND vc.xong_luc IS NULL
        AND EXISTS (SELECT 1 FROM sos_coordination_actions x WHERE x.attempt_id = a.id) AND NOT ${LUOT_SAU_THI_SQL('a')}
        AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions g WHERE g.attempt_id = a.id AND g.status = 'pending' AND g.phu_trach_id IS NULL
          AND g.kind NOT IN (SELECT value FROM json_each(?2)))
      GROUP BY a.id`,   // một lượt một dòng (HV hai ghi danh đang học trong tập lớp)
  ).all(JSON.stringify([...new Set(classIds)]), JSON.stringify(VIEC_TVV_BAO_PH)) as any[])
    .filter((r) => r.con_mo > 0)
    .map((r) => ({ attemptId: r.id, studentId: r.sid, ten: r.ten, classId: r.class_id, conMo: r.con_mo,
      han: r.han_chon ?? hanSos(r.sos_luc) }));
}
