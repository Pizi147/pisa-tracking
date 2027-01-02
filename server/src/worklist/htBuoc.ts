/**
 * Đợt 74 (N574): ô tròn của bước trong Tuyến bấm được hay không. Quyền là CHÍNH phép kiểm của nút Hoàn thành ở khung việc (`coTheHoanThanh`, `coTheCapNhat`);
 * tệp này chỉ đọc đủ dữ liệu cho cả tập việc: gắn vào câu việc con sẵn có của nơi đọc (`themViecCon`, `docViecCon`, `mgmtTaskDetail`); + `lucHanCuaToi` khi có
 * việc Phối hợp người xem không quản. Không câu theo bước. Đường ghi kiểm lại quyền như cũ.
 */
import { db } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { laChonBuoc, laViecTvvBaoPh, toiThieuGhiChu } from '../../../shared/domain/index.ts';
import { LUC_XONG_SQL } from '../phanTich/viecDaXong.ts';
import { CHI_NHANH_EM, chiGanTvv, daRutBaoPh } from '../yThuc/baoPhTvv.ts';
import { nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { lucHanCuaToi } from '../yThuc/phoiHop.ts';
import type { BuocTuyen, Tuyen } from '../yThuc/tuyen.ts';
import { CON_LAM, DAU_KHOA_XONG, LOAI_HOAN_THANH, THEO_DOI_CON, coTheHoanThanh, hetHieuLuc, ketQuaCu, nguoiMeeting, type LoaiGiao, type Viec } from './giaoViec.ts';
import { headCua } from './nguoiNhan.ts';
import type { TuyenCha } from './tuyenChinh.ts';
import { NGUOI_LUC_XONG_VH_SQL, coTheCapNhat } from './mgmttasks.ts';

/** Có = người xem bấm được. `kq`: còn thiếu Kết quả bắt buộc (web mở ô Kết quả) · `pb`: bản việc giao tay đang xem, gửi lại làm `phienBan`. */
export type HtBuoc = { kq?: true; pb?: string | null; /** Việc giao tay chưa bắt đầu — Hoàn tác trên toast trả đúng về đó. */ cb?: true };

/* Mỗi loại một nhánh, cột như `docViec` đọc (đúng tên `coTheHoanThanh` cần). Hàm, không hằng: các tệp nguồn nạp vòng quanh nhau. */
let nhanh: string | null = null;
/** Năm loại việc có nút Hoàn thành: `?1` = JSON [loại, id][], `?2` = người xem. Cột `loai`, `r`. */
export const HT_VIEC_SQL = (): string => (nhanh ??= (() => {
  const tu = (bang: string) => `json_each(?1) j CROSS JOIN ${bang} v ON v.id = json_extract(j.value, '$[1]')`;
  const la = (loai: string) => `json_extract(j.value, '$[0]') = '${loai}'`;
  const chung = (loai: string, khoa: string) => `'id', v.id, 'phu_trach_id', CASE WHEN ${CON_LAM('v.phu_trach_id')} THEN v.phu_trach_id END, 'lx', ${LUC_XONG_SQL(khoa, '?2', `'${loai}'`, 'v.id')},
      'kq', (SELECT k.noi_dung FROM viec_ket_qua k WHERE k.loai = '${loai}' AND k.ref_id = v.id)`;
  const em = `'student_id', s.id, 'consultant_user_id', s.consultant_user_id, 'em_branch', ${CHI_NHANH_EM},
      'lop', (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1)`;
  return `SELECT 'bao_ph' AS loai, json_object(${chung('bao_ph', `'${DAU_KHOA_XONG.bao_ph}' || v.id`)}, ${em}, 'trang_thai', v.trang_thai, 'bo_ly_do', v.bo_ly_do, 'phoi_hop_id', v.phoi_hop_id, 'xu_ly_id', v.measure_id, 'xl_status', m.status, 'nguoi_luat', v.nguoi_luat, 'pt_goc', v.phu_trach_id,
        'kq_cu', (SELECT l.ghi_chu FROM viec_bao_ph_lan l WHERE l.viec_id = v.id ORDER BY l.id DESC LIMIT 1)) AS r, v.id AS id
      FROM ${tu('viec_bao_ph')} JOIN students s ON s.id = v.student_id LEFT JOIN discipline_measures m ON m.id = v.measure_id WHERE ${la('bao_ph')}
    UNION ALL SELECT 'phoi_hop', json_object(${chung('phoi_hop', `'${DAU_KHOA_XONG.phoi_hop}' || v.id`)}, ${em}, 'kind', v.kind, 'status', v.status, 'remove_reason_code', v.remove_reason_code, 'created_at', v.created_at, 'han_chon', v.han_chon,
        'pb_moc', v.pb_moc, 'note', v.note), v.id FROM ${tu('sos_coordination_actions')} JOIN students s ON s.id = v.student_id WHERE ${la('phoi_hop')}
    UNION ALL SELECT 'tinh_hinh', json_object(${chung('tinh_hinh', `'${DAU_KHOA_XONG.tinh_hinh}' || v.id`)}, ${em}, 'trang_thai', v.trang_thai, 'han', v.han, 'tra_loi', v.tra_loi, 'chieu', v.chieu), v.id
      FROM ${tu('tinh_hinh_hoc_tap')} JOIN students s ON s.id = v.student_id WHERE ${la('tinh_hinh')}
    UNION ALL SELECT 'meeting', json_object(${chung('meeting', `CASE v.phan WHEN 'xep_lich' THEN 'meeting_xep_lich:' ELSE 'meeting_ket_qua:' END || v.id`)}, ${em}, 'trang_thai', v.trang_thai, 'phan', v.phan, 'nguoi_luat', v.nguoi_luat,
        'branch_id', v.branch_id, 'xu_ly_id', v.xu_ly_id, 'xl_status', m.status, 'ket_qua', v.ket_qua, 'tu_xong', v.phan = 'xep_lich' AND EXISTS (SELECT 1 FROM meeting_phan k WHERE k.phan = 'ket_qua' AND k.trang_thai = 'xong'
          AND k.phoi_hop_id IS v.phoi_hop_id AND k.xu_ly_id IS v.xu_ly_id)), v.id
      FROM ${tu('meeting_phan')} LEFT JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id LEFT JOIN discipline_measures m ON m.id = v.xu_ly_id JOIN students s ON s.id = COALESCE(x.student_id, v.student_id) WHERE ${la('meeting')}
    UNION ALL SELECT 'nhan_tin', json_object(${chung('nhan_tin', `'nhan_tin:' || v.id`)}, 'trang_thai', v.trang_thai, 'branch_id', v.branch_id, 'nguoi_luat', v.nguoi_luat), v.id FROM ${tu('viec_nhan_tin')} WHERE ${la('nhan_tin')}`;
})());
/** Việc giao tay `v` (dòng `tasks`): cột `coTheCapNhat` cần. */
export const HT_TAY_SQL = (v: string, uid: string): string => `json_object('id', ${v}.id, 'kind', ${v}.kind, 'branch_id', ${v}.branch_id, 'parent_task_id', ${v}.parent_task_id, 'cha_loai', ${v}.cha_loai, 'cha_id', ${v}.cha_id, 'created_by', ${v}.created_by,
    'assignee_user_id', ${v}.assignee_user_id, 'tuyen_loai', ${v}.tuyen_loai, 'source_type', ${v}.source_type, 'progress', ${v}.progress, 'updated_at', ${v}.updated_at,
    'nlx', CASE WHEN ${v}.progress = 'done' THEN ${NGUOI_LUC_XONG_VH_SQL(`${v}.id`)} END,
    'cl', ${CON_LAM(uid)}, 'cha_giu', (SELECT c_.assignee_user_id FROM tasks c_ WHERE c_.id = ${v}.parent_task_id AND c_.progress != 'stopped'),
    'td', EXISTS (SELECT 1 FROM viec_theo_doi td_ WHERE td_.loai = 'van_hanh' AND td_.ref_id = ${v}.id AND td_.user_id = ${uid} AND ${THEO_DOI_CON('van_hanh', 'td_', `${v}.branch_id`, 'td_.ref_id')}))`;
/** Một dòng đọc bằng hai câu con trên (`r` = JSON). */
export type DongHt = { loai: string; id: number; r: string };

/** Việc nào người xem bấm Hoàn thành / Mở lại được ngay ở ô tròn — khoá `loai:id`. Việc không bấm được không có trong Map. */
const tinhHt = (p: Principal, ds: readonly DongHt[]): Map<string, HtBuoc> => trongBoNho(() => {
  const ra = new Map<string, HtBuoc>();
  const dong = ds.map((d) => ({ loai: d.loai, r: JSON.parse(d.r) }));
  const tay = dong.find((d) => d.loai === 'mgmt');
  if (tay) nho(`gv:con-lam:${p.userId}`, () => tay.r.cl === 1);   // khoá của `conLam`: đã đọc cùng câu
  for (const { r } of dong) if (r.student_id != null) nho(`lop-dang-hoc:${r.student_id}`, () => r.lop ?? null);   // khoá của `activeClassOf`: đã đọc cùng câu
  const phoiHop = dong.filter((d) => d.loai === 'phoi_hop').map((d) => d.r);
  const lucHan = phoiHop.length ? lucHanCuaToi(p, phoiHop) : null;
  for (const { loai, r } of dong) {
    const k = `${loai}:${r.id}`;
    if (loai === 'mgmt') { if (r.progress !== 'stopped' && coTheCapNhat(p, r, { td: !!r.td, nlx: r.nlx, chaGiu: r.cha_giu })) ra.set(k, { pb: r.updated_at ?? null, ...(r.progress === 'not_started' && { cb: true as const }) }); continue; }
    /* Khung không có nút (báo PH đã rút, GVCN chọn bước SOS) hoặc lần xử lý không còn hiệu lực, Xếp lịch họp đã tự xong (N67): chỉ xem. */
    if (daRutBaoPh(r) && loai === 'bao_ph' || hetHieuLuc(r) || r.tu_xong || (loai === 'phoi_hop' && (laChonBuoc(r.kind) || laViecTvvBaoPh(r.kind)))) continue;
    if (!coTheHoanThanh(p, viecCua(loai as LoaiGiao, r), { lucXong: !!r.lx, lucHan: !!lucHan?.has(r.id) })) continue;
    const chu = (r.kq ?? ketQuaCu(loai as LoaiGiao, r) ?? '').trim().length;
    const thieu = loai === 'phoi_hop' ? chu < toiThieuGhiChu(r.kind, r.pb_moc ?? null) : !chu && (loai !== 'meeting' ? loai !== 'nhan_tin' : r.phan === 'ket_qua');
    ra.set(k, thieu ? { kq: true } : {});
  }
  return ra;
});
/** `Viec` đủ cho `coTheHoanThanh`: người theo luật như `docViecMay` / `docViecNhanTin` (chỉ hai loại xét người giữ). */
function viecCua(loai: LoaiGiao, r: any): Viec {
  const branchId: number | null = r.em_branch ?? r.branch_id ?? null, tvv: number | null = r.consultant_user_id ?? null, pt: number | null = r.phu_trach_id ?? null;
  const luat = loai === 'meeting' ? nguoiMeeting(r.phan, branchId, r.nguoi_luat, tvv, r.xu_ly_id != null).u : loai === 'nhan_tin' ? r.nguoi_luat ?? headCua(branchId) : null;
  const macDinh = luat ? [luat] : [];
  return { loai, id: r.id, row: r, studentId: r.student_id ?? null, tenEm: '', tvv, gvcn: null, branchId, mo: r.trang_thai === 'mo' || r.status === 'pending', tieuDe: '', pt, macDinh, phuTrach: pt ? [pt] : macDinh };
}

const ganTu = (ht: Map<string, HtBuoc>) => <T extends { id: number }>(x: T): T & { ht?: HtBuoc } => { const h = ht.get(`mgmt:${x.id}`); return h ? { ...x, ht: h } : x; };
/** Trả hàm gắn cờ vào từng việc giao tay web tự ghép thành bước; nơi gọi đã đọc `HT_TAY_SQL` cùng câu của mình. */
export const ganTuDong = (p: Principal, dong: readonly DongHt[]) => ganTu(tinhHt(p, dong));
export const ganHtCha = (cha: TuyenCha, gan: ReturnType<typeof ganTuDong>): TuyenCha => ({ ...gan(cha), con: cha.con.map(gan) });

/** Bước của một tuyến có ô bấm: việc đã sinh, chưa bỏ, không chờ duyệt bỏ, một việc (không gộp nhiều HV — N374), người xem mở được khung; dòng cũ "Chưa liên hệ được" chỉ để đọc. */
const coO = (b: BuocTuyen): boolean => !!b.viec && b.trangThai !== 'cho' && b.trangThai !== 'bo' && !b.viec.xem && (b.viec.cung?.length ?? 0) < 2 && !b.them?.choBo && !/:l\d+$/.test(b.khoa);
export function ganHtTuyen<T extends Pick<Tuyen, 'buoc'>>(p: Principal, t: T, dong: readonly DongHt[]): T {
  const co = new Map(t.buoc.filter(coO).map((b) => [`${b.viec!.loai}:${b.viec!.id}`, !!b.ganTvv]));
  /* HV chưa có TVV: Head chỉ gán TVV (khung không mời báo PH); Lead TVV đang giữ thì bấm được. */
  const chiGan = (d: DongHt): boolean => { const r = JSON.parse(d.r); return chiGanTvv(p, { ...r, khong_tvv: 1, phu_trach_id: r.pt_goc }); };
  const ht = tinhHt(p, dong.filter((d) => { const gan = co.get(`${d.loai}:${d.id}`); return gan !== undefined && !(gan && d.loai === 'bao_ph' && chiGan(d)); }));
  return ht.size ? { ...t, buoc: t.buoc.map((b) => { const x = coO(b) ? ht.get(`${b.viec!.loai}:${b.viec!.id}`) : undefined; return x ? { ...b, ht: x } : b; }) } : t;
}
