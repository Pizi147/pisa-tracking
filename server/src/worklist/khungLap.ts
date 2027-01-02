/**
 * Đợt 98 (N640): VIỆC LẶP có khung riêng. Khung giữ lịch + nội dung mẫu (`khung_lap`, `khung_lap_viec`…); tới giờ máy chép khung thành việc thật. Sửa việc chỉ đổi việc đó;
 * sửa khung áp từ lần tới. Lịch, hạn: `shared/domain/khungLap.ts`.
 * Quyền: sửa, tạm dừng, tiếp tục, xoá = người giao (người tạo khung) hoặc lãnh đạo chi nhánh của việc, như Dừng lặp trước đây. Xem = thêm người có trong khung, người xem được việc nó sinh ra.
 */
import { DS_JSON, chenNhieuDong, db, docTruoc, ghiGop, laTrungKhoa, tx } from '../db.ts';
import { demoToday, gioNay } from '../demoConfig.ts';
import type { Principal } from '../permissions.ts';
import { TEP_SQL, shape, type AttachmentRow, type OwnerAccess } from '../platform/attachments.ts';
import { notifyLo, writeAudit } from '../platform/audit.ts';
import { BoChup, ghiThungRac } from '../platform/thungRac.ts';
import { addDays, badRequest, chuTuDo, conflict, forbidden, isIsoDate, loi, notFound, nowIso, padCode } from '../util.ts';
import { BUOC_GIO_LAP, GIO_LAP_MAC_DINH, TRAN_CHU_DAI, cacLan, hanCuaLan, hanTruocBatDau, lanGanNhat, lanKe, lapDay, type HanLap, type LichLap } from '../../../shared/domain/index.ts';
import { baoTheoDoi } from './giaoViec.ts';
import { docGio, hanTin } from './hanGio.ts';
import { CN_EM, CON_LAM, HOAT_DONG_O, laTuGiao } from './hieuLuc.ts';
import { chaConMo, coQuyenViec, docHangMuc, docLap, docLienQuan, docTheoDoi, kiemNguoiVh, laNguoiGiaoVh, nextCode, nhomChoViec, TRAN_VIEC_CON_GOP, xemDuocDongViec } from './mgmttasks.ts';

/** Lịch của hàm định kỳ `netlify/functions/viec-lap.ts` — đổi thì sửa cả `netlify.toml` (phép kiểm so hai chỗ). */
export const LICH_VIEC_LAP = '*/15 * * * *';

/** Ngày giờ Việt Nam lúc này "YYYY-MM-DD HH:MM" (đang đặt ngày demo thì 00:00 của ngày đó). */
export const bayGio = (): string => `${demoToday()} ${gioNay()}`;
const lichCua = (k: any): LichLap => ({ kieu: k.kieu, ngay: String(k.ngay).split(',').map(Number), batDau: k.bat_dau, gio: k.gio });
const hanCua = (v: any): HanLap | null => (v.han_so == null ? null : { so: v.han_so, dv: v.han_dv, gio: v.han_gio ?? null });
/** Lần kế SAU lúc này; ngày đã hiện một lần rồi thì không hiện lại. */
const lanSau = (k: any, l = lichCua(k)): string | null => cacLan(l, { tuNgay: demoToday(), sau: bayGio(), boNgay: k.lan_cuoi?.slice(0, 10) })[0] ?? null;

// ---------------------------------------------------------------- kiểm dữ liệu gửi lên

/** Lịch gửi lên; không gửi ngày bắt đầu, giờ thì hôm nay, 07:00 (`cu` = lịch đang có). */
export function docLich(v: any, cu?: LichLap): LichLap {
  if (!v || typeof v !== 'object') throw badRequest('Chọn lịch lặp.');
  const l = docLap(v.kieu === undefined && cu ? { kieu: cu.kieu, ngay: cu.ngay } : v);
  if (!l) throw badRequest('Chọn lịch lặp.');
  const batDau = v?.batDau ?? cu?.batDau ?? demoToday(), gio = docGio(v?.gio ?? cu?.gio ?? GIO_LAP_MAC_DINH);
  if (typeof batDau !== 'string' || !isIsoDate(batDau) || addDays(batDau, 0) !== batDau) throw badRequest('Ngày bắt đầu không hợp lệ.');
  if (!gio || Number(gio.slice(3)) % BUOC_GIO_LAP) throw badRequest('Giờ chẵn 15 phút, ví dụ 08:15');
  return { ...l, batDau, gio };
}
export function docHan(v: any, gioBatDau: string): HanLap {
  const so = typeof v?.so === 'number' ? v.so : NaN, dv = v?.dv;
  if (!(so >= 0 && so <= 999) || (dv !== 'gio' && dv !== 'ngay') || (dv === 'ngay' && !Number.isInteger(so))) throw badRequest('Gõ số giờ hoặc số ngày');
  const h: HanLap = { so, dv, gio: dv === 'ngay' ? docGio(v.gio) : null };
  if (hanTruocBatDau(h, gioBatDau)) throw badRequest('Hạn phải sau giờ bắt đầu');
  return h;
}

export type NoiDung = { title: string; note: string | null; assigneeUserId: number | null; assigneeName: string | null; theoDoi: { id: number; nguon: string }[]; han: HanLap | null; khan: boolean;
  classId: number | null; studentIds: number[]; /** Dòng tệp chép từ việc nguồn (Nhân bản), đã kiểm quyền. */ tep: any[] };

