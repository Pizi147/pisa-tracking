import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { can, coVaiCx, laVaiThat, type Principal } from '../permissions.ts';
import { db, docTruoc } from '../db.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import { demoToday } from '../demoConfig.ts';
import { ghiDeHieuLuc } from './ghiDe.ts';

/**
 * PR-OV2a — XEM VIỆC CỦA NGƯỜI KHÁC ("Tất cả trong phạm vi", "Của GV", Nhắc). `het`: QL / Quản trị (`case.approve`, như trước). `cham-diem`:
 * Admin (sửa điểm hộ `score.override`, không duyệt PA) — chỉ nhóm Chấm điểm + Nhắc (đặc tả OV mục 2). `null`: chỉ việc của mình.
 * QUYEN-RIENG (chủ SP 05/11): `cham-diem` chỉ từ VAI có `score.override` (Admin) — GV được cấp RIÊNG quyền này (nhập bù ngoài phân công) vẫn là GV;
 * trước đó GV bị coi là Admin nên Công việc "Của tôi" / "Của GV" chỉ còn Chấm điểm (mất PA, Case, Ý thức…).
 */
export function phamViXemViec(p: Principal): 'het' | 'cham-diem' | null {
  if (can(p, PERMISSIONS.CASE_APPROVE, { anyScope: true })) return 'het';
  if (coVaiCx(p) && can(p, PERMISSIONS.WORK_VIEW, { anyScope: true })) return 'het';   // N52: CX xem mọi việc trong phạm vi (không là chủ việc nào)
  if (p.grants.some((g) => g.roleKey !== 'granted' && g.permissions.has(PERMISSIONS.SCORE_OVERRIDE))
    && can(p, PERMISSIONS.WORK_VIEW, { anyScope: true })) return 'cham-diem';
  return null;
}

/** Quyền của vai Quản lý — một câu, nhớ theo request (`nhinNhuQl` của CX, `nhinCaLop` của GVCN). */
export const quyenQuanLy = (): Set<string> => nho('n52:quyen-ql', () => new Set((db().prepare(
  `SELECT p.key AS k FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id WHERE r.key = 'manager'`,
).all() as any[]).map((r) => r.k as string)));

/**
 * N52: "Tất cả" của CX = đúng danh sách Quản lý thấy trong phạm vi grant CX — grant CX mang quyền của vai Quản lý (đọc DB một câu, nhớ theo request) CHỈ để
 * dựng danh sách xem; mọi dòng không là việc của CX, làm thay tính bằng quyền thật (`lamThayCua` với người xem thật, máy chủ kiểm lại khi lưu).
 */
export function nhinNhuQl(p: Principal): Principal {
  const quyen = quyenQuanLy();
  return { ...p, roleKeys: [...new Set(p.roleKeys.map((k) => (k === 'cx' ? 'manager' : k)))],
    grants: p.grants.map((g) => (g.roleKey === 'cx' ? { ...g, roleKey: 'manager', permissions: quyen } : g)) };
}

/** N141: loại nhân sự trong bộ chọn người (nhóm trong hộp chọn). */
export type LoaiNguoiChon = 'gv' | 'tvv' | 'bpxl' | 'quan-ly';
export type NguoiChon = { id: number; ten: string; loai: LoaiNguoiChon; moTa: string };
const THU_TU_LOAI: LoaiNguoiChon[] = ['gv', 'tvv', 'bpxl', 'quan-ly'];
const LOAI_VAI: Record<string, LoaiNguoiChon> = {
  teacher: 'gv', consultant: 'tvv', scheduler: 'bpxl', manager: 'quan-ly', branch_director: 'quan-ly', cx: 'quan-ly', lead_consultant: 'quan-ly', office_admin: 'quan-ly',
};
const TEN_VAI: Record<string, string> = {
  consultant: 'TVV', scheduler: 'BPXL', manager: 'Head', branch_director: 'GĐCN', cx: 'CX', lead_consultant: 'Lead TVV', office_admin: 'Admin',
};

/**
 * N141 (chủ SP 06/12 + 07/12): ai được chọn xem việc của ai — luật theo VAI THẬT của grant (không theo quyền gộp):
 * Quản trị: mọi nhân sự (GV · TVV · BPXL · Quản lý) trong phạm vi grant · Head / GĐCN: mọi nhân sự chi nhánh (A11, PR-20a; trước: GV / GV + Head) ·
 * Lead TVV: TVV chi nhánh mình (đội) · Lead BPXL (BPXL không chi nhánh): mọi BPXL. CX / Admin không có luật ở đây (giữ đường cũ `phamViHoSoGv`).
 */
