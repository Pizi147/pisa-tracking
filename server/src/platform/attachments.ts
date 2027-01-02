import path from 'node:path';
import crypto from 'node:crypto';
import { DB_PATH, ROOT, db, laDbTuXa, tx } from '../db.ts';
import { badRequest, loi, notFound, nowIso } from '../util.ts';
import { ATTACHMENT_EXTENSIONS, ATTACHMENT_MAX_BYTES, ATTACHMENT_MIME_BY_EXT, KHOI_TEP, PERMISSIONS, LO_GHI_VI_PHAM } from '../../../shared/domain/index.ts';
import { can, khongQuyenTam, require_, type Principal } from '../permissions.ts';
import { caseAccess } from '../cases/cases.ts';
import { coordinationOwner, measureOwner, violationOwner } from '../yThuc/access.ts';
import { writeAudit } from './audit.ts';
import { taskOwnerAccess } from '../worklist/mgmttasks.ts';
import { docTepQuaViecCon, giaoViecOwnerAccess } from '../worklist/giaoViec.ts';
import { binhLuanOwnerAccess } from '../worklist/binhLuan.ts';
import { khungViecOwnerAccess } from '../worklist/khungLap.ts';
import { BoChup, bangCuaLoai, ghiThungRac, tepConTrongRac } from './thungRac.ts';
import { ghiNhanViecNenKhoTep, khoTepHienTai } from './khoTep.ts';

/**
 * KHO TỆP VÀ LIÊN KẾT DÙNG CHUNG (thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md §4.5, PR-N N5).
 *
 * Trước đây hệ thống KHÔNG có bảng nào lưu tệp hay liên kết, nên CASE-04 (bằng chứng cho Case) chưa thể làm, và các
 * luật bắt buộc Thư cảnh cáo / Đình chỉ học phải có tệp không có chỗ để tựa. Dựng MỘT bảng cho cả bốn chỗ cần —
 * Case học thuật · phương án · vi phạm · biện pháp — vì làm riêng bốn lần là bốn lần sai khác nhau.
 *
 * BA LUẬT, áp ở mọi chỗ dùng:
 *   (a) LỖI TẢI TỆP KHÔNG LÀM MẤT NỘI DUNG ĐANG NHẬP. Tải tệp là MỘT request riêng (module này không nhận và không sinh
 *       ra nội dung nào khác); giao diện giữ form nguyên và hiện lỗi tại dòng tệp.
 *   (b) QUYỀN XEM TỆP = QUYỀN XEM BẢN GHI CHỦ. Mọi đường — danh sách, tải, xoá — đều đi qua `ownerAccess`; không có đường
 *       tải nào bỏ qua kiểm quyền, và tệp không bao giờ được phục vụ như một đường dẫn tĩnh.
 *   (c) XOÁ TỆP CÓ AUDIT: ghi ai xoá, xoá cái gì, của bản ghi nào — không phải một dấu X im lặng.
 *
 * AN TOÀN TỆP: chỉ nhận một danh sách đuôi tệp cố định (không HTML/SVG/tập lệnh — thứ chạy được trong trình duyệt),
 * tối đa 4 MB, lưu dưới TÊN NGẪU NHIÊN (tên người dùng chỉ là nhãn hiển thị, không bao giờ thành đường dẫn), và luôn
 * phục vụ dạng tải về. Liên kết chỉ nhận http/https — không `javascript:`, `data:`, `file:`.
 */

export const OWNER_TYPES = ['sos_case', 'case_intervention', 'violation', 'discipline_measure', 'sos_coordination_action', 'unit_report', 'task',
  /* N244: ảnh trong bình luận việc — xem theo quyền xem việc, gỡ chỉ người viết. */ 'task_comment',
  /* Đợt 98: tệp của việc trong khung lặp (`khung_lap_viec`). */ 'khung_viec'] as const;