/** Nội dung một việc của khung, kiểm như `taoViecVh`. Chỉ trả ô có gửi; `cu` = việc đang có (sửa), không có = việc con mới. */
function docViec(p: Principal, b: any, cn: number | null, gio: string, cu?: NoiDung): Partial<NoiDung> {
  if (!b || typeof b !== 'object') throw badRequest('Việc con không hợp lệ.');
  const r: Partial<NoiDung> = {};
  if (b.title !== undefined || !cu) {
    r.title = chuTuDo(b.title, 'Tên công việc', 200) ?? '';
    if (!r.title) throw badRequest('Công việc phải có tên.');
  }
  if (b.note !== undefined) r.note = chuTuDo(b.note, 'Mô tả việc', TRAN_CHU_DAI, cu?.note);
  if (b.assigneeUserId !== undefined && (b.assigneeUserId || cu) && b.assigneeUserId !== cu?.assigneeUserId) {
    if (!b.assigneeUserId) throw badRequest('Chọn người nhận việc.');
    kiemNguoiVh('Người phụ trách', b.assigneeUserId, cn);
    r.assigneeUserId = b.assigneeUserId; r.assigneeName = null;
  }
  if (b.theoDoiIds !== undefined) {
    const giu = cu?.theoDoi ?? [];
    r.theoDoi = docTheoDoi(b.theoDoiIds, cn, giu.map((x) => x.id))!.map((id) => giu.find((x) => x.id === id) ?? { id, nguon: 'tay' });
  }
  if (b.han !== undefined && (b.han || cu)) r.han = docHan(b.han, gio);
  if (b.khan !== undefined) r.khan = b.khan === true;
  if (b.classId !== undefined || b.studentIds !== undefined) {
    const lq = docLienQuan(p, b.classId !== undefined ? b.classId : cu?.classId ?? null, b.studentIds ?? [], cn, cu && { classId: cu.classId, studentIds: cu.studentIds })!;
    r.classId = lq.classId; r.studentIds = lq.studentIds;
  }
  return r;
}

// ---------------------------------------------------------------- ghi dòng của khung

const COT_VIEC = (n: NoiDung) => [n.title, n.note, n.assigneeUserId, n.assigneeName, n.han?.so ?? null, n.han?.dv ?? null, n.han?.gio ?? null, n.khan ? 1 : 0, n.classId];
function ghiNguoiHv(viecId: number, n: Partial<NoiDung>): void {
  for (const [bang, ds] of [['khung_lap_nguoi (viec_id, user_id, nguon)', n.theoDoi?.map((x) => [viecId, x.id, x.nguon])], ['khung_lap_hv (viec_id, student_id)', n.studentIds?.map((s) => [viecId, s])]] as const) {
    if (!ds) continue;
    db().prepare(`DELETE FROM ${bang.split(' ')[0]} WHERE viec_id = ?`).run(viecId);
    chenNhieuDong(`INSERT INTO ${bang}`, ds);
  }
}
function themViec(khungId: number, n: NoiDung, chinh: boolean, boi: number): number {
  const id = Number(db().prepare(`INSERT INTO khung_lap_viec (title, note, assignee_user_id, assignee_name, han_so, han_dv, han_gio, khan, class_id, khung_id, chinh) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(...COT_VIEC(n), khungId, chinh ? 1 : 0).lastInsertRowid);
  ghiNguoiHv(id, n);
  chenNhieuDong('INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi)',
    n.tep.map((r) => ['khung_viec', id, r.kind, r.url, r.display_name, r.mime_type, r.size_bytes, boi, nowIso(), r.khoi ?? null]));
  return id;
}

/**
 * Tạo khung từ nội dung việc chính `taoViecVh` đã kiểm đủ quyền, người, lớp, HV (`chinh`) + các việc con gửi kèm (kiểm ở đây). Lần đầu = ngày khớp lịch đầu tiên từ ngày bắt đầu,
 * kể cả hôm nay đã qua giờ. Gửi lại cùng khoá thì trả khung đã có.
 */
export function taoKhung(p: Principal, o: { lich: LichLap; cn: number | null; hangMuc: string | null; groupId: number | null; parentTaskId?: number | null; chaLoai?: string | null; chaId?: number | null;
  khoa: string | null; chinh: NoiDung; con: any[]; /** Dòng tệp đã kiểm quyền, theo id. */ tep: Map<number, any> }): number {
  const { lich, chinh } = o;
  const dsCon = o.con.map((c): NoiDung => {
    const l = c?.lap ? docLap(c.lap) : null;
    if (l && (l.kieu !== lich.kieu || l.ngay.join() !== lich.ngay.join())) throw badRequest('Việc con của việc lặp đi theo lịch của việc chính.');
    /* Không chọn người, hạn thì theo việc chính (N273 c16). */
    return { note: null, assigneeUserId: chinh.assigneeUserId, assigneeName: chinh.assigneeUserId ? null : chinh.assigneeName, theoDoi: [], han: chinh.han, khan: false, classId: null, studentIds: [],
      ...docViec(p, c, o.cn, lich.gio), tep: ((c.tepTu as number[] | undefined) ?? []).flatMap((id) => o.tep.get(id) ?? []) } as NoiDung;
  });
  const cu = () => (o.khoa ? (db().prepare('SELECT id FROM khung_lap WHERE tao_boi = ? AND idempotency_key = ? /* mot */').get(p.userId, o.khoa) as any)?.id as number | undefined : undefined);
  try {
    return tx(() => {
      const co = cu();
      if (co) return co;
      const id = Number(db().prepare(`INSERT INTO khung_lap (kieu, ngay, bat_dau, gio, lan_toi, branch_id, hang_muc, group_id, parent_task_id, cha_loai, cha_id, tao_boi, tao_luc, idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
        .run(lich.kieu, lich.ngay.join(','), lich.batDau, lich.gio, cacLan(lich, { tuNgay: demoToday() })[0], o.cn, o.hangMuc, o.groupId, o.parentTaskId ?? null, o.chaLoai ?? null, o.chaId ?? null,
          p.userId, nowIso(), o.khoa).lastInsertRowid);
      themViec(id, chinh, true, p.userId);
      for (const c of dsCon) themViec(id, { ...c, theoDoi: [{ id: p.userId, nguon: 'tay' }, ...c.theoDoi.filter((x) => x.id !== p.userId)] }, false, p.userId);
      writeAudit({ actorUserId: p.userId, action: 'viec_lap.tao', entityType: 'khung_lap', entityId: id, entityLabel: chinh.title });
      return id;
    });
  } catch (e) {
    const co = laTrungKhoa(e) ? cu() : undefined;   // hai lần gửi cùng lúc
    if (co) return co;
    throw e;
  }
}

// ---------------------------------------------------------------- sinh việc