function luatChon(p: Principal): { vai: ReadonlySet<string>; cn: number | null }[] {
  const out: { vai: ReadonlySet<string>; cn: number | null }[] = [];
  for (const g of p.grants) {
    const vai = g.vaiThat ?? g.roleKey;
    if (vai === 'system_admin') out.push({ vai: new Set(Object.keys(LOAI_VAI)), cn: g.branchId });
    /* A11 (PR-20a, 03-nang-cap mục 11): Head / GĐCN chọn MỌI vai nhân sự trong chi nhánh (như Quản trị) — việc Vận hành của TVV / BPXL / Admin lọc được theo người. */
    else if (vai === 'manager' || vai === 'branch_director') out.push({ vai: new Set(Object.keys(LOAI_VAI)), cn: g.branchId });
    else if (vai === 'lead_consultant' && g.branchId !== null) out.push({ vai: new Set(['consultant']), cn: g.branchId });
    else if (vai === 'scheduler' && g.branchId === null) out.push({ vai: new Set(['scheduler']), cn: null });
  }
  return out;
}
/** N554: người trong đội của Lead BPXL, cùng luật với bộ chọn người và danh sách. Người khác: rỗng, 0 câu. */
export const doiBpxl = (p: Principal): ReadonlySet<number> => nho(`n554:doi:${p.userId}`, () =>
  new Set(nguoiTheoLuat(p, luatChon(p).filter((l) => l.vai.size === 1 && l.vai.has('scheduler'))).map((n) => n.id)));
export const coBoChonNguoi = (p: Principal): boolean => luatChon(p).length > 0;
/** Chi nhánh số liệu khi xem người đã chọn (null = mọi chi nhánh) — như `phamViHoSoGv().branchIds`. */
export const cnLuatChon = (p: Principal): number[] | null => {
  return gopCn(luatChon(p).map((l) => l.cn));
};

/**
 * Danh sách người xem được chọn (bỏ chính mình), xếp theo loại rồi tên. Hai câu (vai đang hoạt động · phân công GV đang hiệu lực — GV dạy lớp chi nhánh
 * mà vai ở chi nhánh khác vẫn thuộc, như `phamViHoSoGv`), nhớ theo request. `chiNguoi`: chỉ đọc vai / phân công của MỘT người (`?nguoi=` — không đọc cả danh sách).
 */
export function nguoiChonDuoc(p: Principal, chiNguoi?: number): NguoiChon[] {
  return nho(`n141:chon:${p.userId}:${chiNguoi ?? ''}`, () => {
    const luat = luatChon(p);
    const ds = nguoiTheoLuat(p, luat, chiNguoi);
    /* Đợt 8 (bấm thử): người chi nhánh khác đang giữ việc đã giao trong chi nhánh của luật (N287 giao bất kì ai) — lọc được như người trong chi nhánh; số liệu vẫn
       theo chi nhánh của luật (`cnLuatChon`). Chỉ luật chọn mọi nhân sự (Quản trị / Head / GĐCN). Ghi đè nhớ theo request; câu vai chỉ khi có người thêm. */
    const co = new Set(ds.map((n) => n.id));
    const themDuoc = luat.some((l) => l.vai.has('teacher') && l.vai.has('consultant'));
    /* Đợt 32b: người được đổi sang viết Báo cáo PH (`bao_cao_ph_nguoi`). */
    const viet = !themDuoc ? [] : db().prepare('SELECT DISTINCT n.user_id AS pt, c.branch_id AS branchId FROM bao_cao_ph_nguoi n JOIN classes c ON c.id = n.class_id').all() as { pt: number; branchId: number | null }[];
    const them = new Set([...ghiDeHieuLuc().values(), ...viet].filter((g) => g.pt !== p.userId && !co.has(g.pt) && (!chiNguoi || g.pt === chiNguoi)
      && luat.some((l) => l.vai.has('teacher') && l.vai.has('consultant') && (l.cn === null || l.cn === g.branchId))).map((g) => g.pt));
    if (!them.size) return ds;
    const moi = nguoiTheoLuat(p, [{ vai: new Set(Object.keys(LOAI_VAI)), cn: null }], chiNguoi).filter((n) => them.has(n.id));
    return [...ds, ...moi].sort((a, b) => THU_TU_LOAI.indexOf(a.loai) - THU_TU_LOAI.indexOf(b.loai) || a.ten.localeCompare(b.ten, 'vi'));
  });
}

/**
 * N274 (PR-59): người trong phạm vi xem việc của Leader — Đã hoàn thành "Tất cả" / "Của GV · TVV · BPXL" (`GET /my-work/da-xong?nguoi=`). Luật = bộ chọn người
 * (`luatChon`) + grant CX (cả Lead TVV ở "Tất cả"): mọi nhân sự chi nhánh grant, như danh sách "Tất cả" của CX. "Của …" của Lead TVV chỉ đội TVV.
 * `null` = không có quyền xem việc người khác. Không gồm chính người xem.
 */