/** N244: ảnh Mô tả / Kết quả của việc giao: `gv_<loai>` (`loai` ∈ LOAI_GIAO, hoặc `sos` = việc chính SOS, id = lượt) — quyền theo quyền xem / sửa việc đó. */
export type AttachmentOwnerType = (typeof OWNER_TYPES)[number] | `gv_${string}`;
const laGv = (t: string) => t.startsWith('gv_');

/** Dung lượng và đuôi tệp được nhận nằm ở `shared/domain/attachments.ts` — giao diện đọc cùng danh sách. */
export const MAX_FILE_BYTES = ATTACHMENT_MAX_BYTES;
const ALLOWED_EXT = ATTACHMENT_MIME_BY_EXT;
export const ALLOWED_EXTENSIONS = ATTACHMENT_EXTENSIONS;

/** Nơi lưu tệp trên ổ đĩa: cạnh file database (`data/uploads/`, đã nằm trong .gitignore). Database ở Turso thì
 *  dùng `data/uploads/` của dự án — ổ đĩa chỉ dùng cho máy dev; bản chính cất tệp ở Netlify Blobs (Task 4). */
export function uploadsDir(): string {
  if (process.env.PISA_UPLOADS) return process.env.PISA_UPLOADS;
  return laDbTuXa() ? path.join(ROOT, 'data', 'uploads') : path.join(path.dirname(DB_PATH), 'uploads');
}

// ---------------------------------------------------------------- nơi chủ và quyền

export type OwnerAccess = {
  requireView: (p: Principal) => void; requireEdit: (p: Principal) => void;
  /** Gỡ MỘT tệp (người tải lên = `uploadedBy`). Không có thì dùng `requireEdit`. */
  requireRemove?: (p: Principal, uploadedBy: number) => void;
};

/**
 * QUYỀN CỦA TỪNG LOẠI BẢN GHI CHỦ — một nơi. Loại nào chưa có nơi chủ thì bị từ chối rõ ràng chứ không lặng lẽ
 * nhận một tệp không ai kiểm quyền được. Vi phạm và biện pháp xử lý (PR-J, 21/09/2026) đã có nơi chủ; quyền xem/sửa của
 * chúng do chính module Ý thức quyết định (`server/src/yThuc/access.ts`).
 */
export function ownerAccess(ownerType: string, ownerId: number): OwnerAccess {
  if (!(OWNER_TYPES as readonly string[]).includes(ownerType) && !laGv(ownerType)) throw loi(400, 'Loại bản ghi "{ownerType}" không hợp lệ.', { ownerType });
  if (!Number.isInteger(ownerId) || ownerId <= 0) throw badRequest('Bản ghi chủ không hợp lệ.');
  if (ownerType === 'sos_case') return caseOwner(ownerId);
  if (ownerType === 'case_intervention') {
    const iv = db().prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(ownerId) as any;
    if (!iv) throw notFound('Không tìm thấy phương án');
    return caseOwner(iv.case_id);
  }
  if (ownerType === 'violation') return violationOwner(ownerId);
  if (ownerType === 'discipline_measure') return measureOwner(ownerId);
  if (ownerType === 'sos_coordination_action') return coordinationOwner(ownerId);
  if (ownerType === 'unit_report') return unitReportOwner(ownerId);
  if (ownerType === 'task') return taskOwnerAccess(ownerId);   // VH-1 (N59): tệp của việc Vận hành — quyền ở mgmttasks.ts
  if (ownerType === 'khung_viec') return khungViecOwnerAccess(ownerId);   // Đợt 98: quyền ở khungLap.ts
  if (ownerType === 'task_comment') return binhLuanOwnerAccess(ownerId);   // N244: quyền ở binhLuan.ts
  if (laGv(ownerType)) return giaoViecOwnerAccess(ownerType.slice(3), ownerId);   // N244: quyền ở giaoViec.ts (sos: sosCha.ts)
  throw loi(400, 'Loại bản ghi "{ownerType}" chưa hỗ trợ đính kèm.', { ownerType });
}

