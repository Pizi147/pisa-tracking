import { api, invalidate } from '../../lib/api.ts';
import { t } from '@shared/i18n/index.ts';
import { LO_HANG_LOAT_EM, LO_XOA_EM, VIEC_NGUOC, chiaLo, type KetQuaHangLoat, type ViecHangLoat } from '@shared/domain/index.ts';

/**
 * GỬI LÀM NHIỀU HỌC VIÊN THEO LÔ (PR-LUI-b) — mỗi lô `LO_HANG_LOAT_EM` một request (10 s của Netlify), gom `ok` / `failed`. Một lô ném lỗi (mất mạng, 503
 * "sắp hết giờ") thì DỪNG: phần còn lại ghi là "chưa lưu" với đúng câu lỗi — phần đã lưu giữ nguyên, người dùng Thử lại đúng các học viên chưa lưu.
 * ponytail: lô đang bay mà mất mạng có thể đã ghi xong dù web nhận lỗi — Thử lại gặp học viên "Đã …" thì máy chủ báo lý do ngắn (an toàn, không ghi lại); thêm khoá chống gửi trùng nếu cần nói gọn hơn.
 */
export async function chayHangLoat(
  viec: ViecHangLoat, ids: number[], o: { lyDo?: string; date?: string; moLaiLop?: boolean; lopMoiId?: number; xacNhan?: string; huyLenh?: boolean; chiCuaToi?: boolean }, onTienDo?: (xong: number, tong: number) => void,
): Promise<KetQuaHangLoat> {
  const kq: KetQuaHangLoat = { ok: [], failed: [] };
  const lo = chiaLo(ids, viec === 'xoa' ? LO_XOA_EM : LO_HANG_LOAT_EM);
  for (let i = 0; i < lo.length; i++) {
    onTienDo?.(kq.ok.length + kq.failed.length, ids.length);
    try {
      const r = await api.post<KetQuaHangLoat>('/hang-loat-hoc-vien', {
        viec, studentIds: lo[i], lyDo: o.lyDo || undefined, date: o.date || undefined, moLaiLop: o.moLaiLop === true, lopMoiId: o.lopMoiId, xacNhan: o.xacNhan, ...(o.huyLenh ? { huyLenh: true } : {}), ...(o.chiCuaToi ? { chiCuaToi: true } : {}),
      });
      kq.ok.push(...r.ok); kq.failed.push(...r.failed);
      if (r.thungRac?.length) (kq.thungRac ??= []).push(...r.thungRac);   // Q-RL2b: Xoá — id thùng rác từng em đã xoá
      if (r.canhBao?.length) (kq.canhBao ??= []).push(...r.canhBao);
      if (r.khongDoi?.length) (kq.khongDoi ??= []).push(...r.khongDoi);   // PR-09: em đã ở đích trước khi bấm
    } catch (e: any) {
      /* PR-09 (B4-12): Xoá gửi từng em — em vừa bị người khác xoá → 404 của riêng em đó: "không đổi", các em sau vẫn gửi (trước: cả lô còn lại thành "chưa xoá"). */
      if (viec === 'xoa' && e?.status === 404 && lo[i].length === 1) { (kq.khongDoi ??= []).push({ studentId: lo[i][0], message: e.message }); continue; }
      for (const sid of lo.slice(i).flat()) kq.failed.push({ studentId: sid, message: e.message });
      break;
    }
  }
  return kq;
}

/**
 * Hoàn tác = làm việc NGƯỢC cho đúng các học viên đã làm được: Kết thúc học → `hoan-tac-ket-thuc` (mở lại đúng Case / PA đã đóng), Học lại → `hoan-tac-hoc-lai`
 * (gỡ ghi danh / lộ trình mới; có dữ liệu thì máy chủ từ chối kèm câu rõ), lưu trữ ↔ bỏ lưu trữ, huỷ ↔ khôi phục chuyển lớp.
 * Xoá không đi đường này: Hoàn tác = khôi phục thùng rác (`hoanTacXoaLo`, Q-RL2b).
 * PR-09 (B4-02): toast Hoàn tác gửi `chiCuaToi` — máy chủ chỉ đảo lần chính người bấm làm (nút Hoàn tác cố định không gửi).
 */
export async function hoanTacHangLoat(viec: Exclude<ViecHangLoat, 'xoa'>, ids: number[], o: { chiCuaToi?: boolean } = {}): Promise<KetQuaHangLoat> {
  return chayHangLoat(VIEC_NGUOC[viec], ids, o);
}

export type LoaiHoanTac = 'tam_dung' | 'ket_thuc' | 'quay_lai';
export const NHAN_HOAN_TAC: Record<LoaiHoanTac, string> = {
  tam_dung: t('Hoàn tác Tạm dừng'), ket_thuc: t('Hoàn tác Kết thúc học'), quay_lai: t('Hoàn tác Quay lại học'),
};
/**
 * N224 ⑦ (bấm nhầm, chủ SP): nút "Hoàn tác" CỐ ĐỊNH (dòng Lưu trữ, hồ sơ — không giới hạn giờ) — cùng đường máy chủ với toast Hoàn tác (`hoanTacTamDung` ·
 * `hoanTacKetThuc` · `hoanTacQuayLai`). Lỗi → ném (câu máy chủ). Trả câu cảnh báo nếu quyết định chuyển lớp huỷ cùng lần không trả lại được.
 */
export async function hoanTacTrangThai(id: number, loai: LoaiHoanTac): Promise<string | null> {
  let canhBao: string | null = null;
  if (loai === 'ket_thuc') {
    const r = await hoanTacHangLoat('ket-thuc', [id]);
    if (r.failed.length) throw new Error(r.failed[0].message);
    canhBao = r.canhBao?.[0]?.message ?? null;
  } else {
    canhBao = (await api.post<{ canhBao?: string }>(`/students/${id}/${loai === 'tam_dung' ? 'hoan-tac-tam-dung' : 'hoan-tac-quay-lai'}`, {}))?.canhBao ?? null;
  }
  for (const k of ['/students', '/hoc-vien-lop', '/classes', '/my-work']) invalidate(k);
  return canhBao;
}

/** PR-09: tên trong một dòng toast — tối đa 2 tên rồi "+n HV khác" (lô lớn không tràn hộp). */
export const noiTen = (ds: string[]): string => (ds.length > 2 ? `${ds.slice(0, 2).join(', ')} +${t('{n} HV khác', { n: ds.length - 2 })}` : ds.join(', '));