/** Người đang bấm Giao việc + người đã có tin của lần giao này. */
type NguoiGiao = { boi: number; daBao: Set<number> };
/**
 * SINH VIỆC của mọi khung đã tới giờ (`lan_toi` ≤ `luc`), mỗi khung một giao dịch: dời mốc + chép khung thành việc thật. Hàm định kỳ gọi 15 phút một lượt, hàm đêm gọi lại làm lưới đỡ,
 * Giao việc và sửa khung gọi cho một khung. Chạy lại, chạy chồng nhau không trùng: câu dời mốc chỉ ăn khi mốc và bản khung còn y lúc đọc; thêm khoá (khung, ngày).
 *   - Lỡ nhiều lần: chỉ sinh lần gần nhất. Chuỗi dày (từ hai lần mỗi tuần) còn việc mở: bỏ lần đó, chỉ dời mốc (N226 ⑤).
 *   - Người nhận đã nghỉ → người giao; cả hai đã nghỉ → khung tự tạm dừng. Việc con không còn ai: Chưa giao.
 *   - Việc con tự lặp dưới việc không lặp: việc chính đã khép hoặc quá hạn thì bỏ lần đó.
 *   - Mỗi lần, mỗi người nhận một tin. Lần đầu sinh ngay lúc bấm Giao việc (`giao`): tin như giao việc thường.
 * Không có gì tới giờ: một câu đọc. Số câu mỗi khung không theo số việc con. Một khung lỗi không chặn khung khác (mốc giữ nguyên, lượt sau làm lại).
 */
export function sinhViecLap(luc = bayGio(), chi?: { id: number; giao?: NguoiGiao }): { toi: number; tao: number; loi: number } {
  const ks = db().prepare(`SELECT k.*, EXISTS (SELECT 1 FROM tasks t WHERE t.khung_id = k.id AND t.progress NOT IN ('done','stopped')) AS con_mo FROM khung_lap k WHERE k.lan_toi <= ?${chi ? ' AND k.id = ?' : ''} ORDER BY k.lan_toi, k.id`)
    .all(luc, ...(chi ? [chi.id] : [])) as any[];
  if (!ks.length) return { toi: 0, tao: 0, loi: 0 };
  const viec = db().prepare(`SELECT v.*, (SELECT full_name FROM users WHERE id = v.assignee_user_id) AS ten_nhan, ${CON_LAM('v.assignee_user_id')} AS con_lam, ${CON_LAM('k.tao_boi')} AS giao_con,
        (SELECT c.id FROM classes c WHERE c.id = v.class_id AND c.status = 'active' AND (k.branch_id IS NULL OR c.branch_id = k.branch_id)) AS lop,
        EXISTS (SELECT 1 FROM khung_lap_hv h WHERE h.viec_id = v.id) AS co_hv, EXISTS (SELECT 1 FROM attachments a WHERE a.owner_type = 'khung_viec' AND a.owner_id = v.id) AS co_tep
      FROM khung_lap_viec v JOIN khung_lap k ON k.id = v.khung_id WHERE v.bo_luc IS NULL AND v.khung_id IN (${DS_JSON}) ORDER BY v.chinh DESC, v.id`).all(JSON.stringify(ks.map((k) => k.id))) as any[];
  let tao = 0, hong = 0;
  for (const k of ks) {
    try { if (ghiGop(() => tx(() => sinhMot(k, viec.filter((v) => v.khung_id === k.id), luc, k.lan_cuoi ? undefined : chi?.giao)))) tao += 1; } catch (e) {
      if (chi) throw e;   // người đang bấm phải thấy lỗi
      hong += 1;
      console.error('[viec-lap] không sinh được việc của khung', k.id, k.lan_toi, e);
    }
  }
  return { toi: ks.length, tao, loi: hong };
}

/** Web gửi xong tệp vào khung vừa tạo: lần đầu đã tới giờ thì cho việc hiện ra. Không gọi được thì lượt định kỳ làm. */
export function hienNgay(p: Principal, id: number): { viecId: number | null } {
  canSua(p, docKhung(id));
  sinhViecLap(bayGio(), { id, giao: { boi: p.userId, daBao: new Set() } });
  return { viecId: (db().prepare('SELECT id FROM tasks WHERE khung_id = ? ORDER BY id DESC LIMIT 1').get(id) as any)?.id ?? null };
}