/** Báo cáo đơn vị (PR-Ra, Q15): xem = MEETING_VIEW của chi nhánh đơn vị; sửa (thêm/xoá bằng chứng) = MEETING_EDIT. */
function unitReportOwner(unitReportId: number): OwnerAccess {
  const row = db()
    .prepare(
      `SELECT ru.branch_id FROM unit_reports ur JOIN reporting_units ru ON ru.id = ur.reporting_unit_id WHERE ur.id = ?`,
    )
    .get(unitReportId) as any;
  if (!row) throw notFound('Không tìm thấy họp đơn vị');
  const ctx = { branchId: row.branch_id, anyScope: row.branch_id === null };
  return {
    requireView: (p) => require_(p, PERMISSIONS.MEETING_VIEW, ctx, 'Bản ghi này nằm ngoài phạm vi bạn được xem.'),
    requireEdit: (p) => require_(p, PERMISSIONS.MEETING_EDIT, ctx, 'Bạn không có quyền đính kèm hoặc gỡ bằng chứng của báo cáo này.'),
  };
}

/** Case học thuật: xem = quyền xem Case; thêm/xoá = quyền SỬA Case (đúng môn — AUTH-01/C02). Phương án dùng lại của Case chứa nó. */
function caseOwner(caseId: number): OwnerAccess {
  const a = caseAccess(caseId);
  return {
    requireView: (p) => a.requireView(p, 'Bản ghi này nằm ngoài phạm vi bạn được xem.'),
    requireEdit: (p) => {
      /* PR-LUI-a2: người tạo Case đính kèm được vào Case mình tạo (Tạo Case có bằng chứng — GVCN tạo Case môn không dạy). */
      /* GV-CU-BO-TRO + N48: quyền xem TẠM (người dạy bổ trợ, GV lớp cũ) không mở lại quyền đính kèm (`khongQuyenTam`). */
      if (a.reportedBy === p.userId) return a.requireView(khongQuyenTam(p), 'Bản ghi này nằm ngoài phạm vi bạn được xem.');
      a.requireEdit(p, 'Bạn không có quyền đính kèm hoặc gỡ bằng chứng của bản ghi này.');
    },
    /* Rà #229: người CHỈ có quyền nhờ là người tạo Case thì chỉ gỡ tệp mình tải lên; người sửa được Case gỡ mọi tệp như cũ. */
    requireRemove: (p, uploadedBy) => {
      if (a.reportedBy === p.userId && uploadedBy === p.userId && !can(p, PERMISSIONS.SOS_EDIT, a.ctx)) {
        return a.requireView(khongQuyenTam(p), 'Bản ghi này nằm ngoài phạm vi bạn được xem.');
      }
      a.requireEdit(p, 'Bạn không có quyền gỡ bằng chứng của bản ghi này.');
    },
  };
}

// ---------------------------------------------------------------- đọc

export type AttachmentRow = {
  id: number;
  ownerType: string;
  ownerId: number;
  kind: 'file' | 'link';
  displayName: string;
  /** Liên kết: URL đầy đủ. Tệp: đường tải CÓ KIỂM QUYỀN — không bao giờ là đường dẫn lưu trên máy chủ. */
  href: string;
  mimeType: string | null;
  sizeBytes: number | null;
  uploadedBy: number;
  uploadedByName: string | null;
  createdAt: string;
  /** N244: ô chữ có hàng ảnh (`KHOI_TEP`); null = dòng tệp như cũ. */
  khoi: string | null;
};

export function shape(r: any): AttachmentRow {
  return {
    id: r.id, ownerType: r.owner_type, ownerId: r.owner_id, kind: r.kind,
    displayName: r.display_name,
    href: r.kind === 'link' ? r.url : `/api/attachments/${r.id}/download`,
    mimeType: r.mime_type ?? null, sizeBytes: r.size_bytes ?? null,
    uploadedBy: r.uploaded_by, uploadedByName: r.uploader_name ?? null, createdAt: r.created_at, khoi: r.khoi ?? null,
  };
}

const SELECT = `SELECT a.*, u.full_name AS uploader_name FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by`;
export { SELECT as TEP_SQL };

