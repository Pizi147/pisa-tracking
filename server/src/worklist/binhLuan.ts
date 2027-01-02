/**
 * N194 (chủ SP 10/12, mockup `thiet-ke/v38/binh-luan.html`): BÌNH LUẬN + TRẢ LỜI trong việc. Khoá việc (loai, ref_id):
 *   - `LOAI_GIAO` (khối giao việc) — quyền đọc = `requireDoc` · `van_hanh` (việc tay) — `mucXemViec` · `case` — `kiemXemCase`.
 * Ai đọc được việc thì đọc + viết + trả lời (người chỉ xem cũng vậy — bình luận không đổi việc).
 * N220 (chủ SP 14/12): + người phụ trách / giao / theo dõi BẤT KỲ việc nào trong HỆ VIỆC (`heViec.ts`) — chỉ bình luận, không mở xem / sửa việc. Sửa: chỉ người viết. Xoá mềm + khôi phục: người viết, Quản trị.
 * Trả lời một tầng: `cha_id` = gốc luồng; trả lời một trả lời vẫn vào luồng đó, `tra_loi_id` giữ dòng được trả lời ("↳ tên").
 * Chuông (tin "Cập nhật", không vào số việc): phụ trách · người giao · người theo dõi trừ người viết; trả lời báo thêm người viết dòng gốc + dòng được trả lời.
 * N197 (chủ SP 10/12): NHẮC người ("@") — `nhac: number[]` (cột JSON `nhac`). Người được nhắc: mọi tài khoản còn làm việc (N287 `CON_LAM`, cùng luật
 * người theo dõi); chưa xem được việc → vào Theo dõi (nguồn 'tag'; Hoàn tác = `boNhac`). Đợt 3 (N287 ③): Case / SOS cũng vậy — người chưa xem được vào Theo dõi
 * của ĐÚNG Case (`viec_theo_doi` loai 'case', ref = Case) / việc chính SOS (loai 'sos', ref = lần thi), đọc được việc đó, không mở hồ sơ HV. Chuông "nhắc bạn" THAY chuông bình luận thường của người đó (một chuông). Sửa thêm người mới → áp cho người mới.
 */
import { DS_JSON, db, tx } from '../db.ts';
import { can, loadPrincipal, type Principal } from '../permissions.ts';
import { badRequest, chuTuDo, conflict, forbidden, loi, notFound, nowIso } from '../util.ts';
import { CAM_XUC, PERMISSIONS, TRAN_CHU_DAI, tenDotBcPh, tenTin, type CamXuc } from '../../../shared/domain/index.ts';
import { requireViewClass, requireViewStudent } from '../yThuc/access.ts';
import { headCua, headGdcnO } from './nguoiNhan.ts';
import { gvcnCuaLop } from './theoDoiMacDinh.ts';
import { laNguoiCuaKhoa } from './viecKhoa.ts';
import { notify, notifyLo, nguoiVaiCuaChiNhanh } from '../platform/audit.ts';
import { CON_LAM, LOAI_GIAO, VAI_BPXL, baoTheoDoiLo, conLam, kiemNguoiNhanLo, docViecBinhLuan, duongTinViec, ghiLan, kinVeCon, themTheoDoiDong, type LoaiGiao, type LoaiTheoDoi } from './giaoViec.ts';
import { mucXemViec } from './mgmttasks.ts';
import { caseTitleOf, kiemXemCase } from '../cases/cases.ts';
import { kiemXemTuyen } from '../yThuc/tuyen.ts';
import { chaCuaLuot } from '../yThuc/sosCha.ts';
import { heCua, type He } from './heViec.ts';
import { tepCuaNhieu, type AttachmentRow } from '../platform/attachments.ts';

/**
 * PR-38c (N251, chủ SP 16/12 "Chỉ xem, không đổi DB"): việc hệ thống tự giao theo vai, KHÔNG có bảng giao việc — khoá số sẵn có của dòng Công việc:
 * `ky_vong` (Xét kỳ vọng sau lên FT, id = lớp `kyvong:{lớp}`) · `khai_bac` (Xác nhận cấp bậc vi phạm HV cũ, id = lớp `khai_bac:{lớp}`) ·
 * `ngay_thi` (Nhập dự kiến thi, id = mốc PA `moc:{id}`). Như Case: không Theo dõi kiểu khung, "@" chỉ người đã xem được việc.
 */
const LOAI_CHI_XEM = ['ky_vong', 'khai_bac', 'ngay_thi'] as const;
type LoaiChiXem = (typeof LOAI_CHI_XEM)[number];
const laChiXem = (v: unknown): v is LoaiChiXem => (LOAI_CHI_XEM as readonly unknown[]).includes(v);
/** Đợt 7 · Việc 4: `bc_ph_dot` — Theo dõi BC đợt, id = dòng `viec_khoa` của khoá; theo dõi lưu loai `k:bc_ph_dot` (khuôn dòng nhắc). */
export type LoaiBinhLuan = LoaiGiao | 'van_hanh' | 'case' | 'sos' | 'bc_ph_dot' | LoaiChiXem;
export type DongBinhLuan = {
  id: number; chaId: number | null; nguoi: { id: number; ten: string | null; vai: string | null };
  /** null = đã xoá (chỉ còn khi luồng còn trả lời — chỗ mờ "Bình luận đã xoá"). */ noiDung: string | null;
  taoLuc: string; suaLuc: string | null; traLoi: string | null; cuaToi: boolean; xoaDuoc: boolean;
  /** N244: ảnh của bình luận (`task_comment`) — cùng lượt đọc danh sách; bình luận đã xoá: rỗng. */ tep: AttachmentRow[];
  /** N360: chỉ loại có người thả, theo thứ tự `CAM_XUC`. */ camXuc: CamXuc[];
  /** N635: có bản cũ để xem ở "đã sửa" (nội dung cũ chỉ đi đường `banCuBinhLuan`). */ coBanCu: boolean;
};
export type NguoiNhac = { id: number; ten: string | null; vai?: string | null };
/** Kết quả gửi / sửa: dòng + người vừa được thêm vào Theo dõi (web: "Đã thêm {tên} vào theo dõi · Hoàn tác"). */
export type DongGui = DongBinhLuan & { daThem: NguoiNhac[] };

export function docLoaiBinhLuan(v: unknown): LoaiBinhLuan {
  if (v === 'van_hanh' || v === 'case' || v === 'sos' || v === 'bc_ph_dot' || laChiXem(v) || (LOAI_GIAO as readonly unknown[]).includes(v)) return v as LoaiBinhLuan;
  throw badRequest('Loại việc không hợp lệ.');
}