/** TRONG tx: một lần của một khung. Trả có sinh việc không. */
function sinhMot(k: any, viec: any[], luc: string, giao?: NguoiGiao): boolean {
  const conn = db(), lich = lichCua(k), lan = lanGanNhat(lich, k.lan_toi, luc), ky = lan.slice(0, 10), gioTao = nowIso();
  const [chinh, ...con] = viec;
  if (!chinh?.chinh) throw new Error('khung không có việc chính');
  /** Người nhận: người trong khung → (đã nghỉ) người giao → không ai. */
  const nhan = (v: any): number | null => (v.assignee_user_id ? (v.con_lam ? v.assignee_user_id : v.giao_con ? k.tao_boi : null) : null);
  const matNguoi = !!chinh.assignee_user_id && !nhan(chinh);
  const bo = (lapDay(lich) && k.con_mo) || ((k.parent_task_id || k.cha_loai) && !chaConMo(k, ky));
  const doi = conn.prepare('UPDATE khung_lap SET lan_toi = ?, lan_cuoi = COALESCE(?, lan_cuoi), dung_luc = ?, dung_lan = NULL WHERE id = ? AND lan_toi = ? AND ban = ?')
    .run(matNguoi ? null : lanKe(lich, lan), bo || matNguoi ? null : lan, matNguoi ? gioTao : null, k.id, k.lan_toi, k.ban);
  if (!doi.changes) return false;   // lượt khác vừa làm, hoặc khung vừa đổi: lượt sau đọc lại
  if (matNguoi) {
    writeAudit({ actorUserId: null, action: 'viec_lap.dung', entityType: 'khung_lap', entityId: k.id, entityLabel: chinh.title, after: { tuDong: 'mat_vai' } });
    return false;
  }
  if (bo) return false;

  const ma0 = nextCode(conn), so0 = Number(ma0.slice(3));
  const dong = viec.map((v, i) => {
    const h = hanCua(v), han = h && hanCuaLan(lich, h, lan), uid = nhan(v);
    return { v, ma: i ? padCode('CV', so0 + i, 4) : ma0, han, uid, ten: v.assignee_user_id ? null : v.assignee_name ?? null };
  });
  const chen = (ds: typeof dong, cha: number | null) => chenNhieuDong(`INSERT INTO tasks (code, title, kind, task_type, group_id, parent_task_id, branch_id, assignee_user_id, assignee_name, due_date, progress, note,
      source_type, created_by, created_at, khung_id, lap_ky, hang_muc, class_id, cha_loai, cha_id)`,
    ds.map((d) => [d.ma, d.v.title, 'branch_ops', 'long_term', k.group_id, cha, k.branch_id, d.uid, d.ten, d.han?.ngay ?? null, 'not_started', d.v.note,
      'lap', k.tao_boi, gioTao, d.v.chinh ? k.id : null, ky, d.v.chinh ? k.hang_muc : null, d.v.lop, d.v.chinh ? k.cha_loai : null, d.v.chinh ? k.cha_id : null]));
  const idCua = (ds: typeof dong) => new Map((conn.prepare(`SELECT id, code FROM tasks WHERE code IN (${DS_JSON}) /* mot */`).all(JSON.stringify(ds.map((d) => d.ma))) as any[]).map((r) => [r.code as string, r.id as number]));
  chen([dong[0]], k.parent_task_id ?? null);
  const id = idCua([dong[0]]);
  if (con.length) { chen(dong.slice(1), id.get(ma0)!); for (const [m, x] of idCua(dong.slice(1))) id.set(m, x); }

  /* Việc mẫu → việc thật: mỗi bảng đi kèm một câu cho cả lô. */
  const anh = JSON.stringify(dong.map((d) => [d.v.id, id.get(d.ma), d.uid, d.v.lop])), CAP = `json_each(?1) j`, MAU = `j.value ->> 0`, THAT = `j.value ->> 1`;
  conn.prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT 'van_hanh', ${THAT}, n.user_id, n.nguon, ?2, ?3 FROM ${CAP} JOIN khung_lap_nguoi n ON n.viec_id = ${MAU}
      WHERE n.user_id IS NOT j.value ->> 2 AND CASE n.nguon WHEN 'tay' THEN ${CON_LAM('n.user_id')} ELSE ${HOAT_DONG_O('n.user_id', '?4')} END ON CONFLICT(loai, ref_id, user_id) DO NOTHING`)
    .run(anh, k.tao_boi, gioTao, k.branch_id);
  const coGio = dong.filter((d) => d.han?.gio);
  chenNhieuDong('INSERT INTO viec_han_gio (loai, ref_id, ngay, gio, boi, luc)', coGio.map((d) => ['van_hanh', id.get(d.ma), d.han!.ngay, d.han!.gio, k.tao_boi, gioTao]),
    ' ON CONFLICT(loai, ref_id) DO UPDATE SET ngay = excluded.ngay, gio = excluded.gio, boi = excluded.boi, luc = excluded.luc');
  chenNhieuDong('INSERT INTO viec_khan (loai, ref_id, boi, luc)', dong.filter((d) => d.v.khan).map((d) => ['van_hanh', id.get(d.ma), k.tao_boi, gioTao]), ' ON CONFLICT(loai, ref_id) DO NOTHING');
  /* HV còn ở chi nhánh của việc và còn học lớp đã chọn (như `hvHopLe`). */
  if (dong.some((d) => d.v.co_hv)) conn.prepare(`INSERT OR IGNORE INTO task_students (task_id, student_id, created_at) SELECT ${THAT}, h.student_id, ?2 FROM ${CAP} JOIN khung_lap_hv h ON h.viec_id = ${MAU}
      WHERE (?3 IS NULL OR ${CN_EM('h.student_id')} = ?3) AND (j.value ->> 3 IS NULL OR EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = h.student_id AND e.class_id = j.value ->> 3 AND e.status = 'active'))`)
    .run(anh, gioTao, k.branch_id);
  if (dong.some((d) => d.v.co_tep)) conn.prepare(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi)
      SELECT 'task', ${THAT}, a.kind, a.url, a.display_name, a.mime_type, a.size_bytes, a.uploaded_by, ?2, a.khoi FROM ${CAP} JOIN attachments a ON a.owner_type = 'khung_viec' AND a.owner_id = ${MAU} ORDER BY a.id`).run(anh, gioTao);
  const tin = new Map<number, (typeof dong)[number]>();
  for (const d of dong) if (d.uid && !giao && !tin.has(d.uid)) tin.set(d.uid, d);
  if (giao) for (const d of dong) if (d.uid) for (const u of baoTheoDoi('van_hanh', id.get(d.ma)!, giao.boi, { suKien: 'giao', tay: true, nhan: 'Việc mới', tieuDe: d.v.title, khoa: 1, boQua: [...giao.daBao],
    chiTiet: `Được giao cho ${d.v.ten_nhan} · hạn ${d.han ? hanTin(d.han.ngay, d.han.gio) : 'không hạn'}` })) giao.daBao.add(u);
  notifyLo([...tin].map(([u, d]) => ({ nhom: 'viec' as const, userId: u, kind: 'giao_viec', title: `Việc lặp lại · ${d.v.title}`, body: d.han ? `Hạn ${hanTin(d.han.ngay, d.han.gio)}` : null,
    dedupKey: `vh:lap:${id.get(d.ma)}`, duong: `/cong-viec?viec=mgmt:${id.get(d.ma)}`, han: d.han?.ngay ?? null })));
  writeAudit({ actorUserId: null, action: 'mgmt_task.lap', entityType: 'task', entityId: id.get(ma0)!, entityLabel: chinh.title, after: { khung: k.id, ky } });
  return true;
}

// ---------------------------------------------------------------- quyền, đọc

const docKhung = (id: number): any => {
  const k = db().prepare(`SELECT k.*, v.id AS viec_id, v.title, v.assignee_user_id, NULL AS tuyen_loai, k.tao_boi AS created_by FROM khung_lap k JOIN khung_lap_viec v ON v.khung_id = k.id AND v.chinh = 1 WHERE k.id = ?`).get(id);
  if (!k) throw notFound('Không tìm thấy việc lặp, có thể đã bị xoá.');
  return k;
};
/** Khung của việc tự giao (N226, N637): lãnh đạo sửa được khi có tên ở Theo dõi của khung. `td`: nơi gọi đã đọc (khung nằm ở Đã xoá). */
export const suaDuocKhung = (p: Principal, k: any, td?: boolean): boolean => laNguoiGiaoVh(p, k) || coQuyenViec(p, k, laTuGiao(k)
  && (td ?? !!db().prepare('SELECT 1 FROM khung_lap_nguoi n JOIN khung_lap_viec v ON v.id = n.viec_id WHERE v.khung_id = ? AND v.chinh = 1 AND n.user_id = ? LIMIT 1').get(k.id, p.userId)));