export function listAttachments(p: Principal, ownerType: string, ownerId: number): AttachmentRow[] {
  ownerAccess(ownerType, ownerId).requireView(p);
  return (db().prepare(`${SELECT} WHERE a.owner_type = ? AND a.owner_id = ? ORDER BY a.id`).all(ownerType, ownerId) as any[]).map(shape);
}

/** TEP-XU-LY (N116 ③): tệp riêng của lần xử lý + tệp các vi phạm trong đợt (tham chiếu, không chép) — MỘT câu. Nơi gọi đã kiểm quyền xem lần xử lý. */
export function tepLanXuLy(measureId: number): AttachmentRow[] {
  return (db().prepare(`${SELECT} WHERE (a.owner_type = 'discipline_measure' AND a.owner_id = ?1)
     OR (a.owner_type = 'violation' AND a.owner_id IN (SELECT violation_id FROM measure_violations WHERE measure_id = ?1)) ORDER BY a.id`).all(measureId) as any[]).map(shape);
}

/**
 * Đợt 72 (N571): tệp của việc chính cho việc con đọc — MỘT câu cho mọi bản ghi `chu` (lần xử lý · vi phạm · việc chính SOS · tình hình), kể cả nhiều thẻ nội dung.
 * `cua(loai, id, lan)`: tệp của một bản ghi, trừ tệp vi phạm GVCN đã bỏ khỏi lần xử lý `lan` (`tep_bo`) và tệp của ô Kết quả việc chính; `ketQua` = việc con đọc Kết quả (câu trả lời
 * tình hình) thì ngược lại, chỉ tệp ô Kết quả. Nơi gọi đã kiểm quyền.
 */
export function tepViecChinh(chu: readonly (readonly [AttachmentOwnerType, number])[], ketQua = false): (loai: AttachmentOwnerType, id: number, lan?: number | null) => AttachmentRow[] {
  const rows = chu.length ? db().prepare(`SELECT x.*, (SELECT json_group_object(m.id, json(m.tep_bo)) FROM discipline_measures m
      WHERE json_valid(m.tep_bo) AND m.id IN (SELECT j.value ->> 1 FROM json_each(?1) j WHERE j.value ->> 0 = 'discipline_measure')) AS bo
    FROM (${SELECT} WHERE (a.owner_type, a.owner_id) IN (SELECT j.value ->> 0, j.value ->> 1 FROM json_each(?1) j)) x ORDER BY x.id`).all(JSON.stringify(chu)) as any[] : [];
  const bo: Record<string, number[]> = rows.length ? JSON.parse(rows[0].bo) : {}, ds = rows.map(shape).filter((r) => (r.khoi === 'ket_qua') === ketQua);
  return (loai, id, lan) => ds.filter((r) => r.ownerType === loai && r.ownerId === id && !(lan && bo[lan]?.includes(r.id)));
}

/** TEP-XU-LY: tệp của các vi phạm `ids` thuộc em `studentId` (vi phạm em khác bỏ qua) — MỘT câu. Nơi gọi đã kiểm quyền xem Ý thức em. */
export function tepCacViPham(studentId: number, ids: readonly number[]): AttachmentRow[] {
  return (db().prepare(`${SELECT} WHERE a.owner_type = 'violation' AND a.owner_id IN
     (SELECT id FROM violations WHERE student_id = ? AND id IN (${ids.map(() => '?').join(',')})) ORDER BY a.id`).all(studentId, ...ids) as any[]).map(shape);
}

/** Số bằng chứng của nhiều bản ghi cùng loại — để danh sách vẽ "2 tệp" mà không hỏi từng bản ghi. Không lộ nội dung. */
export function countAttachments(ownerType: AttachmentOwnerType, ownerIds: number[]): Map<number, number> {
  const out = new Map<number, number>();
  for (let i = 0; i < ownerIds.length; i += 400) {
    const chunk = ownerIds.slice(i, i + 400);
    for (const r of db()
      .prepare(`SELECT owner_id, COUNT(*) n FROM attachments WHERE owner_type = ? AND owner_id IN (${chunk.map(() => '?').join(',')}) GROUP BY owner_id`)
      .all(ownerType, ...chunk) as any[]) out.set(r.owner_id, r.n);
  }
  return out;
}

