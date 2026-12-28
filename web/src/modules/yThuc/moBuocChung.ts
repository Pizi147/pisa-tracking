import { api } from '../../lib/api.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { viecCuaBuoc, type XemCon } from './viecCuaBuoc.ts';
import { t } from '@shared/i18n/index.ts';

/** HV của tuyến (máy chủ `Tuyen.em`) — đủ để dựng dòng việc tối thiểu cho panel. */
export type EmTuyen = { id: number; ten: string; lop: string | null };

/**
 * KC-3 (N126 ① "tuyến bấm được ở MỌI nơi", N95): bước Tuyến có việc lưu sẵn (`{ loai, id }`) mà KHÔNG nằm trong danh sách việc của người xem → vẫn mở CÙNG panel việc
 * (Công việc · hồ sơ HV · hồ sơ lớp). Panel tự đọc dữ liệu theo id — quyền máy chủ quyết (không quyền xem → panel báo lỗi quyền, không lộ gì thêm).
 * 0 request khi vẽ; bấm = 0 request thêm (Meeting: MỘT GET khối việc để biết lượt Phối hợp + phần — panel Meeting đọc theo lượt).
 */
/* T4: `em` null = tuyến không theo em (Đổi GV) — bước Bàn giao / Nhận thông tin vẫn mở được. */
export function moBuocChung(v: { loai: string; id: number; mon?: string; lenh?: number; xem?: string; han?: string | null; ten?: string | null; khoa?: string | null; xemCon?: XemCon | null }, em: EmTuyen | null, mo: (w: WorkItem) => void,
  loi?: (chu: string) => void): (() => void) | null {
  /* N152: việc người khác, người xem chỉ thấy qua tuyến → panel CHỈ ĐỌC (`PanelXemViec`, khoá mang tuyến + việc — máy chủ kiểm việc thuộc tuyến). 0 request khi vẽ. */
  if (v.xem) {
    const w = { key: `xem_viec:${v.xem}|${v.loai}:${v.id}`, group: 'xem_viec', viecId: v.id, studentId: em?.id ?? null, studentName: em?.ten ?? '', classId: null,
      classCode: em?.lop ?? null, tieuDe: v.ten ?? '', due: v.han ?? null, reason: null, mine: false, ownerId: null, urgency: 'normal' } as unknown as WorkItem;
    return () => mo(w);
  }
  /* PR-20b (N242): bước "Xử lý vi phạm" của đợt đã khép (id = lần xử lý) — mở khung việc đã xong (`XuLyDaXong`, khoá `yt-xong:`), để việc con
     (Trao đổi với PH, Đã thực hiện…) luôn có nút "Quay lại việc chính". */
  /* PR-20b (N242): việc chính "SOS · {HV}" (khoá = lượt) — panel tự đọc tuyến theo quyền máy chủ (như `PanelSosTheoDoi`); nơi không có dòng việc chính trong danh sách
     (Đang theo dõi, hồ sơ, người xem) vẫn có nút "Quay lại việc chính". */
  if (v.loai === 'sos_cha') {
    const w = { key: `sos_cha:${v.id}`, group: 'phoi_hop_sos', attemptId: v.id, tieuDe: v.ten ?? `SOS · ${em?.ten ?? ''}`, studentId: em?.id ?? null, studentName: em?.ten ?? '',
      classId: null, classCode: em?.lop ?? null, due: null, reason: null, mine: false, ownerId: null, owner: null, urgency: 'normal' } as unknown as WorkItem;
    return () => mo(w);
  }
  /* Đợt 43c: Case (Kỹ năng của tuyến SOS, Case của Xét kỳ vọng) mở panel Case như dòng việc Case. */
  if (v.loai === 'case') {
    const w = { key: `case:${v.id}`, group: 'nhan_case', caseId: v.id, tieuDe: v.ten ?? '', studentId: em?.id ?? null, studentName: em?.ten ?? '', classId: null, classCode: em?.lop ?? null,
      due: v.han ?? null, reason: null, mine: false, ownerId: null, urgency: 'normal' } as unknown as WorkItem;
    return () => mo(w);
  }
  if (v.loai === 'xu_ly_xong') {
    const w = { key: `yt-xong:${em?.id ?? 0}:lan${v.id}`, group: 'yt_xu_ly', lanXuLy: v.id, studentId: em?.id ?? null, studentName: em?.ten ?? '', classId: null,
      classCode: em?.lop ?? null, tieuDe: t('Xử lý vi phạm'), due: null, reason: null, mine: false, ownerId: null, urgency: 'normal' } as unknown as WorkItem;
    return em ? () => mo(w) : null;
  }
  if (v.loai === 'meeting') {
    let dang = false;   // critique KC-3 P2-4: bấm hai lần không gọi / mở hai lần
    /* Không biết HV (chuông `theo-doi=`) → máy chủ dựng dòng (đủ HV, lớp, phần họp) — vẫn MỘT GET. */
    if (!em) return () => { if (dang) return; dang = true; void api.get<WorkItem>(`/my-work/mo?khoa=meeting_xep_lich:${v.id}`).then((w) =>
      mo(w.group.startsWith('meeting_') ? { ...w, key: `${w.group}:${v.id}` } : w), (e: any) => loi?.(e?.message ?? t('Không mở được việc này.'))).finally(() => { dang = false; }); };
    return () => { if (dang) return; dang = true; void api.get<{ han?: string | null; meeting?: { phan: 'xep_lich' | 'ket_qua'; phoiHopId: number | null; xuLyId: number | null } | null }>(`/giao-viec/meeting/${v.id}`).then((g) => {
      if (!g.meeting) { loi?.(t('Không tìm thấy buổi họp.')); return; }
      mo({ key: `meeting_${g.meeting.phan}:${v.id}`, group: `meeting_${g.meeting.phan}`, ...(g.meeting.xuLyId ? { xuLyId: g.meeting.xuLyId } : { phoiHopId: g.meeting.phoiHopId }), viecId: v.id, studentId: em?.id ?? null,
        studentName: em?.ten ?? '', classId: null, classCode: em?.lop ?? null, tieuDe: v.ten ?? '', due: g.han ?? v.han ?? null, reason: null, mine: false, ownerId: null, urgency: 'normal' } as unknown as WorkItem);
    }, (e: any) => loi?.(e?.message ?? t('Không mở được việc này.'))).finally(() => { dang = false; }); };
  }
  /* Đợt 3 · Việc 9: việc chính là dòng nhắc (`k:{loại}` + khoá) — panel dòng nhắc theo khoá như ở danh sách; trạng thái đọc cùng khuôn (`tuViecCon` → `tt`). 0 request khi bấm. */
  if (v.loai.startsWith('k:') && v.khoa) {
    const loai = v.loai.slice(2);
    const w = { key: v.khoa, group: loai === 'ky_vong' ? 'ky_vong_dau_ra' : loai, classId: Number(/^(?:khai_bac|kyvong):(\d+)$/.exec(v.khoa)?.[1]) || null, classCode: null,
      tieuDe: v.ten ?? '', owner: null, ownerId: null, mine: false, due: null, studentId: null, studentName: null, reason: null, urgency: 'normal', tuViecCon: true } as unknown as WorkItem;
    return () => mo(w);
  }
  /* N283: việc chính là việc khung (Thi thật, Bước tiếp, Bàn giao…) — máy chủ dựng dòng theo khoá, một GET khi bấm. */
  if (v.khoa) {
    const k = v.khoa; let dang = false;
    return () => { if (dang) return; dang = true; void api.get<WorkItem>(`/my-work/mo?khoa=${encodeURIComponent(k)}`).then(mo, (e: any) => loi?.(e?.message ?? t('Không mở được việc này.'))).finally(() => { dang = false; }); };
  }
  const w = viecCuaBuoc<WorkItem>(v, { em, lop: { id: null, code: em?.lop ?? null } });
  return w ? () => mo(w) : null;
}