const laQt = (p: Principal) => p.roleKeys.includes('system_admin');
/** Việc có danh sách Theo dõi (`viec_theo_doi`) — Case / SOS / việc chỉ xem thì không (N197: chỉ nhắc người đã xem được). */
const coTheoDoi = (loai: LoaiBinhLuan): loai is LoaiTheoDoi => loai !== 'case' && loai !== 'sos' && loai !== 'bc_ph_dot' && !laChiXem(loai);
/** "@" người chưa xem được → vào Theo dõi của việc (Đợt 3: cả Case / SOS). Việc chỉ xem (Kỳ vọng, Khai bậc, Ngày thi) không có Theo dõi → vẫn 400. */
const vaoTheoDoi = (loai: LoaiBinhLuan): boolean => coTheoDoi(loai) || loai === 'case' || loai === 'sos' || loai === 'bc_ph_dot';
/** Bảng theo dõi của việc: dòng nhắc lưu `k:{loại}` (như khuôn `theoDoiViec.ts`). */
const bangTd = (loai: LoaiBinhLuan): string => (loai === 'bc_ph_dot' ? 'k:bc_ph_dot' : loai);

type Cong = { tieuDe: string; studentId: number | null; them: () => number[]; /** N295 ⑥: người liên quan nhận tin dù chỉ theo dõi (họp vi phạm). */ rieng?: () => number[]; /** SOS: người phụ trách việc chính (nạp cùng `them()`) — PR-TB2 XM-1. */ pt?: number[]; /** Chi nhánh của việc (việc có Theo dõi). */ cn?: () => number | null; damBao?: () => void;
  /** N220: chỉ được bình luận nhờ hệ việc này (không xem được việc) — "@" không mở quyền xem. */ chiBl?: He;
  /** Đợt 8: chỉ qua cổng nhờ từng giữ việc đã giao đi — đọc được, không viết. */ chiDoc?: true;
  /** PR-38c: việc chỉ xem — thêm người gợi ý "@" (Head / GĐCN chi nhánh + GV đang dạy lớp), vẫn lọc `xemDuoc`; không phải người nhận chuông. */ ung?: () => number[];
  /** Đợt 7: khoá dòng Công việc (Theo dõi BC đợt) — link chuông. */ khoa?: string };
/** N220: `p` thuộc hệ việc và còn vai ở chi nhánh của việc chính (hoặc BPXL); N287: người được chọn tay (`qua`) — còn vai ở đâu cũng được. Vai đã nạp trong `p` — 0 câu. */
const trongHe = (p: Principal, he: He | null) => !!he && ((he.qua.has(p.userId) && p.grants.length > 0)
  || (he.ids.has(p.userId) && p.grants.some((g) => g.branchId === null || g.branchId === he.cn || g.roleKey === VAI_BPXL)));

/** Cổng bình luận: đọc được việc, hoặc (N220) thuộc hệ việc. Ngoài cả hai: 403 / 404 như đường đọc việc đó. */
export function congBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number): Cong {
  try { return congViec(p, loai, id); } catch (e: any) {
    if (e?.status !== 403 && e?.status !== 404) throw e;
    const he = heCua(loai, id);
    if (!he || !trongHe(p, he)) throw e;
    return { ...congViec(null, loai, id), chiBl: he };
  }
}

/** Cổng đọc việc (`p` null = không kiểm, người đã qua cổng hệ) + (khi gửi) tiêu đề / người nhận chuông ngoài dòng theo dõi. */
function congViec(p: Principal | null, loai: LoaiBinhLuan, id: number): Cong {
  if (loai === 'van_hanh') {
    const m = p ? mucXemViec(p, id) : 'du';
    /* Chỉ đọc nhờ danh sách (Admin, Lead BPXL) — vẫn bình luận được nếu vốn qua cổng hệ của tuyến (`congBinhLuan`). */
    if (m === 'doc') { const he = heCua(loai, id); return { ...congViec(null, loai, id), ...(he && trongHe(p!, he) ? { chiBl: he } : { chiDoc: true as const }) }; }
    if (!m) throw forbidden('Việc này ngoài phạm vi của bạn.');
    /* PR-35b (N152 · N267): người chỉ thấy bước trong Tuyến đọc + trả lời bình luận, nhưng chỉ đọc → "@" theo luật người chỉ-bình-luận (không tạo Theo dõi). */
    return { tieuDe: '', studentId: null, ...(m === 'tuyen' ? { chiBl: heCua('van_hanh', id) ?? { ids: new Set<number>(), qua: new Set<number>(), cn: null } } : {}),
      cn: () => (db().prepare('SELECT branch_id FROM tasks WHERE id = ?').get(id) as { branch_id: number | null } | undefined)?.branch_id ?? null,
      them: () => {
        const t = db().prepare('SELECT created_by FROM tasks WHERE id = ?').get(id) as { created_by: number | null } | undefined;
        return t?.created_by ? [t.created_by] : [];
      } };
  }
  if (loai === 'sos') {   // việc chính SOS (id = lần thi) — panel mở qua tuyến Phối hợp của lượt: cùng cổng đọc
    if (p) kiemXemTuyen(p, { loai: 'phoi_hop', khoa: String(id) });
    const o = { tieuDe: 'SOS', studentId: null as number | null, pt: [] as number[], them: () => {   // chỉ khi gửi: đọc việc chính một lần (tên + người nhận chuông)
      const c = chaCuaLuot([id], p ?? undefined).get(id);
      if (c) { o.tieuDe = c.ten; o.studentId = c.studentId; o.pt = c.phuTrach?.id ? [c.phuTrach.id] : []; }
      return c ? [c.phuTrach?.id, ...c.theoDoi.map((t) => t.id)].filter((u): u is number => !!u) : [];
    } };
    return o;
  }
  if (laChiXem(loai)) return congChiXem(p, loai, id);
  if (loai === 'bc_ph_dot') {
    /* Đợt 7 · Việc 4: cổng = cổng khuôn của dòng (`viecCua` theoDoiViec.ts: vai theo dõi BC của chi nhánh, hoặc người theo dõi dòng). Chuông: Admin chi nhánh (người làm việc)
       + người theo dõi. `p` null không xảy ra (không có hệ việc). Không import theoDoiViec.ts / theoDoiBcPh.ts (vòng nạp module) — vai = `VAI_XEM_TD`. Một câu. */
    const k = db().prepare(`SELECT khoa, nhan, (SELECT json_group_array(user_id) FROM viec_theo_doi WHERE loai = 'k:bc_ph_dot' AND ref_id = ?1) AS td
        FROM viec_khoa WHERE id = ?1 AND loai = 'bc_ph_dot'`).get(id) as { khoa: string; nhan: string | null; td: string } | undefined;
    const cn = Number(/^bc-dot:(\d+):/.exec(k?.khoa ?? '')?.[1]);
    if (!k || !cn) throw notFound('Không tìm thấy việc.');
    const td = JSON.parse(k.td) as number[];
    const vai = p!.grants.some((g) => ['office_admin', 'manager', 'branch_director', 'system_admin'].includes(g.roleKey) && (g.branchId == null || g.branchId === cn));
    if (!vai && !td.includes(p!.userId)) throw forbidden('Bạn không xem được việc này.');
    return { tieuDe: k.nhan ? tenDotBcPh(k.nhan) : 'Báo cáo PH', studentId: null, khoa: k.khoa, them: () => [...nguoiVaiCuaChiNhanh(cn, 'office_admin'), ...td] };
  }
  if (loai === 'case') {
    const { c, giu } = kiemXemCase(p!, id);   // `p` null chỉ khi qua cổng hệ; `heCua` không dựng hệ cho Case
    return { tieuDe: caseTitleOf(c), studentId: c.eff_student_id ?? null, them: () => [c.owner_user_id, ...giu.values()].filter((u): u is number => typeof u === 'number' && u > 0) };
  }
  return docViecBinhLuan(p, loai, id);
}