/** N244: tệp của nhiều bản ghi cùng loại — MỘT câu (lượt đọc chi tiết panel / danh sách bình luận). Nơi gọi đã kiểm quyền xem bản ghi. */
export function tepCuaNhieu(ownerType: AttachmentOwnerType, ownerIds: readonly number[]): Map<number, AttachmentRow[]> {
  const out = new Map<number, AttachmentRow[]>();
  if (!ownerIds.length) return out;
  for (const r of (db().prepare(`${SELECT} WHERE a.owner_type = ? AND a.owner_id IN (SELECT value FROM json_each(?)) ORDER BY a.id`)
    .all(ownerType, JSON.stringify(ownerIds)) as any[]).map(shape)) {
    const ds = out.get(r.ownerId) ?? []; ds.push(r); out.set(r.ownerId, ds);
  }
  return out;
}

/** Đợt 28c: tệp của Case + của các PA trong Case — MỘT câu. Nơi gọi đã kiểm quyền xem. */
export function tepCaseVaPa(caseId: number, idPa: readonly number[]): AttachmentRow[] {
  return (db().prepare(`${SELECT} WHERE (a.owner_type = 'sos_case' AND a.owner_id = ?)
     OR (a.owner_type = 'case_intervention' AND a.owner_id IN (SELECT value FROM json_each(?))) ORDER BY a.id`).all(caseId, JSON.stringify(idPa)) as any[]).map(shape);
}

// ---------------------------------------------------------------- thêm

const cleanName = (s: string) => s.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 200);