export function nguoiPhamViViec(p: Principal, kieu: 'tat-ca' | 'gv'): number[] | null {
  const luat = luatPhamVi(p, kieu);
  return luat.length ? nho(`n274:nguoi:${p.userId}:${kieu}`, () => nguoiTheoLuat(p, luat).map((n) => n.id)) : null;
}
/** N549: chi nhánh của phạm vi trên (null = mọi chi nhánh), chỉ từ vai được xem việc người khác: Head kiêm GV chi nhánh kia không xem người ở đó, như khi chọn từng người. */
export const cnPhamViViec = (p: Principal, kieu: 'tat-ca' | 'gv'): number[] | null => gopCn(luatPhamVi(p, kieu).map((l) => l.cn));
export const gopCn = (cns: readonly (number | null)[]): number[] | null => (cns.includes(null) ? null : [...new Set(cns as number[])]);
function luatPhamVi(p: Principal, kieu: 'tat-ca' | 'gv'): ReturnType<typeof luatChon> {
  const luat = luatChon(p);
  if (phamViXemViec(p) === 'het') {
    for (const g of p.grants) {
      if (g.roleKey === 'cx' && (kieu === 'tat-ca' || g.vaiThat !== 'lead_consultant')) luat.push({ vai: new Set(Object.keys(LOAI_VAI)), cn: g.branchId });
    }
  }
  return luat;
}

/** N539 ⑯: chi nhánh Admin xem Đã xong của mọi người như Head (chỉ grant vai Admin: Admin kiêm GV chi nhánh khác không xem người ở đó). `null` = không xem theo vai Admin. */
export const cnAdminXemXong = (p: Principal): (number | null)[] | null =>
  phamViXemViec(p) === 'cham-diem' && !coBoChonNguoi(p) ? p.grants.filter((g) => laVaiThat(g, 'office_admin')).map((g) => g.branchId) : null;
export const nguoiCuaCn = (p: Principal, cns: readonly (number | null)[]): number[] =>
  nguoiTheoLuat(p, cns.map((cn) => ({ vai: new Set(Object.keys(LOAI_VAI)), cn }))).map((n) => n.id);

function nguoiTheoLuat(p: Principal, luat: { vai: ReadonlySet<string>; cn: number | null }[], chiNguoi?: number): NguoiChon[] {
  if (!luat.length) return [];
  const vaiCan = [...new Set(luat.flatMap((l) => [...l.vai]))];
  const homNay = demoToday();
  const docDong = () => db().prepare(
    `SELECT u.id, u.full_name AS ten, r.key AS vai, ur.branch_id AS cn FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL AND u.id != ? AND r.key IN (SELECT value FROM json_each(?))${chiNguoi ? ' AND u.id = ?' : ''}`,
  ).all(p.userId, JSON.stringify(vaiCan), ...(chiNguoi ? [chiNguoi] : [])) as { id: number; ten: string; vai: string; cn: number | null }[];
  const docPc = () => (vaiCan.includes('teacher') ? db().prepare(
    `SELECT ta.user_id AS id, c.branch_id AS cn, c.code FROM teacher_assignments ta JOIN classes c ON c.id = ta.class_id
      WHERE ta.status = 'active' AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)${chiNguoi ? ' AND ta.user_id = ?' : ''} ORDER BY c.code`,
  ).all(homNay, homNay, ...(chiNguoi ? [chiNguoi] : [])) as { id: number; cn: number; code: string }[] : []);
  if (!chiNguoi) docTruoc([docDong, docPc]);
  const dong = docDong();
  if (chiNguoi && !dong.length) return [];
  const pc = docPc();
  const hop = (vai: string, cn: number | null) => luat.some((l) => l.vai.has(vai) && (l.cn === null || l.cn === cn));
  const gap = new Map<number, NguoiChon & { hang: number }>();
  const them = (id: number, ten: string, vai: string) => {
    const loai = LOAI_VAI[vai];
    const cu = gap.get(id);
    if (!cu || THU_TU_LOAI.indexOf(loai) < cu.hang) gap.set(id, { id, ten, loai, moTa: TEN_VAI[vai] ?? '', hang: THU_TU_LOAI.indexOf(loai) });
  };
  for (const d of dong) if (hop(d.vai, d.cn)) them(d.id, d.ten, d.vai);
  const lopGv = new Map<number, string[]>();
  for (const r of pc) (lopGv.get(r.id) ?? lopGv.set(r.id, []).get(r.id)!).push(r.code);
  const laGv = new Map(dong.filter((d) => d.vai === 'teacher').map((d) => [d.id, d.ten]));
  for (const r of pc) if (laGv.has(r.id) && r.id !== p.userId && hop('teacher', r.cn)) them(r.id, laGv.get(r.id)!, 'teacher');
  for (const n of gap.values()) if (n.loai === 'gv') n.moTa = [...new Set(lopGv.get(n.id) ?? [])].join(', ');
  return [...gap.values()].sort((a, b) => a.hang - b.hang || a.ten.localeCompare(b.ten, 'vi')).map(({ hang: _, ...n }) => n);
}

/** Lead TVV xem GV: KHÔNG qua quyền CX của grant Lead (N141 — chỉ đội TVV). Bỏ grant Lead TVV khỏi đường cũ `phamViHoSoGv`. */
export const boLeadTvv = (p: Principal): Principal => ({ ...p, grants: p.grants.filter((g) => g.vaiThat !== 'lead_consultant') });
