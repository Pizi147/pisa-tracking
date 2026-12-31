import { HOAN_TAC_VANG_MS, cauDaGhiVang, type KetQuaVang } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../lib/api.ts';

/**
 * K4 "Vắng" (Q4 = B, chủ sản phẩm 07/10): MỘT thông báo ngắn ở mọi đường ghi vắng — gõ "-" ở lưới lớp thường / lưới FT / màn từng
 * kỹ năng, và nút "Vắng" trên điện thoại. LUAT-34 (luật 4 sửa 21/10): Mock có `hoanTac` → nút "Hoàn tác (n)" 10 giây (= gỡ "-"); sau đó
 * vẫn gỡ được bằng xoá "-" trong ô (PR-BV, "Đã bỏ vắng …" ở nơi gọi máy chủ). Lớp thường cũng có nút (rà 11/11 G1-03).
 * `khoa` = mã ô (vd `${attemptId}:${skill}`) — cùng ô thì thông báo mới thay cũ, hai ô liền nhau không nuốt nhau.
 * OV-11a (CA3-1): `kq` = hậu quả máy chủ trả (dời W4 SEP · huỷ (vắng 2 lần) · Không dự thi) — câu nói đúng điều đã xảy ra (`cauDaGhiVang`).
 */
export function thongBaoVang(
  toast: { push: (kind: 'ok', text: string, opts?: { key?: string; ms?: number; demLui?: boolean; hanhDong?: { nhan: string; onBam: () => void } }) => void },
  khoa: string, mon: string, tenHv?: string, kq?: KetQuaVang | null, hoanTac?: () => void,
) {
  toast.push('ok', cauDaGhiVang(mon, tenHv, kq), {
    key: `vang:${khoa}`,
    ...(hoanTac ? { ms: HOAN_TAC_VANG_MS, demLui: true, hanhDong: { nhan: t('Hoàn tác'), onBam: hoanTac } } : {}),
  });
}

/**
 * Rà chặn cứng ④ (rà #2602): điểm đè điểm cũ, máy chủ cấp `dao` (lần sửa không có hệ quả ngoài ô) → "Đã sửa L · Tên" + Hoàn tác 10 giây = `POST /diem/hoan-tac`
 * (ô về NGUYÊN như trước: điểm, người nhập, nhận xét…). `sauKhi(score)`: nơi gọi đặt lại ô + tải lại.
 */
export function thongBaoSuaDiem(
  toast: { push: (kind: 'ok' | 'error', text: string, opts?: { key?: string; ms?: number; demLui?: boolean; hanhDong?: { nhan: string; onBam: () => void } }) => void },
  khoa: string, mon: string, tenHv: string | undefined, dao: number, sauKhi: (score: any) => void, chamBu = false,
) {
  const key = `sua-diem:${khoa}`;
  toast.push('ok', (chamBu ? t('Đã lưu {mon}{ai} — chấm bù', { mon, ai: tenHv ? ` · ${tenHv}` : '' }) : t('Đã sửa {mon}{ai}', { mon, ai: tenHv ? ` · ${tenHv}` : '' })), nutHoanTacDiem(toast, key, dao, sauKhi));
}

/** Sự kiện "ô này vừa hoàn tác" (`detail` = `{lượt}:{kỹ năng}`): hộp nhập của ô còn mở thì lấy lại số trên máy chủ. */
export const SK_HOAN_TAC_DIEM = 'pisa:hoan-tac-diem';
/** Nút Hoàn tác của một lần lưu điểm có `dao` (mọi lần lưu điểm MT · đè điểm lớp thường · nhập vào phần đã huỷ · Đợt 45: Bỏ vắng ở Mock). */
export const nutHoanTacDiem = (toast: { push: (kind: 'ok' | 'error', text: string, opts?: { key?: string; ms?: number }) => void }, key: string, dao: number, sauKhi: (score: any) => void) => ({
  key, ms: HOAN_TAC_VANG_MS, demLui: true,
  hanhDong: { nhan: t('Hoàn tác'), onBam: () => void api.post<{ score: any; /** N539 ⑦: Case đã có người làm tiếp nên giữ lại. */ giuCase?: string[] }>('/diem/hoan-tac', { dao }).then(
    (r) => { ['/attempts', '/tong-quan', '/classes', '/students', '/regular', '/my-work', '/cham/qua-30-ngay'].forEach((p) => invalidate(p)); sauKhi(r?.score);
      if (r?.giuCase?.length) toast.push('ok', t('Đã hoàn tác điểm · giữ {ds}: đã có người làm tiếp', { ds: r.giuCase.join(', ') }), { key, ms: 8000 }); else toast.push('ok', t('Đã hoàn tác'), { key }); },
    /* Đợt 71e (K8-L12): máy chủ từ chối (người khác đã sửa tiếp) → ô về số đang lưu. */
    (e: any) => { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); if (e?.status >= 400 && e.status < 500) { ['/attempts', '/classes', '/regular'].forEach((p) => invalidate(p)); sauKhi(undefined); } }) },
});

/** Việc máy TỰ làm kèm một lần lưu điểm (máy chủ trả `tuDong`). */
export type TuDongLuuDiem = { boVang?: boolean; boHuy?: boolean; /** N484 */ chamBu?: boolean; tuan?: string; giuTuan?: string; trungTuan?: string; trungMt?: string };

/**
 * Rà chặn cứng ⑤ (03/12): nhập điểm có thể kéo theo bỏ vắng / bỏ huỷ / dời bài về tuần này (NHAP-DIEM-a) — trước đây lặng lẽ. Một thông báo ngắn
 * nói đúng điều đã xảy ra; sửa lại ở hộp lịch của ô nếu nhầm.
 */
export function thongBaoTuDong(
  toast: Parameters<typeof thongBaoSuaDiem>[0],
  khoa: string, mon: string, tenHv: string | undefined, td: TuDongLuuDiem | null | undefined,
  /** Đợt 9: nhập vào phần đã huỷ — Hoàn tác trả cả tuần lẫn trạng thái huỷ. */
  hoanTac?: { dao: number; sauKhi: (score: any) => void } | null,
) {
  if (!td) return;
  const phan = [td.boVang ? t('bỏ vắng') : null, td.boHuy ? t('bỏ huỷ') : null, td.chamBu ? t('chấm bù') : null, td.tuan ? t('dời về {tuan}', { tuan: td.tuan }) : null,
    /* N130 (góp ý GV 03/12): tuần này đã có MT khác → không dời, điểm lưu ở tuần đang xếp — nói rõ, không lặng lẽ. */
    td.giuTuan ? (td.trungTuan ? t('giữ ở {tuan}, {trung} đã có {mt}', { tuan: td.giuTuan, trung: td.trungTuan, mt: td.trungMt ?? 'MT' })
      : t('giữ ở {tuan} — tuần này đã có MT khác', { tuan: td.giuTuan })) : null].filter(Boolean);
  if (!phan.length) return;
  toast.push('ok', t('Đã lưu {mon}{ai} — {viec}', { mon, ai: tenHv ? ` · ${tenHv}` : '', viec: phan.join(' · ') }),
    hoanTac ? nutHoanTacDiem(toast, `tu-dong:${khoa}`, hoanTac.dao, hoanTac.sauKhi) : { key: `tu-dong:${khoa}`, ms: 8000 });
}