/**
 * PR-38c: cổng việc chỉ xem = cổng đọc của CHÍNH panel việc đó (cùng thông báo 403). Người nhận chuông = người giữ việc theo luật của dòng Công việc:
 * Xét kỳ vọng · Nhập dự kiến thi → Head chi nhánh (`headCua`, N74); Khai bậc → GVCN lớp, không GVCN → Head (mywork "PR-B"). Một câu đọc chi nhánh / em.
 */
function congChiXem(p: Principal | null, loai: LoaiChiXem, id: number): Cong {
  if (loai === 'ngay_thi') {
    const r = db().prepare(`SELECT COALESCE(sc.student_id, a.student_id) AS sid, s.branch_id AS cn, s.full_name AS ten FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
        LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id LEFT JOIN students s ON s.id = COALESCE(sc.student_id, a.student_id) WHERE iv.id = ?`).get(id) as { sid: number | null; cn: number | null; ten: string | null } | undefined;
    if (p) {
      if (!r?.sid) throw notFound('Không tìm thấy việc.');
      requireViewStudent(p, r.sid);
    }
    return { tieuDe: `Nhập dự kiến thi · ${r?.ten ?? 'HV'}`, studentId: r?.sid ?? null, them: () => [headCua(r?.cn)].filter((u): u is number => !!u),
      ung: () => headGdcnO(r?.cn).map((x) => x.u) };
  }
  const l = db().prepare('SELECT code, branch_id AS cn FROM classes WHERE id = ?').get(id) as { code: string; cn: number | null } | undefined;
  let chiDoc = false;
  if (p) {
    /* Quyền trước (như `lopNguon`) — người không quyền nhận 403 dù lớp có hay không. */
    /* Đợt 3 (N287 ③, bấm thử): người phụ trách / theo dõi đúng việc này (khoá dựng từ id) đọc + bình luận được, không xét chi nhánh — chỉ hỏi khi quyền sẵn có hỏng. */
    const khoa = `${loai === 'ky_vong' ? 'kyvong' : 'khai_bac'}:${id}`;
    /* Đợt 8: người chỉ từng giữ việc (đã giao đi) đọc được, không viết (`chiDoc`) — câu thứ hai chỉ khi đã qua cổng nhờ việc. */
    const nguoiViec = () => { const vai = laNguoiCuaKhoa(p.userId, loai, khoa); if (vai && !laNguoiCuaKhoa(p.userId, loai, khoa, false)) chiDoc = true; return !!vai; };
    if (loai === 'ky_vong') { if (!can(p, PERMISSIONS.REQUEST_APPROVE, { classId: id }) && !nguoiViec()) throw forbidden('Chỉ Head mới đánh được Kỳ vọng.'); }
    else { try { requireViewClass(p, id); } catch (e) { if (!nguoiViec()) throw e; } }
    if (!l) throw notFound('Không tìm thấy lớp.');
  }
  const ung = () => [...headGdcnO(l?.cn).map((x) => x.u), ...(db().prepare(`SELECT user_id AS u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND effective_to IS NULL`)
    .all(id) as { u: number }[]).map((x) => x.u)];
  const doc = chiDoc ? { chiDoc: true as const } : {};
  return loai === 'ky_vong'
    ? { ...doc, ung, tieuDe: `Xét kỳ vọng sau lên FT · ${l?.code ?? ''}`, studentId: null, them: () => [headCua(l?.cn)].filter((u): u is number => !!u) }
    : { ...doc, ung, tieuDe: `Xác nhận cấp bậc vi phạm HV cũ · ${l?.code ?? ''}`, studentId: null, them: () => [gvcnCuaLop(id) ?? headCua(l?.cn)].filter((u): u is number => !!u) };
}

/* Vai ngắn cạnh tên (mockup): vai đang hoạt động "cao" nhất — một câu con trong câu đọc, không câu thêm. */
const VAI_SQL = (u: string) => `(SELECT r.key FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ${u} AND ur.status = 'active'
      ORDER BY CASE r.key WHEN 'system_admin' THEN 0 WHEN 'manager' THEN 1 WHEN 'branch_director' THEN 2 WHEN 'cx' THEN 3 WHEN 'lead_consultant' THEN 4
        WHEN 'consultant' THEN 5 WHEN 'teacher' THEN 6 WHEN 'scheduler' THEN 7 ELSE 8 END LIMIT 1)`;
const CHON = `SELECT b.id, b.loai, b.ref_id, b.cha_id, b.nguoi_id, u.full_name AS ten, b.noi_dung, b.tao_luc, b.sua_luc, b.xoa_luc, b.ban_cu IS NOT NULL AS co_ban_cu, tu.full_name AS tra_loi_ten,
    ${VAI_SQL('b.nguoi_id')} AS vai
  FROM viec_binh_luan b LEFT JOIN users u ON u.id = b.nguoi_id
  LEFT JOIN viec_binh_luan tl ON tl.id = b.tra_loi_id AND tl.id != b.cha_id LEFT JOIN users tu ON tu.id = tl.nguoi_id`;

const raDong = (p: Principal, r: any, tep: AttachmentRow[] = [], camXuc: CamXuc[] = []): DongBinhLuan => ({
  id: r.id, chaId: r.cha_id ?? null, nguoi: { id: r.nguoi_id, ten: r.ten ?? null, vai: r.vai ?? null },
  noiDung: r.xoa_luc ? null : r.noi_dung, taoLuc: r.tao_luc, suaLuc: r.sua_luc ?? null, traLoi: r.tra_loi_ten ?? null,
  cuaToi: r.nguoi_id === p.userId, xoaDuoc: !r.xoa_luc && (r.nguoi_id === p.userId || laQt(p)), tep: r.xoa_luc ? [] : tep, camXuc: r.xoa_luc ? [] : camXuc, coBanCu: !r.xoa_luc && !!r.co_ban_cu,
});

/** N360: cảm xúc của nhiều bình luận — MỘT câu (0 bình luận: 0 câu). */
function camXucCua(p: Principal, ids: readonly number[]): Map<number, CamXuc[]> {
  const kq = new Map<number, CamXuc[]>();
  if (!ids.length) return kq;
  const dong = db().prepare(`SELECT c.binh_luan_id AS b, c.loai, c.nguoi_id AS u, u.full_name AS ten FROM viec_binh_luan_cam_xuc c JOIN users u ON u.id = c.nguoi_id
    WHERE c.binh_luan_id IN (${DS_JSON}) AND c.bo_luc IS NULL ORDER BY c.luc, u.full_name`).all(JSON.stringify(ids)) as { b: number; loai: string; u: number; ten: string | null }[];
  for (const b of new Set(dong.map((d) => d.b))) {
    kq.set(b, CAM_XUC.flatMap(([loai]) => {
      const ds = dong.filter((d) => d.b === b && d.loai === loai);
      return ds.length ? [{ loai, n: ds.length, toi: ds.some((d) => d.u === p.userId), ten: ds.filter((d) => d.u !== p.userId).map((d) => d.ten ?? '?') }] : [];
    }));
  }
  return kq;
}

