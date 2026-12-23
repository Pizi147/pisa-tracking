import { t } from './index.ts';

/** Đợt 24a (N326): việc có giờ hạn làm trễ TRONG NGÀY = làm muộn mà `treNgay` = 0 → không ghi "0 ngày". Dùng chung Phân tích, panel danh sách, tệp Excel. */
export const chuLamMuon = (n: number | null | undefined): string => (n ? t('Làm muộn {n} ngày', { n }) : t('Làm muộn'));
export const chuChuaLam = (n: number | null | undefined): string => (n ? t('Chưa làm · quá {n} ngày', { n }) : t('Chưa làm · quá hạn'));
export const chuTre = (n: number): string => (n ? t('{n} ngày', { n }) : t('< 1 ngày'));