const canSua = (p: Principal, k: any): void => { if (!suaDuocKhung(p, k)) throw forbidden('Chỉ người giao, Head, Quản trị hoặc CX của chi nhánh sửa được việc lặp.'); };
/** Người có tên trong khung, hoặc xem được một việc khung đã sinh (`viecId` = việc đang mở; không nói việc nào thì việc gần nhất). */
function xemDuocKhung(p: Principal, k: any, viecId?: number | null): boolean {
  if (suaDuocKhung(p, k)) return true;
  if (db().prepare(`SELECT 1 FROM khung_lap_viec v WHERE v.khung_id = ?1 AND v.bo_luc IS NULL AND (v.assignee_user_id = ?2 OR EXISTS (SELECT 1 FROM khung_lap_nguoi n WHERE n.viec_id = v.id AND n.user_id = ?2)) LIMIT 1`).get(k.id, p.userId)) return true;
  const t = db().prepare(`SELECT * FROM tasks WHERE khung_id = ?${viecId ? ' AND id = ?' : ' ORDER BY id DESC LIMIT 1'}`).get(k.id, ...(viecId ? [viecId] : [])) as any;
  return !!t && xemDuocDongViec(p, t);
}
/** Tệp của việc trong khung (`owner_type` 'khung_viec'): xem như xem khung, thêm / gỡ như sửa khung. */
export function khungViecOwnerAccess(viecId: number): OwnerAccess {
  const v = db().prepare('SELECT khung_id FROM khung_lap_viec WHERE id = ?').get(viecId) as any;
  if (!v) throw notFound('Không tìm thấy việc lặp, có thể đã bị xoá.');
  const k = docKhung(v.khung_id);
  return { requireView: (p) => { if (!xemDuocKhung(p, k)) throw forbidden('Việc này ngoài phạm vi của bạn.'); }, requireEdit: (p) => canSua(p, k) };
}

/** Phần lặp của một việc thật (panel việc): lịch, lần tới, còn lặp không. Khung đã xoá → null. */
export function lapCuaViec(p: Principal, t: any): (LichLap & { khungId: number; lanToi: string | null; dung: boolean; ky: string | null; canSua: boolean }) | null {
  const k = t.khung_id ? db().prepare(`SELECT k.*, k.tao_boi AS created_by, v.assignee_user_id FROM khung_lap k JOIN khung_lap_viec v ON v.khung_id = k.id AND v.chinh = 1 WHERE k.id = ?`).get(t.khung_id) as any : null;
  return k ? { ...lichCua(k), khungId: k.id, lanToi: k.lan_toi, dung: !!k.dung_luc, ky: t.lap_ky ?? null, canSua: suaDuocKhung(p, k) } : null;
}

type Nguoi = { id: number; ten: string; nghi: boolean };
export type ViecKhung = { id: number; chinh: boolean; title: string; note: string | null; nguoi: Nguoi | null; tenNgoai: string | null; theoDoi: (Nguoi & { nguon: string })[]; han: HanLap | null; khan: boolean;
  lop: { id: number; ma: string } | null; hv: { id: number; ten: string }[]; tep: AttachmentRow[] };
/** Việc của khung (kể cả việc con đã bỏ, `bo` = true) + người, HV, tệp: bốn câu, không theo số việc con. */
function docViecKhung(khungId: number): (ViecKhung & { bo: boolean })[] {
  const c = db(), CUA = 'SELECT id FROM khung_lap_viec WHERE khung_id = ?';
  const dV = () => c.prepare(`SELECT v.*, u.full_name AS ten, ${CON_LAM('v.assignee_user_id')} AS con_lam, l.code AS lop_ma FROM khung_lap_viec v LEFT JOIN users u ON u.id = v.assignee_user_id
      LEFT JOIN classes l ON l.id = v.class_id WHERE v.khung_id = ? ORDER BY v.chinh DESC, v.id`).all(khungId) as any[];
  const dN = () => c.prepare(`SELECT n.viec_id, n.user_id AS id, n.nguon, u.full_name AS ten, ${CON_LAM('n.user_id')} AS con_lam FROM khung_lap_nguoi n JOIN users u ON u.id = n.user_id WHERE n.viec_id IN (${CUA}) ORDER BY n.rowid`).all(khungId) as any[];
  const dH = () => c.prepare(`SELECT h.viec_id, s.id, s.full_name AS ten FROM khung_lap_hv h JOIN students s ON s.id = h.student_id WHERE h.viec_id IN (${CUA}) ORDER BY s.full_name, s.id`).all(khungId) as any[];
  const dT = () => c.prepare(`${TEP_SQL} WHERE a.owner_type = 'khung_viec' AND a.owner_id IN (${CUA}) ORDER BY a.id`).all(khungId) as any[];
  docTruoc([dV, dN, dH, dT]);
  const n = dN(), h = dH(), t = dT();
  return dV().map((v) => ({
    id: v.id, chinh: !!v.chinh, bo: !!v.bo_luc, title: v.title, note: v.note, nguoi: v.assignee_user_id ? { id: v.assignee_user_id, ten: v.ten, nghi: !v.con_lam } : null, tenNgoai: v.assignee_name,
    theoDoi: n.filter((x) => x.viec_id === v.id).map((x) => ({ id: x.id, ten: x.ten, nghi: !x.con_lam, nguon: x.nguon })), han: hanCua(v), khan: !!v.khan, lop: v.class_id ? { id: v.class_id, ma: v.lop_ma } : null,
    hv: h.filter((x) => x.viec_id === v.id).map((x) => ({ id: x.id, ten: x.ten })), tep: t.filter((x) => x.owner_id === v.id).map(shape),
  }));
}
const noiDungCua = (v: ViecKhung): NoiDung => ({ title: v.title, note: v.note, assigneeUserId: v.nguoi?.id ?? null, assigneeName: v.tenNgoai, theoDoi: v.theoDoi.map((x) => ({ id: x.id, nguon: x.nguon })), han: v.han,
  khan: v.khan, classId: v.lop?.id ?? null, studentIds: v.hv.map((x) => x.id), tep: [] });