/**
 * GET của khối Bình luận: danh sách + `chiDoc` (web ẩn ô viết). Viết được hay không tính theo TỪNG việc, bằng đúng cổng của `vietBinhLuan` với quyền thật `p` (route bỏ phần xem kéo dài N550, như mọi request ghi);
 * `pXem` = quyền đọc của đường GET (có thể mở thêm theo N368 ④). Người viết được: không thêm câu nào.
 */
export function docBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number, pXem: Principal = p): { chiDoc: boolean; ds: DongBinhLuan[] } {
  try {
    const { chiDoc } = congBinhLuan(p, loai, id);
    return { chiDoc: !!chiDoc, ds: dsSauCong(p, loai, id) };
  } catch (e: any) {
    if (pXem === p || (e?.status !== 403 && e?.status !== 404)) throw e;
    return { chiDoc: true, ds: dsBinhLuan(pXem, loai, id).map((d) => ({ ...d, cuaToi: false, xoaDuoc: false })) };   // cổng ghi đã đóng: không mời Sửa, Xoá bình luận cũ
  }
}

/** Danh sách của một việc — MỘT câu. Cũ trên, mới dưới; dòng đã xoá chỉ còn khi là gốc của luồng còn trả lời. */
export function dsBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number): DongBinhLuan[] {
  congBinhLuan(p, loai, id);
  return dsSauCong(p, loai, id);
}
function dsSauCong(p: Principal, loai: LoaiBinhLuan, id: number): DongBinhLuan[] {
  const rows = db().prepare(`${CHON} WHERE b.loai = ?1 AND b.ref_id = ?2 AND (b.xoa_luc IS NULL
      OR (b.cha_id IS NULL AND EXISTS (SELECT 1 FROM viec_binh_luan c WHERE c.cha_id = b.id AND c.xoa_luc IS NULL))) ORDER BY b.id`).all(loai, id) as any[];
  const tep = tepCuaNhieu('task_comment', rows.filter((r) => !r.xoa_luc).map((r) => r.id as number));   // N244: một câu cho ảnh của mọi bình luận
  const cx = camXucCua(p, rows.map((r) => r.id as number));
  /* N244 ⑤: chữ HOẶC ảnh — dòng chỉ-ảnh mà ảnh chưa tải lên được / đã gỡ hết thì không hiện. */
  return rows.filter((r) => r.xoa_luc || r.noi_dung || tep.get(r.id)?.length).map((r) => raDong(p, r, tep.get(r.id), cx.get(r.id)));
}

/** N244: quyền tệp `task_comment` — xem = cổng bình luận của việc; thêm / gỡ = CHỈ người viết (bình luận chưa xoá) còn qua cổng. */
export function binhLuanOwnerAccess(id: number) {
  const r = db().prepare('SELECT loai, ref_id, nguoi_id, xoa_luc FROM viec_binh_luan WHERE id = ?').get(id) as { loai: LoaiBinhLuan; ref_id: number; nguoi_id: number; xoa_luc: string | null } | undefined;
  if (!r) throw notFound('Không tìm thấy bình luận.');
  const xem = (p: Principal) => {
    if (r.xoa_luc) throw notFound('Bình luận đã xoá.');
    congBinhLuan(p, r.loai, r.ref_id);
  };
  return {
    requireView: xem,
    requireEdit: (p: Principal) => {
      if (r.nguoi_id !== p.userId) throw forbidden('Chỉ người viết bình luận thêm / gỡ được ảnh của bình luận.');
      xem(p);
    },
  };
}

const motDong = (id: number): any => db().prepare(`${CHON} WHERE b.id = ?`).get(id);
const tepBl = (id: number) => tepCuaNhieu('task_comment', [id]).get(id);

/** N244 ⑤ (PR-39): `coAnh` = bình luận mới kèm ảnh (tải lên ngay sau khi có id) → chữ được trống; dòng trống mà không ảnh không hiện (`dsBinhLuan`). */
const docChu = (v: unknown, coAnh = false): string => {
  const s = chuTuDo(v, 'Bình luận', TRAN_CHU_DAI);
  if (!s && !coAnh) throw badRequest('Bình luận trống — gõ nội dung hoặc dán ảnh rồi gửi.');
  return s ?? '';
};

// ---------------------------------------------------------------- N197: nhắc người

/** `nhac` từ web: ≤ 20 id nguyên dương, bỏ trùng, bỏ chính mình. */
function docNhac(v: unknown, p: Principal): number[] {
  if (v == null) return [];
  if (!Array.isArray(v) || v.length > 20) throw badRequest('Danh sách người được nhắc không hợp lệ (tối đa 20 người).');
  const ids = [...new Set(v.map(Number))];
  if (ids.some((u) => !Number.isInteger(u) || u <= 0)) throw badRequest('Danh sách người được nhắc không hợp lệ.');
  return ids.filter((u) => u !== p.userId);
}

const tenCua = (ids: readonly number[]): NguoiNhac[] => ids.length
  ? db().prepare(`SELECT id, full_name AS ten FROM users WHERE id IN (${DS_JSON}) ORDER BY id`).all(JSON.stringify(ids)) as NguoiNhac[] : [];

/** Người `uid` có mở được việc không — cổng đọc VIỆC (403 / 404 = không). */
function xemDuoc(uid: number, loai: LoaiBinhLuan, id: number): boolean {
  try { congViec(loadPrincipal(uid), loai, id); return true; } catch (e: any) { if (e?.status === 403 || e?.status === 404) return false; throw e; }
}
/** Người nào BÌNH LUẬN được: xem được việc, hoặc thuộc hệ việc (`he` chưa có → dựng MỘT lần cho cả danh sách). */
// ponytail: mỗi người một lần nạp quyền ("@" trong hệ) — hệ vài chục người thì nạp vai theo lô.
function binhLuanDuoc(loai: LoaiBinhLuan, id: number, he?: He | null): (uid: number) => boolean {
  return (uid) => trongHe(loadPrincipal(uid), he === undefined ? (he = heCua(loai, id)) : he) || xemDuoc(uid, loai, id);
}