function insert(p: Principal, ownerType: string, ownerId: number, o: {
  kind: 'file' | 'link'; url: string; displayName: string; mimeType: string | null; sizeBytes: number | null; khoi?: string | null;
}): AttachmentRow {
  const info = db()
    .prepare(
      `INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, mime_type, size_bytes, uploaded_by, created_at, khoi)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(ownerType, ownerId, o.kind, o.url, o.displayName, o.mimeType, o.sizeBytes, p.userId, nowIso(), o.khoi ?? null);
  const id = Number(info.lastInsertRowid);
  writeAudit({
    actorUserId: p.userId, action: 'attachment.add', entityType: 'attachment', entityId: id, entityLabel: o.displayName,
    after: { ownerType, ownerId, kind: o.kind, sizeBytes: o.sizeBytes, khoi: o.khoi ?? null },
  });
  return shape(db().prepare(`${SELECT} WHERE a.id = ?`).get(id));
}

export function addLink(p: Principal, input: { ownerType: string; ownerId: number; url: string; displayName?: string | null }): AttachmentRow {
  ownerAccess(input.ownerType, input.ownerId).requireEdit(p);
  let u: URL;
  try { u = new URL(String(input.url ?? '').trim()); } catch { throw badRequest('Liên kết không hợp lệ — cần một địa chỉ đầy đủ bắt đầu bằng http:// hoặc https://.'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw badRequest('Chỉ nhận liên kết http:// hoặc https://.');
  if (String(input.url).length > 2000) throw badRequest('Liên kết quá dài.');
  const name = cleanName(input.displayName ?? '') || u.hostname;
  return insert(p, input.ownerType, input.ownerId, { kind: 'link', url: u.toString(), displayName: name, mimeType: null, sizeBytes: null });
}

export async function addFile(p: Principal, input: {
  ownerType: string; ownerId: number; fileName: string; data: Buffer; mimeType?: string | null; displayName?: string | null;
  /** N244: ô chữ của ảnh (`KHOI_TEP`) — chỉ ảnh mang ô; tệp khác / rỗng = dòng tệp. */ khoi?: string | null;
}): Promise<AttachmentRow> {
  ownerAccess(input.ownerType, input.ownerId).requireEdit(p);
  const khoi = input.khoi || null;
  if (khoi && !(KHOI_TEP as readonly string[]).includes(khoi)) throw badRequest('Ô chữ của tệp không hợp lệ.');
  const original = path.basename(String(input.fileName ?? '').replace(/\\/g, '/'));
  const ext = path.extname(original).slice(1).toLowerCase();
  if (!ext || !(ext in ALLOWED_EXT) || original !== String(input.fileName ?? '').replace(/\\/g, '/')) {
    throw loi(400, 'Không nhận loại tệp này. Chỉ nhận: {ds}.', { ds: ALLOWED_EXTENSIONS.join(', ') });
  }
  if (!input.data || input.data.length === 0) throw badRequest('Tệp rỗng — chưa có gì để lưu.');
  if (input.data.length > MAX_FILE_BYTES) throw badRequest('Tệp quá lớn: tối đa 4 MB.');
  const stored = `${crypto.randomUUID()}.${ext}`;
  /* Khoá trong kho = đúng giá trị cột `url` của dòng tệp. */
  const khoa = `${input.ownerType}/${stored}`;
  const kho = khoTepHienTai(uploadsDir());
  await kho.ghi(khoa, input.data, ALLOWED_EXT[ext]);
  try {
    return insert(p, input.ownerType, input.ownerId, {
      kind: 'file', url: khoa,
      displayName: cleanName(input.displayName ?? '') || cleanName(original),
      mimeType: ALLOWED_EXT[ext], sizeBytes: input.data.length,
      /* Chỉ ảnh mang ô (hàng ảnh); PDF / Word chọn bằng 📎 của ô vẫn là dòng tệp. */
      khoi: khoi && ALLOWED_EXT[ext].startsWith('image/') ? khoi : null,
    });
  } catch (e) {
    /* Không để tệp mồ côi khi ghi bảng lỗi; dọn lỗi thì thôi — lỗi GHI BẢNG mới là lỗi cần báo lên. */
    try { await kho.xoa(khoa); } catch (e2) { console.error('[kho tệp] không xoá được', khoa, e2); }
    throw e;
  }
}

/**
 * PR-LUI-a1: MỘT TỆP CHO NHIỀU BẢN GHI (Ghi vi phạm nhiều học viên / nhiều vi phạm dùng chung một bằng chứng) — thêm DÒNG trỏ cùng khoá kho,
 * không tải lại. Kho chỉ xoá khi dòng cuối đi (`xoaTepSauGiaoDich`). Quyền: xem bản ghi nguồn + sửa MỖI bản ghi đích, sai một bản ghi thì không dòng nào thêm.
 * Chỉ chép sang bản ghi CÙNG LOẠI, tối đa `LO_GHI_VI_PHAM` mỗi lần (một request ≈ 13 câu / bản ghi, trần 10 s Netlify) — web chia lô. Chạy lại cùng lô không thêm dòng thứ hai.
 */
export function chepTep(p: Principal, input: { tuId: number; ownerType: string; ownerIds: number[] }): AttachmentRow[] {
  const src = db().prepare('SELECT * FROM attachments WHERE id = ?').get(input.tuId) as any;
  if (!src) throw notFound('Không tìm thấy tệp');
  ownerAccess(src.owner_type, src.owner_id).requireView(p);
  if (input.ownerType !== src.owner_type) throw badRequest('Chỉ chép sang bản ghi cùng loại.');
  const ids = [...new Set(input.ownerIds)].filter((x) => Number.isInteger(x) && x > 0 && x !== src.owner_id);
  if (!ids.length || ids.length > LO_GHI_VI_PHAM) throw loi(400, 'Chọn từ 1 đến {n} bản ghi mỗi lần.', { n: LO_GHI_VI_PHAM });
  for (const id of ids) ownerAccess(input.ownerType, id).requireEdit(p);
  const co = new Set((db().prepare(`SELECT owner_id FROM attachments WHERE owner_type = ? AND url = ? AND owner_id IN (${ids.map(() => '?').join(',')})`)
    .all(input.ownerType, src.url, ...ids) as any[]).map((r) => r.owner_id as number));
  return tx(() => ids.filter((id) => !co.has(id)).map((id) => insert(p, input.ownerType, id, {
    kind: src.kind, url: src.url, displayName: src.display_name, mimeType: src.mime_type, sizeBytes: src.size_bytes, khoi: src.khoi ?? null,
  })));
}

/** Còn dòng tệp nào khác trỏ cùng khoá kho không (tệp dùng chung) — còn thì KHÔNG xoá khỏi kho. */
const conDongKhac = (urls: string[]): Set<string> => {
  const giu = new Set<string>();
  for (let k = 0; k < urls.length; k += 400) {
    const lo = urls.slice(k, k + 400);
    for (const r of db().prepare(`SELECT DISTINCT url FROM attachments WHERE kind = 'file' AND url IN (${lo.map(() => '?').join(',')})`).all(...lo) as any[]) giu.add(r.url as string);
    for (const u of tepConTrongRac(lo)) giu.add(u);   // Q-RL2a: khoá còn trong mục thùng rác chưa khôi phục / chưa hết hạn — giữ cho Khôi phục
  }
  return giu;
};

// ---------------------------------------------------------------- tải và xoá

function load(id: number) {
  const r = db().prepare(`${SELECT} WHERE a.id = ?`).get(id) as any;
  if (!r) throw notFound('Không tìm thấy tệp hoặc liên kết');
  return r;
}

/** Đường tải: KIỂM QUYỀN XEM bản ghi chủ trước khi trả bất cứ thứ gì. Đợt 72 (N571): không xem được bản ghi chủ nhưng đang giữ việc con hiện chính tệp này → mở được. */
export async function openAttachment(p: Principal, id: number): Promise<
  | { kind: 'file'; duLieu: Buffer; downloadName: string; mimeType: string }
  | { kind: 'link'; url: string }> {
  const r = load(id);
  try { ownerAccess(r.owner_type, r.owner_id).requireView(p); } catch (e: any) { if ((e?.status !== 403 && e?.status !== 404) || !docTepQuaViecCon(p, r)) throw e; }
  if (r.kind === 'link') return { kind: 'link', url: r.url };
  /* Tên lưu do máy chủ sinh; kho ổ đĩa vẫn tự khoá: khoá phải nằm trong thư mục tải lên (xem `khoTepODia`). */
  const duLieu = await khoTepHienTai(uploadsDir()).doc(r.url);
  if (!duLieu) throw notFound('Tệp không còn trên máy chủ');
  return { kind: 'file', duLieu, downloadName: r.display_name, mimeType: r.mime_type ?? 'application/octet-stream' };
}

/**
 * XOÁ TỆP TRONG KHO SAU KHI GIAO DỊCH ĐÃ CHỐT. Không chờ (không `await`) và không ném: nơi gọi là hàm đồng bộ chạy
 * ngay sau `tx(...)`. Với kho ổ đĩa, lệnh xoá chạy xong ngay trong lượt gọi này (thân hàm async chạy đồng bộ tới
 * lần `await` đầu tiên) — nên hành vi máy dev và các phép kiểm cũ giữ nguyên. Với Netlify Blobs, xoá lỗi thì còn
 * một tệp mồ côi: vô hại ở quy mô này, dòng `attachments` đã xoá và đã có audit.
 */
export function xoaTepSauGiaoDich(khoaTep: string[]): void {
  const kho = khoTepHienTai(uploadsDir());
  /* PR-LUI-a1: tệp DÙNG CHUNG — còn dòng `attachments` nào của bản ghi khác trỏ tới khoá này thì giữ trong kho (xoá học viên / vi phạm / lần xử lý / Case). MỘT câu cho cả lô. */
  const giu = khoaTep.length ? conDongKhac(khoaTep) : new Set<string>();
  for (const k of khoaTep) {
    if (giu.has(k)) continue;
    ghiNhanViecNenKhoTep(kho.xoa(k).catch((e) => console.error('[kho tệp] không xoá được', k, e)));
  }
}

/**
 * XOÁ MỌI TỆP CỦA MỘT BẢN GHI CHỦ khi chính bản ghi chủ bị xoá (ví dụ xoá biện pháp Đang chuẩn bị). Không kiểm quyền ở đây — nơi
 * gọi đã kiểm quyền xoá bản ghi chủ; nhưng MỖI tệp vẫn có một dòng audit, vì xoá tệp không bao giờ được im lặng. Trả về số tệp.
 */
export function purgeAttachmentsOf(
  ownerType: AttachmentOwnerType, ownerId: number, actorUserId: number | null,
  /**
   * Có truyền mảng này thì KHÔNG xoá tệp trong kho ngay mà chỉ ghi KHOÁ TỆP TRONG KHO (cột `url`) vào đó — nơi gọi xoá SAU KHI giao dịch chốt. Xoá tệp trong giao dịch rồi giao dịch
   * lui thì mất tệp mà dòng vẫn còn (không hoàn tác được trong kho).
   */
  deferredFiles?: string[],
): number {
  const rows = db().prepare('SELECT * FROM attachments WHERE owner_type = ? AND owner_id = ?').all(ownerType, ownerId) as any[];
  for (const r of rows) {
    db().prepare('DELETE FROM attachments WHERE id = ?').run(r.id);
    if (r.kind === 'file') { if (deferredFiles) deferredFiles.push(r.url); else xoaTepSauGiaoDich([r.url]); }
    writeAudit({
      actorUserId, action: 'attachment.delete', entityType: 'attachment', entityId: r.id, entityLabel: r.display_name,
      before: { ownerType, ownerId, kind: r.kind, sizeBytes: r.size_bytes, uploadedBy: r.uploaded_by, reason: 'bản ghi chủ bị xoá' },
    });
  }
  return rows.length;
}

/**
 * Q-RL2a: gỡ tệp = chụp dòng vào thùng rác (một giao dịch) — Hoàn tác / Khôi phục 30 ngày; tệp trong kho GIỮ tới khi dọn thùng rác (`donThungRac`).
 * Trả id mục thùng rác.
 */
export async function removeAttachment(p: Principal, id: number): Promise<{ thungRacId: number }> {
  const r = load(id);
  const quyen = ownerAccess(r.owner_type, r.owner_id);
  if (quyen.requireRemove) quyen.requireRemove(p, r.uploaded_by); else quyen.requireEdit(p);
  const conn = db();
  const chup = new BoChup(conn);
  return tx(() => {
    const bangChu = bangCuaLoai(r.owner_type);
    if (bangChu) chup.ghiGoc(bangChu, r.owner_id);   // khôi phục so lại: id bản ghi chủ có thể đã thuộc bản ghi khác
    chup.chay('DELETE FROM attachments WHERE id = ?', id);
    if (r.kind === 'file') chup.tep.push(r.url);
    /* Mục ở "Đã xoá" ghi kèm học viên của bản ghi chủ (nếu bản ghi chủ có cột học viên). */
    const hv = bangChu ? (() => { try { return conn.prepare(`SELECT s.id, s.full_name FROM ${bangChu} x JOIN students s ON s.id = x.student_id WHERE x.id = ?`).get(r.owner_id) as any; } catch { return null; } })() : null;
    const thungRacId = ghiThungRac(conn, { loai: 'tep', doiTuongId: id, nhan: [r.display_name ?? 'Tệp', hv?.full_name].filter(Boolean).join(' · '),
      hocVienId: hv?.id ?? null, nguoi: p.userId, chup });
    writeAudit({
      actorUserId: p.userId, action: 'attachment.delete', entityType: 'attachment', entityId: id, entityLabel: r.display_name,
      before: { ownerType: r.owner_type, ownerId: r.owner_id, kind: r.kind, sizeBytes: r.size_bytes, uploadedBy: r.uploaded_by }, after: { thungRacId },
    });
    return { thungRacId };
  });
}