/** Một dòng lịch sử của khung: `viec` = tên việc con khi đổi ở việc con · `cu` / `moi` theo ô (tên người, tên lớp, chữ; hạn "3:ngay:17:00"; lịch "tuan:1,3"). */
export type DoiKhung = { viec?: string; truong: string; cu: string | null; moi: string | null };
export function chiTietKhung(p: Principal, id: number, viecId?: number | null) {
  const k = docKhung(id);
  if (!xemDuocKhung(p, k, viecId)) throw forbidden('Việc này ngoài phạm vi của bạn.');
  const phu = db().prepare(`SELECT (SELECT full_name FROM users WHERE id = k.tao_boi) AS giao, (SELECT full_name FROM users WHERE id = k.dung_boi) AS dung, g.ten AS nhom, t.title AS cha
      FROM khung_lap k LEFT JOIN task_groups g ON g.id = k.group_id LEFT JOIN tasks t ON t.id = k.parent_task_id WHERE k.id = ?`).get(id) as any;
  const ls = db().prepare(`SELECT a.action, a.after_json, a.created_at AS luc, u.full_name AS nguoi FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id WHERE a.entity_type = 'khung_lap' AND a.entity_id = ? ORDER BY a.id DESC LIMIT 200`).all(id) as any[];
  const viec = docViecKhung(id).filter((v) => !v.bo).map(({ bo: _, ...v }) => v);
  return {
    id, ban: k.ban as number, lich: lichCua(k), lanToi: k.lan_toi as string | null, lanCuoi: k.lan_cuoi as string | null, dung: k.dung_luc ? { luc: k.dung_luc as string, boi: phu.dung as string | null } : null,
    branchId: k.branch_id as number | null, hangMuc: k.hang_muc as string | null, nhom: k.group_id ? { id: k.group_id as number, ten: phu.nhom as string } : null,
    cha: k.parent_task_id ? { id: k.parent_task_id as number, ten: phu.cha as string } : null, giao: { id: k.tao_boi as number, ten: phu.giao as string }, canSua: suaDuocKhung(p, k), viec,
    lichSu: ls.map((x) => { const a = JSON.parse(x.after_json ?? '{}'); return { luc: x.luc as string, nguoi: x.nguoi as string | null, viec: String(x.action).split('.')[1], tuDong: !!a.tuDong, doi: (a.doi ?? []) as DoiKhung[] }; }),
  };
}
export type ChiTietKhung = ReturnType<typeof chiTietKhung>;

/** Mục "Việc lặp": chỉ việc lặp do CHÍNH người xem tạo, mỗi việc lặp một dòng (chủ SP 02/01/2027). Một câu. */
export function dsKhung(p: Principal) {
  return { rows: (db().prepare(`SELECT k.*, v.title, v.khan, v.han_so, v.han_dv, v.han_gio, COALESCE(u.full_name, v.assignee_name) AS nguoi, v.assignee_user_id AS nguoi_id, v.assignee_user_id IS NOT NULL AND NOT ${CON_LAM('v.assignee_user_id')} AS nghi, c.code AS lop, g.ten AS nhom, t.title AS cha,
        (SELECT COUNT(*) FROM khung_lap_viec x WHERE x.khung_id = k.id AND x.chinh = 0 AND x.bo_luc IS NULL) AS so_con,
        EXISTS (SELECT 1 FROM khung_lap_viec x WHERE x.khung_id = k.id AND x.bo_luc IS NULL AND x.assignee_user_id IS NOT NULL AND NOT ${CON_LAM('x.assignee_user_id')}) AS co_nghi
      FROM khung_lap k JOIN khung_lap_viec v ON v.khung_id = k.id AND v.chinh = 1 LEFT JOIN users u ON u.id = v.assignee_user_id LEFT JOIN classes c ON c.id = v.class_id
        LEFT JOIN task_groups g ON g.id = k.group_id LEFT JOIN tasks t ON t.id = k.parent_task_id
     WHERE k.tao_boi = ? ORDER BY k.lan_toi IS NULL, k.lan_toi, v.title, k.id`).all(p.userId) as any[]).map((k) => ({
    id: k.id as number, title: k.title as string, khan: !!k.khan, lich: lichCua(k), lanToi: k.lan_toi as string | null, dung: !!k.dung_luc, dungLuc: k.dung_luc as string | null, dungLuot: k.dung_luot as string | null, han: hanCua(k),
    nguoi: k.nguoi as string | null, nguoiId: k.nguoi_id as number | null, /** Người phụ trách đã nghỉ; `coNghi`: kể cả người của việc con. */ nghi: !!k.nghi, coNghi: !!k.co_nghi, lop: k.lop as string | null, hangMuc: k.hang_muc as string | null, nhom: k.nhom as string | null, cha: k.cha as string | null, soCon: k.so_con as number,
  })) };
}

// ---------------------------------------------------------------- sửa, tạm dừng, xoá

const chuHan = (h: HanLap | null) => (h ? `${h.so}:${h.dv}${h.gio ? `:${h.gio}` : ''}` : null);
const tenTheoId = (ids: readonly (number | null | undefined)[]): Map<number, string> =>
  new Map((db().prepare(`SELECT id, full_name FROM users WHERE id IN (${DS_JSON})`).all(JSON.stringify(ids.filter(Boolean))) as any[]).map((r) => [r.id, r.full_name]));

/**
 * Sửa khung (rời ô là lưu). `b.ban` = bản đang thấy, lệch → 409. Áp từ lần tới: lần đã tới giờ mà chưa kịp sinh thì sinh trước bằng nội dung cũ. Việc đã sinh không đổi.
 * `lich` · `hangMuc` · `groupId` · `viec: [{ id, title, note, assigneeUserId, theoDoiIds, han, khan, classId, studentIds }]` · `themCon: {…}` · `boCon: id` · `traCon: id` (Hoàn tác bỏ việc con).
 */