type KiemNhac = { ids: number[]; chuaXem: number[] };
/** NGOÀI tx, trước khi ghi: người được nhắc hợp lệ? → ai chưa xem được việc (sẽ vào Theo dõi). Một câu kiểm + mỗi người một lần kiểm quyền đọc (≤ 20). */
function kiemNhac(loai: LoaiBinhLuan, id: number, v: Cong, ids: number[]): KiemNhac {
  if (!ids.length) return { ids, chuaXem: [] };
  /* N220: người chỉ-bình-luận không xem được việc → không được mở quyền xem cho ai: chỉ "@" người đã bình luận được, không thêm Theo dõi. */
  if (v.chiBl) {
    const duoc = binhLuanDuoc(loai, id, v.chiBl);
    const ngoaiHe = ids.filter((u) => !duoc(u));
    if (ngoaiHe.length) throw loi(400, '{ten} chưa bình luận được ở việc này — chỉ nhắc được người đã liên quan tới việc.', { ten: tenCua(ngoaiHe).map((n) => n.ten ?? '?').join(', ') });
    return { ids, chuaXem: [] };
  }
  const json = JSON.stringify(ids);
  const rows = db().prepare(coTheoDoi(loai) ? `SELECT CAST(j.value AS INTEGER) AS u FROM json_each(?) j WHERE ${CON_LAM('j.value')}`
    : `SELECT id AS u FROM users WHERE id IN (${DS_JSON}) AND status = 'active' AND deleted_at IS NULL`).all(json) as { u: number }[];
  const ok = new Set(rows.map((r) => r.u));
  const ngoai = ids.filter((u) => !ok.has(u));
  if (ngoai.length) throw loi(400, '{ten} không còn tài khoản đang hoạt động — bỏ nhắc người này rồi gửi lại.', { ten: tenCua(ngoai).map((n) => n.ten ?? '?').join(', ') });
  /* Case / SOS / việc chỉ xem: người trong hệ việc bình luận được thì nhắc được. */
  const xem = coTheoDoi(loai) ? (u: number) => xemDuoc(u, loai, id) : binhLuanDuoc(loai, id);
  const chuaXem = ids.filter((u) => !xem(u));
  /* security-review: vào Theo dõi = được đọc việc → người nhận qua cùng luật chọn người theo dõi (`kiemNguoiNhanLo`: N287 — mọi tài khoản còn làm việc). */
  if (chuaXem.length && vaoTheoDoi(loai)) kiemNguoiNhanLo(chuaXem);
  else if (chuaXem.length) throw loi(400, '{ten} chưa xem được việc này — chỉ nhắc được người đã xem được việc.', { ten: tenCua(chuaXem).map((n) => n.ten ?? '?').join(', ') });
  return { ids, chuaXem };
}

/** TRONG tx: người chưa xem được → Theo dõi (nguồn 'tag') + Nhật ký; chuông "nhắc bạn" cho mọi người được nhắc. Trả người vừa vào Theo dõi. */
function apNhac(p: Principal, loai: LoaiBinhLuan, id: number, v: Cong, blId: number, k: KiemNhac, noiDung: string, tieuDe: string, duong: string | null): NguoiNhac[] {
  if (!k.ids.length) return [];
  const them: number[] = [];
  if (k.chuaXem.length && coTheoDoi(loai)) {
    v.damBao?.();
    const cn = v.cn!();
    for (const u of k.chuaXem) if (themTheoDoiDong(loai, id, [u], 'tag', p.userId, cn)) { ghiLan(loai, id, 'theo_doi', null, u, p.userId); them.push(u); }
  } else if (k.chuaXem.length && vaoTheoDoi(loai)) {
    /* Đợt 3: Case / SOS — cùng bảng theo dõi của Case (`theoDoiViec.ts`) / việc chính SOS (`sosCha.ts`); lịch sử `viec_giao_lan` như hai nơi đó. Một câu mỗi bảng. */
    const luc = nowIso(), json = JSON.stringify(k.chuaXem);
    const moi = (db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc) SELECT ?1, ?2, CAST(value AS INTEGER), 'tag', ?3, ?4 FROM json_each(?5) WHERE true
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING RETURNING user_id`).all(bangTd(loai), id, p.userId, luc, json) as { user_id: number }[]).map((r) => r.user_id);
    if (moi.length) db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) SELECT ?1, ?2, 'theo_doi', NULL, value, ?3, ?4 FROM json_each(?5)`)
      .run(bangTd(loai), id, p.userId, luc, JSON.stringify(moi.map(String)));
    them.push(...moi);
  }
  const ten = p.fullName ?? 'Ai đó';
  const duongU = duongTheoNguoi(loai, id, blId, duong);
  notifyLo(k.ids.map((u) => ({ nhom: 'viec', userId: u, kind: 'giao_viec', title: `${ten} nhắc bạn trong bình luận · ${(v.chiBl && coTheoDoi(loai) && loai !== 'van_hanh' && kinVeCon(loadPrincipal(u), loai, id)?.ten) || tenTin(loai, tieuDe)}`, body: noiDung.slice(0, 160),
    entityType: v.studentId ? 'student' : null, entityId: v.studentId, dedupKey: `bl:nhac:${blId}:${u}`, duong: duongU(u) })));
  return tenCua(them);
}

/** PR-38c: khoá dòng Công việc của việc chỉ xem (link chuông mở đúng panel). */
const KHOA_CHI_XEM: Record<LoaiChiXem, string> = { ky_vong: 'kyvong', khai_bac: 'khai_bac', ngay_thi: 'moc' };
/** Đường chuông của một dòng bình luận. */
const duongBl = (loai: LoaiBinhLuan, id: number, v: Cong, blId: number): string | null => loai === 'sos' ? `/cong-viec?viec=sos_cha:${id}&bl=${blId}`
  : laChiXem(loai) ? `/cong-viec?viec=${KHOA_CHI_XEM[loai]}:${id}&bl=${blId}`
  : loai === 'case' ? (v.studentId ? `/hoc-vien/${v.studentId}?case=${id}&bl=${blId}` : null)
  : loai === 'bc_ph_dot' ? `/cong-viec?viec=${encodeURIComponent(v.khoa ?? '')}&bl=${blId}` : `/cong-viec?theo-doi=${loai}:${id}&bl=${blId}`;
/** Đợt 3 (bấm thử, N316 ②): Case — người theo dõi (vd được "@", không mở được hồ sơ HV) mở thẳng panel Case ở tab Đang theo dõi; người khác giữ `duong`. Một câu. */
function duongTheoNguoi(loai: LoaiBinhLuan, id: number, blId: number, duong: string | null): (u: number) => string | null {
  if (loai !== 'case' && loai !== 'bc_ph_dot') return () => duong;
  const td = new Set((db().prepare(`SELECT user_id AS u FROM viec_theo_doi WHERE loai = ? AND ref_id = ?`).all(bangTd(loai), id) as { u: number }[]).map((r) => r.u));
  return (u) => (td.has(u) ? `/cong-viec?theo-doi=${loai}:${id}&bl=${blId}` : duong);
}

/**
 * Danh sách "@" — tải MỘT lần khi gõ "@" lần đầu (web lọc). Việc có Theo dõi + Case / SOS (Đợt 3): MỘT câu (N287: mọi tài khoản còn làm việc, người liên quan
 * đứng trước, trừ mình). Việc chỉ xem: người liên quan mà bình luận được — không lộ người ngoài.
 */
