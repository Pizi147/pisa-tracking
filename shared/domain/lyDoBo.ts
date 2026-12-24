import { t } from '../i18n/index.ts';
import { kiemGhiRoKhac } from './khac.ts';
import { COORDINATION_REMOVE_REASON_LABEL } from './sos.ts';

/** N434: chữ hiện của lý do bỏ việc — `other` = đúng chữ người dùng gõ; mã cũ (chọn sẵn) và mã máy ghi = nhãn cũ. */
export const nhanLyDoBo = (code: string | null | undefined, chu?: string | null): string | null =>
  !code ? null : (code === 'other' && chu?.trim()) || (COORDINATION_REMOVE_REASON_LABEL as Record<string, string>)[code] || code;

/** Ô lý do gõ tay: trống hoặc quá ngắn → câu lỗi (web + máy chủ cùng dùng). */
export const loiLyDoBo = (chu: unknown): string | null => String(chu ?? '').trim() ? kiemGhiRoKhac(chu) : t('Cần ghi rõ');

/** N434 Q12: lý do bỏ bước phối hợp lúc mở tuyến phải có ít nhất 3 chữ cái (web tắt nút, máy chủ kiểm lại). */
export const duLyDoBuoc = (chu: unknown): boolean => !loiLyDoBo(chu) && (String(chu).match(/\p{L}/gu) ?? []).length >= 3;