export const suaKhung = (p: Principal, id: number, b: any): ChiTietKhung => {
  const k0 = docKhung(id);
  canSua(p, k0);
  if (k0.lan_toi && k0.lan_toi <= bayGio()) try { sinhViecLap(bayGio(), { id }); } catch (e) { console.error('[viec-lap] không sinh được trước khi sửa khung', id, e); }   // lượt định kỳ làm lại
  return ghiGop(() => {
    tx(() => {
      const k = docKhung(id), lichCu = lichCua(k), viec = docViecKhung(id), doi: DoiKhung[] = [];
      if (Number(b?.ban) !== k.ban) throw conflict('Việc lặp vừa được người khác sửa.');
      const ghi = (truong: string, cu: unknown, moi: unknown, v?: ViecKhung) => { if ((cu ?? null) !== (moi ?? null)) doi.push({ ...(v && !v.chinh ? { viec: v.title } : {}), truong, cu: cu == null ? null : String(cu), moi: moi == null ? null : String(moi) }); };
      const dat: [string, unknown][] = [];
      const lich = b.lich === undefined ? lichCu : docLich(b.lich, lichCu);
      const [chuCu, chuMoi] = [lichCu, lich].map((l) => `${l.kieu}:${l.ngay.join(',')}`);
      ghi('lich', chuCu, chuMoi); ghi('bat_dau', lichCu.batDau, lich.batDau); ghi('gio', lichCu.gio, lich.gio);
      if (doi.length) {
        dat.push(['kieu', lich.kieu], ['ngay', lich.ngay.join(',')], ['bat_dau', lich.batDau], ['gio', lich.gio]);
        dat.push(k.dung_luc ? ['dung_lan', null] : ['lan_toi', lanSau(k, lich)]);
      }
      if ((b.hangMuc !== undefined || b.groupId !== undefined) && !k.parent_task_id && !k.cha_loai) {
        const hm = docHangMuc(b.hangMuc), hangMuc = hm === undefined ? k.hang_muc ?? null : hm;
        const nhom = nhomChoViec({ groupId: b.groupId !== undefined ? b.groupId : hangMuc === (k.hang_muc ?? null) ? k.group_id : null }, k.branch_id, hangMuc === (k.hang_muc ?? null) ? k.group_id : null, hangMuc) ?? null;
        ghi('hang_muc', k.hang_muc, hangMuc);
        if (nhom !== (k.group_id ?? null)) {
          const ten = new Map((db().prepare('SELECT id, ten FROM task_groups WHERE id IN (?, ?)').all(nhom, k.group_id) as any[]).map((r) => [r.id, r.ten]));
          ghi('nhom', ten.get(k.group_id), ten.get(nhom));
        }
        dat.push(['hang_muc', hangMuc], ['group_id', nhom]);
      }
      if (b.viec !== undefined && !Array.isArray(b.viec)) throw badRequest('Việc con không hợp lệ.');
      const timCon = (vid: unknown, bo = false) => { const v = viec.find((x) => x.id === vid && x.bo === bo && (!bo || !x.chinh)); if (!v) throw notFound('Không tìm thấy việc con này trong việc lặp.'); return v; };
      for (const s of b.viec ?? []) {
        const v = timCon(s?.id), cu = noiDungCua(v), n = docViec(p, s, k.branch_id, lich.gio, cu), moi = { ...cu, ...n };
        const ten = n.assigneeUserId || n.theoDoi ? tenTheoId([cu.assigneeUserId, moi.assigneeUserId, ...cu.theoDoi.map((x) => x.id), ...moi.theoDoi.map((x) => x.id)]) : new Map<number, string>();
        ghi('ten', cu.title, moi.title, v); ghi('mo_ta', cu.note, moi.note, v); ghi('han', chuHan(cu.han), chuHan(moi.han), v); ghi('khan', cu.khan ? 1 : null, moi.khan ? 1 : null, v);
        if (n.assigneeUserId) ghi('phu_trach', ten.get(cu.assigneeUserId ?? 0) ?? cu.assigneeName, ten.get(n.assigneeUserId), v);
        const chuTheo = (ds: NoiDung['theoDoi']) => ds.map((x) => ten.get(x.id)).sort().join(', ') || null;
        if (n.theoDoi) ghi('theo_doi', chuTheo(cu.theoDoi), chuTheo(moi.theoDoi), v);
        if (n.studentIds) {
          const t = db().prepare(`SELECT (SELECT code FROM classes WHERE id = ?1) AS lop, (SELECT group_concat(full_name, ', ') FROM (SELECT full_name FROM students WHERE id IN (SELECT value FROM json_each(?2)) ORDER BY full_name, id)) AS hv`)
            .get(moi.classId, JSON.stringify(moi.studentIds)) as any;
          ghi('lien_quan', [v.lop?.ma, ...v.hv.map((x) => x.ten)].filter(Boolean).join(', ') || null, [t.lop, t.hv].filter(Boolean).join(', ') || null, v);
        }
        db().prepare('UPDATE khung_lap_viec SET title = ?, note = ?, assignee_user_id = ?, assignee_name = ?, han_so = ?, han_dv = ?, han_gio = ?, khan = ?, class_id = ? WHERE id = ?').run(...COT_VIEC(moi), v.id);
        ghiNguoiHv(v.id, n);
      }
      if (b.themCon !== undefined) {
        if (k.parent_task_id || k.cha_loai) throw badRequest('Việc con không có việc con riêng.');
        if (viec.filter((x) => !x.chinh && !x.bo).length >= TRAN_VIEC_CON_GOP) throw loi(400, 'Tối đa {n} việc con mỗi lần giao.', { n: TRAN_VIEC_CON_GOP });
        const g = noiDungCua(viec[0]), n: NoiDung = { ...g, note: null, theoDoi: [{ id: p.userId, nguon: 'tay' }], khan: false, classId: null, studentIds: [], ...docViec(p, b.themCon, k.branch_id, lich.gio) };
        themViec(id, n, false, p.userId);
        ghi('them_con', null, n.title);
      }
      if (b.boCon !== undefined) {
        const v = timCon(b.boCon);
        if (v.chinh) throw badRequest('Việc con không hợp lệ.');
        db().prepare('UPDATE khung_lap_viec SET bo_luc = ? WHERE id = ?').run(nowIso(), v.id);
        ghi('bo_con', v.title, null);
      }
      if (b.traCon !== undefined) {
        const v = timCon(b.traCon, true);
        db().prepare('UPDATE khung_lap_viec SET bo_luc = NULL WHERE id = ?').run(v.id);
        ghi('them_con', null, v.title);
      }
      if (!doi.length) return;
      /* Giờ bắt đầu mới có làm hạn nào thành trước lúc bắt đầu không. */
      if (lich.gio !== lichCu.gio && docViecKhung(id).some((v) => !v.bo && v.han && hanTruocBatDau(v.han, lich.gio))) throw badRequest('Hạn phải sau giờ bắt đầu');
      db().prepare(`UPDATE khung_lap SET ban = ban + 1${dat.map(([c]) => `, ${c} = ?`).join('')} WHERE id = ?`).run(...dat.map(([, v]) => v), id);
      writeAudit({ actorUserId: p.userId, action: 'viec_lap.sua', entityType: 'khung_lap', entityId: id, entityLabel: k.title, after: { doi } });
    });
    return chiTietKhung(p, id);
  });
};