export function nguoiNhac(p: Principal, loai: LoaiBinhLuan, id: number): NguoiNhac[] {
  const v = congBinhLuan(p, loai, id);
  if (vaoTheoDoi(loai) && !v.chiBl) {
    const lienQuan = coTheoDoi(loai) ? v.pt ?? v.them() : v.them();   // SOS: `them()` đọc việc chính (người giữ, theo dõi, HV) — `pt` chỉ có sau lượt đọc đó
    return db().prepare(`SELECT u.id, u.full_name AS ten, ${VAI_SQL('u.id')} AS vai FROM users u WHERE u.id != ?1 AND ${CON_LAM('u.id')}
        ORDER BY u.id NOT IN (SELECT value FROM json_each(?2) UNION SELECT user_id FROM viec_theo_doi WHERE loai = ?6 AND ref_id = ?4
          UNION SELECT nguoi_id FROM viec_binh_luan WHERE loai = ?3 AND ref_id = ?4 UNION SELECT consultant_user_id FROM students WHERE id = ?5 AND consultant_user_id IS NOT NULL
          UNION SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status = 'active' AND ta.effective_to IS NULL
            WHERE e.student_id = ?5 AND e.status = 'active'), u.full_name, u.id`).all(p.userId, JSON.stringify(lienQuan), loai, id, v.studentId, bangTd(loai)) as NguoiNhac[];
  }
  const viet = (db().prepare('SELECT DISTINCT nguoi_id AS u FROM viec_binh_luan WHERE loai = ? AND ref_id = ?').all(loai, id) as { u: number }[]).map((r) => r.u);
  /* + TVV và GV đang dạy lớp hiện tại của em (người thường xem được Case / SOS của em) — vẫn lọc `xemDuoc` bên dưới. */
  const them = v.them();
  const quanHv = v.studentId ? (db().prepare(`SELECT consultant_user_id AS u FROM students WHERE id = ?1 AND consultant_user_id IS NOT NULL
      UNION SELECT ta.user_id FROM enrollments e JOIN teacher_assignments ta ON ta.class_id = e.class_id AND ta.status = 'active' AND ta.effective_to IS NULL
      WHERE e.student_id = ?1 AND e.status = 'active'`).all(v.studentId) as { u: number }[]).map((r) => r.u) : [];
  const ung = [...new Set([...them, ...viet, ...quanHv, ...(v.chiBl?.ids ?? []), ...(v.ung?.() ?? [])])].filter((u) => u !== p.userId);
  if (!ung.length) return [];
  const ds = db().prepare(`SELECT u.id, u.full_name AS ten, ${VAI_SQL('u.id')} AS vai FROM users u WHERE u.id IN (${DS_JSON}) AND u.status = 'active' AND u.deleted_at IS NULL
      ORDER BY u.full_name, u.id`).all(JSON.stringify(ung)) as NguoiNhac[];
  const duoc = binhLuanDuoc(loai, id, v.chiBl);
  return ds.filter((n) => duoc(n.id));
}

/** Hoàn tác "Đã thêm {tên} vào theo dõi": người viết bỏ đúng dòng Theo dõi nguồn 'tag' do chính mình thêm; bình luận giữ nguyên. Lặp lại không lỗi. */
export function boNhac(p: Principal, blId: number, body: { userIds?: unknown }): { ok: true } {
  const { r } = dongCuaToi(p, blId, false);
  const loai = docLoaiBinhLuan(r.loai);
  const ids = docNhac(body.userIds, p);
  const nhac = JSON.parse(r.nhac ?? '[]') as number[];
  if (!(coTheoDoi(loai) || loai === 'bc_ph_dot') || !ids.length || ids.some((u) => !nhac.includes(u))) throw badRequest('Người này không được nhắc trong bình luận này.');
  tx(() => {
    for (const u of ids) {
      if (db().prepare(`DELETE FROM viec_theo_doi WHERE loai = ? AND ref_id = ? AND user_id = ? AND nguon = 'tag' AND them_boi = ?`).run(bangTd(loai), r.ref_id, u, p.userId).changes) {
        ghiLan(bangTd(loai) as LoaiTheoDoi, r.ref_id, 'theo_doi', u, null, p.userId);
      }
    }
  });
  return { ok: true };
}

// ---------------------------------------------------------------- viết · sửa · xoá