/** Tạm dừng (`dung`) / Tiếp tục. Tiếp tục tính từ lần kế, không sinh bù; `hoanTac` (Hoàn tác ngay sau Tạm dừng) trả lại đúng lần tới lúc bấm. Việc đang mở giữ nguyên. */
export function datDungKhung(p: Principal, id: number, dung: boolean, hoanTac = false): ChiTietKhung {
  canSua(p, docKhung(id));
  return ghiGop(() => {
    tx(() => {
      const k = docKhung(id);
      if (!!k.dung_luc === dung) return;
      if (dung) db().prepare('UPDATE khung_lap SET dung_luc = ?, dung_boi = ?, dung_luot = NULL, dung_lan = lan_toi, lan_toi = NULL WHERE id = ?').run(nowIso(), p.userId, id);
      else tiepTuc([k], hoanTac);
      writeAudit({ actorUserId: p.userId, action: dung ? 'viec_lap.dung' : 'viec_lap.tiep', entityType: 'khung_lap', entityId: id, entityLabel: k.title });
    });
    return chiTietKhung(p, id);
  });
}
function tiepTuc(ks: any[], hoanTac: boolean): void {
  db().prepare(`UPDATE khung_lap SET dung_luc = NULL, dung_boi = NULL, dung_luot = NULL, dung_lan = NULL, lan_toi = j.value ->> 1 FROM json_each(?) j WHERE khung_lap.id = j.value ->> 0`)
    .run(JSON.stringify(ks.map((k) => [k.id, hoanTac && k.dung_lan ? k.dung_lan : lanSau(k)])));
}
/** "Tạm dừng tất cả" việc lặp MÌNH tạo đang lặp → dấu của lượt; "Tiếp tục n việc" / Hoàn tác chỉ mở lại việc dừng cùng lượt đó, việc dừng riêng từ trước vẫn dừng. `chi`: Hoàn tác "Tiếp tục n việc" chỉ dừng lại đúng những việc đó. */
export function datDungTatCa(p: Principal, o: { dung: boolean; luot?: unknown; hoanTac?: boolean; chi?: unknown }) {
  const luot = o.dung ? nowIso() : String(o.luot ?? ''), chi = Array.isArray(o.chi) ? JSON.stringify(o.chi.map(Number)) : null;
  ghiGop(() => tx(() => {
    const ks = db().prepare(`SELECT k.*, v.title FROM khung_lap k JOIN khung_lap_viec v ON v.khung_id = k.id AND v.chinh = 1 WHERE k.tao_boi = ? AND ${o.dung ? `k.dung_luc IS NULL${chi ? ` AND k.id IN (${DS_JSON})` : ''}` : 'k.dung_luot = ?'}`).all(p.userId, ...(o.dung ? chi ? [chi] : [] : [luot])) as any[];
    if (!ks.length) return;
    if (o.dung) db().prepare(`UPDATE khung_lap SET dung_luc = ?1, dung_boi = ?2, dung_luot = ?1, dung_lan = lan_toi, lan_toi = NULL WHERE id IN (SELECT value FROM json_each(?3))`).run(luot, p.userId, JSON.stringify(ks.map((k) => k.id)));
    else tiepTuc(ks, o.hoanTac === true);
    for (const k of ks) writeAudit({ actorUserId: p.userId, action: o.dung ? 'viec_lap.dung' : 'viec_lap.tiep', entityType: 'khung_lap', entityId: k.id, entityLabel: k.title });
  }));
  return dsKhung(p);
}

/** Xoá khung → Đã xoá (30 ngày), Hoàn tác = khôi phục. Các việc đã sinh vẫn còn. */
export function xoaKhung(p: Principal, id: number): { ok: true; thungRacId: number } {
  canSua(p, docKhung(id));
  const conn = db(), chup = new BoChup(conn);
  return tx(() => {
    const k = docKhung(id);
    chup.chay(`DELETE FROM attachments WHERE owner_type = 'khung_viec' AND owner_id IN (SELECT id FROM khung_lap_viec WHERE khung_id = ?)`, id);
    chup.chay('DELETE FROM khung_lap WHERE id = ?', id);
    const thungRacId = ghiThungRac(conn, { loai: 'khung_lap', doiTuongId: id, nhan: `Việc lặp · ${k.title}`, branchId: k.branch_id, nguoi: p.userId, chup });
    writeAudit({ actorUserId: p.userId, action: 'viec_lap.xoa', entityType: 'khung_lap', entityId: id, entityLabel: k.title, after: { thungRacId } });
    return { ok: true as const, thungRacId };
  });
}
/** TRONG tx khôi phục: lần tới đã qua trong lúc nằm ở Đã xoá thì tính lại từ lần kế (không sinh bù); vừa xoá trong 15 phút (Hoàn tác) thì giữ. */
export function sauKhoiPhucKhung(id: number, xoaLuc: string): void {
  const k = docKhung(id);
  if (k.lan_toi && k.lan_toi <= bayGio() && Date.now() - Date.parse(xoaLuc) > BUOC_GIO_LAP * 60_000) db().prepare('UPDATE khung_lap SET lan_toi = ? WHERE id = ?').run(lanSau(k), id);
}