/** Viết bình luận / trả lời (`traLoiId`, `nhac`) → dòng vừa lưu (web chỉ thêm dòng này). Chuông + Theo dõi trong cùng tx. */
export function vietBinhLuan(p: Principal, loai: LoaiBinhLuan, id: number, body: { noiDung?: unknown; traLoiId?: unknown; nhac?: unknown; coAnh?: unknown }): DongGui {
  const v = congBinhLuan(p, loai, id);
  if (v.chiDoc) throw forbidden('Việc này đã chuyển cho người khác — bạn chỉ xem.');
  const noiDung = docChu(body.noiDung, body.coAnh === true);
  const chuBao = noiDung || 'Ảnh';   // chuông / Theo dõi của bình luận chỉ có ảnh
  const k = kiemNhac(loai, id, v, docNhac(body.nhac, p));
  let tl: any = null;
  if (body.traLoiId != null) {
    const tid = Number(body.traLoiId);
    if (!Number.isInteger(tid)) throw badRequest('Bình luận được trả lời không hợp lệ.');
    tl = db().prepare('SELECT id, cha_id, nguoi_id, xoa_luc FROM viec_binh_luan WHERE id = ? AND loai = ? AND ref_id = ?').get(tid, loai, id);
    if (!tl) throw notFound('Không thấy bình luận được trả lời.');
    if (tl.xoa_luc) throw conflict('Bình luận này vừa bị xoá — chữ của bạn còn nguyên, gửi thành bình luận mới nếu cần.');
  }
  const cha: number | null = tl ? tl.cha_id ?? tl.id : null;
  return tx(() => {
    const moi = Number(db().prepare(`INSERT INTO viec_binh_luan (loai, ref_id, cha_id, tra_loi_id, nguoi_id, noi_dung, tao_luc, nhac) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(loai, id, cha, tl?.id ?? null, p.userId, noiDung, nowIso(), k.ids.length ? JSON.stringify(k.ids) : null).lastInsertRowid);
    /* Trả lời: + người viết dòng gốc + người viết dòng được trả lời. */
    const goc = cha != null && cha !== tl.id ? (db().prepare('SELECT nguoi_id FROM viec_binh_luan WHERE id = ?').get(cha) as { nguoi_id: number } | undefined)?.nguoi_id : null;
    const traLoi: number[] = [...(tl ? [tl.nguoi_id] : []), ...(goc ? [goc] : [])];
    const them = [...v.them(), ...traLoi];
    const ten = p.fullName ?? 'Ai đó';
    const nhan = tl ? `${ten} trả lời bình luận` : `${ten} bình luận`;
    const duong = duongBl(loai, id, v, moi);
    let tieuDe = v.tieuDe;
    if (!coTheoDoi(loai)) {   // Case · SOS · việc chỉ xem (PR-38c): không danh sách Theo dõi — chuông thẳng
      const ds = [...new Set(them)].filter((u) => u !== p.userId && !k.ids.includes(u));
      const duongU = duongTheoNguoi(loai, id, moi, duong);   // N197: người được nhắc nhận chuông "nhắc bạn" thay chuông này
      /* PR-TB2 XM-1 (PTA 12/12): người phụ trách + người được trả lời `biet`; người theo dõi còn lại của SOS `bo` (Case: `them` chỉ gồm người phụ trách / giữ). */
      notifyLo(ds.map((u) => ({ nhom: loai === 'sos' && !v.pt!.includes(u) && !traLoi.includes(u) ? 'bo' as const : 'biet' as const, userId: u, kind: 'giao_viec', title: `${nhan} · ${v.tieuDe}`, body: chuBao.slice(0, 160), entityType: v.studentId ? 'student' : null, entityId: v.studentId,
        dedupKey: `bl:${loai}:${id}:${moi}`, duong: duongU(u), cuaBan: traLoi.includes(u) })));
    } else {
      tieuDe = v.tieuDe || (db().prepare('SELECT title FROM tasks WHERE id = ?').get(id) as { title: string } | undefined)?.title || '';
      /* Chủ SP 17/12 (TVV bấm tin bình luận không thấy việc): người phụ trách THEO LUẬT (cột rỗng — TVV của em) nhận như người phụ trách; link theo từng người:
         phụ trách `?viec=…&bl=` (việc của mình), người theo dõi `?theo-doi=…&bl=` — trước: mọi người `?theo-doi=`, phụ trách theo luật bị bỏ (nhóm `bo`). */
      baoTheoDoiLo(loai, [{ id, suKien: 'binh_luan', nhan, tieuDe, chiTiet: chuBao, khoa: moi, studentId: v.studentId, them, traLoi, boQua: k.ids, bl: moi, phuTrach: v.pt, rieng: v.rieng?.() }], p.userId);
    }
    const daThem = apNhac(p, loai, id, v, moi, k, chuBao, tieuDe, duong);
    return { ...raDong(p, motDong(moi)), daThem };
  });
}

/** Dòng của chính người gọi (hoặc Quản trị khi `qt`) + cổng đọc việc của nó. */
function dongCuaToi(p: Principal, blId: number, qt: boolean): { r: any; v: Cong } {
  const r = db().prepare('SELECT id, loai, ref_id, nguoi_id, noi_dung, sua_luc, xoa_luc, nhac, ban_cu FROM viec_binh_luan WHERE id = ?').get(blId) as any;
  if (!r) throw notFound('Không thấy bình luận.');
  const v = congBinhLuan(p, docLoaiBinhLuan(r.loai), r.ref_id);
  if (r.nguoi_id !== p.userId && !(qt && laQt(p))) throw forbidden(qt ? 'Chỉ người viết hoặc Quản trị xoá được bình luận này.' : 'Chỉ người viết sửa được bình luận này.');
  return { r, v };
}

/** N635: một bản cũ — chữ cũ, lúc nó bị thay. `truoc` (chỉ bản đầu): dấu "đã sửa" có từ trước khi giữ bản cũ, Hoàn tác thì trả lại. */
type BanCu = { chu: string; luc: string; truoc?: string };
const docBanCu = (s: string | null): BanCu[] => JSON.parse(s ?? '[]');

/**
 * Sửa chữ: bản đang có vào cuối `ban_cu` cùng lúc ghi chữ mới. `suaLuc` = lần sửa người gửi đã thấy, khác thì 409 (hai nơi cùng sửa, không đè).
 * `hoanTac`: bỏ bản cuối, trả chữ và dấu "đã sửa" như trước lần sửa đó. Thêm người nhắc MỚI → áp như viết mới cho người đó. Dòng đã xoá: 409.
 */
export function suaBinhLuan(p: Principal, blId: number, body: { noiDung?: unknown; nhac?: unknown; suaLuc?: unknown; hoanTac?: unknown }): DongGui {
  const { r, v } = dongCuaToi(p, blId, false);
  if (r.xoa_luc) throw conflict('Bình luận này đã bị xoá.');
  const DOI = 'Bình luận này vừa được sửa ở nơi khác.';
  if ('suaLuc' in body && (body.suaLuc ?? null) !== r.sua_luc) throw conflict(DOI);
  const ban = docBanCu(r.ban_cu);
  const ghi = (chu: string, luc: string | null, nhac: string | null, ds: BanCu[]) => {
    if (!db().prepare('UPDATE viec_binh_luan SET noi_dung = ?, sua_luc = ?, nhac = ?, ban_cu = ? WHERE id = ? AND sua_luc IS ? AND xoa_luc IS NULL')
      .run(chu, luc, nhac, ds.length ? JSON.stringify(ds) : null, blId, r.sua_luc).changes) throw conflict(DOI);
  };
  if (body.hoanTac === true) {
    const cuoi = ban.pop();
    if (!cuoi) throw conflict('Không còn bản cũ để hoàn tác.');
    ghi(cuoi.chu, ban.at(-1)?.luc ?? cuoi.truoc ?? null, r.nhac, ban);
    return { ...raDong(p, motDong(blId), tepBl(blId), camXucCua(p, [blId]).get(blId)), daThem: [] };
  }
  const noiDung = docChu(body.noiDung);
  const loai = docLoaiBinhLuan(r.loai);
  const cu = JSON.parse(r.nhac ?? '[]') as number[];
  const k = kiemNhac(loai, r.ref_id, v, docNhac(body.nhac, p).filter((u) => !cu.includes(u)));
  if (noiDung === r.noi_dung && !k.ids.length) return { ...raDong(p, motDong(blId), tepBl(blId), camXucCua(p, [blId]).get(blId)), daThem: [] };
  return tx(() => {
    const doi = noiDung !== r.noi_dung, luc = doi ? nowIso() : r.sua_luc;
    ghi(noiDung, luc, cu.length || k.ids.length ? JSON.stringify([...cu, ...k.ids]) : null,
      doi ? [...ban, { chu: r.noi_dung, luc, ...(!ban.length && r.sua_luc && { truoc: r.sua_luc }) }] : ban);
    if (k.ids.length && loai === 'sos') v.them();   // SOS: tên việc chính nạp khi gọi `them()`
    const tieuDe = v.tieuDe || (loai === 'van_hanh' ? (db().prepare('SELECT title FROM tasks WHERE id = ?').get(r.ref_id) as { title: string } | undefined)?.title ?? '' : '');
    const daThem = apNhac(p, loai, r.ref_id, v, blId, k, noiDung, tieuDe, duongBl(loai, r.ref_id, v, blId));
    return { ...raDong(p, motDong(blId), tepBl(blId), camXucCua(p, [blId]).get(blId)), daThem };
  });
}

/** N635: các bản cũ của một bình luận (cũ trước) + chữ đang hiện — cùng cổng đọc bình luận; đã xoá → 404. */
export function banCuBinhLuan(p: Principal, blId: number): { hien: string; ban: { chu: string; luc: string }[] } {
  const r = db().prepare('SELECT loai, ref_id, noi_dung, ban_cu FROM viec_binh_luan WHERE id = ? AND xoa_luc IS NULL').get(blId) as any;
  if (!r) throw notFound('Không thấy bình luận.');
  congBinhLuan(p, docLoaiBinhLuan(r.loai), r.ref_id);
  return { hien: r.noi_dung, ban: docBanCu(r.ban_cu).map(({ chu, luc }) => ({ chu, luc })) };
}

/** Xoá mềm (`xoa = true`) / khôi phục (Hoàn tác). Lặp lại không lỗi. */
export function xoaBinhLuan(p: Principal, blId: number, xoa: boolean): DongBinhLuan {
  const { r } = dongCuaToi(p, blId, true);
  if (!!r.xoa_luc !== xoa) db().prepare('UPDATE viec_binh_luan SET xoa_luc = ? WHERE id = ?').run(xoa ? nowIso() : null, blId);
  return raDong(p, motDong(blId), tepBl(blId), camXucCua(p, [blId]).get(blId));
}

/** N360: thả / bỏ một cảm xúc (`bat` nói rõ nên gửi lại vẫn đúng) → cảm xúc mới của bình luận. Ai bình luận được thì thả được; chuông cho người viết (`baoCamXuc`), không Theo dõi, không nhật ký. */
export function datCamXuc(p: Principal, blId: number, loai: unknown, bat: unknown): CamXuc[] {
  if (!CAM_XUC.some(([k]) => k === loai)) throw badRequest('Cảm xúc không hợp lệ.');
  if (typeof bat !== 'boolean') throw badRequest('Thiếu bật / tắt cảm xúc.');
  const r = db().prepare('SELECT loai, ref_id, xoa_luc, nguoi_id, noi_dung FROM viec_binh_luan WHERE id = ?').get(blId) as { loai: string; ref_id: number; xoa_luc: string | null; nguoi_id: number; noi_dung: string } | undefined;
  if (!r) throw notFound('Không thấy bình luận.');
  if (congBinhLuan(p, docLoaiBinhLuan(r.loai), r.ref_id).chiDoc) throw forbidden('Việc này đã chuyển cho người khác — bạn chỉ xem.');
  if (r.xoa_luc) throw notFound('Bình luận này đã bị xoá.');
  return tx(() => {
    /* N393: bỏ = ghi `bo_luc`, giữ dòng. */
    const cua = 'WHERE binh_luan_id = ? AND nguoi_id = ? AND loai = ?', luc = nowIso();
    const doi = (bat && !!db().prepare('INSERT OR IGNORE INTO viec_binh_luan_cam_xuc (binh_luan_id, nguoi_id, loai, luc) VALUES (?, ?, ?, ?)').run(blId, p.userId, loai, luc).changes) || !!(bat ? db().prepare(`UPDATE viec_binh_luan_cam_xuc SET bo_luc = NULL, luc = ? ${cua} AND bo_luc IS NOT NULL`).run(luc, blId, p.userId, loai)
      : db().prepare(`UPDATE viec_binh_luan_cam_xuc SET bo_luc = ? ${cua} AND bo_luc IS NULL`).run(luc, blId, p.userId, loai)).changes;
    if (doi && r.nguoi_id !== p.userId) baoCamXuc(p, blId, docLoaiBinhLuan(r.loai), r, bat, String(loai));
    return camXucCua(p, [blId]).get(blId) ?? [];
  });
}

/**
 * Chủ SP 24/12 ("Thêm chuông"), N629: mỗi NGƯỜI thả cảm xúc một tin cho người viết bình luận — "A đã thả 👍 · việc", nhóm `biet` (không đẩy). Khoá `bl:cx:{bình luận}:{người thả}`.
 * Thả thêm loại khác, bật tắt lại: không báo lại; bỏ hết mà tin chưa đọc → gỡ tin của người đó (thả lại thì có lại), đã đọc thì giữ làm lịch sử.
 * Người viết không còn đọc được việc / đã nghỉ: không tin. Bình luận đã xoá: chuông tự ẩn tin (`TIN_CX_BL_XOA`, thongBao.ts).
 */
function baoCamXuc(p: Principal, blId: number, loai: LoaiBinhLuan, r: { ref_id: number; nguoi_id: number; noi_dung: string }, bat: boolean, cx: string): void {
  const khoa = `bl:cx:${blId}:${p.userId}`, u = r.nguoi_id, id = r.ref_id;
  if (!bat) {
    /* Khoá không có người thả = tin chung gửi trước Đợt 92: gỡ khi không còn ai thả mà chưa có tin riêng. ponytail: còn người thì để nguyên chữ cũ, không ghép lại tên. */
    db().prepare(`DELETE FROM notifications WHERE user_id = ?1 AND read_at IS NULL AND (dedup_key = ?2 AND NOT EXISTS (SELECT 1 FROM viec_binh_luan_cam_xuc WHERE binh_luan_id = ?3 AND nguoi_id = ?4 AND bo_luc IS NULL)
        OR dedup_key = ?5 AND NOT EXISTS (SELECT 1 FROM viec_binh_luan_cam_xuc c WHERE c.binh_luan_id = ?3 AND c.nguoi_id != ?1 AND c.bo_luc IS NULL AND NOT EXISTS (SELECT 1 FROM notifications m WHERE m.user_id = ?1 AND m.dedup_key = ?5 || ':' || c.nguoi_id)))`)
      .run(u, khoa, blId, p.userId, `bl:cx:${blId}`);
    return;
  }
  if (db().prepare('SELECT 1 FROM notifications WHERE user_id = ? AND dedup_key = ?').get(u, khoa)) return;
  if (!conLam(u)) return;
  const nguoiViet = loadPrincipal(u);
  let v: Cong;
  try { v = congBinhLuan(nguoiViet, loai, id); } catch (e: any) { if (e?.status === 403 || e?.status === 404) return; throw e; }
  if (loai === 'sos') v.them();   // SOS: tên việc chính nạp khi gọi `them()`
  const vh = loai === 'van_hanh' ? db().prepare('SELECT title, assignee_user_id AS pt FROM tasks WHERE id = ?').get(id) as { title: string; pt: number | null } : null;
  const ten = (vh && tenTin('van_hanh', vh.title)) ?? ((coTheoDoi(loai) && loai !== 'van_hanh' && kinVeCon(nguoiViet, loai, id)?.ten) || tenTin(loai, v.tieuDe));
  const duong = coTheoDoi(loai) ? `${duongTinViec(loai, id, vh ? vh.pt === u : !!v.pt?.includes(u), u)}&bl=${blId}` : duongTheoNguoi(loai, id, blId, duongBl(loai, id, v, blId))(u);
  notify({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `${p.fullName ?? 'Ai đó'} đã thả ${CAM_XUC.find(([k]) => k === cx)![1]} · ${ten}`, body: (r.noi_dung || 'Ảnh').slice(0, 160),
    entityType: v.studentId ? 'student' : null, entityId: v.studentId, dedupKey: khoa, duong });
}
